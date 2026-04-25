"use client";

// ErrorBoundary.tsx — React error boundary.
//
// Catches render-time JavaScript errors anywhere in the child component tree.
// Displays a friendly dark-mode fallback instead of a blank white crash screen.
//
// Usage:
//   <ErrorBoundary label="Map">
//     <MapContainer />
//   </ErrorBoundary>
//
// Note: Must be a class component — React error boundaries require lifecycle
// methods (componentDidCatch / getDerivedStateFromError) that are not available
// in function components.

import React from "react";

type Props = {
  children: React.ReactNode;
  /** Short label shown in the error card, e.g. "Map" or "Dashboard" */
  label?: string;
};

type State = {
  hasError: boolean;
  message: string;
};

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // In production, forward to an error-reporting service here
    console.error("[ErrorBoundary]", error, info.componentStack);
  }

  handleRetry = () => {
    this.setState({ hasError: false, message: "" });
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    const label = this.props.label ?? "Component";

    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
        {/* Error icon */}
        <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[var(--color-status-critical)]/30 bg-[var(--color-status-critical)]/10">
          <svg
            className="h-7 w-7 text-[var(--color-status-critical)]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
            />
          </svg>
        </div>

        {/* Message */}
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
            {label} failed to load
          </h2>
          <p className="max-w-xs text-xs text-[var(--color-text-muted)]">
            {this.state.message || "An unexpected error occurred."}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <button
            onClick={this.handleRetry}
            className="rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-4 py-1.5 text-xs font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-elevated)]"
          >
            Try again
          </button>
          <button
            onClick={() => window.location.reload()}
            className="rounded-md border border-[var(--color-border-subtle)] px-4 py-1.5 text-xs text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]"
          >
            Reload page
          </button>
        </div>
      </div>
    );
  }
}
