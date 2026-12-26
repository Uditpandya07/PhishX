import time

import httpx


async def fetch_json(url: str, timeout: float = 8.0, headers: dict | None = None):
    """JSON over HTTPS with a time limit, so one slow source cannot hold up a check."""
    async with httpx.AsyncClient(timeout=timeout, follow_redirects=True) as client:
        response = await client.get(url, headers={"Accept": "application/json", "User-Agent": "EmailCheck/2.0", **(headers or {})})
    try:
        body = response.json()
    except ValueError:
        # Some services answer errors as plain text. The status code tells the caller enough.
        body = None
    return response.status_code, body


def remember(ttl: float, most: int = 2000):
    """Keeps a function's answers for a while. Failed calls are not kept, so they are tried again next time."""

    def wrap(load):
        kept = {}

        async def ask(key):
            hit = kept.get(key)
            if hit and time.monotonic() - hit[0] < ttl:
                return hit[1]
            value = await load(key)
            if len(kept) >= most:
                kept.pop(next(iter(kept)))
            kept[key] = (time.monotonic(), value)
            return value

        return ask

    return wrap
