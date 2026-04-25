import type {
  Alert,
  AlertFilters,
  AnomalyScore,
  Facility,
  FacilityFilters,
  Hotspot,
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
