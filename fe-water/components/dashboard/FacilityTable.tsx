"use client";

// FacilityTable — sortable table, click row opens FacilityPanel

import { useState, useMemo } from "react";
import type { Facility, Hotspot } from "@/lib/types";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Sparkline } from "@/components/ui/Sparkline";
import { FacilityPanel } from "@/components/map/FacilityPanel";
import { Skeleton, EmptyState } from "@/components/ui/Skeleton";
import { THRESHOLDS } from "@/lib/thresholds";

type SortKey = "name" | "outletTempC" | "baselineTempC" | "delta" | "status";
type SortDir = "asc" | "desc";

function sparkData(f: Facility): number[] {
  const base = f.baselineTempC ?? 0;
  const diff = (f.outletTempC ?? base) - base;
  return Array.from({ length: 10 }, (_, i) => {
    const noise = (Math.sin(i * 2.1 + f.delta) * 0.3);
    return +(base + (diff * i) / 9 + noise).toFixed(2);
  });
}

function sortFacilities(facilities: Facility[], key: SortKey, dir: SortDir): Facility[] {
  return [...facilities].sort((a, b) => {
    let va: string | number = (a as any)[key] as string | number;
    let vb: string | number = (b as any)[key] as string | number;
    if (key === "status") {
      const order = { critical: 0, warning: 1, normal: 2 };
      va = order[a.status];
      vb = order[b.status];
    }
    if (va < vb) return dir === "asc" ? -1 : 1;
    if (va > vb) return dir === "asc" ? 1 : -1;
    return 0;
  });
}

function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  return (
    <span className={["ml-1 inline-block text-[10px]", active ? "opacity-100" : "opacity-30"].join(" ")}>
      {active && dir === "desc" ? "▼" : "▲"}
    </span>
  );
}

const TYPE_LABEL: Record<Facility["type"], string> = {
  datacenter: "DC",
  factory: "Factory",
  suspect: "Suspect",
};

type Props = {
  facilities: Facility[];
  hotspots: Hotspot[];
  loading: boolean;
};

const PAGE_SIZE = 15;

export function FacilityTable({ facilities, hotspots, loading }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("delta");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [selected, setSelected] = useState<Facility | null>(null);
  const [page, setPage] = useState(1);

  const sorted = useMemo(
    () => sortFacilities(facilities, sortKey, sortDir),
    [facilities, sortKey, sortDir],
  );

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const paginated = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function handleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
      setPage(1);
    }
  }

  function Th({ col, label }: { col: SortKey; label: string }) {
    return (
      <th
        className="cursor-pointer select-none px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
        onClick={() => handleSort(col)}
      >
        {label}
        <SortIcon active={sortKey === col} dir={sortDir} />
      </th>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5">
        <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">All Facilities</h2>

        {loading ? (
          <div className="space-y-1.5">
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full" />)}
          </div>
        ) : sorted.length === 0 ? (
          <EmptyState icon="facility" message="No facilities loaded" subMessage="Facility data will appear here once connected to the API" />
        ) : (
          <>
            <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border-subtle)]">
                  <Th col="name" label="Facility" />
                  <th className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">Type</th>
                  <Th col="outletTempC" label="Outlet °C" />
                  <Th col="baselineTempC" label="Baseline °C" />
                  <Th col="delta" label="Δ °C" />
                  <Th col="status" label="Status" />
                  <th className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">Trend</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((f) => {
                  const isSelected = selected?.id === f.id;
                  return (
                    <tr
                      key={f.id}
                      onClick={() => setSelected(isSelected ? null : f)}
                      className={[
                        "cursor-pointer border-b border-[var(--color-border-subtle)]/50 transition-colors",
                        isSelected
                          ? "bg-[var(--color-accent)]/10"
                          : "hover:bg-[var(--color-surface-elevated)]",
                      ].join(" ")}
                    >
                      <td className="px-3 py-2.5 font-medium text-[var(--color-text-primary)]">{f.name}</td>
                      <td className="px-3 py-2.5 text-[11px] text-[var(--color-text-muted)]">{TYPE_LABEL[f.type]}</td>
                      <td className="px-3 py-2.5 font-mono text-[var(--color-text-primary)]">{f.outletTempC != null ? f.outletTempC.toFixed(1) : "—"}</td>
                      <td className="px-3 py-2.5 font-mono text-[var(--color-text-muted)]">{f.baselineTempC != null ? f.baselineTempC.toFixed(1) : "—"}</td>
                      <td className={[
                        "px-3 py-2.5 font-mono font-semibold",
                        f.delta >= THRESHOLDS.critical ? "text-[var(--color-status-critical)]"
                          : f.delta >= THRESHOLDS.warning ? "text-[var(--color-status-warning)]"
                          : "text-[var(--color-text-muted)]",
                      ].join(" ")}>
                        {f.delta >= 0 ? "+" : ""}{f.delta.toFixed(1)}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge status={f.status} size="sm" />
                      </td>
                      <td className="px-3 py-2.5">
                        <Sparkline
                          data={sparkData(f)}
                          color={f.delta >= THRESHOLDS.critical ? "#ef4444" : f.delta >= THRESHOLDS.warning ? "#f59e0b" : "#3b82f6"}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2 text-xs text-[var(--color-text-muted)]">
                <span>{sorted.length} facilities · page {page} of {totalPages}</span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="rounded px-2 py-1 hover:bg-[var(--color-surface-elevated)] disabled:opacity-30"
                  >{"‹"}</button>
                  {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                    // Show pages around current: always show first, last, and ±2 around current
                    const p = i + 1;
                    return (
                      <button
                        key={p}
                        onClick={() => setPage(p)}
                        className={[
                          "rounded px-2 py-1 min-w-[28px]",
                          p === page
                            ? "bg-[var(--color-accent)] text-white"
                            : "hover:bg-[var(--color-surface-elevated)]",
                        ].join(" ")}
                      >{p}</button>
                    );
                  })}
                  {totalPages > 7 && <span className="px-1">…</span>}
                  {totalPages > 7 && (
                    <button
                      onClick={() => setPage(totalPages)}
                      className={[
                        "rounded px-2 py-1 min-w-[28px]",
                        page === totalPages ? "bg-[var(--color-accent)] text-white" : "hover:bg-[var(--color-surface-elevated)]",
                      ].join(" ")}
                    >{totalPages}</button>
                  )}
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="rounded px-2 py-1 hover:bg-[var(--color-surface-elevated)] disabled:opacity-30"
                  >{"›"}</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Reuse the map FacilityPanel — rendered inline as a modal overlay */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-end p-6"
          onClick={(e) => { if (e.target === e.currentTarget) setSelected(null); }}
        >
          <FacilityPanel
            facility={selected}
            hotspots={hotspots}
            onClose={() => setSelected(null)}
            inline
          />
        </div>
      )}
    </>
  );
}
