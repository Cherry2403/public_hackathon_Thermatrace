export default function Footer() {
  return (
    <footer
      id="contact"
      className="border-t border-[var(--color-border)] bg-[var(--color-navy)] py-16 px-5"
    >
      <div className="max-w-7xl mx-auto flex flex-col items-center gap-4 text-center">
        <span className="font-mono font-bold text-white text-lg tracking-tight">ThermaTrace</span>
        <p className="text-[var(--color-text-secondary)] text-sm">
          Questions, partnerships, or press enquiries — reach us at
        </p>
        <a
          href="mailto:dieppn05@gmail.com"
          className="font-mono text-[var(--color-teal)] hover:brightness-125 transition-all text-sm"
        >
          dieppn05@gmail.com
        </a>
        <p className="text-[var(--color-text-muted)] text-xs mt-4">
          © 2026 ThermaTrace. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
