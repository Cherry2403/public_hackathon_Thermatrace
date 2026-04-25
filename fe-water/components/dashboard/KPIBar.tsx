"use client";

// KPIBar — 4 stat cards: active hotspots / facilities over threshold / worst delta today / last satellite pass

type Card = {
  label: string;
  value: string | number;
  sub?: string;
  accent?: "normal" | "warning" | "critical";
};

function accentClass(a?: Card["accent"]) {
  if (a === "critical") return "text-[var(--color-status-critical)]";
  if (a === "warning") return "text-[var(--color-status-warning)]";
  return "text-[var(--color-text-primary)]";
}

function KPICard({ label, value, sub, accent }: Card) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-5 py-4">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
        {label}
      </span>
      <span className={["font-mono text-3xl font-bold tabular-nums", accentClass(accent)].join(" ")}>
        {value}
      </span>
      {sub && (
        <span className="text-xs text-[var(--color-text-muted)]">{sub}</span>
      )}
    </div>
  );
}

type Props = {
  activeHotspots: number;
  facilitiesOverThreshold: number;
  worstDelta: number;
  loading: boolean;
};

export function KPIBar({ activeHotspots, facilitiesOverThreshold, worstDelta, loading }: Props) {
  // Static: last satellite pass is derived from the fixed mock timestamp
  const lastPass = "2026-04-25 10:42 UTC";

  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-[88px] animate-pulse rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)]"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      <KPICard
        label="Active hotspots"
        value={activeHotspots}
        sub="detected this pass"
        accent={activeHotspots > 0 ? "warning" : "normal"}
      />
      <KPICard
        label="Facilities over threshold"
        value={facilitiesOverThreshold}
        sub="≥ 2°C above baseline"
        accent={facilitiesOverThreshold > 2 ? "critical" : facilitiesOverThreshold > 0 ? "warning" : "normal"}
      />
      <KPICard
        label="Worst Δ today"
        value={`+${worstDelta.toFixed(1)}°C`}
        sub="above predicted baseline"
        accent={worstDelta >= 5 ? "critical" : worstDelta >= 2 ? "warning" : "normal"}
      />
      <KPICard
        label="Last satellite pass"
        value="10:42 UTC"
        sub="Landsat 8 · Band 10 (TIRS1)"
      />
    </div>
  );
}
