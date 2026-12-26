import asyncio
import json
import logging
import uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, Response
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.deps import get_current_active_user, get_db, get_optional_user
from app.api.limiter import RateLimiter
from app.db.models import PhylocBulkJob, PhylocLookup, User
from app.services.phyloc.address import check_syntax, read_address
from app.services.phyloc.engine import analyze_email, list_sources, summarize, with_breakdown
from app.services.phyloc.jobs import run_bulk_job
from app.services.phyloc.sources.xposedornot import breach_catalogue

logger = logging.getLogger(__name__)

# 20 email lookups per minute per IP — prevents abuse without blocking legitimate use
phyloc_limiter = RateLimiter(requests_limit=20, window_seconds=60, resource_name="phyloc_lookups")
public_limiter = RateLimiter(requests_limit=30, window_seconds=60, resource_name="phyloc_public")

BULK_LIMIT = 250

router = APIRouter()


class LookupRequest(BaseModel):
    email: str
    fresh: bool = False


class BulkLookupRequest(BaseModel):
    emails: List[str]


@router.post("/lookups", dependencies=[Depends(phyloc_limiter)])
async def create_lookup(
    payload: LookupRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    """Checks one address. Ask for application/x-ndjson to get each source's answer as it arrives."""
    email = read_address(payload.email)
    # Words and sentences are turned away here, so nothing is asked, scored or saved.
    syntax = check_syntax(email)
    if not syntax["valid"]:
        raise HTTPException(status_code=400, detail=syntax["error"])

    if "application/x-ndjson" in request.headers.get("accept", ""):
        events = _stream_lookup(db, current_user, email, payload.fresh)
        return StreamingResponse(events, media_type="application/x-ndjson", headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"})
    return {"lookup": _save_lookup(db, current_user, await analyze_email(email, payload.fresh))}


async def _stream_lookup(db: Session, user: Optional[User], email: str, fresh: bool):
    """One JSON line per source as it answers, then the finished lookup."""
    events = asyncio.Queue()

    async def check():
        try:
            analysis = await analyze_email(email, fresh, lambda component: events.put_nowait({"type": "source", "component": component}))
            events.put_nowait({"type": "result", "lookup": _save_lookup(db, user, analysis)})
        except Exception:
            logger.exception("Phyloc check failed")
            events.put_nowait({"type": "error", "error": "The check failed. Try it again."})
        events.put_nowait(None)

    task = asyncio.create_task(check())
    try:
        while (event := await events.get()) is not None:
            yield json.dumps(event) + "\n"
    finally:
        task.cancel()


def _save_lookup(db: Session, user: Optional[User], analysis: dict) -> dict:
    """Signed-in checks go into the account's history. Guest checks are not kept."""
    if not user:
        return {**analysis, "createdAt": datetime.now(timezone.utc).isoformat()}
    record = PhylocLookup(
        user_id=user.id,
        email=analysis["email"],
        verdict=analysis["verdict"],
        trust_score=analysis["trustScore"],
        risk_level=analysis["riskLevel"],
        analysis_data=analysis,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return _format_lookup(record)


def _utc(time: datetime) -> str:
    """SQLite, used for local development, hands times back without their zone."""
    return (time if time.tzinfo else time.replace(tzinfo=timezone.utc)).isoformat()


def _format_lookup(record: PhylocLookup) -> dict:
    # Copied, so the JSON stored in the session is not changed.
    return {**with_breakdown(record.analysis_data or {}), "id": str(record.id), "createdAt": _utc(record.timestamp)}


def _find_own(db: Session, model, user: User, record_id: str):
    try:
        wanted = uuid.UUID(record_id)
    except ValueError:
        wanted = None
    record = wanted and db.query(model).filter(model.id == wanted, model.user_id == user.id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Not found.")
    return record


@router.get("/lookups")
def get_lookups(db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    """Every saved check with each source's full answer, for the JSON export."""
    records = db.query(PhylocLookup).filter(PhylocLookup.user_id == current_user.id).order_by(PhylocLookup.timestamp.desc())
    return {"lookups": [_format_lookup(record) for record in records]}


@router.get("/lookups/{lookup_id}")
def get_lookup(lookup_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    return {"lookup": _format_lookup(_find_own(db, PhylocLookup, current_user, lookup_id))}


@router.post("/bulk-jobs", dependencies=[Depends(phyloc_limiter)])
async def create_bulk_job(
    payload: BulkLookupRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    if not current_user:
        raise HTTPException(status_code=401, detail="Authentication required for bulk scanning")

    entries = [address for address in map(read_address, payload.emails) if address]
    emails = [address for address in entries if check_syntax(address)["valid"]][:BULK_LIMIT]
    if not emails:
        raise HTTPException(status_code=400, detail="None of these entries is an email address." if entries else "Provide at least one email address.")

    job = PhylocBulkJob(
        user_id=current_user.id,
        name=f"Bulk Scan {datetime.now().strftime('%Y-%m-%d')}",
        status="processing",
        progress=0,
        summary=f"Starting to check {len(emails)} addresses...",
        emails=emails,
        results=[],
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    background_tasks.add_task(run_bulk_job, job.id, emails)
    return {"job": _format_job(job), "skipped": [address for address in entries if not check_syntax(address)["valid"]]}


@router.get("/bulk-jobs/{job_id}")
def get_bulk_job(job_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    return {"job": _format_job(_find_own(db, PhylocBulkJob, current_user, job_id))}


def _format_job(job: PhylocBulkJob) -> dict:
    return {
        "id": str(job.id),
        "name": job.name,
        "status": job.status,
        "progress": job.progress,
        "summary": job.summary,
        "total": len(job.emails),
        "emails": job.emails,
        "results": [summarize(result) for result in job.results or []],
        "createdAt": _utc(job.timestamp),
    }


@router.get("/breaches", dependencies=[Depends(public_limiter)])
async def get_breaches(response: Response):
    """Every breach on record, so a report can say whether an address was in a given one."""
    try:
        catalogue = await breach_catalogue()
    except Exception:
        logger.warning("The breach catalogue did not load", exc_info=True)
        raise HTTPException(status_code=502, detail="The breach list is not available right now.")
    response.headers["Cache-Control"] = "public, max-age=3600"
    return {"breaches": list(catalogue.values())}


@router.get("/providers")
def get_providers():
    return {"providers": list_sources()}


@router.get("/dashboard")
def get_dashboard(
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user)
):
    if not current_user:
        lookups = []
        bulk_jobs = []
    else:
        lookups = db.query(PhylocLookup).filter(PhylocLookup.user_id == current_user.id).order_by(PhylocLookup.timestamp.desc()).all()
        bulk_jobs = db.query(PhylocBulkJob).filter(PhylocBulkJob.user_id == current_user.id).order_by(PhylocBulkJob.timestamp.desc()).all()

    formatted_lookups = [_format_lookup(lookup) for lookup in lookups]

    # Compute dashboard metrics
    verdicts = {"Safe": 0, "Low Risk": 0, "Caution": 0, "High Risk": 0, "Critical Risk": 0}
    breached_count = 0
    disposable_count = 0
    threat_counts = {}
    total_score = 0
    active_threats = 0
    
    for l in formatted_lookups:
        v = l.get("verdict", "Unknown")
        if v in verdicts:
            verdicts[v] += 1
        else:
            verdicts[v] = 1
            
        if l.get("leakcheck") and l["leakcheck"].get("found") or l.get("xposedornot") and l["xposedornot"].get("found"):
            breached_count += 1
            
        if l.get("disposable") and l["disposable"].get("isDisposable"):
            disposable_count += 1
            
        for s in l.get("signals", []):
            threat_counts[s] = threat_counts.get(s, 0) + 1
            
        total_score += l.get("trustScore", 0)
        if v in ["High Risk", "Critical Risk"]:
            active_threats += 1
            
    total = len(formatted_lookups)
    
    top_threats = []
    for signal, count in sorted(threat_counts.items(), key=lambda item: item[1], reverse=True)[:10]:
        top_threats.append({
            "signal": signal, 
            "count": count, 
            "percentage": round((count / total) * 100) if total > 0 else 0
        })
        
    metrics = {
        "totalLookups": total,
        "averageScore": round(total_score / total) if total > 0 else 0,
        "activeThreats": active_threats,
        "safePercentage": round((verdicts.get("Safe", 0) / total) * 100) if total > 0 else 0,
        "lowRiskPercentage": round((verdicts.get("Low Risk", 0) / total) * 100) if total > 0 else 0,
        "cautionPercentage": round((verdicts.get("Caution", 0) / total) * 100) if total > 0 else 0,
        "highRiskPercentage": round((verdicts.get("High Risk", 0) / total) * 100) if total > 0 else 0,
        "criticalRiskPercentage": round((verdicts.get("Critical Risk", 0) / total) * 100) if total > 0 else 0,
        "breachRate": round((breached_count / total) * 100) if total > 0 else 0,
        "disposableRate": round((disposable_count / total) * 100) if total > 0 else 0,
        "riskDistribution": verdicts,
        "topThreats": top_threats
    }
    
    return {
        "lookups": [{**summarize(lookup), "id": lookup["id"]} for lookup in formatted_lookups],
        "bulkJobs": [_format_job(job) for job in bulk_jobs],
        "latestLookup": formatted_lookups[0] if formatted_lookups else None,
        "metrics": metrics
    }

@router.get("/health")
def health_check():
    return {"status": "operational", "service": "phyloc_engine"}
