"use client";

// CorrelationPanel — hotspots → suspected facility with confidence %

import type { Hotspot, Facility } from "@/lib/types";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Skeleton, EmptyState } from "@/components/ui/Skeleton";

type Props = {
  hotspots: Hotspot[];
  facilities: Facility[];
  loading: boolean;
};

export function CorrelationPanel({ hotspots, facilities, loading }: Props) {
  const facilityMap = new Map(facilities.map((f) => [f.id, f]));

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5">
      <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">
        Hotspot → Source Correlation
      </h2>

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-14 w-full" />)}
        </div>
      ) : hotspots.length === 0 ? (
        <EmptyState icon="map" message="No hotspots detected" subMessage="Correlation will appear when thermal anomalies are found" />
      ) : (
        <ul className="space-y-2">
          {hotspots.map((h) => {
            const suspected = h.suspectedFacilityIds
              .map((id) => facilityMap.get(id))
              .filter(Boolean) as Facility[];
            return (
              <li key={h.id} className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-base)]/60 px-3 py-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    {/* Hotspot label */}
                    <div className="text-xs font-semibold text-[var(--color-text-primary)]">
                      {h.waterBody ?? h.id}
                    </div>
                    <div className="mt-0.5 text-[10px] text-[var(--color-text-muted)]">
                      Δ +{h.delta.toFixed(1)}°C · {Math.round(h.confidence * 100)}% confidence
                    </div>
                    {/* Suspected sources */}
                    {suspected.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {suspected.map((f) => (
                          <span key={f.id} className="flex items-center gap-1.5 rounded-md bg-[var(--color-surface)] px-2 py-1 text-[10px]">
                            <StatusBadge status={f.status} size="sm" />
                            <span className="text-[var(--color-text-secondary)]">{f.name}</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  {/* Confidence pill */}
                  <span
                    className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums"
                    style={{
                      background: `rgba(239,68,68,${h.confidence * 0.25})`,
                      color: h.confidence > 0.8 ? "#ef4444" : "#f59e0b",
                      border: `1px solid rgba(239,68,68,${h.confidence * 0.5})`,
                    }}
                  >
                    {Math.round(h.confidence * 100)}%
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
