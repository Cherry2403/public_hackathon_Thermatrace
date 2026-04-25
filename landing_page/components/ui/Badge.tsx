type Color = "teal" | "orange" | "red" | "blue" | "muted";

const COLORS: Record<Color, string> = {
  teal:   "bg-[var(--color-teal)]/10   text-[var(--color-teal)]   border-[var(--color-teal)]/20",
  orange: "bg-[var(--color-orange)]/10 text-[var(--color-orange)] border-[var(--color-orange)]/20",
  red:    "bg-[var(--color-red)]/10    text-[var(--color-red)]    border-[var(--color-red)]/20",
  blue:   "bg-[var(--color-blue)]/10   text-[var(--color-blue)]   border-[var(--color-blue)]/20",
  muted:  "bg-[var(--color-border)]/50 text-[var(--color-text-muted)] border-[var(--color-border)]",
};

export default function Badge({
  children,
  color = "teal",
  dot = false,
}: {
  children: React.ReactNode;
  color?: Color;
  dot?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border tracking-wide ${COLORS[color]}`}
    >
      {dot && (
        <span
          className="inline-block w-1.5 h-1.5 rounded-full"
          style={{ background: "currentColor" }}
        />
      )}
      {children}
    </span>
  );
}
