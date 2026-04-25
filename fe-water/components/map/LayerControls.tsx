"use client";

import type { SatelliteTileSource } from "./SatelliteTileLayer";
import { SATELLITE_TILE_URLS } from "./SatelliteTileLayer";

export type LayerToggles = {
  sensors: boolean;
  rwsSensors: boolean;
  wkpSensors: boolean;
  satelliteZones: boolean;
  satelliteTiles: boolean;
  satelliteTileSource: SatelliteTileSource;
  hotspots: boolean;
  facilities: boolean;
  flow: boolean;
};

export const DEFAULT_LAYERS: LayerToggles = {
  sensors: true,
  rwsSensors: true,
  wkpSensors: false,
  satelliteZones: true,
  satelliteTiles: false,
  satelliteTileSource: "landsat8",
  hotspots: true,
  facilities: true,
  flow: true,
};

type Props = {
  toggles: LayerToggles;
  onChange: (next: LayerToggles) => void;
};

const TILE_SOURCE_LABELS: Record<SatelliteTileSource, string> = {
  landsat8: "Landsat 8 (summer composite)",
  landsat9: "Landsat 9 (alternate scene)",
};

export function LayerControls({ toggles, onChange }: Props) {
  const set = (key: keyof LayerToggles) => (value: boolean) =>
    onChange({ ...toggles, [key]: value });

  return (
    <section
      aria-label="Map layers"
      className="pointer-events-auto w-[240px] rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]/95 text-sm shadow-2xl backdrop-blur-md flex flex-col max-h-[75vh]"
    >
      <header className="flex-none px-4 pt-4 pb-2 flex items-baseline justify-between border-b border-[var(--color-border-subtle)]">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
          Map Layers
        </h2>
      </header>

      <div className="overflow-y-auto overscroll-contain p-4 space-y-2.5">
        <Group label="Water Sensors">
          <Toggle
            label="Temperature sensors"
            description="Our sensors — live °C + anomaly"
            checked={toggles.sensors}
            onChange={set("sensors")}
            swatch="#34d399"
          />
          {toggles.sensors && (
            <div className="ml-2 mt-1 space-y-0.5 text-[11px] text-[var(--color-text-muted)]">
              <LegendDot color="#60a5fa" label="Normal (baseline)" />
              <LegendDot color="#34d399" label="Slightly warm (+0.5°C)" />
              <LegendDot color="#f59e0b" label="Elevated (+2°C)" />
              <LegendDot color="#ef4444" label="Critical hotspot (+4°C)" />
            </div>
          )}
          <Toggle
            label="External sensors (live)"
            description="RWS Waterinfo — live °C readings"
            checked={toggles.rwsSensors}
            onChange={set("rwsSensors")}
            swatch="#a78bfa"
          />
          {toggles.rwsSensors && (
            <div className="ml-2 mt-1 space-y-0.5 text-[11px] text-[var(--color-text-muted)]">
              <LegendDot color="#60a5fa" label="Cold (< 15°C)" />
              <LegendDot color="#34d399" label="Cool (15–20°C)" />
              <LegendDot color="#f59e0b" label="Warm (20–25°C)" />
              <LegendDot color="#ef4444" label="Hot (≥ 25°C)" />
              <LegendDot color="#94a3b8" label="No reading" />
            </div>
          )}
          <Toggle
            label="External sensors (historical)"
            description="WKP stations — location only, no live feed"
            checked={toggles.wkpSensors}
            onChange={set("wkpSensors")}
            swatch="#64748b"
          />
        </Group>

        <Group label="Satellite — Landsat 8/9">
          <Toggle
            label="Thermal zones"
            description="Analysis points: outlet + background rings"
            checked={toggles.satelliteZones}
            onChange={set("satelliteZones")}
            swatch="#a78bfa"
          />
          {toggles.satelliteZones && (
            <div className="ml-2 mt-0.5 space-y-0.5 text-[11px] text-[var(--color-text-muted)]">
              <LegendDot color="#60a5fa" label="LOW — normal" />
              <LegendDot color="#f59e0b" label="MEDIUM — threshold breached" />
              <LegendDot color="#ef4444" label="HIGH — both thresholds" />
              <div className="text-[10px] mt-0.5 opacity-60">Solid = outlet · Dashed = background ref</div>
            </div>
          )}

          <Toggle
            label="Full thermal map"
            description="GEE raster tiles — full-scene LST"
            checked={toggles.satelliteTiles}
            onChange={set("satelliteTiles")}
            swatch="#f97316"
          />
          {toggles.satelliteTiles && (
            <div className="ml-2 mt-1">
              <select
                value={toggles.satelliteTileSource}
                onChange={(e) =>
                  onChange({ ...toggles, satelliteTileSource: e.target.value as SatelliteTileSource })
                }
                className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-elevated)] px-2 py-1 text-[11px] text-[var(--color-text-primary)] focus:outline-none"
              >
                {(Object.keys(SATELLITE_TILE_URLS) as SatelliteTileSource[]).map((key) => (
                  <option key={key} value={key}>{TILE_SOURCE_LABELS[key]}</option>
                ))}
              </select>
              <div className="mt-1 text-[10px] text-[var(--color-text-muted)] opacity-70">
                Blue (cold) → red (warm) · 30 m/px
              </div>
            </div>
          )}
        </Group>

        <Group label="Overlays">
          <Toggle
            label="Hotspot zones"
            description="Detected anomaly radii"
            checked={toggles.hotspots}
            onChange={set("hotspots")}
            swatch="#ef4444"
          />
          <Toggle
            label="Facilities"
            description="Data centers & factories"
            checked={toggles.facilities}
            onChange={set("facilities")}
            swatch="#3b82f6"
          />
          <Toggle
            label="Flow arrows"
            description="Probable source bearing"
            checked={toggles.flow}
            onChange={set("flow")}
            swatch="#f59e0b"
          />
        </Group>
      </div>
    </section>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
        {label}
      </div>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span
        className="inline-block h-2 w-2 flex-none rounded-full"
        style={{ background: color }}
      />
      <span>{label}</span>
    </div>
  );
}

function Toggle({
  label,
  description,
  checked,
  onChange,
  swatch,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  swatch: string;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 transition-colors hover:bg-[var(--color-surface-elevated)]">
      <span className="relative inline-flex h-4 w-7 flex-none items-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden
          className="block h-4 w-7 rounded-full bg-[var(--color-border-strong)] transition-colors peer-checked:bg-[var(--color-accent)]"
        />
        <span
          aria-hidden
          className="absolute left-0.5 h-3 w-3 rounded-full bg-white shadow transition-transform peer-checked:translate-x-3"
        />
      </span>
      <span className="flex-1">
        <span className="flex items-center gap-2">
          <span
            aria-hidden
            className="inline-block h-2 w-2 rounded-full"
            style={{ background: swatch }}
          />
          <span className="text-[var(--color-text-primary)]">{label}</span>
        </span>
        <span className="block text-[11px] text-[var(--color-text-muted)]">
          {description}
        </span>
      </span>
    </label>
  );
}
