// What is said to a person about a set: the count and the can't-compare lines the CLI's report and the plugin's window share, and every
// sentence of the window. The window has no test of its own, so nothing it says is made anywhere else.
import type { Side } from "./facts";
import { parts } from "./facts";
import { lookParts } from "./look";
import type { Space } from "./look";
import type { Decision } from "./merge";
import { NO_STEM } from "./naming";
import { cover } from "./rules";

export const SIDES: Record<Side, string> = { contract: "the contract", code: "code", figma: "Figma" };
const count = (n: number, one = "value", many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** A fact of the interface, in words. */
export function subject(address: string): string {
  const [root, a = "", b, c, d] = parts(address);
  if (root === "props") {
    if (b === "type") return `prop ${a}`;
    if (b === "default") return `default of ${a}`;
    if (b === "options") return `option "${c}" of ${a}`;
    if (b === "code") return `code name of ${a}`;
    if (c === "kind") return `how Figma shows ${a} (as a true/false property, BOOLEAN, or as a variant with two options, VARIANT)`;
    return c === "label" ? `Figma label of ${a}` : `Figma label of option "${d}" of ${a}`;
  }
  if (a !== "figma") return `state ${a}`;
  return b === "label" ? "Figma label of the state property" : b === "default" ? "Figma label of the resting state" : `Figma label of state ${c}`;
}

/**
 * Facts in words. The look says the same thing in many combinations, so it is told once per part and field with where it holds, and as a
 * number where there are more than three such.
 */
function told(found: Decision[], space: Space | undefined): string[] {
  const fields = new Map<string, string[]>();
  const plain: string[] = [];
  for (const d of found) {
    const at = lookParts(d.address);
    if (!at) plain.push(subject(d.address));
    else fields.set(`${at.field} of ${at.part}`, [...(fields.get(`${at.field} of ${at.part}`) ?? []), at.cell]);
  }
  const few = [...fields].map(([what, cells]) => `${what}${cover(cells, space!) === "every combination" ? "" : ` (${cover(cells, space!)})`}`);
  return [...plain, ...(few.length > 3 ? [`${count([...fields.values()].reduce((n, cells) => n + cells.length, 0))} of the look`] : few)];
}

/**
 * How many facts differ, match and could not be compared, which match (`agreed`), and what could not, by reason: `lines` has the reason
 * and then the facts. A side that was not read at all (`unread`) gives no reason of its own.
 */
export function tally(decisions: Decision[], space: Space | undefined, unread: Partial<Record<Side, string>> = {}): { differs: number; match: number; cant: number; lines: Map<string, string[]>; agreed: string[] } {
  const out = { differs: 0, match: 0, cant: 0, lines: new Map<string, string[]>(), agreed: [] as string[] };
  const reasons = new Map<string, Decision[]>();
  for (const d of decisions) {
    if (lookParts(d.address) && !space) continue;
    if (d.result === "differs") {
      out.differs++;
      continue;
    }
    const why = Object.entries(d.cant).filter(([side]) => !(side in unread));
    if (why.length) out.cant++;
    else if (d.sides.length > 1) out.match = out.agreed.push(d.address);
    // Added to the list in place: copying the list for each fact took minutes where 100,000 facts had one reason (0056).
    for (const key of why.map(([side, reason]) => `${SIDES[side as Side]}: ${reason}`)) (reasons.get(key) ?? reasons.set(key, []).get(key)!).push(d);
  }
  for (const [why, found] of reasons) out.lines.set(why, told(found, space));
  return out;
}
/** Those lines as the report prints them: the facts, then why. */
export const cantLines = (lines: Map<string, string[]>): string[] => [...lines].map(([why, facts]) => `${facts.join(", ")} (${why})`);

/** What is not carried, as the report prints it: code's lines, then Figma's. */
export const carriedLines = (not: { code: string[]; figma: string[] }): string[] => [...not.code, ...not.figma.map((line) => `Figma: ${line}`)];

/**
 * What one look at a set found, with code not there, of the values the contract says: those that agree, what differs, and what could not
 * be compared. `unsaid`: what the set has in the look where the contract says nothing and nothing is at rest (how wide a part is, for one).
 * Figma always has a value there, so it is no difference: it is counted by itself. `notCarried`: as the report prints it.
 */
export interface Seen {
  agreed: string[];
  differs: number;
  differLines: string[];
  cant: number;
  cantLines: string[];
  unsaid: string[];
  notCarried: string[];
}
export function seen(e: { decisions: Decision[]; space: Space | null; notCarried: { code: string[]; figma: string[] } }, unread: Partial<Record<Side, string>>): Seen {
  const space = e.space ?? undefined;
  const open = e.decisions.filter((d) => d.result === "differs" && (space || !lookParts(d.address)));
  const unsaid = open.filter((d) => lookParts(d.address) && d.values.contract === undefined);
  const { agreed, cant, lines } = tally(e.decisions, space, unread);
  const differs = open.filter((d) => !unsaid.includes(d));
  return { agreed, differs: differs.length, differLines: told(differs, space), cant, cantLines: cantLines(lines), unsaid: told(unsaid, space), notCarried: carriedLines(e.notCarried) };
}

/**
 * What a Paste came to. `before`: the facts that agreed when the button was pressed. `seen`: the last look at the set, after the last
 * write that Figma took. What agrees now and did not before is what was drawn. `stopped`: the last look still had something to write.
 */
export interface Pasted {
  name: string;
  page: string;
  /** Paste went to another page: the set the contract is bound to is there. */
  went?: boolean;
  /** A new set was made. The plugin has no setup file, so it is drawn under the tool's default names. */
  fresh?: boolean;
  problems: string[];
  before: string[];
  seen: Seen;
  stopped?: boolean;
  /** Left out: no write was sent to Figma. Else what the writes put back that is no value of the contract (how a frame clips), in the plan's words. */
  put?: string[];
  /** A write did not go through: Figma's words for it, or (`refused`) why the tool could not go on after a write. `left`: a set is there, drawn in part. */
  failed?: { error: string; left: boolean; refused?: boolean };
}
export const DEFAULTS = `the tool's default names (labels in sentence case, a "State" property that rests at "Default")`;
/**
 * What the window says after Paste, what is not right first: what Figma could not follow, what could not be compared, what still differs,
 * and then one sentence with the counts. A set is said to be as the contract says only where every value the contract says, written out
 * or at rest, was read from it and agrees. What the contract does not say and nothing is at rest for is said after that.
 */
export function pasteLines(p: Pasted): string[] {
  const where = `"${p.name}" on the page "${p.page}"`;
  const { differs, cant } = p.seen;
  const [agree, drawn] = [p.seen.agreed.length, p.seen.agreed.filter((address) => !p.before.includes(address)).length];
  const wrong = [...(cant ? [`${count(cant)} could not be compared`] : []), ...(differs ? [`${count(differs)} still ${differs === 1 ? "differs" : "differ"}`] : [])];
  // Whether a write was sent is one fact (`put` is there), and every closing sentence is built from it: "nothing was drawn" is for a press that sent none.
  // A write that changed no value the contract says is said as that, and a reason to stop that was written for a press with no write loses those words.
  const sent = p.put !== undefined;
  const done = `${drawn ? `${count(drawn)} ${drawn === 1 ? "was" : "were"} drawn` : sent ? "no value the contract says changed" : "nothing was drawn"}, ${count(agree)} ${agree === 1 ? "agrees" : "agree"}`;
  const end = p.failed
    ? [p.failed.refused ? `After a write the contract could not be drawn further: ${p.failed.error.replace(/^Nothing was drawn\. /, "")}` : `Figma did not take the contract: ${p.failed.error}.`, ...(p.failed.left ? [`${where} is not drawn in full. Press the button again once that is put right, or delete the set.`] : [])]
    : wrong.length || p.problems.length || p.stopped ? [`${where} is not as the contract says${p.stopped ? " after four writes" : ""}: ${[...wrong, done].join(", ")}.`]
    : drawn || sent ? [`${drawn ? "Drew" : "Wrote to"} ${where}: ${done}.`]
    : [`${where} is as the contract says already: all ${count(agree)} agree. Nothing was drawn.`];
  return [
    ...(p.went ? [wentLine(p.page)] : []),
    ...p.problems.map((one) => `Figma could not follow: ${one}`),
    ...p.seen.cantLines.map((one) => `Could not be compared: ${one}`),
    ...(p.seen.differLines.length ? [`Still differs: ${p.seen.differLines.join(", ")}`] : []),
    ...end,
    // What a write put back that is no value of the contract is said wherever a write did it.
    ...(p.put?.length ? [`A write was sent to ${p.put.join("; ")}.`] : []),
    ...(p.seen.unsaid.length && !p.failed ? [`The contract does not say, and nothing is at rest for: ${p.seen.unsaid.join(", ")}. Figma keeps what it has there.`] : []),
    ...p.seen.notCarried.map((one) => `Not carried: ${one}`),
    ...(p.fresh && (!p.failed || p.failed.left) ? [`It is drawn under ${DEFAULTS}: the plugin has no setup file.`] : []),
  ];
}
export const wentLine = (page: string): string => `Went to the page "${page}": the set this contract is bound to is there.`;
/** What the window says where Paste draws nothing before it has looked at a set. */
export const NOT_JSON = "That is not JSON. Paste the whole text of a contract file.";
export const twinsLine = (names: string[]): string =>
  `Nothing was drawn. This page has ${names.length} sets the tool made for this contract (${names.map((name) => `"${name}"`).join(", ")}): one may be a copy of another. Delete all but one, or bind the contract to the one you mean: select it and press Copy, and take "bindings" from what is copied.`;
export const takenLine = (name: string): string => `Nothing was drawn. This page already has a set named "${name}" that the tool did not make for this contract. The tool never takes a set by its name: rename one of them.`;
/** A set Figma will not describe. It answers so for a set whose variants conflict, and its own words do not name the set. */
export const unreadLine = (name: string, error: string, what: "copied" | "drawn"): string =>
  `Nothing was ${what}. Figma could not read "${name}": ${error}. Figma answers so for a set whose variants conflict. If that is it, give each variant its own combination of property values in Figma, then press the button again.`;

/** What a Copy came to. `id`: left out where the set's name gives none. `named`: the set carries the names it was last written under. */
export interface Copied {
  name: string;
  id?: string;
  named: boolean;
  /** What core made of the set. Left out where the name gives no id: then nothing is made. */
  made?: { errors: string[]; seen: Seen };
}
/**
 * What the window says after Copy. `taken`: the clipboard took the text. Only then does it say "Copied". What the contract leaves out is
 * said by name, as `generate --from figma` says it for the same set: what could not be compared, and what is not carried.
 */
export function copyLines(c: Copied, taken: boolean): string[] {
  if (c.id === undefined || !c.made) return [`Nothing was copied. The set's name, "${c.name}", gives no id: ${NO_STEM}. Rename the set in Figma.`];
  if (c.made.errors.length) return [`Nothing was copied. "${c.name}" gives no contract: ${c.made.errors.join("; ")}`];
  const how = c.named ? "its names are the ones this set was last written under" : `its names follow ${DEFAULTS}, because nothing has written to this set`;
  return [
    taken ? `Copied the contract of "${c.name}".` : `The clipboard could not be written, so nothing was copied. The contract of "${c.name}" is in the box: select it there and copy it by hand.`,
    ...c.made.seen.cantLines.map((one) => `Could not be compared, and left out: ${one}`),
    ...c.made.seen.notCarried.map((one) => `Not carried: ${one}`),
    `Its id, "${c.id}", comes from the set's name alone, and ${how}. In a project, dsc generate --from figma writes it with that project's id and names.`,
  ];
}
export const NOTHING_SELECTED = "Select a component set, or anything in one, and press Copy again.";
