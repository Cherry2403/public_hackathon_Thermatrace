import type { Severity, Status } from "./types";

export const THRESHOLDS = {
  warning: 2,
  critical: 5,
} as const;

export function statusFromDelta(delta: number): Status {
  if (delta >= THRESHOLDS.critical) return "critical";
  if (delta >= THRESHOLDS.warning) return "warning";
  return "normal";
}

export function severityFromDelta(delta: number): Severity | null {
  if (delta >= THRESHOLDS.critical) return "critical";
  if (delta >= THRESHOLDS.warning) return "warning";
  return null;
}
