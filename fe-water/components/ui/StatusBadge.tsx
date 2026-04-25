import type { Status } from "@/lib/types";

const LABELS: Record<Status, string> = {
  normal: "Normal",
  warning: "Warning",
  critical: "Critical",
};

const STYLES: Record<Status, string> = {
  normal:
    "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30",
  warning:
    "bg-amber-500/15 text-amber-300 border border-amber-500/30",
  critical:
    "bg-red-500/15 text-red-300 border border-red-500/30",
};

export function StatusBadge({
  status,
  size = "md",
}: {
  status: Status;
  size?: "sm" | "md";
}) {
  const padding = size === "sm" ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-xs";
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full font-medium uppercase tracking-wide",
        padding,
        STYLES[status],
      ].join(" ")}
    >
      <span
        aria-hidden
        className="inline-block h-1.5 w-1.5 rounded-full"
        style={{
          background:
            status === "normal"
              ? "#22c55e"
              : status === "warning"
                ? "#f59e0b"
                : "#ef4444",
        }}
      />
      {LABELS[status]}
    </span>
  );
}
