// The page: the library, the component as React renders it beside its set on a canvas, the three texts behind them, the bar that says how
// they stand and what comes next, and the tool's report.
import { isSwitch } from "@dsc/core";
import type { Contract, Side, Value } from "@dsc/core";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { Tone } from "../frame/ring";
import { Atom } from "@phosphor-icons/react/dist/csr/Atom";
import { Check } from "@phosphor-icons/react/dist/csr/Check";
import { Copy } from "@phosphor-icons/react/dist/csr/Copy";
import { FigmaLogo } from "@phosphor-icons/react/dist/csr/FigmaLogo";
import { Bar } from "./Bar";
import { Canvas } from "./Canvas";
import { Choice, Select, Toggle, Words } from "./Controls";
import { Editor } from "./Editor";
import { FactList } from "./FactList";
import { Mark } from "./Mark";
import { About, Report } from "./Report";
import { SetPanel } from "./SetPanel";
import { Stage } from "./Stage";
import { Tabs } from "./Tabs";
import { partsMoved, readable, wayTo } from "./facts";
import { Sets } from "./Layer";
import { setOf, worths } from "./figma";
import { gridOf } from "./grid";
import { LEVELS, LIBRARY, NAMES, allIn, madeOf, usedIn } from "./library";
import type { Mark as Marked } from "./marks";
import { inCode, inFigma, instanceOf, ofVariant, optionsOf, valueOf } from "./shown";
import type { Shown } from "./shown";
import { standingOf } from "./standing";
import type { Do, Standing } from "./standing";
import { TRIES } from "./tries";
import type { Try } from "./tries";
import { usageOf } from "./usage";
import { isOld, linesOf, sideMark, useWork, variantsOf } from "./work";
import type { Desk, First } from "./work";

/** The system's tokens: one stylesheet for all twenty. A value changed there goes to Figma's variable (0161). */
const TOKENS = "src/tokens.css";

/** What is open where the address names nothing. */
const FIRST = "PlanCard";
const SIDES: Side[] = ["code", "contract", "figma"];
const TITLES: Record<Side, string> = { code: "Code", contract: "Contract", figma: "Figma set" };
const SAID: Record<Marked, string> = { changed: "You changed this", followed: "Sync wrote this" };
/** How large one is shown at most, and how tall its stage is (styles.css). A small thing is shown larger, so that four pixels can be seen. */
const MOST = { Atoms: 2, Molecules: 1.25, Organisms: 1, Patterns: 1 };
/** What the reader's script asks of a browser, and not every one has (packages/cli/src/react/render.ts). */
const able = typeof Element === "undefined" || "computedStyleMap" in Element.prototype;
const UNABLE: Standing = { tone: "waits", title: "This browser cannot run the tool", detail: "The tool reads a component with computedStyleMap, which this browser does not have. You can look at all three here. To change something, open this page in Chrome or Edge.", next: [] };
const LOADING: Standing = { tone: "plain", title: "Loading the page", next: [] };
/** "#badge/conflict/figma": a component, one of its changes, and what was done about it. */
const addressed = (): [name: string, place: string] | undefined => {
  if (typeof location === "undefined") return undefined;
  const [, one = "", place = ""] = /^#(\w+)(?:\/(.*))?$/.exec(location.hash) ?? [];
  const name = NAMES.find((each) => each.toLowerCase() === one.toLowerCase());
  return name ? [name, place] : undefined;
};

function Pick({ contract, shown, onShow }: { contract: Contract; shown: Shown; onShow: (next: Shown) => void }) {
  const give = (name: string, value: Value) => onShow({ ...shown, props: { ...shown.props, [name]: value } });
  return (
    <div className="pick" role="group" aria-label="What both stages show">
      {contract.props.filter((prop) => prop.visual !== false).map((prop) => {
        const value = valueOf(shown, prop);
        if (optionsOf(prop).length) return <Choice key={prop.name} name={prop.name} value={String(value)} options={optionsOf(prop)} onGive={(to) => give(prop.name, to)} />;
        if (prop.type === "boolean" || isSwitch(prop)) return <Toggle key={prop.name} name={prop.name} value={value === true} onGive={(to) => give(prop.name, to)} />;
        return <Words key={prop.name} name={prop.name} value={String(value)} onGive={(to) => give(prop.name, to)} />;
      })}
      {contract.states.length > 0 && <Choice name="state" value={shown.state} options={["default", ...contract.states]} onGive={(state) => onShow({ ...shown, state })} />}
    </div>
  );
}

/** The code for what is shown, to take along. */
function Usage({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => setCopied(false), [code]);
  return (
    <div className="usage">
      <code tabIndex={0} role="region" aria-label="The code for what is shown">{code}</code>
      <button type="button" aria-label={copied ? "Copied" : "Copy the code"} title="Copy the code" onClick={() => void navigator.clipboard.writeText(code).then(() => setCopied(true))}>{copied ? <Check weight="bold" aria-hidden="true" /> : <Copy aria-hidden="true" />}</button>
    </div>
  );
}

/** `waiting`: the page as it is before its scripts are there (shell.tsx). */
export function App({ first, waiting = false }: { first: First; waiting?: boolean }) {
  const work = useWork(first);
  const { state, desks } = work;
  const [name, setName] = useState(() => addressed()?.[0] ?? FIRST);
  const [shownOf, setShown] = useState<Record<string, Shown>>({});
  const [side, setSide] = useState<Side>("code");
  const [every, setEvery] = useState(false);
  const [byOf, setBy] = useState<Record<string, string | undefined>>({});
  const [jump, setJump] = useState<{ n: number; file?: string; line?: number }>({ n: 0 });
  const [threw, setThrew] = useState<string>();
  const [rung, setRung] = useState<{ n: number; parts: string[]; tones: Partial<Record<Side, Tone>> }>();
  const [arriving, setArriving] = useState(false);
  const desk = desks[name]!;
  const piece = LIBRARY[name]!;
  const busy = work.busy[name] ?? "";
  const shown = shownOf[name] ?? { props: piece.start, state: "default" };
  const show = (next: Shown) => setShown((all) => ({ ...all, [name]: next }));
  const set = setOf(state, name);
  const worth = useMemo(() => worths(state.files), [state.files[TOKENS]]);

  const file = `contracts/${name.toLowerCase()}.contract.json`;
  const base = `contracts/.base/${name.toLowerCase()}.json`;
  const own = useMemo(() => readable(state.files[file]!), [state.files, file]);
  // An instance in the set is drawn from the set it comes from, as that set stands now.
  const within = useMemo(() => ({ sets: state.figma.sets, contractOf: (one: string) => readable(state.files[`contracts/${one.toLowerCase()}.contract.json`] ?? "") }), [state]);
  const good = useRef<Record<string, Contract>>({});
  if (own) good.current[name] = own;
  // The contract as the last run left it has every name there is. Where a run could not give one, the page goes by the one it started with.
  const contract = desk.said.contract ?? first.said[name]!.contract!;
  const has = desk.said.props?.length ? desk.said.props : first.said[name]!.props!;
  const asked = inCode(shown, contract, has);
  const variant = useMemo(() => set && inFigma(shown, own ? [contract, own] : [contract], set), [set, shown, contract, own]);
  const says = useMemo(() => ({ ...(own ? instanceOf(shown, own) : {}), ...instanceOf(shown, contract) }), [shown, contract, own]);
  // The option the stages show may be one the contract's file does not have yet.
  const gone = own?.props.find((prop) => { const told = contract.props.find((one) => one.name === prop.name); return told && optionsOf(prop).length && !optionsOf(prop).includes(String(valueOf(shown, told))); });
  const lacks = gone && `It has no ${gone.name} "${String(shown.props[gone.name])}", so this is ${gone.name} "${String(valueOf(shown, gone))}"`;
  const width = parseFloat(String(contract.anatomy?.root?.styles?.["shown-width"])) || 320;
  const grid = useMemo(() => (every && set ? gridOf(set, byOf[name]) : undefined), [every, set, byOf, name]);
  const told = {
    items: grid ? grid.rows.flatMap(({ variants }) => variants.flatMap((one) => { if (!one) return []; const at = ofVariant(shown, contract, one); return [{ props: { ...piece.also, ...inCode(at, contract, has).props }, state: at.state }]; })) : [{ props: { ...piece.also, ...asked.props }, state: shown.state }],
    columns: grid?.columns.length || 1, width, most: MOST[piece.level], acts: piece.acts ?? {}, focused: first.focused,
  };

  const parts = useMemo(() => madeOf(state.files, name), [state.files, name]);
  const places = useMemo(() => usedIn(state.files, name), [state.files, name]);
  // What it is made of stands beside its own files once it was changed: the difference may come from there.
  const borrowed = useMemo(() => allIn(state.files, name).flatMap((one) => Object.keys(state.files).filter((each) => each.startsWith(`src/${one}/`) && state.files[each] !== desk.agreed.files[each])), [state.files, desk.agreed, name]);
  const sources = [...Object.keys(state.files).filter((one) => one.startsWith(`src/${name}/`)).sort((a, b) => (a.endsWith(".css") ? -1 : b.endsWith(".css") ? 1 : 0)), ...borrowed];
  const lines = useMemo(() => Object.fromEntries([...sources, TOKENS, file].map((one) => [one, linesOf(one, state, desk)])), [state.files, desk, name]);
  const variants = useMemo(() => variantsOf(set, desk), [set, desk]);
  const marks: Record<Side, Marked | undefined> = { code: sideMark([...sources, TOKENS].map((one) => lines[one]!)), contract: sideMark([lines[file]!]), figma: sideMark([variants]) };
  const touched = SIDES.some((one) => marks[one]);
  const before = desk.written?.files[file] ?? desk.agreed.files[file]!;
  const was = useMemo(() => (before === state.files[file] ? undefined : readable(before)), [before, state.files, file]);

  // A linked situation is played: the change, and then the sync or the side that wins.
  const { visit, open } = work;
  const go = useCallback((to: string, place: string) => {
    setName(to);
    setThrew(undefined);
    const known = TRIES[to]!.find((one) => one.slug === place.split("/")[0]);
    setShown((all) => ({ ...all, [to]: { props: { ...LIBRARY[to]!.start, ...known?.show }, state: "default" } }));
    if (!known || !able) return;
    setSide(known.side === "conflict" ? "contract" : known.side);
    setJump(({ n }) => ({ n: n + 1 }));
    void visit(to, place);
  }, [visit]);
  useEffect(() => {
    if (waiting) return;
    const at = addressed();
    if (at) go(...at);
    const moved = () => { const next = addressed(); if (next) go(...next); };
    addEventListener("hashchange", moved);
    return () => removeEventListener("hashchange", moved);
  }, []);
  const turnTo = (to: string) => { setName(to); setThrew(undefined); setRung(undefined); if (able) open(to); };
  const place = `#${name.toLowerCase()}${desk.place && `/${desk.place}`}`;
  useEffect(() => { if (location.hash !== place && (location.hash || desk.place || name !== FIRST)) history.replaceState(null, "", place); }, [place]);

  // What the tool just said is shown where it is: a ring around the part in each stage, and the marks, in the order the change travels.
  const last = useRef<Desk>(desk);
  useEffect(() => {
    const from = last.current;
    last.current = desk;
    if (desk.said === from.said || waiting) return;
    const { moves } = desk.said.moves.length && !desk.wrote ? desk.said : from.said;
    if (desk.wrote && desk.wrote.length) {
      setArriving(true);
      setTimeout(() => setArriving(false), 1400);
      setJump(({ n }) => ({ n: n + 1 }));
    }
    const moved = partsMoved(contract, shown, moves);
    const tones = Object.fromEntries(SIDES.flatMap((one) => (marks[one] && (desk.wrote ? desk.wrote.includes(one) : marks[one] === "changed") ? [[one, marks[one]]] : [])));
    if (moved.length) setRung((now) => ({ n: (now?.n ?? 0) + 1, parts: moved.length > 3 ? ["root"] : moved, tones }));
  }, [desk]);
  const ringIn = (which: Side) => (rung?.tones[which] ? { n: rung.n, tone: rung.tones[which] } : undefined);

  const locked = Object.values(work.busy).includes("syncing") || !able || waiting;
  const write = (path: string) => (text: string) => void work.change({ ...state, files: { ...state.files, [path]: text } }, name);
  // One that is made already stays in reach of the keyboard, or the focus is lost with the press that made it.
  const attempt = ({ make, slug, show: to }: Try) => {
    const next = make(state);
    if (!next || next === "made") return;
    void work.change(next, name, slug);
    if (to) show({ ...shown, props: { ...shown.props, ...to } });
    setJump(({ n }) => ({ n: n + 1 }));
  };
  const does = (what: Do) => {
    if ("sync" in what) return void work.ask({ command: "sync", apply: true, name, ...what.sync });
    if ("again" in what) return void work.ask({ command: "status", name });
    if ("open" in what) return turnTo(what.open);
    setSide(what.goto.file === file ? "contract" : "code");
    setJump(({ n }) => ({ n: n + 1, ...what.goto }));
  };
  const onProblem = useCallback((problem: string | undefined) => setThrew(problem), []);
  const tries = (which: Try["side"]) => TRIES[name]!.filter((one) => one.side === which && !one.unlisted).map((one) => {
    const next = one.make(state);
    const made = next === "made";
    const takes = made ? "Made" : next ? one.to : "not now";
    const id = `${name}-${one.slug}`;
    return (
      <Fragment key={one.slug}>
        <button type="button" aria-describedby={id} disabled={locked} aria-disabled={made || !next} onClick={() => attempt(one)}>{one.label}{made ? <Check weight="bold" aria-hidden="true" /> : <code aria-hidden="true">{takes}</code>}</button>
        <span id={id} className="unseen">{takes}</span>
      </Fragment>
    );
  });
  // What changed in a component this one holds: the innermost such one, whose own files it is, and not one that only holds it in turn.
  const old = allIn(state.files, name).filter((one) => isOld(one, desks[one]!, state));
  const held = old.find((one) => !allIn(state.files, one).some((inner) => old.includes(inner)));
  const standing = waiting ? LOADING : !able ? UNABLE : standingOf({ desk, start: first.said[name]!, name, files: state.files, worth, busy, cold: work.cold, problem: work.problems[name], touched, held });
  const meant = standing.tone === "plain" ? [] : desk.wrote?.length ? desk.wrote : standing.tone === "agrees" ? SIDES : SIDES.filter((one) => marks[one] === "changed");
  /** Something about it waits: it differs, or what it is made of changed since the tool read it. */
  const waits = (one: string) => desks[one]!.said.code !== 0 || (one !== name && isOld(one, desks[one]!, state));

  const editor = (path: string, kind: "css" | "tsx" | "json") => <Editor label={path} value={state.files[path]!} kind={kind} readOnly={locked} lines={lines[path]!} go={jump.file === path ? jump : undefined} onChange={write(path)} />;
  const word = (which: Side) => marks[which] && <span className={`word ${marks[which]}`}>{SAID[marks[which]]}</span>;
  const pane = (which: Side, about: ReactNode, offered: ReactNode, text: ReactNode) => (
    <section className={`pane ${which}`} data-open={side === which} aria-labelledby={`${which}-title`} style={{ "--turn": desk.wrote ? desk.wrote.indexOf(which) : 0 } as React.CSSProperties}>
      <div className="head">
        <h2 id={`${which}-title`}><Mark on={[which]} />{TITLES[which]}</h2>
        <p>{about}</p>
        {word(which)}
      </div>
      <div className="tries" role="group" aria-label={`Changes to try: ${TITLES[which]}`}>{offered}</div>
      <div className="text">{text}</div>
    </section>
  );
  const links = (label: string, all: string[]) => all.length > 0 && <p className="links"><span>{label}</span>{all.map((one) => <button key={one} type="button" onClick={() => turnTo(one)}>{one}</button>)}</p>;
  const wrong = desk.broken ?? threw;
  return (
    <div className="app">
      <nav className="library" aria-label="Library">
        {LEVELS.map((level) => {
          const all = NAMES.filter((one) => LIBRARY[one]!.level === level);
          return (
            <section key={level} aria-label={level}>
              <h2>{level}<span>{all.length}</span></h2>
              <ul>{all.map((one) => <li key={one}><button type="button" aria-current={one === name} onClick={() => turnTo(one)}>{one}{waits(one) && <b className="dot changed"><span className="unseen">, something waits</span></b>}</button></li>)}</ul>
            </section>
          );
        })}
      </nav>
      <div className="desk">
        <div className="intro">
          <h1>{name}</h1>
          <label className="jump"><span className="unseen">Component</span><Select value={name} onChange={({ target }) => turnTo(target.value)}>{LEVELS.map((level) => <optgroup key={level} label={level}>{NAMES.filter((one) => LIBRARY[one]!.level === level).map((one) => <option key={one}>{one}</option>)}</optgroup>)}</Select></label>
          <p>{piece.about}</p>
          {links("Made of", parts)}
          {links("Used in", places)}
          <p className="unscripted">This page runs the tool in your browser, and that needs JavaScript. Without it you can read one component, its contract and its set.</p>
        </div>
        <Pick contract={contract} shown={shown} onShow={show} />
        <div className={`bench${arriving ? " arriving" : ""}`} onPointerMove={able ? work.ready : undefined} onFocus={able ? work.ready : undefined}>
          <div className="switch" role="group" aria-label="Which side is shown">
            {SIDES.map((which) => <button key={which} type="button" aria-pressed={side === which} onClick={() => setSide(which)}><i aria-hidden="true" />{TITLES[which]}{marks[which] && <b className={marks[which]}><span className="unseen">: {SAID[marks[which]]}</span></b>}</button>)}
          </div>
          <div className="stages" data-level={piece.level} key={name}>
            <section className="stage code" data-open={side === "code"} aria-labelledby="react-title">
              <div className="head">
                <h2 id="react-title"><Atom aria-hidden="true" />React</h2>
                <p>Live: press it, type in it</p>
                {(set?.variants.length ?? 0) > 1 && <div className="views" role="group" aria-label="How much is shown"><button type="button" aria-pressed={!every} onClick={() => setEvery(false)}>One</button><button type="button" aria-pressed={every} onClick={() => setEvery(true)}>Every variant</button></div>}
              </div>
              <div className="ground">
                <Stage name={name} bundle={desk.bundle} told={told} onAct={(prop, value) => show({ ...shown, props: { ...shown.props, [prop]: value as Value } })} ringed={ringIn("code") && { ...ringIn("code")!, ring: rung!.parts.map((part) => wayTo(contract, part).selectors) }} onProblem={onProblem} />
                {wrong ? <p className="stale">The last picture that worked.{threw && !desk.broken && ` Now it stops: ${threw}`}</p> : asked.lacks && !every && <p className="over">The component has {asked.lacks}.</p>}
              </div>
              <Usage code={usageOf(name, { ...piece.also, ...asked.props }, has)} />
            </section>
            <section className="stage figma" data-open={side === "figma"} aria-labelledby="canvas-title">
              {set && (
                <Sets.Provider value={within}>
                <Canvas set={set} variant={variant} says={says} pictures={first.pictures} marks={variants} by={byOf[name]} onBy={(by) => setBy((all) => ({ ...all, [name]: by }))} onPick={(one) => show(ofVariant(shown, contract, one))} ringed={ringIn("figma") && { ...ringIn("figma")!, ways: rung!.parts.map((part) => wayTo(contract, part).layers.map((one) => `/${one}`).join("")) }}
                  head={(tools) => <div className="head"><h2 id="canvas-title"><FigmaLogo aria-hidden="true" />Figma</h2><p>A stand-in, not a Figma file</p>{tools}</div>}>
                  {!variant && <p className="over note">The set has no variant for this combination.</p>}
                </Canvas>
                </Sets.Provider>
              )}
              <div className="usage"><code>{variant && Object.keys(variant.values).length ? Object.entries(variant.values).map(([property, value]) => `${property}=${value}`).join(", ") : name}</code><span>{set?.variants.length === 1 ? "1 variant" : `${set?.variants.length ?? 0} variants`}</span></div>
            </section>
          </div>
          <div className="panes" key={`${name} texts`}>
            {pane("code", "What a developer edits", tries("code"), <Tabs label="The component's files" jump={jump} tabs={[
              ...sources.map((one) => ({ name: one.split("/").at(-1)!, file: one, mark: sideMark([lines[one]!]), body: () => editor(one, one.endsWith(".css") ? "css" : "tsx") })),
              { name: "tokens.css", file: TOKENS, mark: sideMark([lines[TOKENS]!]), body: () => editor(TOKENS, "css") },
            ]} />)}
            {pane("contract", lacks ?? "What both are held to", <>{tries("contract")}{tries("conflict")}</>, <Tabs label="The contract" jump={jump} tabs={[
              { name: "In words", mark: marks.contract, body: () => <div className="worded">{!own && <p className="stale">What it said before. The file cannot be read now.</p>}<FactList contract={own ?? good.current[name] ?? contract} shown={shown} moves={own && !desk.broken && !desk.said.unseen ? desk.said.moves : []} was={own && was} by={marks.contract} worth={worth} /></div> },
              { name: file.split("/").at(-1)!, file, mark: marks.contract, body: () => editor(file, "json") },
              { name: "last agreed copy", fixed: true, body: () => <Editor label={`${base}, read only`} value={state.files[base]!} kind="json" readOnly lines={{}} /> },
            ]} />)}
            {pane("figma", "What a designer edits", tries("figma"), set && <SetPanel name={name} state={state} set={set} variant={variant} marks={variants} locked={locked} jump={jump} onChange={(next) => void work.change(next, name, "")} />)}
          </div>
          <Bar standing={standing} rests={!touched && !desk.wrote} sides={meant} busy={busy !== ""} onDo={does} onUndo={!waiting && work.past[name]?.length && !locked ? () => work.undo(name) : undefined} onReset={!waiting && work.past[name]?.length && !locked ? () => { work.reset(name); setShown((all) => ({ ...all, [name]: { props: piece.start, state: "default" } })); setThrew(undefined); } : undefined} />
          <Report command={desk.command} lines={desk.said.lines} name={name} />
        </div>
        <About />
      </div>
    </div>
  );
}
