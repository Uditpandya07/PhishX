"""Turns what the sources found into one score from 0 to 100, and keeps the working."""
import math

from app.services.phyloc.domains import FREE_MAIL

ENGINE = 2

# How much each source counts, heaviest first. They add up to 1. A source that
# did not answer is left out and the rest are scaled up to fill its place.
WEIGHTS = {
    "dns": 0.2,
    "threatfeeds": 0.17,
    "registration": 0.13,
    "spamreports": 0.12,
    "lookalike": 0.1,
    "disposable": 0.1,
    "patterns": 0.06,
    "leakcheck": 0.04,
    "xposedornot": 0.04,
    "emailrep": 0.04,
}

# Some findings settle the matter whatever the average says, so each sets a
# ceiling. The lowest one that applies wins, and the report names it.
CEILINGS = {
    "syntax": 0,
    "threat_listed": 5,
    "spam_reported": 14,
    "disposable": 14,
    "lookalike": 20,
    "no_mail_server": 25,
    "new_domain": 34,
    "spam_suspected": 45,
    "young_domain": 54,
    "lookalike_possible": 54,
}

_FIVE_YEARS = 5 * 365


def round_half_up(value: float) -> int:
    # The inner rounding keeps 57.4999999999 from being treated as less than 57.5.
    return math.floor(round(value, 6) + 0.5)


def explain_score(result: dict) -> dict:
    components = [{"id": source, "weight": weight, "score": None, "available": False} for source, weight in WEIGHTS.items()]
    if result["syntax"]["valid"] is False:
        return {"engine": ENGINE, "score": 0, "uncapped": 0, "cap": "syntax", "components": components}

    threat, spam, disposable = result.get("threatfeeds"), result.get("spamreports"), result.get("disposable")
    leakcheck, xposed, states = result.get("leakcheck"), result.get("xposedornot"), result.get("scores") or {}
    reputation = states.get("emailrep")
    scores = {
        "dns": _score_mail(result.get("dns")),
        "threatfeeds": (0 if threat["listed"] else 100) if _answered(threat) else None,
        "registration": _score_age(result),
        "spamreports": (max(0, 40 - spam["confidence"]) if spam["reported"] else 100) if _answered(spam) else None,
        "lookalike": {"strong": 0, "weak": 45}.get(_lookalike_strength(result), 100) if _answered(result.get("lookalike")) else None,
        "disposable": (0 if disposable["isDisposable"] else 100) if _answered(disposable) else None,
        "patterns": 100 - _pattern_penalty(result.get("patterns") or []),
        "leakcheck": _score_exposure(states.get("leakcheck"), leakcheck, "unknown" if "password" in ((leakcheck or {}).get("fields") or []) else "none"),
        "xposedornot": _score_exposure(states.get("xposedornot"), xposed, _worst_password((xposed or {}).get("breaches") or [])),
        "emailrep": reputation["score"] if reputation and not reputation.get("error") else None,
    }
    for component in components:
        score = scores[component["id"]]
        if score is not None:
            component.update(score=max(0, min(100, round_half_up(score))), available=True)

    used = [component for component in components if component["available"]]
    total = sum(component["weight"] for component in used)
    uncapped = round_half_up(sum(component["score"] * component["weight"] for component in used) / total)
    cap = min(_ceilings_for(result), key=CEILINGS.get, default=None)
    capped = cap is not None and CEILINGS[cap] < uncapped
    return {
        "engine": ENGINE,
        "score": CEILINGS[cap] if capped else uncapped,
        "uncapped": uncapped,
        "cap": cap if capped else None,
        "components": components,
    }


def _answered(part) -> bool:
    return bool(part) and not part.get("error")


def _age(result: dict):
    return (result.get("registration") or {}).get("ageDays")


def _is_established(result: dict) -> bool:
    return (_age(result) or 0) > _FIVE_YEARS


def _ceilings_for(result: dict) -> list:
    found = []
    dns, registration, spam = result.get("dns"), result.get("registration"), result.get("spamreports")
    if _answered(result.get("threatfeeds")) and result["threatfeeds"]["listed"]:
        found.append("threat_listed")
    if _answered(result.get("disposable")) and result["disposable"]["isDisposable"]:
        found.append("disposable")
    if _answered(dns) and dns["mx"]["hasMx"] is False:
        found.append("no_mail_server")
    if _answered(spam) and spam["reported"]:
        found.append("spam_reported" if spam["confidence"] >= 20 or spam["reports"] >= 5 else "spam_suspected")
    if _answered(result.get("lookalike")):
        strength = _lookalike_strength(result)
        if strength == "strong":
            found.append("lookalike")
        if strength == "weak" and not _is_established(result):
            found.append("lookalike_possible")
    if _answered(registration) and _age(result) is not None:
        if _age(result) < 30:
            found.append("new_domain")
        elif _age(result) < 120:
            found.append("young_domain")
    return found


def _lookalike_strength(result: dict):
    """A close spelling of a famous name is only suspicious while the domain is young.

    One that has been around for years is more likely a business with a similar name.
    """
    lookalike = result.get("lookalike") or {}
    if not lookalike.get("match"):
        return None
    if lookalike["kind"] == "typo" and (_is_established(result) or (lookalike["strength"] == "weak" and _age(result) is None)):
        return None
    return lookalike["strength"]


def _score_mail(dns):
    if not _answered(dns):
        return None
    if not dns["mx"]["hasMx"]:
        return 0
    rules = dns.get("senderRules") or {}
    dmarc = rules.get("dmarc")
    score = 62
    if rules.get("spf"):
        score += 10
    if dmarc:
        score += 10
    if dmarc and dmarc["policy"] in ("quarantine", "reject"):
        score += 10
    if rules.get("known") is False:
        score = max(score, 80)
    return max(score, 95) if dns["domain"] in FREE_MAIL else score


def _score_age(result: dict):
    if result["syntax"]["domain"] in FREE_MAIL:
        return 100
    age = _age(result)
    if not _answered(result.get("registration")) or age is None:
        return None
    if result["registration"].get("onHold"):
        return 0
    steps = ((7, 0), (30, 10), (120, 30), (365, 55), (730, 72), (1825, 88))
    return next((score for days, score in steps if age < days), 100)


_PENALTIES = {
    "Suspicious top-level domain": 40,
    "Throwaway name": 40,
    "Random-looking name": 35,
    "Role name at a free mail provider": 35,
    "Numeric-heavy local part": 20,
    "Dotted to look different": 40,
    # Normal at a company, so reported without counting against the address.
    "Role-based email account": 0,
}


def _pattern_penalty(patterns: list) -> int:
    return min(90, sum(_PENALTIES.get(pattern, 10) for pattern in patterns))


def _score_exposure(state, found, password: str):
    """Being in a breach happened to the owner. It does not make the sender hostile.

    It does make a taken-over account more likely, most of all when the password
    leaked in a readable form.
    """
    if state is None or state.get("error"):
        return None
    if not found:
        return 100
    return {"plaintext": 40, "easytocrack": 55, "unknown": 60, "hardtocrack": 68, "none": 78}.get(password, 65)


def _worst_password(breaches: list) -> str:
    risks = [breach.get("passwordRisk") for breach in breaches if any("password" in kind.lower() for kind in breach.get("exposedData") or [])]
    return next((risk for risk in ("plaintext", "easytocrack", "unknown", "hardtocrack") if risk in risks), "unknown" if risks else "none")


def get_verdict(score: int) -> str:
    for start, verdict in ((80, "Safe"), (55, "Low Risk"), (35, "Caution"), (15, "High Risk")):
        if score >= start:
            return verdict
    return "Critical Risk"
