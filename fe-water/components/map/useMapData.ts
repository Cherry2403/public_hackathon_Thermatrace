"use client";

import { useEffect, useState } from "react";
import { getFacilities, getHotspots, getSensors } from "@/lib/api";
import type { Facility, Hotspot, SensorReading } from "@/lib/types";

export type MapData = {
  facilities: Facility[];
  hotspots: Hotspot[];
  sensors: SensorReading[];
  loading: boolean;
  error: Error | null;
};

export function useMapData(): MapData {
  const [state, setState] = useState<MapData>({
    facilities: [],
    hotspots: [],
    sensors: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    Promise.all([getFacilities(), getHotspots(), getSensors()])
      .then(([facilities, hotspots, sensors]) => {
        if (cancelled) return;
        setState({ facilities, hotspots, sensors, loading: false, error: null });
      })
      .catch((error: Error) => {
        if (cancelled) return;
        setState({ facilities: [], hotspots: [], sensors: [], loading: false, error });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
