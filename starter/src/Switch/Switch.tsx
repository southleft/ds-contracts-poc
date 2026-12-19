import styles from "./Switch.module.css";

export type SwitchProps = {
  /** Its accessible name: the words beside it belong to what it stands in. */
  "aria-label"?: string;
  checked?: boolean;
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
};

export function Switch({ "aria-label": ariaLabel, checked = false, disabled = false, onChange }: SwitchProps) {
  return (
    <button type="button" role="switch" aria-label={ariaLabel} aria-checked={checked} disabled={disabled} className={`${styles.track} ${checked ? styles.on : ""}`} onClick={() => onChange?.(!checked)}>
      <span className={styles.knob} />
    </button>
  );
}
