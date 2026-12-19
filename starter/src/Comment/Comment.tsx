import { Button } from "../Button/Button";
import { Person } from "../Person/Person";
import styles from "./Comment.module.css";

export type CommentProps = {
  name: string;
  time: string;
  initials: string;
  children: string;
  /** "mine" is one the reader wrote. */
  from?: "others" | "mine";
};

export function Comment({ name, time, initials, children, from = "others" }: CommentProps) {
  return (
    <article className={`${styles.comment} ${styles[from]}`}>
      <Person name={name} detail={time} initials={initials} tone={from === "mine" ? "success" : "warning"} />
      <span className={styles.body}>{children}</span>
      <div className={styles.actions}>
        <Button variant="secondary" size="sm">Reply</Button>
        <Button variant="secondary" size="sm">Resolve</Button>
      </div>
    </article>
  );
}
