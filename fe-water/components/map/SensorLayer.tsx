"use client";

import { Marker, Tooltip } from "react-leaflet";
import L from "leaflet";
import { useMemo } from "react";
import type { SensorReading } from "@/lib/types";

const HOT_DELTA  = 4.0;
const WARM_DELTA = 2.0;

function sensorColor(delta: number): string {
  if (delta >= HOT_DELTA)  return "#ef4444";
  if (delta >= WARM_DELTA) return "#f59e0b";
  if (delta >= 0.5)        return "#34d399";
  return "#60a5fa";
}

function deltaLabel(delta: number): string {
  if (delta >= HOT_DELTA)  return "🔴 Critical";
  if (delta >= WARM_DELTA) return "🟠 Elevated";
  if (delta >= 0.5)        return "🟢 Slightly warm";
  return "🔵 Normal";
}

/** Equilateral upward-pointing triangle SVG icon */
function triangleIcon(color: string, hot: boolean): L.DivIcon {
  const s = hot ? 13 : 10; // overall bounding size px
  const svg = `<svg width="${s}" height="${s}" viewBox="0 0 10 10" xmlns="http://www.w3.org/2000/svg">
    <polygon points="5,0.5 9.5,9.5 0.5,9.5"
      fill="${color}" fill-opacity="${hot ? 0.95 : 0.82}"
      stroke="${color}" stroke-width="${hot ? 1.2 : 0.8}"/>
  </svg>`;
  return L.divIcon({
    className: "our-sensor-icon",
    html: svg,
    iconSize:   [s, s],
    iconAnchor: [s / 2, s / 2],
  });
}

type Props = { sensors: SensorReading[] };

export function SensorLayer({ sensors }: Props) {
  return (
    <>
      {sensors.map((s) => {
        const delta = s.tempC - s.baseline;
        const color = sensorColor(delta);
        const hot   = delta >= HOT_DELTA;
        // eslint-disable-next-line react-hooks/rules-of-hooks
        const icon  = useMemo(() => triangleIcon(color, hot), [color, hot]);

        return (
          <Marker key={s.id} position={[s.coords.lat, s.coords.lng]} icon={icon}>
            <Tooltip direction="top" offset={[0, -8]} opacity={0.97}>
              <div className="text-xs min-w-[160px]">
                <div className="font-semibold text-sm">{s.name}</div>
                {s.waterBody && (
                  <div className="text-[11px] text-[var(--color-text-muted)] mb-1">{s.waterBody}</div>
                )}
                <div className="flex justify-between gap-4">
                  <span>Temp</span>
                  <span className="font-mono font-semibold" style={{ color }}>{s.tempC.toFixed(1)}°C</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span>Baseline</span>
                  <span className="font-mono">{s.baseline.toFixed(1)}°C</span>
                </div>
                <div className="flex justify-between gap-4 border-t border-[var(--color-border-subtle)] mt-1 pt-1">
                  <span>Δ anomaly</span>
                  <span className="font-mono font-semibold" style={{ color }}>
                    {delta >= 0 ? "+" : ""}{delta.toFixed(1)}°C
                  </span>
                </div>
                <div className="mt-1 text-[10px]">{deltaLabel(delta)}</div>
              </div>
            </Tooltip>
          </Marker>
        );
      })}
    </>
  );
}
