from urllib.parse import quote

from app.core.config import settings
from app.services.phyloc.http import fetch_json

_PENALTIES = {
    "credentials_leaked": 30,
    "credentials_leaked_recent": 15,
    "malicious_activity": 35,
    "malicious_activity_recent": 15,
    "data_breach": 20,
    "spam": 20,
    "blacklisted": 25,
    "disposable": 30,
    "new_domain": 10,
    "suspicious_tld": 15,
}
_REPUTATION = {"high": 20, "medium": 5, "low": -25, "none": -10}


async def query_emailrep(email: str) -> dict:
    """What EmailRep has seen an address do. It needs a key, set as EMAILREP_API_KEY."""
    status, body = await fetch_json(f"https://emailrep.io/{quote(email, safe='')}", headers={"Key": settings.EMAILREP_API_KEY})
    # A refusal also arrives as JSON. It is not a reputation.
    if status != 200 or not isinstance(body, dict) or body.get("status") == "fail":
        raise RuntimeError((body or {}).get("reason") or f"EmailRep answered HTTP {status}")
    return {
        "reputation": body.get("reputation") or "unknown",
        "suspicious": bool(body.get("suspicious")),
        "references": body.get("references") or 0,
        "details": body.get("details") or {},
    }


def score_emailrep(answer: dict) -> dict:
    """Starts neutral and moves only on what EmailRep affirms. "unknown" is no reason for a penalty."""
    details = answer["details"]
    score = 70 + _REPUTATION.get(answer["reputation"], 0) - sum(cost for flag, cost in _PENALTIES.items() if details.get(flag))
    if answer["suspicious"]:
        score -= 20
    if details.get("domain_exists") and not details.get("valid_mx"):
        score -= 10
    profiles = len(details.get("profiles") or [])
    score += 15 if profiles > 5 else 5 if profiles else 0
    score += {"high": 10, "low": -15}.get(details.get("domain_reputation"), 0)
    return {"score": max(0, min(100, score)), "reputation": answer["reputation"], "suspicious": answer["suspicious"]}
