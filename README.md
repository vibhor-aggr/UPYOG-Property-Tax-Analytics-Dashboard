# UPYOG Property Tax Analytics Dashboard

React dashboard for the NUDM Intern Assessment. It loads 1,000 property records, shows tenant-aware KPIs, compares all 10 cities, and includes an AI data assistant.

## Features

- React + TypeScript frontend built with Vite.
- PostgreSQL-backed Express API for property data.
- Direct `properties.json` fallback when PostgreSQL or the API server is unavailable.
- Tenant filter for `All Cities` plus Delhi, Mumbai, Pune, Bengaluru, Chennai, Hyderabad, Ahmedabad, Kolkata, Jaipur, and Lucknow.
- KPI cards for registered, approved, rejected, and collected tax.
- Recharts comparison charts for collection and approval status mix.
- Gemini chat integration with deterministic local fallback for the assessment sample questions.

## Setup

Prerequisites:

- Node.js 18 or newer
- npm
- Docker, if you want the bundled PostgreSQL setup

Install dependencies:

```bash
npm install
npm audit
```

Create environment configuration:

```bash
cp .env.example .env
```

The repository includes a local `.env` with dummy values for the assessment requirement. Replace `GEMINI_API_KEY` and `VITE_GEMINI_API_KEY` with a real Gemini key to enable live AI responses.

## Run With PostgreSQL

Start PostgreSQL:

```bash
docker compose up -d postgres
```

Seed the database from `properties.json`:

```bash
npm run seed
```

Start the API server:

```bash
npm run server
```

In another terminal, start the React app:

```bash
npm run dev
```

Open the Vite URL, usually `http://localhost:5173`.

## Run With JSON Fallback Only

If PostgreSQL or the API server is not running, the frontend automatically imports `properties.json` directly and the dashboard remains usable:

```bash
npm run dev
```

The chat assistant will answer supported data questions locally when the AI API is unavailable or the dummy key is still configured.

## Useful Commands

```bash
npm run check:data
npm run build
npm run preview
```

## API Endpoints

- `GET /api/health` checks API and PostgreSQL status.
- `GET /api/properties` returns all records from PostgreSQL, or JSON fallback.
- `GET /api/properties?tenant=Mumbai` filters records by tenant.
- `GET /api/summary` returns aggregate analytics.
- `POST /api/chat` accepts `{ "question": "Which city has the highest total collection?" }`.

