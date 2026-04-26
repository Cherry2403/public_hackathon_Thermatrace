// =============================================================================
// BE ↔ FE DATA CONTRACT
// =============================================================================
// This file is the single integration point. When analysis/app.py is wired to
// a real backend, only the ENDPOINTS values change. All function signatures,
// filter shapes, and return types stay the same.
//
// MATCH TABLE — analysis output → FE endpoint:
//
// BE (analysis/app.py)                       FE endpoint + type
// ─────────────────────────────────────────────────────────────
// get_observation_dataframe() → CSV          → getTemperatureSeries() → TempReading[]
//   .outlet_temp_c                               .actual  (per-zone)
//   .background_temp_c                           .predicted
//   .delta_temp_c                                .delta
//   .date                                        .timestamp
//
// build_daily_interpolation() → CSV          → getTemperatureSeries() (daily, observed=false)
//   .outlet_pred_c                               .actual (null for non-overpass days)
//   .background_pred_c                           .predicted
//   .delta_pred_c                                .delta
//   .facility_id                                 .facilityId
//   .observed                                    true = Landsat overpass; false = interpolated only
//
// Landsat overpass + zone geometry           → getSatelliteZones() → SatelliteZone[]
//   outlet_buffer (300m radius)                  .outletRadiusM
//   background_buffer (500m ring)                .backgroundRadiusM
//   outlet_temp_c                                .outletTempC
//   background_temp_c                            .backgroundTempC
//   delta_temp_c                                 .delta
//   outlet_pred_c                                .predictedOutletTempC
//   background_pred_c                            .predictedBackgroundTempC
//   delta_pred_c                                 .predictedDelta
//   risk_level                                   .riskLevel
//   SPACECRAFT_ID                                .satellite
//
// Hotspot detection (anomaly_flag=True)      → getHotspots() → Hotspot[]
//   coords (LON/LAT from .env)                   .coords
//   delta_temp_c                                 .delta
//   outlet_buffer (300 m)                        .radius
//   risk level HIGH                              .confidence (HIGH → 0.9+)
//
// Sensor buoy feeds (future)                 → getSensors() → SensorReading[]
//   tempC measured on water                      .tempC
//   background_temp_c (baseline)                 .baseline
//
// INTEGRATION PLAN:
//   1. BE exposes Flask/FastAPI endpoints at NEXT_PUBLIC_API_URL
//   2. Swap ENDPOINTS values to e.g. "/satellite-zones", "/observations"
//   3. Add auth header injection in request() if needed
//   4. Nothing else in the FE changes
// =============================================================================

import type {
  Alert,
  AlertFilters,
  Facility,
  FacilityFilters,
  Hotspot,
  RwsSensor,
  SensorReading,
  TempReading,
  TempSeriesQuery,
} from "./types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL && process.env.NEXT_PUBLIC_API_URL.length > 0
    ? process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, "")
    : "/data";

const BACKEND_BASE =
  process.env.NEXT_PUBLIC_BACKEND_URL && process.env.NEXT_PUBLIC_BACKEND_URL.length > 0
    ? process.env.NEXT_PUBLIC_BACKEND_URL.replace(/\/$/, "")
    : "http://localhost:8000";

const ENDPOINTS = {
  sensors: "/sensors.json",
  temperatureSeries: "/temperature-series.json",
  alerts: "/alerts.json",
} as const;

const inflight = new Map<string, Promise<unknown>>();

async function request<T>(path: string): Promise<T> {
  const url = `${API_BASE}${path}`;
  const cached = inflight.get(url);
  if (cached) return cached as Promise<T>;

  const promise = fetch(url, { cache: "no-store" }).then(async (res) => {
    if (!res.ok) {
      inflight.delete(url);
      throw new Error(`Request failed (${res.status}) for ${url}`);
    }
    return (await res.json()) as T;
  });

  inflight.set(url, promise);
  return promise;
}

function matchesFacility(f: Facility, filters?: FacilityFilters): boolean {
  if (!filters) return true;
  if (filters.status && f.status !== filters.status) return false;
  if (filters.type && f.type !== filters.type) return false;
  return true;
}

function matchesAlert(a: Alert, filters?: AlertFilters): boolean {
  if (!filters) return true;
  if (filters.severity && a.severity !== filters.severity) return false;
  if (filters.facilityId && a.facilityId !== filters.facilityId) return false;
  if (filters.status && a.status !== filters.status) return false;
  return true;
}

function rangeToMonths(range: TempSeriesQuery["range"]): number | null {
  switch (range) {
    case "1m": return 1;
    case "3m": return 3;
    case "6m": return 6;
    case "1y": return 12;
    default: return null;
  }
}

export async function getFacilities(filters?: FacilityFilters): Promise<Facility[]> {
  const res = await fetch(`${BACKEND_BASE}/api/facilities`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Facilities request failed (${res.status})`);
  const all: Facility[] = await res.json();
  return all.filter((f) => matchesFacility(f, filters));
}

export async function getFacility(id: string): Promise<Facility | undefined> {
  const all = await getFacilities();
  return all.find((f) => f.id === id);
}

export async function getHotspots(): Promise<Hotspot[]> {
  const res = await fetch(`${BACKEND_BASE}/api/hotspots`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Hotspots request failed (${res.status})`);
  return res.json();
}

export async function getSensors(): Promise<SensorReading[]> {
  return request<SensorReading[]>(ENDPOINTS.sensors);
}



export async function getTemperatureSeries(
  query?: TempSeriesQuery,
): Promise<TempReading[]> {
  const params = new URLSearchParams();
  if (query?.facilityId) params.set("facility_id", query.facilityId);
  const months = rangeToMonths(query?.range);
  if (months) params.set("months", String(months));
  const url = `${BACKEND_BASE}/api/temperature-series${params.size ? "?" + params : ""}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Temperature series request failed (${res.status})`);
  return res.json();
}

export async function getAlerts(filters?: AlertFilters): Promise<Alert[]> {
  const params = new URLSearchParams();
  if (filters?.severity) params.set("severity", filters.severity);
  if (filters?.facilityId) params.set("facility_id", filters.facilityId);
  if (filters?.status) params.set("status", filters.status);
  const url = `${BACKEND_BASE}/api/alerts${params.size ? "?" + params : ""}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    // Fall back to mock file if BE not yet available
    const all = await request<Alert[]>(ENDPOINTS.alerts);
    return all
      .filter((a) => matchesAlert(a, filters))
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }
  const all: Alert[] = await res.json();
  return all
    .filter((a) => matchesAlert(a, filters))
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

type RwsMeasurement = {
  locationCode?: string;
  latestValue?: number | null;
  dateTime?: string | null;
  unitCode?: string;
};

type RwsGeoJsonFeature = {
  type: "Feature";
  geometry: { type: "Point"; coordinates: [number, number] };
  properties: {
    name?: string;
    locationCode?: string;
    measurements?: RwsMeasurement[];
    [key: string]: unknown;
  };
};

// ---------------------------------------------------------------------------
// Backend layer endpoints — GeoJSON → typed arrays
// These call the already-live /v1/layers/* endpoints on the BE.
// ---------------------------------------------------------------------------

type LayerFeature<P> = {
  type: "Feature";
  geometry: { type: "Point"; coordinates: [number, number] };
  properties: P;
};

type LayerCollection<P> = { type: "FeatureCollection"; features: LayerFeature<P>[] };

async function fetchLayer<P>(path: string): Promise<LayerFeature<P>[]> {
  const res = await fetch(`${BACKEND_BASE}${path}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Layer request failed (${res.status}) for ${path}`);
  const geojson: LayerCollection<P> = await res.json();
  return geojson.features;
}

/** All WKP water sensors from the BE — no latest-value attached at this endpoint. */
export async function getBackendSensors() {
  return fetchLayer<{ id: string; name: string; organization?: string; country?: string }>("/v1/layers/sensors");
}

export async function getRwsSensors(): Promise<RwsSensor[]> {
  const url = `${BACKEND_BASE}/v1/layers/rws/watertemperature`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`RWS layer request failed (${res.status})`);
  const geojson = await res.json() as { features: RwsGeoJsonFeature[] };
  return geojson.features.map((f, i) => {
    const [lon, lat] = f.geometry.coordinates;
    const p = f.properties;
    const m = p.measurements?.[0];
    return {
      id: String(p.locationCode ?? i),
      name: p.name ?? p.locationCode ?? `RWS-${i}`,
      coords: { lat, lng: lon },
      tempC: m?.latestValue ?? null,
      unit: m?.unitCode === "oC" ? "°C" : (m?.unitCode ?? "°C"),
      measuredAt: m?.dateTime ?? null,
    };
  });
}

