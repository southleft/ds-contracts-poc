// A component inside another (0167): what a part that names another contract carries, told from what its component is given in code and from its instance in Figma.
import type { CodeComponent } from "./code";
import { keptOn, optionsOf, rulesOf, slotOf, swapOnly, typeName } from "./contract";
import type { Contract, Naming, Prop } from "./contract";
import { contractFacts, defaultFor } from "./facts";
import { addr } from "./address";
import { stateParts, switchOf } from "./figma";
import { MARKER, REST, STATE, partsOf } from "./look";
import type { Cell, FlatPart, InstanceOf, Made, Part } from "./look";
import { textOf, toLabel, whether } from "./naming";
import { valueAt } from "./rules";

/** The other contracts of the folder, by their ids, and how the system names things. */
export interface Others {
  contracts: Map<string, Contract>;
  naming: Naming;
  disabledProp: string;
}
type Said = { value: string } | { cant: string };

const FIELD = "prop:";
const fieldOf = (prop: Prop): string => FIELD + prop.name;
const codeName = (prop: Prop): string => prop.bindings?.code?.prop ?? prop.name;
/** The props of the other contract that an instance is told apart by: its options and true/false props, but for what is kept in code (0054). */
const told = (other: Contract): Prop[] => other.props.filter((prop) => prop.type !== "text" && prop.name !== "state" && keptOn(prop) !== "code");
const texts = (other: Contract): Prop[] => other.props.filter((prop) => prop.type === "text" && keptOn(prop) !== "code");

/** The label of the instance swap of a slot (0168). */
export const swapLabel = (prop: Prop, naming: Naming): string => prop.bindings?.figma?.swap ?? toLabel(`${prop.name}${prop.bindings?.figma?.open ? "Slot" : "Swap"}`, naming.labelCase);

/** The words the contract has for a text prop, or the ones the tool gives it. */
export const wordsFor = (contract: Contract, name: string, naming: Naming): string =>
  String(contract.props.find((prop) => prop.name === name)?.default ?? defaultFor(name, "text", [], naming) ?? "");

/** The fields a part for this component has of its own. Null: no side has said the value yet. */
const unsaid = (other: Contract) => Object.fromEntries([...told(other).map(fieldOf), ...(inkedIn(other).length ? ["color"] : [])].map((field) => [field, null])) as unknown as Record<string, string>;

/** The contract a part names, or why nothing is known of it. */
export function namedBy(part: Part, others: Others | undefined): Contract | string {
  return others?.contracts.get(part.component!) ?? `no contract in the folder has the id "${part.component}"`;
}

/** What a slot of a component in this one is given (0201), as the contract says it: nothing, what it is shown with, or another contract's component. */
const heldBy = (prop: Prop, id: string | undefined): string => (id === undefined ? "false" : id === slotOf(prop) ? "true" : id);

/** The props a component is given elements in that are no slot of it with one component of another contract in it (0201): its instance has nothing for them. */
export const unnamed = (made: Made, others: Others | undefined): string[] => (made.holds ?? []).filter((name) => made.fills?.[name] === undefined || !others?.contracts.get(made.id)?.props.some((prop) => slotOf(prop) && codeName(prop) === name));

/** One field of a component part in code: the option its component was given there, or the state it is in. */
export function givenIn(made: Made | undefined, field: string, part: Part, others: Others | undefined): Said {
  const other = namedBy(part, others);
  if (typeof other === "string") return { cant: other };
  if (!made || made.id !== part.component) return { cant: `the element found in code is not made by ${other.name}` };
  if (field === STATE) return { value: made.props[others!.disabledProp] === true && other.states.includes("disabled") ? "disabled" : made.focus && other.states.includes("focus-visible") ? "focus-visible" : REST };
  const prop = told(other).find((one) => fieldOf(one) === field);
  if (!prop) return { cant: `${other.name} has no prop "${field.slice(FIELD.length)}" that Figma shows` };
  const [given, asked] = [made.props[codeName(prop)], textOf(codeName(prop))];
  // Whether it is given a text (0236): words, or an element that shows some.
  if (asked !== undefined) return { value: String(Boolean(made.props[asked]) || made.holds?.includes(asked) === true) };
  if (slotOf(prop)) {
    const id = made.fills?.[codeName(prop)];
    return id === undefined && (given !== undefined || made.holds?.includes(codeName(prop))) && given !== false ? { cant: `${other.name} is given something for ${prop.name} that no contract in the folder is for` } : { value: heldBy(prop, id) };
  }
  if (typeName(prop.type) === "boolean") return { value: String(given === undefined ? prop.default === true : Boolean(given)) };
  const option = given === undefined ? prop.default : String(given);
  if (option === undefined) return { cant: `${other.name} is given no ${prop.name}, and its contract has no default for it` };
  return optionsOf(prop).includes(String(option)) ? { value: String(option) } : { cant: `${other.name} is given ${prop.name} "${option}", which its contract has no option for` };
}

/**
 * A component part for an element that another contract's component made: every option it can be given, with no value yet (the sides give them),
 * and its words: this component's text prop, or the words themselves. Undefined where what it holds is more than words: that has no instance.
 * `props`: the sample text of each text prop of this component, to its name.
 */
export function partFor(made: Made | undefined, props: Map<string, string>, others: Others | undefined): Pick<Part, "component" | "texts" | "styles"> | undefined {
  const other = made && !unnamed(made, others).length ? others?.contracts.get(made.id) : undefined;
  if (!made || !other) return undefined;
  const said = texts(other).flatMap((prop): [string, { prop: string } | string][] => {
    const given = made.props[codeName(prop)];
    const words = given === undefined || typeof given === "boolean" ? "" : String(given).trim();
    // Words of its own that the component is not given stay as its set has them.
    if (given === undefined && (other.props.some((one) => codeName(one) === whether(codeName(prop))) || (typeof prop.default === "string" && prop.default !== defaultFor(prop.name, "text", [], others!.naming)))) return [];
    return props.has(words) ? [[prop.name, { prop: props.get(words)! }]] : words.includes(MARKER) ? [] : [[prop.name, words]];
  });
  return { component: made.id, ...(said.length ? { texts: Object.fromEntries(said) } : {}), styles: unsaid(other) };
}

/** What the other contract says of one of its parts, as it stands in this part, in one combination. Undefined where it says nothing. */
export function ownValue(part: Part, name: string, field: string, values: (field: string) => string | undefined, others: Others | undefined): string | undefined {
  const other = namedBy(part, others);
  if (typeof other === "string" || !other.anatomy) return undefined;
  const cell: Cell = { values: Object.fromEntries(other.props.map((prop) => [prop.name, values(fieldOf(prop)) ?? String(prop.default ?? "")])), state: values(STATE) ?? REST };
  return valueAt(rulesOf(other), cell, name, field) ?? (field === "width" || field === "height" ? "hug" : undefined);
}

/** The drawings of a component that take the text color, and so the color of what the component stands in (0169). */
export const inkedIn = (other: Contract | string | undefined): FlatPart[] => (typeof other === "object" ? partsOf(other.anatomy, "code").filter(({ part }) => part.svg?.includes("currentColor")) : []);

/** Figma's names for the other contract: the label of a prop or of the state, and an option's. */
function labels(other: Contract, naming: Naming) {
  const facts = contractFacts(other, naming);
  const text = (...at: string[]) => ((value) => (value === undefined ? undefined : String(value)))(facts.get(addr(...at)));
  return {
    of: (field: string) => (field === STATE ? text("states", "figma", "label") : text("props", field.slice(FIELD.length), "figma", "label")),
    option: (field: string, value: string) => (field === STATE ? (value === REST ? text("states", "figma", "default") : text("states", "figma", "values", value)) : text("props", field.slice(FIELD.length), "figma", "values", value)),
    plain: (name: string) => text("props", name, "figma", "label"),
  };
}

/** The property of the state of another contract, and the options of it that are true/false props there (0198). */
const statesOf = (other: Contract, name: ReturnType<typeof labels>, naming: Naming) => {
  const switches = told(other).flatMap((prop) => ((label) => (label?.includes("=") ? [label] : []))(name.of(fieldOf(prop))));
  const property = name.of(STATE) ?? switches[0]?.slice(0, switches[0].indexOf("=")) ?? naming.stateProperty;
  return { property, ons: switches.map((label) => label.slice(label.indexOf("=") + 1)), known: [name.option(STATE, REST) ?? naming.stateDefault, ...other.states.flatMap((state) => name.option(STATE, state) ?? [])] };
};
/** What a property of an instance stands at: one for the state, or for a prop that is an option of the state property, is told from that property (0198). */
const statedIn = (instance: InstanceOf, other: Contract, name: ReturnType<typeof labels>, naming: Naming) => (field: string, label: string): string | boolean | undefined => {
  const { property, ons, known } = statesOf(other, name, naming);
  const now = instance.properties[property];
  if (!ons.length || typeof now !== "string" || (field !== STATE && !label.includes("="))) return instance.properties[label];
  const said = stateParts(now, known, ons);
  return field === STATE ? said.state : said.on === label.slice(label.indexOf("=") + 1);
};

/** One field of a component part in Figma, from the properties its instance stands at. */
export function shownIn(instance: InstanceOf, field: string, part: Part, others: Others | undefined): Said {
  const other = namedBy(part, others);
  if (typeof other === "string") return { cant: other };
  const name = labels(other, others!.naming);
  const label = name.of(field);
  const slot = told(other).find((one) => slotOf(one) && fieldOf(one) === field);
  if (slot) {
    const on = swapOnly(slot) || instance.properties[label ?? ""];
    if (on === undefined) return { cant: `the set of ${other.name} has no property "${label}"` };
    const node = instance.swaps?.[swapLabel(slot, others!.naming)];
    const held = [...others!.contracts.values()].find((one) => one.bindings.figma?.nodeId === node)?.id;
    return on && node !== undefined && held === undefined ? { cant: `${other.name} shows a component in ${slot.name} that no contract in the folder is for` } : { value: heldBy(slot, on ? (held ?? slotOf(slot)) : undefined) };
  }
  // A component with no state property in Figma is at rest.
  if (label === undefined || (field === STATE && !other.states.length)) return field === STATE ? { value: REST } : { cant: `${other.name} has no prop "${field.slice(FIELD.length)}" that Figma shows` };
  const has = statedIn(instance, other, name, others!.naming)(field, label);
  if (has === undefined) return { cant: `the set of ${other.name} has no property "${label}"` };
  const prop = told(other).find((one) => fieldOf(one) === field);
  if (prop && typeName(prop.type) === "boolean") return typeof has === "boolean" ? { value: String(has) } : ((option) => (option ? { value: option } : { cant: `"${has}" is not true or false` }))(switchOf(has));
  const option = (field === STATE ? [REST, ...other.states] : optionsOf(prop!)).find((one) => name.option(field, one) === has);
  return option === undefined ? { cant: `Figma shows ${label} "${has}", which the contract of ${other.name} has no option for` } : { value: option };
}

/** What a text prop of the other component says in its instance. */
export const wordsIn = (instance: InstanceOf, part: Part, prop: string, others: Others | undefined): string | undefined =>
  ((other) => (typeof other === "string" ? undefined : ((has) => (typeof has === "string" ? has : undefined))(instance.properties[labels(other, others!.naming).plain(prop) ?? ""])))(namedBy(part, others));

/** What an instance is told: the properties of its set, by their labels. `words`: what this component's text props say. `lost`: what its set has no property or option for. */
export function propertiesFor(part: Part, fields: Map<string, string>, words: ((prop: string) => string) | undefined, other: Contract, { naming, contracts }: Pick<Others, "naming" | "contracts">): { properties: Record<string, string | boolean>; swaps: Record<string, string>; lost: string[] } {
  const [name, properties, swaps, lost] = [labels(other, naming), {} as Record<string, string | boolean>, {} as Record<string, string>, [] as string[]];
  for (const [field, value] of fields) {
    const [label, prop] = [name.of(field), told(other).find((one) => fieldOf(one) === field)];
    if (field === STATE && value === REST && !other.states.length) continue;
    const slot = prop && slotOf(prop);
    if (prop && slot) {
      const [held, at] = [contracts.get(value === "true" ? slot : value), swapLabel(prop, naming)];
      if (label !== undefined) properties[label] = value !== "false";
      if (held?.bindings.figma?.nodeId !== undefined) swaps[at] = held.bindings.figma.nodeId;
      else if (value !== "false" && value !== "true") lost.push(`${other.name} has nothing in Figma for ${prop.name} "${value}"`);
      continue;
    }
    // A true/false prop is a switch in Figma, or a variant with the two options.
    const option = prop && typeName(prop.type) === "boolean" ? (prop.bindings?.figma?.kind === "VARIANT" ? toLabel(value, naming.labelCase) : value === "true") : name.option(field, value);
    if (label === undefined || option === undefined) lost.push(`${other.name} has nothing in Figma for ${field.replace(FIELD, "")} "${value}"`);
    else properties[label] = option;
  }
  // A prop that is an option of the state property there (0198) is told as that option.
  const { property, ons, known } = statesOf(other, name, naming);
  for (const on of ons) {
    const [label, state] = [`${property}=${on}`, properties[property]];
    if (properties[label] === toLabel("true", naming.labelCase)) {
      if (state !== undefined && state !== known[0]) lost.push(`${other.name} has nothing in Figma the tool can name for "${on}" in the state "${state}"`);
      else properties[property] = on;
    } else if (label in properties) properties[property] ??= known[0]!;
    delete properties[label];
  }
  for (const [prop, said] of Object.entries(words ? (part.texts ?? {}) : {})) {
    const label = name.plain(prop);
    if (label !== undefined) properties[label] = typeof said === "string" ? said : words!(said.prop);
  }
  return { properties, swaps, lost };
}

/** The part a designer's instance is (0167): its options with no value yet, and its words as the instance has them. */
export function partOfInstance(instance: InstanceOf, others: Others | undefined): Pick<Part, "component" | "texts" | "styles"> | undefined {
  const other = [...(others?.contracts.values() ?? [])].find((one) => one.bindings.figma?.nodeId === instance.of);
  if (!other) return undefined;
  const name = labels(other, others!.naming);
  const said = texts(other).flatMap((prop): [string, string][] => ((words) => (typeof words === "string" ? [[prop.name, words]] : []))(instance.properties[name.plain(prop.name) ?? ""]));
  return { component: other.id, ...(said.length ? { texts: Object.fromEntries(said) } : {}), styles: unsaid(other) };
}

/** The text props of a component that only a component in it shows: Figma has no property of the set for them, and the instance's own stands in the panel. */
export function lentTexts(root: Part, component: CodeComponent, nameOf: (code: string) => string): string[] {
  const [shown, lent] = [new Set<string>(), new Set<string>()];
  const walk = (part: Part): void => {
    if (typeof part.text === "object") shown.add(part.text.prop);
    for (const said of Object.values(part.texts ?? {})) if (typeof said === "object") lent.add(said.prop);
    Object.values(part.parts ?? {}).forEach(walk);
  };
  walk(root);
  return component.props.flatMap((prop) => ((name) => (prop.type === "text" && lent.has(name) && !shown.has(name) ? [name] : []))(nameOf(prop.name)));
}
