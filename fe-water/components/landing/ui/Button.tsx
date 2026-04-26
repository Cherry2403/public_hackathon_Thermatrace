"use client";
import { type ButtonHTMLAttributes, forwardRef } from "react";

type Variant = "primary" | "outline" | "ghost";
type Size    = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const BASE =
  "inline-flex items-center justify-center gap-2 font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-teal)] rounded-lg cursor-pointer";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-[var(--color-teal)] text-[var(--color-navy)] hover:brightness-110 active:brightness-95 shadow-[0_0_20px_rgba(0,212,170,0.3)]",
  outline:
    "border border-[var(--color-border-strong)] text-[var(--color-text)] hover:border-[var(--color-teal)] hover:text-[var(--color-teal)] bg-transparent",
  ghost:
    "text-[var(--color-text-secondary)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface)] bg-transparent",
};

const SIZES: Record<Size, string> = {
  sm: "px-4 py-2 text-sm",
  md: "px-5 py-2.5 text-sm",
  lg: "px-7 py-3.5 text-base",
};

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", className = "", children, ...rest }, ref) => (
    <button
      ref={ref}
      className={`${BASE} ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
);
Button.displayName = "Button";
export default Button;
