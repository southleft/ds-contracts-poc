// The one bar between the three and the report: how they stand, and the one thing to do next.
import type { Side } from "@dsc/core";
import { ArrowCounterClockwise } from "@phosphor-icons/react/dist/csr/ArrowCounterClockwise";
import { ArrowUUpLeft } from "@phosphor-icons/react/dist/csr/ArrowUUpLeft";
import { useRef } from "react";
import { Mark } from "./Mark";
import type { Do, Standing } from "./standing";

interface Props {
  standing: Standing;
  /** The sides it is about: their squares are filled. */
  sides: Side[];
  busy: boolean;
  /** Nothing was done yet, so nothing is to be pointed at. */
  rests: boolean;
  onDo: (what: Do) => void;
  onUndo: (() => void) | undefined;
  onReset: (() => void) | undefined;
}
export function Bar({ standing: { tone, title, detail, next }, sides, busy, rests, onDo, onUndo, onReset }: Props) {
  const told = useRef<HTMLDivElement>(null);
  // A button that was pressed is gone with what it did. What came of it takes the focus, so that the keyboard is not sent back to the top.
  const then = (does: () => void) => () => { does(); told.current!.focus({ preventScroll: true }); };
  return (
    <section className={`bar ${tone}${rests ? " rests" : ""}`} aria-label="Where the three stand" aria-busy={busy}>
      <div className="told" role="status" tabIndex={-1} ref={told}>
        <Mark on={sides} />
        <p className="title">{title}</p>
        {detail && <p className="detail">{detail}</p>}
      </div>
      <div className="next">
        {next.map((one) => <button key={one.label} type="button" className={`btn${one.first ? " primary" : one.equal ? " equal" : ""}`} onClick={"goto" in one || "open" in one ? () => onDo(one) : then(() => onDo(one))}>{one.label}</button>)}
      </div>
      {(onUndo || onReset) && (
        <div className="back">
          {onUndo && <button type="button" className="btn" onClick={then(onUndo)}><ArrowUUpLeft aria-hidden="true" />Undo</button>}
          {onReset && <button type="button" className="btn" onClick={then(onReset)}><ArrowCounterClockwise aria-hidden="true" />Start over</button>}
        </div>
      )}
    </section>
  );
}
