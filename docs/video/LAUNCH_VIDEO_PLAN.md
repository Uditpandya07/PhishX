# PhishX + Phyloc — Launch Video Production Plan

## Specs
- **Resolution:** `1920x1080` (16:9)
- **Frame Rate:** `60 fps`
- **Duration:** `30.0s` (`1800` frames)
- **Codec:** H.264 MP4 (`libx264`, `yuv420p`) + Stereo AAC audio
- **Tooling:** Remotion (`remotion-dev/remotion`) + procedural stereo `soundtrack.wav`

## Visual & Motion Direction (EyesOn-Inspired)
- **Contrast & Palette:** Deep obsidian dark mode (`#020617` / `#0b1120`) for product beats, hard-cut to crisp editorial light (`#f8fafc` / `#ffffff`) for Beat 3 Bento Proof, with emerald (`#4ade80`), cyan (`#06b6d4`), and sky (`#38bdf8`) accents.
- **3D UI & Micro-Interactions:** Perspective-tilted browser/dashboard windows, vector cursor with click ripple, glowing vertical scanner wipe, and beat-synced spring transitions.
- **Strict Grounding:** Every metric, URL example, API name, and capability shown in the video comes directly from the PhishX codebase (`feature_extractor.py`, `train_model.py`, `phyloc_service.py`, `live_ai.py`, `phishx_tools.py`).

## 6-Beat Storyboard

| Beat | Time | Frames | Title | Visual & Copy Focus |
| --- | --- | --- | --- | --- |
| 1 | `0.0–4.0s` | `0–240` | **Hook: The Everyday Threat** | Pain point headline + 3D-stacked real-world threat cards (`confirm-id-help.ucoz.com/fb/confirm.html`, `eventoya.com/loads/newZoho/newzoho1.html`, disposable/breached email). |
| 2 | `4.0–9.5s` | `240–570` | **Live Product in Action** | 3D-tilted PhishX scanner UI, cursor move & click ripple, glowing vertical scanner wipe, `High Risk` verdict, triggered flags (`brand_in_subdomain_or_path`, `is_free_hosting`), and Gemini Live AI explanation. |
| 3 | `9.5–15.0s` | `570–900` | **Hard Contrast Cut + Bento Proof** | Crisp white/slate-50 background, horizontal 3-stage progress track, and 3 dense proof cards: (1) 22-feature Random Forest (`6.34 MB`, `0.032 ms` extraction, `~23 ms` inference, `507,195` unique URLs), (2) Phyloc 4-API + DNS/MX email scoring, (3) Gemini Live AI + VirusTotal + RDAP. |
| 4 | `15.0–20.5s` | `900–1230` | **Before vs. After Split** | Two-column comparison: Legacy static blocklists (miss subdomains, free-hosting kits, no email context) vs. PhishX + Phyloc (22 lexical/kit features, Top 10k whitelist, multi-API email verification, plain-language AI). |
| 5 | `20.5–25.5s` | `1230–1530` | **Ecosystem & Workflow** | Supported surfaces (Web Dashboard `/`, Phyloc `/phyloc`, Chromium Extension, Slack/Teams Webhooks) alongside a 3D-tilted workspace preview of Phyloc Trust Score, CyberPulse, and Webhook alerts. |
| 6 | `25.5–30.0s` | `1530–1800` | **Brand Lockup & CTA** | PhishX & Phyloc lockup, 1-line value proposition (*"Inspect suspicious URLs and email addresses before you click."*), and CTA (`Try 1 Free URL & Email Scan` · `/phyloc`). |

## Audio / SFX Plan (`soundtrack.wav`)
- **0.0s:** Sub-bass pulse + crisp digital tick on each 3D card stack.
- **4.0s:** Beat transition whoosh, cursor click transient at ~4.8s, rising harmonic scanner sweep (`4.9s–6.5s`), verdict chime at ~6.6s.
- **9.5s:** Crisp percussive snap for the hard light-mode cut + rhythmic hi-hat/pulse across Bento cards.
- **15.0s:** Split-screen impact hit.
- **20.5s:** Warm synth pad swell for ecosystem showcase.
- **25.5s–30.0s:** Clean resolving major/add9 chord lockup + gentle fade-out.
