import styles from "./Avatar.module.css";

export type AvatarProps = {
  /** Two letters of the person's name. */
  initials: string;
  tone?: "neutral" | "info" | "success" | "warning" | "danger";
  size?: "sm" | "md" | "lg";
  /** A dot that says the person is here now. */
  online?: boolean;
};

export function Avatar({ initials, tone = "info", size = "md", online = false }: AvatarProps) {
  return (
    <span className={`${styles.avatar} ${styles[tone]} ${styles[size]}`}>
      <span className={styles.initials}>{initials}</span>
      {online ? <span className={styles.dot} /> : null}
    </span>
  );
}
