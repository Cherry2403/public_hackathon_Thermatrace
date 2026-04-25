"use client";

import { CircleMarker, Tooltip } from "react-leaflet";
import type { RwsSensor } from "@/lib/types";

type Props = {
  sensors: RwsSensor[];
};

function rwsColor(tempC: number | null): string {
  if (tempC === null) return "#94a3b8";
  if (tempC >= 25) return "#ef4444";
  if (tempC >= 20) return "#f59e0b";
  if (tempC >= 15) return "#34d399";
  return "#60a5fa";
}

export function RwsSensorLayer({ sensors }: Props) {
  return (
    <>
      {sensors.map((s) => {
        const color = rwsColor(s.tempC);
        return (
          <CircleMarker
            key={s.id}
            center={[s.coords.lat, s.coords.lng]}
            radius={7}
            pathOptions={{
              color,
              weight: 1.5,
              opacity: 1,
              fillColor: color,
              fillOpacity: 0.7,
            }}
          >
            <Tooltip direction="top" offset={[0, -9]} opacity={0.97}>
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
          </CircleMarker>
        );
      })}
    </>
  );
}
