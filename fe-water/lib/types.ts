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
  currentTemp: number;
  predictedTemp: number;
  delta: number;
  status: Status;
  lastUpdated: string;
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
  region: Region;
  predicted: number;
  actual: number;
  delta: number;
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

export type AnomalyScore = {
  date: string;
  region: Region;
  score: number;
  band: "normal" | "elevated" | "critical";
};

export type TimeRange = "24h" | "7d" | "30d";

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
  region?: Region;
  facilityId?: string;
};
