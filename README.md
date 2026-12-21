# Hive & Harvest — Grower and Operations MVP

Responsive grower and operations prototype for the Smart Beekeeping & Pollination-as-a-Service PRD. The current vertical slices cover grower booking, orchard performance, spray coordination, fleet inventory, gateway health, migration schedules, and security-alert review.

## Included

- **Pollination dashboard:** Active hive and Grade-A SLA summary, seven-day PEI trend, orchard block status, and spray reviews.
- **Orchard coverage:** Search/filter crop blocks and inspect PEI components and a clearly labeled illustrative coverage grid.
- **Contract booking:** Apple, almond, and mustard bloom windows; optional GeoJSON Polygon/MultiPolygon upload; orchard-area calculation; density recommendation; and Grade-A or mustard-only Grade-B selection.
- **Agronomic rules:** `ceil(area × crop midpoint × pollinizer factor × competing-flora factor)`, using baselines of 4 apple, 6 almond, and 3 mustard colonies per hectare—within the PRD ranges of 3–5, 5–8, and 2–4 respectively. Low pollinizer ratio applies ×1.25; competing flora applies ×1.15. Cluster spacing follows the 150 m orchard / 300 m mustard rule.
- **Pollination Efficacy Index:** PRD weights of 35% flights, 25% mass excursion, 20% brood thermal stability, and 20% weather utilization.
- **Spray calendar:** Record an application window and its review classification; unknown chemistry is held for review, never treated as safe.
- **Operations dashboard:** Serialized hive lifecycle inventory, orchard assignment, gateway check-ins, migration schedules, and actionable security alerts.
- **REST API + MongoDB:** Express API, validated requests, persistent MongoDB collections, indexes, and seeded demo records.

The PRD leaves seasonal pricing and deposits open. This prototype does not calculate or display a commercial service fee until an approved rate card is supplied.

## Run locally

Requires Node.js 22.13 or newer.

1. Start MongoDB:

```bash
docker compose up -d mongodb
```

2. Install dependencies and start the Next.js portal and Express API:

```bash
npm install
cp .env.example .env.local
npm run dev
```

The Next.js portal runs at `http://localhost:3000` and proxies `/api` requests to the Express API on port `3001`.

```bash
npm test
npm run build
npm start
```

Set `MONGODB_URI` and `MONGODB_DB` in `.env.local` to configure MongoDB; the Express API loads this file at startup. For Atlas, paste the connection string from **Connect → Drivers**, replace the password placeholder with the database user's password, and URL-encode any reserved characters in the username or password. Do not commit `.env.local` or share database credentials in chat. Atlas must also allow your network IP in its Network Access settings. Set `API_PORT` to change the Express API port.

## API endpoints

- `GET /api/v1/health`
- `GET /api/v1/dashboard`
- `GET /api/v1/operations`
- `PATCH /api/v1/operations/hives/:id`
- `PATCH /api/v1/operations/alerts/:id/acknowledge`
- `GET /api/v1/orchards`
- `GET /api/v1/orchards/:id/pei?from=YYYY-MM-DD&to=YYYY-MM-DD`
- `GET, POST /api/v1/contracts`
- `GET /api/v1/sprays`
- `POST /api/v1/orchards/:id/sprays`

## Prototype boundaries

Seeded hive readings, PEI trends, orchard metrics, gateway states, migration routes, and security alerts are demonstration data. Seed orchard locations target India; no physical devices or live fleet integrations are connected. Spray classification is manually supplied; this prototype does not connect to authoritative toxicity registries or send SMS, WhatsApp, or push alerts.

Hardware and firmware, MQTT/LoRaWAN ingestion, cloud-scale TimescaleDB/PostGIS, authentication/RBAC, mobile offline sync, replacement dispatch, production GIS heatmaps, signed reports, honey QA certification, and the public QR provenance microsite remain future integrations or release phases. Do not use prototype readings or safety classifications for real agronomic or regulatory decisions.
