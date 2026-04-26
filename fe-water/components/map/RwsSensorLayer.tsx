"use client";

import { Marker, Tooltip } from "react-leaflet";
import L from "leaflet";
import { useMemo } from "react";
import type { RwsSensor } from "@/lib/types";

type Props = { sensors: RwsSensor[] };

function rwsColor(tempC: number | null): string {
  if (tempC === null) return "#94a3b8";
  if (tempC >= 25)   return "#ef4444";
  if (tempC >= 20)   return "#f59e0b";
  if (tempC >= 15)   return "#34d399";
  return "#60a5fa";
}

/** Small square SVG icon */
function squareIcon(color: string): L.DivIcon {
  const s = 9; // px
  const svg = `<svg width="${s}" height="${s}" viewBox="0 0 9 9" xmlns="http://www.w3.org/2000/svg">
    <rect x="0.5" y="0.5" width="8" height="8" rx="1"
      fill="${color}" fill-opacity="0.80"
      stroke="${color}" stroke-width="0.8"/>
  </svg>`;
  return L.divIcon({
    className: "rws-sensor-icon",
    html: svg,
    iconSize:   [s, s],
    iconAnchor: [s / 2, s / 2],
  });
}

export function RwsSensorLayer({ sensors }: Props) {
  return (
    <>
      {sensors.map((s) => {
        const color = rwsColor(s.tempC);
        // eslint-disable-next-line react-hooks/rules-of-hooks
        const icon  = useMemo(() => squareIcon(color), [color]);
        return (
          <Marker key={s.id} position={[s.coords.lat, s.coords.lng]} icon={icon}>
            <Tooltip direction="top" offset={[0, -7]} opacity={0.97}>
              <div className="text-xs min-w-[160px]">
                <div className="font-semibold text-sm">{s.name}</div>
                <div className="flex justify-between gap-4 mt-1">
                  <span>Temp</span>
                  <span className="font-mono font-semibold" style={{ color }}>
                    {s.tempC !== null ? `${s.tempC.toFixed(1)} ${s.unit}` : "—"}
                  </span>
                </div>
                {s.measuredAt && (
                  <div className="mt-1 text-[10px] text-[var(--color-text-muted)]">
                    {new Date(s.measuredAt).toLocaleString()}
                  </div>
                )}
                <div className="mt-1 text-[10px] opacity-60">Source: RWS Waterinfo</div>
              </div>
            </Tooltip>
          </Marker>
        );
      })}
    </>
  );
}
