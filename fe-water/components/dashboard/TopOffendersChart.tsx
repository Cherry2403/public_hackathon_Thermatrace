"use client";

// TopOffendersChart — horizontal bar chart, facilities ranked by delta

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";
import type { Facility } from "@/lib/types";
import { THRESHOLDS } from "@/lib/thresholds";

type Props = {
  facilities: Facility[];
  loading: boolean;
};

function barColor(delta: number): string {
  if (delta >= THRESHOLDS.critical) return "#ef4444";
  if (delta >= THRESHOLDS.warning) return "#f59e0b";
  return "#3b82f6";
}

export function TopOffendersChart({ facilities, loading }: Props) {
  // Sort by delta descending, take top 8
  const data = [...facilities]
    .sort((a, b) => b.delta - a.delta)
    .slice(0, 8)
    .map((f) => ({ name: f.name.length > 22 ? f.name.slice(0, 22) + "…" : f.name, delta: f.delta }));

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5">
      <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">
        Top Offenders — Δ Temperature
      </h2>

      {loading ? (
        <div className="flex h-[220px] items-center justify-center text-xs text-[var(--color-text-muted)]">Loading…</div>
      ) : data.length === 0 ? (
        <div className="flex h-[220px] items-center justify-center text-xs text-[var(--color-text-muted)]">No data</div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 4, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" horizontal={false} />
            <XAxis
              type="number"
              tick={{ fontSize: 10, fill: "#6b7280" }}
              tickLine={false}
              unit="°C"
              domain={[0, "dataMax + 0.5"]}
            />
            <YAxis
              type="category"
              dataKey="name"
              tick={{ fontSize: 10, fill: "#9ca3af" }}
              tickLine={false}
              width={130}
            />
            <Tooltip
              contentStyle={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 8, fontSize: 12 }}
              formatter={(v) => [`+${Number(v).toFixed(1)}°C`, "Δ above baseline"]}
            />
            <Bar dataKey="delta" radius={[0, 4, 4, 0]} maxBarSize={18}>
              {data.map((entry, i) => (
                <Cell key={i} fill={barColor(entry.delta)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
