@AGENTS.md

# HeatWatch — Frontend Development Guide

## Project Context

Thermal water monitoring platform. Ingests Landsat 8 Band 10 (TIRS1) data, compares real-world temps against a predicted baseline, detects anomalies, traces them to industrial sources (data centers, factories), and fires alerts when thresholds are exceeded.

**Two pages:**
- `/` — Map page (primary, situational awareness)
- `/dashboard` — Analytics page (data-heavy, trend/comparison/accountability)

Backend is a separate team. For all phases until BE delivers: read from `public/data/*.json` files via fetch, same way you'd call a REST API. Do not hardcode data inline.

---

## Mock API Convention

All data calls go through `lib/api.ts`. Functions accept the same params a real API would (filters, time range, facility ID). Internally they fetch from `public/data/*.json`.

```
public/data/
├── hotspots.json           # active hotspot list with coords + delta
├── facilities.json         # data centers / factories with metadata
├── sensors.json            # water temperature sensor readings with coords + baseline
├── temperature-series.json # time-series: predicted vs actual per region
├── alerts.json             # alert history log
└── anomaly-scores.json     # daily anomaly index per region
```

When BE is ready: swap the fetch URLs in `lib/api.ts` to `NEXT_PUBLIC_API_URL`. Nothing else changes.

---

## Design Tokens

Dark-mode only. Apply via Tailwind config or CSS variables.

```
Background:   #0a0f1e   (bg-base)
Surface:      #111827   (bg-surface)
Border:       #1f2937   (border-subtle)
Accent:       #3b82f6   (blue-500)
Warning:      #f59e0b   (amber-400)
Critical:     #ef4444   (red-500)
Text primary: #f9fafb
Text muted:   #6b7280

Thermal scale (low → high):
  #313695 → #4575b4 → #74add1 → #fee090 → #fdae61 → #d73027
```

---

## Folder Structure

```
fe-water/
├── app/
│   ├── page.tsx              # Map page
│   ├── dashboard/
│   │   └── page.tsx          # Dashboard page
│   └── layout.tsx
├── components/
│   ├── map/
│   │   ├── MapContainer.tsx
│   │   ├── MapPage.tsx
│   │   ├── LayerControls.tsx
│   │   ├── SensorLayer.tsx       # Temperature sensor dots (replaces thermal heatmap)
│   │   ├── HotspotOverlay.tsx
│   │   ├── FacilityMarkers.tsx
│   │   ├── FacilityPanel.tsx     # Accepts inline prop for dashboard reuse
│   │   ├── FlowArrows.tsx
│   │   ├── thermal-grid.ts       # Map bounds + destinationPoint util only
│   │   └── useMapData.ts
│   ├── dashboard/
│   │   ├── useDashboardData.ts
│   │   ├── KPIBar.tsx
│   │   ├── TempComparisonChart.tsx
│   │   ├── AnomalyScoreChart.tsx
│   │   ├── FacilityTable.tsx
│   │   ├── TopOffendersChart.tsx
│   │   ├── AlertFeed.tsx
│   │   └── CorrelationPanel.tsx
│   └── ui/
│       ├── StatusBadge.tsx   # Normal / Warning / Critical
│       └── Sparkline.tsx
├── lib/
│   ├── api.ts                # All data fetching
│   ├── anomaly.ts            # Delta calc: real - predicted
│   ├── colors.ts             # STATUS_COLORS + deltaColor
│   ├── thresholds.ts         # THRESHOLDS, statusFromDelta
│   └── types.ts              # Shared TypeScript types
└── public/
    └── data/                 # Mock JSON files
```

---

## Shared Types (`lib/types.ts`)

Define these before coding components:

```ts
type LatLng = { lat: number; lng: number }

type Facility = {
  id: string
  name: string
  type: 'datacenter' | 'factory' | 'suspect'
  coords: LatLng
  currentTemp: number
  predictedTemp: number
  delta: number
  status: 'normal' | 'warning' | 'critical'
  lastUpdated: string
  news?: { title: string; url: string; date: string }[]
}

type Hotspot = {
  id: string
  coords: LatLng
  delta: number          // degrees above baseline
  radius: number         // meters
  suspectedFacilityIds: string[]
}

type TempReading = {
  timestamp: string
  region: string
  predicted: number
  actual: number
  delta: number
}

type Alert = {
  id: string
  timestamp: string
  facilityId: string
  facilityName: string
  delta: number
  status: 'ongoing' | 'resolved'
  severity: 'warning' | 'critical'
}

type SensorReading = {
  id: string
  coords: LatLng
  name: string
  waterBody?: string
  tempC: number        // measured water temperature
  baseline: number     // expected baseline temperature
  recordedAt: string   // ISO timestamp
}
```

---

## Development Phases

Work phase by phase. Complete all checklist items before moving to the next phase. Each phase ends with something visible and testable.

---

### Phase 1 — Foundation
> Goal: blank app runs, design system in place, routing works

- [x] Confirm Next.js version by reading `node_modules/next/dist/docs/`
- [x] Set up Tailwind with design tokens (colors above) in `tailwind.config.ts`
- [x] Create `app/layout.tsx` with dark background, base font, nav links (Map | Dashboard)
- [x] Create `lib/types.ts` with all shared types
- [x] Create stub `lib/api.ts` — functions exist but return empty arrays
- [x] Create `public/data/` with realistic mock JSON for all 5 files
- [x] Confirm `/` and `/dashboard` routes render without error

---

### Phase 2 — Map Page
> Goal: interactive map with thermal overlays and facility markers

- [x] Install and wire up map library (Mapbox GL JS or Leaflet + react-leaflet)
- [x] `MapContainer.tsx` — full-screen map, dark tile style
- [x] `LayerControls.tsx` — floating panel with toggles for sensor / hotspot / facility / flow layers
- [x] `SensorLayer.tsx` — colored dot per sensor: blue (normal) → green → amber → red (critical); hover tooltip with temp + Δ
- [x] `FacilityMarkers.tsx` — pin each facility from `facilities.json`; color by status
- [x] `HotspotOverlay.tsx` — circle overlays on hotspot coords, sized by radius, colored by delta
- [x] `FacilityPanel.tsx` — slide-up panel on marker click: name, status badge, temps, delta, news links; supports `inline` prop for dashboard reuse
- [x] Flow arrows — directional indicators on map showing probable water flow from hotspot toward source
- [x] Panel z-index fix — panel renders above Leaflet internal layers

---

### Phase 3 — Dashboard Page
> Goal: full analytics view with all 7 components

- [x] Page layout: top KPI bar, 2-column grid below
- [x] `KPIBar.tsx` — 4 stat cards: active hotspots / facilities over threshold / worst delta today / last satellite pass
- [x] `TempComparisonChart.tsx` — dual line chart (predicted vs actual), time range selector (24h / 7d / 30d), facility filter
- [x] `AnomalyScoreChart.tsx` — area chart, daily anomaly index, color bands (normal / elevated / critical)
- [x] `FacilityTable.tsx` — sortable table with all facilities; columns: name, location, current temp, predicted, delta, status, sparkline; click row → same FacilityPanel as map
- [x] `TopOffendersChart.tsx` — horizontal bar chart, facilities ranked by avg delta over selected period
- [x] `AlertFeed.tsx` — chronological log, each entry: timestamp / facility / delta / severity badge; filter by severity
- [x] `CorrelationPanel.tsx` — list of hotspots with "suspected source" facility + confidence %; derived from `hotspots.suspectedFacilityIds`
- [x] `StatusBadge.tsx` shared component — pill with color: green/amber/red for normal/warning/critical
- [x] `Sparkline.tsx` shared component — tiny inline chart for facility table

---

### Phase 4 — Alert System
> Goal: threshold breaches surface as visible warnings

- [ ] Define threshold constants (or make configurable) — e.g. delta > 2°C = warning, > 5°C = critical
- [ ] Alert evaluation runs on data load — scans facilities and hotspots
- [ ] Toast notification component — appears when a new critical alert is detected
- [ ] Alert count badge on Dashboard nav link
- [ ] `alerts.json` mock includes a mix of ongoing and resolved entries

---

### Phase 5 — Polish & BE Handoff Prep
> Goal: ready to swap mock data for real API with zero code changes

- [ ] All data reads go through `lib/api.ts` — no direct fetch outside of it
- [ ] `NEXT_PUBLIC_API_URL` env var wired in `lib/api.ts`; if not set, falls back to `/data/*.json`
- [ ] Loading states on all async components
- [ ] Empty states when data arrays are empty
- [ ] Error boundary on map and dashboard
- [ ] Mobile layout review (map page usable on phone; dashboard readable)
- [ ] Verify no hardcoded coords or values — everything from data files

---

## Coding Rules

- Read `node_modules/next/dist/docs/` before using any Next.js API — this version may differ from training data.
- add comments for clarify after. big part of changes
- No mock data inline in components — always fetch from `public/data/`.
- Keep components focused: one responsibility per file.
- Types live in `lib/types.ts`, not scattered across component files.
- Tailwind only for styling — no inline style objects unless absolutely necessary for map library integration.
