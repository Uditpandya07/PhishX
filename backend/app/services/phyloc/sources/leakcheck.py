import re
from urllib.parse import quote

from app.services.phyloc.http import fetch_json


async def query_leakcheck(email: str):
    """The breaches an address appears in and the kinds of data exposed, never the data itself.

    LeakCheck's public API is free and needs no key. Returns None for an address in no breach.
    """
    status, body = await fetch_json(f"https://leakcheck.io/api/public?check={quote(email, safe='')}")
    body = body if isinstance(body, dict) else {}
    if body.get("success") and body.get("found"):
        return {
            "found": True,
            "breachCount": body["found"],
            "fields": body.get("fields") or [],
            "sources": [
                {"name": re.sub(r"\.(com|net|org|io)$", "", source["name"], flags=re.IGNORECASE), "date": source.get("date") or "unknown"}
                for source in body.get("sources") or []
            ],
        }
    # "Not found" is how LeakCheck reports a clean address. It is an answer, not a failure.
    if body.get("success") or body.get("error") == "Not found":
        return None
    raise RuntimeError(body.get("error") or f"LeakCheck answered HTTP {status}")
