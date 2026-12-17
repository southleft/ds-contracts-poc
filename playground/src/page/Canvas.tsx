// The set, as it stands on Figma's canvas: a component set with its violet dashes and its name, every variant in it, and the one that is
// shown selected. It can be moved and zoomed. The layers are drawn by Layer.tsx; where the variants stand is this page's doing (grid.ts).
import type { FigmaSet, FigmaVariant, Value } from "@dsc/core";
import { CornersOut } from "@phosphor-icons/react/dist/csr/CornersOut";
import { Crosshair } from "@phosphor-icons/react/dist/csr/Crosshair";
import { Diamond } from "@phosphor-icons/react/dist/csr/Diamond";
import { DiamondsFour } from "@phosphor-icons/react/dist/csr/DiamondsFour";
import { Minus } from "@phosphor-icons/react/dist/csr/Minus";
import { Plus } from "@phosphor-icons/react/dist/csr/Plus";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, PointerEvent, ReactNode } from "react";
import { ring } from "../frame/ring";
import type { Tone } from "../frame/ring";
import { Layer } from "./Layer";
import { bestFor, gridOf } from "./grid";
import type { Mark } from "./marks";

interface View { x: number; y: number; z: number }
/** Under this, the words in a variant cannot be read: then the selected one is shown large, with the rest of the set around it. */
const READABLE = 0.42;
const PAD = 28;
const within = (value: number, least: number, most: number) => Math.min(Math.max(value, least), most);
const useSize = typeof window === "undefined" ? useEffect : useLayoutEffect;

interface Props {
  set: FigmaSet;
  variant: FigmaVariant | undefined;
  says: Record<string, Value>;
  pictures: Record<string, string>;
  marks: Record<Mark, string[]>;
  by: string | undefined;
  onBy: (by: string | undefined) => void;
  ringed: { n: number; ways: string[]; tone: Tone } | undefined;
  onPick: (variant: FigmaVariant) => void;
  /** The head of the stage, with the buttons of the canvas in it. */
  head: (tools: ReactNode) => ReactNode;
  children?: ReactNode;
}
export function Canvas({ set, variant, says, pictures, marks, by, onBy, ringed, onPick, head, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, z: 1 });
  const [size, setSize] = useState({ w: 0, h: 0 });
  // Until a person moves it, the canvas goes where there is something to see.
  const [free, setFree] = useState(false);
  const [moves, setMoves] = useState(false);
  const grid = useMemo(() => gridOf(set, by), [set, by]);
  const chosen = useCallback(() => body.current!.querySelector<HTMLElement>('[aria-selected="true"]'), []);

  /** "set": all of it. "one": the selected variant, large. "best": all of it where its words can be read then. */
  const go = useCallback((to: "set" | "one" | "best") => {
    const [room, all, one] = [box.current!, body.current!, chosen()];
    if (!room.clientWidth) return;
    // The names of the rows and columns keep their size at every zoom, and stand outside the set.
    const drawn = all.getBoundingClientRect().width / all.offsetWidth;
    const left = Math.min(Math.max(0, ...[...all.querySelectorAll<HTMLElement>(".across")].map((one) => one.offsetWidth * drawn)), room.clientWidth * 0.35);
    const top = all.querySelector(".above") ? 34 : 18;
    const [w, h] = [room.clientWidth - 2 * PAD - left, room.clientHeight - 2 * PAD - top];
    const z = Math.min(1.5, w / all.offsetWidth, h / all.offsetHeight);
    const middle = { x: PAD + left + (w - all.offsetWidth * z) / 2, y: PAD + top + (h - all.offsetHeight * z) / 2, z };
    if (!one || to === "set" || (to === "best" && z >= READABLE)) return setView(middle);
    const near = within(Math.min((w * 0.8) / one.offsetWidth, (h * 0.6) / one.offsetHeight), READABLE, 1);
    const along = (room_: number, whole: number, at: number, own: number, first: number) => {
      const wanted = room_ / 2 - (at + own / 2) * near;
      // The edge of the set is not pulled past the edge of the room while there is more of it to show.
      // Nor is it cut by a little: where its start is nearly in sight, it is.
      return whole * near <= room_ - first - PAD ? first + (room_ - first - PAD - whole * near) / 2 : wanted > first - 90 ? first : within(wanted, room_ - PAD - whole * near, first);
    };
    setView({ x: along(room.clientWidth, all.offsetWidth, one.offsetLeft, one.offsetWidth, PAD + left), y: along(room.clientHeight, all.offsetHeight, one.offsetTop, one.offsetHeight, PAD + top), z: near });
  }, [chosen]);

  useSize(() => {
    const seen = new ResizeObserver(() => setSize({ w: box.current!.clientWidth, h: box.current!.clientHeight }));
    seen.observe(box.current!);
    return () => seen.disconnect();
  }, []);
  // Which property goes across is settled by how large the variants are, and that is known once they are drawn.
  const shape = `${set.nodeId} ${set.variants.length} ${set.properties.map((one) => one.options?.length).join()}`;
  useSize(() => {
    if (!size.w) return;
    const all = [...body.current!.querySelectorAll<HTMLElement>("[role=option] > div:first-child")];
    onBy(bestFor(set, { w: Math.max(...all.map((one) => one.offsetWidth)), h: Math.max(...all.map((one) => one.offsetHeight)) }, size));
    setFree(false);
  }, [shape, size.w > 0]);
  useSize(() => { if (size.w && !free) go("best"); }, [size, grid, variant?.nodeId, free, go]);
  useEffect(() => {
    if (!ringed) return;
    const at = chosen();
    if (at) ring(box.current!, ringed.ways.map((way) => at.querySelector(`[data-way="${CSS.escape(way)}"]`)), ringed.tone);
  }, [ringed?.n]);

  const zoom = useCallback((by_: number, x = box.current!.clientWidth / 2, y = box.current!.clientHeight / 2) => {
    setFree(true);
    setView((now) => { const z = within(now.z * by_, 0.1, 4); return { x: x - ((x - now.x) * z) / now.z, y: y - ((y - now.y) * z) / now.z, z }; });
  }, []);
  // A pinch, or the wheel with a key held, zooms. The wheel alone scrolls the page: a canvas that takes it is one a person gets stuck on.
  useEffect(() => {
    const room = box.current!;
    const turn = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const from = room.getBoundingClientRect();
      zoom(Math.exp(-event.deltaY / 100), event.clientX - from.left, event.clientY - from.top);
    };
    room.addEventListener("wheel", turn, { passive: false });
    return () => room.removeEventListener("wheel", turn);
  }, [zoom]);
  const held = useRef<{ x: number; y: number; from: View; moved: boolean }>(undefined);
  const down = (event: PointerEvent) => { if (event.button === 0) held.current = { x: event.clientX, y: event.clientY, from: view, moved: false }; };
  const move = (event: PointerEvent) => {
    const at = held.current;
    if (!at) return;
    const [x, y] = [event.clientX - at.x, event.clientY - at.y];
    if (!at.moved && Math.hypot(x, y) < 4) return;
    if (!at.moved) { at.moved = true; setMoves(true); setFree(true); box.current!.setPointerCapture(event.pointerId); }
    const [room, all] = [box.current!, body.current!];
    // Some of the set stays in sight.
    setView({ z: at.from.z, x: within(at.from.x + x, 60 - all.offsetWidth * at.from.z, room.clientWidth - 60), y: within(at.from.y + y, 60 - all.offsetHeight * at.from.z, room.clientHeight - 60) });
  };
  const up = () => { setMoves(false); if (!held.current?.moved) held.current = undefined; };
  /** A press that ended a move selects nothing. */
  const pick = (one: FigmaVariant) => { if (held.current?.moved) return void (held.current = undefined); onPick(one); };
  const step = (event: KeyboardEvent) => {
    const by_ = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[event.key];
    if (!by_) return;
    event.preventDefault();
    const row = grid.rows.findIndex(({ variants }) => variants.some((one) => one?.nodeId === variant?.nodeId));
    const column = grid.rows[row]?.variants.findIndex((one) => one?.nodeId === variant?.nodeId) ?? 0;
    const next = grid.rows[row + by_[0]!]?.variants[column + by_[1]!];
    if (next) { onPick(next); requestAnimationFrame(() => chosen()?.focus({ preventScroll: true })); }
  };
  // The names of the rows go where they would stand on each other.
  const pitch = size.w && body.current ? (body.current.offsetHeight * view.z) / grid.rows.length : 99;
  const cells = useMemo(() => grid.rows.map((row, r) => row.variants.map((one, c) => ({ one, r, c, row: c === 0 && grid.rows.length > 1 ? row.name : "", column: r === 0 ? grid.columns[c] : undefined, drawn: one?.layer && <Layer layer={one.layer} of={set.name} says={says} pictures={pictures} /> }))).flat(), [grid, says, pictures]);

  const tools = (
    <div className="zoom" role="group" aria-label="The canvas">
      <button type="button" aria-label="Zoom out" onClick={() => zoom(1 / 1.25)}><Minus weight="bold" aria-hidden="true" /></button>
      <button type="button" className="percent" aria-label={`Zoomed to ${Math.round(view.z * 100)}%. Go to 100%`} onClick={() => zoom(1 / view.z)}>{Math.round(view.z * 100)}%</button>
      <button type="button" aria-label="Zoom in" onClick={() => zoom(1.25)}><Plus weight="bold" aria-hidden="true" /></button>
      <button type="button" aria-label="Show the whole set" title="Show the whole set" onClick={() => { setFree(true); go("set"); }}><CornersOut weight="bold" aria-hidden="true" /></button>
      <button type="button" aria-label="Go to the selected variant" title="Go to the selected variant" onClick={() => { setFree(true); go("one"); }}><Crosshair weight="bold" aria-hidden="true" /></button>
    </div>
  );
  // Figma makes no set of one variant: it is a component by itself.
  const alone = set.type === "COMPONENT";
  const named = marks.changed.length + marks.followed.length > 0;
  return (
    <>
      {head(tools)}
      <div className={`canvas${moves ? " moves" : ""}`} ref={box} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <div className={`world${moves || free ? "" : " glides"}`} style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})`, "--z": view.z } as CSSProperties}>
          <span className={`setname${grid.columns.length ? " high" : ""}`} aria-hidden="true">{alone ? <Diamond weight="fill" /> : <DiamondsFour weight="fill" />}{set.name}</span>
          <div className={alone ? "set alone" : "set"} ref={body} role="listbox" aria-label={`Variants of ${set.name}`} aria-orientation="horizontal" onKeyDown={step} style={{ gridTemplateColumns: `repeat(${grid.columns.length || 1}, auto)` }}>
            {cells.map(({ one, r, c, row, column, drawn }) => one ? (
              <div key={one.nodeId} role="option" className="cell" style={{ gridArea: `${r + 1} / ${c + 1}` }} tabIndex={one.nodeId === variant?.nodeId || (!variant && r + c === 0) ? 0 : -1} aria-selected={one.nodeId === variant?.nodeId} onClick={() => pick(one)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onPick(one); } }}>
                <div aria-hidden="true">{drawn}</div>
                <span className="unseen">{`${Object.entries(one.values).map(([name, value]) => `${name} ${value}`).join(", ") || set.name}${named ? (marks.changed.includes(one.nodeId) ? ", you changed this" : marks.followed.includes(one.nodeId) ? ", sync wrote this" : "") : ""}`}</span>
                {row && pitch > 15 && <span className="across" aria-hidden="true">{row}</span>}
                {column && <span className="above" aria-hidden="true">{column}</span>}
                {marks.changed.includes(one.nodeId) ? <b className="dot changed" /> : marks.followed.includes(one.nodeId) && <b className="dot followed" />}
                {one.nodeId === variant?.nodeId && <Selected key={`${view.z}`} />}
              </div>
            ) : null)}
          </div>
        </div>
        {children}
      </div>
    </>
  );
}
/** What Figma draws around a component that is selected: a line, four handles, and its size. */
function Selected() {
  const mine = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState("");
  useSize(() => { const at = mine.current!.parentElement!.firstElementChild as HTMLElement; setSize(`${Math.round(at.offsetWidth)} × ${Math.round(at.offsetHeight)}`); });
  return <span className="selected" aria-hidden="true" ref={mine}><i /><i /><i /><i /><em>{size}</em></span>;
}
