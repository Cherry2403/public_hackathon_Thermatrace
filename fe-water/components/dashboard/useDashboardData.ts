"use client";

import { useEffect, useRef, useState } from "react";
import { getFacilities, getHotspots, getAlerts } from "@/lib/api";
import type { Facility, Hotspot, Alert } from "@/lib/types";
import { evaluateAlerts, getCriticalAlerts, getOngoingAlertCount } from "@/lib/alertEvaluator";
import { THRESHOLDS } from "@/lib/thresholds";
import { useToast } from "@/components/ui/Toast";
import { useAlertCount } from "@/components/ui/AlertCountContext";

export type DashboardData = {
  facilities: Facility[];
  hotspots: Hotspot[];
  alerts: Alert[];
  loading: boolean;
  error: Error | null;
};

export function useDashboardData(): DashboardData {
  const [state, setState] = useState<DashboardData>({
    facilities: [],
    hotspots: [],
    alerts: [],
    loading: true,
    error: null,
  });

  const { toast } = useToast();
  const { setOngoingCount } = useAlertCount();
  // Track whether we've already fired toasts for this session to avoid re-firing on re-renders
  const toastsFired = useRef(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getFacilities(), getHotspots(), getAlerts()])
      .then(([facilities, hotspots, alerts]) => {
        if (cancelled) return;
        setState({ facilities, hotspots, alerts, loading: false, error: null });

        // ── Alert evaluation: fire toasts once per session ───────────────
        if (!toastsFired.current) {
          toastsFired.current = true;

          // Merge stored alerts + live-evaluated alerts; deduplicate by facilityId
          const liveAlerts = evaluateAlerts(facilities, hotspots);
          const allAlerts = [...alerts, ...liveAlerts];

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
        setState({ facilities: [], hotspots: [], alerts: [], loading: false, error });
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

export function kpiWorstDelta(facilities: Facility[]): number {
  if (facilities.length === 0) return 0;
  return Math.max(...facilities.map((f) => f.delta));
}
