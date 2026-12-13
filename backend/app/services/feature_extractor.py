import re
import math
from urllib.parse import urlparse

_BRAND_OR_SENSITIVE_TOKENS = (
    'paypal', 'apple', 'microsoft', 'google', 'amazon', 'facebook', 'fb',
    'netflix', 'zoho', 'bank', 'login', 'verify', 'secure', 'account',
    'update', 'confirm',
)

_FREE_HOSTING_PROVIDERS = (
    'ucoz.com', '000webhostapp.com', 'blogspot.com', 'weebly.com',
    'wixsite.com', 'github.io', 'herokuapp.com', 'netlify.app',
    'vercel.app', 'duckdns.org', 'ngrok.io',
)

_SECOND_LEVEL_CCTLDS = {'co', 'com', 'org', 'net', 'gov', 'edu', 'ac', 'info'}


def _split_domain_parts(host):
    parts = [p for p in host.split('.') if p]
    if len(parts) >= 3 and len(parts[-1]) == 2 and parts[-2] in _SECOND_LEVEL_CCTLDS:
        reg_root_label = parts[-3]
        subdomain = '.'.join(parts[:-3])
    elif len(parts) >= 2:
        reg_root_label = parts[-2]
        subdomain = '.'.join(parts[:-2])
    else:
        reg_root_label = host
        subdomain = ''
    return subdomain, reg_root_label


def calculate_entropy(text):
    if not text: return 0
    entropy = 0
    for x in set(text):
        p_x = float(text.count(x)) / len(text)
        entropy += - p_x * math.log2(p_x)
    return entropy

def extract_features(url):
    url = str(url).lower()
    parsed = urlparse(url)
    domain = parsed.netloc or parsed.path.split('/')[0]

    features = []
    
    # --- The Original 10 Features ---
    features.append(len(url))                                     # 1. URL Length
    features.append(url.count('.'))                               # 2. Number of Dots
    features.append(url.count('-'))                               # 3. Number of Hyphens
    features.append(url.count('@'))                               # 4. Number of @ Symbols
    features.append(sum(c.isdigit() for c in url))                # 5. Number of Digits
    features.append(1 if url.startswith("https") else 0)          # 6. HTTPS Presence
    
    ip_pattern = r'^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$'
    features.append(1 if re.match(ip_pattern, domain) else 0)     # 7. IP in Domain
    
    features.append(calculate_entropy(domain))                    # 8. Domain Entropy
    
    suspicious_words = ['login', 'verify', 'update', 'secure', 'bank', 'account', 'auth', 'cmd', 'admin', 'payment']
    features.append(sum(1 for word in suspicious_words if word in url)) # 9. Suspicious Keywords
    
    features.append(len(parsed.path))                             # 10. Path Length

    # --- THE NEW V2 AGGRESSIVE FEATURES ---
    
    # 11. Suspicious TLDs (Cheap/Free domains heavily abused by hackers)
    cheap_tlds = ['.xyz', '.top', '.tk', '.biz', '.info', '.club', '.online', '.site']
    features.append(1 if any(domain.endswith(tld) for tld in cheap_tlds) else 0)
    
    # 12. Directory Depth (How deeply buried is the page?)
    features.append(parsed.path.count('/'))
    
    # 13. Query Parameter Length (Catches massively long ?token=... strings)
    features.append(len(parsed.query))
    
    # 14. URL Shortener Detection
    shorteners = ['bit.ly', 'tinyurl', 'goo.gl', 't.co', 'ow.ly', 'is.gd', 'buff.ly']
    features.append(1 if any(short in domain for short in shorteners) else 0)
    
    # 15. Redirection Tricks (Double slashes in the path)
    features.append(1 if '//' in parsed.path else 0)

    # --- THE V3 ELITE FEATURES ---
    
    # 16. Subdomain Count (More subdomains = higher risk of smuggling)
    subdomains = domain.split('.')
    # Exclude 'www' and the TLD
    features.append(max(0, len(subdomains) - 2) if len(subdomains) > 2 else 0)
    
    # 17. Punycode Detection (Detects "homograph" attacks like googlė.com)
    features.append(1 if "xn--" in domain else 0)
    
    # 18. Digit Ratio in Domain (Random looking domains often have many numbers)
    features.append(sum(c.isdigit() for c in domain) / len(domain) if len(domain) > 0 else 0)
    
    # 19. Non-Standard Port Usage
    features.append(1 if parsed.port and parsed.port not in [80, 443] else 0)
    
    # 20. Tilde Presence (Common in legacy personal sites and phishing kits)
    features.append(1 if '~' in url else 0)

    # --- V4 HIGH-SIGNAL PHISHING KIT FEATURES ---
    host = domain.split(':')[0]
    subdomain, reg_root_label = _split_domain_parts(host)
    path_str = parsed.path

    # 21. Brand or sensitive action token in subdomain or path (excluding registered root domain)
    has_brand_sub_or_path = any(
        token != reg_root_label and (token in subdomain or token in path_str)
        for token in _BRAND_OR_SENSITIVE_TOKENS
    )
    features.append(1 if has_brand_sub_or_path else 0)

    # 22. Free hosting / dynamic DNS provider
    is_free_host = any(
        host == provider or host.endswith('.' + provider)
        for provider in _FREE_HOSTING_PROVIDERS
    )
    features.append(1 if is_free_host else 0)

    # Return all 22 features for classification
    return features