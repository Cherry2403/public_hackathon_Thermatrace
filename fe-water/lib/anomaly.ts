import type { Facility, Hotspot, TempReading } from "./types";
import { statusFromDelta } from "./thresholds";

export function computeDelta(actual: number, predicted: number): number {
  return Number((actual - predicted).toFixed(2));
}

export function deriveFacilityStatus(facility: Facility): Facility {
  const delta = computeDelta(facility.outletTempC ?? 0, facility.baselineTempC ?? 0);
  return { ...facility, delta, status: statusFromDelta(delta) };
}

export function summarizeReadings(readings: TempReading[]) {
  if (readings.length === 0) {
    return { avgDelta: 0, maxDelta: 0, minDelta: 0, samples: 0 };
  }
  let sum = 0;
  let max = -Infinity;
  let min = Infinity;
  for (const r of readings) {
    const delta = r.actual - r.predicted;
    sum += delta;
    if (delta > max) max = delta;
    if (delta < min) min = delta;
  }
  return {
    avgDelta: Number((sum / readings.length).toFixed(2)),
    maxDelta: Number(max.toFixed(2)),
    minDelta: Number(min.toFixed(2)),
    samples: readings.length,
  };
}

export function rankHotspotsBySeverity(hotspots: Hotspot[]): Hotspot[] {
  return [...hotspots].sort((a, b) => b.delta - a.delta);
}
