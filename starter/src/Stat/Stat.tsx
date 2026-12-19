import styles from "./Stat.module.css";

export type StatProps = {
  label: string;
  value: string;
  change: string;
  trend?: "up" | "down" | "flat";
};

const ARROWS = { up: "M4 12 12 4M6 4h6v6", down: "M4 4l8 8M12 6v6H6", flat: "M3 8h10M9 4l4 4-4 4" };

export function Stat({ label, value, change, trend = "up" }: StatProps) {
  return (
    <div className={`${styles.stat} ${styles[trend]}`}>
      <span className={styles.label}>{label}</span>
      <span className={styles.value}>{value}</span>
      <span className={styles.change}>
        <svg className={styles.arrow} viewBox="0 0 16 16" aria-hidden="true">
          <path d={ARROWS[trend]} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className={styles.words}>{change}</span>
      </span>
    </div>
  );
}
