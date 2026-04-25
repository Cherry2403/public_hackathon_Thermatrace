@AGENTS.md

# HeatWatch — Frontend Development Guide

## Project Context

Thermal water monitoring platform. Ingests Landsat 8/9 Band 10 (TIRS1) satellite data, compares real-world water temperatures against a predicted baseline, detects thermal anomalies, traces them to industrial sources (data centers, factories), and fires alerts when thresholds are exceeded.

**Two pages:**
- `/` — Map page (primary, situational awareness)
- `/dashboard` — Analytics page (data-heavy, trend/comparison/accountability)

Backend is a separate team. Until BE delivers: read from `public/data/*.json` via fetch, exactly as you would call a real REST API. Never hardcode data inline in components.

**BE Integration:** When the backend is ready, change `ENDPOINTS` values in `lib/api.ts` to point at `NEXT_PUBLIC_API_URL`. Nothing else changes.

---

## Mock API Convention

All data calls go through `lib/api.ts`. Functions accept the same params a real API would (filters, time range, facility ID). Internally they fetch from `public/data/*.json`.

```
public/data/
├── hotspots.json             # active hotspot list with coords + delta
├── facilities.json           # data centers / factories with metadata
├── sensors.json              # water temperature sensor readings with coords + baseline
├── satellite-zones.json      # Landsat per-point outlet/background zone analysis
├── temperature-series.json   # time-series: predicted vs actual per region
├── alerts.json               # alert history log (mix of ongoing + resolved)
└── anomaly-scores.json       # daily anomaly index per region
```

---

## Design Tokens

Dark-mode only. All tokens live in `app/globals.css` inside `@theme inline` and are consumed as Tailwind CSS variables.

```
--color-base:              #0a0f1e   background
--color-surface:           #111827   cards / panels
--color-surface-elevated:  #1a2236   hover states
--color-border-subtle:     #1f2937
--color-border-strong:     #2c3a52
--color-accent:            #3b82f6   blue-500
--color-text-primary:      #f9fafb
--color-text-secondary:    #d1d5db
--color-text-muted:        #6b7280
--color-status-normal:     #22c55e
--color-status-warning:    #f59e0b
--color-status-critical:   #ef4444

Thermal scale (cold → hot):
  #313695 → #4575b4 → #74add1 → #fee090 → #fdae61 → #d73027
```

---

## Folder Structure (current)

```
fe-water/
├── app/
│   ├── globals.css               # design tokens + minimal custom CSS (keyframes only)
│   ├── layout.tsx                # root layout: AlertCountProvider > ToastProvider > NavBar
│   ├── page.tsx                  # → MapPage
│   └── dashboard/
│       └── page.tsx              # → DashboardPage (wrapped in ErrorBoundary)
├── components/
│   ├── layout/
│   │   └── NavBar.tsx            # nav links; Dashboard link shows live alert badge
│   ├── map/
│   │   ├── MapContainer.tsx      # Leaflet root; renders all layers in order
│   │   ├── MapPage.tsx           # dynamic import wrapper + ErrorBoundary
│   │   ├── LayerControls.tsx     # floating toggle panel; exports LayerToggles type
│   │   ├── SensorLayer.tsx       # colored dots per sensor (blue→red by Δ)
│   │   ├── SatelliteZoneLayer.tsx# Landsat outlet circle + background ring per zone
│   │   ├── SatelliteTileLayer.tsx# full-map GEE raster tiles (Landsat 8 / 9 scenes)
│   │   ├── HotspotOverlay.tsx    # anomaly radius circles
│   │   ├── FacilityMarkers.tsx   # facility pins colored by status
│   │   ├── FacilityPanel.tsx     # slide-up detail panel; inline prop for dashboard reuse
│   │   ├── FlowArrows.tsx        # directional flow bearing from hotspot → facility
│   │   ├── thermal-grid.ts       # AMSTERDAM_BOUNDS, AMSTERDAM_CENTER, destinationPoint util
│   │   └── useMapData.ts         # fetches facilities/hotspots/sensors/satelliteZones
│   ├── dashboard/
│   │   ├── useDashboardData.ts   # fetches data; fires toasts + sets alert badge count
│   │   ├── KPIBar.tsx            # 4 stat cards (hotspots / facilities / worst Δ / last pass)
│   │   ├── TempComparisonChart.tsx # dual line: predicted vs actual; range + region filter
│   │   ├── AnomalyScoreChart.tsx # area chart; normal/elevated/critical bands
│   │   ├── FacilityTable.tsx     # sortable table + sparkline; row click → FacilityPanel
│   │   ├── TopOffendersChart.tsx # horizontal bar chart by Δ
│   │   ├── AlertFeed.tsx         # chronological alert log with severity filter
│   │   └── CorrelationPanel.tsx  # hotspot → suspected facility + confidence %
│   └── ui/
│       ├── StatusBadge.tsx       # pill: green/amber/red for normal/warning/critical
│       ├── Sparkline.tsx         # tiny SVG inline trend chart
│       ├── Skeleton.tsx          # Skeleton, SkeletonCard, SkeletonChart, EmptyState
│       ├── Toast.tsx             # ToastProvider, useToast, ToastStack
│       ├── AlertCountContext.tsx  # shared live alert count (NavBar badge ↔ dashboard)
│       └── ErrorBoundary.tsx     # React class boundary; retry + reload actions
├── lib/
│   ├── api.ts                    # ENDPOINTS dict + all fetch functions; BE contract documented
│   ├── alertEvaluator.ts         # evaluateAlerts(), getCriticalAlerts() — runs on data load
│   ├── anomaly.ts                # delta calc: real - predicted
│   ├── colors.ts                 # STATUS_COLORS, deltaColor
│   ├── thresholds.ts             # THRESHOLDS (warning:2, critical:5), statusFromDelta
│   └── types.ts                  # all shared TypeScript types
└── public/
    └── data/                     # mock JSON (swap URLs in api.ts when BE is ready)
```

---

## Shared Types (`lib/types.ts`)

```ts
type LatLng = { lat: number; lng: number }
type Status   = 'normal' | 'warning' | 'critical'
type Severity = 'warning' | 'critical'
type RiskLevel = 'HIGH' | 'MEDIUM' | 'LOW'
type TimeRange = '24h' | '7d' | '30d'

type Facility = {
  id: string; name: string; type: 'datacenter' | 'factory' | 'suspect'
  coords: LatLng; currentTemp: number; predictedTemp: number
  delta: number; status: Status; lastUpdated: string
  news?: { title: string; url: string; date: string }[]
}

type Hotspot = {
  id: string; coords: LatLng; delta: number; radius: number
  suspectedFacilityIds: string[]; waterBody?: string
}

type SensorReading = {
  id: string; coords: LatLng; name: string; waterBody?: string
  tempC: number; baseline: number; recordedAt: string
}

type SatelliteZone = {
  id: string; name: string; coords: LatLng; waterBody?: string
  outletRadiusM: number; backgroundRadiusM: number   // BE: outlet_buffer=300m, analysis_buffer=500m
  outletTempC: number | null; backgroundTempC: number | null; delta: number | null
  predictedOutletTempC: number | null; predictedBackgroundTempC: number | null; predictedDelta: number | null
  riskLevel: RiskLevel; satellite?: string; observedAt: string
}

type TempReading = { timestamp: string; region: string; predicted: number; actual: number; delta: number }

type Alert = {
  id: string; timestamp: string; facilityId: string; facilityName: string
  delta: number; status: 'ongoing' | 'resolved'; severity: Severity; message?: string
}

type AnomalyScore = { date: string; region: string; score: number; band: 'normal' | 'elevated' | 'critical' }
```

---

## BE ↔ FE Data Contract

Full mapping documented in `lib/api.ts` header. Summary:

| BE field (analysis/app.py) | FE field (SatelliteZone) |
|---|---|
| `outlet_temp_c` | `outletTempC` |
| `background_temp_c` | `backgroundTempC` |
| `delta_temp_c` | `delta` |
| `outlet_pred_c` | `predictedOutletTempC` |
| `background_pred_c` | `predictedBackgroundTempC` |
| `delta_pred_c` | `predictedDelta` |
| `risk_level` HIGH/MEDIUM/LOW | `riskLevel` |
| `SPACECRAFT_ID` | `satellite` |
| outlet_buffer 300 m | `outletRadiusM` |
| analysis_buffer 500 m | `backgroundRadiusM` |

GEE raster tile URLs (from derk/index.html) are hardcoded in `SatelliteTileLayer.tsx` under `SATELLITE_TILE_URLS`. Swap to a dynamic endpoint when BE exposes one.

---

## Development Phases

### Phase 1 — Foundation ✅
- [x] Next.js + Tailwind setup with design tokens
- [x] `app/layout.tsx` with dark background, base font, nav links
- [x] `lib/types.ts`, stub `lib/api.ts`, `public/data/` mock files
- [x] `/` and `/dashboard` routes render without error

### Phase 2 — Map Page ✅
- [x] Leaflet + react-leaflet full-screen map, dark tile style
- [x] `LayerControls.tsx` — floating panel: sensors / satellite zones / full thermal map / hotspots / facilities / flow
- [x] `SensorLayer.tsx` — dot per sensor, blue→red by Δ, hover tooltip
- [x] `SatelliteZoneLayer.tsx` — outlet circle (solid) + background ring (dashed) per Landsat zone, colored by risk
- [x] `SatelliteTileLayer.tsx` — full-scene GEE raster overlay; dropdown to switch Landsat 8 / 9 scene
- [x] `FacilityMarkers.tsx` — pins by status; `HotspotOverlay.tsx` — anomaly circles
- [x] `FacilityPanel.tsx` — detail panel on click; supports `inline` prop for dashboard reuse
- [x] `FlowArrows.tsx` — directional bearing hotspot → suspected facility
- [x] Panel z-index + rendering order fixed (zones → sensors → hotspots → flow → facilities)

### Phase 3 — Dashboard Page ✅
- [x] KPIBar (4 cards), TempComparisonChart, AnomalyScoreChart
- [x] FacilityTable (sortable + sparkline + FacilityPanel modal)
- [x] TopOffendersChart, AlertFeed (severity filter), CorrelationPanel
- [x] StatusBadge + Sparkline shared components

### Phase 4 — Alert System ✅
- [x] `lib/thresholds.ts` — `THRESHOLDS` (warning: 2°C, critical: 5°C), `statusFromDelta`, `severityFromDelta`
- [x] `lib/alertEvaluator.ts` — scans facilities + unregistered hotspots; returns `Alert[]` with messages
- [x] `components/ui/Toast.tsx` — `ToastProvider`, `useToast()`, `ToastStack`; auto-dismiss; mobile bottom / desktop top-right
- [x] `components/ui/AlertCountContext.tsx` — shared count; NavBar shows red badge on Dashboard link
- [x] `useDashboardData` fires toasts for critical ongoing alerts on first load; deduped per session

### Phase 5 — Polish & BE Handoff Prep ✅
- [x] All data reads through `lib/api.ts`; `NEXT_PUBLIC_API_URL` env var wired with `/data` fallback
- [x] `components/ui/Skeleton.tsx` — `Skeleton`, `SkeletonCard`, `SkeletonChart`, `EmptyState` (5 icon variants)
- [x] Loading skeletons + empty states on all dashboard components
- [x] `components/ui/ErrorBoundary.tsx` — class component; retry + reload; wraps Map and Dashboard
- [x] Mobile responsive: dashboard grid cols-1→2→4; toast repositions on small screens
- [x] No hardcoded coords/values — everything from data files

### Phase 6 — BE Integration
- [ ] Set `NEXT_PUBLIC_API_URL` in `fe-water/.env.local` to BE base URL (e.g. `https://api.example.com/api`)
- [ ] Swap `ENDPOINTS` values in `lib/api.ts` (one line each — see `BACKEND_NEED.md` for exact paths)
- [ ] Verify BE responds with correct CORS headers for FE origin
- [ ] Test each endpoint against live BE; confirm response shapes match `lib/types.ts`
- [ ] If BE requires auth token: add `Authorization: Bearer <token>` header injection in `request()` in `lib/api.ts`
- [ ] Replace hardcoded GEE tile URLs in `SatelliteTileLayer.tsx` `SATELLITE_TILE_URLS` with fresh BE-generated URLs (or wire `getTileUrls()` if BE exposes `/api/tile-urls`)
- [ ] Confirm `/api/satellite-zones` returns `SatelliteZone[]` with all fields from `BACKEND_NEED.md` §4
- [ ] Confirm `/api/temperature-series` returns one row per (timestamp × region); regions must be exact strings `"Noordzeekanaal"`, `"IJ"`, `"Amstel"`
- [ ] Confirm `/api/anomaly-scores` returns one row per (date × region) with `band` field (`normal` / `elevated` / `critical`)
- [ ] Confirm `/api/alerts` is sorted newest-first and `status` transitions correctly to `"resolved"`
- [ ] Remove `public/data/*.json` mock files (or keep as fallback with a `USE_MOCK_DATA` flag)
- [ ] Smoke-test map page: all layers load; zone circles render with correct risk colours
- [ ] Smoke-test dashboard: KPI bar, charts, alert feed all show live data; toasts fire for critical alerts

---

## Coding Rules

- **Tailwind-first:** use Tailwind utility classes for all styling. Plain CSS only for things Tailwind cannot do (`@keyframes`, map library overrides, `::selection`, scrollbar pseudo-elements).
- `globals.css` contains only: `@import "tailwindcss"`, `@theme inline` token block, unavoidable `@keyframes`. Everything else → Tailwind.
- Read `node_modules/next/dist/docs/` before using any Next.js API — this version may differ from training data.
- Add comments on significant blocks, especially map library integrations and BE integration points.
- No mock data inline in components — always fetch from `public/data/`.
- One responsibility per file. Types in `lib/types.ts` only.
- Inline `style={{}}` only when a map library (Leaflet/react-leaflet) forces it — never for cosmetic styling.
