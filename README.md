# ThermaTrace

Real-time thermal pollution monitoring for water bodies near industrial facilities. We combine Landsat satellite imagery with IoT sensors to detect temperature anomalies before they become ecological or regulatory incidents.

Built for the Dutch market — 432 active data centres, zero real-time monitoring tools. ThermaTrace fills that gap.

## What's in this repo

| Folder | What it does |
|--------|-------------|
| `fe-water/` | Next.js frontend — map, dashboard, landing page |
| `server/` | Python/FastAPI backend — data ingestion, anomaly detection, API |

## Stack

- **Frontend**: Next.js 14, TypeScript, Tailwind CSS, Mapbox GL
- **Backend**: FastAPI, Python, PostgreSQL
- **Data**: Landsat 8/9 thermal bands (USGS), IoT sensor feeds

## Running locally

**Frontend**
```bash
cd fe-water
npm install
npm run dev        # http://localhost:3000
```

**Backend**
```bash
cd server
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload  # http://localhost:8000
```

## Contact

[dieppn05@gmail.com](mailto:dieppn05@gmail.com)
