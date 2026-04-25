"use client";

// AnomalyScoreChart — area chart of daily anomaly index with colour bands

import { useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import { getAnomalyScores } from "@/lib/api";
import type { AnomalyScore } from "@/lib/types";
import { useEffect } from "react";

const REGIONS = ["All", "Noordzeekanaal", "IJ", "Amstel"];

// Band thresholds matching the mock data
const ELEVATED_MIN = 20;
const CRITICAL_MIN = 50;

function bandColor(score: number): string {
  if (score >= CRITICAL_MIN) return "#ef4444";
  if (score >= ELEVATED_MIN) return "#f59e0b";
  return "#22c55e";
}

type ChartPoint = { date: string; score: number; band: string };

function aggregate(scores: AnomalyScore[]): ChartPoint[] {
  const map = new Map<string, number[]>();
  for (const s of scores) {
    if (!map.has(s.date)) map.set(s.date, []);
    map.get(s.date)!.push(s.score);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, vals]) => {
      const score = +(vals.reduce((a, v) => a + v, 0) / vals.length).toFixed(1);
      return { date, score, band: score >= CRITICAL_MIN ? "critical" : score >= ELEVATED_MIN ? "elevated" : "normal" };
    });
}

export function AnomalyScoreChart() {
  const [region, setRegion] = useState("All");
  const [data, setData] = useState<ChartPoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getAnomalyScores(region === "All" ? undefined : region)
      .then((scores) => {
        setData(aggregate(scores));
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [region]);

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">
          Daily Anomaly Index
        </h2>
        <select
          value={region}
          onChange={(e) => setRegion(e.target.value)}
          className="rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-base)] px-2 py-1 text-xs text-[var(--color-text-secondary)] focus:outline-none"
        >
          {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>

      {/* Band legend */}
      <div className="flex gap-4 text-[10px] text-[var(--color-text-muted)]">
        <span className="flex items-center gap-1.5"><span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />Normal</span>
        <span className="flex items-center gap-1.5"><span className="inline-block h-2 w-2 rounded-full bg-amber-400" />Elevated ≥{ELEVATED_MIN}</span>
        <span className="flex items-center gap-1.5"><span className="inline-block h-2 w-2 rounded-full bg-red-500" />Critical ≥{CRITICAL_MIN}</span>
      </div>

      {loading ? (
        <div className="flex h-[200px] items-center justify-center text-xs text-[var(--color-text-muted)]">Loading…</div>
      ) : (
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={data} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="anomalyGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#6b7280" }} tickLine={false} interval="preserveStartEnd" />
            <YAxis tick={{ fontSize: 10, fill: "#6b7280" }} tickLine={false} />
            <Tooltip
              contentStyle={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: "#9ca3af" }}
              formatter={(v) => [Number(v).toFixed(1), "Anomaly score"]}
            />
            <ReferenceLine y={ELEVATED_MIN} stroke="#f59e0b" strokeDasharray="4 2" label={{ value: "Elevated", position: "insideTopRight", fontSize: 9, fill: "#f59e0b" }} />
            <ReferenceLine y={CRITICAL_MIN} stroke="#ef4444" strokeDasharray="4 2" label={{ value: "Critical", position: "insideTopRight", fontSize: 9, fill: "#ef4444" }} />
            <Area
              type="monotone"
              dataKey="score"
              stroke="#3b82f6"
              fill="url(#anomalyGrad)"
              strokeWidth={2}
              dot={false}
              name="Score"
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
