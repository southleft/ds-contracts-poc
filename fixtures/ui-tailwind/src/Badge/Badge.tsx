import type { ReactNode } from "react";

export type BadgeTone = "neutral" | "info" | "success" | "warning" | "danger";
export type BadgeSize = "sm" | "md";

export interface BadgeProps {
  tone?: BadgeTone;
  size?: BadgeSize;
  children: ReactNode;
}

/* The dot before the words is as high as it is wide. */
const base =
  "inline-flex items-center [border-width:1px] [border-style:solid] rounded-(--radius-full) [font-family:var(--font-family-body)] [font-weight:var(--font-weight-medium)] [letter-spacing:var(--letter-spacing-wide)] uppercase " +
  "before:content-[''] before:[width:6px] before:aspect-[1] before:[margin-right:var(--space-1)] before:rounded-[50%] before:[background-color:currentColor]";

const sizes: Record<BadgeSize, string> = {
  sm: "[padding:0_var(--space-2)] [font-size:var(--font-size-xs)] [line-height:var(--line-height-tight)]",
  md: "[padding:var(--space-1)_var(--space-3)] [font-size:var(--font-size-sm)] [line-height:var(--line-height-normal)]",
};

const tones: Record<BadgeTone, string> = {
  neutral: "[background-color:var(--color-neutral-bg)] [border-color:var(--color-neutral-border)] [color:var(--color-neutral-fg)]",
  info: "[background-color:var(--color-info-bg)] [border-color:var(--color-info-border)] [color:var(--color-info-fg)]",
  success: "[background-color:var(--color-success-bg)] [border-color:var(--color-success-border)] [color:var(--color-success-fg)]",
  warning: "[background-color:var(--color-warning-bg)] [border-color:var(--color-warning-border)] [color:var(--color-warning-fg)]",
  danger: "[background-color:var(--color-danger-bg)] [border-color:var(--color-danger-border)] [color:var(--color-danger-fg)]",
};

export function Badge({ tone = "neutral", size = "md", children }: BadgeProps) {
  return <span className={`${base} ${tones[tone]} ${sizes[size]}`}>{children}</span>;
}
