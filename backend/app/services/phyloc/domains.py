from typing import NamedTuple

import idna

# Second-level labels that registries sell names under, as in example.co.uk or example.ac.in.
_SHARED_SECOND_LEVEL = {"co", "com", "net", "org", "ac", "edu", "gov", "gob", "nic", "or", "ne", "go", "gen", "ind", "firm"}


class DomainParts(NamedTuple):
    registrable: str
    name: str
    tld: str
    sub: list


def split_domain(domain: str) -> DomainParts:
    """mail.example.co.uk -> registrable example.co.uk, name example, tld uk, sub [mail]"""
    labels = domain.lower().removesuffix(".").split(".")
    tld = labels[-1]
    wide = len(labels) > 2 and len(tld) == 2 and labels[-2] in _SHARED_SECOND_LEVEL
    keep = min(len(labels), 3 if wide else 2)
    return DomainParts(".".join(labels[-keep:]), labels[-keep], tld, labels[:-keep])


def to_ascii(domain: str) -> str:
    """The form that name servers and registries understand: bücher.de -> xn--bcher-kva.de"""
    try:
        return idna.encode(domain, uts46=True).decode("ascii")
    except idna.IDNAError:
        return domain


def to_unicode(domain: str) -> str:
    """The form that people see: xn--bcher-kva.de -> bücher.de"""
    try:
        return idna.decode(domain, uts46=True)
    except (idna.IDNAError, UnicodeError):
        return domain


# Mail providers anyone can open an account at. Being here says nothing about the person.
FREE_MAIL = {
    "gmail.com", "googlemail.com", "outlook.com", "hotmail.com", "live.com", "msn.com", "hotmail.co.uk", "hotmail.fr", "outlook.fr", "outlook.de",
    "yahoo.com", "ymail.com", "rocketmail.com", "yahoo.co.uk", "yahoo.co.in", "yahoo.fr", "yahoo.co.jp", "aol.com",
    "icloud.com", "me.com", "mac.com", "proton.me", "protonmail.com", "pm.me", "zoho.com", "zohomail.com", "fastmail.com",
    "tuta.io", "tutanota.com", "hey.com", "mail.com", "gmx.com", "gmx.de", "gmx.net", "web.de", "t-online.de", "mail.ru", "yandex.ru", "yandex.com",
    "qq.com", "163.com", "126.com", "naver.com", "daum.net", "rediffmail.com", "orange.fr", "free.fr", "laposte.net", "libero.it", "comcast.net", "verizon.net", "att.net",
}
