"use client";

import dynamic from "next/dynamic";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";

const MapContainer = dynamic(
  () => import("./MapContainer").then((m) => m.MapContainer),
  {
    ssr: false,
    loading: () => <MapSkeleton />,
  },
);

export function MapPage() {
  return (
    <div className="relative flex flex-1 overflow-hidden">
      <ErrorBoundary label="Map">
        <MapContainer />
      </ErrorBoundary>
    </div>
  );
}

function MapSkeleton() {
  return (
    <div className="flex flex-1 items-center justify-center bg-[var(--color-base)] text-sm text-[var(--color-text-muted)]">
      <div className="flex items-center gap-3">
        <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[var(--color-accent)]" />
        Loading thermal map…
      </div>
    </div>
  );
}
