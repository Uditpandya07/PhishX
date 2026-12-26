from urllib.parse import quote

from app.services.phyloc.http import fetch_json, remember

_API = "https://api.xposedornot.com/v1"
_KEPT = ("domain", "breachedDate", "industry", "verified", "sensitive", "passwordRisk")


@remember(ttl=24 * 60 * 60)
async def _load_catalogue(_key: str) -> dict:
    status, body = await fetch_json(f"{_API}/breaches", timeout=15)
    breaches = (body or {}).get("exposedBreaches") if isinstance(body, dict) else None
    if status != 200 or not isinstance(breaches, list):
        raise RuntimeError(f"XposedOrNot answered HTTP {status}")
    return {
        breach["breachID"]: {
            "name": breach["breachID"],
            **{key: breach.get(key) for key in _KEPT},
            "exposedData": breach.get("exposedData") or [],
            "exposedRecords": breach.get("exposedRecords") or 0,
        }
        for breach in breaches
    }


async def breach_catalogue() -> dict:
    """Every breach XposedOrNot knows about, by name. Kept for a day."""
    return await _load_catalogue("all")


async def query_xposedornot(email: str):
    """Which known breaches an address appears in. Free, no key. None when it is in no breach."""
    status, body = await fetch_json(f"{_API}/check-email/{quote(email, safe='')}", timeout=12)
    # 404 means "in no breach". Anything else but 200 is a refusal, not a clean record.
    if status not in (200, 404):
        raise RuntimeError(f"XposedOrNot answered HTTP {status}")
    names = ((body or {}).get("breaches") or [[]])[0]
    if not names:
        return None
    catalogue = await breach_catalogue()
    # A breach missing from the catalogue still counts. We just know less about it.
    unknown = {"domain": "", "breachedDate": None, "passwordRisk": "unknown", "exposedData": [], "exposedRecords": 0}
    breaches = [catalogue.get(name) or {"name": name, **unknown} for name in names]
    return {"found": True, "breachCount": len(breaches), "breaches": breaches}
