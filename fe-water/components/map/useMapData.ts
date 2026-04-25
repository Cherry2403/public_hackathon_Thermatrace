"use client";

import { useEffect, useState } from "react";
import { getFacilities, getHotspots, getSensors, getSatelliteZones, getRwsSensors, getBackendSensors } from "@/lib/api";
import type { Facility, Hotspot, SensorReading, SatelliteZone, RwsSensor } from "@/lib/types";

export type BackendSensor = { id: string; name: string; lat: number; lng: number; organization?: string };

export type MapData = {
  facilities: Facility[];
  hotspots: Hotspot[];
  sensors: SensorReading[];
  satelliteZones: SatelliteZone[];
  rwsSensors: RwsSensor[];
  backendSensors: BackendSensor[];
  loading: boolean;
  error: Error | null;
};

export function useMapData(): MapData {
  const [state, setState] = useState<MapData>({
    facilities: [],
    hotspots: [],
    sensors: [],
    satelliteZones: [],
    rwsSensors: [],
    backendSensors: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      getFacilities(),
      getHotspots(),
      getSensors(),
      getSatelliteZones(),
      getRwsSensors().catch(() => [] as RwsSensor[]),
      getBackendSensors().catch(() => []),
    ])
      .then(([facilities, hotspots, sensors, satelliteZones, rwsSensors, sensorFeatures]) => {
        if (cancelled) return;
        const backendSensors = sensorFeatures.map((f) => ({
          id: String(f.properties.id),
          name: f.properties.name,
          lat: f.geometry.coordinates[1],
          lng: f.geometry.coordinates[0],
          organization: f.properties.organization,
        }));
        setState({ facilities, hotspots, sensors, satelliteZones, rwsSensors, backendSensors, loading: false, error: null });
      })
      .catch((error: Error) => {
        if (cancelled) return;
        setState({ facilities: [], hotspots: [], sensors: [], satelliteZones: [], rwsSensors: [], backendSensors: [], loading: false, error });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
