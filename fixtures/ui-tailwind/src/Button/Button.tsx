import type { MouseEventHandler, ReactNode } from "react";

export type ButtonProps = {
  /** Visual weight. */
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  fullWidth?: boolean;
  /** Accessible name, for when the visible label is not enough. */
  "aria-label"?: string;
  children: ReactNode;
  onClick?: MouseEventHandler<HTMLButtonElement>;
};

/* What sticks out of the button is cut off. Its focus ring is not: an outline is no part of what is in the box. */
const base =
  "overflow-hidden items-center justify-center gap-(--space-2) min-w-[72px] [border-width:1px] rounded-(--radius-md) [font-family:var(--font-family-body)] [font-weight:var(--font-weight-medium)] cursor-pointer [transition:background-color_120ms_ease] " +
  "focus-visible:[outline:2px_solid_var(--color-focus-ring)] focus-visible:[outline-offset:2px] " +
  "disabled:[background-color:var(--color-action-disabled-bg)] disabled:[border-color:transparent] disabled:[color:var(--color-action-disabled-fg)] disabled:cursor-not-allowed";

const sizes = {
  sm: "[padding:var(--space-1)_var(--space-3)] [font-size:var(--font-size-sm)] [line-height:var(--line-height-tight)]",
  md: "[padding:var(--space-2)_var(--space-4)] [font-size:var(--font-size-sm)] [line-height:var(--line-height-normal)]",
  lg: "[padding:var(--space-3)_var(--space-5)] [font-size:var(--font-size-md)] [line-height:var(--line-height-relaxed)]",
};

const variants = {
  /* A sheen over the primary button's color, from the top left. */
  primary:
    "[border-style:solid] [border-color:transparent] bg-[linear-gradient(160deg,rgba(255,255,255,0.16),rgba(255,255,255,0))] [background-color:var(--color-action-primary-bg)] [color:var(--color-action-primary-fg)] " +
    "hover:[background-color:var(--color-action-primary-bg-hover)] active:[background-color:var(--color-action-primary-bg-active)]",
  secondary:
    "[border-style:solid] [border-color:var(--color-action-secondary-border)] [background-color:var(--color-action-secondary-bg)] [color:var(--color-action-secondary-fg)] " +
    "hover:[background-color:var(--color-action-secondary-bg-hover)] active:[background-color:var(--color-action-secondary-bg-active)]",
  /* A ghost button has a dashed line around it. */
  ghost:
    "[border-style:dashed] [border-color:var(--color-action-secondary-border)] [background-color:transparent] [color:var(--color-action-ghost-fg)] " +
    "hover:[background-color:var(--color-action-ghost-bg-hover)] active:[background-color:var(--color-action-ghost-bg-active)]",
};

export function Button({
  variant = "primary",
  size = "md",
  disabled = false,
  fullWidth = false,
  "aria-label": ariaLabel,
  children,
  onClick,
}: ButtonProps) {
  const className = [fullWidth ? "flex w-full" : "inline-flex", base, variants[variant], sizes[size]].join(" ");
  return (
    <button type="button" className={className} disabled={disabled} aria-label={ariaLabel} onClick={onClick}>
      <span>{children}</span>
    </button>
  );
}
