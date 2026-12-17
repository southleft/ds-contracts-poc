import { describe, expect, it } from "vitest";
import { BOX_FIELDS, DEFAULTS, DEFAULT_NAMES, withNone, NOTHING_SELECTED, NOT_JSON, NO_STEM, RADII, RESTING, TEXT_FIELDS, WIDTHS, cellKey, cells, contractOf, copyLines, emptyBase, evaluate, fieldsOf, atItsWidths, renderPlan, tokenOf, withTokens, withWidths, formatContract, lookParts, parseContract, partsOf, pasteLines, pasteRound, proves, rested, rulesOf, spaceOf, stemOf, swapsWanted, takenLine, tokensOf, twinsLine, unfold, unreadLine, validateContract } from "../src/index";
import type { Base, CodeComponent, Contract, Evaluation, FigmaFile, FigmaSet, LookOp, Names, Op, Pasted, RawLook, RawValue, RenderCase, Rules, Seen } from "../src/index";
import { component, el, look, prop, tokens } from "./raw";
import { naming } from "./sample";
import { counter, simulate } from "./sim";

/** How the button is styled in code. A test changes it to stand for an edit of the CSS. */
interface Theme {
  pad: Record<string, string>;
  radius: string;
  hoverMd?: string;
  /** The size at which the button is not a flex box, so it has no gap or direction to read. */
  block?: string;
  /** The button is a block-level flex box: it fills the width it is given. */
  wide?: boolean;
  /** A line the stylesheet adds after the label, out of the flow: where it stands. */
  line?: Record<string, string>;
  /** The button cuts off what sticks out of it. */
  clips?: boolean;
  /** The size it has with the prop left out, where code writes no default: an option, or a padding none of them has. */
  bare?: string;
  /** The size at which the component is not displayed at all. */
  gone?: string;
}
interface World {
  contract: Contract;
  base: Base;
  code: CodeComponent;
  theme: Theme;
  figma: FigmaSet | null;
  file: FigmaFile;
}

function world(): World {
  return {
    contract: { contract: 1, id: "ui.button", name: "Button", bindings: { code: { file: "src/Button/Button.tsx", export: "Button" } }, props: [], states: [] },
    base: emptyBase("ui.button"),
    code: component("Button", [prop("size", "enum", { options: ["sm", "md"], default: "md" }), prop("disabled", "boolean", { default: false }), prop("children", "text", { optional: false })]),
    theme: { pad: { sm: "{space-1}", md: "{space-2}" }, radius: "{radius-md}" },
    figma: null,
    file: { variables: [], fonts: { Inter: ["Regular", "Medium", "Bold"] } },
  };
}

const TEXT = { color: "{color-on-primary}", "font-family": "{font-body}", "font-size": "{font-size-sm}", "font-weight": "{font-weight-medium}", "line-height": "{line-height-normal}" };
/** The button as a browser would render it: hover and a press look the same, as with a :hover rule alone. */
const draw = (theme: Theme) => ({ values: asked, state, props, without }: RenderCase) => {
  // A size code is not given is left out: also the word for it left out (0263).
  const values = without === "size" || !("size" in props) ? { ...asked, size: theme.bare ?? "sm" } : asked;
  const over = state === "hover" || state === "active";
  const fill = props.disabled ? "{color-disabled}" : over ? ((values.size === "md" && theme.hoverMd) || "{color-primary-hover}") : "{color-primary}";
  const box = { display: values.size === theme.gone ? "none" : values.size === theme.block ? "inline-block" : theme.wide || props.wide ? "flex" : "inline-flex", width: theme.wide || props.wide ? "100%" : "auto", gap: "{space-2}", padding: theme.pad[values.size!] ?? "0px", "background-color": fill, "border-radius": values.round === "yes" ? "{space-4}" : theme.radius, overflow: theme.clips ? "hidden" : "visible" };
  // Where the button is not a flex box, its label is an inline element in a line of text, which is no row and no column.
  const line = theme.line ? [el("::after", "", "", { content: '""', position: "absolute", height: "2px", ...theme.line })] : [];
  return el("button", "Button_button", "", { ...box, position: "relative" }, [el("span", "Button_label", String(props.children), { ...TEXT, ...(values.size === theme.block ? { display: "block", float: "left" } : { display: "block" }) }), ...line]);
};

const id = counter("node");
interface How {
  allowDelete?: boolean;
  /** Why the browser could not be used. */
  noBrowser?: string;
  /** Figma is not read at all. */
  offline?: boolean;
  collection?: string | null;
  /** The width the setup file declares for a component that fills (0050). */
  first?: string;
  /** How wide a button that fills is laid out in a box of a given width. Left out: as wide as the box. */
  box?: (given: string) => string;
  /** The side a conflict is settled for. */
  prefer?: "contract" | "code" | "figma";
}
/** The look as the reader hands it over: each mount's box at the width `at` gives it, and a button that fills as wide as its box. */
const shown = (w: World, how: How, at = w.contract): RawLook => {
  const [raw, cases] = [look(withNone(w.code, at), draw(w.theme)), withWidths(renderPlan(w.code, "disabled"), at)];
  [...raw.mounts, ...(raw.bare ?? [])].forEach((mount, i) => {
    const width = cases[i]!.width;
    if (width === undefined) return;
    mount.width = width;
    if (mount.root?.styles.width === "100%") Object.assign(mount.root.styles, { "box-sizing": "border-box", "inline-size": how.box?.(width) ?? tokens[width.slice(1, -1)]?.resolved ?? width });
  });
  return raw;
};

/**
 * One `sync --apply` as the CLI does it: decide, write every side, read again, at most twice; then the last agreed copy moves. A decision counts
 * as the CLI's does: only with the component rendered at the widths the contract it leaves gives its mounts (`atItsWidths`), and else it is
 * rendered again at those and decided again. The setup file's width is tried once.
 */
function sync(w: World, how: How = {}): Evaluation[] {
  let [drawn, unfit]: [string[], string | undefined] = [[], undefined];
  let raw = how.noBrowser ? null : shown(w, how);
  const decide = () => {
    for (let turn = 0; ; turn++) {
      const e = evaluate({
        contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: w.code, allowDelete: how.allowDelete,
        figma: how.offline ? null : w.figma, createFigma: !how.offline && !w.figma, unread: how.offline ? { figma: "Figma was not read" } : {},
        raw, noLook: how.noBrowser, file: w.file, drawn, ...(how.prefer ? { prefer: how.prefer } : {}), ...(how.first === undefined || unfit !== undefined ? {} : { first: how.first }),
        ...(how.collection === null ? {} : { collection: how.collection ?? "Tokens" }),
      });
      unfit ??= e.unfit;
      if (!raw || turn === 3 || atItsWidths(raw, renderPlan(withNone(w.code, e.contract), "disabled"), e.contract)) return e;
      raw = shown(w, how, e.contract);
    }
  };
  const rounds = [decide()];
  for (let round = 0; round < 2; round++) {
    const e = rounds.at(-1)!;
    expect(e.errors).toEqual([]);
    if (e.contract === w.contract && !e.ops.length && e.edits.every((edit) => edit.kind === "manual")) break;
    w.contract = e.contract;
    w.base = { ...w.base, relayed: { ...w.base.relayed, ...e.relays } };
    for (const edit of e.edits) {
      const found = w.code.props.find((p) => edit.kind !== "manual" && p.name === edit.prop);
      if (edit.kind === "addOption") found!.options!.push(edit.option);
    }
    if (e.ops.length) [w.figma, drawn] = [simulate(w.figma, e.ops, id, w.file), e.drawn];
    if (e.edits.some((edit) => edit.kind !== "manual") && !how.noBrowser) raw = shown(w, how);
    rounds.push(decide());
  }
  w.base = rounds.at(-1)!.base;
  return rounds;
}
const synced = (): World => {
  const w = world();
  sync(w);
  return w;
};

const settled = (e: Evaluation) => e.decisions.every((d) => d.action === "none") && !e.ops.length && !e.edits.length;
const differing = (e: Evaluation) => e.decisions.filter((d) => d.result === "differs").map((d) => d.address);
const conflicts = (e: Evaluation) => e.decisions.filter((d) => d.action === "conflict").map((d) => d.address);
const variant = (w: World, size: string, state: string) => w.figma!.variants.find((v) => v.values.Size === size && v.values.State === state)!;
const lookOps = (e: Evaluation) => e.ops.filter((op): op is LookOp => op.op === "look");
/** What a designer does to one variant's own frame in Figma. */
const designer = (w: World, size: string, state: string, set: Record<string, RawValue>) => {
  const op: LookOp = { op: "look", tokens: {}, variants: [{ nodeId: variant(w, size, state).nodeId, layers: [{ path: [], set }] }] };
  w.figma = simulate(w.figma, [op], id, w.file);
};
/** A hand edit of the contract file. */
const edited = (w: World, change: (contract: Contract) => void) => {
  const next: Contract = JSON.parse(JSON.stringify(w.contract));
  change(next);
  expect(validateContract(next)).toEqual([]);
  w.contract = next;
};
const PADS = ["padding-top", "padding-right", "padding-bottom", "padding-left"];
const pads = (value: string) => Object.fromEntries(PADS.map((field) => [field, value]));
/** The four corner radii in the contract, and in a Figma layer. */
const radii = (value: string) => Object.fromEntries(RADII.map((field) => [field, value]));
const corners = (n: number) => ({ topLeftRadius: n, topRightRadius: n, bottomRightRadius: n, bottomLeftRadius: n });

describe("the look, from code through the contract into Figma", () => {
  it("reads the look from code, writes it into the contract as parts and rules, and draws it in Figma", () => {
    const w = world();
    const [first, second, last] = sync(w);
    expect(first.ops.map((op) => op.op)).toEqual(["create"]);
    expect(first.draws).toBe(true);
    expect(w.contract.states).toEqual(["hover", "disabled"]);
    expect(w.contract.anatomy).toMatchObject({
      root: {
        styles: { "flex-direction": "row", "justify-content": "flex-start", "align-items": "flex-start", gap: "{space-2}", ...pads("{space-2}"), "background-color": "{color-primary}", ...Object.fromEntries(WIDTHS.map((field) => [field, "0px"])), "border-color": "transparent", ...radii("{radius-md}"), opacity: "1" },
        parts: { children: { text: { prop: "children" }, styles: { opacity: "1", color: "{color-on-primary}", "font-family": "{font-body}", "font-size": "{font-size-sm}", "font-weight": "{font-weight-medium}", "line-height": "{line-height-normal}" }, bindings: { code: { selector: "span" } } } },
      },
    });
    expect(w.contract.when).toEqual([
      { if: { size: "sm" }, set: { root: pads("{space-1}") } },
      { if: { state: "hover" }, set: { root: { "background-color": "{color-primary-hover}" } } },
      { if: { state: "disabled" }, set: { root: { "background-color": "{color-disabled}" } } },
    ]);

    expect(lookOps(second!)[0]!.variants).toHaveLength(6);
    expect(second!.variables.map((v) => v.id).sort()).toEqual([
      "color-disabled", "color-on-primary", "color-primary", "color-primary-hover", "font-body", "font-size-sm", "font-weight-medium", "line-height-normal", "radius-md", "space-1", "space-2",
    ]);
    expect(w.file.variables.find((v) => v.name === "space-2")).toMatchObject({ syntax: "var(--space-2)", type: "FLOAT" });
    expect(variant(w, "Sm", "Hover").layer!.children[0]).toMatchObject({ name: "children", type: "text", textProperty: "Children" });
    expect(variant(w, "Sm", "Hover").pending).toBeUndefined();

    expect(settled(last!)).toBe(true);
    expect(last!.decisions.filter((d) => d.address.startsWith("look/")).every((d) => d.result === "match")).toBe(true);
    expect(last!.decisions.filter((d) => d.address.startsWith("look/"))).toHaveLength(6 * (BOX_FIELDS.length + TEXT_FIELDS.length));
    expect(w.base.look).toEqual({ code: rulesOf(w.contract), figma: rulesOf(w.contract) });
    expect(sync(w)).toHaveLength(1);
  });

  it("says of a state the contract lists that code shows nothing of its own for it", () => {
    const w = world();
    w.contract.states = ["active", "focus-visible"];
    const [first] = sync(w);
    const cant = (state: string) => first!.decisions.find((d) => d.address === `states/${state}`)?.cant.code;
    // A press looks like hover here, and focus changes nothing the look carries.
    expect(cant("active")).toBe("nothing the look carries changes under active in code");
    expect(cant("focus-visible")).toBe("nothing the look carries changes under focus-visible in code");
    // Nobody took them out, so they stay; the state code does show is added.
    expect(w.contract.states).toEqual(["hover", "active", "focus-visible", "disabled"]);
  });

  it("carries a change in code to the contract and Figma", () => {
    const w = synced();
    w.theme.pad.md = "{space-4}";
    const [first, last] = sync(w);
    expect(w.contract.anatomy!.root.styles).toMatchObject(pads("{space-4}"));
    expect(lookOps(first!)[0]!.variants.map((v) => v.nodeId)).toEqual(["Default", "Hover", "Disabled"].map((state) => variant(w, "Md", state).nodeId));
    expect(first!.variables).toEqual([{ id: "space-4", value: "16px" }]);
    expect(variant(w, "Md", "Hover").layer!.bound.paddingLeft).toBe(w.file.variables.find((v) => v.name === "space-4")!.id);
    expect(settled(last!)).toBe(true);
  });

  it("carries a designer's change to the contract, and leaves code a line to do by hand until it follows", () => {
    const w = synced();
    designer(w, "Md", "Hover", { fill: { r: 0, g: 0, b: 0, a: 1 } });
    const [first, last] = sync(w);
    expect(w.contract.when!.at(-1)).toEqual({ if: { size: "md", state: "hover" }, set: { root: { "background-color": "#000000" } } });
    expect(first!.ops).toEqual([]);
    const line = { kind: "manual", text: "change background-color of root from {color-primary-hover} to #000000 (size=md, state=hover)" };
    expect(last!.edits).toEqual([line]);
    expect(differing(last!)).toEqual(["look/size=md/hover/root/background-color"]);
    expect(w.base.look!.figma).toEqual(rulesOf(w.contract));

    // Saying it again changes nothing: code is behind, it has not changed its mind.
    const before = w.contract;
    const [again, more] = sync(w);
    expect([again!.edits, again!.contract === before, more]).toEqual([[line], true, undefined]);

    w.theme.hoverMd = "rgb(0, 0, 0)";
    const [followed] = sync(w);
    expect(settled(followed!)).toBe(true);
    expect(w.base.look).toEqual({ code: rulesOf(w.contract), figma: rulesOf(w.contract) });
  });

  it("carries a hand edit of the contract to Figma, twice in a row, without calling it a conflict", () => {
    const w = synced();
    edited(w, (c) => void Object.assign(c.anatomy!.root.styles!, radii("4px")));
    const [first] = sync(w);
    expect(lookOps(first!)[0]!.variants).toHaveLength(6);
    expect(first!.edits).toEqual([{ kind: "manual", text: "change border-radius of root from {radius-md} to 4px (every combination)" }]);
    expect(variant(w, "Sm", "Disabled").layer).toMatchObject({ values: corners(4), bound: expect.not.objectContaining({ topLeftRadius: expect.anything() }) });

    edited(w, (c) => void Object.assign(c.anatomy!.root.styles!, radii("2px")));
    const [second, last] = sync(w);
    expect(conflicts(second!)).toEqual([]);
    expect(variant(w, "Md", "Default").layer!.values.topLeftRadius).toBe(2);
    expect(last!.edits).toEqual([{ kind: "manual", text: "change border-radius of root from {radius-md} to 2px (every combination)" }]);
  });

  it("calls it a conflict when the contract and Figma change the same value, and still writes the rest", () => {
    const w = synced();
    edited(w, (c) => void Object.assign(c.anatomy!.root.styles!, radii("4px")));
    designer(w, "Md", "Default", corners(2));
    const rounds = sync(w);
    const at = "look/size=md/default/root/border-top-left-radius";
    const four = RADII.map((field) => `look/size=md/default/root/${field}`);
    expect(conflicts(rounds[0]!)).toEqual(four);
    expect(rounds[0]!.decisions.find((d) => d.address === at)).toMatchObject({ from: ["contract", "figma"], base: "{radius-md}", values: { contract: "4px", figma: "2px" } });
    expect(lookOps(rounds[0]!)[0]!.variants).toHaveLength(5);
    expect([variant(w, "Md", "Default").layer!.values.topLeftRadius, variant(w, "Md", "Hover").layer!.values.topLeftRadius]).toEqual([2, 4]);
    expect(conflicts(rounds.at(-1)!)).toEqual(four);
    expect(rounds.at(-1)!.edits).toEqual([{ kind: "manual", text: "change border-radius of root from {radius-md} to 4px (5 of 6 combinations)" }]);
  });

  it("draws an option that came from the contract, and does not take code's look for it as a change", () => {
    const w = synced();
    edited(w, (c) => void (c.props[0]!.type as { enum: string[] }).enum.push("lg"));
    const rules = rulesOf(w.contract);
    const rounds = sync(w);
    expect(rounds[0]!.edits).toEqual([{ kind: "addOption", prop: "size", option: "lg" }]);
    expect(rounds[0]!.ops).toEqual([{ op: "addOption", property: "Size", option: "Lg", cloneFrom: "Md" }]);
    expect(rounds[0]!.draws).toBe(true);
    expect(lookOps(rounds[1]!)[0]!.variants.map((v) => v.nodeId)).toEqual(["Default", "Hover", "Disabled"].map((state) => variant(w, "Lg", state).nodeId));
    const last = rounds.at(-1)!;
    // Code has the option now but no padding for it. That is code being behind, not code's own word.
    expect(rulesOf(w.contract)).toEqual(rules);
    expect(conflicts(last)).toEqual([]);
    expect(last.edits).toEqual(PADS.map((field) => ({ kind: "manual", text: `change ${field} of root from 0px to {space-2} (size=lg)` })));
    expect(variant(w, "Lg", "Hover").layer!.bound.paddingTop).toBe(variant(w, "Md", "Hover").layer!.bound.paddingTop);

    const [again, more] = sync(w);
    expect([again!.edits, rulesOf(again!.contract), conflicts(again!), more]).toEqual([last.edits, rules, [], undefined]);
  });

  it("takes an option that code adds together with its look", () => {
    const w = synced();
    w.code.props[0]!.options!.push("lg");
    w.theme.pad.lg = "{space-4}";
    const rounds = sync(w);
    expect(w.contract.when!.at(-1)).toEqual({ if: { size: "lg" }, set: { root: pads("{space-4}") } });
    expect(rounds.map((e) => e.ops.map((op) => op.op))).toEqual([["addOption"], ["look"], []]);
    expect(lookOps(rounds[1]!)[0]!.variants).toHaveLength(3);
    expect(settled(rounds.at(-1)!)).toBe(true);
  });

  it("writes a rule that says \"nothing here\" where code has no value to read, and the contract stays valid", () => {
    const w = world();
    // At sm the button is not a flex box, and its label is a block that floats: it has no direction there. (Alone in the line off the baseline it is a row, 0130.)
    w.theme.block = "sm";
    sync(w);
    expect(w.contract.anatomy!.root.styles).toMatchObject({ gap: "{space-2}", "flex-direction": "row" });
    expect(rulesOf(w.contract).when).toContainEqual({ if: { size: "sm" }, set: { children: { width: "fill" }, root: { gap: "0px", "padding-top": "{space-1}", "padding-right": "{space-1}", "padding-bottom": "{space-1}", "padding-left": "{space-1}", "flex-direction": null, "justify-content": null, "align-items": null } } });
    expect(validateContract(w.contract)).toEqual([]);
    expect(variant(w, "Md", "Default").layer!.values).toMatchObject({ direction: "row", gap: 8 });
    // Figma has no auto layout at sm, so it cannot say what its gap and paddings are. That is not a difference, and nothing is left to write.
    const again = sync(w).at(-1)!;
    expect([again.ops, differing(again), conflicts(again)]).toEqual([[], [], []]);
    expect(again.decisions.find((d) => d.address === "look/size=sm/default/root/padding-top")).toMatchObject({ result: "cant", cant: { figma: "it has no auto layout" } });
  });

  it("tells four corners that change the same way as one border-radius, and one corner by its own name", () => {
    const w = synced();
    edited(w, (c) => void (c.anatomy!.root.styles!["border-top-left-radius"] = "0px"));
    expect(sync(w)[0]!.edits).toEqual([{ kind: "manual", text: "change border-top-left-radius of root from {radius-md} to 0px (every combination)" }]);
    expect(variant(w, "Md", "Hover").layer!.values).toMatchObject({ topLeftRadius: 0, topRightRadius: 8 });
  });

  it("leaves a variant hugging where the root fills, and takes whatever size Figma has for it as agreement", () => {
    const w = world();
    w.theme.wide = true;
    sync(w);
    expect(w.contract.anatomy!.root).toMatchObject({ styles: { width: "fill", height: "hug" }, parts: { children: { styles: { width: "hug", height: "hug" } } } });
    // A variant has nothing around it to fill. Its label is a text as wide as its words, so it is as high as they are (0070).
    expect([variant(w, "Md", "Default").layer!.values.width, variant(w, "Md", "Default").layer!.children[0]!.values.height]).toEqual(["hug", "hug"]);
    designer(w, "Md", "Default", { width: 400 });
    const [only, more] = sync(w);
    expect([settled(only!), more]).toEqual([true, undefined]);
    // Once code hugs, Figma's fixed width is a difference again, and sync takes it away.
    w.theme.wide = false;
    sync(w);
    expect([w.contract.anatomy!.root.styles!.width, variant(w, "Md", "Default").layer!.values.width]).toEqual(["hug", "hug"]);
  });

  it("draws a true/false prop that changes the look as a variant, proposed once with the parts", () => {
    const w = world();
    w.code.props.push(prop("wide", "boolean", { default: false }));
    const rounds = sync(w);
    expect(w.contract.props.find((p) => p.name === "wide")).toMatchObject({ type: "boolean", default: false, bindings: { figma: { kind: "VARIANT", property: "Wide" } } });
    // Figma has it as a variant with two options, and a variant for every size and state with it on and off.
    expect(w.figma!.properties.find((p) => p.name === "Wide")).toMatchObject({ kind: "VARIANT", default: "False", options: ["False", "True"] });
    expect(w.figma!.variants).toHaveLength(2 * 3 * 2);
    // What it changes is a rule like any other. One thing is left to name: no width is declared for the form that fills (0050).
    expect(w.contract.when).toContainEqual({ if: { wide: "true" }, set: { root: { width: "fill" } } });
    expect([settled(rounds.at(-1)!), rounds.at(-1)!.notCarried.code]).toEqual([true, ["root: it is as wide as what holds it, and no width is declared for it (shown-width), so code shows it as wide as the page, and Figma as wide as what is in it or as a designer made it"]]);
    expect(sync(w)).toHaveLength(1);
  });

  it("places an element that is out of the flow in Figma, and carries a move from either side", () => {
    const w = world();
    w.theme.line = { left: "{space-1}", right: "{space-1}", bottom: "0px" };
    const rounds = sync(w);
    expect(w.contract.anatomy!.root.parts!.after).toMatchObject({ bindings: { code: { selector: "::after" } }, styles: { top: "auto", right: "{space-1}", bottom: "0px", left: "{space-1}", width: "fill", height: "2px" } });
    // Figma has it held to both sides and to the bottom. The variable is noted for each side it gives.
    const line = (size = "Md") => variant(w, size, "Default").layer!.children[1]!;
    expect(line()).toMatchObject({ values: { top: "auto", right: 4, bottom: 0, left: 4, width: "fill", height: 2 }, bound: { left: "var:space-1", right: "var:space-1" } });
    expect([settled(rounds.at(-1)!), rounds.at(-1)!.notCarried.code]).toEqual([true, []]);
    // Code moves it to the top left corner, as wide as it is told.
    w.theme.line = { top: "-1px", left: "{space-1}", width: "{space-4}" };
    const moved = sync(w);
    expect(line()).toMatchObject({ values: { top: -1, right: "auto", bottom: "auto", left: 4, width: 16 }, bound: { left: "var:space-1", width: "var:space-4" } });
    expect(settled(moved.at(-1)!)).toBe(true);
    // A designer drags it in one variant. The contract takes that, and code gets a line.
    const op: LookOp = { op: "look", tokens: {}, variants: [{ nodeId: variant(w, "Sm", "Default").nodeId, layers: [{ path: ["after"], set: { top: 3 } }] }] };
    w.figma = simulate(w.figma, [op], id, w.file);
    const dragged = sync(w);
    expect(w.contract.when!.at(-1)).toEqual({ if: { size: "sm", state: "default" }, set: { after: { top: "3px" } } });
    expect(dragged.at(-1)!.edits).toEqual([{ kind: "manual", text: "change top of after from -1px to 3px (size=sm, state=default)" }]);
  });

  it("takes the order of layers from a designer who moves one, and tells code", () => {
    const w = world();
    w.theme.line = { left: "0px", right: "0px", bottom: "0px" };
    sync(w);
    expect(w.contract.anatomy!.root.styles!["z-order"]).toBe("auto");
    const names = variant(w, "Md", "Default").layer!.children.map((child) => child.name);
    const turned = [...names].reverse();
    const op: LookOp = { op: "look", tokens: {}, variants: [{ nodeId: variant(w, "Md", "Default").nodeId, layers: [{ path: [], order: turned }] }] };
    w.figma = simulate(w.figma, [op], id, w.file);
    const rounds = sync(w);
    expect(w.contract.when!.at(-1)).toEqual({ if: { size: "md", state: "default" }, set: { root: { "z-order": turned.join(" ") } } });
    expect(rounds.at(-1)!.edits).toEqual([{ kind: "manual", text: `change z-order of root from auto to ${turned.join(" ")} (size=md, state=default)` }]);
    // A hand edit of the contract puts it back, in Figma too.
    edited(w, (contract) => void contract.when!.pop());
    sync(w);
    expect(variant(w, "Md", "Default").layer!.children.map((child) => child.name)).toEqual(names);
  });

  it("follows a layer a designer renamed, also once its part has another name in the contract", () => {
    const w = synced();
    for (const one of w.figma!.variants) one.layer!.children[0]!.name = "Label";
    const [first, more] = sync(w);
    expect([first!.ops, first!.notCarried.figma, differing(first!), more]).toEqual([[], [], [], undefined]);

    // The part gets a better name in the contract, and says which layer is its own. No second layer is drawn.
    edited(w, (c) => {
      const { children, ...rest } = c.anatomy!.root.parts!;
      c.anatomy!.root.parts = { ...rest, label: { ...children!, bindings: { ...children!.bindings, figma: { layer: "children" } } } };
    });
    const [renamed] = sync(w);
    expect([renamed!.ops, renamed!.notCarried.figma, differing(renamed!)]).toEqual([[], [], []]);
    edited(w, (c) => void (c.anatomy!.root.parts!.label!.styles!["font-size"] = "20px"));
    sync(w);
    expect(variant(w, "Md", "Default").layer!.children.map((child) => [child.name, child.values.fontSize])).toEqual([["Label", 20]]);
  });

  it("drops the rules of an option that is removed, so the contract stays valid", () => {
    const w = synced();
    w.code.props[0]!.options = ["md"];
    const rounds = sync(w, { allowDelete: true });
    expect(w.contract.when!.map((rule) => rule.if)).toEqual([{ state: "hover" }, { state: "disabled" }]);
    expect(validateContract(w.contract)).toEqual([]);
    expect(settled(rounds.at(-1)!)).toBe(true);
  });
});

describe("a contract written short, read beside its last agreed copy", () => {
  /** The contract as the CLI loads it: its file read again, and what its parts' styles leave out read beside the last agreed copy. */
  const load = (w: World): Contract => rested(parseContract(formatContract(w.contract)), [w.base.look?.code, w.base.look?.figma]);
  const decide = (w: World, contract: Contract, offline = false) =>
    evaluate({
      contract, base: w.base, naming, disabledProp: "disabled", code: w.code, figma: offline ? null : w.figma, unread: offline ? { figma: "Figma was not read" } : {},
      raw: look(w.code, draw(w.theme)), file: w.file, collection: "Tokens",
    });
  /** The decisions about one field, without the combination: what was decided, from whom, and what each side had. */
  const about = (e: Evaluation, field: string) => e.decisions.filter((d) => d.address.endsWith(`/root/${field}`)).map((d) => [d.action, d.from.join("+"), d.winner, d.values]);
  /**
   * A synced world as it was before a field joined the vocabulary: the contract, and what each side last agreed to, say nothing of it anywhere.
   * The contract is the long form the tool wrote then, in memory, so deciding with it is what the tool did before contracts were written short.
   */
  const before = (field: string): World => {
    const w = synced();
    const strip = (sets: Rules["styles"]) => Object.fromEntries(Object.entries(sets).map(([part, fields]) => [part, Object.fromEntries(Object.entries(fields).filter(([name]) => name !== field))]));
    const old = (rules: Rules): Rules => ({ styles: strip(rules.styles), when: rules.when.map((rule) => ({ ...rule, set: strip(rule.set) })) });
    edited(w, (contract) => {
      delete contract.anatomy!.root.styles![field];
      for (const part of Object.values(contract.anatomy!.root.parts ?? {})) delete part.styles?.[field];
      for (const rule of contract.when ?? []) rule.set = strip(rule.set);
    });
    w.base = { ...w.base, look: { code: old(w.base.look!.code), figma: old(w.base.look!.figma) } };
    return w;
  };

  it("says the same as the long form once the sides have agreed: nothing differs and nothing is written", () => {
    const w = synced();
    const loaded = load(w);
    // The file leaves out what is at rest, and every bit of it is read back.
    expect(JSON.parse(formatContract(w.contract)).anatomy.root.styles.opacity).toBeUndefined();
    expect(rulesOf(loaded)).toEqual(rulesOf(w.contract));
    const e = decide(w, loaded);
    expect([settled(e), e.contract === loaded, e.base]).toEqual([true, true, w.base]);
  });

  it("does not claim the resting value for a field that joined after the contract was written: it comes out as it did before", () => {
    // Every case gives the tool the very contract it had before: the field is not filled in, while every field the last agreed copy holds is.
    const unfilled = (w: World) => {
      const loaded = load(w);
      expect([loaded.anatomy!.root.styles!.overflow, loaded.anatomy!.root.styles!.opacity]).toEqual([undefined, "1"]);
      expect(rulesOf(loaded)).toEqual(rulesOf(w.contract));
      return loaded;
    };
    // Code has something other than rest, and Figma is not read: the contract takes it from code.
    const coded = before("overflow");
    coded.theme.clips = true;
    expect(about(decide(coded, unfilled(coded), true), "overflow")).toEqual(about(decide(coded, coded.contract, true), "overflow"));
    expect(new Set(about(decide(coded, unfilled(coded), true), "overflow").map((one) => one.slice(0, 3).join())).size).toBe(1);
    expect(about(decide(coded, unfilled(coded), true), "overflow")[0]!.slice(0, 3)).toEqual(["write", "code", "hidden"]);
    // Both sides have it: the contract takes it.
    for (const size of ["Sm", "Md"]) for (const state of ["Default", "Hover", "Disabled"]) designer(coded, size, state, { clip: "hidden" });
    expect(about(decide(coded, unfilled(coded)), "overflow")).toEqual(about(decide(coded, coded.contract), "overflow"));
    expect(about(decide(coded, unfilled(coded)), "overflow")[0]!.slice(0, 3)).toEqual(["write", "code+figma", "hidden"]);
    // A set in Figma has something other than rest, and code is at rest. Two sides fill a value the contract never had, each with its own:
    // that is a conflict now, as it was before. Silence that meant "at rest" would have made it "changed in Figma", with no word that nobody agreed.
    const drawn = before("overflow");
    for (const size of ["Sm", "Md"]) for (const state of ["Default", "Hover", "Disabled"]) designer(drawn, size, state, { clip: "hidden" });
    expect(about(decide(drawn, unfilled(drawn)), "overflow")).toEqual(about(decide(drawn, drawn.contract), "overflow"));
    expect(about(decide(drawn, unfilled(drawn)), "overflow")[0]).toEqual(["conflict", "code+figma", undefined, { code: "visible", figma: "hidden" }]);
    // Both at rest: the contract takes the resting value, its file does not change, and from then on the last agreed copy holds the field.
    const still = before("overflow");
    const text = formatContract(still.contract);
    still.contract = unfilled(still);
    // Nothing is said to differ meanwhile (0184): a newer version of the tool puts no component out of step. Nor where Figma is not read.
    expect([decide(still, still.contract), decide(still, still.contract, true)].map((e) => [...new Set(about(e, "overflow").map((one) => one[0]))].join())).toEqual(["none", "none"]);
    sync(still);
    expect([formatContract(still.contract), still.base.look!.code.styles.root!.overflow, still.base.look!.figma.styles.root!.overflow]).toEqual([text, "visible", "visible"]);
    expect([load(still).anatomy!.root.styles!.overflow, settled(decide(still, load(still)))]).toEqual(["visible", true]);
  });

  it("takes a line that a person takes out of a part's styles for \"nothing there\", where the sides had agreed on it", () => {
    const w = synced();
    const file = JSON.parse(formatContract(w.contract));
    delete file.anatomy.root.styles.gap;
    const loaded = rested(parseContract(JSON.stringify(file)), [w.base.look?.code, w.base.look?.figma]);
    expect(loaded.anatomy!.root.styles!.gap).toBe("0px");
    const said = about(decide(w, loaded), "gap");
    expect(said[0]).toEqual(["write", "contract", "0px", { contract: "0px", code: "{space-2}", figma: "{space-2}" }]);
    // With no last agreed copy the same file says nothing of the gap, and the sides fill it, as before.
    const fresh = rested(parseContract(JSON.stringify(file)), []);
    expect(fresh.anatomy!.root.styles!.gap).toBeUndefined();
    expect(about(decide({ ...w, base: emptyBase("ui.button") }, fresh), "gap")[0]!.slice(0, 3)).toEqual(["write", "code+figma", "{space-2}"]);
  });
});

describe("the look when a side cannot be read or cannot follow", () => {
  it("keeps what code last agreed to while there is no browser, so code comes back as behind", () => {
    const w = synced();
    designer(w, "Md", "Hover", { fill: { r: 0, g: 0, b: 0, a: 1 } });
    const why = "no Chrome, Chromium or Edge was found";
    const [first, last] = sync(w, { noBrowser: why });
    expect(first!.decisions.find((d) => d.address === "states/hover")!.cant.code).toBe(why);
    // Every value of the look but the width it is shown at, which code is no side of (0050).
    expect(first!.decisions.filter((d) => d.address.startsWith("look/") && lookParts(d.address)!.field !== "shown-width").every((d) => d.cant.code === why)).toBe(true);
    expect(w.contract.when!.at(-1)!.set).toEqual({ root: { "background-color": "#000000" } });
    expect([last!.edits, differing(last!)]).toEqual([[], []]);

    const [back] = sync(w);
    expect(back!.contract).toBe(w.contract);
    expect(back!.edits).toEqual([{ kind: "manual", text: "change background-color of root from {color-primary-hover} to #000000 (size=md, state=hover)" }]);
  });

  it("reads code's first look for an option a designer added while there was no browser as code being behind", () => {
    const w = synced();
    // A designer copies the md variants into a new size and gives them sharper corners. The copies are theirs: drawn.
    w.figma = simulate(w.figma, [{ op: "addOption", property: "Size", option: "Lg", cloneFrom: "Md" }], id, w.file);
    for (const state of ["Default", "Hover", "Disabled"]) designer(w, "Lg", state, corners(2));
    sync(w, { noBrowser: "no Chrome, Chromium or Edge was found" });
    const rules = rulesOf(w.contract);
    expect(rules.when.at(-1)).toEqual({ if: { size: "lg" }, set: { root: radii("2px") } });
    expect(w.code.props[0]!.options).toEqual(["sm", "md", "lg"]);
    expect(w.base.look!.unseen).toEqual(["props/size/options/lg"]);

    // The browser is back. Code has the option and no styles for it: it is behind, it did not change its mind.
    const [back, more] = sync(w);
    expect([rulesOf(w.contract), conflicts(back!), back!.ops, more]).toEqual([rules, [], [], undefined]);
    expect(back!.edits.map((edit) => edit.kind === "manual" && edit.text)).toEqual([
      ...PADS.map((field) => `change ${field} of root from 0px to {space-2} (size=lg)`),
      "change border-radius of root from {radius-md} to 2px (size=lg)",
    ]);
    expect(variant(w, "Lg", "Hover").layer).toMatchObject({ values: corners(2), bound: { paddingTop: variant(w, "Md", "Hover").layer!.bound.paddingTop } });
    expect(w.base.look!.unseen).toBeUndefined();
  });

  it("writes the look into the contract with Figma not read, and agrees with nothing on Figma's behalf", () => {
    const w = world();
    const rounds = sync(w, { offline: true });
    expect(rounds).toHaveLength(2);
    expect(w.contract.anatomy!.root.parts!.children!.text).toEqual({ prop: "children" });
    expect(w.base.look).toEqual({ code: rulesOf(w.contract), figma: { styles: {}, when: [] } });
    expect(rounds[1]!.decisions.find((d) => d.address === "look/size=md/default/root/gap")).toMatchObject({ result: "cant", cant: { figma: "Figma was not read" } });
  });

  it("says what Figma could not take, and reads that as Figma being behind, never as a conflict", () => {
    const w = world();
    const rounds = sync(w, { collection: null });
    expect(rounds[1]!.problems).toEqual(["no variable collection is declared (figma.collection), so new tokens are written as plain values"]);
    expect(rounds[1]!.variables).toEqual([]);
    expect(w.file.variables).toEqual([]);
    expect(variant(w, "Md", "Default").layer!.values.fill).toEqual({ r: 37, g: 99, b: 235, a: 1 });
    const last = rounds.at(-1)!;
    expect(conflicts(last)).toEqual([]);
    const fill = last.decisions.find((d) => d.address === "look/size=md/default/root/background-color")!;
    expect(fill).toMatchObject({ action: "write", from: ["contract"], to: ["figma"], values: { contract: "{color-primary}", figma: "#2563eb" } });
    // The next run says the same thing again; nothing flips.
    const [again] = sync(w, { collection: null });
    expect(conflicts(again!)).toEqual([]);
    expect(again!.contract).toBe(w.contract);
    // With a collection declared, the same run binds the values and everything agrees.
    expect(settled(sync(w).at(-1)!)).toBe(true);
  });

  it("says that an enum prop named \"state\" takes no part in the look", () => {
    const w = world();
    w.code = component("Button", [prop("state", "enum", { options: ["idle", "busy"], default: "idle" }), prop("children", "text", { optional: false })]);
    // With Figma's own label it would clash with the state property, and that is an error before the look is reached.
    w.contract.props = [{ name: "state", type: { enum: ["idle", "busy"] }, default: "idle", bindings: { figma: { kind: "VARIANT", property: "Mode" }, code: { prop: "state" } } }];
    const line = 'state: takes no part in the look, because rules use "state" for the state';
    const rounds = sync(w, { offline: true });
    expect(rounds.at(-1)!.contract.props.map((p) => p.name)).toEqual(["state", "children"]);
    expect(rounds.at(-1)!.notCarried.code.filter((l) => l.startsWith("state:"))).toEqual([line]);
    // A prop of another name is part of the look, so nothing is said about it.
    expect(sync(world(), { offline: true }).at(-1)!.notCarried.code.filter((l) => l.includes("takes no part"))).toEqual([]);
  });

  it("keeps saying what Figma could not take when there is nothing left to write", () => {
    const w = world();
    w.file.fonts = {};
    const line = '"Inter" is not a font this Figma file can use. Name the family Figma draws in its place in the setup file (figma.fonts)';
    const rounds = sync(w);
    expect(rounds[1]!.problems).toEqual([line]);
    expect([rounds.at(-1)!.ops, rounds.at(-1)!.problems]).toEqual([[], [line]]);
    const [again, more] = sync(w);
    expect([again!.ops, again!.problems, conflicts(again!), more]).toEqual([[], [line], [], undefined]);
  });
});

describe("Copy and Paste: the plugin by itself, with no code and no setup file", () => {
  /** Paste as the plugin's window does it: core says what to do, the stand-in does it, until nothing is left or four writes are done. Hands back the set, and what the window says. */
  const paste = (value: unknown, file: FigmaFile, set: FigmaSet | null = null) => {
    let [sent, drawn, problems, before, seen]: [number, string[], string[], string[] | undefined, Seen | undefined] = [0, [], [], undefined, undefined];
    const fresh = !set;
    for (let round = 0; ; round++) {
      const step = pasteRound(value, set, file, tokens, drawn);
      if ("refused" in step) return { set, sent, refused: step.refused, lines: step.refused };
      [before, seen, problems] = [before ?? step.seen.agreed, step.seen, [...new Set([...problems, ...step.problems])]];
      if (!step.ops.length || round === 4) return { set, sent, problems, lines: pasteLines({ name: (value as Contract).name, page: "Page", fresh, problems, before, seen, stopped: step.ops.length > 0 }) };
      // Like the plugin, the names of a write are kept with the set, where core gives them.
      [set, sent, drawn] = [{ ...simulate(set, step.ops, id, file), ...(step.names ? { names: step.names } : {}) }, sent + 1, step.drawn];
    }
  };
  /**
   * Every field that has a resting value and that the contract does not speak of, on every part of every variant, as Figma has it: how many
   * there are, and those that are not at rest. Read against the contract with every resting value written out.
   */
  const unrested = (contract: Contract, set: FigmaSet, file: FigmaFile) => {
    const every: Rules = { styles: Object.fromEntries(partsOf(contract.anatomy).map(({ name, kind }) => [name, Object.fromEntries(fieldsOf(kind).map((field) => [field, ""]))])), when: [] };
    const said = (part: string, field: string) => rulesOf(contract).styles[part]?.[field] !== undefined;
    const e = evaluate({ contract: rested(contract, [every]), base: emptyBase(contract.id), naming, disabledProp: "disabled", code: null, figma: set, unread: { code: "none" }, file });
    const at = e.decisions.flatMap((d) => {
      const where = lookParts(d.address);
      return where && RESTING[where.field] !== undefined && !said(where.part, where.field) ? [[where, d] as const] : [];
    });
    // Code is not there to compare with, so what counts is what Figma was read to have.
    return { count: at.length, off: at.filter(([where, d]) => d.values.figma !== RESTING[where.field]).map(([where, d]) => [where.part, where.field, d.values.figma ?? d.cant.figma]) };
  };
  /** A set without the ids Figma gave it. */
  const drawing = (set: FigmaSet) => JSON.parse(JSON.stringify(set.variants.map((one) => [one.values, one.layer]), (key, value) => (key === "nodeId" ? undefined : value)));

  it("Copy: gives the contract of a set from the set alone, and the set reads as that contract", () => {
    const w = synced();
    const copied = contractOf(w.figma!, w.file, naming, { id: "button", fileKey: "FILE", disabledProp: "disabled" });
    expect([copied.errors, validateContract(copied.contract)]).toEqual([[], []]);
    expect([copied.contract.id, copied.contract.bindings]).toEqual(["button", { figma: { fileKey: "FILE", nodeId: w.figma!.nodeId } }]);
    // The same properties, states and rules as the contract the set was drawn from. No component in code is named.
    expect(copied.contract.props.map((p) => [p.name, p.type, p.default])).toEqual(w.contract.props.map((p) => [p.name, p.type, p.default]));
    expect([copied.contract.states, rulesOf(copied.contract)]).toEqual([w.contract.states, rulesOf(w.contract)]);
    // A second Copy gives the same bytes.
    expect(formatContract(contractOf(w.figma!, w.file, naming, { id: "button", fileKey: "FILE", disabledProp: "disabled" }).contract)).toBe(formatContract(copied.contract));
  });

  it("Copy: a border that takes no room in Figma is an outline inside the edge where nothing has a look yet, and a border beside a contract that has one (0191)", () => {
    const w = synced();
    for (const variant of w.figma!.variants) Object.assign(variant.layer!, { roomless: true }, { values: { ...variant.layer!.values, strokeTopWeight: 2, strokeRightWeight: 2, strokeBottomWeight: 2, strokeLeftWeight: 2, stroke: { r: 255, g: 0, b: 0, a: 1 }, shadow: "inset 0px 1px 0px -2px #000000" } });
    const copy = () => contractOf(w.figma!, w.file, naming, { id: "button", fileKey: "FILE", disabledProp: "disabled" }).contract;
    const root = copy().anatomy!.root.styles!;
    // As wide as it is, as far in as it is wide. The frame has no border then, and an inner shadow starts at its edge.
    expect([root["outline-width"], root["outline-offset"], root["outline-color"], root["border-top-width"], root["border-color"], root["box-shadow"]]).toEqual(["2px", "-2px", "#ff0000", "0px", "transparent", "inset 0px 1px 0px 0px #000000"]);
    // Read beside the contract that says so, it is that outline, and what is written to it goes to the frame's own border.
    const mine = copy();
    mine.anatomy!.root.styles!["outline-color"] = "#0000ff";
    const round = pasteRound(mine, w.figma!, w.file, tokens, [], []);
    const writes = ("ops" in round ? round.ops : []).flatMap((op) => (op.op === "look" ? op.variants.flatMap((variant) => variant.layers) : []));
    expect(writes.length).toBe(w.figma!.variants.length);
    for (const write of writes) expect(write).toMatchObject({ path: [], own: true, set: { outlineWidth: 2, outlineOffset: -2, outlineColor: { r: 0, g: 0, b: 255, a: 1 } } });
    // A contract with a border there means this border: it is compared as one, and where the box hugs the report says what is larger.
    const bordered = contractOf({ ...w.figma!, variants: w.figma!.variants.map((variant) => ({ ...variant, layer: { ...variant.layer!, roomless: undefined } as never })) }, w.file, naming, { id: "button", fileKey: "FILE", disabledProp: "disabled" }).contract;
    const same = pasteRound(bordered, w.figma!, w.file, tokens, [], []);
    expect("ops" in same ? [same.ops, same.seen.differs] : same).toEqual([[], 0]);
  });

  it("Paste: draws nothing, and lists the tokens, unless every token the contract names has a variable in the file", () => {
    const w = synced();
    const all = [...tokensOf(w.contract).keys()].sort();
    expect(all).toContain("color-primary-hover");
    const empty = paste(w.contract, { variables: [], fonts: w.file.fonts });
    expect([empty.set, empty.sent, empty.refused]).toEqual([null, 0, [`Nothing was drawn. ${all.length} tokens the contract names have no variable in this file: ${all.join(", ")}.`]]);
    const one = paste(w.contract, { ...w.file, variables: w.file.variables.filter((variable) => variable.name !== "radius-md") });
    expect([one.sent, one.refused]).toEqual([0, ["Nothing was drawn. A token the contract names has no variable in this file: radius-md."]]);
    // A contract names a picture by the hash of its bytes and does not carry it. One the file does not have cannot be drawn either.
    const hash = "afd37676bdf9163b8c6d5bc1e885489603941e37";
    const shown: Contract = JSON.parse(JSON.stringify(w.contract));
    // The way a contract from code writes it: with the path code has for the picture.
    shown.anatomy!.root.styles!["background-image"] = `url(src/Alert/pattern.png#${hash}) repeat`;
    const lost = "A picture the contract shows is not in this file, and a contract names a picture without carrying it";
    expect(paste(shown, w.file).refused).toEqual([`Nothing was drawn. ${lost}: ${hash}.`]);
    expect(paste(shown, { variables: [], fonts: {} }).refused).toEqual([`Nothing was drawn. ${all.length} tokens the contract names have no variable in this file: ${all.join(", ")}.`, `${lost}: ${hash}.`]);
    expect(pasteRound(shown, null, w.file, tokens, [], [hash])).toMatchObject({ ops: [{ op: "create" }] });
  });

  it("Paste: with every variable there, draws the set as sync draws it from code, and a second Paste has nothing to do", () => {
    const w = synced();
    const before = w.file.variables.length;
    // The contract alone: its tie to a set in another file is not this file's.
    const pasted = paste(w.contract, w.file);
    expect([pasted.refused, pasted.problems, w.file.variables.length]).toEqual([undefined, [], before]);
    expect(drawing(pasted.set!)).toEqual(drawing(w.figma!));
    // What the contract leaves out is at rest. A new variant starts as a gray placeholder with round corners, and none of that may stay.
    const square: Contract = JSON.parse(JSON.stringify(w.contract));
    for (const styles of [square.anatomy!.root.styles!, ...square.when!.map((rule) => rule.set.root ?? {})]) {
      for (const key of Object.keys(styles)) if (key.includes("radius") || key === "background-color") delete styles[key];
    }
    square.when = square.when!.filter((rule) => Object.values(rule.set).some((set) => Object.keys(set).length));
    expect([validateContract(square), JSON.stringify(square).includes("radius")]).toEqual([[], false]);
    const plain = paste(square, w.file).set!.variants[0]!.layer!.values;
    expect([plain.topLeftRadius, plain.bottomRightRadius, plain.fill]).toEqual([0, 0, null]);
    // The set the contract goes with is brought in line, not made again: here it is in line already.
    expect(paste(w.contract, w.file, pasted.set).sent).toBe(0);
    // A designer's change to it is put back by the next Paste.
    const moved = simulate(pasted.set, [{ op: "look", tokens: {}, variants: [{ nodeId: pasted.set!.variants[0]!.nodeId, layers: [{ path: [], set: { paddingTop: 40 } }] }] }], id, w.file);
    const again = paste(w.contract, w.file, moved);
    expect([again.sent, drawing(again.set!)]).toEqual([1, drawing(w.figma!)]);
  });

  it("Copy, then Paste in another file: the set is made there, one with no props is drawn too (0170), and one that says nothing of a look is not", () => {
    const w = synced();
    const copied = contractOf(w.figma!, w.file, naming, { id: "button", fileKey: "FILE", disabledProp: "disabled" }).contract;
    // The copied contract is tied to a set in the file it came from. In this file there is none, so one is made.
    const there = paste(copied, w.file);
    expect([there.refused, there.sent, drawing(there.set!)]).toEqual([undefined, 2, drawing(w.figma!)]);
    const rule: Contract = { contract: 1, id: "rule", name: "Rule", bindings: {}, props: [], states: [] };
    const drawn = paste({ ...rule, anatomy: { root: { styles: { "flex-direction": "row", "padding-top": "4px" } } } }, w.file);
    expect([drawn.refused, drawn.set!.type, drawn.set!.properties, drawn.set!.variants[0]!.layer!.values.paddingTop]).toEqual([undefined, "COMPONENT", [], 4]);
    const bare = paste(rule, w.file);
    expect([bare.set, bare.refused]).toEqual([null, ["Nothing was drawn. The contract has no props or states that Figma can show, and it says nothing of a look."]]);
  });

  it("Paste: a contract that says nothing but a direction is drawn with every other field at rest, on every part", () => {
    const w = synced();
    const row = { "flex-direction": "row" };
    const quiet: Contract = { contract: 1, id: "quiet", name: "Quiet", bindings: {}, props: [{ name: "size", type: { enum: ["sm", "md"] }, default: "md" }], states: [], anatomy: { root: { styles: row, parts: { box: { styles: row }, label: { text: "Hi" } } } } };
    const pasted = paste(quiet, w.file);
    expect([pasted.refused, pasted.problems]).toEqual([undefined, []]);
    // Two combinations, two boxes and a text: every field that has a resting value is read on each, and is at rest.
    // Paste writes each of them outright, so this holds whatever the placeholder a new variant starts as looks like.
    const resting = (fields: readonly string[]) => fields.filter((field) => RESTING[field] !== undefined).length;
    expect(unrested(quiet, pasted.set!, w.file)).toEqual({ count: 2 * (2 * resting(BOX_FIELDS) + resting(TEXT_FIELDS)), off: [] });
  });

  it("Paste and Copy: names cross as the set was last written under, and a set nothing was written to gets no new options", () => {
    // The button drawn by sync under a setup file with names of its own. The plugin keeps those names with the set.
    const own: Names = { naming: { labelCase: "same", stateProperty: "Status", stateDefault: "rest" }, disabledProp: "disabled" };
    const w = world();
    let drawn: string[] = [];
    for (let round = 0; round < 3; round++) {
      const e = evaluate({ contract: w.contract, base: w.base, naming: own.naming, disabledProp: own.disabledProp, code: w.code, figma: w.figma, createFigma: !w.figma, raw: look(w.code, draw(w.theme)), file: w.file, drawn, collection: "Tokens" });
      [w.contract, w.base] = [e.contract, { ...w.base, relayed: { ...w.base.relayed, ...e.relays } }];
      if (!e.ops.length) break;
      [w.figma, drawn] = [{ ...simulate(w.figma, e.ops, id, w.file), names: own }, e.drawn];
    }
    expect(w.figma!.properties.map((p) => [p.name, p.options])).toEqual([["size", ["sm", "md"]], ["Status", ["rest", "hover", "disabled"]], ["children", undefined]]);
    // The repo's contract pasted onto its own set: the names are known, so there is nothing to do.
    const known = paste(w.contract, w.file, w.figma);
    expect([known.refused, known.sent, known.set!.variants.length]).toEqual([undefined, 0, w.figma!.variants.length]);
    // Copy gives the contract under those names too: the same properties and states as the repo's.
    const copied = contractOf(w.figma!, w.file, own.naming, { id: "button", fileKey: "FILE", disabledProp: own.disabledProp }).contract;
    expect([copied.props.map((p) => [p.name, p.type]), copied.states]).toEqual([w.contract.props.map((p) => [p.name, p.type]), w.contract.states]);
    // The same set with no note: under the default names its options would read as other options. Nothing is drawn, and the set is as it was.
    const bare: FigmaSet = { ...w.figma!, names: undefined };
    const unknown = paste(w.contract, w.file, bare);
    expect([unknown.sent, unknown.set, unknown.refused![0]]).toEqual([0, bare, expect.stringContaining('No sync has written to "Button", so the names it was drawn under are not known here.')]);
    // Where the defaults fit, a set with no note has its look changed, and still gets no note: its names stay unknown.
    const plain = synced();
    const moved = simulate(plain.figma, [{ op: "look", tokens: {}, variants: [{ nodeId: plain.figma!.variants[0]!.nodeId, layers: [{ path: [], set: { paddingTop: 40 } }] }] }], id, plain.file);
    const mended = paste(plain.contract, plain.file, moved);
    expect([mended.sent, mended.set!.names, mended.set!.variants[0]!.layer!.values.paddingTop]).toEqual([1, undefined, 4]);
    // A set Paste makes is drawn under the defaults, and carries them from then on.
    expect(paste(plain.contract, plain.file).set!.names).toEqual(DEFAULT_NAMES);
  });

  it("Paste: after a designer's rename it adds nothing, because what it would add may be what was renamed", () => {
    const w = synced();
    const noted: FigmaSet = { ...w.figma!, names: DEFAULT_NAMES };
    const designer = (...ops: Op[]) => simulate(noted, ops, id, w.file);
    const refused = (set: FigmaSet) => {
      const tried = paste(w.contract, w.file, set);
      // Nothing is sent, and the set is as the designer left it.
      expect([tried.sent, tried.set]).toEqual([0, set]);
      return tried.refused![0]!.replace(/^Nothing was drawn\. "Button" has | They may be the same.*$/g, "");
    };
    // The names are known, and still the set's own contract would add a second property: seen in Figma, where 90 variants became 270.
    expect(refused(designer({ op: "renameProperty", from: "Size", to: "Scale", kind: "VARIANT" }))).toBe('the property "Scale" in Figma, which the contract does not know, and lacks the property "Size", which the contract has.');
    expect(refused(designer({ op: "renameOption", property: "Size", from: "Sm", to: "Small" }))).toBe('the option "Small" of "Size" in Figma, which the contract does not know, and lacks the option "Sm" of "Size", which the contract has.');
    // The state property and its options are known by their labels too, and so is a text property.
    expect(refused(designer({ op: "renameProperty", from: "State", to: "Mode", kind: "VARIANT" }))).toContain('the property "Mode" in Figma');
    expect(refused(designer({ op: "renameOption", property: "State", from: "Hover", to: "Over" }))).toContain('the option "Over" of "State" in Figma');
    expect(refused(designer({ op: "renameProperty", from: "Children", to: "Label", kind: "TEXT" }))).toContain('lacks the property "Children", which the contract has.');
    // With nothing renamed, one more option in the contract is one more option in Figma.
    const more: Contract = JSON.parse(JSON.stringify(w.contract));
    (more.props.find((prop) => prop.name === "size")!.type as { enum: string[] }).enum.push("xl");
    const grown = paste(more, w.file, noted);
    expect([grown.refused, grown.set!.properties.find((p) => p.name === "Size")!.options]).toEqual([undefined, ["Sm", "Md", "Xl"]]);
    // And what a designer added that the contract does not know stays, where the contract adds nothing: only the look is brought in line.
    const extra = designer({ op: "addOption", property: "Size", option: "Xxl", cloneFrom: "Md" });
    expect([paste(w.contract, w.file, extra).refused, paste(more, w.file, extra).refused?.[0]]).toEqual([undefined, expect.stringContaining('has the option "Xxl" of "Size" in Figma')]);
  });

  it("sync: a set made for a contract that names no code keeps nothing of the gray placeholder it starts as", () => {
    const w = world();
    const card: Contract = { contract: 1, id: "ui.card", name: "Card", bindings: {}, props: [{ name: "size", type: { enum: ["sm", "md"] }, default: "md" }], states: [], anatomy: { root: { styles: { "padding-top": "4px", "flex-direction": "column" }, parts: { box: { styles: { "flex-direction": "row" } }, label: { text: "Hi" } } } } };
    w.contract = card;
    let drawn: string[] = [];
    for (let round = 0; round < 4; round++) {
      const e = evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: null, figma: w.figma, createFigma: !w.figma, unread: { code: "the contract names no component in code" }, file: w.file, drawn });
      expect(e.errors).toEqual([]);
      if (e.contract === w.contract && !e.ops.length) break;
      [w.contract, w.base] = [e.contract, { ...w.base, relayed: { ...w.base.relayed, ...e.relays } }];
      if (e.ops.length) [w.figma, drawn] = [simulate(w.figma, e.ops, id, w.file), e.drawn];
    }
    // Before, the placeholder's fill and its round corners stayed, and came into the contract as values nobody chose.
    const values = w.figma!.variants[0]!.layer!.values;
    expect([values.fill, values.topLeftRadius, values.paddingTop]).toEqual([null, 0, 4]);
    expect(JSON.stringify(rulesOf(w.contract))).not.toMatch(/6px|#ebedf2/);
    // Sync writes only what the contract says. So here it is the placeholder that decides what the rest reads as: every field with a
    // resting value that the contract is silent on, on every part, reads at rest. (The stand-in's placeholder is as the plugin's is known to be.)
    const { count, off } = unrested(card, w.figma!, w.file);
    expect([count > 100, off]).toEqual([true, []]);
  });

  it("Paste: says why when what is pasted is not a contract, and names what Figma cannot follow without stopping", () => {
    expect(paste({ contract: 1, id: "x" }, { variables: [], fonts: {} }).refused![0]).toBe("This is not a contract the tool can draw:");
    const w = synced();
    const fontless = paste(w.contract, { ...w.file, fonts: {} });
    expect([fontless.refused, fontless.problems]).toEqual([undefined, ['"Inter" is not a font this Figma file can use. Name the family Figma draws in its place in the setup file (figma.fonts)']]);
  });

  it("the window: every sentence of Paste is made in core, what is not right first, and a set is said to match only where every value was read and agrees", () => {
    const where = '"Button" on the page "Page"';
    const fresh = `It is drawn under ${DEFAULTS}: the plugin has no setup file.`;
    const w = synced();
    // A new set: every value the contract has was drawn. The number is the contract's whole look, with what it leaves at rest.
    const made = paste(w.contract, w.file);
    const all = Number(/^Drew "Button" on the page "Page": (\d+) values were drawn, \1 values agree\.$/.exec(made.lines[0]!)?.[1]);
    expect([all > 100, made.lines.slice(1)]).toEqual([true, [fresh]]);
    expect(paste(w.contract, w.file, made.set).lines).toEqual([`${where} is as the contract says already: all ${all} values agree. Nothing was drawn.`]);
    const moved = simulate(made.set, [{ op: "look", tokens: {}, variants: [{ nodeId: made.set!.variants[0]!.nodeId, layers: [{ path: [], set: { paddingTop: 40 } }] }] }], id, w.file);
    expect(paste(w.contract, w.file, moved).lines).toEqual([`Drew ${where}: 1 value was drawn, ${all} values agree.`]);
    /** The closing sentence of a set that is not as the contract says: how many could not be compared, still differ, were drawn and agree. */
    const closing = (lines: string[]) => /is not as the contract says: (?:(\d+) values could not be compared, )?(?:(\d+) values still differ, )?(?:(\d+) values were|nothing was) drawn, (\d+) values agree\.$/.exec(lines.find((line) => line.includes("is not as the contract says"))!)!.slice(1).map((n) => Number(n ?? 0));
    // What Figma could not follow comes first, and what was left out for it still differs: the set is not said to be drawn.
    const fontless = paste(w.contract, { ...w.file, fonts: {} }).lines;
    const [, differs, drawn, agree] = closing(fontless);
    expect(fontless).toEqual(['Figma could not follow: "Inter" is not a font this Figma file can use. Name the family Figma draws in its place in the setup file (figma.fonts)', "Still differs: font-family of children, font-weight of children", expect.stringContaining(`${where} is not as the contract says: ${differs} values still differ, `), fresh]);
    expect([differs! > 0, drawn, differs! + agree!]).toEqual([true, agree, all]);
    // 4p2-1: where Figma cannot say a value the contract has, no operation and no problem come of it. It is named with its reason, counted,
    // and the set is not said to be as the contract says: not after the draw, and not by the next Paste, which has nothing to write.
    const b = world();
    b.theme.block = "sm";
    sync(b);
    const flat = paste(b.contract, b.file);
    const [cant, , put, same] = closing(flat.lines);
    expect([flat.lines[0], cant! > 0, put, cant! + same!, flat.lines[2]]).toEqual([`Could not be compared: ${cant} values of the look (Figma: it has no auto layout)`, true, same, all, fresh]);
    expect(paste(b.contract, b.file, flat.set).lines).toEqual([flat.lines[0], `${where} is not as the contract says: ${cant} values could not be compared, nothing was drawn, ${same} values agree.`]);
    // What still differs is named: here an option a designer added, which the contract does not know and Paste leaves.
    const extra = simulate({ ...w.figma!, names: DEFAULT_NAMES }, [{ op: "addOption", property: "Size", option: "Xxl", cloneFrom: "Md" }], id, w.file);
    expect(paste(w.contract, w.file, extra).lines.slice(0, 2)).toEqual(['Still differs: option "xxl" of size, Figma label of option "xxl" of size', expect.stringContaining(`${where} is not as the contract says: 2 values still differ, `)]);
    // A contract written by hand says nothing of how wide its parts are, and nothing is at rest there. Figma has a value all the same. That
    // is no difference, and it is said by itself: seen live, where a set drawn in full read as 26 values that still differ.
    const quiet: Contract = { contract: 1, id: "quiet", name: "Quiet", bindings: {}, props: [{ name: "size", type: { enum: ["sm", "md"] }, default: "md" }], states: [], anatomy: { root: { styles: { "flex-direction": "row" } } } };
    const silent = paste(quiet, w.file);
    expect(silent.lines).toEqual([expect.stringMatching(/^Drew "Quiet" on the page "Page": (\d+) values were drawn, \1 values agree\.$/), expect.stringMatching(/^The contract does not say, and nothing is at rest for: \d+ values of the look\. Figma keeps what it has there\.$/), fresh]);
    expect(paste(quiet, w.file, silent.set).lines).toEqual([expect.stringMatching(/^"Quiet" on the page "Page" is as the contract says already: all \d+ values agree\. Nothing was drawn\.$/), silent.lines[1]]);
    // Copy says of the same set what generate --from figma says: what could not be compared and so is left out, and what is not carried.
    const set: FigmaSet = { ...flat.set!, properties: [...flat.set!.properties, { name: "Icon", id: "9:9", kind: "INSTANCE_SWAP", default: "1:2" }] };
    const { contract: _, ...copied } = contractOf(set, b.file, naming, { id: "button", fileKey: "FILE", disabledProp: "disabled" });
    const about = (how: string) => `Its id, "button", comes from the set's name alone, and ${how}. In a project, dsc generate --from figma writes it with that project's id and names.`;
    const rest = [`Could not be compared, and left out: ${cant} values of the look (Figma: it has no auto layout)`, "Not carried: Figma: Icon: an instance-swap property", about("its names are the ones this set was last written under")];
    expect(copyLines({ name: "Button", id: "button", named: true, made: copied }, true)).toEqual(['Copied the contract of "Button".', ...rest]);
    // 4p2-5: "Copied" is said only where the clipboard took the text.
    expect(copyLines({ name: "Button", id: "button", named: true, made: copied }, false)).toEqual(['The clipboard could not be written, so nothing was copied. The contract of "Button" is in the box: select it there and copy it by hand.', ...rest]);
    const none: Seen = { agreed: [], differs: 0, differLines: [], cant: 0, cantLines: [], unsaid: [], notCarried: [] };
    expect(copyLines({ name: "Button", id: "button", named: false, made: { errors: [], seen: none } }, true)).toEqual(['Copied the contract of "Button".', about(`its names follow ${DEFAULTS}, because nothing has written to this set`)]);
    // 4p2-4: a name that gives no id is refused by the one check, and no word stands in for it. A set that gives no contract says why.
    expect([stemOf("→ ★"), copyLines({ name: "→ ★", named: false }, true)]).toEqual([undefined, [`Nothing was copied. The set's name, "→ ★", gives no id: ${NO_STEM}. Rename the set in Figma.`]]);
    expect(copyLines({ name: "Tag", id: "tag", named: false, made: { errors: ["one", "two"], seen: none } }, true)).toEqual(['Nothing was copied. "Tag" gives no contract: one; two']);

    // The sentences no stand-in reaches, over what a round can come to. One value is said as one.
    const seen: Seen = { agreed: ["a"], differs: 1, differLines: ['option "xl" of size'], cant: 1, cantLines: ["gap of root (Figma: why)"], unsaid: ["width of root"], notCarried: ["Figma: Icon: an instance-swap property"] };
    const came = (more: Partial<Pasted>) => pasteLines({ name: "Button", page: "Page", problems: [], before: [], seen: none, ...more });
    expect(came({ went: true, fresh: true, problems: ["p"], seen })).toEqual([
      'Went to the page "Page": the set this contract is bound to is there.',
      "Figma could not follow: p",
      "Could not be compared: gap of root (Figma: why)",
      'Still differs: option "xl" of size',
      `${where} is not as the contract says: 1 value could not be compared, 1 value still differs, 1 value was drawn, 1 value agrees.`,
      "The contract does not say, and nothing is at rest for: width of root. Figma keeps what it has there.",
      "Not carried: Figma: Icon: an instance-swap property",
      fresh,
    ]);
    // What agreed before the press was not drawn by it. Four writes that did not settle are said, with what still differs.
    expect(came({ before: ["a"], put: [], seen: { ...none, agreed: ["a"], differs: 2 }, stopped: true })).toEqual([`${where} is not as the contract says after four writes: 2 values still differ, no value the contract says changed, 1 value agrees.`]);
    // A write Figma did not take: its words, and whether a set is left half drawn. With none left, nothing is said to be drawn under any names.
    const half = `${where} is not drawn in full. Press the button again once that is put right, or delete the set.`;
    expect(came({ fresh: true, failed: { error: "boom", left: true } })).toEqual(["Figma did not take the contract: boom.", half, fresh]);
    expect(came({ fresh: true, failed: { error: "boom", left: false } })).toEqual(["Figma did not take the contract: boom."]);
    // 5y1-1, 6z1-1: "nothing was drawn" stands in no sentence of a Paste that sent a write, and what a write put back that is no value of the
    // contract (how a frame clips) is said wherever a write did it. One row for each way a Paste can end, with a write and without.
    const [kept, clips] = [{ before: ["a"], seen: { ...none, agreed: ["a"] } }, "change how root clips from Clip content to its mask (every combination)"];
    const ends: [string, Partial<Pasted>, string, string][] = [
      ["all agree", kept, `Wrote to ${where}: no value the contract says changed, 1 value agrees.`, `${where} is as the contract says already: all 1 value agree. Nothing was drawn.`],
      ["some differ", { ...kept, seen: { ...kept.seen, differs: 2 } }, `${where} is not as the contract says: 2 values still differ, no value the contract says changed, 1 value agrees.`, `${where} is not as the contract says: 2 values still differ, nothing was drawn, 1 value agrees.`],
      ["some cannot be compared", { ...kept, seen: { ...kept.seen, cant: 1 } }, `${where} is not as the contract says: 1 value could not be compared, no value the contract says changed, 1 value agrees.`, `${where} is not as the contract says: 1 value could not be compared, nothing was drawn, 1 value agrees.`],
      ["a problem named", { ...kept, problems: ["p"] }, `${where} is not as the contract says: no value the contract says changed, 1 value agrees.`, `${where} is not as the contract says: nothing was drawn, 1 value agrees.`],
      ["stopped after four writes", { ...kept, stopped: true }, `${where} is not as the contract says after four writes: no value the contract says changed, 1 value agrees.`, `${where} is not as the contract says after four writes: nothing was drawn, 1 value agrees.`],
      ["a value was drawn", { seen: kept.seen }, `Drew ${where}: 1 value was drawn, 1 value agrees.`, `Drew ${where}: 1 value was drawn, 1 value agrees.`],
    ];
    for (const [what, how, sent, unsent] of ends) {
      const [mended, plain, none] = [came({ ...how, put: [clips] }), came({ ...how, put: [] }), came(how)].map((lines) => lines.filter((line) => !line.startsWith("Figma could not follow")));
      expect([what, mended, plain, none]).toEqual([what, [sent, `A write was sent to ${clips}.`], [sent], [unsent]]);
      expect([what, /nothing was drawn/i.test([...mended, ...plain].join(" "))]).toEqual([what, false]);
    }
    // After a write, a reason to stop that was written for a press with no write is said without those words.
    expect(came({ put: [], failed: { error: "Nothing was drawn. Why.", left: true, refused: true } })).toEqual(["After a write the contract could not be drawn further: Why.", half]);
    // 4p2-6: a set Figma will not describe is named, with what was not done and what to do. Figma's own words name no set.
    for (const what of ["copied", "drawn"] as const) expect(unreadLine("Button", "in get_componentPropertyDefinitions: boom", what)).toBe(`Nothing was ${what}. Figma could not read "Button": in get_componentPropertyDefinitions: boom. Figma answers so for a set whose variants conflict. If that is it, give each variant its own combination of property values in Figma, then press the button again.`);
    // Where nothing is looked at: each says that nothing was drawn or copied, and what to do.
    expect([NOT_JSON, NOTHING_SELECTED]).toEqual(["That is not JSON. Paste the whole text of a contract file.", "Select a component set, or anything in one, and press Copy again."]);
    expect(twinsLine(["Button", "Button 2"])).toBe('Nothing was drawn. This page has 2 sets the tool made for this contract ("Button", "Button 2"): one may be a copy of another. Delete all but one, or bind the contract to the one you mean: select it and press Copy, and take "bindings" from what is copied.');
    expect(takenLine("Button")).toBe('Nothing was drawn. This page already has a set named "Button" that the tool did not make for this contract. The tool never takes a set by its name: rename one of them.');
  });
});

describe("a change of code's styles, proved by a trial", () => {
  /** The three sides as they stand, with the button styled this way in code. */
  const decide = (w: World, theme: Theme) => evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: w.code, figma: w.figma, raw: look(w.code, draw(theme)), file: w.file, collection: "Tokens" });

  it("names the token swaps code is asked for, and takes a trial only when it changes exactly that", () => {
    const w = synced();
    // The contract asks for another token on the corners. Code and Figma have to follow.
    edited(w, (contract) => Object.assign(contract.anatomy!.root.styles!, radii("{space-2}")));
    const before = decide(w, w.theme);
    const corners = ["border-top-left-radius", "border-top-right-radius", "border-bottom-right-radius", "border-bottom-left-radius"];
    expect(swapsWanted(before).map((pair) => ({ ...pair, fields: [...pair.fields].sort() }))).toEqual([{ from: "{radius-md}", to: "{space-2}", fields: [...corners].sort() }]);
    // The trial that changes the corners to that token, and nothing else: proved.
    const moved = proves(before, decide(w, { ...w.theme, radius: "{space-2}" }))!;
    // It says which values moved: the four corners, in every combination and state code shows.
    expect([moved.length > 0, moved.every((address) => address.includes("-radius")), new Set(moved.map((address) => address.split("/").at(-1))).size]).toEqual([true, true, 4]);
    // Nothing changed: no value moved, so nothing is proved, and the list is empty. The wrong token, a plain value of the same size, and the
    // right token with something else moved along: something moved that was not asked for.
    expect(proves(before, before)).toEqual([]);
    expect(proves(before, decide(w, { ...w.theme, radius: "{space-1}" }))).toBeUndefined();
    expect(proves(before, decide(w, { ...w.theme, radius: "8px" }))).toBeUndefined();
    expect(proves(before, decide(w, { ...w.theme, radius: "{space-2}", pad: { sm: "{space-1}", md: "{space-4}" } }))).toBeUndefined();
    // A value that can no longer be read is something that moved without being asked.
    expect(proves(before, decide(w, { ...w.theme, radius: "{space-2}", block: "md" }))).toBeUndefined();
  });

  it("takes a length laid out a hair off for the one that was agreed, and no other difference (0192)", () => {
    const w = world();
    w.theme = { ...w.theme, pad: { sm: "0px", md: "19.19px" }, radius: "8px" };
    sync(w);
    const now = (pad: string, sm = "0px", radius = "8px") => new Set(differing(decide(w, { ...w.theme, pad: { sm, md: pad }, radius })).map((at) => at.split("/").at(-1)!.replace(/-(top|bottom).*/, "")));
    expect(now("19.19px")).toEqual(new Set());
    expect([now("19.2px"), now("19.16px"), now("19.23px")]).toEqual([new Set(), new Set(), new Set()]);
    expect(now("19.24px").has("padding")).toBe(true);
    // Nothing is not little of something, and a corner is as it was written.
    expect(now("19.19px", "0.02px").has("padding")).toBe(true);
    expect(now("19.19px", "0px", "8.02px")).toEqual(new Set(["border"]));
    // A person changed the contract since: code, a hair off what was agreed, did not.
    edited(w, (contract) => void (contract.anatomy!.root.styles!["padding-top"] = "24px"));
    expect(decide(w, { ...w.theme, pad: { sm: "0px", md: "19.2px" } }).decisions.filter((d) => d.result === "differs" && d.address.includes("md")).map((d) => [d.action, d.winner])).toContainEqual(["write", "24px"]);
    expect(conflicts(decide(w, { ...w.theme, pad: { sm: "0px", md: "19.2px" } }))).toEqual([]);
  });

  it("asks for a plain value in place of a token too (0088), and for nothing where nothing is asked of code", () => {
    const w = synced();
    expect(swapsWanted(decide(w, w.theme))).toEqual([]);
    edited(w, (contract) => Object.assign(contract.anatomy!.root.styles!, radii("12px")));
    expect(swapsWanted(decide(w, w.theme)).map((pair) => [pair.from, pair.to, pair.fields.length])).toEqual([["{radius-md}", "12px", 4]]);
  });
});

describe("the width a root that fills is shown at (0050): two sides and a check, one table", () => {
  const BARE = "root: it is as wide as what holds it, and no width is declared for it (shown-width), so code shows it as wide as the page, and Figma as wide as what is in it or as a designer made it";
  /** A person stops the root filling, and takes the width it was shown at out with the same edit: left there, the contract is refused. */
  const fixed = (c: Contract) => void (delete styles(c)["shown-width"], (styles(c).width = "300px"));
  /** A button that fills (or one that hugs), synced once, with the width the setup file declares. */
  const begin = (first?: string, wide = true): World => {
    const w = world();
    w.theme.wide = wide;
    sync(w, { first });
    return w;
  };
  /** What a designer does to every variant's own frame. A token is the variable Figma has for space-2. */
  const all = (w: World, layer: { set: Record<string, RawValue>; bind?: Record<string, string> }) => {
    const tokens = { "space-2": { id: w.file.variables.find((one) => tokenOf(one) === "space-2")!.id } };
    w.figma = simulate(w.figma, [{ op: "look", tokens, variants: w.figma!.variants.map((one) => ({ nodeId: one.nodeId, layers: [{ path: [], ...layer }] })) }], id, w.file);
  };
  const TOKEN = { set: { width: 8 }, bind: { width: "space-2" } };
  /** What Figma reads as the width of every variant's own frame, set by hand. */
  const reads = (w: World, width: string) => w.figma!.variants.forEach((one) => void (one.layer!.values.width = width));
  const styles = (contract: Contract) => contract.anatomy!.root.styles!;
  /** What an evaluation says of that width, and of the root's own width where it is written or torn: each thing once, then the lines that name it. */
  const tell = (e: Evaluation) => [
    ...new Set(e.decisions.flatMap((d) => {
      const at = lookParts(d.address);
      if (!at || at.part !== "root" || d.result === "match" || !(at.field === "shown-width" || (at.field === "width" && d.action !== "none"))) return [];
      const how = d.action === "write" ? `${d.from.join("+")} to ${d.to.join("+") || "no side"}` : d.action === "conflict" ? "conflict" : d.result;
      // The shown width has two sides: the contract and Figma.
      return [`${at.field}: ${how} (${(["contract", "code", "figma"] as const).filter((side) => side !== "code" || at.field === "width").map((side) => d.values[side] ?? `? ${d.cant[side as "code"] ?? ""}`).join(", ")})`];
    })),
    ...e.edits.flatMap((edit) => (edit.kind === "manual" && edit.text.includes("shown-width") ? [edit.text] : [])),
    ...e.notCarried.code.filter((line) => line.includes("shown-width")),
  ];
  /** Where a sync leaves it: the contract's width, and the widths of the frames in Figma. */
  const state = (w: World) => [styles(w.contract)["shown-width"] === "none" ? undefined : styles(w.contract)["shown-width"], [...new Set(w.figma!.variants.map((one) => (one.layer!.bound.width ? "bound" : one.layer!.values.width)))].join()];
  type Row = [what: string, start: () => World, act: (w: World) => void, how: How, first: string[], after: (string | undefined)[], left: string[]];
  const declared = () => begin("320px");
  const never = () => begin();
  const NOTHING = "it is bound to a variable that is not in this file";
  const FAULT = (wide: string) => `root is declared ${wide} wide (shown-width), and the component is 200px wide in a box that wide (every combination)`;
  /** What is left for a person after the contract's root took a width of its own: code still fills. */
  const BEHIND = "width: contract to code (300px, fill, 300px)";
  const ROWS: Row[] = [
    // Rule 2: Figma's word is the frame's width, where one is declared or was agreed. A token always is. Hugging is never a change.
    ["declared, a designer makes it 400", declared, (w) => all(w, { set: { width: 400 } }), {}, ["shown-width: figma to contract (320px, 400px)"], ["400px", "400"], []],
    ["declared, a designer binds a token there", declared, (w) => all(w, TOKEN), {}, ["shown-width: figma to contract (320px, {space-2})"], ["{space-2}", "bound"], []],
    ["declared, a designer sets it back to hugging", declared, (w) => all(w, { set: { width: "hug" } }), {}, ["shown-width: contract to figma (320px, none)"], ["320px", "320"], []],
    ["never declared, a designer makes it 300 and then binds a token", () => { const w = never(); all(w, { set: { width: 300 } }); sync(w); return w; }, (w) => all(w, TOKEN), {}, ["shown-width: figma to contract (none, {space-2})", BARE], ["{space-2}", "bound"], []],
    ["never declared, a designer makes it 300 (0008)", never, (w) => all(w, { set: { width: 300 } }), {}, [BARE], [undefined, "300"], [BARE]],
    ["never declared, a designer binds a token (9a-3)", never, (w) => all(w, TOKEN), {}, ["shown-width: figma to contract (none, {space-2})", BARE], ["{space-2}", "bound"], []],
    ["declared now, where the frame hugs", never, (w) => edited(w, (c) => void (styles(c)["shown-width"] = "320px")), {}, ["shown-width: contract to figma (320px, none)"], ["320px", "320"], []],
    ["declared now, where the frame is that wide already", () => { const w = never(); all(w, { set: { width: 320 } }); sync(w); return w; }, (w) => edited(w, (c) => void (styles(c)["shown-width"] = "320px")), {}, [], ["320px", "320"], []],
    ["declared now, where a designer had made it another width", () => { const w = never(); all(w, { set: { width: 300 } }); sync(w); return w; }, (w) => edited(w, (c) => void (styles(c)["shown-width"] = "320px")), {},
      ["shown-width: conflict (320px, 300px)"], ["320px", "300"], ["shown-width: conflict (320px, 300px)"]],
    ["that conflict, settled for Figma", () => { const w = never(); all(w, { set: { width: 300 } }); sync(w); return w; }, (w) => edited(w, (c) => void (styles(c)["shown-width"] = "320px")), { prefer: "figma" },
      ["shown-width: figma to contract (320px, 300px)"], ["300px", "300"], []],
    ["that conflict, settled for the contract", () => { const w = never(); all(w, { set: { width: 300 } }); sync(w); return w; }, (w) => edited(w, (c) => void (styles(c)["shown-width"] = "320px")), { prefer: "contract" },
      ["shown-width: contract to figma (320px, 300px)"], ["320px", "320"], []],
    ["declared, Figma cannot say the frame's width (9a-1)", declared, (w) => w.figma!.variants.forEach((one) => void (one.layer!.cant.width = NOTHING)), {}, [`shown-width: cant (320px, ? ${NOTHING})`], ["320px", "320"], [`shown-width: cant (320px, ? ${NOTHING})`]],
    // Rule 6: taken out, the frame is written back to hugging, once.
    ["declared, then taken out of the contract (9c-2)", declared, (w) => edited(w, (c) => void delete styles(c)["shown-width"]), {}, ["shown-width: contract to figma (none, 320px)", BARE], [undefined, "hug"], [BARE]],
    // The check: code is no side, and a root that is not as wide as declared in a box that wide is a fault with a name. Nothing writes it away.
    ["declared, and the button is not that wide in a box that wide", declared, () => {}, { box: () => "200px" }, [FAULT("320px")], ["320px", "320"], [FAULT("320px")]],
    ["a designer binds a token there, and the button is not as wide as the token", declared, (w) => all(w, TOKEN), { box: () => "200px" }, ["shown-width: figma to contract (320px, {space-2})", FAULT("{space-2}")], ["{space-2}", "bound"], [FAULT("{space-2}")]],
    // Rule 6: a root that stops filling. What the tool drew for the width, a number or the agreed token, stood for the last agreed fill.
    ["the root stops filling where no width is declared and the frame hugs", never, (w) => edited(w, (c) => void (styles(c).width = "300px")), {}, ["width: contract to code+figma (300px, fill, hug)"], [undefined, "300"], [BEHIND]],
    ["the root stops filling, after a number", declared, (w) => edited(w, fixed), {}, ["width: contract to code+figma (300px, fill, 320px)"], [undefined, "300"], [BEHIND]],
    ["the root stops filling, after the agreed token (9a-2)", () => { const w = declared(); all(w, TOKEN); sync(w); return w; }, (w) => edited(w, fixed), {}, ["width: contract to code+figma (300px, fill, {space-2})"], [undefined, "300"], [BEHIND]],
    // The moves, by who makes them. A person in the contract: declares a width (above), changes it, takes it out, stops the root filling, fills
    // it again. Code: starts to fill, stops filling. Figma: a width, a token, hugging, a width that cannot be read (above).
    ["declared, the width changed in the contract", declared, (w) => edited(w, (c) => void (styles(c)["shown-width"] = "400px")), {}, ["shown-width: contract to figma (400px, 320px)"], ["400px", "400"], []],
    ["no width in the contract, code starts to fill", () => begin(undefined, false), (w) => void (w.theme.wide = true), {}, ["width: code to contract+figma (hug, fill, hug)"], [undefined, "hug"], [BARE]],
    // No stale state. Code stops filling: the step whose own merge moves the root off fill takes the width out with it, and Figma hugs again.
    ["declared, code stops filling: the merge that moves the root off fill takes the width out", declared, (w) => void (w.theme.wide = false), {}, ["width: code to contract+figma (fill, hug, fill)"], [undefined, "hug"], []],
    // A root that stops filling and fills again: what the tool wrote for the root's own width in between is not a designer's width (10a-1).
    ["the root stops filling, then fills again (10a-1)", () => { const w = declared(); edited(w, fixed); sync(w); return w; }, (w) => edited(w, (c) => void Object.assign(styles(c), { width: "fill", "shown-width": "320px" })), {},
      ["shown-width: contract to figma (320px, 300px)"], ["320px", "320"], []],
    // The same in two moves (12a-1): it fills again with no width declared, so the number the tool wrote goes back to hugging; a width declared later is no conflict.
    ["the root stops filling, then fills again with no width declared (12a-1)", () => { const w = declared(); edited(w, fixed); sync(w); return w; }, (w) => edited(w, (c) => void (styles(c).width = "fill")), {}, ["shown-width: contract to figma (none, 300px)", BARE], [undefined, "hug"], [BARE]],
    ["and a width is declared in a later run (12a-1)", () => { const w = declared(); edited(w, fixed); sync(w); edited(w, (c) => void (styles(c).width = "fill")); sync(w); return w; }, (w) => edited(w, (c) => void (styles(c)["shown-width"] = "320px")), {}, ["shown-width: contract to figma (320px, none)"], ["320px", "320"], []],
    // A set with auto layout whose variants fill it: Figma reads the root's own width as fill. The tests' stand-in for Figma never gives that for a
    // variant's own frame, so the reading is set by hand here. With no width declared it agrees, and nothing is written (13a-1).
    ["Figma reads the root's own width as fill, and no width is declared (13a-1)", never, (w) => reads(w, "fill"), {}, [BARE], [undefined, "fill"], [BARE]],
    // A size word says nothing of a width, fill no more than hug: the frame is not drawn at its width yet, and sync draws it. Never a conflict, never Figma's word.
    ["that set, with a width declared", () => { const w = never(); reads(w, "fill"); sync(w); return w; }, (w) => edited(w, (c) => void (styles(c)["shown-width"] = "320px")), {}, ["shown-width: contract to figma (320px, none)"], ["320px", "320"], []],
    ["a designer sets the variants to fill their set after a width was agreed", declared, (w) => reads(w, "fill"), {}, ["shown-width: contract to figma (320px, none)"], ["320px", "320"], []],
    // The contract says the root fills, declares no width, and code does not fill yet: nothing says code shows it as wide as the page (10a-2).
    ["no width declared, and code does not fill yet (10a-2)", () => begin(undefined, false), (w) => edited(w, (c) => void (styles(c).width = "fill")), {}, ["width: contract to code (fill, hug, fill)"], [undefined, "hug"], ["width: contract to code (fill, hug, fill)"]],
  ];
  it.each(ROWS)("%s", (_what, start, act, how, first, after, left) => {
    const w = start();
    act(w);
    // As the CLI reads a contract: a field it leaves out, which the last agreed copy holds, is at rest.
    w.contract = rested(w.contract, [w.base.look?.code, w.base.look?.figma]);
    const rounds = sync(w, how);
    expect(tell(rounds[0]!)).toEqual(first);
    // The run ends with nothing that a side could act on and has not (rule 4 names what only a person can), and with the contract and Figma as the row says.
    expect([tell(rounds.at(-1)!), state(w)]).toEqual([left, after]);
    // Rule 8: a second sync has nothing to write, and says what the first left.
    const again = sync(w, how);
    expect([again.length, tell(again[0]!)]).toEqual([1, left]);
  });
  it("leaves Figma's frames as the contract has the root after any two moves a person makes in the contract or in code: no number the tool wrote stays, and no conflict over the shown width comes of it (12a-1)", () => {
    const edit = (change: (c: Contract) => void) => (w: World) => {
      const next: Contract = JSON.parse(JSON.stringify(w.contract));
      change(next);
      return validateContract(next).length === 0 && Boolean((w.contract = next));
    };
    const MOVES: Record<string, (w: World) => boolean> = {
      declare: edit((c) => void (styles(c)["shown-width"] = "320px")), widen: edit((c) => void (styles(c)["shown-width"] = "400px")), "take out": edit((c) => void delete styles(c)["shown-width"]),
      fix: edit(fixed), fill: edit((c) => void (styles(c).width = "fill")), "code hugs": (w) => !(w.theme.wide = false), "code fills": (w) => (w.theme.wide = true),
    };
    const failed: string[] = [];
    for (const [from, start] of Object.entries({ declared, never })) for (const one of Object.keys(MOVES)) for (const two of Object.keys(MOVES)) {
      const w = start();
      // A move the contract's check refuses (a width declared where the root does not fill) ends the pair.
      for (const move of [one, two]) {
        if (!MOVES[move]!(w)) break;
        w.contract = rested(w.contract, [w.base.look?.code, w.base.look?.figma]);
        // A conflict over the root's own width, which the contract and code moved in two ways, is a true one, and stays.
        const torn = sync(w).some((e) => conflicts(e).some((at) => lookParts(at)!.field === "shown-width"));
        const [wide, shown] = [styles(w.contract).width, state(w)[0]];
        const want = shown?.slice(0, -2) ?? (/px$/.test(wide ?? "") ? wide!.slice(0, -2) : "hug");
        if (torn || sync(w).length !== 1 || state(w)[1] !== want) failed.push(`${from}, ${one}, ${two}: after "${move}" Figma has ${state(w)[1]} for ${want}${torn ? ", with a conflict over the shown width" : ""}`);
      }
    }
    expect(failed).toEqual([]);
  }, 60_000);
  it("refuses a shown-width where it says nothing, by name: on a box that is not the component's own, and on a root that does not fill (9a-4, 10a-3)", () => {
    const w = declared();
    const next: Contract = JSON.parse(JSON.stringify(w.contract));
    next.anatomy!.root.parts = { box: { styles: { "shown-width": "320px" } }, ...next.anatomy!.root.parts };
    expect(validateContract(next)).toEqual(["anatomy.box.styles.shown-width: a box other than the component's own (root) is not shown at a width"]);
    // A person stops the root filling, in one size only, and leaves the width: refused, with where. Nothing is read as none, and nothing is taken out for them.
    const stale: Contract = JSON.parse(JSON.stringify(w.contract));
    stale.when = [...(stale.when ?? []), { if: { size: "sm" }, set: { root: { width: "300px" } } }];
    expect(validateContract(stale)).toEqual(['anatomy.root.styles.shown-width: "320px" is said where the root does not fill (size=sm), and a root is shown at a width only where it fills: take it out there, or let the root fill']);
    stale.when.at(-1)!.set.root!["shown-width"] = "none";
    expect(validateContract(stale)).toEqual([]);
  });
});

describe("a component with very many variants", () => {
  // Seen on the first real system (Stage 4): 780 variants gave 134,160 decisions, and a list that long, handed over as arguments, ended the
  // run with "Maximum call stack size exceeded".
  it("is decided, however many decisions its look takes", () => {
    const options = (letter: string, count: number) => Array.from({ length: count }, (_, i) => `${letter}${i}`);
    const many = component("Many", [prop("tone", "enum", { options: options("t", 40), default: "t0" }), prop("shape", "enum", { options: options("s", 25), default: "s0" })]);
    const contract: Contract = { contract: 1, id: "ui.many", name: "Many", bindings: { code: { file: many.file, export: "Many" } }, props: [], states: [] };
    const raw = look(many, () => el("div", "many", "", { display: "flex" }, ["a", "b", "c", "d", "e", "f"].map((name) => el("span", name, "", { display: "flex" }))));
    const e = evaluate({ contract, base: emptyBase(contract.id), naming, disabledProp: "disabled", code: many, figma: null, unread: { figma: "Figma was not read" }, raw });
    expect(e.errors).toEqual([]);
    expect(e.decisions.length).toBeGreaterThan(300_000);
  });

  // Seen on the first real system (Stage 4): a contract made from code, paired by hand with a set that had other props, came to 17,280
  // combinations. Each was laid out, and the run ended after twelve minutes with the heap full. Its props and states were never said.
  it("has its look left alone where its combinations pass the limit, and says how many there are", () => {
    const options = (letter: string, count: number) => Array.from({ length: count }, (_, i) => `${letter}${i}`);
    const props = [["tone", 20], ["shape", 20], ["size", 11]].map(([name, count]) => ({ name: name as string, type: { enum: options((name as string).charAt(0), count as number) } }));
    const big: Contract = { contract: 1, id: "ui.big", name: "Big", bindings: {}, props, states: ["hover"], anatomy: { root: { styles: { "padding-top": "4px" } } } };
    const e = evaluate({ contract: big, base: emptyBase(big.id), naming, disabledProp: "disabled", code: null, figma: null, unread: { code: "not read", figma: "not read" } });
    expect(e.errors).toEqual([]);
    expect(e.tooMany).toBe("it has 8800 combinations of options and states (tone 20 × shape 20 × size 11, each at rest and in 1 state), and the limit is 6000");
    expect([e.space, e.decisions.filter((d) => d.address.startsWith("look/")).length]).toEqual([null, 0]);
    // At the limit it is compared as before.
    const fits: Contract = { ...big, props: [props[0]!, { name: "shape", type: { enum: options("s", 15) } }, { name: "size", type: { enum: options("z", 10) } }] };
    const f = evaluate({ contract: fits, base: emptyBase(fits.id), naming, disabledProp: "disabled", code: null, figma: null, unread: { code: "not read", figma: "not read" } });
    expect([f.tooMany, f.space?.props.length, cells(f.space!).length]).toEqual([undefined, 3, 6000]);
  });
});

describe("a prop or an option the contract keeps on one side (0054)", () => {
  const looks = (e: Evaluation) => e.decisions.filter((d) => d.address.startsWith("look/"));
  const FIELDS = BOX_FIELDS.length + TEXT_FIELDS.length;
  const said = (w: World, address: string) => unfold(rulesOf(w.contract), spaceOf(w.contract)).get(address);

  it("kept in code: Figma is not given the prop, and Figma's look is compared where the prop is at rest", () => {
    const w = world();
    w.code.props.push(prop("round", "enum", { options: ["no", "yes"], default: "no" }));
    w.contract.props = [{ name: "round", type: { enum: ["no", "yes"] }, default: "no", only: "code" }];
    const rounds = sync(w);
    const last = rounds.at(-1)!;
    expect(w.figma!.properties.map((p) => p.name).sort()).toEqual(["Children", "Size", "State"]);
    expect(w.figma!.variants).toHaveLength(6);
    expect(w.contract.when).toContainEqual({ if: { round: "yes" }, set: { root: radii("{space-4}") } });
    expect(settled(last)).toBe(true);
    // Twelve combinations in code, six of them in Figma. The width a root is shown at has no side but the contract in the other six.
    expect(cells(last.space!).map((cell) => `${cell.values.round} ${cell.values.size} ${cell.state}`).slice(0, 4)).toEqual(["no sm default", "no sm hover", "no sm disabled", "no md default"]);
    expect([looks(last).length, looks(last).filter((d) => d.sides.includes("figma") || d.cant.figma !== undefined).length]).toEqual([12 * FIELDS - 6, 6 * FIELDS]);
    expect(looks(last).every((d) => d.result === "match")).toBe(true);
    const own = last.decisions.filter((d) => d.address.startsWith("props/round/"));
    expect([own.length > 0, own.every((d) => d.result === "match" && !d.sides.includes("figma") && d.cant.figma === undefined && !d.address.includes("/figma/"))]).toEqual([true, true]);
    expect(rounds[0]!.notCarried.figma).toContain("round: the contract keeps this prop in code alone, so Figma is not given it");
    // The contract is written with the word after the default, and gets no name in Figma for the prop.
    expect(formatContract(w.contract)).toMatch(/"default": "no",\s+"only": "code",\s+"bindings": \{ "code": \{ "prop": "round" \} \}/);
    expect(w.base.look).toEqual({ code: rulesOf(w.contract), figma: rulesOf(w.contract) });
    // A change in code where the prop is away from rest goes to the contract, and nothing is asked of Figma.
    w.code.props.find((p) => p.name === "round")!.options!.push("more");
    const [e] = sync(w);
    expect([e!.ops, w.figma!.variants.length]).toEqual([[], 6]);
    expect((w.contract.props.find((p) => p.name === "round")!.type as { enum: string[] }).enum).toEqual(["no", "yes", "more"]);
  });

  // Seen on the first real system: code's `color` and the kit's `color` have no option in common, so they are two props, one kept on each side.
  it("kept in code, beside a prop kept in Figma whose property has its name: the property is the second prop's", () => {
    const w = world();
    w.code.props.push(prop("round", "enum", { options: ["no", "yes"], default: "no" }));
    w.contract.props = [{ name: "round", type: { enum: ["no", "yes"] }, default: "no", only: "code" }, { name: "roundKit", type: { enum: ["a", "b"] }, default: "a", only: "figma", bindings: { figma: { property: "Round" } } }];
    const rounds = sync(w);
    expect([w.figma!.properties.find((p) => p.name === "Round")!.options, w.figma!.variants.length]).toEqual([["A", "B"], 12]);
    expect([settled(rounds.at(-1)!), sync(w).length]).toEqual([true, 1]);
    // The combinations only Figma shows had no word from anyone when the parts were proposed from code. They start as code's look with the
    // prop at rest, which is what the rules give them anyway, and not as rules that say "nothing here".
    expect([JSON.stringify(w.contract.when).includes("null"), said(w, "look/round=no,roundKit=b,size=sm/default/root/padding-top"), said(w, "look/round=yes,roundKit=a,size=sm/default/root/border-top-left-radius")]).toEqual([false, "{space-1}", "{space-4}"]);
  });

  it("kept in Figma: code is not given the prop, and a designer's change where it is away from rest goes to the contract alone", () => {
    const w = synced();
    edited(w, (c) => void c.props.push({ name: "fallback", type: { enum: ["text", "icon"] }, default: "text", only: "figma" }));
    const rounds = sync(w);
    expect(rounds.flatMap((e) => e.edits)).toEqual([]);
    expect(rounds[0]!.notCarried.code).toContain("fallback: the contract keeps this prop in Figma alone, so code is not given it");
    expect(w.figma!.variants).toHaveLength(12);
    expect(settled(rounds.at(-1)!)).toBe(true);
    expect(looks(rounds.at(-1)!).every((d) => d.result === "match")).toBe(true);
    expect([looks(rounds.at(-1)!).length, looks(rounds.at(-1)!).filter((d) => d.sides.includes("code")).length]).toEqual([12 * FIELDS, 6 * (FIELDS - 1)]);
    const icon = w.figma!.variants.find((v) => v.values.Fallback === "Icon" && v.values.Size === "Md" && v.values.State === "Default")!;
    w.figma = simulate(w.figma, [{ op: "look", tokens: {}, variants: [{ nodeId: icon.nodeId, layers: [{ path: [], set: corners(2) }] }] }], id, w.file);
    const [e, after] = sync(w);
    expect(e!.edits).toEqual([]);
    expect([said(w, "look/fallback=icon,size=md/default/root/border-top-left-radius"), said(w, "look/fallback=text,size=md/default/root/border-top-left-radius")]).toEqual(["2px", "{radius-md}"]);
    expect(settled(after ?? e!)).toBe(true);
    // A change in code is held against the contract where the prop is at rest, and is no word on the other combinations.
    w.theme.radius = "{space-1}";
    sync(w);
    expect([said(w, "look/fallback=text,size=md/default/root/border-top-left-radius"), said(w, "look/fallback=icon,size=sm/default/root/border-top-left-radius"), said(w, "look/fallback=icon,size=md/default/root/border-top-left-radius")]).toEqual(["{space-1}", "{radius-md}", "2px"]);
  });

  it("an option kept in code: Figma gets no variant for it, and the two sides are compared over the options both have", () => {
    const w = world();
    w.code.props[0]!.options!.push("lg");
    w.theme.pad.lg = "{space-4}";
    sync(w, { offline: true });
    edited(w, (c) => void (c.props.find((p) => p.name === "size")!.only = { code: ["lg"] }));
    const rounds = sync(w);
    expect(w.figma!.properties.find((p) => p.name === "Size")!.options).toEqual(["Sm", "Md"]);
    expect(w.figma!.variants).toHaveLength(6);
    expect(rounds[0]!.notCarried.figma).toContain('size: the contract keeps the option "lg" in code alone, so Figma is not given it');
    expect(settled(rounds.at(-1)!)).toBe(true);
    expect([looks(rounds.at(-1)!).length, looks(rounds.at(-1)!).every((d) => d.result === "match")]).toEqual([9 * FIELDS - 3, true]);
    expect(said(w, "look/size=lg/default/root/padding-top")).toBe("{space-4}");
  });

  it("is checked where the contract is read: a side, options that are there, and a resting option both sides have", () => {
    const tone = (only: unknown, more: object = {}) => ({ name: "tone", type: { enum: ["a", "b", "c"] }, default: "a", only, ...more });
    const check = (props: unknown[], when?: unknown) => validateContract({ contract: 1, id: "ui.x", name: "X", bindings: {}, states: [], props, anatomy: { root: {} }, ...(when ? { when } : {}) });
    expect([check([tone("code")]), check([tone("figma")]), check([tone({ code: ["b"], figma: ["c"] })]), check([{ name: "label", type: "text", only: "figma" }])]).toEqual([[], [], [], []]);
    expect(check([tone("both")])).toEqual(['props.tone.only: must be "code", "figma", or the options kept on each side, as { "code": [...], "figma": [...] }']);
    expect(check([{ name: "label", type: "text", only: { code: ["a"] } }])).toEqual(["props.label.only: only an enum can keep some of its options on one side"]);
    expect(check([tone({ code: ["z"] })])).toEqual(['props.tone.only: "z" is not one of the options']);
    expect(check([tone({ code: ["b"], figma: ["b"] })])).toEqual(['props.tone.only: "b" is kept on both sides, which is on neither']);
    expect(check([tone({ code: ["a"] })])).toEqual(['props.tone.only: "a" is the option the prop rests at (its default, or its first option), and both sides need that one']);
    // A rule that names what is kept in code and what is kept in Figma holds nowhere: no side shows the two together.
    const kind = { name: "kind", type: { enum: ["x", "y"] }, only: "figma" };
    const rule = (cond: object) => [{ if: cond, set: { root: { "padding-top": "4px" } } }];
    expect([check([tone("code"), kind], rule({ tone: "b" })), check([tone("code"), kind], rule({ tone: "a", kind: "y" }))]).toEqual([[], []]);
    expect(check([tone("code"), kind], rule({ tone: "b", kind: "y" }))).toEqual(["when[0].if: holds in no combination: it names what is kept in code together with what is kept in Figma"]);
  });

  it("lays out each side's combinations and not their product, and says both where they pass the limit", () => {
    const options = (letter: string, count: number) => Array.from({ length: count }, (_, i) => `${letter}${i}`);
    const prop3 = (name: string, count: number, only?: "code" | "figma") => ({ name, type: { enum: options(name.charAt(0), count) }, ...(only ? { only } : {}) });
    const big: Contract = { contract: 1, id: "ui.big", name: "Big", bindings: {}, props: [prop3("tone", 20, "code"), prop3("shape", 20), prop3("size", 11, "figma")], states: ["hover"], anatomy: { root: { styles: { "padding-top": "4px" } } } };
    const run = (contract: Contract) => evaluate({ contract, base: emptyBase(contract.id), naming, disabledProp: "disabled", code: null, figma: null, unread: { code: "not read", figma: "not read" } });
    // 400 in code and 220 in Figma, 20 of them the same, each at rest and hovered: 8,800 as a product.
    expect([run(big).tooMany, cells(run(big).space!).length, new Set(cells(run(big).space!).map(cellKey)).size]).toEqual([undefined, 1200, 1200]);
    const more = run({ ...big, props: [...big.props, prop3("kind", 16, "code")] });
    expect(more.tooMany).toBe("it has 13200 combinations of options and states (in code tone 20 × shape 20 × kind 16, in Figma shape 20 × size 11, each at rest and in 1 state), and the limit is 6000");
  });
});

describe("a default code does not write (0055)", () => {
  const unwritten = (bare?: string) => {
    const w = world();
    w.code.props[0] = prop("size", "enum", { options: ["sm", "md"] });
    w.theme = { ...w.theme, pad: { ...w.theme.pad, xl: "{space-4}" }, ...(bare === undefined ? {} : { bare }) };
    return w;
  };
  const size = (w: World) => w.contract.props.find((one) => one.name === "size")!.default;
  const about = (e: Evaluation) => e.decisions.find((d) => d.address === "props/size/default")!;
  it("is the option the component looks like with the prop left out: the contract takes it, and Figma's set rests there", () => {
    const w = unwritten("md");
    const rounds = sync(w);
    expect([size(w), w.figma!.properties.find((p) => p.name === "Size")!.default, settled(rounds.at(-1)!), sync(w).length]).toEqual(["md", "Md", true, 1]);
    expect(about(sync(w)[0]!)).toMatchObject({ result: "match", values: { contract: "md", code: "md", figma: "md" } });
    // Left out it looks like the first option: that one is the default, and it is no longer only taken for one.
    const first = unwritten();
    sync(first);
    expect([size(first), about(sync(first)[0]!).cant]).toEqual(["sm", {}]);
  });
  it("is the word for the prop left out where the component, left alone, looks like none of its options (0263): the set rests there", () => {
    const w = unwritten("xl");
    const rounds = sync(w);
    const figma = w.figma!.properties.find((p) => p.name === "Size")!;
    expect([size(w), w.contract.props.find((one) => one.name === "size")!.type, figma.default, settled(rounds.at(-1)!), about(sync(w)[0]!).cant]).toEqual(["none", { enum: ["none", "sm", "md"] }, "None", true, {}]);
  });
  it("follows code where the contract was written before the default could be seen: code says it now, and nobody said otherwise", () => {
    const w = unwritten("xl");
    sync(w);
    w.theme = { ...w.theme, bare: "md" };
    const rounds = sync(w);
    expect([size(w), w.figma!.properties.find((p) => p.name === "Size")!.default, rounds[0]!.decisions.filter((d) => d.action === "conflict")]).toEqual(["md", "Md", []]);
  });
});

describe("a contract that says how far it reaches (0056)", () => {
  const looks = (e: Evaluation) => e.decisions.filter((d) => d.address.startsWith("look/"));
  const rounded = () => {
    const w = world();
    w.code.props.push(prop("round", "enum", { options: ["no", "yes"], default: "no" }));
    return w;
  };
  const HELD = 'the contract holds 9 of its 12 combinations of options and states: those with at most 1 prop away from rest ("reach": 1)';
  const BEYOND = '3 of the set\'s 12 variants have more than 1 prop away from rest, and the contract does not reach them ("reach": 1)';

  it("holds the combinations within reach and no other, and makes no set in Figma that would have more than it reaches", () => {
    const w = rounded();
    w.contract.reach = 1;
    const first = sync(w).at(-1)!;
    // A set has every combination of its properties: four here, and the contract reaches three. So none is made, and it is said.
    expect([w.figma, first.ops, first.problems]).toEqual([null, [], ['a set has every combination of its properties, 4 here, and the contract reaches 3 of them ("reach": 1). Keep in code what Figma need not have: "only": "code" on the prop in the contract, or its name in the setup file (code.attributes), which leaves it out of every contract']]);
    // Rest is the medium button that is not round. The small round one is two props away: in no rule and in no comparison.
    expect([w.contract.reach, cells(first.space!).filter((cell) => cell.state === "default").map((cell) => `${cell.values.size} ${cell.values.round}`)]).toEqual([1, ["sm no", "md no", "md yes"]]);
    expect([looks(first).some((d) => d.address.includes("round=yes,size=sm")), looks(first).filter((d) => d.cant.code !== undefined).length, first.notCarried.code.includes(HELD)]).toEqual([false, 0, true]);
    expect(w.contract.when).toContainEqual({ if: { round: "yes" }, set: { root: radii("{space-4}") } });
    // With the prop kept in code (0054) Figma has the sizes alone, all within reach, and the set is drawn.
    edited(w, (contract) => void (contract.props.find((one) => one.name === "round")!.only = "code"));
    const last = sync(w).at(-1)!;
    expect([settled(last), last.problems, w.figma!.variants.length, w.figma!.properties.map((p) => p.name).sort()]).toEqual([true, [], 6, ["Children", "Size", "State"]]);
    expect([looks(last).every((d) => d.result === "match"), sync(w).length]).toEqual([true, 1]);
  });

  it("counts a step only where code has the option: a set with a prop kept in Figma is held whole, and drawn", () => {
    const w = world();
    w.contract.reach = 1;
    w.contract.props.push({ name: "fallback", type: { enum: ["text", "icon"] }, default: "text", only: "figma" });
    const last = sync(w).at(-1)!;
    // The small one with an icon is two of Figma's properties away from rest, and one of code's props: nothing more is mounted for it.
    expect([last.problems, settled(last), w.figma!.variants.length, cells(last.space!).filter((cell) => cell.state === "default").length]).toEqual([[], true, 12, 4]);
    expect([last.notCarried.code.some((line) => line.startsWith("the contract holds")), last.notCarried.figma.some((line) => line.includes("does not reach them"))]).toEqual([false, false]);
  });

  it("leaves a set's variants beyond its reach alone, says how many there are, and reads nothing from them", () => {
    const w = rounded();
    sync(w);
    expect(w.figma!.variants).toHaveLength(12);
    const before = JSON.stringify(w.figma!.variants.filter((v) => v.values.Size === "Sm" && v.values.Round === "Yes"));
    edited(w, (contract) => void (contract.reach = 1));
    // A designer's change beyond the reach is not read: it is in none of the contract's combinations.
    const far = w.figma!.variants.find((v) => v.values.Size === "Sm" && v.values.Round === "Yes" && v.values.State === "Default")!;
    w.figma = simulate(w.figma, [{ op: "look", tokens: {}, variants: [{ nodeId: far.nodeId, layers: [{ path: [], set: corners(2) }] }] }], id, w.file);
    const rounds = sync(w);
    const last = rounds.at(-1)!;
    expect([rounds.flatMap((e) => e.ops), settled(last), w.figma!.variants.length]).toEqual([[], true, 12]);
    expect(JSON.stringify(w.figma!.variants.filter((v) => v.values.Size === "Sm" && v.values.Round === "Yes"))).not.toBe(before);
    expect([last.notCarried.code.includes(HELD), last.notCarried.figma.includes(BEYOND)]).toEqual([true, true]);
    expect(looks(last).some((d) => d.address.includes("round=yes,size=sm"))).toBe(false);
  });

  it("counts the combinations within reach against the limit, and says the reach where they still pass it", () => {
    const options = (letter: string, count: number) => Array.from({ length: count }, (_, i) => `${letter}${i}`);
    const props = [["tone", 20], ["shape", 20], ["size", 11]].map(([name, count]) => ({ name: name as string, type: { enum: options((name as string).charAt(0), count as number) } }));
    const big: Contract = { contract: 1, id: "ui.big", name: "Big", bindings: {}, props, states: ["hover"], reach: 2, anatomy: { root: { styles: { "padding-top": "4px" } } } };
    const at = (contract: Contract) => evaluate({ contract, base: emptyBase(contract.id), naming, disabledProp: "disabled", code: null, figma: null, unread: { code: "not read", figma: "not read" } });
    // None away: 1. One: 19 + 19 + 10. Two: 19 x 19 + 19 x 10 + 19 x 10. Each at rest and in one state.
    expect([at(big).tooMany, cells(at(big).space!).length]).toEqual([undefined, (1 + 48 + 741) * 2]);
    expect(at({ ...big, reach: 3 }).tooMany).toBe("it has 8800 combinations of options and states (tone 20 × shape 20 × size 11, each at rest and in 1 state, with at most 3 props away from rest), and the limit is 6000");
  });
});

describe("a part kept on one side (0057)", () => {
  const looks = (e: Evaluation, part: string) => e.decisions.filter((d) => d.address.startsWith("look/") && d.address.includes(`/${part}/`));
  const LINE = { left: "{space-1}", right: "{space-1}", bottom: "0px" };

  it("kept in code: Figma is not given the part and has no word on it, and code is held to the contract as before", () => {
    const w = world();
    w.theme.line = LINE;
    sync(w, { offline: true });
    edited(w, (c) => void (c.anatomy!.root.parts!.after!.only = "code"));
    const rounds = sync(w);
    const last = rounds.at(-1)!;
    // The set is drawn with the label alone, in every variant.
    expect([w.figma!.variants.length, w.figma!.variants.every((v) => v.layer!.children.length === 1), settled(last), last.problems]).toEqual([6, true, true, []]);
    expect(last.notCarried.figma).toContain("after: the contract keeps this part in code alone, so Figma is not given it");
    expect([looks(last, "after").length > 0, looks(last, "after").every((d) => d.result === "match" && d.sides.join() === "contract,code")]).toEqual([true, true]);
    // A change in code still reaches the contract, and nothing goes to Figma for it.
    w.theme.line = { ...LINE, bottom: "{space-1}" };
    const moved = sync(w);
    expect([w.contract.anatomy!.root.parts!.after!.styles!.bottom, moved.flatMap((e) => e.ops), settled(moved.at(-1)!)]).toEqual(["{space-1}", [], true]);
  });

  it("kept in code: an order that names the part is Figma's where the parts it has stand in their own order (0251)", () => {
    const w = world();
    w.theme.line = LINE;
    sync(w, { offline: true });
    edited(w, (c) => void (c.anatomy!.root.parts!.after!.only = "code"));
    sync(w);
    // The contract names both parts, in another order than they are written: Figma, with the label alone, is that order.
    edited(w, (c) => void (c.anatomy!.root.styles = { ...c.anatomy!.root.styles, "z-order": "after children" }));
    const order = sync(w)[0].decisions.filter((d) => d.address.endsWith("/root/z-order") && d.sides.includes("figma"));
    // Code reads its own order and differs, as the contract was changed alone.
    expect([order.length > 0, order.filter((d) => d.values.figma !== d.values.contract)]).toEqual([true, []]);
  });

  it("kept in Figma: code is not asked for the part, and a designer's change to it goes to the contract alone", () => {
    const w = world();
    w.theme.line = LINE;
    sync(w);
    // Code drops the element. Kept in Figma, the part is Figma's alone from then on.
    delete w.theme.line;
    edited(w, (c) => void (c.anatomy!.root.parts!.after!.only = "figma"));
    const rounds = sync(w);
    const last = rounds.at(-1)!;
    expect([settled(last), rounds.flatMap((e) => e.edits), rounds.flatMap((e) => e.ops)]).toEqual([true, [], []]);
    expect(last.notCarried.code).toContain("after: the contract keeps this part in Figma alone, so code is not given it");
    expect([looks(last, "after").length > 0, looks(last, "after").every((d) => d.result === "match" && d.sides.join() === "contract,figma")]).toEqual([true, true]);
    const op: LookOp = { op: "look", tokens: {}, variants: [{ nodeId: variant(w, "Sm", "Default").nodeId, layers: [{ path: ["after"], set: { height: 5 } }] }] };
    w.figma = simulate(w.figma, [op], id, w.file);
    const dragged = sync(w);
    expect([dragged.flatMap((e) => e.edits), settled(dragged.at(-1)!), JSON.stringify(w.contract.when).includes('"after":{"height":"5px"}')]).toEqual([[], true, true]);
  });
});

describe("a variable the setup file names for a token (0058)", () => {
  it("binds a token to the kit's own variable, makes none beside it, and reads it back as the token", () => {
    const w = world();
    const kit = [{ id: "K:1", name: "Spacing/1", type: "FLOAT" as const }, { id: "K:2", name: "Spacing/2", type: "FLOAT" as const }];
    w.file = withTokens({ ...w.file, variables: kit }, { "Spacing/*": "space-*" });
    const rounds = sync(w);
    const names = w.file.variables.map((one) => one.name);
    expect([settled(rounds.at(-1)!), names.includes("space-1"), names.includes("space-2"), names.includes("radius-md")]).toEqual([true, false, false, true]);
    expect(variant(w, "Sm", "Default").layer!.bound).toMatchObject({ paddingTop: "K:1", gap: "K:2" });
    // Without the line the same file reads as another token, and nothing agrees with code.
    w.file = { ...w.file, variables: w.file.variables.map((one) => (one.id.startsWith("K:") ? { id: one.id, name: one.name, type: one.type } : one)) };
    expect(sync(w).at(-1)!.decisions.some((d) => d.result === "differs" && d.address.endsWith("/gap"))).toBe(true);
  });
});

describe("a variable code has no token for (0061)", () => {
  // Code gives its corners plain, and a designer puts a variable on every corner in Figma.
  const bind = (radius: string, variable: string, worth?: number) => {
    const w = world();
    w.theme.radius = radius;
    sync(w);
    w.file.variables.push({ id: `V:${variable}`, name: variable, type: "FLOAT" });
    for (const one of w.figma!.variants) Object.assign(one.layer!, { bound: { ...one.layer!.bound, ...Object.fromEntries(Object.keys(corners(0)).map((key) => [key, `V:${variable}`])) }, values: { ...one.layer!.values, ...(worth === undefined ? {} : corners(worth)) } });
    return w;
  };
  const LINE = "24 values that Figma holds as a variable code has no token for (corner-max) are compared by what the variable is worth there";

  it("is compared by what it is worth on its layer: the same worth as the contract's plain value is a match, and it is said once", () => {
    const w = bind("6px", "corner-max");
    const [read, more] = sync(w);
    expect([differing(read!), read!.ops, read!.edits, more]).toEqual([[], [], [], undefined]);
    expect(read!.notCarried.figma).toEqual([LINE]);
    expect(JSON.stringify(w.contract)).not.toContain("corner-max");
    // Read again, it is the same: the last agreed copy took the worth, and the variable stays on the layer.
    expect([differing(sync(w)[0]!), variant(w, "Md", "Default").layer!.bound.topLeftRadius]).toEqual([[], "V:corner-max"]);
  });

  it("stays as it was for a variable of another worth, for one code has a token for, and where code was not read", () => {
    const radii = (e: Evaluation) => e.decisions.filter((d) => d.result === "differs" && d.address.includes("radius")).map((d) => d.values.figma);
    const other = sync(bind("6px", "corner-max", 9))[0]!;
    expect([radii(other).length, new Set(radii(other)), other.notCarried.figma]).toEqual([24, new Set(["{corner-max}"]), []]);
    // radius-md is a token of code's, worth 8px: code could have written it, so the two differ.
    const known = sync(bind("8px", "radius-md"))[0]!;
    expect([radii(known).length, new Set(radii(known)), known.notCarried.figma]).toEqual([24, new Set(["{radius-md}"]), []]);
    const blind = sync(bind("6px", "corner-max"), { noBrowser: "no browser was found" })[0]!;
    expect([radii(blind).length, new Set(radii(blind)), blind.notCarried.figma]).toEqual([24, new Set(["{corner-max}"]), []]);
  });
});

describe("a component that is not displayed in one combination (0070)", () => {
  it("counts no difference for the variant Figma cannot hide, says so once, and writes it once", () => {
    const w = world();
    w.theme.gone = "md";
    const rounds = sync(w);
    const last = rounds.at(-1)!;
    expect([differing(last), last.problems]).toEqual([[], []]);
    expect(last.notCarried.figma.filter((line) => line.includes("cannot be hidden"))).toEqual(["3 combinations where the component is not displayed are drawn shown: a variant's own frame cannot be hidden in Figma"]);
    // Read again, nothing is written and nothing differs.
    const [again, more] = sync(w);
    expect([differing(again!), again!.ops, again!.problems, more]).toEqual([[], [], [], undefined]);
  });
});

describe("a layer Figma hides (0273)", () => {
  it("has no word on its size: a width it kept while hidden moves nothing", () => {
    const w = synced();
    for (const one of w.figma!.variants) Object.assign(one.layer!.children[0]!, { values: { ...one.layer!.children[0]!.values, display: "none", width: 205 } });
    const [first] = sync(w);
    const said = first!.decisions.filter((d) => d.action === "write" && d.to.includes("contract")).map((d) => d.address.split(".").pop() ?? d.address);
    expect([said.some((at) => at.endsWith("display")), said.some((at) => at.endsWith("width"))]).toEqual([true, false]);
  });
});

describe("a limit of lines on a text as wide as its words (0215)", () => {
  it("is the contract's word where the contract has it, and nothing is written to Figma for it", () => {
    const wrote = (uncut?: number) => {
      const w = synced();
      for (const one of w.figma!.variants) Object.assign(one.layer!.children[0]!, uncut === undefined ? {} : { uncut });
      edited(w, (c) => void (c.anatomy!.root.parts!.children!.styles!["line-clamp"] = "1"));
      return JSON.stringify(sync(w)[0]!.ops).includes('"maxLines":1');
    };
    expect([wrote(), wrote(1), wrote(2)]).toEqual([true, false, true]);
  });
});

describe("a layer named by its path (0059)", () => {
  const deep = (c: Contract) => void (c.anatomy!.root.parts!.children!.bindings = { ...c.anatomy!.root.parts!.children!.bindings, figma: { layer: "wrap/children" } });
  const LINE = 'children: its layer is named by a path ("wrap/children"), and the tool makes no layer at a path. Draw it in Figma first';

  it("reads and writes the layer at the end of the path, and leaves the layers on the way alone", () => {
    const w = synced();
    const said = (e: Evaluation) => e.decisions.filter((d) => d.address.includes("/children/")).map((d) => d.result).join();
    const before = said(sync(w)[0]!);
    // A designer puts the label in a frame of its own, and the contract says where it now is.
    for (const one of w.figma!.variants) one.layer!.children = [{ name: "wrap", type: "frame", values: { ...one.layer!.values }, cant: {}, bound: {}, extra: [], children: one.layer!.children }];
    edited(w, deep);
    const [read, more] = sync(w);
    expect([read!.ops, differing(read!), read!.problems, more]).toEqual([[], [], [], undefined]);
    expect(read!.notCarried.figma).toEqual(['layer "wrap" has no part in the contract']);
    expect([said(read!) === before, before.includes("match"), before.includes("differs")]).toEqual([true, true, false]);
    // A change in the contract goes to the layer at the end.
    edited(w, (c) => void (c.anatomy!.root.parts!.children!.styles!["font-size"] = "20px"));
    const wrote = sync(w);
    const inner = (size: string) => variant(w, size, "Default").layer!.children[0]!;
    // Code's own size is a person's to change, so the run still has that line; Figma has nothing left to write.
    expect([wrote.at(-1)!.ops, inner("Md").name, inner("Md").children.map((child) => [child.name, child.values.fontSize]), inner("Md").values]).toEqual([[], "wrap", [["children", 20]], variant(w, "Md", "Default").layer!.values]);
  });

  it("reads and writes a root inside the variant, and leaves the variant's own frame and what else is in it alone (0254)", () => {
    const w = synced();
    const before = sync(w)[0]!.decisions.map((d) => d.result).join();
    // A kit's variant is a row: the component's box in it, and a label of the kit's own beside it.
    for (const one of w.figma!.variants) {
      one.layer!.children = [{ ...one.layer!, name: "box", values: { ...one.layer!.values }, children: one.layer!.children }, { name: "Label", type: "text", values: {}, cant: {}, bound: {}, extra: [], children: [] }];
      one.layer!.values = { ...one.layer!.values, paddingTop: 9, itemSpacing: 7 };
    }
    edited(w, (c) => void (c.anatomy!.root.bindings = { ...c.anatomy!.root.bindings, figma: { layer: "box" } }));
    const [read, more] = sync(w);
    expect([read!.ops, differing(read!), read!.problems, read!.notCarried.figma, read!.decisions.map((d) => d.result).join() === before, more]).toEqual([[], [], [], [], true, undefined]);
    // A change to the root goes to the box; the row keeps its own.
    edited(w, (c) => void (c.anatomy!.root.styles!["padding-top"] = "6px"));
    sync(w);
    const md = variant(w, "Md", "Default").layer!;
    expect([md.values.paddingTop, md.values.itemSpacing, md.children.map((one) => [one.name, one.values.paddingTop])]).toEqual([9, 7, [["box", 6], ["Label", undefined]]]);
    // A variant with no such layer is written nothing, and its values are said not to compare.
    md.children = md.children.filter((one) => one.name !== "box");
    const gone = sync(w);
    expect([gone.flatMap((e) => e.ops), md.values.paddingTop, gone.at(-1)!.decisions.find((d) => d.address === "look/size=md/default/root/padding-top")!.cant.figma]).toEqual([[], 9, 'Figma has no layer "box"']);
  });

  it("reads and writes the one shown of layers a kit shows one at a time for a part, and leaves the hidden one alone (0257)", () => {
    const w = synced();
    const said = (e: Evaluation) => e.decisions.filter((d) => d.address.includes("/children/")).map((d) => d.result).join();
    const before = said(sync(w)[0]!);
    // A kit draws the label twice and hides one of the two, which differs.
    for (const one of w.figma!.variants) {
      const label = one.layer!.children.find((child) => child.name === "children")!;
      one.layer!.children = [{ ...label, name: "Text / off", values: { ...label.values, display: "none", fontSize: 30 } }, { ...label, name: "Text / on" }, ...one.layer!.children.filter((child) => child !== label)];
    }
    edited(w, (c) => void (c.anatomy!.root.parts!.children!.bindings = { ...c.anatomy!.root.parts!.children!.bindings, figma: { layer: "Text / off | Text / on" } }));
    const [read, more] = sync(w);
    expect([read!.ops, differing(read!), read!.problems, said(read!) === before, more]).toEqual([[], [], [], true, undefined]);
    edited(w, (c) => void (c.anatomy!.root.parts!.children!.styles!["font-size"] = "20px"));
    sync(w);
    const md = variant(w, "Md", "Default").layer!;
    expect(md.children.slice(0, 2).map((one) => [one.name, one.values.fontSize, one.values.display])).toEqual([["Text / off", 30, "none"], ["Text / on", 20, "shown"]]);
  });

  it("takes a layer that has the whole name, slashes and all, as that layer: it is read, and a change goes to it", () => {
    const w = synced();
    const said = (e: Evaluation) => e.decisions.filter((d) => d.address.includes("/children/")).map((d) => d.result).join();
    const before = said(sync(w)[0]!);
    // A kit names its layers with slashes ("Icons / check"). The contract names the layer as Figma does.
    for (const one of w.figma!.variants) one.layer!.children.find((child) => child.name === "children")!.name = "Text / label";
    edited(w, (c) => void (c.anatomy!.root.parts!.children!.bindings = { ...c.anatomy!.root.parts!.children!.bindings, figma: { layer: "Text / label" } }));
    const [read, more] = sync(w);
    expect([read!.ops, differing(read!), read!.problems, read!.notCarried.figma, said(read!) === before, more]).toEqual([[], [], [], [], true, undefined]);
    edited(w, (c) => void (c.anatomy!.root.parts!.children!.styles!["font-size"] = "20px"));
    const wrote = sync(w);
    expect([wrote.at(-1)!.ops, wrote.at(-1)!.problems, variant(w, "Md", "Default").layer!.children.map((child) => [child.name, child.values.fontSize])]).toEqual([[], [], [["Text / label", 20]]]);
  });

  it("makes no layer at a path: in a new set the part is not drawn, and a line says so", () => {
    const w = world();
    sync(w, { offline: true });
    edited(w, deep);
    const rounds = sync(w);
    expect(rounds.at(-1)!.problems).toEqual([LINE]);
    expect([w.figma!.variants.length, w.figma!.variants.every((one) => one.layer!.children.length === 0), rounds.length < 4]).toEqual([6, true, true]);
  });

  it("makes a missing layer under a layer at a path that is there", () => {
    const w = world();
    const card = (inner: object): Contract => ({ contract: 1, id: "ui.card", name: "Card", bindings: {}, props: [{ name: "size", type: { enum: ["sm", "md"] }, default: "md" }], states: [], anatomy: { root: { styles: { "padding-top": "4px" }, parts: { box: { styles: { "flex-direction": "row" }, ...inner } } } } });
    let drawn: string[] = [];
    const rounds = () => {
      let last: Evaluation | undefined;
      for (let round = 0; round < 4; round++) {
        last = evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: null, figma: w.figma, createFigma: !w.figma, unread: { code: "the contract names no component in code" }, file: w.file, drawn });
        expect(last.errors).toEqual([]);
        if (last.contract === w.contract && !last.ops.length) break;
        [w.contract, w.base] = [last.contract, { ...w.base, relayed: { ...w.base.relayed, ...last.relays } }];
        if (last.ops.length) [w.figma, drawn] = [simulate(w.figma, last.ops, id, w.file), last.drawn];
      }
      return last!;
    };
    w.contract = card({});
    rounds();
    // A designer puts the box in a frame of its own. The contract follows, and gets a text in the box.
    for (const one of w.figma!.variants) one.layer!.children = [{ name: "wrap", type: "frame", values: { ...one.layer!.values }, cant: {}, bound: {}, extra: [], children: one.layer!.children }];
    w.contract = { ...card({ bindings: { figma: { layer: "wrap/box" } }, parts: { label: { text: "Hi" } } }), bindings: w.contract.bindings };
    const end = rounds();
    const tree = w.figma!.variants.map((one) => one.layer!.children.map((wrap) => [wrap.name, wrap.children.map((box) => [box.name, box.children.map((label) => [label.name, label.type, label.characters])])]));
    expect([end.problems, new Set(tree.map((one) => JSON.stringify(one))).size, tree[0]]).toEqual([[], 1, [["wrap", [["box", [["label", "text", "Hi"]]]]]]]);
  });
});
