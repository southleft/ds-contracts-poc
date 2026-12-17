// What the contract says of the combination that is shown, as rows a person can read. The values are the contract's own, found with the
// engine's rules; what another side has in their place is the engine's word too (Said.moves).
import { EDGE, RADII, WIDTHS, cellKey, isSwitch, lookAddr, lookParts, partsOf, rulesOf, spaceOf, subject, valueAt } from "@dsc/core";
import type { Cell, Contract, Side } from "@dsc/core";
import type { Move } from "../engine";
import { optionsOf, valueOf } from "./shown";
import type { Shown } from "./shown";

export interface Row {
  part: string;
  label: string;
  /** The fields of the contract it stands for: four corners are one row. */
  fields: string[];
  value: string;
  /** What code or Figma has where it is another value, or what it was before the last change. */
  others: Partial<Record<Side | "was", string>>;
}
const PADDING = ["padding-top", "padding-right", "padding-bottom", "padding-left"];
const NAMES: [string, readonly string[]][] = [
  ["Padding", PADDING], ["Gap", ["gap"]], ["Corners", RADII], ["Fill", ["background-color"]], ["Over the fill", ["background-image"]],
  ["Border", WIDTHS], ["Border color", EDGE.filter((field) => field !== "border-style")], ["Shadow", ["box-shadow"]],
  ["Color", ["color"]], ["Size", ["font-size"]], ["Weight", ["font-weight"]], ["Slant", ["font-style"]], ["Line height", ["line-height"]],
  ["Letter spacing", ["letter-spacing"]], ["Case", ["text-transform"]], ["Opacity", ["opacity"]],
];
/** A field by the name its row has. */
export const NAMED = (field: string): string => NAMES.find(([, fields]) => fields.includes(field))?.[0] ?? `${field[0]!.toUpperCase()}${field.slice(1).replaceAll("-", " ")}`;
/** A value as a person reads it: a token by its name. */
export const plain = (value: string): string => value.replace(/\{([^{}]+)\}/g, "$1");
/** Four sides as CSS says them: one value where they are the same, two where opposite ones are. */
function short(values: string[]): string {
  const [top, right, bottom, left] = values;
  if (values.length !== 4) return plain([...new Set(values)].join(", "));
  return plain((right !== left ? values : top !== bottom ? [top, right, bottom] : top !== right ? [top, right] : [top]).join(" "));
}
const cellOf = (contract: Contract, shown: Shown): Cell => ({
  values: Object.fromEntries(contract.props.filter((prop) => optionsOf(prop).length || isSwitch(prop)).map((prop) => [prop.name, String(valueOf(shown, prop))])),
  state: contract.states.includes(shown.state as never) ? shown.state : "default",
});
/** A row for each thing the contract says of the shown combination. `was`: the contract before, to tell what is new in it. */
export function rowsOf(contract: Contract, shown: Shown, moves: Move[], was?: Contract): Row[] {
  const [cell, rules, before] = [cellOf(contract, shown), rulesOf(contract), was?.anatomy && rulesOf(was)];
  const byAddress = new Map(moves.map((move) => [move.address, move]));
  return partsOf(contract.anatomy).flatMap(({ name: part }) => NAMES.flatMap(([label, all]): Row[] => {
    const at = (one: typeof rules, field: string) => valueAt(one, cell, part, field);
    const fields = all.filter((field) => at(rules, field) !== null || byAddress.has(lookAddr(cell, part, field)) || (before && at(before, field) !== null));
    if (!fields.length) return [];
    const told = (values: (string | null)[]) => (values.every((value) => value === null) ? "none" : short(values.map((value) => value ?? "0px")));
    const value = told(fields.map((field) => at(rules, field)));
    const others: Row["others"] = {};
    for (const side of ["code", "figma"] as const) {
      const theirs = told(fields.map((field) => (byAddress.get(lookAddr(cell, part, field))?.values[side] as string | undefined) ?? at(rules, field)));
      if (theirs !== value) others[side] = theirs;
    }
    const then = before && told(fields.map((field) => at(before, field)));
    if (then !== undefined && then !== value) others.was = then;
    return [{ part, label, fields: [...fields], value, others }];
  }));
}
/** The moves about what a component takes, not how it looks, in the engine's words: 'option "draft" of tone'. One line for each option or prop. */
export const faceOf = (moves: Move[]): string[] => {
  const all = moves.filter((move) => !lookParts(move.address)).map((move) => subject(move.address));
  const main = all.filter((one) => /^(option|prop|state|default) /.test(one));
  return [...new Set(main.length ? main : all)];
};
/** The parts of the shown combination that a move is about, for the ring around them. */
export function partsMoved(contract: Contract, shown: Shown, moves: Move[]): string[] {
  const cell = cellKey(cellOf(contract, shown));
  return [...new Set(moves.flatMap((move) => { const at = lookParts(move.address); return at?.cell === cell ? [at.part] : []; }))];
}
/** The way to a part from the root: each step's selector in code, and its layer's name in Figma. */
export function wayTo(contract: Contract, part: string): { selectors: string[]; layers: string[] } {
  const all = new Map(partsOf(contract.anatomy).map((one) => [one.name, one]));
  const way = [];
  for (let at = all.get(part); at?.parent !== undefined; at = all.get(at.parent)) way.unshift(at);
  return { selectors: way.flatMap(({ part: one }) => one.bindings?.code?.selector ?? []), layers: way.map(({ name, part: one }) => one.bindings?.figma?.layer ?? name) };
}
/** Whether a contract can be walked at all: one a person is in the middle of typing may have no shape. */
export function readable(text: string): Contract | undefined {
  try {
    const contract = JSON.parse(text) as Contract;
    spaceOf(contract), rulesOf(contract);
    return contract.bindings && contract.props.every((prop) => prop.name && prop.type) ? contract : undefined;
  } catch {
    return undefined;
  }
}
