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
// build_daily_interpolation() → CSV          → getTemperatureSeries() (daily)
//   .outlet_pred_c                               .actual
//   .background_pred_c                           .predicted
//   .delta_pred_c                                .delta
//   .risk_level  HIGH/MEDIUM/LOW                 → AnomalyScore.band  critical/elevated/normal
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
  AnomalyScore,
  Facility,
  FacilityFilters,
  Hotspot,
  SatelliteZone,
  SensorReading,
  TempReading,
  TempSeriesQuery,
} from "./types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL && process.env.NEXT_PUBLIC_API_URL.length > 0
    ? process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, "")
    : "/data";

const ENDPOINTS = {
  facilities: "/facilities.json",
  hotspots: "/hotspots.json",
  sensors: "/sensors.json",
  satelliteZones: "/satellite-zones.json",
  temperatureSeries: "/temperature-series.json",
  alerts: "/alerts.json",
  anomalyScores: "/anomaly-scores.json",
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

function rangeStart(range: TempSeriesQuery["range"]): number {
  const now = Date.now();
  switch (range) {
    case "24h":
      return now - 24 * 60 * 60 * 1000;
    case "7d":
      return now - 7 * 24 * 60 * 60 * 1000;
    case "30d":
      return now - 30 * 24 * 60 * 60 * 1000;
    default:
      return 0;
  }
}

export async function getFacilities(filters?: FacilityFilters): Promise<Facility[]> {
  const all = await request<Facility[]>(ENDPOINTS.facilities);
  return all.filter((f) => matchesFacility(f, filters));
}

export async function getFacility(id: string): Promise<Facility | undefined> {
  const all = await getFacilities();
  return all.find((f) => f.id === id);
}

export async function getHotspots(): Promise<Hotspot[]> {
  return request<Hotspot[]>(ENDPOINTS.hotspots);
}

export async function getSensors(): Promise<SensorReading[]> {
  return request<SensorReading[]>(ENDPOINTS.sensors);
}

/**
 * Satellite thermal analysis zones derived from Landsat 8/9 overpasses.
 * Matches analysis/app.py zone geometry + get_observation_dataframe() output.
 * BE will expose: GET /api/satellite-zones (or /api/satellite-zones?waterBody=IJ)
 */
export async function getSatelliteZones(): Promise<SatelliteZone[]> {
  return request<SatelliteZone[]>(ENDPOINTS.satelliteZones);
}

export async function getTemperatureSeries(
  query?: TempSeriesQuery,
): Promise<TempReading[]> {
  const all = await request<TempReading[]>(ENDPOINTS.temperatureSeries);
  const start = rangeStart(query?.range);
  return all.filter((r) => {
    if (query?.region && r.region !== query.region) return false;
    if (start && new Date(r.timestamp).getTime() < start) return false;
    return true;
  });
}

export async function getAlerts(filters?: AlertFilters): Promise<Alert[]> {
  const all = await request<Alert[]>(ENDPOINTS.alerts);
  return all
    .filter((a) => matchesAlert(a, filters))
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export async function getAnomalyScores(region?: string): Promise<AnomalyScore[]> {
  const all = await request<AnomalyScore[]>(ENDPOINTS.anomalyScores);
  return region ? all.filter((s) => s.region === region) : all;
}
