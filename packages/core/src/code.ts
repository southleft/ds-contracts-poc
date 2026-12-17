// The code side: a component reading turned into facts, and fact changes turned into edits.
import { STATES } from "./contract";
import type { TypeName, Value } from "./contract";
import { addr, optionKeys, parts, propKeys } from "./facts";
import type { Facts, Reading } from "./facts";
import type { Decision } from "./merge";
import { nameInContract, textOf, whether } from "./naming";

export interface CodeProp {
  name: string;
  type: TypeName;
  options?: string[];
  /** Left out when the reader could not find one. */
  default?: Value;
  optional: boolean;
  /** A true/false prop with no default written: false, and left out of a mount where it is at rest (0121). */
  absent?: boolean;
  /** The prop takes a component and is shown with the one whose contract has this id (0168). True or false to everything else. */
  slot?: string;
  /** A slot the contract says is always given (0196): no mount is without it. */
  always?: true;
  /** It takes the component itself (`renderIcon={Add}`), and no element of it. */
  bare?: true;
  /** Why no default was seen in the rendered look either (0055). */
  unset?: string;
  /** A choice of false, true and words (0253): its true and false are given to the component as such. */
  switched?: true;
  /** Its option `none` is the prop left out, which looks like none of its words (0263). */
  lacks?: true;
  /** The words a text prop is mounted with, where the contract has words of someone's own for it (0099). */
  shown?: string;
}

/** What the React reader found in one component. Plain data, so it can be tested without TypeScript. */
export interface CodeComponent {
  file: string;
  exportName: string;
  props: CodeProp[];
  notCarried: { name: string; reason: string; required?: true }[];
  /** How many props are declared outside the project (DOM attributes and the like). */
  inherited: number;
  /** Those of them a package declares (0262): named, since they are read once named under `code.props`. */
  packaged?: string[];
}

export interface CodeReading extends Reading {
  /** Contract prop name to code prop name, for the props found in code. */
  names: Map<string, string>;
  notCarried: string[];
}

export type CodeEdit =
  | { kind: "addProp"; prop: string; type: TypeName; options: string[]; slot?: true }
  | { kind: "removeProp"; prop: string }
  | { kind: "addOption"; prop: string; option: string }
  | { kind: "removeOption"; prop: string; option: string }
  | { kind: "setDefault"; prop: string; value: Value }
  | { kind: "manual"; text: string };

/**
 * Lists a component's props under the contract's names. A prop is found through the
 * contract's code binding, or through the last agreed one while a rename is pending.
 * `shown`: which states change the rendered look; or, as text, why the look was not read.
 */
export function readCode(component: CodeComponent, contract: Facts, base: Facts, disabledProp: string, shown: Partial<Record<string, boolean>> | string = "the look was not read"): CodeReading {
  const facts: Facts = new Map();
  const cant = new Map<string, string>();
  const names = new Map<string, string>();
  // More than ten props that are not carried for one reason are one line, where the first of them stood (0151).
  // That a text's look is read with words (0106) is no news where a property says whether it is given (0236).
  const named = component.notCarried.filter((item) => !(item.reason.startsWith("no words by default") && component.props.some((prop) => prop.name === whether(item.name))));
  const alike = (reason: string) => named.filter((item) => item.reason === reason);
  const folded = (same: CodeComponent["notCarried"]) => `${same.length} props: ${same[0]!.reason} (${same.map((item) => item.name).sort().slice(0, 6).join(", ")} and ${same.length - 6} more)`;
  const notCarried = named.flatMap((item) => (alike(item.reason).length <= 10 ? [`${item.name}: ${item.reason}`] : alike(item.reason)[0] === item ? [folded(alike(item.reason))] : []));
  if (component.inherited) {
    notCarried.push(`${component.inherited} props declared outside the project (DOM attributes and the like)${((some) => (some.length ? `, among them ${some.slice(0, 6).join(", ")}${some.length > 6 ? ` and ${some.length - 6} more` : ""} from a package: name them under code.props to read them` : ""))(component.packaged ?? [])}`);
  }
  const byName = new Map(component.props.filter((prop) => prop.name !== disabledProp).map((prop) => [prop.name, prop]));
  const taken = new Set<string>();
  for (const key of propKeys(contract.keys(), base.keys())) {
    for (const source of [contract, base]) {
      const name = source.get(addr("props", key, "code", "prop"));
      if (typeof name !== "string" || !byName.has(name) || taken.has(name)) continue;
      names.set(key, name);
      taken.add(name);
      break;
    }
  }
  for (const prop of byName.values()) {
    if (taken.has(prop.name)) continue;
    if (names.has(nameInContract(prop.name))) notCarried.push(`${prop.name}: the contract already uses this name for another prop`);
    else names.set(nameInContract(prop.name), prop.name);
  }
  for (const [key, name] of names) {
    const prop = byName.get(name)!;
    const at = (...rest: string[]) => addr("props", key, ...rest);
    facts.set(at("type"), prop.type);
    // The words of a text that may be left out are no default of code's (0236).
    if (byName.has(whether(name))) facts.delete(at("default"));
    else if (prop.default !== undefined) facts.set(at("default"), prop.default);
    else {
      cant.set(at("default"), prop.unset ?? (prop.optional ? "no default found in the component's parameters" : "required in code, so it has no default"));
    }
    for (const option of prop.options ?? []) facts.set(at("options", option), true);
    facts.set(at("code", "prop"), name);
  }
  const disabled = component.props.find((prop) => prop.name === disabledProp);
  if (disabled?.type === "boolean") facts.set("states/disabled", true);
  else if (disabled) notCarried.push(`${disabledProp}: not true/false, so it is not read as the disabled state`);
  // The other states are in code only as styles, so they are read from the rendered look.
  for (const state of STATES) {
    if (state === "disabled") continue;
    if (typeof shown !== "string" && shown[state]) facts.set(addr("states", state), true);
    else cant.set(addr("states", state), typeof shown === "string" ? shown : `nothing the look carries changes under ${state} in code`);
  }
  return { facts, cant, names, notCarried };
}

/** Turns the decisions that write to code into edits. `contract` is the contract after its own changes. */
export function planCode(decisions: Decision[], reading: CodeReading, contract: Facts, disabledProp: string): CodeEdit[] {
  const edits: CodeEdit[] = [];
  const byProp = new Map<string, Decision[]>();
  for (const d of decisions) {
    const p = parts(d.address);
    // A pointer state is in code only as styles, so a person takes it out. Once the contract has let it go, that needs no --allow-delete.
    if (p[0] === "states" && p[1] !== "disabled") {
      const due = d.action === "write" || (d.action === "held" && d.to.length === 1);
      if (due && p[1] !== "figma" && d.winner === undefined && d.to.includes("code")) edits.push({ kind: "manual", text: `take out its :${p[1]} styles` });
      continue;
    }
    if (d.action !== "write" || !d.to.includes("code")) continue;
    if (p[0] === "states") {
      edits.push(d.winner === true ? { kind: "addProp", prop: disabledProp, type: "boolean", options: [] } : { kind: "removeProp", prop: disabledProp });
    } else byProp.set(p[1] ?? "", [...(byProp.get(p[1] ?? "") ?? []), d]);
  }
  for (const [key, list] of byProp) {
    const existing = reading.names.get(key);
    const facet = (d: Decision) => parts(d.address).slice(2);
    const type = list.find((d) => facet(d)[0] === "type");
    const [coded, asked] = [contract.get(addr("props", key, "code", "prop")), textOf(existing ?? String(contract.get(addr("props", key, "code", "prop")) ?? ""))];
    if (asked !== undefined) {
      // Whether a text is given is no prop of code's own: there is nothing to add or to take out (0236).
      if (existing === undefined && type?.winner !== undefined) edits.push({ kind: "manual", text: `let the text prop "${asked}" be left out: ${key} says whether it is given` });
    } else if (type && type.winner === undefined) {
      if (existing !== undefined) edits.push({ kind: "removeProp", prop: existing });
    } else if (existing === undefined) {
      edits.push({
        kind: "addProp",
        prop: typeof coded === "string" ? coded : key,
        type: contract.get(addr("props", key, "type")) as TypeName,
        options: optionKeys(key, contract.keys()),
      });
    } else if (type) {
      edits.push({ kind: "manual", text: `change prop "${existing}" from ${type.values.code} to ${type.winner}` });
    } else {
      for (const d of list) {
        const [what, option] = facet(d);
        if (what === "options" && option !== undefined) {
          edits.push(d.winner === undefined ? { kind: "removeOption", prop: existing, option } : { kind: "addOption", prop: existing, option });
        } else if (what === "default" && d.winner !== undefined) edits.push({ kind: "setDefault", prop: existing, value: d.winner });
        else if (what === "code") edits.push({ kind: "manual", text: `rename prop "${existing}" to "${d.winner}"` });
      }
    }
  }
  // A default can only name an option that is there, so options come first and removals last.
  const rank = { addProp: 0, addOption: 0, setDefault: 1, removeOption: 2, removeProp: 2, manual: 3 };
  return edits.sort((a, b) => rank[a.kind] - rank[b.kind]);
}
