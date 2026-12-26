"""Bulk checks, run after the request that started them has been answered."""
import asyncio
import logging
import uuid

from app.db.models import PhylocBulkJob
from app.db.session import SessionLocal
from app.services.phyloc.engine import analyze_email, summarize

logger = logging.getLogger(__name__)


async def run_bulk_job(job_id: uuid.UUID, emails: list, open_session=SessionLocal):
    results = []
    try:
        for email in emails:
            # A short pause, so the free sources are not flooded.
            await asyncio.sleep(0.2)
            results.append(summarize(await analyze_email(email)))
            progress = round(len(results) / len(emails) * 100)
            _save(open_session, job_id, results=list(results), progress=progress, summary=f"Checked {len(results)} of {len(emails)} addresses...")
        severe = sum(result["verdict"] in ("High Risk", "Critical Risk") for result in results)
        caution = sum(result["verdict"] == "Caution" for result in results)
        _save(open_session, job_id, status="completed", summary=f"{len(emails)} scanned, {severe} high or critical risk, {caution} caution.")
    except Exception:
        logger.exception("Phyloc bulk job %s failed", job_id)
        _save(open_session, job_id, status="failed", summary=f"Stopped by an error after {len(results)} of {len(emails)} addresses.")


def _save(open_session, job_id: uuid.UUID, **changes):
    with open_session() as db:
        db.query(PhylocBulkJob).filter(PhylocBulkJob.id == job_id).update(changes)
        db.commit()


def fail_interrupted_jobs(open_session=SessionLocal):
    """A job lives in the server's memory, so a restart ends it. Say so, or it would look busy forever."""
    with open_session() as db:
        for job in db.query(PhylocBulkJob).filter(PhylocBulkJob.status == "processing"):
            job.status = "failed"
            job.summary = f"Stopped by a server restart after {len(job.results or [])} of {len(job.emails)} addresses."
        db.commit()
