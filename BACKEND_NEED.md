# HeatWatch — Backend Requirements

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

The BE must respond with:

```
Access-Control-Allow-Origin: <FE origin>
Access-Control-Allow-Methods: GET
Access-Control-Allow-Headers: Content-Type, Authorization
```

---

## Thresholds (shared logic)

| Threshold | Value | Used in |
|---|---|---|
| `warning` | **Δ ≥ 2 °C** | `statusFromDelta()`, `severityFromDelta()`, FacilityTable colouring, alert evaluation |
| `critical` | **Δ ≥ 5 °C** | Same; triggers toast notifications and NavBar badge |

Source: `fe-water/lib/thresholds.ts`.

---

## Endpoints

### 1. `GET /api/facilities`

Returns the full list of monitored industrial facilities.

**FE function:** `getFacilities(filters?)`  
**Query params (optional, FE filters client-side today but BE may support):**

| Param | Values | Notes |
|---|---|---|
| `status` | `normal \| warning \| critical` | |
| `type` | `datacenter \| factory \| suspect` | |

**Response — `Facility[]`**

```jsonc
[
  {
    "id": "dc-amsterdam-1",
    "name": "AMS1 Data Center",
    "type": "datacenter",             // "datacenter" | "factory" | "suspect"
    "operator": "Equinix",            // optional
    "coords": { "lat": 52.378, "lng": 4.898 },
    // ── Satellite-derived thermal fields (NO per-facility sensors exist) ──
    // BE: spatial join of facility.coords with nearby SatelliteZone records;
    //     average outletTempC / backgroundTempC over the most recent 7 days of overpasses.
    "avgOutletTempC": 24.6,           // °C — 7-day avg satellite outlet temp near facility coords
    "avgBaselineTempC": 18.9,         // °C — 7-day avg satellite background (reference) temp
    "delta": 5.7,                     // avgOutletTempC − avgBaselineTempC
    "status": "critical",             // derived from delta: normal/<2 | warning/≥2 | critical/≥5
    "lastSatellitePass": "2026-04-25T10:42:00Z", // ISO 8601 — date of most recent Landsat overpass
    // ─────────────────────────────────────────────────────────────────────
    "description": "Primary colocation facility …", // optional
    "news": [                         // optional — recent press about thermal discharge
      {
        "title": "AMS1 expands cooling capacity",
        "url": "https://example.com/article",
        "date": "2024-01-10",
        "source": "DatacenterDynamics" // optional
      }
    ]
  }
]
```

> **Important:** there are no physical sensors at individual facilities. `avgOutletTempC` and `avgBaselineTempC` are computed by the BE by finding all `SatelliteZone` records within ~500 m of the facility's coordinates and averaging their `outletTempC` / `backgroundTempC` values over the last 7 days of Landsat overpasses. `lastSatellitePass` is the timestamp of the most recent such overpass.

**BE source:** known facility registry + spatial join against `get_observation_dataframe()` output (grouped by date + nearest zone).

---

### 2. `GET /api/hotspots`

Returns currently detected thermal anomaly hotspots.

**FE function:** `getHotspots()`

**Response — `Hotspot[]`**

```jsonc
[
  {
    "id": "hs-1",
    "coords": { "lat": 52.374, "lng": 4.901 },
    "delta": 3.1,                     // °C above local baseline
    "radius": 300,                    // metres — matches outlet_buffer in analysis
    "detectedAt": "2024-01-15T08:00:00Z",
    "suspectedFacilityIds": ["dc-amsterdam-1"], // zero or more facility IDs
    "confidence": 0.87,               // 0–1 float; HIGH risk → ≥0.9
    "flowDirectionDeg": 225,          // optional — bearing of plume flow (0–360)
    "waterBody": "Noordzeekanaal"     // optional
  }
]
```

**BE source:** `analysis/app.py` — rows where `anomaly_flag=True` from `get_observation_dataframe()`. Map `risk_level=HIGH` → `confidence ≥ 0.9`, `MEDIUM` → `0.6–0.89`, `LOW` → `< 0.6`.

---

### 3. `GET /api/sensors`

Returns point readings from in-situ water temperature sensors / buoys (future hardware feeds).

**FE function:** `getSensors()`

**Response — `SensorReading[]`**

```jsonc
[
  {
    "id": "sensor-ij-01",
    "coords": { "lat": 52.375, "lng": 4.912 },
    "name": "IJ Sensor 01",
    "waterBody": "IJ",               // optional
    "tempC": 17.4,                   // °C — latest measured water temperature
    "baseline": 14.2,                // °C — seasonal / historical reference
    "recordedAt": "2024-01-15T09:45:00Z"
  }
]
```

**Note:** These are real sensor buoys (future). Until hardware is deployed, mock data is used.

---

### 4. `GET /api/satellite-zones`

Per-point Landsat thermal analysis zones — the core output of `analysis/app.py`.

**FE function:** `getSatelliteZones()`  
**Query params (optional):** `?waterBody=IJ`

**Response — `SatelliteZone[]`**

```jsonc
[
  {
    "id": "zone-ij-dc1",
    "name": "IJ Zone — AMS1",
    "coords": { "lat": 52.376, "lng": 4.899 },
    "waterBody": "IJ",
    "outletRadiusM": 300,            // outlet_buffer — always 300 in current analysis
    "backgroundRadiusM": 500,        // analysis_buffer / background ring outer radius
    "outletTempC": 19.1,             // outlet zone mean temp from latest Landsat overpass (null if no data)
    "backgroundTempC": 15.8,         // background reference zone mean temp
    "delta": 3.3,                    // outletTempC − backgroundTempC
    "predictedOutletTempC": 17.5,    // daily interpolation — outlet_pred_c
    "predictedBackgroundTempC": 15.2,
    "predictedDelta": 2.3,           // delta_pred_c
    "riskLevel": "MEDIUM",           // "HIGH" | "MEDIUM" | "LOW" — from BE thresholds
    "satellite": "LANDSAT_8_C2",     // SPACECRAFT_ID from image metadata
    "observedAt": "2024-01-14T10:22:00Z" // ISO — date of the Landsat overpass
  }
]
```

**BE field mapping from `analysis/app.py`:**

| BE CSV column | FE field |
|---|---|
| `outlet_temp_c` | `outletTempC` |
| `background_temp_c` | `backgroundTempC` |
| `delta_temp_c` | `delta` |
| `outlet_pred_c` | `predictedOutletTempC` |
| `background_pred_c` | `predictedBackgroundTempC` |
| `delta_pred_c` | `predictedDelta` |
| `risk_level` (`HIGH`/`MEDIUM`/`LOW`) | `riskLevel` |
| `SPACECRAFT_ID` | `satellite` |
| outlet_buffer = 300 m | `outletRadiusM` |
| analysis_buffer = 500 m | `backgroundRadiusM` |

**BE source:** `get_observation_dataframe()` joined with `build_daily_interpolation()`, output serialised to JSON.

---

### 5. `GET /api/temperature-series`

Time-series of predicted vs actual temperatures per water-body region. Powers the TempComparisonChart on the dashboard.

**FE function:** `getTemperatureSeries(query?)`  
**Query params (optional, FE filters client-side today):**

| Param | Values | Notes |
|---|---|---|
| `range` | `24h \| 7d \| 30d` | filter by time window |
| `region` | `Noordzeekanaal \| IJ \| Amstel` | filter by water body |

**Response — `TempReading[]`**

```jsonc
[
  {
    "timestamp": "2024-01-14T12:00:00Z",
    "region": "Noordzeekanaal",
    "predicted": 15.8,               // °C — baseline model or interpolated prediction
    "actual": 17.4,                  // °C — measured / satellite-derived
    "delta": 1.6                     // actual − predicted
  }
]
```

**Regions used in FE:** `"Noordzeekanaal"`, `"IJ"`, `"Amstel"` (exact string match).

**BE source:** `get_observation_dataframe()` → aggregate per date + water body. One row per (timestamp × region). Sort by timestamp ascending.

---

### 6. `GET /api/alerts`

Historical and active thermal exceedance alerts.

**FE function:** `getAlerts(filters?)`  
**Query params (optional):**

| Param | Values |
|---|---|
| `severity` | `warning \| critical` |
| `facilityId` | facility ID string |
| `status` | `ongoing \| resolved` |

**Response — `Alert[]`** (sorted newest-first)

```jsonc
[
  {
    "id": "alert-001",
    "timestamp": "2024-01-15T08:15:00Z",
    "facilityId": "dc-amsterdam-1",
    "facilityName": "AMS1 Data Center",
    "delta": 5.2,                    // °C above threshold at time of alert
    "status": "ongoing",             // "ongoing" | "resolved"
    "severity": "critical",          // "warning" | "critical"
    "message": "Thermal plume Δ 5.2 °C detected in IJ near AMS1." // optional
  }
]
```

**Logic:** An alert is `critical` if `delta ≥ 5`, `warning` if `delta ≥ 2`. `status` transitions to `"resolved"` when delta drops below the threshold for ≥ 1 overpass.

---

### 7. `GET /api/anomaly-scores`

Daily anomaly index per water-body region. Powers the AnomalyScoreChart on the dashboard.

**FE function:** `getAnomalyScores(region?)`  
**Query params (optional):** `?region=IJ`

**Response — `AnomalyScore[]`**

```jsonc
[
  {
    "date": "2024-01-14",            // YYYY-MM-DD
    "region": "Noordzeekanaal",
    "score": 72.5,                   // 0–100+ composite anomaly index
    "band": "elevated"               // "normal" | "elevated" | "critical"
  }
]
```

**Band thresholds (suggested):** `normal` < 40, `elevated` 40–79, `critical` ≥ 80. Align with `risk_level` output from `build_daily_interpolation()`.

**BE source:** `build_daily_interpolation()` → aggregate per date + water body. One row per (date × region).

---

## GEE Raster Tile URLs

The FE currently uses hardcoded GEE tile URLs in `fe-water/components/map/SatelliteTileLayer.tsx`:

```ts
SATELLITE_TILE_URLS = {
  landsat8: "https://earthengine.googleapis.com/v1/projects/stayhydrated-494408/maps/<map-id-l8>/tiles/{z}/{x}/{y}",
  landsat9: "https://earthengine.googleapis.com/v1/projects/stayhydrated-494408/maps/<map-id-l9>/tiles/{z}/{x}/{y}",
}
```

GEE tile URLs expire. When the BE generates fresh tiles:

1. Return updated URLs from a new endpoint, e.g.:

```jsonc
// GET /api/tile-urls
{
  "landsat8": "https://earthengine.googleapis.com/v1/projects/…/tiles/{z}/{x}/{y}",
  "landsat9": "https://earthengine.googleapis.com/v1/projects/…/tiles/{z}/{x}/{y}"
}
```

2. The FE will add a `getTileUrls()` call and pass the result to `SatelliteTileLayer` — no other changes needed.

Until then, swap the hardcoded strings in `SatelliteTileLayer.tsx` whenever tiles are regenerated.

---

## Summary Table

| Endpoint | Method | FE function | Response type | Auth required |
|---|---|---|---|---|
| `/api/facilities` | GET | `getFacilities()` | `Facility[]` | TBD |
| `/api/hotspots` | GET | `getHotspots()` | `Hotspot[]` | TBD |
| `/api/sensors` | GET | `getSensors()` | `SensorReading[]` | TBD |
| `/api/satellite-zones` | GET | `getSatelliteZones()` | `SatelliteZone[]` | TBD |
| `/api/temperature-series` | GET | `getTemperatureSeries()` | `TempReading[]` | TBD |
| `/api/alerts` | GET | `getAlerts()` | `Alert[]` | TBD |
| `/api/anomaly-scores` | GET | `getAnomalyScores()` | `AnomalyScore[]` | TBD |
| `/api/tile-urls` *(future)* | GET | `getTileUrls()` | `{ landsat8: string, landsat9: string }` | TBD |

If the BE adds token-based auth, add a single `Authorization: Bearer <token>` header injection point inside the `request()` function in `fe-water/lib/api.ts` — the FE is already structured for this.

---

## Integration Checklist (FE side)

See **Phase 6** in `fe-water/AGENTS.md` for the full FE integration checklist.
