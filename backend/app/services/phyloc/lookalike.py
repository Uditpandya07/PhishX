"""Whether an address borrows a well-known name it has no right to."""
import re
import unicodedata

from app.services.phyloc.domains import FREE_MAIL, split_domain, to_unicode

# Names that phishing most often borrows, with the domains their owners really use.
_BRANDS = {
    "paypal": ["paypal.com", "paypal.me"], "microsoft": ["microsoft.com", "microsoftonline.com"], "office365": ["office365.com", "office.com"],
    "outlook": ["outlook.com"], "onedrive": ["onedrive.com"], "sharepoint": ["sharepoint.com"], "google": ["google.com", "googlemail.com"],
    "gmail": ["gmail.com"], "apple": ["apple.com"], "icloud": ["icloud.com"],
    "amazon": ["amazon.com", "amazon.co.uk", "amazon.in", "amazon.de", "amazon.co.jp", "amazon.fr"], "facebook": ["facebook.com", "facebookmail.com"],
    "instagram": ["instagram.com"], "whatsapp": ["whatsapp.com"], "telegram": ["telegram.org"], "linkedin": ["linkedin.com"], "twitter": ["twitter.com"],
    "tiktok": ["tiktok.com"], "snapchat": ["snapchat.com"], "netflix": ["netflix.com"], "spotify": ["spotify.com"],
    "dropbox": ["dropbox.com", "dropboxmail.com"], "docusign": ["docusign.com", "docusign.net"], "adobe": ["adobe.com"],
    "steam": ["steampowered.com", "steamcommunity.com"], "steamcommunity": ["steamcommunity.com"], "roblox": ["roblox.com"],
    "discord": ["discord.com", "discordapp.com"], "twitch": ["twitch.tv"], "coinbase": ["coinbase.com"], "binance": ["binance.com"],
    "metamask": ["metamask.io"], "blockchain": ["blockchain.com"], "kraken": ["kraken.com"], "ledger": ["ledger.com"], "trezor": ["trezor.io"],
    "trustwallet": ["trustwallet.com"], "opensea": ["opensea.io"], "chase": ["chase.com"], "wellsfargo": ["wellsfargo.com"],
    "bankofamerica": ["bankofamerica.com"], "citibank": ["citibank.com", "citi.com"], "capitalone": ["capitalone.com"],
    "americanexpress": ["americanexpress.com"], "mastercard": ["mastercard.com"], "hsbc": ["hsbc.com", "hsbc.co.uk"],
    "barclays": ["barclays.co.uk", "barclays.com"], "santander": ["santander.com", "santander.co.uk"],
    "lloydsbank": ["lloydsbank.com", "lloydsbank.co.uk"], "natwest": ["natwest.com"], "revolut": ["revolut.com"], "monzo": ["monzo.com"],
    "creditagricole": ["credit-agricole.fr"], "societegenerale": ["societegenerale.fr", "societegenerale.com"],
    "bnpparibas": ["bnpparibas.com", "bnpparibas.net"], "ing": ["ing.com", "ing.nl", "ing.de"], "rabobank": ["rabobank.nl", "rabobank.com"],
    "commerzbank": ["commerzbank.de", "commerzbank.com"], "sparkasse": ["sparkasse.de"], "volksbank": ["volksbank.de"], "postbank": ["postbank.de"],
    "sbi": ["sbi.co.in", "onlinesbi.sbi"], "hdfcbank": ["hdfcbank.com", "hdfcbank.net"], "icicibank": ["icicibank.com"], "axisbank": ["axisbank.com"],
    "paytm": ["paytm.com"], "phonepe": ["phonepe.com"], "flipkart": ["flipkart.com"], "razorpay": ["razorpay.com"], "irctc": ["irctc.co.in"],
    "aadhaar": ["uidai.gov.in"], "stripe": ["stripe.com"], "shopify": ["shopify.com"], "ebay": ["ebay.com", "ebay.co.uk", "ebay.de"],
    "walmart": ["walmart.com"], "alibaba": ["alibaba.com"], "aliexpress": ["aliexpress.com"], "booking": ["booking.com"], "airbnb": ["airbnb.com"],
    "uber": ["uber.com"], "dhl": ["dhl.com", "dhl.de"], "fedex": ["fedex.com"], "usps": ["usps.com"], "royalmail": ["royalmail.com"],
    "hermes": ["hermesworld.com"], "correos": ["correos.es"], "laposte": ["laposte.fr", "laposte.net"], "swisspost": ["post.ch"],
    "auspost": ["auspost.com.au"], "vodafone": ["vodafone.com", "vodafone.co.uk", "vodafone.de"], "verizon": ["verizon.com", "verizon.net"],
    "tmobile": ["t-mobile.com"], "comcast": ["comcast.com", "comcast.net"], "xfinity": ["xfinity.com"], "github": ["github.com"],
    "gitlab": ["gitlab.com"], "slack": ["slack.com"], "zoom": ["zoom.us", "zoom.com"], "godaddy": ["godaddy.com"], "namecheap": ["namecheap.com"],
    "cloudflare": ["cloudflare.com"], "oracle": ["oracle.com"], "salesforce": ["salesforce.com"], "openai": ["openai.com"],
    "chatgpt": ["chatgpt.com", "openai.com"], "norton": ["norton.com"], "mcafee": ["mcafee.com"], "samsung": ["samsung.com"], "allegro": ["allegro.pl"],
    "kleinanzeigen": ["kleinanzeigen.de"], "olx": ["olx.com", "olx.pl", "olx.in"], "vinted": ["vinted.com", "vinted.fr"],
}

# Words phishing puts next to a borrowed name.
_LURES = {
    "account", "accounts", "alert", "alerts", "auth", "billing", "bonus", "case", "center", "claim", "client", "confirm", "customer", "delivery", "desk",
    "gift", "help", "helpdesk", "id", "info", "invoice", "limited", "live", "locked", "login", "logon", "mail", "members", "message", "my", "notice",
    "notification", "official", "online", "order", "parcel", "pay", "payment", "payments", "portal", "recover", "recovery", "refund", "restore", "review",
    "reward", "rewards", "secure", "security", "service", "services", "sign", "signin", "sso", "suspended", "support", "team", "track", "tracking",
    "unlock", "update", "updates", "user", "validate", "validation", "verification", "verify", "wallet", "web", "webmail",
}

# Letters from other alphabets that look like Latin ones.
_CONFUSABLES = {
    "а": "a", "ɑ": "a", "α": "a", "в": "b", "с": "c", "ϲ": "c", "ԁ": "d", "е": "e", "ё": "e", "һ": "h", "і": "i", "ι": "i", "ı": "i", "ј": "j", "к": "k",
    "κ": "k", "ⅼ": "l", "м": "m", "п": "n", "о": "o", "ο": "o", "σ": "o", "р": "p", "ρ": "p", "ԛ": "q", "г": "r", "ѕ": "s", "т": "t", "τ": "t", "υ": "u",
    "ν": "v", "ԝ": "w", "х": "x", "χ": "x", "у": "y", "ү": "y", "ᴢ": "z",
}
_DIGITS = {"0": "o", "1": "l", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b"}


def skeleton(text: str) -> str:
    """What a name looks like at a glance: paypa1, pаypal and paypal all come out the same."""
    plain = re.sub("[\u0300-\u036f]", "", unicodedata.normalize("NFKD", text))
    letters = "".join(_CONFUSABLES.get(letter) or _DIGITS.get(letter) or letter for letter in plain)
    return letters.replace("rn", "m").replace("vv", "w").replace("i", "l")


_LOOKS = [(name, domains, skeleton(name)) for name, domains in _BRANDS.items()]
_OFFICIAL = {domain for domains in _BRANDS.values() for domain in domains}
_LONG_LURES = [skeleton(word) for word in _LURES if len(word) > 3]


def _one_slip_apart(a: str, b: str) -> bool:
    """One letter added, dropped, changed or swapped with its neighbour."""
    if a == b or abs(len(a) - len(b)) > 1:
        return False
    start = 0
    while start < min(len(a), len(b)) and a[start] == b[start]:
        start += 1
    end_a, end_b = len(a), len(b)
    while end_a > start and end_b > start and a[end_a - 1] == b[end_b - 1]:
        end_a, end_b = end_a - 1, end_b - 1
    left, right = a[start:end_a], b[start:end_b]
    return (len(left) <= 1 and len(right) <= 1) or (len(left) == 2 and len(right) == 2 and left == right[::-1])


def check_lookalike(local: str, domain: str) -> dict:
    """strength is "strong" when nothing innocent explains the likeness, "weak" when something might."""
    registrable, _, _, sub = split_domain(domain)
    official = registrable in _OFFICIAL
    free = registrable in FREE_MAIL
    # Anyone can open an account at gmail.com, so being there proves nothing about the name before the @.
    if official and not free:
        return {"match": None, "official": official}

    shown = split_domain(to_unicode(domain)).name
    words = [word for word in shown.split("-") if word]
    spelled = shown.replace("-", "")
    look = skeleton(spelled)
    weak = None

    for name, domains, brand_look in [] if free else _LOOKS:

        def found(kind, strength):
            return {"match": name, "real": domains[0], "kind": kind, "strength": strength, "official": False}

        others = [word for word in words if word != name and skeleton(word) != brand_look]
        named = len(others) < len(words)

        if sub and f"{domains[0]}." in f"{'.'.join(sub)}.":
            return found("subdomain", "strong")
        if shown != name and look == brand_look and len(name) > 3:
            return found("hyphenated" if spelled == name else "lettering", "strong")
        if named and any(word in _LURES or re.fullmatch(r"[0-9]+", word) for word in others):
            return found("name_with_bait", "strong")
        if len(name) >= 6 and len(spelled) > len(name) and brand_look in look:
            at = look.index(brand_look)
            rest = [part for part in (look[:at], look[at + len(brand_look):]) if part]
            if any(word in part for part in rest for word in _LONG_LURES):
                return found("name_with_bait", "strong")
            weak = weak or found("name_inside", "weak")
        if len(name) >= 6 and _one_slip_apart(spelled, name):
            # Short names sit one letter away from ordinary words, as stripe does from stripes.
            if len(name) >= 8:
                return found("typo", "strong")
            weak = weak or found("typo", "weak")
        if shown == name:
            weak = weak or found("other_ending", "weak")
        elif named:
            weak = weak or found("name_inside", "weak")
    if weak:
        return weak

    # The name can also sit before the @, as in paypal-support@gmail.com.
    local_words = [word for word in re.split(r"[._+-]+", local.lower()) if word]
    for name, domains, brand_look in _LOOKS:
        if len(name) < 4:
            continue
        at = next((index for index, word in enumerate(local_words) if skeleton(word) == brand_look), None)
        if at is not None and any(index != at and word in _LURES for index, word in enumerate(local_words)):
            return {"match": name, "real": domains[0], "kind": "before_the_at", "strength": "strong", "official": False}
    return {"match": None, "official": official}
