import type { Facility } from "./types";
import { statusFromDelta } from "./thresholds";

export function computeDelta(actual: number, predicted: number): number {
  return Number((actual - predicted).toFixed(2));
}

export function deriveFacilityStatus(facility: Facility): Facility {
  const delta = computeDelta(facility.outletTempC ?? 0, facility.baselineTempC ?? 0);
  return { ...facility, delta, status: statusFromDelta(delta) };
}
