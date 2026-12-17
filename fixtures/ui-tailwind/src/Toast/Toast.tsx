import { forwardRef } from "react";

export type ToastProps = {
  tone?: "neutral" | "success" | "danger";
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  onClose?: () => void;
};

/*
 * A little shade toward the four corners, around the middle. The time that is left is a line on the bottom border, held to both sides: it
 * comes first and lies over the rest, as what has a position does. A mark on the top border: a square turned to stand on its corner (0100).
 */
const base =
  "relative flex items-center [padding:var(--space-3)_var(--space-10)_var(--space-3)_var(--space-4)] [border-width:1px] [border-style:solid] rounded-(--radius-md) [background-color:var(--color-surface)] " +
  "bg-[radial-gradient(rgba(15,23,42,0),rgba(15,23,42,0.06))] [box-shadow:var(--shadow-raised)] [color:var(--color-text)] [font-family:var(--font-family-body)] " +
  "before:content-[''] before:absolute before:[right:var(--space-4)] before:[bottom:-1px] before:[left:var(--space-4)] before:[height:2px] " +
  "after:content-[''] after:absolute after:[top:-4px] after:[left:var(--space-4)] after:[width:var(--space-2)] after:[height:var(--space-2)] after:rotate-45";

const tones = {
  neutral: "[border-color:var(--color-neutral-border)] before:[background-color:var(--color-neutral-border)] after:[background-color:var(--color-neutral-border)]",
  success: "[border-color:var(--color-success-border)] before:[background-color:var(--color-success-border)] after:[background-color:var(--color-success-border)]",
  danger: "[border-color:var(--color-danger-border)] before:[background-color:var(--color-danger-border)] after:[background-color:var(--color-danger-border)]",
};

const text = "[margin:0] [font-size:var(--font-size-sm)] [line-height:var(--line-height-normal)]";
const ring = "focus-visible:[outline:2px_solid_var(--color-focus-ring)] focus-visible:[outline-offset:2px]";

export const Toast = forwardRef<HTMLDivElement, ToastProps>(function Toast(
  { tone = "neutral", title, description, actionLabel, onAction, onClose },
  ref,
) {
  return (
    <div ref={ref} role="status" className={`${base} ${tones[tone]}`}>
      {/* A grid of one column: the title over the description. */}
      <div className="grid [flex:1] gap-(--space-1)">
        {/* A title that is too long ends in an ellipsis. */}
        <p className={`overflow-hidden text-ellipsis whitespace-nowrap ${text} [font-weight:var(--font-weight-semibold)]`}>{title}</p>
        {/* A description is cut off after two lines, and is italic. */}
        {description ? (
          <p className={`italic [display:-webkit-box] overflow-hidden [-webkit-box-orient:vertical] [-webkit-line-clamp:2] ${text} [color:var(--color-text-muted)] [font-weight:var(--font-weight-regular)]`}>{description}</p>
        ) : null}
      </div>
      {actionLabel ? (
        <button
          type="button"
          className={`[margin-left:var(--space-3)] [font-family:inherit] [padding:var(--space-1)_var(--space-2)] [border:0] rounded-(--radius-sm) [background-color:transparent] [color:var(--color-action-ghost-fg)] [font-size:var(--font-size-sm)] [font-weight:var(--font-weight-medium)] [line-height:var(--line-height-normal)] underline cursor-pointer after:content-['→'] after:[margin-left:var(--space-1)] hover:[background-color:var(--color-action-ghost-bg-hover)] ${ring}`}
          onClick={onAction}
        >
          {actionLabel}
        </button>
      ) : null}
      {/* Held to the middle of the right edge, whatever the height of the toast. */}
      <button
        type="button"
        className={`absolute top-1/2 [right:var(--space-3)] -translate-y-1/2 [font-family:inherit] [padding:0_var(--space-1)] [border:0] rounded-(--radius-sm) [background-color:transparent] [color:var(--color-text-muted)] [font-size:var(--font-size-md)] [line-height:var(--line-height-normal)] [opacity:var(--opacity-muted)] cursor-pointer ${ring}`}
        aria-label="Close"
        onClick={onClose}
      >
        ×
      </button>
    </div>
  );
});
