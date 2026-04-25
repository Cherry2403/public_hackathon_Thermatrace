"use client";

import { Marker } from "react-leaflet";
import L from "leaflet";
import { useMemo } from "react";
import type { Facility } from "@/lib/types";
import { STATUS_COLORS } from "@/lib/colors";

type Props = {
  facilities: Facility[];
  onSelect: (facility: Facility) => void;
  selectedId?: string | null;
};

export function FacilityMarkers({ facilities, onSelect, selectedId }: Props) {
  return (
    <>
      {facilities.map((facility) => (
        <FacilityPin
          key={facility.id}
          facility={facility}
          selected={facility.id === selectedId}
          onSelect={onSelect}
        />
      ))}
    </>
  );
}

function FacilityPin({
  facility,
  selected,
  onSelect,
}: {
  facility: Facility;
  selected: boolean;
  onSelect: (facility: Facility) => void;
}) {
  const icon = useMemo(() => buildIcon(facility, selected), [facility, selected]);
  return (
    <Marker
      position={[facility.coords.lat, facility.coords.lng]}
      icon={icon}
      eventHandlers={{ click: () => onSelect(facility) }}
    />
  );
}

function buildIcon(facility: Facility, selected: boolean): L.DivIcon {
  const color = STATUS_COLORS[facility.status];
  const size = selected ? 36 : 28;
  const ring = selected ? "0 0 0 3px rgba(255,255,255,0.25)" : "0 0 0 2px rgba(0,0,0,0.5)";
  const symbol = TYPE_GLYPH[facility.type];

  const html = `
    <div style="
      width:${size}px;
      height:${size}px;
      border-radius:50%;
      background:${color};
      box-shadow:${ring}, 0 4px 14px rgba(0,0,0,0.45);
      display:flex;
      align-items:center;
      justify-content:center;
      color:#0a0f1e;
      font-weight:700;
      font-size:${size === 36 ? 16 : 13}px;
      font-family:var(--font-geist-sans), system-ui, sans-serif;
    ">${symbol}</div>
  `;

  return L.divIcon({
    className: "facility-pin",
    html,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

const TYPE_GLYPH: Record<Facility["type"], string> = {
  datacenter: "D",
  factory: "F",
  suspect: "?",
};
