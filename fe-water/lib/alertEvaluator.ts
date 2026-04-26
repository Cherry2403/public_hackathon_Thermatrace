// alertEvaluator.ts — evaluates live facility + hotspot data against thresholds.
//
// This runs on the client after data loads. It produces a list of "live" alerts
// derived purely from current data shapes — independent of the stored alerts.json log.
//
// Used by useDashboardData to fire toast notifications on first load.

import type { Alert, Facility, Hotspot } from "./types";
import { severityFromDelta } from "./thresholds";

/**
 * Scan facilities and hotspots; return Alert-shaped objects for any that breach thresholds.
 * Deduplicated by facilityId so repeated data loads don't re-fire the same alert.
 */
export function evaluateAlerts(
  facilities: Facility[],
  hotspots: Hotspot[]
): Alert[] {
  const alerts: Alert[] = [];
  const seen = new Set<string>();

  // ── Facility threshold scan ─────────────────────────────────────────────
  for (const f of facilities) {
    const severity = severityFromDelta(f.delta, f.outletTempC);
    if (!severity) continue;
    if (seen.has(f.id)) continue;
    seen.add(f.id);

    alerts.push({
      id: `eval-${f.id}`,
      timestamp: new Date().toISOString(),
      facilityId: f.id,
      facilityName: f.name,
      delta: f.delta,
      status: "ongoing",
      severity,
      message: buildFacilityMessage(f, severity),
    });
  }

  // ── Hotspot scan (unregistered sources) ────────────────────────────────
  for (const h of hotspots) {
    // Only fire for hotspots with NO suspected facility (truly unregistered)
    if (h.suspectedFacilityIds.length > 0) continue;
    const severity = severityFromDelta(h.delta);
    if (!severity) continue;

    const hsId = `hs-${h.id}`;
    if (seen.has(hsId)) continue;
    seen.add(hsId);

    alerts.push({
      id: `eval-${h.id}`,
      timestamp: new Date().toISOString(),
      facilityId: h.id,
      facilityName: "Unidentified Thermal Source",
      delta: h.delta,
      status: "ongoing",
      severity,
      message: `Thermal anomaly Δ+${h.delta.toFixed(1)}°C with no registered industrial source nearby.`,
    });
  }

  return alerts;
}

/** Returns only alerts that cross the critical threshold — used to decide which toasts to show. */
export function getCriticalAlerts(alerts: Alert[]): Alert[] {
  return alerts.filter(
    (a) => a.severity === "critical" && a.status === "ongoing"
  );
}

/** Returns count of ongoing alerts at or above warning level. */
export function getOngoingAlertCount(alerts: Alert[]): number {
  return alerts.filter((a) => a.status === "ongoing").length;
}

// ── Helpers ──────────────────────────────────────────────────────────────

function buildFacilityMessage(f: Facility, severity: "warning" | "critical"): string {
  const parts: string[] = [`Δ+${f.delta.toFixed(1)}°C above baseline`];
  if (f.outletTempC != null) parts.push(`outlet ${f.outletTempC.toFixed(1)}°C`);
  const summary = parts.join(", ");
  if (severity === "critical") {
    return `${summary} — exceeds critical threshold. Immediate review required.`;
  }
  return `${summary} — above warning level. Monitor closely.`;
}
