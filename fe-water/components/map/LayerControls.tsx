"use client";

import { useState } from "react";

export type LayerToggles = {
  sensors: boolean;
  rwsSensors: boolean;
  wkpSensors: boolean;
  satelliteTiles: boolean;
  hotspots: boolean;
  facilities: boolean;
  flow: boolean;
};

export const DEFAULT_LAYERS: LayerToggles = {
  sensors: true,
  rwsSensors: true,
  wkpSensors: false,
  satelliteTiles: false,
  hotspots: true,
  facilities: true,
  flow: true,
};

type Props = {
  toggles: LayerToggles;
  onChange: (next: LayerToggles) => void;
};

export function LayerControls({ toggles, onChange }: Props) {
  const set = (key: keyof LayerToggles) => (value: boolean) =>
    onChange({ ...toggles, [key]: value });

  const [open, setOpen] = useState(false);

  return (
    <section aria-label="Map layers" className="pointer-events-auto flex flex-col items-start">
      {/* Toggle button — always visible */}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex items-center gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]/95 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)] shadow-2xl backdrop-blur-md transition-colors hover:bg-[var(--color-surface-elevated)]"
      >
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <rect x="1" y="3" width="14" height="2" rx="1" fill="currentColor" />
          <rect x="1" y="7" width="10" height="2" rx="1" fill="currentColor" />
          <rect x="1" y="11" width="12" height="2" rx="1" fill="currentColor" />
        </svg>
        Map Layers
        <svg
          width="10"
          height="10"
          viewBox="0 0 10 10"
          fill="none"
          aria-hidden="true"
          className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        >
          <path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {/* Collapsible panel */}
      {open && (
        <div className="mt-2 w-[240px] max-[400px]:w-[calc(100vw-2rem)] rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]/95 text-sm shadow-2xl backdrop-blur-md flex flex-col max-h-[70vh]">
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
                  <LegendShape shape="triangle" color="#60a5fa" label="Normal (baseline)" />
                  <LegendShape shape="triangle" color="#34d399" label="Slightly warm (+0.5°C)" />
                  <LegendShape shape="triangle" color="#f59e0b" label="Elevated (+2°C)" />
                  <LegendShape shape="triangle" color="#ef4444" label="Critical hotspot (+4°C)" />
                  <div className="mt-1 border-t border-[var(--color-border-subtle)] pt-1">
                    <LegendShape shape="line" color="#22d3ee" label="Sensor blame arrow → facility" />
                  </div>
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
                  <LegendShape shape="square" color="#60a5fa" label="Cold (< 15°C)" />
                  <LegendShape shape="square" color="#34d399" label="Cool (15–20°C)" />
                  <LegendShape shape="square" color="#f59e0b" label="Warm (20–25°C)" />
                  <LegendShape shape="square" color="#ef4444" label="Hot (≥ 25°C)" />
                  <LegendShape shape="square" color="#94a3b8" label="No reading" />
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
                label="Full thermal map"
                description="GEE raster tiles — full-scene LST"
                checked={toggles.satelliteTiles}
                onChange={set("satelliteTiles")}
                swatch="#f97316"
              />
              {toggles.satelliteTiles && (
                <div className="ml-2 mt-1 text-[10px] text-[var(--color-text-muted)] opacity-70">
                  Blue (cold) → red (warm) · 30 m/px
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
        </div>
      )}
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

function LegendShape({
  shape,
  color,
  label,
}: {
  shape: "triangle" | "square" | "line";
  color: string;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2">
      {shape === "triangle" && (
        <svg width="9" height="9" viewBox="0 0 10 10" className="flex-none">
          <polygon points="5,0.5 9.5,9.5 0.5,9.5" fill={color} fillOpacity={0.9} />
        </svg>
      )}
      {shape === "square" && (
        <svg width="9" height="9" viewBox="0 0 9 9" className="flex-none">
          <rect x="0.5" y="0.5" width="8" height="8" rx="1" fill={color} fillOpacity={0.85} />
        </svg>
      )}
      {shape === "line" && (
        <svg width="14" height="9" viewBox="0 0 14 9" className="flex-none">
          <line x1="0" y1="4.5" x2="14" y2="4.5" stroke={color} strokeWidth="1.5" strokeDasharray="4 3" />
        </svg>
      )}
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
