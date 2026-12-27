# PhishX v2.0.0 - Next-Generation AI Security & Architecture Update

Welcome to the largest update in the history of PhishX! Version 2.0.0 transforms the platform from a standard web application into an enterprise-grade, real-time threat intelligence engine. 

This release includes a complete architectural overhaul to Next.js, asynchronous backend processing, advanced AI threat detection, and rigorous global legal compliance frameworks.

---

## 🌟 PhishX v3.0.0 - A New Face
- **New Website:** Every page has a new design built around one idea: walk around a link before you trust it. A 3D word on each page reads differently from the other side.
- **Check a Link:** The scanner reads an address while you type and shows who it really belongs to, with loading steps during the check and a green result when a link looks safe.
- **New Pages:** Threat intel, plans, account settings, docs, extension, developers, security and the film each have their own address.
- **Phyloc, Rebuilt:** New interface and detection engine for email addresses, one click away from the start page.
- **Motion Is Optional:** It can be switched off in the menu and the footer. The site also works on phones and in browsers without 3D.
- **Older Version:** The previous interface stays available through "View older version" in the footer.
- **Payment Window:** The browser rules now allow Razorpay's checkout window, which they blocked before.

## 🌟 PhishX v2.3.0 - Threat Intel & Observability Overhaul
- **AI Architecture Migration:** Migrated from the direct Google GenAI SDK to LangChain with LangGraph state graphs for robust, multi-step AI reasoning.
- **VirusTotal Integration:** Integrated the VirusTotal API into the threat detection pipeline for deterministic global threat verification, adding defense-in-depth alongside our local ML models.
- **LangSmith Tracing:** Added comprehensive LangSmith observability for trace-level AI debugging, monitoring token usage, latency, and prompt execution.
- **Next.js Security Upgrade:** Bumped the frontend framework to Next.js 15.5.21 to resolve critical CVEs in dependencies.
- **HTTP Security Headers:** Implemented strict Content Security Policy (CSP), Referrer-Policy, and X-Content-Type-Options headers in `next.config.mjs`.
- **Vulnerability Disclosure:** Deployed a standard RFC 9116 `public/.well-known/security.txt` file.
- **Admin Panel Polish:** Fixed CSS jumping animations in the diagnostic pulse loaders by removing duplicate keyframes.

## 🌟 PhishX v2.2.0 - AI Threat Intelligence & Security Upgrades
- **Live AI Chat Widget:** Integrated a contextual Gemini-powered AI threat analyst directly into the scan interface, featuring custom UI avatars, bouncing animations, and quick-action prompt chips.
- **AI Prompt Guardrails:** Built a robust regex engine and Pydantic boundary payload validation to intercept jailbreaks, system-prompt leakage, and payload bloat attempts.
- **Extension XSS Security:** Resolved a critical DOM-based Cross-Site Scripting (XSS) vulnerability flagged by GitHub Advanced Security in the Chromium browser extension.
- **RDAP Domain Age:** Deprecated legacy WHOIS logic in favor of the modern RDAP protocol, significantly improving domain registration extraction reliability for complex TLDs.
- **Razorpay Fix:** Resolved live subscription plan creation logic for the backend billing module.

## 🚀 0. PhishX v2.1.0 - DevSecOps Webhooks & Security Patches
- **Slack/Teams Webhooks:** Integrated real-time alerting payloads in the Celery worker (`worker.py`), firing instant SecOps alerts when high-risk URLs are detected.
- **Data Sovereignty:** Added an `ai_training_enabled` opt-out toggle in the user settings, enforcing absolute GDPR/DPDP privacy compliance.
- **Eager Task Execution (`use_eager`):** Re-architected the `scans.py` endpoint to gracefully fallback to synchronous inference when Redis is offline in local dev environments.
- **HttpOnly JWT Authentication Fix:** Eliminated local storage vulnerabilities by ensuring the Next.js `SettingsModal.jsx` correctly sends `withCredentials: true` with all API requests, maintaining complete HttpOnly cookie integrity.
- **TaskResponse Schema Patch:** Prevented FastAPI from silently stripping the `result` field during synchronous execution, resolving the frontend loader crash.

## 🚀 1. Complete Next.js & Architecture Migration
- **Framework Upgrade:** Fully migrated the frontend from Vite to **Next.js 15 (App Router)**, completely transforming routing, SEO, and SSR capabilities.
- **Component Restructure:** Re-organized all core views into the `src/app/` and `src/views/` directory patterns.
- **Infrastructure as Code (IaC):** Introduced a complete `terraform/` directory for automated cloud infrastructure provisioning.
- **CI/CD Pipelines:** Added GitHub Actions (`ci-pipeline.yml`, `cd-pipeline.yml`) for automated testing and continuous deployment.

## 🧠 2. Advanced AI & Real-Time Engine (Backend)
- **Asynchronous Workers:** Introduced Celery + Redis (`worker.py`) to handle intense URL scanning and ML inference in the background without blocking the main thread.
- **WebSocket Telemetry:** Integrated `ws.py` to stream live, real-time scanning progress directly to the frontend `ScanPanel.jsx`.
- **xAI Integration:** Built `xai.py` to introduce advanced, zero-day heuristic analysis using next-generation AI models.
- **Top 10k Whitelist:** Upgraded `top_10k.py` parsing capabilities to reduce false positives for highly trusted domains.

## ⚖️ 3. Global Legal & Compliance Standard
- **International Policy Revamp:** Completely overhauled the `PrivacyPolicy.jsx` and `TermsOfService.jsx` to adhere strictly to India's DPDP, European GDPR, and CCPA standards.
- **Cookie Consent Engine:** Built a new global `CookieBanner.jsx` with glassmorphic UI, allowing users to accept or decline telemetry tracking.
- **Mandatory Consent Flow:** The `AuthModal.jsx` now strictly prevents new account creation unless users explicitly check the Privacy Policy and Terms of Service agreement box.

## 🎫 4. In-App Support & Ticketing System
- **Secure Communications:** Removed external email dependencies. Added a fully secure, authenticated `ContactModal.jsx` for users to submit direct queries.
- **Database Expansion:** Ran an Alembic schema migration (`404a8f4c7fdc`) to introduce the new `ContactQuery` PostgreSQL model.
- **Admin Inbox:** Upgraded the `AdminPanel.jsx` to fetch and render all active user support tickets directly inside the dashboard.

## ⚡ 5. Admin Panel & Diagnostic Core
- **System Pulse Diagnostics:** Completely re-wired the diagnostic engine. Admins can now run a live ping against all microservices (API Gateway, Neural DB, Scanner, Auth Vault, Storage, CORS, Logic Core).
- **Live Terminal Output:** Added a dynamic, hacker-themed `Diagnostic Warning Logs` terminal that automatically intercepts and prints `try/catch` Axios error strings (e.g. 404s, timeouts) if a microservice fails.
- **Database Self-Healing:** Added a "Repair Database" override to re-synchronize missing tables via `Base.metadata.create_all`.
- **Admin Loop-Hole Prevention:** Implemented critical safety locks in `admin.py`. Admins can no longer approve their *own* deletion requests, nor can the final admin account be deleted, preventing permanent system lockouts.

## 📡 6. CyberPulse Intelligence Feed
- **AdBlocker Bypass Proxy:** Built a new backend router (`endpoints/news.py`) to proxy HackerNews data, preventing aggressive frontend AdBlockers from blocking the threat feed.
- **Dynamic Tagging:** The frontend `NewsPage.jsx` now uses smart keyword extraction to dynamically tag articles (e.g., `[CYBERSECURITY]`, `[ARTIFICIAL INTELLIGENCE]`, `[CRYPTO]`).
- **Domain Extraction:** News cards now explicitly parse and highlight the root domain source (e.g., `techcrunch.com`) to establish trust before clicking.
- **Threat Ticker:** Added a scrolling `ThreatTicker.jsx` component for high-urgency notifications.

## 🎨 7. UI/UX Polish & Bug Fixes
- **Footer Refactor:** Fixed a massive visual bug in `Dashboard.jsx` where CSS Flexbox wrapping caused the footer links to overflow and leave dead space.
- **Social Links:** Updated social links to safely use `target="_blank" rel="noopener noreferrer"`, including the newly added LinkedIn profile.
- **Authentication Bug Fix:** Patched a severe bug where `ContactModal` sent corrupted `Authorization: Bearer null` headers. The entire frontend now correctly relies on secure `HttpOnly` cookies via global `axios.defaults.withCredentials`.
- **Visual Micro-Interactions:** Upgraded animations in `SpotlightCard.jsx` and added exact SVG icon alignments.

---
*Ready to merge into `main` and deploy to production.*

# v3.0.0 (The Phyloc Engine Update)

## Major Features
- **Phyloc Intelligence Engine**: Integrated Gemini AI Core (replacing xAI) for advanced heuristic zero-day detection and conversational intelligence.
- **20 Elite Features Model Upgrade**: Upgraded the Random Forest ML model from basic features to a robust set of 20 elite lexical and heuristic features, improving detection accuracy to 87.17%.
- **Design System V3**: Applied a highly curated, premium UI across the dashboard with glassmorphism, dynamic animations, and tailored color tokens.
- **Admin Panel Pulse Check**: Added comprehensive health diagnostics mapping all active subsystems, now including real-time Gemini AI Core timeouts and Phyloc engine checks.
- **PDF Threat Report Export**: PhishX now generates beautifully branded, fully detailed PDF diagnostic reports for scanned URLs.
- **Global Loader Fixes**: Resolved application-wide keyframe collisions for CSS loaders.

## Deprecations
- Removed V2 branding and xAI dependencies.
- Standardized timeouts for external API components (Gemini, Razorpay) to prevent infinite UI stalls.

