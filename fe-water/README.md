# HeatWatch — Thermal Water Monitoring Platform

> Real-time satellite-based thermal anomaly detection for water bodies.  
> Spot hotspots. Trace the source. Trigger the right alerts.

---

## What It Does

HeatWatch ingests Landsat 8 Band 10 (TIRS1) thermal infrared data and compares it against a predicted baseline. When real-world temperatures spike beyond what the model expects, the system flags anomalies, traces probable flow paths, and surfaces the likely culprits — data centers, factories, industrial discharge points.

**Core capabilities:**

- **3-Layer Thermal Map** — Toggle Predicted and Real-Time layers independently; when both are on, Combined view activates automatically showing the delta
- **Hotspot Detection** — Visual heatmap overlay marking temperature anomalies
- **Root Cause Tracing** — Water flow direction arrows pointing back to suspect sources
- **Facility Drill-Down** — Click any data center or factory marker to see live info, latest news, and related alerts
- **Alert System** — Automatic warnings when real-world temps exceed the prediction threshold
- **Analytics Dashboard** — Time-series tracking, anomaly scoring, and algorithm outputs

---

## Map Layers

Layers are additive, not mutually exclusive. Each can be toggled on/off independently via floating controls on the map.

| Layer | Toggle | What It Shows |
|---|---|---|
| **Prediction** | on/off | Expected temperature from baseline model |
| **Real-Time** | on/off | Actual measurements from Landsat 8 TIRS1 |
| **Combined** | auto (both on) | Delta heatmap — where real > predicted = anomaly zone |

When both Prediction and Real-Time are enabled, the Combined view activates automatically and renders the temperature delta as a color-coded overlay.

---

## Pages

### Map (Homepage `/`)

The primary interface. Satellite map with thermal overlays, facility markers, and hotspot indicators. Designed for situational awareness — see the full picture at a glance, click into detail when needed.

### Dashboard (`/dashboard`)

A data-heavy analysis page separate from the map. Built for deeper investigation, trend reading, and facility accountability. The dashboard does not show a map — it shows **numbers, patterns, and comparisons** that the map cannot communicate.

**KPI Bar (top row)**
- Total active hotspots right now
- Number of facilities currently over threshold
- Worst anomaly delta recorded today (°C above baseline)
- Last satellite pass timestamp

**Predicted vs Real-Time Comparison Chart**
- Line chart: predicted temperature curve vs actual readings over time
- Highlight bands showing when and how far real diverged from predicted
- Selectable time range: last 24h / 7d / 30d
- Per-region or per-facility filter

**Anomaly Score Over Time**
- Area chart showing the cumulative anomaly index per day
- Useful for spotting gradual escalation vs sudden spikes
- Color bands: normal / elevated / critical

**Facility Tracking Table**
- One row per monitored data center / factory / suspect site
- Columns: Name, Location, Current Temp, Predicted Temp, Delta, Status (Normal / Warning / Critical), Last Updated
- Sortable and filterable — e.g. sort by worst delta, filter by Critical only
- Click a row → opens the same detail panel as clicking on the map marker
- Shows latest news snippet and a mini sparkline for that facility's recent readings

**Top Offenders Ranking**
- Bar chart of facilities ranked by average delta over selected time period
- Quickly answers: which facility is responsible for the most thermal pollution

**Alert History Feed**
- Chronological log of all triggered alerts
- Each entry: timestamp, facility name, delta value, status (resolved / ongoing)
- Filter by severity or facility

**Correlation Panel**
- Shows which hotspots on the map correlate with which facilities
- E.g. "Hotspot #3 — 87% probability source: [Facility X], based on flow direction and temperature gradient"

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
