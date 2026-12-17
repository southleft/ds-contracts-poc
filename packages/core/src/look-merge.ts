// The look's merge. The contract is in the middle: code and Figma are each compared with it,
// against what that side and the contract last agreed on. So a side that is behind stays
// behind, and never passes for a change of its own.
import type { Side } from "./facts";
import { UNWRITTEN } from "./protocol";
import type { Decision } from "./merge";

export type Spoke = "code" | "figma";
const SPOKES: Spoke[] = ["code", "figma"];

/** What one side says about the look. */
export interface SpokeLook {
  /** Its value or its reason per address; or, as text, why the side was not read at all. */
  reading: { facts: Map<string, string>; cant: Map<string, string> } | string;
  /** What this side and the contract last agreed on, by address. */
  base: Map<string, string>;
  /** The addresses this side is no side of: it has no word there, and none is missed. */
  never?: (address: string) => boolean;
}

/**
 * One decision per address. A side that differs from the contract has news when it moved
 * and the contract did not; it is behind when only the contract moved; when both moved it
 * is a conflict. A value the contract does not have is never a statement: the sides fill it.
 * `prefer` settles a conflict for one side, where that side has a value: it goes to every side that has another.
 */
export function mergeLook(addresses: Iterable<string>, contract: Map<string, string>, spokes: Record<Spoke, SpokeLook>, prefer?: Side): Decision[] {
  const decisions: Decision[] = [];
  for (const address of addresses) {
    const c = contract.get(address);
    const d: Decision = { address, result: "match", base: undefined, sides: ["contract"], values: {}, cant: {}, action: "none", from: [], to: [] };
    if (c !== undefined) d.values.contract = c;
    for (const spoke of SPOKES) {
      const { reading, never } = spokes[spoke];
      if (never?.(address)) continue;
      const value = typeof reading === "string" ? undefined : reading.facts.get(address);
      if (value === undefined) d.cant[spoke] = typeof reading === "string" ? reading : (reading.cant.get(address) ?? "it gave no value");
      else {
        d.sides.push(spoke);
        d.values[spoke] = value;
      }
    }
    decisions.push(d);
    // A side nothing was written to yet has no value, and is given the one that is agreed (0303).
    const blank = SPOKES.filter((spoke) => d.cant[spoke] === UNWRITTEN);
    const differing = SPOKES.filter((spoke) => d.sides.includes(spoke) && d.values[spoke] !== c);
    if (!differing.length) {
      if (d.sides.length < 2 || Object.keys(d.cant).length) d.result = "cant";
      if (blank.length && c !== undefined) [d.action, d.winner, d.from, d.to] = ["write", c, ["contract"], blank];
      continue;
    }
    d.result = "differs";
    const was = (spoke: Spoke) => spokes[spoke].base.get(address);
    const news = differing.filter((spoke) => c === undefined || (d.values[spoke] !== was(spoke) && c === was(spoke)));
    const torn = differing.filter((spoke) => !news.includes(spoke) && d.values[spoke] !== was(spoke));
    const from: Side[] = torn.length ? ["contract", ...torn] : news.length ? news : ["contract"];
    d.from = from;
    if (torn.length || new Set(news.map((spoke) => d.values[spoke])).size > 1) {
      d.base = torn.length ? was(torn[0]!) : c;
      if (prefer === undefined || d.values[prefer] === undefined) {
        d.action = "conflict";
        continue;
      }
      [d.action, d.winner, d.settled, d.from] = ["write", d.values[prefer], from, [prefer]];
      d.to = d.sides.filter((side) => d.values[side] !== d.winner);
      continue;
    }
    d.action = "write";
    d.winner = news.length ? d.values[news[0]!] : c;
    d.to = [...d.sides.filter((side) => d.values[side] !== d.winner), ...blank];
  }
  return decisions;
}
