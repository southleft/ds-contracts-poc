import { Badge } from "../Badge/Badge";
import { Button } from "../Button/Button";
import { NavBar } from "../NavBar/NavBar";
import { Person } from "../Person/Person";
import styles from "./TeamPage.module.css";

export type TeamPageProps = {
  title: string;
  description: string;
  action: string;
};

const TEAM = [
  ["Marisol Okafor", "marisol@fernhill.example", "MO", "neutral", "Owner", "info"],
  ["Teodor Lindqvist", "teodor@fernhill.example", "TL", "warning", "Editor", "neutral"],
  ["Priya Venkataraman", "priya@fernhill.example", "PV", "success", "Editor", "neutral"],
  ["Anselm Duarte", "anselm@fernhill.example", "AD", "danger", "Invited", "success"],
] as const;

export function TeamPage({ title, description, action }: TeamPageProps) {
  return (
    <div className={styles.page}>
      <NavBar brand="Fernhill" initials="MO" current="team" />
      <main className={styles.main}>
        <div className={styles.top}>
          <div className={styles.head}>
            <span className={styles.title}>{title}</span>
            <span className={styles.description}>{description}</span>
          </div>
          <Button>{action}</Button>
        </div>
        <div className={styles.list}>
          {TEAM.map(([name, mail, initials, tone, role, badge]) => (
            <div key={name} className={styles.person}>
              <Person name={name} detail={mail} initials={initials} tone={tone} />
              <Badge tone={badge} size="sm">{role}</Badge>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
