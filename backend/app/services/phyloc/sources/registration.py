from datetime import datetime, timezone
from urllib.parse import quote

from app.services.phyloc.domains import to_ascii
from app.services.phyloc.http import fetch_json, remember

_DAY = 24 * 60 * 60


@remember(ttl=_DAY)
async def _load_registries(_key: str) -> dict:
    """IANA publishes which registry answers for each domain ending."""
    status, body = await fetch_json("https://data.iana.org/rdap/dns.json")
    if status != 200 or not (body or {}).get("services"):
        raise RuntimeError(f"IANA answered HTTP {status}")
    registries = {}
    for endings, urls in body["services"]:
        url = next((candidate for candidate in urls if candidate.startswith("https://")), urls[0])
        for ending in endings:
            registries[ending] = url.rstrip("/") + "/"
    return registries


def _read_date(value):
    try:
        date = datetime.fromisoformat(str(value))
    except ValueError:
        return None
    return date if date.tzinfo else date.replace(tzinfo=timezone.utc)


@remember(ttl=7 * _DAY)
async def _ask_registry(domain: str) -> dict:
    registry = (await _load_registries("all")).get(domain.split(".")[-1])
    if not registry:
        return {"supported": False}
    status, body = await fetch_json(f"{registry}domain/{quote(domain, safe='')}", timeout=6, headers={"Accept": "application/rdap+json"})
    if status == 404:
        return {"supported": True, "registered": False}
    if status != 200 or not isinstance(body, dict):
        raise RuntimeError(f"Registry answered HTTP {status}")
    created = _read_date(next((event.get("eventDate") for event in body.get("events") or [] if event.get("eventAction") == "registration"), None))
    states = {str(state).lower().replace(" ", "") for state in body.get("status") or []}
    return {
        "supported": True,
        "registered": True,
        "createdAt": created.isoformat() if created else None,
        # The registry or registrar has switched the domain off, usually for abuse or non-payment.
        "onHold": bool(states & {"clienthold", "serverhold"}),
    }


async def check_registration(domain: str) -> dict:
    """When a domain was registered, from its registry over RDAP. No key needed.

    Some country endings do not offer RDAP. Those come back as unsupported.
    """
    answer = await _ask_registry(to_ascii(domain))
    age = None
    if answer.get("createdAt"):
        age = max(0, (datetime.now(timezone.utc) - datetime.fromisoformat(answer["createdAt"])).days)
    return {"domain": domain, **answer, "ageDays": age}
