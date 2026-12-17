// How the three stand, in one line and one next action. It reads what the tool said (Said) and adds nothing to it: the words that name a
// side, a value or a count are the tool's, and the report under the bar has all of it.
import { lookParts, subject } from "@dsc/core";
import type { Rgba, Side } from "@dsc/core";
import type { Said } from "../engine";
import { NAMED, faceOf, plain } from "./facts";
import { partsOf } from "./sections";
import type { Desk } from "./work";

/** `first`: the one thing to do. `equal`: one of several, and the page has no favorite. */
export type Do = { label: string; first?: boolean; equal?: boolean } & ({ sync: { prefer?: Side; allowDelete?: boolean } } | { goto: { file: string; line: number } } | { again: true } | { open: string });
export interface Standing {
  /** agrees: all do. waits: something is for a person to decide or to do. plain: neither. */
  tone: "agrees" | "waits" | "plain";
  title: string;
  detail?: string;
  next: Do[];
}
export const SIDE: Record<Side, string> = { code: "code", contract: "the contract", figma: "Figma" };
const ORDER: Side[] = ["contract", "code", "figma"];
export const and = (sides: Iterable<Side>): string => {
  const names = ORDER.filter((side) => [...sides].includes(side)).map((side) => SIDE[side]);
  return names.length < 3 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
};
const hexOf = ({ r, g, b }: Rgba) => `#${[r, g, b].map((one) => Math.round(one).toString(16).padStart(2, "0")).join("")}`;
/** A value by what it is worth, where its token says: "4px". */
export function worthOf(value: unknown, worth: Map<string, number | Rgba>): string {
  if (value === undefined) return "nothing";
  const token = typeof value === "string" ? worth.get(/^\{([^{}]+)\}$/.exec(value)?.[1] ?? "") : undefined;
  const said = token === undefined ? plain(String(value)) : typeof token === "number" ? `${token}px` : hexOf(token);
  return said.length > 24 ? `${said.slice(0, 23)}…` : said;
}
/** "Padding", or "Padding of title" where it is not the whole component's. */
const fieldOf = ({ part, field }: { part: string; field: string }) => `${NAMED(field)}${part === "root" ? "" : ` of ${part}`}`;
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
const sentence = (text: string) => text[0]!.toUpperCase() + text.slice(1);

/** The contract's file as the tool says where its JSON ends, turned into a line. */
const lineAt = (text: string, position: number) => text.slice(0, position).split("\n").length;
function mistake(desk: Desk, name: string, files: Record<string, string>): Standing | undefined {
  const why = desk.broken ?? desk.said.unseen;
  const at = /^(.+?):(\d+): (.*)$/s.exec(why ?? "");
  if (at) return { tone: "waits", title: "The component does not build", detail: `${at[1]}, line ${at[2]}: ${at[3]}. Nothing can be compared or synced until it does.`, next: [{ label: `Go to line ${at[2]}`, first: true, goto: { file: at[1]!, line: Number(at[2]) } }] };
  if (why) return { tone: "waits", title: "The component was not read", detail: why, next: [] };
  if (!desk.said.blocked) return undefined;
  const file = `contracts/${name.toLowerCase()}.contract.json`;
  const position = /position (\d+)/.exec(desk.said.blocked)?.[1];
  const line = position && lineAt(files[file]!, Number(position));
  return { tone: "waits", title: "The contract cannot be read", detail: `${sentence(desk.said.blocked)}. Nothing is written until it can.`, next: line ? [{ label: `Go to line ${line}`, first: true, goto: { file, line } }] : [] };
}

/** What a change that leaves all three in agreement did: the lines the report has gained, or that it has none. */
function unmoved(said: Said, start: Said, name: string): string {
  const of = (one: Said) => partsOf(one.lines, name).sections.filter(({ title }) => title === "Not carried" || title === "Can't compare").flatMap(({ lines }) => lines);
  const before = of(start);
  const gained = of(said).filter((line) => !before.includes(line));
  return gained.length ? `The tool leaves your change where it is. ${sentence(gained[0]!)}.` : "The tool read your change, and nothing the three have in common is different.";
}

export function standingOf({ desk, start, name, files, worth, busy, cold, problem, touched, held }: { desk: Desk; start: Said; name: string; files: Record<string, string>; worth: Map<string, number | Rgba>; busy: string; cold: boolean; problem: string | undefined; touched: boolean; held?: string }): Standing {
  if (busy) return { tone: "plain", title: busy === "syncing" ? "Syncing" : "Reading all three", detail: cold ? "The tool is loading, about 6 MB. It does so once." : busy === "syncing" ? "The tool writes, and reads each side back." : "The tool renders every combination and compares it with the contract and the set.", next: [] };
  if (problem) return { tone: "waits", title: "The tool stopped", detail: problem, next: [{ label: "Try again", first: true, again: true }] };
  const wrong = mistake(desk, name, files);
  if (wrong) return wrong;
  const { said, wrote } = desk;
  const { moves, hand } = said;
  const clash = moves.filter((move) => move.action === "conflict");
  if (clash.length) {
    const [one] = clash as [(typeof clash)[0]];
    const look = lookParts(one.address);
    const what = look ? fieldOf(look) : subject(one.address);
    const has = (side: Side) => plain(String(one.values[side] ?? "nothing"));
    const more = new Set(clash.map((move) => { const at = lookParts(move.address); return at ? fieldOf(at) : subject(move.address); })).size - 1;
    return {
      tone: "waits",
      title: "Two sides changed the same thing",
      detail: `${what}: ${has("code")} in code, ${has("figma")} in Figma, and ${has("contract")} in the contract.${more ? ` So did ${count(more, "other value")}.` : ""} Which one stays?`,
      next: (["code", "figma", "contract"] as const).map((prefer) => ({ label: `Keep ${prefer === "contract" ? "the contract's" : prefer === "code" ? "code's" : "Figma's"} ${worthOf(one.values[prefer], worth)}`, equal: true, sync: { prefer } })),
    };
  }
  const left = hand.length ? `${count(hand.length, "change")} left by hand. ` : "";
  const gone = moves.filter((move) => move.action === "held");
  const due = moves.filter((move) => move.action === "write");
  if (gone.length) {
    const what = faceOf(gone);
    const named = `${what[0]}${what.length > 1 ? `, and ${what.length - 1} more` : ""}`;
    const never = "The tool deletes nothing on another side until you say so (--allow-delete).";
    const remove = { label: `Remove it from ${and(gone.flatMap((move) => move.to))} too`, first: true, sync: { allowDelete: true } };
    // The rest was synced, and the removal waits still. What is left by hand beside it may be so only until then.
    if (wrote?.length) return { tone: "waits", title: `Carried to ${and(wrote)}, and a removal waits`, detail: `Removed in ${and(gone.flatMap((move) => move.from))}: ${named}. ${never}`, next: [remove] };
    return {
      tone: "waits",
      title: `Removed in ${and(gone.flatMap((move) => move.from))}: ${named}`,
      detail: never,
      next: [remove, ...(due.length ? [{ label: "Sync the rest", sync: {} }] : [])],
    };
  }
  if (wrote) {
    const to = wrote.length ? `Carried to ${and(wrote)}` : "Nothing was written";
    if (said.code === 0) return { tone: "agrees", title: wrote.length ? to : "All three agree", detail: `All three agree again. Change something else, on any side.`, next: [] };
    if (hand.length) return { tone: "waits", title: `${to}, ${hand.length} left by hand`, detail: `${hand[0]}${hand.length > 1 ? `, and ${hand.length - 1} more in the report` : ""}.`, next: [] };
  }
  if (said.code === 1) {
    const differ = Number(/(\d+) differ/.exec(partsOf(said.lines, name).sections.find(({ title }) => title === "Facts")?.lines[0] ?? "")?.[1] ?? 0);
    const to = new Set(due.flatMap((move) => move.to));
    // A token's value (0161): it is no fact of the component's, and the report has it under "Tokens".
    const tokens = (partsOf(said.lines, name).sections.find(({ title }) => title === "Tokens")?.lines ?? []).flatMap((line) => ((m) => (m ? [m] : []))(/^\{([^}]+)\}: code has (.+?), Figma has (.+?)\. (Changed in (code|Figma)|Conflict|They have not agreed)/.exec(line)));
    if (!due.length && !differ && tokens.length) {
      const [[, token, code, figma, , from]] = tokens as [RegExpExecArray];
      const more = tokens.length > 1 ? ` So does ${count(tokens.length - 1, "other token")}.` : "";
      if (!from) return { tone: "waits", title: "A token's value differs on both sides", detail: `${token}: ${code} in code, ${figma} in Figma.${more} Which one stays?`, next: [{ label: `Keep code's ${code}`, equal: true, sync: { prefer: "code" } }, { label: `Keep Figma's ${figma}`, equal: true, sync: { prefer: "figma" } }] };
      const to = from === "code" ? "Figma" : "code";
      return { tone: "waits", title: `A token's value differs: changed in ${from}`, detail: `${token}: ${code} in code, ${figma} in Figma.${more} A sync gives it to ${from === "code" ? "Figma's variable" : "the stylesheet"}.`, next: [{ label: `Sync to ${to}`, first: true, sync: {} }] };
    }
    if (!due.length) return { tone: "waits", title: differ ? `${count(differ, "value")} differ${differ === 1 ? "s" : ""}` : "The three agree, and it is not recorded yet", detail: left || "A sync records it, so that the next change is told from this one.", next: differ ? [] : [{ label: "Record it", first: true, sync: {} }] };
    const face = faceOf(due);
    return {
      tone: "waits",
      title: `${count(differ, "value")} differ${differ === 1 ? "s" : ""}: changed in ${and(due.flatMap((move) => move.from))}`,
      detail: face.length ? `${sentence(face[0]!)}${face.length > 1 ? `, and ${face.length - 1} more` : ""}.` : fieldsIn(due),
      next: [{ label: `Sync to ${and(to)}`, first: true, sync: {} }],
    };
  }
  // A component in this one is an instance of its own set (0167): a change to it is that component's, and this set follows once it is synced.
  if (held) return { tone: "agrees", title: "All three still agree", detail: `${name} holds ${held} as an instance, so the change is ${held}'s own. Sync it there, and the instance in this set follows.`, next: [{ label: `Open ${held}`, first: true, open: held }] };
  if (touched) return { tone: "agrees", title: "All three still agree", detail: unmoved(said, start, name), next: [] };
  return { tone: "agrees", title: "All three agree", detail: "Press a change in any of the three, or edit the text yourself.", next: [] };
}
/** The fields the changes are about, in words, as the contract's rows name them. */
function fieldsIn(due: Said["moves"]): string {
  const all = [...new Set(due.flatMap((move) => { const at = lookParts(move.address); return at ? [fieldOf(at)] : []; }))];
  const combinations = new Set(due.flatMap((move) => lookParts(move.address)?.cell ?? [])).size;
  return all.length ? `${all.slice(0, 3).join(", ")}${all.length > 3 ? `, and ${all.length - 3} more` : ""}, in ${count(combinations, "combination")}.` : "";
}
