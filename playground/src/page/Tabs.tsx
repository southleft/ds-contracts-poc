import { LockSimple } from "@phosphor-icons/react/dist/csr/LockSimple";
import { useEffect, useId, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import type { Mark } from "./marks";

export interface Tab {
  name: string;
  /** The file in it, where it is one: a jump may name it. */
  file?: string;
  /** What happened in it, shown as a dot on the tab. */
  mark?: Mark;
  /** It can be read and not changed. */
  fixed?: true;
  body: () => ReactNode;
}
/** `jump`: each new number brings the file it names to the front, else the first marked tab, if the open one has no mark. */
export function Tabs({ label, tabs, jump }: { label: string; tabs: Tab[]; jump: { n: number; file?: string } }) {
  const [at, setAt] = useState(0);
  const id = useId();
  useEffect(() => {
    const [named, marked] = [tabs.findIndex((tab) => jump.file && tab.file === jump.file), tabs.findIndex((tab) => tab.mark)];
    if (named >= 0) setAt(named);
    else if (jump.n && marked >= 0 && !tabs[at]?.mark) setAt(marked);
  }, [jump.n]);
  const open = Math.min(at, tabs.length - 1);
  // The row scrolls sideways where it has no room, and only the row.
  useEffect(() => { const tab = document.getElementById(`${id}-${open}`)!; const row = tab.parentElement!; if (tab.offsetLeft < row.scrollLeft || tab.offsetLeft + tab.offsetWidth > row.scrollLeft + row.clientWidth) row.scrollLeft = tab.offsetLeft - 48; }, [open]);
  const go = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const next = (open + step + tabs.length) % tabs.length;
    setAt(next);
    document.getElementById(`${id}-${next}`)?.focus();
  };
  return (
    <div className="tabs">
      <div role="tablist" aria-label={label} onKeyDown={go}>
        {tabs.map((tab, i) => (
          <button key={i} id={`${id}-${i}`} type="button" role="tab" aria-selected={i === open} aria-controls={`${id}-body`} tabIndex={i === open ? 0 : -1} onClick={() => setAt(i)}>
            {tab.name}{tab.fixed && <><LockSimple aria-hidden="true" /><span className="unseen">, read only</span></>}{tab.mark && <b className={`dot ${tab.mark}`}><span className="unseen">: {tab.mark === "changed" ? "you changed this" : "sync wrote this"}</span></b>}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${id}-body`} aria-labelledby={`${id}-${open}`} key={open}>{tabs[open]!.body()}</div>
    </div>
  );
}
