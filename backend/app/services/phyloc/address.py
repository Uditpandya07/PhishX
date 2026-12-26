"""What counts as an email address. src/phyloc/lib/address.js has the same rules for the page."""
import re

_NOT_ONE = "That is not an email address. One looks like name@company.com."
_LOCAL_SYMBOLS = set(".!#$%&'*+/=?^_`{|}~-")


def _bad(error: str) -> dict:
    return {"valid": False, "error": error}


def _is_label(label: str) -> bool:
    return (
        0 < len(label) <= 63
        and not label.startswith("-")
        and not label.endswith("-")
        and all(char.isalnum() or char == "-" for char in label)
    )


def check_syntax(email: str) -> dict:
    parts = str(email).split("@")
    if len(parts) != 2 or not all(parts) or re.search(r"\s", email):
        return _bad(_NOT_ONE)
    local, domain = parts[0], parts[1].lower().removesuffix(".")
    if not all(char.isalnum() or char in _LOCAL_SYMBOLS for char in local):
        return _bad(_NOT_ONE)
    if len(local) > 64:
        return _bad("The part before the @ is too long. The limit is 64 characters.")
    if len(domain) > 253:
        return _bad("The domain is too long. The limit is 253 characters.")
    if local.startswith(".") or local.endswith(".") or ".." in local:
        return _bad("The part before the @ has a dot in the wrong place.")
    labels = domain.split(".")
    if not all(_is_label(label) for label in labels):
        return _bad(_NOT_ONE)
    if len(labels) < 2:
        return _bad("The domain needs an ending, such as .com.")
    ending = labels[-1]
    if not (re.fullmatch(r"xn--[a-z0-9-]+", ending) or (len(ending) >= 2 and ending.isalpha())):
        return _bad(_NOT_ONE)
    return {"valid": True, "local": local, "domain": domain}


def read_address(text) -> str:
    """Takes what was typed or pasted. Mail apps copy addresses as "Maria Lopez <maria@company.com>"."""
    address = str(text or "").strip()
    if address.endswith(">") and address.count("<") == address.count(">") == 1:
        address = address[address.index("<") + 1 : -1].strip() or address
    if address.lower().startswith("mailto:"):
        address = address[len("mailto:"):]
    return address.lower()
