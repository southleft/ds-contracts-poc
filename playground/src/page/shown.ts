// The one combination that both specimens show, and how each side names it. The names are the contract's: its options are code's own, and
// the labels in Figma are what the contract says they are, or what the setup file's rule makes of the name (toLabel in core).
import { DEFAULT_NAMES, REST, isSwitch, toLabel } from "@dsc/core";
import type { CodeProp, Contract, FigmaSet, FigmaVariant, Prop, State, Value } from "@dsc/core";

export interface Shown {
  props: Record<string, Value>;
  state: string;
}
const { naming, disabledProp } = DEFAULT_NAMES;
const label = (name: string) => toLabel(name, naming.labelCase);
const propertyOf = (prop: Prop) => prop.bindings?.figma?.property ?? label(prop.name);
const optionOf = (prop: Prop, option: string) => prop.bindings?.figma?.values?.[option] ?? label(option);
export const optionsOf = (prop: Prop): string[] => (typeof prop.type === "object" && "enum" in prop.type ? prop.type.enum : []);

/** What a prop is at: what a person chose, while there is such an option, else its default. */
export function valueOf(shown: Shown, prop: Prop): Value {
  const [chosen, options] = [shown.props[prop.name], optionsOf(prop)];
  if (chosen !== undefined && (!options.length || options.includes(chosen as string))) return chosen;
  return prop.default ?? (prop.type === "boolean" ? false : (options[0] ?? ""));
}

/** The props to mount the component with. `lacks`: an option that code does not have yet. */
export function inCode(shown: Shown, contract: Contract, has: CodeProp[]): { props: Record<string, unknown>; lacks?: string } {
  const props: Record<string, unknown> = { ...(shown.state === "disabled" ? { [disabledProp]: true } : {}) };
  let lacks: string | undefined;
  for (const prop of contract.props) {
    const own = has.find((one) => one.name === (prop.bindings?.code?.prop ?? prop.name));
    const value = valueOf(shown, prop);
    if (!own || prop.visual === false) lacks ??= own || prop.visual === false ? undefined : `no prop ${prop.name}`;
    else if (own.type === "enum" && !own.options?.includes(value as string)) lacks ??= `no ${prop.name} "${value}"`;
    else if (!(own.type === "text" && value === "")) props[own.name] = value;
  }
  return { props, ...(lacks ? { lacks } : {}) };
}

/** The variant of the set that stands for the combination. Where a name was changed on one side only, the contract before or after the change may be the one that finds it. */
export function inFigma(shown: Shown, contracts: Contract[], set: FigmaSet): FigmaVariant | undefined {
  for (const contract of contracts) {
    // One that has not heard of the chosen option would give the variant of its default.
    if (contract.props.some((prop) => optionsOf(prop).length && valueOf(shown, contracts[0]!.props.find((one) => one.name === prop.name) ?? prop) !== valueOf(shown, prop))) continue;
    const { stateProperty, stateDefault, states } = contract.bindings.figma ?? {};
    const want: Record<string, string> = { [stateProperty ?? naming.stateProperty]: shown.state === REST ? (stateDefault ?? naming.stateDefault) : (states?.[shown.state as State] ?? label(shown.state)) };
    for (const prop of contract.props) if (optionsOf(prop).length || isSwitch(prop)) want[propertyOf(prop)] = optionOf(prop, String(valueOf(shown, prop)));
    const found = set.variants.find((variant) => Object.entries(variant.values).every(([name, value]) => want[name] === value) && Object.entries(want).every(([name]) => name in variant.values || name === (stateProperty ?? naming.stateProperty)));
    if (found) return found;
  }
  return undefined;
}
/** The combination a variant stands for, as far as the contract has names for it. */
export function ofVariant(shown: Shown, contract: Contract, variant: FigmaVariant): Shown {
  const { stateProperty, stateDefault, states } = contract.bindings.figma ?? {};
  const props = { ...shown.props };
  for (const prop of contract.props) {
    const value = variant.values[propertyOf(prop)];
    if (isSwitch(prop) && value) props[prop.name] = value === optionOf(prop, "true");
    else if (value) props[prop.name] = optionsOf(prop).find((option) => optionOf(prop, option) === value) ?? props[prop.name]!;
  }
  const state = variant.values[stateProperty ?? naming.stateProperty];
  return { props, state: state === undefined || state === (stateDefault ?? naming.stateDefault) ? REST : (contract.states.find((one) => (states?.[one] ?? label(one)) === state) ?? REST) };
}
/** What an instance of the set says in its texts and shows by its true/false properties, by the property's name in Figma. */
export const instanceOf = (shown: Shown, contract: Contract): Record<string, Value> => Object.fromEntries(contract.props.filter((prop) => typeof prop.type === "string").map((prop) => [propertyOf(prop), valueOf(shown, prop)]));
