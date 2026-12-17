import type { ReactNode } from "react";

export type AlertProps = {
  tone?: "info" | "success" | "warning" | "danger";
  title: string;
  /** The body text under the title. */
  children?: ReactNode;
  dismissible?: boolean;
  onDismiss?: () => void;
};

/*
 * What sticks out of the alert is cut off. A light from the top left corner to the bottom right one, over a faint pattern, again and again at
 * its own size, over the tone's color. A grid of one row: the icon is as wide as it is, the text takes the room that is left, and the button,
 * when there is one, gets a column of its own. The picture's path is from the built stylesheet, which is where a browser reads it from.
 */
const base =
  "overflow-hidden bg-[linear-gradient(to_bottom_right,rgba(255,255,255,0.6),rgba(255,255,255,0)),url(../src/Alert/pattern.png)] " +
  "grid [grid-auto-flow:column] grid-cols-[auto_1fr] items-start gap-(--space-3) [padding:var(--space-4)] [border-style:solid] [border-width:1px_1px_1px_var(--space-1)] " +
  "[border-radius:0_var(--radius-md)_var(--radius-md)_0] [font-family:var(--font-family-body)]";

/* Each tone has a border in its own color, and a stronger one down its left side. */
const tones = {
  info: "[background-color:var(--color-info-bg)] [border-color:var(--color-info-border)_var(--color-info-border)_var(--color-info-border)_var(--color-info-fg)] [color:var(--color-info-fg)]",
  success: "[background-color:var(--color-success-bg)] [border-color:var(--color-success-border)_var(--color-success-border)_var(--color-success-border)_var(--color-success-fg)] [color:var(--color-success-fg)]",
  warning: "[background-color:var(--color-warning-bg)] [border-color:var(--color-warning-border)_var(--color-warning-border)_var(--color-warning-border)_var(--color-warning-fg)] [color:var(--color-warning-fg)]",
  danger: "[background-color:var(--color-danger-bg)] [border-color:var(--color-danger-border)_var(--color-danger-border)_var(--color-danger-border)_var(--color-danger-fg)] [color:var(--color-danger-fg)]",
};

const text = "[font-size:var(--font-size-sm)] [line-height:var(--line-height-normal)]";

export function Alert({ tone = "info", title, children, dismissible = false, onDismiss }: AlertProps) {
  return (
    <div role="alert" className={`${base} ${tones[tone]}`}>
      <svg className="[width:var(--space-4)] [height:var(--space-4)] fill-none stroke-current [stroke-width:1.5] [stroke-linecap:round]" viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="6.25" />
        <path d="M8 7.25v3.5M8 5.25v.5" />
      </svg>
      {/* Lets the text get narrower than its longest word. */}
      <div className="min-w-0">
        <p className={`[margin:0_0_var(--space-1)] ${text} [font-weight:var(--font-weight-semibold)]`}>
          {/* Beside the title, in its line: when the alert came. */}
          {title} <span className="[font-weight:var(--font-weight-regular)] [opacity:var(--opacity-muted)]">now</span>
        </p>
        {/* The body's box is cut to the height of its capitals. */}
        {children ? <div className={`${text} [font-weight:var(--font-weight-regular)] [text-box:trim-both_cap_alphabetic]`}>{children}</div> : null}
        {/* Under the text of an alert that can be dismissed: a sentence with a key in it. */}
        {dismissible ? (
          <p className="[margin:var(--space-1)_0_0] [font-size:var(--font-size-xs)] [line-height:var(--line-height-tight)]">
            Press <kbd className="[font-family:inherit] [font-weight:var(--font-weight-semibold)]">Esc</kbd> to dismiss.
          </p>
        ) : null}
      </div>
      {dismissible ? (
        <button
          type="button"
          className="[font-family:inherit] [width:var(--space-6)] [height:var(--space-6)] [padding:0] [border:0] rounded-(--radius-sm) [background-color:transparent] [color:inherit] [font-size:var(--font-size-md)] [line-height:var(--line-height-normal)] cursor-pointer focus-visible:[outline:2px_solid_var(--color-focus-ring)] focus-visible:[outline-offset:2px]"
          aria-label="Dismiss"
          onClick={onDismiss}
        >
          ×
        </button>
      ) : null}
    </div>
  );
}
