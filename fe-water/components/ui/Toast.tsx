"use client";

// Toast.tsx — alert toast notification system.
//
// Architecture:
//   ToastContext  → shared state (queue of toasts + dispatcher)
//   ToastProvider → wraps the app; manages auto-dismiss timers
//   useToast      → hook for any component to fire a toast
//   ToastStack    → renders the visible toast stack (top-right corner)
//
// Usage:
//   const { toast } = useToast();
//   toast({ severity: "critical", title: "Tata Steel", message: "Δ 7.3°C above baseline" });

import React, {
  createContext,
  useCallback,
  useContext,
  useReducer,
  useEffect,
  useRef,
} from "react";
import type { Severity } from "@/lib/types";

// ── Types ──────────────────────────────────────────────────────────────────

export type ToastItem = {
  id: string;
  severity: Severity;
  title: string;
  message: string;
  /** ms before auto-dismiss; default 6000 (critical), 4000 (warning) */
  duration?: number;
};

type State = { toasts: ToastItem[] };
type Action =
  | { type: "ADD"; payload: ToastItem }
  | { type: "REMOVE"; id: string };

// ── Reducer ────────────────────────────────────────────────────────────────

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "ADD":
      // Avoid duplicate toasts for the same facility
      if (state.toasts.some((t) => t.id === action.payload.id)) return state;
      return { toasts: [...state.toasts, action.payload] };
    case "REMOVE":
      return { toasts: state.toasts.filter((t) => t.id !== action.id) };
    default:
      return state;
  }
}

// ── Context ────────────────────────────────────────────────────────────────

type ToastContextValue = {
  toasts: ToastItem[];
  toast: (item: Omit<ToastItem, "id"> & { id?: string }) => void;
  dismiss: (id: string) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

// ── Provider ───────────────────────────────────────────────────────────────

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { toasts: [] });
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    dispatch({ type: "REMOVE", id });
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
  }, []);

  const toast = useCallback(
    (item: Omit<ToastItem, "id"> & { id?: string }) => {
      const id = item.id ?? `toast-${Date.now()}-${Math.random()}`;
      const duration = item.duration ?? (item.severity === "critical" ? 7000 : 4500);

      dispatch({ type: "ADD", payload: { ...item, id } });

      // Auto-dismiss after duration
      const timer = setTimeout(() => dismiss(id), duration);
      timers.current.set(id, timer);
    },
    [dismiss]
  );

  // Cleanup on unmount
  useEffect(() => {
    const current = timers.current;
    return () => { current.forEach((t) => clearTimeout(t)); };
  }, []);

  return (
    <ToastContext.Provider value={{ toasts: state.toasts, toast, dismiss }}>
      {children}
      <ToastStack />
    </ToastContext.Provider>
  );
}

// ── Hook ───────────────────────────────────────────────────────────────────

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

// ── Alert Count Hook (for NavBar badge) ───────────────────────────────────

/** Returns the number of currently visible toasts with severity = "critical". */
export function useCriticalToastCount(): number {
  const { toasts } = useToast();
  return toasts.filter((t) => t.severity === "critical").length;
}

// ── Styles ─────────────────────────────────────────────────────────────────

const SEVERITY_STYLES: Record<Severity, { bar: string; icon: string; label: string }> = {
  critical: {
    bar: "border-l-[var(--color-status-critical)] bg-[#1a0a0a]",
    icon: "🔴",
    label: "CRITICAL",
  },
  warning: {
    bar: "border-l-[var(--color-status-warning)] bg-[#1a1200]",
    icon: "🟠",
    label: "WARNING",
  },
};

// ── ToastStack (renders the visible toasts) ────────────────────────────────

function ToastStack() {
  const { toasts, dismiss } = useToast();
  if (toasts.length === 0) return null;

  return (
    // Fixed stack: top-right on desktop, bottom-center on mobile
    <div
      className="pointer-events-none fixed inset-x-4 bottom-4 z-[9999] flex flex-col-reverse items-center gap-2 sm:inset-x-auto sm:bottom-auto sm:right-4 sm:top-20 sm:w-[340px] sm:items-end"
      aria-live="assertive"
      aria-atomic="false"
    >
      {toasts.map((t) => (
        <ToastCard key={t.id} item={t} onDismiss={() => dismiss(t.id)} />
      ))}
    </div>
  );
}

// ── Individual toast card ──────────────────────────────────────────────────

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: () => void }) {
  const s = SEVERITY_STYLES[item.severity];

  return (
    <div
      role="alert"
      className={[
        "pointer-events-auto w-full max-w-[340px] rounded-lg border border-[var(--color-border-subtle)]",
        "border-l-4 p-3 shadow-2xl backdrop-blur-md toast-enter",
        s.bar,
      ].join(" ")}
    >
      <div className="flex items-start gap-2">
        {/* Icon + label */}
        <span className="mt-0.5 text-sm leading-none">{s.icon}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[10px] font-bold tracking-widest opacity-60">{s.label}</span>
          </div>
          <p className="mt-0.5 text-[13px] font-semibold leading-snug text-[var(--color-text-primary)] truncate">
            {item.title}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--color-text-muted)] line-clamp-2">
            {item.message}
          </p>
        </div>
        {/* Dismiss button */}
        <button
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="flex-none rounded p-0.5 text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]"
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth={2}>
            <path d="M2 2l10 10M12 2L2 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}
