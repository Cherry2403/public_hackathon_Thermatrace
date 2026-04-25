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
  "ThermaWatch pilot live · Aalsmeer · April 2026",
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

      {/* Satellite pass */}
      <div
        className="pointer-events-none absolute top-24 left-0 w-32 z-10"
        style={{ animation: "satellite-pass 35s linear infinite" }}
      >
        <div style={{ animation: "satellite-spin 35s linear infinite" }}>
          <Image
            src="/sat2.png"
            alt="Satellite"
            width={128}
            height={128}
            className="object-contain invert opacity-70"
            priority
          />
        </div>
      </div>

      <div className="flex flex-1 items-center max-w-7xl mx-auto w-full px-5 pt-6 pb-10 gap-12 lg:gap-20">
        {/* ── LEFT COLUMN ── */}
        <div className="flex-1 min-w-0">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          >
            <div className="mb-5 flex items-center gap-3 flex-wrap">
              <Badge color="red" dot>Climate Tech · Seed Stage</Badge>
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

            <div className="mt-8 flex flex-wrap gap-4">
              <a
                href="#dashboard"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg font-semibold text-[var(--color-navy)] bg-[var(--color-teal)] hover:brightness-110 transition-all shadow-[0_0_28px_rgba(0,212,170,0.35)] text-sm"
              >
                See the Platform
                <ArrowRight />
              </a>
              <a
                href="#invest"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg font-semibold text-[var(--color-text)] border border-[var(--color-border-strong)] hover:border-[var(--color-teal)] hover:text-[var(--color-teal)] transition-all text-sm"
              >
                Talk to Us
              </a>
            </div>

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

        {/* ── RIGHT COLUMN — Netherlands SVG Map ── */}
        <motion.div
          className="flex-shrink-0 w-full lg:w-[480px] xl:w-[540px]"
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
        >
          <NetherlandsMap />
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

/* ── Netherlands SVG Map ── */
function NetherlandsMap() {
  return (
    <div
      className="relative rounded-xl border border-[var(--color-border)] overflow-hidden"
      style={{ background: "#020810" }}
    >
      {/* LIVE badge */}
      <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--color-surface)]/90 backdrop-blur text-[10px] font-mono font-semibold text-[var(--color-teal)] border border-[var(--color-teal)]/20">
        <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-teal)] animate-pulse" />
        LIVE DATA
      </div>

      {/* Temperature legend */}
      <div className="absolute top-3 right-3 z-10 px-2.5 py-1.5 rounded-lg bg-[var(--color-surface)]/90 backdrop-blur text-[9px] text-[var(--color-text-muted)] font-mono border border-[var(--color-border)]">
        <div className="mb-1 font-semibold text-[var(--color-text-secondary)] tracking-wider">TEMP °C</div>
        <div className="flex items-center gap-1">
          <div style={{ width: 48, height: 6, borderRadius: 3, background: "linear-gradient(90deg,#0D3B5E,#378ADD,#FF6B35,#E63946)" }} />
        </div>
        <div className="flex justify-between mt-0.5 text-[8px]">
          <span>12</span><span>25+</span>
        </div>
      </div>

      <svg viewBox="0 0 420 380" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto">
        <defs>
          {/* Discharge heat gradient */}
          <radialGradient id="h-heat1" cx="50%" cy="50%" r="50%">
            <stop offset="0%"   stopColor="#E63946" stopOpacity="0.7" />
            <stop offset="40%"  stopColor="#FF6B35" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#FF6B35" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="h-heat2" cx="50%" cy="50%" r="50%">
            <stop offset="0%"   stopColor="#FF6B35" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#FF6B35" stopOpacity="0" />
          </radialGradient>
          {/* Amsterdam area glow */}
          <radialGradient id="h-ams" cx="50%" cy="50%" r="50%">
            <stop offset="0%"   stopColor="#378ADD" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#378ADD" stopOpacity="0" />
          </radialGradient>
          {/* North Sea */}
          <linearGradient id="h-sea" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%"   stopColor="#040C1A" />
            <stop offset="100%" stopColor="#061525" />
          </linearGradient>
          <filter id="h-glow">
            <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id="h-glow-lg">
            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {/* Background */}
        <rect width="420" height="380" fill="#030912" />

        {/* Faint lat/lon grid */}
        {[0,1,2,3,4,5,6].map(i => (
          <line key={`v${i}`} x1={i*70} y1="0" x2={i*70} y2="380"
            stroke="#0D2035" strokeWidth="0.5" />
        ))}
        {[0,1,2,3,4,5].map(i => (
          <line key={`h${i}`} x1="0" y1={i*76} x2="420" y2={i*76}
            stroke="#0D2035" strokeWidth="0.5" />
        ))}

        {/* North Sea */}
        <rect x="0" y="0" width="85" height="380" fill="url(#h-sea)" />
        <rect x="85" y="0" width="40" height="160" fill="url(#h-sea)" opacity="0.5" />

        {/* Netherlands outline (simplified) */}
        <path
          d="M 85,268 C 88,252 86,238 88,222 C 86,205 80,192 88,178 C 92,162 98,148 105,132
             C 108,116 108,98 112,80 C 116,64 126,52 142,46 C 158,36 174,34 194,36
             C 218,34 248,30 272,34 C 298,34 322,38 342,48 C 358,58 368,74 370,94
             C 374,118 372,142 370,166 C 370,194 366,218 356,242 C 344,264 326,280 304,290
             C 282,300 258,304 238,306 C 218,308 198,306 178,300 C 158,292 134,282 108,274 Z"
          fill="#0B1829"
          stroke="#1A3050"
          strokeWidth="1.2"
        />

        {/* IJsselmeer (large inland lake) */}
        <path
          d="M 162,138 C 152,120 148,100 155,82 C 162,66 178,60 196,60
             C 216,60 232,72 236,92 C 240,112 230,134 216,146 C 202,158 180,158 166,148 Z"
          fill="#061A2E"
          stroke="#0D3B5E"
          strokeWidth="1"
        />

        {/* Amsterdam area glow */}
        <ellipse cx="148" cy="148" rx="55" ry="42" fill="url(#h-ams)" />

        {/* Nieuwemeer lake (Aalsmeer area) */}
        <ellipse cx="138" cy="168" rx="14" ry="8" fill="#081E34" stroke="#0D3B5E" strokeWidth="1" />

        {/* Thermal discharge heat gradient from data centre */}
        <ellipse cx="138" cy="168" rx="52" ry="38" fill="url(#h-heat1)"
          style={{ animation: "sc-th1 5s ease-in-out infinite both", transformOrigin: "138px 168px" }}
        />

        {/* Data centre building */}
        <rect x="152" y="158" width="18" height="12" rx="1.5"
          fill="#0E2040" stroke="#378ADD" strokeWidth="1.2" />
        <rect x="155" y="161" width="4" height="3" fill="#1A4A7A" opacity="0.8">
          <animate attributeName="fill" values="#1A4A7A;#2A6AAA;#1A4A7A" dur="2.4s" repeatCount="indefinite" />
        </rect>
        <rect x="161" y="161" width="4" height="3" fill="#1A4A7A" opacity="0.8">
          <animate attributeName="fill" values="#1A4A7A;#2A6AAA;#1A4A7A" dur="2.9s" repeatCount="indefinite" begin="0.6s" />
        </rect>

        {/* Discharge pipe from DC to lake */}
        <line x1="152" y1="165" x2="143" y2="168" stroke="#FF6B35" strokeWidth="2.5" strokeLinecap="round" filter="url(#h-glow)" />

        {/* Primary hotspot sonar rings */}
        <circle cx="138" cy="168" fill="none" stroke="#E63946" strokeWidth="1.5" filter="url(#h-glow)">
          <animate attributeName="r" values="6;30" dur="2.4s" repeatCount="indefinite" calcMode="ease-out" />
          <animate attributeName="stroke-opacity" values="0.9;0" dur="2.4s" repeatCount="indefinite" calcMode="ease-out" />
        </circle>
        <circle cx="138" cy="168" fill="none" stroke="#E63946" strokeWidth="1">
          <animate attributeName="r" values="6;30" dur="2.4s" repeatCount="indefinite" calcMode="ease-out" begin="1.2s" />
          <animate attributeName="stroke-opacity" values="0.6;0" dur="2.4s" repeatCount="indefinite" calcMode="ease-out" begin="1.2s" />
        </circle>
        <circle cx="138" cy="168" fill="#E63946" filter="url(#h-glow)">
          <animate attributeName="r" values="4;7;4" dur="2.4s" repeatCount="indefinite" calcMode="ease-in-out" />
          <animate attributeName="fill-opacity" values="1;0.5;1" dur="2.4s" repeatCount="indefinite" />
        </circle>

        {/* Secondary hotspot (Rotterdam area) */}
        <ellipse cx="112" cy="220" rx="24" ry="16" fill="url(#h-heat2)"
          style={{ animation: "sc-th2 4.5s ease-in-out infinite both", transformOrigin: "112px 220px" }} />
        <circle cx="112" cy="220" fill="none" stroke="#FF6B35" strokeWidth="1.2">
          <animate attributeName="r" values="5;22" dur="3s" repeatCount="indefinite" calcMode="ease-out" begin="0.8s" />
          <animate attributeName="stroke-opacity" values="0.7;0" dur="3s" repeatCount="indefinite" calcMode="ease-out" begin="0.8s" />
        </circle>
        <circle cx="112" cy="220" r="4" fill="#FF6B35" filter="url(#h-glow)">
          <animate attributeName="fill-opacity" values="0.9;0.4;0.9" dur="3s" repeatCount="indefinite" />
        </circle>

        {/* Sensor nodes (teal blinking dots) */}
        {[
          [125, 162], [132, 172], [142, 175], [136, 162], [129, 178],
        ].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r="3" strokeWidth="0.8" stroke="#00D4AA" strokeOpacity="0.6">
            <animate attributeName="fill"
              values="#00D4AA;#FF6B35;#00D4AA"
              dur={`${2.5 + i * 0.3}s`} repeatCount="indefinite" begin={`${i * 0.5}s`} />
          </circle>
        ))}

        {/* Amsterdam label */}
        <circle cx="148" cy="144" r="3" fill="#378ADD" filter="url(#h-glow)" />
        <text x="153" y="143" fontSize="8" fill="#CBD5E1" fontFamily="monospace">Amsterdam</text>

        {/* Rotterdam label */}
        <circle cx="110" cy="218" r="2.5" fill="#378ADD" filter="url(#h-glow)" />
        <text x="115" y="217" fontSize="7" fill="#CBD5E1" fontFamily="monospace">Rotterdam</text>

        {/* Aalsmeer label */}
        <text x="106" y="172" fontSize="7" fill="#00D4AA" fontFamily="monospace">Aalsmeer ↗</text>

        {/* "DC-01" label on data centre */}
        <text x="150" y="157" fontSize="6.5" fill="#378ADD" fontFamily="monospace">DC-01</text>

        {/* Satellite indicator at top */}
        <g opacity="0.7">
          <rect x="310" y="28" width="22" height="8" rx="1" fill="#2A3A5A" stroke="#378ADD" strokeWidth="0.8" />
          <rect x="294" y="30" width="14" height="4" rx="0.8" fill="#1A3A6A" stroke="#378ADD" strokeWidth="0.6" />
          <rect x="334" y="30" width="14" height="4" rx="0.8" fill="#1A3A6A" stroke="#378ADD" strokeWidth="0.6" />
          <line x1="321" y1="36" x2="321" y2="42" stroke="#00D4AA" strokeWidth="0.8" />
          <text x="296" y="26" fontSize="6.5" fill="#378ADD" fontFamily="monospace">LANDSAT-8</text>
          {/* Scan line */}
          <line x1="321" y1="42" x2="148" y2="144" stroke="#00D4AA" strokeWidth="0.6" strokeDasharray="4 4" strokeOpacity="0.4">
            <animate attributeName="stroke-opacity" values="0.15;0.5;0.15" dur="3s" repeatCount="indefinite" />
          </line>
        </g>

        {/* Temperature readout overlay */}
        <rect x="4" y="340" width="130" height="34" rx="4" fill="#0B1829" strokeWidth="0.8" stroke="#1A3050" />
        <text x="10" y="354" fontSize="7" fill="#64748B" fontFamily="monospace">OUTLET TEMP</text>
        <text x="10" y="368" fontSize="13" fontWeight="bold" fill="#E63946" fontFamily="monospace">21.4 °C</text>
        <text x="65" y="354" fontSize="7" fill="#64748B" fontFamily="monospace">BACKGROUND</text>
        <text x="65" y="368" fontSize="11" fill="#00D4AA" fontFamily="monospace">14.4 °C</text>

        {/* Delta badge */}
        <rect x="148" y="340" width="68" height="34" rx="4" fill="#200808" stroke="#E63946" strokeWidth="0.8" />
        <text x="154" y="354" fontSize="7" fill="#64748B" fontFamily="monospace">DELTA</text>
        <text x="154" y="368" fontSize="13" fontWeight="bold" fill="#E63946" fontFamily="monospace">+7.0 °C</text>
      </svg>
    </div>
  );
}

function ArrowRight() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
      <path fillRule="evenodd" d="M1 8a.5.5 0 01.5-.5h11.793l-3.147-3.146a.5.5 0 01.708-.708l4 4a.5.5 0 010 .708l-4 4a.5.5 0 01-.708-.708L13.293 8.5H1.5A.5.5 0 011 8z"/>
    </svg>
  );
}
