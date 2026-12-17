import { Alert } from "../Alert/Alert";
import { NavBar } from "../NavBar/NavBar";
import { PlanCard } from "../PlanCard/PlanCard";
import { Stat } from "../Stat/Stat";
import styles from "./BillingPage.module.css";

export type BillingPageProps = {
  title: string;
  description: string;
  notice: string;
  /** "late" is a workspace with a bill that was not paid. */
  standing?: "paid" | "late";
};

export function BillingPage({ title, description, notice, standing = "paid" }: BillingPageProps) {
  const late = standing === "late";
  return (
    <div className={styles.page}>
      <NavBar brand="Fernhill" initials="MO" current="billing" />
      <main className={styles.main}>
        <div className={styles.head}>
          <span className={styles.title}>{title}</span>
          <span className={styles.description}>{description}</span>
        </div>
        <Alert tone={late ? "danger" : "success"} title={notice} />
        <div className={styles.row}>
          <div className={styles.cell}><Stat label="This month" value="$412.60" change="8.3% more" trend={late ? "down" : "up"} /></div>
          <div className={styles.cell}><Stat label="People" value="23" change="No change" trend="flat" /></div>
        </div>
        <div className={styles.row}>
          <div className={styles.cell}><PlanCard name="Studio" price="$18" note="Yours" description="For each person, each month." action="Keep it" /></div>
          <div className={styles.cell}><PlanCard name="Company" price="$31" note="New" description="With sign-in through your own system." action="Move up" emphasis="featured" /></div>
        </div>
      </main>
    </div>
  );
}
