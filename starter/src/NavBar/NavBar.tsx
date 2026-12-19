import { Avatar } from "../Avatar/Avatar";
import styles from "./NavBar.module.css";

export type NavBarProps = {
  brand: string;
  initials: string;
  current?: "home" | "team" | "billing";
};

const LINKS = [["home", "Home"], ["team", "Team"], ["billing", "Billing"]] as const;

export function NavBar({ brand, initials, current = "home" }: NavBarProps) {
  return (
    <header className={styles.bar}>
      <span className={styles.brand}>{brand}</span>
      <nav className={styles.links}>
        {LINKS.map(([key, label]) => (
          <a key={key} className={`${styles.link} ${key === current ? styles.current : ""}`} aria-current={key === current ? "page" : undefined}>{label}</a>
        ))}
      </nav>
      <Avatar initials={initials} size="sm" tone="neutral" />
    </header>
  );
}
