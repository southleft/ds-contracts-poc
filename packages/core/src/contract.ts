// The contract file: its shape, its checks, and its one way of being written to disk.
import { COLUMNS, columnsText, INSETS, REST, RESTING, SHOWN_WIDTH, SIDE_COLORS, SIZE_WORDS, STEP, WORDS, Z_ORDER, canon, cellKey, cells, colorOf, fieldsOf, OWN, STATE, backgroundText, backgroundsOf, isToken, kindOf, lookAddr, num, partsOf, pathed, pxOf, shadowsOf, wrapped } from "./look";
import type { Anatomy, PartKind, Rule, Rules, Space } from "./look";
import type { Spoke } from "./look-merge";
import { textOf } from "./naming";
import { cover, unfold } from "./rules";

export const STATES = ["hover", "active", "focus-visible", "disabled"] as const;
export type State = (typeof STATES)[number];
export type Value = string | boolean;
export type TypeName = "enum" | "boolean" | "text";
/** `slot`: the prop takes another component, and is shown with the one whose contract has this id (0168). For the look it is a question of yes or no. */
export type PropType = "boolean" | "text" | { enum: string[] } | { slot: string };
export type FigmaKind = "VARIANT" | "BOOLEAN" | "TEXT" | "INSTANCE_SWAP";
export type LabelCase = "sentence" | "title" | "same";

export interface Prop {
  name: string;
  type: PropType;
  default?: Value;
  /** The side the prop is kept on, or the options kept on each (0054). The other side is not given them, and shows the look with the prop at rest. */
  only?: Spoke | Partial<Record<Spoke, string[]>>;
  visual?: boolean;
  description?: string;
  bindings?: {
    /** `swap`: the label of the instance swap that says which component is in a slot (0168). `open`: the slot is Figma's own, and takes anything (0248). */
    figma?: { kind?: FigmaKind; property?: string; values?: Record<string, string>; swap?: string; open?: true };
    code?: { prop?: string };
  };
}

export interface Contract {
  contract: 1;
  id: string;
  name: string;
  description?: string;
  bindings: {
    figma?: {
      fileKey?: string;
      nodeId?: string;
      stateProperty?: string;
      stateDefault?: string;
      states?: Partial<Record<State, string>>;
    };
    code?: { file: string; export: string };
  };
  props: Prop[];
  states: State[];
  /** How far the contract reaches (0056): it holds the combinations with at most this many props away from rest. Left out: all of them. */
  reach?: number;
  /** The parts the component is made of, with the look each starts with. */
  anatomy?: Anatomy;
  /** Where the look changes: by option, by state, or both. Later rules win. */
  when?: Rule[];
}

/** How names cross between code and Figma. Declared in dsc.config.json, never guessed. */
export interface Naming {
  labelCase: LabelCase;
  stateProperty: string;
  stateDefault: string;
  stateLabels?: Partial<Record<State, string>>;
}

/** How one system names things in Figma, as its setup file declares it. The plugin keeps it with every set that sync writes to. */
export interface Names {
  naming: Naming;
  disabledProp: string;
}
/** The names where no setup file says: for a set the plugin's own window makes. */
export const DEFAULT_NAMES: Names = { naming: { labelCase: "sentence", stateProperty: "State", stateDefault: "Default" }, disabledProp: "disabled" };

/** A slot is true or false to everything that asks a prop's type: there is something in it, or nothing (0168). */
export const typeName = (type: PropType): TypeName => (typeof type === "string" ? type : "slot" in type ? "boolean" : "enum");
/** The options of an enum prop; none for any other. */
export const optionsOf = ({ type }: Pick<Prop, "type">): string[] => (typeof type === "object" && "enum" in type ? type.enum : []);
/** The contract a slot is shown with. Undefined: the prop is no slot. */
export const slotOf = ({ type }: Pick<Prop, "type">): string | undefined => (typeof type === "object" && "slot" in type ? type.slot : undefined);
/** A true/false prop that is drawn in Figma as a variant property with the options True and False, because switching it changes the look. */
export const isSwitch = (prop: Prop): boolean => typeName(prop.type) === "boolean" && prop.bindings?.figma?.kind === "VARIANT";
/** A slot that is always given (0196): Figma has its instance swap and no property that shows it, so nothing but its name in code is compared. */
export const swapOnly = (prop: Prop): boolean => slotOf(prop) !== undefined && prop.bindings?.figma?.kind === "INSTANCE_SWAP";
/** The side a prop is kept on (0054); with an option, the side that option is kept on. Undefined: both sides have it. */
export const keptOn = ({ only }: Prop, option?: string): Spoke | undefined =>
  typeof only !== "object" ? only : option === undefined ? undefined : (["code", "figma"] as const).find((side) => only[side]?.includes(option));
export const kindFor = (type: TypeName): FigmaKind => (type === "enum" ? "VARIANT" : type === "boolean" ? "BOOLEAN" : "TEXT");

type Bag = Record<string, unknown>;
const isBag = (v: unknown): v is Bag => typeof v === "object" && v !== null && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === "string" && v.length > 0;

/** Every problem in a contract, each with the place it was found. Empty when it is well formed. */
export function validateContract(value: unknown): string[] {
  const errors: string[] = [];
  const bad = (path: string, message: string) => void errors.push(`${path}: ${message}`);
  if (!isBag(value)) return ["contract: must be a JSON object"];
  if (value.contract !== 1) bad("contract", "must be 1");
  if (!isText(value.id)) bad("id", "must be a non-empty string");
  if (!isText(value.name)) bad("name", "must be a non-empty string");
  if (!isBag(value.bindings)) bad("bindings", "must be an object");
  else {
    const { code, figma } = value.bindings;
    if (code !== undefined && !(isBag(code) && isText(code.file) && isText(code.export))) {
      bad("bindings.code", "needs a file and an export");
    }
    if (figma !== undefined && !isBag(figma)) bad("bindings.figma", "must be an object");
  }
  if (!Array.isArray(value.states)) bad("states", "must be a list");
  else {
    for (const state of value.states) {
      if (!STATES.includes(state)) bad("states", `"${state}" is not one of ${STATES.join(", ")}`);
    }
    if (new Set(value.states).size !== value.states.length) bad("states", "lists a state twice");
  }
  if (value.reach !== undefined && !(Number.isInteger(value.reach) && (value.reach as number) >= 1)) bad("reach", "must be a whole number, 1 or more: how many props may be away from rest");
  if (!Array.isArray(value.props)) bad("props", "must be a list");
  else {
    const seen = new Set<string>();
    value.props.forEach((prop, index) => checkProp(prop, index, seen, bad));
    // Whether a text is given (0236) is a true/false prop's to say, of a text prop that is there.
    const coded = (prop: unknown) => ((name) => (typeof name === "string" ? name : undefined))(isBag(prop) && (isBag(prop.bindings) && isBag(prop.bindings.code) ? prop.bindings.code.prop : undefined) || (isBag(prop) ? prop.name : undefined));
    (value.props as unknown[]).forEach((prop, index) => ((text) => {
      if (text !== undefined && !(isBag(prop) && prop.type === "boolean" && (value.props as unknown[]).some((one) => isBag(one) && one.type === "text" && coded(one) === text))) bad(`props[${index}].bindings.code.prop`, `"${text}?" asks whether "${text}" is given: that takes a true/false prop, and a text prop that is "${text}" in code`);
    })(textOf(coded(prop) ?? "")));
  }
  checkLook(value, bad);
  // The width a root is shown at says something only where the root fills (0050). Left where the contract says the root does not, it is refused,
  // with where: a person takes it out. The tool takes it out itself only in the step where its own merge moves the root off fill.
  const space = errors.length ? undefined : spaceOf(value as unknown as Contract);
  // A rule holds where one side shows everything it names (0054).
  for (const [index, rule] of (space && Array.isArray(value.when) ? (value.when as Rule[]) : []).entries()) {
    const shown = (side: Spoke) => Object.entries(rule.if).every(([key, option]) => space!.props.find((prop) => prop.name === key)?.sides?.[side].includes(option) ?? true);
    if (!shown("code") && !shown("figma")) bad(`when[${index}].if`, "holds in no combination: it names what is kept in code together with what is kept in Figma");
  }
  if (space && !errors.length && value.anatomy) {
    const said = unfold(rulesOf(value as unknown as Contract), space);
    const idle = cells(space).filter((cell) => (said.get(lookAddr(cell, "root", SHOWN_WIDTH)) ?? "none") !== "none" && (said.get(lookAddr(cell, "root", "width")) ?? "fill") !== "fill");
    if (idle.length) bad(`anatomy.root.styles.${SHOWN_WIDTH}`, `${JSON.stringify(said.get(lookAddr(idle[0]!, "root", SHOWN_WIDTH)))} is said where the root does not fill (${cover(idle.map(cellKey), space)}), and a root is shown at a width only where it fills: take it out there, or let the root fill`);
  }
  return errors;
}

/** Why a value does not fit a field of the look. Undefined when it fits. */
function misfit(field: string, value: unknown): string | undefined {
  const text = typeof value === "string" ? canon(value) : "";
  const token = isToken(text);
  const words = field === STATE ? [REST, ...STATES] : WORDS[field];
  // An option of another contract (0167): which options it has is said where that contract is known.
  if (field.startsWith("prop:")) return isText(value) ? undefined : "must be an option, as a non-empty string";
  // Whether the names are the box's parts is checked where the parts are known.
  if (field === Z_ORDER) return text ? undefined : "must be auto, or the names of its parts in the order they are drawn";
  if (words) return words.includes(text) ? undefined : `must be ${words.slice(0, -1).join(", ")} or ${words[words.length - 1]}`;
  if (SIZE_WORDS[field]?.includes(text)) return undefined;
  if (field === "width" || field === "height") return token || (pxOf(text) ?? -1) >= 0 ? undefined : "must be hug, fill, pixels or a token";
  if (field === COLUMNS) return text === "none" || columnsText(text) === text ? undefined : "must be none, or the columns of a grid, each a number of shares (1fr), auto or pixels";
  if (field === "line-clamp") return text === "none" || /^[1-9]\d*$/.test(text) ? undefined : "must be none or a number of lines (such as 2)";
  if (field === "font-family") return text ? undefined : "must be a non-empty string";
  if (field === "background-image") return backgroundsOf(text) && backgroundText(backgroundsOf(text)!) === text ? undefined : "must be none, or gradients written like linear-gradient(180deg, #2563eb 0%, #1d4ed8 100%), or pictures written like url(src/card.png#<hash>) cover";
  if (field === "box-shadow") return shadowsOf(text) ? undefined : "must be none, or shadows written like 0px 4px 12px 0px #0f172a/16%";
  if (field === "drawing") return text === "auto" || text.startsWith("<svg") ? undefined : "must be auto, or the markup of another drawing";
  if (field === "rotate") return !/^-?\d+(\.\d+)?deg$/.test(text) ? "must be degrees (such as 45deg)" : Math.abs(parseFloat(text)) > 180 ? `must be between -180deg and 180deg: write ${num(wrapped(parseFloat(text)))}deg, the same turn` : undefined;
  if (field === "opacity") return token || (/^\d+(\.\d+)?$/.test(text) && Number(text) <= 1) ? undefined : "must be a number from 0 to 1 or a token";
  if (field === "font-weight") return token || /^[1-9]\d{0,3}$/.test(text) ? undefined : "must be a number (such as 500) or a token";
  if (field === "line-height") return token || text === "normal" || (pxOf(text) ?? -1) >= 0 ? undefined : "must be pixels, normal or a token";
  if ((INSETS as readonly string[]).includes(field)) return token || pxOf(text) !== undefined ? undefined : `must be ${SIZE_WORDS[field]!.join(", ")}, pixels or a token`;
  if (field === "letter-spacing" || field === "outline-offset") return token || pxOf(text) !== undefined ? undefined : "must be pixels (such as 0.5px) or a token";
  if ((SIDE_COLORS as readonly string[]).includes(field)) return token || text === "auto" || colorOf(text) ? undefined : "must be auto, a color (#rrggbb, #rrggbb/50% or transparent) or a token";
  if (field.endsWith("color")) return token || colorOf(text) ? undefined : "must be a color (#rrggbb, #rrggbb/50% or transparent) or a token";
  // A gap can be under zero: items that overlap (0095).
  return token || (pxOf(text) ?? -1) >= 0 || (field === "gap" && pxOf(text) !== undefined) ? undefined : "must be pixels (such as 8px) or a token (such as {space-2})";
}

/** The anatomy and the rules: parts with one name each, props and options that exist, values the look carries. */
function checkLook(value: Bag, bad: (path: string, message: string) => void): void {
  const props = Array.isArray(value.props) ? (value.props as unknown[]).filter(isBag) : [];
  const kinds = new Map<string, PartKind>();
  /** The styles of each part, which say the options a component part has. */
  const own = new Map<string, Bag>();
  /** The parts right under each part, and every order that is said of them, to be held against them once all parts are known. */
  const under = new Map<string, string[]>();
  const orders: [path: string, part: string, order: string][] = [];
  /** `rule`: in a rule's `set`, null says "nothing here". */
  const styles = (path: string, kind: PartKind, bag: Bag, name: string, rule = false) => {
    for (const [field, style] of Object.entries(bag)) {
      if (field === Z_ORDER && typeof style === "string" && style.trim() !== "auto") orders.push([`${path}.${field}`, name, style.trim()]);
      // Only the component's own box is shown at a width (0050).
      const lone = field === SHOWN_WIDTH && name !== "root" && style !== null && style !== "none" ? "a box other than the component's own (root) is not shown at a width" : undefined;
      const carries = fieldsOf(kind, rule ? own.get(name) : bag).includes(field) && (style !== OWN || kind === "instance");
      const why = !carries ? (kind === "instance" && (field === "color" || field.startsWith("prop:")) ? `a rule changes "${field}", and the part's own styles do not say what it starts with` : `a ${kind === "icon" ? "drawing" : kind === "instance" ? "component" : kind} does not carry "${style === OWN ? `${field}: ${OWN}` : field}"`) : (lone ?? ((rule && style === null) || (field === "color" && style === OWN) ? undefined : misfit(field, style)));
      if (why) bad(`${path}.${field}`, why.startsWith("a ") ? why : `${JSON.stringify(style)} ${why}`);
    }
  };
  const named = (path: string, link: unknown, type: string, words: string) => {
    if (!isBag(link) || !isText(link.prop)) bad(path, `must be { "prop": ... } naming ${words} prop`);
    else if (!props.some((prop) => prop.name === link.prop && (prop.type === type || (type === "boolean" && isBag(prop.type) && "slot" in prop.type)))) bad(path, `"${link.prop}" is not ${words} prop of this contract`);
  };
  const part = (name: string, p: unknown, where: string) => {
    if (kinds.has(name)) bad(where, `the name "${name}" is used for two parts`);
    // A part's name goes into addresses, selectors and the files the tool writes, so it is a name and nothing else.
    if (!/^[\w-]+$/.test(name)) bad("anatomy", `the part name ${JSON.stringify(name)} is not a name: letters, digits, "_" and "-" only`);
    const at = `anatomy.${name}`;
    if (!isBag(p)) return bad(at, "must be an object");
    const kind = kindOf(p);
    if (!kinds.has(name)) kinds.set(name, kind), own.set(name, isBag(p.styles) ? p.styles : {});
    if (kind === "instance") {
      if (!isText(p.component) || p.component === value.id) bad(`${at}.component`, "must be the id of another contract");
      if (name === "root") bad(`${at}.component`, "the root is the component itself");
      if (p.text !== undefined || p.svg !== undefined) bad(at, "a component has no text and no drawing of its own");
      if (p.texts !== undefined && !isBag(p.texts)) bad(`${at}.texts`, "must be an object");
      for (const [prop, said] of Object.entries(isBag(p.texts) ? p.texts : {})) if (typeof said !== "string") named(`${at}.texts.${prop}`, said, "text", "a text");
      if (p.slot !== undefined && !props.some((prop) => prop.name === p.slot && isBag(prop.type) && prop.type.slot === p.component)) bad(`${at}.slot`, `"${String(p.slot)}" is not a prop of this contract that takes "${String(p.component)}"`);
    } else if (p.texts !== undefined || p.slot !== undefined) bad(`${at}.${p.texts !== undefined ? "texts" : "slot"}`, `only a component has ${p.texts !== undefined ? "texts" : "a slot"}`);
    if (p.text !== undefined && !isText(p.text)) named(`${at}.text`, p.text, "text", "a text");
    if (p.svg !== undefined && (p.text !== undefined || typeof p.svg !== "string" || !p.svg.startsWith("<svg"))) bad(`${at}.svg`, "must be the markup of an svg element, on a part that has no text");
    if (p.visible !== undefined) named(`${at}.visible`, p.visible, "boolean", "a true/false");
    const [always, options] = [isBag(p.visible) ? p.visible.always : undefined, (name: string) => props.flatMap((prop) => (prop.name === name && isBag(prop.type) && Array.isArray(prop.type.enum) ? prop.type.enum : prop.name === name && isSwitch(prop as unknown as Prop) ? ["true", "false"] : []))];
    if (always !== undefined && !(isBag(always) && Object.keys(always).length === 1 && Object.entries(always).every(([name, list]) => Array.isArray(list) && list.length > 0 && list.every((one) => options(name).includes(one))))) {
      bad(`${at}.visible.always`, 'must name one option prop of this contract, or a true/false prop drawn as variants, with a list of its options, such as { "type": ["badge"] }');
    }
    if (p.only !== undefined && (name === "root" || (p.only !== "code" && p.only !== "figma"))) bad(`${at}.only`, name === "root" ? "the root is on both sides" : 'must be "code" or "figma"');
    if (isBag(p.styles)) styles(`${at}.styles`, kind, p.styles, name);
    else if (p.styles !== undefined) bad(`${at}.styles`, "must be an object");
    const { code, figma } = isBag(p.bindings) ? p.bindings : ({} as Bag);
    const step = isBag(code) ? code.selector : undefined;
    if (step !== undefined && !(typeof step === "string" && STEP.test(step))) {
      bad(`${at}.bindings.code.selector`, `${JSON.stringify(step)} is not one step (a tag, tag.class, .class, tag:nth-of-type(n), ::before, ::after, ::placeholder or ::picture, with .dsc-layer-n for one of several)`);
    }
    if (isBag(figma) && figma.layer !== undefined && !isText(figma.layer)) bad(`${at}.bindings.figma.layer`, "must be a non-empty string");
    if (p.parts === undefined) return;
    if (kind !== "box" || !isBag(p.parts)) return bad(`${at}.parts`, kind === "text" ? "a text has no parts" : kind === "icon" ? "a drawing has no parts" : kind === "instance" ? "what is in a component is its own contract's" : "must be an object");
    under.set(name, Object.keys(p.parts));
    for (const [child, inner] of Object.entries(p.parts)) part(child, inner, `${at}.parts.${child}`);
  };
  const ordered = () => {
    for (const [path, name, order] of orders.splice(0)) {
      const parts = under.get(name) ?? [];
      if ([...order.split(/\s+/)].sort().join(" ") !== [...parts].sort().join(" ")) bad(path, `${JSON.stringify(order)} must be auto, or every part of ${name} once, in the order they are drawn${parts.length ? ` (${parts.join(" ")})` : ""}`);
    }
  };
  if (value.anatomy !== undefined) {
    if (!isBag(value.anatomy) || !isBag(value.anatomy.root)) bad("anatomy", "must be an object with a root part");
    else part("root", value.anatomy.root, "anatomy.root");
  }
  ordered();
  if (value.when === undefined) return;
  if (!Array.isArray(value.when)) return bad("when", "must be a list");
  value.when.forEach((rule: unknown, index) => {
    const at = `when[${index}]`;
    if (!isBag(rule) || !isBag(rule.if) || !isBag(rule.set)) return bad(at, 'needs an "if" and a "set"');
    for (const [key, option] of Object.entries(rule.if)) {
      const options = props.map((prop) => (prop.name !== key ? undefined : isBag(prop.type) && Array.isArray(prop.type.enum) ? prop.type.enum : isSwitch(prop as unknown as Prop) ? ["false", "true"] : undefined)).find(Boolean);
      if (key === "state") {
        if (option !== REST && !(Array.isArray(value.states) && value.states.includes(option))) bad(`${at}.if.state`, `${JSON.stringify(option)} is not "default" or one of this contract's states`);
      } else if (!options) bad(`${at}.if.${key}`, `"${key}" is not an enum prop of this contract, or a true/false prop that is a variant in Figma`);
      else if (!options.includes(option)) bad(`${at}.if.${key}`, `${JSON.stringify(option)} is not an option of ${key}`);
    }
    for (const [name, fields] of Object.entries(rule.set)) {
      const kind = kinds.get(name);
      if (!kind) bad(`${at}.set.${name}`, `"${name}" is not a part of this contract`);
      else if (!isBag(fields)) bad(`${at}.set.${name}`, "must be an object");
      else styles(`${at}.set.${name}`, kind, fields, name, true);
    }
  });
  ordered();
}

function checkProp(prop: unknown, index: number, seen: Set<string>, bad: (path: string, message: string) => void): void {
  if (!isBag(prop) || !isText(prop.name)) return bad(`props[${index}]`, "needs a name");
  const path = `props.${prop.name}`;
  if (seen.has(prop.name)) bad(path, "is listed twice");
  seen.add(prop.name);
  const slot = isBag(prop.type) && "slot" in prop.type;
  if (slot && !isText((prop.type as Bag).slot)) bad(`${path}.type`, "a slot needs the id of the contract it is shown with");
  const type = slot ? "boolean" : prop.type;
  let options: unknown[] | undefined;
  if (isBag(type) && Array.isArray(type.enum)) {
    options = type.enum;
    if (!options.length || !options.every(isText)) bad(`${path}.type`, "an enum needs at least one option, each a non-empty string");
    else if (new Set(options).size !== options.length) bad(`${path}.type`, "lists an option twice");
    // An option goes into the files the tool writes, as a string. A line break or another control character is no part of a name.
    else if (options.some((option) => /[\0-\x1f\x7f]/.test(option as string))) bad(`${path}.type`, "has an option with a line break or another control character in it");
  } else if (type !== "boolean" && type !== "text") {
    return bad(`${path}.type`, 'must be "boolean", "text", { "enum": [...] } or { "slot": "..." }');
  }
  const preset = prop.default;
  if (preset !== undefined) {
    if (options) {
      if (!options.includes(preset)) bad(`${path}.default`, `"${preset}" is not one of the options`);
    } else if (typeof preset !== (type === "boolean" ? "boolean" : "string")) {
      bad(`${path}.default`, type === "boolean" ? "must be true or false" : "must be text");
    }
  }
  if (prop.visual !== undefined && typeof prop.visual !== "boolean") bad(`${path}.visual`, "must be true or false");
  const only = prop.only;
  if (isBag(only) && Object.entries(only).every(([side, list]) => (side === "code" || side === "figma") && Array.isArray(list))) {
    const kept = Object.values(only).flat() as string[];
    if (!options) bad(`${path}.only`, "only an enum can keep some of its options on one side");
    for (const option of options ? new Set(kept) : []) {
      if (!options!.includes(option)) bad(`${path}.only`, `"${option}" is not one of the options`);
      else if (kept.indexOf(option) !== kept.lastIndexOf(option)) bad(`${path}.only`, `"${option}" is kept on both sides, which is on neither`);
      else if (option === (preset ?? options![0])) bad(`${path}.only`, `"${option}" is the option the prop rests at (its default, or its first option), and both sides need that one`);
    }
  } else if (only !== undefined && only !== "code" && only !== "figma") bad(`${path}.only`, 'must be "code", "figma", or the options kept on each side, as { "code": [...], "figma": [...] }');
  if (prop.bindings === undefined) return;
  if (!isBag(prop.bindings)) return bad(`${path}.bindings`, "must be an object");
  const { figma, code } = prop.bindings;
  if (code !== undefined && !(isBag(code) && (code.prop === undefined || isText(code.prop)))) {
    bad(`${path}.bindings.code`, "prop must be a non-empty string");
  }
  if (figma === undefined) return;
  if (!isBag(figma)) return bad(`${path}.bindings.figma`, "must be an object");
  const kind = kindFor(options ? "enum" : (type as TypeName));
  if (figma.kind !== undefined && figma.kind !== kind && !(type === "boolean" && figma.kind === "VARIANT") && !(slot && figma.kind === "INSTANCE_SWAP")) {
    bad(`${path}.bindings.figma.kind`, `must be ${kind} for this type (other pairings are not supported yet)`);
  }
  if (figma.swap !== undefined && (!slot || !isText(figma.swap))) bad(`${path}.bindings.figma.swap`, "must be the label of the instance swap of a slot");
  if (figma.open !== undefined && (!slot || figma.open !== true)) bad(`${path}.bindings.figma.open`, "must be true, and only on a slot");
  if (figma.property !== undefined && !isText(figma.property)) bad(`${path}.bindings.figma.property`, "must be a non-empty string");
  if (figma.values === undefined) return;
  // True and false can be words of a variant property of the kit's own ("unchecked", "checked"; 0258).
  const keys = options ?? (type === "boolean" && figma.kind === "VARIANT" ? ["false", "true"] : undefined);
  if (!isBag(figma.values) || !keys) return bad(`${path}.bindings.figma.values`, "only an enum or true/false can map its values");
  const labels = Object.values(figma.values);
  for (const [key, label] of Object.entries(figma.values)) {
    if (!keys.includes(key)) bad(`${path}.bindings.figma.values`, `"${key}" is not one of the options`);
    if (!isText(label)) bad(`${path}.bindings.figma.values`, `"${key}" needs a label`);
    else if (labels.indexOf(label) !== labels.lastIndexOf(label) && labels.indexOf(label) === Object.keys(figma.values).indexOf(key)) {
      bad(`${path}.bindings.figma.values`, `"${label}" is used for two options`);
    }
  }
}

/** Reads contract text. Throws one error that lists every problem. */
export function parseContract(text: string, where = "contract"): Contract {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    throw new Error(`${where}: not valid JSON (${(error as Error).message})`);
  }
  const errors = validateContract(value);
  if (errors.length) throw new Error(`${where}:\n  ${errors.join("\n  ")}`);
  return value as Contract;
}

type Nested = Record<string, (value: any) => unknown>;

/** Known keys first, in the given order; anything hand-written after them, sorted. */
function pick(source: Bag, keys: readonly string[], nested: Nested = {}): Bag {
  const out: Bag = {};
  const rest = Object.keys(source).filter((key) => !keys.includes(key)).sort();
  for (const key of [...keys, ...rest]) {
    const value = source[key];
    const kept = value !== undefined && nested[key] ? nested[key](value) : value;
    if (kept !== undefined) out[key] = kept;
  }
  return out;
}

/** The one way a contract is written: fixed key order, two-space JSON, trailing newline. */
/** The keys whose value always has a line for each entry, so that a change to one field, part, prop or rule is a change to one line. */
const OPEN = new Set(["anatomy", "parts", "styles", "props", "when", "set"]);
/** The longest line an object or a list is written on, with its indentation and its key. */
const LINE = 100;
/**
 * A value as JSON with two spaces of indentation, where an object or a list is on one line when everything in it is,
 * the line is no longer than LINE, and it is not `open`. `lead` is what stands before it on its line.
 */
function fold(value: unknown, indent: string, lead: string, open: boolean): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  const list = Array.isArray(value);
  const inner = `${indent}  `;
  const entries: [string | undefined, unknown][] = list ? value.map((item) => [undefined, item]) : Object.entries(value).filter(([, item]) => item !== undefined);
  const texts = entries.map(([key, item]) => {
    const head = key === undefined ? "" : `${JSON.stringify(key)}: `;
    return head + fold(item, inner, head, key !== undefined && OPEN.has(key));
  });
  if (!texts.length) return list ? "[]" : "{}";
  const flat = list ? `[${texts.join(", ")}]` : `{ ${texts.join(", ")} }`;
  if (!open && !texts.some((text) => text.includes("\n")) && (indent + lead + flat).length <= LINE) return flat;
  return `${list ? "[" : "{"}\n${texts.map((text) => inner + text).join(",\n")}\n${indent}${list ? "]" : "}"}`;
}

/**
 * The contract as it reads beside its last agreed copy. A field that a part's styles leave out is at its resting value
 * where one of `agreed` (what code, and what Figma, last agreed to) holds that field for that part, in its styles or in a rule.
 * Where none does, the field has no value yet, and the sides fill it. The same object when nothing is filled in.
 */
export function rested(contract: Contract, agreed: (Rules | undefined)[]): Contract {
  const has = (bag: object | undefined, key: string): boolean => bag !== undefined && Object.prototype.hasOwnProperty.call(bag, key);
  const held = (part: string, field: string) => agreed.some((rules) => rules && [rules.styles, ...rules.when.map((rule) => rule.set)].some((sets) => has(sets, part) && has(sets[part], field)));
  const next: Contract = JSON.parse(JSON.stringify(contract));
  let filled = false;
  for (const { name, part, fields } of partsOf(next.anatomy)) {
    for (const field of fields) {
      if (RESTING[field] === undefined || has(part.styles, field) || !held(name, field)) continue;
      (part.styles ??= {})[field] = RESTING[field]!;
      filled = true;
    }
  }
  return filled ? next : contract;
}

export function formatContract(contract: Contract): string {
  /** A part's fields in the order its kind lists them. */
  const fields = (of: readonly string[]) => (bag: unknown) => (isBag(bag) ? pick(bag, of) : bag);
  /** A part's own styles, without what is at rest. With nothing left there are none. */
  const unsaid = (kind: PartKind) => (bag: unknown) => {
    if (!isBag(bag)) return bag;
    const said = Object.entries(pick(bag, fieldsOf(kind, bag))).filter(([field, value]) => !(typeof value === "string" && canon(value) === RESTING[field]));
    return said.length ? Object.fromEntries(said) : undefined;
  };
  const part = (p: unknown): unknown =>
    !isBag(p)
      ? p
      : pick(p, ["only", "component", "slot", "texts", "text", "svg", "visible", "styles", "bindings", "parts"], {
          styles: unsaid(kindOf(p)),
          visible: (v: Bag) => pick(v, ["prop", "always"]),
          bindings: (b: Bag) => pick(b, ["figma", "code"]),
          parts: (children: Bag) => Object.fromEntries(Object.entries(children).map(([name, child]) => [name, part(child)])),
        });
  const kinds = partsOf(contract.anatomy);
  const names = kinds.map((p) => p.name);
  const rule = (r: unknown) =>
    !isBag(r)
      ? r
      : pick(r, ["if", "set"], {
          if: (c: Bag) => pick(c, [...contract.props.map((p) => p.name).filter((name) => name !== "state"), "state"]),
          set: (set: Bag) => pick(set, names, Object.fromEntries(kinds.map((p) => [p.name, fields(p.fields)]))),
        });
  const prop = (p: Prop) =>
    pick(p as unknown as Bag, ["name", "type", "default", "only", "visual", "description", "bindings"], {
      bindings: (b: Bag) =>
        pick(b, ["figma", "code"], {
          figma: (f: Bag) =>
            pick(f, ["kind", "property", "values", "swap"], { values: (v: Bag) => pick(v, isSwitch(p) ? ["false", "true"] : optionsOf(p)) }),
          code: (c: Bag) => pick(c, ["prop"]),
        }),
    });
  const out = pick(
    contract as unknown as Bag,
    ["contract", "id", "name", "description", "bindings", "props", "states", "reach", "anatomy", "when"],
    {
      bindings: (b: Bag) =>
        pick(b, ["figma", "code"], {
          figma: (f: Bag) =>
            pick(f, ["fileKey", "nodeId", "stateProperty", "stateDefault", "states"], { states: (s: Bag) => pick(s, STATES) }),
          code: (c: Bag) => pick(c, ["file", "export"]),
        }),
      props: (list: Prop[]) => list.map(prop),
      states: (list: State[]) => STATES.filter((state) => list.includes(state)),
      anatomy: (a: Bag) => pick(a, ["root"], { root: part }),
      when: (list: unknown) => (Array.isArray(list) ? list.map(rule) : list),
    },
  );
  return `${fold(out, "", "", true)}\n`;
}

/** The combinations a contract's look is told apart by: its enum props and its states. */
export function spaceOf(contract: Contract): Space {
  // "state" is the word rules use for the state, so a prop of that name takes no part in the look.
  const props = contract.props.flatMap((prop): Space["props"] => {
    if (prop.name === "state" || !(isSwitch(prop) || typeName(prop.type) === "enum")) return [];
    const one = typeName(prop.type) !== "enum" ? { name: prop.name, options: ["false", "true"], default: String(prop.default === true) } : { name: prop.name, options: optionsOf(prop), ...(typeof prop.default === "string" ? { default: prop.default } : {}) };
    // What is kept on one side (0054): that side has every option but the other side's, and a side with none of its own shows the prop at rest.
    const of = (side: Spoke) => ((mine) => (mine.length ? mine : [one.default ?? one.options[0]!]))(one.options.filter((option) => (keptOn(prop, option) ?? side) === side));
    return [prop.only === undefined ? one : { ...one, sides: { code: of("code"), figma: of("figma") } }];
  });
  return { props, states: STATES.filter((state) => contract.states.includes(state)), ...(contract.reach === undefined ? {} : { reach: contract.reach }) };
}

/** The look of a contract as rules: what each part starts with, and where it changes. */
export function rulesOf(contract: Contract): Rules {
  const styles: Rules["styles"] = {};
  for (const { name, part } of partsOf(contract.anatomy)) if (part.styles) styles[name] = { ...part.styles };
  return { styles, when: contract.when ?? [] };
}

/**
 * The contract with every picture under the path code has for it now: `url(<path>#<hash>)`. The sides compare on the hash alone, and the path
 * is for the reader, so it is code's wherever code shows the picture. A picture code does not show keeps the path it stands with: a person
 * may have written it, for a file code is still to use (0042). The same object when nothing changes.
 */
export function withPaths(contract: Contract, pictures: Record<string, { path: string }>): Contract {
  const text = JSON.stringify(contract);
  const next = text.replace(/url\([^#"]*#([0-9a-f]{40})\)/g, (all, hash: string) => {
    // A path the check would not read back is not written: the contract keeps what it had.
    const written = pictures[hash] && pathed(pictures[hash].path, hash);
    return written ? JSON.stringify(written).slice(1, -1) : all;
  });
  return next === text ? contract : (JSON.parse(next) as Contract);
}

/** The contract with these rules as its look. Parts, names and everything hand-written stay. */
export function withRules(contract: Contract, rules: Rules): Contract {
  const next: Contract = JSON.parse(JSON.stringify(contract));
  for (const { name, part } of partsOf(next.anatomy)) {
    const styles = Object.fromEntries(Object.entries(rules.styles[name] ?? {}).filter((entry): entry is [string, string] => entry[1] !== null));
    if (Object.keys(styles).length) part.styles = styles;
    else delete part.styles;
  }
  if (rules.when.length) next.when = JSON.parse(JSON.stringify(rules.when));
  else delete next.when;
  return next;
}
