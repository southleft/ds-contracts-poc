import styles from "./Tag.module.css";

export type TagProps = {
  children: string;
  /** One of several a person can choose. */
  selected?: boolean;
  onSelect?: (selected: boolean) => void;
};

export function Tag({ children, selected = false, onSelect }: TagProps) {
  return (
    <button type="button" aria-pressed={selected} className={`${styles.tag} ${selected ? styles.selected : ""}`} onClick={() => onSelect?.(!selected)}>
      {children}
    </button>
  );
}
