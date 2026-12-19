import { describe, expect, it } from "vitest";
import { MOUNT_LIMIT, codeLook, families, leavable, proposeAnatomy, reachFor, renderPlan, restyling, seenDefaults, stateChanges, wordless } from "../src/code-look";
import type { CodeLook } from "../src/code-look";
import { BOX_FIELDS, DEFAULT_NAMES, RADII, TEXT_FIELDS, WIDTHS, shownWords } from "../src/index";
import type { Anatomy, CodeComponent, Contract, Part, RawLook, RawNode, RenderCase, Space } from "../src/index";
import { component, el, look, prop, tokens } from "./raw";

const pick = (name: string, options: string[], rest?: string) => prop(name, "enum", rest === undefined ? { options } : { options, default: rest });
const flag = (name: string, rest?: boolean) => prop(name, "boolean", rest === undefined ? {} : { default: rest });
const text = (name: string) => prop(name, "text");
/** Contract prop names to code prop names: "kind=variant", or one name when both are the same. */
const names = (...list: string[]) => new Map(list.map((one) => [one.split("=")[0]!, one.split("=").pop()!] as const));
const sel = (selector: string) => ({ code: { selector } });
/** Parts as proposeAnatomy writes them: the root with its parts, a text that says a literal, a text that shows a text prop. */
const root = (parts: Record<string, Part>): Anatomy => ({ root: { parts } });
const says = (literal: string, selector?: string): Part => ({ text: literal, ...(selector === undefined ? {} : { bindings: sel(selector) }) });
const shows = (name: string, selector?: string): Part => ({ text: { prop: name }, ...(selector === undefined ? {} : { bindings: sel(selector) }) });

/** The fixture's Button: a flex row with one label. Its variant has no default, so it rests at the first option. Pressed, it keeps its hover fill. */
const buttonProps = [pick("variant", ["primary", "ghost"]), pick("size", ["sm", "md"], "md"), flag("disabled", false), flag("fullWidth"), text("aria-label"), text("children")];
const button = component("Button", buttonProps);
const buttonLook = look(button, ({ values, state, props }) => {
  const [primary, small] = [values.variant === "primary", values.size === "sm"];
  const fill = props.disabled ? "{color-disabled}" : !primary ? "rgba(0, 0, 0, 0)" : ["hover", "active"].includes(state) ? "{color-primary-hover}" : "{color-primary}";
  const type = {
    color: primary ? "{color-on-primary}" : "{color-primary}", "font-family": "{font-body}", "font-size": "{font-size-sm}", "font-weight": "{font-weight-medium}",
    "line-height": small ? "16px" : "{line-height-normal}",
  };
  const css = {
    // A button is only as wide as what is in it, whatever its display: the fixture's full-width button says its width.
    ...type, display: props.fullWidth ? "flex" : "inline-flex", width: props.fullWidth ? "100%" : "auto", "align-items": "center", "justify-content": "center", gap: "{space-2}", "background-color": fill,
    padding: small ? "{space-1} {space-2}" : "{space-2} {space-4}", "border-width": "1px", "border-style": "solid", "border-color": "rgba(0, 0, 0, 0)",
    "border-radius": "{radius-md}", ...(state === "focus-visible" ? { "outline-style": "solid", "outline-width": "2px", "outline-color": "{color-primary-hover}", "outline-offset": "{space-1}" } : {}),
  };
  const classes = `Button_button Button_${values.variant} Button_${values.size}${props.fullWidth ? " Button_fullWidth" : ""}`;
  return el("button", classes, "", css, [el("span", "", "dsc:children", type)]);
});
const buttonAnatomy = root({ children: shows("children", "span") });
const buttonSpace: Space = { props: [{ name: "variant", options: ["primary", "ghost"] }, { name: "size", options: ["sm", "md"] }], states: ["hover", "disabled"] };

/** The fixture's Alert: a row of a column of two texts, and a button that is only there when it can be dismissed. */
const alert = component("Alert", [pick("tone", ["info", "danger"], "info"), text("title"), text("children"), flag("dismissible", false)]);
const column = { display: "flex", "flex-direction": "column" };
const alertLook = look(alert, ({ values, props }) =>
  el("div", `Alert_alert Alert_${values.tone}`, "", { display: "flex", "align-items": "flex-start" }, [
    el("div", "Alert_content", "", column, [el("p", "Alert_title", "dsc:title"), el("div", "Alert_description", "dsc:children")]),
    ...(props.dismissible ? [el("button", "Alert_dismiss", "×", { padding: "0px {space-1}", "font-family": "Arial" })] : []),
  ]),
);
const alertAnatomy = root({
  div: { bindings: sel("div"), parts: { title: shows("title", "p"), children: shows("children", "div") } },
  button: { visible: { prop: "dismissible" }, bindings: sel("button"), parts: { "button-text": says("×") } },
});

/** The fixture's Toast: like the Alert, with two buttons that are always there. */
const toast = component("Toast", [pick("tone", ["neutral", "danger"], "neutral"), text("title"), text("description"), text("actionLabel")]);
const toastLook = look(toast, () =>
  el("div", "Toast_toast undefined", "", { display: "flex", "box-shadow": "rgba(15, 23, 42, 0.16) 0px 4px 12px 0px" }, [
    el("div", "Toast_content", "", column, [el("p", "Toast_title", "dsc:title"), el("p", "Toast_description", "dsc:description")]),
    el("button", "Toast_action", "dsc:actionLabel", { padding: "{space-1} {space-2}" }), el("button", "Toast_close", "×", { padding: "0px {space-1}" }),
  ]),
);
const toastAnatomy = root({
  div: { bindings: sel("div"), parts: { title: shows("title", "p.Toast_title"), description: shows("description", "p.Toast_description") } },
  actionLabel: { bindings: sel("button.Toast_action"), parts: { "actionLabel-text": shows("actionLabel") } },
  button: { bindings: sel("button.Toast_close"), parts: { "button-text": says("×") } },
});

/** How many values a box and a text carry. */
// Code has a word on every field of a box but the width it is shown at (0050).
const [B, T] = [BOX_FIELDS.length - 1, TEXT_FIELDS.length];
/** The four border widths, or the four corner radii, each with its value: one for all, or several in CSS order. */
const widths = (...values: string[]) => Object.fromEntries(WIDTHS.map((field, i) => [field, values[i % values.length]!]));
const radii = (...values: string[]) => Object.fromEntries(RADII.map((field, i) => [field, values[i % values.length]!]));
const under = (part: string, fields: Record<string, string>) => Object.fromEntries(Object.entries(fields).map(([field, value]) => [`${part}/${field}`, value]));
/** The width and the height an element is laid out at. */
const square = (side: number) => ({ "inline-size": `${side}px`, "block-size": `${side}px` });
/** An element in the flow has no place of its own. */
const flowing = { top: "auto", right: "auto", bottom: "auto", left: "auto" };
const HINT = (flag: string) => `${flag}: to carry what it changes, make it a variant in the contract ("kind": "VARIANT" under its bindings.figma)`;
const plainBox = component("Box", []);
const none: Space = { props: [], states: [] };
/** The code side's look of a component, under the names its code has unless others are given. */
const read = (raw: RawLook, anatomy: Anatomy, of = plainBox, space = none, map = names(...of.props.map((one) => one.name))) => codeLook(raw, anatomy, space, of, map, "disabled");
/** What was read under one combination and state, by part and field. A reason reads "can't: ...". */
function at(read: CodeLook, cell = "-/default"): Record<string, string> {
  const all = [...read.facts, ...[...read.cant].map(([address, reason]) => [address, `can't: ${reason}`] as const)];
  return Object.fromEntries(all.filter(([address]) => address.startsWith(`look/${cell}/`)).map(([address, value]) => [address.slice(cell.length + 6), value]));
}
/** Every field of one element with the text "x": its box fields, and its text fields through a part that is its own text. `plain`: styles its tokens do not stand for. */
function fields(css: Record<string, string>, children: RawNode[] = [], plain: Record<string, string> = {}): Record<string, string> {
  const node = el("div", "", "x", css, children);
  Object.assign(node.styles, plain);
  // Where the box and its text both have a field, the box's is given.
  return Object.fromEntries(Object.entries(at(read(look(plainBox, () => node), root({ label: says("x") })))).reverse().map(([key, value]) => [key.split("/")[1]!, value]));
}

describe("renderPlan", () => {
  const plan = renderPlan(button, "disabled");
  const forced = ["default", "hover", "active", "focus-visible"];
  it("asks for every combination in every state, unflipped first and then once per true/false prop other than the disabled one", () => {
    const values = { variant: "primary", size: "sm" };
    const props = { ...values, fullWidth: false, "aria-label": "dsc:aria-label", children: "dsc:children" };
    expect(plan.slice(0, 2)).toStrictEqual([{ values, state: "default", props }, { values, state: "default", flip: "fullWidth", props: { ...props, fullWidth: true } }]);
    const unflipped = plan.filter((c) => !c.flip && !c.without);
    // And three at rest that leave a prop out: one for the default code does not write (0055), one each for the two texts that may be left out (0114).
    expect([plan.length, unflipped.length, plan.filter((c) => c.flip === "fullWidth").length, plan.filter((c) => c.without).map((c) => c.without)]).toEqual([43, 20, 20, ["variant", "aria-label", "children"]]);
    expect(unflipped.slice(0, 6).map((c) => `${c.values.size} ${c.state}`)).toEqual(["sm default", "sm hover", "sm active", "sm focus-visible", "sm disabled", "md default"]);
    expect(unflipped.filter((c) => c.state === "default").map((c) => `${c.values.variant} ${c.values.size}`)).toEqual(["primary sm", "primary md", "ghost sm", "ghost md"]);
    expect(plan.filter((c) => "disabled" in c.props).map((c) => [c.state, c.props.disabled])).toEqual(Array(8).fill(["disabled", true]));
  });
  it("has no disabled state without the prop, flips a prop that rests at true to false, and leaves out an enum prop with no options", () => {
    const rest = { elevated: true, dense: false };
    expect(renderPlan(component("Card", [flag("elevated", true), flag("dense"), prop("shape", "enum")]), "disabled").map((c) => [c.state, c.flip, c.props])).toEqual(
      forced.flatMap((state) => [[state, undefined, rest], [state, "elevated", { ...rest, elevated: false }], [state, "dense", { ...rest, dense: true }]]),
    );
    expect(renderPlan(plainBox, "disabled").map((c) => [c.values, c.state, c.props])).toEqual(forced.map((state) => [{}, state, {}]));
  });

  it("gives the true and false of a choice of true, false and words as true and false, and its words as words (0253)", () => {
    const box = component("Box", [{ ...pick("checked", ["false", "true", "indeterminate"], "false"), switched: true }, pick("tone", ["true", "x"], "x")]);
    const given = renderPlan(box, "disabled").filter((c) => c.state === "default" && !c.without).map((c) => c.props);
    // A word "true" of a prop that is no such choice stays a word.
    expect(given).toEqual([false, true, "indeterminate"].flatMap((checked) => [{ checked, tone: "true" }, { checked, tone: "x" }]));
  });
  it("mounts a text prop with the words the contract has for it, where they are someone's own and no other prop's (0099), and with a sample text made from its name else", () => {
    const mounted = (defaults: Record<string, string>) => {
      const made = component("Card", Object.keys(defaults).map((name) => prop(name, "text")));
      shownWords(made, { props: Object.entries(defaults).map(([name, said]) => ({ name, type: "text", default: said })) } as Contract, DEFAULT_NAMES.naming);
      return renderPlan(made, "disabled")[0]!.props;
    };
    // The tool's own words, words with a space before them, and none at all stand for no text.
    expect(mounted({ title: "Title", fallback: "AB", note: " x", labelText: "Label text", hint: "", body: "Two words" })).toEqual({ title: "dsc:title", fallback: "AB", note: "dsc:note", labelText: "dsc:labelText", hint: "dsc:hint", body: "Two words" });
    // Two props with the same words could not be told apart in a mount.
    expect(mounted({ one: "Same", two: "Same", three: "Other" })).toEqual({ one: "dsc:one", two: "dsc:two", three: "Other" });
  });
  it("asks once more for each option prop that may be left out and has no default written: the resting combination without that prop (0055)", () => {
    const tag = component("Tag", [pick("tone", ["a", "b"]), pick("size", ["sm", "md"], "md"), { ...pick("kind", ["x", "y"]), optional: false }, pick("edge", ["0", "1"]), flag("on")]);
    const rest = { tone: "a", size: "md", kind: "x", edge: "0" };
    expect(renderPlan(tag, "disabled").filter((c) => c.without).map((c) => [c.without, c.values, c.state, c.flip, c.props]))
      // Two such props: once with both left out (0090), and once for each option of each with the other left out (0119).
      .toEqual([["*", rest, "default", undefined, { size: "md", kind: "x", on: false }],
        ["*tone", rest, "default", undefined, { tone: "a", size: "md", kind: "x", on: false }], ["*tone", { ...rest, tone: "b" }, "default", undefined, { tone: "b", size: "md", kind: "x", on: false }],
        ["*edge", rest, "default", undefined, { edge: "0", size: "md", kind: "x", on: false }], ["*edge", { ...rest, edge: "1" }, "default", undefined, { edge: "1", size: "md", kind: "x", on: false }]]);
    expect(renderPlan(component("Tag", [pick("tone", ["a", "b"]), pick("size", ["sm", "md"], "md")]), "disabled").filter((c) => c.without).map((c) => c.without)).toEqual(["tone"]);
    // They come last, and are not among the combinations the limit counts.
    expect(renderPlan(tag, "disabled").findIndex((c) => c.without)).toBe(16 * 4 * 2);
  });
  it("leaves a true/false prop with no default written out of a mount where it is at rest, and gives it as true where it is on (0121)", () => {
    const card = component("Card", [{ ...flag("bordered", false), absent: true }, flag("open", false)]);
    expect(renderPlan(card, "disabled").filter((c) => c.state === "default").map((c) => [c.flip, c.props])).toEqual([[undefined, { open: false }], ["bordered", { bordered: true, open: false }], ["open", { open: true }], [undefined, { bordered: false, open: false }]]);
    // The last is the mount at rest with it given as false, to see whether it is true by default (0279).
    expect(renderPlan(card, "disabled").at(-1)!.without).toBe("=bordered");
  });
  it("refuses a component that needs more mounts than the limit", () => {
    const axes = ["a", "b", "c"].map((name) => pick(name, ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"], "0"));
    expect(renderPlan(component("Wide", [...axes.slice(1), pick("a", Array.from({ length: 15 }, (_, n) => `${n}`), "0")]), "disabled")).toHaveLength(MOUNT_LIMIT);
    expect(() => renderPlan(component("Wider", [...axes, flag("on")]), "disabled")).toThrow(/8000 mounts.*6000.*its contract does not say how far it reaches \("reach"\)/);
  });
  it("mounts only what a contract reaches: at most so many props away from the rest the contract gives, a switched true/false prop counting as one (0056)", () => {
    const tag = component("Tag", [pick("tone", ["a", "b", "c"], "a"), pick("size", ["sm", "md"], "md"), flag("on"), flag("wide")]);
    const key = (c: RenderCase) => `${c.values.tone} ${c.values.size} ${c.flip ?? "-"}`;
    const near = renderPlan(tag, "disabled", ["on"], { reach: 1, rest: { tone: "b" } });
    // The contract rests at tone b, whatever code's parameters say. The switch that is a variant and the one that is not each count as one.
    expect(near.filter((c) => c.state === "default").map(key)).toEqual(["a md -", "b sm -", "b md -", "b md wide", "b md on", "c md -"]);
    expect([near.length, renderPlan(tag, "disabled", ["on"], { reach: 2, rest: { tone: "b" } }).length, renderPlan(tag, "disabled", ["on"]).length]).toEqual([24, 60, 96]);
    // A reach that takes in everything is the whole plan.
    expect(renderPlan(tag, "disabled", ["on"], { reach: 4, rest: { tone: "a" } })).toEqual(renderPlan(tag, "disabled", ["on"]));
    // The mount without a prop (0055) is of the resting combination the contract gives.
    const loose = component("Loose", [pick("tone", ["a", "b", "c"]), pick("size", ["sm", "md"], "md")]);
    expect(renderPlan(loose, "disabled", [], { reach: 1, rest: { tone: "c" } }).filter((c) => c.without).map((c) => [c.without, c.values, c.props])).toEqual([["tone", { tone: "c", size: "md" }, { size: "md" }]]);
  });
  it("finds the largest reach whose mounts fit, for a component whose whole plan does not, and refuses a reach that does not fit (0056)", () => {
    const axes = ["a", "b", "c"].map((name) => pick(name, ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"], "0"));
    const wider = component("Wider", [...axes, flag("on")]);
    // Two away: 4 states x (1 x 2 + 27 x 2 + 243) = 1,196 mounts. Three away: 5,084, and only four away is all 8,000.
    expect([reachFor(component("Wide", axes), "disabled"), reachFor(wider, "disabled"), renderPlan(wider, "disabled", [], { reach: 2, rest: {} }).length, renderPlan(wider, "disabled", [], { reach: 3, rest: {} }).length]).toEqual([undefined, 3, 1196, 5084]);
    const widest = component("Widest", [...axes, pick("d", ["0", "1"], "0"), flag("on")]);
    expect(() => renderPlan(widest, "disabled", [], { reach: 3, rest: {} })).toThrow(/\d+ mounts.*6000: its contract reaches too far \("reach": 3\)/);
  });
});

describe("true/false props that are drawn as variants", () => {
  const card = component("Card", [pick("tone", ["a", "b"]), flag("wide"), flag("dense", true), flag("plain"), flag("badge")]);
  const draw = ({ props }: RenderCase) => el("div", "", "", { "padding-top": props.wide ? "8px" : "4px", opacity: props.dense ? "1" : "0.5" }, props.badge ? [el("i", "", "")] : []);
  it("finds the ones that change how what is there looks: not one that changes nothing, nor one that brings an element", () => {
    expect(restyling(look(card, draw), card, "disabled")).toEqual(["wide", "dense"]);
    // One that brings an element and changes the component's own element too is drawn as a variant (0336).
    const busy = component("Busy", [flag("loading"), flag("badge")]);
    const spin = ({ props }: RenderCase) => el("button", "", "", { opacity: props.loading ? "0.5" : "1" }, [el("span", "", "Label"), ...(props.loading || props.badge ? [el("i", "", "")] : [])]);
    expect(restyling(look(busy, spin), busy, "disabled")).toEqual(["loading"]);
    // So is one that brings an element and changes an element further in that stays, paired by its classes (0343): a box's
    // words move to a span of their own beside the spinner. One that brings an element beside what does not change is not.
    const tick = component("Tick", [flag("checked"), flag("badge")]);
    const box = ({ props }: RenderCase) => el("label", "", "", {}, [el("span", "box", "", { "background-color": props.checked ? "#0064fa" : "#ffffff" }, props.checked ? [el("svg", "", "")] : []), el("span", "label", "Label"), ...(props.badge ? [el("i", "", "")] : [])]);
    expect(restyling(look(tick, box), tick, "disabled")).toEqual(["checked"]);
    const moved = component("Moved", [flag("loading")]);
    const words = ({ props }: RenderCase) => el("button", "", "", {}, [el("span", "content", props.loading ? "" : "Label", {}, props.loading ? [el("svg", "", ""), el("span", "right", "Label")] : [])]);
    expect(restyling(look(moved, words), moved, "disabled")).toEqual(["loading"]);
  });
  it("mounts every combination of them, and each other true/false prop switched alone on top", () => {
    const plan = renderPlan(card, "disabled", ["wide", "dense"]);
    // 2 tones, 4 states, 4 sets of the two switches, and each of those unflipped and with each of the other two switched.
    expect(plan.filter((c) => !c.without)).toHaveLength(2 * 4 * 4 * 3);
    expect(plan.slice(0, 12).filter((c) => !c.flip?.includes("badge")).map((c) => [c.flip, c.props.wide, c.props.dense, c.props.plain])).toEqual([
      [undefined, false, true, false], ["plain", false, true, true], ["wide", true, true, false], ["plain,wide", true, true, true],
      ["dense", false, false, false], ["dense,plain", false, false, true], ["dense,wide", true, false, false], ["dense,plain,wide", true, false, true],
    ]);
  });
  it("reads the look of every combination from its own mount, and names nothing for them", () => {
    const space: Space = { props: [{ name: "tone", options: ["a", "b"] }, { name: "wide", options: ["false", "true"], default: "false" }, { name: "compact", options: ["false", "true"], default: "false" }], states: [] };
    const got = codeLook(look(card, draw, ["wide", "dense"]), { root: {} }, space, card, names("tone", "wide", "compact=dense", "plain", "badge"), "disabled");
    const cell = (wide: string, compact: string) => at(got, `compact=${compact},tone=a,wide=${wide}/default`);
    // In the contract the prop is "compact", the other way round from code's "dense", which rests on.
    expect([cell("false", "false"), cell("true", "false"), cell("false", "true"), cell("true", "true")].map((one) => [one["root/padding-top"], one["root/opacity"]]))
      .toEqual([["4px", "0.5"], ["8px", "0.5"], ["4px", "1"], ["8px", "1"]]);
    // The two that are variants are not named. The others still are, each switched alone.
    expect([got.cant.size, got.notCarried]).toEqual([0, [
      "an element has no part: i", "plain: switching it changes nothing the look carries", "badge: it changes flex-direction of root, which a true/false property cannot carry", HINT("badge"),
    ]]);
  });
});

describe("families and stateChanges", () => {
  it("lists the first family of every element once, sorted and without quotes", () => {
    expect(families(buttonLook)).toEqual(["Inter"]);
    expect(families(look(plainBox, () => el("div", "", "x", { "font-family": '"Segoe UI", serif' }, [el("b", "", "y", { "font-family": "Arial" })])))).toEqual(["Arial", "Segoe UI"]);
    // A box with no words of its own draws no letters in its font (0285).
    expect(families(look(plainBox, () => el("div", "", "", { "font-family": "Times" }, [el("b", "", "y", { "font-family": "Arial" }), el("input", "", "", { "font-family": "Inter" }), { ...el("input", "", "", { "font-family": "Georgia" }), attrs: { type: "checkbox" } }])))).toEqual(["Arial", "Inter"]);
    // A generic family in quotes is a font of that name, which no machine has. It never reads as the keyword: the two are not one word.
    const family = (css: string) => at(read(look(plainBox, () => el("div", "", "x", { "font-family": css })), root({ label: says("x") })))["label/font-family"];
    expect([family("sans-serif"), family('"sans-serif"'), family("'monospace', serif"), family('"Inter", sans-serif')]).toEqual(["sans-serif", '"sans-serif"', '"monospace"', "Inter"]);
  });
  it("says which forced states change something the look carries, a press against hover, and leaves out a state that was not mounted", () => {
    // The button's focus ring is an outline, which counts.
    expect(stateChanges(buttonLook)).toEqual({ hover: true, active: false, "focus-visible": true });
    const lit = look(plainBox, ({ state }) => el("div", "", "", { "background-color": state === "hover" ? "rgb(9, 9, 9)" : "rgba(0, 0, 0, 0)" }));
    expect(stateChanges(lit)).toEqual({ hover: true, active: true, "focus-visible": false });
    expect(stateChanges({ tokens, mounts: buttonLook.mounts.filter((mount) => !["active", "hover"].includes(mount.state)) })).toEqual({ "focus-visible": true });
  });
  it("looks at every element, at border colors only where there is a border, and at a flipped mount against the same mount at rest", () => {
    const edged = (border: Record<string, string>) => stateChanges(look(component("Box", [flag("on")]), ({ state, props }) => {
      const css = { ...border, "border-color": state === "hover" ? "rgb(1, 1, 1)" : "rgb(0, 0, 0)", "background-color": props.on ? "rgb(9, 9, 9)" : "rgba(0, 0, 0, 0)" };
      return el("div", "", "", css, [el("span", "", "x", { "line-height": state === "active" ? "20px" : "normal" })]);
    }));
    expect(edged({})).toEqual({ hover: false, active: true, "focus-visible": false });
    expect([edged({ "border-width": "3px" }).hover, edged({ "border-width": "1px", "border-style": "solid" }).hover]).toEqual([false, true]);
    // The browser's own focus ring is not the component's, so it makes no state. A ring the component draws does.
    const focused = (style: string) => stateChanges(look(plainBox, ({ state }) => el("div", "", "", state === "focus-visible" ? { "outline-style": style, "outline-width": "1px" } : {})))["focus-visible"];
    expect([focused("auto"), focused("solid")]).toEqual([false, true]);
    // A hover that shows only while a true/false prop is on changes the look in that combination. A prop that changes the look by itself is no state.
    const only = (lit: (on: unknown, state: string) => boolean) => stateChanges(look(component("Box", [flag("on")]), ({ state, props }) => el("div", "", "", { "background-color": lit(props.on, state) ? "rgb(9, 9, 9)" : "rgba(0, 0, 0, 0)" }), ["on"])).hover;
    expect([only((on, state) => Boolean(on) && state === "hover"), only((on) => Boolean(on)), only((on, state) => !on && state === "hover")]).toEqual([true, false, true]);
  });
});

describe("codeLook", () => {
  const whole = read(buttonLook, buttonAnatomy, button, buttonSpace);
  it("gives every field of every part in every combination and state, with the token where one gives the value", () => {
    expect([whole.facts.size, whole.cant.size]).toEqual([4 * 3 * (B + T), 0]);
    expect([...whole.facts.keys()].slice(0, 2)).toEqual(["look/size=sm,variant=primary/default/root/flex-direction", "look/size=sm,variant=primary/default/root/justify-content"]);
    expect(at(whole, "size=md,variant=primary/default")).toMatchObject({
      "root/flex-direction": "row", "root/justify-content": "center", "root/align-items": "center", "root/gap": "{space-2}", "root/padding-top": "{space-2}", "root/padding-right": "{space-4}", "root/padding-bottom": "{space-2}",
      "root/padding-left": "{space-4}", "root/background-color": "{color-primary}", ...under("root", { ...widths("1px"), ...radii("{radius-md}") }), "root/border-color": "transparent",
      "children/color": "{color-on-primary}", "children/font-family": "{font-body}", "children/font-size": "{font-size-sm}",
      "children/font-weight": "{font-weight-medium}", "children/line-height": "{line-height-normal}", "children/letter-spacing": "0px", "root/opacity": "1", "children/opacity": "1",
    });
    expect(at(whole, "size=md,variant=primary/hover")["root/background-color"]).toBe("{color-primary-hover}");
    expect(at(whole, "size=sm,variant=ghost/disabled")).toMatchObject({ "root/background-color": "{color-disabled}", "children/line-height": "16px" });
    expect(at(whole, "size=sm,variant=ghost/default")["root/background-color"]).toBe("transparent");
    expect(read({ tokens, mounts: [...buttonLook.mounts].reverse() }, buttonAnatomy, button, buttonSpace).facts).toEqual(whole.facts);
  });
  it("finds the mount through the code names, skips a prop code does not have, and rests a prop the contract does not name", () => {
    const space: Space = { props: [{ name: "kind", options: ["primary", "ghost"] }, { name: "density", options: ["cozy", "tight"] }], states: [] };
    const renamed = read(buttonLook, buttonAnatomy, button, space, names("kind=variant", "children"));
    const ghost = { "root/background-color": "transparent", "root/padding-left": "{space-4}" };
    for (const density of ["cozy", "tight"]) expect(at(renamed, `density=${density},kind=ghost/default`)).toMatchObject(ghost);
    expect(at(read(buttonLook, buttonAnatomy, button, none, names()))).toMatchObject({ ...ghost, "root/background-color": "{color-primary}" });
  });
  it("gives a whole combination one reason when code cannot show it", () => {
    const short = at(read(buttonLook, buttonAnatomy, button, { props: [{ name: "density", options: ["md", "xl"] }], states: [] }, names("density=size")), "density=xl/default");
    expect(Object.values(short)).toEqual(Array(B + T).fill(`can't: code has no option "xl" for size`));
    const broken = look(plainBox, ({ state }) => (state === "hover" ? "boom" : state === "active" ? null : el("div", "", "")));
    const states = read(broken, { root: {} }, plainBox, { props: [], states: ["hover", "active", "disabled"] });
    expect(["hover", "active", "disabled"].map((state) => at(states, `-/${state}`)["root/gap"])).toEqual([
      "can't: the component did not render: boom", "can't: the component rendered nothing", "can't: code has no disabled prop",
    ]);
    expect(at(read({ tokens, mounts: [] }, { root: {} }))["root/gap"]).toBe("can't: it was not rendered this way");
  });
  it("finds each part one step under its parent, and says so when nothing fits or the part above is missing", () => {
    const sized = (tag: string, classes: string, size: string, children: RawNode[] = []) => el(tag, classes, "x", { "font-size": size }, children);
    const card = look(plainBox, () => el("div", "", "", {}, [sized("p", "title", "20px"), sized("p", "body wide", "14px"), sized("span", "", "10px", [sized("i", "", "9px")])]));
    const steps = ["p", ".wide", "p.body.wide", "p:nth-of-type(2)", "span:nth-of-type(1)", "p:nth-of-type(3)", "span > i", "p:nth-of-type(02)", "i"];
    const gone = { bindings: sel("span.missing"), parts: { inner: says("x", "i") } };
    const miss = (step: string) => `can't: nothing in code matches "${step}"`;
    const found = at(read(card, root({ ...Object.fromEntries(steps.map((step, i) => [`t${i}`, says("x", step)])), gone, loose: {} })));
    expect(steps.map((_, i) => found[`t${i}/font-size`])).toEqual(["20px", "14px", "14px", "14px", "10px", ...steps.slice(5).map(miss)]);
    expect([found["gone/gap"], found["inner/color"], found["loose/gap"]]).toEqual([miss("span.missing"), miss("span.missing"), "can't: it has no selector in code"]);
  });
  it("gives a text no values once the element its step finds no longer shows its prop", () => {
    const card = component("Card", [text("title")]);
    const title = el("span", "", "dsc:title", { "font-size": "20px" });
    const anatomy = root({ title: shows("title", "span") });
    expect(at(read(look(card, () => el("div", "", "", {}, [title])), anatomy, card))["title/font-size"]).toBe("20px");
    // An icon is added in front of it. The step "span" now finds the icon, and the icon's look is not the title's.
    const moved = at(read(look(card, () => el("div", "", "", {}, [el("span", "", "", { "font-size": "10px" }), title])), anatomy, card));
    expect([moved["title/font-size"], moved["root/gap"]]).toEqual(["can't: the element found in code does not show the title prop", "0px"]);
  });
  it("reads can't compare where the parts that fill one box did not come out even, as they do in Figma", () => {
    const row = (one: string, two: string) => look(plainBox, () => el("div", "", "", { display: "flex", width: "400px" }, [
      el("i", "", "", { "flex-grow": "1", "inline-size": one }), el("b", "", "", { "flex-grow": "1", "inline-size": two }), el("u", "", "", { "inline-size": "40px" }),
    ]));
    const parts = { first: { bindings: sel("i") }, second: { bindings: sel("b") }, third: { bindings: sel("u") } };
    const uneven = "can't: it fills its box unevenly with another part that fills it; in Figma such parts are even";
    // Each keeps what is in it and they share what is left over: uneven. Only the size along the box changes, and only for the parts that fill.
    // The third has nothing in it, so it hugs nothing: it is as wide as it is laid out.
    expect(at(read(row("120px", "240px"), root(parts)))).toMatchObject({ "first/width": uneven, "second/width": uneven, "third/width": "40px", "first/height": "fill" });
    // Within half a pixel they are even, and a part that grows alone fills what is left, as before.
    expect(at(read(row("180px", "180.4px"), root(parts)))).toMatchObject({ "first/width": "fill", "second/width": "fill" });
  });
  it("reads auto margins at the ends of a row as where the row stands (0239)", () => {
    const row = (...margins: Record<string, string>[]) => look(plainBox, () => el("div", "", "", { display: "flex", "inline-size": "200px" }, margins.map((margin, k) => el(["i", "b"][k]!, "", "", { "inline-size": "20px", ...margin }))));
    const word = (raw: RawLook) => [at(read(raw, root({ one: { bindings: sel("i") } })))["root/justify-content"], read(raw, root({ one: { bindings: sel("i") } })).notCarried.some((line) => line.includes("one: margin"))];
    const [left, right] = [{ "margin-left": "auto" }, { "margin-right": "auto" }];
    expect([word(row(left)), word(row({ ...left, ...right })), word(row(right)), word(row(left, {}))]).toEqual([["flex-end", false], ["center", false], ["flex-start", true], ["flex-end", false]]);
    // Between two items it is the room between them, as before.
    expect(word(row({}, left))[0]).toBe("space-between");
  });
  it("gives a second word where two words say one look (0211)", () => {
    const also = (raw: RawLook, anatomy: Anatomy) => Object.fromEntries([...read(raw, anatomy).also].map(([address, value]) => [address.slice("look/-/default/".length), value]));
    const flex = { display: "flex", "inline-size": "40px", "block-size": "20px" };
    // Nothing is in the box and no one states its size: as large as it is laid out, and it hugs. One that states a size has that alone.
    const empty = (css: Record<string, string>) => look(plainBox, () => el("div", "", "", { ...flex, ...css }));
    expect([at(read(empty({}), root({})))["root/height"], also(empty({}), root({}))["root/height"], also(empty({ height: "20px" }), root({}))["root/height"]]).toEqual(["20px", "hug", undefined]);
    // One whose parts are all hidden here has no second word: a frame in Figma that has come to hug nothing keeps the size it had (0237).
    const hid = look(plainBox, () => el("div", "", "", { ...flex, "block-size": "0px" }, [el("i", "", "", { display: "none" })]));
    const held = root({ mark: { bindings: sel("i") } });
    expect([at(read(hid, held))["root/height"], also(hid, held)["root/height"], also(hid, root({}))["root/height"]]).toEqual(["0px", undefined, "hug"]);
    // A part that fills a box that hugs, with nothing beside it that gives the box a size.
    const alone = look(plainBox, () => el("div", "", "", { ...flex, display: "inline-flex" }, [el("i", "", "", { display: "flex", "flex-grow": "1", "inline-size": "40px", "block-size": "20px" })]));
    expect([at(read(alone, root({ only: { bindings: sel("i") } })))["only/width"], also(alone, root({ only: { bindings: sel("i") } }))["only/width"]]).toEqual(["40px", "fill"]);
    // What a box clips all of is not displayed, and is shown as well.
    const clipped = look(plainBox, () => el("div", "", "", flex, [el("i", "", "", { display: "none", "dsc-beyond": "1" })]));
    expect([at(read(clipped, root({ far: { bindings: sel("i") } })))["far/display"], also(clipped, root({ far: { bindings: sel("i") } }))["far/display"]]).toEqual(["none", "shown"]);
  });
  it("reads a box whose elements have no part as large as it is laid out: a frame in Figma would hug nothing", () => {
    // A track with a bar in it that the contract has no part for. It hugs the bar in code; in Figma nothing is in it.
    const track = (parts: boolean) => at(read(look(plainBox, () => el("div", "", "", { display: "inline-flex", "inline-size": "64px", "block-size": "8px" }, [el("i", "", "", { "inline-size": "64px", "block-size": "8px" })])), root(parts ? { bar: { bindings: sel("i") } } : {})));
    expect(track(false)).toMatchObject({ "root/width": "64px", "root/height": "8px" });
    // With a part for the bar the track hugs it, as before.
    expect(track(true)).toMatchObject({ "root/width": "hug", "bar/width": "64px" });
  });
  it("reads a size as the styles state it, and where they say nothing, from the layout the element is in", () => {
    const edged = { "box-sizing": "border-box", padding: "{space-1}", "border-width": "1px", "border-style": "solid" };
    const row = look(plainBox, () => el("div", "", "", { display: "flex", width: "200px", "min-height": "40px", ...edged }, [
      el("i", "", "", { "flex-grow": "1" }), el("b", "", "", { "align-self": "center", width: "{space-4}", height: "calc(100% - 8px)" }),
      el("u", "", "", { height: "100%", "min-width": "50%", "max-width": "{space-4}", padding: "0px 2px" }), el("p", "", "hi"),
    ]));
    const parts = { grows: { bindings: sel("i") }, fixed: { bindings: sel("b") }, tall: { bindings: sel("u") }, words: says("hi", "p") };
    expect(at(read(row, root(parts)))).toMatchObject({
      // A length is the whole box. This one counts its paddings and border already.
      "root/width": "200px", "root/height": "hug", "root/min-width": "0px", "root/min-height": "40px", "root/max-width": "none",
      // In a flex box: along it, what grows fills; across it, what stretches fills.
      "grows/width": "fill", "grows/height": "fill", "fixed/width": "{space-4}", "fixed/height": "can't: its height is calc(100% - 8px)",
      "tall/width": "hug", "tall/height": "fill", "tall/min-width": "can't: its min-width is 50%", "tall/max-width": "20px", "words/width": "hug", "words/height": "hug",
    });
    // In a plain block: a block fills the width, an inline element hugs whatever its styles say, and text fills the width as text does.
    const card = look(plainBox, () => el("section", "", "Total", { height: "48px", padding: "4px 0px" }, [el("span", "", "x", { display: "inline", width: "80px" }), el("div", "", "y")]));
    expect(at(read(card, root({ total: says("Total"), tag: says("x", "span"), body: says("y", "div") })))).toMatchObject({
      "root/width": "fill", "root/height": "56px", "total/width": "fill", "total/height": "hug", "tag/width": "hug", "body/width": "fill", "body/height": "hug",
    });
    // A button puts its own text in the middle, and that text hugs in a flex box.
    const close = (display: string) => at(read(look(plainBox, () => el("button", "", "x", { display })), root({ label: says("x") })));
    expect([close("inline-block")["root/align-items"], close("inline-block")["label/width"], close("inline-flex")["root/align-items"], close("inline-flex")["label/width"]]).toEqual(["center", "fill", "flex-start", "hug"]);
  });
  it("names a size an aspect-ratio leaves open where it is not exact: the other size is not in pixels, or the box was not laid out as the ratio says", () => {
    const high = (css: Record<string, string>) => at(read(look(plainBox, () => el("div", "", "", { "aspect-ratio": "1 / 1", ...css })), { root: {} }))["root/height"];
    expect(high({ width: "40px", "inline-size": "40px", "block-size": "40px" })).toBe("40px");
    expect(high({ "inline-size": "200px", "block-size": "200px" })).toBe("can't: its height follows its width, which is not in pixels (aspect-ratio: 1 / 1)");
    expect(high({ width: "40px", "inline-size": "40px", "block-size": "64px" })).toBe("can't: its height is not what its aspect-ratio gives: it is stretched, or what is in it pushes it (aspect-ratio: 1 / 1)");
    // Without a ratio nothing changes: the height is the layout's.
    expect(high({ "aspect-ratio": "auto", width: "40px" })).toBe("hug");
  });
  it("reads a plain block of blocks as a column, and the space between items as the gap, whatever makes it", () => {
    const p = (css: Record<string, string> = {}) => el("p", "", "x", css);
    const box = (css: Record<string, string>, children: RawNode[]) => at(read(look(plainBox, () => el("div", "", "", css, children)), { root: {} }));
    // In a plain block the margins of two neighbors collapse: the larger one counts, and it is a token when a token gives it.
    expect(box({}, [p({ "margin-bottom": "{space-2}" }), p({ "margin-top": "4px", "margin-bottom": "{space-2}" }), p()]))
      .toMatchObject({ "root/flex-direction": "column", "root/justify-content": "flex-start", "root/align-items": "flex-start", "root/gap": "{space-2}" });
    expect(box({}, [p({ "margin-bottom": "8px" }), p(), p()])["root/gap"]).toBe("can't: its items are not spaced evenly");
    // In a flex box the gap and the margins add up. One token alone has to give the space for it to be named.
    const flex = { display: "flex" };
    expect(box(flex, [p({ "margin-right": "{space-2}" }), p({ "margin-right": "{space-2}" }), p()])["root/gap"]).toBe("{space-2}");
    expect(box({ ...flex, gap: "{space-1}" }, [p({ "margin-right": "4px" }), p()])["root/gap"]).toBe("8px");
    expect(box({ ...flex, "flex-direction": "column", gap: "{space-1}" }, [p({ "margin-right": "4px" }), p()])["root/gap"]).toBe("{space-1}");
    // Two items with an auto margin between them, and no other room there, stand at the two ends: space-between, whatever the box says. Any other room, an auto
    // margin on an outer side, or a third item is another thing.
    const pushed = (css: Record<string, string>, ...items: RawNode[]) => { const got = box({ ...flex, ...css }, items); return [got["root/justify-content"], got["root/gap"]]; };
    const named = "can't: an item is pushed away by an auto margin";
    expect([pushed({}, p({ "margin-right": "auto" }), p()), pushed({ "justify-content": "center" }, p(), p({ "margin-left": "auto" })), pushed({ "flex-direction": "column" }, p({ "margin-bottom": "auto" }), p())])
      .toEqual(Array(3).fill(["space-between", "0px"]));
    expect([pushed({ gap: "8px" }, p({ "margin-right": "auto" }), p()), pushed({}, p({ "margin-right": "auto" }), p({ "margin-left": "4px" })), pushed({}, p({ "margin-right": "auto" }), p(), p())])
      .toEqual(Array(3).fill(["flex-start", named]));
    expect(pushed({}, p({ "margin-left": "auto", "margin-right": "auto" }), p())).toEqual(["flex-start", named]);
    // Items that overlap have a gap under zero (0095).
    expect(box(flex, [p(), p({ "margin-left": "-4px" })])["root/gap"]).toBe("-4px");
    // What is not shown or is out of the flow takes no part. Inline elements side by side, and a float, are no column.
    expect(box({}, [p({ "margin-bottom": "8px" }), p({ position: "absolute" }), p({ display: "none" })])).toMatchObject({ "root/flex-direction": "column", "root/gap": "0px" });
    const not = "can't: its layout is not a row or a column";
    expect([box({}, [p(), el("b", "", "y", { display: "inline" })])["root/flex-direction"], box({}, [p({ float: "left" })])["root/flex-direction"]]).toEqual([not, not]);
  });
  it("reads a grid of one row with named areas as a row, each item in the column of its area (0142)", () => {
    const [p, i] = ["p", "i"].map((tag) => (area: string, css: Record<string, string> = {}) => el(tag, "", "", { ...Object.fromEntries(["grid-row-start", "grid-row-end", "grid-column-start", "grid-column-end"].map((line) => [line, area])), ...css }));
    const parts = root({ p: { bindings: sel("p") }, i: { bindings: sel("i") } });
    const base = { display: "grid", "grid-template-areas": '"icon body more last"', "grid-template-columns": "auto 1fr auto auto", "grid-template-rows": "1fr", "align-items": "center" };
    const grid = (css: Record<string, string>, children: RawNode[]) => at(read(look(plainBox, () => el("div", "", "", { ...base, ...css }, children)), parts));
    // The mark in the first area and the words in the second: a row, the one as wide as what is in it and the other filling. The two columns with nothing in them take no room.
    expect(grid({}, [p!("icon", { "margin-right": "8px" }), i!("body")])).toMatchObject({ "root/flex-direction": "row", "root/align-items": "center", "root/gap": "8px", "p/width": "hug", "i/width": "fill" });
    expect(grid({ "grid-template-areas": '"icon body"', "grid-template-columns": "24px auto", "column-gap": "4px", "justify-content": "start" }, [p!("icon"), i!("body")])).toMatchObject({ "root/flex-direction": "row", "root/gap": "4px", "p/width": "24px", "i/width": "hug" });
    // An empty column that takes room keeps it no row: one with a size, one beside a gap, and one with no column beside it that takes the room that is left.
    const empty = "can't: its grid has a track with no item in it";
    const direction = (css: Record<string, string>, children: RawNode[]) => grid(css, children)["root/flex-direction"];
    expect(([{ "grid-template-columns": "auto 1fr 24px auto" }, { "column-gap": "8px" }, { "grid-template-columns": "auto auto auto auto" }] as Record<string, string>[]).map((css) => direction(css, [p!("icon"), i!("body")]))).toEqual([empty, empty, empty]);
    // So do a name that spans and areas in two rows. Items in another order than their areas stand in the order of the areas, and areas beyond
    // the columns stated are columns as large as what is in them (0408). An item with no area stands in the next column no item names, as the
    // browser places it (0355).
    const placed = "can't: its grid has named areas, or an item that is placed by a line or a name, spans tracks or has an order of its own";
    expect([direction({}, [p!("body"), i!("icon")]), direction({ "grid-template-areas": '"icon body body last"' }, [p!("icon"), i!("body")]), direction({ "grid-template-areas": '"icon body" "more last"' }, [p!("icon"), i!("body")]),
      direction({ "grid-template-columns": "auto 1fr" }, [p!("icon"), i!("body")]), direction({}, [p!("icon"), el("i", "", "")])]).toEqual(["row", placed, placed, "row", "row"]);
  });
  it("reads a grid of one row or one column as that row or column, with each item as large as its track", () => {
    const [p, i, b] = ["p", "i", "b"].map((tag) => (css: Record<string, string> = {}) => el(tag, "", "", css));
    const parts = root({ p: { bindings: sel("p") }, i: { bindings: sel("i") }, b: { bindings: sel("b") } });
    const grid = (css: Record<string, string>, children: RawNode[], text = "") => at(read(look(plainBox, () => el("div", "", text, { display: "grid", ...css }, children)), parts));
    // With nothing more said every item gets a row of its own: a column. The gap between rows counts, with the items' margins added. An item stretches across.
    expect(grid({ gap: "{space-2} 4px" }, [p!(), i!()])).toMatchObject({
      "root/flex-direction": "column", "root/justify-content": "flex-start", "root/align-items": "flex-start", "root/gap": "{space-2}", "p/width": "fill", "p/height": "hug", "i/width": "fill",
    });
    expect(grid({ gap: "4px" }, [p!(), i!({ "margin-top": "4px" })])["root/gap"]).toBe("8px");
    // As many columns as items: a row. Each item is as large as its track, and where the grid puts it in its cell is where the row has its items.
    expect(grid({ "grid-template-columns": "auto 1fr 24px", "column-gap": "12px", "align-items": "center" }, [p!(), i!(), b!()])).toMatchObject({
      "root/flex-direction": "row", "root/justify-content": "flex-start", "root/align-items": "center", "root/gap": "12px",
      "p/width": "hug", "i/width": "fill", "b/width": "24px", "p/height": "hug",
    });
    expect(grid({ "grid-template-columns": "repeat(2, minmax(0px, 1fr))" }, [p!(), i!()])).toMatchObject({ "root/flex-direction": "row", "p/width": "fill", "i/width": "fill", "p/height": "fill" });
    // A new column for each item, with `grid-auto-flow: column`. Stated columns come first, and the rest are as wide as what is in them.
    const flowing = { "grid-auto-flow": "column", "grid-template-columns": "auto 1fr" };
    expect(grid(flowing, [p!(), i!(), b!()])).toMatchObject({ "root/flex-direction": "row", "root/justify-content": "flex-start", "p/width": "hug", "i/width": "fill", "b/width": "hug" });
    // Columns that are as wide as what is in them share the room that is left, unless the box hugs or says how its columns are packed.
    const shared = "can't: its columns share the room that is left";
    const boxes: Record<string, string>[] = [{ display: "grid" }, { display: "inline-grid" }, { "justify-content": "end" }, { "justify-content": "space-between" }];
    expect(boxes.map((css) => grid({ "grid-auto-flow": "column", ...css }, [p!(), i!()])["root/justify-content"]))
      .toEqual([shared, "flex-start", "flex-end", "space-between"]);
    expect(grid({ "grid-auto-flow": "column" }, [p!(), i!()])).toMatchObject({ "root/flex-direction": "row", "p/width": "hug" });
    // So do rows, in a box that states its height.
    expect([grid({ height: "100px" }, [p!(), i!()])["root/justify-content"], grid({ height: "100px", "align-content": "center" }, [p!(), i!()])["root/justify-content"]]).toEqual(["can't: its rows share the room that is left", "center"]);
    // One thing put in the middle: its cell is the whole box. That holds for the box's own words too.
    const middle = { "align-items": "center", "justify-items": "center", height: "40px" };
    expect(grid(middle, [p!()])).toMatchObject({ "root/flex-direction": "column", "root/justify-content": "center", "root/align-items": "center", "p/width": "hug", "p/height": "hug" });
    expect(grid(middle, [], "x")).toMatchObject({ "root/flex-direction": "column", "root/justify-content": "center", "root/align-items": "center" });
    // The last item at the start of the room that is left hugs, and the room after it moves nothing (0159). Seen on the sixteenth system's Alert.
    const started = { "grid-auto-flow": "column", "grid-template-columns": "auto 1fr", "justify-items": "start", "align-items": "center" };
    expect(grid(started, [p!(), i!()])).toMatchObject({ "root/flex-direction": "row", "root/justify-content": "flex-start", "root/align-items": "center", "p/width": "hug", "i/width": "hug", "i/height": "hug" });
    expect(grid({ height: "100px", "grid-template-rows": "auto 1fr", "align-items": "start" }, [p!(), i!()])).toMatchObject({ "root/flex-direction": "column", "i/height": "hug", "i/width": "fill" });
    const short = [{ "grid-template-columns": "1fr auto" }, { "justify-items": "end" }, { "grid-template-columns": "auto 200px" }].map((css) => grid({ ...started, ...css }, [p!(), i!()])["root/flex-direction"]);
    expect(short).toEqual(Array(3).fill("can't: an item of its grid does not fill its track"));
    // Everything else is named, and such a grid's gap still reads as none.
    const named = (css: Record<string, string>, children: RawNode[]) => { const got = grid(css, children); return [got["root/flex-direction"], got["root/gap"]]; };
    const placed = "can't: its grid has named areas, or an item that is placed by a line or a name, spans tracks or has an order of its own";
    const track = "can't: its grid has a track that is not in pixels, one share of the room that is left (1fr), or as large as what is in it";
    const unfilled = "can't: an item of its grid does not fill its track";
    expect(named({ "grid-template-columns": "1fr 1fr", "grid-template-rows": "20px", gap: "8px" }, [p!(), i!(), b!()])).toEqual(["can't: its grid has more than one row and more than one column", "0px"]);
    expect([named({}, [p!({ "grid-column-end": "span 2" })])[0], named({}, [p!({ order: "1" }), i!()])[0], named({ "grid-template-areas": '"a b"' }, [p!()])[0]]).toEqual([placed, placed, placed]);
    expect(["repeat(auto-fill, minmax(100px, 1fr))", "50% auto"].map((columns) => named({ "grid-template-columns": columns }, [p!(), i!()])[0])).toEqual([track, track]);
    // As small as an item with words in it is can't compare; as small as one with none is as large as what is in it, and an auto column beside it
    // takes the room that is left (0333).
    expect(named({ "grid-template-columns": "min-content auto" }, [el("p", "", "x", {}), i!()])[0]).toEqual(track);
    expect(grid({ "grid-template-columns": "min-content auto" }, [p!(), i!()])).toMatchObject({ "root/flex-direction": "row", "p/width": "hug", "i/width": "fill" });
    // Columns of other shares, and one with nothing in it, are a grid in Figma too (0182), unless something in it stands elsewhere than at the start.
    // An empty column at the end that takes no room is left out, and the grid is a row (0404).
    expect(["1fr 2fr", "auto 1fr auto"].map((columns) => grid({ "grid-template-columns": columns }, [p!(), i!()])["root/grid-template-columns"])).toEqual(["1fr 2fr", "none"]);
    expect(named({ "grid-template-columns": "auto 1fr auto", "align-items": "center" }, [p!(), i!()])[0]).toBe("row");
    expect(named({ "grid-template-columns": "auto 1fr 8px", "align-items": "center" }, [p!(), i!()])[0]).toBe("can't: its grid has a track with no item in it");
    expect([named({ "grid-template-columns": "auto 1fr" }, [p!(), i!({ width: "10px" })])[0], named({ "grid-template-columns": "24px 1fr" }, [el("img", "", ""), i!()])[0], named({ "grid-template-columns": "1fr auto" }, [p!({ "justify-self": "center" }), i!()])[0]])
      .toEqual(["row", "row", unfilled]);
    expect([named({ "grid-template-columns": "200px" }, [p!(), i!()])[0], named({ "justify-content": "center" }, [p!(), i!()])[0]]).toEqual(["can't: its one column does not span the box", "can't: its one column does not span the box"]);
    // A box that states it is as wide as what is in it is its one column, whatever packs the column (0111). Seen on the seventh system's Badge.
    const snug = grid({ "justify-content": "center", "align-items": "center", width: "fit-content", height: "20px" }, [p!()]);
    expect([snug["root/flex-direction"], snug["root/justify-content"], snug["root/width"], snug["p/width"]]).toEqual(["column", "center", "hug", "fill"]);
    // One thing that the grid packs somewhere in its box stands there, and so do several that each stand in the track as it stands in the box (0234).
    const packed = (css: Record<string, string>, children: RawNode[]) => { const got = grid({ width: "200px", height: "40px", ...css }, children); return ["flex-direction", "justify-content", "align-items"].map((field) => got[`root/${field}`]); };
    const amid = { "justify-content": "center", "align-content": "center" };
    expect([packed(amid, [p!()]), packed({ ...amid, "justify-items": "center" }, [p!(), i!()]), packed({ "justify-content": "end" }, [p!()]), packed({ ...amid, "grid-auto-flow": "column", "align-items": "center" }, [p!(), i!()])])
      .toEqual([["column", "center", "center"], ["column", "center", "center"], ["column", "flex-start", "flex-end"], ["row", "center", "center"]]);
    expect(grid({ width: "200px", height: "40px", ...amid }, [p!()])["p/width"]).toBe("hug");
    expect(packed({ ...amid, "justify-items": "start" }, [p!(), i!()])[0]).toBe("can't: its one column does not span the box");
    expect(grid({}, [p!()], "words between")["root/flex-direction"]).toBe("can't: its layout is not a row or a column");
  });
  it("reads elements side by side in a line as a row on the baseline, with the box's own words where they stand", () => {
    const inline = (tag: string, css: Record<string, string> = {}, more: Partial<RawNode> = {}) => Object.assign(el(tag, "", "x", { display: "inline", ...css }), more);
    const box = (children: RawNode[], more: Partial<RawNode> = {}, css: Record<string, string> = {}) => at(read(look(plainBox, () => Object.assign(el("div", "", "", css, children), more)), root({ i: { bindings: sel("i") }, b: { bindings: sel("b") } })));
    // Elements in the line, on the baseline: a row. Each hugs, and the margins they turn to each other are the gap.
    expect(box([inline("i", { "margin-right": "{space-2}" }), inline("b", { display: "inline-block" })])).toMatchObject({
      "root/flex-direction": "row", "root/justify-content": "flex-start", "root/align-items": "baseline", "root/gap": "{space-2}", "i/width": "hug", "b/width": "hug",
    });
    // White space between two of them is room too, as wide as the reader found it. With a margin beside it no one token gives the space.
    expect(box([inline("i"), inline("b", {}, { lead: 4.45 })])["root/gap"]).toBe("4.45px");
    expect(box([inline("i", { "margin-right": "{space-2}" }), inline("b", {}, { lead: 4.45 })])["root/gap"]).toBe("12.45px");
    // The box's own words stand among them where they are, when they are one piece: here between the two, with room before the words and none after.
    const words = { text: "words", textAt: 1, textLead: 4 };
    expect([box([inline("i"), inline("b")], words)["root/gap"], box([inline("i"), inline("b", {}, { lead: 4 })], words)["root/gap"], box([inline("i"), inline("b")], words)["root/flex-direction"]])
      .toEqual(["can't: its items are not spaced evenly", "4px", "row"]);
    // An element off the baseline, a block among them, or words in more than one piece: no row.
    const not = "can't: its layout is not a row or a column";
    expect([box([inline("i", { "vertical-align": "middle" }), inline("b")]), box([inline("i"), el("b", "", "x")]), box([inline("i"), inline("b")], { text: "two pieces" })].map((got) => got["root/flex-direction"])).toEqual([not, not, not]);
    // Such a row is a line of text: where it stands in the box is said by text-align, with the direction the text runs in. A line spread over the width has no word.
    const stands = (css: Record<string, string>) => box([inline("i"), inline("b")], {}, css)["root/justify-content"];
    const lines: Record<string, string>[] = [{ "text-align": "center" }, { "text-align": "right" }, { "text-align": "end" }, { "text-align": "start", direction: "rtl" }, { "text-align": "end", direction: "rtl" }, { "text-align": "justify" }];
    expect(lines.map(stands))
      .toEqual(["center", "flex-end", "flex-end", "flex-end", "flex-start", "can't: its line of items is placed in a way a row in Figma has no word for (text-align: justify)"]);
    // A button puts its own words in the middle from top to bottom, also where all that is in it besides is out of the flow or not displayed.
    const middle = (children: RawNode[]) => at(read(look(plainBox, () => el("button", "", "Go", { display: "inline-block" }, children)), root({})))["root/align-items"];
    expect([middle([]), middle([el("i", "", "x", { position: "absolute" })]), middle([el("i", "", "x", { display: "none" })])]).toEqual(["center", "center", "center"]);
    // One level up the same holds for blocks: the words stand in the column at their place, and a margin toward them is the gap.
    expect(box([el("i", "", "x", { "margin-bottom": "8px" }), el("b", "", "x", { "margin-top": "8px" })], { text: "words", textAt: 1 })).toMatchObject({ "root/flex-direction": "column", "root/gap": "8px" });
  });
  it("proposes a text for a box's own words at their place among its parts, and names the elements left out of words that are read as one text", () => {
    const words = look(plainBox, () => Object.assign(el("label", "", "Name", {}, [el("svg", "", "", {}), el("span", "", "*", { display: "inline" })]), { textAt: 1 }));
    expect(Object.keys(proposeAnatomy(words, plainBox, new Map()).root.parts!)).toEqual(["svg", "root-text", "span"]);
    const sentence = look(plainBox, () => el("div", "", "", {}, [Object.assign(el("p", "", "Press Esc to dismiss."), { inner: ["kbd"] })]));
    expect(read(sentence, root({ hint: says("Press Esc to dismiss.", "p") })).notCarried).toEqual(["hint: its words have elements in them, whose own styles are not carried (kbd)"]);
  });
  it("gives a text in its box's element the opacity 1, and a text with an element of its own that element's", () => {
    const dim = look(plainBox, () => el("div", "", "x", { opacity: "0.5" }, [el("span", "", "y", { opacity: "0.25" })]));
    expect(at(read(dim, root({ label: says("x"), note: says("y", "span") })))).toMatchObject({ "root/opacity": "0.5", "label/opacity": "1", "note/opacity": "0.25" });
  });
  it("reads a part that a true/false prop shows, and the parts under it, from the mount that has the prop on", () => {
    const shown = read(alertLook, alertAnatomy, alert, { props: [{ name: "tone", options: ["info", "danger"] }], states: [] });
    expect(shown.cant.size).toBe(0);
    expect(at(shown, "tone=danger/default")).toMatchObject({ "div/flex-direction": "column", "button/padding-left": "{space-1}", "button-text/font-family": "Arial" });
    const line = component("Line", [flag("lined", true)]);
    const lined = look(line, ({ props }) => el("div", "", "", {}, props.lined ? [el("hr", "", "", { "border-radius": "2px" })] : []));
    const rule = (visible: string): Anatomy => root({ hr: { visible: { prop: visible }, bindings: sel("hr") } });
    expect(at(read(lined, rule("ruled"), line, none, names("ruled=lined")))["hr/border-top-left-radius"]).toBe("2px");
    expect(at(read(lined, rule("ghost")))["hr/border-top-left-radius"]).toBe("can't: code has no ghost prop");
  });

  const solid = { "border-style": "solid" };
  /** One element: its css, what its fields read as, its child elements, and styles that its tokens do not stand for. */
  it.each<[Record<string, string>, Record<string, string>, RawNode[]?, Record<string, string>?]>([
    // Direction and gap come from a flex box. A box that is not one is a row with no gap, as long as it has no child elements.
    [{ gap: "8px" }, { "flex-direction": "row", gap: "0px" }],
    [{}, { "flex-direction": "can't: its layout is not a row or a column", gap: "0px" }, [el("i", "", "")]],
    [{ display: "flex", "flex-direction": "column", gap: "{space-1} 8px" }, { "flex-direction": "column", gap: "{space-1}" }, [el("i", "", "")]],
    // A reversed row is a row, packed at the other end (0105). Written right to left as well, it is not read.
    [{ display: "inline-flex", "flex-direction": "row-reverse", gap: "4px {space-2}" }, { "flex-direction": "row", "justify-content": "flex-end", gap: "{space-2}" }],
    [{ display: "flex", "flex-direction": "column-reverse", direction: "rtl" }, { "flex-direction": "can't: its direction is reversed" }],
    [{ display: "flex" }, { gap: "0px" }],
    [{ display: "flex", gap: "5%" }, { gap: "can't: it is not in pixels (5%)" }],
    // Where the items sit is read from a flex box. That they stretch is their size, not the box's alignment.
    [{ display: "flex", "justify-content": "space-between", "align-items": "stretch" }, { "justify-content": "space-between", "align-items": "flex-start" }],
    [{ display: "inline-flex", "justify-content": "end", "align-items": "baseline" }, { "justify-content": "flex-end", "align-items": "baseline" }],
    [{ display: "flex", "justify-content": "stretch", "align-items": "last baseline" }, { "justify-content": "can't: its justify-content is stretch", "align-items": "can't: its align-items is last baseline" }],
    [{ "justify-content": "center", "align-items": "center" }, { "justify-content": "flex-start", "align-items": "flex-start" }],
    [{ "align-items": "center" }, { "justify-content": "can't: its layout is not a row or a column" }, [el("i", "", "")]],
    // A background is one color.
    [{ "background-color": "rgba(15, 23, 42, 0.16)" }, { "background-color": "#0f172a/16%" }],
    // Over the color a box can have gradients along a line, the top one first. A color with no place stands evenly between its neighbors.
    [{ "background-color": "rgb(1, 2, 3)", "background-image": "linear-gradient(rgb(255, 0, 0), rgba(0, 0, 255, 0.5))" }, { "background-color": "#010203", "background-image": "linear-gradient(180deg, #ff0000 0%, #0000ff/50% 100%)" }],
    [{ "background-image": "linear-gradient(to right, rgb(0, 0, 0), rgb(9, 9, 9), rgb(18, 18, 18) 80%, rgb(255, 255, 255))" }, { "background-image": "linear-gradient(90deg, #000000 0%, #090909 40%, #121212 80%, #ffffff 100%)" }],
    [{ "background-image": "linear-gradient(-45deg, rgb(0, 0, 0) 60%, rgb(255, 255, 255) 40%), linear-gradient(0.25turn, rgb(0, 0, 0), rgb(255, 255, 255))" }, { "background-image": "can't: its gradient runs 0.25turn, which is not an angle in degrees, a side or a corner" }],
    [{ "background-image": "linear-gradient(-45deg, rgb(0, 0, 0) 60%, rgb(255, 255, 255) 40%), linear-gradient(rgb(0, 0, 0), rgb(255, 255, 255))" }, { "background-image": "linear-gradient(315deg, #000000 60%, #ffffff 60%), linear-gradient(180deg, #000000 0%, #ffffff 100%)" }],
    // A line to a corner keeps its word, since its angle is another one at every size. A browser names the side first.
    [{ "background-image": "linear-gradient(to right top, rgb(0, 0, 0), rgb(255, 255, 255))" }, { "background-image": "linear-gradient(to top right, #000000 0%, #ffffff 100%)" }],
    // A hair under a full turn is written with two decimals, and that is a full turn: it reads as none, which the contract's own check takes.
    [{ "background-image": "linear-gradient(359.996deg, rgb(0, 0, 0), rgb(255, 255, 255))" }, { "background-image": "linear-gradient(0deg, #000000 0%, #ffffff 100%)" }],
    [{ "background-image": "linear-gradient(to left bottom, rgb(0, 0, 0), rgba(0, 0, 0, 0) 50%), linear-gradient(to right, rgb(0, 0, 0), rgb(255, 255, 255))" }, { "background-image": "linear-gradient(to bottom left, #000000 0%, transparent 50%), linear-gradient(90deg, #000000 0%, #ffffff 100%)" }],
    [{ "background-image": "linear-gradient(rgb(0, 0, 0) 10px, rgb(255, 255, 255))" }, { "background-image": "can't: its gradient has a color the tool does not read, or one whose place is not a percent" }],
    [{ "background-image": "linear-gradient(160deg, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0) 120%)" }, { "background-image": "linear-gradient(160deg, #ffffff/16% 0%, #ffffff/3% 100%)" }],
    [{ "background-image": "linear-gradient(160deg, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0))" }, { "background-image": "linear-gradient(160deg, #ffffff/16% 0%, transparent 100%)" }],
    // A gradient around the middle, when nothing more is said about it. A circle, a size or a place is more.
    [{ "background-image": "radial-gradient(rgb(0, 0, 0), rgb(9, 9, 9) 30%, rgba(255, 255, 255, 0.5))" }, { "background-image": "radial-gradient(#000000 0%, #090909 30%, #ffffff/50% 100%)" }],
    [{ "background-image": "radial-gradient(rgba(0, 0, 0, 0) 20%, rgb(255, 255, 255))" }, { "background-image": "radial-gradient(transparent 20%, #ffffff 100%)" }],
    [{ "background-image": "radial-gradient(circle, rgb(0, 0, 0), rgb(255, 255, 255))" }, { "background-image": "can't: its gradient is not the plain one around the middle of the box (circle)" }],
    [{ "background-image": "radial-gradient(at 0% 0%, rgb(0, 0, 0), rgb(255, 255, 255))" }, { "background-image": "can't: its gradient is not the plain one around the middle of the box (at 0% 0%)" }],
    [{ "background-image": "radial-gradient(closest-side, rgb(0, 0, 0), rgb(255, 255, 255))" }, { "background-image": "can't: its gradient is not the plain one around the middle of the box (closest-side)" }],
    [{ "background-image": "repeating-radial-gradient(rgb(0, 0, 0), rgb(9, 9, 9) 10%)" }, { "background-image": "can't: its background is not a picture of the bundle or a gradient along a line or around the middle (repeating-radial-gradient(rgb(0, 0, 0), rgb(9, 9, 9) 10%))" }],
    [{ "background-image": "conic-gradient(rgb(0, 0, 0), rgb(255, 255, 255))" }, { "background-image": "can't: its background is not a picture of the bundle or a gradient along a line or around the middle (conic-gradient(rgb(0, 0, 0), rgb(255, 255, 255)))" }],
    [{ "background-image": 'url("https://example.com/a.png")' }, { "background-color": "transparent", "background-image": 'can\'t: its background is not a picture of the bundle or a gradient along a line or around the middle (url("https://example.com/a.png"))' }],
    [{ "background-color": "lch(50 20 260)" }, { "background-color": "can't: its color is not one the tool reads (lch(50 20 260))" }],
    // A text is upright or italic. Leaning by an angle is not a word the look has.
    [{ "font-style": "italic" }, { "font-style": "italic" }],
    [{ "font-style": "oblique 10deg" }, { "font-style": "can't: its font-style is oblique 10deg" }],
    // An aspect-ratio gives the size that is left open, in pixels, where the other is in pixels and the browser laid the box out as the ratio says. The paddings count.
    [{ width: "40px", "aspect-ratio": "1 / 1", "inline-size": "40px", "block-size": "40px" }, { width: "40px", height: "40px" }],
    [{ height: "90px", "aspect-ratio": "16 / 9", "inline-size": "160px", "block-size": "90px", padding: "4px" }, { width: "168px", height: "98px" }],
    // A border is a solid line on each side, in one color. Where a side has no line it has no width, and where none has, there is no color, whatever the styles say.
    [{ ...solid, "border-width": "2px", "border-color": "{color-primary}" }, { ...widths("2px"), "border-color": "{color-primary}" }],
    [{ "border-width": "3px", "border-color": "{color-clear}" }, { ...widths("0px"), "border-color": "transparent" }],
    [{ ...solid, "border-width": "0px", "border-color": "{color-primary}" }, { "border-color": "transparent" }],
    [{ ...solid, "border-width": "1px {space-1}" }, { ...widths("1px", "{space-1}"), "border-color": "#000000" }],
    [{ ...solid, "border-width": "1px", "border-bottom-style": "hidden" }, widths("1px", "1px", "0px", "1px")],
    // A border is solid, dashed or dotted, on every side that has a line. Dashes are as long as the border is wide, so the widths have to be one.
    [{ "border-style": "dashed", "border-width": "1px" }, { ...widths("1px"), "border-color": "#000000", "border-style": "dashed" }],
    [{ "border-style": "dotted", "border-width": "0px 0px 2px" }, { "border-bottom-width": "2px", "border-style": "dotted" }],
    [{ "border-style": "solid", "border-width": "0px" }, { "border-style": "solid" }],
    [{ "border-style": "double", "border-width": "3px" }, { ...widths("can't: its border is not solid, dashed or dotted"), "border-color": "can't: its border is not solid, dashed or dotted", "border-style": "can't: its border is not solid, dashed or dotted" }],
    [{ "border-style": "solid dashed", "border-width": "1px" }, { ...widths("1px"), "border-style": "can't: its border sides differ in style" }],
    [{ "border-style": "dashed", "border-width": "1px 2px" }, { ...widths("1px", "2px"), "border-style": "can't: its border is dashed, with sides of different widths" }],
    // The border's color is the one most sides with a line have, the first such on a tie. Every other side says its own, as a token where one gives it.
    [{ ...solid, "border-width": "1px", "border-color": "rgb(1, 1, 1) rgb(2, 2, 2)" }, { ...widths("1px"), "border-color": "#010101", "border-top-color": "auto", "border-right-color": "#020202", "border-bottom-color": "auto", "border-left-color": "#020202" }],
    [{ ...solid, "border-width": "1px", "border-color": "rgb(1, 1, 1) rgb(1, 1, 1) {color-primary}" }, { "border-color": "#010101", "border-bottom-color": "{color-primary}", "border-left-color": "auto", "border-top-color": "auto" }],
    [{ ...solid, "border-width": "1px", "border-color": "rgba(0, 0, 0, 0) rgba(0, 0, 0, 0) {color-primary}" }, { "border-color": "transparent", "border-bottom-color": "{color-primary}" }],
    // A side with no line has no color of its own, and is free. One gradient draws the rest down the frame or across it, not both.
    [{ ...solid, "border-width": "1px 0px 1px 4px", "border-color": "rgb(1, 1, 1) rgb(9, 9, 9) rgb(2, 2, 2) rgb(3, 3, 3)" }, { "border-color": "#010101", "border-top-color": "auto", "border-right-color": "auto", "border-bottom-color": "#020202", "border-left-color": "#030303" }],
    // Two sides that meet in two colors, both wider than 1px: code joins them in a diagonal (0045). The border is named as a whole.
    [{ ...solid, "border-width": "2px 0px 2px 4px", "border-color": "rgb(1, 1, 1) rgb(9, 9, 9) rgb(2, 2, 2) rgb(3, 3, 3)" }, Object.fromEntries(["border-color", "border-left-color", "border-top-width", "border-style"].map((field) => [field, "can't: two of its sides that meet differ in color and are both wider than 1px: code joins them in a diagonal, and Figma draws each side to the corner"]))],
    // A border is drawn as a whole or not at all, so where its colors cannot be said, neither can its widths or its style.
    [{ ...solid, "border-width": "1px", "border-color": "rgb(1, 1, 1) rgb(2, 2, 2) rgb(3, 3, 3) rgb(4, 4, 4)" }, Object.fromEntries(["color", "top-color", "right-color", "bottom-color", "left-color", "top-width", "left-width", "style"].map((field) => [`border-${field}`, "can't: its border differs in color from left to right, and from top to bottom too"]))],
    [{ ...solid, "border-width": "0px 0px 2px", "border-bottom-color": "lch(50 20 260)" }, Object.fromEntries(["color", "bottom-color", "top-width", "bottom-width", "style"].map((field) => [`border-${field}`, "can't: its color is not one the tool reads (lch(50 20 260))"]))],
    [{ ...solid, "border-width": "0px 0px 2px", "border-color": "rgb(9, 9, 9) rgb(1, 1, 1) {color-primary}" }, { "border-bottom-width": "2px", "border-left-width": "0px", "border-color": "{color-primary}" }],
    // Every shadow is read, outer and inner, in order.
    [{ "box-shadow": "rgba(15, 23, 42, 0.16) 0px 4px 12.004px 0px, rgb(0, 0, 0) -1px 0px 0px 2px inset" }, { "box-shadow": "0px 4px 12px 0px #0f172a/16%, inset -1px 0px 0px 2px #000000" }],
    // A mixed color is read as the red, green and blue it comes to. Another color space is not.
    [{ "box-shadow": "color(srgb 1 0 0) 0px 1px 2px 0px" }, { "box-shadow": "0px 1px 2px 0px #ff0000" }],
    [{ "box-shadow": "color(display-p3 1 0 0) 0px 1px 2px 0px" }, { "box-shadow": "can't: its shadow is not one the tool reads (color(display-p3 1 0 0) 0px 1px 2px 0px)" }],
    // An outline has a width, a color and a distance. With no line, or as the browser's own, it has none of them.
    [{ "outline-style": "solid", "outline-width": "{space-1}", "outline-color": "{color-primary}", "outline-offset": "-2px" }, { "outline-width": "{space-1}", "outline-color": "{color-primary}", "outline-offset": "-2px" }],
    [{ "outline-style": "auto", "outline-width": "1px", "outline-color": "rgb(16, 16, 16)", "outline-offset": "3px" }, { "outline-width": "0px", "outline-color": "transparent", "outline-offset": "0px" }],
    // A dashed or dotted one is read with its dashes (0403); any other style is not.
    [{ "outline-style": "dashed", "outline-width": "2px", "outline-color": "rgb(0, 112, 121)", "outline-offset": "2px" }, { "outline-style": "dashed", "outline-width": "2px", "outline-color": "#007079", "outline-offset": "2px" }],
    [{ "outline-style": "double", "outline-width": "3px" }, { "outline-style": "can't: its outline is double", "outline-width": "can't: its outline is not solid, dashed or dotted" }],
    // Whether what sticks out of the box is cut off. Scrolling cuts it off too.
    [{}, { overflow: "visible" }],
    [{ overflow: "clip" }, { overflow: "hidden" }],
    [{ overflow: "auto" }, { overflow: "hidden" }],
    [{ overflow: "hidden scroll" }, { overflow: "can't: its overflow is hidden scroll" }],
    // Each corner has one radius, in pixels.
    [{ "border-radius": "999px 0px" }, radii("999px", "0px")],
    // A corner in percent is a share of the box as laid out, paddings and borders counted. Where it is the same across and down, it is that many pixels.
    [{ "border-radius": "50%", ...square(6) }, radii("3px")],
    [{ "border-radius": "50%", ...square(6), ...solid, "border-width": "1px", padding: "1px 1.5px" }, radii("can't: its corner is not round (50% of a box 11px wide and 10px high)")],
    [{ "border-radius": "50%", ...square(6), ...solid, "border-width": "1px", padding: "1px" }, radii("5px")],
    [{ "border-radius": "50%", ...square(6), ...solid, "border-width": "1px", padding: "1px", "box-sizing": "border-box" }, radii("3px")],
    [{ "border-radius": "100% 12.5%", ...square(20) }, radii("20px", "2.5px")],
    [{ "border-top-left-radius": "50% 25%", "inline-size": "20px", "block-size": "40px" }, { "border-top-left-radius": "10px" }],
    [{ "border-top-left-radius": "50% 4px", "inline-size": "8px", "block-size": "40px" }, { "border-top-left-radius": "4px" }],
    [{ "border-radius": "50%", "inline-size": "40px", "block-size": "20px" }, radii("can't: its corner is not round (50% of a box 40px wide and 20px high)")],
    // An element in the line has no size the browser gives.
    [{ "border-radius": "50%" }, radii("can't: its corner is a share of a size the browser does not give (50%)")],
    // A token that holds a percent is not named: the corner is its pixels.
    [{ "border-radius": "{radius-md}", ...square(6) }, { "border-top-left-radius": "3px", "border-top-right-radius": "{radius-md}" }, [], { "border-top-left-radius": "50%" }],
    [{ "border-radius": "calc(50% - 1px)", ...square(6) }, radii("can't: its corner is not one radius in pixels (calc(50% - 1px))")],
    [{ "border-top-left-radius": "8px 4px" }, { "border-top-left-radius": "can't: its corner is not one radius in pixels (8px 4px)", "border-top-right-radius": "0px" }],
    // The text fields come from the element that holds the text.
    [{ color: "rgb(51, 65, 85)", "font-family": '"Segoe UI", Arial' }, { color: "#334155", "font-family": "Segoe UI", "font-size": "16px", "line-height": "normal" }],
    [{ "font-size": "13.3333px", "font-weight": "700", "line-height": "18px" }, { "font-size": "13.33px", "font-weight": "700", "line-height": "18px" }],
    [{ "line-height": "1.5", "font-weight": "450.5" }, { "line-height": "can't: it is not in pixels (1.5)", "font-weight": "can't: its weight is not a whole number (450.5)" }],
    [{ "font-family": "" }, { "font-family": "can't: it has no font family" }],
    [{ "letter-spacing": "-0.256px" }, { "letter-spacing": "-0.26px" }],
    [{ "letter-spacing": "{space-1}" }, { "letter-spacing": "{space-1}" }],
    [{ "text-transform": "uppercase", "text-decoration-line": "underline", "text-align": "end" }, { "text-transform": "uppercase", "text-decoration-line": "underline", "text-align": "right" }],
    // Where the text runs from right to left, its start is the right.
    [{ "text-align": "start", direction: "rtl" }, { "text-align": "right" }],
    [{ "text-align": "end", direction: "rtl" }, { "text-align": "left" }],
    [{ "text-transform": "full-width", "text-align": "-webkit-center" }, { "text-transform": "can't: its text-transform is full-width", "text-align": "can't: its text-align is -webkit-center" }],
    [{ "text-decoration-line": "underline line-through" }, { "text-decoration-line": "can't: its text-decoration-line is underline line-through", "text-align": "left" }],
    // A text is cut off with an ellipsis after a number of lines, or after one line that is kept from wrapping, where what is over does not show.
    [{}, { "line-clamp": "none" }],
    [{ "-webkit-line-clamp": "3", overflow: "hidden" }, { "line-clamp": "3" }],
    [{ "-webkit-line-clamp": "3" }, { "line-clamp": "can't: its lines are limited, but what is over them still shows (overflow is visible)" }],
    [{ "white-space": "nowrap", "text-overflow": "ellipsis", overflow: "hidden" }, { "line-clamp": "1" }],
    [{ "white-space": "nowrap", "text-overflow": "ellipsis" }, { "line-clamp": "none" }],
    [{ "white-space": "nowrap", overflow: "hidden" }, { "line-clamp": "none" }],
    [{ "text-overflow": "ellipsis", overflow: "hidden" }, { "line-clamp": "none" }],
    // An element's opacity is its box's. The text in it does not count it a second time.
    [{ opacity: "0.456" }, { opacity: "0.46" }],
    // A token is named only when every property the field is made from has that one token's marker, and the token's value.
    [{ "border-radius": "{radius-md} 8px", padding: "{space-2}" }, { ...radii("{radius-md}", "8px"), "padding-top": "{space-2}" }],
    [{ "padding-top": "{space-2}", "font-family": "{font-body}" }, { "padding-top": "9px", "font-family": "Arial" }, [], { "padding-top": "9px", "font-family": "Arial, serif" }],
  ])("reads %j as %j", (css, expected, children, plain) => expect(fields(css, children, plain)).toMatchObject(expected));
});

describe("what codeLook does not carry", () => {
  /** The lines for one element that is drawn the same in every mount, or by state. */
  const lines = (css: Record<string, string> | ((state: string) => Record<string, string>)) =>
    read(look(plainBox, ({ state }) => el("div", "", "", typeof css === "function" ? css(state) : css)), { root: {} }).notCarried;
  it("names what it sees on a part and does not carry, once, with the first value seen", () => {
    expect(read(buttonLook, buttonAnatomy, button, buttonSpace).notCarried).toEqual([
      "fullWidth: it changes width of root, which a true/false property cannot carry", HINT("fullWidth"),
      // The stand-in's button takes a label for screen readers, which no element shows (0063).
      "aria-label: no combination shows its text. If it is an attribute, name it in the setup file (code.attributes)",
    ]);
    expect(read(toastLook, toastAnatomy, toast).notCarried).toEqual([]);
    expect(read(alertLook, alertAnatomy, alert).notCarried).toEqual([]);
    const css = { "text-shadow": "rgb(0, 0, 0) 0px 1px 0px", "margin-bottom": "12px" };
    expect(lines(css).map((line) => line.replace(" is not carried", ""))).toEqual(["root: text-shadow (rgb(0, 0, 0) 0px 1px 0px)", "root: margin (12px)"]);
    expect(lines({ display: "flex", "align-items": "flow-start", "justify-content": "start", "letter-spacing": "0px", "outline-style": "auto", "flex-grow": "0" })).toEqual([]);
    expect(lines((state) => ({ "margin-top": state === "default" ? "1px" : "2px" }))).toEqual(["root: margin is not carried (1px)"]);
  });
  it("names a token in a shadow only where one whole value of the shadow is that token's marker (7w1-1)", () => {
    // A number token whose marker, 133, sits inside the marker of the color the shadow takes, rgb(1, 128, 133).
    const more = { ...tokens, "weight-odd": { type: "number" as const, marker: "133", resolved: "700" } };
    const shade = (plainly: string, marked = plainly, border = {}) => {
      const node = el("div", "", "", { "box-shadow": plainly, ...border });
      node.marked["box-shadow"] = marked;
      return read({ ...look(plainBox, () => node), tokens: more }, { root: {} }).notCarried.map((line) => line.split(" in code")[0]);
    };
    expect(shade("rgb(37, 99, 235) 0px 0px 0px 2px", "rgb(1, 128, 133) 0px 0px 0px 2px")).toEqual([]);
    // The color is carried (0243), and so is a length (0249), but an inner shadow's spread in a box with a border. With no token there is no
    // line, also where a value of the styles' own reads like a marker.
    const inner = ["rgb(37, 99, 235) 0px 0px 0px 4px, rgb(0, 0, 0) 0px 1px 2px 4px inset", "rgb(1, 128, 133) 0px 0px 0px 2001px, rgb(0, 0, 0) 0px 1px 2px 2001px inset"] as const;
    expect([shade(...inner), shade(...inner, { "border-top-width": "1px", "border-top-style": "solid" })]).toEqual([[], ["root: its shadow takes space-1"]]);
    expect([shade("rgb(0, 0, 0) 0px 1px 133px 0px"), shade("none")]).toEqual([[], []]);
  });
  it("names each style that changes the look and is not carried, where it says something, once", () => {
    const short = (list: string[]) => list.map((line) => line.replace(" is not carried", ""));
    // On any part: what blurs, blends, cuts, turns, scales, moves or hides it, and a page written another way.
    expect(short(lines({ filter: "blur(4px)", "backdrop-filter": "blur(8px)", "mix-blend-mode": "multiply", "background-blend-mode": "screen", "clip-path": "circle(50%)", "mask-image": 'url("m.svg")',
      "border-image-source": 'url("b.png")', rotate: "45deg", scale: "1.2", translate: "4px", visibility: "hidden", "writing-mode": "vertical-rl" }))).toEqual([
      "root: filter (blur(4px))", "root: backdrop-filter (blur(8px))", "root: clip-path (circle(50%))", 'root: mask-image (url("m.svg"))', 'root: border-image-source (url("b.png"))', "root: rotate (45deg)", "root: scale (1.2)",
      "root: translate (4px)", "root: mix-blend-mode (multiply)", "root: background-blend-mode (screen)", "root: visibility (hidden)", "root: writing-mode (vertical-rl)",
    ]);
    expect(lines({ filter: "none", "backdrop-filter": "none", "mix-blend-mode": "normal", "background-blend-mode": "normal, normal", "clip-path": "none", "mask-image": "none", rotate: "none", visibility: "visible", "writing-mode": "horizontal-tb", "flex-wrap": "wrap", "flex-basis": "40px", "flex-shrink": "2" })).toEqual([]);
    // A flex box that wraps. What is said to an item of a flex box: a share to shrink by that is not 0 or 1, and a size to start from that is
    // no length the tool reads. One in pixels is the length the item states (0046), so it is carried.
    const row = (css: Record<string, string>, item: Record<string, string>) => short(read(look(plainBox, () => el("div", "", "", css, [el("i", "", "", item)])), root({ item: { bindings: sel("i") } })).notCarried);
    const flex = { display: "flex" };
    expect(row({ ...flex, "flex-wrap": "wrap" }, { "flex-basis": "40px", "flex-shrink": "2" })).toEqual(["item: flex-shrink (2)"]);
    expect(row(flex, { "flex-basis": "40%" })).toEqual(["item: flex-basis (40%)"]);
    // An item that grows from nothing is a layer that fills. One that does not shrink is what Figma draws, and 1 is what every element has.
    // A basis of nothing with no growing is a length of 0 the size is read against (0046): where the item stands larger, its size says so.
    expect([row(flex, { "flex-basis": "0%", "flex-grow": "1", "flex-shrink": "1" }), row(flex, { "flex-basis": "auto", "flex-shrink": "0" }), row(flex, { "flex-basis": "0%" }), row({}, { "flex-basis": "40px", "flex-shrink": "3" })])
      .toEqual([[], [], [], []]);
  });
  it("does not name a margin that became the gap of the box above, and names every other", () => {
    const edges = { "margin-top": "8px", "margin-bottom": "8px" };
    const card = (css: Record<string, string>) => look(plainBox, () => el("div", "", "", css, [el("h3", "", "a", edges), el("p", "", "b", edges), el("p", "", "c", { ...edges, "margin-left": "4px" })]));
    const parts = root({ title: says("a", "h3"), body: says("b", "p:nth-of-type(1)"), more: says("c", "p:nth-of-type(2)") });
    // The first item's top margin and the last one's bottom margin are outside the gap, and so is a margin on the side.
    expect(read(card({}), parts).notCarried).toEqual(["title: margin is not carried (8px)", "more: margin is not carried (8px)"]);
    // Where the items are not spaced evenly there is no gap, and the margins say why.
    expect(read(card({ display: "flex", "flex-direction": "column", "row-gap": "0px" }), root({ title: says("a", "h3") })).notCarried[0]).toBe("title: margin is not carried (8px)");
  });
  it("names elements no part finds, texts that are more than a text, and texts that are not what the part says", () => {
    const icon = look(plainBox, () => {
      const svg = el("svg", "Icon_icon big", "", {}, [el("path", "", ""), el("path", "", "")]);
      return el("div", "", "", {}, [svg, el("span", "", "dsc:label", { padding: "2px" }), el("b", "", "x"), el("i", "", "dsc:title")]);
    });
    const parts = { label: shows("caption", "span"), close: says("×", "b"), title: shows("heading", "i"), missing: says("x", "u") };
    expect(read(icon, root(parts), plainBox, none, names("heading=title")).notCarried).toEqual([
      "label: it has padding, a background, a border or an outline in code, which a text cannot carry", "label: its text in code is not the caption prop",
      'close: its text in code is "x", not "×"', "an element has no part: svg.Icon_icon", "an element has no part: path",
    ]);
  });
  it("says what a true/false prop changes, of one that shows a part what it changes besides, and of one that brings or takes away a part's element that it is not displayed (0084)", () => {
    const chip = component("Chip", [flag("compact"), flag("removable"), flag("quiet"), flag("dot"), flag("bare"), flag("ruled", true)]);
    const chipLook = look(chip, ({ props }) => {
      const more = [...(props.dot ? [el("i", "", "")] : []), ...(props.removable ? [el("button", "", "×", { padding: "1px" })] : []), ...(props.ruled ? [el("hr", "", "")] : [])];
      const css = { "padding-top": props.compact ? "2px" : "4px", "padding-right": props.removable ? "2px" : "0px" };
      return el("div", "", "", css, [...(props.bare ? [] : [el("span", "", "Chip", { "font-size": props.compact ? "12px" : "14px" })]), ...more]);
    });
    const remove = { visible: { prop: "removable" }, bindings: sel("button"), parts: { "remove-text": says("×") } };
    // The label is under the tag, so it goes with it and is not named again. The rule is there while its prop rests on, and its part does not say so.
    const parts = { tag: { bindings: sel("span"), parts: { label: says("Chip") } }, dot: { bindings: sel("i") }, remove, rule: { bindings: sel("hr") } };
    expect(read(chipLook, root(parts), chip).notCarried).toEqual([
      "compact: it changes padding-top of root, which a true/false property cannot carry", "compact: it changes font-size of label, which a true/false property cannot carry", HINT("compact"),
      // Showing the button is carried by the part. The padding the prop also gives the box around it is not, and is named.
      "removable: it changes padding-right of root, which a true/false property cannot carry", HINT("removable"),
      // An element that is not there is not displayed (0084), which a variant can carry.
      "quiet: switching it changes nothing the look carries", "dot: it changes display of dot, which a true/false property cannot carry", HINT("dot"),
      "bare: it changes display of tag, which a true/false property cannot carry", HINT("bare"), "ruled: it changes display of rule, which a true/false property cannot carry", HINT("ruled"),
    ]);
  });
});

describe("a part that is not displayed (0047)", () => {
  // Tone b hides the note with display: none, and so does the true/false prop "quiet". The note has a word in it, and a margin toward the lead.
  const card = component("Card", [pick("tone", ["a", "b"], "a"), flag("quiet")]);
  const note = (shown: boolean, margin: string) => el("span", "", "", { display: shown ? "block" : "none", "margin-left": margin, padding: "2px" }, [el("b", "", "y")]);
  const cardLook = (margin = "0px") => look(card, ({ values, props }) => el("div", "", "", { display: "flex", gap: "8px" }, [el("i", "", "x"), note(values.tone !== "b" && !props.quiet, margin)]));
  const parts = root({ lead: says("x", "i"), note: { bindings: sel("span"), parts: { word: says("y", "b") } } });
  const tones: Space = { props: [{ name: "tone", options: ["a", "b"] }], states: [] };
  it("reads display none for the part in the combinations where its element is not displayed, and its other values and what is in it as their elements have them", () => {
    const got = read(cardLook(), parts, card, tones);
    const [shown, off] = [at(got, "tone=a/default"), at(got, "tone=b/default")];
    expect([shown["note/display"], off["note/display"], off["word/display"], off["lead/display"], off["root/display"]]).toEqual(["shown", "none", "shown", "shown", "shown"]);
    // Hidden on both sides, its other values are the ones it would show with: the layer in Figma keeps them too. So no rule has to say "nothing here".
    expect([off["note/padding-top"], off["word/color"], shown["note/padding-top"]]).toEqual(["2px", "#000000", "2px"]);
    // A drawing or an image is read at the size it is laid out at, and where it is not displayed it is laid out at none. One that no mount shows has no size to read.
    const icon = read(look(plainBox, () => el("div", "", "", {}, [{ ...el("svg", "", "", { display: "none", width: "0px", height: "0px" }), svg: "<svg/>" }])), root({ mark: { svg: "<svg/>", bindings: sel("svg") } }));
    expect([at(icon)["mark/display"], at(icon)["mark/width"]]).toEqual(["none", "can't: it is not displayed in any combination (display: none, its own or of what holds it), so it is laid out at no size"]);
    // 6z1-2: whether it is displayed is asked up through what holds it. A drawing in the hidden note has a display of its own and no size there:
    // it reads the size it has where the note shows, as the note's own layout does, and never 0px.
    const drawn = (shown: boolean) => el("span", "", "", { display: shown ? "block" : "none" }, [{ ...el("svg", "", "", { display: "inline", width: shown ? "12px" : "0px", height: shown ? "12px" : "0px" }), svg: "<svg/>" }]);
    const inside = read(look(card, ({ values }) => el("div", "", "", { display: "flex" }, [drawn(values.tone !== "b")])), root({ note: { bindings: sel("span"), parts: { mark: { svg: "<svg/>", bindings: sel("svg") } } } }), card, tones);
    expect(["tone=a/default", "tone=b/default"].map((cell) => [at(inside, cell)["note/display"], at(inside, cell)["mark/display"], at(inside, cell)["mark/width"]])).toEqual([["shown", "shown", "12px"], ["none", "shown", "12px"]]);
    // 7w1-7: the whole set of what is read from its laid-out size is handed over, so its picture has its shape there too and does not read as stretched.
    const hash = "0123456789abcdef0123456789abcdef01234567";
    const photo = (shown: boolean) => el("span", "", "", { display: shown ? "block" : "none" }, [{ ...el("img", "", "", { display: "inline", "object-fit": "fill", width: shown ? "24px" : "0px", height: shown ? "24px" : "0px", "inline-size": shown ? "24px" : "auto", "block-size": shown ? "24px" : "auto" }), picture: hash, natural: [48, 48] as [number, number] }]);
    const framed = read({ ...look(card, ({ values }) => el("div", "", "", { display: "flex" }, [photo(values.tone !== "b")])), pictures: { [hash]: { path: "a.png", type: "image/png", bytes: "AA==" } } }, root({ note: { bindings: sel("span"), parts: { pic: { bindings: sel("img") } } } }), card, tones);
    expect(["tone=a/default", "tone=b/default"].map((cell) => [at(framed, cell)["pic/background-image"], at(framed, cell)["pic/width"]])).toEqual([[`url(#${hash}) cover`, "24px"], [`url(#${hash}) cover`, "24px"]]);
    // Where it shows is the nearest mount that shows it: the one with every other value as it is. A drawing that is larger in the large size
    // reads that size where an option hides it in the large size, not the size of the first mount that happens to show it.
    const sized = component("Card", [pick("tone", ["a", "b"], "a"), pick("size", ["sm", "lg"], "sm")]);
    const grown = (shown: boolean, large: boolean) => el("span", "", "", { display: shown ? "block" : "none" }, [{ ...el("svg", "", "", { display: "inline", width: !shown ? "0px" : large ? "20px" : "12px", height: !shown ? "0px" : large ? "20px" : "12px" }), svg: "<svg/>" }]);
    const both = read(look(sized, ({ values }) => el("div", "", "", { display: "flex" }, [grown(values.tone !== "b", values.size === "lg")])), root({ note: { bindings: sel("span"), parts: { mark: { svg: "<svg/>", bindings: sel("svg") } } } }), sized, { props: [{ name: "tone", options: ["a", "b"] }, { name: "size", options: ["sm", "lg"] }], states: [] });
    expect(["a", "b"].flatMap((tone) => ["sm", "lg"].map((size) => at(both, `size=${size},tone=${tone}/default`)["mark/width"]))).toEqual(["12px", "20px", "12px", "20px"]);
    // The box around it is compared as it is: Figma leaves a hidden layer out of the frame's layout, as the browser leaves the element out.
    expect([shown["root/gap"], off["root/gap"]]).toEqual(["8px", "8px"]);
  });
  it("asks one place whether a part is displayed: a true/false prop that hides a part is named for that alone, and nothing is watched on a part where it does not show", () => {
    // 5y2-3: the prop changes whether the note is displayed, which a true/false property cannot carry. That is read like any field, so it is named like any.
    expect(read(cardLook(), parts, card, tones).notCarried).toEqual(["quiet: it changes display of note, which a true/false property cannot carry", HINT("quiet")]);
    // What only the layout says of a part reads as where it shows, for this comparison too: a note round by a corner in percent, as large as
    // what is in it, has no size where the prop hides it. The prop is named for the display alone, not for four corners it does not change.
    const round = (shown: boolean) => el("span", "", "", { display: shown ? "block" : "none", "border-radius": "50%", "inline-size": shown ? "20px" : "auto", "block-size": shown ? "20px" : "auto" }, [el("b", "", "y")]);
    const dots = read(look(card, ({ values, props }) => el("div", "", "", { display: "flex" }, [el("i", "", "x"), round(values.tone !== "b" && !props.quiet)])), parts, card, tones);
    expect([dots.notCarried, at(dots, "tone=a/default")["note/border-top-left-radius"], at(dots, "tone=b/default")["note/border-top-left-radius"]]).toEqual([["quiet: it changes display of note, which a true/false property cannot carry", HINT("quiet")], "10px", "10px"]);
    // 5y2-4: the note's margin is the gap of the box where the note shows (8px and 4px). The mounts where it does not show say nothing of that margin.
    const spaced = read(cardLook("4px"), parts, card, tones);
    expect([at(spaced, "tone=a/default")["root/gap"], spaced.notCarried.filter((line) => line.includes("margin"))]).toEqual(["12px", []]);
  });
});

describe("elements placed out of the flow", () => {
  /** A box with a position of its own, and one element in it that is taken out of the flow. What is read of that element. */
  const placed = (css: Record<string, string>, box: Record<string, string> = {}, tag = "i") => {
    const raw = look(plainBox, () => el("div", "", "", { position: "relative", ...box }, [el(tag, "", "", { position: "absolute", ...css }), el("p", "", "x")]));
    const got = read(raw, root({ mark: { bindings: sel(tag) }, words: says("x", "p") }));
    return { ...Object.fromEntries(Object.entries(at(got)).map(([key, value]) => [key.replace("mark/", ""), value])), notCarried: got.notCarried };
  };
  it("reads each side as the styles state it, with its token, and the others as auto", () => {
    expect(placed({ top: "-4px", right: "{space-1}" })).toMatchObject({ top: "-4px", right: "{space-1}", bottom: "auto", left: "auto", width: "hug", height: "hug", notCarried: [] });
    // It takes no part in the layout of its box, and its box is the root, which has no place of its own.
    expect(placed({ top: "0px", left: "0px" })).toMatchObject({ "root/flex-direction": "column", "root/gap": "0px", "root/left": "auto", "words/top": "auto" });
  });
  it("reads an element held on both sides as one that fills, and leaves out the far side where a size is stated", () => {
    expect(placed({ left: "{space-4}", right: "{space-4}", bottom: "0px", height: "2px" })).toMatchObject({ left: "{space-4}", right: "{space-4}", bottom: "0px", top: "auto", width: "fill", height: "2px" });
    expect(placed({ top: "0px", right: "0px", bottom: "0px", left: "0px" })).toMatchObject({ ...flowing, top: "0px", right: "0px", bottom: "0px", left: "0px", width: "fill", height: "fill" });
    expect(placed({ left: "2px", right: "8px", top: "2px", bottom: "8px", width: "16px", height: "16px" })).toMatchObject({ left: "2px", right: "auto", top: "2px", bottom: "auto", width: "16px" });
    // At 100% it is as large as its box, so the other side is as far out as the stated one is in. The token is not the value any more.
    expect(placed({ top: "0px", left: "{space-1}", width: "100%", height: "100%" })).toMatchObject({ top: "0px", bottom: "0px", left: "{space-1}", right: "-4px", width: "fill", height: "fill" });
    expect(placed({ right: "{space-1}", top: "1px", width: "100%" })).toMatchObject({ left: "-4px", right: "{space-1}" });
  });
  it("adds a shift by transform to the sides that are stated, and names any other transform", () => {
    expect(placed({ top: "2px", left: "{space-1}", transform: "matrix(1, 0, 0, 1, 16, -1.5)" })).toMatchObject({ top: "0.5px", left: "20px", notCarried: [] });
    expect(placed({ bottom: "2px", right: "2px", transform: "matrix(1, 0, 0, 1, 16, 0)" })).toMatchObject({ bottom: "2px", right: "-14px", notCarried: [] });
    const turned = "matrix(0.707107, 0.707107, -0.707107, 0.707107, 0, 0)";
    expect(placed({ top: "2px", left: "2px", transform: turned })).toMatchObject({ top: "2px", left: "2px", notCarried: [`mark: transform is not carried (${turned})`] });
    // In the flow nothing carries a shift.
    const moved = read(look(plainBox, () => el("div", "", "", { transform: "matrix(1, 0, 0, 1, 0, -1)" })), { root: {} });
    expect(moved.notCarried).toEqual(["root: transform is not carried (matrix(1, 0, 0, 1, 0, -1))"]);
  });
  it("reads a pair as held to the middle where one side is half the box in and a transform takes half the element back", () => {
    // The element is 20 wide and 10 high with its border. The browser gives the way back in pixels.
    const sized = { "inline-size": "18px", "block-size": "8px", "border-width": "1px", "border-style": "solid" };
    expect(placed({ ...sized, top: "50%", right: "{space-1}", transform: "matrix(1, 0, 0, 1, 0, -5)" })).toMatchObject({ top: "center", bottom: "auto", right: "{space-1}", left: "auto", notCarried: [] });
    expect(placed({ ...sized, bottom: "50%", left: "50%", transform: "matrix(1, 0, 0, 1, -10, 5)" })).toMatchObject({ top: "center", bottom: "auto", left: "center", right: "auto" });
    // The same by the `translate` property, which keeps the share as it was written: half of the element's own size. Tailwind's -translate-y-1/2 writes this.
    expect(placed({ ...sized, top: "50%", right: "{space-1}", translate: "0px -50%" })).toMatchObject({ top: "center", bottom: "auto", right: "{space-1}", left: "auto", notCarried: [] });
    expect(placed({ ...sized, bottom: "50%", left: "50%", translate: "-50% 50%" })).toMatchObject({ top: "center", bottom: "auto", left: "center", right: "auto", notCarried: [] });
    // In pixels it shifts a side like a transform does. With depth it is not a shift on the page, and it is named.
    expect(placed({ top: "2px", left: "2px", translate: "16px" })).toMatchObject({ top: "2px", left: "18px", notCarried: [] });
    expect(placed({ top: "2px", left: "2px", translate: "0px 0px 4px" }).notCarried).toEqual(["mark: translate is not carried (0px 0px 4px)"]);
    // Any other way back is no middle, and neither is half the box without one.
    expect(placed({ ...sized, top: "50%", left: "0px", transform: "matrix(1, 0, 0, 1, 0, -4)" })).toMatchObject({ top: "can't: its top is 50%", bottom: "auto", left: "0px" });
    expect(placed({ ...sized, top: "50%", left: "0px" })).toMatchObject({ top: "can't: its top is 50%" });
    expect(placed({ top: "50%", left: "0px", transform: "matrix(1, 0, 0, 1, 0, -5)" })).toMatchObject({ top: "can't: its top is 50%" });
  });
  it("says why where no side can be given", () => {
    expect(placed({ top: "50%", left: "calc(100% - 4px)" })).toMatchObject({ top: "can't: its top is 50%", bottom: "auto", left: "can't: its left is calc(100% - 4px)" });
    const flowed = "can't: it stands where it would in the flow: neither side is stated";
    expect(placed({ top: "4px" })).toMatchObject({ top: "4px", bottom: "auto", left: flowed, right: flowed });
    const further = "can't: it is placed against an element further up, not the one it is in";
    expect(placed({ top: "0px", left: "0px" }, { position: "static" })).toMatchObject({ top: further, right: further, bottom: further, left: further });
    const windowed = "can't: it is placed against the window";
    expect(placed({ position: "fixed", top: "0px", left: "0px" })).toMatchObject({ top: windowed, left: windowed, "root/flex-direction": "column" });
  });
  it("names an element that is moved from its place, and reads it as in the flow", () => {
    const nudged = read(look(plainBox, () => el("div", "", "", {}, [el("i", "", "", { position: "relative", top: "-1px" })])), root({ mark: { bindings: sel("i") } }));
    expect([at(nudged)["mark/top"], nudged.notCarried]).toEqual(["auto", ["mark: it is moved from its place (position: relative), which is not carried"]]);
  });
});

describe("a text prop whose text nothing shows (0063)", () => {
  const go = component("Go", [prop("label", "text"), prop("href", "text"), prop("hint", "text"), flag("more")]);
  const LINE = "no combination shows its text. If it is an attribute, name it in the setup file (code.attributes)";
  it("is said once, by the name the contract has for it; a text shown in one combination alone, or inside other words, is none", () => {
    const raw = look(go, ({ props }) => el("div", "", "", {}, [el("b", "", `${props.label}`), ...(props.more ? [el("i", "", `See ${props.hint}`)] : [])]));
    const said = (of: RawLook) => read(of, root({}), go, none, names("label", "link=href", "hint")).notCarried.filter((line) => line.includes("no combination"));
    expect(said(raw)).toEqual([`link: ${LINE}`]);
    // A field's placeholder stands behind its value, and the line says which of the two to name.
    const field = component("Field", [prop("value", "text"), prop("placeholder", "text")]);
    expect(read(look(field, ({ props }) => el("div", "", "", {}, [el("b", "", `${props.value}`)])), root({}), field, none, names("value", "placeholder")).notCarried.filter((line) => line.includes("no combination")))
      .toEqual(["placeholder: no combination shows its text. A field shows its value before it: to draw the field empty, name the prop of its value in the setup file (code.attributes)"]);
    // Where nothing rendered, nothing is known about any text.
    expect(said(look(go, () => "boom"))).toEqual([]);
  });
});

describe("which part lies over which", () => {
  const abs = { position: "absolute", top: "0px", left: "0px" };
  /** A box with the elements a, b, c and d as its parts, in that order. The order its parts are drawn in, and what is named. */
  const order = (box: Record<string, string>, ...kids: (Record<string, string> | undefined)[]) => {
    const tags = ["a", "b", "c", "d"].slice(0, kids.length);
    const raw = look(plainBox, () => el("div", "", "", { position: "relative", ...box }, kids.flatMap((css, i) => (css ? [el(tags[i]!, "", "", { display: "block", ...css })] : []))));
    const got = read(raw, root(Object.fromEntries(tags.map((tag) => [tag, { bindings: sel(tag) }]))));
    return [at(got)["root/z-order"], ...got.notCarried];
  };
  it("has no word on the order where a part's own mount was not rendered: it is never told from the parts that were", () => {
    const line = component("Line", [flag("lined")]);
    const raw = look(line, ({ props }) => el("div", "", "", { position: "relative" }, [...(props.lined ? [el("hr", "", "", { display: "block", ...abs })] : []), el("b", "", "", { display: "block" })]));
    const parts = root({ hr: { visible: { prop: "lined" }, bindings: sel("hr") }, b: { bindings: sel("b") } });
    expect(at(read(raw, parts, line))["root/z-order"]).toBe("b hr");
    expect(at(read({ ...raw, mounts: raw.mounts.filter((mount) => !mount.flip) }, parts, line))["root/z-order"]).toBe("can't: it was not rendered this way");
  });
  it("draws what has a position over what has none, wherever it stands, and lets z-index move it further", () => {
    expect(order({}, {}, {}, {})).toEqual(["auto"]);
    // An element out of the flow that comes first lies over the ones in the flow. One that comes last already does.
    expect(order({}, abs, {}, {})).toEqual(["b c a"]);
    expect(order({}, {}, {}, abs)).toEqual(["auto"]);
    // Below zero it lies under everything, and above zero over everything else that has a position.
    expect(order({}, {}, {}, { ...abs, "z-index": "-1" })).toEqual(["c a b"]);
    expect(order({}, { ...abs, "z-index": "2" }, { ...abs, "z-index": "1" }, {}, abs)).toEqual(["c d b a"]);
    // A z-index does not count on a plain element with no position. On an item of a flex box it does: the first then lies over the second, which Figma cannot draw.
    expect(order({}, { "z-index": "1" }, abs, {})).toEqual(["a c b"]);
    expect(order({ display: "flex" }, { "z-index": "1" }, abs, {})).toEqual(["a c b", "b: in code it lies under a, and Figma can only draw it over: a is in the flow, before something b lies over"]);
  });
  it("keeps the parts in the flow in their order, and names a part it can then only draw over one it lies under", () => {
    // The label is lifted over the overlay that comes before it: the overlay goes under it.
    expect(order({}, abs, { position: "relative", "z-index": "1" })).toEqual(["auto"]);
    // The first is lifted, the second is not, and the overlay lies between them. In Figma it can only lie over both.
    expect(order({}, { position: "relative", "z-index": "1" }, {}, abs)).toEqual(["auto", "c: in code it lies under a, and Figma can only draw it over: a is in the flow, before something c lies over"]);
    // A part that is not there in this combination keeps its place.
    expect(order({}, abs, undefined, {})).toEqual(["b c a"]);
  });
});

describe("pictures", () => {
  const [SMALL, LARGE, DRAWN, BARE] = ["a".repeat(40), "b".repeat(40), "c".repeat(40), "e".repeat(40)];
  const pictures = { [SMALL]: { path: "src/a.png", type: "image/png", bytes: "AAAA" }, [LARGE]: { path: "src/b.png", type: "image/png", bytes: "", over: true as const }, [DRAWN]: { path: "src/c.svg", type: "image/svg+xml", bytes: "AAAA" }, [BARE]: { path: "src/e.png", type: "image/png", bytes: "" } };
  /** What is read of one element's backgrounds, with the pictures the reader handed back. */
  const shown = (node: RawNode) => at(read({ ...look(plainBox, () => node), pictures }, { root: {} }))["root/background-image"];
  const box = (css: Record<string, string>) => shown(el("div", "", "", css));
  it("reads a picture as a background by the hash of its bytes, with how it is fitted, in one list with gradients", () => {
    // With nothing said, CSS repeats a picture at its own size. A picture that covers or fits has to stand in the middle, where Figma puts it.
    expect(box({ "background-image": `url(#${SMALL})` })).toBe(`url(#${SMALL}) repeat`);
    expect(box({ "background-image": `url(#${SMALL})`, "background-size": "cover", "background-position": "50% 50%" })).toBe(`url(#${SMALL}) cover`);
    expect(box({ "background-image": `url(#${SMALL})`, "background-size": "cover" })).toBe(`can't: its picture is sized or placed in a way Figma has no word for (background-size: cover, background-repeat: repeat, background-position: 0% 0%)`);
    expect(box({ "background-image": `url(#${SMALL})`, "background-repeat": "no-repeat" })).toContain("can't: its picture is sized or placed");
    // One that leaves none of its box free shows a piece of itself (0214). Where it is as long as the box its place moves nothing. One shorter leaves room.
    const piece = (size: string, at: string) => box({ "background-image": `url(#${SMALL})`, "background-size": size, "background-position": at, "background-repeat": "no-repeat" });
    expect([piece("100% 147.49%", "0% 0%"), piece("120% 200%", "25% 100%")]).toEqual([`url(#${SMALL}) 100% 147.49% at 50% 0%`, `url(#${SMALL}) 120% 200% at 25% 100%`]);
    expect([piece("90% 200%", "0% 0%"), piece("120% 120%", "110% 0%")]).toEqual([expect.stringContaining("sized or placed"), expect.stringContaining("sized or placed")]);
    // Each background has its own word, in the same order.
    const two = { "background-image": `linear-gradient(rgb(0, 0, 0), rgb(255, 255, 255)), url(#${SMALL})`, "background-size": "auto, contain", "background-position": "0% 0%, 50% 50%", "background-repeat": "repeat, no-repeat" };
    expect(box(two)).toBe(`linear-gradient(180deg, #000000 0%, #ffffff 100%), url(#${SMALL}) contain`);
    // A picture that fits leaves room free, and a browser repeats it there unless told not to: Figma shows it once. One that covers leaves no room.
    const fitted = (size: string, again: string) => box({ "background-image": `url(#${SMALL})`, "background-size": size, "background-position": "50% 50%", "background-repeat": again });
    const twice = (again: string) => `can't: its picture fits in its box and is repeated in the room that leaves free, and Figma shows a picture that fits once (background-repeat: ${again})`;
    expect([fitted("contain", "no-repeat"), fitted("contain", "repeat"), fitted("contain", "repeat-x"), fitted("cover", "repeat"), fitted("cover", "no-repeat")])
      .toEqual([`url(#${SMALL}) contain`, twice("repeat"), twice("repeat-x"), `url(#${SMALL}) cover`, `url(#${SMALL}) cover`]);
  });
  it("says why a picture is not carried: too large to send, a file Figma does not take, or not handed back", () => {
    expect(box({ "background-image": `url(#${LARGE})` })).toBe("can't: its picture is larger than 4 MB, and is not sent to Figma");
    expect(box({ "background-image": `url(#${DRAWN})` })).toBe("can't: its picture is a file Figma does not take as a fill (image/svg+xml)");
    expect(box({ "background-image": `url(#${"d".repeat(40)})` })).toBe("can't: its picture was not read");
    // A picture read with no bytes is not one over the limit: each reason is the true one.
    expect(box({ "background-image": `url(#${BARE})` })).toBe("can't: its picture was read with no bytes");
  });
  it("reads the picture of an img into the same field, over its background", () => {
    const img = (css: Record<string, string>, natural: [number, number] = [48, 48]): RawNode => ({ ...el("img", "", "", { display: "inline", "inline-size": "24px", "block-size": "24px", ...css }), picture: SMALL, natural });
    // An img stretches its picture to its box. Where the box has the picture's shape, that is the same as covering it.
    expect([shown(img({})), shown(img({ "object-fit": "contain" })), shown(img({ "object-fit": "cover" }, [48, 24]))]).toEqual([`url(#${SMALL}) cover`, `url(#${SMALL}) contain`, `url(#${SMALL}) cover`]);
    expect([shown(img({}, [48, 24])), shown(img({ "object-fit": "none" }))]).toEqual(["can't: its picture is stretched out of its own shape", "can't: its picture is fitted in a way Figma has no word for (object-fit: none)"]);
    expect(shown(img({ "object-fit": "100% 200% at 50% 0%" }))).toBe(`url(#${SMALL}) 100% 200% at 50% 0%`);
    expect(shown(img({ "background-image": "linear-gradient(rgb(0, 0, 0), rgb(255, 255, 255))" }))).toBe(`url(#${SMALL}) cover, linear-gradient(180deg, #000000 0%, #ffffff 100%)`);
  });
});

describe("pseudo-elements", () => {
  /** What a stylesheet puts before or after an element's content, as the reader hands it over: in the line unless said otherwise. */
  const added = (which: "before" | "after", words: string, css: Record<string, string> = {}) => el(`::${which}`, "", words, { display: "inline", content: JSON.stringify(words), ...css });
  const dot = { display: "block", width: "6px", height: "6px", "background-color": "{color-primary}" };
  const chip = component("Chip", [text("label")]);
  const chipLook = look(chip, () => el("span", "", "dsc:label", { display: "inline-flex", gap: "{space-1}" }, [added("before", "", { ...dot, "margin-right": "{space-1}" })]));
  const link = (css: Record<string, string>, ...children: RawNode[]) => look(plainBox, () => el("a", "", "Next", { display: "inline", ...css }, children));
  const linked = root({ "root-text": says("Next"), after: says(" →", "::after") });

  it("proposes each as a part with its own step, what is before ahead of the element's words, also one that is out of the flow", () => {
    expect(JSON.stringify(proposeAnatomy(chipLook, chip, names("label")))).toBe(JSON.stringify(root({ before: { bindings: sel("::before") }, label: shows("label") })));
    const next = link({}, added("before", "", { position: "absolute" }), el("b", "", "!"), added("after", " →"));
    expect(JSON.stringify(proposeAnatomy(next, plainBox, names()))).toBe(JSON.stringify(root({ before: { bindings: sel("::before") }, "root-text": says("Next"), b: says("!", "b"), after: says(" →", "::after") })));
    expect(read(next, proposeAnatomy(next, plainBox, names())).notCarried).toEqual([]);
    // Words that an attribute carries from a text prop show that prop.
    const hint = look(chip, () => el("span", "", "", {}, [added("after", "dsc:label")]));
    expect(proposeAnatomy(hint, chip, names("label"))).toEqual(root({ label: shows("label", "::after") }));
  });
  it("reads one in a flex box as an item, with the gap and its margin as the room between it and the words", () => {
    const got = read(chipLook, root({ before: { bindings: sel("::before") }, label: shows("label") }), chip);
    expect(at(got)).toMatchObject({ "root/flex-direction": "row", "root/gap": "8px", "before/width": "6px", "before/height": "6px", "before/background-color": "{color-primary}", "label/width": "hug" });
    expect(got.notCarried).toEqual([]);
    // A margin away from the words is no gap, and is named.
    const away = look(chip, () => el("span", "", "dsc:label", { display: "inline-flex" }, [added("before", "", { ...dot, "margin-left": "2px", "margin-right": "{space-1}" })]));
    const outer = read(away, root({ before: { bindings: sel("::before") }, label: shows("label") }), chip);
    expect([at(outer)["root/gap"], outer.notCarried]).toEqual(["{space-1}", ["before: margin is not carried (2px)"]]);
  });
  it("reads ones in the line as a row on the baseline with the words, and blocks as a column with them", () => {
    const row = read(link({}, added("after", " →", { "margin-left": "{space-1}" })), linked);
    expect(at(row)).toMatchObject({
      "root/flex-direction": "row", "root/justify-content": "flex-start", "root/align-items": "baseline", "root/gap": "{space-1}", "root-text/width": "hug", "after/width": "hug",
    });
    expect(row.notCarried).toEqual([]);
    // With words between them, each has its own room to the words. With none, their margins add up.
    const both = (words: string, before: string, after: string) => {
      const node = el("a", "", words, { display: "inline" }, [added("before", "«", { "margin-right": before }), added("after", "»", { "margin-left": after })]);
      return at(read(look(plainBox, () => node), { root: {} }))["root/gap"];
    };
    expect([both("Next", "4px", "4px"), both("Next", "4px", "2px"), both("", "4px", "2px")]).toEqual(["4px", "can't: its items are not spaced evenly", "6px"]);
    const rule = read(link({ display: "block" }, added("after", "", { display: "block", height: "1px", "margin-top": "{space-2}" })), root({ "root-text": says("Next"), after: { bindings: sel("::after") } }));
    expect(at(rule)).toMatchObject({ "root/flex-direction": "column", "root/gap": "{space-2}", "root-text/width": "fill", "after/width": "fill", "after/height": "1px" });
    // One that is not on the baseline, or stands in the line next to an element, is no row.
    const not = "can't: its layout is not a row or a column";
    const off = [link({}, added("after", "*", { "vertical-align": "middle" })), link({}, el("b", "", "!", { display: "inline" }), added("after", "*"))];
    expect(off.map((raw) => at(read(raw, { root: {} }))["root/flex-direction"])).toEqual([not, not]);
  });
  it("names content that is not words, and words that are not the part's", () => {
    const counted = link({}, { ...added("after", ""), styles: { ...added("after", "").styles, content: "counter(n)" } });
    expect(read(counted, root({ "root-text": says("Next"), after: { bindings: sel("::after") } })).notCarried).toEqual(["after: its content is not words, and is not carried (counter(n))"]);
    expect(read(link({}, added("after", " *")), linked).notCarried).toEqual(['after: its text in code is " *", not " →"']);
  });
});

describe("proposeAnatomy", () => {
  const propose = (raw: RawLook, of: CodeComponent, ...map: string[]) => proposeAnatomy(raw, of, names(...(map.length ? map : of.props.map((one) => one.name))));
  it("proposes the parts of the fixture's four components, in document order", () => {
    const badge = component("Badge", [pick("tone", ["neutral", "info"]), text("children")]);
    const badgeLook = look(badge, ({ values }) => el("span", `Badge_badge Badge_${values.tone}`, "dsc:children", { display: "inline-flex", padding: "{space-1} 12px" }));
    expect(propose(badgeLook, badge)).toEqual(root({ children: shows("children") }));
    expect(propose(buttonLook, button)).toEqual(buttonAnatomy);
    expect(propose(toastLook, toast)).toEqual(toastAnatomy);
    expect(JSON.stringify(propose(alertLook, alert))).toBe(JSON.stringify(alertAnatomy));
  });
  it("gives a text that shows one prop here and another there a part for each, not displayed where the element shows another (0085)", () => {
    const toggle = component("Toggle", [flag("on"), pick("kind", ["plain", "bare"]), text("off"), text("yes"), text("label")]);
    const words = (shown: string) => look(toggle, ({ values, props }) => el("div", "", "", { display: "flex" }, [el("span", "", values.kind === "bare" ? "dsc:label" : props.on ? shown : "dsc:off", { "font-size": props.on ? "14px" : "12px" })]), ["on"]);
    const [drawn, anatomy] = [words("dsc:yes"), propose(words("dsc:yes"), toggle)];
    expect(anatomy).toEqual(root({ off: shows("off", "span"), yes: shows("yes", "span"), label: shows("label", "span") }));
    const space: Space = { props: [{ name: "kind", options: ["plain", "bare"] }, { name: "on", options: ["false", "true"], default: "false" }], states: [] };
    const got = (kind: string, on: string, of = drawn, parts = anatomy) => at(read(of, parts, toggle, space), `kind=${kind},on=${on}/default`);
    const shown = (kind: string, on: string) => ["off", "yes", "label"].map((part) => got(kind, on)[`${part}/display`]);
    expect([shown("plain", "false"), shown("plain", "true"), shown("bare", "false")]).toEqual([["shown", "none", "none"], ["none", "shown", "none"], ["none", "none", "shown"]]);
    // Each has the look it has where it shows its own prop.
    expect([got("plain", "false")["yes/font-size"], got("plain", "true")["off/font-size"]]).toEqual(["14px", "12px"]);
    // Where the contract has no part for the other prop, and where the words are no prop's, the reason stays.
    const alone = root({ off: shows("off", "span") });
    expect([got("plain", "true", drawn, alone)["off/display"], got("plain", "true", words("Other"), alone)["off/display"]]).toEqual(Array(2).fill("can't: the element found in code does not show the off prop"));
    expect(propose(words("Other"), toggle)).toEqual(root({ off: shows("off", "span"), label: shows("label", "span") }));
  });
  it("gives an element that another option brings a part, and reads it as not displayed where it is not there (0084)", () => {
    const CHECK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><path d="M1 8l5 5 9-9"/></svg>';
    const CROSS = CHECK.replace("M1 8l5 5 9-9", "M1 1l14 14");
    const loading = component("Loading", [pick("status", ["active", "finished", "error", "done", "idle"]), text("label")]);
    const icon = (name: string, markup: string): RawNode => ({ ...el("svg", name, "", { display: "inline", color: "{color-primary}", width: "16px", height: "16px" }), svg: markup });
    const first = (status?: string) => (status === "active" ? [el("div", "ring", "", { display: "flex", width: "16px", height: "16px" }, [el("i", "", "x")])] : status === "error" ? [icon("cross", CROSS)] : status === "idle" ? [] : [icon("check", CHECK)]);
    const drawn = look(loading, ({ values }) => el("div", "", "", { display: "flex" }, [...first(values.status), el("b", "", "dsc:label")]));
    const anatomy = propose(drawn, loading);
    // The check of "finished" and of "done" is one element; the cross is another drawing, told by its class.
    expect(anatomy).toEqual(root({ svg: { svg: CROSS, bindings: sel("svg.cross") }, "svg-2": { svg: CHECK, bindings: sel("svg.check") }, div: { bindings: sel("div"), parts: { i: says("x", "i") } }, label: shows("label", "b") }));
    const got = (status: string) => at(read(drawn, anatomy, loading, { props: [{ name: "status", options: ["active", "finished", "error", "done", "idle"] }], states: [] }), `status=${status}/default`);
    const shown = (status: string) => ["div", "svg", "svg-2"].map((part) => got(status)[`${part}/display`]);
    expect(["active", "finished", "error", "done", "idle"].map(shown)).toEqual([["shown", "none", "none"], ["none", "none", "shown"], ["none", "shown", "none"], ["none", "none", "shown"], ["none", "none", "none"]]);
    // What is not there has the look it has where it shows, as an element the styles hide (0047), and what is in it too.
    expect([got("finished")["div/width"], got("finished")["i/font-size"], got("active")["svg-2/color"], got("idle")["svg/width"]]).toEqual(["16px", "16px", "{color-primary}", "16px"]);
    // A part whose element is in no combination is still a selector to correct.
    expect(at(read(drawn, root({ gone: { bindings: sel("em") } }), loading))["gone/display"]).toBe(`can't: nothing in code matches "em"`);
    // A part that a true/false prop shows keeps its reason where it is not there: in Figma a layer a property shows cannot also be hidden.
    const flagged = component("Loading", [pick("status", ["active", "idle"]), flag("more")]);
    const extra = look(flagged, ({ values, props }) => el("div", "", "", { display: "flex" }, props.more && values.status === "active" ? [el("em", "", "x")] : []));
    const more = read(extra, root({ em: { ...says("x", "em"), visible: { prop: "more" } } }), flagged, { props: [{ name: "status", options: ["active", "idle"] }], states: [] });
    expect([at(more, "status=active/default")["em/display"], at(more, "status=idle/default")["em/display"]]).toEqual(["shown", `can't: nothing in code matches "em"`]);
    // A drawing that another option brings with no class of its own gets no part: nothing tells it from the first.
    const bare = look(loading, ({ values }) => el("div", "", "", { display: "flex" }, [...first(values.status).map((one) => ({ ...one, classes: [] })), el("b", "", "dsc:label")]));
    expect(Object.keys(propose(bare, loading).root.parts!)).toEqual(["div", "label"]);
    // One with no class of its own beside elements of its tag that each have one is told by its place (0287): where it is not there, the place is another part's.
    const banner = component("Banner", [pick("type", ["neutral", "error"]), text("label")]);
    const typed = look(banner, ({ values }) => el("div", "", "", { display: "flex" }, [...(values.type === "error" ? [el("div", "x", "", { display: "block", width: "16px", height: "16px" }, [icon("e", CROSS)])] : []), el("div", "u x", "", { display: "block" }, [el("span", "", "dsc:label")])]));
    const told = propose(typed, banner);
    expect([told.root.parts!.div!.bindings, told.root.parts!["div-2"]!.bindings]).toEqual([sel("div:nth-of-type(1)"), sel("div.u")]);
    const typedAt = (type: string) => at(read(typed, told, banner, { props: [{ name: "type", options: ["neutral", "error"] }], states: [] }), `type=${type}/default`)["div/display"];
    expect([typedAt("neutral"), typedAt("error")]).toEqual(["none", "shown"]);
  });
  it("reads a drawing that an option paints otherwise as the same element (0373)", () => {
    const INFO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path d="M2 2h20v20H2z" fill="rgb(116, 116, 116)"/></svg>';
    const note = component("Note", [pick("theme", ["plain", "dark"]), text("label")]);
    const drawn = look(note, ({ values }) => el("div", "", "", { display: "flex" }, [{ ...el("svg", values.theme === "dark" ? "icon" : "icon muted", "", { display: "inline", width: "24px", height: "24px" }), svg: values.theme === "dark" ? INFO.replace("116, 116, 116", "255, 255, 255") : INFO }, el("p", "", "dsc:label")]));
    expect(Object.keys(propose(drawn, note).root.parts!)).toEqual(["svg", "label"]);
    expect(propose(drawn, note).root.parts!.svg!.bindings).toEqual(sel("svg"));
    // Another shape stays another element.
    const other = look(note, ({ values }) => el("div", "", "", { display: "flex" }, [{ ...el("svg", values.theme === "dark" ? "icon" : "icon muted", "", { display: "inline", width: "24px", height: "24px" }), svg: values.theme === "dark" ? INFO.replace("M2 2h20v20H2z", "M2 2h9v9H2z") : INFO }, el("p", "", "dsc:label")]));
    expect(Object.keys(propose(other, note).root.parts!)).toHaveLength(3);
  });
  it("reads a part that a prop drawn as a variant shows in each combination's own mount, and a text whose element has no words as not displayed (0124)", () => {
    const card = component("Card", [flag("loading"), text("children")]);
    const body = (loading: unknown) => el("div", "body", loading ? "" : "dsc:children", { display: "flex", "font-size": "14px" }, loading ? [el("ul", "", "")] : []);
    const drawn = look(card, ({ props }) => el("div", "card", "", { display: "flex" }, [body(props.loading)]), ["loading"]);
    const anatomy = root({ children: { bindings: sel("div.body"), parts: { "children-text": shows("children"), ul: { visible: { prop: "loading" }, bindings: sel("ul") } } } });
    const got = (on: string) => at(read(drawn, anatomy, card, { props: [{ name: "loading", options: ["false", "true"], default: "false" }], states: [] }), `loading=${on}/default`);
    const displays = (on: string) => ["ul", "children-text", "children"].map((part) => got(on)[`${part}/display`]);
    expect([displays("false"), displays("true")]).toEqual([["none", "shown", "shown"], ["shown", "none", "shown"]]);
    // The text keeps the look it has where it shows. As a true/false property, the part is read with the prop on, and the text has its reason.
    expect([got("true")["children-text/font-size"], got("false")["ul/width"]]).toEqual(["14px", got("true")["ul/width"]]);
    const property = at(read(look(card, ({ props }) => el("div", "card", "", { display: "flex" }, [body(props.loading)])), anatomy, card));
    expect([property["ul/display"], property["children-text/display"]]).toEqual(["shown", "shown"]);
  });
  it("reads a part found by its place as not there where another part's element stands at that place", () => {
    // One option brings an edge before the words. Without it the words' element is the second span, where the edge was.
    const press = component("Press", [pick("variant", ["ghost", "solid"]), text("label")]);
    const drawn = look(press, ({ values }) => el("button", "", "", { display: "flex" }, [el("span", "o", "", { display: "block" }), ...(values.variant === "solid" ? [] : [el("span", "", "", { display: "block", height: "2px" })]), el("span", "words", "dsc:label")]));
    const anatomy = propose(drawn, press);
    expect(anatomy).toEqual(root({ span: { bindings: sel("span.o") }, "span-2": { bindings: sel("span:nth-of-type(2)") }, label: shows("label", "span.words") }));
    const got = (variant: string) => at(read(drawn, anatomy, press, { props: [{ name: "variant", options: ["ghost", "solid"] }], states: [] }), `variant=${variant}/default`);
    expect(["ghost", "solid"].map((variant) => [got(variant)["span-2/display"], got(variant)["label/display"], got(variant)["span-2/height"]])).toEqual([["shown", "shown", "2px"], ["none", "shown", "2px"]]);
    // The words' element has other classes with the other option. It is still the words' element, which shares the most with it: not the edge,
    // which shares one class with everything.
    const classed = look(press, ({ values }) => el("button", "", "", { display: "flex" }, [el("span", "base o", "", { display: "block" }), ...(values.variant === "solid" ? [] : [el("span", "base top", "", { display: "block", height: "2px" })]), el("span", `base rel ${values.variant === "solid" ? "wide" : "slim"}`, "", { display: "block" }, [el("b", "", "dsc:label")])]));
    expect(propose(classed, press)).toEqual(root({ span: { bindings: sel("span.o") }, "span-2": { bindings: sel("span.top") }, "span-3": { bindings: sel("span.rel"), parts: { label: shows("label", "b") } } }));
  });
  it("reads two drawings found by one place as the one code shows: the other is not there (0140)", () => {
    // Two true/false props each bring a drawing into the box, and code shows one of them at a time, as the box's first svg. The large size has
    // drawings of its own, which no part of the contract has: whose they are is told by the mounts where one of the two props is switched alone.
    const mark = (d: string): RawNode => ({ ...el("svg", "", "", { display: "inline", width: "12px", height: "12px" }), svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" width="12" height="12"><path d="${d}"/></svg>` });
    const [CHECK, BAR] = ["M1 5l3 3 5-6", "M2 5h8"];
    const box = component("Box", [pick("size", ["medium", "large"], "medium"), flag("checked"), flag("mixed")]);
    const drawn = look(box, ({ values, props }) => el("span", "", "", { display: "flex" }, props.mixed || props.checked ? [mark((props.mixed ? BAR : CHECK) + (values.size === "large" ? "z" : ""))] : []), ["checked", "mixed"]);
    const anatomy = root({ svg: { svg: mark(BAR).svg!, visible: { prop: "mixed" }, bindings: sel("svg:nth-of-type(1)") }, "svg-2": { svg: mark(CHECK).svg!, visible: { prop: "checked" }, bindings: sel("svg:nth-of-type(1)") } });
    const space = { props: [{ name: "size", options: ["medium", "large"], default: "medium" }, ...["checked", "mixed"].map((name) => ({ name, options: ["false", "true"], default: "false" }))], states: [] };
    const all = read(drawn, anatomy, box, space);
    const got = (size: string, checked: boolean, mixed: boolean) => ((cell) => [cell["svg/display"], cell["svg-2/display"]])(at(all, `checked=${checked},mixed=${mixed},size=${size}/default`));
    for (const size of ["medium", "large"]) expect([got(size, false, false), got(size, true, false), got(size, false, true), got(size, true, true)]).toEqual([["none", "none"], ["none", "shown"], ["shown", "none"], ["shown", "none"]]);
  });
  it("proposes an svg element as one drawing, reads its color and its laid-out size, and says when the drawing changed", () => {
    const MARK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><path d="M1 1h14" stroke="currentColor"/></svg>';
    const svg = (markup = MARK): RawNode => ({ ...el("svg", "Icon", "", { display: "inline", color: "{color-primary}", width: "{space-4}", height: "16px", opacity: "0.5" }), svg: markup });
    const chip = component("Chip", [text("label")]);
    const drawn = (markup?: string) => look(chip, () => el("span", "", "", { display: "inline-flex" }, [svg(markup), el("b", "", "dsc:label"), el("img", "", "", { display: "inline", width: "24px", height: "24px" })]));
    const anatomy = propose(drawn(), chip);
    expect(anatomy).toEqual(root({ svg: { svg: MARK, bindings: sel("svg") }, label: shows("label", "b"), img: { bindings: sel("img") } }));
    const got = read(drawn(), anatomy, chip);
    expect(Object.fromEntries(Object.entries(at(got)).filter(([key]) => key.startsWith("svg/")))).toEqual({ "svg/color": "{color-primary}", "svg/drawing": "auto", "svg/width": "{space-4}", "svg/height": "16px", ...under("svg", flowing), "svg/opacity": "0.5", "svg/rotate": "0deg", "svg/display": "shown" });
    // An image is a box with its size. Its picture is named.
    expect([at(got)["img/width"], got.notCarried]).toEqual(["24px", ["img: its picture is no file of the bundle, and is not carried"]]);
    // Another drawing than the part's is a value of its look, its markup (0139).
    expect(at(read(drawn("<svg/>"), anatomy, chip))["svg/drawing"]).toBe("<svg/>");
    // The same shapes laid out at another size are the same drawing: its size is a fact of its own. Other shapes at the same size are not.
    expect([MARK.replace('width="16" height="16"', 'width="24" height="20.5"'), MARK.replace("h14", "h12")].map((markup) => at(read(drawn(markup), anatomy, chip))["svg/drawing"]))
      .toEqual(["auto", MARK.replace("h14", "h12").replace(' width="16" height="16"', "")]);
    // A drawing whose styles change a shape beyond its paint is not the markup: nothing of it is called a match.
    const moved = read(look(chip, () => el("span", "", "", { display: "inline-flex" }, [{ ...svg(), altered: "why" }, el("b", "", "dsc:label")])), anatomy, chip);
    expect([at(moved)["svg/color"], at(moved)["svg/width"], at(moved)["label/color"]]).toEqual(["can't: why", "can't: why", "#000000"]);
    // A component that is itself an svg: its frame holds the drawing, which is as large as the element and does not count its opacity twice.
    const icon = look(plainBox, () => svg());
    expect(propose(icon, plainBox)).toEqual({ root: { parts: { svg: { svg: MARK } } } });
    expect(at(read(icon, propose(icon, plainBox)))).toMatchObject({ "root/width": "{space-4}", "root/opacity": "0.5", "svg/width": "fill", "svg/height": "fill", "svg/opacity": "1", "svg/color": "{color-primary}" });
  });
  it("uses the contract's names for props", () => {
    const anatomy = propose(alertLook, alert, "tone", "heading=title", "children", "closable=dismissible");
    expect(anatomy.root.parts!.div!.parts).toEqual({ heading: shows("heading", "p"), children: shows("children", "div") });
    expect(anatomy.root.parts!.button!.visible).toEqual({ prop: "closable" });
  });
  it("tells elements of one tag apart, keeps names unique, takes a text with child elements or box things for a box, and leaves out what only a prop that rests on hides", () => {
    const odd = component("Odd", [flag("lined", true), text("label"), flag("extra"), pick("kind", ["a", "b"], "b"), pick("tone", ["x", "y"])]);
    const oddLook = look(odd, ({ values, state, props }) =>
      el("section", "", "Total", {}, [
        el("div", "row", "Sum", {}, [el("i", "", "of")]), el("div", "row", "", {}, props.extra ? [el("b", "", "New")] : []), ...(props.extra ? [el("em", "", "More")] : []),
        el(props.lined ? "hr" : "s", "", ""), el("span", "w-1/2 a", "dsc:label", state === "hover" ? { padding: "2px" } : {}), el("span", "b", "Fixed"),
        el("span", "b c", "dsc:label"), ...(values.kind === "a" || values.tone === "y" ? [el("u", "", "Not in the default combination")] : []),
      ]),
    );
    const extra = { visible: { prop: "extra" } };
    expect(Object.entries(propose(oddLook, odd, "caption=label", "lined").root.parts!)).toEqual(Object.entries({
      "root-text": says("Total"), div: { bindings: sel("div:nth-of-type(1)"), parts: { "div-text": says("Sum"), i: says("of", "i") } },
      "div-2": { bindings: sel("div:nth-of-type(2)"), parts: { b: { text: "New", ...extra, bindings: sel("b") } } }, em: { text: "More", ...extra, bindings: sel("em") },
      hr: { visible: { prop: "lined" }, bindings: sel("hr") }, caption: { bindings: sel("span.a"), parts: { "caption-text": shows("caption") } },
      // What another option of a choice brings is a part (0084): it reads as not displayed in the default combination.
      span: says("Fixed", "span:nth-of-type(2)"), "caption-2": shows("caption", "span.c"), u: says("Not in the default combination", "u"),
    }));
    expect(read(oddLook, propose(oddLook, odd), odd).notCarried).toContain("an element has no part: s");
  });
  it("counts a place among elements of one tag where the element is rendered, so that every part it proposes is found again", () => {
    const field = component("Field", [flag("required"), text("label")]);
    const fieldLook = look(field, ({ props }) => el("label", "", "", { display: "flex" }, [el("span", props.required ? "must" : "", "dsc:label"), el("span", "", "Fixed")]));
    const anatomy = propose(fieldLook, field);
    expect(Object.values(anatomy.root.parts!).map((part) => part.bindings!.code!.selector)).toEqual(["span:nth-of-type(1)", "span:nth-of-type(2)"]);
    expect(read(fieldLook, anatomy, field).cant.size).toBe(0);
  });
  it("takes an element whose classes change with a true/false prop for the same element, and tells it by a class it keeps", () => {
    // Seen on the second real system on 2026-12-11: a modifier class on the input made it a second input, and both were drawn.
    const field = component("Field", [flag("light"), text("label")]);
    const fill = (light: unknown) => ({ "background-color": light ? "rgb(255, 255, 255)" : "rgb(244, 244, 244)" });
    const fieldLook = look(field, ({ props }) => el("div", "", "", { display: "flex" }, [
      el("label", props.light ? "lab lab--light" : "lab", "dsc:label"), el("input", props.light ? "in in--light" : "in", "", fill(props.light)), el("input", "other", ""), el("i", props.light ? "css-2" : "css-1", "A"), el("i", "css-9", "B"),
    ]));
    const anatomy = propose(fieldLook, field);
    expect(Object.entries(anatomy.root.parts!).map(([name, part]) => `${name}: ${part.bindings!.code!.selector}${part.visible ? `, shown by ${part.visible.prop}` : ""}`))
      .toEqual(["label: label", "input: input.in", "input-2: input.other", "i: i:nth-of-type(1)", "i-2: i.css-9"]);
    expect([...read(fieldLook, anatomy, field).cant]).toEqual([]);
    // What a prop brings and its styles do not display in that mount is no part: a layer shown by a property cannot also be hidden. Seen on the second system's radio button.
    const quiet = look(field, ({ props }) => el("div", "", "", {}, [el("b", "x", "A"), ...(props.light ? [el("p", "msg", "Careful", { display: "none" })] : [])]));
    expect([Object.keys(propose(quiet, field).root.parts!), read(quiet, propose(quiet, field), field).notCarried[0]]).toEqual([["b"], "an element has no part: p.msg"]);
    // As many of a tag on both sides is what pairs them. One more with the prop on is brought by it, as before.
    const more = look(field, ({ props }) => el("div", "", "", {}, [el("b", "x", "A"), ...(props.light ? [el("b", "y", "B"), el("b", "z", "C")] : [])]));
    expect(Object.entries(propose(more, field).root.parts!).map(([name, part]) => `${name}${part.visible ? ` (${part.visible.prop})` : ""}`)).toEqual(["b", "b-2 (light)", "b-3 (light)"]);
    // An element alone of its tag in the mounts a part was made from is told by a class of its own where another mount has another of
    // its tag beside it (0344), and what an option brings with a true/false prop on is a part shown by that prop.
    const busy = component("Busy", [pick("kind", ["plain", "ghost"]), flag("loading")]);
    const spin = look(busy, ({ values, props }) => el("button", "", "", {}, [el("span", "content", props.loading ? "" : "dsc:label", {}, props.loading ? [...(values.kind === "ghost" ? [el("span", "icon", "", {}, [el("svg", "", "")])] : [el("svg", "", "")]), el("span", "right", "dsc:label")] : [])]));
    const parts = (anatomy: Anatomy) => Object.entries(anatomy.root.parts!.label!.parts!).map(([name, part]) => `${name}: ${part.bindings?.code?.selector}${part.visible ? ` (${part.visible.prop})` : ""}`);
    expect(parts(propose(spin, component("Busy", [pick("kind", ["plain", "ghost"]), flag("loading"), text("label")])))).toEqual(["label-text: undefined", "span: span.icon (loading)", "svg-2: svg (loading)", "label-2: span.right (loading)"]);
    // A text prop's words among others are the prop's default there (0347), and the reading says no property can carry that layer.
    const note = component("Note", [{ ...text("title"), default: "Note" }, text("message")]);
    const noted = look(note, () => el("div", "", "", {}, [el("b", "", "dsc:title:"), el("span", "", "dsc:message")]));
    const said = propose(noted, note);
    expect([said.root.parts!.b!.text, read(noted, said, note).notCarried]).toEqual(["Note:", ['b: it shows a text prop\'s words among others, which a text property cannot carry: the set shows "Note:" there']]);
  });
  it("tells what a flip brings from what was there by tag and classes, and keeps the root a box, bare when nothing rendered", () => {
    const pair = component("Pair", [flag("icon")]);
    const pairLook = look(pair, ({ props }) => el("div", "", "", {}, [...(props.icon ? [el("span", "icon", "*")] : []), el("span", "label", "Name")]));
    expect(propose(pairLook, pair)).toEqual(root({ span: { text: "*", visible: { prop: "icon" }, bindings: sel("span.icon") }, "span-2": says("Name", "span.label") }));
    expect([propose(look(plainBox, () => el("b", "", "Hi")), plainBox), propose(look(plainBox, () => null), plainBox)]).toEqual([root({ "root-text": says("Hi") }), { root: {} }]);
    // An element a prop brings stands where the browser shows it in the mount that has it: before the box's own words, or after them.
    const both = component("Both", [flag("lead"), flag("trail")]);
    const ends = (words: boolean) => look(both, ({ props }) => Object.assign(el("button", "", words ? "Go" : "", {}, [...(props.lead ? [el("i", "", "L")] : []), el("b", "", "x"), ...(props.trail ? [el("i", "", "T")] : [])]), words ? { textAt: props.lead ? 2 : 1 } : {}));
    const order = (words: boolean) => Object.entries(propose(ends(words), both).root.parts!).map(([name, part]) => `${name}${part.visible ? ` (${part.visible.prop})` : ""}`);
    expect([order(true), order(false)]).toEqual([["i (lead)", "b", "root-text", "i-2 (trail)"], ["i (lead)", "b", "i-2 (trail)"]]);
    // An element that places its own words is a box with the text in it: a text has no field for where its words stand. One that starts them at the start is a text.
    const placed = (css: Record<string, string>) => propose(look(plainBox, () => el("div", "", "", {}, [el("span", "tag", "Hi", css)])), plainBox).root.parts!.span;
    expect([placed({ display: "flex", "justify-content": "center" }), placed({ display: "grid", "align-items": "center" }), placed({ display: "flex", "justify-content": "flex-start" }), placed({ "justify-content": "center" })])
      .toEqual([{ bindings: sel("span"), parts: { "span-text": says("Hi") } }, { bindings: sel("span"), parts: { "span-text": says("Hi") } }, says("Hi", "span"), says("Hi", "span")]);
  });
});

describe("a default code does not write (0055)", () => {
  const tag = component("Tag", [pick("tone", ["a", "b", "c"]), pick("size", ["sm", "md"], "md"), pick("kind", ["x", "y"])]);
  const pad: Record<string, string> = { a: "4px", b: "8px", c: "16px" };
  /** `bare`: the padding it has with the tone left out. The kind changes nothing that is read. */
  const drawn = (bare: string | null, c = "16px") =>
    look(tag, ({ props }) => (bare === null && !("tone" in props) ? "it threw" : el("div", `tag ${props.tone ?? "none"}`, "Hi", { padding: "tone" in props ? { ...pad, c }[String(props.tone)]! : bare!, "font-size": props.size === "sm" ? "12px" : "14px" })));
  const read = (raw: RawLook) => seenDefaults(tag, raw).props.map((prop) => [prop.name, prop.default, prop.unset]);
  it("is the one option the component looks like with the prop left out, whatever the class names say", () => {
    // The kind looks the same at both of its options: its default is the first of them (0119).
    expect(read(drawn("8px"))).toEqual([["tone", "b", undefined], ["size", "md", undefined], ["kind", "x", undefined]]);
    expect(read(drawn("4px"))[0]).toEqual(["tone", "a", undefined]);
    expect(read(drawn("8px", "8px"))[0]).toEqual(["tone", "b", undefined]);
    // So also with one such prop, which is seen with the resting combination (0055).
    const one = component("Tag", [pick("tone", ["a", "b", "c"]), pick("size", ["sm", "md"], "md")]);
    const alone = (bare: string) => seenDefaults(one, look(one, ({ props }) => el("div", "tag", "Hi", { padding: "tone" in props ? { a: "4px", b: "8px", c: "8px" }[String(props.tone)]! : bare }))).props[0]!;
    // Where it looks like none of them, it gets the word for the prop left out, at rest (0263).
    expect([alone("8px").default, alone("4px").default, ((prop) => [prop.default, prop.options, prop.lacks, prop.unset])(alone("2px"))]).toEqual(["b", "a", ["none", ["none", "a", "b", "c"], true, undefined]]);
  });
  it("keeps the default the contract has where it is among the options that look the same (0119)", () => {
    const one = component("Tag", [pick("tone", ["a", "b", "c"])]);
    const raw = look(one, ({ props }) => el("div", "tag", "Hi", { padding: props.tone === "a" ? "4px" : "8px" }));
    expect(["", "c", "a"].map((tone) => seenDefaults(one, raw, { tone }).props[0]!.default)).toEqual(["b", "c", "b"]);
    // So also where two props are seen with the other left out.
    const two = component("Tag", [pick("tone", ["a", "b", "c"]), pick("size", ["sm", "md"])]);
    const both = look(two, ({ props }) => el("div", "tag", "Hi", { padding: props.tone === "a" ? "4px" : "8px", margin: props.size === "sm" ? "1px" : "2px" }));
    expect(seenDefaults(two, both, { tone: "c", size: "sm" }).props.map((prop) => prop.default)).toEqual(["c", "md"]);
  });
  it("is the word for the prop left out where it looks like none of the options (0263), and is not seen where it did not render", () => {
    expect(read(drawn("2px"))[0]).toEqual(["tone", "none", undefined]);
    // Where `none` is a word of the prop already, it is not seen, and says why (0120).
    const named = component("Tag", [pick("tone", ["none", "a"])]);
    expect(seenDefaults(named, look(named, ({ props }) => el("div", "tag", "Hi", { padding: props.tone ? "4px" : "2px" }))).props[0]!.unset).toBe("no default in the component's parameters, and left out it looks like none of its options");
    expect(read(drawn(null))[0]).toEqual(["tone", undefined, undefined]);
    // A look that was not read says nothing new, and a component is never changed in place.
    expect([seenDefaults(tag, null), tag.props[0]!.default]).toEqual([tag, undefined]);
  });
  it("is the option that, given alone, looks like the component with every such prop left out, where there are two or more (0090, 0119)", () => {
    // The older prop is used where the newer one is left out; with neither it is `last`. The size shows on the loud one alone.
    const counter = component("Counter", [pick("scheme", ["loud", "quiet"]), pick("variant", ["loud", "quiet"]), pick("size", ["sm", "md"])]);
    const seen = (last: string) => seenDefaults(counter, look(counter, ({ props }) => {
      const loud = (props.variant ?? props.scheme ?? last) === "loud";
      return el("div", "counter", "1", { padding: loud ? "8px" : last === "none" && !props.variant && !props.scheme ? "5px" : "2px", "font-size": loud && (props.size ?? "sm") === "sm" ? "12px" : "14px" });
    })).props.map((prop) => [prop.name, prop.default, prop.unset]);
    // Left out alone, with the scheme given at its first option, the variant looked like "loud", and the scheme like both.
    expect(seen("quiet")).toEqual([["scheme", "quiet", undefined], ["variant", "quiet", undefined], ["size", "sm", undefined]]);
    expect(seen("loud")).toEqual([["scheme", "loud", undefined], ["variant", "loud", undefined], ["size", "sm", undefined]]);
    // Where the component with all left out looks like no option given alone, each gets the word for it left out (0263).
    expect(seen("none")).toEqual([["scheme", "none", undefined], ["variant", "none", undefined], ["size", "sm", undefined]]);
  });
  it("names a text prop without which the component is made of other elements once, also where it was mounted at two widths (0108)", () => {
    const note = component("Note", [text("error")]);
    const raw = look(note, ({ props }) => el("div", "note", "", {}, props.error ? [el("p", "error", String(props.error))] : []));
    expect(wordless({ ...raw, bare: [...raw.bare!, ...raw.bare!.map((mount) => ({ ...mount, width: "800px" }))] })).toEqual(["error"]);
  });
  it("gives a text that may be left out a true/false prop that says whether it is given, and mounts the component without it (0236)", () => {
    const note = component("Note", [text("title"), text("error"), text("placeholder"), text("swap"), text("kept")]);
    // Without `error` its element is gone. Without a placeholder a field is the same field, without `swap` another element is there, and `kept` keeps its own.
    const drawn = ({ props }: { props: Record<string, unknown> }) => el("div", "note", "", {}, [
      el("b", "", String(props.title ?? "")), el("input", "", "", {}, props.placeholder ? [el("::placeholder", "", String(props.placeholder))] : []),
      ...(props.error ? [el("p", "", String(props.error))] : []), props.swap ? el("i", "", String(props.swap)) : el("u", "", "none"), el("s", "", String(props.kept ?? ""))]);
    const first = look(note, drawn);
    expect(wordless(first)).toEqual(["error", "swap"]);
    const more = leavable(first, note, "disabled", [], undefined);
    expect(more).toEqual([{ name: "error?", type: "boolean", default: true, optional: true }]);
    const asked = { ...note, props: [...note.props, ...more] };
    const plan = renderPlan(asked, "disabled");
    // At rest the words are given; with it off they are left out. The component is never given "error?", and is not mounted without `error` a second time.
    expect(plan.filter((one) => one.state === plan[0]!.state).map((one) => [one.flip, one.without, "error" in one.props, "error?" in one.props])).toEqual([
      [undefined, undefined, true, false], ["error?", undefined, false, false], ...["title", "placeholder", "swap", "kept"].map((name) => [undefined, name, true, false])]);
    const second = look(asked, drawn);
    expect([wordless(second), proposeAnatomy(second, asked, new Map([["error", "error"], ["showError", "error?"]])).root.parts!.error!.visible]).toEqual([["swap"], { prop: "showError" }]);
    // Where one more mount of every combination would cut how far the contract reaches, there is none.
    const wide = component("Wide", [text("error"), ...Array.from({ length: 3 }, (_, n) => pick(`p${n}`, Array.from({ length: 10 }, (_, i) => `o${i}`)))]);
    expect([reachFor(wide, "disabled"), leavable({ tokens: {}, mounts: first.mounts, bare: first.bare! }, wide, "disabled", [], reachFor(wide, "disabled"))]).toEqual([undefined, []]);
  });
  it("takes a default no option gives alone from the one combination that looks like the component with nothing given (0119)", () => {
    // With no tone the button is a ghost, and a tone alone makes it solid: no tone alone looks like the button with nothing given.
    const button = component("Button", [pick("tone", ["accent", "critical", "neutral"]), pick("variant", ["solid", "ghost"])]);
    const drawn = (near?: { reach: number; rest: Record<string, string> }) => seenDefaults(button, look(button, ({ props }) =>
      el("button", "button", "Hi", { color: String(props.tone ?? "neutral"), "border-style": String(props.variant ?? (props.tone ? "solid" : "ghost")) }), [], near)).props.map((prop) => [prop.name, prop.default, prop.unset]);
    expect(drawn()).toEqual([["tone", "neutral", undefined], ["variant", "ghost", undefined]]);
    // Also where the mounts are already around that rest.
    expect(drawn({ reach: 2, rest: { tone: "neutral", variant: "ghost" } })).toEqual([["tone", "neutral", undefined], ["variant", "ghost", undefined]]);
  });
  it("goes on from the defaults seen alone where they do not give the component with nothing given: a prop that is not used alone (0119)", () => {
    // The type is used where color and variant are not both given, and the color alone is not used at all. Two of the sizes are one.
    const button = component("Button", [pick("type", ["link", "plain", "main"]), pick("color", ["red", "gray", "blue"]), pick("variant", ["link", "outline", "solid"]), pick("size", ["small", "medium", "middle"])]);
    const types: Record<string, string[]> = { link: ["blue", "link"], plain: ["gray", "outline"], main: ["blue", "solid"] };
    const drawn = (near?: { reach: number; rest: Record<string, string> }) => seenDefaults(button, look(button, ({ props }) => {
      const [color, variant] = props.color && props.variant ? [props.color, props.variant] : props.type ? types[String(props.type)]! : props.variant === "solid" ? ["blue", "solid"] : ["gray", props.variant ?? "outline"];
      return el("button", "button", "Hi", { color: String(color), "border-style": String(variant), "font-size": (props.size ?? "medium") === "small" ? "12px" : "14px" });
    }, [], near)).props.map((prop) => prop.default);
    // With every combination mounted, one reading has it.
    expect(drawn()).toEqual(["plain", "gray", "outline", "medium"]);
    // With a reach, the rest moves twice. First around the first options: the defaults seen alone, the color the first of three that look the same.
    expect(drawn({ reach: 2, rest: { type: "link", color: "red", variant: "link", size: "small" } })).toEqual(["plain", "red", "outline", "medium"]);
    // Around those the plain button is one prop away, and around the rest that leaves the reading stays.
    expect(drawn({ reach: 2, rest: { type: "plain", color: "red", variant: "outline", size: "medium" } })).toEqual(["plain", "gray", "outline", "medium"]);
    expect(drawn({ reach: 2, rest: { type: "plain", color: "gray", variant: "outline", size: "medium" } })).toEqual(["plain", "gray", "outline", "medium"]);
  });
});
