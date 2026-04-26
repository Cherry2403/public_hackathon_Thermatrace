"use client";
import { useEffect, useState } from "react";

const LINKS = [
  { href: "#problem", label: "Problem" },
  { href: "#solution", label: "Solution" },
  { href: "#dashboard", label: "Demo" },
  { href: "#pilot", label: "Pilot" },
  { href: "#invest", label: "Invest" },
];

export default function NavBar() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 48);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${solid
        ? "bg-[var(--color-navy)]/95 backdrop-blur-md border-b border-[var(--color-border)] shadow-xl"
        : "bg-transparent"
        }`}
    >
      <div className="max-w-7xl mx-auto px-5 h-16 flex items-center gap-8">
        {/* Brand */}
        <a href="#" className="flex items-center gap-2.5 font-bold text-base tracking-tight shrink-0">
          <span
            className="w-2.5 h-2.5 rounded-full bg-[var(--color-red)]"
            style={{ animation: "brand-pulse 2s ease-in-out infinite" }}
          />
          <span className="font-mono">ThermaTrace</span>
        </a>

        {/* Desktop links */}
        <nav className="hidden md:flex items-center gap-1 text-sm ml-4">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="px-3 py-1.5 rounded-md text-[var(--color-text-secondary)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface)] transition-colors"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <span className="hidden lg:flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            Pilot active · Aalsmeer
          </span>
          <button
            onClick={() => document.getElementById('invest')?.scrollIntoView({ behavior: 'smooth' })}
            className="inline-flex items-center gap-2 font-semibold px-4 py-2 text-sm rounded-lg bg-[var(--color-teal)] text-[var(--color-navy)] hover:brightness-110 transition-all shadow-[0_0_20px_rgba(0,212,170,0.3)]"
          >
            Check a Demo
          </button>

          {/* Mobile hamburger */}
          <button
            className="md:hidden p-2 rounded-md text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
              {open ? (
                <path fillRule="evenodd" clipRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" />
              ) : (
                <path fillRule="evenodd" clipRule="evenodd"
                  d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden border-t border-[var(--color-border)] bg-[var(--color-navy)]/98 backdrop-blur-md px-5 py-4 space-y-1">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="block px-3 py-2 rounded-md text-[var(--color-text-secondary)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface)] text-sm transition-colors"
            >
              {l.label}
            </a>
          ))}
          <div className="pt-2 border-t border-[var(--color-border)]">
            <button
              onClick={() => document.getElementById('invest')?.scrollIntoView({ behavior: 'smooth' })}
              className="block text-center font-semibold px-4 py-2 text-sm rounded-lg bg-[var(--color-teal)] text-[var(--color-navy)] hover:brightness-110 transition-all"
            >
              Check our Demo
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
