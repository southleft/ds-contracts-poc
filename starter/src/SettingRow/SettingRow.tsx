import { Switch } from "../Switch/Switch";
import styles from "./SettingRow.module.css";

export type SettingRowProps = {
  title: string;
  description: string;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
};

export function SettingRow({ title, description, checked = false, onChange }: SettingRowProps) {
  return (
    <div className={styles.row}>
      <div className={styles.words}>
        <span className={styles.title}>{title}</span>
        <span className={styles.description}>{description}</span>
      </div>
      <Switch aria-label={title} checked={checked} onChange={onChange} />
    </div>
  );
}
