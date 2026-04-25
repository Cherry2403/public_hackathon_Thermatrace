"use client";

import { KPIBar } from "@/components/dashboard/KPIBar";
import { TempComparisonChart } from "@/components/dashboard/TempComparisonChart";
import { FacilityTable } from "@/components/dashboard/FacilityTable";
import { TopOffendersChart } from "@/components/dashboard/TopOffendersChart";
import { AlertFeed } from "@/components/dashboard/AlertFeed";
import { CorrelationPanel } from "@/components/dashboard/CorrelationPanel";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import {
  useDashboardData,
  kpiActiveHotspots,
  kpiFacilitiesOverThreshold,
  kpiWorstDelta,
} from "@/components/dashboard/useDashboardData";

export default function DashboardPage() {
  const { facilities, hotspots, alerts, loading } = useDashboardData();

  return (
    <ErrorBoundary label="Dashboard">
      <section className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-6 px-4 py-6 sm:px-5 sm:py-8">
        {/* Page header */}
        <header className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Analytics Dashboard</h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            Real-time thermal monitoring · Landsat 8 TIRS1 · Amsterdam waterways
          </p>
        </header>

        {/* KPI bar */}
        <KPIBar
          activeHotspots={kpiActiveHotspots(hotspots)}
          facilitiesOverThreshold={kpiFacilitiesOverThreshold(facilities)}
          worstDelta={kpiWorstDelta(facilities)}
          loading={loading}
        />

        {/* Row 1: temperature chart + top offenders */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <TempComparisonChart />
          <TopOffendersChart facilities={facilities} loading={loading} />
        </div>

        {/* Row 2: hotspot correlation + alert feed */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <CorrelationPanel facilities={facilities} hotspots={hotspots} loading={loading} />
          <AlertFeed alerts={alerts} loading={loading} />
        </div>

        {/* Full-width facility table */}
        <FacilityTable facilities={facilities} hotspots={hotspots} loading={loading} />
      </section>
    </ErrorBoundary>
  );
}
