// The code side's look: the mounts to ask the React reader for, and its raw data turned into look facts.
import { addr } from "./address";
import type { CodeComponent, CodeProp } from "./code";
import { isSwitch, optionsOf, slotOf, spaceOf } from "./contract";
import { stemOf, textOf, whether } from "./naming";
import { givenIn, inkedIn, namedBy, ownValue, partFor, unnamed } from "./nested";
import type { Others } from "./nested";
import type { Contract } from "./contract";
import { alwaysShown, BEYOND, COLUMNS, CSS_PROPS, EDGE, columnsText, sameShapes, shapesOf, shows, GENERIC_FAMILY, INSETS, LINED, LINES, MARKER, OVER, PICTURE_LIMIT, PIECES, SPUN, wrapped, REST, RESTING, SHOWN_WIDTH, SIDE_COLORS, SIZES, STEP, Z_ORDER, markStep, WIDTHS, WORDS, awayCounts, bandsOf, cellKey, cells, color, cssColor, OWN, STATE, backgroundText, isPseudo, lookAddr, mostOf, num, partsOf, pieceOf, px, pxOf, drawnShadows, shadowText, variantKey, GAUGES, tokensIn, type RawToken } from "./look";
import type { Anatomy, Background, Cell, FlatPart, Gradient, Part, Picture, RawLook, RawMount, RawNode, RenderCase, Rgba, Shadow, Space } from "./look";

export const MOUNT_LIMIT = 6000;
/** The states the reader forces on the root element. */
const FORCED = ["hover", "active", "focus-visible"] as const;
const DISABLED = "disabled";
/** What a text prop is mounted with, so that its text is found again: the words the contract has for it (0099), else a sample made from its name. */
const marker = (prop: string, of?: CodeComponent): string => of?.props.find((one) => one.name === prop)?.shown ?? `${MARKER}${prop}`;
/** Words that hold a text prop's sample words among others, with the prop's default there (0347): no layer shows a prop's words beside others. */
const unmarked = (text: string, of: CodeComponent): string =>
  of.props.filter((prop) => prop.type === "text").reduce((words, prop) => (words === marker(prop.name, of) ? words : words.split(marker(prop.name, of)).join(typeof prop.default === "string" ? prop.default : prop.name.charAt(0).toUpperCase() + prop.name.slice(1))), text);
/** Every text the mounts show. */
function wordsOf(raw: RawLook): string[] {
  const words = new Set<string>();
  const hear = (node: RawNode | null | undefined): void => void (node && (words.add(node.text), node.children.forEach(hear)));
  raw.mounts.forEach((mount) => hear(mount.root));
  return [...words];
}
/** Whether any mount shows the sample text of this prop of code's. What a text area shows is its value, and what React puts there from its content is no content. */
export const showsText = (raw: RawLook, prop: string): boolean => {
  const shows = (node: RawNode | null | undefined): boolean => !!node && node.tag !== "textarea" && (node.text.includes(marker(prop)) || node.children.some(shows));
  return raw.mounts.some((mount) => shows(mount.root));
};
const enumsOf = (component: CodeComponent): CodeProp[] => component.props.filter((prop) => prop.type === "enum" && prop.options?.length);
const flagsOf = (component: CodeComponent, disabledProp: string): CodeProp[] => component.props.filter((prop) => prop.type === "boolean" && prop.name !== disabledProp && !prop.always);
const canDisable = (component: CodeComponent, disabledProp: string): boolean => component.props.some((prop) => prop.type === "boolean" && prop.name === disabledProp);
/** Every enum prop at rest: at its default, or at its first option when it has none. */
const restValues = (component: CodeComponent): Record<string, string> =>
  Object.fromEntries(enumsOf(component).map((prop) => [prop.name, typeof prop.default === "string" && prop.options!.includes(prop.default) ? prop.default : prop.options![0]!]));

/** How far a plan of mounts goes (0056): the most props away from rest, and the option the contract rests each option prop at, by its name in code. */
export interface Near { reach: number; rest: Record<string, string> }
/** How many mounts a plan takes with at most `reach` props away from rest: an option prop, a switch, or another true/false prop switched alone. */
function mountCount(component: CodeComponent, disabledProp: string, switches: string[], reach = Infinity): number {
  const flags = flagsOf(component, disabledProp);
  const drawn = flags.filter((flag) => switches.includes(flag.name)).length;
  const combos = awayCounts([...enumsOf(component).map((prop) => prop.options!.length), ...Array<number>(drawn).fill(2)]);
  return combos.reduce((n, count, away) => n + (away > reach ? 0 : count * (away < reach ? 1 + flags.length - drawn : 1)), 0) * (1 + FORCED.length + Number(canDisable(component, disabledProp)));
}
/** The reach a new contract is given (0056): none where every combination fits in MOUNT_LIMIT, else the largest that fits. */
export function reachFor(component: CodeComponent, disabledProp: string, switches: string[] = []): number | undefined {
  if (mountCount(component, disabledProp, switches) <= MOUNT_LIMIT) return undefined;
  let reach = 1;
  while (mountCount(component, disabledProp, switches, reach + 1) <= MOUNT_LIMIT) reach++;
  return reach;
}
/**
 * The mounts to ask the reader for. `switches`: the true/false props that are drawn as variants; they are mounted in every
 * combination, each other one is switched alone. `near`: only as far as the contract reaches. Throws an Error in plain words
 * when there are more than MOUNT_LIMIT.
 */
/** What the mount that leaves out every option prop with no default written says it is `without` (0090). */
const ALL = "*";
/** The option that is a prop left out, where that looks like none of its words (0263). */
export const NONE = "none";
/** Code's props with the word a contract has for one left out given back (0263), before the mounts are planned. */
export const withNone = (code: CodeComponent, at: Contract) => Object.assign(code, { props: code.props.map((prop) => (prop.options && !prop.options.includes(NONE) && prop.default === undefined && at.props.some((one) => (one.bindings?.code?.prop ?? one.name) === prop.name && optionsOf(one).includes(NONE)) ? { ...prop, options: [NONE, ...prop.options], lacks: true as const } : prop)) });
export function renderPlan(component: CodeComponent, disabledProp: string, switches: string[] = [], near?: Near): RenderCase[] {
  const enums = enumsOf(component);
  const all = flagsOf(component, disabledProp);
  const flags = all.filter((flag) => !switches.includes(flag.name));
  // Every set of the switches that are away from their default, the empty one first.
  const sets = all.filter((flag) => switches.includes(flag.name)).reduce<CodeProp[][]>((list, flag) => [...list, ...list.map((set) => [...set, flag])], [[]]);
  const states = [...FORCED, ...(canDisable(component, disabledProp) ? [DISABLED] : [])];
  const [count, reach] = [mountCount(component, disabledProp, switches, near?.reach), near?.reach ?? Infinity];
  const why = near ? `its contract reaches too far ("reach": ${near.reach})` : 'it has too many combinations of options and true/false props, and its contract does not say how far it reaches ("reach")';
  if (count > MOUNT_LIMIT) throw new Error(`reading its look takes ${count} mounts and the limit is ${MOUNT_LIMIT}: ${why}`);
  const texts = Object.fromEntries(component.props.filter((prop) => prop.type === "text").map((prop) => [prop.name, marker(prop.name, component)]));
  const given = Object.fromEntries(component.props.flatMap((prop) => (prop.always ? [[prop.name, true]] : [])));
  const mount = (values: Record<string, string>, state: string, away: CodeProp[] = []) => taken({ ...Object.fromEntries(Object.entries(values).filter(([name, option]) => option !== NONE || !enums.some((prop) => prop.name === name && prop.lacks)).map(([name, option]) => [name, enums.some((prop) => prop.name === name && prop.switched) && /^(true|false)$/.test(option) ? option === "true" : option])), ...given, ...Object.fromEntries(all.flatMap((flag) => (flag.absent && !away.includes(flag) ? [] : [[flag.name, (flag.default === true) !== away.includes(flag)]]))), ...(state === DISABLED ? { [disabledProp]: true } : {}), ...texts });
  // Last, and beside the count: the resting combination once more for the one option prop that may be left out and has no default written, without it (0055).
  const rest = Object.fromEntries(Object.entries(restValues(component)).map(([name, option]) => [name, enums.find((prop) => prop.name === name)!.options!.includes(near?.rest[name] ?? "") ? near!.rest[name]! : option]));
  const away = (values: Record<string, string>) => enums.filter((prop) => values[prop.name] !== rest[prop.name]).length;
  const loose = enums.filter((prop) => prop.optional && prop.default === undefined);
  const less = (...names: string[]) => Object.fromEntries(Object.entries(rest).filter(([name]) => !names.includes(name)));
  const none = less(...loose.map((prop) => prop.name));
  // Where there are two or more such props, one's default can depend on another's: once with all of them left out (0090), and once for each option of each with the others left out (0119).
  const bare: RenderCase[] = loose.length < 2 ? loose.map((prop) => ({ values: rest, state: REST, without: prop.name, props: mount(less(prop.name), REST) }))
    : [{ values: rest, state: REST, without: ALL, props: mount(none, REST) }, ...loose.flatMap((prop) => prop.options!.map((option) => ({ values: { ...rest, [prop.name]: option }, state: REST, without: ALL + prop.name, props: mount({ ...none, [prop.name]: option }, REST) })))];
  // And once without each text prop that is no words by default, written so or left out (0114), to see whether the component is then made of other elements (0108).
  // And once at rest with each true/false prop that is left out given as false, to see whether it is true by default (0279).
  for (const flag of all) if (flag.absent) bare.push({ values: rest, state: REST, without: OFF + flag.name, props: { ...mount(rest, REST), [flag.name]: false } });
  for (const prop of component.props) if (mayLack(prop) && !component.props.some((one) => one.name === whether(prop.name))) bare.push({ values: rest, state: REST, without: prop.name, props: Object.fromEntries(Object.entries(mount(rest, REST)).filter(([name]) => name !== prop.name)) });
  return [...cells({ props: enums.map((prop) => ({ name: prop.name, options: prop.options!, default: rest[prop.name]! })), states, ...(near ? { reach } : {}) }).flatMap(({ values, state }) =>
    sets.flatMap((set) => [undefined, ...flags].flatMap((flip) => {
      const on = [...set, ...(flip ? [flip] : [])];
      return away(values) + on.length > reach ? [] : [{ values, state, ...(on.length ? { flip: flipped(on.map((flag) => flag.name)) } : {}), props: mount(values, state, on) }];
    })),
  ), ...bare];
}
/** What marks the mount at rest with a true/false prop given as false (0279). */
export const OFF = "=";
/** The true/false props with no default written that, left out, look as they do given true and not as given false: true by default (0279). */
export const trueByDefault = (raw: RawLook, component: CodeComponent): string[] => component.props.flatMap((prop) => {
  const off = raw.bare?.find((mount) => mount.without === OFF + prop.name);
  const like = (flip?: string) => raw.mounts.find((mount) => mount.state === off!.state && mount.flip === flip && mount.width === off!.width && Object.entries(off!.values).every(([name, value]) => mount.values[name] === value))?.root;
  const [rest, on] = off?.root ? [like(), like(prop.name)] : [];
  // In every combination that has the prop left out and on, the two look alike (0282): one alone can cover what the prop brings.
  const key = (mount: RawLook["mounts"][number]) => JSON.stringify([mount.state, mount.width, Object.entries(mount.values).sort()]);
  const flipped = new Map(raw.mounts.filter((mount) => mount.flip === prop.name).map((mount) => [key(mount), mount.root]));
  const everywhere = () => raw.mounts.every((mount) => mount.flip !== undefined || !flipped.has(key(mount)) || alike(mount.root, flipped.get(key(mount))!));
  return prop.absent && rest && on && alike(rest, on) && !alike(rest, off!.root) && everywhere() ? [prop.name] : [];
});
/** A text prop that is no words by default, written so or left out (0114). */
const mayLack = (prop: CodeProp): boolean => prop.type === "text" && (prop.default === "" || (prop.default === undefined && prop.optional));
/** What a mount gives the component itself: a text it is said not to be given is left out, and the saying is no prop of the component's (0236). */
const taken = (props: Record<string, string | boolean>): Record<string, string | boolean> => Object.fromEntries(Object.entries(props).filter(([name]) => textOf(name) === undefined && props[whether(name)] !== false));
/** Each mount without a text prop that is no words by default, beside the resting one it was taken from. An option prop is in a mount's values; a text prop is not. */
const lacking = (raw: RawLook): { name: string; bare: RawNode | null; rest: RawNode | null }[] =>
  (raw.bare ?? []).filter((bare) => !bare.without!.startsWith(ALL) && !bare.without!.startsWith(OFF) && !(bare.without! in bare.values)).map((bare) => ({ name: bare.without!, bare: bare.root, rest: raw.mounts.find((mount) => mount.state === bare.state && !mount.flip && mount.width === bare.width && Object.entries(bare.values).every(([name, value]) => mount.values[name] === value))?.root ?? null }));
/** The text props that are no words by default with which the component renders other elements than with none (0108). */
export const wordless = (raw: RawLook): string[] => [...new Set(lacking(raw).filter(({ bare, rest }) => tree(bare) !== tree(rest)).map(({ name }) => name))];
// A field's placeholder takes no room of its own: without one the field is the same (0236).
const tree = (node: RawNode | null): string => (node ? `${node.tag}(${node.children.filter((child) => child.tag !== "::placeholder").map(tree).join()})` : "");
/**
 * For each text prop a component leaves an element out without, and shows none in its place: the true/false prop that says whether it is given
 * (0236). Only as many as leave the contract's reach what it is: each is one more mount of every combination.
 */
export function leavable(raw: RawLook, component: CodeComponent, disabledProp: string, switches: string[], reach: number | undefined): CodeProp[] {
  const gone = (from: RawNode, to: RawNode): boolean => {
    const all = seen(from), some = (one: Seen): boolean => (one.visible !== undefined && displayed(one.node) && one.node.tag !== "::placeholder") || one.children.some(some);
    mergeFlip(all.children, to, "", true);
    return some(all);
  };
  // Words that stand in other elements once the text is gone: a title with no box around it. A property that hides the box would take them along.
  const words = (node: RawNode, into: string): [string, string][] => ((at) => [...(node.text && displayed(node) ? [[node.text, at] as [string, string]] : []), ...(displayed(node) ? node.children.flatMap((child) => words(child, at)) : [])])(`${into}>${node.tag}`);
  const moved = (from: RawNode, to: RawNode): boolean => ((was, is) => is.some(([text]) => was.some(([other]) => other === text) && !is.some(([same, at]) => same === text && was.some(([other, stood]) => other === text && stood === at))))(words(from, ""), words(to, ""));
  return lacking(raw).reduce<CodeProp[]>((list, { name, bare, rest }) => {
    const more = [...list, { name: whether(name), type: "boolean" as const, default: true, optional: true }];
    const fits = !list.some((one) => one.name === whether(name)) && bare !== null && rest !== null && gone(rest, bare) && !gone(bare, rest) && !moved(rest, bare);
    return fits && reachFor({ ...component, props: [...component.props, ...more] }, disabledProp, switches) === reach ? more : list;
  }, []);
}
/** The same for the text props a contract that exists says it of. */
export const askedOf = (component: CodeComponent, contract: Contract): CodeProp[] =>
  contract.props.flatMap((prop) => ((name) => (component.props.some((one) => mayLack(one) && whether(one.name) === name) ? [{ name: name!, type: "boolean" as const, default: true, optional: true }] : []))(prop.bindings?.code?.prop));
/** Whether two elements show the same: their tags, words, drawings and every style that is read, all the way down. Not their class names. */
const alike = (a: RawNode | null, b: RawNode | null): boolean =>
  a === null || b === null ? a === b : a.tag === b.tag && a.text === b.text && a.svg === b.svg && a.picture === b.picture && JSON.stringify(a.styles) === JSON.stringify(b.styles) && a.children.length === b.children.length && a.children.every((child, i) => alike(child, b.children[i]!));
/**
 * The component with the defaults code does not write (0055): where the look was read, a prop's default is the option the resting
 * combination looks like with the prop left out: where several do, the one the contract has (`kept`), else the first (0119). Where there is none, `unset` says so.
 */
export const seenDefaults = (component: CodeComponent, raw: RawLook | null, kept: Record<string, string> = {}): CodeComponent => ((out) => ({ ...out, props: out.props.map(({ unset, ...prop }) =>
  (unset?.endsWith("looks like none of its options") && !prop.options!.includes(NONE) ? { ...prop, options: [NONE, ...prop.options!], default: NONE, lacks: true as const } : { ...prop, ...(unset === undefined ? {} : { unset }) })) }))(seenFirst(component, raw, kept));
/** The same, where no word stands for the prop left out yet (0263 gives it one last). */
function seenFirst(component: CodeComponent, raw: RawLook | null, kept: Record<string, string>): CodeComponent {
  if (!raw?.bare?.length) return component;
  // With two or more such props, the component with every one of them left out (0090), and each prop is seen against it (0119): given alone.
  const none = raw.bare.find((mount) => mount.without === ALL);
  const alone = component.props.map((prop) => {
    const bare = raw.bare!.filter((mount) => mount.without === (none ? ALL : "") + prop.name);
    if (!bare[0]?.root || (none && !none.root) || prop.default !== undefined || prop.type === "text") return prop;
    const like = (none ? bare.filter((mount) => alike(mount.root, none.root)) : raw.mounts.filter((mount) => mount.state === bare[0]!.state && !mount.flip && mount.width === bare[0]!.width && alike(mount.root, bare[0]!.root) && Object.entries(bare[0]!.values).every(([name, value]) => name === prop.name || mount.values[name] === value))).map((mount) => mount.values[prop.name]!).filter((option, _, all) => !prop.lacks || option !== NONE || all.every((one) => one === NONE));
    return like.length ? { ...prop, default: like.includes(kept[prop.name]!) ? kept[prop.name]! : like[0]! } : { ...prop, unset: "no default in the component's parameters, and left out it looks like none of its options" };
  });
  // Where the combination those defaults give does not look like it (a prop that is not used alone), a default is the one option every mount
  // that does look like it has, or the one seen where that is among several. Where no mount does, it says nothing.
  const [loose, found] = [new Set(raw.bare.map((mount) => mount.without!.replace(ALL, ""))), (name: string) => alone.find((prop, i) => prop.name === name && component.props[i]!.default === undefined)?.default];
  const resting = raw.mounts.filter((mount) => none?.root && mount.state === none.state && !mount.flip && mount.width === none.width);
  const given = resting.find((mount) => Object.entries(none!.values).every(([name, value]) => mount.values[name] === (found(name) ?? value)));
  const same = resting.filter((mount) => alike(mount.root, none!.root) && Object.entries(none!.values).every(([name, value]) => loose.has(name) || mount.values[name] === value));
  if (!given || !same.length) return { ...component, props: alone };
  // A prop no option of which looks like it alone has the option of the one combination that does.
  const like = alike(given.root, none!.root) ? [given] : same;
  return { ...component, props: alone.map(({ default: seen, unset, ...prop }) => {
    const options = [...new Set(like.map((mount) => mount.values[prop.name]!))];
    const keep = unset === undefined && (found(prop.name) === undefined || options.includes(seen as string));
    if (keep || options.length === 1) return { ...prop, ...(keep ? (seen === undefined ? {} : { default: seen }) : { default: options[0]! }) };
    return { ...prop, unset: `no default in the component's parameters, and its default depends on the other props that have none: left out with them it looks the same as ${several(options)}` };
  }) };
}
const several = (options: string[]): string => `${options.length} of its options (${options.slice(0, 3).map((option) => `"${option}"`).join(", ")}${options.length > 3 ? ", …" : ""})`;
/** The true/false props a mount has away from their defaults, as one name. */
const flipped = (names: string[]): string | undefined => [...names].sort().join(",") || undefined;

const mountKey = (values: Record<string, string>, state: string, flip?: string): string => addr(variantKey(values), state, flip ?? "");
const mountsOf = (raw: RawLook): Map<string, RawMount> => new Map(raw.mounts.map((mount) => [mountKey(mount.values, mount.state, mount.flip), mount]));
/**
 * The mounts that fit, each as two roots: the mount of the same values in `state` (left out: in its own state), and its own.
 * The first is the unflipped one, or with `flipped` the one with the same true/false props away from their defaults.
 */
function pairs(raw: RawLook, fits: (mount: RawMount) => boolean, state?: string, flipped = false): [RawNode, RawNode][] {
  const mounts = mountsOf(raw);
  return raw.mounts.filter(fits).flatMap((mount) => {
    const base = mounts.get(mountKey(mount.values, state ?? mount.state, flipped ? mount.flip : undefined))?.root;
    return base && mount.root ? [[base, mount.root] as [RawNode, RawNode]] : [];
  });
}
const everyNode = (node: RawNode | null): RawNode[] => (node ? [node, ...node.children.flatMap(everyNode)] : []);
/** The CSS properties the fields are made of: CSS_PROPS lists them first, then what is only watched. */
const MADE_OF = CSS_PROPS.slice(0, CSS_PROPS.indexOf("text-shadow"));
/** A part that has an element of its own: the root, any part with a selector, and a component (0167). A text with none is in its box's element. */
const own = ({ parent, part }: Pick<FlatPart, "parent" | "part">): boolean => parent === undefined || part.bindings?.code?.selector !== undefined || part.component !== undefined;
/** The width of one border side. A side with no line has none, whatever its width says. */
const sideWidth = ({ styles }: RawNode, side: string): string => (/^(none|hidden)$/.test(styles[`border-${side}-style`] ?? "") ? "0px" : (styles[`border-${side}-width`] ?? ""));
/** Whether two elements, or any two elements at the same place under them, differ in what the fields are made of, or are another drawing (0139). */
function differs(a: RawNode, b: RawNode, deep = true): boolean {
  // An outline with no line, or the browser's own focus ring, is no outline, whatever its width and color say.
  const ring = ({ styles }: RawNode): string => (/^(none|auto)$/.test(styles["outline-style"] ?? "none") ? "" : MADE_OF.filter((prop) => prop.startsWith("outline")).map((prop) => styles[prop]).join());
  const changed = MADE_OF.some((prop) => {
    if (prop.startsWith("outline")) return ring(a) !== ring(b);
    const side = /^border-(\w+)-color$/.exec(prop)?.[1];
    return a.styles[prop] !== b.styles[prop] && (side === undefined || sideWidth(a, side) !== "0px" || sideWidth(b, side) !== "0px");
  });
  return changed || !sameShapes(a.svg, b.svg) || (deep && (a.children.length !== b.children.length || a.children.some((child, i) => differs(child, b.children[i]!))));
}
/**
 * The true/false props that change how the component looks without bringing or taking away an element.
 * A true/false property in Figma can only show and hide, so such a prop is drawn as a variant.
 */
export function restyling(raw: RawLook, component: CodeComponent, disabledProp: string): string[] {
  // What is in another contract's component is its own (0167): it is one element here, whatever the prop brings in it.
  const shape = (node: RawNode): string => `${node.tag}(${node.children.map((child) => (child.made ? `${child.tag}:${child.made.id}` : shape(child))).join(",")})`;
  // An element there in both mounts that changes (0343): children paired by all that is in them, else by tag and classes, else by the most classes shared;
  // one with none is brought or taken.
  const sign = (node: RawNode): string => `${node.tag}.${node.classes.join(".")}(${node.children.map(sign).join(",")})`;
  const stays = (a: RawNode, b: RawNode): boolean => {
    if (differs(a, b, false) || (a.text === "") !== (b.text === "")) return true;
    const free = [...b.children];
    return a.children.some((child) => {
      // A class every element of its tag beside it has tells nothing.
      const kin = a.children.filter((one) => one.tag === child.tag);
      const shared = (other: RawNode) => (other.tag === child.tag ? other.classes.filter((name) => child.classes.includes(name) && (kin.length < 2 || !kin.every((one) => one.classes.includes(name)))).length : -1);
      const same = free.find((other) => sign(other) === sign(child)) ?? free.find((other) => other.tag === child.tag && other.classes.join(" ") === child.classes.join(" "));
      const best = same ?? free.filter((other) => shared(other) > 0).sort((x, y) => shared(y) - shared(x))[0];
      return best !== undefined && [free.splice(free.indexOf(best), 1), stays(child, best)][1];
    });
  };
  return flagsOf(component, disabledProp).map((flag) => flag.name).filter((flag) => {
    const both = pairs(raw, (mount) => mount.flip === flag);
    // One that brings or takes an element is a variant too where it changes an element that stays (0336, 0343): 0124 shows such a part by combination.
    return both.length > 0 && (both.every(([rest, on]) => shape(rest) === shape(on)) ? both.some(([rest, on]) => differs(rest, on)) : both.some(([rest, on]) => stays(rest, on)));
  });
}
/**
 * Which of the forced states change anything the look carries, anywhere in the component, in any mount: also where a true/false prop is
 * away from its default, held against the same mount at rest. A state that shows only while a switch is on changes the look there.
 * A press is held against hover, not rest: the reader forces both at once.
 */
export function stateChanges(raw: RawLook): Partial<Record<"hover" | "active" | "focus-visible", boolean>> {
  const changes: ReturnType<typeof stateChanges> = {};
  for (const state of FORCED) {
    const mounted = pairs(raw, (mount) => mount.state === state, state === "active" ? "hover" : REST, true);
    if (mounted.length) changes[state] = mounted.some(([before, forced]) => differs(before, forced));
  }
  return changes;
}

/** The first family a browser names. In quotes, a generic word is a font of that name and not the keyword: it keeps its quotes, so the two never read alike. */
const firstFamily = (value: string): string => {
  const first = (value.split(",")[0] ?? "").trim();
  const bare = first.replace(/^["']|["']$/g, "");
  return bare !== first && GENERIC_FAMILY.test(bare) ? `"${bare}"` : bare;
};
/** The first families of every font-family seen in the mounts, sorted, each once. */
export function families(raw: RawLook): string[] {
  // Only an element with words of its own draws letters in its font (0285): a box keeps the browser's default and shows none. A field shows its value or its placeholder; a check box, a radio button or a slider shows no letters.
  return [...new Set(raw.mounts.flatMap((mount) => everyNode(mount.root)).filter((node) => node.text || /^(textarea|select|::placeholder)$/.test(node.tag) || (node.tag === "input" && !/^(checkbox|radio|range|color|file|hidden|image)$/.test(node.attrs?.type ?? ""))).map((node) => firstFamily(node.styles["font-family"] ?? "")))].filter(Boolean).sort();
}

/** Something that was read, or the reason it could not be. `Placed`: where each part is in one mount. */
type Got<T = string> = { value: T } | { cant: string };
/** `whole`: the node is the part's own element. A text in its box's element (false) does not read what the box carries. `up`: the element above. */
type Read = (node: RawNode, field: string, whole?: boolean, up?: RawNode) => Got;
type Placed = Map<string, Got<RawNode>>;
/** One field of a part's element in the mount with this root, read as the part would show it (see `codeLook`). */
type Shown = (node: RawNode, root: RawNode, field: string, of: Pick<FlatPart, "parent" | "part">) => Got;
const got = <T>(value: T): Got<T> => ({ value });
const no = (cant: string): { cant: string } => ({ cant });
const same = (a: Got, b: Got): boolean => JSON.stringify(a) === JSON.stringify(b);
/**
 * How an element lays out what is in it, and stands in its box: its `display`. One that is not displayed (0047) has none to ask, so it is
 * asked as it is displayed where it shows (`SHOWN`, which `codeLook` notes on it): its other values then read as they would show.
 */
const SHOWN = "dsc-shown-as";
const laysOut = (node: RawNode): string => node.styles[SHOWN] ?? node.styles["display"] ?? "";
/** Whether an element is displayed in its mount: it, and everything that holds it (`UNDER`, which `codeLook` notes on what lies in an element that is not). One answer, for a part and for what is in it. */
const UNDER = "dsc-under-hidden";
const displayed = (node: RawNode): boolean => node.styles["display"] !== "none" && node.styles[UNDER] === undefined;
const isFlex = (node: RawNode): boolean => /^(inline-)?flex$/.test(laysOut(node));
/** A row whose items go on to a next line under it (0176). */
const wrapping = (node: RawNode): boolean => isFlex(node) && node.styles["flex-wrap"] === "wrap" && !(node.styles["flex-direction"] ?? "").startsWith("column");
const BLOCKS = /^(block|flex|grid|list-item|flow-root|table)$/;
/** An element that is taken out of its box's layout and placed by its sides. */
const lifted = (node: RawNode): boolean => /^(absolute|fixed)$/.test(node.styles["position"] ?? "");
/** The child elements that take part in a box's layout: shown, and in the flow. */
const inFlow = (child: RawNode): boolean => child.styles["display"] !== "none" && !lifted(child);
/** A flex box whose items stand the other way round than they are written (0105). Written right to left as well, it is not read. */
const reversed = (node: RawNode): boolean => isFlex(node) && /-reverse$/.test(node.styles["flex-direction"] ?? "") && node.styles["direction"] !== "rtl";
/** Where an item's `order` puts it among the items of a flex box (0112). */
const ranked = (box: RawNode, item?: RawNode): number => (item && isFlex(box) && inFlow(item) ? Number(item.styles["order"]) || 0 : item && isGrid(box) ? (placing(box)?.get(item) ?? 0) : 0);
const TRACKED = new WeakMap<RawNode, Map<RawNode, number> | undefined>();
/**
 * Where a grid's own placement puts items placed by numbers of lines or not at all (0278): each item's track along the grid's first row (or column, for a
 * grid that fills columns first), where every item spans one track and they all land there, one to a track with none left empty. First the items placed
 * on both axes, then those on the other axis alone, then the rest in their order, from a cursor that only goes on. Undefined for any other grid.
 */
function placing(node: RawNode): Map<RawNode, number> | undefined {
  if (TRACKED.has(node)) return TRACKED.get(node);
  const [s, items, down] = [node.styles, node.children.filter(inFlow), !(node.styles["grid-auto-flow"] ?? "row").startsWith("column")];
  // In areas of one row, each name once, a line that names an area is its column, in the first row (0408).
  const row = /^"([^"]*)"$/.exec(s["grid-template-areas"] ?? "")?.[1]!.trim().split(/\s+/);
  const areaOf = (name: string, axis: string) => (row && !row.includes(".") && new Set(row).size === row.length && row.includes(name) ? (axis === "column" ? row.indexOf(name) : 0) : undefined);
  const lines = items.map((item) => (down ? ["column", "row"] : ["row", "column"]).map((axis) => {
    const [start = "auto", end = "auto"] = [item.styles[`grid-${axis}-start`], item.styles[`grid-${axis}-end`]];
    const at = /^\d+$/.test(start) ? Number(start) - 1 : start === "auto" ? undefined : (areaOf(start, axis) ?? NaN);
    return end === "auto" || end === "span 1" || (at !== undefined && end === String(at + 2)) || (areaOf(start, axis) !== undefined && end === start) ? at : NaN;
  }));
  const [taken, where] = [new Set<string>(), new Map<RawNode, [number, number]>()];
  const [free, put] = [(along: number, across: number) => !taken.has(`${along},${across}`), (i: number, along: number, across: number) => (taken.add(`${along},${across}`), where.set(items[i]!, [along, across]))];
  const open = isGrid(node) && items.length > 0 && ((s["grid-template-areas"] ?? "none") === "none" || areaOf(row?.[0] ?? "", "column") !== undefined) && !/dense/.test(s["grid-auto-flow"] ?? "") && !lines.flat().some(Number.isNaN) && items.every((item) => /^(auto|0)$/.test(item.styles["order"] ?? "auto"));
  const width = Math.max(tracks(s[down ? "grid-template-columns" : "grid-template-rows"]).length, ...lines.map(([along]) => (along ?? -1) + 1), 1);
  let [ca, cx] = [0, 0];
  if (open) {
    lines.forEach(([along, across], i) => along !== undefined && across !== undefined && put(i, along, across));
    lines.forEach(([along, across], i) => along === undefined && across !== undefined && put(i, [...Array(items.length + 1).keys()].find((at) => free(at, across))!, across));
    lines.forEach(([along, across], i) => {
      if (across !== undefined) return;
      if (along !== undefined) [cx, ca] = [along < ca ? cx + 1 : cx, along];
      while (!free(ca, cx)) if (along !== undefined) cx++; else if (++ca >= width) [ca, cx] = [0, cx + 1];
      put(i, ca, cx);
    });
  }
  const all = [...where.values()];
  const one = open && all.every(([, across]) => across === 0) && new Set(all.map(([along]) => along)).size === all.length && Math.max(...all.map(([along]) => along)) === all.length - 1;
  TRACKED.set(node, one ? new Map([...where].map(([item, [along]]) => [item, along])) : undefined);
  return TRACKED.get(node);
}
const flow = (node: RawNode): RawNode[] => ((items) => (reversed(node) ? items.reverse() : items))([...node.children].sort((a, b) => ranked(node, a) - ranked(node, b))).filter(inFlow);
/** Whether a box's own words have a known place among its items: they are one piece, or every item is a pseudo-element, so the order is before, the words, after. */
const worded = (node: RawNode): boolean => node.text !== "" && (node.textAt !== undefined || flow(node).every((child) => isPseudo(child.tag)));
/** Where a box's own words stand among its children: the place of the first child after them. After what is put before them, and after the elements before them. */
const wordsAt = (node: RawNode): number => (node.children[0]?.tag === "::before" ? 1 : 0) + (node.textAt ?? 0);
/** The room a flex box has across the direction its items stand in. */
const acrossIn = (box: RawNode): number | undefined => {
  const [axis, sides] = along(box)[0] === "margin-top" ? [0, ["left", "right"]] as const : [1, ["top", "bottom"]] as const;
  const size = laidOut(box)[axis];
  return size === undefined ? undefined : sides.flatMap((side) => [`padding-${side}`, `border-${side}-width`]).reduce((left, prop) => left - (pxOf(box.styles[prop] ?? "") ?? 0), size);
};
/** A box's items in the order they stand in, with null where its own words stand among them. */
function lineup(node: RawNode): (RawNode | null)[] {
  const items = flow(node);
  if (!worded(node)) return items;
  const at = wordsAt(node);
  const before = items.filter((item) => node.children.indexOf(item) < at).length;
  return [...items.slice(0, before), null, ...items.slice(before)];
}
/**
 * A box that is not a flex box lays its children out as a column when every one of them is a block that does not float,
 * and it has no text of its own between them, or its text has a known place. So does an element in the line that holds them:
 * its blocks stand one under the other all the same.
 */
/** Words in the line, on its baseline, at least as high as the box's own line and letters: their line is the box's (0298). */
const tallIn = (node: RawNode, child: RawNode): boolean => {
  const px = (one: RawNode, field: string) => parseFloat(one.styles[field] ?? "") || 0;
  // Words inside an inline element of their own count for one that has none of its own (0370).
  return child.styles["display"] === "inline" && (child.text !== "" || (child.children.length > 0 && child.children.every((one) => tallIn(node, one)))) && (child.styles["vertical-align"] ?? "baseline") === "baseline" && px(node, "line-height") > 0 && px(child, "line-height") >= px(node, "line-height") && px(child, "font-size") >= px(node, "font-size");
};
const stacks = (node: RawNode): boolean => {
  const block = (child?: RawNode) => !child || BLOCKS.test(child.styles["display"] ?? "");
  // A box in the line between blocks has a line to itself, where the element has no words of its own: it stands as a block does.
  // So do words in the line, where the line is as high as their own line height (0298): at least the box's line height and font size.
  const tall = (child: RawNode) => tallIn(node, child);
  const alone = (child: RawNode, i: number, all: RawNode[]) => node.text === "" && (/^inline-/.test(child.styles["display"] ?? "") || tall(child)) && block(all[i - 1]) && block(all[i + 1]);
  return !isFlex(node) && (node.text === "" || worded(node)) && /^(block|inline-block|list-item|flow-root|inline)$/.test(laysOut(node)) && flow(node).some((child) => block(child)) &&
    flow(node).every((child, i, all) => (block(child) || alone(child, i, all)) && (child.styles["float"] ?? "none") === "none");
};
/** A box that is not a flex box or a grid lays what sits in the line, on the baseline, out as a row, with its own words where they are one piece. */
const runs = (node: RawNode): boolean =>
  !isFlex(node) && !/grid$/.test(laysOut(node)) && flow(node).length > 0 && (node.text === "" || worded(node)) &&
  (middled(node) || topped(node) || flow(node).every((child, _, all) => /^inline/.test(child.styles["display"] ?? "") && (child.styles["vertical-align"] === "baseline" || (all.length === 1 && node.text === ""))));
/** A line whose items are all boxes in its middle, with words of its own or more than one item (0269): a row whose items stand in the middle. Words in the line are no box, but for an inline child's own words where the line has none (0372). */
const middled = (node: RawNode): boolean => (node.text !== "" || flow(node).length > 1) && flow(node).every((child) => (/^inline-/.test(child.styles["display"] ?? "") || child.svg !== undefined || child.tag === "img" || (node.text === "" && child.styles["display"] === "inline" && child.text !== "" && !child.children.length)) && child.styles["vertical-align"] === "middle");
/** Whether no words stand anywhere in it. */
const unworded = (node: RawNode): boolean => node.text === "" && node.children.every(unworded);
/** A line of boxes at its top beside words as high as the line (0334): each stands at the top, as in a row whose items stand at its start. */
const topped = (node: RawNode): boolean =>
  node.text === "" && flow(node).length > 1 && flow(node).some((child) => child.styles["vertical-align"] === "top") &&
  flow(node).every((child) => (/^inline-/.test(child.styles["display"] ?? "") && child.styles["vertical-align"] === "top") || tallIn(node, child));
const isGrid = (node: RawNode): boolean => /^(inline-)?grid$/.test(laysOut(node));
/** Whether a word of alignment leaves it to the grid, which then stretches. */
const loose = (word = "normal"): boolean => /^(normal|stretch)$/.test(word);
/**
 * A list of tracks as the styles state it, each as the size of the item in it: "hug" where what is in it sizes it, "fill" for one share
 * of the room that is left, or its pixels. "?" for any other track.
 */
function tracks(text = "none", block = false): string[] {
  // A line's name says nothing of a track's size (0405).
  const flat = text.replace(/\[[^\]]*\]/g, " ").replace(/repeat\((\d+), ((?:[^()]|\([^()]*\))*)\)/g, (_, times: string, inner: string) => Array<string>(Number(times)).fill(inner).join(" "));
  // As small as what is in it is as large as what is in it along the rows; along a row it is where what is in it has a size of its own (0325).
  const kind = (one: string) => (/^(auto|max-content)$/.test(one) || (block && one === "min-content") ? "hug" : one === "min-content" ? "min" : /^(1fr|minmax\(0px, 1fr\))$/.test(one) ? "fill" : pxOf(one) !== undefined ? one : "?");
  return text === "none" ? [] : (flat.match(/[\w-]+\([^()]*\)|\S+/g) ?? []).map(kind);
}
/** A grid whose items stand in one row or one column, in a flex box's words: its direction, where its items sit, and each item's size along it and across it. */
interface Lane { column: boolean; justify: string; align: string; shares: boolean; sizes: Map<RawNode, [along: string, across: string]>; spill: Map<RawNode, number> }
function lane(node: RawNode): Lane | { cant: string } | undefined {
  const [s, items] = [node.styles, flow(node)];
  const count = items.length + (node.text === "" ? 0 : 1);
  if (!isGrid(node) || !count) return undefined;
  if (node.text !== "" && !worded(node)) return no("its layout is not a row or a column");
  // Named areas in one row, each name once (0142): every item stands in the column of the area it names, and the items come in the order of the areas.
  const [all, areas] = [tracks(s["grid-template-columns"]), /^"([^"]*)"$/.exec(s["grid-template-areas"] ?? "")?.[1]!.trim().split(/\s+/)];
  const where = items.map((item) => (LINES.every((line) => item.styles[line] === item.styles[LINES[0]]) && /^(auto|0)$/.test(item.styles.order ?? "auto") ? (areas ?? []).indexOf(item.styles[LINES[0]] ?? "") : -1));
  // An item placed by no line and no name stands in the next column that no item names, as the browser places it (0355).
  let cursor = -1;
  for (const [i, item] of items.entries())
    if (where[i] === -1 && LINES.every((line) => (item.styles[line] ?? "auto") === "auto") && /^(auto|0)$/.test(item.styles.order ?? "auto"))
      where[i] = cursor = (areas ?? []).findIndex((_, column) => column > cursor && !where.includes(column));
  const named = areas !== undefined && node.text === "" && new Set(areas).size === areas.length && all.length === areas.length && where.every((column, i) => column > (where[i - 1] ?? -1));
  const lined = !named && placing(node) !== undefined && items.some((item) => LINES.some((prop) => !/^(auto|0)$/.test(item.styles[prop] ?? "auto")));
  if (!named && !lined && ((s["grid-template-areas"] ?? "none") !== "none" || items.some((item) => [...LINES, "order"].some((prop) => !/^(auto|0)$/.test(item.styles[prop] ?? "auto")))))
    return no("its grid has named areas, or an item that is placed by a line or a name, spans tracks or has an order of its own");
  // A column with nothing in it is left out where it takes no room: as large as what is in it, beside a column that takes the room that is left, with no gap.
  const spare = (kind: string) => kind === "hug" && /^(normal|0px)$/.test(s["column-gap"] ?? "normal") && where.some((column) => all[column] === "fill");
  // So are the columns after the last item of a grid that places its items in order (0404).
  const tail = !named && !lined && !(s["grid-auto-flow"] ?? "").startsWith("column") && all.length > count && all.slice(count).every((kind) => kind === "hug") && /^(normal|0px)$/.test(s["column-gap"] ?? "normal") && all.slice(0, count).includes("fill");
  const [cols, rows, down] = [named && all.every((kind, i) => where.includes(i) || spare(kind)) ? where.map((column) => all[column]!) : tail ? all.slice(0, count) : all, tracks(s["grid-template-rows"], true), named || !(s["grid-auto-flow"] ?? "").startsWith("column")];
  const [autoCols, autoRows] = ["columns", "rows"].map((axis) => tracks(s[`grid-auto-${axis}`] ?? "auto", axis === "rows"));
  if ([cols, rows, autoCols!, autoRows!].flat().includes("?") || autoCols!.length !== 1 || autoRows!.length !== 1)
    return no("its grid has a track that is not in pixels, one share of the room that is left (1fr), or as large as what is in it");
  // Items fill the tracks that are stated across the flow, and then a new track is added along it.
  const first = down ? cols : rows;
  if (first.length > 1 && count > first.length) return no("its grid has more than one row and more than one column");
  const column = lined || first.length > 1 ? !down : down;
  const [main, cross] = column ? [rows, cols] : [cols, rows];
  if (main.length > count || cross.length > 1) return no("its grid has a track with no item in it");
  const [more, wide] = column ? [autoRows![0]!, autoCols![0]!] : [autoCols![0]!, autoRows![0]!];
  const [stated, span] = [Array.from({ length: count }, (_, i) => main[i] ?? more), cross[0] ?? wide];
  // A row's one track as large as what is in it, beside tracks of pixels or as small as theirs, takes the room that is left where nothing packs
  // the tracks (0333): a grid stretches its auto tracks.
  const marks = column || named || lined ? [] : (s["grid-template-columns"] ?? "none").replace(/repeat\([^)]*\)/g, "?").split(/\s+(?![^(]*\))/);
  const free = marks.length === count && marks.filter((one) => one === "auto").length === 1 && marks.every((one) => /^(auto|min-content)$/.test(one) || pxOf(one) !== undefined) && loose(column ? s["align-content"] : s["justify-content"]) && !SNUG.test(s["width"] ?? "");
  const kinds = free ? stated.map((kind, i) => (marks[i] === "auto" ? "fill" : kind)) : stated;
  const [packed, across] = column ? [s["align-content"], s["justify-content"]] : [s["justify-content"], s["align-content"]];
  const [inCell, cell] = column ? [s["align-items"], s["justify-items"]] : [s["justify-items"], s["align-items"]];
  // A track as large as what is in it is the box where the box states it is as large as what is in it (0111): nothing is left to pack it in.
  // A track as large as what is in it and packed somewhere else stands for its items, where each stands in it as it does in the box (0234).
  // Chrome answers `flow-start` and `flow-end` for `flex-start` and `flex-end` here too (0358).
  const at = (word = "normal") => (/^(flex-|flow-)?(start|end)$|^center$/.test(word) ? word.replace(/^(flex|flow)-/, "") : undefined);
  const [selves, length] = column ? [["align-self", "justify-self"], "height"] : [["justify-self", "align-self"], "width"];
  const said = lineup(node).map((item) => (item && (item.styles[selves[1]!] ?? "auto") !== "auto" ? item.styles[selves[1]!] : cell));
  const snug = SNUG.test(s[column ? "width" : "height"] ?? "");
  // So does one whose every item is laid out at one size across, the track's: each stands the same anywhere in its cell (0361).
  const acrossOf = new Set(lineup(node).map((item) => item && laidOut(item)[column ? 0 : 1]));
  const exact = acrossOf.size === 1 && [...acrossOf][0] !== undefined && (span === "hug" || pxOf(span) === [...acrossOf][0]);
  const pack = (span === "hug" || exact) && !snug && at(across) && (count === 1 || exact || said.every((word) => at(word) === at(across))) ? at(across) : undefined;
  if (span !== "fill" && !pack && !(span === "hug" && (loose(across) || snug))) return no(`its one ${column ? "column" : "row"} does not span the box`);
  const [sizes, spill]: [Lane["sizes"], Lane["spill"]] = [new Map(), new Map()];
  for (const [i, item] of lineup(node).entries()) {
    const [given, places] = [kinds[i]!, [inCell, cell].map((all, k) => ((item?.styles[selves[k]!] ?? "auto") === "auto" ? all : item!.styles[selves[k]!]))];
    // An image or a drawing has a size of its own, and a grid does not stretch it. Nor the box's own words, which stand between what is before them and what is after them.
    const [fills, stretches] = places.map((place) => item && item.svg === undefined && item.tag !== "img" && loose(place));
    // The last item at the start of the room that is left is as large as what is in it (0159): the empty room after it moves nothing.
    // So is one with a size of its own there that nothing places elsewhere (0278).
    const own = pxOf(item?.styles[length] ?? "") !== undefined ? item!.styles[length]! : undefined;
    // So is one with no words anywhere in it, which has nothing to break (0333).
    if (given === "min" && !(own !== undefined || item?.svg !== undefined || item?.tag === "img" || (item && unworded(item)))) return no("its grid has a track that is not in pixels, one share of the room that is left (1fr), or as large as what is in it");
    const kind = given === "min" ? "hug" : given;
    const starts = item && i === count - 1 && kind === "fill" && (/^(flex-)?start$/.test(places[0] ?? "") || (own !== undefined && loose(places[0])));
    // One with a size of its own in pixels in a track of pixels, at the start of its cell, is that size (0356).
    // So is the one item as large as the one track it is in, wherever its cell places it (0405).
    const track = pxOf(kind) ?? (count === 1 ? ((sides) => (pxOf(s[column ? "block-size" : "inline-size"] ?? "") ?? NaN) - (s["box-sizing"] === "border-box" ? sides.reduce((sum, side) => sum + (pxOf(s[`padding-${side}`] ?? "") ?? 0) + (pxOf(sideWidth(node, side)) ?? 0), 0) : 0))(column ? ["top", "bottom"] : ["left", "right"]) : undefined);
    const pinned = (own !== undefined && pxOf(kind) !== undefined && (loose(places[0]) || /^(flex-)?start$/.test(places[0] ?? ""))) || (!!item && Math.abs((laidOut(item)[column ? 1 : 0] ?? NaN) - (track ?? NaN)) < 0.01);
    if (kind !== "hug" && !pinned && (!(fills || starts) || (!(starts && own) && (item!.styles[length] ?? "auto") !== "auto"))) return no("an item of its grid does not fill its track");
    if (item) sizes.set(item, [starts || pinned ? (own ?? "hug") : kind, stretches && !pack ? "fill" : "hug"]);
    // The room its track leaves after it, or takes back where it is larger, is room before the next item (0356).
    if (item && pinned) spill.set(item, pxOf(kind)! - (laidOut(item)[column ? 1 : 0] ?? pxOf(kind)!));
  }
  const fill = kinds.includes("fill");
  return { column, sizes, spill, align: pack ?? cell ?? "normal", justify: fill ? "normal" : !loose(packed) ? packed! : count === 1 ? (inCell ?? "normal") : "normal", shares: !fill && loose(packed) && count > 1 && kinds.includes("hug") };
}
/** The columns of a grid with more than one row and more than one column, whose items fill the cells in their order, a row at a time (0182). */
function celled(node: RawNode): string | undefined {
  const [s, items] = [node.styles, flow(node)];
  if (!isGrid(node) || node.text !== "" || !items.length || !("cant" in (lane(node) ?? {}))) return undefined;
  const placed = (s["grid-template-areas"] ?? "none") !== "none" || items.some((item) => item.styles["display"] === "contents" || [...LINES, "order"].some((prop) => !/^(auto|0)$/.test(item.styles[prop] ?? "auto")));
  const high = [...tracks(s["grid-template-rows"], true), ...tracks(s["grid-auto-rows"] ?? "auto", true)].some((row) => row !== "hug");
  const starts = (word = "normal") => loose(word) || /^(flex-)?start$/.test(word);
  const said = columnsText(s[COLUMNS] ?? "none");
  // Tracks with no room to share out stand where the box puts them, which has to be its start.
  if (placed || high || !said || !said.includes(" ") || !/^(row|row dense)?$/.test(s["grid-auto-flow"] ?? "row") || s["direction"] === "rtl") return undefined;
  return ["justify-items", "align-items", ...(said.includes("fr") ? [] : ["justify-content"])].every((prop) => starts(s[prop])) && items.every((item) => ["justify-self", "align-self"].every((prop) => item.styles[prop] === "auto" || starts(item.styles[prop]))) ? said : undefined;
}
const laned = (node: RawNode): Lane | undefined => {
  const grid = lane(node);
  return grid && !("cant" in grid) ? grid : undefined;
};
/** The margins before and after an item, along the direction of the box that lays it out. */
const along = (box: RawNode): [string, string] =>
  stacks(box) || (isFlex(box) && (box.styles["flex-direction"] ?? "").startsWith("column")) || laned(box)?.column ? ["margin-top", "margin-bottom"] : ["margin-left", "margin-right"];
/** The sides of an element that have a line, and of those the ones in the color most of them have: the border's color. */
function lines(node: RawNode): { lined: string[]; main: string[] } {
  const lined = INSETS.filter((side) => sideWidth(node, side) !== "0px");
  const most = mostOf(lined.map((side) => node.styles[`border-${side}-color`]));
  return { lined, main: lined.filter((side) => node.styles[`border-${side}-color`] === most) };
}
/**
 * Whether a flex box has two items that an auto margin between them pushes to its two ends, with no other room between them.
 * Figma's word for that is space-between, and it puts nothing between two such items in a frame that hugs. So a gap or another margin there is another thing.
 */
function apart(node: RawNode): boolean {
  const [line, [before, after]] = [lineup(node), along(node)];
  if (!isFlex(node) || line.length !== 2) return false;
  const [first, second] = line;
  const facing = [...(first ? [first.styles[after]] : []), ...(second ? [second.styles[before]] : [])];
  const outer = [first?.styles[before], second?.styles[after]];
  const none = (value = "0px") => pxOf(value.replace(/^normal$/, "0px")) === 0;
  return facing.includes("auto") && facing.every((margin) => margin === "auto" || none(margin)) && !outer.includes("auto") && none(node.styles[before === "margin-top" ? "row-gap" : "column-gap"]);
}
/** Where auto margins at the ends of a flex box's line put the whole line (0239): one before its first item at the far end, one at both ends in the middle. */
function endedBy(node: RawNode): string | undefined {
  const [line, [before, after]] = [lineup(node), along(node)];
  if (!isFlex(node) || reversed(node) || !line.length || line.some((item, k) => (k > 0 && item?.styles[before] === "auto") || (k < line.length - 1 && item?.styles[after] === "auto"))) return undefined;
  return line[0]?.styles[before] !== "auto" ? undefined : line[line.length - 1]?.styles[after] === "auto" ? "center" : "flex-end";
}
/** The CSS properties one field of an element is made from. A word is never a token, so it names none. A border's color is that of most of the sides that have a line. */
function madeOf(node: RawNode, field: string): string[] {
  if (field === "border-color") return lines(node).main.map((side) => `border-${side}-color`);
  return field in WORDS ? [] : [field];
}
/** A box's shadows as a browser prints them: each "rgb(...) x y blur spread" (or a mixed color in its place), with " inset" after an inner one. `full`: with those that draw nothing, and each color plain. */
/** `rim`: the box has a border, which the plugin adds to an inner shadow's spread in Figma (0165). */
function shadows(value: string, marked = "", tokens: Record<string, RawToken> = {}, full = false, rim = false): Got {
  const list: Shadow[] = [];
  const each = (text: string) => (text === "none" ? [] : text.split(/,\s*(?![^(]*\))/));
  const lent = each(marked);
  for (const [at, one] of each(value).entries()) {
    const hit = /^((?:rgba?|color|oklab|oklch)\([^)]*\)) (\S+) (\S+) (\S+) (\S+)( inset)?$/.exec(one);
    const [tint, x, y, blur, spread] = hit ? [cssColor(hit[1]!), ...hit.slice(2, 6).map((length) => pxOf(length ?? ""))] : [];
    if (!tint || x === undefined || y === undefined || blur === undefined || spread === undefined) return no(`its shadow is not one the tool reads (${one})`);
    // Its color is a token where the token's marker stands there, and the token is worth what the styles have (0243).
    const token = Object.entries(tokens).find(([id, its]) => its.type === "color" && lent[at]?.startsWith(`${its.marker} `) && !one.startsWith(`${its.marker} `) && !/[\s,]/.test(id) && ((worth) => worth && color(worth) === color(tint))(cssColor(its.resolved)))?.[0];
    // So is each of its lengths, but an inner shadow's spread in a box with a border: Figma's starts at the frame's edge, and the plugin adds the border to it (0249).
    const marks = /^(?:[\w-]+\([^)]*\)) (\S+) (\S+) (\S+) (\S+)/.exec(lent[at] ?? "")?.slice(1) ?? [];
    const sized = Object.fromEntries(GAUGES.flatMap((gauge, n) => (n === 3 && hit![6] && rim ? [] : Object.entries(tokens).filter(([id, its]) => its.type === "length" && marks[n] === its.marker && hit![n + 2] !== its.marker && !/[\s,]/.test(id) && pxOf(its.resolved) === [x, y, blur, spread][n]).slice(0, 1).map(([id]) => [gauge, id]))));
    list.push({ inset: hit![6] !== undefined, x, y, blur, spread, color: tint, ...(token === undefined ? {} : { token }), ...(Object.keys(sized).length ? { sized } : {}) });
  }
  return got(shadowText(full ? list : drawnShadows(list)));
}
const rimmed = (node: RawNode): boolean => WIDTHS.some((side) => (pxOf(node.styles[side] ?? "0px") ?? 0) > 0 && !/^(none|hidden)$/.test(node.styles[side.replace("width", "style")] ?? "none"));
/** The nth of a list of values that is said once for each background: Chrome since 159 says a list that repeats only once ("repeat" for "repeat, repeat"). */
const nthOf = (text: string, nth: number): string => ((all) => all[nth % all.length]!)(commas(text));
/** A list as a browser prints it, cut at the commas that are not inside brackets. */
function commas(text: string): string[] {
  const out = [""];
  let depth = 0;
  for (const letter of text) {
    depth += letter === "(" ? 1 : letter === ")" ? -1 : 0;
    if (letter === "," && depth === 0) out.push("");
    else out[out.length - 1] += letter;
  }
  return out.map((one) => one.trim());
}
const TO: Record<string, Gradient["angle"]> = {
  "to top": 0, "to right": 90, "to bottom": 180, "to left": 270,
  // A browser names the side first. A contract names a corner as people do.
  "to right top": "to top right", "to right bottom": "to bottom right", "to left bottom": "to bottom left", "to left top": "to top left",
};
/**
 * A gradient repeated along its line, written out over the box as one that is not (0364): Figma has no repeated gradient. Its background may be
 * larger than the box and moved where it covers it: the box shows the same stripes, further along the line.
 */
function unrolled(inner: string, size: string, where: string, s: Record<string, string>): { angle: number; stops: { color: Rgba; at: number }[] } | string {
  const [bw, bh, pieces] = [pxOf(s["inline-size"] ?? ""), pxOf(s["block-size"] ?? ""), commas(inner)];
  const turn = /^(-?[\d.]+)deg$/.exec(pieces[0] ?? "");
  if (!bw || !bh || !turn) return "its gradient is repeated, which is written out only at an angle in degrees over a box of a known size";
  const [a, sizes] = [(Number(turn[1]) * Math.PI) / 180, size.split(" ")];
  const [tw, th] = [bw, bh].map((box, i) => ((one) => (/^(auto|cover)$/.test(one) ? box : /%$/.test(one) ? (parseFloat(one) / 100) * box : pxOf(one)))(sizes[i] ?? "auto"));
  const [px, py] = where.split(" ").map((one, i) => (/%$/.test(one) ? (parseFloat(one) / 100) * ([bw, bh][i]! - [tw, th][i]!) : pxOf(one)));
  if ([tw, th, px, py].some((n) => n === undefined) || px! > 0.01 || py! > 0.01 || px! + tw! < bw - 0.01 || py! + th! < bh - 0.01) return "its gradient is repeated on a background that does not cover its box";
  const [dx, dy, line] = [Math.sin(a), -Math.cos(a), (w: number, h: number) => Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a))];
  const [long, short] = [line(tw!, th!), line(bw, bh)];
  const offset = (bw / 2 - px! - tw! / 2) * dx + (bh / 2 - py! - th! / 2) * dy + (long - short) / 2;
  const stops = pieces.slice(1).map((stop) => /^(.+?\))(?: (-?[\d.]+)(%|px))?$/.exec(stop));
  const at = stops.map((stop, i) => (stop?.[2] !== undefined ? Number(stop[2]) * (stop[3] === "px" ? 1 : long / 100) : i === 0 ? 0 : i === stops.length - 1 ? long : NaN));
  const [tints, period] = [stops.map((stop) => cssColor(stop?.[1] ?? "")), at.at(-1)! - at[0]!];
  if (stops.length < 2 || tints.some((tint) => !tint) || at.some(Number.isNaN) || !(period > 0) || short / period > 200) return "its gradient is repeated in a way the tool does not write out";
  const out: { color: Rgba; at: number }[] = [];
  for (let k = Math.floor((offset - at.at(-1)!) / period); at[0]! + k * period <= offset + short; k++) at.forEach((one, i) => out.push({ color: tints[i]!, at: ((one + k * period - offset) / short) * 100 }));
  return { angle: ((Number(turn[1]) % 360) + 360) % 360, stops: piece(out) };
}
/** The stops of a line that runs past 0% and 100%, cut off there, with the colors the line has at the two cuts (0181). */
function piece(stops: { color: Rgba; at: number }[]): { color: Rgba; at: number }[] {
  const tint = (at: number): Rgba => {
    const after = stops.findIndex((stop) => stop.at > at);
    const [a, b] = [stops[(after < 0 ? stops.length : after) - 1] ?? stops[0]!, after < 0 ? stops.at(-1)! : stops[after]!];
    const share = b.at > a.at ? Math.min(1, Math.max(0, (at - a.at) / (b.at - a.at))) : 0;
    return Object.fromEntries((Object.keys(a.color) as (keyof Rgba)[]).map((key) => [key, a.color[key] + (b.color[key] - a.color[key]) * share])) as unknown as Rgba;
  };
  const round = (at: number) => Math.round(at * 100) / 100;
  return [{ color: tint(0), at: 0 }, ...stops.filter((stop) => stop.at > 0 && stop.at < 100).map((stop) => ({ ...stop, at: round(stop.at) })), { color: tint(99.999), at: 100 }];
}
/**
 * A box's backgrounds as a browser prints them, where each is a gradient along a line, "linear-gradient(90deg, rgb(...) 0%, rgb(...))",
 * or the plain one around the middle, "radial-gradient(rgb(...), rgb(...))".
 * A color with no place stands evenly between its neighbors, the first at 0% and the last at 100%, as CSS has it.
 */
function gradients(node: RawNode): Got {
  const [value, s] = [node.styles["background-image"] ?? "none", node.styles];
  const list: Background[] = [];
  // An `img` shows its picture over whatever background it has. As large as its box it is the same as covering it, where its shape is the box's.
  if (node.picture !== undefined) {
    const [[w, h], [across, down]] = [node.natural ?? [0, 0], [pxOf(s["inline-size"] ?? ""), pxOf(s["block-size"] ?? "")]];
    const shaped = across !== undefined && down !== undefined && Math.abs(w * down - h * across) <= Math.max(w, h);
    // One moved in its box is said by the reader's page as the piece that shows (0214).
    const piece = /^([\d.]+)% ([\d.]+)% at ([\d.]+)% ([\d.]+)%$/.exec(s["object-fit"] ?? "")?.slice(1).map(Number);
    const fit = piece ? pieceOf(piece.slice(0, 2), piece.slice(2)) : s["object-fit"] === "fill" && shaped ? "cover" : s["object-fit"];
    if (!piece && fit !== "cover" && fit !== "contain") return no(fit === "fill" ? "its picture is stretched out of its own shape" : `its picture is fitted in a way Figma has no word for (object-fit: ${fit})`);
    list.push({ hash: node.picture, fit: fit as Picture["fit"] });
  }
  for (const [nth, one] of [...commas(value).entries()].filter(([at, layer]) => layer !== "none" && !/^0(px|%)?( |$)/.test(nthOf(node.styles["background-size"] ?? "", at)))) { // a layer that is none, or sized at nothing, draws nothing (0154)
    const picture = /^url\(#([0-9a-f]{40})\)$/.exec(one)?.[1];
    // How a background is fitted is said per background, in the same order, and a shorter list is said again from its start, as CSS has it.
    const [size, again, where] = [s["background-size"] ?? "auto", s["background-repeat"] ?? "repeat", s["background-position"] ?? "0% 0%"].map((said) => nthOf(said, nth));
    // Larger than its box along the line it runs on, it shows a piece of itself (0181): how much larger, and how far in that piece starts.
    // A size in pixels is the share of the box those pixels are (0259): the browser gives a `calc` so.
    const share = size!.split(" ").map((one, i) => ((n, box) => (/px$/.test(one) && n !== undefined && box ? `${(n / box) * 100}%` : one))(pxOf(one), pxOf(s[i ? "block-size" : "inline-size"] ?? ""))).join(" ");
    const [spans, sits] = [/^([\d.]+)%(?: (?:([\d.]+)%|auto))?$/.exec(share), /^([\d.]+)% ([\d.]+)%$/.exec(where!)].map((found) => found?.slice(1).map((part) => Number(part ?? 100) / 100));
    const large = picture === undefined && spans && sits && spans.every((span) => span >= 1) && !spans.every((span) => span === 1) ? { spans, sits } : undefined;
    const repeated = /^repeating-linear-gradient\((.*)\)$/.exec(one)?.[1];
    if (repeated !== undefined) {
      const out = unrolled(repeated, size!, where!, s);
      if (typeof out === "string") return no(out);
      list.push(out);
      continue;
    }
    if (picture === undefined && !large && !/^(auto|cover|contain|100% 100%)$/.test(size!)) return no(`its gradient is sized in a way Figma has no word for (background-size: ${size})`);
    if (picture !== undefined) {
      // Figma puts a picture that covers or fits in the middle, and starts a tiled one at the top left. One that leaves no room shows a piece of itself (0214).
      const fit = (size === "cover" || size === "contain") && where === "50% 50%" ? size : size === "auto" && again === "repeat" ? "repeat"
        : spans && sits && /% .*%$/.test(size!) ? pieceOf(spans.map((one) => one * 100), sits.map((one) => one * 100)) : undefined;
      if (!fit) return no(`its picture is sized or placed in a way Figma has no word for (background-size: ${size}, background-repeat: ${again}, background-position: ${where})`);
      // A picture that fits leaves room free, and a browser repeats it there unless told not to. Figma shows it once. One that covers leaves no room.
      if (fit === "contain" && again !== "no-repeat") return no(`its picture fits in its box and is repeated in the room that leaves free, and Figma shows a picture that fits once (background-repeat: ${again})`);
      list.push({ hash: picture, fit });
      continue;
    }
    const [, shape, inner] = /^(linear|radial)-gradient\((.*)\)$/.exec(one) ?? [];
    if (inner === undefined) return no(`its background is not a picture of the bundle or a gradient along a line or around the middle (${one.length > 60 ? `${one.slice(0, 57)}...` : one})`);
    const pieces = commas(inner);
    const turn = /^(-?[\d.]+)deg$/.exec(pieces[0] ?? "");
    const angle = turn ? Number(turn[1]) : TO[pieces[0] ?? ""];
    // Anything said before the first color of a gradient around the middle moves it, sizes it or makes it a circle.
    if (shape === "radial" && !pieces[0]?.endsWith(")") && !/\) -?[\d.]+%$/.test(pieces[0] ?? "")) return no(`its gradient is not the plain one around the middle of the box (${pieces[0]})`);
    if (angle === undefined && /^(to |-?[\d.]+[a-z])/.test(pieces[0] ?? "")) return no(`its gradient runs ${pieces[0]}, which is not an angle in degrees, a side or a corner`);
    const stops = pieces.slice(angle === undefined ? 0 : 1).map((stop) => /^(.+?\))(?: (-?[\d.]+)(%|px))?$/.exec(stop));
    const tints = stops.map((stop) => cssColor(stop?.[1] ?? ""));
    // A place in pixels is the share of the gradient line it is, where the box's size is known and the gradient fills it (0352).
    const line = ((w, h, a) => (w && h && !large && shape === "linear" && typeof a === "number" ? Math.abs(w * Math.sin((a * Math.PI) / 180)) + Math.abs(h * Math.cos((a * Math.PI) / 180)) : NaN))(pxOf(s["inline-size"] ?? ""), pxOf(s["block-size"] ?? ""), angle ?? 180);
    const at = stops.map((stop, i) => (stop?.[2] !== undefined ? (Number(stop[2]) * (stop[3] === "px" ? 100 / line : 1)) : i === 0 ? 0 : i === stops.length - 1 ? 100 : undefined));
    if (stops.length < 2 || tints.some((tint) => !tint) || at.some((place) => Number.isNaN(place))) return no("its gradient has a color the tool does not read, or one whose place is not a percent");
    for (let i = 1; i < at.length; i++) {
      if (at[i] !== undefined) continue;
      const next = at.findIndex((place, j) => j > i && place !== undefined);
      at[i] = at[i - 1]! + (at[next]! - at[i - 1]!) / (next - i + 1);
    }
    const stopped = tints.map((tint, i) => ({ color: tint!, at: Math.max(at[i]!, ...at.slice(0, i).map((place) => place!)) }));
    const runs = typeof angle === "string" ? angle : (((Math.round((angle ?? 180) * 100) / 100) % 360) + 360) % 360;
    if (large) {
      const way = [90, 270, 180, 0].indexOf(shape === "radial" || typeof runs === "string" ? -1 : runs);
      const [along, across] = way < 2 ? [0, 1] : [1, 0];
      if (way < 0 || large.spans[across] !== 1) return no(`its gradient is sized in a way Figma has no word for (background-size: ${size})`);
      const [span, sit] = [large.spans[along]!, way % 2 ? 1 - large.sits[along]! : large.sits[along]!];
      const stops = piece(stopped.map((stop) => ({ ...stop, at: (1 - span) * sit * 100 + span * stop.at })));
      if (stops.some((stop) => stop.color.a > 0)) list.push({ angle: runs, stops }); // a piece that is transparent all along draws nothing (0259)
      continue;
    }
    // What lies under 0% or over 100% is outside the box, which shows the piece between (0224).
    const shown = stopped.some((stop) => stop.at < 0 || stop.at > 100) ? piece(stopped) : stopped;
    list.push(shape === "radial" ? { radial: true, stops: shown } : { angle: runs, stops: shown });
  }
  return got(backgroundText(list));
}
/** One CSS value in the one form its field is written in. A weight is a whole number: a contract takes no other. */
function written(field: string, value: string): Got {
  if (field === "font-family") return firstFamily(value) ? got(firstFamily(value)) : no("it has no font family");
  if (field === "font-weight") return /^[1-9]\d{0,3}$/.test(value) ? got(value) : no(`its weight is not a whole number (${value})`);
  if (field === "box-shadow") return shadows(value);
  if (field === "opacity") return /^\d*\.?\d+$/.test(value) ? got(num(Number(value))) : no(`its opacity is not a plain number (${value})`);
  const rgba = cssColor(value);
  if (field.endsWith("color")) return rgba ? got(color(rgba)) : no(`its color is not one the tool reads (${value})`);
  if (value === "normal" && field !== "font-size") return got(field === "line-height" ? value : "0px");
  const n = pxOf(value);
  return n !== undefined ? got(px(n)) : no(field.endsWith("radius") ? `its corner is not one radius in pixels (${value})` : `it is not in pixels (${value})`);
}
/** An element's width and its height as laid out, paddings and borders counted. Undefined where the browser gives none. */
function laidOut({ styles: s, ...node }: RawNode): (number | undefined)[] {
  return [["inline-size", "left", "right"], ["block-size", "top", "bottom"]].map(([size, ...sides]) => {
    const more = s["box-sizing"] === "border-box" ? [] : sides.flatMap((side) => [pxOf(s[`padding-${side}`] ?? ""), pxOf(sideWidth({ ...node, styles: s }, side))]);
    return [pxOf(s[size!] ?? ""), ...more].reduce<number | undefined>((sum, one) => (sum === undefined || one === undefined ? undefined : sum + one), 0);
  });
}
/**
 * A corner in percent: a share of the box as laid out, of its width across and of its height down.
 * Where both come to one number of pixels the corner is round, and that number is its radius.
 */
function corner(node: RawNode, value: string): Got {
  const laid = laidOut(node);
  const shares = value.split(" ");
  const [across, down] = laid.map((side, i) => {
    const share = shares[i] ?? shares[0]!;
    return !share.endsWith("%") ? pxOf(share) : side === undefined ? undefined : (side * Number(share.slice(0, -1))) / 100;
  });
  if (across === undefined || down === undefined) return no(`its corner is a share of a size the browser does not give (${value})`);
  return px(across) === px(down) ? got(px(across)) : no(`its corner is not round (${value} of a box ${px(laid[0]!)} wide and ${px(laid[1]!)} high)`);
}
/** The two sides an element is held by along one direction, with the size between them. */
const PAIRS = [["left", "right", "width"], ["top", "bottom", "height"]] as const;
/** Whether an element is turned where it stands in the layout, and the browser leaves the room it then covers, as Figma does (0233): not at all, by 180 degrees, or by 90 where it is a square or its margins make up the difference. */
const roomy = (node: RawNode, [x, y, by]: readonly number[]): boolean =>
  !lifted(node) && Math.hypot(x!, y!) < 0.05 && Math.abs(by! - Math.round(by! / 90) * 90) < 0.01 &&
  (Math.abs(by!) < 45 || Math.abs(by!) > 135 || node.styles[SPUN] === "1" || (([w = NaN, h = NaN]) => Math.abs(w - h) < 0.1)(laidOut(node)));
/**
 * How far an element is shifted across and down, and turned clockwise in degrees (0100), when a turn and a shift are all its `transform`, its
 * `rotate` and its `translate` do. The browser gives a transform as a matrix, its shift in pixels. The `translate` property keeps what was
 * written: pixels, or a share of the element's own size. A turn about another point than the middle is that turn about the middle and a shift.
 */
const shift = (node: RawNode): [number, number, number] | undefined => {
  const [said, spin, own] = [node.styles["transform"] ?? "none", node.styles["rotate"] ?? "none", laidOut(node)];
  const [a = NaN, b = NaN, c = NaN, d = NaN, e = NaN, f = NaN] = said === "none" ? [1, 0, 0, 1, 0, 0] : (/^matrix\((.*)\)$/.exec(said)?.[1] ?? "").split(", ").map(Number);
  // A transform that moves nothing is none beside a turn (0406).
  const spun = spin === "none" ? 0 : (said === "none" || [a, b, c, d, e, f].join() === "1,0,0,1,0,0") && /^-?[\d.]+deg$/.test(spin) ? parseFloat(spin) : NaN;
  if (!(Math.abs(a * a + b * b - 1) < 1e-4 && Math.abs(d - a) < 1e-4 && Math.abs(b + c) < 1e-4) || Number.isNaN(spun)) return undefined;
  const by = wrapped((Math.atan2(b, a) * 180) / Math.PI + spun);
  const [across = "0px", down = "0px", deep = "0px"] = (node.styles["translate"] ?? "none").split(" ").filter((one) => one !== "none");
  const moved = [across, down].map((value, axis) => (value.endsWith("%") ? ((own[axis] ?? NaN) * Number(value.slice(0, -1))) / 100 : (pxOf(value) ?? NaN)));
  const [x = NaN, y = NaN] = by === 0 ? [0, 0] : (node.styles["transform-origin"] ?? "").split(" ").map((one, axis) => (pxOf(one) ?? NaN) - (own[axis] ?? NaN) / 2);
  const [cos, sin] = [Math.cos((by * Math.PI) / 180), Math.sin((by * Math.PI) / 180)];
  const all = [e + moved[0]! + x - (x * cos - y * sin), f + moved[1]! + y - (x * sin + y * cos), by] as [number, number, number];
  return pxOf(deep) === 0 && !all.some(Number.isNaN) ? all : undefined;
};
/** Whether two equal sides, a size and auto margins on both hold an element that is out of the flow to the middle of its box. */
const amid = (node: RawNode, [start, end, size]: readonly [string, string, string]): boolean =>
  lifted(node) && pxOf(node.styles[size] ?? "") !== undefined && pxOf(node.styles[start] ?? "") !== undefined && node.styles[start] === node.styles[end] && [start, end].every((side) => node.styles[`margin-${side}`] === "auto");
/**
 * One side of an element that is out of the flow: its distance to that side of the box it is in, as the styles state it.
 * `up` is that box. The component's own element has none: where it stands is for whatever uses it.
 */
function inset(node: RawNode, field: string, up?: RawNode): Got {
  const s = node.styles;
  if (!up || !lifted(node)) return got("auto");
  // A box holds what is placed in it by a position of its own, or by a transform, a filter or the like: either way it is the box the element is placed
  // against, as Figma places a layer out of the layout against its frame (0395). Blade's loader stands over its button so.
  const holds = ["transform", "filter", "backdrop-filter", "perspective", "rotate", "scale", "translate"].some((prop) => (up.styles[prop] ?? "none") !== "none") ||
    /layout|paint|strict|content/.test(up.styles["contain"] ?? "") || /transform|perspective|filter|rotate|scale|translate/.test(up.styles["will-change"] ?? "");
  if (!holds && ((up.styles["position"] ?? "static") === "static" || s["position"] === "fixed")) return no(s["position"] === "fixed" ? "it is placed against the window" : "it is placed against an element further up, not the one it is in");
  const pair = PAIRS.find((one) => (one as readonly string[]).includes(field))!;
  const [start, end, size] = pair;
  const axis = size === "width" ? 0 : 1;
  // Held to the middle by its margins and moved from there besides, it is not in the middle, and no side says where it is.
  if (amid(node, pair)) return (shift(node)?.[axis] ?? 0) !== 0 ? no("it is held to the middle by auto margins and moved from there (a transform or a translate)") : got(field === start ? "center" : "auto");
  let [near, far] = [s[start] ?? "auto", s[end] ?? "auto"];
  if (near === "auto" && far === "auto") return no("it stands where it would in the flow: neither side is stated");
  // Half of its box in, and half of its own size back: it is held to the middle. The browser gives the way back in pixels; a margin
  // along that side takes it back too (0307).
  const given = near === "50%" ? (pxOf(s[`margin-${start}`] ?? "") ?? 0) : -(pxOf(s[`margin-${end}`] ?? "") ?? 0);
  const [half, back] = [(laidOut(node)[axis] ?? NaN) / 2, (shift(node)?.[axis] ?? NaN) + given];
  if ((near === "50%" && far === "auto" && Math.abs(back + half) < 0.01) || (near === "auto" && far === "50%" && Math.abs(back - half) < 0.01)) return got(field === start ? "center" : "auto");
  // At the far side less a length, and its own size back: it stands that length in from the far side (0376).
  const less = (side: string) => (side === "100%" ? 0 : ((m) => (m ? Number(m[1]) : undefined))(/^calc\(100% - ([\d.]+)px\)$/.exec(side)));
  if (near !== "auto" && far === "auto" && less(near) !== undefined && Math.abs(back + 2 * half) < 0.01) return field === start ? got("auto") : got(px(less(near)!));
  if (far !== "auto" && near === "auto" && less(far) !== undefined && Math.abs(back - 2 * half) < 0.01) return field === start ? got(px(less(far)!)) : got("auto");
  // With a size stated, one side places the element: the near one where both are stated. At 100% it is as large as its box, so the other side is as far out as this one is in.
  const turned = (side: string): string => (s[size] !== "100%" ? "auto" : pxOf(side) === undefined ? side : px(-pxOf(side)!));
  if ((s[size] ?? "auto") !== "auto") [near, far] = near !== "auto" ? [near, turned(near)] : [turned(far), far];
  const [value, sign] = field === start ? [near, 1] : [far, -1];
  const n = pxOf(value);
  if (value === "auto" || n === undefined) return value === "auto" ? got(value) : no(`its ${field} is ${value}`);
  // A margin in pixels is part of where it stands (0101): that of the side that places it, which with a size stated is one side for both.
  const [before, after] = [start, end].map((side) => pxOf(s[`margin-${side}`] ?? "") ?? 0) as [number, number];
  const sized = (s[size] ?? "auto") !== "auto";
  const margin = field === start ? (sized && s[start] === "auto" ? -after : before) : sized && s[start] !== "auto" ? -before : after;
  return got(px(n + margin + sign * (shift(node)?.[axis] ?? 0)));
}
/**
 * The order a box's parts are drawn in, bottom first, as CSS fixes it: a z-index below zero, then what has no position,
 * then what has a position, then a z-index above zero. `parts`: the box's parts in their own order, each with its element
 * where it has one of its own. In Figma the order of the layers is also where they stand, so the parts in the flow keep
 * their order, and each part that is out of the flow goes right over the last part that lies under it.
 * `over`: pairs where that puts a part over one it lies under in code.
 */
function stacking(box: RawNode, parts: { name: string; node?: RawNode }[]): { order: string; also: string; over: [string, string][] } {
  const level = (node?: RawNode): number => {
    if (!node || node === box) return 0;
    const placed = (node.styles["position"] ?? "static") !== "static";
    // A z-index counts on an element with a position, and on an item of a flex box or a grid.
    const z = placed || /flex|grid/.test(laysOut(box)) ? Number(node.styles["z-index"]) : NaN;
    return Number.isNaN(z) ? (placed ? 0.5 : 0) : z === 0 ? 0.5 : z;
  };
  const floats = (node?: RawNode): boolean => node !== undefined && node !== box && lifted(node);
  // In a reversed box the parts in the flow stand the other way round (0105).
  const all = parts.map((part, at) => ({ name: part.name, here: part.node !== undefined, at: reversed(box) && !floats(part.node) ? -at : at, rank: (reversed(box) ? -1 : 1) * ranked(box, part.node), level: level(part.node), floats: floats(part.node) }));
  const below = (a: (typeof all)[number], b: (typeof all)[number]): boolean => a.level < b.level || (a.level === b.level && (a.rank - b.rank || a.at - b.at) < 0);
  const order = all.filter((one) => !one.floats).sort((a, b) => a.rank - b.rank || a.at - b.at);
  const over: [string, string][] = [];
  for (const one of all.filter((each) => each.floats).sort((a, b) => (below(a, b) ? -1 : 1))) {
    const slot = order.reduce((last, other, i) => (below(other, one) ? i + 1 : last), 0);
    for (const other of order.slice(0, slot)) if (!below(other, one)) over.push([one.name, other.name]);
    order.splice(slot, 0, one);
  }
  const said = (some: typeof all) => (some.every((one, i) => one.at === i) ? "auto" : some.map((one) => one.name).join(" "));
  // One that is not there says nothing of the order (0211): it may as well stand by the one before it in the markup.
  const also = order.filter((one) => one.here);
  all.forEach((one, i) => void (one.here || also.splice(i === 0 ? 0 : also.indexOf(all[i - 1]!) + 1, 0, one)));
  return { order: said(order), also: said(also), over };
}
/**
 * After how many lines a text is cut off with an ellipsis: the number its lines are limited to, or one for a text that is kept
 * on one line and ends in an ellipsis. Either only cuts anything off where what is over is not shown.
 */
function clamp({ styles: s, text }: RawNode): Got {
  const cut = (s["overflow"] ?? "visible") !== "visible";
  const lines = s["-webkit-line-clamp"] ?? "none";
  if (/^[1-9]\d*$/.test(lines)) return cut ? got(lines) : no("its lines are limited, but what is over them still shows (overflow is visible)");
  // Words kept as written (pre) are one line only where they have no line break.
  return got(cut && s["text-overflow"] === "ellipsis" && (s["white-space"] === "nowrap" || (s["white-space"] === "pre" && !text.includes("\n"))) ? "1" : "none");
}
/** Other words a browser has for a look's word. That a flex box's items stretch is their size, so it reads as the start. */
const PLACED: Record<string, string> = { normal: "flex-start", stretch: "flex-start", start: "flex-start", "flow-start": "flex-start", end: "flex-end", "flow-end": "flex-end" };
const ALIAS: Record<string, Record<string, string>> = { "justify-content": { ...PLACED, stretch: "" }, "align-items": PLACED,
  // Each of these cuts off what sticks out of the box.
  overflow: { clip: "hidden", auto: "hidden", scroll: "hidden" },
};
/** Where a line of text stands in its box: `text-align`, with the direction the text runs in. Left, center or right, or the word as it is. */
function lineSide(s: Record<string, string>): string {
  const [said, rtl] = [s["text-align"] ?? "start", s["direction"] === "rtl"];
  return said === "start" ? (rtl ? "right" : "left") : said === "end" ? (rtl ? "left" : "right") : said;
}
/** A width that says "as wide as what is in it", and the elements a browser sizes that way in a plain block whatever their `display`. */
const SNUG = /^(fit|max|min)-content$/;
const CONTROL = /^(button|input|select|textarea)$/;
/**
 * A stated length as the whole box (0046, rules 1 to 3): under `content-box` its paddings and borders are added, once. Not to a minimum
 * of 0, which is none, and not to the width and height of an image or a drawing, which come as laid out. Undefined: `said` is no length in pixels.
 */
function entire(node: RawNode, field: string, said: string, laid = !field.includes("-")): number | undefined | { cant: string } {
  const [n, s] = [pxOf(said), node.styles];
  if (n === undefined) return undefined;
  // `laid`: the text is the element's own width or height, which for an image or a drawing the reader gives as laid out. A flex-basis is not.
  const asIs = (n === 0 && field.startsWith("min")) || s["box-sizing"] === "border-box" || ((node.svg !== undefined || node.tag === "img") && laid);
  const more = asIs ? [] : (field.endsWith("width") ? ["left", "right"] : ["top", "bottom"]).flatMap((side) => [pxOf(s[`padding-${side}`] ?? ""), pxOf(sideWidth(node, side))]);
  return more.some((one) => one === undefined) ? no("its size leaves out a padding or a border that is not in pixels") : more.reduce<number>((sum, one) => sum + one!, n);
}
/**
 * An item along its flex box (0046, rules 5, 6 and 9), told the same way for the item that is read and for the items beside it.
 * `text`: the length it states, which is its `flex-basis` where that is not `auto`, else its width or height. `length`: that as a whole box.
 * `held`: the length after the item's own minimum and maximum. `grows`: it is told to grow and has no length, or stands past the one it has.
 */
function flexed(item: RawNode, field: string) {
  const s = item.styles;
  const basis = s["flex-basis"] ?? "auto";
  const text = basis === "auto" ? (s[field] ?? "auto") : basis === "content" ? "auto" : basis.replace(/^0%$/, "0px");
  const [length, laid, told] = [entire(item, field, text, basis === "auto"), laidOut(item)[field === "width" ? 0 : 1], Number(s["flex-grow"]) > 0];
  if (typeof length !== "number") return { text, length, laid, held: undefined, grows: told, by: basis === "auto" ? field : "flex-basis" };
  const [low, high] = ["min", "max"].map((end) => entire(item, `${end}-${field}`, s[`${end}-${field}`] ?? ""));
  const held = Math.min(Math.max(length, typeof low === "number" ? low : 0), typeof high === "number" ? high : Infinity);
  return { text, length, laid, held, grows: told && laid !== undefined && laid > held + 0.5, by: basis === "auto" ? field : "flex-basis" };
}
/**
 * A size, held against the layout (0046, rule 10). `hug` for a width stands only where what is in the part does not stick out of it, and `fill` across a box only where the part is
 * as large as the room the box has inside its paddings and borders, margins counted. Not asked along a flex box (rules 7 and 9), in a grid, across a row that wraps (there an item fills its line, 0176), out of the flow, of a part with a minimum or a maximum there, or in a box that scrolls.
 */
function size(node: RawNode, field: string, whole: boolean, up?: RawNode): Got {
  const [read, s, axis, sides] = [sized(node, field, whole, up), node.styles, field === "width" ? 0 : 1, field === "width" ? ["left", "right"] : ["top", "bottom"]];
  if (!whole || !up || lifted(node) || !("value" in read) || (s[`max-${field}`] ?? "none") !== "none") return read;
  // The reader gives how far what lies in the part's flow runs past it: what stands outside it anyway is not in that number.
  // A text cut off with an ellipsis is as wide as it is laid out (0118): a layer of that width cuts its words the same way.
  const cut = clamp(node);
  if (read.value === "hug" && field === "width" && Number(s[OVER]) > 1) return "value" in cut && cut.value === "1" && laidOut(node)[0] !== undefined ? got(px(laidOut(node)[0]!)) : no("what is in it is wider than it is: it shrinks in its box, which a layer in Figma does not");
  const [laid, room] = [laidOut(node)[axis], laidOut(up)[axis]];
  const along = isFlex(up) && (field === "width") !== (up.styles["flex-direction"] ?? "").startsWith("column");
  if (read.value !== "fill" || along || wrapping(up) || isGrid(up) || laid === undefined || room === undefined || !/^(auto|0px)$/.test(s[`min-${field}`] ?? "auto") || /auto|scroll/.test(up.styles["overflow"] ?? "")) return read;
  const [outer, inner] = [sides.reduce((sum, side) => sum + (pxOf(s[`margin-${side}`] ?? "") ?? 0), laid), sides.reduce((sum, side) => sum - (pxOf(up.styles[`padding-${side}`] ?? "") ?? 0) - (pxOf(sideWidth(up, side)) ?? 0), room)];
  // Larger by just its own paddings and borders, under content-box, it is the size laid out (0346): a layer that fills takes its border inside.
  const own = s["box-sizing"] === "border-box" ? 0 : sides.reduce((sum, side) => sum + (pxOf(s[`padding-${side}`] ?? "") ?? 0) + (pxOf(sideWidth(node, side)) ?? 0), 0);
  return Math.abs(outer - inner) <= 1 ? read : own > 0 && Math.abs(outer - own - inner) <= 0.5 ? got(px(laid)) : no(`it would fill its box, and is laid out at ${px(laid)} in a room of ${px(inner)}`);
}
/**
 * A size, by the first nine rules of 0046. A length is the whole box's. Where nothing is stated the layout decides: `box` lays the part out.
 * It is the element above, or for a text with no element of its own, the element it is in.
 */
function sized(node: RawNode, field: string, whole: boolean, up?: RawNode): Got {
  const read = sizedBy(node, field, whole, up);
  // A box with nothing in its layout has nothing to hug: a field to type in, an empty element held open by its padding, or one whose every
  // element is not displayed or out of the layout with a side that is read (with none, Figma draws it in the layout: `lift` in the plugin). It is as large as the browser
  // laid it out. A frame in Figma that hugs nothing keeps the size it was made at, 100 (seen on 2026-12-10 on a first input drawn).
  const laid = laidOut(node)[field === "width" ? 0 : 1];
  const out = (child: RawNode) => !displayed(child) || (lifted(child) && PAIRS.some(([start, end]) => [start, end].some((side) => ((at) => "value" in at && at.value !== "auto")(inset(child, side, node)))));
  const hollow = whole && node.children.every(out) && node.text === "" && node.svg === undefined && node.tag !== "img" && displayed(node);
  return hollow && laid !== undefined && "value" in read && read.value === "hug" ? got(px(laid)) : read;
}
function sizedBy(node: RawNode, field: string, whole: boolean, up?: RawNode): Got {
  const s = node.styles;
  // An inline element takes no size, unless it is a drawing or an image. A drawing with no element of its own is as large as the svg element it is.
  const said = (whole || node.svg !== undefined) && (laysOut(node) !== "inline" || node.svg !== undefined || node.tag === "img") ? (s[field] ?? "") : "auto";
  if (field.includes("-")) {
    const limit = said === "auto" || said === "none" ? undefined : (entire(node, field, said) ?? no(`its ${field} is ${said}`));
    return limit === undefined ? got(field.startsWith("min") ? "0px" : "none") : typeof limit === "number" ? got(px(limit)) : limit;
  }
  // An image or a drawing comes with the size it is laid out at. Where it is not displayed that is none, and `codeLook` has given it the size it has
  // where it shows. One that no mount shows has none to give.
  if ((node.svg !== undefined || node.tag === "img") && !displayed(node) && s[SHOWN] === undefined) return no("it is not displayed in any combination (display: none, its own or of what holds it), so it is laid out at no size");
  const axis = field === "width" ? 0 : 1;
  // Only along a flex box does the layout give an element another size than it states: there it grows, or it shrinks.
  const along = (side: string) => (whole && up && isFlex(up) && !lifted(node) && (side === "width") !== (up.styles["flex-direction"] ?? "").startsWith("column") ? flexed(node, side) : undefined);
  const item = along(field);
  const [text, length] = item ? [item.text, item.length] : [said, entire(node, field, said)];
  if (typeof length === "object") return length;
  if (length !== undefined) {
    // A box that counts its padding and border in its size is never smaller than they are, and none is smaller than its own least size: one
    // that states less is as large as they make it.
    const sides = field === "width" ? ["left", "right"] : ["top", "bottom"];
    const inner = s["box-sizing"] === "border-box" ? sides.reduce((sum, side) => sum + (pxOf(s[`padding-${side}`] ?? "") ?? 0) + (pxOf(s[`border-${side}-width`] ?? "") ?? 0), 0) : 0;
    const least = Math.max(inner, pxOf(s[`min-${field}`] ?? "") ?? 0);
    if (!item && typeof length === "number" && length < least) return got(px(least));
    if (item?.laid === undefined || Math.abs(item.laid - item.held!) <= 0.5) return got(px(length));
    if (!item.grows) return no(`it states ${px(length)} and is laid out at ${px(item.laid)}: ${item.laid < item.held! ? "it shrinks in its box, which a layer in Figma does not" : "what is in it keeps it larger than that"}`);
  } else if (text !== "auto" && !SNUG.test(text)) {
    // A part out of the layout fills in Figma only where it is held to both sides (0070). One that is all of its box and is not held so has
    // the size the browser laid it out at.
    const laid = laidOut(node)[axis];
    const held = (field === "width" ? ["left", "right"] : ["top", "bottom"]).every((side) => ((at) => "value" in at && pxOf(at.value) !== undefined)(inset(node, side, up)));
    if (text === "100%" && up && lifted(node) && !held && laid !== undefined) return got(px(laid));
    return text === "100%" ? got("fill") : no(`its ${item?.by ?? field} is ${text}`);
  }
  // What is left has no length of its own, or grows past the one it has.
  // With an aspect-ratio, a size that is left open follows the other one. It is carried where that one is in pixels and the browser laid the part out as the ratio says.
  // Not where it is out of the layout and held to both sides along this size: it is stretched there (0294).
  const stretched = whole && lifted(node) && PAIRS.find((pair) => pair[2] === field)!.slice(0, 2).every((side) => (s[side] ?? "auto") !== "auto");
  const ratio = whole && !stretched ? /^(?:auto )?([\d.]+) \/ ([\d.]+)$/.exec(s["aspect-ratio"] ?? "") : null;
  if (ratio) {
    const [other, laid] = field === "width" ? ["height", laidOut(node)[0]] : ["width", laidOut(node)[1]];
    // The other size is the length the element states there, which along a flex box is its flex-basis (rule 5).
    // The other may be all of its box (0294): the ratio then gives the size laid out.
    if ((pxOf(along(other)?.text ?? s[other] ?? "") === undefined && (along(other)?.text ?? s[other]) !== "100%") || laid === undefined) return no(`its ${field} follows its ${other}, which is not in pixels (aspect-ratio: ${s["aspect-ratio"]})`);
    const given = Math.abs(pxOf(s["inline-size"] ?? "")! / pxOf(s["block-size"] ?? "")! - Number(ratio[1]) / Number(ratio[2])) < 0.005;
    return given ? got(px(laid)) : no(`its ${field} is not what its aspect-ratio gives: it is stretched, or what is in it pushes it (aspect-ratio: ${s["aspect-ratio"]})`);
  }
  // A part that is only as wide as what is in it, by its own word, hugs wherever it stands: nothing stretches it.
  const snug = SNUG.test(text);
  // Out of the flow, an element is as large as what is in it, unless both sides hold it.
  if (whole && lifted(node)) return got(!snug && PAIRS.find((pair) => pair[2] === field)!.slice(0, 2).every((side) => (s[side] ?? "auto") !== "auto") ? "fill" : "hug");
  const box = whole ? up : node;
  // An item of a grid fills its cell, or is as large as what is in it (0182).
  if (box && celled(box)) return got(whole && !snug && loose(((own) => (own === "auto" ? box.styles[field === "width" ? "justify-items" : "align-items"] : own))(s[field === "width" ? "justify-self" : "align-self"] ?? "auto")) && node.svg === undefined && node.tag !== "img" ? "fill" : "hug");
  const grid = box && laned(box);
  if (grid) return got(whole && !snug ? (grid.sizes.get(node)?.[(field === "height") === grid.column ? 0 : 1] ?? "hug") : "hug");
  if (box && runs(box)) return got("hug");
  if (box && isFlex(box)) {
    if (!whole) return got("hug");
    if (item) {
      if (!item.grows) return got("hug");
      // Figma draws layers that fill one frame evenly (0043). Where the browser did not, the size is not one the look has a word for.
      const shares = flow(box).filter((one) => flexed(one, field).grows).flatMap((one) => laidOut(one)[axis] ?? []);
      return Math.max(...shares) - Math.min(...shares) > 0.5 ? no("it fills its box unevenly with another part that fills it; in Figma such parts are even") : got("fill");
    }
    const self = /^(auto|normal)$/.test(s["align-self"] ?? "auto") ? (box.styles["align-items"] ?? "normal") : s["align-self"]!;
    // An auto margin across the box takes the room that is left, so nothing is stretched.
    const pushed = (field === "width" ? ["left", "right"] : ["top", "bottom"]).some((side) => s[`margin-${side}`] === "auto");
    return got(!snug && !pushed && /^(normal|stretch)$/.test(self) ? "fill" : "hug");
  }
  // In a plain block a block-level element fills the width, but for a form control: that is only as wide as what is in it, whatever its display.
  return got(field === "width" && (!whole || (BLOCKS.test(laysOut(node)) && !snug && !CONTROL.test(node.tag))) ? "fill" : "hug");
}

/** One field of an element, before any token is named. */
function plain(node: RawNode, field: string, whole = true, up?: RawNode): Got {
  const s = node.styles;
  if ((SIZES as readonly string[]).includes(field)) return size(node, field, whole, up);
  // Code has no word on the width a component is shown at (0050): it is mounted at the contract's. See `widths` in codeLook.
  if (field === SHOWN_WIDTH) return got("none");
  if ((INSETS as readonly string[]).includes(field)) return whole ? inset(node, field, up) : got("auto");
  // The order of a box's parts is told from the parts, where they are known: see codeLook.
  if (field === Z_ORDER) return got("auto");
  // A text that is as wide as its words has nothing to cut off, and a text Figma cuts off is no longer as wide as its words (0070).
  if (field === "line-clamp") return ((limit) => ("value" in limit && limit.value !== "none" && (s["max-width"] ?? "none") === "none" && same(size(node, "width", whole, up), got("hug")) ? got("none") : limit))(clamp(node));
  // A part is not displayed where its own element is not (0047). A text in its box's element is displayed with the box.
  if (field === "display") return got(whole && s["display"] === "none" ? "none" : "shown");
  if (field === COLUMNS) return got(celled(node) ?? "none");
  if (["flex-direction", "justify-content", "align-items"].includes(field) && celled(node)) return got(field === "flex-direction" ? "row" : "flex-start");
  const grid = field === "flex-direction" || field === "justify-content" || field === "align-items" ? lane(node) : undefined;
  if (grid) {
    if ("cant" in grid) return grid;
    if (field === "flex-direction") return got(grid.column ? "column" : "row");
    // Columns that are as wide as what is in them share the room a box has left. So do rows, in a box that states its height.
    const roomy = grid.column ? (s["height"] ?? "auto") !== "auto" : !same(size(node, "width", true, up), got("hug"));
    if (field === "justify-content" && grid.shares && roomy) return no(`its ${grid.column ? "rows" : "columns"} share the room that is left`);
    const said = field === "justify-content" ? grid.justify : grid.align;
    return WORDS[field]!.includes(PLACED[said] ?? said) ? got(PLACED[said] ?? said) : no(`its ${field === "justify-content" ? "tracks" : "items"} are placed in a way the look has no word for (${said})`);
  }
  // An auto margin takes the room that is left before justify-content does.
  if (field === "justify-content" && apart(node)) return got("space-between");
  if (field === "justify-content" && endedBy(node)) return got(endedBy(node)!);
  // A button puts its own text in the middle, from top to bottom: one with nothing else in its layout, whatever else is in it.
  if (field === "align-items" && !isFlex(node) && node.tag === "button" && (!flow(node).length || (runs(node) && (flow(node)[0]!.styles[LINED] || flow(node)[0]!.styles["vertical-align"] !== "baseline")))) return got("center");
  if (field === "align-items" && !isFlex(node) && runs(node)) return got(middled(node) ? "center" : topped(node) ? "flex-start" : "baseline");
  // A row of inline items is a line of text: where it stands in the box is said by text-align.
  if (field === "justify-content" && !isFlex(node) && runs(node)) {
    const at = { left: "flex-start", center: "center", right: "flex-end" }[lineSide(s)];
    return at ? got(at) : no(`its line of items is placed in a way a row in Figma has no word for (text-align: ${s["text-align"]})`);
  }
  if ((field === "justify-content" || field === "align-items") && laysOut(node) === "table-cell" && /^(middle|bottom)$/.test(s["vertical-align"] ?? "")) return no(`it is a table cell, which places what is in it by vertical-align (${s["vertical-align"]})`);
  if ((field === "justify-content" || field === "align-items") && !isFlex(node)) return stacks(node) || runs(node) || !flow(node).length ? got("flex-start") : no("its layout is not a row or a column");
  // An outline's dashes are read as a border's (0403); one of no width is at rest.
  if (field === "outline-style") return pxOf(s["outline-width"] ?? "0px") === 0 || /^(none|auto)$/.test(s["outline-style"] ?? "") ? got("solid") : WORDS[field]!.includes(s[field] ?? "") ? got(s[field]!) : no(`its outline is ${s[field]}`);
  if (field in WORDS && field !== "flex-direction" && field !== "border-style") {
    const said = field === "text-align" ? lineSide(s) : (ALIAS[field]?.[s[field] ?? ""] ?? s[field] ?? "");
    // Reversed, a box packs its items at the other end.
    const word = field === "justify-content" && reversed(node) && /^flex-(start|end)$/.test(said) ? (said === "flex-end" ? "flex-start" : "flex-end") : said;
    return WORDS[field]!.includes(word) ? got(word) : no(`its ${field} is ${s[field]}`);
  }
  // A row written right to left stands the other way round, as a reversed one does. Reversed and written right to left, it runs from the left again.
  const rtl = s["direction"] === "rtl" && (isFlex(node) ? !(s["flex-direction"] ?? "").startsWith("column") : runs(node));
  if (field === "flex-direction" && !isFlex(node)) return stacks(node) ? got("column") : flow(node).length && !runs(node) ? no("its layout is not a row or a column") : rtl ? no("its direction is reversed") : got("row");
  if (field === "flex-direction") return /-reverse$/.test(s[field] ?? "") !== rtl && !reversed(node) ? no("its direction is reversed") : got(s[field]?.startsWith("column") ? "column" : "row");
  if (field === "background-image") return gradients(node);
  // An outline with no line, or the browser's own, is no outline.
  if (field === "outline-width" && /^(none|auto)$/.test(s["outline-style"] ?? "none")) return got("0px");
  const side = /^border-(\w+)-width$/.exec(field)?.[1];
  const { lined, main } = lines(node);
  if (field === "border-style") {
    const styles = lined.map((one) => s[`border-${one}-style`] ?? "solid");
    if (styles.some((style) => style !== styles[0])) return no("its border sides differ in style");
    if (styles[0] !== undefined && styles[0] !== "solid" && lined.some((one) => sideWidth(node, one) !== sideWidth(node, lined[0]!))) return no(`its border is ${styles[0]}, with sides of different widths`);
    return got(styles[0] ?? "solid");
  }
  const own = (SIDE_COLORS as readonly string[]).indexOf(field);
  // One gradient draws sides of different colors, down the frame or across it.
  if ((own >= 0 || field === "border-color") && !bandsOf(INSETS.map((one) => (lined.includes(one) ? s[`border-${one}-color`] : undefined))))
    return no("its border differs in color from left to right, and from top to bottom too");
  // Two sides that meet in two colors: a browser joins them in a diagonal, and Figma draws each side to the corner (0045). Beside a hairline the joint is one.
  const wide = (one: string) => lined.includes(one) && (pxOf(sideWidth(node, one)) ?? 0) > 1;
  if ((own >= 0 || field === "border-color") && ["top", "bottom"].some((a) => ["left", "right"].some((b) => wide(a) && wide(b) && s[`border-${a}-color`] !== s[`border-${b}-color`])))
    return no("two of its sides that meet differ in color and are both wider than 1px: code joins them in a diagonal, and Figma draws each side to the corner");
  if (own >= 0 && !(lined.includes(INSETS[own]!) && !main.includes(INSETS[own]!))) return got("auto");
  const values = side ? [sideWidth(node, side)] : madeOf(node, field).map((prop) => s[prop] ?? "");
  if (field.endsWith("radius") && /^[\d.]+(px|%)( [\d.]+(px|%))?$/.test(values[0] ?? "") && values[0]!.includes("%")) return corner(node, values[0]!);
  const one = written(field, values[0] ?? "");
  const style = side ? s[`border-${side}-style`] : field === "outline-width" ? s["outline-style"] : "solid";
  if (side) return "value" in one && one.value !== "0px" && !WORDS["border-style"]!.includes(style ?? "") ? no("its border is not solid, dashed or dotted") : one;
  return "value" in one && one.value !== "0px" && !WORDS["outline-style"]!.includes(style ?? "") ? no("its outline is not solid, dashed or dotted") : one;
}
/** Reads one field of an element: the token when one gives the value, else the plain value, else why there is none. */
function reader(raw: RawLook): Read {
  const ids = new Map(Object.entries(raw.tokens).map(([id, token]) => [token.marker, id]));
  /** The token that gives one length of an element, when one does. */
  const tokenAt = (node: RawNode, prop: string): string | undefined => {
    const id = ids.get(node.marked[prop] ?? "");
    return id !== undefined && same(written("gap", raw.tokens[id]!.resolved), written("gap", node.styles[prop] ?? "")) ? id : undefined;
  };
  /**
   * The space between items next to each other, where it is the same between every two. A flex box's gap and the
   * margins on both sides add up, and so do margins in a line; in a plain block the two margins collapse, and the larger one counts.
   */
  /** The family, among those the machine does not have, that one of these elements names first: what is measured from its letters was measured in another font. */
  const standIn = (...nodes: (RawNode | null)[]) => (raw.missing ?? []).map(firstFamily).find((family) => nodes.some((one) => one && firstFamily(one.styles["font-family"] ?? "") === family));
  const spacing = (node: RawNode): Got => {
    if ((!isFlex(node) && !laned(node) && !stacks(node) && !runs(node)) || apart(node)) return got("0px");
    const [before, after] = along(node);
    const gap: [RawNode, string][] = isFlex(node) || laned(node) ? [[node, before === "margin-top" ? "row-gap" : "column-gap"]] : [];
    const [line, spaces]: [(RawNode | null)[], { n: number; token: string | undefined; grows: boolean }[]] = [lineup(node), []];
    // Between two neighbors: the box's gap, the margins they turn to each other, and in a line the room white space takes. The box's own words have no margin.
    const pairs = line.slice(1).map((next, i) => ({
      of: [...gap, ...(line[i] ? [[line[i], after] as [RawNode, string]] : []), ...(next ? [[next, before] as [RawNode, string]] : [])],
      lead: runs(node) ? ((next ? next.lead : node.textLead) ?? 0) : 0,
      deep: Math.min(...[line[i], next].map((one) => (one && laidOut(one)[before === "margin-top" ? 1 : 0]) ?? Infinity)),
    }));
    for (const pair of pairs.length ? pairs : [{ of: gap, lead: 0, deep: Infinity }]) {
      const parts = pair.of.map(([of, prop]) => ({ text: of.styles[prop] ?? "", n: pxOf((of.styles[prop] ?? "").replace(/^normal$/, "0px")), token: tokenAt(of, prop) }));
      if (pair.lead < 0) return no("the room white space takes between its items could not be measured");
      if (pair.lead && standIn(node, ...line)) return no(`the room white space takes between its items was measured in another font: this machine does not have ${standIn(node, ...line)}`);
      if (pair.lead) parts.push({ text: "", n: pair.lead, token: undefined });
      const left = line[pairs.indexOf(pair)] && laned(node)?.spill.get(line[pairs.indexOf(pair)]!);
      if (left) parts.push({ text: "", n: left, token: undefined });
      const odd = parts.find((part) => part.n === undefined);
      if (odd) return no(odd.text === "auto" ? "an item is pushed away by an auto margin" : `it is not in pixels (${odd.text})`);
      // Items that overlap have a gap under zero (0095). Margins that collapse: the largest over zero plus the one furthest under it.
      const ns = parts.map((part) => part.n!);
      const n = stacks(node) ? Math.max(0, ...ns) + Math.min(0, ...ns) : ns.reduce((sum, one) => sum + one, 0);
      // Figma draws an overlap only as deep as the thinner of the two items (seen on a probe drawn through the plugin, 2026-12-12).
      if (pair.deep < -n) return no(`its items overlap by ${px(-n)}, more than one of them is deep, and Figma draws no such overlap`);
      const givers = parts.filter((part) => part.n! > 0 && (!stacks(node) || part.n === n));
      const token = givers.every((giver) => giver.token === givers[0]!.token) && (givers.length === 1 || stacks(node)) ? givers[0]?.token : undefined;
      spaces.push({ n, token, grows: [line[pairs.indexOf(pair)], line[pairs.indexOf(pair) + 1]].some((one) => Number(one?.styles["flex-grow"] ?? 0) > 0) });
    }
    // Less room beside an item that grows to fill the row is taken up by that item (0350): the gap is the room the others keep.
    const most = mostOf(spaces.map((space) => String(space.n)));
    if (isFlex(node) && most !== undefined && spaces.every((space) => String(space.n) === most || (space.n < Number(most) && space.grows))) spaces.splice(0, spaces.length, ...spaces.filter((space) => String(space.n) === most));
    if (spaces.some((space) => space.n !== spaces[0]!.n)) return no("its items are not spaced evenly");
    const token = spaces.every((space) => space.token === spaces[0]!.token) ? spaces[0]?.token : undefined;
    return got(token === undefined ? px(spaces[0]?.n ?? 0) : `{${token}}`);
  };
  return (node, field, whole = true, up) => {
    if (!whole && field === "opacity") return got("1");
    const turned = field === "rotate" ? shift(node) : undefined;
    const by = field === "rotate" ? turned?.[2] : 0;
    if (by === undefined || (by !== 0 && !lifted(node) && !(up && roomy(node, turned!)))) return no(by === undefined ? "its transform is more than a turn and a shift" : "it is turned in the layout, where Figma makes room for the turned part");
    if (field === "rotate") return got(`${num(by)}deg`);
    if (field === "gap" && !celled(node)) return spacing(node);
    if (field === "gap") return ((room): Got => (room === "normal" ? got("0px") : ((token) => (token ? got(`{${token}}`) : pxOf(room) === undefined ? no(`it is not in pixels (${room})`) : got(px(pxOf(room)!))))(tokenAt(node, "column-gap"))))(node.styles["column-gap"] ?? "normal");
    // Only a row that wraps has lines, and room between them (0176).
    if (field === "flex-wrap") return got(wrapping(node) ? "wrap" : "nowrap");
    if (field === "row-gap" && ((!wrapping(node) && !celled(node)) || node.styles[field] === "normal")) return got("0px");
    // A border that is not there has no color, whatever the styles say.
    const edged = (EDGE as readonly string[]).includes(field) || (WIDTHS as readonly string[]).includes(field);
    const widths = edged ? WIDTHS.map((width) => plain(node, width)) : [];
    // A border is drawn as a whole or not at all: widths with no color are no border in Figma. So where its colors cannot be said, nothing of it can.
    const cant = widths.find((width) => "cant" in width) ?? (edged && !widths.every((width) => same(width, got("0px"))) ? [plain(node, "border-color"), ...SIDE_COLORS.map((side) => plain(node, side))].find((tint) => "cant" in tint) : undefined);
    if (cant || (widths.length && !(WIDTHS as readonly string[]).includes(field) && widths.every((width) => same(width, got("0px"))))) return cant ?? got(RESTING[field]!);
    // Nor has an outline that is not there a color or a distance.
    const line = field === "outline-color" || field === "outline-offset" ? plain(node, "outline-width") : got("");
    if ("cant" in line || line.value === "0px") return "cant" in line ? line : got(field === "outline-color" ? "transparent" : "0px");
    // A corner in percent is a share of the box's size. Words size the box where it has some in it and leaves a size open that no aspect-ratio closes.
    const open = ["width", "height"].filter((side) => pxOf(node.styles[side] ?? "") === undefined).length;
    const worded = field.endsWith("radius") && node.styles[field]?.includes("%") && (open === 2 || (open === 1 && (node.styles["aspect-ratio"] ?? "auto") === "auto"));
    const lent = worded ? standIn(...everyNode(node).filter((one) => one.text !== "")) : undefined;
    if (lent) return no(`its corner is a share of a size that was measured in another font: this machine does not have ${lent}`);
    const value = plain(node, field, whole, up);
    // A picture has to be one Figma takes as a fill, and small enough to send.
    for (const [, hash] of field === "background-image" && "value" in value ? value.value.matchAll(/url\(#([0-9a-f]{40})\)/g) : []) {
      const picture = raw.pictures?.[hash!];
      // Each reason is the true one: over the limit, read with no bytes, or not read at all.
      if (!picture?.bytes) return no(picture?.over ? `its picture is larger than ${PICTURE_LIMIT / 1024 / 1024} MB, and is not sent to Figma` : picture ? "its picture was read with no bytes" : "its picture was not read");
      if (!/^image\/(png|jpeg|gif)$/.test(picture.type)) return no(`its picture is a file Figma does not take as a fill (${picture.type})`);
    }
    if (field === "box-shadow" && "value" in value) return shadows(node.styles[field] ?? "none", node.marked[field], raw.tokens, false, rimmed(node));
    const props = madeOf(node, field);
    const id = ids.get(node.marked[props[0] ?? ""] ?? "");
    const token = id === undefined ? undefined : raw.tokens[id];
    if ("cant" in value || !token || props.some((prop) => node.marked[prop] !== token.marker)) return value;
    return same(written(field, token.resolved), value) ? got(`{${id}}`) : value;
  };
}

/** The first child element that fits one step of a selector, as STEP writes it. */
function step(parent: RawNode, selector: string): RawNode | undefined {
  if (!STEP.test(selector)) return undefined;
  if (selector.startsWith("[")) return parent.children.find((child) => child.mark !== undefined && markStep(...child.mark) === selector);
  const [path = "", n] = selector.replace(")", "").split(":nth-of-type(");
  const [tag, ...classes] = path.split(".");
  const nthOf = (child: RawNode): number => parent.children.filter((other) => other.tag === child.tag).indexOf(child) + 1;
  // Of several that have the classes, the first displayed (0263): a label for a screen reader with the same classes stood before the words.
  return ((all) => (n === undefined && classes.length ? all.find(displayed) : undefined) ?? all[0])(parent.children.filter((child) => (!tag || child.tag === tag) && classes.every((name) => child.classes.includes(name)) && (n === undefined || nthOf(child) === Number(n))));
}
/** Finds each part's element in one mount, or says why it has none. A text with no selector is in its parent's element. */
function place(list: FlatPart[], root: RawNode, spots = new Map<string, number>()): Placed {
  const found: Placed = new Map();
  for (const { name, parent, part } of list) {
    const above = parent === undefined ? undefined : found.get(parent)!;
    const selector = part.bindings?.code?.selector;
    // A component with no selector is found by who made the element: the first of its box made by that component, the second for the next such part (0167).
    const same = part.component === undefined || selector !== undefined ? [] : list.filter((one) => one.parent === parent && one.part.component === part.component && one.part.bindings?.code?.selector === undefined);
    const made = same.length && above && "value" in above ? above.value.children.filter((child) => child.made?.id === part.component) : [];
    const node = above && "value" in above ? (selector !== undefined ? step(above.value, selector) : spots.has(name) ? made.find((child) => child.made?.at === spots.get(name)) : made[same.findIndex((one) => one.name === name)]) : undefined;
    if (!above) found.set(name, got(root));
    else if ("cant" in above || (selector === undefined && (part.text !== undefined || part.svg !== undefined))) found.set(name, above);
    else found.set(name, node ? got(node) : no(same.length ? `nothing in code there is made by the component of ${part.component}` : selector === undefined ? "it has no selector in code" : `nothing in code matches "${selector}"`));
  }
  return found;
}
/**
 * The place of each part in what its box is given, for parts that one component makes (0193): one that shows nothing still has its place, so the
 * others stay who they are. Told from every mount together. Where it does not tell them apart there is none, and they are counted.
 */
function spotsOf(list: FlatPart[], raw: RawLook): Map<string, number> {
  const spots = new Map<string, number>();
  for (const first of list) {
    const same = list.filter((one) => one.parent === first.parent && one.part.component === first.part.component && one.part.bindings?.code?.selector === undefined);
    if (first.part.component === undefined || same.length < 2 || same[0] !== first) continue;
    const seen = raw.mounts.map(({ root }) => ((box) => (box && "value" in box ? box.value.children.flatMap((child) => (child.made && child.made.id === first.part.component ? [child.made.at ?? -1] : [])) : []))(root ? place(list, root).get(first.parent!) : undefined));
    const all = [...new Set(seen.flat())].sort((a, b) => a - b);
    if (all.length === same.length && seen.every((some) => new Set(some).size === some.length)) same.forEach((one, n) => spots.set(one.name, all[n]!));
  }
  return spots;
}
/** The code values a combination stands for, or why code cannot show it. */
function valuesOf(cell: Cell, component: CodeComponent, names: Map<string, string>, disabledProp: string): Got<Record<string, string>> {
  const values = restValues(component);
  for (const [name, option] of Object.entries(cell.values)) {
    const prop = enumsOf(component).find((one) => one.name === names.get(name));
    if (prop && !prop.options!.includes(option)) return no(`code has no option "${option}" for ${prop.name}`);
    if (prop) values[prop.name] = option;
  }
  return cell.state === DISABLED && !canDisable(component, disabledProp) ? no(`code has no ${disabledProp} prop`) : got(values);
}

/** Whether an element has padding, a background, a border or a shadow of its own: what a text cannot carry. */
const boxy = (node: RawNode): boolean =>
  ["background-color", ...WIDTHS, "outline-width", ...INSETS.map((side) => `padding-${side}`)].some((field) => !same(plain(node, field), got(field.endsWith("color") ? "transparent" : "0px"))) ||
  ["box-shadow", "background-image"].some((field) => (node.styles[field] ?? "none") !== "none");
// An outline of "auto" is the browser's own focus ring, not the component's.
/** Watched on a part's element and not carried: the name, the values that say nothing is there, the CSS properties when the name is not one. */
const rest = (...nothing: string[]) => (prop: string): [string, string[]] => [prop, nothing];
const WATCH: [string, string[], string[]?][] = [
  ["text-shadow", ["none"]], ["margin", ["0px"], INSETS.map((side) => `margin-${side}`)], ["transform", ["none"]],
  // A layer that hugs or has a size does not shrink in Figma, which is what 0 says, and 1 is what every element has.
  ["flex-wrap", ["nowrap"]], ["flex-basis", ["auto"]], ["flex-shrink", ["0", "1"]],
  ...["filter", "backdrop-filter", "clip-path", "mask-image", "border-image-source", "rotate", "scale", "translate", "contain", "-webkit-mask-box-image-source", "list-style-type"].map(rest("none")),
  ["mix-blend-mode", ["normal"]], ["background-blend-mode", ["normal"]], ["visibility", ["visible"]], ["writing-mode", ["horizontal-tb"]],
  // What the table of ordinary CSS found (0049). A block rests at `isolate`, and an image's clip margin at `content-box`.
  ["zoom", ["1"]], ["unicode-bidi", ["normal", "isolate", "embed", "plaintext"]], ["background-clip", ["border-box"]], ["background-origin", ["padding-box"]],
  ["background-attachment", ["scroll"]], ["overflow-clip-margin", ["0px", "content-box"]], ["content-visibility", ["visible"]], ["object-position", ["50% 50%"]],
  ["text-decoration-style", ["solid"]], ["align-content", ["normal", "stretch"]], ...["isolation", "scrollbar-width", "scrollbar-gutter", "column-count", "text-decoration-thickness"].map(rest("auto")),
];
/** Watched the same way, and handed down from an element to what is in it: each is named on the part where it starts. */
const HANDED: [string, string[]][] = [
  ["white-space", ["normal", "pre-wrap", "pre-line", "break-spaces"]], ["-webkit-text-fill-color", []], ["font-synthesis", ["weight style small-caps", "weight style small-caps position"]], ["font-stretch", ["100%"]],
  ["tab-size", ["8"]], ["hyphens", ["manual"]], ...["font-size-adjust", "text-emphasis-style", "text-combine-upright"].map(rest("none")), ...["-webkit-text-stroke-width", "text-indent", "word-spacing"].map(rest("0px")),
  ...["font-variation-settings", "font-feature-settings", "font-variant-numeric", "font-variant-caps", "font-palette", "word-break"].map(rest("normal")),
  ...["accent-color", "font-kerning", "font-optical-sizing", "text-underline-offset", "text-underline-position", "text-decoration-skip-ink", "line-break", "text-wrap-style", "image-rendering"].map(rest("auto")),
];

/** The element of the part above, when it has one. */
const above = (placed: Placed, parent: string | undefined): RawNode | undefined => {
  const up = parent === undefined ? undefined : placed.get(parent);
  return up && "value" in up ? up.value : undefined;
};
/** What code shows that the look does not carry: each line once, in the order it is first seen. */
function gapsOf(raw: RawLook, list: FlatPart[], flags: CodeProp[], names: Map<string, string>, component: CodeComponent, placeIn: (root: RawNode) => Placed, read: Read, offIn: (root: RawNode) => Set<string>, asShown: Shown, others?: Others): string[] {
  const lines = new Map<string, string>();
  const add = (line: string, key = line) => lines.has(key) || lines.set(key, line);
  // Every element gets the browser's ring once focus is asked of it: only a component that shows focus has a set with a focus state to miss it in (0222).
  const focused = stateChanges(raw)["focus-visible"];
  for (const { root, state } of raw.mounts) {
    const used = new Set(root ? [...placeIn(root).values()].map((where) => ("value" in where ? where.value : undefined)) : []);
    for (const { name, parent, part, part: { text } } of root ? list : []) {
      const where = placeIn(root!).get(name)!;
      // Nothing is watched on a part that is not displayed in this mount: what it has shows in the mounts where it does.
      if ("cant" in where || offIn(root!).has(name)) continue;
      const node = where.value;
      // A text with no selector has no element of its own: its parent's element is looked at under the parent's name.
      if (own({ parent, part })) {
        // A margin that became the gap of the box above is carried there.
        const up = above(placeIn(root!), parent);
        const items = up && (isFlex(up) || laned(up) || stacks(up) || runs(up)) && "value" in read(up, "gap") ? lineup(up) : [];
        // So is an auto margin that holds a part to the middle of its box. One rule for whatever leaves the watch as carried: the call that reads the
        // fact that carries it says so, here. A margin where `inset` reads `center`; a shift where, along each way it moves, the part's sides read values
        // and one of them is stated, which has the shift in it; a text kept on one line with an ellipsis where a text part reads this element's `line-clamp` as 1.
        const centered = PAIRS.filter((pair) => (amid(node, pair) || /^50%$/.test(node.styles[pair[0]] ?? node.styles[pair[1]] ?? "")) && same(inset(node, pair[0], up), got("center")));
        const held = (axis: number) => PAIRS[axis]!.slice(0, 2).map((side) => inset(node, side, up));
        // And a margin in pixels of a part out of the layout, along a pair with a side that reads a distance, which has the margin in it (0101).
        const placed = PAIRS.flatMap(([a, b], axis) => (lifted(node) && held(axis).some((one) => "value" in one && pxOf(one.value) !== undefined) ? [`margin-${a}`, `margin-${b}`] : [])).filter((one) => pxOf(node.styles[one] ?? "") !== undefined);
        const spent = [...(!items.includes(node) ? [] : along(up!).filter((_, side) => endedBy(up!) !== undefined || (side === 0 ? node !== items[0] : node !== items[items.length - 1]))), ...centered.flatMap(([a, b]) => [`margin-${a}`, `margin-${b}`]), ...placed];
        const shifted = up !== undefined && lifted(node) && [0, 1].every((axis) => shift(node)?.[axis] === 0 || (shift(node) !== undefined && held(axis).every((one) => "value" in one) && held(axis).some((one) => "value" in one && one.value !== "auto")));
        const clamped = list.some((one) => one.part.text !== undefined && placeIn(root!).get(one.name) === where && same(read(node, "line-clamp", own(one)), got("1")));
        const wraps = isFlex(node) && (node.styles["flex-wrap"] ?? "nowrap") !== "nowrap";
        for (const [prop, nothing, from = [prop]] of part.component === undefined ? [...WATCH, ...HANDED] : WATCH.filter(([prop]) => /^(margin|transform)$/.test(prop))) {
          // A box with several backgrounds has a blend mode for each: "normal, normal" says as little as one.
          const value = from.filter((one) => !spent.includes(one)).map((one) => node.styles[one]).find((one) => one !== undefined && !one.split(", ").every((each) => nothing.includes(each)));
          // A shift of an element that is out of the flow is carried in its sides. What is said to a flex box or to its items says nothing elsewhere,
          // and a flex-basis the size is read from (0046) is carried there.
          const moot = (/^(transform|translate|rotate)$/.test(prop) && (shifted || (up !== undefined && shift(node) !== undefined && roomy(node, shift(node)!)))) || (prop === "flex-wrap" && (!isFlex(node) || wrapping(node))) ||
            (/^flex-(basis|shrink)$/.test(prop) && !(up && isFlex(up) && inFlow(node))) || (prop === "flex-basis" && /^(0%|content|[\d.]+px)$/.test(value ?? "")) ||
            // A marker shows on a list item only. Where a box's lines stand matters where it has lines (a grid says it as its tracks). A text kept on one line that ends in an ellipsis
            // is carried as cut off. A fill color for the letters that is their color says nothing, and a tab shows only in words kept as written.
            (prop === "list-style-type" && laysOut(node) !== "list-item") || (prop === "align-content" && (isGrid(node) || (isFlex(node) && !wraps) || (wraps && value === node.styles["align-items"]))) ||
            (prop === "white-space" && clamped) || (prop === "-webkit-text-fill-color" && value === node.styles["color"]) || (prop === "tab-size" && !/^(pre|break)/.test(node.styles["white-space"] ?? "")) ||
            (HANDED.some(([one]) => one === prop) && up?.styles[prop] === value);
          if (value !== undefined && !moot) add(`${name}: ${prop} is not carried (${value.length > 80 ? `${value.slice(0, 77)}...` : value})`, `${name}: ${prop}`);
        }
        // A drawing takes no outline (0326): it is named.
        if (node.svg !== undefined && !/^(none|auto)$/.test(node.styles["outline-style"] ?? "none") && (pxOf(node.styles["outline-width"] ?? "") ?? 0) > 0) add(`${name}: outline is not carried (${node.styles["outline-width"]} ${node.styles["outline-style"]})`, `${name}: outline`);
        // One item that stands elsewhere across its box than the others, where it has no box of its own for it (0172).
        const [self, all] = [node.styles["align-self"] ?? "auto", up?.styles["align-items"] ?? "normal"];
        const room = up && isFlex(up) && inFlow(node) ? acrossIn(up) : undefined;
        if (room !== undefined && !/^(auto|normal|stretch)$/.test(self) && (PLACED[self] ?? self) !== (PLACED[all] ?? all) && (laidOut(node)[along(up!)[0] === "margin-top" ? 0 : 1] ?? room) < room - 0.5) add(`${name}: align-self is not carried (${self})`, `${name}: align-self`);
        // What is in another component is its own contract's (0167). Its words are the part's, and an instance has the same ones in every variant.
        if (part.component !== undefined) {
          const said = partFor(node.made, new Map(component.props.map((prop) => [marker(prop.name, component), [...names].find(([, code]) => code === prop.name)?.[0] ?? prop.name])), others);
          for (const [prop, words] of Object.entries(said?.texts ?? {})) if (JSON.stringify(words) !== JSON.stringify(part.texts?.[prop] ?? "")) add(`${name}: its ${prop} says other words in some combinations, and an instance in Figma has the part's in all of them`);
          for (const given of node.made?.dressed ?? []) add(`${name}: it is given a ${given} of its own, and what that changes is not carried`);
          const lost = node.made ? unnamed(node.made, others) : [];
          if (lost.length) add(`${name}: it is given elements in ${lost.join(", ")}, which its instance in Figma does not have`);
          continue;
        }
        // The gap between the lines of a row that wraps is the one across its direction. The look's gap is the one along it.
        const across = along(node)[0] === "margin-top" ? "column-gap" : "row-gap";
        if (wraps && !wrapping(node) && !/^(normal|0px)$/.test(node.styles[across] ?? "normal")) add(`${name}: ${across} between its lines is not carried (${node.styles[across]})`);
        if (node.styles["display"] === "contents") add(`${name}: it has no box of its own in code (display: contents), and is read as one`);
        if (Number(node.styles[PIECES]) > 1 && boxy(node)) add(`${name}: it breaks over ${node.styles[PIECES]} lines in code, each piece with the padding, background or border, which is not carried`);
        // A token is in a shadow where one whole value of it, a color or a length, is that token's marker, and is not what the styles have there.
        const [plainly, marked] = [node.styles, node.marked].map((styles) => (styles["box-shadow"] ?? "").match(/[\w-]+\([^)]*\)|[^\s,]+/g) ?? []);
        // Where the shadow as read has the token in fewer places (0249: an inner shadow's spread).
        const carried = ((read) => ("value" in read ? tokensIn(read.value) : []))(shadows(node.styles["box-shadow"] ?? "none", node.marked["box-shadow"], raw.tokens, false, rimmed(node)));
        const lent = Object.entries(raw.tokens).filter(([id, token]) => token.type !== "color" && marked!.filter((value, i) => value === token.marker && value !== plainly![i]).length > carried.filter((one) => one === id).length).map(([id]) => id);
        if (lent.length) add(`${name}: its shadow takes ${lent.join(", ")} in code, and a token in a shadow is not carried: the shadow has the plain value`);
        if (focused && state === "focus-visible" && node.styles["outline-style"] === "auto" && pxOf(node.styles["outline-width"] ?? "")) add(`${name}: the browser draws its own focus ring around it (outline: auto), which is not the component's`);
        if (node.styles["position"] === "relative" && INSETS.some((side) => (node.styles[side] ?? "auto") !== "auto")) add(`${name}: it is moved from its place (position: relative), which is not carried`);
        if (text !== undefined && parent !== undefined && boxy(node)) add(`${name}: it has padding, a background, a border or an outline in code, which a text cannot carry`);
        if (part.svg !== undefined && !/^(none)?$/.test(node.styles["box-shadow"] ?? "")) add(`${name}: the shadow of its box is not carried: it is a drawing`);
        if (node.styles["dsc-first-letter"]) add(`${name}: its first letter has styles of its own (::first-letter: ${node.styles["dsc-first-letter"]}), which are not carried`);
        if (node.tag === "img" && node.picture === undefined) add(`${name}: its picture is no file of the bundle, and is not carried`);
        if (node.inner) add(`${name}: its words have elements in them, whose own styles are not carried (${node.inner.join(", ")})`, `${name}: inner`);
        if (isPseudo(node.tag) && !node.styles["content"]?.startsWith('"')) add(`${name}: its content is not words, and is not carried (${node.styles["content"]})`, `${name}: content`);
      }
      if (text === undefined) continue;
      const [wanted, said] = typeof text === "string" ? [text, `"${node.text}", not "${text}"`] : [marker(names.get(text.prop) ?? text.prop, component), `not the ${text.prop} prop`];
      if ((typeof text === "string" ? unmarked(node.text, component) : node.text) !== wanted) add(`${name}: its text in code is ${said}`);
      else if (typeof text === "string" && component.props.some((prop) => prop.type === "text" && node.text !== marker(prop.name, component) && node.text.includes(marker(prop.name, component)))) add(`${name}: it shows a text prop's words among others, which a text property cannot carry: the set shows "${text}" there`);
    }
    const inner = new Set(root ? list.flatMap(({ name, part }) => ((where) => (part.component !== undefined && "value" in where ? everyNode(where.value) : []))(placeIn(root).get(name)!)) : []);
    for (const node of everyNode(root)) if (!used.has(node) && !inner.has(node)) add(`an element has no part: ${[node.tag, ...node.classes.slice(0, 1)].join(".")}`);
  }
  for (const { name: flag } of flags) {
    const both = pairs(raw, (mount) => mount.flip === flag);
    // What switching it does, part by part: a line for each field it changes and for a part it takes away, "" for a part it brings and for one under a part that is gone.
    // A part the prop shows is carried by that, so it gets no line. What the prop changes besides, on the box around it and on the parts beside it, does.
    const found = both.flatMap(([unflipped, flipped]) => list.flatMap(({ name, fields, parent, part }) => {
      if (names.get(part.visible?.prop ?? "") === flag) return [""];
      const [a, b, up] = [placeIn(unflipped).get(name)!, placeIn(flipped).get(name)!, placeIn(flipped).get(parent ?? name)!];
      if ("cant" in a || "cant" in b) return "cant" in a ? ("cant" in b ? [] : [""]) : ["cant" in up ? "" : `switching it takes ${name} away, which the look does not carry`];
      const at = (root: RawNode, node: RawNode, field: string) => asShown(node, root, field, { parent, part });
      // The room between items is nothing where the prop leaves one item: a margin under the last of them went with it.
      const alone = "value" in b && lineup(b.value).length < 2;
      const changed = fields.filter((field) => !(/^(row-)?gap$/.test(field) && alone) && !same(at(unflipped, a.value, field), at(flipped, b.value, field)));
      return changed.map((field) => `it changes ${field} of ${name}, which a true/false property cannot carry`);
    }));
    const called = textOf(flag) === undefined ? flag : ([...names].find(([, code]) => code === flag)?.[0] ?? flag);
    for (const what of both.length && !found.length ? ["switching it changes nothing the look carries"] : found.filter(Boolean)) add(`${called}: ${what}`);
    if (found.some((what) => what.startsWith("it changes"))) add(`${called}: to carry what it changes, make it a variant in the contract ("kind": "VARIANT" under its bindings.figma)`);
  }
  return [...lines.values()];
}

/** An element with nothing in it that paints nothing (0271). */
const blank = (node: RawNode): boolean =>
  !node.children.length && node.text === "" && node.svg === undefined && /^(rgba\(0, 0, 0, 0\)|transparent)?$/.test(node.styles["background-color"] ?? "") &&
  ["background-image", "mask-image", "clip-path", "box-shadow"].every((prop) => /^(none)?$/.test(node.styles[prop] ?? "")) && ["top", "right", "bottom", "left"].every((side) => /^(0px)?$/.test(node.styles[`border-${side}-width`] ?? ""));
/** An element of the default combination at rest. `visible`: the true/false prop it is there for. `added`: its place among its tag in the flip mount that brought it. */
type Seen = { node: RawNode; children: Seen[]; visible?: { prop: string }; added?: number; late?: boolean; stays?: string[]; also?: string[] };
const seen = (node: RawNode, more: Partial<Seen> = {}): Seen => ({ node, children: node.children.map((child) => seen(child)), ...more });
/**
 * Merges a flip mount's element into the tree, in place. What is there only with the prop on is shown by it, and `late` says whether it
 * stands after its box's own words in that mount. What a prop that rests on hides is left out: no part can say so. So is what the prop
 * brings and the styles do not display in its mount: a layer that a property shows cannot also be hidden.
 * An element whose classes change with the prop is still that element. Tag by tag: where both mounts have as many, each is the one at its
 * place; else the one with its classes, in order, and for what is left the first that shares a class with it. `stays` holds the classes
 * the element has in every mount, which is what it can be told by.
 */
function mergeFlip(into: Seen[], from: RawNode, prop: string | undefined, restsOn: boolean): void {
  const flipped = from.children;
  const twins = new Map<RawNode, Seen>();
  // With no prop, the mount is another option's (0084): what an option before it brought may be there again, and another drawing is another element.
  // A box cut to a shape is the same element in another shape (0230).
  // Two options that each bring a drawing with the same classes bring one part, which shows another drawing for each (0180).
  // What an option before it brought is the same element only where they share a class (0263): a label another option hides stood in for an icon.
  // The same shapes in another paint, where they share a class, are one drawing too (0373).
  const unpainted = (markup = "") => markup.replace(/ (?:fill|stroke|stop-color)(?:-opacity)?="[^"]*"/g, "");
  const alike = (one: Seen | undefined, node: RawNode) => (one && (prop !== undefined || !one.added || !one.node.classes.length || one.node.classes.some((name) => node.classes.includes(name))) && (prop !== undefined || node.tag !== "svg" || one.node.svg === node.svg || (one.node.classes.some((name) => node.classes.includes(name)) && unpainted(one.node.svg) === unpainted(node.svg)) || (one.added && !one.visible && one.node.svg && node.svg && node.classes.length && one.node.classes.join(" ") === node.classes.join(" "))) ? one : undefined);
  for (const tag of new Set(flipped.map((node) => node.tag))) {
    // An element has one ::before and one ::after: one another prop brought is this one (0310).
    const [was, is] = [into.filter((one) => (!one.added || (prop === undefined && !one.visible) || (prop !== undefined && (one.visible === undefined || one.visible.prop === prop)) || tag.startsWith("::")) && one.node.tag === tag), flipped.filter((node) => node.tag === tag)];
    const free = (one: Seen) => ![...twins.values()].includes(one);
    let next = 0;
    for (const node of is) {
      const twin = alike(was.length === is.length ? was[is.indexOf(node)] : was.find((one, i) => i >= next && one.node.classes.join(" ") === node.classes.join(" ")), node);
      if (twin) next = was.indexOf(twins.set(node, twin).get(node)!) + 1;
    }
    // Else the one it shares the most classes with: a class every element has (a reset) tells nothing.
    const shared = (one: Seen, node: RawNode) => one.node.classes.filter((name) => node.classes.includes(name)).length;
    for (const node of is) if (!twins.has(node)) ((twin) => twin && twins.set(node, twin))(was.filter((one) => free(one) && alike(one, node) && shared(one, node)).sort((a, b) => shared(b, node) - shared(a, node))[0]);
  }
  let at = 0;
  const kept = new Set<Seen>();
  for (const node of flipped) {
    const twin = twins.get(node);
    if (twin) twin.stays = (twin.stays ?? twin.node.classes).filter((name) => node.classes.includes(name));
    // The same element with other words: where they are another prop's, it gets a part for that prop too (0085).
    if (twin && node.text !== twin.node.text && !(twin.also ??= []).includes(node.text)) twin.also.push(node.text);
    if (twin) mergeFlip(twin.children, node, prop, restsOn);
    else if (!restsOn && displayed(node)) into.splice(at++, 0, seen(node, { added: flipped.filter((other) => other.tag === node.tag).indexOf(node) + 1, ...(prop === undefined ? {} : { visible: { prop } }), late: flipped.indexOf(node) >= wordsAt(from) }));
    if (twin) at = into.indexOf(twin) + 1;
    if (twin) kept.add(twin);
  }
  if (restsOn && prop !== undefined) for (const one of into) if (!one.added && !kept.has(one)) one.visible ??= { prop };
}

/** `names` maps contract prop name to code prop name. */
export function proposeAnatomy(raw: RawLook, component: CodeComponent, names: Map<string, string>, others?: Others): Anatomy {
  const atRest = raw.mounts.filter((mount) => mount.state === REST && variantKey(mount.values) === variantKey(restValues(component)));
  const base = atRest.find((mount) => mount.flip === undefined)?.root;
  if (!base) return { root: {} };
  const tree = seen(base);
  const contractName = (code: string): string => [...names].find(([, value]) => value === code)?.[0] ?? code;
  const restsOn = (flip: string): boolean => component.props.find((prop) => prop.name === flip)?.default === true;
  for (const { flip, root } of atRest) if (flip !== undefined && !flip.includes(",") && root) mergeFlip(tree.children, root, contractName(flip), restsOn(flip));
  // What one other option of a choice brings is a part too (0084), where a class of its own tells it from the elements beside it.
  const rest = restValues(component);
  // And what two or more options bring together, nearest first (0299): a class a compiler made for a color and a size together.
  const away = (values: Record<string, string>) => Object.keys(rest).filter((key) => values[key] !== rest[key]).length;
  const near = [...raw.mounts].filter((mount) => away(mount.values) > 0).sort((a, b) => away(a.values) - away(b.values));
  for (const { state, flip, root } of near) if (root && state === REST && flip === undefined) mergeFlip(tree.children, root, undefined, false);
  // Then with one true/false prop on too: what they bring is shown by that prop (0344).
  for (const { state, flip, root } of near) if (root && state === REST && flip !== undefined && !flip.includes(",")) mergeFlip(tree.children, root, contractName(flip), restsOn(flip));
  // So is what a state brings to the component at rest (0178): a focus ring that is an element of its own.
  for (const { state, flip, values, root } of raw.mounts) if (root && state !== REST && flip === undefined && variantKey(values) === variantKey(rest)) mergeFlip(tree.children, root, undefined, false);
  /** The text an element shows when a text prop is all of it, to the prop's contract name. */
  const textProps = new Map(component.props.filter((prop) => prop.type === "text").map((prop) => [marker(prop.name, component), contractName(prop.name)]));
  const used = new Set(["root"]);
  const unique = (name: string): string => {
    for (let n = 2, first = name; used.has(name); n++) name = `${first}-${n}`;
    used.add(name);
    return name;
  };
  /** One element as a part. `everywhere` is the same element in every mount. Only the root has no selector. */
  const partOf = (one: Seen, name: string, everywhere: RawNode[], selector?: string): Part => {
    const prop = textProps.get(one.node.text);
    const text = prop === undefined ? unmarked(one.node.text, component) : { prop };
    // An element that another contract's component made is that component (0167), and what is in it is that contract's.
    const made = selector === undefined ? undefined : partFor(one.node.made, textProps, others);
    // Words it is given in some combinations alone, where a property of its own says whether it is (0236), are the part's too.
    for (const other of made ? everywhere : []) if (other.made?.id === made!.component) for (const [prop, words] of Object.entries(partFor(other.made, textProps, others)?.texts ?? {})) if (made!.texts?.[prop] === undefined) made!.texts = { ...made!.texts, [prop]: words };
    if (made) return { ...made, ...(one.node.made!.slot === undefined ? {} : { slot: contractName(one.node.made!.slot) }), ...(one.visible ? { visible: one.visible } : {}), bindings: { code: { selector: selector! } } };
    // An svg element is one drawing. When the component itself is one, its frame holds the drawing. So is an element that draws nothing here and is
    // a box cut to a drawing in another mount (0271): a check box's tick.
    const svg = one.node.svg ?? (blank(one.node) ? everywhere.find((other) => other.svg?.includes(" data-cut="))?.svg : undefined);
    if (svg !== undefined) return selector === undefined ? { parts: { [unique("svg")]: { svg } } } : { svg, ...(one.visible ? { visible: one.visible } : {}), bindings: { code: { selector } } };
    const head = { ...(one.visible ? { visible: one.visible } : {}), ...(selector === undefined ? {} : { bindings: { code: { selector } } }) };
    // An element with a size of its own is a box too: its text sits somewhere in it.
    const fixed = (node: RawNode) => node.styles["display"] !== "inline" && ["width", "height"].some((side) => pxOf(node.styles[side] ?? "") !== undefined);
    // So is one that places its own words: a flex box or a grid that does not start them at the start. A text has no field for that.
    const places = (node: RawNode) => (isFlex(node) || isGrid(node)) && ["justify-content", "align-items"].some((prop) => !/^(normal|stretch|start|fl(ex|ow)-start|baseline)$/.test(node.styles[prop] ?? "normal"));
    if (selector !== undefined && text !== "" && !one.children.length && ![one.node, ...everywhere].some((node) => boxy(node) || fixed(node) || places(node))) return { text, ...head };
    const parts: Record<string, Part> = {};
    const words = () => text !== "" && (parts[unique(prop !== undefined && selector === undefined ? prop : `${name}-text`)] = { text });
    // The element's own words stand where the browser shows them among its children, in a mount that has each child: after those that come
    // before the words there, and before the rest. For an element a prop brings, that mount is the one with the prop on.
    const late = (child: Seen): boolean => child.late ?? one.node.children.indexOf(child.node) >= wordsAt(one.node);
    for (const child of [...one.children.filter((each) => !late(each)), null, ...one.children.filter(late)]) {
      if (!child) {
        words();
        continue;
      }
      // The one step that tells it from its siblings: its tag, else its tag and a class of its own, else its tag and its place in the mount it is read from.
      const [tag, classes] = [child.node.tag, child.stays ?? child.node.classes];
      const twins = one.children.filter((other) => other.node.tag === tag);
      const ownOf = (it: Seen) => (it.stays ?? it.node.classes).find((one) => /^[A-Za-z_][\w-]*$/.test(one) && !twins.some((other) => other !== it && other.node.classes.includes(one)));
      const own = ownOf(child);
      // Without a class of its own, what an option brings is told by its place where every other one of its tag has a class of its own (0287).
      if (child.added && !child.visible && twins.length > 1 && own === undefined && !twins.every((other) => other === child || ownOf(other) !== undefined)) continue;
      // Its tag alone only where no mount has another of its tag beside it (0344): else a class it has that only it has there, where it has one, before its place.
      const crowded = twins.length > 1 || everywhere.some((node) => node.children.filter((other) => other.tag === tag).length > 1);
      const lone = crowded ? classes.find((name) => /^[A-Za-z_][\w-]*$/.test(name) && everywhere.every((node) => node.children.filter((other) => other.tag === tag && other.classes.includes(name)).length <= 1)) : undefined;
      const named = twins.length === 1 ? (lone ?? own) : (own ?? lone);
      const to = !crowded ? tag : named !== undefined ? `${tag}.${named}` : `${tag}:nth-of-type(${child.added ?? twins.filter((other) => !other.added).indexOf(child) + 1})`;
      const other = partFor(child.node.made, textProps, others) && others!.contracts.get(child.node.made!.id);
      const childName = unique((other && stemOf(other.name)) || (textProps.get(child.node.text) ?? tag.replace("::", "")));
      parts[childName] = partOf(child, childName, everywhere.flatMap((node) => step(node, to) ?? []), to);
      // None of them is tied to a true/false property: a layer that a property shows cannot be hidden where the property is on.
      for (const other of typeof parts[childName]!.text === "object" && !child.visible ? (child.also ?? []).flatMap((words) => textProps.get(words) ?? []) : []) parts[unique(other)] = { text: { prop: other }, bindings: { code: { selector: to } } };
    }
    return { ...head, ...(Object.keys(parts).length ? { parts } : {}) };
  };
  return { root: partOf(tree, "root", raw.mounts.flatMap((mount) => mount.root ?? [])) };
}

/** Each drawing of an anatomy with its markup as code shows it, in the first mount that has it (0082): what a contract made from code holds. */
export function drawingsIn(raw: RawLook, anatomy: Anatomy): Map<Part, string> {
  const [list, out] = [partsOf(anatomy, "code"), new Map<Part, string>()];
  for (const { root } of raw.mounts) {
    for (const [name, where] of root ? place(list, root) : []) {
      const part = list.find((one) => one.name === name)!.part;
      if (part.svg !== undefined && !out.has(part) && "value" in where && where.value.svg !== undefined) out.set(part, where.value.svg);
    }
  }
  return out;
}

export interface CodeLook {
  facts: Map<string, string>;
  cant: Map<string, string>;
  notCarried: string[];
  /** By the address of the root's shown width in each combination: the width its mount's box was given, and how wide the root was laid out in it (0050). */
  widths: Map<string, { told?: string; laid?: number }>;
  /** The other word that is as true of code where its look can be said in two ways (0211). */
  also: Map<string, string>;
  /** The addresses of what was measured in another font than code names, and is true within a pixel (0218). */
  rough: Set<string>;
  /** By combination: the element of each part that is there (0241). */
  seen: Map<string, { state: string; values: Record<string, string>; parts: Map<string, RawNode> }>;
}
const awayIn = (cell: Cell, flags: CodeProp[], names: Map<string, string>) => flags.filter((flag) => Object.entries(cell.values).some(([key, option]) => names.get(key) === flag.name && (option === "true") !== (flag.default === true))).map((flag) => flag.name);
/** The mount that goes with each variant of a set (0162), of those planned: given the contract's own words, as the variant has them. `nodes`: each variant's id by its combination. */
export function pictured(plan: RenderCase[], contract: Contract, component: CodeComponent, disabledProp: string, nodes: Map<string, string>): { cell: string; nodeId: string; mount: RenderCase }[] {
  const names = new Map(contract.props.map((prop) => [prop.name, prop.bindings?.code?.prop ?? prop.name]));
  // A text kept in code shows no words in Figma, but for the one a component in this one says (0167): its instance has them.
  const parts = partsOf(contract.anatomy);
  const said = new Set(parts.flatMap(({ part }) => Object.values(part.texts ?? {}).flatMap((text) => (typeof text === "object" ? [text.prop] : []))));
  const words = contract.props.flatMap((prop) => (prop.type === "text" ? [[names.get(prop.name)!, prop.only === "code" && !said.has(prop.name) ? "" : String(prop.default ?? "")] as const] : []));
  // What a slot shows at first is Figma's to say (0171): where the set has it on, or always shows it (0232), code is given it.
  const slots = contract.props.filter((prop) => (slotOf(prop) || textOf(names.get(prop.name)!) !== undefined) && prop.only === undefined && !isSwitch(prop)).map((prop) => [names.get(prop.name)!, prop.default === true, parts.filter(({ part }) => part.visible?.prop === prop.name)] as const);
  const planned = new Map(plan.filter((one) => one.without === undefined).map((one) => [mountKey(one.values, one.state, one.flip), one]));
  const space = spaceOf(contract);
  return cells(space).filter((cell) => shows(space, "code", cell)).flatMap((cell) => {
    const [nodeId, values] = [nodes.get(cellKey(cell)), valuesOf(cell, component, names, disabledProp)];
    const mount = nodeId && "value" in values ? planned.get(mountKey(values.value, cell.state, flipped(awayIn(cell, flagsOf(component, disabledProp), names)))) : undefined;
    return mount ? [{ cell: cellKey(cell), nodeId: nodeId!, mount: { ...mount, props: taken({ ...mount.props, ...Object.fromEntries(words.filter(([name]) => name in mount.props)), ...Object.fromEntries(slots.map(([name, on, shown]) => [name, on || shown.some(({ part }) => alwaysShown(part, cell.values))])) }) } }] : [];
  });
}
/** The code side's look: a value or a reason for every field of every part in every combination and state. */
export function codeLook(raw: RawLook, anatomy: Anatomy, space: Space, component: CodeComponent, names: Map<string, string>, disabledProp: string, others?: Others): CodeLook {
  const look: CodeLook = { facts: new Map(), cant: new Map(), notCarried: [], widths: new Map(), also: new Map(), rough: new Set(), seen: new Map() };
  const lacked = new Set((raw.missing ?? []).map(firstFamily));
  const list = partsOf(anatomy, "code");
  const mounts = mountsOf(raw);
  const read = reader(raw);
  const flags = flagsOf(component, disabledProp);
  const switches = new Set(space.props.map((prop) => names.get(prop.name)));
  const placed = new Map<RawNode, Placed>();
  const spots = spotsOf(list, raw);
  const placeIn = (root: RawNode): Placed => placed.get(root) ?? placed.set(root, place(list, root, spots)).get(root)!;
  // A part that is not displayed is hidden on both sides, and has its other values as it would show them (0047). So its element is asked how
  // it lays out where it shows, and an image or a drawing, which is laid out at no size where it is not displayed, has the size it has there.
  // Where it shows: the mount that displays it and is nearest to this one, in the same state and with the same prop switched where there is
  // one, and with the most values alike. So a part one option hides has the look it would have with every other option as it is.
  // One that is displayed nowhere is read as it is. Not displayed: by itself, or with what holds it.
  const dim = (node: RawNode, under: boolean): void => {
    if (under) node.styles[UNDER] = "none";
    for (const child of node.children) dim(child, under || node.styles["display"] === "none");
  };
  for (const { root } of raw.mounts) if (root) dim(root, false);
  // An element is one part's. A part found by its place (the third span) lands on another part's element in a mount where its own is not
  // there and that one has moved up. Where some mount has the two apart, the element they meet on is the part's that finds it by a tag or a
  // class, and this one is not there, with what is in it (the lines for 0084 below do the rest).
  const roots = raw.mounts.flatMap((mount) => (mount.root ? [mount.root] : []));
  const byPlace = (one: FlatPart) => (one.part.bindings?.code?.selector ?? "").includes(":nth-of-type(");
  const node = (root: RawNode, name: string) => ((it) => (it && "value" in it ? it.value : undefined))(placeIn(root).get(name));
  // Two drawings found by the same place (0140): the element is the part's that shows this drawing where its own prop is switched and the other's is not.
  const alone = (of: FlatPart, rival: FlatPart) => ((on) => new Set(raw.mounts.flatMap((mount) => (mount.root && on(mount, of) && !on(mount, rival) ? [shapesOf(node(mount.root, of.name)?.svg)] : []))))((mount: RawMount, part: FlatPart) => (mount.flip ?? "").split(",").includes(names.get(part.part.visible?.prop ?? "") ?? ""));
  for (const one of list.filter(byPlace)) {
    const rivals = new Map(list.filter((other) => other !== one && byPlace(other) && one.part.svg !== undefined && other.part.svg !== undefined).map((other) => [other, [alone(other, one), alone(one, other)] as const]));
    const meets = (root: RawNode) => list.some((other) => other.parent === one.parent && other.part.bindings?.code?.selector !== undefined && node(root, other.name) === node(root, one.name) && (!byPlace(other) || ((shape) => rivals.get(other)?.[0].has(shape) && !rivals.get(other)![1].has(shape))(shapesOf(node(root, one.name)?.svg))));
    if (!roots.some((root) => node(root, one.name) && !meets(root))) continue;
    for (const root of roots.filter((root) => node(root, one.name) && meets(root))) {
      const gone = new Set<string>();
      for (const { name, parent } of list) if (name === one.name || gone.has(parent ?? "")) placeIn(root).set(gone.add(name) && name, no("another part's element stands at its place"));
    }
  }
  const nearest = new Map<RawNode, { node: RawNode; root: RawNode }>();
  const [ghosts, propped, mum] = [new Set<RawNode>(), new Set<string>(), new Set<RawNode>()];
  for (const { name, parent, part } of list) {
    // A text whose element shows another prop's words in a mount, where that prop has a part on the same element, is not there for this one (0085).
    const [mine, by] = [typeof part.text === "object" ? part.text.prop : undefined, part.bindings?.code?.selector];
    const others = new Set(list.flatMap((one) => (mine !== undefined && by !== undefined && one.part !== part && one.parent === parent && one.part.bindings?.code?.selector === by && typeof one.part.text === "object" ? marker(names.get(one.part.text.prop) ?? one.part.text.prop) : [])));
    const at = raw.mounts.flatMap((mount) => {
      let where = mount.root ? placeIn(mount.root).get(name)! : undefined;
      if (where && "value" in where && (others.has(where.value.text) || (part.text !== undefined && !where.value.text))) placeIn(mount.root!).set(name, (where = no(`the element found in code does not show ${mine === undefined ? "these words" : `the ${mine} prop`}`)));
      return where && "value" in where ? [{ mount, root: mount.root!, node: where.value }] : [];
    });
    // Where it draws nothing, a part that is a box cut to a drawing is that drawing, unseen (0271).
    for (const one of part.svg?.includes(" data-cut=") ? at : []) if (one.node.svg === undefined && blank(one.node)) Object.assign(one.node, { svg: part.svg, styles: { ...one.node.styles, opacity: "0" }, marked: { ...one.node.marked, opacity: "0" } });
    const lit = at.filter((one) => displayed(one.node));
    const near = (to: (typeof at)[number]["mount"]) => {
      const alike = (one: (typeof at)[number]) => Number(one.mount.state === to.state) * 1e6 + Number(one.mount.flip === to.flip) * 1e3 + Object.entries(to.values).filter(([key, value]) => one.mount.values[key] === value).length;
      return (lit.length ? lit : at).reduce((best, one) => (alike(one) > alike(best) ? one : best));
    };
    // An element that is not there in a mount, and shows in another, is not displayed in this one (0084). A copy of it from the nearest mount
    // that shows it stands in for it, hidden; what is in it is under it there. One that is in no mount keeps its reason: a selector to correct.
    // A part a true/false prop shows keeps its reason there: in Figma a layer that a property shows cannot also be hidden. Not where the prop is on
    // at rest (0236): the part is there but for the combinations that leave it out, and what is in it is another matter than what shows it.
    const shownBy = flags.find((flag) => flag.name === names.get(part.visible?.prop ?? ""));
    if ((part.visible && !switches.has(names.get(part.visible.prop)) && shownBy?.default !== true) || propped.has(parent ?? "")) propped.add(name);
    // One that is there in some mount and shows in none is not displayed where it is not there either (0263): an icon's hidden label.
    for (const mount of at.length && !propped.has(name) ? raw.mounts : []) {
      const here = mount.root ? placeIn(mount.root) : undefined;
      const up = here?.get(parent ?? "");
      if (!here || !up || "cant" in up || "value" in here.get(name)!) continue;
      if (part.bindings?.code?.selector === undefined && (ghosts.has(up.value) || part.text === undefined)) {
        if (ghosts.has(up.value) && (part.text !== undefined || part.svg !== undefined)) here.set(name, up);
        continue;
      }
      const from = near(mount).node;
      const ghost: RawNode = { ...from, styles: { ...from.styles, ...(ghosts.has(up.value) ? { [UNDER]: "none" } : { display: "none" }) } };
      here.set(name, got((by === undefined ? mum : ghosts).add(ghost) && ghost));
      at.push({ mount, root: mount.root!, node: ghost });
    }
    for (const dark of lit.length ? at.filter((one) => !displayed(one.node)) : []) {
      const from = near(dark.mount);
      nearest.set(dark.node, from);
      dark.node.styles[SHOWN] = from.node.styles["display"]!;
      // The whole set of what is read from its laid-out size, in one place: no reader of a size gets half of it.
      if (dark.node.svg !== undefined || dark.node.tag === "img") for (const side of ["width", "height", "inline-size", "block-size"]) [dark.node.styles[side], dark.node.marked[side]] = [from.node.styles[side]!, from.node.marked[side]!];
    }
  }
  /**
   * One field of a part's element in one mount, as it would show (0047). What an element that is not displayed cannot say there, because only the
   * layout says it (a corner in percent of a size that comes from what is in the part), is read in the nearest mount that shows it. Else the
   * contract would say "nothing here" for it in those combinations, and Figma's hidden layer would fill that in. Every comparison of parts asks this.
   */
  /** The drawings in another component that take the text color (0169), with the color each shows here. */
  const inks = (node: RawNode, part: Part): [name: string, color: Got][] => {
    const other = namedBy(part, others);
    const at = typeof other === "string" ? undefined : place(partsOf(other.anatomy, "code"), node);
    return inkedIn(other).flatMap((one) => ((its) => (its && "value" in its && displayed(its.value) ? [[one.name, read(its.value, "color", own(one), above(at!, one.parent))]] : []))(at!.get(one.name)) as [string, Got][]);
  };
  /**
   * The gap of a box that has fewer than two items in its line, where a true/false prop brings the second (0171): nobody sees one without it, and
   * this is the one there is with it. Where the props that bring one leave other rooms, or a mount is not there, the box says what it says.
   */
  const rooms = new Map<RawNode, Got>();
  const drawnFlags = new Set(flags.filter((flag) => switches.has(flag.name)).map((flag) => flag.name));
  /** Each mount with one true/false prop switched that no variant draws, beside the same one with it as it rests. */
  const flips = raw.mounts.flatMap((mount) => {
    const on = (mount.flip ?? "").split(",").filter((flag) => flag && !drawnFlags.has(flag));
    const root = on.length === 1 ? mounts.get(mountKey(mount.values, mount.state, flipped(mount.flip!.split(",").filter((flag) => flag !== on[0]))))?.root : undefined;
    return root && mount.root ? [{ off: root, on: mount.root }] : [];
  });
  for (const { name } of list.filter((one) => one.kind === "box")) {
    const seen = new Map<RawNode, Got[]>();
    for (const one of flips) {
      const [off, box] = [node(one.off, name), node(one.on, name)];
      if (off && box && lineup(off).length < 2 && lineup(box).length > 1) seen.set(off, [...(seen.get(off) ?? []), read(box, "gap")]);
    }
    for (const [off, gaps] of seen) if ("value" in gaps[0]! && gaps.every((gap) => same(gap, gaps[0]!))) rooms.set(off, gaps[0]!);
  }
  /** How a row shares out its room, where an item fills it and nobody sees that: what it says in the mount where a true/false prop takes the last such item away (0239). */
  const shares = new Map<RawNode, Got>();
  for (const { name } of list.filter((one) => one.kind === "box")) {
    const full = (root: RawNode, box: RawNode) => list.some((one) => one.parent === name && ((it) => it !== undefined && displayed(it) && !lifted(it) && same(read(it, along(box)[0] === "margin-top" ? "height" : "width", own(one), box), got("fill")))(node(root, one.name)));
    const seen = new Map<RawNode, Got[]>();
    for (const { off, on } of flips) {
      const [box, bare] = [node(off, name), node(on, name)];
      if (box && bare && lineup(bare).length && full(off, box) && !full(on, bare)) seen.set(box, [...(seen.get(box) ?? []), read(bare, "justify-content")]);
    }
    // The same word in every mount of that combination where the row is full.
    for (const { off, on } of flips) {
      const [box, other] = [node(off, name), node(on, name)], words = box ? seen.get(box) : undefined;
      if (words && "value" in words[0]! && words.every((word) => same(word, words[0]!))) for (const [root, one] of [[off, box], [on, other]] as const) if (one && full(root, one)) shares.set(one, words[0]!);
    }
  }
  const asShown: Shown = (node, root, field, of) => {
    if (field === "gap" && rooms.has(node)) return rooms.get(node)!;
    if (field === "justify-content" && shares.has(node)) return shares.get(node)!;
    // A box as large as what is in it has no room to share out: its items stand at their gap, which Figma's space-between drops in a frame that hugs (0171).
    if (field === "justify-content" && /^space-/.test(node.styles[field] ?? "") && isFlex(node)) {
      const [size, gap] = [along(node)[0] === "margin-top" ? "height" : "width", asShown(node, root, "gap", of)];
      const least = asShown(node, root, `min-${size}`, of);
      if (same(asShown(node, root, size, of), got("hug")) && "value" in least && /^(0px|auto)$/.test(least.value) && "value" in gap && gap.value !== "0px") return got("flex-start");
    }
    if (field === "display" && mum.has(node)) return got("none");
    if (of.part.component !== undefined && field === "color") {
      const all = inks(node, of.part).map(([, color]) => color);
      return all.length === 0 ? got(OWN) : all.every((one) => same(one, all[0]!)) ? all[0]! : no("the drawings in it show more than one color");
    }
    if (of.part.component !== undefined && (field === STATE || field.startsWith("prop:"))) return givenIn(node.made, field, of.part, others);
    if (field === "drawing") return got(node.svg === undefined || sameShapes(node.svg, of.part.svg) ? "auto" : shapesOf(node.svg));
    const [first, from] = [read(node, field, own(of), above(placeIn(root), of.parent)), nearest.get(node)];
    const shown = "cant" in first && from ? read(from.node, field, own(of), above(placeIn(from.root), of.parent)) : first;
    // A text in Figma that is as wide as its words is as high as they are (0070): told to fill its row, it takes a fixed width. Seen on 2026-12-11.
    const words = field === "height" && of.parent !== undefined && of.part.text !== undefined && of.part.parts === undefined && own(of);
    return words && same(shown, got("fill")) && same(asShown(node, root, "width", of), got("hug")) ? got("hug") : shown;
  };
  /**
   * The parts that show nothing in one mount: one whose element is not displayed (0047), and every part in it. Whether a part is displayed is its
   * `display`, which every comparison reads like any field. This says the rest: what is watched on a part is watched only where it shows.
   */
  const dark = new Map<RawNode, Set<string>>();
  const offIn = (root: RawNode): Set<string> => {
    const off = dark.get(root) ?? new Set<string>();
    if (dark.has(root)) return off;
    for (const { name, parent } of list) {
      const at = placeIn(root).get(name)!;
      if (("value" in at && !displayed(at.value)) || off.has(parent ?? "")) off.add(name);
    }
    return dark.set(root, off).get(root)!;
  };
  /** The flip mount each part is read from (none: the unflipped one): where the prop that shows it, or a part above it, is on. */
  const flipOf = new Map<string, Got<string | undefined>>();
  for (const { name, parent, part } of list) {
    const flag = flags.find((one) => one.name === names.get(part.visible?.prop ?? ""));
    const above = parent === undefined ? got(undefined) : flipOf.get(parent)!;
    flipOf.set(name, part.visible && !flag ? no(`code has no ${part.visible.prop} prop`) : flag && flag.default !== true && !switches.has(flag.name) ? got(flag.name) : above);
  }
  const lying = new Set<string>();
  for (const cell of cells(space)) {
    if (!shows(space, "code", cell)) continue;
    const values = valuesOf(cell, component, names, disabledProp);
    // The true/false props that are drawn as variants, where this combination has them away from their defaults.
    const away = awayIn(cell, flags, names);
    /** Each part's element in this combination, in the mount the part is read from. */
    const found = new Map<string, { where: Got<RawNode>; root?: RawNode; at?: string; unread?: string }>();
    for (const { name, part } of list) {
      const flip = flipOf.get(name)!;
      const mount = "value" in values && "value" in flip ? mounts.get(mountKey(values.value, cell.state, flipped([...new Set([...away, ...(flip.value === undefined ? [] : [flip.value])])]))) : undefined;
      const why = !mount ? "it was not rendered this way" : mount.error !== undefined ? `the component did not render: ${mount.error}` : "the component rendered nothing";
      let where: Got<RawNode> = "cant" in values ? values : "cant" in flip ? flip : mount?.root ? placeIn(mount.root).get(name)! : no(why);
      // A part is found by its place. When another element has taken that place, a text that shows a prop tells: it no longer does.
      const shown = typeof part.text === "object" ? part.text.prop : undefined;
      if (shown !== undefined && "value" in where && where.value.text !== marker(names.get(shown) ?? shown, component)) where = no(`the element found in code does not show the ${shown} prop`);
      found.set(name, { where, ...(mount?.root ? { root: mount.root } : "value" in values && "value" in flip ? { unread: why } : {}), ...(mount?.width === undefined ? {} : { at: mount.width }) });
    }
    look.seen.set(cellKey(cell), { state: cell.state, values: cell.values, parts: new Map([...found].flatMap(([name, { where }]) => ("value" in where && !ghosts.has(where.value) ? [[name, where.value]] : []))) });
    /** The parts, by name and field, whose width or height here is given by what is in them: they hug, or fill one that does (0094). */
    const [loose, wide] = [new Set<string>(), new Map<string, string>()];
    for (const { name, kind, part, parent, fields } of list) {
      const { where, root, at } = found.get(name)!;
      // A part that is not there in this combination keeps its place among the others.
      const stack = (box: RawNode) =>
        stacking(box, list.filter((one) => one.parent === name).map((one) => ({ name: one.name, ...("value" in found.get(one.name)!.where ? { node: (found.get(one.name)!.where as { value: RawNode }).value } : {}) })));
      // A zoomed element states its sizes in its own, zoomed pixels: its width in the box it stands in is that many times as large.
      const laid = parent === undefined && "value" in where ? (laidOut(where.value)[0] ?? NaN) * (Number(where.value.styles.zoom) || 1) : undefined;
      if (laid !== undefined) look.widths.set(lookAddr(cell, name, SHOWN_WIDTH), { ...(at === undefined ? {} : { told: at }), ...(Number.isNaN(laid) ? {} : { laid }) });
      // The order of a box's parts is not told where the mount one of them is read from did not come back: that part may lie over the others.
      const unread = list.flatMap((one) => (one.parent === name ? (found.get(one.name)!.unread ?? []) : []))[0];
      const bare = kind === "box" && !list.some((one) => one.parent === name);
      for (const field of fields) {
        // The width a component is shown at is no fact of code's (0050).
        if (field === SHOWN_WIDTH) continue;
        const first = "cant" in where ? where
          : kind === "icon" && where.value.altered !== undefined ? no(where.value.altered)
          : field === Z_ORDER ? (unread === undefined ? got(stack(where.value).order) : no(unread))
          // A drawing that is its box's own element is as large as the box, whatever that is (0169).
          : kind === "icon" && parent !== undefined && !own({ parent, part }) && ["width", "height"].includes(field) ? got("fill") : asShown(where.value, root!, field, { parent, part });
        // In Figma a layer that fills gives its frame no size: a frame that hugs is as large as its other layers, and the one that fills is
        // given that. A part that fills a box that hugs, with other parts in it and none of them as large, is what makes the box that large: it hugs (0094).
        const axis = ["width", "height"].indexOf(field);
        const beside = () => list.flatMap((one) => {
          const { where: it, root: its } = found.get(one.name)!;
          return one.parent === parent && one.name !== name && "value" in it && displayed(it.value) && !lifted(it.value) && !same(asShown(it.value, its!, field, one), got("fill")) ? [laidOut(it.value)[axis] ?? 0] : [];
        });
        const makes = (mine: RawNode) => !lifted(mine) && ((rest) => rest.length > 0 && Math.max(...rest) < (laidOut(mine)[axis] ?? 0) - 0.5)(beside());
        // A text whose width that turns to "hug" is as high as its words (0070, 0278).
        const worded = field === "height" && parent !== undefined && part.text !== undefined && part.parts === undefined && own({ parent, part }) && wide.get(name) === "hug";
        const value = "value" in where && same(first, got("fill")) && ((loose.has(`${parent} ${field}`) && makes(where.value)) || worded) ? got("hug") : first;
        if (field === "width" && "value" in value) wide.set(name, value.value);
        // A box that fills a box that hugs is given its size by what is in it, as that one is.
        // Not one held at its least size (0330): that size, not what is in it, makes it that large, and what fills it is given the room.
        const least = "value" in where && pxOf(where.value.styles[`min-${field}`] ?? "") !== undefined && Math.abs(pxOf(where.value.styles[`min-${field}`]!)! - (laidOut(where.value)[axis] ?? -1)) < 0.5;
        if ((same(value, got("hug")) && !least) || (same(value, got("fill")) && loose.has(`${parent} ${field}`))) loose.add(`${name} ${field}`);
        // A box whose elements have no part hugs nothing in Figma, where a frame then keeps the size it was made at: it is as large as it is laid out (see `sized`).
        // So is one that fills a box that hugs where no other part of that box has a size of its own (0146): nothing else gives the frame one.
        const lone = "value" in where && same(value, got("fill")) && loose.has(`${parent} ${field}`) && !lifted(where.value) && beside().length === 0;
        // A field to type in is not sized by its placeholder: a text area is as large as its rows and columns make it, an input as wide as its size says (0177).
        const typed = kind === "box" && "value" in where && (where.value.tag === "textarea" || (where.value.tag === "input" && field === "width"));
        const laid = "value" in where && (typed || (!where.value.text && bare)) && (same(value, got("hug")) || lone) ? laidOut(where.value)[field === "width" ? 0 : 1] : undefined;
        if (field === Z_ORDER && "value" in where) look.also.set(lookAddr(cell, name, field), stack(where.value).also);
        if (lone) look.also.set(lookAddr(cell, name, field), "fill");
        // A contract made before a shadow's color could be a token (0243) has the plain one, and one made before 0245 those that draw nothing: as true.
        else if (field === "box-shadow" && "value" in value && "value" in where) ((all) => "value" in all && !same(all, value) && look.also.set(lookAddr(cell, name, field), all.value))(shadows(where.value.styles[field] ?? "none", "", {}, true));
        // One with nothing in it that states no size hugs as well: what is in it may have no part (0211). Where it has parts and all are hidden here
        // it is as large as it is laid out: a frame in Figma that has come to hug nothing keeps the size it had (0237).
        else if (axis >= 0 && kind === "box" && !typed && !list.some((one) => one.parent === name) && "value" in where && !same(value, got("hug")) && same(sizedBy(where.value, field, true, parent === undefined || !root ? undefined : above(placeIn(root), parent)), got("hug"))) look.also.set(lookAddr(cell, name, field), "hug");
        if (field === "display" && "value" in where && where.value.styles[BEYOND] !== undefined && same(value, got("none"))) look.also.set(lookAddr(cell, name, field), "shown");
        if (lacked.size && field.startsWith("padding-") && "value" in where && where.value.styles[LINED] && !same(value, got("0px")) && lacked.has(firstFamily(where.value.styles["font-family"] ?? ""))) {
          look.rough.add(lookAddr(cell, name, field));
          lying.add(`${name}: the room its line keeps was measured in another font, and holds within a pixel: this machine does not have ${firstFamily(where.value.styles["font-family"]!)}`);
        }
        const said = (one: string) => look.facts.get(lookAddr(cell, name, one));
        // Its drawings have the color their own contract gives them (0169).
        if (kind === "instance" && field === "color" && "value" in where && inks(where.value, part).every(([one, color]) => ((its) => its !== undefined && same(color, got(its)))(ownValue(part, one, "color", said, others)))) look.facts.set(lookAddr(cell, name, field), OWN);
        else if ("cant" in value) look.cant.set(lookAddr(cell, name, field), value.cant);
        else if (kind === "instance" && axis >= 0 && (value.value !== "fill" || lone)) {
          // A component in this one that is as large as its own contract has it says no size of its own here (0167). One that fills a box that has its size from nothing else gives it that size.
          const size = lone ? "hug" : value.value;
          const its = ownValue(part, "root", field, said, others);
          if (its === undefined) look.cant.set(lookAddr(cell, name, field), `the contract of ${part.component} does not say how large it is`);
          else look.facts.set(lookAddr(cell, name, field), its === size ? OWN : size);
        } else look.facts.set(lookAddr(cell, name, field), laid === undefined ? value.value : px(laid));
      }
      for (const [one, other] of "value" in where && kind === "box" ? stack(where.value).over : []) lying.add(`${one}: in code it lies under ${other}, and Figma can only draw it over: ${other} is in the flow, before something ${one} lies over`);
    }
  }
  // A text prop whose sample text is in no mount may be an attribute, which a person names in the setup file (0063). Said once a prop.
  const words = wordsOf(raw);
  const silent = words.length === 0 ? [] : component.props.filter((prop) => prop.type === "text" && !words.some((text) => text.includes(marker(prop.name, component))));
  const mute = silent.map((prop) => `${[...names].find(([, code]) => code === prop.name)?.[0] ?? prop.name}: no combination shows its text. ${prop.name === "placeholder" ? "A field shows its value before it: to draw the field empty, name the prop of its value" : "If it is an attribute, name it"} in the setup file (code.attributes)`);
  look.notCarried = [...gapsOf(raw, list, flags.filter((flag) => !switches.has(flag.name)), names, component, placeIn, read, offIn, asShown, others), ...lying, ...mute];
  return look;
}
