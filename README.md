# ENSN Poultry Market v3.0 — Fully Autonomous Live Indian Poultry App

> **India's Poultry Market in Your Pocket.**

**NO admin panel · NO manual daily price entry · NO fake or sample prices · NO login required.**

An autonomous, real-time poultry market intelligence platform that automatically collects, validates, corroborates, archives, and delivers **real poultry market prices** from permitted external Indian sources every 15 minutes in `Asia/Kolkata` timezone.

## Autonomous Architecture
```
Every 15 min (GitHub Actions / Docker Worker)
  ├── NECC Official (e2necc.com)             → Official NECC egg rates + 90-day monthly history
  ├── Egg & Chicken Rates (eggandchickenrates.in) → Live broilers, spent hens/cull birds & NECC cross-check
  └── Grow Poultry (growpoultry.in)          → Company-wise broiler chicks & Soya DOC (46%) plants
            │
            ▼
  Validation & Confidence Engine (official / corroborated / reported / conflicting / outdated / quarantined)
            │
            ├── Persistent PostgreSQL (Docker Compose / Supabase / VPS)
            └── Autonomous CDN Feed (`data` branch: latest.json + history/*.json, always-on, zero sleep)
                        │
                        ▼
        ENSN Poultry Market Android App (`com.ensn.poultrymarket` v3.0)
         • Auto-fetches on launch, foreground, every 5 min, and pull-to-refresh
         • Automatic failover from FastAPI API → live CDN JSON feed
         • Offline cache of previously collected REAL rates only
         • English, Telugu, Tamil & Hindi · Dark & Light Mode
```

## Consumer Screens (Zero Admin Features)
Home Dashboard · All Poultry Rates · Broiler Rates · Chick Prices · Egg Prices (NECC) · Layer & Cull Birds · Parent Stock & Hatching Eggs · Feed & Raw Materials · Historical Charts (7D–1Y) · Market Comparisons · Company-Wise Rates · All India Markets & Favourites · Price Alerts · Poultry Calculators (FCR, Mortality, EPEF, Break-Even, Selling Assistant, Egg %) · Optional Farm Management · Source Transparency · Settings (Language, Theme, Notification Prefs).

## Quick Start (Self-Hosted PostgreSQL + FastAPI + Worker)
```bash
git clone https://github.com/Charannaidu07/ENSNPoultry.git
cd ENSNPoultry
cp .env.example .env
docker compose up -d --build
```
See [DEPLOYMENT.md](DEPLOYMENT.md) and [INTEGRATION_REPORT.md](INTEGRATION_REPORT.md).

## License
MIT License — see [LICENSE](LICENSE).
