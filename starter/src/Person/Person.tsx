import { Avatar } from "../Avatar/Avatar";
import styles from "./Person.module.css";

export type PersonProps = {
  name: string;
  detail: string;
  initials: string;
  tone?: "neutral" | "info" | "success" | "warning" | "danger";
};

export function Person({ name, detail, initials, tone = "info" }: PersonProps) {
  return (
    <div className={styles.person}>
      <Avatar initials={initials} tone={tone} />
      <div className={styles.words}>
        <span className={styles.name}>{name}</span>
        <span className={styles.detail}>{detail}</span>
      </div>
    </div>
  );
}
