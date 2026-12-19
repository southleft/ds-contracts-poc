// The starter (0400), the playground's own twenty components, each in every variant of its set: live, as React mounts it, beside the set as the stand-in for Figma draws
// it from the committed contract, and the contract itself. It is a page of the docs site; the playground's build makes it, as it runs the
// tool already. What it shows is the playground's: the stage (Stage.tsx) and the layers (Layer.tsx). It decides nothing.
import { textOf } from "@dsc/core";
import type { CodeProp, Contract, FigmaSet, FigmaVariant, Value } from "@dsc/core";
import { useEffect, useRef, useState } from "react";
import { GITHUB } from "../shared/header.mjs";
import { Layer, Sets } from "../page/Layer";
import { Stage } from "../page/Stage";
import { bestFor, gridOf } from "../page/grid";
import type { Grid } from "../page/grid";
import { inCode, instanceOf, ofVariant, valueOf } from "../page/shown";
import type { Shown } from "../page/shown";
import { LEVELS, LIBRARY } from "../page/library";

export interface Piece {
  name: string;
  /** The contract's file, from the starter's folder, and its text as it is committed. */
  file: string;
  text: string;
  /** The line of `dsc status` that counts its facts. */
  facts: string;
  /** The props code has, as the tool read them. */
  props: CodeProp[];
}
export interface GalleryData {
  pieces: Piece[];
  /** The stand-in's sets, drawn by `dsc sync --apply` from the contracts. */
  sets: FigmaSet[];
  stages: Record<string, { js: string; css: string }>;
  /** What the reader asks the focus of, where there is one in the component (0128). */
  focused: string;
}
const slug = (name: string) => name.replace(/[a-z](?=[A-Z])/g, "$&-").toLowerCase();
const at = (contract: Contract) => parseFloat(String(contract.anatomy?.root?.styles?.["shown-width"])) || 320;

/** The props a variant is mounted with. A text that may be left out (0236) is left out where its true/false prop is off. */
function codeOf(shown: Shown, contract: Contract, has: CodeProp[], also: Record<string, string> = {}): Record<string, unknown> {
  const { props } = inCode(shown, contract, has);
  for (const prop of contract.props) {
    const text = textOf(prop.bindings?.code?.prop ?? "");
    if (text !== undefined && valueOf(shown, prop) === false) delete props[text];
  }
  return { ...also, ...props };
}

/** The set as a canvas has it, held still: its name, the dashed line, and its variants in the same rows and columns as the stage. */
function Drawn({ set, grid, says }: { set: FigmaSet; grid: Grid; says: (variant: FigmaVariant) => Record<string, Value> }) {
  // As large as there is room for, and no larger: as the stage shows the component. Below 60% its words are too small, and it scrolls.
  const mine = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    // Measured once, at its own size: the set does not change here.
    const [at, natural] = [mine.current!, mine.current!.offsetWidth];
    const fit = () => setZoom(Math.max(0.6, Math.min(1, (at.parentElement!.clientWidth - 56) / natural)));
    const seen = new ResizeObserver(fit);
    seen.observe(at.parentElement!);
    return () => seen.disconnect();
  }, []);
  return (
    <div className="gl-drawn" ref={mine} style={{ zoom }}>
      <span className="gl-setname">{set.name}</span>
      <div className="gl-set" style={{ gridTemplateColumns: `${grid.rows.length > 1 ? "auto " : ""}repeat(${grid.columns.length || 1}, auto)` }}>
        {grid.columns.length > 0 && <>{grid.rows.length > 1 && <span />}{grid.columns.map((column) => <span key={column} className="gl-above">{column}</span>)}</>}
        {grid.rows.map((row) => [
          grid.rows.length > 1 && <span key={`${row.name} name`} className="gl-across">{row.name}</span>,
          ...row.variants.map((one, i) => <div key={one?.nodeId ?? `${row.name} ${i}`} className="gl-cell">{one?.layer && <Layer layer={one.layer} of={set.name} says={says(one)} pictures={{}} />}</div>),
        ])}
      </div>
    </div>
  );
}

function Component({ piece, data }: { piece: Piece; data: GalleryData }) {
  const { name, file, text, facts, props } = piece;
  const [high, setHigh] = useState<number>();
  const [problem, setProblem] = useState<string>();
  const contract = JSON.parse(text) as Contract;
  const set = data.sets.find((one) => one.name === name);
  // What it is and the words it is shown with are the playground's, so the two pages show one component alike.
  const { about, start, also } = LIBRARY[name] ?? { about: "", start: {} };
  const rest: Shown = { props: start, state: "default" };
  const fill = contract.anatomy?.root?.styles?.width === "fill";
  // A column of the page across, and as tall as a large set needs: its variants are read in rows rather than made smaller.
  const grid = set && gridOf(set, bestFor(set, fill ? { w: at(contract), h: 96 } : { w: 150, h: 48 }, { w: 560, h: Math.max(800, 40 * set.variants.length) }));
  const variants = grid?.rows.flatMap((row) => row.variants.filter((one): one is FigmaVariant => Boolean(one))) ?? [];
  const told = {
    items: variants.map((one) => { const shown = ofVariant(rest, contract, one); return { props: codeOf(shown, contract, props, also), state: shown.state }; }),
    columns: grid?.columns.length || 1, width: at(contract), most: 1, acts: {}, focused: data.focused,
  };
  const source = `${GITHUB}/blob/main/starter/src/${name}/${name}.tsx`;
  return (
    <section className="gl-piece" id={slug(name)} aria-labelledby={`${slug(name)}-name`}>
      <div className="gl-about">
        <h2 id={`${slug(name)}-name`}>{name}</h2>
        <p>{about}</p>
        <p className="gl-facts"><b>dsc status</b> {facts}</p>
        <p className="gl-files"><a href={source}>{`src/${name}/${name}.tsx`}</a> <a href={`${GITHUB}/blob/main/starter/${file}`}>{file}</a></p>
      </div>
      <figure className="gl-side gl-code">
        <figcaption>React, live: {variants.length} {variants.length === 1 ? "variant" : "variants"}. Point at one, press it, tab to it.</figcaption>
        <div className="gl-frame" style={high ? { height: `${high}px` } : undefined}>
          {data.stages[name] && <Stage name={name} bundle={data.stages[name]} told={told} ringed={undefined} onAct={() => {}} onProblem={setProblem} onHigh={setHigh} />}
        </div>
        {problem && <p className="gl-problem">{problem}</p>}
      </figure>
      <figure className="gl-side gl-figma">
        <figcaption>The Figma set, as the stand-in draws it from the contract. Not a picture of Figma.</figcaption>
        <div className="gl-ground">{set && grid && <Drawn set={set} grid={grid} says={(one) => instanceOf(ofVariant(rest, contract, one), contract)} />}</div>
      </figure>
      <details className="gl-contract">
        <summary>The contract, {text.split("\n").length - 1} lines</summary>
        <pre><code>{text}</code></pre>
      </details>
    </section>
  );
}

/** By level, as the playground has them, and in its order within one; a component a person added comes last. */
const levelOf = (name: string) => LIBRARY[name]?.level ?? "Yours";
const rank = (name: string) => (name in LIBRARY ? Object.keys(LIBRARY).indexOf(name) : Infinity);

export function Gallery({ data }: { data: GalleryData }) {
  const pieces = [...data.pieces].sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name));
  const contractOf = (one: string) => data.pieces.map((piece) => JSON.parse(piece.text) as Contract).find((contract) => contract.name === one);
  const levels = [...LEVELS, "Yours"].map((level) => [level, pieces.filter(({ name }) => levelOf(name) === level)] as const).filter(([, some]) => some.length);
  return (
    <Sets.Provider value={{ sets: data.sets, contractOf }}>
      <nav className="gl-pieces" aria-label="The components">
        {levels.map(([level, some]) => (
          <div key={level} className="gl-level"><span>{level}</span><ul>{some.map(({ name }) => <li key={name}><a href={`#${slug(name)}`}>{name}</a></li>)}</ul></div>
        ))}
      </nav>
      {pieces.map((piece) => <Component key={piece.name} piece={piece} data={data} />)}
    </Sets.Provider>
  );
}
