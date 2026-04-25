"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAlertCount } from "@/components/ui/AlertCountContext";

const LINKS = [
  { href: "/", label: "Map" },
  { href: "/dashboard", label: "Dashboard" },
];

export function NavBar() {
  const pathname = usePathname();
  const { ongoingCount } = useAlertCount();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-border-subtle)] bg-[var(--color-base)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-8 px-5">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
          <span
            aria-hidden
            className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--color-status-critical)] shadow-[0_0_12px_rgba(239,68,68,0.7)]"
          />
          <span>HeatWatch</span>
          <span className="hidden text-xs font-normal text-[var(--color-text-muted)] sm:inline">
            Thermal Anomaly Monitor
          </span>
        </Link>

        <nav className="flex items-center gap-1 text-sm">
          {LINKS.map((link) => {
            const active =
              link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            const showBadge = link.href === "/dashboard" && ongoingCount > 0;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={[
                  "relative rounded-md px-3 py-1.5 transition-colors",
                  active
                    ? "bg-[var(--color-surface-elevated)] text-[var(--color-text-primary)]"
                    : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]",
                ].join(" ")}
              >
                {link.label}
                {/* Alert count badge — shown on Dashboard link when there are ongoing alerts */}
                {showBadge && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-[var(--color-status-critical)] px-1 text-[9px] font-bold leading-none text-white shadow-md">
                    {ongoingCount > 9 ? "9+" : ongoingCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto hidden items-center gap-3 text-xs text-[var(--color-text-muted)] md:flex">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--color-status-normal)]" />
            Landsat 8 · Band 10 (TIRS1)
          </span>
        </div>
      </div>
    </header>
  );
}
