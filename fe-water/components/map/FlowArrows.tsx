"use client";

import { Marker, Polyline } from "react-leaflet";
import L from "leaflet";
import { useMemo } from "react";
import type { Facility, Hotspot } from "@/lib/types";
import { destinationPoint } from "./thermal-grid";

type Props = {
  hotspots: Hotspot[];
  facilities: Facility[];
};

export function FlowArrows({ hotspots, facilities }: Props) {
  const facilityMap = useMemo(() => {
    return new Map(facilities.map((f) => [f.id, f]));
  }, [facilities]);

  return (
    <>
      {hotspots.flatMap((hotspot) => {
        const target =
          hotspot.suspectedFacilityIds
            .map((id) => facilityMap.get(id))
            .find((f): f is Facility => Boolean(f)) ?? null;

        if (target) {
          return [
            <FlowSegment
              key={`flow-${hotspot.id}`}
              from={hotspot.coords}
              to={target.coords}
              color="#f59e0b"
            />,
          ];
        }

        if (hotspot.flowDirectionDeg == null) return [];
        const projected = destinationPoint(
          hotspot.coords,
          hotspot.flowDirectionDeg,
          hotspot.radius * 1.6,
        );
        return [
          <FlowSegment
            key={`flow-${hotspot.id}-bearing`}
            from={hotspot.coords}
            to={projected}
            color="#fbbf24"
            dashed
          />,
        ];
      })}
    </>
  );
}

function FlowSegment({
  from,
  to,
  color,
  dashed = false,
}: {
  from: { lat: number; lng: number };
  to: { lat: number; lng: number };
  color: string;
  dashed?: boolean;
}) {
  const bearing = useMemo(() => bearingDeg(from, to), [from, to]);
  const arrowIcon = useMemo(() => buildArrowIcon(bearing, color), [bearing, color]);

  return (
    <>
      <Polyline
        positions={[
          [from.lat, from.lng],
          [to.lat, to.lng],
        ]}
        pathOptions={{
          color,
          weight: 2,
          opacity: 0.9,
          dashArray: dashed ? "6 6" : undefined,
        }}
      />
      <Marker position={[to.lat, to.lng]} icon={arrowIcon} interactive={false} />
    </>
  );
}

function bearingDeg(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const φ1 = toRad(a.lat);
  const φ2 = toRad(b.lat);
  const λ1 = toRad(a.lng);
  const λ2 = toRad(b.lng);
  const y = Math.sin(λ2 - λ1) * Math.cos(φ2);
  const x =
    Math.cos(φ1) * Math.sin(φ2) -
    Math.sin(φ1) * Math.cos(φ2) * Math.cos(λ2 - λ1);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

function buildArrowIcon(bearing: number, color: string): L.DivIcon {
  const html = `
    <div style="
      width:18px;
      height:18px;
      transform: rotate(${bearing - 90}deg);
      transform-origin: center;
      display:flex;
      align-items:center;
      justify-content:center;
    ">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
        <path d="M5 12h14M13 6l6 6-6 6"/>
      </svg>
    </div>
  `;
  return L.divIcon({
    className: "flow-arrow",
    html,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}
