// One component, all three sides: what differs, and what each side should be given.
import { emptyBase, nextBase } from "./base";
import type { Base } from "./base";
import { planCode, readCode } from "./code";
import type { CodeComponent, CodeEdit, CodeReading } from "./code";
import { codeLook, proposeAnatomy, restyling, seenDefaults, stateChanges, type CodeLook } from "./code-look";
import type { Near } from "./code-look";
import { DEFAULT_NAMES, isSwitch, keptOn, rested, rulesOf, slotOf, spaceOf, typeName, validateContract, withPaths, withRules } from "./contract";
import type { Contract, Names, Naming, Prop, Value } from "./contract";
import { addr, applyFacts, contractFacts, defaultFor, parts, sidesFor } from "./facts";
import type { Facts, Side } from "./facts";
import { planFigma, readFigma, switchOf, withStates } from "./figma";
import type { FigmaNames, FigmaReading, FigmaSet, Op } from "./figma";
import { PAINT, figmaLook, planLook, proposeFromFigma, tokenOf, tokenText, unaliased } from "./figma-look";
import type { FigmaLook } from "./figma-look";
import { COMBINATION_LIMIT, HAIR, LAID, LAID_STEP, RESTING, SHOWN_WIDTH, SIZE_WORDS, Z_ORDER, WIDTHS, awayCounts, canon, cellKey, cells, OWN, STATE, isToken, lookAddr, lookParts, partsOf, px, pxOf, restCell, shows, tokenId, variantKey, awayOf, shadowsOf, color, tokensIn } from "./look";
import type { Gauge, Cell, FigmaFile, RawLook, RawMount, RawToken, RenderCase, Rules, Space, Stood } from "./look";
import { mergeLook } from "./look-merge";
import { lentTexts, swapLabel, wordsFor } from "./nested";
import type { Others } from "./nested";
import type { Spoke } from "./look-merge";
import { textOf, toLabel } from "./naming";
import { merge } from "./merge";
import type { Decision, Relay } from "./merge";
import { cover, foldSides, prune, settle, unfold, valueAt } from "./rules";
import { seen } from "./says";
import type { Seen } from "./says";

export interface Input {
  contract: Contract;
  base: Base;
  naming: Naming;
  disabledProp: string;
  /** The component as read from code. Null when it was not read; `unread.code` says why. */
  code: CodeComponent | null;
  /** The set as Figma has it. Null when Figma was not read, or has no set for this contract. */
  figma: FigmaSet | null;
  /** Figma was read and has no set for this contract, so one is planned from the contract. */
  createFigma?: boolean;
  unread?: Partial<Record<Side, string>>;
  allowDelete?: boolean;
  /** The side whose value settles a conflict (`--prefer`). Left out: a conflict writes nothing. */
  prefer?: Side;
  /** The component as a browser rendered it. Null or left out when it was not rendered; `noLook` says why. */
  raw?: RawLook | null;
  noLook?: string;
  /** What Figma said about the file as a whole: its variables and fonts. */
  file?: FigmaFile;
  /** The variable collection new variables go into. Left out: none are made. */
  collection?: string;
  /** The look addresses this run has already written to Figma (`drawn` of the evaluation before this one). */
  drawn?: string[];
  /** What tokens are worth where no code was rendered to say it: Paste takes it from the file's variables. */
  tokens?: Record<string, RawToken>;
  /** The component was written by the tool in this run, from the contract. How it looks is where code stands, not something code says. */
  written?: boolean;
  /** The width the setup file gives a component that fills (0050), in the contract's form. It is the first value, where this evaluation proposes the parts from code. */
  first?: string;
  /** The other contracts of the folder: what a part that is another component (0167) is told from. */
  others?: Others;
}

export interface Evaluation {
  decisions: Decision[];
  /** The contract after the changes it takes. The same object when it takes none. */
  contract: Contract;
  /** Why the merged contract would not be valid. When there are any, nothing is planned. */
  errors: string[];
  /** What Figma is asked to do now. Its properties and variants come first; the look is drawn in a round of its own. */
  ops: Op[];
  /** What Figma cannot be made to do. With one about its properties `ops` is empty; one about the look only says what was left out. */
  problems: string[];
  edits: CodeEdit[];
  notCarried: { code: string[]; figma: string[] };
  /** The last agreed copy, moved forward for every fact the sides agree on now. */
  base: Base;
  /** Fields the tool learned after the contract was made, at rest on every side (0184): the part and the field. `base` holds them, and a copy without them is as good. */
  learned?: (readonly [part: string, field: string])[];
  /** What the contract takes from other sides. Once it is written, add these to `base.relayed` for the next look. */
  relays: Record<string, Relay>;
  /** What each token a variable of Figma's gives is worth on a layer that uses it, with the field it was read for (0077). */
  worth: Record<string, [field: string, plain: string]>;
  /** Variables the drawing makes in Figma: the token and its value. */
  variables: { id: string; value: string }[];
  /** Figma gets variants in this round that are drawn in the next one. */
  draws: boolean;
  /** The combinations the look was compared over. Null when there is no look yet. */
  space: Space | null;
  /** The variant of the set for each of them that has one, by its node id. */
  nodes: Map<string, string>;
  /** By combination: the size of what stands in a slot in Figma and hugs nothing (0225). */
  stood: Map<string, Stood[]>;
  /** By combination: the element of each part in code (0241). */
  seen?: CodeLook["seen"];
  /** The look addresses the operation in `ops` writes. Pass them on as `drawn` once it is done. */
  drawn: string[];
  /** Said in the run that proposes the parts from Figma: how many of the set's layers got no part, and which. */
  left?: string;
  /** Said where the look has more combinations than are laid out: how many, of which props. Nothing of the look is decided then. */
  tooMany?: string;
  /** Said where the setup file's width was tried and the component was not that wide in a box that wide (0050): no width is declared, and why. */
  unfit?: string;
}

/** Names that have to be one of a kind on their side, and are not. Each side finds things by name. */
function clashes(facts: Facts, disabledProp: string): string[] {
  const errors: string[] = [];
  const seen = new Map<string, string>();
  const claim = (what: string, scope: string, name: Value, who: string) => {
    const other = seen.get(`${scope}\n${name}`);
    if (other !== undefined) errors.push(`${who} and ${other} have the same ${what}: "${name}"${scope === "figma" && `${who}${other}`.split("props.").length === 3 ? ". Name one of the two under code.attributes in the setup file, or give it a label of its own in its contract" : ""}`);
    else seen.set(`${scope}\n${name}`, who);
  };
  for (const [address, name] of facts) {
    const [root, a = "", b, c, d] = parts(address);
    if (root === "props" && b === "code") {
      if (name === disabledProp) errors.push(`props.${a}: its code prop "${name}" is the one that carries the disabled state; list "disabled" under states instead`);
      claim("code prop", "code", name, `props.${a}`);
    } else if (root === "props" && b === "figma") {
      if (c === "label") claim("Figma label", "figma", name, `props.${a}`);
      else claim("Figma label", `figma ${a}`, name, `option "${d}" of props.${a}`);
    } else if (root === "states" && a === "figma") {
      if (b === "label") claim("Figma label", "figma", name, "the state property");
      else claim("Figma label", "figma @state", name, b === "default" ? "the resting state" : `state ${c}`);
    }
  }
  return errors;
}

export function evaluate(input: Input): Evaluation {
  const { contract, base, naming, disabledProp } = input;
  const facts = contractFacts(contract, naming);
  // What is drawn as an option of the state property and is no state is a true/false prop (0198).
  input = { ...input, figma: input.figma && withStates(input.figma, facts, base, naming) };
  // A set this contract was never paired with took no part in what was agreed, so for
  // everything Figma can show, the comparison with it starts from nothing.
  const stranger = input.figma !== null && input.figma.nodeId !== base.figma.nodeId;
  const agreed: Facts = new Map(Object.entries(base.facts).filter(([address]) => !stranger || !sidesFor(address, contract.props).includes("figma")));
  const why = noLook(input);
  const raw = why === undefined ? input.raw! : null;
  // From here on the component has the defaults the look shows where code writes none (0055).
  input = { ...input, code: input.code && seenDefaults(input.code, raw, restOf(contract)) };
  const code = input.code ? readCode(input.code, facts, agreed, disabledProp, raw ? stateChanges(raw) : why) : null;
  // What the contract keeps in code (0054) is not looked for in Figma: a property with such a prop's name is another prop's, or a new one.
  const shown = (all: Iterable<[string, Value]>) => [...all].filter(([address]) => sidesFor(address, contract.props).includes("figma"));
  const figma = input.figma ? readFigma(input.figma, new Map(shown(facts)), { ...base, facts: Object.fromEntries(shown(Object.entries(base.facts))) }, naming, disabledProp) : null;
  // And a prop it keeps in Figma is none of code's, also where code has one of that name.
  for (const prop of contract.props) if (keptOn(prop) === "figma") code?.names.delete(prop.name);
  const unread = { ...input.unread, ...(input.createFigma ? { figma: "there is no component set in Figma yet" } : {}) };
  const decisions = merge(agreed, { contract: { facts, cant: new Map() }, code, figma }, { allowDelete: input.allowDelete, unread, relayed: base.relayed, props: contract.props, ...(input.prefer ? { prefer: input.prefer } : {}) });
  const writes = (side: Side) => decisions.filter((d) => d.action === "write" && d.to.includes(side));

  const none: FigmaNames = { axes: new Map(), props: new Map() };
  const set = figma ? input.figma : input.createFigma ? null : undefined;
  const names = figma ? figma.names : input.createFigma ? none : undefined;
  const result: Evaluation = {
    decisions,
    contract,
    errors: [],
    ops: [],
    problems: [],
    edits: [],
    notCarried: { code: code?.notCarried ?? [], figma: figma?.notCarried ?? [] },
    base: nextBase({ ...base, facts: Object.fromEntries(agreed) }, decisions, set, names),
    relays: {},
    worth: {},
    variables: [],
    nodes: new Map(),
    stood: new Map(),
    draws: false,
    space: null,
    drawn: [],
  };
  // Said once (0054): what the contract keeps on one side, the other side is not given.
  for (const prop of contract.props) {
    for (const [kept, other] of [["code", "figma"], ["figma", "code"]] as const) {
      const options = typeof prop.only === "object" ? (prop.only[kept] ?? []) : [];
      const what = prop.only === kept ? "this prop" : options.length === 1 ? `the option "${options[0]}"` : options.length ? `${options.length} of its options` : undefined;
      const word = (side: Spoke) => (side === "code" ? "code" : "Figma");
      if (what) result.notCarried[other].push(`${prop.name}: the contract keeps ${what} in ${word(kept)} alone, so ${word(other)} is not given ${options.length > 1 ? "them" : "it"}`);
    }
  }

  const changes = writes("contract").map((d) => ({ address: d.address, value: d.winner }));
  let next = changes.length ? applyFacts(contract, changes, naming) : contract;
  if (changes.length) {
    // Rules about a prop, an option or a state that just went away go with it.
    const rules = rulesOf(next);
    const kept = prune(rules, spaceOf(next), partsOf(next.anatomy).map((part) => part.name));
    if (JSON.stringify(kept) !== JSON.stringify(rules)) next = withRules(next, kept);
  }
  // Proposed once, with the parts: a true/false prop whose switch changes how what is there looks is drawn in Figma as a variant.
  const turned = !next.anatomy && raw && input.code && code ? new Set(restyling(raw, input.code, disabledProp)) : new Set<string>();
  const turns = (name: string) => turned.has(code?.names.get(name) ?? "");
  if (next.props.some((prop) => typeName(prop.type) === "boolean" && turns(prop.name))) {
    next = { ...next, props: next.props.map((prop) => (typeName(prop.type) === "boolean" && turns(prop.name) ? { ...prop, bindings: { ...prop.bindings, figma: { ...prop.bindings?.figma, kind: "VARIANT" as const } } } : prop)) };
  }
  // A prop the setup file calls a slot (0168): code's type does not say it, so it is true or false until here.
  const slots = new Map((input.code?.props ?? []).flatMap((prop) => (prop.slot === undefined ? [] : [[prop.name, prop.slot]])));
  const slot = (prop: Contract["props"][number]) => (prop.type === "boolean" ? slots.get(code?.names.get(prop.name) ?? "") : undefined);
  if (next.props.some(slot)) next = { ...next, props: next.props.map((prop) => ((id) => (id === undefined ? prop : { ...prop, type: { slot: id } }))(slot(prop))) };
  // A text that only a component in this one shows (0167) is kept in code: no property of a set reaches into an instance, whose own stands in the panel.
  const lent = !next.anatomy && raw && input.code && code && input.others ? lentTexts(proposeAnatomy(raw, input.code, code.names, input.others).root, input.code, (name) => [...code.names].find(([, one]) => one === name)?.[0] ?? name) : [];
  if (lent.length) next = { ...next, props: next.props.map((prop) => (lent.includes(prop.name) && prop.only === undefined ? { ...prop, default: wordsFor(next, prop.name, naming), only: "code" } : prop)) };
  result.errors = validateContract(next);
  if (result.errors.length) return result;
  const after = contractFacts(next, naming);
  result.errors = clashes(after, disabledProp);
  if (result.errors.length) return result;
  result.contract = next;
  result.relays = Object.fromEntries(writes("contract").map((d) => [d.address, { value: after.get(d.address) ?? null, from: d.from }]));
  // What only the contract asks of the other sides has to still be in it after its own changes.
  for (const d of decisions) {
    const alone = d.action === "write" && d.from.length === 1 && d.from[0] === "contract" && d.winner !== undefined;
    if (alone && after.get(d.address) !== d.winner) [d.action, d.to] = ["none", []];
  }

  let want: Facts | null = null;
  if (figma) {
    want = new Map(figma.facts);
    for (const d of writes("figma")) {
      if (d.winner === undefined) want.delete(d.address);
      else want.set(d.address, d.winner);
    }
  } else if (input.createFigma) {
    want = new Map([...after].filter(([address]) => sidesFor(address, next.props).includes("figma")));
  }
  if (want) Object.assign(result, planFigma(input.figma, figma?.names ?? null, want, naming, next.name));
  // With no property for Figma to hold, a look is still something to draw: an icon, which others show as an instance (0170).
  if (input.createFigma && next.anatomy && !result.ops.length && !result.problems.length) result.ops = [{ op: "create", name: next.name, axes: [], props: [] }];
  if (code) result.edits = planCode(decisions, code, after, disabledProp).map((edit) => (edit.kind === "addProp" && next.props.some((prop) => slotOf(prop) && (prop.bindings?.code?.prop ?? prop.name) === edit.prop) ? { ...edit, slot: true as const } : edit));
  decideLook({ input, next, facts, raw, why: code ? (why ?? "") : (unread.code ?? "not read"), code, figma, stranger, unread }, result);
  return result;
}

/**
 * The mounts with the width each one's box is given (0050): what the contract's rules give the root as its shown width in the combination the
 * mount is of, where the root fills there; also in one with an option the contract does not have yet. A contract with no parts yet gives none.
 */
export function withWidths(cases: RenderCase[], contract: Contract): RenderCase[] {
  const [props, rules] = [spaceOf(contract).props, contract.anatomy ? rulesOf(contract) : undefined];
  const inCode = (name: string) => contract.props.find((prop) => prop.name === name)?.bindings?.code?.prop ?? name;
  return cases.map((c) => {
    // A prop code does not have stands at rest there.
    const cell = { values: Object.fromEntries(props.map((prop) => [prop.name, String(((asked) => (asked === undefined ? c.props[inCode(prop.name)] : asked in c.props))(textOf(inCode(prop.name))) ?? prop.default ?? prop.options[0])])), state: c.state };
    const width = rules && valueAt(rules, cell, "root", "width") === "fill" ? valueAt(rules, cell, "root", SHOWN_WIDTH) : null;
    return !width || width === "none" ? c : { ...c, width };
  });
}
/**
 * Whether a look was rendered with every mount's box at the width this contract gives it (0050). An evaluation counts only where its look was
 * rendered so for the contract it leaves. `cases` is the plan as it is now: the one the look was rendered from, but after a run that gave the
 * contract switches or another rest. Then the mounts are not the plan's, and the look does not count: code is rendered again.
 */
export function atItsWidths(raw: RawLook, cases: RenderCase[], contract: Contract): boolean {
  const mounts = [...raw.mounts, ...(raw.bare ?? [])];
  // The mounts also have to be the ones the contract now asks for: around the rest it has (0056), and with the true/false props it draws as variants.
  const same = (c: RenderCase, mount?: RawMount) => mount !== undefined && variantKey(c.values) === variantKey(mount.values) && c.state === mount.state && c.flip === mount.flip;
  return withWidths(cases, contract).every((c, i) => c.width === mounts[i]?.width && same(c, mounts[i]));
}
/** How far a contract has its mounts go (0056), for renderPlan: its reach, and the option each option prop rests at, by the prop's name in code. */
const restOf = (contract: Contract): Record<string, string> => Object.fromEntries(contract.props.flatMap((prop) => (typeof prop.default === "string" ? [[prop.bindings?.code?.prop ?? prop.name, prop.default]] : [])));
export const nearOf = (contract: Contract): Near | undefined => (contract.reach === undefined ? undefined : { reach: contract.reach, rest: restOf(contract) });

/** Gives each text prop of code's the words the contract has for it, where they are someone's own (0099): not the tool's, as a page gives them back, and no other prop's. */
export function shownWords(component: CodeComponent, contract: Contract, naming: Naming): void {
  const own = contract.props.filter((prop) => prop.type === "text" && typeof prop.default === "string" && /^\S+( \S+)*$/.test(prop.default) && prop.default !== defaultFor(prop.name, "text", [], naming));
  for (const prop of own.filter((prop) => own.every((other) => other === prop || other.default !== prop.default)))
    for (const mine of component.props) if (mine.type === "text" && mine.name === (prop.bindings?.code?.prop ?? prop.name)) mine.shown = prop.default as string;
}

/** Why there is no rendered look to read. Undefined when there is one. */
function noLook(input: Input): string | undefined {
  if (!input.raw) return input.noLook ?? "the look was not read";
  if (input.raw.mounts.some((mount) => mount.root)) return undefined;
  const error = input.raw.mounts.find((mount) => mount.error !== undefined)?.error;
  return error === undefined ? "the component rendered nothing" : `the component did not render: ${error}`;
}

interface LookSides {
  input: Input;
  /** The contract after the changes to its props and states. */
  next: Contract;
  /** The facts of the contract as it came in. */
  facts: Facts;
  raw: RawLook | null;
  /** Why code's look was not read, when it was not. */
  why: string;
  code: CodeReading | null;
  figma: FigmaReading | null;
  stranger: boolean;
  unread: Partial<Record<Side, string>>;
}

/**
 * The look: every field of every part in every combination. Decides it with the contract in the
 * middle, puts what the contract takes into its rules, plans the drawing in Figma, leaves code its
 * changes as lines to do by hand, and moves each side's last agreed copy. Adds all of it to `result`.
 */
function decideLook({ input, next, facts, raw, why, code, figma, stranger, unread }: LookSides, result: Evaluation): void {
  const { base, contract } = input;
  // A contract with no parts yet gets them proposed: from code where it names a component there, else from the layers of its set in Figma.
  const fromCode = !next.anatomy && raw && code && input.code ? proposeAnatomy(raw, input.code, code.names, input.others) : undefined;
  const drawn = !next.anatomy && !contract.bindings.code && input.figma && figma ? proposeFromFigma(input.figma, figma.names, input.others) : undefined;
  const proposed = fromCode ?? drawn?.anatomy;
  const anatomy = next.anatomy ?? proposed;
  if (!anatomy) return;
  // In a set a designer drew, an instance with a swap on it is in the slot of the property that shows it (0168).
  const swaps = drawn?.swaps ?? new Map<string, { slot: string; swap: string; open?: true }>();
  const filled = next.props.map((prop) => ((one) => (one && prop.type === "boolean" ? { ...prop, type: { slot: one.slot }, bindings: { ...prop.bindings, figma: { ...prop.bindings?.figma, ...(one.open && { open: true as const }), ...(one.swap === swapLabel({ ...prop, bindings: { figma: { ...(one.open && { open: true }) } } }, input.naming) ? {} : { swap: one.swap }) } } } : prop))(swaps.get(prop.name)));
  // One that no property shows is a prop of its own, always given (0196).
  const given = [...swaps].filter(([name]) => !next.props.some((prop) => prop.name === name)).map(([name, { slot, swap, open }]): Prop => ({ name, type: { slot }, default: true, bindings: { figma: { kind: "INSTANCE_SWAP", swap, ...(open && { open }) }, code: { prop: name } } }));
  const start: Contract = proposed ? { ...next, props: [...filled, ...given], anatomy: proposed } : next;
  // The instance swap of a slot is carried with its part.
  const known = new Set(start.props.flatMap((prop) => (slotOf(prop) ? [`${swapLabel(prop, input.naming)}: ${prop.bindings?.figma?.open ? "a slot" : "an instance-swap"} property`] : [])));
  result.notCarried.figma = result.notCarried.figma.filter((line) => !known.has(line));
  const space = spaceOf(start);
  // Every combination is laid out below, so more than the limit are not: 17,280 ended a run with the heap full. It is said, with what multiplies.
  // Where something is kept on one side (0054), they are each side's own, less those both show.
  const split = space.props.some((prop) => prop.sides);
  const per = (side: Spoke | "both") => space.props.map((prop): [string, number] => [prop.name, (side === "both" ? prop.sides?.code.filter((option) => prop.sides!.figma.includes(option)) : prop.sides?.[side] ?? prop.options)?.length ?? prop.options.length]);
  // Within a reach (0056) an option only Figma has is no step away from rest.
  const free = space.props.map((prop) => 1 + (prop.sides?.figma.filter((option) => !prop.sides!.code.includes(option)).length ?? 0));
  const times = (side: Spoke | "both", reach: number) => awayCounts(per(side).map(([, options]) => options), side === "figma" ? free : []).slice(0, reach + 1).reduce((n, some) => n + some, 0);
  const [reach, counted] = [space.reach ?? Infinity, (reach: number) => (times("code", reach) + (split ? times("figma", reach) - times("both", reach) : 0)) * (1 + space.states.length)];
  const count = counted(reach);
  const factors = (side: Spoke) => per(side).filter(([, options]) => !split || options > 1).map(([name, options]) => `${name} ${options}`).join(" × ");
  const within = `at most ${reach} ${reach === 1 ? "prop" : "props"} away from rest`;
  const inStates = (space.states.length ? `, each at rest and in ${space.states.length} ${space.states.length === 1 ? "state" : "states"}` : "") + (space.reach === undefined ? "" : `, with ${within}`);
  if (count > COMBINATION_LIMIT) return void (result.tooMany = `it has ${count} combinations of options and states (${split ? `in code ${factors("code")}, in Figma ${factors("figma")}` : factors("code")}${inStates}), and the limit is ${COMBINATION_LIMIT}`);
  const flat = partsOf(anatomy);
  const names = flat.map((part) => part.name);
  const all = cells(space);
  // What lies beyond a contract's reach (0056) is in none of this: said once, with how many it holds.
  if (count < counted(Infinity)) result.notCarried.code.push(`the contract holds ${count} of its ${counted(Infinity)} combinations of options and states: those with ${within} ("reach": ${reach})`);
  // A part that a true/false prop shows is read with that prop on, which is one more prop away where the combination has it off. In the
  // combinations at the edge of the reach it is therefore not held: no side has a word on it there, and it is said once.
  const rest = restCell(space).values;
  const edge = new Map(all.filter((cell) => awayOf(space, cell.values) === reach).map((cell) => [cellKey(cell), cell.values]));
  /** Each such part, with the prop that shows it or a part above it. */
  const brought = new Map<string, string>();
  for (const { name, parent, part } of flat) {
    const by = start.props.find((prop) => prop.name === part.visible?.prop);
    const prop = by && by.default !== true && !isSwitch(by) ? by.name : brought.get(parent ?? "");
    if (prop !== undefined) brought.set(name, prop);
  }
  const out = (part: string, values?: Record<string, string>) => ((by) => by !== undefined && values !== undefined && values[by] === rest[by])(brought.get(part));
  // Not held there: such a part, and the order of the parts of the box it is in, which is not told without it.
  const beyond = (at: string) => ((p) => p !== undefined && (out(p.part, edge.get(p.cell)) || (p.field === Z_ORDER && flat.some((one) => one.parent === p.part && out(one.name, edge.get(p.cell))))))(lookParts(at));
  if (edge.size && brought.size) result.notCarried.code.push(`${brought.size} ${brought.size === 1 ? "part that a true/false prop shows is" : "parts that a true/false prop shows are"} held only where at most ${reach - 1} other ${reach === 2 ? "prop is" : "props are"} away from rest (${[...brought.keys()].slice(0, 3).join(", ")}${brought.size > 3 ? ", …" : ""}): the prop that shows ${brought.size === 1 ? "it" : "them"}, switched, is one more`);
  // A part the contract keeps on one side (0057), with the parts in it: the other side has no word on it and is not given it. Said once a part.
  const apart = new Map<string, Spoke>();
  for (const { name, parent, part } of flat) {
    const side = part.only ?? apart.get(parent ?? "");
    if (side) apart.set(name, side);
    if (part.only) result.notCarried[part.only === "code" ? "figma" : "code"].push(`${name}: the contract keeps this part in ${part.only === "code" ? "code alone, so Figma" : "Figma alone, so code"} is not given it`);
  }
  const lacks = (side: Spoke, at: string) => ((kept) => kept !== undefined && kept !== side)(apart.get(lookParts(at)?.part ?? ""));
  // The combinations a side does not show (0054). It has no word on them, and none is missed.
  const [offCode, offFigma] = (["code", "figma"] as const).map((side) => new Set(split ? all.filter((cell) => !shows(space, side, cell)).map(cellKey) : []));
  const off = (side: Set<string>, at: string): boolean => side.size > 0 && side.has(lookParts(at)!.cell);
  const addresses = all.flatMap((cell) => flat.flatMap((part) => part.fields.map((field) => lookAddr(cell, part.name, field))));
  const rules = rulesOf(start);
  const said = unfold(rules, space);
  const k = raw && code && input.code ? codeLook(raw, anatomy, space, input.code, code.names, input.disabledProp, input.others) : null;
  if (k) result.seen = k.seen;
  // Where Figma's border takes no room, it is an outline for a part that has no look yet, and for one that has an outline and no border (0191).
  const shown = (part: string, field: string) => all.some((cell) => ((at) => [said.get(at), k?.facts.get(at)].some((value) => value !== undefined && value !== RESTING[field]))(lookAddr(cell, part, field)));
  const looked = (part: string) => [rules.styles, ...rules.when.map((rule) => rule.set)].some((set) => Object.keys(set[part] ?? {}).length > 0);
  const ringed = new Set(flat.filter(({ name }) => !WIDTHS.some((field) => shown(name, field)) && (shown(name, "outline-width") || (!k && !looked(name)))).map(({ name }) => name));
  const f = figma && input.figma ? figmaLook(input.figma, figma.names, anatomy, space, input.file ?? { variables: [], fonts: {} }, input.others, ringed) : null;
  if (f) [result.nodes, result.stood] = [new Map(f.nodes), f.stood];
  for (const [at, plain] of f ? f.worth : []) {
    const [value, field] = [f!.facts.get(at)!, lookParts(at)!.field];
    if (isToken(value)) result.worth[tokenId(value)] ??= [field, plain];
    else for (const [n, { token, sized }] of shadowsOf(value)!.entries()) {
      if (token !== undefined) result.worth[token] ??= ["color", color(shadowsOf(plain)![n]!.color)];
      for (const [gauge, id] of Object.entries(sized ?? {})) result.worth[id] ??= ["outline-width", px(shadowsOf(plain)![n]![gauge as Gauge])];
    }
  }
  const partKey = (cell: Cell, part: string) => addr(variantKey(cell.values), cell.state, part);
  // A part whose layer a variant does not have is not displayed there (0078). Where the contract, or else code, says the same, that is
  // agreement: Figma has no word on the rest of the part there, and no layer is made for it. Said once.
  const gone = new Set<string>();
  for (const cell of f ? all : []) {
    for (const { name } of flat) {
      const at = lookAddr(cell, name, "display");
      if (f!.undrawn.has(partKey(cell, name)) && f!.facts.get(at) === "none" && (said.get(at) ?? k?.facts.get(at)) === "none") gone.add(`${cellKey(cell)}\0${name}`) && f!.undrawn.delete(partKey(cell, name));
    }
  }
  const absent = (at: string) => ((p) => p !== undefined && p.field !== "display" && gone.has(`${p.cell}\0${p.part}`))(lookParts(at));
  const lone = [...new Set([...gone].map((key) => key.slice(key.indexOf("\0") + 1)))].sort();
  if (gone.size) result.notCarried.figma.push(`${lone.length} ${lone.length === 1 ? "part has" : "parts have"} no layer in the variants where ${lone.length === 1 ? "it is" : "they are"} not displayed (${lone.join(", ")}): none is made there`);
  // A variable code has no token for is compared by what it is worth on its layer, where that is what the contract says (0061). Said once.
  const worth = [...(raw && f ? f.worth : [])].filter(([at, plain]) => tokensIn(f!.facts.get(at)!).some((id) => !(id in raw!.tokens)) && (said.get(at) ?? k?.facts.get(at)) === plain);
  if (worth.length) result.notCarried.figma.push(`${worth.length} ${worth.length === 1 ? "value" : "values"} that Figma holds as a variable code has no token for (${[...new Set(worth.flatMap(([at]) => tokensIn(f!.facts.get(at)!).filter((id) => !(id in raw!.tokens))))].sort().join(", ")}) are compared by what the variable is worth there`);
  for (const [at, plain] of worth) f!.facts.set(at, plain);
  // A variant's own frame is the variant, and Figma cannot hide it (0070). Where the component is not displayed, by the contract or, where that
  // does not say, by code, Figma's variant stands for it and no difference is counted. Said once.
  const top = flat.find((one) => one.parent === undefined)?.name ?? "";
  const hidden = f ? all.map((cell) => lookAddr(cell, top, "display")).filter((at) => f.facts.get(at) === "shown" && (said.get(at) ?? k?.facts.get(at)) === "none") : [];
  if (hidden.length) result.notCarried.figma.push(`${hidden.length} ${hidden.length === 1 ? "combination where the component is not displayed is" : "combinations where the component is not displayed are"} drawn shown: a variant's own frame cannot be hidden in Figma`);
  // Nor is it held as a picture there: the browser has nothing to show beside it (0228).
  for (const at of hidden) f!.facts.set(at, "none"), result.nodes.delete(lookParts(at)!.cell);

  // What each side last agreed to. A set this contract was never paired with agreed to nothing.
  const nothing = (): Rules => ({ styles: {}, when: [] });
  const wasCode = unfold(prune(base.look?.code ?? nothing(), space, names), space);
  // A length code was laid out at a hair off what the contract says, or else what was last agreed, is that one (0192). Zero is nothing, not little.
  // So is one within a pixel that this machine could only measure in another font (0218).
  const near = (one: string, other: string | undefined, by = HAIR) => ((a, b) => !!a && !!b && Math.abs(a - b) <= by + 1e-9)(pxOf(one), pxOf(other ?? ""));
  for (const [at, value] of k?.facts ?? []) {
    const same = LAID.has(lookParts(at)?.field ?? "") || k!.rough.has(at) ? [said.get(at), wasCode.get(at)].find((one) => near(value, one, k!.rough.has(at) ? 1 : HAIR)) : undefined;
    if (same !== undefined) k!.facts.set(at, same);
  }
  // Where a look can be said in two ways, the contract's word stands if it is one of them (0211), and else what was last agreed: a side that still
  // has that has not moved, also where the contract has (0245).
  const told = (facts: Map<string, string>, also: Map<string, string>, was: Map<string, string>) => {
    for (const [at, other] of also) if (said.get(at) !== facts.get(at) && [said.get(at), was.get(at)].includes(other)) facts.set(at, other);
  };
  if (k) told(k.facts, k.also, wasCode);
  const wasFigma = stranger ? new Map<string, string>() : unfold(prune(base.look?.figma ?? nothing(), space, names), space);
  if (f) told(f.facts, f.also, wasFigma);
  // A variable that is another's alias says that one's token too (0252): where that is what the contract says, or was agreed, it stands.
  const alias = unaliased(input.file ?? { variables: [], fonts: {} });
  for (const [at, value] of [...(f?.facts ?? []), ...(f?.also ?? [])]) ((to) => to !== undefined && said.get(at) !== f!.facts.get(at) && f!.facts.set(at, to))([said.get(at), wasFigma.get(at)].find((one) => alias(value, one)));
  // An order Figma reads as `auto` is the contract's where that order, cut to the parts Figma has, is their own (0251).
  const ownOrder = (box: string) => partsOf(contract.anatomy, "figma").filter((one) => one.parent === box).map((one) => one.name);
  for (const [at, value] of f?.facts ?? []) if (value === "auto" && lookParts(at)?.field === Z_ORDER && said.get(at)?.split(" ").filter((name) => ownOrder(lookParts(at)!.part).includes(name)).join() === ownOrder(lookParts(at)!.part).join()) f!.facts.set(at, said.get(at)!);
  // The width a root that fills is shown at (0050) has two sides, the contract and Figma. Code is mounted in a box of that width and has no word
  // on it. Whether the root is as wide as `want` in the mount of that combination: undefined where its box was not given that width, else true,
  // or how it is not. This is the one place a laid-out width is held against a declared one, a token's length too.
  const fits = (shown: string, want: string): string | true | undefined => {
    const at = k?.widths.get(shown);
    if (!at || at.told !== want) return undefined;
    const wide = pxOf(isToken(want) ? (raw?.tokens[tokenId(want)]?.resolved ?? "") : want);
    if (wide === undefined) return "the token gives no length";
    return (at.laid !== undefined && Math.abs(at.laid - wide) <= LAID_STEP) || `the component is ${at.laid === undefined ? "of no width the browser gives" : px(at.laid)} wide in a box that wide`;
  };
  // Where the contract has no word on it yet, it starts at none: code has none to give.
  const unsaid = addresses.filter((at) => !said.has(at) && lookParts(at)?.field === SHOWN_WIDTH);
  for (const at of unsaid) said.set(at, "none");
  // The setup file's width is the first value, where the parts are proposed from code and code's root fills. A look rendered at another width
  // takes it for now. One rendered at it keeps it where the component is that wide in every combination. Else none is declared, and that is said.
  const firsts = fromCode && input.first !== undefined ? all.map((cell) => lookAddr(cell, "root", SHOWN_WIDTH)).filter((_, i) => k?.facts.get(lookAddr(all[i]!, "root", "width")) === "fill") : [];
  const unfit = firsts.map((at) => fits(at, input.first!)).find((how) => typeof how === "string");
  if (unfit !== undefined) result.unfit = `root: the setup file gives a width of ${input.first} (code.width), and ${unfit}, so no width is declared for it`;
  else for (const at of firsts) said.set(at, input.first!);
  // A variant's own frame has nothing to fill in Figma. Where the contract says the root fills (or, while it says nothing, code does), any plain
  // size Figma has there agrees: hug or a number (0008). Where the contract's root has stopped filling, the last agreed copy still says fill:
  // that stood for whatever Figma had, so Figma has not moved from it, and is behind. So for the height. The width has the rules of 0050,
  // which the table in evaluate-look.test.ts holds.
  let bare = false;
  for (const cell of all) {
    const [high, wide, shown] = [lookAddr(cell, "root", "height"), lookAddr(cell, "root", "width"), lookAddr(cell, "root", SHOWN_WIDTH)];
    const fills = (at: string) => (said.get(at) ?? k?.facts.get(at)) === "fill";
    // 1. The width a root is shown at says something only where the root fills. A contract that has it elsewhere is refused before it comes here.
    // 2. What was agreed as the root's own width, before the root filled again, is no width a designer gave it: Figma is behind there. That is a
    // number or a token, never a size word: a frame Figma reads as filling its set agrees with the stand-in word, and says nothing of a width.
    if (fills(wide) && f?.facts.get(wide) !== undefined && !SIZE_WORDS.width!.includes(f.facts.get(wide)!) && wasFigma.get(wide) === f.facts.get(wide)) wasFigma.set(shown, f.facts.get(wide)!);
    const [declared, agreed] = [said.get(shown) ?? "none", wasFigma.get(shown) ?? "none"];
    // With none declared, each side shows the root at a width of its own: said where code's root fills too.
    bare ||= k?.facts.get(wide) === "fill" && fills(wide) && declared === "none";
    for (const at of f && !offFigma!.has(cellKey(cell)) ? [high, wide] : []) {
      const now = f!.facts.get(at);
      // 6. A root that stops filling: a size, or the token that was agreed as its shown width, stood for the last agreed fill. Figma is behind.
      if (!fills(at) && now !== undefined && wasFigma.get(at) === "fill" && (!isToken(now) || (at === wide && now === agreed))) wasFigma.set(at, now);
      if (!fills(at) || (at === high && (now === undefined || isToken(now)))) continue;
      // 2. Figma's word for the shown width is the width of the variant's own frame: a token always, a number where a width is declared or was
      // agreed. A size word says nothing of a width: a frame that hugs, or fills its set, is not drawn at its width yet, which is never a change.
      if (at === wide && now === undefined) f!.facts.delete(shown), f!.cant.set(shown, f!.cant.get(at) ?? "Figma gave no width");
      else if (at === wide && SIZE_WORDS.width!.includes(now!)) wasFigma.set(shown, "none");
      else if (at === wide && (isToken(now!) || declared !== "none" || agreed !== "none")) f!.facts.set(shown, now!);
      if (now !== undefined) f!.facts.set(at, "fill");
    }
  }
  // An option the contract has and the last agreed copy does not: what code first shows for it is where
  // code stands, not a change code made. Else the look of a bare new option would win over the contract's.
  // Until code has shown it, the option is kept in `unseen`, however many runs that takes.
  const unseen: string[] = [];
  for (const prop of space.props) {
    if (base.facts[addr("props", prop.name, "type")] === undefined) continue;
    for (const option of prop.sides?.code ?? prop.options) {
      const name = addr("props", prop.name, "options", option);
      if (!base.look?.unseen?.includes(name) && (base.facts[name] !== undefined || facts.get(name) !== true)) continue;
      const here = all.filter((cell) => cell.values[prop.name] === option).flatMap((cell) => flat.flatMap((part) => part.fields.map((field) => lookAddr(cell, part.name, field))));
      const shown = here.filter((at) => k?.facts.has(at));
      for (const at of shown) wasCode.set(at, k!.facts.get(at)!);
      if (!shown.length) unseen.push(name);
    }
  }
  // A component the tool has just written has no look of its own yet: what it shows is where code stands, and the contract's look is still to come.
  // Else the browser's own look of a bare new component would stand against the contract's as a conflict.
  if (input.written) for (const at of addresses) if (k?.facts.has(at)) wasCode.set(at, k.facts.get(at)!);
  // What this run drew is where Figma stands, also where it could not take the contract's value as it is.
  for (const at of input.drawn ?? []) if (f?.facts.has(at)) wasFigma.set(at, f.facts.get(at)!);

  // A field the tool learned after the contract was made (0184): where every side that was read is at rest with it, so is the contract, and its silence says so.
  const copies = [base.look?.code, base.look?.figma].flatMap((rules) => (rules ? [rules.styles, ...rules.when.map((rule) => rule.set)] : []));
  const learned = flat.flatMap(({ name, fields }) => {
    const held = new Set(copies.flatMap((set) => Object.keys(set[name] ?? {})));
    return fields.filter((field) => {
      const at = held.size && RESTING[field] !== undefined && !held.has(field) ? all.map((cell) => lookAddr(cell, name, field)) : [];
      const shown = at.flatMap((one) => [k, f].flatMap((side) => side?.facts.get(one) ?? []));
      if (!shown.length || shown.some((value) => value !== RESTING[field]) || at.some((one) => said.has(one))) return false;
      for (const one of at) said.set(one, RESTING[field]!);
      return true;
    }).map((field) => [name, field] as const);
  });

  if (learned.length) result.learned = learned;
  // A layer Figma hides is laid out nowhere: it has no word on its size (0273).
  const veiled = new Set(f ? all.flatMap((cell) => names.filter((part) => f.facts.get(lookAddr(cell, part, "display")) === "none").map((part) => `${cellKey(cell)}\n${part}`)) : []);
  const decisions = mergeLook(addresses, said, { code: { reading: k ?? why, base: wasCode, never: (at) => lookParts(at)?.field === SHOWN_WIDTH || off(offCode!, at) || beyond(at) || lacks("code", at) }, figma: { reading: f ?? unread.figma ?? "not read", base: wasFigma, never: (at) => absent(at) || ((p) => !!p && (p.field === "width" || p.field === "height") && veiled.has(`${p.cell}\n${p.part}`))(lookParts(at)) || off(offFigma!, at) || beyond(at) || lacks("figma", at) || ((p) => p !== undefined && ((layer) => (layer === "." && !PAINT.includes(p.field)) || (p.field === "drawing" && !!layer?.includes(" | ")))(flat.find((one) => one.name === p.part)?.part.bindings?.figma?.layer))(lookParts(at)) } }, input.prefer);
  const to = (side: Side) => decisions.filter((d) => d.action === "write" && d.to.includes(side));
  // What the contract takes, in the order of the addresses: what a side gives it, and the width it starts at where it had no word on it.
  const starts = new Set(unsaid);
  const wanted = new Map(decisions.flatMap((d): [string, string][] => (d.action === "write" && d.to.includes("contract") ? [[d.address, String(d.winner)]] : starts.has(d.address) ? [[d.address, said.get(d.address)!]] : [])));
  // A combination only one side shows (0054), on which nobody has a word yet, starts as the one with that side's own props at rest: what the
  // rules give it anyway where the look was there before the prop. Else the first look from code would leave it rules that say "nothing here".
  for (const cell of split ? all : []) {
    const side = offCode!.has(cellKey(cell)) ? "code" : offFigma!.has(cellKey(cell)) ? "figma" : undefined;
    const twin = { ...cell, values: Object.fromEntries(space.props.map((prop) => [prop.name, side && prop.sides?.[side].includes(cell.values[prop.name]!) === false ? (prop.default ?? prop.options[0]!) : cell.values[prop.name]!])) };
    for (const part of side ? flat : []) {
      for (const field of part.fields) {
        const [at, start] = [lookAddr(cell, part.name, field), wanted.get(lookAddr(twin, part.name, field)) ?? said.get(lookAddr(twin, part.name, field))];
        if (!said.has(at) && !wanted.has(at) && start !== undefined) wanted.set(at, start);
      }
    }
  }
  // No stale state: the step whose own merge moves the root off fill takes the width it was shown at out of the contract with it.
  for (const cell of all) {
    const [wide, shown] = [lookAddr(cell, "root", "width"), lookAddr(cell, "root", SHOWN_WIDTH)];
    if (said.get(wide) === "fill" && (wanted.get(wide) ?? "fill") !== "fill" && said.get(shown) !== "none") wanted.set(shown, "none");
  }
  // A picture is written under the path code has for it now.
  const settled = wanted.size ? withRules(start, settle(rules, wanted, space)) : start;
  const styled = raw ? withPaths(settled, raw.pictures ?? {}) : settled;
  if (styled !== next) {
    const errors = validateContract(styled);
    if (errors.length) return void (result.errors = errors);
  }
  result.contract = styled;
  result.space = space;
  // One at a time: a list handed over as arguments ends the run where it is long (134,160 decisions were seen for 780 variants).
  // What no side but the contract has a word on (the width a root is shown at, where Figma does not show the combination) is no comparison.
  // Nor is what can't be read of a part that no side displays there (0235): a field a component hides and draws another for.
  const looks = [k, f].flatMap((side) => side ?? []);
  const nowhere = new Set(looks.length ? all.flatMap((cell) => names.filter((part) => looks.every((side) => side.facts.get(lookAddr(cell, part, "display")) === "none")).map((part) => `${cellKey(cell)}\n${part}`)) : []);
  const moot = ({ action, cant, address }: Decision) => action === "none" && ((k && cant.code) || (f && cant.figma)) && ((at) => nowhere.has(`${at?.cell}\n${at?.part}`))(lookParts(address));
  for (const d of decisions) if ((d.sides.length > 1 || Object.keys(d.cant).length) && !moot(d)) result.decisions.push(d);
  const after = unfold(rulesOf(styled), space);
  // The check (0050), outside the merge: where the contract this leaves declares a width for a root that fills, and the root was mounted in a box
  // of that width, the root is that wide. Where it is not, that is a fault with a name, for a person: nothing here can write it away.
  const faults = new Map<string, string[]>();
  for (const cell of all) {
    const [shown, want] = [lookAddr(cell, "root", SHOWN_WIDTH), after.get(lookAddr(cell, "root", SHOWN_WIDTH)) ?? "none"];
    const how = want !== "none" && after.get(lookAddr(cell, "root", "width")) === "fill" ? fits(shown, want) : undefined;
    const fault = `root is declared ${want} wide (${SHOWN_WIDTH}), and ${how}`;
    if (typeof how === "string") faults.set(fault, [...(faults.get(fault) ?? []), cellKey(cell)]);
  }
  for (const [fault, where] of faults) result.edits.push({ kind: "manual", text: `${fault} (${cover(where, space)})` });
  if (start.props.some((prop) => prop.name === "state" && typeName(prop.type) === "enum")) result.notCarried.code.push('state: takes no part in the look, because rules use "state" for the state');
  result.notCarried.code.push(...(result.unfit === undefined ? [] : [result.unfit]), ...(k?.notCarried ?? []));
  if (bare) result.notCarried.code.push(`root: it is as wide as what holds it, and no width is declared for it (${SHOWN_WIDTH}), so code shows it as wide as the page, and Figma as wide as what is in it or as a designer made it`);
  result.notCarried.figma.push(...(f?.notCarried ?? []).map((line) => line.replace(/^Figma: /, "")));
  // Said once, when the parts are proposed from Figma: how much of the set did not come across.
  const lefts = [drawn?.count ? `${drawn.count} of the ${drawn.total} layers of its default variant got no part: ${drawn.left.join(", ")}` : "", drawn?.more.length ? `${drawn.more.length === 1 ? "a layer" : "layers"} only other variants have got no part: ${drawn.more.join(", ")}` : ""];
  if (lefts.some((line) => line)) result.left = lefts.filter((line) => line).join("; ");
  if (result.left) result.notCarried.figma.unshift(result.left);

  // Code is never edited for its styles: each change is a line for a person, said once for all the combinations it holds in.
  const lines = new Map<string, { part: string; field: string; from: Value; winner: Value; cells: string[] }>();
  for (const d of to("code")) {
    const at = lookParts(d.address)!;
    const key = JSON.stringify([at.part, at.field, d.values.code, d.winner]);
    const line = lines.get(key) ?? { part: at.part, field: at.field, from: d.values.code!, winner: d.winner!, cells: [] };
    lines.set(key, line);
    line.cells.push(at.cell);
  }
  foldSides(lines, (line, field) => JSON.stringify([line.part, field, line.from, line.winner]));
  // A picture's line names its file, where the contract does.
  const files = new Map([...JSON.stringify(styled).matchAll(/url\(([^#"]+)#([0-9a-f]{40})\)/g)].map((hit) => [hit[2]!, hit[1]!]));
  const named = (value: Value) => String(value).replace(/url\(#([0-9a-f]{40})\)/g, (all, hash: string) => (files.has(hash) ? `url(${files.get(hash)}#${hash})` : all));
  // Which option another component is given is in this component's own code, as a value, a table or a condition (0167).
  const lineOf = ({ part, field }: { part: string; field: string }) => ((id) => (id !== undefined && (field === STATE || field.startsWith("prop:")) ? `give ${input.others?.contracts.get(id)?.name ?? id} (${part}) another ${field.replace("prop:", "")}:` : `change ${field} of ${part}`))(flat.find((one) => one.name === part)?.part.component);
  for (const line of lines.values()) result.edits.push({ kind: "manual", text: `${lineOf(line)} from ${line.from} to ${named(line.winner)} (${cover(line.cells, space)})` });

  // Figma: its properties and variants first. The look is drawn once they are there, so in a round of its own.
  const draw = (set: FigmaSet, look: FigmaLook) => {
    // A part whose layer is gone, and which the contract this leaves does not display there, gets no layer either (0078): a designer took it out.
    const hidden = (cell: Cell, part: string) => [look.facts, after].every((side) => side.get(lookAddr(cell, part, "display")) === "none");
    for (const cell of all) for (const { name } of flat) if (hidden(cell, name)) look.undrawn.delete(partKey(cell, name));
    return planLook({
      anatomy, space, set, look, contract: after, write: new Set(to("figma").map((d) => d.address)),
      file: input.file ?? { variables: [], fonts: {} }, tokens: raw?.tokens ?? input.tokens ?? {}, pictures: raw?.pictures ?? {}, labels: new Map([...(figma?.names.props ?? [])].map(([key, prop]) => [key, prop.label])),
      ...(input.collection === undefined ? {} : { collection: input.collection }),
      ...(input.others ? { others: input.others, words: (prop) => wordsFor(styled, prop, input.naming), swaps: new Map(start.props.flatMap((prop) => (slotOf(prop) ? [[prop.name, [swapLabel(prop, input.naming), prop.bindings?.figma?.open]]] : []))) } : {}),
    });
  };
  const grows = result.ops.some((op) => op.op === "create" || op.op === "addAxis" || op.op === "addOption");
  // The plugin makes variants a whole property at a time, so a set has every combination of what Figma has. Where the contract does not
  // reach them all (0056), the tool makes none: a set with variants nobody can draw is worse than no set.
  const [whole, held] = [times("figma", Infinity), times("figma", reach)];
  if (grows && held < whole) [result.ops, result.problems] = [[], [`a set has every combination of its properties, ${whole} here, and the contract reaches ${held} of them ("reach": ${reach}). Keep in code what Figma need not have: "only": "code" on the prop in the contract, or its name in the setup file (code.attributes), which leaves it out of every contract`]];
  if (result.problems.length) {
    // Figma's properties cannot follow, so nothing is drawn either.
  } else if (grows) {
    // Said up front: the variables the drawing will make, planned as if every missing variant were there and waiting.
    const missing = all.filter((cell) => !f?.nodes.has(cellKey(cell)) && !offFigma!.has(cellKey(cell)));
    const ghost = (cell: Cell) => `new:${cellKey(cell)}`;
    const later = draw(
      { ...(input.figma ?? { nodeId: "", name: next.name, type: "COMPONENT_SET", properties: [] }), variants: [...(input.figma?.variants ?? []), ...missing.map((cell) => ({ nodeId: ghost(cell), values: {}, pending: true }))] },
      {
        facts: f?.facts ?? new Map(), cant: f?.cant ?? new Map(), notCarried: [], clips: f?.clips ?? new Map(), worth: new Map(), stood: new Map(), own: f?.own ?? new Set(), also: new Map(),
        nodes: new Map([...(f?.nodes ?? []), ...missing.map((cell): [string, string] => [cellKey(cell), ghost(cell)])]),
        undrawn: new Set([...(f?.undrawn ?? []), ...missing.flatMap((cell) => names.map((part) => partKey(cell, part)))]),
      },
    );
    [result.draws, result.variables] = [true, later.variables];
  } else if (f && input.figma) {
    const plan = draw(input.figma, f);
    result.variables = plan.variables;
    if (result.ops.length) result.draws = plan.op !== null;
    else result.problems = plan.problems;
    if (!result.ops.length && plan.op) {
      result.ops = [plan.op];
      const whole = all.flatMap((cell) => flat.flatMap((part) => (f.undrawn.has(partKey(cell, part.name)) ? part.fields.map((field) => lookAddr(cell, part.name, field)) : [])));
      result.drawn = [...new Set([...to("figma").map((d) => d.address), ...whole])];
    }
  }

  // A conflict that was settled against code leaves code behind, not in conflict again: what code has now is where it stands, until a person changes it.
  for (const d of decisions) if (d.settled && d.to.includes("code") && d.values.code !== undefined) wasCode.set(d.address, String(d.values.code));
  // Each side's last agreed copy: the contract as it came in, except where the side does not have its value.
  const before = prune(rulesOf(contract), space, names);
  for (const [name, field] of learned) (before.styles[name] ??= {})[field] = RESTING[field]!;
  const saidBefore = unfold(before, space);
  // Code is no side of the shown width, so its copy holds the contract's there: nothing is kept apart that code never said.
  for (const at of addresses) if (lookParts(at)?.field === SHOWN_WIDTH) saidBefore.has(at) ? wasCode.set(at, saidBefore.get(at)!) : wasCode.delete(at);
  const agreedWith = (now: Map<string, string> | undefined, was: Map<string, string>, away: Set<string>): Rules => {
    const patch = new Map<string, string | null>();
    let any = false;
    for (const at of addresses) {
      if (off(away, at)) continue;
      const mine = saidBefore.get(at);
      const same = mine !== undefined && now?.get(at) === mine;
      if (same || was.has(at)) any = true;
      if (!same && (was.get(at) ?? null) !== (mine ?? null)) patch.set(at, was.get(at) ?? null);
    }
    return !any ? nothing() : patch.size ? settle(before, patch, space) : before;
  };
  result.base = { ...result.base, look: { code: agreedWith(k?.facts, wasCode, offCode!), figma: agreedWith(f?.facts, wasFigma, offFigma!), ...(unseen.length ? { unseen } : {}) } };
}

/** The values of the look that code is asked to change, by address. */
const askedOfCode = (e: Evaluation) => new Map(e.decisions.flatMap((d): [string, Value | undefined][] => (d.action === "write" && d.to.includes("code") && lookParts(d.address) ? [[d.address, d.winner]] : [])));

/** The values code is asked to change for another (0037, 0088): each pair once, from the value code has to the one that won, with the fields it is asked on. */
export function swapsWanted(e: Evaluation): { from: string; to: string; fields: string[] }[] {
  const [pairs, asked] = [new Map<string, { from: string; to: string; fields: string[] }>(), askedOfCode(e)];
  for (const d of e.decisions) {
    const [has, wins, field] = [d.values.code, asked.get(d.address), lookParts(d.address)?.field];
    if (typeof has !== "string" || typeof wins !== "string" || has === wins || !field || field === STATE || field.startsWith("prop:") || [has, wins].includes(OWN)) continue;
    const pair = pairs.get(`${has} ${wins}`) ?? { from: has, to: wins, fields: [] };
    if (!pair.fields.includes(field)) pairs.set(`${has} ${wins}`, { ...pair, fields: [...pair.fields, field] });
  }
  return [...pairs.values()];
}

/** Values code is asked to have on one part in the same combinations (0241), each field with its value; `at`: their addresses. */
export interface LineWanted {
  part: string;
  cells: string[];
  set: Record<string, string>;
  at: Record<string, string[]>;
}
/** The values of the look code is asked to have, by the part and the combinations they are asked in. `has`: what code has for a field once all of it is done. */
export function linesWanted(e: Evaluation): { wanted: LineWanted[]; has: (cell: string, part: string, field: string) => string | undefined; was: (address: string) => Value | undefined } {
  const [asked, fields] = [askedOfCode(e), new Map<string, { part: string; field: string; value: string; cells: string[]; at: string[] }>()];
  const was = new Map(e.decisions.map((d) => [d.address, d.values.code]));
  const has = new Map<string, string>();
  for (const { address } of e.decisions) {
    const [it, value] = [lookParts(address), asked.has(address) ? asked.get(address) : was.get(address)];
    if (!it) continue;
    const said = typeof value === "string" ? value : RESTING[it.field];
    if (said === undefined) continue;
    has.set(`${it.cell}\n${it.part}\n${it.field}`, said);
    if (!asked.has(address)) continue;
    const key = JSON.stringify([it.part, it.field, said]), one = fields.get(key) ?? { part: it.part, field: it.field, value: said, cells: [], at: [] };
    fields.set(key, { ...one, cells: [...one.cells, it.cell], at: [...one.at, address] });
  }
  const wanted = new Map<string, LineWanted>();
  for (const { part, field, value, cells, at } of fields.values()) {
    const key = JSON.stringify([part, cells]), one = wanted.get(key) ?? { part, cells, set: {}, at: {} };
    wanted.set(key, { ...one, set: { ...one.set, [field]: value }, at: { ...one.at, [field]: at } });
  }
  return { wanted: [...wanted.values()], has: (cell, part, field) => has.get(`${cell}\n${part}\n${field}`), was: (address) => was.get(address) };
}

/**
 * What a trial shows about a change of code's styles: the component as it stood (`before`) and as it renders with the change (`after`).
 * The addresses of the values that moved come back, where each is a value code was asked to change and is now exactly what was asked.
 * With at least one, the trial proves the change. With none, nothing that is rendered moved, and nothing is proved: the change cannot be judged.
 * One thing that moved without being asked, anywhere in the component: undefined.
 */
export function proves(before: Evaluation, after: Evaluation): string[] | undefined {
  const { moved, astray } = judged(before, after);
  return after.errors.length || astray.length ? undefined : moved;
}
/** The same, with what moved that should not have (0244): what nobody asked for, and what was asked and came out another way. */
export function judged(before: Evaluation, after: Evaluation): { moved: string[]; astray: { at: string; asked: boolean; was?: string; now?: string }[] } {
  const code = (e: Evaluation) => new Map(e.decisions.map((d) => [d.address, [d.values.code, d.cant.code] as const]));
  const [was, now, asked] = [code(before), code(after), askedOfCode(before)];
  const result: ReturnType<typeof judged> = { moved: [], astray: [] };
  const said = (of: readonly unknown[] | undefined) => (typeof of?.[0] === "string" ? of[0] : undefined);
  for (const address of new Set([...was.keys(), ...now.keys()])) {
    const [a, b] = [was.get(address), now.get(address)];
    if (JSON.stringify(a) === JSON.stringify(b)) continue;
    if (asked.has(address) && JSON.stringify(b) === JSON.stringify([asked.get(address), undefined])) result.moved.push(address);
    else result.astray.push({ at: address, asked: asked.has(address), was: said(a), now: said(b) });
  }
  return result;
}

const NO_CODE = { code: "the contract names no component in code" };

/**
 * The contract a set gives by itself, with no code: its properties, its parts proposed from its layers, and its look as Figma has it.
 * It is what `generate --from figma` writes and what Copy in the plugin puts on the clipboard. `seen`: what the contract could not take.
 */
export function contractOf(set: FigmaSet, file: FigmaFile, naming: Naming, about: { id: string; fileKey: string; disabledProp: string }): { contract: Contract; errors: string[]; seen: Seen } {
  let contract: Contract = { contract: 1, id: about.id, name: set.name, bindings: { figma: { fileKey: about.fileKey, nodeId: set.nodeId } }, props: [], states: [] };
  let [base, left]: [Base, string | undefined] = [emptyBase(about.id), undefined];
  // The first look takes in what Figma has. A second one says whether that was all, and what the contract could not take.
  for (let round = 0; ; round++) {
    const e = evaluate({ contract, base, naming, disabledProp: about.disabledProp, code: null, figma: set, unread: NO_CODE, file });
    // How many layers got no part is said in the look that proposes the parts, and stays said, as in the CLI's run.
    left ??= e.left;
    const [stays, last] = [e.errors.length > 0 || e.contract === contract, round === 2];
    const figma = [...(left === undefined || e.left !== undefined ? [] : [left]), ...e.notCarried.figma];
    if (stays || last) return { contract: stays ? contract : e.contract, errors: e.errors, seen: seen({ ...e, notCarried: { code: e.notCarried.code, figma } }, NO_CODE) };
    [contract, base] = [e.contract, { ...e.base, relayed: { ...base.relayed, ...e.relays } }];
  }
}

/** Every value a contract's look gives, with its field. */
function valuesOf(contract: Contract): [string, string][] {
  const rules = rulesOf(contract);
  return [rules.styles, ...rules.when.map((rule) => rule.set)].flatMap((sets) => Object.values(sets).flatMap((fields) => Object.entries(fields).flatMap(([field, value]): [string, string][] => (value ? [[field, value]] : []))));
}
/** The tokens a contract's look names, each with the fields it is used for. */
export function tokensOf(contract: Contract): Map<string, Set<string>> {
  const found = new Map<string, Set<string>>();
  // In a shadow a token is its color or one of its lengths (0243, 0249).
  for (const [field, value] of valuesOf(contract)) for (const id of tokensIn(value)) found.set(id, (found.get(id) ?? new Set()).add(isToken(value) ? field : (shadowsOf(value) ?? []).some((one) => one.token === id) ? "color" : "outline-width"));
  return found;
}
/** The pictures a contract's look shows, by the hash of their bytes. A contract names a picture, with the path code has for it, and does not carry it. */
export const picturesOf = (contract: Contract): string[] => [...new Set(valuesOf(contract).flatMap(([, value]) => [...value.matchAll(/url\([^#"]*#([0-9a-f]{40})\)/g)].map((hit) => hit[1]!)))].sort();

/** What a set has that the contract has no name for, under these names: a property, or an option of a property it does know. */
function unknownTo(contract: Contract, drawn: FigmaSet, naming: Naming): string[] {
  const set = withStates(drawn, contractFacts(contract, naming), null, naming);
  const known = new Map<string, { label?: Value; options: Value[] }>();
  for (const [address, value] of contractFacts(contract, naming)) {
    const p = parts(address);
    const [owner, what, rest] = p[0] === "states" ? ["states", p[1], p[2]] : [`props/${p[1]}`, p[2], p[3]];
    if (what !== "figma") continue;
    const entry = known.get(owner) ?? known.set(owner, { options: [] }).get(owner)!;
    if (rest === "label") entry.label = value;
    // A true/false prop drawn as a variant has the two options of a switch.
    else entry.options.push(...(rest === "kind" ? ["false", "true"].map((option) => toLabel(option, naming.labelCase)) : [value]));
  }
  return set.properties.flatMap((property) => {
    const mine = [...known.values()].find((entry) => entry.label === property.name);
    const named = (option: string) => mine!.options.some((one) => one === option || (switchOf(one) !== undefined && switchOf(one) === switchOf(option)));
    if (!mine) return [((at) => (at < 0 ? `the property "${property.name}"` : `the option "${property.name.slice(at + 1)}" of "${property.name.slice(0, at)}"`))(property.name.indexOf("="))];
    return (property.kind === "VARIANT" ? (property.options ?? []) : []).filter((option) => !named(option)).map((option) => `the option "${option}" of "${property.name}"`);
  });
}

/**
 * What Paste may do with a contract in a file, one round at a time: nothing, with why, or the operations that bring the set in line.
 * It draws only where every token the contract names has a variable in the file, and every picture it shows is in the file:
 * a set drawn half would read back as values nobody chose.
 * `tokens`: what those variables are worth. `set`: the set the contract goes with in this file, or null when one is to be made.
 * `drawn`: what the round before handed back under that name. `pictures`: of the pictures the contract shows, those the file has.
 * Where the set differs from the contract, the contract is what counts.
 * Names cross as the set was last written under. `names` in the answer: the names to note on the set with this write, where they are known.
 */
export function pasteRound(value: unknown, set: FigmaSet | null, file: FigmaFile, tokens: Record<string, RawToken>, drawn: string[] = [], pictures: string[] = []): { refused: string[] } | { ops: Op[]; problems: string[]; drawn: string[]; names?: Names; seen: Seen } {
  const errors = validateContract(value);
  if (errors.length) return { refused: ["This is not a contract the tool can draw:", ...errors.slice(0, 5), ...(errors.length > 5 ? [`and ${errors.length - 5} more`] : [])] };
  // A contract leaves out what is at rest, and here no last agreed copy says which fields it holds. It holds them all: this is the whole of it.
  const every: Rules = { styles: Object.fromEntries(partsOf((value as Contract).anatomy).map(({ name, fields }) => [name, Object.fromEntries(fields.map((field) => [field, ""]))])), when: [] };
  const contract = rested(value as Contract, [every]);
  const missing = [...tokensOf(contract).keys()].filter((id) => !file.variables.some((variable) => tokenOf(variable) === id)).sort();
  const lost = picturesOf(contract).filter((hash) => !pictures.includes(hash));
  const lacks = [
    ...(missing.length ? [`${missing.length === 1 ? "A token the contract names has" : `${missing.length} tokens the contract names have`} no variable in this file: ${missing.join(", ")}.`] : []),
    ...(lost.length ? [`${lost.length === 1 ? "A picture the contract shows is" : `${lost.length} pictures the contract shows are`} not in this file, and a contract names a picture without carrying it: ${lost.join(", ")}.`] : []),
  ];
  if (lacks.length) return { refused: [`Nothing was drawn. ${lacks[0]}`, ...lacks.slice(1)] };
  const { naming, disabledProp } = set?.names ?? DEFAULT_NAMES;
  const e = evaluate({ contract, base: emptyBase(contract.id), naming, disabledProp, code: null, figma: set, createFigma: set === null, unread: NO_CODE, file, tokens, drawn, prefer: "contract" });
  if (e.errors.length) return { refused: ["This contract cannot be drawn:", ...e.errors] };
  // The same named gap as in sync: with no property to hold, no component is made.
  if (set === null && !e.ops.length) return { refused: ["Nothing was drawn. The contract has no props or states that Figma can show, and it says nothing of a look."] };
  // A set nothing was written to: the names it was drawn under are not known. Under the wrong names its options read as other options, and the contract's would be added beside them.
  if (set && !set.names && e.ops.some((op) => op.op !== "look")) {
    return { refused: [`Nothing was drawn. No sync has written to "${set.name}", so the names it was drawn under are not known here. Under the tool's default names the contract would change its properties or options, and that may only be the names. Use dsc sync for this set; after that, Paste knows its names.`] };
  }
  // A property or an option is added only where the contract knows everything the set has. Else what it would add may be something
  // the set has under a new name: a designer's rename, which only the last agreed copy can tell from a new one, and Paste has none.
  const adds = e.ops.flatMap((op) => (op.op === "addAxis" ? [`the property "${op.property}"`] : op.op === "addProperty" ? [`the property "${op.name}"`] : op.op === "addOption" ? [`the option "${op.option}" of "${op.property}"`] : []));
  const odd = set && adds.length ? unknownTo(contract, set, naming) : [];
  if (set && odd.length) {
    return { refused: [`Nothing was drawn. "${set.name}" has ${odd.join(", ")} in Figma, which the contract does not know, and lacks ${adds.join(", ")}, which the contract has. They may be the same under a new name. Paste cannot tell: it has no record of what the two last agreed on. dsc sync has; use it for this set.`] };
  }
  return { ops: e.ops, problems: e.problems, drawn: e.drawn, ...(set && !set.names ? {} : { names: set?.names ?? DEFAULT_NAMES }), seen: seen(e, NO_CODE) };
}
