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
  /**
   * 7-day satellite-derived average outlet temperature near this facility's coords (°C).
   * BE: spatial join of facility coords with nearby SatelliteZone.outletTempC values.
   * There are NO per-facility sensors — this comes entirely from Landsat overpass data.
   */
  avgOutletTempC: number;
  /**
   * 7-day satellite-derived average background (reference) temperature (°C).
   * Corresponds to SatelliteZone.backgroundTempC for the nearest zone.
   */
  avgBaselineTempC: number;
  /** avgOutletTempC − avgBaselineTempC */
  delta: number;
  /** Derived from delta: normal / warning / critical */
  status: Status;
  /** ISO date of the most recent Landsat overpass covering this facility's location */
  lastSatellitePass: string;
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

// ─── Satellite Analysis Zone ──────────────────────────────────────────────────
// Mirrors the output shape from analysis/app.py (BE).
// BE produces one zone per analysis point (outlet + background ring).
// When BE integrates: GET /api/satellite-zones → array of SatelliteZone

/** Risk classification matching BE's HIGH / MEDIUM / LOW */
export type RiskLevel = "HIGH" | "MEDIUM" | "LOW";

/**
 * A single Landsat-derived thermal analysis zone.
 *
 * BE source: analysis/app.py → get_observation_dataframe() + build_daily_interpolation()
 *
 * Field mapping (BE CSV → FE type):
 *   outlet_temp_c        → outletTempC
 *   background_temp_c    → backgroundTempC
 *   delta_temp_c         → delta
 *   outlet_pred_c        → predictedOutletTempC
 *   background_pred_c    → predictedBackgroundTempC
 *   delta_pred_c         → predictedDelta
 *   risk_level           → riskLevel
 *   satellite            → satellite
 */
export type SatelliteZone = {
  id: string;
  name: string;
  /** Centre of the outlet / hotspot zone */
  coords: LatLng;
  /** Outlet zone radius in metres — BE uses 300 m */
  outletRadiusM: number;
  /** Background reference ring — outer radius in metres — BE uses 500 m */
  backgroundRadiusM: number;
  /** Mean measured temp in outlet zone from latest Landsat overpass */
  outletTempC: number | null;
  /** Mean measured temp in background (reference) zone */
  backgroundTempC: number | null;
  /** outletTempC − backgroundTempC */
  delta: number | null;
  /** Interpolated/predicted outlet temp from daily series */
  predictedOutletTempC: number | null;
  /** Interpolated/predicted background temp */
  predictedBackgroundTempC: number | null;
  /** Predicted delta from daily series */
  predictedDelta: number | null;
  /** Risk classification from BE thresholds (abs ≥ 25°C AND/OR Δ ≥ 1°C) */
  riskLevel: RiskLevel;
  /** Landsat satellite that produced the observation */
  satellite?: string;
  /** ISO date of latest Landsat overpass used */
  observedAt: string;
  /** Water body name for display */
  waterBody?: string;
};

export type TempSeriesQuery = {
  range?: TimeRange;
  region?: Region;
  facilityId?: string;
};
