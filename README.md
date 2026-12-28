# ENSN Poultry Market

> **India's Poultry Market in Your Pocket.**

An all-in-one poultry market intelligence platform covering daily broiler paper & billing rates, all 12 poultry categories, Priority 1 AP/TN & All-India markets, automated data ingestion pipelines, historical analytics, AI price forecasting estimates, smart selling assistant, poultry calculators, and optional farm management.

## Repository Structure

```
ENSN-Poultry-Market/
├── mobile-app/          # React Native (Expo SDK 54 + TypeScript + Expo Router) Android/iOS app
├── backend/             # FastAPI + SQLAlchemy (PostgreSQL/SQLite) API, scrapers, AI & PDF invoicing
├── admin-dashboard/     # Web console for verification, scraper logs & emergency manual updates
├── .github/workflows/   # Automated GitHub Actions Android APK build workflow
├── docker-compose.yml   # Full stack (PostgreSQL + FastAPI + Nginx Admin)
└── .env.example
```

## Quick Start

### 1. Backend API
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```
- Interactive Swagger docs: `http://localhost:8000/docs`
- Automatically seeds 36 states/UTs, 38 markets (all Priority 1 AP & TN markets included), 12 categories (42 products), 9 companies, 60 days of clearly labelled illustrative history, and an optional sample farm batch.
- Default database is SQLite (`ensn_poultry.db`) for zero-config startup; set `DATABASE_URL=postgresql+psycopg2://...` in `.env` for PostgreSQL.

### 2. Mobile App
```bash
cd mobile-app
npm install --legacy-peer-deps
npx expo start
```
- Offline-first: works immediately out of the box with clearly labelled illustrative/sample data and zero compulsory login.
- Supports English, Telugu (తెలుగు), and Tamil (தமிழ்).
- Connect to your deployed FastAPI backend anytime in **More → Profile & Settings**.

### 3. Admin Dashboard
Open `admin-dashboard/index.html` in a browser (or run `docker compose up` to serve it at `http://localhost:8080`).

## Building the Android APK

### Option A: Local Gradle Build (JDK + Android SDK)
```bash
cd mobile-app
npx expo prebuild --platform android
cd android
./gradlew assembleRelease
```
Output APK: `mobile-app/android/app/build/outputs/apk/release/app-release.apk`

### Option B: Expo EAS Cloud Build (no Android Studio required)
```bash
cd mobile-app
npm install -g eas-cli
eas login
eas build --platform android --profile preview
```

### Option C: GitHub Actions (automated cloud APK)
Push to `main` (or trigger **Build Android APK** from the GitHub Actions tab) to download the compiled APK artifact directly.

## Data Integrity Note
- Seeded rates are explicitly marked **`sample` / illustrative** and are never disguised as verified live prices.
- Proposed company entries (Suguna, Venky's, Srinivasa, Sneha, Skylark, IB Group, Godrej Agrovet, etc.) are coverage placeholders, not confirmed partnerships.
- Official WhatsApp Business API integration requires authorised supplier webhooks and does not scrape personal chats or arbitrary groups.
- AI price forecasts always display uncertainty ranges and are labelled as statistical estimates, never guaranteed future prices.

## License
MIT License — see [LICENSE](LICENSE).
