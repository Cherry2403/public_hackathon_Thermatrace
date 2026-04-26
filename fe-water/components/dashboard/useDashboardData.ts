"use client";

import { useEffect, useRef, useState } from "react";
import { getFacilities, getHotspots, getAlerts, getTemperatureSeries } from "@/lib/api";
import type { Facility, Hotspot, Alert, TempReading } from "@/lib/types";
import { evaluateAlerts, getCriticalAlerts, getOngoingAlertCount } from "@/lib/alertEvaluator";
import { THRESHOLDS } from "@/lib/thresholds";
import { useToast } from "@/components/ui/Toast";
import { useAlertCount } from "@/components/ui/AlertCountContext";

export type DashboardData = {
  facilities: Facility[];
  hotspots: Hotspot[];
  alerts: Alert[];
  /** Stored alerts merged with live-evaluated alerts — use this for AlertFeed */
  allAlerts: Alert[];
  /** Number of distinct facilities that had delta ≥ 2°C at least once in the last 3 months */
  facilitiesOver3m: number;
  loading: boolean;
  error: Error | null;
};

export function useDashboardData(): DashboardData {
  const [state, setState] = useState<DashboardData>({
    facilities: [],
    hotspots: [],
    alerts: [],
    allAlerts: [],
    facilitiesOver3m: 0,
    loading: true,
    error: null,
  });

  const { toast } = useToast();
  const { setOngoingCount } = useAlertCount();
  // Track whether we've already fired toasts for this session to avoid re-firing on re-renders
  const toastsFired = useRef(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getFacilities(), getHotspots(), getAlerts(), getTemperatureSeries({ range: "3m" })])
      .then(([facilities, hotspots, alerts, tempSeries]) => {
        if (cancelled) return;

        // Count distinct facilities that had delta ≥ warning threshold at least once in 3m
        const facilityDeltaMap = new Map<string, number>();
        for (const r of tempSeries as TempReading[]) {
          const delta = (r.actual ?? 0) - (r.predicted ?? 0);
          const prev = facilityDeltaMap.get(r.facilityId) ?? 0;
          if (delta > prev) facilityDeltaMap.set(r.facilityId, delta);
        }
        const facilitiesOver3m = [...facilityDeltaMap.values()].filter((d) => d >= THRESHOLDS.warning).length;

        // Merge stored alerts + live-evaluated alerts; deduplicate by id
        const liveAlerts = evaluateAlerts(facilities, hotspots);
        const seenIds = new Set(alerts.map((a) => a.id));
        const allAlerts = [
          ...alerts,
          ...liveAlerts.filter((a) => !seenIds.has(a.id)),
        ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

        setState({ facilities, hotspots, alerts, allAlerts, facilitiesOver3m, loading: false, error: null });

        // ── Alert evaluation: fire toasts once per session ───────────────
        if (!toastsFired.current) {
          toastsFired.current = true;

          // Update badge count across the app
          setOngoingCount(getOngoingAlertCount(allAlerts));

          // Fire toasts only for critical ongoing alerts
          getCriticalAlerts(allAlerts).slice(0, 3).forEach((a) => {
            toast({
              id: `alert-toast-${a.id}`,
              severity: "critical",
              title: a.facilityName,
              message: a.message ?? `Δ+${a.delta.toFixed(1)}°C — threshold breach detected.`,
            });
          });
        }
      })
      .catch((error: Error) => {
        if (cancelled) return;
        setState({ facilities: [], hotspots: [], alerts: [], allAlerts: [], facilitiesOver3m: 0, loading: false, error });
      });
    return () => { cancelled = true; };
  }, [toast, setOngoingCount]);

  return state;
}

// Derived KPI helpers
export function kpiActiveHotspots(hotspots: Hotspot[]): number {
  return hotspots.length;
}

export function kpiFacilitiesOverThreshold(facilities: Facility[]): number {
  return facilities.filter((f) => f.delta >= THRESHOLDS.warning).length;
}

/** Distinct facilities that exceeded ≥ 2°C delta at least once in the last 3 months (from temp series). */
export function kpiFacilitiesOver3m(count: number): number {
  return count;
}

export function kpiWorstDelta(facilities: Facility[]): number {
  if (facilities.length === 0) return 0;
  return Math.max(...facilities.map((f) => f.delta));
}

/**
 * Extract a display-friendly last-pass string from facility dataSource fields.
 * Returns { time, source } parsed from e.g. "Landsat-8 · 2026-04-25T10:42Z"
 */
export function kpiLastDataSource(facilities: Facility[]): { time: string; source: string } {
  if (facilities.length === 0) return { time: "—", source: "No data" };
  // Pick the facility with the highest delta (most interesting) for the display
  const f = [...facilities].sort((a, b) => b.delta - a.delta)[0];
  const parts = f.dataSource.split(" · ");
  const sourceName = parts[0] ?? f.dataSource;
  const rawTime = parts[1] ?? "";
  // Extract HH:MM from ISO string like "2026-04-25T10:42Z"
  const timeMatch = rawTime.match(/T(\d{2}:\d{2})/);
  const time = timeMatch ? `${timeMatch[1]} UTC` : rawTime;
  return { time, source: sourceName };
}
