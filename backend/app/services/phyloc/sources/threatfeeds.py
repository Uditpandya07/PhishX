import asyncio
import re

from app.core.config import settings
from app.services.phyloc.domains import to_ascii
from app.services.phyloc.sources.dns import look_up, resolver_at

# Two public resolvers refuse to resolve domains known for phishing or malware.
# Asking them, and comparing with a resolver that filters nothing, tells us
# whether a domain is on their threat lists. No key needed.
_cloudflare = resolver_at("1.1.1.2")
_quad9 = resolver_at("9.9.9.9")
_unfiltered = resolver_at("9.9.9.10")


async def _ask_cloudflare(domain: str) -> bool:
    answer = await look_up(_cloudflare, domain, "A")
    return any(record.address == "0.0.0.0" for record in answer["records"])


async def _ask_quad9(domain: str) -> bool:
    if not (await look_up(_quad9, domain, "A"))["missing"]:
        return False
    # Quad9 says "no such domain" both for blocked names and for names that do not exist.
    return not (await look_up(_unfiltered, domain, "A"))["missing"]


async def _ask_spamhaus(domain: str) -> bool:
    """Spamhaus needs a free Data Query Service key for this kind of use."""
    answer = await look_up(_unfiltered, f"{domain}.{settings.SPAMHAUS_DQS_KEY}.dbl.dq.spamhaus.net", "A")
    addresses = [record.address for record in answer["records"]]
    if any(address.startswith("127.255.255.") for address in addresses):
        raise RuntimeError("Spamhaus refused the key")
    return any(re.fullmatch(r"127\.0\.1\.\d+", address) and address != "127.0.1.255" for address in addresses)


async def check_threat_feeds(domain: str) -> dict:
    feeds = {"Cloudflare": _ask_cloudflare, "Quad9": _ask_quad9}
    if settings.SPAMHAUS_DQS_KEY:
        feeds["Spamhaus"] = _ask_spamhaus
    name = to_ascii(domain)
    answers = dict(zip(feeds, await asyncio.gather(*(ask(name) for ask in feeds.values()), return_exceptions=True)))
    asked = [feed for feed, answer in answers.items() if not isinstance(answer, BaseException)]
    if not asked:
        raise RuntimeError("No threat feed answered")
    listed_by = [feed for feed in asked if answers[feed]]
    return {"domain": domain, "asked": asked, "listedBy": listed_by, "listed": bool(listed_by)}
