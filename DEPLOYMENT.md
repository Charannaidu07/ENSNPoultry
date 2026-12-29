# ENSN Poultry Market v3.0 — Autonomous Deployment Guide

## Option A: Zero-Cost, Zero-Sleep Autonomous Feed (Active Automatically!)
GitHub Actions runs [`.github/workflows/collect-rates.yml`](.github/workflows/collect-rates.yml) **every 15 minutes** (24/7, never sleeps):
- Collects real rates from `e2necc.com`, `eggandchickenrates.in`, and `growpoultry.in`.
- Persists permanent SQLite history (`ensn_live.db`) + publishes `latest.json` and `history/<market>.json` to the `data` branch.
- The Android APK built by [`.github/workflows/build-apk.yml`](.github/workflows/build-apk.yml) reads this live feed automatically with zero manual configuration!

To attach **Supabase / external PostgreSQL** to the GitHub Actions collector:
1. Add GitHub Secret **`DATABASE_URL`** = `postgresql+psycopg2://...`
2. The workflow automatically persists all observations into PostgreSQL instead of SQLite.

## Option B: Always-On VPS / Docker Compose (PostgreSQL 16 + FastAPI + Worker)
```bash
git clone https://github.com/Charannaidu07/ENSNPoultry.git
cd ENSNPoultry
cp .env.example .env
nano .env
docker compose up -d --build
```
Services started (NO admin dashboard):
- `db` — PostgreSQL 16 with persistent volume `pgdata`
- `api` — FastAPI read-only market API (`:8000`, `/health`, `/api/status`, `/api/sources`)
- `worker` — Standalone 15-min autonomous collector (`worker.py`)

### Wire APK to Custom FastAPI Backend (Optional)
Set GitHub Secret **`ENSN_BACKEND_URL`** = `https://api.yourdomain.com` and re-run **Build Android APK**. The app automatically uses your FastAPI backend first and seamlessly fails over to the autonomous GitHub CDN feed if unreachable.

### Automated Daily PostgreSQL Backup
```cron
30 2 * * * docker compose -f /path/to/ENSNPoultry/docker-compose.yml exec -T db pg_dump -U ensn ensn_poultry | gzip > /var/backups/ensn_$(date +\%F).sql.gz
```
