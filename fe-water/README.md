# HeatWatch — Thermal Water Monitoring Platform

> Real-time satellite-based thermal anomaly detection for water bodies.  
> Spot hotspots. Trace the source. Trigger the right alerts.

---

## What It Does

HeatWatch ingests Landsat 8 Band 10 (TIRS1) thermal infrared data and compares it against a predicted baseline. When real-world temperatures spike beyond what the model expects, the system flags anomalies, traces probable flow paths, and surfaces the likely culprits — data centers, factories, industrial discharge points.

**Core capabilities:**

- **3-Layer Thermal Map** — Switch between Predicted, Real-Time, and Combined views
- **Hotspot Detection** — Visual heatmap overlay marking temperature anomalies
- **Root Cause Tracing** — Water flow direction arrows pointing back to suspect sources
- **Facility Drill-Down** — Click any data center or factory marker to see live info, latest news, and related alerts
- **Alert System** — Automatic warnings when real-world temps exceed the prediction threshold
- **Analytics Dashboard** — Time-series tracking, anomaly scoring, and algorithm outputs

---

## Map Layers

| Layer | What It Shows |
|---|---|
| **Prediction** | Expected temperature from baseline model |
| **Real-Time** | Actual measurements from Landsat 8 TIRS1 |
| **Combined** | Delta heatmap — deviation = potential problem |

---

## Design Language

**Aesthetic:** Dark-mode first. Think satellite control room — deep navy background, high-contrast thermal color ramps (blue → yellow → red), clean sans-serif type.

**Color System:**
- Background: `#0a0f1e` (deep space navy)
- Surface: `#111827` (card/panel)
- Accent: `#3b82f6` (electric blue)
- Warning: `#f59e0b` (amber)
- Alert: `#ef4444` (critical red)
- Thermal scale: `#313695` → `#fee090` → `#d73027`

**Typography:** Inter or Geist — clean, readable at small sizes on dark backgrounds.

**Components:**
- Floating map controls (layer toggles, opacity slider)
- Slide-up panel on facility click
- Toast notifications for new alerts
- Compact sidebar dashboard with sparklines

---

## Tech Stack

| Layer | Tech |
|---|---|
| Framework | Next.js (App Router) |
| Map | Mapbox GL JS / Leaflet |
| Charts | Recharts / Nivo |
| Styling | Tailwind CSS |
| Data (mock) | Local JSON → swap for BE API later |
| Satellite source | Landsat 8 Band 10 TIRS1 |

---

## Project Structure

```
fe-water/
├── app/
│   ├── page.tsx          # Homepage — map view
│   ├── dashboard/        # Analytics dashboard
│   └── layout.tsx
├── components/
│   ├── map/              # Layer controls, heatmap, markers
│   ├── dashboard/        # Charts, alert feed, KPI cards
│   └── facility-panel/   # Slide-up detail panel
├── lib/
│   ├── mock-data/        # Landsat mock dataset
│   └── anomaly.ts        # Delta calculation logic
└── public/
```

---

## Data Flow

```
Landsat 8 TIRS1
      │
      ▼
  BE API (or mock JSON)
      │
      ├─► Prediction Layer   ─┐
      └─► Real-Time Layer    ─┴─► Delta Engine ─► Hotspot Map + Alerts
```

> Mock mode: the app reads from `lib/mock-data/` until the BE team delivers the real dataset.

---

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

To switch from mock to live data, set `NEXT_PUBLIC_API_URL` in `.env.local`.

---

## Roadmap

- [x] Map with 3 thermal layers
- [x] Hotspot overlay
- [x] Facility markers with info panel
- [ ] Water flow direction arrows
- [ ] Alert threshold configuration
- [ ] Historical playback (time slider)
- [ ] BE API integration

---

## Team

Frontend: this repo  
Backend & Data pipeline: separate team (Landsat ingestion, prediction model, API)

---

*Built for hackathon — thermal anomaly detection in water bodies near industrial facilities.*
