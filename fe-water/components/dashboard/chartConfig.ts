// chartConfig.ts — shared constants for all dashboard Recharts components.

/** Recharts Tooltip style — matches the dark design system. */
export const TOOLTIP_STYLE = {
  contentStyle: {
    background: "#111827",
    border: "1px solid #1f2937",
    borderRadius: 8,
    fontSize: 12,
  },
  labelStyle: { color: "#9ca3af" },
  itemStyle: { color: "#f9fafb" },
  cursor: { fill: "rgba(255,255,255,0.05)" },
} as const;
