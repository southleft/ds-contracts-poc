import type { ReactNode } from "react";
import styles from "./Alert.module.css";

export type AlertProps = {
  tone?: "info" | "success" | "warning" | "danger";
  title: string;
  /** The body text under the title. */
  children?: ReactNode;
  dismissible?: boolean;
  onDismiss?: () => void;
};

export function Alert({ tone = "info", title, children, dismissible = false, onDismiss }: AlertProps) {
  return (
    <div role="alert" className={`${styles.alert} ${styles[tone]}`}>
      <svg className={styles.icon} viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="6.25" />
        <path d="M8 7.25v3.5M8 5.25v.5" />
      </svg>
      <div className={styles.content}>
        <p className={styles.title}>
          {title} <span className={styles.when}>now</span>
        </p>
        {children ? <div className={styles.description}>{children}</div> : null}
        {dismissible ? (
          <p className={styles.hint}>
            Press <kbd>Esc</kbd> to dismiss.
          </p>
        ) : null}
      </div>
      {dismissible ? (
        <button type="button" className={styles.dismiss} aria-label="Dismiss" onClick={onDismiss}>
          ×
        </button>
      ) : null}
    </div>
  );
}
