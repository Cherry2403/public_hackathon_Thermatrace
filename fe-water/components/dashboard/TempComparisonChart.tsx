"use client";

import { useState, useEffect } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from "recharts";
import { getTemperatureSeries, getFacilities } from "@/lib/api";
import type { TimeRange, TempReading, Facility } from "@/lib/types";
import { SkeletonChart, EmptyState } from "@/components/ui/Skeleton";
import { TOOLTIP_STYLE } from "./chartConfig";

const RANGES: TimeRange[] = ["1m", "3m", "6m", "1y"];

function fmt(ts: string): string {
  const d = new Date(ts);
  return d.toLocaleDateString("en-GB", { month: "short", day: "numeric" });
}

function aggregate(readings: TempReading[]): { date: string; predicted: number; actual: number }[] {
  const map = new Map<string, { predicted: number[]; actual: number[] }>();
  for (const r of readings) {
    if (!map.has(r.timestamp)) map.set(r.timestamp, { predicted: [], actual: [] });
    const b = map.get(r.timestamp)!;
    b.predicted.push(r.predicted);
    b.actual.push(r.actual);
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
  const [range, setRange] = useState<TimeRange>("3m");
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [facilityId, setFacilityId] = useState("all");
  const [data, setData] = useState<ReturnType<typeof aggregate>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getFacilities().then(setFacilities).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    getTemperatureSeries({ range, facilityId: facilityId === "all" ? undefined : facilityId })
      .then((readings) => {
        setData(aggregate(readings));
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [range, facilityId]);

  const selectedName = facilities.find((f) => f.id === facilityId)?.name;

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">
            Temperature — Predicted vs Actual
          </h2>
          {selectedName && (
            <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">{selectedName}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <select
            value={facilityId}
            onChange={(e) => setFacilityId(e.target.value)}
            className="rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-base)] px-2 py-1 text-xs text-[var(--color-text-secondary)] focus:outline-none"
          >
            <option value="all">All facilities</option>
            {facilities.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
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

      {loading ? (
        <SkeletonChart className="border-0 p-0 bg-transparent" />
      ) : data.length === 0 ? (
        <EmptyState icon="chart" message="No data for selected range" subMessage="Try a wider time range or different facility" className="h-[220px]" />
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={data} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#6b7280" }} tickLine={false} interval="preserveStartEnd" />
            <YAxis tick={{ fontSize: 10, fill: "#6b7280" }} tickLine={false} unit="°C" domain={["auto", "dataMax + 1"]} />
            <Tooltip {...TOOLTIP_STYLE} formatter={(v, name) => [`${Number(v).toFixed(1)}°C`, name]} />
            <Legend wrapperStyle={{ fontSize: 11, color: "#9ca3af" }} />
            <ReferenceLine y={25} stroke="#ef4444" strokeDasharray="4 2"
              label={{ value: "25°C limit", position: "insideTopRight", fontSize: 9, fill: "#ef4444" }} />
            <Line type="monotone" dataKey="predicted" stroke="#4575b4" dot={false} strokeWidth={2} name="Predicted" />
            <Line type="monotone" dataKey="actual" stroke="#fdae61" dot={false} strokeWidth={2} name="Actual" />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
