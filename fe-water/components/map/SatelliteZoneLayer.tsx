"use client";

// SatelliteZoneLayer — renders Landsat-derived thermal analysis zones on the map.
//
// Each zone matches the BE's analysis geometry (analysis/app.py):
//   - Inner filled circle (outletRadiusM, default 300 m) = "outlet zone" (hotspot)
//   - Outer ring (backgroundRadiusM, default 500 m) = "background reference zone"
//
// Colour encodes risk level from BE's threshold logic:
//   HIGH   (abs ≥ 25°C AND Δ ≥ 1°C) → red
//   MEDIUM (abs ≥ 25°C OR  Δ ≥ 1°C) → amber
//   LOW                               → blue

import React from "react";
import { Circle, Tooltip } from "react-leaflet";
import type { SatelliteZone, RiskLevel } from "@/lib/types";

type Props = {
  zones: SatelliteZone[];
};

const RISK_COLORS: Record<RiskLevel, { stroke: string; fill: string }> = {
  HIGH:   { stroke: "#ef4444", fill: "#ef4444" }, // red
  MEDIUM: { stroke: "#f59e0b", fill: "#f59e0b" }, // amber
  LOW:    { stroke: "#60a5fa", fill: "#60a5fa" }, // blue
};

const RISK_LABEL: Record<RiskLevel, string> = {
  HIGH:   "🔴 HIGH risk",
  MEDIUM: "🟠 MEDIUM risk",
  LOW:    "🔵 LOW / normal",
};

function formatTemp(v: number | null): string {
  return v != null ? `${v.toFixed(1)}°C` : "—";
}

export function SatelliteZoneLayer({ zones }: Props) {
  return (
    <>
      {zones.map((z) => {
        const { stroke, fill } = RISK_COLORS[z.riskLevel];
        const delta = z.delta ?? z.predictedDelta;

        return (
          <React.Fragment key={z.id}>
            {/* Background reference ring — outer dashed circle */}
            <Circle
              center={[z.coords.lat, z.coords.lng]}
              radius={z.backgroundRadiusM}
              pathOptions={{
                color: stroke,
                weight: 1.5,
                opacity: 0.5,
                fillOpacity: 0,
                dashArray: "6 4",
              }}
            />

            {/* Outlet / hotspot zone — solid inner circle */}
            <Circle
              center={[z.coords.lat, z.coords.lng]}
              radius={z.outletRadiusM}
              pathOptions={{
                color: stroke,
                weight: 2,
                opacity: 0.9,
                fillColor: fill,
                fillOpacity: z.riskLevel === "HIGH" ? 0.2 : 0.1,
              }}
            >
              <Tooltip direction="top" offset={[0, -8]} opacity={0.97} sticky={false}>
                <div className="min-w-[200px] text-xs">
                  <div className="mb-1 font-semibold text-sm">{z.name}</div>
                  {z.waterBody && (
                    <div className="mb-1 text-[11px] text-[var(--color-text-muted)]">{z.waterBody}</div>
                  )}

                  {/* Observed temps */}
                  <div className="grid grid-cols-2 gap-x-4 gap-y-0.5">
                    <span className="text-[var(--color-text-muted)]">Outlet</span>
                    <span className="font-mono font-semibold" style={{ color: stroke }}>
                      {formatTemp(z.outletTempC)}
                    </span>
                    <span className="text-[var(--color-text-muted)]">Background</span>
                    <span className="font-mono">{formatTemp(z.backgroundTempC)}</span>
                    <span className="text-[var(--color-text-muted)]">Δ anomaly</span>
                    <span className="font-mono font-semibold" style={{ color: stroke }}>
                      {delta != null ? `+${delta.toFixed(1)}°C` : "—"}
                    </span>
                  </div>

                  {/* Predicted */}
                  {z.predictedOutletTempC != null && (
                    <div className="mt-1.5 border-t border-[var(--color-border-subtle)] pt-1.5 grid grid-cols-2 gap-x-4 gap-y-0.5 text-[10px]">
                      <span className="text-[var(--color-text-muted)]">Pred. outlet</span>
                      <span className="font-mono">{formatTemp(z.predictedOutletTempC)}</span>
                      <span className="text-[var(--color-text-muted)]">Pred. Δ</span>
                      <span className="font-mono">
                        {z.predictedDelta != null ? `+${z.predictedDelta.toFixed(1)}°C` : "—"}
                      </span>
                    </div>
                  )}

                  {/* Risk + meta */}
                  <div className="mt-1.5 border-t border-[var(--color-border-subtle)] pt-1 flex items-center justify-between">
                    <span className="text-[10px]">{RISK_LABEL[z.riskLevel]}</span>
                    {z.satellite && (
                      <span className="text-[10px] text-[var(--color-text-muted)]">{z.satellite}</span>
                    )}
                  </div>
                  <div className="mt-0.5 text-[10px] text-[var(--color-text-muted)]">
                    Landsat overpass: {z.observedAt}
                  </div>
                </div>
              </Tooltip>
            </Circle>
          </React.Fragment>
        );
      })}
    </>
  );
}
