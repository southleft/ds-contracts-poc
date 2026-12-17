// What the page holds, and when it asks the tool. A change is followed by `dsc status`, once a person has stopped typing.
import type { FigmaSet, Side } from "@dsc/core";
import { useCallback, useMemo, useReducer, useRef, useState } from "react";
import type { Command, Said } from "../engine";
import type { State } from "../worker";
import type { Lines } from "./Editor";
import { Stopped, preview, run, warm } from "./ask";
import { setOf } from "./figma";
import { NAMES, allIn } from "./library";
import { newLines, newVariants } from "./marks";
import type { Mark } from "./marks";
import { TRIES } from "./tries";

export interface First {
  state: State;
  said: Record<string, Said>;
  stages: Record<string, { js: string; css: string }>;
  pictures: Record<string, string>;
  /** What the reader asks the focus of, where there is one in the component (0128). */
  focused: string;
}
/** How a surface stood before something, to tell what is new in it. What is not named is not told. */
interface Before {
  files: Record<string, string>;
  set?: FigmaSet;
}
export interface Desk {
  said: Said;
  /** What the page held when the tool said it. */
  of: State;
  command: string;
  bundle: { js: string; css: string };
  /** The code did not build: what the bundler said. */
  broken?: string;
  /** When the three last agreed, and before the last sync wrote. */
  agreed: Before;
  written?: Before;
  /** The sides the last sync wrote to. Gone with the next change. */
  wrote?: Side[];
  /** The situation's name in the address: "padding", "padding/synced". Empty where a person typed, or where there is none. */
  place: string;
}
/** What Undo goes back to. */
interface Step extends Before {
  desk: Desk;
  /** The desk says what the tool said of this state, and not of one before it. */
  fresh: boolean;
  /** The files this step changed. Some may be of a component it is made of. */
  touched: Set<string>;
}
const before = (state: State, name: string): Before => ({ files: state.files, set: setOf(state, name) });
const told = ({ command, name, apply, prefer, allowDelete }: Command) => `dsc ${command} ${name}${apply ? " --apply" : ""}${prefer ? ` --prefer ${prefer}` : ""}${allowDelete ? " --allow-delete" : ""}`;
const contractOf = (name: string) => `contracts/${name.toLowerCase()}.contract.json`;
const ownOf = (name: string) => (file: string) => file.startsWith(`src/${name}/`) || file === contractOf(name) || file === `contracts/.base/${name.toLowerCase()}.json`;
const otherFiles = (was: State["files"], now: State["files"]) => [...new Set([...Object.keys(was), ...Object.keys(now)])].filter((file) => was[file] !== now[file]);
/** Something the tool reads for this component is other than it was when the tool last did: its own files and set, or a component it is made of. */
export function isOld(name: string, { of }: Desk, state: State): boolean {
  if (of === state) return false;
  const within = allIn(state.files, name).map((one) => `src/${one}/`);
  return otherFiles(of.files, state.files).some((file) => ownOf(name)(file) || within.some((one) => file.startsWith(one))) || moved(of.files, state.files).some((token) => [name, ...allIn(state.files, name)].some((one) => state.files[contractOf(one)]?.includes(`{${token}}`))) || newVariants(setOf(of, name), setOf(state, name)).length > 0;
}
/** The tokens whose value in tokens.css is other than it was (0161). A component whose contract names one is read again. */
function moved(was: State["files"], now: State["files"]): string[] {
  if (was["src/tokens.css"] === now["src/tokens.css"]) return [];
  const values = (text = "") => new Map([...text.matchAll(/^\s*--([\w-]+):\s*([^;]+);/gm)].map(([, token, value]) => [token!, value!.trim()]));
  const [before, after] = [values(was["src/tokens.css"]), values(now["src/tokens.css"])];
  return [...new Set([...before.keys(), ...after.keys()])].filter((token) => before.get(token) !== after.get(token));
}
/** The sides whose text or set is other than it was. The last agreed copy is the tool's own note and no side. */
function othersIn(name: string, was: State, now: State): Side[] {
  const files = (own: (file: string) => boolean) => [...new Set([...Object.keys(was.files), ...Object.keys(now.files)])].some((file) => own(file) && was.files[file] !== now.files[file]);
  return [...(files((file) => file === contractOf(name)) ? ["contract" as const] : []), ...(files((file) => file.startsWith(`src/${name}/`)) ? ["code" as const] : []), ...(newVariants(setOf(was, name), setOf(now, name)).length ? ["figma" as const] : [])];
}

export function useWork(first: First) {
  const [, draw] = useReducer((n: number) => n + 1, 0);
  const start = useCallback((name: string): Desk => ({ said: first.said[name]!, of: first.state, command: `dsc status ${name}`, bundle: first.stages[name]!, agreed: before(first.state, name), place: "" }), [first]);
  const held = useRef<{ state: State; desks: Record<string, Desk>; past: Record<string, Step[]> }>(null);
  held.current ??= { state: first.state, desks: Object.fromEntries(Object.keys(first.said).map((name) => [name, start(name)])), past: {} };
  const now = held.current;
  const [busy, setBusies] = useState<Record<string, "" | "reading" | "syncing">>({});
  const [cold, setCold] = useState(true);
  const [problems, setProblems] = useState<Record<string, string | undefined>>({});
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const turns = useRef<Record<string, number>>({});

  const does = useMemo(() => {
    const setBusy = (name: string, is: "" | "reading" | "syncing") => setBusies((all) => ({ ...all, [name]: is }));
    const setProblem = (name: string, problem?: string) => setProblems((all) => ({ ...all, [name]: problem }));
    const put = (name: string, desk: Partial<Desk>) => { now.desks[name] = { ...now.desks[name]!, ...desk }; draw(); };
    const stop = (name: string) => { clearTimeout(timers.current[name]); delete timers.current[name]; return (turns.current[name] = (turns.current[name] ?? 0) + 1); };
    const keep = (name: string) => (now.past[name] = [...(now.past[name] ?? []), { ...before(now.state, name), desk: now.desks[name]!, fresh: !isOld(name, now.desks[name]!, now.state), touched: new Set<string>() }].slice(-30));
    const touch = (name: string, from: State, to: State) => otherFiles(from.files, to.files).forEach((file) => now.past[name]!.at(-1)?.touched.add(file));
    /** Puts one component back as it stood. The others, and the variables a sync made, stay. `touched`: the files of others that go back with it. */
    const back = (name: string, { files, set }: Before, desk: Desk, touched = new Set<string>()) => {
      stop(name);
      const own = (file: string) => ownOf(name)(file) || touched.has(file);
      const { state: was } = now;
      now.state = { files: { ...Object.fromEntries(Object.entries(was.files).filter(([file]) => !own(file))), ...Object.fromEntries(Object.entries(files).filter(([file]) => own(file))) }, figma: { ...was.figma, sets: was.figma.sets.map((one) => (one.name === name ? set! : one)) } };
      setBusy(name, "");
      setProblem(name);
      now.desks[name] = desk;
      draw();
    };
    const show = async (name: string, turn: number) => {
      const got = await preview(now.state.files, name).then((bundle) => ({ bundle, broken: undefined }), (error: Error) => { if (error instanceof Stopped) throw error; return { broken: error.message }; });
      if (turns.current[name] === turn) put(name, got);
    };
    /** Runs one command on what the page holds. */
    const ask = async (command: Command) => {
      const { name } = command;
      const turn = stop(name);
      const from = now.state;
      setBusy(name, command.apply ? "syncing" : "reading");
      setProblem(name);
      try {
        if (!command.apply) await show(name, turn);
        const { state: next, said } = await run(from, command);
        setCold(false);
        if (turns.current[name] !== turn) return;
        if (command.apply) {
          keep(name);
          const { place } = now.desks[name]!;
          now.state = next;
          touch(name, from, next);
          put(name, { said, of: next, command: told(command), written: before(from, name), wrote: othersIn(name, from, next), place: place && `${place.split("/")[0]}/${command.prefer ?? "synced"}` });
          await show(name, turn);
        } else put(name, { said, of: from, command: told(command) });
      } catch (error) {
        if (turns.current[name] === turn) setProblem(name, (error as Error).message);
      } finally {
        if (turns.current[name] === turn) setBusy(name, "");
      }
    };
    /** A person changed something. `place`: it was one of the changes on offer, and the tool is asked at once, not after a pause in typing. */
    const change = (next: State, name: string, place?: string) => {
      const { said, written, wrote, agreed, place: at } = now.desks[name]!;
      const { state: was } = now;
      const done = wrote !== undefined && said.code === 0;
      // One step back for a run of typing.
      if (place !== undefined || !timers.current[name]) keep(name);
      stop(name);
      // What the last sync wrote stays marked while something waits, except where the person changed it themself.
      const files = Object.fromEntries(Object.entries(written?.files ?? {}).filter(([file]) => next.files[file] === was.files[file]));
      now.state = next;
      touch(name, was, next);
      put(name, { wrote: undefined, agreed: done ? before(was, name) : agreed, written: done || !written ? undefined : { files, ...(next.figma === was.figma ? { set: written.set } : {}) }, place: place && !at && now.past[name]!.length === 1 ? place : "" });
      return place === undefined ? void (timers.current[name] = setTimeout(() => void ask({ command: "status", name }), 500)) : ask({ command: "status", name });
    };
    /** To the start, with what it is made of: a change to one of those may be what it differs by. */
    const reset = (name: string) => {
      [...allIn(first.state.files, name), name].forEach((one) => { now.past[one] = []; back(one, before(first.state, one), start(one)); });
      // What used it and stands as at the start again needs no reading.
      for (const one of NAMES) if (!now.past[one]?.length && !isOld(one, start(one), now.state)) now.desks[one] = start(one);
      draw();
    };
    const undo = (name: string) => { const step = now.past[name]?.pop(); if (!step) return; back(name, step, step.desk, step.touched); if (!step.fresh) void ask({ command: "status", name }); };
    /** A person comes to a component. One whose parts changed since the tool read it is read again. */
    const open = (name: string) => { if (isOld(name, now.desks[name]!, now.state) && !timers.current[name]) void ask({ command: "status", name }); };
    /** Goes to a situation by its address: the change, and then the sync or the side that wins. */
    const visit = async (name: string, place: string) => {
      const [slug, then] = place.split("/");
      reset(name);
      const next = TRIES[name]!.find((one) => one.slug === slug)?.make(now.state);
      if (!next || next === "made") return;
      const turn = change(next, name, slug!);
      await turn;
      const { said, place: at } = now.desks[name]!;
      if (then && at === slug) await ask({ command: "sync", apply: true, name, ...(said.held ? { allowDelete: true } : {}), ...(then === "synced" ? {} : { prefer: then as Side }) });
    };
    return { ask, change, open, reset, undo, visit };
  }, [first, now, start]);

  /** Loads the tool ahead of the first change. The page asks for it once somebody reaches for something, not before: it is large. */
  const ready = useCallback(() => void warm().then(() => setCold(false), () => undefined), []);
  return { state: now.state, desks: now.desks, past: now.past, busy, cold, problems, ready, ...does };
}

/** The lines of a file that a person changed since all agreed, and those the last sync wrote. */
export function linesOf(file: string, state: State, { agreed, written }: Desk): Lines {
  const now = state.files[file] ?? "";
  const followed = written?.files[file] === undefined ? [] : newLines(written.files[file], now);
  return { followed, changed: newLines(agreed.files[file] ?? "", now).filter((line) => !followed.includes(line)) };
}
export function variantsOf(set: FigmaSet | undefined, { agreed, written }: Desk): Record<Mark, string[]> {
  const followed = written?.set ? newVariants(written.set, set) : [];
  return { followed, changed: newVariants(agreed.set, set).filter((id) => !followed.includes(id)) };
}
/** What happened to a side as a whole. A person's change counts before what sync wrote there. */
export const sideMark = (marks: Partial<Record<Mark, unknown[]>>[]): Mark | undefined => (marks.some((one) => one.changed?.length) ? "changed" : marks.some((one) => one.followed?.length) ? "followed" : undefined);
