import type { ReactNode } from "react";
import styles from "./Badge.module.css";

export type BadgeTone = "neutral" | "info" | "success" | "warning" | "danger";
export type BadgeSize = "sm" | "md";

export interface BadgeProps {
  tone?: BadgeTone;
  size?: BadgeSize;
  children: ReactNode;
}

const sizeClass: Record<BadgeSize, string> = { sm: styles.sm, md: styles.md };

export function Badge({ tone = "neutral", size = "md", children }: BadgeProps) {
  return <span className={`${styles.badge} ${styles[tone]} ${sizeClass[size]}`}>{children}</span>;
}
