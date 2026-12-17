import { Badge } from "../Badge/Badge";
import { Button } from "../Button/Button";
import styles from "./PlanCard.module.css";

export type PlanCardProps = {
  name: string;
  price: string;
  description: string;
  note: string;
  action: string;
  /** "featured" is the plan to point at: a blue edge, a shadow and the primary button. */
  emphasis?: "plain" | "featured";
};

export function PlanCard({ name, price, description, note, action, emphasis = "plain" }: PlanCardProps) {
  const featured = emphasis === "featured";
  return (
    <article className={`${styles.card} ${styles[emphasis]}`}>
      <div className={styles.head}>
        <span className={styles.name}>{name}</span>
        <Badge tone={featured ? "info" : "neutral"} size="sm">{note}</Badge>
      </div>
      <span className={styles.price}>{price}</span>
      <span className={styles.description}>{description}</span>
      <Button variant={featured ? "primary" : "secondary"} fullWidth>{action}</Button>
    </article>
  );
}
