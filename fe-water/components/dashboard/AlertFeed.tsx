"use client";

// AlertFeed — chronological alert log with severity filter

import { useState } from "react";
import type { Alert, Severity } from "@/lib/types";
import { Skeleton, EmptyState } from "@/components/ui/Skeleton";

type Props = {
  alerts: Alert[];
  loading: boolean;
};

const SEVERITY_STYLES: Record<Severity, string> = {
  warning: "bg-amber-500/15 text-amber-300 border border-amber-500/30",
  critical: "bg-red-500/15 text-red-300 border border-red-500/30",
};

const STATUS_STYLES: Record<Alert["status"], string> = {
  ongoing: "text-[var(--color-status-critical)]",
  resolved: "text-[var(--color-text-muted)] line-through",
};

function formatTs(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export function AlertFeed({ alerts, loading }: Props) {
  const [severityFilter, setSeverityFilter] = useState<Severity | "all">("all");

  const filtered = alerts.filter(
    (a) => severityFilter === "all" || a.severity === severityFilter,
  );

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5">
      {/* Header + filter */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">Alert Feed</h2>
        <div className="flex rounded-md border border-[var(--color-border-subtle)] overflow-hidden text-xs">
          {(["all", "critical", "warning"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setSeverityFilter(f)}
              className={[
                "px-3 py-1 capitalize transition-colors",
                severityFilter === f
                  ? "bg-[var(--color-accent)] text-white"
                  : "bg-[var(--color-base)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]",
              ].join(" ")}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-14 w-full" />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState icon="alert" message="No alerts match filter" subMessage="All clear — no threshold breaches" />
      ) : (
        <ul className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
          {filtered.map((a) => (
            <li
              key={a.id}
              className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-base)]/60 px-3 py-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className={["text-sm font-medium truncate", STATUS_STYLES[a.status]].join(" ")}>
                    {a.facilityName}
                  </div>
                  {a.message && (
                    <div className="mt-0.5 text-[11px] text-[var(--color-text-muted)] leading-snug line-clamp-2">
                      {a.message}
                    </div>
                  )}
                  <div className="mt-1 text-[10px] text-[var(--color-text-muted)]">
                    {formatTs(a.timestamp)} · Δ +{a.delta.toFixed(1)}°C ·{" "}
                    <span className={a.status === "ongoing" ? "text-[var(--color-status-critical)]" : "text-[var(--color-text-muted)]"}>
                      {a.status}
                    </span>
                  </div>
                </div>
                <span className={["shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide", SEVERITY_STYLES[a.severity]].join(" ")}>
                  {a.severity}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
