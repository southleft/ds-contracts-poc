// Reads all three sides for each contract, decides, and (with apply) writes.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { FIRST_MODE, withNone, trueByDefault, RESTING, SHOWN_WIDTH, Z_ORDER, askedOf, atItsWidths, cellKey, cells, cover, drawingsIn, emptyBase, evaluate, families, linesWanted, judged, addr, parts as parted, formatBase, formatContract, isSwitch, isToken, keptOn, leavable, slotOf, swapOnly, lookAddr, lookParts, nearOf, ownerOf, parseContract, partsOf, pictured, proves, reachFor, renderPlan, rested, rulesOf, shownWords, showsText, spaceOf, swapsWanted, tokenOf, tokensOf, withTokens, withWidths, wordless, withPaths } from "@dsc/core";
import type { LineWanted, Stood, ApplyItem, ApplyTarget, Base, CodeComponent, CodeEdit, CodeTokens, Contract, Evaluation, FigmaFile, FigmaPicture, FigmaSet, Names, Others, Part, RawLook, RawNode, ReadItem, ReadTarget, RenderJob, SetName, Side, TokenDecision, VariableWrite } from "@dsc/core";
import { CONFIG_FILE, inside } from "./config";
import type { Config } from "./config";
import { loadProject, readComponent } from "./react/read-props";
import type { Project } from "./react/read-props";
import { SAME } from "./react/pictures";
import { plain, renderLooks } from "./react/render";
import { opLines } from "./report";
import { textsOf, wordPlaces, wordsFor, type Worded } from "./react/add-classes";
import { blocksFor, blocksOf, stylePlaces, type Styled } from "./react/add-styles";
import { placesFor, shorter, waysFor, type Added, type Put } from "./react/add-lines";
import { classesOf, ownScripts, placesIn, type ScriptPlace } from "./react/script-places";
import { named, ownSheets, placesOf, SHEET, withSwaps } from "./react/swap";
import type { Place } from "./react/swap";
import { drawnAs, holdTokens } from "./tokens";
import type { TokenReport } from "./tokens";
import { THERE, applyEdits, createComponent, cssValue, declarationsOf, lineFor, phrase, placeOf, sheetText, unplanned, written } from "./react/write-props";

/** The one way to reach Figma: the plugin, over the bridge. Tests put a stand-in here. */
export interface FigmaLink {
  fileName: string;
  /** `fonts`: the font families the answer should list the styles of. `page`: a page whose sets the answer should list. */
  read(targets: ReadTarget[], fonts: string[], page?: string): Promise<{ items: ReadItem[]; file: FigmaFile; sets?: SetName[] }>;
  /** `names`: the names the setup file declares. The plugin notes them on the sets it writes to. */
  apply(page: string, targets: ApplyTarget[], names?: Names): Promise<{ items: ApplyItem[]; file: FigmaFile }>;
  /** Each variant of a set as a picture (0162), of `count` to wait for. */
  pictures?(nodeId: string, count: number): Promise<FigmaPicture[]>;
  /** The files behind pictures, by their hash, as base64 (0206). */
  images?(hashes: string[]): Promise<Record<string, string>>;
  /** Gives variables new values (0161). */
  tokens?(writes: VariableWrite[]): Promise<{ refused: { at: number; why: string }[]; file: FigmaFile }>;
  close(): void;
}
export type Connect = (fileKey: string) => Promise<FigmaLink>;
/** The one way to see how components look in code: rendered in a browser. Tests may put a stand-in here. */
export type Render = typeof renderLooks;

/** What happened with one contract. */
export interface Item {
  name: string;
  /** The contract file, relative to the config folder. */
  path: string;
  /** Why nothing was compared or written for it. */
  blocked?: string;
  /** Things only the owner can settle. */
  notes: string[];
  /** The sides that were not read at all, and why. */
  unread: Partial<Record<Side, string>>;
  /** Figma has no component set for it yet; sync makes one. */
  create: boolean;
  evaluation?: Evaluation;
  /** Written in this run. */
  did: string[];
  /** Left for a person to do. */
  todo: string[];
  /** What --apply would write. */
  would: string[];
  /** The facts whose conflict --prefer settled in this run, and for which side. */
  settled?: { side: Side; facts: Set<string> };
  /** The values of the look a token swap changes in code, where a render proved the swap. */
  swapped?: Set<string>;
  /** The font families its code names first that this machine does not have. */
  lacks?: string[];
  asked?: string[];
  fetched?: string[];
  /** The text props that are no words by default with which code renders other elements than with none (0108). */
  mute?: string[];
  /** How its variants look beside it, where the facts agree (0162): how many were held, and the combinations that look different. Or why none was. */
  pictures?: { held: number; off: string[]; lettered: boolean } | { why: string };
}
export interface Result {
  items: Item[];
  /** The Figma file's name when it was read, otherwise why it was not. Failed: it should have been read. */
  figma: { name?: string; reason?: string; failed?: boolean };
  /** The values of the tokens the contracts name (0161), where Figma and code were both read. */
  tokens?: TokenReport;
}
export interface Options {
  targets: string[];
  apply: boolean;
  allowDelete: boolean;
  /** True to read Figma; otherwise the reason this command does not. */
  figma: true | string;
  /** Contracts that are not on disk yet (generate). */
  fresh?: { path: string; contract: Contract }[];
  /** The side whose value settles a conflict (`--prefer`). */
  prefer?: Side;
  /** Figma is read and nothing is written to it (generate --from figma). */
  onlyRead?: boolean;
  /** This is `dsc sync`, the one command that writes code's files: token swaps are tried, and a new component is written for a contract that names none. */
  sync?: boolean;
}

interface Work extends Item {
  contract?: Contract;
  base: Base;
  code: CodeComponent | null;
  /** The component as the browser rendered it. Null when it was not; `noLook` then says why. */
  raw: RawLook | null;
  noLook?: string;
  /** React's own `children` is being tried for a new contract: the first render decides whether it stays (0064). */
  lent?: boolean;
  /** That reason is the component's own: it does not build, or throws on the page. Else the reader could not read (no browser, too many mounts). */
  unbuilt?: boolean;
  set: FigmaSet | null;
  dirty: boolean;
  /** A contract that is not on disk yet: the files this run makes for it, which it has still to write for the first time. */
  fresh?: Set<string>;
  /** The look addresses this run has written to Figma. */
  drawn: string[];
  /** How many of the set's layers got no part, as it was said when the parts were proposed from Figma in this run. */
  left?: string;
  /** Why the setup file's width is not declared for it (0050). Said to the end of the run that found it. */
  unfit?: string;
  /** What this run has already sent or tried, so that a second round does not do it again. */
  tried: string[];
  /** Figma did not take what this run sent for it. Nothing more is sent for it in this run. */
  halted?: boolean;
  /** Every contract of the folder, those this run was not asked for too (0167). */
  folder?: Work[];
  /** The project's stylesheets and scripts in the component's bundle, less the stylesheets the setup names for every component. */
  sheets?: string[];
  scripts?: string[];
  /** The tool wrote this component in this run. `sheet`: its stylesheet, still without declarations. `undo` takes both away again. `kept`: a contract that names the file is on disk. */
  /** `said`: every line this run made about the component, so that all of them go with it where it is taken away again. */
  written?: { file: string; sheet?: string; undo(): void; before: Contract; kept?: boolean; said: string[] };
  /** The token swaps a render proved, which are still to be written: the values they move, and what is left for a person once they are written. */
  swaps?: { places: ScriptPlace[]; moved: string[]; rest: CodeEdit[]; texts: Map<string, string> };
}

const SUFFIX = ".contract.json";
/** Paired with a set, but the contract does not say in which file. */
const unfiled = (work: Work) => work.set !== null && !work.contract!.bindings.figma?.fileKey;
const message = (error: unknown) => (error as Error).message;

/** Every contract file in the contracts folder, read as far as it can be. */
export function listContracts(config: Config): { path: string; contract?: Contract; problem?: string }[] {
  const dir = path.join(config.root, config.contracts);
  const names = existsSync(dir) ? readdirSync(dir).filter((name) => name.endsWith(SUFFIX)).sort() : [];
  return names.map((name) => {
    const rel = path.posix.join(config.contracts, name);
    try {
      return { path: rel, contract: parseContract(readFileSync(path.join(dir, name), "utf8"), rel) };
    } catch (error) {
      return { path: rel, problem: message(error).slice(rel.length + 1).trim().replace(/\n\s*/g, "; ") };
    }
  });
}

const baseRel = (config: Config, item: Item) => path.posix.join(config.contracts, ".base", `${path.basename(item.path, SUFFIX)}.json`);
const baseFile = (config: Config, item: Item) => path.join(config.root, baseRel(config, item));

function load(config: Config, options: Options): Work[] {
  const blank = (rel: string): Work => ({
    name: rel, path: rel, notes: [], unread: {}, did: [], todo: [], would: [],
    base: emptyBase(""), code: null, raw: null, set: null, create: false, dirty: false, drawn: [], tried: [],
  });
  const works = listContracts(config).map((found): Work => ({ ...blank(found.path), contract: found.contract, blocked: found.problem }));
  for (const fresh of options.fresh ?? []) works.push({ ...blank(fresh.path), contract: fresh.contract, dirty: true });
  for (const work of works) {
    if (!work.contract) continue;
    work.name = work.contract.name;
    work.base = emptyBase(work.contract.id);
    const file = baseFile(config, work);
    // A contract written for the first time starts from nothing, whatever an older last agreed copy says: one left behind by a contract
    // that was deleted is replaced. The contract's own file is new, and so is a copy that was not there: neither is written over a file.
    if (work.dirty) work.fresh = new Set([work.path, ...(existsSync(file) ? [] : [baseRel(config, work)])]);
    if (work.dirty || !existsSync(file)) continue;
    try {
      const base = JSON.parse(readFileSync(file, "utf8")) as Base;
      if (base.base !== 1 || typeof base.facts !== "object" || !base.figma?.props || !base.figma.variants) throw new Error("wrong shape");
      // A copy from before the setup file named a stand-in holds Figma at the stand-in. That is no change a designer made (0065).
      work.base = base.look ? { ...base, look: { ...base.look, figma: swap(base.look.figma, backOf(config)) } } : base;
      // What a part's styles leave out is at rest, where the last agreed copy holds it.
      work.contract = rested(work.contract, [base.look?.code, base.look?.figma]);
    } catch {
      work.blocked = `${path.relative(config.root, file)} is not a last-agreed file this tool wrote. Delete it to start from nothing.`;
    }
  }
  // Two files that claim one component, or one Figma set, would write over each other.
  const claims: [string, (work: Work) => string | undefined][] = [["id", (w) => w.contract?.id], ["Figma node", (w) => w.contract?.bindings.figma?.nodeId]];
  for (const [what, claim] of claims) {
    const first = new Map<string, Work>();
    for (const work of works) {
      const value = claim(work);
      const other = value === undefined ? undefined : first.get(value);
      if (value !== undefined && !other) first.set(value, work);
      if (!other) continue;
      for (const [a, b] of [[work, other], [other, work]] as const) a.blocked ??= `it has the same ${what} as ${b.path} (${value}). Give each contract its own.`;
    }
  }
  for (const work of works) work.folder = works;
  if (!options.targets.length) return works;
  const names = (work: Work) => [work.name, work.contract?.id, work.path, path.basename(work.path, SUFFIX), work.contract?.bindings.code?.file];
  const chosen = new Set<Work>();
  for (const target of options.targets) {
    const hits = works.filter((work) => names(work).some((name) => name?.toLowerCase() === target.toLowerCase()));
    if (!hits.length) throw new Error(`no contract matches "${target}"`);
    for (const hit of hits) chosen.add(hit);
  }
  return works.filter((work) => chosen.has(work));
}

const CONTENT = "children";
function readCode(config: Config, project: Project, work: Work): void {
  const binding = work.contract!.bindings.code;
  if (!binding) {
    work.unread.code = "the contract names no component in code";
    return;
  }
  if (!inside(config.root, binding.file)) {
    work.blocked = `${binding.file} (bindings.code in ${work.path}) is outside the folder of ${CONFIG_FILE}. A contract names a file inside it.`;
    return;
  }
  if (!existsSync(path.join(config.root, binding.file))) {
    work.blocked = `${binding.file} is missing (bindings.code in ${work.path} points to it). Restore the file, or correct the path in the contract.`;
    return;
  }
  try {
    // React's own content prop is read though it is declared outside the project, where the contract has it. A new contract tries it (0064).
    const has = work.contract!.props.some((prop) => (prop.bindings?.code?.prop ?? prop.name) === CONTENT);
    const read = (keep: string[]) => readComponent(project, binding.file, binding.export, [config.code.disabledProp, ...config.code.props, ...keep], config.code.attributes, slotsOf(config, work));
    work.code = read(has || work.fresh ? [CONTENT] : []);
    work.lent = !has && Boolean(work.fresh) && read([]).props.length < work.code.props.length;
    shownWords(work.code, work.contract!, config.naming);
    work.code.props.push(...askedOf(work.code, work.contract!));
    for (const prop of work.code.props) if (prop.slot !== undefined && work.contract!.props.some((one) => swapOnly(one) && (one.bindings?.code?.prop ?? one.name) === prop.name)) prop.always = true;
    const lost = work.code.props.find((prop) => prop.slot !== undefined && !work.folder?.some((one) => one !== work && one.contract?.id === prop.slot));
    if (lost) work.blocked = `${lost.name} is shown with "${lost.slot}" (code.slots, or its type in the contract), and no other contract in ${config.contracts} has that id. Make that one's contract first, or correct the id.`;
  } catch (error) {
    work.blocked = message(error);
  }
}

/** The props that take a component (0168), each with the id of the contract it is shown with: the contract's, then the setup file's for this file, then its for every one. */
function slotsOf(config: Config, work: Work): Record<string, string> {
  const file = work.contract!.bindings.code!.file;
  const named = Object.entries(config.code.slots).flatMap(([name, id]): [string, string][] => (name.startsWith(`${file}:`) ? [[name.slice(file.length + 1), id]] : name.includes(":") ? [] : [[name, id]]));
  return { ...Object.fromEntries(named.sort((a, b) => Number(`${file}:${a[0]}` in config.code.slots) - Number(`${file}:${b[0]}` in config.code.slots))), ...Object.fromEntries(work.contract!.props.flatMap((prop) => (slotOf(prop) ? [[prop.bindings?.code?.prop ?? prop.name, slotOf(prop)!]] : []))) };
}
const switchesOf = (work: Pick<Work, "contract">) => work.contract!.props.filter(isSwitch).map((prop) => prop.bindings?.code?.prop ?? prop.name);
/** The mounts of one component, before any is given a width: with the true/false props `at` draws as variants, as far as it reaches, around the rest it has (0056). Throws where its props give no plan. */
// An option the contract has for the prop left out is put back first (0263): it is mounted without the prop.
const planOf = (config: Config, work: Work, at = work.contract!) => renderPlan(withNone(work.code!, at), config.code.disabledProp, switchesOf({ contract: at }), nearOf(at));
/** The other contracts of the folder, as this run leaves them so far (0167), with the set each goes with by now. */
const othersOf = (config: Config, work: Work): Others => ({
  contracts: new Map((work.folder ?? []).flatMap((one) => (one === work || !one.contract ? [] : [[one.contract.id, one.evaluation && !one.evaluation.errors.length ? { ...one.evaluation.contract, bindings: one.contract.bindings } : one.contract] as const]))),
  naming: config.naming, disabledProp: config.code.disabledProp,
});
/** Components that are in others of these come before them: what an instance is, and how large, is told from its own contract and its own set. */
function nestedFirst(works: Work[], at = (work: Work) => work.contract!): Work[] {
  const [byId, out] = [new Map(works.map((work) => [at(work).id, work])), new Set<Work>()];
  const made = (node: RawNode | null): string[] => (node ? [...(node.made ? [node.made.id] : []), ...node.children.flatMap(made)] : []);
  const add = (work: Work, above: Work[] = []): void => {
    if (above.includes(work) || out.has(work)) return;
    const rules = rulesOf(at(work));
    // What it has in it, and what those have in their slots (0201).
    const parts = [...partsOf(at(work).anatomy).flatMap(({ part }) => part.component ?? []), ...[rules.styles, ...rules.when.map((rule) => rule.set)].flatMap((set) => Object.values(set).flatMap((fields) => Object.entries(fields).flatMap(([field, value]) => (field.startsWith("prop:") && value ? [value] : []))))];
    for (const id of parts.length || at(work).anatomy ? parts : (work.raw?.mounts ?? []).flatMap((mount) => made(mount.root))) if (byId.has(id)) add(byId.get(id)!, [...above, work]);
    out.add(work);
  };
  for (const work of works) add(work);
  return [...out];
}
/** What the browser is asked to render for one component, each mount's box at the width `at` gives it (0050): the contract's, or the one a look leaves. */
function jobOf(config: Config, work: Work, at = work.contract!): RenderJob {
  // A contract this run has not written yet is new, whatever parts a reading in this run gave it so far (0280).
  const anew = !at.anatomy || !!work.fresh?.has(work.path);
  const parts = partsOf(at.anatomy), stepOf = (name?: string) => parts.find((one) => one.name === name)?.part.bindings?.code?.selector;
  // A field's value is its own text: a text with no element of its own, in a field or in the component's own element.
  const words = anew || parts.some((one) => stepOf(one.name) === "::placeholder" || (one.part.text !== undefined && stepOf(one.name) === undefined && /^(root|input|select)/.test(stepOf(one.parent) ?? one.parent ?? "")));
  // Asked for a new contract, and for one that has a component as a part. A component names itself to the page, so only what the folder's contracts name is asked for.
  const named = [...othersOf(config, work).contracts.values()].flatMap(({ id, bindings: { code } }) => (code ? [{ id, file: code.file, exportName: code.export }] : []));
  // What a slot is shown with (0168) is given what its own contract rests at, so one that needs a prop has it.
  const contracts = othersOf(config, work).contracts;
  const slots = Object.fromEntries(work.code!.props.flatMap((prop) => ((other) => (other?.bindings.code ? [[prop.name, { id: other.id, props: Object.fromEntries(other.props.flatMap((one) => (typeof one.default === "string" && one.default !== "" && keptOn(one) !== "figma" ? [[one.bindings?.code?.prop ?? one.name, one.default]] : []))), ...(prop.bare ? { bare: true as const } : {}) }]] : []))(contracts.get(prop.slot ?? ""))));
  const others = named.length && (anew || Object.keys(slots).length || parts.some((one) => one.part.component !== undefined)) ? { others: named, ...(Object.keys(slots).length ? { slots } : {}) } : {};
  const given = Object.entries(config.code.samples).filter(([name]) => work.code!.notCarried.some((prop) => prop.name === name));
  return { key: work.contract!.id, file: work.contract!.bindings.code!.file, exportName: work.code!.exportName, cases: withWidths(planOf(config, work, at), at), ...(given.length ? { given: Object.fromEntries(given) } : {}), boxed: anew || parts.some((one) => /^(margin|areas)([:.]|$)/.test(stepOf(one.name) ?? "")), words, cuts: anew || parts.some((one) => one.part.svg?.includes(" data-cut=")), ...others };
}
const renderOptions = ({ root, code }: Config) => ({ root, styles: code.styles, built: code.built, define: code.define, states: code.states, serve: code.serve, modes: code.modes, ...(code.svg ? { svg: code.svg } : {}), ...(code.browser === undefined ? {} : { browser: code.browser }), ...(code.wrapper ? { wrapper: code.wrapper } : {}), ...(code.plugins ? { plugins: code.plugins } : {}) });

/** Holds each component whose facts agree beside its set, variant by variant, as pictures (0162). Nothing is written or decided from it. */
async function holdSets(config: Config, link: FigmaLink, render: Render, works: Work[]): Promise<void> {
  for (const work of works) {
    const e = work.evaluation;
    if (!link.pictures || !work.raw || !work.set || !e?.nodes.size || work.would.length || e.ops.length || e.decisions.some((d) => d.result === "differs")) continue;
    const lettered = !!work.lacks?.length || fontsOf([work]).some((family) => family in config.figma.fonts);
    try {
      const [drawn, job] = [new Map((await link.pictures(work.set.nodeId, work.set.variants.length)).map((one) => [one.nodeId, one])), jobOf(config, work)];
      const pairs = pictured(job.cases, work.contract!, work.code!, config.code.disabledProp, e.nodes).filter((one) => drawn.has(one.nodeId));
      const got = (await render(renderOptions(config), [{ ...job, cases: pairs.map((one) => one.mount), pictures: pairs.map((one) => ({ ...drawn.get(one.nodeId)!, stood: (e.stood.get(one.cell) ?? []).map(([slot, side, size]): Stood => [work.contract!.props.find((prop) => prop.name === slot)?.bindings?.code?.prop ?? slot, side, size]) })), lettered }])).get(job.key)!;
      const far = "look" in got ? pairs.map((one, index) => ({ cell: one.cell, by: got.look.far![index]! })).filter((one) => one.by > SAME).sort((a, b) => b.by - a.by) : [];
      work.pictures = "look" in got ? { held: pairs.length, off: far.map((one) => one.cell), lettered } : { why: got.error };
    } catch (error) {
      work.pictures = { why: message(error) };
    }
  }
}

/** Renders every component that was read, in one browser, and keeps what comes back for the look. `decided`: at the widths its last look leaves it with. */
async function readLooks(config: Config, render: Render, works: Work[], decided = false): Promise<void> {
  const jobs: RenderJob[] = [];
  for (const work of works) {
    [work.raw, work.noLook, work.sheets, work.unbuilt] = [null, undefined, undefined, false];
    if (!work.code || !work.contract!.bindings.code) continue;
    // A contract this run is about to write for the first time says how far it reaches, where its mounts would pass the limit (0056).
    const reach = work.fresh && work.contract!.reach === undefined ? reachFor(work.code, config.code.disabledProp, switchesOf(work)) : undefined;
    if (reach !== undefined) work.contract = { ...work.contract!, reach };
    try {
      jobs.push(jobOf(config, work, decided ? work.evaluation!.contract : work.contract!));
    } catch (error) {
      work.noLook = message(error);
    }
  }
  const rendered = jobs.length ? await render(renderOptions(config), jobs) : new Map();
  for (const work of works) {
    const got = rendered.get(work.contract!.id);
    if (got && "look" in got) [work.raw, work.sheets, work.scripts, work.lacks, work.mute, work.asked, work.fetched] = [got.look, got.sheets, got.scripts, got.look.missing, wordless(got.look), got.look.asked, got.look.fetched];
    else if (got) [work.noLook, work.unbuilt] = [got.error, got.own === true];
  }
  // A new contract keeps the children React gives only where a render shows the text (0064). Where none does, it is rendered again without it.
  const mute = works.filter((work) => work.lent && !(work.raw && showsText(work.raw, CONTENT)));
  for (const work of works) work.lent = false;
  for (const work of mute) work.code = { ...work.code!, props: work.code!.props.filter((prop) => prop.name !== CONTENT), inherited: work.code!.inherited + 1 };
  if (mute.length) await readLooks(config, render, mute, decided);
  // So is a new one that leaves an element out without a text: with the true/false prop that says whether the text is given (0236).
  const free = works.filter((work) => !mute.includes(work) && work.fresh && !work.contract!.anatomy && work.raw && work.code).filter((work) => {
    const more = leavable(work.raw!, work.code!, config.code.disabledProp, switchesOf(work), work.contract!.reach);
    work.code!.props.push(...more);
    return more.length > 0;
  });
  if (free.length) await readLooks(config, render, free, decided);
  // So is one with a true/false prop that is true by default where code does not say so (0279).
  const on = works.filter((work) => !mute.includes(work) && !free.includes(work) && work.raw && work.code).filter((work) => {
    const names = trueByDefault(work.raw!, work.code!);
    work.code = { ...work.code!, props: work.code!.props.map(({ absent, ...prop }) => (names.includes(prop.name) ? { ...prop, default: true } : { ...prop, ...(absent ? { absent } : {}) })) };
    return names.length > 0;
  });
  if (on.length) await readLooks(config, render, on, decided);
  for (const work of works.filter((one) => !mute.includes(one) && !free.includes(one) && !on.includes(one))) {
    // A mount that threw reads can't compare. That is not agreement: someone has to look.
    const failed = work.raw?.mounts.filter((mount) => mount.error !== undefined) ?? [];
    const part = failed.length ? `How it looks in code was read only in part: ${failed.length} of its ${work.raw!.mounts.length} mounts did not render (${plain(failed[0]!.error!)}).` : undefined;
    const note = work.noLook !== undefined ? `How it looks in code was not read: ${work.noLook}.` : part;
    if (note !== undefined && !work.notes.includes(note)) work.notes.push(note);
    if (note !== undefined) work.written?.said.push(note);
  }
}

const swapLine = (place: Added, done = false) => place.from && !place.to ? `${place.file}: ${done ? "no longer has" : "take out"} ${place.was} (line ${place.line})` : place.rule !== undefined ? `${place.file}: ${done ? "now has" : "add"} ${place.after ? `a rule ${place.rule} { ${place.now} } after the rule on line ${place.line}` : `${place.now} in ${place.rule} (line ${place.line})`}` : `${place.file}: ${done ? "now uses" : "use"} ${place.now} in place of ${place.was} (line ${place.line})`;

/**
 * A new component for a contract that names none (0039). Without `write` it is only said, and it waits on `dsc sync --apply`. With it the React
 * writer makes the file and keeps it only if it reads back as the contract's interface; the contract then names the file, and where each part is found in it.
 */
/**
 * The tokens that the contracts of components about to be written name and no stylesheet of the setup has, written once into the stylesheet
 * the setup names for them, each with what its variable in Figma is worth (0077). The file is one of the page's stylesheets from then on.
 */
function tokensNew(config: Config, works: Work[], looks: Evaluation[], write: boolean): void {
  const file = config.code.create?.tokens;
  if (file === undefined) return;
  const [at, lines] = [path.join(config.root, file), new Map<string, string>()];
  const there = config.code.styles.map((sheet) => (existsSync(path.join(config.root, sheet)) ? readFileSync(path.join(config.root, sheet), "utf8") : "")).join("\n");
  works.forEach((work, n) => {
    const fresh = Object.entries(looks[n]!.errors.length ? {} : looks[n]!.worth).filter(([id, [field, worth]]) => {
      const css = /^[\w-]+$/.test(id) && !lines.has(id) && !new RegExp(`(?<![\\w-])--${id}\\s*:`).test(there) ? cssValue(field, worth) : undefined;
      return css !== undefined && lines.set(id, css);
    });
    const names = fresh.map(([id]) => id).sort().join(", ");
    if (fresh.length) (write ? work.did : work.would).push(`${write ? "wrote" : "write"} ${file}: ${fresh.length} ${fresh.length === 1 ? "token" : "tokens"} code ${write ? "did" : "does"} not have, with what the variables in Figma are worth (${names})`);
  });
  if (!write || !lines.size) return;
  const before = existsSync(at) ? `${readFileSync(at, "utf8").replace(/\n*$/, "")}\n\n` : "/* Tokens written by dsc from the variables of the Figma file, each once, with what the variable was worth then. They are yours from here on. */\n";
  mkdirSync(path.dirname(at), { recursive: true });
  writeFileSync(at, `${before}:root {\n${[...lines].sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, css]) => `  --${id}: ${css};\n`).join("")}}\n`);
  if (!config.code.styles.includes(file)) config.code.styles.unshift(file);
}
/** The kinds of picture a browser shows and Figma keeps, by how their bytes begin. */
const KINDS: [end: string, starts: RegExp][] = [["png", /^89504e47/], ["jpg", /^ffd8ff/], ["gif", /^47494638/], ["webp", /^52494646.{8}57454250/]];
/** The pictures a new component shows (0206), asked of Figma by their hash: each goes beside the component, named after the part that shows it, and the contract names its file. */
async function picturesNew(config: Config, link: FigmaLink | undefined, e: Evaluation): Promise<[file: string, bytes: Buffer][]> {
  const place = e.errors.length || !e.contract.anatomy ? "" : placeOf(config.code.create!, e.contract, config.code.disabledProp, config.root);
  if (typeof place === "string" || place.there || !link?.images) return [];
  const shown = new Map<string, string>();
  for (const set of [rulesOf(e.contract).styles, ...rulesOf(e.contract).when.map((rule) => rule.set)]) {
    for (const [part, fields] of Object.entries(set)) for (const [, hash] of String(fields["background-image"]).matchAll(/url\(#([0-9a-f]{40})\)/g)) if (!shown.has(hash!)) shown.set(hash!, part);
  }
  const got = shown.size ? await link.images([...shown.keys()]).catch(() => ({}) as Record<string, string>) : {};
  const [files, paths]: [[string, Buffer][], Record<string, { path: string }>] = [[], {}];
  for (const [hash, part] of shown) {
    const bytes = Buffer.from(got[hash] ?? "", "base64");
    const kind = KINDS.find(([, starts]) => starts.test(bytes.subarray(0, 12).toString("hex")))?.[0];
    if (!kind || createHash("sha1").update(bytes).digest("hex") !== hash) continue;
    const named = (n: number) => `${path.posix.dirname(place.file)}/${part === "root" ? place.name : part}${n > 1 ? `-${n}` : ""}.${kind}`;
    const there = (file: string) => existsSync(path.join(config.root, file));
    let n = 1;
    while (files.some(([file]) => file === named(n)) || (there(named(n)) && !readFileSync(path.join(config.root, named(n))).equals(bytes))) n++;
    if (!there(named(n))) files.push([named(n), bytes]);
    paths[hash] = { path: named(n) };
  }
  e.contract = withPaths(e.contract, paths);
  return files;
}
function newComponent(config: Config, project: Project, work: Work, e: Evaluation, write: boolean, pictures: [file: string, bytes: Buffer][]): Project {
  const how = config.code.create!;
  // It is made from the contract as this run leaves it (0048): `e` is the first look, with what the merge takes from Figma. A merge that
  // would not be valid is said where every look is, and nothing is made from it.
  if (e.errors.length) return project;
  const from = e.contract;
  // A contract that says nothing of its parts gives one empty element. Its parts come from its set in Figma, which that look has taken in.
  if (!from.anatomy) return work.notes.push("No component is written for it: the contract says nothing of its parts, and this run read no set in Figma to take them from. Write its parts into the contract first."), project;
  const place = placeOf(how, from, config.code.disabledProp, config.root);
  if (typeof place === "string") return work.notes.push(`No component is written for it: ${place}.`), project;
  if (place.there) return work.notes.push(THERE(place.file, place.name)), project;
  // Said before anything is written, while a person can still name a picture's file in the contract.
  const lost = new Set<string>();
  if (how.styles !== undefined) declarationsOf(from, config.code.disabledProp, { root: config.root, sheet: how.styles, lost, coming: new Set(pictures.map(([file]) => file)) }, othersOf(config, work).contracts);
  // What --apply would write is among what the run would write: the closing line counts it.
  const beside = (verb: string) => pictures.map(([file]) => `${verb} ${file}: a picture it shows, from Figma`);
  if (!write) work.would.push(`write ${place.file}: a new component, from ${how.template}`, ...beside("write"));
  if (!write) return work.notes.push(`Code has no component for it yet. dsc sync --apply writes ${place.file} from ${how.template}.`, ...lost), project;
  const made = createComponent(project, how, from, config.code.disabledProp, othersOf(config, work).contracts, pictures);
  if ("problem" in made) return work.notes.push(made.problem.includes("is there already") ? made.problem : `No component is written for it: ${made.problem}.`), project;
  const contract: Contract = JSON.parse(JSON.stringify(from));
  contract.bindings = { ...contract.bindings, code: { file: made.file, export: made.exportName } };
  const bind = (parts: Record<string, Part> = {}) => {
    for (const [name, part] of Object.entries(parts)) {
      if (made.selectors.has(name)) part.bindings = { ...part.bindings, code: { selector: made.selectors.get(name)! } };
      bind(part.parts);
    }
  };
  bind(contract.anatomy?.root.parts);
  const wrote = `wrote ${made.file}: a new component, from ${how.template}. Its boxes are <${how.box}> and its texts <${how.text}>, as the setup file says. Where another element fits (a button, a link), change the tag by hand.`;
  [work.contract, work.dirty, work.written] = [contract, true, { file: made.file, ...(made.sheet === undefined ? {} : { sheet: made.sheet }), undo: made.undo, before: work.contract!, said: [wrote, ...beside("wrote"), ...made.left, ...lost] }];
  // What the contract took in that look is taken as in any round: noted as passed on, with what the look said of the set's layers.
  [work.base, work.left] = [{ ...work.base, relayed: { ...work.base.relayed, ...e.relays } }, e.left ?? work.left];
  delete work.unread.code;
  work.did.push(wrote, ...beside("wrote"));
  work.notes.push(...made.left, ...lost);
  return made.project;
}

/**
 * The stylesheet of a component the tool has just written (0040). Every declaration the contract gives is tried in memory: the component is
 * rendered with them, and a declaration is kept only if the reader reads back exactly the contract's value in every combination and state
 * where that rule gives the value. What went may have held something up, so the rest is rendered again, until a round takes nothing away.
 * Only then is the file written, with every declaration a render proved. Hands back the project, which changes when the component cannot
 * stand with its stylesheet and both files go again.
 */
/** Takes a component the tool has just written away again, with its stylesheet and its binding, and says why. Hands back the project without it. */
function unwrite(config: Config, work: Work, why: string): Project {
  const { said } = work.written!;
  work.written!.undo();
  [work.contract, work.written, work.dirty, work.code, work.raw, work.noLook] = [work.written!.before, undefined, false, null, null, undefined];
  // Every line the run made about the component goes with it, but for the one that says why. They were kept apart for this, not found by their words.
  work.did = work.did.filter((line) => !said.includes(line));
  work.notes = [...work.notes.filter((note) => !said.includes(note)), `No component is written for it: ${why}.`];
  // The contract names no component again, and code is read as that: the report then counts as a run that writes nothing does.
  const project = loadProject(config.root, config.code.tsconfig);
  readCode(config, project, work);
  return project;
}
/**
 * A new component is written only in a run that read its look: its stylesheet is written in that run and no other, so a component whose
 * look did not come back could never be finished. Where no rendering came back, nothing of it stays, and the report gives the true reason:
 * the component's own (it does not build, or throws on the page: the template), or the reader's (no browser, too many mounts).
 */
function unrendered(work: Work): string | undefined {
  if (work.raw) return undefined;
  const sheet = work.written!.sheet;
  if (work.unbuilt) return sheet === undefined ? `it does not render (${work.noLook})` : `it does not render with its stylesheet (${work.noLook}). The template has to import ${sheet} as \`styles\``;
  return `how it looks in code was not read (${work.noLook}), and a new component is written only in a run that reads its look. A run that can read it writes the component`;
}
async function styleNew(config: Config, project: Project, render: Render, work: Work, again: (raw: RawLook | null) => Evaluation): Promise<Project> {
  const { sheet } = work.written!;
  const fail = (why: string): Project => unwrite(config, work, why);
  // A trial stands in for the stylesheet by its path. Where the component does not load that file, no trial would be rendered at all.
  if (!work.sheets?.includes(sheet!)) return fail(`its stylesheet, ${sheet}, is not among the stylesheets it loads (${work.sheets?.join(", ") || "none"}), so nothing could be tried. The template has to import ${sheet} as \`styles\``);
  // The proof is made against the one contract the component was written from: the contract as this run leaves it (0048).
  const [contract, name] = [work.contract!, work.contract!.bindings.code!.export];
  const [rules, space, job] = [rulesOf(contract), spaceOf(contract), jobOf(config, work)];
  /** Why a trial could not be rendered. Then nothing was proved, and nothing is written from it. */
  let broke: string | undefined;
  /** What code reads and what the contract says, for every value of the look, with one rendering. */
  const facts = (raw: RawLook | null) => new Map(again(raw).decisions.map((d) => [d.address, [d.values.code, d.values.contract] as const]));
  const read = async (kept: ReturnType<typeof declarationsOf>) => {
    const got = (await render({ ...renderOptions(config), sheets: { [job.key]: { [sheet!]: sheetText(name, kept) } } }, [job])).get(job.key);
    if (!got || !("look" in got)) broke ??= got?.error ?? "the reader gave no answer";
    return facts(got && "look" in got ? got.look : null);
  };
  // The bare component is the one that was just read: its stylesheet has no declarations yet. No browser is started for it again.
  const bare = facts(work.raw);
  let kept = declarationsOf(contract, config.code.disabledProp, { root: config.root, sheet: sheet! }, othersOf(config, work).contracts);
  let now = bare;
  for (let round = 0; ; round++) {
    now = await read(kept);
    if (broke !== undefined) break;
    // A declaration whose rule gives its value nowhere (a later rule speaks over it everywhere) was not rendered, and is not kept.
    const holds = (one: (typeof kept)[number]) => {
      // A reading that is missing where one must be is never taken for "code shows nothing": it ends the proof, by name. What no side
      // holds (a part a true/false prop shows, at the edge of the reach) has no reading with the bare component either, and proves nothing.
      const held = cells(space).filter(one.where ?? ((cell) => ownerOf(rules, cell, one.part, one.field) === one.rule)).map((cell) => [cell, lookAddr(cell, one.part, one.field)] as const).filter(([, at]) => now.has(at) || bare.has(at));
      const mine = held.map(([cell, at]) => now.get(at) ?? ((broke ??= `no reading came back for ${one.field} of ${one.part} (${cellKey(cell)})`), []));
      return one.rule === -2 || (mine.length > 0 && mine.every(([code, said]) => code !== undefined && code === said));
    };
    const next = kept.filter(holds);
    if (next.length === kept.length) break;
    // Rounds that do not come to rest end with no declaration at all: nothing unproven is ever written.
    kept = round < MOST_ROUNDS ? next : [];
  }
  // The order of layers mostly follows from where the parts stand. A z-index is written only where the order is not the contract's without it.
  const lean = kept.filter((one) => one.field !== Z_ORDER);
  const without = broke === undefined && lean.length < kept.length ? await read(lean) : undefined;
  if (without && broke === undefined && [...without].every(([address, [code, said]]) => lookParts(address)?.field !== Z_ORDER || code === said)) [kept, now] = [lean, without];
  // A trial that could not be rendered is said as that, never as values that did not read back. The stylesheet stays without declarations.
  if (broke !== undefined) return work.notes.push(`${sheet}: a trial of it could not be rendered (${broke}), so no declaration was written. The component's whole look is left By hand.`), project;
  // What the stylesheet changed: a value that agreed in the bare component and does not with it. It is a By hand line like any other,
  // and named apart here, once, so that nobody takes it for something code had before.
  const changed = new Map<string, string[]>();
  // Only values of the look are counted and named: the readings also hold the states, which are no value written.
  const ofLook = (readings: typeof now) => [...readings].filter(([address]) => lookParts(address));
  for (const [address, [code, said]] of ofLook(bare)) {
    const [after, at] = [now.get(address)?.[0], lookParts(address)!];
    if (code === undefined || code !== said || after === said) continue;
    const what = `${at.field} of ${at.part}: without the stylesheet it read ${code}, as the contract says, and with it it reads ${after ?? "something the tool cannot compare"}`;
    changed.set(what, [...(changed.get(what) ?? []), at.cell]);
  }
  const harmed = [...changed.values()].flat().length;
  const [wrote, left] = [ofLook(now).filter(([address, [code, said]]) => said !== undefined && code === said && bare.get(address)?.[0] !== said).length, ofLook(now).filter(([, [code, said]]) => said !== undefined && code !== undefined && code !== said).length];
  writeFileSync(path.join(config.root, sheet!), sheetText(name, kept));
  const lines = [`wrote ${sheet}: ${wrote} ${wrote === 1 ? "value" : "values"} of the look written from the contract, each read back from a render; ${left} left By hand${harmed ? `, ${harmed} of them changed by the stylesheet itself` : ""}`, ...[...changed].map(([what, where]) => `${sheet} changed ${what} (${cover(where, space)}). It is left By hand, like the rest.`)];
  work.did.push(lines[0]!);
  work.notes.push(...lines.slice(1));
  work.written!.said.push(...lines);
  return project;
}

/** The files that a set of swaps changes, as they then read: the files themselves, and the stylesheets with what the project's build has yet to make (0173). */
const textsWith = (texts: Map<string, string>, places: ScriptPlace[]): Record<string, string> => {
  const all = places.flatMap((place) => [place, ...(place.rules ?? [])]);
  return Object.fromEntries([...texts].flatMap(([file, text]) => ((here) => (here.length ? [[file, withSwaps(text, here)] as const] : []))(all.filter((place) => place.file === file))));
};

/** How many places one component's swaps are tried at in one run. Each trial renders the whole component once more. */
const MOST_TRIALS = 8;
/** How many words are tried in the place of one class (0173). */
const MOST_CHOICES = 5;
/** How many times a new stylesheet is rendered again after declarations went. */
const MOST_ROUNDS = 7;

/**
 * The token swaps code is asked for, where a render proves them (0037). Each place where a stylesheet of the component's own uses the old
 * token is tried by itself: the stylesheet with that one token changed, in memory, and the whole component rendered again. The places that
 * pass are tried together. Nothing is written here. `again`: the evaluation as it comes out with another rendering.
 * A place that could not be judged is named in the work's notes: one whose trial moved nothing that is rendered, and all of them where there
 * are too many to try. A place whose trial moved something unasked is left without a word: it is not the place that was meant.
 */
/** What an element hands down to what is in it. */
const HANDED = /^(color|font-|line-height|letter-spacing|text-align|text-transform)/;
type Said = Put | Worded | Styled;
type Ask = { one: LineWanted; ways: Said[][]; at: string[] };
async function provenSwaps(config: Config, project: Project, render: Render, work: Work, again: (raw: RawLook) => Evaluation): Promise<Work["swaps"]> {
  // Both values as a stylesheet says them (0088). One that no stylesheet can say for all the fields it is asked on is not tried.
  const before = work.evaluation!;
  const pairs = swapsWanted(before).flatMap(({ from, to, fields }) => (written(fields, from) === undefined || written(fields, to) === undefined ? [] : [{ from: written(fields, from)!, to: written(fields, to)!, fields }]));
  const { wanted, has, was } = linesWanted(before);
  if (!(pairs.length || wanted.length) || !work.code || !work.sheets) return undefined;
  const { own, others } = ownSheets(project, work.sheets, work.contract!.bindings.code!.file, work.contract!.bindings.code!.export, config.code.sheet);
  const texts = new Map(own.map((file) => [file, readFileSync(path.join(config.root, file), "utf8")]));
  // A script's places are the component's own too (0173): a value in it, or a class of the page's stylesheets. What a class can become comes in an order, and each is tried after the ones before it failed.
  const parts = ownScripts(project, work.scripts ?? [], work.contract!.bindings.code!.file, work.contract!.bindings.code!.export);
  const page = new Map([...config.code.styles, ...work.sheets].map((file) => [file, readFileSync(path.join(config.root, file), "utf8")]));
  const classes = [...page].reduce((all, [file, text]) => classesOf(file, text, all), classesOf("", ""));
  const worth = (token: string) => work.raw?.tokens[token.slice(2)]?.resolved;
  const inScripts = [...parts].flatMap(([file, within]) => {
    const text = readFileSync(path.join(config.root, file), "utf8");
    texts.set(file, text);
    return pairs.flatMap((pair) => placesIn(file, text, within, pair, classes, worth, config.code.classes));
  });
  const choices = new Map<string, ScriptPlace[]>();
  const spot = (place: ScriptPlace) => `${place.file} ${place.word ?? place.at}`;
  for (const place of inScripts) choices.set(spot(place), [...(choices.get(spot(place)) ?? []), place]);
  const places: ScriptPlace[] = [...own.flatMap((file) => pairs.flatMap((pair) => placesOf(file, texts.get(file)!, pair.from, pair.to, pair.fields))), ...[...choices.values()].map((some) => some[0]!)];
  const note = (line: string) => void (work.notes.includes(line) || work.notes.push(line));
  // A stylesheet that is not this component's alone styles something the trial does not render. Nothing is tried there, and the report says why.
  // More than three files for one value, or values in one file, are one line (0261): a library's resting values and token files.
  const hits = pairs.flatMap(({ from, fields }) => [...others].flatMap(([file, why]) => ((lines) => (lines.length ? [{ from: named(from), file, why, lines }] : []))(placesOf(file, readFileSync(path.join(config.root, file), "utf8"), from, from, fields).map((place) => place.line)))).filter((one, at, all) => all.findIndex((other) => other.from === one.from && other.file === one.file) === at);
  const wide = (from: string) => hits.filter((one) => one.from === from).length > 3;
  for (const { from, file, why, lines } of hits) {
    const [files, values] = [hits.filter((one) => one.from === from), hits.filter((one) => one.file === file && !wide(one.from))];
    if (wide(from)) note(`${from} is in ${files.length} stylesheets that are not this component's alone, among them ${files.slice(0, 3).map((one) => one.file).join(", ")}. Nothing was tried there.`);
    else if (values.length > 3) note(`${file} uses ${values.length} of the values asked for, among them ${values.slice(0, 3).map((one) => one.from).join(", ")}, and it is not this component's alone: ${why}. Nothing was tried there.`);
    else note(`${file} uses ${from} on ${lines.length === 1 ? "line" : "lines"} ${lines.join(", ")}, and it is not this component's alone: ${why}. Nothing was tried there.`);
  }
  // Said at the end, where a line of its own (0241) did not do without them.
  const crowded: string[] = [];
  if (places.length > MOST_TRIALS) {
    for (const file of parts.keys()) if (inScripts.some((place) => place.file === file)) crowded.push(`${file} has ${places.filter((place) => place.file === file).length} places where a value asked for could stand, more than the ${MOST_TRIALS} the tool tries for one component in one run, so none was tried.`);
    for (const [file] of texts) for (const { from } of pairs) {
      const lines = places.filter((place) => place.file === file && place.was === named(from)).map((place) => place.line);
      if (lines.length) crowded.push(`${file} still uses ${named(from)} on ${lines.length === 1 ? "line" : "lines"} ${lines.join(", ")}: with ${places.length} places to try, more than the ${MOST_TRIALS} the tool tries for one component in one run, none was tried.`);
    }
  }
  if (places.length > MOST_TRIALS) places.length = 0;
  // A trial is rendered at the widths the look it is held against was rendered at (0050).
  const job = jobOf(config, work, before.contract);
  const trial = async (sets: Place[][]): Promise<(Evaluation | undefined)[]> => {
    const jobs = sets.map((_, n) => ({ ...job, key: `${job.key}#${n}` }));
    const sheets = Object.fromEntries(sets.map((set, n) => [jobs[n]!.key, textsWith(new Map([...page, ...texts]), set)]));
    const rendered = await render({ ...renderOptions(config), sheets }, jobs);
    return jobs.map(({ key }) => {
      const got = rendered.get(key);
      return got && "look" in got ? again(got.look) : undefined;
    });
  };
  const alone = places.length ? await trial(places.map((place) => [place])) : [];
  const moves = (after: Evaluation | undefined) => (after && proves(before, after)) || undefined;
  for (let turn = 1; turn < MOST_CHOICES; turn++) {
    const next = places.flatMap((place, n) => ((one) => (one && !moves(alone[n])?.length ? [{ n, one }] : []))(choices.get(spot(place))?.[turn]));
    const after = next.length ? await trial(next.map(({ one }) => [one])) : [];
    next.forEach(({ n, one }, k) => moves(after[k])?.length && ([places[n], alone[n]] = [one, after[k]]));
  }
  // A trial that moved nothing proves nothing: the place may stand under a media query, in a state that is not forced, or in a rule that never wins.
  places.forEach((place, n) => {
    const why = !alone[n] ? "the component did not render with it changed" : moves(alone[n])?.length === 0 ? `changing it alone changed nothing the tool renders (it may stand under a media query, in a state that is not forced, or in a rule that never wins)` : undefined;
    if (why && !classes.has(place.was)) note(`${place.file} still uses ${place.was} on line ${place.line}: ${why}, so it was not judged and is left as it is.`);
  });
  const passed = places.flatMap((place, n) => (moves(alone[n])?.length ? [{ place, after: alone[n]! }] : []));
  const all = passed.length > 1 ? (await trial([passed.map((one) => one.place)]))[0] : undefined;
  // Where the places that pass by themselves do not pass together, only the first is taken.
  let [taken, after] = moves(all)?.length ? [passed.map((one) => one.place), all!] : passed.length ? [[passed[0]!.place], passed[0]!.after] : [[], undefined];
  // What no value changed for another gives is tried as a line of its own (0241): all of it in one trial, then each change by itself, each way it can be said.
  const done = new Set(after ? moves(after) : []);
  const sheets = new Map(own.map((file) => [file, texts.get(file)!]));
  const words = textsOf(parts, texts, classes);
  const blocks = blocksOf(parts, texts);
  const marks = Object.fromEntries(Object.entries(config.code.states).map(([state, names]) => [state, `[${names.trim().split(/[\s,]+/)[0]}]`]));
  const left = wanted.flatMap((one) => ((open) => (open.length ? [{ ...one, set: Object.fromEntries(open) }] : []))(Object.entries(one.set).filter(([field]) => !one.at[field]!.every((at) => done.has(at)))));
  /** `alone`: in no other combination, also where the value is the same there. */
  const waysTo = (one: LineWanted, alone = false): Ask => {
    const lines = Object.entries(one.set).map(([field, value]) => [field, lineFor(field, value, (one.at[field] ?? []).every((at) => [undefined, RESTING[field]].includes(was(at) as string | undefined)))] as const).filter(([, said]) => said.length);
    const set = Object.fromEntries(lines.map(([field]) => [field, one.set[field]!]));
    // A size held as it was counts the padding and the border in (0244).
    const sized = !one.at.width && !one.at.height && (set.width || set.height) ? ([["box-sizing", "border-box"]] as [string, string][]) : [];
    const [said, seen] = [shorter([...lines.flatMap(([, some]) => some), ...sized]), before.seen ?? new Map()];
    const waysAt = (part: string): Said[][] => {
      const [at, its]: [LineWanted, typeof has] = [{ ...one, set, part }, (cell, _, field) => (alone && !one.cells.includes(cell) ? "" : has(cell, one.part, field))];
      return [...(sheets.size ? waysFor(at, said, sheets, seen, its, marks) : []), ...(words.length ? wordsFor(at, said, words, classes, seen, its, worth, config.code.classes) : []), ...blocksFor(at, said, blocks, seen)];
    };
    // Words with no class of their own take what is handed down to them from the component's own element.
    const ways = lines.length ? [...waysAt(one.part), ...(one.part !== "root" && Object.keys(set).every((field) => HANDED.test(field)) ? waysAt("root") : [])] : [];
    return { one, ways, at: Object.keys(set).flatMap((field) => one.at[field] ?? []) };
  };
  const asks = left.map((one) => waysTo(one));
  const meet = (one: Place, other: Place) => one.file === other.file && one.at < other.at + other.from.length && other.at < one.at + one.from.length;
  const tries = async (sets: { puts: Said[]; at: string[] }[]) => {
    const some = sets.map(({ puts, at }) => ({ at, places: [...placesFor(puts.filter((put): put is Put => "lines" in put)), ...wordPlaces(puts.filter((put): put is Worded => "text" in put)), ...stylePlaces(puts.filter((put): put is Styled => "block" in put))] })).map((one) => ({ ...one, clear: !one.places.some((place) => taken.some((other) => meet(place, other))) }));
    const got = some.length ? await trial(some.map((one) => [...taken, ...(one.clear ? one.places : [])])) : [];
    return some.map(({ places, at, clear }, n) => ({ places, after: clear ? got[n] : undefined, right: clear && ((moved) => moved !== undefined && at.every((one) => moved.includes(one)))(moves(got[n])) }));
  };
  const both = (some: { puts: Said[]; at: string[] }[]) => ({ puts: some.flatMap((one) => one.puts), at: some.flatMap((one) => one.at) });
  /** What a trial moved that it should not have, and what it was asked to move and left standing. */
  const offIn = (ask: number, after: Evaluation | undefined): ReturnType<typeof judged>["astray"] => {
    const { moved, astray } = after ? judged(before, after) : { moved: asks[ask]!.at, astray: [] };
    return [...astray, ...asks[ask]!.at.filter((at) => !moved.includes(at) && !astray.some((one) => one.at === at)).map((at) => ((had) => ({ at, asked: true, was: had, now: had }))(was(at) as string | undefined))];
  };
  /** What is left says what stood in its way. */
  const why = (ask: number, off?: ReturnType<typeof judged>["astray"][number]) => {
    const [{ one }, it] = [asks[ask]!, off && lookParts(off.at)];
    const name = `${[...new Set(shorter(Object.entries(one.set)).map(([field]) => field))].join(", ")} of ${one.part}`;
    if (!off || !it || (!off.asked && it.part === one.part && it.field in one.set)) return note(`${name} was not written: no rule, no class and no block of styles in the component's own files can say it for just these combinations.`);
    note(`${name} was tried in the component's own files and not written: ${off.asked ? `it comes out as ${off.now ?? "nothing that can be read"}` : `it would also change ${it.field} of ${it.part} from ${off.was ?? "what it is"} to ${off.now ?? "nothing that can be read"}`}.`);
  };
  if (sheets.size || words.length || blocks.length) asks.forEach(({ ways }, ask) => ways.length || why(ask));
  else if (left.length) [...others].forEach(([file, why]) => note(`${file} is not this component's alone: ${why}. No line was added there.`));
  if (left.length && !sheets.size && !words.length && !blocks.length && !others.size) note("it has no stylesheet and no class of its own that a new line could go into.");
  const can = asks.flatMap(({ ways, at }, ask) => (ways.length ? [{ ask, ways, at }] : []));
  let added = can.length ? (await tries([both(can.map(({ ways, at }) => ({ puts: ways[0]!, at })))]))[0] : undefined;
  if (added && !added.right) {
    const each = can.flatMap(({ ask, ways, at }) => ways.slice(can.length > 1 ? 0 : 1).map((puts) => ({ puts, at, ask }))).slice(0, MOST_TRIALS);
    const got = [...(can.length > 1 ? [] : [{ ...added, puts: can[0]!.ways[0]!, at: can[0]!.at, ask: can[0]!.ask }]), ...(await tries(each)).map((one, n) => ({ ...one, ...each[n]! }))];
    // Once more (0244): what moved along with it on the same part is said as it was, and where it came out another way it is said for those alone.
    const held = can.flatMap(({ ask, ways }) => {
      const [one, mine] = [asks[ask]!.one, got.filter((other) => other.ask === ask)];
      const offs = mine.some(({ right }) => right) ? [] : mine.filter(({ after }) => after).map((tried) => ({ tried, off: offIn(ask, tried.after).flatMap((it) => ((at) => (at ? [{ ...at, asked: it.asked }] : []))(lookParts(it.at))) }));
      const { tried, off } = offs.find(({ off }) => off.length && off.every((at) => at.part === one.part && one.cells.includes(at.cell))) ?? { off: [] };
      const along = [...new Set(off.filter(({ asked }) => !asked).map(({ field }) => field))].map((field) => [field, one.cells.map((cell) => was(addr("look", ...parted(cell), one.part, field)) ?? RESTING[field])] as const);
      if (!tried || along.some(([, all]) => typeof all[0] !== "string" || all.some((value) => value !== all[0]))) return [];
      const first = along.length ? waysTo({ ...one, set: { ...one.set, ...Object.fromEntries(along.map(([field, all]) => [field, all[0] as string])) } }).ways.slice(0, 2) : [tried.puts ?? ways[0]!];
      const wrong = off.filter(({ asked }) => asked);
      const again = wrong.length ? waysTo({ ...one, cells: [...new Set(wrong.map(({ cell }) => cell))], set: Object.fromEntries(wrong.map(({ field }) => [field, one.set[field]!])) }, true).ways.slice(0, 2) : [[]];
      return first.flatMap((puts) => again.map((more) => ({ puts: [...puts, ...more], at: asks[ask]!.at, ask })));
    });
    got.push(...(await tries(held)).map((one, n) => ({ ...one, ...held[n]! })));
    const right = can.flatMap(({ ask }) => got.filter((one) => one.ask === ask && one.right).slice(0, 1));
    const all = right.length > 1 ? (await tries([both(right)]))[0]! : right[0];
    added = all?.right ? all : right[0];
    // Of what was tried, the one that came nearest is told.
    for (const { ask } of can) if (!right.some((one) => one.ask === ask)) why(ask, got.filter((other) => other.ask === ask && other.after).map(({ after }) => offIn(ask, after)).sort((a, b) => a.length - b.length)[0]?.sort((a, b) => Number(a.asked) - Number(b.asked))[0]);
  }
  if (added?.right) [taken, after] = [[...taken, ...added.places], added.after];
  const rest = (after ?? before).edits.filter((edit) => edit.kind === "manual");
  if (rest.length) crowded.forEach(note);
  if (rest.length && words.length && !config.code.classes && [...classes.keys()].some((name) => name.includes("["))) note("it is styled with classes, and the setup file does not say how a class says a value of one's own (code.classes, such as \"{name}-[{value}]\" for Tailwind), so no new class was tried.");
  return after && { places: taken, moved: moves(after)!, rest, texts };
}

/** The font families the looks name outright, in code and in the contracts. Figma is asked which styles it has for them. */
/**
 * `figma.fonts` (0065): the family Figma draws for one of code's that it does not have. It is applied here alone, to what is sent to the
 * plugin (`asFigma`: a layer's family, and the variable made for a family's token) and to what comes back (`asCode`); core never sees the table.
 */
function swap<T>(data: T, table: Record<string, string>): T {
  // A token can be named as the property is (0306): what is not words under such a key is walked as any other.
  const one = (value: unknown): unknown => (typeof value === "string" ? (table[value] ?? value) : walk(value));
  const walk = (at: unknown): unknown => {
    if (Array.isArray(at)) return at.map(walk);
    if (typeof at !== "object" || at === null || Object.getPrototypeOf(at) !== Object.prototype) return at;
    const make = (at as { make?: { type?: string; value?: unknown } }).make;
    return Object.fromEntries(Object.entries(at).map(([key, value]) => [key, key === "fontFamily" || key === "font-family" ? one(value) : key === "make" && make?.type === "STRING" ? { ...make, value: one(make.value) } : walk(value)]));
  };
  return Object.keys(table).length ? (walk(data) as T) : data;
}
const asFigma = <T>(config: Config, data: T): T => swap(data, config.figma.fonts);
const backOf = (config: Config) => Object.fromEntries(Object.entries(config.figma.fonts).map(([from, to]) => [to, from]));
/** Read from Figma, the stand-in is the family it stands for, and that family has the stand-in's styles. */
function asCode<T extends { file: FigmaFile }>(config: Config, reply: T): T {
  const back = backOf(config);
  // Every family drawn as another has that one's styles: turned round, the table keeps one family for each stand-in (0402).
  const fonts = Object.fromEntries(Object.entries(config.figma.fonts).flatMap(([from, to]) => (reply.file.fonts[to] ? [[from, reply.file.fonts[to]]] : [])));
  // A family Figma is to draw as another, read from a variable, is no value code has (0268).
  const read = (value: string) => back[value] ?? (config.figma.fonts[value] && config.figma.fonts[value] !== value ? drawnAs(value, config.figma.fonts[value]) : value);
  const variables = reply.file.variables.map((one) => (one.modes && Object.keys(back).length ? { ...one, modes: one.modes.map((mode) => ({ ...mode, value: typeof mode.value === "string" ? read(mode.value) : mode.value })) } : one));
  return { ...swap(reply, back), file: { ...reply.file, variables, fonts: { ...reply.file.fonts, ...fonts } } };
}

function fontsOf(works: Work[]): string[] {
  const fonts = new Set<string>();
  for (const work of works) {
    for (const family of work.raw ? families(work.raw) : []) fonts.add(family);
    const rules = rulesOf(work.contract!);
    for (const sets of [rules.styles, ...rules.when.map((rule) => rule.set)]) {
      for (const family of Object.values(sets).map((fields) => fields["font-family"])) if (family && !isToken(family)) fonts.add(family);
    }
  }
  return [...fonts].sort();
}

async function readFigma(config: Config, link: FigmaLink, works: Work[]): Promise<FigmaFile | undefined> {
  const key = config.figma.fileKey;
  for (const work of works) {
    const bound = work.contract!.bindings.figma?.fileKey;
    if (bound && bound !== key) work.blocked = `it is bound to another Figma file (${bound}) than figma.file in dsc.config.json (${key}).`;
  }
  const live = works.filter((work) => !work.blocked);
  if (!live.length) return undefined;
  const asked = live.map((work) => ({ key: work.contract!.id, name: work.name, nodeId: work.contract!.bindings.figma?.nodeId }));
  const { items, file: raw } = asCode(config, await link.read(asked, fontsOf(live).map((family) => config.figma.fonts[family] ?? family)));
  const file = withTokens(raw, config.figma.variables);
  for (const work of live) {
    const item = items.find((candidate) => candidate.key === work.contract!.id);
    const nodeId = work.contract!.bindings.figma?.nodeId;
    const other = item?.candidates?.[0];
    if (!item || item.error) {
      work.unread.figma = item?.error ?? "the plugin gave no answer for it";
      work.notes.push(`Figma could not read it: ${work.unread.figma}.`);
    } else if (item.gone) {
      work.blocked = `its Figma component set (node ${nodeId}) is gone. Bring it back in Figma, or take "nodeId" out of bindings.figma in ${work.path} to have a new one made.`;
    } else if (item.set) work.set = item.set;
    else if (other) {
      work.unread.figma = "a set with this name is in Figma, but it is not paired with this contract";
      work.notes.push(
        `Figma already has a set named "${work.name}" (page "${other.page}", node ${other.nodeId}). To pair with it, add "nodeId": "${other.nodeId}" under bindings.figma in ${work.path}. Until then nothing is written to Figma for it.`,
      );
    } else [work.create, work.unread.figma] = [true, "there is no component set in Figma yet"];
  }
  return file;
}

/**
 * Writes a contract or its last agreed copy. The first write for a new contract fails where a file is there, whatever the case of its
 * name: a contract is never made again over one a person has. Hands back whether it wrote.
 */
function put(config: Config, work: Work, rel: string, text: string): boolean {
  const file = path.join(config.root, rel);
  mkdirSync(path.dirname(file), { recursive: true });
  try {
    writeFileSync(file, text, work.fresh?.delete(rel) ? { flag: "wx" } : {});
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    work.blocked = `${rel} is there already, and a new contract never writes over a file. It was left as it is. Move it away, or give it the contract by hand.`;
    return false;
  }
}

export async function run(config: Config, options: Options, connect: Connect, render: Render = renderLooks): Promise<Result> {
  const works = load(config, options);
  const result = await pass(config, options, connect, render, works).catch((error: unknown) => (error instanceof Error ? error : new Error(String(error))));
  // A new component is kept only with a contract that names it. Where the contract was not written after all (it came to be blocked, or
  // the run threw), the files go again: nothing is left on disk that no contract names.
  for (const work of works.filter((one) => one.written && !one.written.kept)) {
    work.written!.undo();
    // With the files go the lines about them: what the run said of the component, and every edit it made in the two files.
    const about = [work.written!.file, work.written!.sheet].flatMap((file) => (file === undefined ? [] : [`${file}:`]));
    [work.did, work.notes] = [work.did, work.notes].map((lines) => lines.filter((line) => !work.written!.said.includes(line) && !about.some((file) => line.startsWith(file))));
    if (work.blocked) work.blocked += ` ${work.written!.file} was written before that was found, and is taken away again: nothing would name it.`;
  }
  if (!(result instanceof Error)) return result;
  // A run never ends without saying what it changed: what was written before it threw goes with the error, whatever threw.
  // What was decided and not written is not on that list: a conflict --prefer settled is said there only as the writes that followed from it.
  throw Object.assign(result, { wrote: works.flatMap((work) => work.did.filter((line) => !line.startsWith("settled ")).map((line) => `${work.name}: ${line}`)) });
}

async function pass(config: Config, options: Options, connect: Connect, reader: Render, works: Work[]): Promise<Result> {
  // What the project's build has yet to make of the classes this run wrote, by stylesheet (0173). Every look after that is read with it.
  const ahead: Record<string, string> = {};
  const render: Render = (how, jobs) => reader(Object.keys(ahead).length ? { ...how, texts: ahead } : how, jobs);
  if (!works.length) return { items: [], figma: {} };
  const ready = () => works.filter((work) => !work.blocked && work.contract);
  let project = loadProject(config.root, config.code.tsconfig);
  for (const work of ready()) readCode(config, project, work);
  await readLooks(config, render, ready());
  // A new contract for a component that does not render would have no look, no state and no reach, and would never be made again (0075).
  // With the props that multiply its mounts, so that a person can pick the ones to cut (0110).
  const many = (work: Work) => (work.code?.props ?? []).flatMap((prop) => (prop.type === "enum" ? [`${prop.name} (${prop.options!.length})`] : prop.type === "boolean" ? [prop.name] : [])).join(", ");
  // The props code requires and the tool does not give, which can stop a render (0284).
  const needed = (work: Work) => ((list) => (list.length ? ` Code requires props the tool does not give it: ${list.map((item) => `${item.name} (${item.reason})`).join(", ")}.` : ""))((work.code?.notCarried ?? []).filter((item) => item.required));
  const unbuilt = (list: Work[]) => list.forEach((work) => work.fresh && work.unbuilt && !work.written && (work.blocked = `no contract is written for it: ${work.noLook}.${needed(work)} Put that right and run dsc generate again.${/mounts to read/.test(work.noLook ?? "") ? ` Its props with options, and its true/false props: ${many(work)}.` : ""}`));
  unbuilt(ready());

  const figma: Result["figma"] = {};
  let link: FigmaLink | undefined;
  if (options.figma !== true) figma.reason = options.figma;
  else if (!config.figma.fileKey) figma.reason = "figma.file in dsc.config.json is empty";
  else {
    try {
      link = await connect(config.figma.fileKey);
      figma.name = link.fileName;
    } catch (error) {
      [figma.reason, figma.failed] = [message(error), true];
    }
  }
  try {
    let file: FigmaFile | undefined;
    try {
      if (link) file = await readFigma(config, link, ready());
    } catch (error) {
      // It connected and then gave no reading: Figma is not read, and nothing is written to it.
      link!.close();
      [link, figma.name, figma.reason, figma.failed] = [undefined, undefined, message(error), true];
    }
    if (!link) for (const work of works) work.unread.figma = figma.reason;
    // A contract made from Figma alone (generate --from figma) is written only from a set that was read.
    if (options.onlyRead) for (const work of ready()) if (!work.set) work.blocked = `Figma was not read (${work.unread.figma ?? figma.reason}), so no contract is written from it.`;

    // The values of the tokens, before anything is decided from a look that was made of them (0161). What this changes is read again: code
    // in the browser, and the sets in Figma, whose layers stand at what their variables are worth.
    const [made, mode] = [new Set<string>(), options.sync ? (options.apply ? "apply" : "sync") : "status"] as const;
    const tokens = async (): Promise<Awaited<ReturnType<typeof holdTokens>> | undefined> => {
      const seen = ready().filter((work) => work.raw);
      if (!link || !file || !seen.length) return undefined;
      const [used, code] = [new Map<string, Set<string>>(), {} as CodeTokens];
      for (const work of ready()) for (const [token, fields] of tokensOf(work.contract!)) used.set(token, new Set([...(used.get(token) ?? []), ...fields]));
      const pageOf = (raw: RawLook): CodeTokens => ({ [FIRST_MODE]: raw.tokens, ...raw.modes });
      for (const work of [...seen].reverse()) for (const [mode, found] of Object.entries(pageOf(work.raw!))) code[mode] = { ...code[mode], ...found };
      const [own, from] = [link, file];
      const got = await holdTokens({
        config, used, code, file, sets: ready().flatMap((work) => work.set ?? []), made, mode, ...(options.prefer ? { prefer: options.prefer } : {}),
        retry: async (token, texts) => {
          const work = seen.find((one) => token in one.raw!.tokens)!;
          const job = jobOf(config, work);
          const there = (await render({ ...renderOptions(config), sheets: { [job.key]: texts } }, [{ ...job, cases: job.cases.slice(0, 1) }])).get(job.key);
          return there && "look" in there ? pageOf(there.look) : undefined;
        },
        ...(own.tokens && !options.onlyRead ? { write: async (writes: TokenDecision[]) => {
          const values = writes.map((d): VariableWrite => ({ id: d.variable.id, ...(d.mode === FIRST_MODE ? {} : { mode: d.mode }), value: typeof d.raw === "string" ? (config.figma.fonts[d.raw] ?? d.raw) : d.raw! }));
          const reply = asCode(config, await own.tokens!(values));
          return { ...reply, file: withTokens({ ...reply.file, fonts: { ...from.fonts, ...reply.file.fonts } }, config.figma.variables) };
        } } : {}),
      });
      file = got.file;
      return got;
    };
    const values = await tokens();
    if (values?.changed) await readLooks(config, render, ready());
    if (values && mode === "apply" && values.did.length) {
      const drawn = ready().filter((work) => work.set);
      const { items } = asCode(config, await link!.read(drawn.map((work) => ({ key: work.contract!.id, name: work.name, nodeId: work.set!.nodeId })), []));
      for (const work of drawn) work.set = items.find((item) => item.key === work.contract!.id)?.set ?? work.set;
    }

    /** The three sides of one component, decided: as code renders now, or as it would with another rendering. */
    const decide = (work: Work, raw: RawLook | null = work.raw) =>
      evaluate({
        contract: work.contract!, base: work.base, naming: config.naming, disabledProp: config.code.disabledProp,
        code: work.code, figma: work.set, createFigma: work.create, unread: work.unread, allowDelete: options.allowDelete,
        raw, drawn: work.drawn, ...(options.prefer ? { prefer: options.prefer } : {}), ...(work.written ? { written: true } : {}),
        ...(work.noLook === undefined ? {} : { noLook: work.noLook }),
        // The setup file's width is tried once. Where the component was not that wide, the rest of the run reads it with none.
        ...(config.code.width === undefined || work.unfit !== undefined ? {} : { first: config.code.width }),
        ...(file === undefined ? {} : { file }), others: othersOf(config, work),
        ...(config.figma.collection === undefined ? {} : { collection: config.figma.collection }),
      });
    /**
     * What --prefer settled in a merge is kept, and said once among what was written, so it does not pass for a plain change. Every merge the
     * run takes a contract from comes through here: the look of each round, and the first merge a new component is made from (0048).
     */
    const settle = (work: Work, e: Evaluation): Evaluation => {
      const settled = e.decisions.filter((d) => d.settled).length;
      if (options.prefer && settled) work.settled = { side: options.prefer, facts: new Set([...(work.settled?.facts ?? []), ...e.decisions.flatMap((d) => (d.settled ? [d.address] : []))]) };
      const side = { contract: "the contract", code: "code", figma: "Figma" }[options.prefer ?? "code"];
      if (options.apply && settled && !work.blocked && !e.errors.length && !work.did.some((line) => line.startsWith("settled "))) work.did.push(`settled ${settled === 1 ? "1 conflict" : `conflicts over ${settled} values`} for ${side} (--prefer ${options.prefer})`);
      return e;
    };
    const look = (work: Work) => {
      const e = decide(work);
      // How much of a set did not come across is said when its parts are proposed, and stays said to the end of that run.
      if (e.left) work.left = e.left;
      else if (work.left) e.notCarried.figma.unshift(work.left);
      if (e.unfit) work.unfit = e.unfit;
      else if (work.unfit) e.notCarried.code.unshift(work.unfit);
      work.evaluation = e;
      if (e.errors.length) work.blocked = `the contract would not be valid after the merge: ${e.errors.join("; ")}`;
      else if (e.tooMany) work.blocked = `its look is not compared, and nothing is written for it: ${e.tooMany}.`;
      return settle(work, e);
    };
    /**
     * The look of each, decided. A look counts only where code was rendered with every mount at the width the contract it leaves gives it (0050):
     * where it was not, code is rendered again at those widths and decided again, also in a run that writes nothing. So a width another side
     * gives the contract is checked in the run that says it. One that still does not hold after three turns is said, and nothing is written for it.
     */
    const looks = async (batch: Work[]) => {
      for (let [turn, off] = [0, nestedFirst(batch)]; ; turn++) {
        for (const work of off) {
          // A new contract whose mounts pass the limit only now, with the true/false props this look drew as variants, gets its reach here (0056).
          const e = look(work);
          const reach = work.fresh && work.code && !work.blocked && e.contract.reach === undefined ? reachFor(work.code, config.code.disabledProp, switchesOf({ contract: e.contract })) : undefined;
          if (reach !== undefined) look(Object.assign(work, { contract: { ...work.contract!, reach } }));
        }
        // A plan the planner refuses (the contract this run wrote asks for too many mounts) is not rendered again, and nothing is decided without
        // the look: the run keeps the look the contract was written from, records that, and says why it could not read it again.
        const rendered = (work: Work) => {
          try { return atItsWidths(work.raw!, planOf(config, work, work.evaluation!.contract), work.evaluation!.contract); } catch (error) {
            const line = `How it looks in code cannot be read again with the contract as this run wrote it: ${message(error)}.`;
            return work.notes.includes(line) || work.notes.push(line) > 0;
          }
        };
        off = off.filter((work) => !work.blocked && work.raw && !rendered(work));
        if (!off.length) return;
        if (turn === 3) return off.forEach((work) => void (work.blocked = `root reads differently at each width it is mounted at, so the width it is shown at (${SHOWN_WIDTH}) could not be checked`));
        await readLooks(config, render, off, true);
        unbuilt(off);
      }
    };
    // A contract that names no component in code gets one, where the setup file says how. It comes from the contract as this run leaves it
    // (0048): Figma is read and the first look decided before any code file is made. Then code is read again, as it now is.
    const fresh = config.code.create ? ready().filter((one) => !one.contract!.bindings.code) : [];
    const [firsts, apply] = [fresh.map((work) => settle(work, decide(work))), Boolean(options.sync && options.apply)];
    tokensNew(config, fresh, firsts, apply);
    const first = new Map(fresh.map((work, n) => [work, firsts[n]!]));
    for (const work of nestedFirst(fresh, (one) => first.get(one)!.contract)) project = newComponent(config, project, work, first.get(work)!, apply, await picturesNew(config, link, first.get(work)!));
    for (const work of fresh.filter((one) => one.written)) readCode(config, project, work);
    await readLooks(config, render, fresh.filter((one) => one.written && !one.blocked));
    // A drawing the component was just written with is held as code shows it (0082), which is how a contract made from code holds one.
    for (const work of fresh) for (const [part, markup] of work.written && work.raw ? drawingsIn(work.raw, work.contract!.anatomy!) : []) part.svg = markup;
    // A component the tool has just written gets its stylesheet, where the setup file names one. Then it is read again, as it now is.
    for (const work of ready().filter((one) => one.written)) {
      const why = unrendered(work);
      if (why !== undefined) project = unwrite(config, work, why);
    }
    const styled = ready().filter((work) => work.written?.sheet !== undefined);
    for (const work of styled) project = await styleNew(config, project, render, work, (raw) => decide(work, raw));
    if (styled.length) for (const work of styled) readCode(config, project, work);
    if (styled.length) await readLooks(config, render, styled.filter((work) => !work.blocked));
    /** Variables already said to be made in this run. Each is made once for the whole file. */
    const listed = new Set<string>();
    await looks(ready());
    for (const work of ready()) {
      const e = work.evaluation!;
      const source = work.contract!.bindings.code?.file;
      // A token swap is tried before anything is written, and a trial writes nothing: a run without --apply says what would be swapped.
      if (options.sync && !work.blocked) work.swaps = await provenSwaps(config, project, render, work, (raw) => decide(work, raw));
      if (work.swaps) work.swapped = new Set(work.swaps.moved);
      if (work.blocked || options.apply) continue;
      if (e.contract !== work.contract || work.dirty || unfiled(work)) work.would.push(`write ${work.path}`);
      for (const op of e.ops) work.would.push(...opLines(op).map((line) => `Figma: ${line}`));
      if (e.draws) work.would.push("Figma: then draw the look of the new variants");
      // A family the file cannot use is said before the set is made (0117): the look is planned only once its variants are there.
      for (const family of e.draws && file ? fontsOf([work]).filter((one) => !file!.fonts[config.figma.fonts[one] ?? one]?.length) : []) work.would.push(`Figma: "${family}" is not a font this Figma file can use, so its text would not be drawn as code has it. Name the family Figma draws in its place in the setup file (figma.fonts)`);
      for (const { id, value } of e.variables.filter((variable) => !listed.has(variable.id))) work.would.push(`Figma: create variable ${listed.add(id) && id} = ${value}`);
      for (const place of work.swaps?.places ?? []) work.would.push(swapLine(place));
      // A line for a person is not something --apply writes. With the swaps written, fewer are left.
      for (const edit of [...e.edits.filter((one) => one.kind !== "manual"), ...(work.swaps?.rest ?? e.edits.filter((one) => one.kind === "manual"))]) {
        if (edit.kind === "manual") work.todo.push(`${source}: ${edit.text}`);
        // An edit the write could not make is said as the write would say it (0260).
        else ((why) => (why ? work.todo : work.would).push(`${source}: ${phrase(edit)}${why ? `. Not done for you: ${why}.` : ""}`))(((code) => code && unplanned(project, code.file, code.export, [config.code.disabledProp], edit))(work.contract!.bindings.code));
      }
      // Agreement reached by hand counts only once it is recorded: a later change is compared with the record.
      const recorded = existsSync(baseFile(config, work)) ? readFileSync(baseFile(config, work), "utf8") : formatBase(emptyBase(e.base.id));
      // Fields the tool learned since, with nothing there on either side, are no news (0184).
      const known: Base = JSON.parse(JSON.stringify(e.base));
      for (const [part, field] of e.learned ?? []) for (const copy of [known.look?.code, known.look?.figma]) delete copy?.styles[part]?.[field];
      if ([e.base, known].some((copy) => formatBase(copy) === recorded)) continue;
      // Said on its own only when nothing else would send the owner to sync --apply.
      if (!work.would.length) work.notes.push("What the sides agree on now is not recorded yet. Run dsc sync --apply to record it.");
      work.would.push(`record what the sides agree on (${baseRel(config, work)})`);
    }
    if (!options.apply && link) await holdSets(config, link, render, ready());
    if (!options.apply) return { items: works, figma, ...(values ? { tokens: values } : {}) };

    /** Writes down which set, in which file, this contract goes with. */
    const bind = (work: Work, nodeId: string) => {
      const bound = { ...work.contract!.bindings.figma, fileKey: config.figma.fileKey, nodeId };
      [work.contract, work.dirty] = [{ ...work.contract!, bindings: { ...work.contract!.bindings, figma: bound } }, true];
    };
    const untried = (work: Work, what: unknown) => !work.tried.includes(JSON.stringify(what));
    const edits = (work: Work): CodeEdit[] => work.evaluation!.edits.filter((edit) => edit.kind !== "manual" && untried(work, edit));
    const ops = (work: Work) => (link && !options.onlyRead && !work.halted && work.evaluation!.ops.length && untried(work, work.evaluation!.ops) ? work.evaluation!.ops : []);
    const busy = (work: Work) => work.evaluation!.contract !== work.contract || work.dirty || unfiled(work) || ops(work).length > 0 || edits(work).length > 0 || work.swaps !== undefined;
    // Two rounds: Figma gets its properties and variants in the first and their look in the second.
    for (let round = 0; round < 2; round++) {
      const batch = nestedFirst(ready().filter(busy));
      if (!batch.length) break;
      const edited: Work[] = [];
      for (const work of batch) {
        const e = work.evaluation!;
        const binding = work.contract!.bindings.code;
        if (e.contract !== work.contract) [work.contract, work.dirty] = [e.contract, true];
        // What the contract takes from another side stays that side's change, also on the next run.
        work.base = { ...work.base, relayed: { ...work.base.relayed, ...e.relays } };
        // A conflict --prefer settled against code leaves code behind for the rest of this run too. Else, once the other side is put back,
        // what code has would pass for a change code alone made, and win.
        if (e.decisions.some((d) => d.settled && d.to.includes("code")) && e.base.look) work.base = { ...work.base, look: { ...(work.base.look ?? e.base.look), code: e.base.look.code } };
        // A set paired by hand: with the file written down, its node id is never looked up in another file.
        if (unfiled(work)) bind(work, work.set!.nodeId);
        // The token swaps a render proved: the token's name changes in the stylesheet, and nothing else in it.
        // Places are counted in the text they were proved on. Where another write of this run has changed the file since, nothing is written from them.
        const swaps = work.swaps?.places ?? [];
        for (const sheet of new Set(swaps.map((place) => place.file))) {
          const [target, proved] = [path.join(config.root, sheet), work.swaps!.texts.get(sheet)];
          if (readFileSync(target, "utf8") !== proved) continue;
          // Each file's lines are said as it is written, so that a throw at the next file leaves nothing written and unsaid.
          writeFileSync(target, withSwaps(proved, swaps.filter((place) => place.file === sheet)));
          work.did.push(...swaps.filter((place) => place.file === sheet).map((place) => swapLine(place, true)));
        }
        // Until the project's build has made the new classes, this run reads the stylesheets as they will be. An edit of a prop is made in the script as it now is.
        const yet = new Map(swaps.flatMap((place) => place.rules ?? []).map(({ file }) => [file, ahead[file] ?? readFileSync(path.join(config.root, file), "utf8")]));
        Object.assign(ahead, textsWith(yet, swaps.flatMap((place) => place.rules ?? [])));
        if (yet.size) work.notes.push(`${[...yet.keys()].join(" and ")} has no rule yet for ${[...new Set(swaps.filter((place) => place.rules?.length).map((place) => place.now))].join(", ")}. Build your styles before the next run.`);
        if (swaps.some((place) => !SHEET.test(place.file))) project = loadProject(config.root, config.code.tsconfig);
        work.swaps = undefined;
        const list = edits(work);
        if (binding && list.length) {
          work.tried.push(...list.map((edit) => JSON.stringify(edit)));
          // What an edit wrote goes on the list as it is written: a throw at a later edit leaves nothing unsaid.
          const had = work.did.length;
          const done = applyEdits(project, binding.file, binding.export, [config.code.disabledProp], list, work.did);
          project = done.project;
          work.todo.push(...done.todo);
          if (work.did.length > had && !edited.includes(work)) edited.push(work);
        }
        if (swaps.length && !edited.includes(work)) edited.push(work);
      }
      const sent = batch.filter((work) => ops(work).length);
      if (link && sent.length) {
        const targets = sent.map((work): ApplyTarget => ({ key: work.contract!.id, nodeId: work.set?.nodeId, ops: work.evaluation!.ops }));
        const had = new Set((file?.variables ?? []).map(tokenOf));
        // If the plugin goes away here, code and the contract are already changed. Say so, and finish the rest.
        let lost: string | undefined;
        const reply = await link.apply(config.figma.page, asFigma(config, targets), { naming: config.naming, disabledProp: config.code.disabledProp }).then((got) => asCode(config, got), (error) => void (lost = message(error)));
        // The answer to a change lists the fonts of its own layers only, so the fonts asked about before are kept.
        if (reply) file = withTokens({ ...reply.file, fonts: { ...file?.fonts, ...reply.file.fonts } }, config.figma.variables);
        const fresh = new Set((reply ? file!.variables : []).map(tokenOf).filter((id) => !had.has(id)));
        for (const id of fresh) made.add(id);
        for (const work of sent) {
          const e = work.evaluation!;
          work.tried.push(JSON.stringify(e.ops));
          const item = reply?.items.find((candidate: ApplyItem) => candidate.key === work.contract!.id);
          // After a failure the plugin still says how the set reads. If that is not how it read before, part was done.
          const some = item?.error && item.set && JSON.stringify(item.set) !== JSON.stringify(work.set);
          if (!item?.set || item.error) {
            work.notes.push(`Figma ${some ? "took only some of" : "did not take"} the changes: ${item?.error ?? lost ?? "the plugin gave no answer"}.`);
            work.halted = true;
          } else {
            work.did.push(...e.variables.filter((variable) => fresh.delete(variable.id)).map(({ id, value }) => `Figma: created variable ${id} = ${value}`), ...e.ops.flatMap((op) => opLines(op).map((line) => `Figma: ${line}`)));
            work.drawn = e.drawn;
          }
          if (!item?.set) continue;
          if (work.create) {
            bind(work, item.set.nodeId);
            // The set was made from the contract, so what was agreed before it existed still stands.
            work.base = { ...work.base, figma: { ...work.base.figma, nodeId: item.set.nodeId } };
          }
          [work.set, work.create] = [item.set, false];
          delete work.unread.figma;
        }
      }
      const save = (work: Work) => {
        if (!work.dirty || !put(config, work, work.path, formatContract(work.contract!))) return;
        work.dirty = false;
        if (work.written) work.written.kept = true;
        if (!work.did.includes(`wrote ${work.path}`)) work.did.unshift(`wrote ${work.path}`);
      };
      batch.forEach(save);
      // Read again what was changed, and look once more: only what all sides now agree on moves the last agreed copy.
      for (const work of edited) readCode(config, project, work);
      await readLooks(config, render, edited.filter((work) => !work.blocked));
      await looks(batch.filter((work) => !work.blocked));
      // A drawn layer has a value in every field, also where code could state none and the contract says nothing: no border, or a place
      // of its own (Figma holds a layer that is out of the layout to a side, at 0). The contract takes those in the run that draws, and
      // is decided once more: else the last agreed copy would hold them, the contract would read "at rest" there (0019), and differ for good.
      for (const work of batch.filter((one) => !one.blocked && one.drawn.length && one.evaluation!.contract !== one.contract)) {
        [work.contract, work.dirty] = [work.evaluation!.contract, true];
        save(work);
        look(work);
      }
    }
    for (const work of ready()) {
      const e = work.evaluation!;
      const source = work.contract!.bindings.code?.file;
      work.todo.push(...e.edits.flatMap((edit) => (edit.kind === "manual" ? [`${source}: ${edit.text}`] : [])));
      const text = formatBase(e.base);
      const target = baseFile(config, work);
      if (!work.fresh?.has(baseRel(config, work)) && existsSync(target) && readFileSync(target, "utf8") === text) continue;
      if (put(config, work, baseRel(config, work), text)) work.did.push(`recorded what the sides agree on (${baseRel(config, work)})`);
    }
    // Once more at the end: a variable this run made gets its value in every further mode, and what agrees now is recorded.
    const ended = await tokens();
    if (link) await holdSets(config, link, render, ready());
    return { items: works, figma, ...(ended ? { tokens: { ...ended, did: [...(values?.did ?? []), ...ended.did] } } : {}) };
  } finally {
    link?.close();
  }
}
