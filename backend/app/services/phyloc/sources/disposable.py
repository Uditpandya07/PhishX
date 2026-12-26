import json
from pathlib import Path
from urllib.parse import quote

import httpx

from app.services.phyloc.domains import split_domain, to_ascii
from app.services.phyloc.http import fetch_json

_DATA = Path(__file__).parent / "data"
# Known disposable domains, and mail servers that only ever serve such domains.
_DOMAINS = frozenset(json.loads((_DATA / "disposable_domains.json").read_text("utf-8")))
_MAIL_SERVERS = frozenset(json.loads((_DATA / "disposable_mail_servers.json").read_text("utf-8")))

# Free lookups for domains newer than our lists. They see the domain, never the name before the @.
# DeBounce refuses after a while, so Kickbox stands in.
_SERVICES = {
    "DeBounce": "https://disposable.debounce.io/?email=user@{domain}",
    "Kickbox": "https://open.kickbox.com/v1/disposable/{domain}",
}


async def _ask_service(address: str, domain: str):
    """True, False, or None when the service gave no answer."""
    try:
        _, body = await fetch_json(address.format(domain=quote(to_ascii(domain), safe="")), timeout=4)
    except httpx.HTTPError:
        return None
    value = body.get("disposable") if isinstance(body, dict) else None
    return None if value is None else str(value).lower() == "true"


async def check_disposable(domain: str, mail_servers) -> dict:
    """Whether a domain hands out throwaway addresses.

    New throwaway domains appear daily, but they usually share a mail server
    with ones already known. mail_servers is asked only when the lists do not settle it.
    """
    if domain in _DOMAINS or split_domain(domain).registrable in _DOMAINS:
        return {"isDisposable": True, "domain": domain, "source": "Known provider"}

    names = [record["exchange"].lower() for record in await mail_servers()]
    server = next((name for name in names if name in _MAIL_SERVERS), None)
    if server:
        return {"isDisposable": True, "domain": domain, "source": "Shares a mail server with known providers", "server": server}

    # The lists above have already answered, so a service that is down or over its limit changes nothing.
    for source, address in _SERVICES.items():
        answer = await _ask_service(address, domain)
        if answer:
            return {"isDisposable": True, "domain": domain, "source": source}
        if answer is False:
            break
    return {"isDisposable": False, "domain": domain, "source": "Not on any list"}
