/**
 * GENERATED FILE — DO NOT EDIT.
 * Source of truth: contracts/checkbox.contract.json (ds.checkbox v2.0.1)
 * Regenerate with: npm run generate
 *
 * DOM attrs OMITTED from LabelHTMLAttributes<HTMLLabelElement> — the contract's own props claim these
 * names, so the HTML attribute of the same name cannot be passed through ...rest:
 *   onToggle
 *
 * `children` OMITTED from LabelHTMLAttributes<HTMLLabelElement> — the contract declares no slot or
 * children-bound text, so JSX children would be discarded; the type refuses them.
 */
import { forwardRef, useState } from 'react';
import type { LabelHTMLAttributes } from 'react';
import styles from './Checkbox.module.css';

const ICONS: Record<string, string> = {
  check:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5"><polyline points="4.6,10.4 8.2,14 15.4,6.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  dash: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5"><line x1="5.5" y1="10" x2="14.5" y2="10" stroke-linecap="round"/></svg>',
};

export interface CheckboxProps extends Omit<
  LabelHTMLAttributes<HTMLLabelElement>,
  'children' | 'onToggle'
> {
  /** Checked, unchecked, or indeterminate (partial selection in a group). */
  value?: 'unchecked' | 'checked' | 'indeterminate';
  /** Control size. */
  size?: 'sm' | 'md';
  /** Always rendered — users must know what they are toggling. */
  label: string;
  /** Secondary text below the label. */
  description?: string;
  /** Fires when the input is toggled; uncontrolled instances flip unchecked/checked (indeterminate resolves to checked). */
  onToggle?: () => void;
}

/** Toggles a single on/off value — settings, terms acceptance, opt-ins. API mirrors industry convention (Astryx CheckboxInput): checked, unchecked, and indeterminate are prop-driven appearance states. v2.0.0 (breaking, DOM shape): the control is a NATIVE input[type=checkbox] inside the wrapping label — checked/indeterminate are DOM state, not ARIA on a button; the box and glyphs are presentational. */
export const Checkbox = forwardRef<HTMLLabelElement, CheckboxProps>(function Checkbox(
  {
    value: valueProp,
    size = 'md',
    label,
    description = 'Supporting detail for this option.',
    onToggle,
    className,
    ...rest
  },
  ref,
) {
  const [valueUncontrolled, setValueUncontrolled] = useState<
    'unchecked' | 'checked' | 'indeterminate'
  >('unchecked');
  const value = valueProp ?? valueUncontrolled;
  const handleToggle = (nativeEvent: { currentTarget: HTMLInputElement }) => {
    if (valueProp != null) nativeEvent.currentTarget.indeterminate = value === 'indeterminate';
    setValueUncontrolled(value === 'checked' ? 'unchecked' : 'checked');
    onToggle?.();
  };
  const classes = [styles.root, styles[`value-${value}`], styles[`size-${size}`], className]
    .filter(Boolean)
    .join(' ');
  return (
    <label ref={ref} className={classes} {...rest}>
      <span className={styles.box}>
        <input
          className={styles.input}
          type="checkbox"
          checked={value === 'checked'}
          ref={(el) => {
            if (el) el.indeterminate = value === 'indeterminate';
          }}
          onChange={handleToggle}
        ></input>
        {value === 'checked' ? (
          <span
            className={styles.checkGlyph}
            aria-hidden="true"
            dangerouslySetInnerHTML={{ __html: ICONS['check'] }}
          />
        ) : null}
        {value === 'indeterminate' ? (
          <span
            className={styles.dashGlyph}
            aria-hidden="true"
            dangerouslySetInnerHTML={{ __html: ICONS['dash'] }}
          />
        ) : null}
      </span>
      <div className={styles.textCol}>
        <span className={styles.labelText}>{label}</span>
        <span className={styles.descriptionText}>{description}</span>
      </div>
    </label>
  );
});
