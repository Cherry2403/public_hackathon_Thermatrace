# HeatWatch — Backend Requirements & Checklist

This document describes every REST endpoint the frontend expects from the backend. It is the single source of truth for the BE ↔ FE data contract.

All FE fetches flow through `fe-water/lib/api.ts`. When the BE is ready, only the `ENDPOINTS` dictionary in that file needs to change — all types, filters, and component logic stay the same.

---

## Environment Variable

```
NEXT_PUBLIC_API_URL=https://your-backend.example.com/api
```

Set this in `fe-water/.env.local`. If unset, the FE falls back to `public/data/*.json` (mock files).

---

## CORS

> ✅ **DONE** — `server/src/server.py` already sets `allow_origins=["*"]`, `allow_methods=["GET"]`.

---

## Thresholds (shared logic)

| Threshold | Value | Used in |
|---|---|---|
| `warning` | **Δ ≥ 2 °C** | `statusFromDelta()`, `severityFromDelta()`, FacilityTable colouring, alert evaluation |
| `critical` | **Δ ≥ 5 °C** | Same; triggers toast notifications and NavBar badge |

Source: `fe-water/lib/thresholds.ts`.

---

## What's Already Built (server/src/)

| Route | File | Notes |
|---|---|---|
| `GET /v1/datacenter` | `server.py` | Lists all datacenters from DuckDB with pagination |
| `GET /v1/sensor` | `server.py` | Lists sensors; supports `?linked=<dc-uuid>&r=<meters>` spatial filter |
| `GET /v1/sensor/{id}` | `server.py` | Single sensor lookup |
| `GET /v1/sensor/{id}/data` | `server.py` | Time-series measurements with `beg`/`end` unix timestamp filters |
| `GET /v1/layers/datacenters` | `layer/builtin.py` | GeoJSON FeatureCollection of all datacenters |
| `GET /v1/layers/sensors` | `layer/builtin.py` | GeoJSON FeatureCollection of sensors (+ spatial filter) |
| `GET /v1/layers/rws/watertemperature` | `layer/rws_waterinfo.py` | Live RWS Waterinfo temperature readings, 5-min cache, reprojected to WGS84 |
| `GET /v1/layers/copernicus/{z}/{x}/{y}` | `layer/copernicus.py` | Sentinel-3 SLSTR thermal tile proxy via OpenEO/Copernicus Dataspace |

**DB schema** (DuckDB): `datacenters`, `sensors`, `measurements`, `measurement_types` tables + `haversine_km` macro.

---

## Endpoint Checklist for FE Integration

### ✅ 1. CORS
Already configured in `server.py`. No action needed.

---

### ❌ 2. `GET /api/facilities` — **MISSING**
**FE function:** `getFacilities(filters?)`

The FE needs a list of facilities with thermal delta data. The server has datacenters in DuckDB (`/v1/datacenter`) but they **lack thermal fields**.

**What's needed:**
- [ ] Add `avgRealTempC`, `avgPredictedTempC`, `delta`, `status`, `dataSource` fields per facility
- [ ] Join datacenter rows with sensor measurements to compute 7-day average temperatures
- [ ] Derive `status` from delta: `normal` (<2 °C) | `warning` (≥2 °C) | `critical` (≥5 °C)
- [ ] Expose at `GET /api/facilities` (or alias `/v1/datacenter` → FE-compatible shape)

**Partly available from:** `/v1/datacenter` (has `id`, `name`, `lat`, `lon`, `address`) + `/v1/sensor/{id}/data` (has temperature measurements). Missing: thermal computation and response reshaping.

**Response shape:**
```jsonc
{
  "id": "dc-amsterdam-1",
  "name": "AMS1 Data Center",
  "type": "datacenter",
  "operator": "Equinix",            // optional
  "coords": { "lat": 52.378, "lng": 4.898 },
  "avgRealTempC": 24.6,
  "avgPredictedTempC": 18.9,
  "delta": 5.7,
  "status": "critical",
  "dataSource": "Sensor buoy IJ-01 · 2026-04-25T10:30Z",
  "description": "...",             // optional
  "news": []                        // optional
}
```

---

### ⚠️ 3. `GET /api/sensors` — **PARTIALLY AVAILABLE**
**FE function:** `getSensors()`

**What exists:** `/v1/sensor` returns sensors with `id`, `name`, `lat`, `lon`, `organization`. Latest temperature value is in `/v1/sensor/{id}/data`.

**What's missing:**
- [ ] Add `tempC` (latest measured temperature) to each sensor row
- [ ] Add `baseline` field (seasonal/historical reference temperature)
- [ ] Add `waterBody` field (optional, e.g. `"IJ"`)
- [ ] Add `recordedAt` ISO timestamp field
- [ ] Expose at `GET /api/sensors` with FE-compatible shape (or reshape `/v1/sensor`)

**Partly available from:** `/v1/sensor` + `/v1/sensor/{id}/data`. Just needs a JOIN and reshaping.

**Response shape:**
```jsonc
{
  "id": "sensor-ij-01",
  "coords": { "lat": 52.375, "lng": 4.912 },
  "name": "IJ Sensor 01",
  "waterBody": "IJ",               // optional
  "tempC": 17.4,
  "baseline": 14.2,
  "recordedAt": "2024-01-15T09:45:00Z"
}
```

---

### ❌ 4. `GET /api/hotspots` — **MISSING**
**FE function:** `getHotspots()`

**What's needed:**
- [ ] Detect anomaly zones where `delta ≥ 2 °C` (warning) using sensor + datacenter spatial join
- [ ] Map risk levels: `HIGH` → `confidence ≥ 0.9`, `MEDIUM` → `0.6–0.89`, `LOW` → `< 0.6`
- [ ] Expose at `GET /api/hotspots`

**Partly available from:** Sensor measurements in DuckDB can be spatially joined with datacenters to compute deltas. RWS live data (`/v1/layers/rws/watertemperature`) can supplement.

**Response shape:**
```jsonc
{
  "id": "hs-1",
  "coords": { "lat": 52.374, "lng": 4.901 },
  "delta": 3.1,
  "radius": 300,
  "detectedAt": "2024-01-15T08:00:00Z",
  "suspectedFacilityIds": ["dc-amsterdam-1"],
  "confidence": 0.87,
  "flowDirectionDeg": 225,         // optional
  "waterBody": "Noordzeekanaal"    // optional
}
```

---

### ❌ 5. `GET /api/satellite-zones` — **MISSING**
**FE function:** `getSatelliteZones()`  
**Query params:** `?waterBody=IJ`

**What exists:** `/v1/layers/copernicus/{z}/{x}/{y}` serves Sentinel-3 SLSTR thermal map tiles (PNG). This is a tile layer, not analysis data.

**What's missing:**
- [ ] Per-zone thermal analysis output (outlet vs background temperature comparison)
- [ ] This requires running the Landsat/satellite analysis pipeline (`analysis/app.py` if it exists) or computing from Copernicus data
- [ ] Expose at `GET /api/satellite-zones`

**Response shape:**
```jsonc
{
  "id": "zone-ij-dc1",
  "name": "IJ Zone — AMS1",
  "coords": { "lat": 52.376, "lng": 4.899 },
  "waterBody": "IJ",
  "outletRadiusM": 300,
  "backgroundRadiusM": 500,
  "outletTempC": 19.1,
  "backgroundTempC": 15.8,
  "delta": 3.3,
  "predictedOutletTempC": 17.5,
  "predictedBackgroundTempC": 15.2,
  "predictedDelta": 2.3,
  "riskLevel": "MEDIUM",
  "satellite": "LANDSAT_8_C2",
  "observedAt": "2024-01-14T10:22:00Z"
}
```

---

### ⚠️ 6. `GET /api/temperature-series` — **PARTIALLY AVAILABLE**
**FE function:** `getTemperatureSeries(query?)`  
**Query params:** `?range=24h|7d|30d&facilityId=<id>`

**What exists:** `/v1/sensor/{id}/data` returns time-stamped temperature measurements with `beg`/`end` unix timestamp filters.

**What's missing:**
- [ ] Aggregate sensor data per facility (link sensors → datacenters via haversine join)
- [ ] Add `predicted` (baseline) values alongside `actual` measurements
- [ ] Sort by timestamp ascending
- [ ] Expose at `GET /api/temperature-series` with FE shape

**Response shape:**
```jsonc
{
  "timestamp": "2024-01-14T12:00:00Z",
  "facilityId": "fac-equinix-am3",
  "facilityName": "Equinix AM3",
  "predicted": 15.8,
  "actual": 17.4
}
```

---

### ❌ 7. `GET /api/alerts` — **MISSING**
**FE function:** `getAlerts(filters?)`  
**Query params:** `?severity=warning|critical&facilityId=<id>&status=ongoing|resolved`

**What's needed:**
- [ ] Evaluate delta thresholds per facility: `critical` if `delta ≥ 5`, `warning` if `delta ≥ 2`
- [ ] Track alert `status`: `ongoing` (delta still above threshold) vs `resolved` (dropped below for ≥ 1 reading)
- [ ] Return sorted newest-first

**Partly available from:** Can be derived by scanning sensor measurements + datacenter spatial links already in DuckDB.

**Response shape:**
```jsonc
{
  "id": "alert-001",
  "timestamp": "2024-01-15T08:15:00Z",
  "facilityId": "dc-amsterdam-1",
  "facilityName": "AMS1 Data Center",
  "delta": 5.2,
  "status": "ongoing",
  "severity": "critical",
  "message": "Thermal plume Δ 5.2 °C detected near AMS1."
}
```

---

### ⚠️ 8. `GET /api/tile-urls` — **FUTURE / OPTIONAL**
Serves fresh GEE (Google Earth Engine) Landsat tile URLs so FE doesn't use hardcoded expiring ones.

- [ ] Implement only if GEE tiles are being regenerated regularly
- [ ] For now: manually update hardcoded URLs in `fe-water/components/map/SatelliteTileLayer.tsx`

**Response shape:**
```jsonc
{
  "landsat8": "https://earthengine.googleapis.com/v1/projects/…/tiles/{z}/{x}/{y}",
  "landsat9": "https://earthengine.googleapis.com/v1/projects/…/tiles/{z}/{x}/{y}"
}
```

---

## Summary Checklist

| Endpoint | Status | Notes |
|---|---|---|
| CORS | ✅ Done | `allow_origins=["*"]` in server.py |
| `GET /api/facilities` | ❌ Missing | Datacenters exist in DB, need thermal fields added |
| `GET /api/sensors` | ⚠️ Partial | Sensor list exists; need `tempC`, `baseline`, `recordedAt` joined in |
| `GET /api/hotspots` | ❌ Missing | Need anomaly detection over sensor+DC spatial join |
| `GET /api/satellite-zones` | ❌ Missing | Copernicus tiles exist but no per-zone analysis output |
| `GET /api/temperature-series` | ⚠️ Partial | Raw measurements exist; need facility aggregation + predicted values |
| `GET /api/alerts` | ❌ Missing | Need delta threshold evaluation + status tracking |
| `GET /api/tile-urls` | ⚠️ Future | Optional; manual tile URL update works for now |

---

## Integration Notes

- FE base URL: set `NEXT_PUBLIC_API_URL` in `fe-water/.env.local`
- FE also uses `NEXT_PUBLIC_BACKEND_URL` (defaults to `http://localhost:8000`) for the `/v1/layers/rws/watertemperature` live layer — **this is already wired up and working**
- Auth: if token-based auth is added, inject `Authorization: Bearer <token>` inside `request()` in `fe-water/lib/api.ts` — already structured for this

---

## What the FE Currently Uses Live from the Backend

- ✅ `GET /v1/layers/rws/watertemperature` → `getRwsSensors()` in `api.ts` — **live RWS sensor layer on the map works now**
- ✅ `GET /v1/layers/copernicus/{z}/{x}/{y}` → Sentinel-3 thermal tile layer on the map
- Everything else falls back to `public/data/*.json` mock files
