"use client";

/**
 * SensorHotspotLayer — "Our sensors" demo / sales layer
 *
 * When the "Temperature sensors" toggle is ON, this layer:
 *  1. Derives hotspot zones from sensor readings where Δ ≥ 2 °C
 *  2. Finds the nearest blamed facility (within MAX_BLAME_KM)
 *  3. Renders teal dashed zone rings sized by delta
 *  4. Draws cyan blame arrows from sensor → facility (distinct from the amber
 *     satellite-derived flow arrows)
 *
 * Color intentionally different (#22d3ee cyan) from satellite hotspot arrows
 * (#f59e0b amber) so investors see sensor data as a separate, additive signal.
 */

import { Circle, Polyline, Marker, Tooltip } from "react-leaflet";
import L from "leaflet";
import { useMemo } from "react";
import type { SensorReading, Facility } from "@/lib/types";

// ── Thresholds ────────────────────────────────────────────────────────────────
const WARM_DELTA = 1.5;  // °C above baseline — min to show hotspot
const HOT_DELTA  = 2.0;  // °C — critical styling
const MAX_BLAME_KM = 4.0; // only link sensor → facility if within this distance

// ── Palette — cyan (distinct from amber satellite arrows) ─────────────────────
const CYAN  = "#22d3ee";   // cyan-400
const CYAN2 = "#06b6d4";   // cyan-500 (line)

// ── Helpers ───────────────────────────────────────────────────────────────────

function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

function findNearestFacility(
  sensor: SensorReading,
  facilities: Facility[],
): Facility | null {
  let best: Facility | null = null;
  let bestDist = Infinity;
  for (const f of facilities) {
    const d = haversineKm(sensor.coords, f.coords);
    if (d < bestDist) {
      bestDist = d;
      best = f;
    }
  }
  return best && bestDist <= MAX_BLAME_KM ? best : null;
}

function bearingDeg(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const φ1 = toRad(a.lat), φ2 = toRad(b.lat);
  const λ1 = toRad(a.lng), λ2 = toRad(b.lng);
  const y = Math.sin(λ2 - λ1) * Math.cos(φ2);
  const x =
    Math.cos(φ1) * Math.sin(φ2) -
    Math.sin(φ1) * Math.cos(φ2) * Math.cos(λ2 - λ1);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

function buildArrowIcon(bearing: number): L.DivIcon {
  const html = `
    <div style="
      width:20px;height:20px;
      transform:rotate(${bearing - 90}deg);
      transform-origin:center;
      display:flex;align-items:center;justify-content:center;
    ">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
           stroke="${CYAN}" stroke-width="3"
           stroke-linecap="round" stroke-linejoin="round">
        <path d="M5 12h14M13 6l6 6-6 6"/>
      </svg>
    </div>`;
  return L.divIcon({
    className: "sensor-flow-arrow",
    html,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
}

// ── Types ─────────────────────────────────────────────────────────────────────
type SensorHotspot = {
  sensor: SensorReading;
  delta: number;
  facility: Facility;
  /** Zone radius in metres (shown as teal dashed ring) */
  radiusM: number;
};

// ── Component ─────────────────────────────────────────────────────────────────
type Props = {
  sensors: SensorReading[];
  facilities: Facility[];
};

export function SensorHotspotLayer({ sensors, facilities }: Props) {
  const hotspots = useMemo<SensorHotspot[]>(() => {
    const out: SensorHotspot[] = [];
    for (const s of sensors) {
      const delta = s.tempC - s.baseline;
      if (delta < WARM_DELTA) continue;
      const facility = findNearestFacility(s, facilities);
      if (!facility) continue;
      const radiusM = Math.round(250 + delta * 60);
      out.push({ sensor: s, delta, facility, radiusM });
    }
    // Sort by delta desc so hotter hotspots render on top
    out.sort((a, b) => b.delta - a.delta);
    return out;
  }, [sensors, facilities]);

  return (
    <>
      {hotspots.flatMap(({ sensor, delta, facility, radiusM }) => {
        const isCritical = delta >= HOT_DELTA;
        const bearing = bearingDeg(sensor.coords, facility.coords);
        const arrowIcon = buildArrowIcon(bearing);

        return [
          // ── Teal dashed hotspot zone ────────────────────────────────────
          <Circle
            key={`shl-zone-${sensor.id}`}
            center={[sensor.coords.lat, sensor.coords.lng]}
            radius={radiusM}
            pathOptions={{
              color: CYAN,
              weight: isCritical ? 2 : 1.5,
              opacity: isCritical ? 0.9 : 0.7,
              fillColor: CYAN,
              fillOpacity: isCritical ? 0.1 : 0.06,
              dashArray: "6 5",
            }}
          >
            <Tooltip direction="top" offset={[0, -8]} opacity={0.97}>
              <div className="text-xs min-w-[200px]">
                <div
                  className="font-semibold text-[13px] mb-1"
                  style={{ color: CYAN }}
                >
                  {isCritical ? "🔴 Critical" : "🟠 Elevated"} — sensor hotspot
                </div>
                <div className="font-medium">{sensor.name}</div>
                {sensor.waterBody && (
                  <div className="text-[11px] opacity-60 mb-1">{sensor.waterBody}</div>
                )}
                <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 mt-1">
                  <span className="opacity-60">Measured</span>
                  <span className="font-mono font-semibold">{sensor.tempC.toFixed(1)} °C</span>
                  <span className="opacity-60">Baseline</span>
                  <span className="font-mono">{sensor.baseline.toFixed(1)} °C</span>
                  <span className="opacity-60 font-semibold">Δ anomaly</span>
                  <span
                    className="font-mono font-bold"
                    style={{ color: CYAN }}
                  >
                    +{delta.toFixed(1)} °C
                  </span>
                </div>
                <div className="mt-2 pt-1.5 border-t border-[var(--color-border-subtle)] text-[11px]">
                  <span className="opacity-60">Blamed → </span>
                  <span className="font-semibold">{facility.name}</span>
                </div>
              </div>
            </Tooltip>
          </Circle>,

          // ── Cyan dashed blame line (sensor → facility) ──────────────────
          <Polyline
            key={`shl-line-${sensor.id}`}
            positions={[
              [sensor.coords.lat, sensor.coords.lng],
              [facility.coords.lat, facility.coords.lng],
            ]}
            pathOptions={{
              color: CYAN2,
              weight: isCritical ? 2.2 : 1.8,
              opacity: isCritical ? 0.85 : 0.65,
              dashArray: "8 6",
            }}
            interactive={false}
          />,

          // ── Cyan arrowhead at facility ──────────────────────────────────
          <Marker
            key={`shl-arrow-${sensor.id}`}
            position={[facility.coords.lat, facility.coords.lng]}
            icon={arrowIcon}
            interactive={false}
          />,
        ];
      })}
    </>
  );
}
