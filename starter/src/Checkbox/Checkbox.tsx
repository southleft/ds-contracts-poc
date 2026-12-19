import styles from "./Checkbox.module.css";

export type CheckboxProps = {
  label: string;
  checked?: boolean;
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
};

export function Checkbox({ label, checked = false, disabled = false, onChange }: CheckboxProps) {
  return (
    <label className={`${styles.checkbox} ${checked ? styles.checked : ""} ${disabled ? styles.disabled : ""}`}>
      <input className={styles.input} type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange?.(event.target.checked)} />
      <span className={styles.box}>
        <svg className={styles.check} viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2.5 6.5 5 9l4.5-5.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className={styles.label}>{label}</span>
    </label>
  );
}
