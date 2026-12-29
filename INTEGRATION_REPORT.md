# ENSN Poultry Market v2.0 — Live Data Source Integration Report

Generated from live HTTP probes and end-to-end ingestion tests executed on **29 December 2026 (Asia/Kolkata)**.

## Summary Metrics (Verified Live Test Run)
- **Total real observations collected:** `3,133` records (`0` demo/fabricated rows)
- **Markets discovered & covered:** `61` Indian markets (including Priority 1 AP/TN hubs: Chittoor, Anantapur, Nellore, Guntur, Vijayawada, Visakhapatnam, East Godavari, West Godavari, Chennai, Namakkal, plus Telangana, Karnataka, Maharashtra, Gujarat, Delhi, WB, Haryana, etc.)
- **Real historical coverage:** `90` distinct calendar days (`2026-10-01` → `2026-12-29`)
- **Duplicate prevention test (Run 2):** `e2necc` (`980` fetched, `0` saved, `980` skipped as dup); `eggandchickenrates` (`79` fetched, `0` saved, `79` skipped as dup)
- **Source failure safety:** Collectors return `status='failed'` with empty list on HTTP/parse error — never invent prices or relabel older dates as today's rate.
- **Cross-source conflicts flagged:** `0` (`e2necc.com` and `eggandchickenrates.in` matched identically on Chittoor ₹6.38, Chennai ₹6.45, Hyderabad ₹6.10, Vijayawada ₹6.30!)

---

## Source-by-Source Integration Status

### 1. NECC Official Egg Prices (`https://www.e2necc.com/home/eggprice`)
- **Status:** ✅ **Integrated & Verified Live**
- **Supported Products:** `egg-necc` (NECC wholesale egg reference rate, converted accurately from INR/100 eggs to `Decimal` INR/egg while keeping raw per-100-egg value in `raw_payload`).
- **Supported Markets:** 34 zones (Ahmedabad, Ajmer, Barwala, Bengaluru, Bhopal, Brahmapur, Chennai, **Chittoor**, Delhi, East Godavari, Hospet, Hyderabad, Indore, Jabalpur, Kanpur, Kolkata, Ludhiana, Lucknow, Mumbai, Muzaffarpur, Mysuru, Nagpur, **Namakkal**, Patna, Prayagraj, Pune, Raipur, Ranchi, Surat, Varanasi, **Vijayawada**, **Visakhapatnam**, West Godavari, Warangal).
- **Access Method:** Public HTTP `GET` (current month) + `POST` form (`ddlMonth`, `ddlYear`, `rblReportType=DailyReport`) for historical months.
- **Last Successful Test:** `2026-12-29 12:28 IST`
- **Real Records Collected (3-month backfill):** `3,054` records (`980` in current month alone).
- **Historical Coverage:** 90 days tested (`2026-10-01` → `2026-12-29`); monthly form supports earlier years too.
- **Known Limitations:** Egg rates only (no broiler, chick, parent, or feed rates). `robots.txt` returned HTTP 500 during inspection. Missing cells (`-`) are skipped honestly rather than copied from yesterday (e.g., Namakkal Dec 29 was unpublished at test time).
- **Credentials Required:** None (public official NECC table).

### 2. Egg & Chicken Rates (`https://eggandchickenrates.in/`)
- **Status:** ✅ **Integrated & Verified Live**
- **Robots.txt Verified:** `User-agent: * Allow: / Disallow: /sponsor/`
- **Supported Products:**
  - `broiler-live` (`/broiler-rate-today/` — live broiler reference rates, 35+ markets)
  - `spent-hens` (`/cull-bird-rate-today/` — spent hen / cull bird rates, 9+ markets)
  - `egg-necc` (`/egg-rate-today/` — cross-source NECC egg verification)
- **Supported Markets (AP & TN highlights):** Chittoor (broiler ₹102/kg ▲ ₹5; cull ₹70/kg ▼ ₹5 outdated 28 Dec; egg ₹6.38), Anantapur (₹107), Nellore (₹107), Guntur (₹130), Vijayawada (₹130), Visakhapatnam (₹129), Chennai (₹124), Namakkal (cull ₹70/kg; egg ₹6.00), Hyderabad (₹122), Bengaluru, Mysuru, Mumbai, Pune, Nashik, etc.
- **Access Method:** Public HTTP `GET` HTML table parsing (BeautifulSoup).
- **Last Successful Test:** `2026-12-29 12:28 IST`
- **Real Records Collected:** `79` live records per run.
- **Historical Coverage:** Live daily snapshot (egg archive exists at `/egg-rate/date/YYYY-MM-DD/`; broiler/cull accumulate permanently from collection start date).
- **Known Limitations:** Does **not** separate broiler *paper* vs *billing* rates, and does **not** publish day-old chick, parent stock, or feed rates. Outdated rows (e.g., `"28 Dec rate · today's not out yet"`) are preserved with their real original date and marked `outdated`.
- **Credentials Required:** None.

### 3. Poultry Bazaar (`https://www.poultrybazaar.net/daily-rate-sheet/`)
- **Status:** ⚠️ **Not Automated (Login / Dynamic Gate)**
- **Supported Products (on site):** Regional broiler paper/company rates (AP/TN/etc.), chick rates, feed & raw materials, NECC eggs.
- **Access Method Inspected:** Static HTML returns empty `<table>` headers (`CITY (COMPANY) | 1..31 | AVG.`); actual rows load dynamically behind `/login/` / membership.
- **Last Test:** `2026-12-29 12:22 IST` — HTTP 200 (1 header row only, 0 data rows in static HTML).
- **Real Records Collected:** `0`.
- **Why Not Integrated:** Per strict compliance rules, authentication/paywalls are never bypassed.
- **Required Credentials / Permissions:** Authorised subscriber account or written API/feed permission from Poultry Bazaar.

### 4. Papaak (`https://papaak.com/` & `https://papaak.co.in/`)
- **Status:** ⚠️ **Not Automated (Paid Membership Gate)**
- **Supported Products (on site):** SMS/member poultry rates (eggs, hens, broilers, chicks, hatching eggs, raw materials).
- **Access Method Inspected:** `https://papaak.com/egg/rate/` and `https://papaak.co.in/` both present paid SMS/member-ship login gates with `0` public data tables.
- **Real Records Collected:** `0`.
- **Why Not Integrated:** Paid membership service — never bypassed.
- **Required Credentials / Permissions:** Paid SMS/data subscription or authorised API agreement.

### 5. e-NAM / Agmarknet (`https://enam.gov.in/dashboard/agmarknet`)
- **Status:** ⚠️ **Pending Authorised API Configuration**
- **Supported Products:** Agricultural commodities such as maize and soyabean (useful for poultry feed raw-material tracking — not live broilers/eggs).
- **Access Method Inspected:** Dashboard references `Ajax_ctrl/export_trade_details` requiring session/commodity filter parameters.
- **Real Records Collected:** `0`.
- **Required Credentials / Permissions:** Official `data.gov.in` Agmarknet API key (free registration) or verified commodity export spec.

### 6. Authorised Supplier Channels (Built & Ready)
- **WhatsApp Business Cloud API Webhook:** `GET/POST /api/whatsapp/webhook` + `POST /api/rates/parse-whatsapp` (opt-in authorised suppliers only; never scrapes personal chats).
- **CSV / Excel Import:** `POST /api/rates/import-csv`.
- **Verified Trader Network:** `POST /api/rates/submit` + admin verification queue.
- **Emergency Admin Updates:** `POST /api/admin/manual-rate` (protected by `X-Admin-Key`, permanently audited in `audit_logs`).

---

## Markets & Categories Honest Availability Notice
Where no open, permitted external source currently publishes a rate (e.g., **broiler paper vs billing split**, **day-old chicks**, **parent stock**, **commercial feed**, and smaller taluk towns such as Palamaner, Punganur, Kuppam, Madanapalle, Tirupati, Vellore, Gudiyatham, Ambur, Ranipet, Hosur, Krishnagiri, Palladam, Salem, Coimbatore, Erode), the backend and mobile app explicitly display **`Rate unavailable`** instead of fabricating prices or silently copying a nearby city's rate.
