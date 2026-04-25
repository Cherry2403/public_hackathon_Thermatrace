"use client";

import { Circle, Tooltip } from "react-leaflet";
import { deltaColor } from "@/lib/colors";
import type { Hotspot } from "@/lib/types";

type Props = {
  hotspots: Hotspot[];
};

export function HotspotOverlay({ hotspots }: Props) {
  return (
    <>
      {hotspots.map((hotspot) => {
        const color = deltaColor(hotspot.delta);
        return (
          <Circle
            key={hotspot.id}
            center={[hotspot.coords.lat, hotspot.coords.lng]}
            radius={hotspot.radius}
            pathOptions={{
              color,
              weight: 1.5,
              opacity: 0.85,
              fillColor: color,
              fillOpacity: 0.18,
            }}
          >
            <Tooltip direction="top" offset={[0, -6]} opacity={0.95}>
              <div className="text-xs">
                <div className="font-semibold">{hotspot.waterBody ?? `Hotspot ${hotspot.id}`}</div>
                <div>Δ +{hotspot.delta.toFixed(1)}°C above baseline</div>
                <div>Confidence {Math.round(hotspot.confidence * 100)}%</div>
              </div>
            </Tooltip>
          </Circle>
        );
      })}
    </>
  );
}
