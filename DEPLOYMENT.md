# ENSN Poultry Market v2.0 — Self-Hosted Production Deployment Guide

Deploy the always-on **PostgreSQL 16 + FastAPI API + dedicated 15-minute live collector worker + Admin Automation Monitor** on any low-cost Ubuntu VPS (e.g., Hetzner, DigitalOcean, Oracle Cloud Always Free, Contabo, AWS Lightsail).

## 1. Prerequisites on the VPS
- Ubuntu 22.04+ with Docker & Docker Compose plugin (`docker compose version`)
- Domain or public IP pointing to the VPS (ports `80`, `443`, or `8000`/`8080`)

## 2. Clone & Configure Environment
```bash
git clone https://github.com/Charannaidu07/ENSNPoultry.git
cd ENSNPoultry
cp .env.example .env
nano .env
```
Set strong values in `.env`:
- `POSTGRES_PASSWORD=<strong-random-password>`
- `SECRET_KEY=<long-random-hex>`
- `ADMIN_API_KEY=<admin-sync-secret>`
- `ALLOW_SEED_DEMO_DATA=false` (never enable in production)
- `ENVIRONMENT=production`

## 3. Start the Entire Stack
```bash
docker compose up -d --build
docker compose ps
docker compose logs -f worker
```
On first boot, `worker` automatically:
1. Creates all PostgreSQL tables (`Numeric(12, 2)` monetary columns, indexes, `job_locks`, `device_tokens`, `notifications`).
2. Seeds static reference metadata only (states, markets, categories, companies, data source definitions) — **zero fake prices**.
3. Runs an immediate **3-month real NECC historical backfill** (`e2necc.com`) + **live broiler/cull/egg collection** (`eggandchickenrates.in`).
4. Schedules automatic collections every **15 minutes** in `Asia/Kolkata` timezone (with DB locking, retries, exponential backoff, and repeated-failure alerts).

## 4. Verify Live Endpoints
```bash
curl http://localhost:8000/health
curl http://localhost:8000/api/admin/overview
curl http://localhost:8000/api/rates/summary/chittoor
curl "http://localhost:8000/api/rates/history?market=chittoor&product=egg-necc&days=90"
```
- **API Swagger Docs:** `http://YOUR-SERVER-IP:8000/docs`
- **Admin Automation Monitor:** `http://YOUR-SERVER-IP:8080`

## 5. Wire the Android APK to Your Live Server (No Manual Setup in App)
1. Go to GitHub repo → **Settings → Secrets and variables → Actions**.
2. Add repository secret **`ENSN_BACKEND_URL`** = `https://api.yourdomain.com` (or `http://YOUR-SERVER-IP:8000`).
3. Add repository secret **`ENSN_ADMIN_API_KEY`** = same `ADMIN_API_KEY` from `.env` (enables the backup scheduled collector `.github/workflows/collect-rates.yml`).
4. Re-run **Actions → Build Android APK → Run workflow**.
5. Download **`ENSN-Poultry-Market-APK`** from the completed run — it connects to your live backend automatically on startup with zero user configuration.

## 6. Automatic HTTPS (Recommended via Caddy)
Add a `caddy` service or install Caddy on the host:
```
api.yourdomain.com {
    reverse_proxy localhost:8000
}
admin.yourdomain.com {
    reverse_proxy localhost:8080
}
```

## 7. Daily PostgreSQL Backups
Add to `crontab -e` on the VPS (runs daily at 02:30 IST):
```cron
30 2 * * * docker compose -f /path/to/ENSNPoultry/docker-compose.yml exec -T db pg_dump -U ensn ensn_poultry | gzip > /var/backups/ensn_$(date +\%F).sql.gz
```
Restore from backup:
```bash
gunzip -c /var/backups/ensn_2026-12-29.sql.gz | docker compose exec -T db psql -U ensn ensn_poultry
```

## 8. Updating to Latest Code
```bash
git pull origin main
docker compose up -d --build
```
PostgreSQL data is persisted in the named `pgdata` volume across restarts and rebuilds.
