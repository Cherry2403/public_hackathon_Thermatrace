"use client";

import { CircleMarker, Tooltip } from "react-leaflet";
import type { SensorReading } from "@/lib/types";

// Thresholds
const HOT_DELTA = 4.0;    // °C above baseline → hotspot (red glow)
const WARM_DELTA = 2.0;   // °C above baseline → warning (amber)

type Props = {
  sensors: SensorReading[];
};

function sensorColor(delta: number): string {
  if (delta >= HOT_DELTA) return "#ef4444";   // red   — critical
  if (delta >= WARM_DELTA) return "#f59e0b";  // amber — warning
  if (delta >= 0.5) return "#34d399";         // green — slightly elevated
  return "#60a5fa";                           // blue  — baseline / cool
}

function sensorRadius(delta: number): number {
  if (delta >= HOT_DELTA) return 10;
  if (delta >= WARM_DELTA) return 8;
  return 6;
}

function deltaLabel(delta: number): string {
  if (delta >= HOT_DELTA) return "🔴 Critical";
  if (delta >= WARM_DELTA) return "🟠 Elevated";
  if (delta >= 0.5) return "🟢 Slightly warm";
  return "🔵 Normal";
}

export function SensorLayer({ sensors }: Props) {
  return (
    <>
      {sensors.map((s) => {
        const delta = s.tempC - s.baseline;
        const color = sensorColor(delta);
        const r = sensorRadius(delta);
        const isHot = delta >= HOT_DELTA;

        return (
          <CircleMarker
            key={s.id}
            center={[s.coords.lat, s.coords.lng]}
            radius={r}
            pathOptions={{
              color: color,
              weight: isHot ? 2.5 : 1.5,
              opacity: 1,
              fillColor: color,
              fillOpacity: isHot ? 0.9 : 0.75,
            }}
          >
            <Tooltip direction="top" offset={[0, -r - 2]} opacity={0.97}>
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
          </CircleMarker>
        );
      })}
    </>
  );
}
