"use client";

import { useEffect } from "react";
import type { Facility, Hotspot } from "@/lib/types";
import { StatusBadge } from "@/components/ui/StatusBadge";

type Props = {
  facility: Facility | null;
  hotspots: Hotspot[];
  onClose: () => void;
  /** Set to true when rendering outside the map (e.g. dashboard table) */
  inline?: boolean;
};

const TYPE_LABEL: Record<Facility["type"], string> = {
  datacenter: "Data Center",
  factory: "Factory",
  suspect: "Suspect Site",
};

export function FacilityPanel({ facility, hotspots, onClose, inline = false }: Props) {
  useEffect(() => {
    if (!facility) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [facility, onClose]);

  const open = facility != null;
  const linkedHotspots = facility
    ? hotspots.filter((h) => h.suspectedFacilityIds.includes(facility.id))
    : [];

  return (
    <aside
      role="dialog"
      aria-label={facility ? `${facility.name} details` : "Facility details"}
      aria-hidden={!open}
      style={inline ? undefined : { zIndex: 1000 }}
      className={[
        inline
          ? "relative w-[360px] max-w-[calc(100vw-2rem)]"
          : "absolute right-4 bottom-4 w-[360px] max-w-[calc(100vw-2rem)]",
        "rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)]/95 p-5 shadow-2xl backdrop-blur-md",
        "transition-all duration-300",
        open ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0 select-none",
      ].join(" ")}
    >
      {facility && (
        <>
          <header className="mb-3 flex items-start justify-between gap-3">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[var(--color-text-muted)]">
                {TYPE_LABEL[facility.type]}
                {facility.operator ? ` · ${facility.operator}` : null}
              </div>
              <h2 className="mt-1 text-lg font-semibold leading-snug">
                {facility.name}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="rounded-md p-1 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-elevated)] hover:text-[var(--color-text-primary)]"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </header>

          <StatusBadge status={facility.status} />

          {facility.description && (
            <p className="mt-3 text-sm text-[var(--color-text-secondary)]">
              {facility.description}
            </p>
          )}

          <dl className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-base)]/60 p-3 text-center">
            <Stat label="Avg outlet" value={`${facility.avgOutletTempC.toFixed(1)}°C`} />
            <Stat label="Avg baseline" value={`${facility.avgBaselineTempC.toFixed(1)}°C`} />
            <Stat
              label="Avg Δ"
              value={`${facility.delta >= 0 ? "+" : ""}${facility.delta.toFixed(1)}°C`}
              accent
            />
          </dl>
          <div className="mt-1 text-center text-[10px] text-[var(--color-text-muted)]">
            7-day satellite average · Landsat overpass
          </div>

          <div className="mt-3 text-[11px] text-[var(--color-text-muted)]">
            Last satellite pass {formatRelative(facility.lastSatellitePass)} ·{" "}
            {new Date(facility.lastSatellitePass).toUTCString()}
          </div>

          {linkedHotspots.length > 0 && (
            <section className="mt-4 border-t border-[var(--color-border-subtle)] pt-3">
              <h3 className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                Linked hotspots
              </h3>
              <ul className="mt-2 space-y-1.5 text-sm">
                {linkedHotspots.map((h) => (
                  <li
                    key={h.id}
                    className="rounded-md bg-[var(--color-surface-elevated)] px-2.5 py-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--color-text-primary)]">{h.id}</span>
                      <span className="font-mono text-xs text-[var(--color-status-warning)]">
                        Δ {h.delta.toFixed(1)}°C · {Math.round(h.confidence * 100)}%
                      </span>
                    </div>
                    {h.waterBody && (
                      <div className="mt-0.5 text-[10px] text-[var(--color-text-muted)]">
                        {h.waterBody}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {facility.news && facility.news.length > 0 && (
            <section className="mt-4 border-t border-[var(--color-border-subtle)] pt-3">
              <h3 className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                Latest news
              </h3>
              <ul className="mt-2 space-y-2 text-sm">
                {facility.news.map((item) => (
                  <li key={item.url}>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block rounded-md px-2 py-1.5 text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-elevated)] hover:text-[var(--color-text-primary)]"
                    >
                      <div className="leading-snug">{item.title}</div>
                      <div className="mt-0.5 text-[11px] text-[var(--color-text-muted)]">
                        {item.source ? `${item.source} · ` : ""}
                        {item.date}
                      </div>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </aside>
  );
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-[var(--color-text-muted)]">
        {label}
      </div>
      <div
        className={[
          "mt-0.5 font-mono text-base",
          accent ? "text-[var(--color-status-warning)]" : "text-[var(--color-text-primary)]",
        ].join(" ")}
      >
        {value}
      </div>
    </div>
  );
}

function formatRelative(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.round(diffMs / 60000);
  if (Math.abs(minutes) < 1) return "just now";
  if (Math.abs(minutes) < 60) return `${Math.abs(minutes)}m ago`;
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 48) return `${Math.abs(hours)}h ago`;
  const days = Math.round(hours / 24);
  return `${Math.abs(days)}d ago`;
}
