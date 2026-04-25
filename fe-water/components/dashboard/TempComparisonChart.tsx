"use client";

// TempComparisonChart — dual line chart: predicted vs actual temp over time
// with time-range selector (24h / 7d / 30d) and region filter

import { useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { getTemperatureSeries } from "@/lib/api";
import type { TimeRange, TempReading } from "@/lib/types";
import { useEffect } from "react";

const REGIONS = ["All", "Noordzeekanaal", "IJ", "Amstel"];
const RANGES: TimeRange[] = ["24h", "7d", "30d"];

function fmt(ts: string): string {
  const d = new Date(ts);
  return d.toLocaleDateString("en-GB", { month: "short", day: "numeric" });
}

// Aggregate multiple regions per timestamp into an averaged data point
function aggregate(readings: TempReading[]): { date: string; predicted: number; actual: number }[] {
  const map = new Map<string, { predicted: number[]; actual: number[] }>();
  for (const r of readings) {
    const key = r.timestamp;
    if (!map.has(key)) map.set(key, { predicted: [], actual: [] });
    map.get(key)!.predicted.push(r.predicted);
    map.get(key)!.actual.push(r.actual);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([ts, { predicted, actual }]) => ({
      date: fmt(ts),
      predicted: +(predicted.reduce((s, v) => s + v, 0) / predicted.length).toFixed(2),
      actual: +(actual.reduce((s, v) => s + v, 0) / actual.length).toFixed(2),
    }));
}

export function TempComparisonChart() {
  const [range, setRange] = useState<TimeRange>("7d");
  const [region, setRegion] = useState("All");
  const [data, setData] = useState<ReturnType<typeof aggregate>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getTemperatureSeries({ range, region: region === "All" ? undefined : region })
      .then((readings) => {
        setData(aggregate(readings));
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [range, region]);

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">
          Temperature — Predicted vs Actual
        </h2>
        <div className="flex items-center gap-2">
          {/* Region filter */}
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className="rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-base)] px-2 py-1 text-xs text-[var(--color-text-secondary)] focus:outline-none"
          >
            {REGIONS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          {/* Range buttons */}
          <div className="flex rounded-md border border-[var(--color-border-subtle)] overflow-hidden">
            {RANGES.map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={[
                  "px-3 py-1 text-xs transition-colors",
                  range === r
                    ? "bg-[var(--color-accent)] text-white"
                    : "bg-[var(--color-base)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]",
                ].join(" ")}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chart */}
      {loading ? (
        <div className="flex h-[220px] items-center justify-center text-xs text-[var(--color-text-muted)]">
          Loading…
        </div>
      ) : data.length === 0 ? (
        <div className="flex h-[220px] items-center justify-center text-xs text-[var(--color-text-muted)]">
          No data for selected range
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={data} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 10, fill: "#6b7280" }}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fontSize: 10, fill: "#6b7280" }}
              tickLine={false}
              unit="°C"
            />
            <Tooltip
              contentStyle={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: "#9ca3af" }}
            />
            <Legend wrapperStyle={{ fontSize: 11, color: "#9ca3af" }} />
            <Line type="monotone" dataKey="predicted" stroke="#4575b4" dot={false} strokeWidth={2} name="Predicted" />
            <Line type="monotone" dataKey="actual" stroke="#fdae61" dot={false} strokeWidth={2} name="Actual" />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
