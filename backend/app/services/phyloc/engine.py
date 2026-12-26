"""Checks one address against every source at once and explains the score."""
import asyncio
import logging
import time
from datetime import datetime, timezone

from app.core.config import settings
from app.services.phyloc.address import check_syntax
from app.services.phyloc.domains import FREE_MAIL, split_domain, to_ascii
from app.services.phyloc.legacy import explain_score_v1
from app.services.phyloc.lookalike import check_lookalike
from app.services.phyloc.patterns import analyze_patterns
from app.services.phyloc.scoring import ENGINE, explain_score, get_verdict
from app.services.phyloc.sources.disposable import check_disposable
from app.services.phyloc.sources.dns import analyze_dns
from app.services.phyloc.sources.emailrep import query_emailrep, score_emailrep
from app.services.phyloc.sources.leakcheck import query_leakcheck
from app.services.phyloc.sources.registration import check_registration
from app.services.phyloc.sources.stopforumspam import check_spam_reports
from app.services.phyloc.sources.threatfeeds import check_threat_feeds
from app.services.phyloc.sources.xposedornot import query_xposedornot

logger = logging.getLogger(__name__)

_DAY = 24 * 60 * 60
_CACHE_SIZE = 500
_cache = {}


async def analyze_email(email: str, fresh: bool = False, on_source=lambda component: None) -> dict:
    """fresh asks every source again. on_source gets a scored component as soon as its source has answered."""
    started = time.monotonic()
    kept = _cache.get(email)
    if kept and not fresh and started - kept[0] < _DAY:
        _report_all(kept[1], on_source)
        return {**kept[1], "cached": True}

    result = {
        "email": email,
        "engine": ENGINE,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "syntax": check_syntax(email),
        "patterns": [],
        "dns": None,
        "registration": None,
        "threatfeeds": None,
        "spamreports": None,
        "lookalike": None,
        "disposable": None,
        "leakcheck": None,
        "xposedornot": None,
        "emailrep": None,
        "scores": {},
        "signals": [],
    }
    if not result["syntax"]["valid"]:
        return _finish(result, started, on_source)

    local, domain = result["syntax"]["local"], result["syntax"]["domain"]
    mailbox = f"{local}@{to_ascii(domain)}"

    def report(source: str):
        on_source(next(component for component in explain_score(result)["components"] if component["id"] == source))

    async def ask(source: str, work):
        """A failure is kept as an error, so the score can leave that source out."""
        try:
            result[source] = await work
        except Exception as error:
            result[source] = _no_answer(source, error)
        report(source)

    async def ask_people(source: str, work, score=lambda answer: {}):
        """Breach and reputation sources keep their state under scores, because finding nothing is also an answer."""
        try:
            answer = await work
            result[source], result["scores"][source] = answer, score(answer)
        except Exception as error:
            result["scores"][source] = _no_answer(source, error)
        report(source)

    # These need no network.
    result["patterns"] = analyze_patterns(local, domain)
    result["lookalike"] = check_lookalike(local, domain)
    report("patterns")

    mail = asyncio.create_task(ask("dns", analyze_dns(domain)))

    async def mail_servers():
        await mail
        return (result["dns"].get("mx") or {}).get("mxRecords") or []

    work = [
        mail,
        ask("threatfeeds", check_threat_feeds(domain)),
        ask("spamreports", check_spam_reports(mailbox)),
        ask("disposable", check_disposable(domain, mail_servers)),
        ask_people("leakcheck", query_leakcheck(mailbox)),
        ask_people("xposedornot", query_xposedornot(mailbox)),
    ]
    if domain in FREE_MAIL:
        report("registration")
    else:
        work.append(ask("registration", check_registration(split_domain(domain).registrable)))
    if settings.EMAILREP_API_KEY:
        work.append(ask_people("emailrep", query_emailrep(mailbox), score_emailrep))
    else:
        result["scores"]["emailrep"] = {"error": "No API key set", "needsKey": True}
        report("emailrep")
    await asyncio.gather(*work)
    # How a lookalike counts depends on the domain's age, so it is reported last.
    report("lookalike")

    _finish(result, started)
    if _is_complete(result):
        if len(_cache) >= _CACHE_SIZE:
            _cache.pop(next(iter(_cache)))
        _cache[email] = (time.monotonic(), result)
    return result


def _no_answer(source: str, error: Exception) -> dict:
    """The reason goes to the log. People reading the report only need to know that there was no answer."""
    logger.warning("Phyloc got no answer from %s: %s %s", source, type(error).__name__, error)
    return {"error": "No answer"}


def _finish(result: dict, started: float, on_source=None) -> dict:
    breakdown = explain_score(result)
    verdict = get_verdict(breakdown["score"])
    result.update(
        breakdown=breakdown,
        trustScore=breakdown["score"],
        verdict=verdict,
        riskLevel=verdict,
        signals=collect_signals(result),
        executionTimeMs=round((time.monotonic() - started) * 1000),
    )
    if on_source:
        _report_all(result, on_source)
    return result


def _report_all(result: dict, on_source):
    for component in result["breakdown"]["components"]:
        on_source(component)


def _is_complete(result: dict) -> bool:
    """An answer with gaps in it is not kept, so the next check can fill them."""
    no_dates = (result["registration"] or {}).get("supported") is False
    return all(
        component["available"] or component["id"] == "emailrep" or (component["id"] == "registration" and no_dates)
        for component in result["breakdown"]["components"]
    )


def with_breakdown(analysis: dict) -> dict:
    """Reports saved before engine 2 are explained with the rules that scored them."""
    if analysis.get("breakdown"):
        return analysis
    breakdown = explain_score_v1(analysis)
    return {**analysis, "breakdown": {**breakdown, "score": analysis.get("trustScore", breakdown["score"])}}


def summarize(analysis: dict) -> dict:
    """Lists only need the headline of an analysis."""
    leakcheck, xposed = analysis.get("leakcheck") or {}, analysis.get("xposedornot") or {}
    breaches = max(len(xposed.get("breaches") or []), leakcheck.get("breachCount") or len(leakcheck.get("sources") or []))
    return {
        "email": analysis.get("email"),
        "trustScore": analysis.get("trustScore"),
        "verdict": analysis.get("verdict"),
        "signals": analysis.get("signals") or [],
        "breachCount": analysis.get("breachCount", breaches),
        "createdAt": analysis.get("createdAt") or analysis.get("timestamp"),
    }


_PATTERN_SIGNALS = {
    "Role-based email account": "ROLE_ACCOUNT",
    "Role name at a free mail provider": "ROLE_AT_FREE_MAIL",
    "Suspicious top-level domain": "SUSPICIOUS_TLD",
    "Throwaway name": "HIGH_RISK_PATTERN",
    "Random-looking name": "RANDOM_NAME",
    "Numeric-heavy local part": "NUMERIC_HEAVY",
    "Dotted to look different": "DOTTED_GMAIL",
}


def collect_signals(result: dict) -> list:
    if not result["syntax"]["valid"]:
        return ["INVALID_SYNTAX"]

    def part(name: str) -> dict:
        return result.get(name) or {}

    dns, registration, lookalike = part("dns"), part("registration"), part("lookalike")
    mx, rules, age = dns.get("mx") or {}, dns.get("senderRules") or {}, registration.get("ageDays")
    reputation, breaches = part("emailrep"), part("xposedornot").get("breaches") or []
    details = reputation.get("details") or {}
    near = bool(lookalike.get("match")) and (lookalike["kind"] != "typo" or not (age or 0) > 5 * 365)
    strong = lookalike.get("strength") == "strong"

    signals = [_PATTERN_SIGNALS[pattern] for pattern in result["patterns"]]
    checks = {
        "THREAT_LISTED": part("threatfeeds").get("listed"),
        "SPAM_REPORTED": part("spamreports").get("reported"),
        "DISPOSABLE_EMAIL": part("disposable").get("isDisposable"),
        "LOOKALIKE": near and strong,
        "LOOKALIKE_POSSIBLE": near and not strong,
        "DOMAIN_ON_HOLD": registration.get("onHold"),
        "NEW_DOMAIN": age is not None and age < 30,
        "YOUNG_DOMAIN": age is not None and 30 <= age < 365,
        "HAS_MX_RECORD": mx.get("hasMx"),
        "NO_MX_RECORD": mx.get("hasMx") is False,
        "SMTP_UNVERIFIED": mx.get("hasMx"),
        "EASY_TO_FORGE": mx.get("hasMx") and rules.get("known") and not rules.get("spf") and not rules.get("dmarc"),
        "CREDENTIALS_LEAKED": details.get("credentials_leaked"),
        "MALICIOUS_ACTIVITY": details.get("malicious_activity"),
        "SPAM_SOURCE": details.get("spam"),
        "SUSPICIOUS_REPUTATION": reputation.get("suspicious"),
        "DATA_BREACH_DETECTED": part("leakcheck").get("found"),
        "BREACH_CONFIRMED": part("xposedornot").get("found"),
        "PLAINTEXT_PASSWORD_EXPOSED": any(breach.get("passwordRisk") == "plaintext" for breach in breaches),
    }
    return signals + [signal for signal, raised in checks.items() if raised]


def list_sources() -> list:
    """What is connected, for the settings page."""
    feeds = "Cloudflare, Quad9 and Spamhaus" if settings.SPAMHAUS_DQS_KEY else "Cloudflare and Quad9"
    return [
        {"id": "dns", "name": "Mail server lookup", "status": "active"},
        {"id": "threatfeeds", "name": feeds, "status": "active"},
        {"id": "registration", "name": "Domain registries", "status": "active"},
        {"id": "spamreports", "name": "StopForumSpam", "status": "active"},
        {"id": "disposable", "name": "Disposable address lists", "status": "active"},
        {"id": "leakcheck", "name": "LeakCheck", "status": "active"},
        {"id": "xposedornot", "name": "XposedOrNot", "status": "active"},
        {"id": "emailrep", "name": "EmailRep", "status": "active" if settings.EMAILREP_API_KEY else "needs_key"},
    ]
