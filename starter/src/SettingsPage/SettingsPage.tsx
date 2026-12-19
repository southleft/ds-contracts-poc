import { useState } from "react";
import { Button } from "../Button/Button";
import { NavBar } from "../NavBar/NavBar";
import { SettingRow } from "../SettingRow/SettingRow";
import { TextField } from "../TextField/TextField";
import styles from "./SettingsPage.module.css";

export type SettingsPageProps = {
  title: string;
  description: string;
  /** "quiet" has every message turned off. */
  messages?: "all" | "quiet";
};

export function SettingsPage({ title, description, messages = "all" }: SettingsPageProps) {
  const on = messages === "all";
  // What a person chose on the page, until then what the prop says.
  const [comments, setComments] = useState<boolean>();
  const [week, setWeek] = useState<boolean>();
  return (
    <div className={styles.page}>
      <NavBar brand="Fernhill" initials="MO" current="home" />
      <main className={styles.main}>
        <div className={styles.head}>
          <span className={styles.title}>{title}</span>
          <span className={styles.description}>{description}</span>
        </div>
        <div className={styles.fields}>
          <div className={styles.cell}><TextField label="Name of the workspace" /></div>
          <div className={styles.cell}><TextField label="Reply address" type="email" /></div>
        </div>
        <SettingRow title="A comment on your work" description="Sent at once, by email." checked={comments ?? on} onChange={setComments} />
        <SettingRow title="The week in short" description="Sent on Monday at eight." checked={week ?? on} onChange={setWeek} />
        <div className={styles.actions}>
          <Button variant="secondary">Discard</Button>
          <Button>Save changes</Button>
        </div>
      </main>
    </div>
  );
}
