"use client";

import { useEffect, useState } from "react";
import { getFacilities, getHotspots, getSensors, getSatelliteZones } from "@/lib/api";
import type { Facility, Hotspot, SensorReading, SatelliteZone } from "@/lib/types";

export type MapData = {
  facilities: Facility[];
  hotspots: Hotspot[];
  sensors: SensorReading[];
  satelliteZones: SatelliteZone[];
  loading: boolean;
  error: Error | null;
};

export function useMapData(): MapData {
  const [state, setState] = useState<MapData>({
    facilities: [],
    hotspots: [],
    sensors: [],
    satelliteZones: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    Promise.all([getFacilities(), getHotspots(), getSensors(), getSatelliteZones()])
      .then(([facilities, hotspots, sensors, satelliteZones]) => {
        if (cancelled) return;
        setState({ facilities, hotspots, sensors, satelliteZones, loading: false, error: null });
      })
      .catch((error: Error) => {
        if (cancelled) return;
        setState({ facilities: [], hotspots: [], sensors: [], satelliteZones: [], loading: false, error });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
