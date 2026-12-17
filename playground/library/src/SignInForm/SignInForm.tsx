import { Button } from "../Button/Button";
import { Checkbox } from "../Checkbox/Checkbox";
import { TextField } from "../TextField/TextField";
import styles from "./SignInForm.module.css";

export type SignInFormProps = {
  title: string;
  description: string;
  action: string;
  remember?: boolean;
  onRemember?: (remember: boolean) => void;
};

export function SignInForm({ title, description, action, remember = false, onRemember }: SignInFormProps) {
  return (
    <form className={styles.form} onSubmit={(event) => event.preventDefault()}>
      <div className={styles.head}>
        <span className={styles.title}>{title}</span>
        <span className={styles.description}>{description}</span>
      </div>
      <TextField label="Email" type="email" />
      <TextField label="Password" type="password" />
      <Checkbox label="Keep me signed in" checked={remember} onChange={onRemember} />
      <Button fullWidth>{action}</Button>
    </form>
  );
}
