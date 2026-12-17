import { forwardRef } from "react";
import styles from "./Toast.module.css";

export type ToastProps = {
  tone?: "neutral" | "success" | "danger";
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  onClose?: () => void;
};

export const Toast = forwardRef<HTMLDivElement, ToastProps>(function Toast(
  { tone = "neutral", title, description, actionLabel, onAction, onClose },
  ref,
) {
  return (
    <div ref={ref} role="status" className={`${styles.toast} ${styles[tone]}`}>
      <div className={styles.content}>
        <p className={styles.title}>{title}</p>
        {description ? <p className={styles.description}>{description}</p> : null}
      </div>
      {actionLabel ? (
        <button type="button" className={styles.action} onClick={onAction}>
          {actionLabel}
        </button>
      ) : null}
      <button type="button" className={styles.close} aria-label="Close" onClick={onClose}>
        ×
      </button>
    </div>
  );
});
