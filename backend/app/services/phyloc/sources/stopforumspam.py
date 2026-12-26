import hashlib

from app.services.phyloc.http import fetch_json


async def check_spam_reports(email: str) -> dict:
    """Addresses that forums and sign-up forms reported for spam. Free, no key.

    StopForumSpam looks addresses up by MD5, so it receives that fingerprint and never the address.
    """
    fingerprint = hashlib.md5(email.encode("utf-8"), usedforsecurity=False).hexdigest()
    status, body = await fetch_json(f"https://api.stopforumspam.org/api?json&emailhash={fingerprint}")
    if status != 200 or (body or {}).get("success") != 1:
        raise RuntimeError(f"StopForumSpam answered HTTP {status}")
    entry = body.get("emailhash") or {}
    return {
        "reported": bool(entry.get("appears")),
        "reports": entry.get("frequency") or 0,
        # StopForumSpam's own estimate, 0 to 100, that the address belongs to a spammer.
        "confidence": entry.get("confidence") or 0,
        "lastSeen": f"{entry['lastseen'].replace(' ', 'T')}Z" if entry.get("lastseen") else None,
    }
