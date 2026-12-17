// The Figma side: a component set read into facts, and fact changes turned into operations.
import type { Base } from "./base";
import { STATES, kindFor } from "./contract";
import type { Names, Naming, TypeName, Value } from "./contract";
import { addr, defaultFor, optionKeys, propKeys, stateLabel } from "./facts";
import type { Facts, Reading } from "./facts";
import { REST } from "./look";
import type { LookOp, RawLayer } from "./look";
import { capital, nameInContract, toLabel, toPropName, toValueName, words } from "./naming";

export type FigmaPropKind = "VARIANT" | "BOOLEAN" | "TEXT" | "INSTANCE_SWAP" | "SLOT";
type PlainKind = "BOOLEAN" | "TEXT";

export interface FigmaProperty {
  name: string;
  /** The part after "#" in Figma's own key. Variant properties have none. */
  id?: string;
  kind: FigmaPropKind;
  default: Value;
  options?: string[];
}
export interface FigmaVariant {
  nodeId: string;
  values: Record<string, string>;
  /** The tool made it and has not drawn it yet, so how it looks says nothing. */
  pending?: boolean;
  /** The variant's own layer with everything under it. */
  layer?: RawLayer;
}
/** What the plugin reports for one component set (or one single component). */
export interface FigmaSet {
  nodeId: string;
  name: string;
  type: "COMPONENT_SET" | "COMPONENT";
  properties: FigmaProperty[];
  variants: FigmaVariant[];
  defaultNodeId?: string;
  /** The names the set was last written under, as the plugin noted them on it. Left out: nothing the tool knows of was written to it. */
  names?: Names;
}

/** The only things the plugin can be asked to do. Data, never script. All names are Figma's own. */
export type Op =
  | {
      op: "create";
      name: string;
      axes: { property: string; options: string[]; default: string }[];
      props: { name: string; kind: PlainKind; default: Value }[];
    }
  | { op: "renameProperty"; from: string; to: string; kind: FigmaPropKind; id?: string }
  | { op: "renameOption"; property: string; from: string; to: string }
  | { op: "removeAxis"; property: string; keep: string }
  | { op: "removeOption"; property: string; option: string }
  | { op: "removeProperty"; name: string; kind: PlainKind; id?: string }
  | { op: "addAxis"; property: string; options: string[]; default: string }
  | { op: "addOption"; property: string; option: string; cloneFrom: string }
  | { op: "addProperty"; name: string; kind: PlainKind; default: Value }
  | { op: "setDefault"; name: string; kind: PlainKind; default: Value }
  | { op: "defaultVariant"; values: Record<string, string> }
  /** Deletes a set this plugin made, and only if it carries this mark. Sync never plans it; the loop script cleans up with it. */
  | { op: "remove"; marker: string }
  | LookOp;

/** Contract names to the names Figma has right now. */
export interface FigmaNames {
  axes: Map<string, { label: string; options: Map<string, string> }>;
  props: Map<string, { label: string; id?: string; kind: PlainKind }>;
}
export interface FigmaReading extends Reading {
  names: FigmaNames;
  notCarried: string[];
}

/** States are drawn in Figma as one variant property. Inside the tool it has this name. */
export const STATE_AXIS = "@state";

interface Expected {
  key: string;
  axis: boolean;
  /** A true/false prop. Figma has it as a true/false property, or as a variant property with the options true and false. */
  flag?: boolean;
  label: string;
  baseLabel?: string;
  options: { key: string; label: string; baseLabel?: string }[];
}

export const own = <T>(bag: Record<string, T> | undefined, key: string): T | undefined =>
  bag !== undefined && Object.prototype.hasOwnProperty.call(bag, key) ? bag[key] : undefined;

/** The two options of a true/false prop that is drawn as a variant property. */
const SWITCH = ["false", "true"];
/** The option of a switch a label says, whatever its case (0199). Undefined: neither. */
export const switchOf = (label: unknown): string | undefined => (typeof label === "string" ? SWITCH.find((option) => option === label.toLowerCase()) : undefined);

/** What an option of a state property says (0198): the label of a state, and the other options that are part of it ("disable checked"). `known`: the states' labels, the resting one first. */
export function stateParts(option: string, known: string[], others: string[]): { state: string; on?: string } {
  if (known.includes(option)) return { state: option };
  const said = (list: string[]) => [...list].sort().join(" ");
  for (const state of known.slice(1)) for (const on of others) if (on !== option && said(words(option)) === said([...words(state), ...words(on)])) return { state, on };
  return { state: known[0]!, on: option };
}
/**
 * Whether a property with the state property's name holds states: the contract or the last agreed copy has it as that, or an option is the resting one or a
 * state. Else ("open" and "closed", or the numbered frames of a spinner) it is an option prop as any other (0198).
 */
const isStates = (property: FigmaProperty, contract: Facts, base: Base | null, naming: Naming): boolean =>
  contract.has("states/figma/label") || base?.facts["states/figma/label"] !== undefined || [naming.stateDefault, ...STATES.map((state) => stateLabel(state, naming))].some((label) => property.options?.includes(label));
/**
 * A set whose state property has options that are no state ("selected", "checked"), as one that has a switch for each (0198): "state=selected" with the
 * options of a true/false prop. The variants are the ones that are there. A set with none such is handed back as it is.
 */
export function withStates(set: FigmaSet, contract: Facts, base: Base | null, naming: Naming): FigmaSet {
  const label = (address: string, plain: string) => [contract.get(address), base?.facts[address], plain].filter((one): one is string => typeof one === "string");
  const at = label("states/figma/label", naming.stateProperty);
  const property = set.properties.find((one) => one.kind === "VARIANT" && at.includes(one.name));
  if (!property?.options) return set;
  if (!isStates(property, contract, base, naming)) return set;
  const rest = label("states/figma/default", naming.stateDefault).find((one) => property.options!.includes(one)) ?? String(property.default ?? "");
  // A state a designer gave another name is told by its variants, which the last agreed copy knows.
  const was = (option: string) => set.variants.some((one) => one.values[property.name] === option && ((had) => had?.[STATE_AXIS] !== undefined && !Object.entries(had).some(([key, value]) => value === "true" && String(contract.get(addr("props", key, "figma", "label"))).includes("=")))(own(base?.figma.variants, one.nodeId)));
  const known = [rest, ...property.options.filter((option) => option !== rest && (STATES.some((state) => label(addr("states", "figma", "values", state), stateLabel(state, naming)).includes(option)) || was(option)))];
  const free = property.options.filter((option) => !known.includes(option));
  const ons = free.filter((option) => stateParts(option, known, free).on === option);
  if (!ons.length) return set;
  const [no, yes] = SWITCH.map((option) => toLabel(option, naming.labelCase)) as [string, string];
  const name = (on: string) => `${property.name}=${on}`;
  return {
    ...set,
    properties: [...set.properties.map((one) => (one === property ? { ...one, options: known, default: rest } : one)), ...ons.map((on): FigmaProperty => ({ name: name(on), kind: "VARIANT", options: [no, yes], default: no }))],
    variants: set.variants.map((one) => ((said) => ({ ...one, values: { ...one.values, [property.name]: said.state, ...Object.fromEntries(ons.map((on) => [name(on), said.on === on ? yes : no])) } }))(stateParts(one.values[property.name] ?? rest, known, free))),
  };
}

/** True when the pairs map each left value to exactly one right value, and back. */
function oneToOne(pairs: [string, string][]): boolean {
  const forward = new Map<string, string>();
  const back = new Map<string, string>();
  for (const [a, b] of pairs) {
    if ((forward.get(a) ?? b) !== b || (back.get(b) ?? a) !== a) return false;
    forward.set(a, b);
    back.set(b, a);
  }
  return true;
}

/** Every prop the contract or the last agreed copy knows, with the labels to look for. */
function expected(contract: Facts, base: Base | null, naming: Naming): Expected[] {
  const old: Facts = new Map(Object.entries(base?.facts ?? {}));
  const text = (address: string, facts: Facts) => {
    const value = facts.get(address);
    return typeof value === "string" ? value : undefined;
  };
  const label = (address: string, fallback: string) => ({
    label: text(address, contract) ?? text(address, old) ?? fallback,
    baseLabel: text(address, old),
  });
  const list: Expected[] = propKeys(contract.keys(), old.keys()).map((key) => {
    const at = (...rest: string[]) => addr("props", key, ...rest);
    const type = contract.get(at("type")) ?? old.get(at("type"));
    return {
      key,
      axis: type === "enum",
      flag: type === "boolean",
      ...label(at("figma", "label"), toLabel(key, naming.labelCase)),
      options: (type === "boolean" ? SWITCH : optionKeys(key, contract.keys(), old.keys())).map((option) => ({
        key: option,
        ...label(at("figma", "values", option), toLabel(option, naming.labelCase)),
      })),
    };
  });
  list.push({
    key: STATE_AXIS,
    axis: true,
    ...label("states/figma/label", naming.stateProperty),
    options: [
      { key: REST, ...label("states/figma/default", naming.stateDefault) },
      ...STATES.map((state) => ({ key: state as string, ...label(addr("states", "figma", "values", state), stateLabel(state, naming)) })),
    ],
  });
  return list;
}

/**
 * Reads a component set into facts under the contract's names. A property or option is
 * found by its label in the contract, then by its last agreed label, then by identity:
 * the same property id, or the same variant nodes under a new name. That last step is
 * how a rename in Figma is told apart from a delete and an add.
 */
export function readFigma(set: FigmaSet, contract: Facts, base: Base | null, naming: Naming, disabledProp?: string): FigmaReading {
  const facts: Facts = new Map();
  const notCarried: string[] = [];
  const names: FigmaNames = { axes: new Map(), props: new Map() };
  const known = base?.figma.variants ?? {};
  const was = (variant: FigmaVariant, key: string) => own(own(known, variant.nodeId), key);
  const want = expected(contract, base, naming);
  const free = new Set(set.properties);
  const isAxis = (p: FigmaProperty) => p.kind === "VARIANT";
  const isPlain = (p: FigmaProperty) => p.kind === "BOOLEAN" || p.kind === "TEXT";
  const named = (label: string | undefined, e: Expected) =>
    [...free].find((p) => p.name === label && (e.key !== STATE_AXIS || isStates(p, contract, base, naming)) && (e.flag ? isAxis(p) || p.kind === "BOOLEAN" : e.axis ? isAxis(p) : isPlain(p)));
  const byIdentity = (e: Expected) => {
    const plain = e.axis ? undefined : [...free].find((p) => isPlain(p) && p.id !== undefined && p.id === own(base?.figma.props, e.key));
    // A true/false prop drawn as a variant property has no id. Like any variant property, it is known by its variants.
    if (plain || (!e.axis && !e.flag)) return plain;
    const nodes = set.variants.filter((v) => was(v, e.key) !== undefined);
    // One old option left out of several proves nothing: a new property has one value on all of those variants too.
    // How many options it had counts for a switch too: its two options have no labels of their own to count, so its variants are asked.
    const kept = new Set(nodes.map((v) => was(v, e.key))).size;
    const had = e.flag ? new Set(Object.values(known).flatMap((variant) => own(variant, e.key) ?? [])).size : e.options.filter((option) => option.baseLabel !== undefined).length;
    if (kept < 2 && kept < had) return undefined;
    const hits = [...free].filter(
      (p) => isAxis(p) && nodes.length > 0 && oneToOne(nodes.map((v) => [was(v, e.key)!, v.values[p.name] ?? ""])),
    );
    return hits.length === 1 ? hits[0] : undefined;
  };

  const found = new Map<string, FigmaProperty>();
  const passes = [(e: Expected) => named(e.label, e), (e: Expected) => named(e.baseLabel, e), byIdentity];
  for (const pass of passes) {
    for (const e of want) {
      const hit = found.has(e.key) ? undefined : pass(e);
      if (!hit) continue;
      found.set(e.key, hit);
      free.delete(hit);
    }
  }

  const mapOptions = (e: Expected, property: FigmaProperty): Map<string, string> => {
    const labels = new Set(property.options ?? []);
    const map = new Map<string, string>();
    const give = (key: string, label: string | undefined) => {
      if (label === undefined || !labels.has(label) || map.has(key)) return;
      map.set(key, label);
      labels.delete(label);
    };
    for (const option of e.options) give(option.key, option.label);
    for (const option of e.options) give(option.key, option.baseLabel);
    if (e.flag) for (const label of [...labels]) if (switchOf(label) !== undefined) give(switchOf(label)!, label);
    const nodes = set.variants.filter((v) => was(v, e.key) !== undefined);
    for (const option of e.options) {
      const now = new Set(nodes.filter((v) => was(v, e.key) === option.key).map((v) => v.values[property.name]));
      const label = now.size === 1 ? [...now][0] : undefined;
      const exact = nodes.every((v) => (v.values[property.name] === label) === (was(v, e.key) === option.key));
      if (label !== undefined && exact) give(option.key, label);
    }
    for (const label of property.options ?? []) {
      if (!labels.has(label)) continue;
      if (e.key !== STATE_AXIS) {
        const key = toValueName(label, naming.labelCase);
        if (map.has(key)) notCarried.push(`option "${label}" of ${property.name}: its code name "${key}" is already used`);
        else give(key, label);
      } else if (!map.has(REST) && label === property.default) give(REST, label);
      else notCarried.push(`state "${label}": not one of ${STATES.join(", ")}`);
    }
    return map;
  };

  // Properties the contract does not know yet get a code-style name from their label.
  const used = new Set(want.map((e) => e.key));
  const fresh: Expected[] = [];
  // A property made from an option of the state property (0198) has that option's name.
  const nameOf = (property: FigmaProperty) => nameInContract(toPropName(property.name.slice(property.name.indexOf("=") + 1), naming.labelCase));
  const plainly = [...free].filter((property) => isAxis(property) || isPlain(property));
  for (const property of free) {
    if (!isAxis(property) && !isPlain(property)) {
      const what = property.kind === "SLOT" ? "a slot" : "an instance-swap";
      notCarried.push(`${property.name}: ${what} property`);
      continue;
    }
    // A kit names a text and the switch that shows it alike: the switch is "showSubtitle" (0197). Beside a switch that has the name already, the text gives way.
    const alike = (what: boolean) => plainly.some((one) => one !== property && (one.kind === "BOOLEAN") === what && nameOf(one) === nameOf(property));
    const key = ((plain) => (property.kind === "BOOLEAN" && (alike(false) || contract.get(addr("props", plain, "type")) === "text") ? `show${capital(plain)}` : property.kind === "TEXT" && contract.get(addr("props", plain, "type")) === "boolean" ? `${plain}Text` : plain))(nameOf(property));
    if (key === disabledProp) {
      notCarried.push(`${property.name}: in code "${key}" is the disabled state; in Figma, draw it as an option of "${found.get(STATE_AXIS)?.name ?? naming.stateProperty}"`);
      continue;
    }
    if (used.has(key)) {
      notCarried.push(`${property.name}: its code name "${key}" is already used by another prop`);
      continue;
    }
    used.add(key);
    found.set(key, property);
    // A variant property whose options are exactly true and false is a true/false prop, not an enum.
    const flag = isAxis(property) && property.options?.length === 2 && SWITCH.every((option) => property.options!.some((label) => switchOf(label) === option));
    fresh.push({ key, axis: isAxis(property) && !flag, flag, label: property.name, options: flag ? SWITCH.map((option) => ({ key: option, label: toLabel(option, naming.labelCase) })) : [] });
  }

  for (const e of [...want, ...fresh]) {
    const property = found.get(e.key);
    if (!property) continue;
    const at = (...rest: string[]) => addr("props", e.key, ...rest);
    if (!isAxis(property)) {
      names.props.set(e.key, { label: property.name, id: property.id, kind: property.kind as PlainKind });
      facts.set(at("type"), property.kind === "BOOLEAN" ? "boolean" : "text");
      facts.set(at("default"), property.default);
      facts.set(at("figma", "label"), property.name);
      if (property.kind === "BOOLEAN") facts.set(at("figma", "kind"), "BOOLEAN");
      continue;
    }
    const options = mapOptions(e, property);
    names.axes.set(e.key, { label: property.name, options });
    if (e.key === STATE_AXIS) continue;
    // A variant property with neither option of a switch is not one, whatever the contract expects under its name: an enum that became a
    // true/false prop elsewhere still is the enum in Figma, and is read as that.
    if (e.flag && (options.has("true") || options.has("false"))) {
      facts.set(at("type"), "boolean");
      facts.set(at("default"), property.default === options.get("true"));
      facts.set(at("figma", "label"), property.name);
      facts.set(at("figma", "kind"), "VARIANT");
      for (const [option, label] of options) if (switchOf(label) === undefined) facts.set(at("figma", "values", option), label);
      continue;
    }
    const back = new Map([...options].map(([option, label]) => [label, option]));
    const mine = (property.options ?? []).filter((label) => back.has(label));
    const preset = back.get(String(property.default));
    facts.set(at("type"), "enum");
    if (preset !== undefined) facts.set(at("default"), preset);
    for (const label of mine) facts.set(at("options", back.get(label)!), true);
    facts.set(at("figma", "label"), property.name);
    for (const label of mine) facts.set(at("figma", "values", back.get(label)!), label);
  }

  const stateAxis = names.axes.get(STATE_AXIS);
  const states = STATES.filter((state) => stateAxis?.options.has(state));
  const rest = stateAxis?.options.get(REST);
  const top = found.get(STATE_AXIS)?.default;
  // The contract has no place for the state the default variant is drawn in.
  if (stateAxis && rest !== undefined && top !== rest) {
    notCarried.push(`default variant: its ${stateAxis.label} is "${top}", not the resting "${rest}"; it is left as it is`);
  }
  for (const state of states) facts.set(addr("states", state), true);
  if (stateAxis && states.length) {
    facts.set("states/figma/label", stateAxis.label);
    if (rest !== undefined) facts.set("states/figma/default", rest);
    for (const state of states) facts.set(addr("states", "figma", "values", state), stateAxis.options.get(state)!);
  }
  return { facts, cant: new Map(), names, notCarried };
}

interface WantAxis {
  key: string;
  label: string;
  /** A true/false prop drawn as a variant property. Its two options are never added to or taken away once it is there. */
  flag?: boolean;
  preset: string;
  /** False when the facts name no default among the options, and for states. Figma's own default is then left alone. */
  stated: boolean;
  options: { key: string; label: string }[];
}
interface WantProp {
  key: string;
  kind: PlainKind;
  label: string;
  preset: Value;
}

/** The Figma properties these facts describe, with a label for everything. */
function wanted(want: Facts, naming: Naming): { axes: WantAxis[]; props: WantProp[] } {
  const text = (address: string) => {
    const value = want.get(address);
    return typeof value === "string" ? value : undefined;
  };
  const axes: WantAxis[] = [];
  const props: WantProp[] = [];
  for (const key of propKeys(want.keys())) {
    const at = (...rest: string[]) => addr("props", key, ...rest);
    const type = want.get(at("type")) as TypeName;
    const label = text(at("figma", "label")) ?? toLabel(key, naming.labelCase);
    if (type === "boolean" && want.get(at("figma", "kind")) === "VARIANT") {
      const options = SWITCH.map((option) => ({ key: option, label: text(at("figma", "values", option)) ?? toLabel(option, naming.labelCase) }));
      axes.push({ key, label, flag: true, stated: true, preset: String(want.get(at("default")) === true), options });
      continue;
    }
    if (type !== "enum") {
      const preset = want.get(at("default")) ?? defaultFor(key, type, [], naming);
      props.push({ key, kind: kindFor(type) as PlainKind, label, preset });
      continue;
    }
    const keys = optionKeys(key, want.keys());
    const preset = text(at("default"));
    const stated = preset !== undefined && keys.includes(preset);
    axes.push({
      key,
      label,
      stated,
      preset: stated ? preset! : (keys[0] ?? ""),
      options: keys.map((option) => ({ key: option, label: text(at("figma", "values", option)) ?? toLabel(option, naming.labelCase) })),
    });
  }
  const states = STATES.filter((state) => want.get(addr("states", state)) === true);
  if (states.length) {
    axes.push({
      key: STATE_AXIS,
      label: text("states/figma/label") ?? naming.stateProperty,
      // A new state property rests in its resting state. After that, the state of the default variant is the designer's.
      stated: false,
      preset: REST,
      options: [
        { key: REST, label: text("states/figma/default") ?? naming.stateDefault },
        ...states.map((state) => ({ key: state as string, label: text(addr("states", "figma", "values", state)) ?? stateLabel(state, naming) })),
      ],
    });
  }
  return { axes, props };
}

const kindWord = (kind: string) => (kind === "BOOLEAN" ? "a true/false" : kind === "TEXT" ? "a text" : "a variant");

/**
 * Plans the smallest list of operations that takes a set from what it is to what the
 * facts in `want` describe. Existing layers are edited in place; nothing is rebuilt.
 * What cannot be done yet comes back as a named problem, and then nothing is planned.
 */
export function planFigma(
  set: FigmaSet | null,
  names: FigmaNames | null,
  want: Facts,
  naming: Naming,
  name: string,
): { ops: Op[]; problems: string[] } {
  const ops: Op[] = [];
  const problems: string[] = [];
  const { axes, props } = wanted(want, naming);
  const labelOf = (axis: WantAxis, key: string) => axis.options.find((option) => option.key === key)?.label ?? "";
  for (const axis of axes) if (!axis.options.length) problems.push(`"${axis.label}" has no options`);
  if (problems.length) return { ops, problems };

  if (!set) {
    if (axes.length || props.length) {
      ops.push({
        op: "create",
        name,
        axes: axes.map((a) => ({ property: a.label.slice(a.label.indexOf("=") + 1), options: a.options.map((o) => o.label), default: labelOf(a, a.preset) })),
        props: props.map((p) => ({ name: p.label, kind: p.kind, default: p.preset })),
      });
    }
    return { ops, problems };
  }

  const have: FigmaNames = names ?? { axes: new Map(), props: new Map() };
  const current = (label: string, kind: FigmaPropKind) => set.properties.find((p) => p.name === label && p.kind === kind)?.default;
  const mismatch = (label: string, inFigma: string, inContract: string) =>
    problems.push(`"${label}" is ${kindWord(inFigma)} property in Figma but ${kindWord(inContract)} property in the contract; change it by hand in Figma`);
  // A true/false prop can change between a true/false property and a variant property with two options. Any other pair cannot be followed.
  const turns = (key: string) => [...have.axes.get(key)!.options.keys()].every((option) => SWITCH.includes(option));
  for (const a of axes) {
    const plainProp = have.props.get(a.key);
    if (plainProp && !(a.flag && plainProp.kind === "BOOLEAN")) mismatch(plainProp.label, plainProp.kind, "VARIANT");
    // A true/false prop drawn as a variant, where Figma still has a variant property with neither option of a switch under its name
    // (the same test the reading makes): nothing here turns one into the other.
    if (a.flag && have.axes.has(a.key) && !SWITCH.some((option) => have.axes.get(a.key)!.options.has(option))) problems.push(`"${have.axes.get(a.key)!.label}" is a variant property with options of its own in Figma, and a true/false prop in the contract; replace it by hand in Figma`);
  }
  for (const p of props) {
    const axis = have.axes.get(p.key);
    const plainProp = have.props.get(p.key);
    if (axis && !(p.kind === "BOOLEAN" && turns(p.key))) mismatch(axis.label, "VARIANT", p.kind);
    else if (plainProp && plainProp.kind !== p.kind) mismatch(plainProp.label, plainProp.kind, p.kind);
  }
  if (set.type === "COMPONENT" && axes.length) {
    problems.push(`"${set.name}" is a single component; make it a component set in Figma before adding a variant property`);
  }
  // A state property left with only its resting option says the same as no states. Nobody
  // decided to remove it, so it is not removed; a new state is added to it as an option.
  const idle = (key: string, h: { options: Map<string, string> }) => key === STATE_AXIS && [...h.options.keys()].every((option) => option === REST);
  const leaving = [...have.axes].filter(([key, h]) => !axes.some((axis) => axis.key === key) && !idle(key, h));
  if (leaving.length && leaving.length === have.axes.size && !axes.length) {
    problems.push(`removing the last variant property of "${set.name}" is not supported yet; do it by hand in Figma`);
  }
  if (problems.length) return { ops, problems };

  // Renames first, so every later operation can use the new names.
  for (const a of axes) {
    const h = have.axes.get(a.key);
    if (!h) continue;
    if (h.label !== a.label) ops.push({ op: "renameProperty", from: h.label, to: a.label, kind: "VARIANT" });
    for (const option of a.options) {
      const label = h.options.get(option.key);
      if (label !== undefined && label !== option.label && !(a.flag && switchOf(label) === option.key)) ops.push({ op: "renameOption", property: a.label, from: label, to: option.label });
    }
  }
  for (const p of props) {
    const h = have.props.get(p.key);
    if (h && h.label !== p.label) ops.push({ op: "renameProperty", from: h.label, to: p.label, kind: p.kind, id: h.id });
  }

  // Additions. A new option is cloned from the option before it, so it starts as a copy.
  for (const a of axes) {
    const h = have.axes.get(a.key);
    if (!h) {
      // The true/false property it replaces goes first, so the two never stand side by side under one name.
      const was = have.props.get(a.key);
      if (was) ops.push({ op: "removeProperty", name: was.label, kind: was.kind, id: was.id });
      ops.push({ op: "addAxis", property: a.label, options: a.options.map((o) => o.label), default: labelOf(a, a.preset) });
      continue;
    }
    if (a.flag) continue;
    a.options.forEach((option, index) => {
      if (h.options.has(option.key)) return;
      const source = index > 0 ? a.options[index - 1] : a.options.find((o) => h.options.has(o.key));
      ops.push({ op: "addOption", property: a.label, option: option.label, cloneFrom: source?.label ?? String(current(h.label, "VARIANT") ?? "") });
    });
  }
  for (const p of props) {
    const h = have.props.get(p.key);
    if (!h) ops.push({ op: "addProperty", name: p.label, kind: p.kind, default: p.preset });
    else if (current(h.label, h.kind) !== p.preset) ops.push({ op: "setDefault", name: p.label, kind: p.kind, default: p.preset });
  }

  // Removals come after additions, so a property never loses its last option, and a set never its last property.
  for (const [key, h] of have.axes) {
    const a = axes.find((axis) => axis.key === key);
    if (!a) {
      if (leaving.some(([gone]) => gone === key)) ops.push({ op: "removeAxis", property: h.label, keep: String(current(h.label, "VARIANT") ?? "") });
      continue;
    }
    for (const [option, label] of a.flag ? [] : h.options) {
      if (!a.options.some((o) => o.key === option)) ops.push({ op: "removeOption", property: a.label, option: label });
    }
  }
  for (const [key, h] of have.props) {
    if (!props.some((p) => p.key === key) && !axes.some((a) => a.key === key)) ops.push({ op: "removeProperty", name: h.label, kind: h.kind, id: h.id });
  }

  // An option of the state property is its designer's (0198): nothing here makes one, renames one or takes one away.
  const theirs = (op: Op) => ("property" in op ? op.property : "from" in op ? op.from : "").includes("=") || ("to" in op && String(op.to).includes("="));
  for (const op of ops.filter(theirs)) problems.push(`${JSON.stringify("property" in op ? op.property : "from" in op ? op.from : "").replace("=", '" has the option "')} for a true/false prop. That is changed by hand in Figma`);
  if (problems.length) return { ops: [], problems };

  // The default of a variant property is whichever variant sits top left.
  const now = (a: WantAxis) => current(have.axes.get(a.key)?.label ?? "", "VARIANT");
  const moved = axes.some((a) => a.stated && have.axes.has(a.key) && have.axes.get(a.key)!.options.get(a.preset) !== now(a));
  const preset = (a: WantAxis) => {
    const h = have.axes.get(a.key);
    if (a.stated || !h) return labelOf(a, a.preset);
    // The option the default variant has now, under the name it has by then; the preset once that option is gone.
    const label = String(now(a) ?? "");
    const key = [...h.options].find(([, value]) => value === label)?.[0];
    return key === undefined ? label : labelOf(a, a.options.some((option) => option.key === key) ? key : a.preset);
  };
  if (moved) {
    const values = Object.fromEntries(axes.map((a) => [a.label, preset(a)]));
    // A variant property the facts do not describe keeps the value the default variant has now.
    const told = new Set([...have.axes].filter(([key, h]) => !idle(key, h) || axes.some((a) => a.key === key)).map(([, h]) => h.label));
    for (const p of set.properties) if (p.kind === "VARIANT" && !told.has(p.name)) values[p.name] = String(p.default ?? "");
    ops.push({ op: "defaultVariant", values });
  }
  return { ops, problems };
}
