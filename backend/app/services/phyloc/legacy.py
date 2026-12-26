"""The scoring used before engine 2.

Reports saved back then keep their score, so they are still explained with the
rules that produced it. New checks use scoring.py.
"""
import re

_WEIGHTS = {"syntax": 0.05, "patterns": 0.08, "dns": 0.22, "disposable": 0.10, "emailrep": 0.15, "leakcheck": 0.15, "xposedornot": 0.15, "domain": 0.10}

_MAJOR_PROVIDERS = {
    "gmail.com", "google.com", "googlemail.com", "outlook.com", "hotmail.com", "live.com", "msn.com", "microsoft.com",
    "yahoo.com", "ymail.com", "aol.com", "icloud.com", "me.com", "mac.com", "apple.com", "protonmail.com", "proton.me", "pm.me",
    "zoho.com", "zohomail.com", "fastmail.com", "tutanota.com", "tuta.io", "hey.com", "mail.com",
    "amazon.com", "facebook.com", "meta.com", "twitter.com", "x.com", "github.com", "linkedin.com", "salesforce.com", "oracle.com",
    "ibm.com", "adobe.com", "cisco.com", "intel.com", "nvidia.com", "netflix.com", "spotify.com", "stripe.com", "shopify.com",
}
_PENALTIES = {"Suspicious top-level domain": 20, "Known high-risk pattern detected": 25, "Numeric-heavy local part": 10}


def explain_score_v1(result: dict) -> dict:
    syntax, states = result.get("syntax") or {}, result.get("scores") or {}
    if syntax.get("valid") is False:
        return _explain({"syntax": 0}, "syntax")

    domain = syntax.get("domain") or ""
    major = domain in _MAJOR_PROVIDERS
    corporate = bool(re.search(r"\.(com|org|net|edu|gov|mil|int)$", domain))
    role = 0 if major else 5 if corporate else 12
    penalty = sum(role if pattern == "Role-based email account" else _PENALTIES.get(pattern, 8) for pattern in result.get("patterns") or [])
    scores = {"syntax": 100, "patterns": 100 - min(penalty, 70), "domain": 100 if major else 70 if corporate else 40}

    dns, disposable = result.get("dns"), result.get("disposable")
    has_mail = bool(dns and (dns.get("mx") or {}).get("hasMx"))
    has_address = bool(dns and (dns.get("dns") or {}).get("hasARecord"))
    if dns and not dns.get("error"):
        score = 50 * has_mail + 20 * has_address
        scores["dns"] = max(score, 90) if major and has_mail else score
    if disposable:
        scores["disposable"] = 0 if disposable.get("isDisposable") else 100

    def answered(source: str):
        state = states.get(source)
        return state if state and not state.get("error") else None

    if reputation := answered("emailrep"):
        score = reputation.get("score", 0)
        if reputation.get("reputation") == "unknown":
            if not reputation.get("suspicious") and len(reputation.get("signals") or []) <= 1:
                score = max(score, 70)
            if major:
                score = max(score, 80)
        scores["emailrep"] = score
    if leaks := answered("leakcheck"):
        scores["leakcheck"] = 100 - leaks.get("score", 0)
    if breaches := answered("xposedornot"):
        scores["xposedornot"] = 100 - round(breaches.get("score", 0) * (0.2 if major else 0.6 if corporate else 1))

    cap = "disposable" if disposable and disposable.get("isDisposable") else "no_mail_server" if dns and not has_mail and not has_address else None
    return _explain(scores, cap)


def _explain(scores: dict, cap) -> dict:
    components = [
        {"id": source, "weight": weight, "score": scores.get(source), "available": source in scores}
        for source, weight in _WEIGHTS.items()
    ]
    used = [component for component in components if component["available"]]
    total = sum(component["weight"] for component in used)
    # round() sends halves to the even number, as the old engine did.
    uncapped = round(sum(component["score"] * component["weight"] for component in used) / total)
    ceiling = {"disposable": 15, "no_mail_server": 25}.get(cap, 100)
    if cap != "syntax" and uncapped <= ceiling:
        cap = None
    return {"score": min(uncapped, ceiling), "uncapped": uncapped, "cap": cap, "components": components}
