"use client";

import { useEffect, useState } from "react";
import { getFacilities, getHotspots, getAlerts } from "@/lib/api";
import type { Facility, Hotspot, Alert } from "@/lib/types";
import { THRESHOLDS } from "@/lib/thresholds";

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

  useEffect(() => {
    let cancelled = false;
    Promise.all([getFacilities(), getHotspots(), getAlerts()])
      .then(([facilities, hotspots, alerts]) => {
        if (cancelled) return;
        setState({ facilities, hotspots, alerts, loading: false, error: null });
      })
      .catch((error: Error) => {
        if (cancelled) return;
        setState({ facilities: [], hotspots: [], alerts: [], loading: false, error });
      });
    return () => { cancelled = true; };
  }, []);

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
