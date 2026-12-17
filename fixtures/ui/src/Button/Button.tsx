import type { MouseEventHandler, ReactNode } from "react";
import styles from "./Button.module.css";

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

export function Button({
  variant = "primary",
  size = "md",
  disabled = false,
  fullWidth = false,
  "aria-label": ariaLabel,
  children,
  onClick,
}: ButtonProps) {
  const className = [styles.button, styles[variant], styles[size], fullWidth ? styles.fullWidth : ""]
    .filter(Boolean)
    .join(" ");
  return (
    <button type="button" className={className} disabled={disabled} aria-label={ariaLabel} onClick={onClick}>
      <span className={styles.label}>{children}</span>
    </button>
  );
}
