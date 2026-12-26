import asyncio
import re
from functools import cache

import dns.asyncresolver
import dns.exception
import dns.name
import dns.resolver

from app.services.phyloc.domains import split_domain, to_ascii


def resolver_at(*addresses: str) -> dns.asyncresolver.Resolver:
    resolver = dns.asyncresolver.Resolver(configure=not addresses)
    if addresses:
        resolver.nameservers = list(addresses)
    resolver.timeout = 2.5
    resolver.lifetime = 5
    return resolver


async def look_up(resolver, domain: str, kind: str) -> dict:
    """"No such record" is an answer. A timeout or a server failure is not, so that raises."""
    try:
        answer = await resolver.resolve(dns.name.from_text(f"{domain}."), kind)
        return {"records": list(answer), "missing": False}
    except dns.resolver.NoAnswer:
        return {"records": [], "missing": False}
    except dns.resolver.NXDOMAIN:
        return {"records": [], "missing": True}


@cache
def _system():
    return resolver_at()


@cache
def _backup():
    return resolver_at("1.1.1.1", "8.8.8.8")


async def _ask(domain: str, kind: str) -> dict:
    """Puts the question to the system's resolver, then to public ones before giving up."""
    error = "No answer"
    for resolver in (_system, _backup):
        try:
            return {"known": True, **await look_up(resolver(), domain, kind)}
        except (dns.exception.DNSException, OSError) as failure:
            error = type(failure).__name__
    return {"known": False, "records": [], "missing": False, "error": error}


async def _check_mx(domain: str) -> dict:
    answer = await _ask(domain, "MX")
    if not answer["known"]:
        # None means nobody could tell us, which is not the same as having none.
        return {"hasMx": None, "mxRecords": [], "error": answer["error"]}
    found = [{"exchange": str(record.exchange).rstrip("."), "priority": record.preference} for record in answer["records"]]
    usable = sorted((record for record in found if record["exchange"]), key=lambda record: record["priority"])
    return {
        "hasMx": bool(usable),
        "mxRecords": usable,
        # A single empty record is how a domain says it never accepts mail (RFC 7505).
        "refusesMail": bool(found) and not usable,
        "domainExists": not answer["missing"],
    }


async def _check_domain(domain: str) -> dict:
    v4, v6 = await asyncio.gather(_ask(domain, "A"), _ask(domain, "AAAA"))
    return {
        "hasARecord": bool(v4["records"]),
        "hasAAAARecord": bool(v6["records"]),
        "ipv4": [record.address for record in v4["records"]],
        "ipv6": [record.address for record in v6["records"]],
    }


def _texts(answer: dict) -> list:
    return [b"".join(record.strings).decode("utf-8", "replace") for record in answer["records"]]


def read_sender_rules(txt: list, dmarc: list) -> dict:
    spf = next((record for record in txt if re.match(r"v=spf1(\s|$)", record, re.IGNORECASE)), None)
    rule = next((record for record in dmarc if re.match(r"v=DMARC1", record, re.IGNORECASE)), None)
    ending = re.search(r"[-~?+]?all\b", spf, re.IGNORECASE) if spf else None
    policy = re.search(r";\s*p\s*=\s*(\w+)", rule, re.IGNORECASE) if rule else None
    return {
        "spf": {"ending": ending.group(0).lower() if ending else None} if spf else None,
        "dmarc": {"policy": policy.group(1).lower() if policy else "none"} if rule else None,
    }


async def _check_sender_rules(domain: str) -> dict:
    """SPF lists who may send for a domain. DMARC says what to do with mail that fails.

    Together they decide how easily someone else could forge this sender.
    """
    registrable = split_domain(domain).registrable
    names = [f"_dmarc.{domain}"] + ([f"_dmarc.{registrable}"] if registrable != domain else [])
    txt, *dmarc = await asyncio.gather(_ask(domain, "TXT"), *(_ask(name, "TXT") for name in names))
    rules = read_sender_rules(_texts(txt), [text for answer in dmarc for text in _texts(answer)])
    return {"known": txt["known"] and dmarc[0]["known"], **rules}


async def analyze_dns(domain: str) -> dict:
    name = to_ascii(domain)
    mx, records, rules = await asyncio.gather(_check_mx(name), _check_domain(name), _check_sender_rules(name))
    result = {"domain": domain, "dns": records, "mx": mx, "senderRules": rules, "smtp": None}
    if mx["hasMx"] is None:
        return {**result, "error": f"DNS did not answer: {mx['error']}"}
    if mx["hasMx"]:
        # Asking a mail server about a mailbox needs port 25, which our host blocks.
        result["smtp"] = {"valid": False, "mailbox": "unknown", "error": "Not possible from this server"}
    return result
