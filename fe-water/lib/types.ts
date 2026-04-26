export type LatLng = { lat: number; lng: number };

export type Status = "normal" | "warning" | "critical";
export type Severity = "warning" | "critical";
export type FacilityType = "datacenter" | "factory" | "suspect";
export type Region = string;

export type NewsItem = {
  title: string;
  url: string;
  date: string;
  source?: string;
};

export type Facility = {
  id: string;
  name: string;
  type: FacilityType;
  operator?: string;
  coords: LatLng;
  /** Measured outlet water temperature near this facility (°C). Null if no sensor data. */
  outletTempC: number | null;
  /** Baseline (background/historical average) water temperature (°C). Null if no sensor data. */
  baselineTempC: number | null;
  /** outletTempC − baselineTempC (0 when no data) */
  delta: number;
  /** Derived from delta: normal / warning / critical */
  status: Status;
  /** Data source description: e.g. "Landsat-8 · 2026-04-25T10:42Z" or "WKP sensor · 2025-12-30T..." */
  dataSource: string;
  description?: string;
  news?: NewsItem[];
};

export type Hotspot = {
  id: string;
  coords: LatLng;
  delta: number;
  radius: number;
  detectedAt: string;
  suspectedFacilityIds: string[];
  confidence: number;
  flowDirectionDeg?: number;
  waterBody?: string;
};

export type TempReading = {
  timestamp: string;
  facilityId: string;
  facilityName: string;
  predicted: number;
  actual: number;
};

export type Alert = {
  id: string;
  timestamp: string;
  facilityId: string;
  facilityName: string;
  delta: number;
  status: "ongoing" | "resolved";
  severity: Severity;
  message?: string;
};


export type TimeRange = "1m" | "3m" | "6m" | "1y";

export type FacilityFilters = {
  status?: Status;
  type?: FacilityType;
  region?: Region;
};

export type AlertFilters = {
  severity?: Severity;
  facilityId?: string;
  status?: "ongoing" | "resolved";
};

export type SensorReading = {
  id: string;
  coords: LatLng;
  name: string;
  waterBody?: string;
  tempC: number;
  baseline: number;
  recordedAt: string;
};


export type TempSeriesQuery = {
  range?: TimeRange;
  facilityId?: string;
};

export type RwsSensor = {
  id: string;
  name: string;
  coords: LatLng;
  tempC: number | null;
  unit: string;
  measuredAt: string | null;
};
