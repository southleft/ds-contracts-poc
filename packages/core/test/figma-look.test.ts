import { describe, expect, it } from "vitest";
import { BOX_FIELDS, RADII, SIDE_COLORS, STATE_AXIS, TEXT_FIELDS, WIDTHS, cellKey, cells, lookAddr } from "../src/index";
import type { Anatomy, FigmaFile, FigmaNames, FigmaSet, LayerWrite, LookOp, Op, RawLayer, RawToken, Space } from "../src/index";
import { AXIS, figmaLook, planLook, proposeFromFigma, styleFor, tokenOf, unaliased, withTokens } from "../src/figma-look";
import { counter, simulate } from "./sim";

const rgb = (r: number, g: number, b: number, a = 1) => ({ r, g, b, a });
const layer = (name: string, type: RawLayer["type"], values: RawLayer["values"] = {}, more: Partial<RawLayer> = {}): RawLayer =>
  ({ name, type, values, cant: {}, bound: {}, extra: [], children: [], ...more });
const axes = (...list: [string, string, Record<string, string>][]): FigmaNames =>
  ({ axes: new Map(list.map(([key, label, options]) => [key, { label, options: new Map(Object.entries(options)) }])), props: new Map() });
/** How many values a box and a text carry. */
const [B, T] = [BOX_FIELDS.length, TEXT_FIELDS.length];
const pads = { paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0 };
/** A layer in its frame's layout has no place of its own. */
const flow = { top: "auto", right: "auto", bottom: "auto", left: "auto" };
/** What an auto layout has from the start: its items at the start, along and across. */
const laid = { justify: "flex-start", align: "flex-start", wrap: "nowrap", lineGap: 0, columns: "none", width: "hug", height: "hug", ...flow, ...pads };
/** The smallest and largest size a new frame may have: none. */
const limits = { minWidth: 0, minHeight: 0, maxWidth: "none", maxHeight: "none", outlineWidth: 0, outlineColor: null, outlineOffset: 0, outlineStyle: "solid", clip: "visible", gradient: "none" };
/** A border of one color, with no dashes. */
const plainEdge = { strokeTop: "auto", strokeRight: "auto", strokeBottom: "auto", strokeLeft: "auto", strokeStyle: "solid" };
/** A frame's four border weights, and its four corner radii, each at one number. And the same as the contract's fields. */
const weights = (n: number) => ({ strokeTopWeight: n, strokeRightWeight: n, strokeBottomWeight: n, strokeLeftWeight: n });
const corners = (n: number) => ({ topLeftRadius: n, topRightRadius: n, bottomRightRadius: n, bottomLeftRadius: n });
const widths = (value: string) => Object.fromEntries(WIDTHS.map((field) => [field, value]));
const radii = (value: string) => Object.fromEntries(RADII.map((field) => [field, value]));
const box = { ...laid, ...limits, direction: "row", align: "center", gap: 8, paddingRight: 12.004, height: 40.004, minWidth: 64, maxWidth: 320, fill: rgb(37, 99, 235), stroke: rgb(15, 23, 42, 0.1599999964237213), ...plainEdge, ...weights(1), ...corners(6), shadow: "0px 4px 12px 0px #0f172a/16%", opacity: 1, turn: 0, display: "shown" };
const text = { color: rgb(255, 255, 255), fontFamily: "Inter", fontSize: 14, fontWeight: 500, fontSlant: "normal", lineHeight: 20, letterSpacing: -0.2800000011920929, textCase: "uppercase", textDecoration: "underline", textAlign: "center", leadingTrim: "cap alphabetic", maxLines: 2, width: "fill", height: "hug", ...flow, opacity: 0.4000000059604645, display: "shown" };
/** A text layer as it is first made, without its weight. */
const bare = { color: rgb(0, 0, 0), fontFamily: "Inter", fontSize: 12, lineHeight: "normal", letterSpacing: 0, textCase: "none", textDecoration: "none", textAlign: "left", leadingTrim: "normal", maxLines: "none", width: "hug", height: "hug", ...flow, opacity: 1, display: "shown" };
/** A button with a label, and an icon box that holds a glyph. In Figma: Size by State, a text and a true/false property. */
const parts: Anatomy = {
  root: { parts: { label: { text: { prop: "children" } }, icon: { visible: { prop: "icon" }, bindings: { figma: { layer: "Icon box" } }, parts: { glyph: { text: "×" } } } } },
};
const names = axes(["size", "Size", { sm: "Small", md: "Medium" }], [STATE_AXIS, "State", { default: "Default", hover: "Hover" }]);
const create: Op = {
  op: "create",
  name: "Button",
  axes: [{ property: "Size", options: ["Small", "Medium"], default: "Medium" }, { property: "State", options: ["Default", "Hover"], default: "Default" }],
  props: [{ name: "Label", kind: "TEXT", default: "Label" }, { name: "Icon", kind: "BOOLEAN", default: false }],
};

describe("tokens and font styles", () => {
  it("takes a variable for the token the setup file names, where the variable has no code syntax of its own (0058)", () => {
    const one = (name: string, syntax?: string) => ({ id: name, name, type: "FLOAT" as const, ...(syntax === undefined ? {} : { syntax }) });
    const file = { fonts: {}, variables: [one("Spacing/2"), one("Spacing/Wide/2"), one("Colors/Accent/9"), one("Radius/2", "var(--corner-2)"), one("Radius/3", "$radius-3"), one("Other/1")] };
    // The first line that fits counts, the star is any text without a slash, and a variable's own code syntax comes first.
    const table = { "Colors/Accent/9": "indigo-9", "Colors/*/9": "nine-of-*", "Spacing/*": "space-*", "Radius/*": "radius-*" };
    expect(withTokens(file, table).variables.map(tokenOf)).toEqual(["space-2", "Spacing-Wide-2", "indigo-9", "corner-2", "radius-3", "Other-1"]);
    expect([withTokens(file).variables, withTokens(file, table).fonts]).toEqual([file.variables, file.fonts]);
  });

  it("names a variable's token from its web syntax, else from its own name", () => {
    expect(tokenOf({ id: "V:1", name: "Space/2", syntax: "var(--space-2)", type: "FLOAT" })).toBe("space-2");
    expect(tokenOf({ id: "V:2", name: "color/brand/strong", type: "COLOR" })).toBe("color-brand-strong");
    expect(tokenOf({ id: "V:4", name: "Typography/Font family/text", type: "STRING" })).toBe("Typography-Font-family-text");
    expect(tokenOf({ id: "V:3", name: "radius/md", syntax: "$radius-md", type: "FLOAT" })).toBe("radius-md");
  });
  it("picks the style a font has for a weight", () => {
    const all = ["Thin", "ExtraLight", "Light", "Regular", "Medium", "Semi Bold", "Bold", "Extra Bold", "Black"];
    expect([100, 200, 300, 400, 500, 600, 700, 800, 900].map((weight) => styleFor(weight, all))).toEqual(all);
    expect([styleFor(600, ["Regular", "SemiBold", "Semi Bold"]), styleFor(600, ["Regular", "Bold"]), styleFor(450, all)]).toEqual(["Semi Bold", undefined, undefined]);
    // Other foundries' names (0387): Avenir comes in Book, Roman, Medium, Heavy and Black.
    expect([400, 800, 700].map((weight) => styleFor(weight, ["Light", "Book", "Roman", "Medium", "Heavy", "Black"]))).toEqual(["Roman", "Heavy", undefined]);
    // An italic is a style too: plain "Italic" at the regular weight, and the weight's name before it at any other.
    const slanted = ["Regular", "Italic", "Bold", "Bold Italic", "SemiBold Italic"];
    expect([400, 700, 600, 500].map((weight) => styleFor(weight, slanted, true))).toEqual(["Italic", "Bold Italic", "SemiBold Italic", undefined]);
  });
});

describe("figmaLook: the values of a layer", () => {
  const anatomy: Anatomy = { root: { parts: { label: { text: { prop: "children" } } } } };
  const file: FigmaFile = { variables: [{ id: "V:1", name: "space/2", type: "FLOAT" }, { id: "V:2", name: "Brand", syntax: "var(--color-brand)", type: "COLOR" }], fonts: {} };
  /** Reads a single component, with its two layers changed as given. A value that could not be read shows as "! reason". */
  const read = (root: Partial<RawLayer> = {}, label: Partial<RawLayer> = {}) => {
    const tree = layer("Chip", "frame", box, { children: [layer("label", "text", text, label)], ...root });
    const set: FigmaSet = { nodeId: "1:1", name: "Chip", type: "COMPONENT", properties: [], variants: [{ nodeId: "1:1", values: {}, layer: tree }] };
    const look = figmaLook(set, axes(), anatomy, { props: [], states: [] }, file);
    return { look, at: (where: string) => look.facts.get(`look/-/default/${where}`) ?? `! ${look.cant.get(`look/-/default/${where}`)}` };
  };

  it("reads every field of a frame and of a text, in the one way values are written", () => {
    const { look } = read();
    const sides = (part: string) => Object.keys(flow).map((side) => `${part}/${side}: auto`);
    expect([...look.facts].map(([address, value]) => `${address.replace("look/-/default/", "")}: ${value}`)).toEqual([
      "root/flex-direction: row", "root/justify-content: flex-start", "root/align-items: center", "root/gap: 8px", "root/flex-wrap: nowrap", "root/row-gap: 0px", "root/grid-template-columns: none", "root/z-order: auto", "root/padding-top: 0px", "root/padding-right: 12px", "root/padding-bottom: 0px", "root/padding-left: 0px",
      "root/width: hug", "root/height: 40px", "root/min-width: 64px", "root/min-height: 0px", "root/max-width: 320px", "root/max-height: none", "root/shown-width: none", ...sides("root"),
      "root/background-color: #2563eb", "root/background-image: none", ...WIDTHS.map((field) => `root/${field}: 1px`), "root/border-color: #0f172a/16%", ...SIDE_COLORS.map((field) => `root/${field}: auto`), "root/border-style: solid", ...RADII.map((field) => `root/${field}: 6px`),
      "root/outline-width: 0px", "root/outline-color: transparent", "root/outline-offset: 0px", "root/outline-style: solid", "root/overflow: visible", "root/box-shadow: 0px 4px 12px 0px #0f172a/16%", "root/opacity: 1", "root/rotate: 0deg", "root/display: shown",
      "label/color: #ffffff", "label/font-family: Inter", "label/font-size: 14px", "label/font-weight: 500", "label/font-style: normal", "label/line-height: 20px", "label/letter-spacing: -0.28px",
      "label/text-transform: uppercase", "label/text-decoration-line: underline", "label/text-align: center", "label/line-clamp: 2", "label/text-box: cap alphabetic", "label/width: fill", "label/height: hug", ...sides("label"), "label/opacity: 0.4", "label/display: shown",
    ]);
    // A single component is its own one variant.
    expect([look.cant.size, look.undrawn.size, [...look.nodes]]).toEqual([0, 0, [["-/default", "1:1"]]]);
  });
  it("turns the order of shadows around: Figma draws the last one on top, CSS the first", () => {
    expect(read({ values: { ...box, shadow: "0px 0px 0px 8px #0000ff, 0px 0px 0px 4px #ff0000" } }).at("root/box-shadow")).toBe("0px 0px 0px 4px #ff0000, 0px 0px 0px 8px #0000ff");
  });
  it("reads no fill, no color and no set line height in their own words", () => {
    const { at } = read({ values: { ...box, fill: null } }, { values: { ...text, color: null, lineHeight: "normal" } });
    expect([at("root/background-color"), at("label/color"), at("label/line-height")]).toEqual(["transparent", "transparent", "normal"]);
  });
  it("reads a layer with no stroke as no border, whatever is bound, and a border of no width as no color", () => {
    const none = read({ values: { ...box, stroke: null, ...weights(3) }, bound: { strokeTopWeight: "V:1" } }).at;
    const thin = read({ values: { ...box, ...weights(0) }, bound: { stroke: "V:2" } }).at;
    for (const at of [none, thin]) expect([at("root/border-top-width"), at("root/border-left-width"), at("root/border-color")]).toEqual(["0px", "0px", "transparent"]);
    // A width bound to a token and standing at 0 is the token, with no stroke too (0274), and still no color.
    const nil = read({ values: { ...box, stroke: null, ...weights(0) }, bound: { strokeTopWeight: "V:1" } }).at;
    expect([nil("root/border-top-width"), nil("root/border-left-width"), nil("root/border-color")]).toEqual(["{space-2}", "0px", "transparent"]);
    // One side with a line is a border, and it has the border's color.
    const under = read({ values: { ...box, ...weights(0), strokeBottomWeight: 2 } }).at;
    expect([under("root/border-top-width"), under("root/border-bottom-width"), under("root/border-color")]).toEqual(["0px", "2px", "#0f172a/16%"]);
  });
  it("reads a value a variable gives as that variable's token", () => {
    const { at } = read({ bound: { gap: "V:1", fill: "V:2", stroke: "V:2", topLeftRadius: "V:404" } }, { bound: { fontWeight: "V:1" } });
    expect(["root/gap", "root/background-color", "root/border-color", "label/font-weight"].map(at)).toEqual(["{space-2}", "{color-brand}", "{color-brand}", "{space-2}"]);
    expect([at("root/border-top-left-radius"), at("root/border-top-right-radius")]).toEqual(["! it is bound to a variable that is not in this file", "6px"]);
  });
  it("holds a value to another where some of its tokens are said as the token their variable is an alias of, one step (0252)", () => {
    const alias = (id: string, name: string, of?: string): FigmaFile["variables"][number] => ({ id, name, syntax: `var(--${name})`, type: "COLOR", modes: [{ name: "Light", value: "#2563eb", ...(of ? { alias: of } : {}) }] });
    const says = unaliased({ fonts: {}, variables: [alias("V:1", "indigo-9"), alias("V:2", "accent-9", "V:1"), alias("V:3", "brand", "V:2"), alias("V:4", "slate-11"), alias("V:5", "gray-11", "V:4")] });
    // Gray is an alias of slate too, and the other value keeps gray: each token is held on its own.
    expect(says("0px 0px 0px 1px {accent-9}, 0px 1px 2px 0px {gray-11}", "0px 0px 0px 1px {indigo-9}, 0px 1px 2px 0px {gray-11}")).toBe(true);
    expect([says("{brand}", "{accent-9}"), says("{brand}", "{indigo-9}"), says("{accent-9}", "{accent-9}"), says("{accent-9}", undefined), says("8px", "9px")]).toEqual([true, false, false, false, false]);
  });
  it("gives the plugin's reason, or says that there is no value, and never guesses", () => {
    const { direction: _, ...rest } = box;
    const cant = { gap: "it has no auto layout", fill: "it has more than one fill" };
    const { look, at } = read({ values: rest, cant, bound: { gap: "V:1" } }, { values: { ...text, lineHeight: "150%" } });
    expect([at("root/gap"), at("root/background-color")]).toEqual(["! it has no auto layout", "! it has more than one fill"]);
    expect([at("root/flex-direction"), at("label/line-height")]).toEqual(["! the plugin gave no value", "! the plugin gave no value"]);
    expect(look.facts.size + look.cant.size).toBe(B + T);
  });
});

describe("figmaLook: variants and layers", () => {
  const space: Space = { props: [{ name: "size", options: ["sm", "md"], default: "md" }, { name: "tone", options: ["calm", "loud"] }], states: ["hover"] };
  const file: FigmaFile = { variables: [], fonts: {} };
  const tree = (...children: RawLayer[]) => layer("Size=Small, State=Default", "frame", box, { children });
  const variant = (nodeId: string, size: string, state: string, more: Partial<FigmaSet["variants"][number]> = {}) => ({ nodeId, values: { Size: size, State: state }, ...more });
  const read = (...variants: FigmaSet["variants"]) => figmaLook({ nodeId: "2:0", name: "Button", type: "COMPONENT_SET", properties: [], variants }, names, parts, space, file);
  const drawn = [layer("label", "text", text), layer("Icon box", "frame", box, { children: [layer("glyph", "text", text)] })];
  /** The address of one field, for the calm tone: "sm/hover/root/gap". */
  const at = (where: string, tone = "calm") => {
    const [size = "", state = "", part = "", field = ""] = where.split("/");
    return lookAddr({ values: { size, tone }, state }, part, field);
  };

  it("pairs a combination with the first variant that has its options, and says why when it cannot read one", () => {
    const look = read(
      variant("2:1", "Small", "Default", { layer: tree(...drawn) }),
      variant("2:2", "Small", "Hover", { pending: true, layer: tree() }),
      variant("2:3", "Medium", "Default"),
      variant("2:4", "Small", "Default", { layer: tree() }),
    );
    // Tone has no property in Figma, so it does not narrow the choice down.
    expect(Object.fromEntries(look.nodes)).toEqual({
      "size=sm,tone=calm/default": "2:1", "size=sm,tone=loud/default": "2:1", "size=sm,tone=calm/hover": "2:2", "size=sm,tone=loud/hover": "2:2",
      "size=md,tone=calm/default": "2:3", "size=md,tone=loud/default": "2:3",
    });
    expect(look.facts.get(at("sm/default/glyph/font-size", "loud"))).toBe("14px");
    expect([at("sm/hover/root/gap"), at("md/default/label/color"), at("md/hover/glyph/color", "loud")].map((address) => look.cant.get(address)))
      .toEqual(["not drawn yet", "the plugin did not read its layers", "Figma has no variant for this combination"]);
    // Every part of a variant that is not drawn yet has to be drawn in full.
    expect([...look.undrawn]).toEqual(["calm", "loud"].flatMap((tone) => ["root", "label", "icon", "glyph"].map((part) => `size=sm,tone=${tone}/hover/${part}`)));
    expect(look.facts.size + look.cant.size).toBe(8 * 2 * (B + T));
  });
  it("has variants for the resting state only when Figma has no state property, or no option for the state", () => {
    const set: FigmaSet = { nodeId: "2:0", name: "Button", type: "COMPONENT_SET", properties: [], variants: [{ nodeId: "2:1", values: { Size: "Small", State: "Default" } }] };
    for (const known of [axes(["size", "Size", { sm: "Small" }]), axes(["size", "Size", { sm: "Small" }], [STATE_AXIS, "State", { default: "Default" }])]) {
      expect([...figmaLook(set, known, parts, space, file).nodes.keys()]).toEqual(["size=sm,tone=calm/default", "size=sm,tone=loud/default"]);
    }
  });
  it("finds a part's layer by name under its parent's layer, and says which layers are missing or of the wrong kind", () => {
    const look = read(
      variant("2:1", "Small", "Default", { layer: tree(layer("label", "frame", box), layer("Icon box", "text", text), layer("label", "text", text)) }),
      variant("2:2", "Small", "Hover", { layer: tree(layer("label", "text", text), layer("icon", "other")) }),
    );
    const reads = (state: string) => ["label/color", "icon/gap", "glyph/color"].map((field) => at(`sm/${state}/${field}`)).map((key) => look.facts.get(key) ?? look.cant.get(key));
    expect(reads("default")).toEqual(['layer "label" is not a text', 'layer "Icon box" is not a frame', 'Figma has no layer "glyph"']);
    expect(reads("hover")).toEqual(["#ffffff", 'Figma has no layer "Icon box"', 'Figma has no layer "glyph"']);
    // A layer of the wrong kind is there, so it is not drawn again. A missing one is, with the parts under it.
    const calm = [...look.undrawn].filter((key) => key.includes("calm"));
    expect(calm).toEqual(["size=sm,tone=calm/default/glyph", "size=sm,tone=calm/hover/icon", "size=sm,tone=calm/hover/glyph"]);
  });
  it("lists layers no part claims and what a layer has that the look does not carry, each once", () => {
    const shadow = { extra: ["a drop shadow"] };
    const stray = [layer("stray", "frame"), layer("label", "text", text, { extra: ["an underline"] })];
    const icon = layer("Icon box", "frame", box, { extra: ["a drop shadow", "a rotation"], children: [layer("glyph", "text", text), layer("dot", "other")] });
    const look = read(
      variant("2:1", "Small", "Default", { layer: { ...tree(layer("badge", "other"), ...drawn, layer("label", "text", text)), ...shadow } }),
      variant("2:2", "Small", "Hover", { pending: true, layer: { ...tree(...stray), ...shadow, name: "Size=Small, State=Hover" } }),
      variant("2:3", "Medium", "Default", { layer: tree(icon) }),
    );
    // In the variant that is not drawn yet, the layer nobody claims ("stray") says nothing.
    expect(look.notCarried).toEqual([
      "Figma: a drop shadow on the variants' own frame", 'Figma: layer "badge" has no part in the contract', 'Figma: layer "label" has no part in the contract',
      'Figma: an underline on "label"',
      'Figma: a drop shadow on "Icon box"', 'Figma: a rotation on "Icon box"', 'Figma: layer "dot" has no part in the contract',
    ]);
  });
});

describe("figmaLook: a layer's mark", () => {
  const names = axes(["size", "Size", { sm: "Small" }]);
  const space: Space = { props: [{ name: "size", options: ["sm"], default: "sm" }], states: [] };
  const read = (...children: RawLayer[]) =>
    figmaLook({ nodeId: "2:0", name: "Button", type: "COMPONENT_SET", properties: [], variants: [{ nodeId: "2:1", values: { Size: "Small" }, layer: layer("Size=Small", "frame", box, { children }) }] }, names, parts, space, { variables: [], fonts: {} });
  const at = (part: string, field: string) => lookAddr({ values: { size: "sm" }, state: "default" }, part, field);
  const icon = (name = "Icon box") => layer(name, "frame", box, { part: "Icon box", children: [layer("glyph", "text", text)] });

  it("reads a part painted on its parent's frame from that frame, and the parent's own paint at rest (0256)", () => {
    const painted: Anatomy = { root: { parts: { before: { bindings: { figma: { layer: "." } } }, label: { bindings: { code: { selector: "span" } } } } } };
    const set = { nodeId: "2:0", name: "Button", type: "COMPONENT_SET" as const, properties: [], variants: [{ nodeId: "2:1", values: { Size: "Small" }, layer: layer("Size=Small", "frame", box, { children: [layer("label", "text", text)] }) }] };
    const look = figmaLook(set, names, painted, space, { variables: [], fonts: {} });
    expect(["background-color", "border-top-left-radius", "box-shadow", "z-order"].map((field) => [look.facts.get(at("before", field)), look.facts.get(at("root", field))])).toEqual([["#2563eb", "transparent"], ["6px", "0px"], ["0px 4px 12px 0px #0f172a/16%", "none"], ["auto", "auto"]]);
    expect(look.notCarried).toEqual([]);
  });

  it("finds a renamed layer by its mark, before a layer that only has the name", () => {
    const look = read(layer("label", "text", { ...text, fontSize: 9 }), layer("caption", "text", text, { part: "label" }), icon());
    expect([look.facts.get(at("label", "font-size")), look.notCarried]).toEqual(["14px", ['Figma: layer "label" has no part in the contract']]);
  });
  it("takes no layer where two under one frame carry the same mark: one is a copy, and the part and what is under it are named", () => {
    const look = read(layer("label", "text", text), icon(), icon("Icon box 2"));
    const why = 'Figma has 2 layers under "Size=Small" that the tool marked as "Icon box" ("Icon box", "Icon box 2"): all but one are copies. Delete the copies.';
    expect([look.cant.get(at("icon", "gap")), look.cant.get(at("glyph", "color")), look.facts.get(at("label", "font-size"))]).toEqual([why, why, "14px"]);
    // Neither is drawn again, which would make a third, and the copies are not called layers with no part: the reason says what they are.
    expect([[...look.undrawn], look.notCarried]).toEqual([[], []]);
  });
});

describe("proposeFromFigma: the parts of a set that has no contract yet", () => {
  const names: FigmaNames = { axes: new Map(), props: new Map([["label", { label: "Label", kind: "TEXT" }], ["icon", { label: "Icon", kind: "BOOLEAN" }]]) };
  const setOf = (...variants: RawLayer[][]): FigmaSet =>
    ({ nodeId: "1:0", name: "Chip", type: "COMPONENT_SET", properties: [], defaultNodeId: "1:1", variants: variants.map((children, i) => ({ nodeId: `1:${i + 1}`, values: {}, layer: layer("Chip", "frame", box, { children }) })) });
  const words = (name: string, more: Partial<RawLayer> = {}) => layer(name, "text", text, { characters: "Hi", ...more });

  it("says where a layer that a property shows is always shown, where that is every variant of an option (0216)", () => {
    const by = { axes: new Map([["type", { label: "type", options: new Map([["text", "text"], ["badge", "badge"]]) }]]), props: new Map([["badge", { label: "badge", id: "badge#1:1", kind: "BOOLEAN" as const }]]) };
    const [shown, bare] = [layer("Mark", "frame", box, { visibleProperty: "badge" }), layer("Mark", "frame", box)];
    const of = (...types: [string, RawLayer][]) => ({ ...setOf(...types.map(([, one]) => [one])), variants: setOf(...types.map(([, one]) => [one])).variants.map((variant, i) => ({ ...variant, values: { type: types[i]![0] } })) });
    const visible = (set: FigmaSet) => Object.values(proposeFromFigma(set, by)!.anatomy.root.parts!)[0]!.visible;
    expect(visible(of(["text", shown], ["badge", bare]))).toEqual({ prop: "badge", always: { type: ["badge"] } });
    expect(visible(of(["text", shown], ["badge", shown]))).toEqual({ prop: "badge" });
    // Where one variant of an option has the property and another has not, no option says it.
    expect(visible(of(["text", shown], ["badge", bare], ["badge", shown]))).toEqual({ prop: "badge" });
    // A true/false property the set has variants for says it as an option does (0232).
    by.axes.set("type", { label: "type", options: new Map([["false", "No"], ["true", "Yes"]]) });
    expect(visible(of(["No", shown], ["Yes", bare]))).toEqual({ prop: "badge", always: { type: ["true"] } });
  });

  it("makes a frame a box and a text a text, in the layers' order, with the prop a text shows and the prop that shows a layer", () => {
    const tree = [words("Title", { textProperty: "Label" }), layer("Icon box", "frame", box, { visibleProperty: "Icon", children: [words("glyph", { characters: "×" })] }), words("label")];
    expect(proposeFromFigma(setOf(tree), names)).toEqual({
      anatomy: { root: { parts: {
        // A part is named after its layer, in lower case with dashes, and keeps the layer's own name where the two differ.
        title: { text: { prop: "label" }, bindings: { figma: { layer: "Title" } } },
        "icon-box": { visible: { prop: "icon" }, bindings: { figma: { layer: "Icon box" } }, parts: { glyph: { text: "×" } } },
        label: { text: "Hi" },
      } } },
      left: [], count: 0, total: 4, more: [], swaps: new Map(),
    });
  });
  it("gives no part to a layer the tool could not keep in step, names each with why, and counts what that leaves out", () => {
    const first = [layer("Mark", "other"), layer("Box", "frame", box, { children: [words("in it"), layer("deep", "other")] }), words("Only here"), words("note"), words("note"), words("blank", { characters: "" }), layer("Slot", "frame", box)];
    // In the second variant "Box" is a text, "Only here" is not there, and "Slot" is there as it is.
    const second = [layer("Mark", "other"), words("Box"), words("note"), words("blank", { characters: "" }), layer("Slot", "frame", box)];
    const { anatomy, left, count, total } = proposeFromFigma(setOf(first, second), names);
    // A layer the second variant does not have gets its part (0078): the part is not displayed there.
    expect(anatomy).toEqual({ root: { parts: { "only-here": { text: "Hi", bindings: { figma: { layer: "Only here" } } }, note: { text: "Hi" }, "note-2": { text: "Hi", bindings: { figma: { layer: "note[2]" } } }, slot: { bindings: { figma: { layer: "Slot" } } } } } });
    expect(left).toEqual(['"Mark" (it is not a frame, a text or a drawing of one color)', '"Box" (it is another kind of layer in some variants)', '"blank" (it is a text with no words)']);
    // "Box" takes the two layers in it along: five of nine did not come across. The second "note" is the second of that name (0193).
    expect([count, total]).toEqual([5, 9]);
  });
  it("gives a part to a layer only other variants have, after the default's, and names the ones it cannot (0078)", () => {
    // The default variant shows a picture and has no layer. Another has initials, a third an icon and a box with a note in it.
    // A drawing a designer made of one color comes with its markup, and gets a part (0082). One the tool drew does not: its markup is not read back.
    const drawn = [layer("Glyph", "other"), layer("Person", "icon", {}, { svg: "<svg/>", shape: true }), layer("Mark", "icon"), layer("Box", "frame", box, { children: [words("note")] })];
    const got = proposeFromFigma(setOf([], [words("Initials")], drawn), names);
    expect(got).toEqual({
      anatomy: { root: { parts: { initials: { text: "Hi", bindings: { figma: { layer: "Initials" } } }, person: { svg: "<svg/>", bindings: { figma: { layer: "Person" } } }, box: { bindings: { figma: { layer: "Box" } }, parts: { note: { text: "Hi" } } } } } },
      left: [], count: 0, total: 0, more: ['"Glyph" (it is not a frame, a text or a drawing of one color)', '"Mark" (it is a drawing the tool drew, and its markup is not read back)'], swaps: new Map(),
    });
  });
  it("puts such a part where the variant that has it puts it, before what stands after it there (0213)", () => {
    const keys = (...variants: RawLayer[][]) => Object.keys(proposeFromFigma(setOf(...variants), names).anatomy.root.parts!);
    expect(keys([words("Pick"), layer("Arrow", "frame", box)], [words("Chosen"), layer("Arrow", "frame", box)])).toEqual(["pick", "chosen", "arrow"]);
    // What stands after everything there comes last, and two of them keep their order.
    expect(keys([words("A")], [words("X"), words("Y"), words("A"), words("Z")])).toEqual(["x", "y", "a", "z"]);
  });
  it("finds each layer the way the reader does: by the tool's mark where one layer carries it, and gives no part to a layer the reader would not find", () => {
    // The tool wrote this set earlier. A designer renamed the layer it had marked "label", and made a new one with that name beside it.
    // The reader takes the marked layer for "label". So does the proposal, and the layer that only has the name gets no part: it would never be read.
    const tree = [words("caption", { part: "label", characters: "Marked" }), words("label", { characters: "Named" }), words("a", { part: "twin" }), words("b", { part: "twin" })];
    const { anatomy, left } = proposeFromFigma(setOf(tree, tree), names);
    // Two layers that carry one mark are a layer and its copy. Each is found by its own name, as the reader finds it.
    expect(anatomy).toEqual({ root: { parts: { label: { text: "Marked" }, a: { text: "Hi" }, b: { text: "Hi" } } } });
    expect(left).toEqual(['"label" (the tool\'s mark for its name is on another layer beside it, so it would not be read)']);
  });
  it("gives a set with no layers a root and nothing else", () => {
    expect(proposeFromFigma(setOf([]), names)).toEqual({ anatomy: { root: {} }, left: [], count: 0, total: 0, more: [], swaps: new Map() });
  });
});

describe("the simulator's layers", () => {
  /** What the plugin's gray placeholder starts with, and keeps until a drawing says otherwise. */
  const gray = { ...limits, ...plainEdge, fill: rgb(235, 237, 242), stroke: null, ...weights(1), ...corners(6), shadow: "none", opacity: 1, turn: 0, display: "shown" };
  const blank = (name: string) => layer(name, "frame", { ...flow, ...gray }, { cant: Object.fromEntries(["direction", "justify", "align", "gap", "wrap", "lineGap", "columns", ...Object.keys(pads), "width", "height"].map((key) => [key, "it has no auto layout"])) });
  const grow: Op = { op: "addOption", property: "Size", option: "Large", cloneFrom: "Small" };

  it("makes every new variant a blank frame that is not drawn yet, and copies a variant with its layers", () => {
    const set = simulate(null, [create]);
    const named = ["Size=Small, State=Default", "Size=Small, State=Hover", "Size=Medium, State=Default", "Size=Medium, State=Hover"];
    expect(set.variants.map((v) => [v.nodeId, v.pending, v.layer])).toEqual(named.map((name, index) => [`sim:${index + 2}`, true, blank(name)]));
    expect(simulate(null, [{ op: "create", name: "Dot", axes: [], props: [] }]).variants).toEqual([{ nodeId: "sim:1", values: {}, pending: true, layer: blank("Dot") }]);
    const drawn = simulate(set, [{ op: "look", tokens: {}, variants: [{ nodeId: "sim:2", layers: [{ path: ["label"], make: { type: "text", index: 0 } }] }] }]);
    expect(drawn.variants.map((v) => v.pending)).toEqual([undefined, true, true, true]);
    const [source, copy] = simulate(drawn, [grow], counter("copy")).variants.filter((v) => v.values.State === "Default" && v.values.Size !== "Medium");
    expect(copy).toEqual({ nodeId: "copy:1", values: { Size: "Large", State: "Default" }, pending: true, layer: { ...source!.layer!, name: "Size=Large, State=Default" } });
    expect(copy!.layer!.children[0]).not.toBe(source!.layer!.children[0]);
    // A set that was read without layers stays without.
    const old: FigmaSet = { ...drawn, variants: drawn.variants.map(({ nodeId, values }) => ({ nodeId, values })) };
    expect(simulate(old, [grow]).variants.map((v) => [v.pending, v.layer]).slice(3)).toEqual([[undefined, undefined], [true, undefined], [true, undefined]]);
  });
  it("draws layers the way the plugin is asked to, and refuses what is not there", () => {
    const file: FigmaFile = { variables: [{ id: "V:1", name: "color/brand", type: "COLOR" }], fonts: {} };
    const tokens: LookOp["tokens"] = { "space-2": { make: { type: "FLOAT", value: 8, collection: "Tokens" } }, brand: { id: "V:1" }, gone: { id: "V:404" } };
    const draw = (...layers: LayerWrite[]) =>
      simulate(simulate(null, [create]), [{ op: "look", tokens, variants: [{ nodeId: "sim:2", layers }] }], undefined, file).variants[0]!.layer!;
    const root = draw(
      { path: ["box"], make: { type: "frame", index: 0 }, bind: { gap: "space-2", topLeftRadius: "space-2" } },
      { path: ["label"], make: { type: "text", index: 0 }, set: { fontStyle: "Semi Bold" }, bind: { fontWeight: "space-2" }, characters: "Hi", textProperty: "Label" },
      // A layer that is there is not made again. A set value is no longer bound, unless it is bound again after.
      { path: ["box"], make: { type: "frame", index: 0 }, set: { gap: 2, fill: rgb(1, 2, 3), strokeTopWeight: 4, stroke: null }, bind: { fill: "brand" }, visibleProperty: "Icon" },
      { path: [], set: { direction: "column" } },
    );
    // Every layer it makes carries the name it was made under, so it is found again after a designer renames it.
    const label = layer("label", "text", { ...bare, fontWeight: 600, fontSlant: "normal" }, { part: "label", bound: { fontWeight: "var:space-2" }, characters: "Hi", textProperty: "Label" });
    const frame = { ...laid, ...limits, ...plainEdge, direction: "row", gap: 0, fill: null, stroke: null, ...weights(0), ...corners(0), shadow: "none", opacity: 1, turn: 0, display: "shown" };
    const made = layer("box", "frame", { ...frame, gap: 2, fill: rgb(1, 2, 3), strokeTopWeight: 4 }, { part: "box", bound: { topLeftRadius: "var:space-2", fill: "V:1" }, visibleProperty: "Icon" });
    // With its direction the variant's own frame gets auto layout, and from then on a gap and paddings to read.
    // The placeholder's gray and its round corners are gone once the variant is drawn.
    expect(root).toEqual(layer("Size=Small, State=Default", "frame", { ...laid, ...gray, fill: null, ...corners(0), direction: "column", gap: 0 }, { children: [label, made] }));
    expect(draw({ path: ["dot"], make: { type: "frame", index: 0 } }, { path: ["tag"], make: { type: "text", index: 1 } }).children)
      .toEqual([layer("dot", "frame", frame, { part: "dot" }), layer("tag", "text", { ...bare, fontWeight: 400, fontSlant: "normal" }, { part: "tag", characters: "" })]);
    // A color is bound through a paint, so a layer that had none has one from then on: black, until the variable gives its color.
    expect(draw({ path: [], bind: { stroke: "brand" } })).toMatchObject({ values: { stroke: rgb(0, 0, 0) }, bound: { stroke: "V:1" } });
    // The variable it made is in the file from then on, and is found by name the next time.
    expect(file.variables[1]).toMatchObject({ id: "var:space-2", name: "space-2", syntax: "var(--space-2)", type: "FLOAT" });
    expect([draw({ path: [], bind: { gap: "space-2" } }).bound.gap, file.variables.length]).toEqual(["var:space-2", 2]);
    expect(() => draw({ path: ["label"], set: { fontSize: 14 } })).toThrow('there is no layer "label"');
    expect(() => draw({ path: ["box", "label"], make: { type: "text", index: 0 } })).toThrow('there is no layer "box"');
    expect(() => draw({ path: [], bind: { fill: "gone" } })).toThrow("there is no variable V:404");
  });
});

describe("planLook", () => {
  const space: Space = { props: [{ name: "size", options: ["sm", "md"], default: "md" }], states: ["hover"] };
  const token = (type: RawToken["type"], resolved: string): RawToken => ({ type, marker: "", resolved });
  const tokens: Record<string, RawToken> = {
    "space-2": token("length", "8px"), "space-3": token("length", "12px"), "color-brand": token("color", "rgb(37, 99, 235)"),
    "font-sans": token("family", '"Inter", system-ui, sans-serif'), "weight-medium": token("number", "500"),
  };
  const BOX = { ...Object.fromEntries(BOX_FIELDS.map((field) => [field, "0px"])), "flex-direction": "row", "flex-wrap": "nowrap", "grid-template-columns": "none", "justify-content": "flex-start", "align-items": "flex-start", "background-color": "transparent", "border-color": "transparent", "box-shadow": "none", rotate: "0deg", opacity: "1", display: "shown",
    width: "hug", height: "hug", "max-width": "none", "max-height": "none", "shown-width": "none", "outline-color": "transparent", ...flow, "z-order": "auto", overflow: "visible", "background-image": "none",
    ...Object.fromEntries(SIDE_COLORS.map((field) => [field, "auto"])), "border-style": "solid", "outline-style": "solid",
  };
  const TEXT = { color: "#000000", "font-family": "Inter", "font-size": "12px", "font-weight": "400", "font-style": "normal", "line-height": "normal", "letter-spacing": "0px", "text-transform": "none", "text-decoration-line": "none", "text-align": "left", "line-clamp": "none", "text-box": "normal", width: "hug", height: "hug", ...flow, opacity: "1", display: "shown" };
  type Look = Record<"root" | "label" | "icon" | "glyph", Record<string, string | undefined>>;
  /** The address of one field of Small: "root/gap", in the resting state unless another is named. */
  const at = (where: string, state = "default") => lookAddr({ values: { size: "sm" }, state }, where.split("/")[0]!, where.split("/")[1]!);
  /** The look a contract wants: the same in every combination, unless `change` says otherwise. Undefined: the contract does not say. */
  const wanted = (change: (look: Look, cell: string) => void = () => {}) => {
    const map = new Map<string, string>();
    for (const cell of cells(space)) {
      const look: Look = {
        root: { ...BOX, "justify-content": "flex-end", "align-items": "center", gap: "{space-2}", "padding-left": "12px", "background-color": "{color-brand}", ...widths("1px"), "border-color": "#0f172a/16%" },
        label: { ...TEXT, color: "#ffffff", "font-family": "{font-sans}", "font-size": "14px", "font-weight": "{weight-medium}", "line-height": "20px" },
        icon: { ...BOX, "flex-direction": "column", ...radii("6px"), "box-shadow": "inset 0px 1px 2px 0px #000000/20%, 0px 0px 0px 3px #2563eb" },
        glyph: { ...TEXT },
      };
      change(look, cellKey(cell));
      for (const [part, fields] of Object.entries(look)) {
        for (const [field, value] of Object.entries(fields)) if (value !== undefined) map.set(lookAddr(cell, part, field), value);
      }
    }
    return map;
  };
  const fresh = (): FigmaFile => ({ variables: [{ id: "V:1", name: "color/brand", type: "COLOR" }], fonts: { Inter: ["Bold", "Medium", "Regular"] } });
  /** Plans against the set as Figma has it now. `write` is a list of addresses. */
  const plan = (set: FigmaSet, file: FigmaFile, contract: Map<string, string>, write: string[] = [], more: Partial<Parameters<typeof planLook>[0]> = {}) => {
    const labels = new Map([["children", "Label"], ["icon", "Icon"]]);
    const look = figmaLook(set, names, parts, more.space ?? space, file);
    return planLook({ anatomy: parts, contract, set, file, tokens, collection: "Tokens", space, write: new Set(write), labels, look, ...more });
  };
  /** A set drawn from `wanted()`, and the file it is in. */
  const drawn = () => {
    const [file, set] = [fresh(), simulate(null, [create])];
    return { file, set: simulate(set, [plan(set, file, wanted()).op!], undefined, file) };
  };

  it("makes a variable for a token where the file has one of that name and another kind (0152)", () => {
    // A color a designer named as code names a number: not the token's variable. One of the token's own kind is.
    const file: FigmaFile = { ...fresh(), variables: [...fresh().variables, { id: "V:9", name: "space/2", type: "COLOR" }, { id: "V:10", name: "weight-medium", type: "FLOAT" }] };
    const { op, variables } = plan(simulate(null, [create]), file, wanted());
    expect([op!.tokens["space-2"], op!.tokens["weight-medium"], variables.map((made) => made.id)]).toEqual([{ make: { type: "FLOAT", value: 8, collection: "Tokens" } }, { id: "V:10" }, ["space-2", "font-sans"]]);
  });

  it("draws a new set in full: every part of every variant, and the variables it needs", () => {
    const { op, problems, variables } = plan(simulate(null, [create]), fresh(), wanted());
    expect([problems, variables]).toEqual([[], [{ id: "space-2", value: "8px" }, { id: "font-sans", value: "Inter" }, { id: "weight-medium", value: "500" }]]);
    expect(op!.tokens).toEqual({
      "space-2": { make: { type: "FLOAT", value: 8, collection: "Tokens" } }, "font-sans": { make: { type: "STRING", value: "Inter", collection: "Tokens" } },
      "weight-medium": { make: { type: "FLOAT", value: 500, collection: "Tokens" } }, "color-brand": { id: "V:1" },
    });
    expect(op!.variants.map((variant) => variant.nodeId)).toEqual(["sim:2", "sim:3", "sim:4", "sim:5"]);
    const root = { ...laid, ...limits, direction: "row", justify: "flex-end", align: "center", gap: 8, paddingLeft: 12, fill: rgb(37, 99, 235), ...weights(1), ...plainEdge, stroke: rgb(15, 23, 42, 0.16), ...corners(0), shadow: "none", opacity: 1, turn: 0 };
    const label = { color: rgb(255, 255, 255), fontFamily: "Inter", fontStyle: "Medium", fontSize: 14, lineHeight: 20, letterSpacing: 0, textCase: "none", textDecoration: "none", textAlign: "left", leadingTrim: "normal", maxLines: "none", width: "hug", height: "hug", ...flow, opacity: 1, display: "shown" };
    expect(op!.variants[3]!.layers).toEqual([
      // Its layers are made in this write, so it also says the order they stand in.
      { path: [], set: root, bind: { gap: "space-2", fill: "color-brand" }, order: ["label", "Icon box"] },
      { path: ["label"], make: { type: "text", index: 0 }, set: label, bind: { fontFamily: "font-sans", fontWeight: "weight-medium" }, textProperty: "Label" },
      { path: ["Icon box"], make: { type: "frame", index: 1 }, set: { ...laid, ...limits, direction: "column", gap: 0, fill: null, stroke: null, ...corners(6), shadow: "0px 0px 0px 3px #2563eb, inset 0px 1px 2px 0px #000000/20%", opacity: 1, turn: 0, display: "shown" }, visibleProperty: "Icon" },
      { path: ["Icon box", "glyph"], make: { type: "text", index: 0 }, set: { ...bare, fontStyle: "Regular" }, characters: "×" },
    ]);
  });
  it("round trip: a new set drawn from the contract reads back as exactly the contract's values", () => {
    const file = fresh();
    const contract = wanted((look, cell) => {
      if (cell === "size=sm/hover") Object.assign(look.root, { "background-color": "#1d4ed8", ...widths("0px"), "border-color": "transparent", gap: "{space-3}" });
      if (cell.startsWith("size=md")) Object.assign(look.label, { "font-family": "Inter", "font-weight": "700", "line-height": "normal", color: "transparent" });
    });
    const set = simulate(null, [create]);
    const { op, problems } = plan(set, file, contract);
    const after = simulate(set, [op!], undefined, file);
    const look = figmaLook(after, names, parts, space, file);
    expect(Object.fromEntries(look.facts)).toEqual(Object.fromEntries(contract));
    expect([problems, look.cant.size, look.undrawn.size, look.notCarried]).toEqual([[], 0, 0, []]);
    // Nothing is left to write, and writing the same twice changes nothing.
    expect(plan(after, file, contract)).toEqual({ op: null, problems: [], variables: [] });
    expect(simulate(after, [op!], undefined, file)).toEqual(after);
  });
  it("draws a root that fills at the width it is shown at, binds a token there, and writes that width nowhere else (0050)", () => {
    const { set, file } = drawn();
    const shown = (root: Record<string, string>, icon: Record<string, string> = {}) => {
      const contract = wanted((look) => void (Object.assign(look.root, root), Object.assign(look.icon, icon)));
      return plan(set, file, contract, [at("root/shown-width"), at("icon/shown-width")]).op?.variants[0]!.layers;
    };
    // A number fixes the frame at it. A token is bound, with its value. Both stand in the place of the frame's width.
    expect(shown({ width: "fill", "shown-width": "320px" })).toEqual([{ path: [], set: { width: 320 } }]);
    expect(shown({ width: "fill", "shown-width": "{space-2}" })).toEqual([{ path: [], set: { width: 8 }, bind: { width: "space-2" } }]);
    // With none, the frame is told it fills again, which a variant's own frame takes as hugging.
    expect(shown({ width: "fill" })).toEqual([{ path: [], set: { width: "fill" } }]);
    // A root that hugs, and any other part, has no such width: nothing is written for it.
    expect([shown({ "shown-width": "320px" }), shown({ width: "fill", "shown-width": "320px" }, { width: "fill", "shown-width": "64px" })]).toEqual([undefined, [{ path: [], set: { width: 320 } }]]);
  });
  it("writes one changed value to the one layer of the one variant it is in", () => {
    const { set, file } = drawn();
    const contract = wanted((look, cell) => void (cell === "size=sm/hover" && (look.label.color = "#ff0000") && (look.root.gap = "4px")));
    const { op } = plan(set, file, contract, [at("label/color", "hover"), at("root/gap", "hover")]);
    expect(op).toEqual({ op: "look", tokens: {}, variants: [{ nodeId: "sim:3", layers: [{ path: [], set: { gap: 4 } }, { path: ["label"], set: { color: rgb(255, 0, 0) } }] }] });
    // The plain value takes the place of the variable the gap was bound to.
    expect(figmaLook(simulate(set, [op!], undefined, file), names, parts, space, file).facts.get(at("root/gap", "hover"))).toBe("4px");
    // A combination Figma has no variant for is not written. A value Figma cannot take is named, and nothing is written for it.
    expect(plan(set, file, contract, [at("root/gap", "active")], { space: { ...space, states: ["hover", "active"] } }).op).toBeNull();
    const odd = wanted((look) => Object.assign(look.root, { "flex-direction": "row-reverse", gap: "1em" }));
    const problems = ['root: "row-reverse" is not a value Figma can take for flex-direction', 'root: "1em" is not a value Figma can take for gap'];
    expect(plan(set, file, odd, [at("root/flex-direction"), at("root/gap")])).toEqual({ op: null, problems, variables: [] });
  });
  it("writes a variant that several combinations share from the first of them that has something to write", () => {
    const { set, file } = drawn();
    const wide: Space = { props: [...space.props, { name: "tone", options: ["calm", "loud"] }], states: space.states };
    const gap = (tone: string) => lookAddr({ values: { size: "sm", tone }, state: "default" }, "root", "gap");
    const contract = new Map([[gap("calm"), "2px"], [gap("loud"), "4px"]]);
    const written = (...tones: string[]) => plan(set, file, contract, tones.map(gap), { space: wide }).op!.variants.map((variant) => [variant.nodeId, variant.layers]);
    expect(written("loud")).toEqual([["sim:2", [{ path: [], set: { gap: 4 } }]]]);
    expect(written("loud", "calm")).toEqual([["sim:2", [{ path: [], set: { gap: 2 } }]]]);
  });
  it("writes a border's widths and color together", () => {
    const { set, file } = drawn();
    /** Writes the named halves: "width" stands for the four widths. */
    const border = (width: string, tint: string | undefined, ...write: string[]) =>
      plan(set, file, wanted((look) => Object.assign(look.root, { ...widths(width), "border-color": tint })), write.flatMap((half) => (half === "width" ? WIDTHS : ["border-color"]).map((field) => at(`root/${field}`))))
        .op!.variants[0]!.layers[0];
    expect(border("1px", "#ff0000", "color")).toEqual({ path: [], set: { ...weights(1), ...plainEdge, stroke: rgb(255, 0, 0) } });
    expect(border("2px", "transparent", "width", "color")).toEqual({ path: [], set: { ...weights(2), ...plainEdge, stroke: rgb(0, 0, 0, 0) } });
    expect(border("0px", "transparent", "width")).toEqual({ path: [], set: { stroke: null } });
    const bind = { ...Object.fromEntries(Object.keys(weights(0)).map((key) => [key, "space-2"])), stroke: "color-brand" };
    expect(border("{space-2}", "{color-brand}", "width", "color")).toEqual({ path: [], set: { ...weights(8), ...plainEdge, stroke: rgb(37, 99, 235) }, bind });
    // The half that is not written stays as Figma has it: the contract says nothing there, or says something else that is not to be written (a conflict).
    expect([border("3px", undefined, "width"), border("3px", "#ff0000", "width")]).toEqual(Array(2).fill({ path: [], set: { ...weights(3), ...plainEdge, stroke: rgb(15, 23, 42, 0.16) } }));
    // One side that changes is written with the other three, as Figma has them, so the border is whole.
    const under = plan(set, file, wanted((look) => Object.assign(look.root, { ...widths("0px"), "border-bottom-width": "2px" })), [at("root/border-bottom-width")]);
    expect(under.op!.variants[0]!.layers[0]).toEqual({ path: [], set: { ...weights(1), ...plainEdge, strokeBottomWeight: 2, stroke: rgb(15, 23, 42, 0.16) } });
  });
  it("writes a side's own color and the border's dashes with the rest of the border, and reads them back", () => {
    const { set, file } = drawn();
    const edged = (styles: Record<string, string>, ...fields: string[]) => {
      const planned = plan(set, file, wanted((look) => Object.assign(look.root, styles)), fields.map((field) => at(`root/${field}`)));
      const after = planned.op ? figmaLook(simulate(set, [planned.op], undefined, file), names, parts, space, file) : undefined;
      return { write: planned.op?.variants[0]!.layers[0], problems: planned.problems, read: Object.fromEntries(fields.map((field) => [field, after?.facts.get(at(`root/${field}`))])) };
    };
    // One side in a color of its own, from a token: the variable is bound to that side. The other sides stay the border's color.
    const accent = edged({ "border-bottom-color": "{color-brand}", "border-style": "dashed" }, "border-bottom-color", "border-style");
    expect(accent.write).toEqual({ path: [], set: { ...weights(1), ...plainEdge, stroke: rgb(15, 23, 42, 0.16), strokeBottom: rgb(37, 99, 235), strokeStyle: "dashed" }, bind: { strokeBottom: "color-brand" } });
    expect([accent.problems, accent.read]).toEqual([[], { "border-bottom-color": "{color-brand}", "border-style": "dashed" }]);
    // Sides that differ down the frame and across it are one gradient too many: nothing of the border is written, and it is said why.
    const both = edged({ "border-top-color": "#ff0000", "border-left-color": "#00ff00", "border-right-color": "#0000ff" }, "border-top-color", "border-left-color", "border-right-color");
    expect([both.write, both.problems]).toEqual([undefined, ["root: Figma cannot draw a border that differs in color from left to right, and from top to bottom too"]]);
    // A side with no line is free: left and right may then differ from top and bottom.
    const open = edged({ "border-right-width": "0px", "border-top-color": "#ff0000", "border-left-color": "#00ff00" }, "border-right-width", "border-top-color", "border-left-color");
    expect([open.problems, open.read]).toEqual([[], { "border-right-width": "0px", "border-top-color": "#ff0000", "border-left-color": "#00ff00" }]);
    // With no line on any side there is no stroke, and no color or style to read on any side.
    const none = edged({ ...widths("0px"), "border-bottom-color": "#ff0000", "border-style": "dotted" }, ...WIDTHS, "border-bottom-color", "border-style");
    expect([none.write, none.read["border-bottom-color"], none.read["border-style"]]).toEqual([{ path: [], set: { stroke: null } }, "auto", "solid"]);
  });
  it("writes nothing to a part whose layer has a copy beside it, and makes no third", () => {
    const { set, file } = drawn();
    const box = set.variants[0]!.layer!.children.find((child) => child.part === "Icon box")!;
    set.variants[0]!.layer!.children.push(JSON.parse(JSON.stringify(box)) as RawLayer);
    // The contract wants another gap on the icon box and another size on the glyph in it. Only the variants that have one icon box get them.
    const { op, problems } = plan(set, file, wanted((look) => Object.assign(look.icon, { gap: "2px" })), [at("icon/gap"), at("icon/gap", "hover")]);
    expect([problems, op!.variants.map((variant) => [variant.nodeId, variant.layers.map((write) => write.path.join("/"))])]).toEqual([[], [["sim:3", ["Icon box"]]]]);
  });
  it("writes where a layer stands with its four sides together, and reads one held on both sides as one that fills", () => {
    const { set, file } = drawn();
    const stand = (sides: Record<string, string>, ...write: string[]) => {
      const contract = wanted((look) => Object.assign(look.icon, sides));
      const { op, problems } = plan(set, file, contract, write.map((side) => at(`icon/${side}`)));
      const after = simulate(set, [op!], undefined, file);
      const facts = figmaLook(after, names, parts, space, file).facts;
      return { write: op!.variants[0]!.layers[0], problems, read: Object.fromEntries(["top", "right", "bottom", "left", "width", "height"].map((field) => [field, facts.get(at(`icon/${field}`))])) };
    };
    // A side that is written goes with the other three. One that is not to be written stays as Figma has it.
    expect(stand({ top: "-4px", right: "{space-2}" }, "top").write).toEqual({ path: ["Icon box"], set: { top: -4, right: "auto", bottom: "auto", left: "auto" } });
    // A token is set as its value and bound: the plugin notes the variable, because Figma cannot bind a position.
    const corner = stand({ top: "-4px", right: "{space-2}" }, "top", "right");
    expect(corner.write).toEqual({ path: ["Icon box"], set: { top: -4, right: 8, bottom: "auto", left: "auto" }, bind: { right: "space-2" } });
    expect([corner.problems, corner.read]).toEqual([[], { top: "-4px", right: "{space-2}", bottom: "auto", left: "auto", width: "hug", height: "hug" }]);
    const line = stand({ left: "0px", right: "0px", bottom: "0px", height: "2px" }, "left", "right", "bottom", "height");
    expect(line.write).toEqual({ path: ["Icon box"], set: { top: "auto", right: 0, bottom: 0, left: 0, height: 2 } });
    expect(line.read).toEqual({ top: "auto", right: "0px", bottom: "0px", left: "0px", width: "fill", height: "2px" });
    // Held to the middle from top to bottom: the near side says so, and the plugin puts the layer there.
    const middle = stand({ top: "center", right: "{space-2}" }, "top", "right");
    expect(middle.write).toEqual({ path: ["Icon box"], set: { top: "center", right: 8, bottom: "auto", left: "auto" }, bind: { right: "space-2" } });
    expect(middle.read).toMatchObject({ top: "center", right: "{space-2}", bottom: "auto", left: "auto" });
    // A variant's own frame has no place of its own, whatever a contract says.
    const own = simulate(set, [plan(set, file, wanted((look) => Object.assign(look.root, { left: "4px" })), [at("root/left")]).op!], undefined, file);
    expect(figmaLook(own, names, parts, space, file).facts.get(at("root/left"))).toBe("auto");
  });
  it("puts a box's layers in the order the contract says, and reads the order back from where they stand", () => {
    const { set, file } = drawn();
    const order = (state = "default") => figmaLook(set, names, parts, space, file).facts.get(at("root/z-order", state));
    expect(order()).toBe("auto");
    const { op } = plan(set, file, wanted((look) => Object.assign(look.root, { "z-order": "icon label" })), [at("root/z-order")]);
    // The layers are named as Figma has them. Only the one combination that was to be written is.
    expect(op!.variants).toEqual([{ nodeId: "sim:2", layers: [{ path: [], order: ["Icon box", "label"] }] }]);
    const after = simulate(set, [op!], undefined, file);
    expect(after.variants[0]!.layer!.children.map((child) => child.name)).toEqual(["Icon box", "label"]);
    const look = figmaLook(after, names, parts, space, file);
    expect([look.facts.get(at("root/z-order")), look.facts.get(at("root/z-order", "hover"))]).toEqual(["icon label", "auto"]);
    // A layer that is no part keeps its place between them, and one that is missing is taken to be in its place.
    const more = after.variants[0]!.layer!;
    more.children.splice(1, 0, layer("note", "text"));
    const back = simulate(after, [plan(after, file, wanted(), [at("root/z-order")]).op!], undefined, file);
    expect(back.variants[0]!.layer!.children.map((child) => child.name)).toEqual(["label", "note", "Icon box"]);
    back.variants[0]!.layer!.children.pop();
    expect(figmaLook(back, names, parts, space, file).facts.get(at("root/z-order"))).toBe("auto");
    // Where the layers are not in their own order and a part has none, the order cannot be told. No value is read that lists fewer parts
    // than the box has: the contract's own check refuses such a value, and it would pass for Figma's news.
    const three: Anatomy = { root: { parts: { ...parts.root.parts, badge: { text: "n" } } } };
    const mixed = simulate(set, [op!], undefined, file);
    const partly = figmaLook(mixed, names, three, space, file);
    expect([partly.facts.get(at("root/z-order")), partly.cant.get(at("root/z-order")), partly.facts.get(at("root/z-order", "hover"))]).toEqual([undefined, 'the order of its layers cannot be told while Figma has no layer "badge"', "auto"]);
  });
  it("writes after how many lines a text is cut off, and reads it back", () => {
    const { set, file } = drawn();
    const cut = (lines: string) => {
      const { op, problems } = plan(set, file, wanted((look) => Object.assign(look.label, { "line-clamp": lines })), [at("label/line-clamp")]);
      return [op?.variants[0]!.layers, problems, op && figmaLook(simulate(set, [op], undefined, file), names, parts, space, file).facts.get(at("label/line-clamp"))];
    };
    expect(cut("2")).toEqual([[{ path: ["label"], set: { maxLines: 2 } }], [], "2"]);
    expect(figmaLook(set, names, parts, space, file).facts.get(at("label/line-clamp"))).toBe("none");
    // A text that Figma cuts off at its height has no number of lines to give.
    set.variants[0]!.layer!.children[0]!.cant.maxLines = "it is cut off at its height, not after a number of lines";
    delete set.variants[0]!.layer!.children[0]!.values.maxLines;
    expect(figmaLook(set, names, parts, space, file).cant.get(at("label/line-clamp"))).toBe("it is cut off at its height, not after a number of lines");
  });
  it("plans how a frame clips from its overflow and its outline together: with the mask where it has an outline, so that the outline is not cut off", () => {
    let { set, file } = drawn();
    /** Writes the named fields of the icon box as the contract then has them. What the write sets, what it puts back, and the set afterwards. */
    const step = (fields: Record<string, string>, ...write: string[]) => {
      const { op } = plan(set, file, wanted((look) => Object.assign(look.icon, { "box-shadow": "none" }, fields)), write.map((field) => at(`icon/${field}`)));
      if (op) set = simulate(set, [op], undefined, file);
      const box = set.variants[0]!.layer!.children[1]!;
      return [op?.variants[0]!.layers[0]!.set, op?.mends, figmaLook(set, names, parts, space, file).facts.get(at("icon/overflow")), box.clipsBy];
    };
    step({}, "box-shadow");
    // It clips and has no outline: "Clip content". Either way it reads as hidden.
    expect(step({ overflow: "hidden" }, "overflow")).toEqual([{ clip: "content" }, undefined, "hidden", "content"]);
    // It gets an outline: the outline's fields are written, and with them the way it clips.
    const ringed = { overflow: "hidden", "outline-width": "2px", "outline-color": "#2563eb", "outline-offset": "2px" };
    expect(step(ringed, "outline-width", "outline-color", "outline-offset")).toEqual([{ outlineWidth: 2, outlineColor: rgb(37, 99, 235), outlineOffset: 2, clip: "mask" }, undefined, "hidden", "mask"]);
    // Nothing is left to write, and nothing to put back.
    expect(plan(set, file, wanted((look) => Object.assign(look.icon, ringed))).op).toBeNull();
    // A designer turns "Clip content" on over the mask. No fact differs, and it is put back, with a line that says so.
    set.variants[0]!.layer!.children[1]!.clipsBy = "both";
    expect(step(ringed)).toEqual([{ clip: "mask" }, ['change how icon clips from the mask and "Clip content" to the mask (size=sm, state=default)'], "hidden", "mask"]);
    // So is a frame with an outline that has "Clip content" and no mask. The variants that have no outline are right as they are, and are left alone.
    for (const variant of set.variants) variant.layer!.children[1]!.clipsBy = "content";
    const back = plan(set, file, wanted((look) => Object.assign(look.icon, ringed)));
    expect([back.op!.variants.map((variant) => variant.nodeId), back.op!.mends]).toEqual([[set.variants[0]!.nodeId], ['change how icon clips from "Clip content" to the mask (size=sm, state=default)']]);
    set = simulate(set, [back.op!], undefined, file);
    // The outline goes: back to "Clip content". It stops clipping: neither.
    expect(step({ overflow: "hidden", "outline-width": "0px", "outline-color": "transparent", "outline-offset": "0px" }, "outline-width", "outline-color", "outline-offset")).toEqual([{ outlineWidth: 0, outlineColor: null, outlineOffset: 0, clip: "content" }, undefined, "hidden", "content"]);
    expect(step({ overflow: "visible" }, "overflow")).toEqual([{ clip: "visible" }, undefined, "visible", undefined]);
    // One with a drop shadow and nothing behind it is clipped by the mask too: Figma draws such a shadow on a rectangle in the frame (0221).
    const cast = { overflow: "hidden", "background-color": "transparent", "box-shadow": "0px 0px 0px 3px #2563eb/50%" };
    expect(step(cast, "overflow", "box-shadow")[0]).toMatchObject({ clip: "mask" });
    expect(step({ ...cast, "background-color": "#ffffff" }, "background-color")[0]).toMatchObject({ clip: "content" });
    expect(step({ ...cast, "box-shadow": "inset 0px 0px 0px 3px #2563eb/50%" }, "box-shadow")[1]).toBeUndefined();
  });
  it("writes gradients over the fill, the other way around, and reads them back", () => {
    const { set, file } = drawn();
    const two = "linear-gradient(160deg, #ffffff/16% 0%, transparent 100%), linear-gradient(90deg, #000000 0%, #2563eb 40%, #ffffff 100%)";
    const { op, problems } = plan(set, file, wanted((look) => Object.assign(look.root, { "background-image": two })), [at("root/background-image")]);
    // CSS has the first background on top, Figma the last fill.
    expect([op!.variants[0]!.layers, problems]).toEqual([[{ path: [], set: { gradient: "linear-gradient(90deg, #000000 0%, #2563eb 40%, #ffffff 100%), linear-gradient(160deg, #ffffff/16% 0%, transparent 100%)" } }], []]);
    const look = figmaLook(simulate(set, [op!], undefined, file), names, parts, space, file);
    expect([look.facts.get(at("root/background-image")), look.facts.get(at("root/background-color")), look.facts.get(at("icon/background-image"))]).toEqual([two, "{color-brand}", "none"]);
  });
  it("sends the bytes of a picture a layer is given, where code has them, and reads the picture back by its hash", () => {
    const { set, file } = drawn();
    const [HASH, GONE] = ["a".repeat(40), "b".repeat(40)];
    const shown = `linear-gradient(180deg, #000000 0%, #ffffff 100%), url(#${HASH}) cover`;
    const pictures = { [HASH]: { path: "src/a.png", type: "image/png", bytes: "AAAA" } };
    const { op } = plan(set, file, wanted((look) => Object.assign(look.root, { "background-image": shown }, { }) && Object.assign(look.icon, { "background-image": `url(#${GONE}) repeat` })), [at("root/background-image"), at("icon/background-image")], { pictures });
    // The picture code has goes along once. The one it does not have is asked of Figma by its hash alone.
    expect(op!.pictures).toEqual({ [HASH]: "AAAA" });
    expect(op!.variants[0]!.layers.map((layer) => layer.set)).toEqual([{ gradient: `url(#${HASH}) cover, linear-gradient(180deg, #000000 0%, #ffffff 100%)` }, { gradient: `url(#${GONE}) repeat` }]);
    const look = figmaLook(simulate(set, [op!], undefined, file), names, parts, space, file);
    expect([look.facts.get(at("root/background-image")), look.facts.get(at("icon/background-image"))]).toEqual([shown, `url(#${GONE}) repeat`]);
    // An operation that shows no picture carries none.
    expect(plan(set, file, wanted((look) => Object.assign(look.root, { gap: "4px" })), [at("root/gap")], { pictures }).op!.pictures).toBeUndefined();
  });
  it("writes a font's family and weight together, as a style the file has", () => {
    const { set, file } = drawn();
    const font = (family: string | undefined, weight: string, ...write: string[]) => {
      const contract = wanted((look) => Object.assign(look.label, { "font-family": family, "font-weight": weight }));
      const { op, problems } = plan(set, file, contract, (write.length ? write : ["family", "weight"]).map((half) => at(`label/font-${half}`)));
      return [op?.variants[0]!.layers[0]?.set, op?.variants[0]!.layers[0]?.bind, problems];
    };
    const sans = { fontFamily: "font-sans" };
    expect(font("Inter", "700")).toEqual([{ fontFamily: "Inter", fontStyle: "Bold" }, undefined, []]);
    expect(font("{font-sans}", "{weight-medium}", "family")).toEqual([{ fontFamily: "Inter", fontStyle: "Medium" }, { ...sans, fontWeight: "weight-medium" }, []]);
    // The half that is not written stays as Figma has it: the contract says nothing there, or says something else that is not to be written.
    expect([font(undefined, "700"), font("Arial", "700", "weight")]).toEqual(Array(2).fill([{ fontFamily: "Inter", fontStyle: "Bold" }, sans, []]));
    expect(font("Inter", "600")).toEqual([{ fontFamily: "Inter", fontStyle: "Regular" }, undefined, ["Inter has no style for weight 600 in this Figma file: name in figma.fonts a family Figma has at that weight, or one with a weight axis"]]);
    // Where the family takes any weight (0265), a weight with no style of its own is the style below it, drawn at the weight.
    file.fonts.Inter!.push(AXIS);
    expect([font("Inter", "450"), font("Inter", "600")]).toEqual([[{ fontFamily: "Inter", fontStyle: "Regular", fontWeight: 450 }, undefined, []], [{ fontFamily: "Inter", fontStyle: "Medium", fontWeight: 600 }, undefined, []]]);
    file.fonts.Inter!.pop();
    expect(font("Arial", "400")).toEqual([undefined, undefined, ['"Arial" is not a font this Figma file can use. Name the family Figma draws in its place in the setup file (figma.fonts)']]);
    // An italic text is written as the italic style of its weight, and reads back as italic at that weight. Where the family has none, the text stays upright and it is said.
    file.fonts.Inter!.push("Italic", "Bold Italic");
    const slant = (weight: string) => {
      const planned = plan(set, file, wanted((look) => Object.assign(look.label, { "font-weight": weight, "font-style": "italic" })), [at("label/font-weight"), at("label/font-style")]);
      const after = figmaLook(simulate(set, [planned.op!], undefined, file), names, parts, space, file);
      return [planned.op!.variants[0]!.layers[0]!.set, planned.problems, after.facts.get(at("label/font-style")), after.facts.get(at("label/font-weight"))];
    };
    expect(slant("700")).toEqual([{ fontFamily: "Inter", fontStyle: "Bold Italic" }, [], "italic", "700"]);
    expect(slant("400")).toEqual([{ fontFamily: "Inter", fontStyle: "Italic" }, [], "italic", "400"]);
    expect(slant("500")).toEqual([{ fontFamily: "Inter", fontStyle: "Medium" }, ["Inter has no italic style for weight 500 in this Figma file"], "normal", "500"]);
    // A weight only Figma knows is bound, with a style the family is sure to have. A family only Figma knows cannot be named.
    file.variables.push({ id: "V:7", name: "weight/heavy", type: "FLOAT" }, { id: "V:8", name: "font/display", type: "STRING" });
    file.fonts.Mono = ["Light", "Bold"];
    expect(font("Mono", "{weight-heavy}")).toEqual([{ fontFamily: "Mono", fontStyle: "Light" }, { fontWeight: "weight-heavy" }, []]);
    expect(font("Mono", "{weight-medium}")).toEqual([{ fontFamily: "Mono", fontStyle: "Light" }, undefined, ["Mono has no style for weight 500 in this Figma file: name in figma.fonts a family Figma has at that weight, or one with a weight axis"]]);
    expect(font("{font-display}", "400")).toEqual([undefined, undefined, ['"{font-display}" is not a font this Figma file can use. Name the family Figma draws in its place in the setup file (figma.fonts)']]);
    // A token nobody knows is left out: as a weight, the family is still written; as a family, the font is not.
    const ghost = ["token {ghost} is not in code and has no variable in Figma, so nothing is written for it"];
    expect([font("Inter", "{ghost}"), font("{ghost}", "400")]).toEqual([[{ fontFamily: "Inter", fontStyle: "Regular" }, undefined, ghost], [undefined, undefined, ghost]]);
  });
  it("writes a token it cannot bind as a plain value, or not at all, and says so", () => {
    const first = (more: Partial<Parameters<typeof planLook>[0]>, radius = "0px") => {
      const { op, problems, variables } = plan(simulate(null, [create]), fresh(), wanted((look) => void (look.root["border-top-left-radius"] = radius)), [], more);
      return { root: op!.variants[0]!.layers[0]!, tokens: op!.tokens, problems, variables };
    };
    const plain = first({ collection: undefined });
    expect(plain.problems).toEqual(["no variable collection is declared (figma.collection), so new tokens are written as plain values"]);
    expect([plain.tokens, plain.variables, plain.root.set!.gap, plain.root.bind]).toEqual([{ "color-brand": { id: "V:1" } }, [], 8, { fill: "color-brand" }]);
    // In a file without the color's variable, that one is made too, as a color.
    const color = { make: { type: "COLOR", value: rgb(37, 99, 235), collection: "Tokens" } };
    expect(first({ file: { variables: [], fonts: {} } })).toMatchObject({ tokens: { "color-brand": color }, variables: [{}, { id: "color-brand", value: "#2563eb" }] });
    const ghost = first({}, "{ghost}");
    expect(ghost.problems).toEqual(["token {ghost} is not in code and has no variable in Figma, so nothing is written for it"]);
    expect(["topLeftRadius" in ghost.root.set!, "ghost" in ghost.tokens]).toEqual([false, false]);
    // A variable Figma has is bound even when code was not rendered: only the plain value is left out. Its name may be one that every object has.
    const unread = first({ tokens: {}, file: { variables: [...fresh().variables, { id: "V:9", name: "__proto__", type: "FLOAT" }], fonts: {} } }, "{__proto__}");
    expect([unread.root.bind, unread.tokens, "topLeftRadius" in unread.root.set!, "fill" in unread.root.set!])
      .toEqual([{ fill: "color-brand", topLeftRadius: "__proto__" }, JSON.parse('{ "color-brand": { "id": "V:1" }, "__proto__": { "id": "V:9" } }'), false, false]);
  });
  it("makes the variable of an opacity token a hundred times its value, as Figma counts a layer's opacity", () => {
    const dim = { ...tokens, "opacity-muted": token("number", "0.7") };
    const { op, variables } = plan(simulate(null, [create]), fresh(), wanted((look) => void (look.glyph.opacity = "{opacity-muted}")), [], { tokens: dim });
    expect([op!.tokens["opacity-muted"], variables.at(-1)]).toEqual([{ make: { type: "FLOAT", value: 70, collection: "Tokens" } }, { id: "opacity-muted", value: "70" }]);
    expect(op!.variants[0]!.layers[3]).toMatchObject({ set: { opacity: 0.7 }, bind: { opacity: "opacity-muted" } });
  });
  it("draws a drawing from its markup, gives it its color, and reads it back", () => {
    const anatomy: Anatomy = { root: { parts: { mark: { svg: "<svg/>" } } } };
    const none: Space = { props: [], states: [] };
    const fields = { color: "{color-brand}", drawing: "auto", width: "16px", height: "16px", ...flow, opacity: "1", display: "shown" };
    const contract = new Map(Object.entries(fields).map(([field, value]) => [`look/-/default/mark/${field}`, value]));
    const [file, set] = [fresh(), simulate(null, [{ op: "create", name: "Dot", axes: [], props: [] }])];
    const { op } = planLook({ anatomy, contract, set, file, tokens, space: none, write: new Set(), labels: new Map(), look: figmaLook(set, axes(), anatomy, none, file) });
    expect(op!.variants[0]!.layers).toEqual([{ path: [] }, { path: ["mark"], make: { type: "icon", index: 0 }, svg: "<svg/>", set: { color: rgb(37, 99, 235), width: 16, height: 16, ...flow, opacity: 1, display: "shown" }, bind: { color: "color-brand" } }]);
    const after = simulate(set, [op!], undefined, file);
    const read = () => figmaLook(after, axes(), anatomy, none, file);
    expect(Object.fromEntries([...read().facts].filter(([address]) => address.includes("/mark/")))).toEqual(Object.fromEntries(contract));
    // Another drawing in the contract is a write that makes the layer's drawing again with every field of it, and it is read back (0139).
    const other = new Map([...contract, ["look/-/default/mark/drawing", "<svg><path/></svg>"]]);
    const again = planLook({ anatomy, contract: other, set: after, file, tokens, space: none, write: new Set(["look/-/default/mark/drawing"]), labels: new Map(), look: read() });
    expect(again.op!.variants[0]!.layers.at(-1)).toMatchObject({ path: ["mark"], make: { type: "icon", index: 0 }, svg: "<svg><path/></svg>", set: { width: 16, opacity: 1 }, bind: { color: "color-brand" } });
    const redrawn = simulate(after, [again.op!], undefined, file);
    expect([redrawn.variants[0]!.layer!.children.length, figmaLook(redrawn, axes(), anatomy, none, file).facts.get("look/-/default/mark/drawing")]).toEqual([1, "<svg><path/></svg>"]);
    // A layer a designer put there instead (an instance of their own icon) is no drawing the tool made.
    after.variants[0]!.layer!.children[0]!.type = "other";
    expect(read().cant.get("look/-/default/mark/color")).toBe('layer "mark" is not a drawing the tool made');
  });
  it("draws a part in full where its layer is missing or its variant is a new copy, and names a property Figma lacks", () => {
    const { set, file } = drawn();
    set.variants[0]!.layer!.children.pop(); // Small, Default: someone deleted "Icon box".
    set.variants[1]!.pending = true; // Small, Hover: a copy that is not drawn yet. Its layers are there.
    const { op, problems } = plan(set, file, wanted(), [], { labels: new Map([["children", "Label"]]) });
    /** A write in short: where, whether its layer is made, its text or text property, and how many values it sets. */
    const shape = (write: LayerWrite) =>
      [write.path.join("/"), write.make ? `made at ${write.make.index}` : "there", write.characters ?? write.textProperty ?? "", Object.keys(write.set ?? {}).length, ...(write.order ? [write.order.join(" ")] : [])];
    expect(op!.variants.map((variant) => [variant.nodeId, variant.layers.map(shape)])).toEqual([
      // A box with no border is written with no stroke, in place of four widths, a color, four sides' own colors and a style. A text is written
      // with one style of its font, in place of its weight and its slant. The order of its layers is no value of its own:
      // the frame a layer is made in is told the order, and so is a frame that is drawn in full. A variant's own frame is never told whether it
      // is displayed: Figma cannot hide a variant in one variant. The width a root that fills is shown at is its frame's width, and says nothing anywhere else (0050).
      ["sim:2", [["", "there", "", 0, "label Icon box"], ["Icon box", "made at 1", "", B - 11], ["Icon box/glyph", "made at 0", "×", T - 1]]],
      ["sim:3", [["", "there", "", B - 3, "label Icon box"], ["label", "there", "Label", T - 1], ["Icon box", "there", "", B - 11], ["Icon box/glyph", "there", "×", T - 1]]],
    ]);
    expect(problems).toEqual(["icon: Figma has no property for icon yet"]);
    expect(op!.variants.flatMap((variant) => variant.layers).some((write) => "visibleProperty" in write)).toBe(false);
  });
  it("reads a hidden layer as a part that is not displayed, hides the layer where the contract says so, and never a variant's own frame (0047)", () => {
    const { set, file } = drawn();
    const hide = wanted((look, cell) => cell === "size=sm/default" && (look.icon.display = "none"));
    const { op, problems } = plan(set, file, hide, [at("icon/display")]);
    expect([problems, op!.variants.map((variant) => [variant.nodeId, variant.layers])]).toEqual([[], [["sim:2", [{ path: ["Icon box"], set: { display: "none" } }]]]]);
    const after = simulate(set, [op!], undefined, file);
    const read = figmaLook(after, names, parts, space, file).facts;
    expect([read.get(at("icon/display")), read.get(at("icon/display", "hover")), read.get(at("glyph/display")), read.get(at("icon/gap"))]).toEqual(["none", "shown", "shown", "0px"]);
    expect(plan(after, file, hide).op).toBeNull();
    // The root is the variant itself. Figma cannot hide a variant in one variant: nothing is written. The comparison says it (0070).
    const root = plan(set, file, wanted((look) => (look.root.display = "none")), [at("root/display")]);
    expect([root.op, root.problems]).toEqual([null, []]);
  });
  it("writes a look only to a layer of its part's kind, in a new variant too, and names the part in the reader's words where something was to be written", () => {
    // What each part's layer is in Figma, against what the part is: a designer's own frame or text where the tool expects the other.
    for (const [what, path, type, said, lost] of [
      ["a text part whose layer is a frame", ["label"], "frame", 'label: layer "label" is not a text, so nothing is written to it', ["label"]],
      ["a box part whose layer is a text", ["Icon box"], "text", 'icon: layer "Icon box" is not a frame, so nothing is written to it', ["Icon box"]],
      ["a text part whose layer is something else", ["Icon box", "glyph"], "other", 'glyph: layer "glyph" is not a text, so nothing is written to it', ["Icon box/glyph"]],
    ] as const) {
      const { set, file } = drawn();
      const layerAt = (variant: number) => path.reduce((layer, name) => layer.children.find((child) => child.name === name)!, set.variants[variant]!.layer!);
      // Small, Hover is a copy that is still to be drawn: every part of it is written in full. Small, Default is drawn, and one value of the part is to change.
      set.variants[1]!.pending = true;
      for (const variant of [0, 1]) layerAt(variant).type = type;
      const part = said.split(":")[0]!;
      const field = part === "icon" ? "gap" : "font-size";
      const { op, problems } = plan(set, file, wanted((look) => (look[part as "label"][field] = "24px")), [at(`${part}/${field}`)]);
      const written = op!.variants.flatMap((variant) => variant.layers.map((write) => write.path.join("/")));
      expect([what, problems, lost.some((one) => written.includes(one)), op!.variants.map((variant) => variant.nodeId)]).toEqual([what, [said], false, ["sim:3"]]);
    }
    // A rectangle a designer drew is read as a box, and nothing is written to it (0079): the part is named, and the rest is written.
    const { set: shaped, file: its } = drawn();
    for (const variant of shaped.variants) variant.layer!.children.find((child) => child.name === "Icon box")!.shape = true;
    const both = plan(shaped, its, wanted((look) => ((look.icon.gap = "24px"), (look.label["font-size"] = "24px"))), [at("icon/gap"), at("label/font-size")]);
    expect(both.problems).toEqual(["icon: its layer in Figma is a shape, and the tool writes to frames and texts only. Change it in Figma by hand"]);
    expect(both.op!.variants[0]!.layers.map((write) => write.path.join("/"))).toEqual(["label"]);
    // A drawing whose layer is a designer's own frame: no color is written to it, where a frame would take it as a fill.
    const anatomy: Anatomy = { root: { parts: { mark: { svg: "<svg/>" } } } };
    const none: Space = { props: [], states: [] };
    const contract = new Map(Object.entries({ color: "{color-brand}", width: "16px", height: "16px", ...flow, opacity: "1", display: "shown" }).map(([field, value]) => [`look/-/default/mark/${field}`, value]));
    const [file, set] = [fresh(), simulate(null, [{ op: "create", name: "Dot", axes: [], props: [] }])];
    const first = planLook({ anatomy, contract, set, file, tokens, space: none, write: new Set(), labels: new Map(), look: figmaLook(set, axes(), anatomy, none, file) });
    const after = simulate(set, [first.op!], undefined, file);
    Object.assign(after.variants[0]!, { pending: true }).layer!.children[0]!.type = "frame";
    const again = planLook({ anatomy, contract, set: after, file, tokens, space: none, write: new Set(), labels: new Map(), look: figmaLook(after, axes(), anatomy, none, file) });
    expect([again.problems, again.op!.variants[0]!.layers.map((write) => write.path.join("/"))]).toEqual([['mark: layer "mark" is not a drawing the tool made, so nothing is written to it'], [""]]);
  });
});
