// Facts: the one shape both sides are read into. A fact is an address and a value.
import { STATES, isSwitch, keptOn, kindFor, optionsOf, slotOf, swapOnly, typeName } from "./contract";
import type { Contract, Naming, Prop, State, TypeName, Value } from "./contract";
import { addr, parts } from "./address";
import { nameInCode, textOf, toLabel, whether } from "./naming";

export { addr, parts };

export type Facts = Map<string, Value>;
export type Side = "contract" | "code" | "figma";
/** What one side says: the facts it has, and the addresses it cannot read (with the reason). */
export interface Reading {
  facts: Facts;
  cant: Map<string, string>;
}
export interface Change {
  address: string;
  value: Value | undefined;
}


/**
 * Names live on one side each, so a Figma label is compared with the contract only. `props`: the contract's, for what it keeps on one side
 * (0054): such a prop or option is compared with that side only, and what the other side would call it is no fact at all.
 */
export function sidesFor(address: string, props: Prop[] = []): Side[] {
  const p = parts(address);
  const marker = p[0] === "props" ? p[2] : p[1];
  const prop = p[0] === "props" ? props.find((one) => one.name === p[1]) : undefined;
  const kept = prop && swapOnly(prop) ? "code" : prop && keptOn(prop, p[2] === "options" ? p[3] : p[3] === "values" ? p[4] : undefined);
  // What a slot, or a text that may be left out (0236), shows at first is Figma's to say: code shows what it is given (0171).
  const given = (one: Prop) => slotOf(one) !== undefined || textOf(inCode(one)) !== undefined || props.some((other) => inCode(other) === whether(inCode(one)));
  const sides: Side[] = marker === "figma" || (marker === "default" && prop && given(prop)) ? ["contract", "figma"] : marker === "code" ? ["contract", "code"] : ["contract", "code", "figma"];
  return !kept ? sides : sides.includes(kept) ? ["contract", kept] : [];
}

const inCode = (prop: Prop): string => prop.bindings?.code?.prop ?? prop.name;

/** The neutral prop names that appear in these facts, in order. */
export function propKeys(...sources: Iterable<string>[]): string[] {
  const keys = new Set<string>();
  for (const source of sources) {
    for (const address of source) {
      const p = parts(address);
      if (p[0] === "props" && p[2] === "type" && p[1] !== undefined) keys.add(p[1]);
    }
  }
  return [...keys];
}

/** The option names of one prop that appear in these facts, in order. */
export function optionKeys(key: string, ...sources: Iterable<string>[]): string[] {
  const options = new Set<string>();
  for (const source of sources) {
    for (const address of source) {
      const p = parts(address);
      if (p[0] === "props" && p[1] === key && p[2] === "options" && p[3] !== undefined) options.add(p[3]);
    }
  }
  return [...options];
}

export const stateLabel = (state: State, naming: Naming) => naming.stateLabels?.[state] ?? toLabel(state, naming.labelCase);

/** The default a prop gets when no side states one. Figma needs every property to have one. */
export function defaultFor(name: string, type: TypeName, options: string[], naming: Naming): Value {
  if (type === "enum") return options[0] ?? "";
  if (type === "boolean") return false;
  return name.startsWith("aria-") ? "" : toLabel(name, naming.labelCase);
}

export function contractFacts(contract: Contract, naming: Naming): Facts {
  const facts: Facts = new Map();
  for (const prop of contract.props) {
    const at = (...rest: string[]) => addr("props", prop.name, ...rest);
    const figma = prop.bindings?.figma;
    const options = optionsOf(prop);
    facts.set(at("type"), typeName(prop.type));
    if (prop.default !== undefined) facts.set(at("default"), prop.default);
    for (const option of options) facts.set(at("options", option), true);
    if (keptOn(prop) !== "figma") facts.set(at("code", "prop"), prop.bindings?.code?.prop ?? prop.name);
    if (keptOn(prop) === "code" || swapOnly(prop)) continue;
    facts.set(at("figma", "label"), figma?.property ?? toLabel(prop.name, naming.labelCase));
    // A true/false prop is a switch in Figma, or a variant with two options where it changes the look.
    if (typeName(prop.type) === "boolean") facts.set(at("figma", "kind"), figma?.kind === "VARIANT" ? "VARIANT" : "BOOLEAN");
    for (const option of options) {
      if (keptOn(prop, option) !== "code") facts.set(at("figma", "values", option), figma?.values?.[option] ?? toLabel(option, naming.labelCase));
    }
    // A switch's true and false in a kit's own words (0258): said only where the contract has them.
    if (isSwitch(prop)) for (const option of ["false", "true"]) if (figma?.values?.[option] !== undefined) facts.set(at("figma", "values", option), figma.values[option]!);
  }
  const figma = contract.bindings.figma;
  const states = STATES.filter((state) => contract.states.includes(state));
  for (const state of states) facts.set(addr("states", state), true);
  if (states.length) {
    facts.set("states/figma/label", figma?.stateProperty ?? naming.stateProperty);
    facts.set("states/figma/default", figma?.stateDefault ?? naming.stateDefault);
    for (const state of states) {
      facts.set(addr("states", "figma", "values", state), figma?.states?.[state] ?? stateLabel(state, naming));
    }
  }
  return facts;
}

/**
 * Merges fact changes into a contract. The contract is edited, never rebuilt, so anything
 * hand-written survives. Returns a new contract; the one passed in is left alone.
 */
export function applyFacts(contract: Contract, changes: Change[], naming: Naming): Contract {
  const next: Contract = JSON.parse(JSON.stringify(contract));
  const removed = new Set<string>();
  const retyped = new Set<string>();
  const wasEnum = new Set(contract.props.filter((prop) => typeName(prop.type) === "enum").map((prop) => prop.name));
  for (const { address, value } of changes) {
    const p = parts(address);
    if (p[0] === "props" && p[2] === "type" && value === undefined) removed.add(p[1]!);
  }
  const ensure = (name: string): Prop => {
    let prop = next.props.find((candidate) => candidate.name === name);
    if (!prop) {
      prop = { name, type: "text", ...(name.startsWith("aria-") ? { visual: false } : {}) };
      next.props.push(prop);
    }
    return prop;
  };
  const text = (value: Value | undefined) => (typeof value === "string" ? value : undefined);
  const put = (bag: Record<string, unknown>, key: string, value: unknown, unless?: unknown) => {
    if (value === undefined || value === unless) delete bag[key];
    else bag[key] = value;
  };

  for (const { address, value } of changes) {
    const [root, name = "", facet, sub, leaf] = parts(address);
    if (root === "states") {
      const figma = (next.bindings.figma ??= {});
      if (name !== "figma") {
        const state = name as State;
        next.states = next.states.filter((s) => s !== state);
        if (value === true) next.states.push(state);
      } else if (facet === "label") put(figma, "stateProperty", text(value), naming.stateProperty);
      else if (facet === "default") put(figma, "stateDefault", text(value), naming.stateDefault);
      else if (facet === "values" && sub) put((figma.states ??= {}), sub, text(value), stateLabel(sub as State, naming));
      continue;
    }
    if (root !== "props" || removed.has(name)) continue;
    const prop = ensure(name);
    const bindings = (prop.bindings ??= {});
    if (facet === "type") {
      if (value !== typeName(prop.type)) {
        prop.type = value === "enum" ? { enum: [] } : (value as "boolean" | "text");
        retyped.add(name);
      }
    } else if (facet === "default") put(prop as unknown as Record<string, unknown>, "default", value);
    else if (facet === "options" && sub !== undefined) {
      prop.type = { enum: [...optionsOf(prop).filter((option) => option !== sub), ...(value === true ? [sub] : [])] };
    } else if (facet === "code") put((bindings.code ??= {}), "prop", text(value));
    else if (facet === "figma" && sub === "label") put((bindings.figma ??= {}), "property", text(value));
    else if (facet === "figma" && sub === "kind") put((bindings.figma ??= {}), "kind", text(value));
    else if (facet === "figma" && sub === "values" && leaf !== undefined) {
      put(((bindings.figma ??= {}).values ??= {}), leaf, text(value), toLabel(leaf, naming.labelCase));
    }
  }

  next.props = next.props.filter((prop) => !removed.has(prop.name));
  for (const prop of next.props) {
    const type = typeName(prop.type);
    const options = optionsOf(prop);
    const bindings = (prop.bindings ??= {});
    // A prop kept on one side (0054) gets no name on the other.
    const figma = keptOn(prop) === "code" || swapOnly(prop) ? {} : (bindings.figma ??= {});
    // A true/false prop is drawn as a variant where someone declared that for it. What an enum carried is not that: a prop that was an
    // enum and becomes true/false is drawn as a true/false property, unless these changes say otherwise.
    const declared = !wasEnum.has(prop.name) || changes.some((change) => change.address === addr("props", prop.name, "figma", "kind") && change.value === "VARIANT");
    figma.kind = type === "boolean" && figma.kind === "VARIANT" && declared ? "VARIANT" : kindFor(type);
    figma.property ??= toLabel(prop.name, naming.labelCase);
    if (figma.values) {
      for (const key of Object.keys(figma.values)) if (!options.includes(key)) delete figma.values[key];
      if (!Object.keys(figma.values).length) delete figma.values;
    }
    if (keptOn(prop) !== "figma") (bindings.code ??= {}).prop ??= nameInCode(prop.name);
    // After a change of type the old default stays only if it still fits.
    const fits = type === "enum" ? options.includes(String(prop.default)) : typeof prop.default === (type === "boolean" ? "boolean" : "string");
    if (retyped.has(prop.name) && !fits) delete prop.default;
    prop.default ??= defaultFor(prop.name, type, options, naming);
  }
  next.states = STATES.filter((state) => next.states.includes(state));
  const figma = next.bindings.figma;
  if (figma?.states && !Object.keys(figma.states).length) delete figma.states;
  if (figma && !Object.keys(figma).length) delete next.bindings.figma;
  return next;
}
