# PhishX

PhishX is a full-stack URL and email phishing detection platform built with FastAPI, Next.js 15, and scikit-learn. It evaluates suspicious URLs using 22 stateless lexical and phishing-kit features scored by a pruned 50-tree Random Forest (`6.34 MB`), cross-references domains against a local Top 10k whitelist, VirusTotal v3, and RDAP, explains risk indicators via a prompt-hardened Google Gemini analyst, and pairs with **Phyloc** (`/phyloc`)—a standalone email threat-intelligence engine that checks an address against mail servers, threat lists, domain registries, spam reports, disposable-mail lists, and breach data.

**Quick Links:** [Live App](https://phishx-app.vercel.app/) · [Phyloc Email Intelligence](https://phishx-app.vercel.app/phyloc) · [API Docs](https://phishx-vqib.onrender.com/docs) · [Launch Video (`1080p60 MP4`)](./docs/video/phishx-launch.mp4)

[![PhishX Live URL Detection & AI Analyst](./docs/screenshots/02-live-url-ai-action.png)](./docs/video/phishx-launch.mp4)

---

## Contents

- [Core Capabilities](#core-capabilities)
- [Visual Walkthrough](#visual-walkthrough)
- [Architecture](#architecture)
- [Verified ML Benchmarks](#verified-ml-benchmarks)
- [External Integrations](#external-integrations)
- [Local Setup](#local-setup)
- [API Overview](#api-overview)
- [License](#license)

---

## Core Capabilities

- **URL Phishing Detection (`/`):** Extracts 22 stateless features per URL (including `brand_in_subdomain_or_path` and `is_free_hosting` for abuse on `ucoz.com`, `000webhostapp.com`, `blogspot.com`, etc.), checks the local Top 10k domain whitelist, and streams scan progress over WebSockets (`WS /api/v1/ws/scans/{task_id}`). Guests get 1 free URL scan before sign-in is required.
- **Phyloc Email Intelligence (`/phyloc`):** Standalone email verification product that asks ten sources in parallel and computes a weighted `0–100` Trust Score: MX/SPF/DMARC records, Cloudflare and Quad9 threat lists, domain age (RDAP), StopForumSpam, lookalikes of well-known names, disposable-mail lists, address patterns, LeakCheck, XposedOrNot, and optionally EmailRep. Findings that settle the matter, such as a threat listing, cap the score, and every report shows how it was reached. Words and sentences are refused. Guests get 1 free email lookup without logging in; signed-in users get their history, an overview, exports, a breach record for each address, and bulk checks of up to 250 addresses (`/api/v1/phyloc/bulk-jobs`).
- **Gemini Live AI Analyst (`/api/v1/chat/message`):** Post-scan conversational threat analyst built with `langchain-google-genai`, guarded by regex jailbreak detection, input/history length bounds, and system-prompt leakage checks.
- **CyberPulse (`/api/v1/news/`):** Proxied and 10-minute-cached cybersecurity news feed sourced from the Hacker News Firebase API.
- **SecOps Webhooks & Extension:** Outbound phishing alerts to Slack, Microsoft Teams, and Discord webhooks, plus a 15-day OTP-verified trial flow (`/api/v1/trial`) for the Chromium extension.

---

## Visual Walkthrough

| Hook & Threat Scenarios | Architecture & Bento Proof |
| :---: | :---: |
| ![Hook: Everyday Phishing Gaps](./docs/screenshots/01-hook-problem-stack.png) | ![Three-Layer Architecture Proof](./docs/screenshots/03-bento-architecture-proof.png) |
| **Before vs. After Static Blocklists** | **Ecosystem & Phyloc Portal** |
| ![Before vs After Comparison](./docs/screenshots/04-before-after-comparison.png) | ![Ecosystem and Phyloc Portal](./docs/screenshots/05-ecosystem-phyloc-portal.png) |

---

## Architecture

```
Next.js 15 Frontend (phishx-frontend)
  ├── /        → ScanPanel (URL input, WebSocket progress, Gemini Live AI chat)
  └── /phyloc  → Phyloc Email Intelligence (src/phyloc: 1 free guest check, Overview, Bulk check, History, Export)
        │
        ▼  HTTPS / WebSockets / HttpOnly JWT Cookies
FastAPI Backend (backend/app)
  ├── ML Engine       → Top 10k Whitelist → 22-Feature Extractor → 50-Tree Random Forest
  ├── Phyloc Service  → DNS + threat lists + RDAP + StopForumSpam + breach data → explained score
  ├── Live AI         → LangChain + Google Gemini (prompt-injection & output guards)
  ├── Threat Intel    → VirusTotal v3 + RDAP.org + Hacker News API (10m cache)
  └── Persistence     → PostgreSQL (SQLAlchemy) + Redis rate limiting (in-memory fallback)
```

---

## Verified ML Benchmarks

Evaluated directly against `model/phishing_site_urls.csv` (`507,195` deduplicated URLs after removing `42,151` duplicates from `549,346` raw rows) on a clean, untouched **80/20 stratified split** (`77.46% Safe / 22.54% Phishing`, `n = 101,439` test URLs). Only the training split was balanced via undersampling (`182,876` rows).

| Metric | Value | Notes |
| --- | --- | --- |
| **Model Configuration** | `RandomForestClassifier` | `n_estimators=50`, `max_depth=18`, `min_samples_leaf=5`, `scikit-learn==1.9.0` |
| **Precision (Phishing)** | `0.753734` | Evaluated on natural imbalanced test set |
| **Recall (Phishing)** | `0.763823` | `TP=17,461`, `FP=5,705`, `TN=72,874`, `FN=5,399` |
| **F1-Score (Phishing)** | `0.758745` | `5-Fold Stratified CV F1: 0.759917 ± 0.002094` |
| **PR-AUC** | `0.861391` | `average_precision_score` on held-out test set |
| **OOB Score (`oob_score_`)** | `0.845945` | Computed during training |
| **FPR at ≥ 95% Recall** | `34.59%` | At probability threshold `0.299260` |
| **Inference Latency** | `23.08 ms` mean (`34.99 ms` p95) | 1,000 sequential single-row `model.predict()` calls |
| **Feature Extraction Latency** | `0.0321 ms` mean (`0.0509 ms` p95) | 1,000 sequential single-URL `extract_features()` calls |
| **Serialized Model Footprint** | `6.3412 MB` | `joblib.dump(..., compress=3)` (`model/phishing_model.pkl`) |

Top 5 features by test-set permutation importance: `num_digits`, `dir_depth`, `num_dots`, `suspicious_keywords`, `brand_in_subdomain_or_path`.

---

## External Integrations

| Service | Purpose | Location |
| --- | --- | --- |
| **Google Gemini** (`langchain-google-genai`) | Post-scan threat explanations & interactive chat | [live_ai.py](./backend/app/services/live_ai.py) |
| **VirusTotal API v3** | URL reputation cross-referencing | [phishx_tools.py](./backend/app/services/tools/phishx_tools.py) |
| **RDAP.org** | Domain registration age lookup | [worker.py](./backend/app/worker.py) |
| **Cloudflare 1.1.1.2 / Quad9** (Spamhaus with a free key) | Whether an email domain is on a phishing or malware list | [threatfeeds.py](./backend/app/services/phyloc/sources/threatfeeds.py) |
| **Domain registries (RDAP)** | Age of an email domain | [registration.py](./backend/app/services/phyloc/sources/registration.py) |
| **StopForumSpam** | Spam reports, looked up by MD5 so the address is never sent | [stopforumspam.py](./backend/app/services/phyloc/sources/stopforumspam.py) |
| **DeBounce / Kickbox** | Disposable email domains missing from the built-in lists | [disposable.py](./backend/app/services/phyloc/sources/disposable.py) |
| **LeakCheck / XposedOrNot** | Which breaches an address appears in | [leakcheck.py](./backend/app/services/phyloc/sources/leakcheck.py), [xposedornot.py](./backend/app/services/phyloc/sources/xposedornot.py) |
| **EmailRep** (needs a key) | Email reputation | [emailrep.py](./backend/app/services/phyloc/sources/emailrep.py) |
| **Hacker News Firebase API** | CyberPulse cybersecurity news feed | [news.py](./backend/app/api/v1/endpoints/news.py) |
| **Google OAuth 2.0 / SendGrid / Razorpay** | OAuth login, transactional email, and subscriptions | [auth.py](./backend/app/api/v1/endpoints/auth.py), [email.py](./backend/app/services/email.py), [payments.py](./backend/app/api/v1/endpoints/payments.py) |

---

## Local Setup

### 1. Backend (FastAPI, Python 3.13)

```bash
cd backend
python -m venv venv
# Windows: .\venv\Scripts\activate  |  macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Frontend (Next.js 15)

```bash
cd phishx-frontend
npm install
npm run dev
```

Open `http://localhost:5173` for PhishX and `http://localhost:5173/phyloc` for Phyloc.

### 3. Retrain the ML Model (Optional)

```bash
python model/train_model.py
```

---

## API Overview

All routes are mounted under `/api/v1` in [api.py](./backend/app/api/v1/api.py) (interactive docs at `/docs`):

- **Auth:** `/api/v1/auth` (`/login`, `/register`, `/logout`, `/verify`, `/google/login`, `/callback`, `/forgot-password`, `/reset-password`)
- **Users:** `/api/v1/users` (`/me`, `/api-keys`, `/alerts`)
- **URL Scans & WebSockets:** `/api/v1/scans` (`/predict`, `/advanced`, `/history`, `/{scan_id}`) and `WS /api/v1/ws/scans/{task_id}`
- **Live AI Chat:** `/api/v1/chat/message`
- **Phyloc Email Intelligence:** `/api/v1/phyloc` (`/lookups`, `/bulk-jobs`, `/dashboard`, `/breaches`, `/providers`, `/health`)
- **Payments, Trial, News, Feedback, Contact, Admin:** `/api/v1/payments`, `/api/v1/trial`, `/api/v1/news`, `/api/v1/feedback`, `/api/v1/contact`, `/api/v1/admin`

---

## License

Licensed under [PolyForm Noncommercial 1.0.0](./LICENSE).
