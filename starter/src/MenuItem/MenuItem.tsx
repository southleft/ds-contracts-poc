import styles from "./MenuItem.module.css";

export type MenuItemProps = {
  label: string;
  shortcut?: string;
  tone?: "neutral" | "danger";
  onSelect?: () => void;
};

export function MenuItem({ label, shortcut, tone = "neutral", onSelect }: MenuItemProps) {
  return (
    <button type="button" className={`${styles.item} ${styles[tone]}`} onClick={onSelect}>
      <span className={styles.label}>{label}</span>
      {shortcut ? <span className={styles.shortcut}>{shortcut}</span> : null}
    </button>
  );
}
