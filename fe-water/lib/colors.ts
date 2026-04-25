import type { Status } from "./types";

export const STATUS_COLORS: Record<Status, string> = {
  normal: "#22c55e",
  warning: "#f59e0b",
  critical: "#ef4444",
};

export function deltaColor(delta: number): string {
  if (delta >= 5) return "#d73027";
  if (delta >= 3) return "#fdae61";
  if (delta >= 2) return "#fee090";
  if (delta >= 1) return "#74add1";
  if (delta >= 0) return "#4575b4";
  return "#313695";
}

