# ENSN Poultry Market v3.0 — Real Source Integration Report

Tested live on **29 December 2026 (`Asia/Kolkata`)**. Zero fake, sample, or placeholder prices exist in production code, database, JSON feed, or APK.

## Live End-to-End Test Results
- **Total real observations stored:** **`3,212`**
- **Latest distinct market/plant quotes:** **`190`** (`eggs: 69`, `feed/Soya DOC: 71`, `broilers: 35`, `layers/cull: 9`, `broiler-chicks: 6`)
- **Markets / plants covered:** **`138`**
- **Real historical span:** **`90` calendar days** (`2026-10-01` → `2026-12-29`)
- **Quarantined malformed records:** `0`
- **Admin routes (`/api/admin/overview`):** **`404 Not Found` (completely removed)**

---

## Every Candidate Source Tested

| Source | Status | Access / Robots | Real Records Collected | Limitations / Reason |
|---|---|---|---|---|
| **NECC Official** (`e2necc.com/home/eggprice`) | ✅ **LIVE** | Public HTTP GET + POST monthly form | **3,056** (34 zones, 90 days) | Egg rates only (`INR/100` → `INR/egg`). Missing `-` cells skipped honestly. |
| **Egg & Chicken Rates** (`eggandchickenrates.in`) | ✅ **LIVE** | `robots.txt: Allow: /` | **79** (35 live broiler, 9 cull bird, 35 egg cross-check) | Does not split paper vs billing, or cover chicks/parents/feed. Outdated rows retain original dates. |
| **Grow Poultry** (`growpoultry.in`) | ✅ **LIVE** | `robots.txt` explicitly welcomes crawlers | **77** (6 company-wise DOC + 71 Soya DOC 46% plants) | Public web pages lag ~2–3 days behind their mobile app; exact published date is preserved & tagged `outdated`. |
| **BCC TN** (`bcctn.in/todays-price/`) | ❌ **Disabled (Stale)** | `robots.txt: Allow: /` | `0` | Page header showed `DATE: 18-08-2022` (abandoned/stale). Never ingested as current rates. |
| **Poultry Bazaar** (`poultrybazaar.net/daily-rate-sheet/`) | ⚠️ **Restricted** | Login-gated dynamic table | `0` | Static HTML returns empty headers; rows require account login. Not bypassed. |
| **Papaak** (`papaak.com` / `papaak.co.in`) | ⚠️ **Restricted** | Paid SMS / membership gate | `0` | Both domains require paid login. Not bypassed. |
| **Eggora** (`eggora.com`) | ❌ **Unverified TLS** | SSL certificate verification failed | `0` | TLS certificate failed verification; verification is never disabled in production. |
| **Agmarknet 2.0** (`agmarknet.gov.in`) | ⚠️ **API Key Required** | React SPA (`You need to enable JavaScript`) | `0` | Covers mandi commodities (`maize`, `soya`); requires official `data.gov.in` API key. |
| **Poultry Care** (`poultry.care`) | ❌ **Unreachable** | Connection timed out | `0` | Timed out during live probe. |
| **PoultrySite** (`poultrysite.in`) | ⚠️ **Dynamic/Login** | Empty static tables, login portal | `0` | No public rate tables in static HTML. |

## Unsupported Categories / Markets (Shown as `Rate unavailable`)
- **Broiler paper vs billing split**, **parent stock**, **hatching eggs**, **maize/rice bran/broken rice**, **country chicken**, **ducks**, **quail**, **poultry litter**, and taluk towns not published by open sources (e.g., Palamaner, Punganur, Kuppam, Madanapalle, Tirupati, Vellore, Gudiyatham, Ambur, Ranipet, Hosur, Krishnagiri, Palladam, Salem, Coimbatore, Erode) display **`Rate unavailable`** honestly.
