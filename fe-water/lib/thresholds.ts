import type { Severity, Status } from "./types";

export const THRESHOLDS = {
  // delta thresholds (°C above baseline)
  warning: 1.4,
  critical: 2.0,
  // absolute outlet temperature thresholds (°C)
  outletWarning: 15,
  outletCritical: 20,
} as const;

export function statusFromDelta(delta: number, outletTempC?: number | null): Status {
  const byDelta = delta >= THRESHOLDS.critical ? "critical"
    : delta >= THRESHOLDS.warning ? "warning"
    : "normal";
  if (outletTempC == null) return byDelta;
  const byOutlet = outletTempC >= THRESHOLDS.outletCritical ? "critical"
    : outletTempC >= THRESHOLDS.outletWarning ? "warning"
    : "normal";
  // return whichever is worse
  const order = { normal: 0, warning: 1, critical: 2 };
  return order[byDelta] >= order[byOutlet] ? byDelta : byOutlet;
}

export function severityFromDelta(delta: number, outletTempC?: number | null): Severity | null {
  const status = statusFromDelta(delta, outletTempC);
  if (status === "critical") return "critical";
  if (status === "warning") return "warning";
  return null;
}
