// Skeleton.tsx — reusable skeleton loading blocks for dark-mode UI.
//
// Usage:
//   <Skeleton className="h-4 w-32" />          — single line
//   <SkeletonCard lines={3} />                  — card with multiple lines
//   <EmptyState icon="chart" message="No data" /> — empty state placeholder

import React from "react";

// ── Skeleton block ─────────────────────────────────────────────────────────

type SkeletonProps = {
  className?: string;
  style?: React.CSSProperties;
};

export function Skeleton({ className = "", style }: SkeletonProps) {
  return (
    <div
      aria-hidden
      style={style}
      className={[
        "animate-pulse rounded bg-[var(--color-border-strong)]/60",
        className,
      ].join(" ")}
    />
  );
}

// ── SkeletonCard — card-shaped with a header + N lines ────────────────────

type SkeletonCardProps = {
  /** Number of content lines to render */
  lines?: number;
  className?: string;
};

export function SkeletonCard({ lines = 3, className = "" }: SkeletonCardProps) {
  return (
    <div
      className={[
        "rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4 space-y-3",
        className,
      ].join(" ")}
    >
      {/* Header */}
      <Skeleton className="h-3 w-1/3" />
      {/* Lines */}
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={`h-2.5 ${i === lines - 1 ? "w-2/3" : "w-full"}`} />
      ))}
    </div>
  );
}

// ── SkeletonChart — chart-area placeholder ────────────────────────────────

export function SkeletonChart({ className = "" }: { className?: string }) {
  return (
    <div
      className={[
        "rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4",
        className,
      ].join(" ")}
    >
      <Skeleton className="mb-4 h-3 w-1/4" />
      {/* Fake chart bars */}
      <div className="flex items-end gap-1.5 h-28">
        {[60, 40, 80, 50, 90, 35, 70, 45, 85, 55, 75, 30].map((h, i) => (
          <Skeleton key={i} className="flex-1 rounded-sm" style={{ height: `${h}%` }} />
        ))}
      </div>
    </div>
  );
}

// ── EmptyState — shown when a data array is empty ─────────────────────────

type EmptyIcon = "chart" | "list" | "alert" | "facility" | "map";

const ICONS: Record<EmptyIcon, React.ReactNode> = {
  chart: (
    <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 3v18h18M7 16l4-4 4 4 4-8" />
    </svg>
  ),
  list: (
    <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h10" />
    </svg>
  ),
  alert: (
    <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9.303 3.376c.866 1.5-.217 3.374-1.948 3.374H4.645c-1.73 0-2.813-1.874-1.948-3.374l7.42-12.748c.866-1.5 3.032-1.5 3.898 0l7.303 12.748zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  ),
  facility: (
    <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h6M9 12h6M9 17.25h6" />
    </svg>
  ),
  map: (
    <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z" />
    </svg>
  ),
};

type EmptyStateProps = {
  icon?: EmptyIcon;
  message?: string;
  subMessage?: string;
  className?: string;
};

export function EmptyState({
  icon = "chart",
  message = "No data available",
  subMessage,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={[
        "flex flex-col items-center justify-center gap-3 py-10 text-center text-[var(--color-text-muted)]",
        className,
      ].join(" ")}
    >
      <div className="opacity-30">{ICONS[icon]}</div>
      <div>
        <p className="text-sm font-medium">{message}</p>
        {subMessage && <p className="mt-0.5 text-xs opacity-70">{subMessage}</p>}
      </div>
    </div>
  );
}
