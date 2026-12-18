// Turns results into plain lines. What is broken comes first.
import { SIDES, STATES, addr, cantLines, carriedLines, cover, foldSides, group, lookParts, parts, subject, tally } from "@dsc/core";
import type { Decision, Op, Side, Space, Value } from "@dsc/core";
import type { Item, Result } from "./sync";

/** status: compare only. sync: show what --apply would write. apply: say what was written. */
export type Mode = "status" | "sync" | "apply";

const show = (value: Value | undefined) => (value === undefined ? "nothing" : typeof value === "string" ? (value.startsWith("<svg") ? "another drawing" : JSON.stringify(value)) : String(value));
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const and = (sides: Side[]) => {
  const names = sides.map((side) => SIDES[side]);
  return names.length < 3 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
};

/** An operation in words, as lines for the report: what it does, and after it what it puts back in Figma that is no fact of the contract. */
export const opLines = (op: Op): string[] => [opPhrase(op), ...(op.op === "look" ? (op.mends ?? []) : [])];

export function opPhrase(op: Op): string {
  switch (op.op) {
    case "create": {
      const variants = op.axes.reduce((n, axis) => n * axis.options.length, 1);
      const kind = op.axes.length ? `component set "${op.name}": ${count(variants, "variant")}, ${op.props.length} more` : `component "${op.name}": ${op.props.length}`;
      return !op.axes.length && !op.props.length ? `create the component "${op.name}"` : `create the ${kind} ${op.props.length === 1 ? "property" : "properties"}`;
    }
    case "renameProperty":
      return `rename property "${op.from}" to "${op.to}"`;
    case "renameOption":
      return `rename option "${op.from}" of "${op.property}" to "${op.to}"`;
    case "removeAxis":
      return `remove property "${op.property}", keeping its "${op.keep}" variants`;
    case "removeOption":
      return `remove option "${op.option}" of "${op.property}"`;
    case "removeProperty":
      return `remove property "${op.name}"`;
    case "addAxis":
      return `add property "${op.property}" with options ${op.options.map((option) => `"${option}"`).join(", ")}`;
    case "addOption":
      return `add option "${op.option}" to "${op.property}" (a copy of "${op.cloneFrom}")`;
    case "addProperty":
      return `add ${op.kind === "BOOLEAN" ? "true/false" : "text"} property "${op.name}"`;
    case "setDefault":
      return `set the default of "${op.name}" to ${show(op.default)}`;
    case "defaultVariant":
      return `make ${Object.entries(op.values).map(([name, value]) => `${name}=${value}`).join(", ")} the default variant`;
    case "remove":
      return "remove the set";
    case "look":
      return `draw or change the look of ${count(op.variants.length, "variant")}`;
  }
}

function owner(address: string): string {
  const [root, name = ""] = parts(group(address));
  return root === "props" ? name : name === "figma" ? "the state property" : `state ${name}`;
}

/** The facts that, when they differ, already tell the story of this one. */
function leaders(d: Decision): string[] {
  const p = parts(d.address);
  if (p[0] !== "props") {
    if (p[1] !== "figma") return [];
    if (p[2] === "values") return [addr("states", p[3] ?? "")];
    // The state property comes and goes with its states; a plain rename has a value on every side.
    return d.sides.some((side) => d.values[side] === undefined) ? STATES.map((state) => addr("states", state)) : [];
  }
  const list = p[2] === "type" ? [] : [addr("props", p[1] ?? "", "type")];
  if (p[2] === "figma" && p[3] === "values") list.push(addr("props", p[1] ?? "", "options", p[4] ?? ""));
  return list;
}

/** A hover, active or focus-visible state that leaves code: code's styles are only changed by a person. */
const byHand = (d: Decision): boolean => d.winner === undefined && d.to.includes("code") && parts(d.address)[0] === "states" && !["disabled", "figma"].includes(parts(d.address)[1] ?? "");

/**
 * How a row starts for a fact whose conflict --prefer settled. Before anything is written: between which sides it was, and for which it is settled.
 * After the write the sides that were in conflict agree, or one is left to follow by hand: then only for which side it was settled.
 */
const settledFor = (d: Decision, item: Item, mode: Mode): string | undefined =>
  mode === "apply" && item.settled?.facts.has(d.address) ? `Settled for ${SIDES[item.settled.side]} by --prefer` : d.settled ? `${between(d)}, settled for ${and(d.from)} by --prefer` : undefined;
/**
 * Between which sides a settled conflict was: the sides that changed the fact, by what each has. Sides that made the same change are not
 * in conflict with each other. Where all of them agree on this fact, the conflict is over another fact of the same prop.
 */
export function between(d: Pick<Decision, "settled" | "values">): string {
  const camps = new Map<Value | undefined, Side[]>();
  for (const side of d.settled ?? []) camps.set(d.values[side], [...(camps.get(d.values[side]) ?? []), side]);
  return camps.size < 2 ? "Part of a prop in conflict" : `Conflict between ${[...camps.values()].map((sides) => (sides.length > 1 ? `${and(sides)}, which agree,` : and(sides))).join(" and ").replace(/,$/, "")}`;
}

function row(d: Decision, direct: Set<string>, mode: Mode, item: Item): string {
  const p = parts(d.address);
  const have = d.sides.filter((side) => d.values[side] !== undefined);
  const lack = d.sides.filter((side) => d.values[side] === undefined);
  const presence = (p[0] === "states" ? p[1] !== "figma" : p[2] === "options" || p[2] === "type") && new Set(have.map((side) => d.values[side])).size < 2;
  const state = !presence
    ? d.sides.map((side) => `${SIDES[side]} has ${show(d.values[side])}`).join(", ")
    : have.length === 1
      ? `only in ${and(have)}`
      : `in ${and(have)}, not in ${and(lack)}`;
  const [from, to, whose] = [and(d.from), and(d.to), owner(d.address)];
  const settled = settledFor(d, item, mode);
  // After writing, what is still open could not be written. It is not promised again.
  const open = mode === "apply" && d.action === "write";
  let next: string;
  if (d.action === "conflict") {
    const split = new Set(d.from.map((side) => d.values[side])).size > 1;
    if (split) next = `Conflict: changed in ${from} in different ways${d.base === undefined ? "" : ` (last agreed: ${show(d.base)})`}. Nothing is written for ${whose} until they agree.`;
    else if (direct.has(group(d.address))) next = `Waits for the conflict in ${whose}.`;
    else next = `Conflict: ${whose} was removed on one side and changed on another. Nothing is written for it until that is settled.`;
  } else if (d.winner === undefined) {
    const synced = byHand(d) ? d.to.filter((side) => side !== "code") : d.to;
    const promise = open || !synced.length ? "" : `; sync removes it from ${and(synced)}${d.action === "held" ? " only with --allow-delete" : ""}`;
    next = `${settled ?? `Removed in ${from}`}${promise}${byHand(d) ? "; in code it is taken out by hand" : ""}.`;
  }
  else if (d.to.every((side) => d.values[side] === undefined)) next = `${settled ?? `Added in ${from}`}${open ? "" : `; sync adds it to ${to}`}.`;
  else next = `${settled ?? `Changed in ${from}`}${open ? "" : `; sync writes ${show(d.winner)} to ${to}`}.`;
  return `${subject(d.address)}: ${state}. ${next}`;
}

interface View {
  item: Item;
  attention: string[];
  differs: string[];
  counts: { match: number; differs: number; cant: number };
  /** Why a side could not read some facts: the reason, then the facts. */
  cant: Map<string, string[]>;
}

/**
 * The look says the same thing in many combinations, so it is told once per part and field,
 * with where it holds. A look the contract does not have yet is one line per part.
 */
function lookRows(v: View, decisions: Decision[], space: Space, mode: Mode): void {
  const rows = new Map<string, { d: Decision; part: string; field: string; cells: string[] }>();
  const where = (cells: string[]) => cover(cells, space);
  /** Code follows by itself where a render proved a token swap for this value. Else its styles are changed by a person. */
  const swapped = (d: Decision) => Boolean(v.item.swapped?.has(d.address));
  /** A conflict --prefer settled, in this run or, after the write, in the one before the look was read again. Its row says so, and no other row does. */
  const settled = (d: Decision) => d.settled !== undefined || Boolean(v.item.settled?.facts.has(d.address));
  const keyOf = (part: string, field: string, d: Decision) => JSON.stringify([part, field, d.values, d.action, d.winner, d.from, d.to, d.base, swapped(d), settled(d)]);
  for (const d of decisions.filter((one) => one.result === "differs")) {
    const at = lookParts(d.address)!;
    // A value the contract does not have yet, which a side fills in. Not a conflict that was settled: that is shown as one, with both sides' values.
    const added = d.action === "write" && d.values.contract === undefined && !settled(d);
    const row = rows.get(added ? JSON.stringify([at.part, d.from]) : keyOf(at.part, at.field, d)) ?? { d, part: at.part, field: at.field, cells: [] };
    rows.set(added ? JSON.stringify([at.part, d.from]) : keyOf(at.part, at.field, d), row);
    row.cells.push(at.cell);
  }
  foldSides(rows, (row, field) => keyOf(row.part, field, row.d));
  for (const { d, part, field, cells } of rows.values()) {
    const open = mode === "apply";
    if (d.action === "write" && d.values.contract === undefined && !settled(d)) {
      // Sync writes the contract and Figma. Code's styles are a person's: a row never says sync adds to them.
      const [takes, many] = [d.to.filter((side) => side !== "code"), cells.length === 1 ? "it" : "them"];
      v.differs.push(`look of ${part}: ${count(cells.length, "value")} only in ${and(d.from)}${open ? "" : `${takes.length ? `; sync adds ${many} to ${and(takes)}` : ""}${d.to.includes("code") ? `; in code ${cells.length === 1 ? "it is" : "they are"} added by hand` : ""}`}.`);
      continue;
    }
    const state = d.sides.map((side) => `${SIDES[side]} has ${show(d.values[side])}`).join(", ");
    const written = d.to.filter((side) => side !== "code");
    const next =
      d.action !== "conflict"
        ? `${settledFor(d, v.item, mode) ?? `Changed in ${and(d.from)}`}${open || !written.length ? "" : `; sync writes ${show(d.winner)} to ${and(written)}`}${!d.to.includes("code") ? "" : swapped(d) ? "; in code sync changes it in the stylesheet" : "; in code it is changed by hand"}.`
        : d.base === undefined
          ? `Conflict: ${and(d.from)} say different things and have not agreed on it before. Nothing is written for it until they agree.`
          : `Conflict: changed in ${and(d.from)} in different ways (last agreed: ${show(d.base)}). Nothing is written for it until they agree.`;
    // Code's styles are changed by a person, so a row that leaves sync nothing to write waits on them.
    const settles = d.action === "write" && (open || written.length > 0 || swapped(d));
    (settles ? v.differs : v.attention).push(`${field} of ${part}${where(cells) === "every combination" ? "" : ` (${where(cells)})`}: ${state}. ${next}`);
  }
}

function view(item: Item, mode: Mode = "status"): View {
  const every = item.blocked ? [] : (item.evaluation?.decisions ?? []);
  // How many differ, match and could not be compared, and what could not: counted the one way, which the plugin's window uses too.
  const { lines, ...counts } = tally(every, item.evaluation?.space ?? undefined, item.unread);
  const v: View = { item, attention: [], differs: [], counts, cant: lines };
  const decisions = every.filter((d) => !lookParts(d.address));
  const differing = new Map(decisions.filter((d) => d.result === "differs").map((d) => [d.address, d]));
  const direct = new Set(decisions.filter((d) => d.action === "conflict" && new Set(d.from.map((side) => d.values[side])).size > 1).map((d) => group(d.address)));
  for (const d of decisions.filter((one) => one.result === "differs")) {
    const told = leaders(d).some((leader) => ["write", "held"].includes(differing.get(leader)?.action ?? ""));
    const settles = d.action === "write" && !(byHand(d) && d.to.length === 1);
    if (!told) (settles ? v.differs : v.attention).push(row(d, direct, mode, item));
  }
  if (item.evaluation?.space) lookRows(v, every.filter((d) => lookParts(d.address)), item.evaluation.space, mode);
  if (!item.blocked) {
    if (item.create && item.evaluation?.ops.length) v.differs.unshift("Figma has no component set for it yet. Sync creates one.");
    // What Figma lacks reads can't compare, not differs: a variant never drawn, a layer that is gone. It is still a difference.
    const undrawn = (item.evaluation?.ops ?? []).reduce((n, op) => n + (op.op === "look" ? op.variants.length : 0), 0);
    // The way a frame clips is put back though no fact differs. It is said like any other difference.
    const mends = (item.evaluation?.ops ?? []).flatMap((op) => (op.op === "look" ? (op.mends ?? []) : []));
    for (const mend of mends) v.differs.push(`In Figma a frame clips another way than its outline or its shadow needs. Sync will ${mend}.`);
    if (!item.create && undrawn && !mends.length && !v.differs.length && !v.counts.differs) v.differs.push(`Figma has ${count(undrawn, "variant")} that ${undrawn === 1 ? "is" : "are"} not drawn as the contract says yet. Sync draws ${undrawn === 1 ? "it" : "them"}.`);
    for (const problem of item.evaluation?.problems ?? []) v.attention.push(`Figma cannot follow yet: ${problem}.`);
    v.attention.push(...item.notes, ...item.todo.map((line) => `By hand: ${line}`));
    // With neither code nor Figma read there is nothing to agree with. That is not agreement.
    const unread = (["code", "figma"] as const).filter((side) => side in item.unread);
    if (item.evaluation && unread.length === 2) v.attention.push(`Nothing was compared for it: ${unread.map((side) => `${SIDES[side]} was not read (${item.unread[side]})`).join("; ")}.`);
    // A run that still has something to write is not one where all agree, whatever the facts say. It is said, and the command ends with code 1.
    if (item.would.length && !v.differs.length && !v.counts.differs && !v.attention.length) v.attention.push(`dsc sync --apply still has something to write for it: ${item.would.join("; ")}.`);
  }
  return v;
}

const differing = (v: View) => !v.item.blocked && (v.counts.differs > 0 || v.differs.length > 0);
const broken = (v: View) => Boolean(v.item.blocked) || differing(v) || v.attention.length > 0;

/** True when anything is blocked, differs, or waits on a person, or Figma should have been read and was not. */
export const failing = (result: Result): boolean => Boolean(result.figma.failed) || Boolean(result.tokens?.open) || result.items.some((item) => broken(view(item)));

export function report(result: Result, mode: Mode): string[] {
  const views = result.items.map((item) => view(item, mode));
  const { name, reason } = result.figma;
  const out = [name !== undefined ? `Figma: connected to "${name}".` : `Figma was not read: ${reason}. Contracts are compared with code only.`];
  // A font the machine does not have is said before anything else: the browser set its words in another, and said nothing.
  const fetched = new Set(result.items.flatMap((item) => item.fetched ?? []));
  const said = (family: string) => fetched.has(family) ? `The font ${family} comes from the web, and the reader's page takes nothing from the web, so its words were laid out in another font: what hugs is as wide as that font makes it, and what was measured from its letters reads can't compare. Name in code.styles a stylesheet that declares ${family}, its weights and styles, from files in the project.` : `This machine does not have the font ${family}. The browser laid its words out in another font: what hugs is as wide as that font makes it, and what was measured from its letters reads can't compare.`;
  out.push(...[...new Set(result.items.flatMap((item) => item.lacks ?? []))].sort().map(said));
  // And files its scripts asked for as it ran (0367): the reader's page gives none.
  out.push(...result.items.flatMap((item) => (item.asked?.length ? [`${item.name}: its scripts asked for ${item.asked.length === 1 ? "a file" : `${item.asked.length} files`} as it ran (${item.asked[0]}${item.asked.length > 1 ? ", …" : ""}). The reader's page gives none, so what they bring is in neither its look nor its set.`] : [])));
  // And so is a component that is made of other elements with no words for a text that is none by default (0108): the set is not that look.
  out.push(...result.items.flatMap((item) => (item.mute ?? []).map((prop) => `${item.name}: with no words for ${prop}, its default in code, it renders other elements than with words. The set is its look with words.`)));
  // And a prop that, left out, looks like none of its options (0120): the contract has no word for that, and rests at one of them.
  out.push(...views.flatMap((v) => [...v.cant].flatMap(([why, facts]) => (why.endsWith("left out it looks like none of its options") ? facts : [])).map((fact) => `${v.item.name}: left out, ${fact.replace("default of ", "")} looks like none of its options, and a contract has no word for a prop that is left out: the set rests at one of them. To draw the component without it, name it in the setup file (code.attributes).`)));
  // And a gradient that does not fill its box, or a picture at a size or a place of its own (0131): the set has none there, or the one it was drawn with. And a box cut to a shape (0158): the set has it whole.
  out.push(...views.flatMap((v) => ([["its gradient is sized in a way", "a gradient that does not fill its box"], ["its picture is sized or placed in a way", "a picture at a size or a place of its own"], [/ clip-path is not carried|[ -]mask-\S+ is not carried \(url/, "a box cut to a shape"], ["its first letter has styles of its own", "a first letter in styles of its own"]] as const).flatMap(([reason, what]) => ([...v.cant.keys(), ...(v.item.evaluation?.notCarried.code ?? [])].some((why) => why.search(reason) >= 0) ? [`${v.item.name}: code draws ${what}, which Figma has no word for. The set does not show it as code does.`] : []))));
  const section = (title: string, lines: (v: View) => string[], first: string[] = []) => {
    const blocks = views.map((v) => [v, lines(v)] as const).filter(([, list]) => list.length);
    if (!blocks.length && !first.length) return;
    out.push("", title, ...first);
    for (const [v, list] of blocks) out.push(`  ${v.item.name}`, ...list.map((line) => `    ${line}`));
  };

  const blocked = views.filter((v) => v.item.blocked);
  section("Needs attention", (v) => v.attention, blocked.map((v) => `  ${v.item.name}: ${v.item.blocked}`));
  // The values of the tokens, once for the run (0161): what differs, what was or would be written, and what has no comparison.
  const values = result.tokens;
  if (values && values.said.length + values.did.length + values.left.length) out.push("", "Tokens", ...[...values.said, ...(mode === "status" ? [] : values.did.map((line) => (mode === "sync" ? `would write ${line}` : line))), ...values.left].map((line) => `  ${line}`));
  // The run that draws a new set says to look at it (0087): what both sides cannot say is not in "0 differ", and may be what the eye sees.
  // What the facts do not see (0162): a set that looks different though they agree.
  const placeOf = (cells: string[], space: Space) => ((all) => (all.endsWith(" combinations") ? `, the farthest at ${cover(cells.slice(0, 1), space)}` : `: ${all}`))(cover(cells, space));
  const off = views.filter((v) => v.item.pictures && "off" in v.item.pictures && v.item.pictures.off.length);
  section("Looks different (the facts agree, and the pictures do not)", (v) => (off.includes(v) ? [((seen) => `${seen.off.length} of ${count(seen.held, "variant")}${placeOf(seen.off, v.item.evaluation!.space!)}. Look at the set beside the component; "Not carried" and "Can't compare" below may say why.`)(v.item.pictures as { held: number; off: string[] })] : []));
  const look = (v: View, line: string): string[] => {
    const [cant, lost] = [v.counts.cant, v.item.evaluation ? carriedLines(v.item.evaluation.notCarried).length : 0];
    return !line.includes("create the component set") || cant + lost === 0 ? [] : [`Look at it beside the component: ${count(cant, "value")} could not be compared and ${count(lost, "thing")} ${lost === 1 ? "is" : "are"} not carried (both listed below). "0 differ" does not count them.`];
  };
  if (mode === "apply") section("Written", (v) => v.item.did.flatMap((line) => [line, ...look(v, line)]));
  section(mode === "apply" ? "Still differs" : "Differs (dsc sync --apply settles these)", (v) => v.differs);
  if (mode === "sync") section("Would write", (v) => v.item.would);
  const facts = views.filter((v) => !v.item.blocked).map((v) => `  ${v.item.name}: ${v.counts.differs} differ, ${v.counts.match} match, ${v.counts.cant} can't compare`);
  if (facts.length) out.push("", "Facts", ...facts);
  section("Pictures", (v) => (!v.item.pictures ? [] : "why" in v.item.pictures ? [`not compared: ${v.item.pictures.why}`] : [`${v.item.pictures.held - v.item.pictures.off.length} of ${count(v.item.pictures.held, "variant")} look the same as the component${v.item.pictures.lettered ? " (but for its words, which are in another font)" : ""}`]));
  section("Can't compare", (v) => cantLines(v.cant));
  section("Not carried", (v) => {
    const e = v.item.evaluation;
    if (v.item.blocked || !e) return [];
    const bare = v.item.create && !e.ops.length && !e.problems.length;
    return [...carriedLines(e.notCarried), ...(bare ? ["Figma: no component is made for it, because it has no props or states that Figma can show, and its contract says nothing of a look"] : [])];
  });

  const differ = views.filter(differing).length;
  const waiting = views.filter((v) => broken(v)).length - blocked.length - differ;
  const fine = views.length - blocked.length - differ - waiting;
  const tally = [
    blocked.length ? `${blocked.length} blocked` : "",
    differ ? `${differ} with differences` : "",
    waiting ? `${waiting} waiting on you` : "",
    fine === views.length ? "all in agreement" : fine ? `${fine} in agreement` : "",
    off.length ? `${off.length} ${off.length === 1 ? "looks" : "look"} different` : "",
  ];
  if (values?.open) tally.push(`${count(values.open, "token value")} ${values.open === 1 ? "differs" : "differ"}`);
  out.push("", `${count(views.length, "component")}: ${tally.filter(Boolean).join(", ")}${name === undefined ? " (contracts and code only)" : ""}`);
  const pending = views.some((v) => v.item.would.length) || Boolean(values?.did.length);
  const wrote = views.some((v) => v.item.did.length) || Boolean(values?.did.length);
  if (mode === "sync") out.push(pending ? "Nothing was written. Run dsc sync --apply to write these changes." : "Nothing to write.");
  if (mode === "apply" && !wrote) out.push("Nothing to write.");
  return out;
}
