import { useId } from "react";
import styles from "./TextField.module.css";

export type TextFieldProps = {
  label: string;
  hint?: string;
  tone?: "neutral" | "danger";
  disabled?: boolean;
  type?: string;
};

export function TextField({ label, hint, tone = "neutral", disabled = false, type = "text" }: TextFieldProps) {
  const id = useId();
  return (
    <div className={`${styles.field} ${styles[tone]}`}>
      <label className={styles.label} htmlFor={id}>{label}</label>
      <input className={styles.input} id={id} type={type} disabled={disabled} aria-invalid={tone === "danger"} aria-describedby={hint ? `${id}-hint` : undefined} />
      {hint ? <span className={styles.hint} id={`${id}-hint`}>{hint}</span> : null}
    </div>
  );
}
