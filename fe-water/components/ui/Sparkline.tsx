"use client";

// Sparkline — tiny inline SVG area chart for the facility table column

type Props = {
  data: number[];
  width?: number;
  height?: number;
  color?: string;
};

export function Sparkline({ data, width = 80, height = 28, color = "#3b82f6" }: Props) {
  if (data.length < 2) return <span className="text-[var(--color-text-muted)]">—</span>;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((v - min) / range) * (height - 4) - 2;
    return `${x},${y}`;
  });

  const polyline = pts.join(" ");
  const fill = [
    `0,${height}`,
    ...pts,
    `${width},${height}`,
  ].join(" ");

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden>
      <polygon points={fill} fill={color} fillOpacity={0.15} />
      <polyline points={polyline} fill="none" stroke={color} strokeWidth={1.5} strokeLinejoin="round" />
    </svg>
  );
}
