"use client";
import { motion } from "framer-motion";
import Image from "next/image";
import Badge from "./ui/Badge";

/* Ticker items */
const TICKER = [
  "432 active data centres in the Netherlands",
  "+4.7 °C peak thermal discharge · Nieuwemeer pilot",
  "EU Water Framework Directive · Articles 4–6 compliance",
  "Zero real-time monitoring tools exist today",
  "€1.2B estimated regulatory exposure · 2026–2030",
  "ThermaTrace pilot live · Aalsmeer · April 2026",
];
const TICKER_STR = [...TICKER, ...TICKER].join("   ·   ");

export default function Hero() {
  return (
    <section
      id="hero"
      className="relative min-h-screen flex flex-col overflow-hidden"
      style={{ background: "radial-gradient(ellipse at 60% 40%, #0D2040 0%, var(--color-navy) 65%)" }}
    >
      {/* Faint grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            "linear-gradient(var(--color-teal) 1px,transparent 1px),linear-gradient(90deg,var(--color-teal) 1px,transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      {/* Satellite pass removed as requested */}

      <div className="flex flex-1 items-center max-w-7xl mx-auto w-full px-5 pt-6 pb-10 gap-12 lg:gap-20">
        {/* ── LEFT COLUMN ── */}
        <div className="flex-1 min-w-0">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          >
            <div className="mb-5 flex items-center gap-3 flex-wrap">
              <Badge color="red" dot>ThermaTrace · Seed Stage</Badge>
              <Badge color="teal" dot>Pilot Active</Badge>
            </div>

            <h1 className="font-mono font-bold leading-[1.1] tracking-tight"
              style={{ fontSize: "clamp(2.2rem,5vw,3.8rem)" }}>
              The Water Temperature<br />
              Crisis Is Invisible.
              <span className="block text-[var(--color-teal)]">Until Now.</span>
            </h1>

            <p className="mt-5 text-[var(--color-text-secondary)] leading-relaxed"
              style={{ fontSize: "clamp(1rem,2vw,1.15rem)", maxWidth: 480 }}>
              Real-time thermal pollution monitoring for the data centre age.
              We surface what satellites see and sensors measure — before it
              becomes an ecological incident or a regulatory crisis.
            </p>



            {/* Live status strip */}
            <div className="mt-10 flex flex-wrap gap-6 text-xs text-[var(--color-text-muted)]">
              {[
                { dot: "bg-green-400", label: "6 sensors live · Nieuwemeer" },
                { dot: "bg-[var(--color-orange)]", label: "3 hotspots detected" },
                { dot: "bg-[var(--color-blue)]", label: "Landsat 8 overpass today" },
              ].map((s) => (
                <span key={s.label} className="flex items-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${s.dot} animate-pulse`} />
                  {s.label}
                </span>
              ))}
            </div>
          </motion.div>
        </div>

        {/* ── RIGHT COLUMN — Application Demo ── */}
        <motion.div
          className="flex-shrink-0 w-full lg:w-[480px] xl:w-[540px]"
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
        >
          <ApplicationDemo />
        </motion.div>
      </div>

      {/* ── TICKER STRIP ── */}
      <div className="border-t border-[var(--color-border)] bg-[var(--color-surface)]/40 backdrop-blur-sm py-2.5 overflow-hidden">
        <div
          className="whitespace-nowrap font-mono text-[11px] text-[var(--color-text-muted)] tracking-wide"
          style={{ animation: "ticker-scroll 38s linear infinite" }}
        >
          {TICKER_STR}&nbsp;&nbsp;&nbsp;·&nbsp;&nbsp;&nbsp;{TICKER_STR}
        </div>
      </div>
    </section>
  );
}

/* ── Application Demo Image ── */
function ApplicationDemo() {
  return (
    <div
      className="relative rounded-xl border border-[var(--color-border)] overflow-hidden shadow-2xl"
      style={{ background: "#020810" }}
    >
      {/* LIVE badge */}
      <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--color-surface)]/90 backdrop-blur text-[10px] font-mono font-semibold text-[var(--color-teal)] border border-[var(--color-teal)]/20">
        <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-teal)] animate-pulse" />
        LIVE DASHBOARD
      </div>
      <Image
        src="/appplication_demo.png"
        alt="ThermaTrace Dashboard"
        width={540}
        height={540}
        priority
        className="w-full h-auto"
      />
    </div>
  );
}

function ArrowRight() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
      <path fillRule="evenodd" d="M1 8a.5.5 0 01.5-.5h11.793l-3.147-3.146a.5.5 0 01.708-.708l4 4a.5.5 0 010 .708l-4 4a.5.5 0 01-.708-.708L13.293 8.5H1.5A.5.5 0 011 8z" />
    </svg>
  );
}

