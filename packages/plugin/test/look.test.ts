// The plugin's own code, run against stand-ins for Figma's nodes: plain objects with the fields the code touches. They encode what was
// seen in Figma on 2026-12-06 for each case below. Only the live loop and a person check Figma itself.
import { describe, expect, it } from "vitest";
import { applyLook, fileInfo, learn, noteGradients, readLayer, settle, sketch, writeTokens } from "../src/look";
import { picturesOf, setsOn } from "../src/read";
import { applyTargets } from "../src/write";

type Bag = Record<string, unknown>;
const mixed = Symbol("mixed");
(globalThis as Bag).figma = {
  mixed,
  getNodeByIdAsync: async (id: string) => known.get(id),
  createFrame: () => frame("Frame"),
  createRectangle: () => node("RECTANGLE", "Rectangle", { topLeftRadius: 0, topRightRadius: 0, bottomRightRadius: 0, bottomLeftRadius: 0, resize(this: Bag, width: number, height: number) { [this.width, this.height] = [width, height]; } }),
  createComponent: () => frame("Component", { resizeWithoutConstraints: () => {}, componentPropertyDefinitions: {} }, [], {}, "COMPONENT"),
  commitUndo: () => {},
  loadFontAsync: async () => {},
  variables: {
    getLocalVariablesAsync: async () => [...variables.values()],
    getLocalVariableCollectionsAsync: async () => [],
    getVariableByIdAsync: async (id: string) => variables.get(id),
    setBoundVariableForPaint: (paint: Bag, field: string, bound: Bag) => ({ ...paint, boundVariables: { [field]: { id: bound.id } } }),
    // As the running plugin was seen to (0250): what comes back has no spread.
    setBoundVariableForEffect: (effect: Bag, field: string, bound: Bag) => ({ ...effect, spread: 0, boundVariables: { ...(effect.boundVariables as Bag), [field]: { id: bound.id } } }),
    createVariableCollection: (name: string) => ({ name, defaultModeId: "mode" }),
    // Figma takes no dot in a variable's name (seen on 2026-12-13).
    createVariable(name: string, collection: Bag, type: string) {
      if (name.includes(".")) throw new Error("in createVariable: invalid variable name");
      // Figma holds a name once in a collection, not once in a file.
      if (variables.has(`${collection.name}/${name}`)) throw new Error("in createVariable: duplicate variable name");
      return variable(`${collection.name}/${name}`, 0, { name, resolvedType: type, setValueForMode() {}, setVariableCodeSyntax(this: Bag, _platform: string, syntax: string) { this.syntax = syntax; } });
    },
  },
  listAvailableFontsAsync: async () => [],
};
const known = new Map<string, Bag>();
/** The file's variables: each is worth one number, whatever layer asks. */
const variables = new Map<string, Bag>();
const variable = (id: string, value: number, more: Bag = {}): Bag => (variables.set(id, { id, resolveForConsumer: () => ({ value }), ...more }), variables.get(id)!);
let ids = 0;
/** A node with what every layer has. `data` is its plugin data, `children` what is under it. */
function node(type: string, name: string, over: Bag = {}, children: Bag[] = [], data: Record<string, string> = {}): Bag {
  const walk = (under: Bag[]): Bag[] => under.flatMap((child) => [child, ...walk(child.children as Bag[])]);
  const made: Bag = {
    id: `n${++ids}`, type, name, visible: true, removed: false, parent: /^COMPONENT/.test(type) ? { type: "PAGE", children: [], parent: null, loadAsync: async () => {} } : null, children, x: 0, y: 0, width: 100, height: 40, opacity: 1, rotation: 0, blendMode: "PASS_THROUGH",
    fills: [], strokes: [], effects: [], strokeWeight: 0, strokeAlign: "INSIDE", dashPattern: [], boundVariables: {}, componentPropertyReferences: {},
    constraints: { horizontal: "MIN", vertical: "MIN" }, layoutPositioning: "AUTO", layoutSizingHorizontal: "HUG", layoutSizingVertical: "HUG",
    getPluginData: (key: string) => data[key] ?? "", setPluginData: (key: string, value: string) => void (value === "" ? delete data[key] : (data[key] = value)),
    findAll: (test: (one: Bag) => boolean) => walk(children).filter(test),
    findAllWithCriteria: ({ types }: { types: string[] }) => walk(children).filter((one) => types.includes(one.type as string)),
    // A layer is under one frame at a time: putting it somewhere takes it from where it was.
    insertChild: (at: number, child: Bag) => {
      const from = child.parent as Bag | null;
      if (from) (from.children as Bag[]).splice((from.children as Bag[]).indexOf(child), 1);
      children.splice(at, 0, child);
      child.parent = made;
    },
    appendChild: (child: Bag) => (made.insertChild as (at: number, child: Bag) => void)(children.length - (child.parent === made ? 1 : 0), child),
    remove: () => {
      const from = made.parent as Bag | null;
      if (from) (from.children as Bag[]).splice((from.children as Bag[]).indexOf(made), 1);
      made.removed = true;
    },
    // A resize fixes both sizes (the plugin's own belief, from Figma's documentation), and takes no size under 0.01 or that is no number.
    resize: (width: number, height: number) => {
      if (!(width >= 0.01 && height >= 0.01)) throw new Error(`in resize: Expected width and height to be >= 0.01, got ${width} and ${height}`);
      [made.width, made.height, made.layoutSizingHorizontal, made.layoutSizingVertical] = [width, height, "FIXED", "FIXED"];
    },
    loadAsync: async () => {},
    // A field that is bound takes what its variable is worth. Figma keeps a line's width under its top side.
    setBoundVariable: (field: string, bound: Bag | null) => {
      if (!bound) return void delete (made.boundVariables as Bag)[field === "strokeWeight" ? "strokeTopWeight" : field];
      made[field] = (bound.resolveForConsumer as () => { value: number })().value;
      (made.boundVariables as Bag)[field === "strokeWeight" ? "strokeTopWeight" : field] = { id: bound.id };
    },
    data,
    ...over,
  };
  // Seen in Figma on 2026-12-06: giving a layer its effects takes an effect style off it.
  let effects = made.effects;
  // Seen on a kit's set on 2026-12-15, as Figma's documentation says: a frame takes a shadow's spread only where it clips, and one that stops
  // clipping has lost it. (The documentation asks for a fill too, which was not seen.)
  const takes = () => !/FRAME|COMPONENT|INSTANCE/.test(type) || !!made.clipsContent;
  const spent = (all: Bag[]): Bag[] => (takes() ? all : all.map((one) => ("spread" in one ? { ...one, spread: 0 } : one)));
  Object.defineProperty(made, "effects", { enumerable: true, get: () => effects, set: (next) => void ([effects, made.effectStyleId] = [spent(next), ""]) });
  let clips = made.clipsContent;
  Object.defineProperty(made, "clipsContent", { enumerable: true, get: () => clips, set: (next) => void ((clips = next), (effects = spent(effects as Bag[]))) });
  // Seen on the same set: a plain number written over a bound field takes the binding away only where it is another number.
  for (const key of ["itemSpacing", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "topLeftRadius", "topRightRadius", "bottomRightRadius", "bottomLeftRadius"].filter((key) => key in made)) {
    let value = made[key];
    Object.defineProperty(made, key, { enumerable: true, get: () => value, set: (next) => void (next !== value && delete (made.boundVariables as Bag)[key], (value = next)) });
  }
  // Seen the same day: a text that is let hug along its width hugs in height too, whatever its height was set to, and is 20 high for one line.
  if (type === "TEXT") {
    let [wide, high] = [made.layoutSizingHorizontal, made.layoutSizingVertical];
    // Seen in Figma on 2026-12-12: a text in a frame with no auto layout is not told to hug. Figma refuses the write.
    const refuse = (axis: string, next: unknown) => {
      if (next === "HUG" && made.parent && !["HORIZONTAL", "VERTICAL"].includes((made.parent as Bag).layoutMode as string)) throw new Error(`in set_layoutSizing${axis}: node must be an auto-layout frame or a child of an auto-layout frame`);
    };
    Object.defineProperty(made, "layoutSizingHorizontal", { enumerable: true, get: () => wide, set: (next) => void (refuse("Horizontal", next), (wide = next), next === "HUG" && ([high, made.height] = ["HUG", 20])) });
    Object.defineProperty(made, "layoutSizingVertical", { enumerable: true, get: () => high, set: (next) => void (refuse("Vertical", next), (high = next)) });
  }
  // Seen in Figma on 2026-12-12: a frame that turns keeps which of its layers fill along its direction and which across, so each one's two sizes change places.
  let mode = made.layoutMode;
  Object.defineProperty(made, "layoutMode", { enumerable: true, get: () => mode, set: (next) => {
    if (["HORIZONTAL", "VERTICAL"].includes(mode as string) && next !== mode) for (const child of children) [child.layoutSizingHorizontal, child.layoutSizingVertical, child.width, child.height] = [child.layoutSizingVertical, child.layoutSizingHorizontal, child.height, child.width];
    // Seen in Figma on 2026-12-15: so do the frame's own, its sizing along and across staying where they were (0273).
    if (["HORIZONTAL", "VERTICAL"].includes(mode as string) && ["HORIZONTAL", "VERTICAL"].includes(next as string) && next !== mode) [made.layoutSizingHorizontal, made.layoutSizingVertical] = [made.layoutSizingVertical, made.layoutSizingHorizontal];
    mode = next;
  } });
  // Seen in Figma on 2026-12-13: a least or a largest size is refused on a frame that has no auto layout and is in none.
  const auto = (one: Bag | null) => !!one && ["HORIZONTAL", "VERTICAL"].includes(one.layoutMode as string);
  for (const key of ["minWidth", "minHeight", "maxWidth", "maxHeight"].filter((key) => key in made)) {
    let limit = made[key];
    Object.defineProperty(made, key, { enumerable: true, get: () => limit, set: (next) => {
      if (next !== null && !auto(made) && !auto(made.parent as Bag | null)) throw new Error(`in set_${key}: Can only set ${key} on auto layout nodes and their children`);
      limit = next;
    } });
  }
  if (type === "INSTANCE") for (const [key, value] of Object.entries({ getMainComponentAsync: async () => null, componentProperties: {} })) made[key] ??= value;
  for (const child of children) child.parent = made;
  known.set(made.id as string, made);
  return made;
}
const frame = (name: string, over: Bag = {}, children: Bag[] = [], data: Record<string, string> = {}, type = "FRAME"): Bag =>
  node(type, name, {
    layoutMode: "HORIZONTAL", layoutWrap: "NO_WRAP", primaryAxisAlignItems: "MIN", counterAxisAlignItems: "MIN", itemSpacing: 0, clipsContent: false,
    paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0, strokeTopWeight: 0, strokeRightWeight: 0, strokeBottomWeight: 0, strokeLeftWeight: 0,
    topLeftRadius: 0, topRightRadius: 0, bottomRightRadius: 0, bottomLeftRadius: 0, minWidth: null, minHeight: null, maxWidth: null, maxHeight: null, ...over,
  }, children, data);
const solid = (r: number, over: Bag = {}): Bag => ({ type: "SOLID", color: { r, g: 0, b: 0 }, ...over });
/** A gradient straight to the right, as Figma has one that the tool fitted to a frame 100 by 40. */
const toRight = (over: Bag = {}): Bag => ({ type: "GRADIENT_LINEAR", gradientTransform: [[1, 0, 0], [0, 0.4, 0.3]], gradientStops: [{ position: 0, color: { r: 1, g: 1, b: 1, a: 1 }, boundVariables: { color: { type: "VARIABLE_ALIAS", id: "V:stop" } } }, { position: 1, color: { r: 0, g: 0, b: 0, a: 1 } }], ...over });
const read = (layer: Bag) => readLayer(layer as never);
/** Where a gradient's line runs, to three decimals. */
const line = (paint: Bag) => (paint.gradientTransform as number[][]).map((row) => row.map((n) => Math.round(n * 1000) / 1000 + 0));

describe("what the plugin reads", () => {
  it("reads an outline or shadows whose layer is hidden as none", () => {
    const ring = (visible: boolean) => frame("outline", { visible, x: -6, strokeWeight: 4, strokes: [solid(1)], boundVariables: { strokeTopWeight: { id: "V:width" } } }, [], { "dsc-ring": "ring" });
    const shade = (visible: boolean) => node("RECTANGLE", "shadow", { visible, effects: [{ type: "DROP_SHADOW", visible: true, blendMode: "NORMAL", offset: { x: 0, y: 4 }, radius: 12, spread: 2, color: { r: 0, g: 0, b: 0, a: 0.5 } }] }, [], { "dsc-shade": "shade" });
    const shown = read(frame("root", {}, [shade(true), ring(true)]));
    expect([shown.values.outlineWidth, shown.values.outlineOffset, shown.bound.outlineWidth, shown.values.shadow]).toEqual([4, 2, "V:width", "0px 4px 12px 2px #000000/50%"]);
    // A designer hid both layers: the set shows neither, and that is what is read. Neither is a part's layer.
    const hidden = read(frame("root", {}, [shade(false), ring(false)]));
    expect([hidden.values.outlineWidth, hidden.values.outlineOffset, hidden.values.outlineColor, hidden.bound.outlineWidth, hidden.values.shadow, hidden.children]).toEqual([0, 0, null, undefined, "none", []]);
  });

  it("lets a variable speak for a color only where the paint shows it as it is", () => {
    const bound = (opacity: number) => solid(1, { opacity, boundVariables: { color: { id: "V:color" } } });
    const at = (opacity: number) => read(frame("root", { fills: [bound(opacity)], strokes: [bound(opacity)], strokeTopWeight: 1 }, [node("TEXT", "label", { fills: [bound(opacity)], fontName: { family: "Inter", style: "Regular" }, fontWeight: 400, fontSize: 14, lineHeight: { unit: "AUTO" }, letterSpacing: { unit: "PIXELS", value: 0 }, textCase: "ORIGINAL", textDecoration: "NONE", textAlignHorizontal: "LEFT", textTruncation: "DISABLED", characters: "Hi", textAutoResize: "WIDTH_AND_HEIGHT" })]));
    const [full, half] = [at(1), at(0.5)];
    expect([full.bound.fill, full.bound.stroke, full.children[0]!.bound.color]).toEqual(["V:color", "V:color", "V:color"]);
    // At half opacity what shows is another color. It reads as that color, and no variable speaks for it.
    expect([half.bound.fill, half.bound.stroke, half.children[0]!.bound.color]).toEqual([undefined, undefined, undefined]);
    expect([half.values.fill, half.children[0]!.values.color]).toEqual([{ r: 255, g: 0, b: 0, a: 0.5 }, { r: 255, g: 0, b: 0, a: 0.5 }]);
  });

  it("lets a see-through variable speak for a paint that stands at the variable's own opacity", async () => {
    // Seen in Figma on 2026-12-10: a paint bound to a color variable that is 6% there reads back at an opacity of 0.06, whatever was written.
    variables.set("V:faint", { id: "V:faint", resolveForConsumer: () => ({ value: { r: 0, g: 0, b: 0.2, a: 0.06 } }) });
    await learn();
    const bound = (opacity: number) => solid(1, { opacity, boundVariables: { color: { id: "V:faint" } } });
    const at = (opacity: number) => read(frame("root", { fills: [bound(opacity)], strokes: [bound(opacity)], strokeTopWeight: 1 }));
    expect([at(0.05999999865889549).bound.fill, at(0.05999999865889549).bound.stroke]).toEqual(["V:faint", "V:faint"]);
    // A text bound to such a variable read back at full opacity that day, so that counts too.
    expect(at(1).bound.fill).toBe("V:faint");
    // At another opacity what shows is not the variable's color: a designer changed the paint.
    expect(at(0.5).bound.fill).toBe(undefined);
    variables.delete("V:faint");
    await learn();
  });

  it("says can't compare, with the reason, for a paint in a blend mode and for a picture that is turned or filtered: neither shows as it is", () => {
    const blended = solid(1, { blendMode: "MULTIPLY" });
    const text = { fontName: { family: "Inter", style: "Regular" }, fontWeight: 400, fontSize: 14, lineHeight: { unit: "AUTO" }, letterSpacing: { unit: "PIXELS", value: 0 }, textCase: "ORIGINAL", textDecoration: "NONE", textAlignHorizontal: "LEFT", textTruncation: "DISABLED", characters: "Hi" };
    const mixed = read(frame("root", { fills: [blended] }, [node("TEXT", "label", { ...text, fills: [blended] })]));
    expect([mixed.values.fill, mixed.cant.fill, mixed.children[0]!.values.color, mixed.children[0]!.cant.color]).toEqual([undefined, "its fill is in a blend mode other than normal, so it does not show as its own color", undefined, "its fill is in a blend mode other than normal, so it does not show as its own color"]);
    const picture = (over: Bag) => read(frame("root", { fills: [{ type: "IMAGE", imageHash: "a".repeat(40), scaleMode: "FILL", ...over }] }));
    expect([picture({}).values.gradient, picture({ filters: { exposure: 0, contrast: 0 } }).values.gradient]).toEqual([`url(#${"a".repeat(40)}) cover`, `url(#${"a".repeat(40)}) cover`]);
    for (const turned of [picture({ rotation: 90 }), picture({ filters: { exposure: 0.4 } })]) expect([turned.values.gradient, turned.cant.gradient]).toEqual([undefined, expect.stringContaining("a picture that is turned or filtered")]);
    // A picture's scale counts only where it is tiled. Seen in Figma: a tile at 50% changed to Fill or Fit keeps the factor in its paint.
    const scaled = (scaleMode: string, scalingFactor: number) => picture({ scaleMode, scalingFactor }).values.gradient;
    expect([scaled("FILL", 0.5), scaled("FIT", 0.5), scaled("TILE", 1), scaled("TILE", 0.5)]).toEqual([`url(#${"a".repeat(40)}) cover`, `url(#${"a".repeat(40)}) contain`, `url(#${"a".repeat(40)}) repeat`, undefined]);
    // A crop is the piece that shows, as parts of the picture: said as how large the picture is for the box, and where it stands (0214).
    const crop = (across: [number, number], down: [number, number], skew = 0) => picture({ scaleMode: "CROP", imageTransform: [[across[0], skew, across[1]], [0, down[0], down[1]]] }).values.gradient;
    expect([crop([1, 0], [0.678, 0]), crop([0.5, 0.125], [0.5, 0.5]), crop([1, 0], [1.2, -0.1]), crop([1, 0], [0.5, 0], 0.2)]).toEqual([`url(#${"a".repeat(40)}) 100% 147.49% at 50% 0%`, `url(#${"a".repeat(40)}) 200% 200% at 25% 100%`, undefined, undefined]);
  });

  it("reads a drawing's color from every shape that takes it, and no color where they show more than one", () => {
    const shape = (r: number) => node("VECTOR", "shape", { strokes: [solid(r)] }, [], { "dsc-icon": "s" });
    const icon = (second: number) => node("FRAME", "icon", {}, [shape(1), shape(second)], { "dsc-icon": "icon" });
    expect(read(icon(1)).values.color).toEqual({ r: 255, g: 0, b: 0, a: 1 });
    // A drawing the tool made says the markup it was made from, where its layer keeps it (0139).
    expect([read(node("FRAME", "icon", {}, [shape(1)], { "dsc-icon": "icon", "dsc-drawn": "<svg/>" })).drawn, read(icon(1)).drawn]).toEqual(["<svg/>", undefined]);
    // A shape a designer hid shows no color.
    expect(read(node("FRAME", "icon", {}, [shape(1), { ...shape(0.5), visible: false }], { "dsc-icon": "icon" })).values.color).toEqual({ r: 255, g: 0, b: 0, a: 1 });
    const two = read(icon(0.5));
    expect([two.values.color, two.cant.color]).toEqual([undefined, "its shapes that take the text color do not all show one color"]);
    // A shape with no paint beside one with a gradient: nothing shows on one and something the tool cannot name on the other. That is not one
    // color, whichever of the two comes first.
    const bare = node("VECTOR", "shape", { strokes: [] }, [], { "dsc-icon": "s" });
    const graded = node("VECTOR", "shape", { strokes: [{ type: "GRADIENT_LINEAR", gradientStops: [] }] }, [], { "dsc-icon": "s" });
    for (const shapes of [[bare, graded], [graded, bare]]) {
      const mixed = read(node("FRAME", "icon", {}, shapes, { "dsc-icon": "icon" }));
      expect([mixed.values.color, mixed.cant.color]).toEqual([undefined, "its shapes that take the text color do not all show one color"]);
    }
    // A drawing whose shapes still show the plugin's own mark was given no color: there is none to read (0303).
    const marked = node("VECTOR", "shape", { strokes: [{ type: "SOLID", visible: true, opacity: 1, blendMode: "NORMAL", color: { r: 1 / 255, g: 2 / 255, b: 3 / 255 } }] }, [], { "dsc-icon": "s" });
    const unwritten = read(node("FRAME", "icon", {}, [marked], { "dsc-icon": "icon" }));
    expect([unwritten.values.color, unwritten.cant.color]).toEqual([undefined, "no color has been written to it yet"]);
  });
  it("reads a rectangle as a frame with no auto layout and nothing in it, says it is a shape, and reads none with a blend mode (0079)", () => {
    const corners = { topLeftRadius: 9, topRightRadius: 9, bottomRightRadius: 9, bottomLeftRadius: 9 };
    const sides = { strokeTopWeight: 0, strokeRightWeight: 0, strokeBottomWeight: 0, strokeLeftWeight: 0, minWidth: null, minHeight: null, maxWidth: null, maxHeight: null };
    const thumb = node("RECTANGLE", "thumb", { ...corners, ...sides, width: 18, height: 18, fills: [solid(1)], layoutSizingHorizontal: "FIXED", layoutSizingVertical: "FIXED" });
    const blend = node("RECTANGLE", "sheen", { ...corners, ...sides, blendMode: "OVERLAY" });
    const track = frame("switch", {}, [thumb, blend]);
    const [one, other] = read(track).children;
    expect([one!.type, one!.shape, one!.values.width, one!.values.fill, one!.values.topLeftRadius, one!.cant.direction, one!.children]).toEqual(["frame", true, 18, { r: 255, g: 0, b: 0, a: 1 }, 9, "it has no auto layout", []]);
    expect([other!.type, other!.shape, other!.values]).toEqual(["other", undefined, {}]);
  });
  it("reads a frame with no auto layout at its size, and what is in it where its constraints hold it (0081)", () => {
    const fixed = { layoutSizingHorizontal: "FIXED", layoutSizingVertical: "FIXED" };
    const fill = frame("indicator", { ...fixed, x: 0, y: 0, width: 50, height: 4, constraints: { horizontal: "MIN", vertical: "STRETCH" } });
    const scaled = frame("glow", { ...fixed, x: 10, y: 0, width: 20, height: 4, constraints: { horizontal: "SCALE", vertical: "MIN" } });
    const bar = frame("bar", { ...fixed, layoutMode: "NONE", width: 200, height: 4 }, [fill, scaled], {}, "COMPONENT");
    const got = read(bar);
    const place = (one: typeof got) => ["top", "right", "bottom", "left"].map((side) => one.values[side] ?? one.cant[side]);
    expect([got.values.width, got.values.height, got.cant.direction, place(got)]).toEqual([200, 4, "it has no auto layout", ["auto", "auto", "auto", "auto"]]);
    expect([got.children[0]!.values.width, got.children[0]!.values.height, place(got.children[0]!)]).toEqual([50, "fill", [0, "auto", 0, 0]]);
    expect([got.children[1]!.values.width, place(got.children[1]!)]).toEqual([20, [0, "auto", "auto", 10]]);
    // One that scales and covers its frame is held to both sides, and one held to the middle that stands elsewhere has its place (0205).
    const scales = { constraints: { horizontal: "SCALE", vertical: "SCALE" } };
    const [cover, off] = [frame("cover", { ...fixed, ...scales, x: 0, y: 0, width: 200, height: 4 }), frame("off", { ...fixed, x: 30, y: 0, width: 20, height: 4, constraints: { horizontal: "CENTER", vertical: "MIN" } })];
    const track = read(frame("track", { ...fixed, layoutMode: "NONE", width: 200, height: 4 }, [cover, off], {}, "COMPONENT")).children;
    expect([track[0]!.values.width, track[0]!.values.height, place(track[0]!), place(track[1]!)]).toEqual(["fill", "fill", [0, 0, 0, 0], [0, "auto", "auto", 30]]);
    // Half a pixel off the middle is the middle: a text that hugs is rounded to a whole pixel under it.
    const middle = { ...fixed, width: 67.27, height: 4, y: 0, constraints: { horizontal: "CENTER", vertical: "MIN" } };
    const label = read(frame("label", { ...fixed, layoutMode: "NONE", width: 48, height: 4 }, [frame("near", { ...middle, x: -10.135 }), frame("far", { ...middle, x: -11 })], {}, "COMPONENT")).children;
    expect([place(label[0]!)[3], place(label[1]!)[3]]).toEqual(["center", -11]);
    // Under a border too: from the frame's own edges, its sides are the border's width outside the room in it.
    const line = { strokes: [{ type: "SOLID", color: { r: 0, g: 0, b: 0 }, opacity: 1 }], strokesIncludedInLayout: true, strokeWeight: 1, strokeTopWeight: 1, strokeRightWeight: 1, strokeBottomWeight: 1, strokeLeftWeight: 1 };
    const under = read(frame("edge", { ...fixed, ...line, layoutMode: "NONE", width: 200, height: 4 }, [frame("all", { ...fixed, ...scales, x: 0, y: 0, width: 200, height: 4 })], {}, "COMPONENT")).children[0]!;
    expect([under.values.width, place(under)]).toEqual(["fill", [-1, -1, -1, -1]]);
  });
  it("reads dashes of a length of their own as dashes, and names the length (0207)", () => {
    const edged = (dashPattern: number[], weight = 1) => read(frame("box", { strokes: [{ type: "SOLID", color: { r: 0, g: 0, b: 0 }, opacity: 1 }], strokesIncludedInLayout: true, strokeWeight: weight, strokeTopWeight: weight, strokeRightWeight: weight, strokeBottomWeight: weight, strokeLeftWeight: weight, dashPattern }));
    const said = (one: ReturnType<typeof edged>) => [one.values.strokeStyle, one.extra];
    expect([said(edged([])), said(edged([3, 2])), said(edged([5, 5])), said(edged([2, 6], 2))]).toEqual([["solid", []], ["dashed", []], ["dashed", ["the length of its border's dashes (5, 5)"]], ["dotted", ["the length of its border's dashes (2, 6)"]]]);
  });
  it("reads a frame that hugs nothing the tool reads at the size it stands at (0080)", () => {
    const icon = node("INSTANCE", "Abstract / info", { width: 16, height: 16 });
    const [holder, row] = [frame("icon-container", { width: 16, height: 16 }, [icon]), frame("row", { width: 40, height: 16 }, [frame("label")])];
    const ring = frame("ring", { layoutPositioning: "ABSOLUTE" });
    const card = frame("card", { width: 60, height: 20 }, [ring, node("INSTANCE", "Slot")]);
    expect([holder, row, card].map((one) => [read(one).values.width, read(one).values.height])).toEqual([[16, 16], ["hug", "hug"], [60, 20]]);
  });
  it("reads a drawing a designer made of one color with Figma's markup of it, its color as the text color (0082)", async () => {
    // What Figma gives for each: white by its name, with the paint's opacity beside it. A hidden layer gives no markup.
    const drawn = (name: string, markup: string | undefined, shapes: Bag[], over: Bag = {}) =>
      node("INSTANCE", name, { width: 9, height: 9, exportAsync: async () => markup ?? Promise.reject(new Error("Failed to export node")), ...over }, shapes);
    const white = { type: "SOLID", color: { r: 1, g: 1, b: 1 }, opacity: 0.5 };
    // The layer's own fill is one a kit gives an icon for the pointer to hit: it shows as nothing, and is no second color.
    const markup = (ink: string) => `<svg width="9" height="9" fill="none"><rect width="9" height="9" fill="white" fill-opacity="0.01"/><path d="M1 5l2 2 5-5" ${ink}/></svg>`;
    const check = drawn("check", markup('stroke="white" stroke-opacity="0.50196"'), [node("VECTOR", "line", { strokes: [white] }), node("VECTOR", "off", { fills: [solid(1)], visible: false })], { fills: [{ ...white, opacity: 0.00001 }], layoutSizingVertical: "FILL" });
    const others = [
      drawn("two colors", "<svg/>", [node("VECTOR", "a", { fills: [solid(1)] }), node("VECTOR", "b", { fills: [solid(0.5)] })]),
      drawn("words", "<svg/>", [node("TEXT", "label", { fills: [solid(1)] })]),
      drawn("blended", "<svg/>", [node("VECTOR", "a", { fills: [solid(1)], blendMode: "MULTIPLY" })]),
      drawn("nothing shows", "<svg/>", [node("VECTOR", "a")]),
      drawn("hidden", undefined, [node("VECTOR", "a", { fills: [solid(1)] })], { visible: false }),
    ];
    // A frame that hugs a drawing hugs it: the drawing is read. One that hugs a layer that is not read is as large as it stands (0080).
    const [holder, bare] = [frame("holder", { width: 9, height: 9 }, [check]), frame("bare", { width: 9, height: 9 }, [others[0]!])];
    const variant = frame("variant", {}, [holder, bare, ...others.slice(1)]);
    await sketch(variant as never);
    const got = read(check);
    expect([got.type, got.shape, got.svg, got.children]).toEqual(["icon", true, markup('stroke="currentColor"'), []]);
    // It is as large as it stands, also where it fills its frame.
    expect([got.values.color, got.values.width, got.values.height, got.values.display, got.cant]).toEqual([{ r: 255, g: 255, b: 255, a: 0.5 }, 9, 9, "shown", {}]);
    expect(others.map((one) => [read(one).type, read(one).svg])).toEqual(others.map(() => ["other", undefined]));
    expect([read(holder).values.width, read(bare).values.width]).toEqual(["hug", 9]);
    // What is read next starts with no drawing of the last read.
    await sketch(frame("another") as never);
    expect(read(check).type).toBe("other");
  });
  it("reads a component that is nothing but shapes of one color as one drawing that fills it (0195)", async () => {
    const clear = { type: "SOLID", color: { r: 1, g: 1, b: 1 }, opacity: 0.00001 };
    const markup = '<svg width="16" height="16" fill="none"><rect width="16" height="16" fill="white" fill-opacity="0.01"/>\n<path d="M1 5l2 2 5-5" fill="black"/></svg>';
    const icon = (shapes: Bag[], over: Bag = {}) => frame("icon", { layoutMode: "NONE", width: 16, height: 16, fills: [clear], exportAsync: async () => markup, ...over }, shapes, {}, "COMPONENT");
    const black = () => node("VECTOR", "line", { fills: [solid(0)], exportAsync: async () => "<svg/>" });
    const one = icon([black(), black()]);
    await sketch(one as never);
    const got = read(one);
    expect(got.children.map((child) => [child.name, child.type, child.svg, child.values.width, child.values.height])).toEqual([["drawing", "icon", '<svg width="16" height="16" fill="none"><path d="M1 5l2 2 5-5" fill="currentColor"/></svg>', "fill", "fill"]]);
    // With a fill of its own that shows, or auto layout, it is a box with drawings in it.
    for (const other of [icon([black(), black()], { fills: [solid(1)] }), icon([black(), black()], { layoutMode: "HORIZONTAL" })]) {
      await sketch(other as never);
      expect(read(other).children.map((child) => child.name)).toEqual(["line", "line"]);
    }
  });
});

/** A set that others can hold, as Figma gives one: an instance has the set's properties, is told another variant or words, and what is in it has an id that starts with "I". */
function button(): { set: Bag; made: Bag[] } {
  const made: Bag[] = [];
  const variants = ["Size=Sm", "Size=Md"].map((name, i) => frame(name, { width: 40 + i * 20, height: 24 }, [], {}, "COMPONENT"));
  const set = node("COMPONENT_SET", "Button", { defaultVariant: variants[0] }, variants);
  for (const variant of variants)
    variant.createInstance = () => {
      let main = variant;
      const words = node("TEXT", "label", { id: `I${++ids}`, characters: "Button", getRangeAllFontNames: () => [{ family: "Inter", style: "Regular" }], layoutPositioning: "ABSOLUTE", componentPropertyReferences: { characters: "Label#1:0" } });
      const next = node("INSTANCE", "Button", {
        width: 40, height: 24, getMainComponentAsync: async () => main,
        componentProperties: { Size: { type: "VARIANT", value: "Sm" }, "Label#1:0": { type: "TEXT", value: "Button" }, "Icon#1:1": { type: "INSTANCE_SWAP", value: "9:9" } } as Bag,
        setProperties: (given: Bag) => {
          const all = next.componentProperties as Record<string, Bag>;
          for (const [key, value] of Object.entries(given)) {
            if (!all[key]) throw new Error(`in setProperties: Could not find a component property with name: '${key}'`);
            all[key] = { ...all[key], value };
          }
          main = variants.find((one) => one.name === `Size=${all.Size!.value}`)!;
        },
      }, [words]);
      // Seen in Figma on 2026-12-13: an instance that is in no component yet cannot be exposed.
      let exposed = false;
      Object.defineProperty(next, "isExposedInstance", { enumerable: true, get: () => exposed, set: (on: boolean) => {
        let at = next.parent as Bag | null;
        while (at && at.type !== "COMPONENT") at = at.parent as Bag | null;
        if (!at) throw new Error("in set_isExposedInstance: Instance must be contained within a component or component set to be exposed.");
        exposed = on;
      } });
      made.push(next);
      return next;
    };
  return { set, made };
}

describe("a component inside another (0167)", () => {
  it("is drawn as an instance of the other set, told which variant it is and its words, and read back as that", async () => {
    const { set, made } = button();
    const variant = frame("Tone=A", {}, [], {}, "COMPONENT");
    const holder = one(variant);
    const draw = (layers: object[]) => applyLook(holder as never, { op: "look", tokens: {}, variants: [{ nodeId: variant.id as string, layers }] } as never);
    await draw([{ path: ["action"], make: { type: "instance", at: 0 }, instance: { of: set.id, properties: { Size: "Md", Label: "Save" } }, set: { width: "own", height: "own" } }]);
    expect([made.length, made[0]!.name, made[0]!.isExposedInstance, made[0]!.parent === variant]).toEqual([1, "action", true, true]);
    await sketch(holder as never);
    expect(read(made[0]!)).toMatchObject({ type: "other", instance: { of: set.id, properties: { Size: "Md", Label: "Save" }, own: ["width", "height", "color"] } });
    // A frame that hugs nothing but an instance says so beside its size: core knows whether the instance is a part.
    expect(read(variant).hugs).toEqual(["width", "height"]);
    // Told one thing, it keeps the rest, and no second one is made.
    await draw([{ path: ["action"], instance: { of: set.id, properties: { Label: "Send" } } }]);
    await sketch(holder as never);
    expect([made.length, read(made[0]!).instance!.properties]).toEqual([1, { Size: "Md", Label: "Send" }]);
    // Given a width of its own it is no longer as large as its component has it, and it can be given that back.
    await draw([{ path: ["action"], set: { width: 200 } }]);
    await sketch(holder as never);
    expect([read(made[0]!).instance!.own, read(made[0]!).values.width]).toEqual([["height", "color"], 200]);
    await draw([{ path: ["action"], set: { width: "own" } }]);
    await sketch(holder as never);
    expect(read(made[0]!).instance!.own).toEqual(["width", "height", "color"]);
  });

  it("is told what goes in its slot, and says what is there (0201)", async () => {
    const { set, made } = button();
    const [plus, minus] = ["Plus", "Minus"].map((name) => node("COMPONENT", name, {}));
    const variant = frame("Tone=A", {}, [], {}, "COMPONENT");
    const holder = one(variant);
    const draw = (layer: object) => applyLook(holder as never, { op: "look", tokens: {}, variants: [{ nodeId: variant.id as string, layers: [layer] }] } as never);
    const swaps = async () => (await sketch(holder as never), read(made[0]!).instance!.swaps);
    await draw({ path: ["action"], make: { type: "instance", at: 0 }, instance: { of: set.id, properties: { Size: "Md" }, swaps: { Icon: plus!.id } } });
    expect(await swaps()).toEqual({ Icon: plus!.id });
    await draw({ path: ["action"], instance: { of: set.id, properties: {}, swaps: { Icon: minus!.id } } });
    expect([await swaps(), read(made[0]!).instance!.properties]).toEqual([{ Icon: minus!.id }, { Size: "Md", Label: "Button" }]);
    await expect(draw({ path: ["action"], instance: { of: set.id, properties: {}, swaps: { Mark: plus!.id } } })).rejects.toThrow('"action" has no instance swap "Mark"');
  });

  it("gives its drawings the color around them, and lines as wide as their size asks for (0169)", async () => {
    const dark = [{ type: "SOLID", color: { r: 0, g: 0, b: 0 }, opacity: 1 }];
    // An icon drawn by the tool: a shape that takes the text color in its line, and one with a color of its own.
    const drawn = (size: number, id = "") => {
      const shape = (name: string, mark: string) => node("VECTOR", name, { ...(id ? { id: `${id}${name}` } : {}), fills: [], strokes: mark ? dark : [{ ...dark[0], color: { r: 1, g: 0, b: 0 } }], strokeWeight: 2 }, [], { "dsc-icon": mark });
      return frame("svg", { width: size, height: size }, [shape("line", "s"), shape("dot", "")], { "dsc-icon": "icon" });
    };
    const main = frame("Plus", { width: 16, height: 16 }, [drawn(16)], {}, "COMPONENT");
    const made: Bag[] = [];
    main.createInstance = () => (made.push(node("INSTANCE", "Plus", { width: 16, height: 16, getMainComponentAsync: async () => main, componentProperties: {}, setProperties: () => {}, exportAsync: async () => "<svg/>" }, [drawn(16, "I1;")])), made[0]);
    // Seen in Figma on 2026-12-13: one with no property on anything in it cannot be exposed.
    const refuse = () => { throw new Error("in set_isExposedInstance: Can only expose instances that have exposed nested instances or children with component property references."); };
    main.createInstance = ((make) => () => Object.defineProperty((make as () => Bag)(), "isExposedInstance", { get: () => false, set: refuse }))(main.createInstance);
    const variant = frame("Tone=A", {}, [], {}, "COMPONENT");
    const holder = one(variant);
    const draw = (layers: object[]) => applyLook(holder as never, { op: "look", tokens: {}, variants: [{ nodeId: variant.id as string, layers }] } as never);
    const shapes = () => ((made[0]!.children as Bag[])[0]!.children as Bag[]).map((shape) => [((shape.strokes as Bag[])[0]!.color as Bag).b, ((shape.strokes as Bag[])[0]!.color as Bag).r, shape.strokeWeight]);
    await draw([{ path: ["plus"], make: { type: "instance", at: 0 }, instance: { of: main.id, properties: {} }, set: { color: { r: 0, g: 0, b: 255, a: 1 } } }]);
    await sketch(holder as never);
    expect(shapes()).toEqual([[1, 0, 2], [0, 1, 2]]);
    expect([read(made[0]!).instance!.own, read(made[0]!).values.color]).toEqual([["width", "height"], { r: 0, g: 0, b: 255, a: 1 }]);
    // At twice its size its drawing is twice as large, and so is its line.
    (made[0]!.children as Bag[])[0]!.width = 32;
    await draw([{ path: ["plus"], set: { width: 32, color: "own" } }]);
    await sketch(holder as never);
    expect(shapes()[0]).toEqual([0, 0, 4]);
    expect(read(made[0]!).instance!.own).toEqual(["height", "color"]);
  });

  it("names what was changed inside it where no property of it says so (0209)", async () => {
    const red = [{ type: "SOLID", color: { r: 1, g: 0, b: 0 }, opacity: 1 }];
    const inside = (over: { radio?: Bag; tick?: Bag; box?: Bag } = {}) => [
      node("INSTANCE", "Radio", { visible: false, componentProperties: { Status: { type: "VARIANT", value: "off" } }, ...over.radio }),
      node("INSTANCE", "Tick", { visible: false, componentPropertyReferences: { visible: "Tick#1:0" }, ...over.tick }),
      frame("box", over.box ?? {}),
    ];
    const item = frame("Item", {}, inside(), {}, "COMPONENT");
    const said = async (over: Parameters<typeof inside>[0], own: Bag = {}) => {
      const one = node("INSTANCE", "Item #1", { strokes: [], fills: [], exportAsync: () => Promise.reject(new Error("Failed to export node")), getMainComponentAsync: async () => item, componentProperties: {}, ...own }, inside(over));
      await sketch(one as never);
      return read(one).extra;
    };
    const line = (what: string) => [`a change inside it that no property of it says (${what})`];
    // What a property shows is no change, and neither is a paint that does not show.
    expect([await said({}), await said({ tick: { visible: true } }), await said({ box: { fills: [{ ...red[0], opacity: 0.00001 }] } })]).toEqual([[], [], []]);
    expect(await said({ radio: { visible: true } })).toEqual(line('"Radio" is shown'));
    expect(await said({ box: { fills: red } }, { fills: red })).toEqual(line('it has another fill; "box" has another fill'));
    // A component in it that is shown at other options too is said once, and one at other options by what they are.
    const shown = frame("Item", {}, inside({ radio: { visible: true } }), {}, "COMPONENT");
    const at = node("INSTANCE", "Item #2", { getMainComponentAsync: async () => shown }, inside({ radio: { visible: true, componentProperties: { Status: { type: "VARIANT", value: "on" } } } }));
    await sketch(at as never);
    expect(read(at).extra).toEqual(line('"Radio" at Status=on'));
  });

  it("in a slot, stands for what an instance swap of the set says, which is made once with it as the default (0168)", async () => {
    const { set, made } = button();
    const [first, second] = ["Tone=A", "Tone=B"].map((name) => frame(name, {}, [], {}, "COMPONENT")) as [Bag, Bag];
    const properties: Record<string, Bag> = { "Mark#2:0": { type: "BOOLEAN", defaultValue: false } };
    const holder = node("COMPONENT_SET", "Set", { componentPropertyDefinitions: properties, addComponentProperty: (label: string, type: string, value: unknown) => ((properties[`${label}#3:0`] = { type, defaultValue: value }), `${label}#3:0`) }, [first, second]);
    const layers = [{ path: ["mark"], make: { type: "instance", at: 0 }, instance: { of: set.id, properties: { Size: "Md" } }, visibleProperty: "Mark", swapProperty: "Mark swap" }];
    await applyLook(holder as never, { op: "look", tokens: {}, variants: [first, second].map((variant) => ({ nodeId: variant.id as string, layers })) } as never);
    expect(properties["Mark swap#3:0"]).toEqual({ type: "INSTANCE_SWAP", defaultValue: (set.children as Bag[])[1]!.id });
    expect(made.map((each) => each.componentPropertyReferences)).toEqual(Array(2).fill({ visible: "Mark#2:0", mainComponent: "Mark swap#3:0" }));
    expect(read(made[1]!)).toMatchObject({ visibleProperty: "Mark", swapProperty: "Mark swap" });
  });

  it("in a slot of Figma's own, stands in a frame tied to the set's slot property, and reads as if it stood in the frame's place (0248)", async () => {
    const { set, made } = button();
    const [first, second] = ["Tone=A", "Tone=B"].map((name) => frame(name, { layoutMode: "HORIZONTAL" }, [frame("before")], {}, "COMPONENT")) as [Bag, Bag];
    const properties: Record<string, Bag> = { "Mark#2:0": { type: "BOOLEAN", defaultValue: false } };
    const holder = node("COMPONENT_SET", "Set", { componentPropertyDefinitions: properties, addComponentProperty: (label: string, type: string, value: unknown) => ((properties[`${label}#3:0`] = { type, defaultValue: value }), `${label}#3:0`) }, [first, second]);
    const layers = [{ path: ["mark"], make: { type: "instance", index: 1 }, instance: { of: set.id, properties: { Size: "Md" } }, visibleProperty: "Mark", swapProperty: "Mark slot", open: true, set: { width: "fill" } }];
    const draw = () => applyLook(holder as never, { op: "look", tokens: {}, variants: [first, second].map((variant) => ({ nodeId: variant.id as string, layers })) } as never);
    await draw();
    expect(properties["Mark slot#3:0"]).toEqual({ type: "SLOT", defaultValue: "" });
    const slots = [first, second].map((variant) => (variant.children as Bag[])[1]!);
    expect(slots.map((one) => [one.name, one.componentPropertyReferences, (one.children as Bag[])[0] === made[slots.indexOf(one)], one.layoutSizingHorizontal])).toEqual(Array(2).fill(["Mark slot", { visible: "Mark#2:0", slotContentId: "Mark slot#3:0" }, true, "FILL"]));
    expect(made.map((each) => [each.componentPropertyReferences, each.layoutSizingHorizontal])).toEqual(Array(2).fill([{}, "FILL"]));
    // Drawn again, the frame is the one there is; read, it is not there and what is in it is.
    await draw();
    expect([(first.children as Bag[]).length, ((first.children as Bag[])[1]!.children as Bag[]).length]).toEqual([2, 1]);
    expect(read(first).children.map((one) => one.name)).toEqual(["before", "mark"]);
    expect(read(first).children[1]).toMatchObject({ visibleProperty: "Mark", swapProperty: "Mark slot", open: true });
  });

  it("is named where the other set has no such property, or is not in the file", async () => {
    const { set } = button();
    const variant = frame("Tone=A", {}, [], {}, "COMPONENT");
    const draw = (instance: object) => write(variant, [{ path: ["action"], make: { type: "instance", at: 0 }, instance }]);
    await expect(draw({ of: "0:0", properties: {} })).rejects.toThrow('the set that "action" is an instance of is not in this file');
    await expect(draw({ of: set.id, properties: { Shape: "Round" } })).rejects.toThrow('"action" has no property "Shape"');
  });

  it("keeps what is in it: a write beside it changes nothing under it", async () => {
    const { set, made } = button();
    const variant = frame("Tone=A", { width: 240 }, [], {}, "COMPONENT");
    const holder = one(variant);
    const draw = (layers: object[]) => applyLook(holder as never, { op: "look", tokens: {}, variants: [{ nodeId: variant.id as string, layers }] } as never);
    await draw([{ path: ["action"], make: { type: "instance", at: 0 }, instance: { of: set.id, properties: {} } }]);
    const before = everything(holder);
    await draw([{ path: [], set: { fill: { r: 0, g: 0, b: 255, a: 1 } } }]);
    settle(holder as never);
    expect([made.length, changed(before, everything(holder))]).toEqual([1, ["Set/0:Tone=A . fills"]]);
  });
});

/** Everything of every layer under a node, raw: each field the stand-in has, and its plugin data. */
function everything(root: Bag): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (one: Bag, path: string): void => {
    for (const [field, value] of Object.entries(one)) if (typeof value !== "function" && field !== "parent" && field !== "children") out[`${path} . ${field}`] = JSON.stringify(value);
    (one.children as Bag[]).forEach((child, i) => walk(child, `${path}/${i}:${child.name}`));
  };
  walk(root, root.name as string);
  return out;
}
/** What differs between two of those. */
const changed = (before: Record<string, string>, after: Record<string, string>): string[] => [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((key) => before[key] !== after[key]).sort();

/** One variant in a set, and a write of its look. */
const one = (variant: Bag) => node("COMPONENT_SET", "Set", { layoutMode: "HORIZONTAL" }, [variant]);
const write = (variant: Bag, layers: object[]) => applyLook(one(variant) as never, { op: "look", tokens: {}, variants: [{ nodeId: variant.id as string, layers }] } as never);

describe("a token Figma has no variable for", () => {
  it("is made under a name with _ for a dot, which Figma takes in no name, with the token in its code syntax, and found again (0137)", async () => {
    const tokens = { "space-0.5": { make: { type: "FLOAT", value: 2, collection: "Kit" } } };
    // Nothing is drawn: the variables of a write are made first, whatever it draws.
    for (const _ of [1, 2]) await applyLook(one(frame("Type=A", {}, [], {}, "COMPONENT")) as never, { op: "look", tokens, variants: [] } as never);
    const made = [...variables.values()].filter((each) => each.name).map((each) => [each.name, each.syntax]);
    variables.delete("Kit/space-0_5");
    expect(made).toEqual([["space-0_5", "var(--space-0.5)"]]);
  });
  it("is made beside a variable of its name and another kind, which is not its variable, and found again (0152)", async () => {
    // A color a designer named "border", and a width code names the same.
    variable("V:border", 0, { name: "border", resolvedType: "COLOR" });
    const tokens = { border: { make: { type: "FLOAT", value: 1, collection: "Kit" } } };
    for (const _ of [1, 2]) await applyLook(one(frame("Type=A", {}, [], {}, "COMPONENT")) as never, { op: "look", tokens, variants: [] } as never);
    const named = [...variables.values()].filter((each) => each.name === "border").map((each) => [each.id, each.resolvedType]);
    for (const id of ["V:border", "Kit/border"]) variables.delete(id);
    expect(named).toEqual([["V:border", "COLOR"], ["Kit/border", "FLOAT"]]);
  });
});
const mask = (over: Bag = {}) => node("RECTANGLE", "clip", { isMask: true, ...over }, [], { "dsc-mask": "mask" });

describe("the plugin's own layers", () => {
  it("reads a mask a designer hid as no clipping, and shows it again when a write asks for the mask", async () => {
    const hidden = mask({ visible: false });
    const variant = frame("Tone=A", {}, [hidden], {}, "COMPONENT");
    // A hidden mask cuts nothing off (seen in Figma: what the frame shows grows past it).
    expect([read(variant).values.clip, read(variant).clipsBy, read(variant).children]).toEqual(["visible", undefined, []]);
    await write(variant, [{ path: [], set: { clip: "mask" } }]);
    expect([hidden.visible, hidden.isMask, read(variant).values.clip, read(variant).clipsBy]).toEqual([true, true, "hidden", "mask"]);
  });

  it("clips with a mask inside the frame's border, as CSS clips to the padding box (0318)", async () => {
    // A focus ring placed a pixel out over a ghost button's border: CSS cuts that pixel off, and a mask the frame's size kept it.
    const box = frame("Tone=A", { width: 60, height: 36, topLeftRadius: 6, topRightRadius: 6, bottomRightRadius: 6, bottomLeftRadius: 6 }, [], {}, "COMPONENT");
    await write(box, [{ path: [], set: { stroke: { r: 0, g: 0, b: 255, a: 1 }, strokeTopWeight: 1, strokeRightWeight: 1, strokeBottomWeight: 1, strokeLeftWeight: 1, clip: "mask" } }]);
    const made = (box.children as Bag[]).find((child) => child.name === "clip")!;
    expect([made.x, made.y, made.width, made.height, made.topLeftRadius, read(box).values.clip]).toEqual([1, 1, 58, 34, 5, "hidden"]);
  });

  it("reads a border outside its frame as an outline, and writes to it where it is (0189)", async () => {
    const outside = (over: Bag = {}) => frame("knob", { strokes: [solid(1)], strokeAlign: "OUTSIDE", strokeWeight: 4, strokeTopWeight: 4, strokeRightWeight: 4, strokeBottomWeight: 4, strokeLeftWeight: 4, clipsContent: true, boundVariables: { strokeTopWeight: { id: "V:ring" } }, ...over });
    const seen = (layer: Bag) => (({ values, bound, extra, clipsBy }) => [values.strokeTopWeight, values.stroke, values.outlineWidth, values.outlineOffset, (values.outlineColor as Bag | null)?.r, bound.strokeTopWeight, bound.outlineWidth, extra, clipsBy])(read(layer));
    variable("V:ring", 4, { codeSyntax: {} });
    expect(seen(outside())).toEqual([0, null, 4, 0, 255, undefined, "V:ring", [], "mask"]);
    // One in the layout, one on some sides only, one with dashes and one in the middle of the edge stay borders, and are named.
    for (const over of [{ strokesIncludedInLayout: true }, { strokeWeight: figma.mixed }, { dashPattern: [4, 4] }, { strokeAlign: "CENTER" }] as Bag[]) expect([read(outside(over)).values.outlineWidth, read(outside(over)).extra]).toEqual([0, [over.strokeAlign ? "a border on the middle of its frame's edge" : "a border outside its frame, which makes the box larger in code,"]]);
    // Its color and its width go into the same border, which stays outside. Nothing is made beside it, and no mask.
    const blue = { r: 0, g: 0, b: 255, a: 1 };
    const one = outside({ boundVariables: {} });
    await write(frame("Tone=A", {}, [one], {}, "COMPONENT"), [{ path: ["knob"], set: { outlineColor: blue, outlineWidth: 2, outlineOffset: 0, clip: "mask" } }]);
    expect([one.strokeAlign, one.strokeWeight, one.clipsContent, (one.strokes as Bag[]).map((paint) => (paint.color as Bag).b), (one.children as Bag[]).length]).toEqual(["OUTSIDE", 2, true, [1], 0]);
    // With a distance, or a border of the frame's own besides, the outline is a layer, as the tool draws one.
    for (const set of [{ outlineColor: blue, outlineWidth: 4, outlineOffset: 2 }, { stroke: blue, strokeTopWeight: 1, strokeRightWeight: 1, strokeBottomWeight: 1, strokeLeftWeight: 1 }] as Bag[]) {
      const layer = outside();
      await write(frame("Tone=A", {}, [layer], {}, "COMPONENT"), [{ path: ["knob"], set }]);
      const now = read(layer);
      expect([now.values.outlineWidth, now.values.outlineOffset, now.values.strokeTopWeight, now.clipsBy, now.extra]).toEqual([4, set.outlineOffset ?? 0, set.strokeTopWeight ?? 0, "mask", []]);
    }
  });

  it("says a border that takes no room, and writes an outline into it where core says it is one (0191)", async () => {
    const lined = (over: Bag = {}) => frame("chip", { strokes: [solid(1)], strokeWeight: 1, strokeTopWeight: 1, strokeRightWeight: 1, strokeBottomWeight: 1, strokeLeftWeight: 1, clipsContent: true, strokesIncludedInLayout: false, ...over });
    expect([{}, { strokesIncludedInLayout: true }, { layoutMode: "NONE" }, { strokeWeight: figma.mixed }, { strokeAlign: "OUTSIDE" }].map((over) => read(lined(over)).roomless)).toEqual([true, undefined, undefined, undefined, undefined]);
    const blue = { r: 0, g: 0, b: 255, a: 1 };
    const told = async (set: Bag, own?: true) => {
      const layer = lined();
      await write(frame("Tone=A", {}, [layer], {}, "COMPONENT"), [{ path: ["chip"], set, ...(own && { own }) }]);
      return [layer.strokeWeight, (layer.strokes as Bag[]).map((paint) => (paint.color as Bag).b), layer.strokesIncludedInLayout, layer.clipsContent, (layer.children as Bag[]).map((child) => child.name)];
    };
    // As far in as it is wide: the same border, and no mask. Another distance: a layer of its own, under the mask.
    expect(await told({ outlineWidth: 2, outlineOffset: -2, outlineColor: blue, clip: "mask" }, true)).toEqual([2, [1], false, true, []]);
    expect((await told({ outlineWidth: 2, outlineOffset: 1, outlineColor: blue, clip: "mask" }, true)).slice(1)).toEqual([[], false, false, ["outline", "clip"]]);
    // Where core does not say it, the border is a border, and the outline a layer beside it.
    expect(await told({ outlineWidth: 2, outlineOffset: -2, outlineColor: blue, clip: "mask" })).toEqual([1, [0], false, false, ["outline", "clip"]]);
  });

  it("puts an outline under the parts, where what is larger than its box covers it, and one inside the edge over them, also once a mask goes (0221)", async () => {
    // Under a mask the outline lies at the bottom, so the mask does not cut it off. The frame stops clipping and keeps its outline.
    const ring = frame("outline", { x: -2, y: -2, strokeWeight: 2 }, [], { "dsc-ring": "ring" });
    const variant = frame("Tone=A", {}, [ring, mask(), frame("part")], {}, "COMPONENT");
    await write(variant, [{ path: [], set: { clip: "visible" } }]);
    expect((variant.children as Bag[]).map((child) => child.name)).toEqual(["outline", "part"]);
    for (const [outlineOffset, names] of [[1, ["outline", "knob"]], [-2, ["knob", "outline"]]] as const) {
      const track = frame("Tone=A", {}, [frame("knob")], {}, "COMPONENT");
      await write(track, [{ path: [], set: { outlineWidth: 2, outlineOffset, outlineColor: { r: 0, g: 0, b: 1, a: 1 } } }]);
      expect((track.children as Bag[]).map((child) => child.name)).toEqual(names);
    }
    // A dashed outline is a ring with a border's dashes, and reads back so; a solid one again has none (0403).
    const dashed = frame("Tone=A", {}, [frame("knob")], {}, "COMPONENT");
    await write(dashed, [{ path: [], set: { outlineWidth: 2, outlineOffset: 2, outlineColor: { r: 0, g: 0, b: 1, a: 1 }, outlineStyle: "dashed" } }]);
    const drawn = (dashed.children as Bag[]).find((child) => child.name === "outline")!;
    expect([drawn.dashPattern, read(dashed).values.outlineStyle]).toEqual([[6, 4], "dashed"]);
    await write(dashed, [{ path: [], set: { outlineStyle: "solid" } }]);
    expect([drawn.dashPattern, read(dashed).values.outlineStyle]).toEqual([[], "solid"]);
  });

  it("writes words in a see-through token at the token's own opacity, which Figma does not do for a text (0163)", async () => {
    variables.set("V:ink", { id: "V:ink", resolvedType: "COLOR", resolveForConsumer: () => ({ value: { r: 0, g: 0.2, b: 0.7, a: 0.77 } }) });
    const label = node("TEXT", "label", { fills: [solid(1)], characters: "Hi", fontName: { family: "Inter", style: "Regular" }, getStyledTextSegments: () => [] });
    const variant = frame("Tone=A", {}, [label], {}, "COMPONENT");
    const op = { op: "look", tokens: { ink: { id: "V:ink" } }, variants: [{ nodeId: variant.id as string, layers: [{ path: ["label"], bind: { color: "ink" } }] }] };
    await applyLook(one(variant) as never, op as never);
    expect((label.fills as Bag[]).map((paint) => [paint.opacity, paint.boundVariables])).toEqual([[0.77, { color: { id: "V:ink" } }]]);
    variables.delete("V:ink");
  });

  it("carries out no order of layers where two layers carry one mark", async () => {
    const part = (name: string, mark: string) => frame(name, {}, [], { "dsc-part": mark });
    const variant = frame("Tone=A", {}, [part("a", "a"), part("a copy", "a"), part("b", "b")], {}, "COMPONENT");
    await expect(write(variant, [{ path: [], order: ["b", "a"] }])).rejects.toThrow('2 layers under "Tone=A" are marked as "a"');
    expect((variant.children as Bag[]).map((child) => child.name)).toEqual(["a", "a copy", "b"]);
  });

  it("lists every set of a page wherever it lies, with where that is and the contract the tool made it for", async () => {
    // Real files keep their sets in sections and frames. A variant is no set, and neither is a set on another page.
    const set = (name: string, mark?: string) => node("COMPONENT_SET", name, {}, [frame("Tone=A", {}, [], {}, "COMPONENT")], mark ? { dsc: mark } : {});
    const page = node("PAGE", "Components", {}, [set("Top", "ui.top"), node("SECTION", "Forms", {}, [frame("Row", {}, [set("Deep")]), frame("Lone", {}, [], {}, "COMPONENT")])]);
    (globalThis as Bag).figma = { ...((globalThis as Bag).figma as Bag), root: { children: [node("PAGE", "Other", {}, [set("Elsewhere")]), page] } };
    expect((await setsOn("Components")).map(({ name, marker, within }) => [name, marker, within])).toEqual([["Top", "ui.top", undefined], ["Deep", undefined, ["Forms", "Row"]], ["Lone", undefined, ["Forms"]]]);
    expect(await setsOn("No such page")).toEqual([]);
  });

  it("gives each variant of a set as a picture, with where the picture begins from the variant's corner (0162)", async () => {
    const variant = (name: string, at: Bag | null, over: Bag = {}) => frame(name, { absoluteBoundingBox: { x: 100, y: 50, width: 60, height: 24 }, absoluteRenderBounds: at, exportAsync: async () => new Uint8Array([1, 2]), ...over }, [], {}, "COMPONENT");
    // One with an outline outside it, one that shows nothing, and something in the set that is no variant.
    const set = node("COMPONENT_SET", "Flag", {}, [variant("Tone=A", { x: 96, y: 46, width: 68, height: 32 }), variant("Tone=B", null), node("TEXT", "a note")]);
    const was = (globalThis as Bag).figma as Bag;
    (globalThis as Bag).figma = { ...was, getNodeByIdAsync: async (id: string) => (id === set.id ? set : null), base64Encode: (bytes: Uint8Array) => bytes.join() };
    const size = { width: 60, height: 24 };
    expect(await picturesOf(set.id as string)).toEqual([{ nodeId: (set.children as Bag[])[0]!.id, x: -4, y: -4, ...size, png: "1,2" }, { nodeId: (set.children as Bag[])[1]!.id, x: 0, y: 0, ...size, png: "" }]);
    expect(await picturesOf("gone")).toEqual([]);
    // One that was deleted is still handed over for a while, on no page (seen on 2026-12-14), and is gone all the same (0227).
    set.parent = null;
    expect(await picturesOf(set.id as string)).toEqual([]);
    (globalThis as Bag).figma = was;
  });

  it("gives each variable's value in every mode, through what it is an alias of, and writes new ones, one by one (0161)", async () => {
    const was = (globalThis as Bag).figma as Bag;
    const added: string[] = [];
    const collection = { id: "C:1", name: "Tokens", defaultModeId: "m1", modes: [{ modeId: "m1", name: "Light" }, { modeId: "m2", name: "Dark" }], addMode(name: string) { if (name === "Third") throw new Error("in addMode: Limited to 2 modes only"); added.push(name); return "m3"; } };
    const flat = { id: "C:2", name: "Base", defaultModeId: "b1", modes: [{ modeId: "b1", name: "Value" }] };
    const color = (r: number) => ({ r, g: 0, b: 0, a: 1 });
    const make = (id: string, variableCollectionId: string, valuesByMode: Bag, resolvedType = "COLOR") => ({ id, name: id, codeSyntax: {}, resolvedType, variableCollectionId, valuesByMode, setValueForMode(mode: string, value: unknown) { valuesByMode[mode] = value; } });
    const all = [make("red", "C:2", { b1: color(1) }), make("accent", "C:1", { m1: { type: "VARIABLE_ALIAS", id: "red" }, m2: color(0.5) }), make("gap", "C:1", { m1: 8, m2: 12 }, "FLOAT")];
    const find = (list: { id: string }[]) => async (id: string) => list.find((one) => one.id === id) ?? null;
    (globalThis as Bag).figma = { ...was, variables: { getLocalVariablesAsync: async () => all, getLocalVariableCollectionsAsync: async () => [collection, flat], getVariableByIdAsync: find(all), getVariableCollectionByIdAsync: find([collection, flat]) } };
    const modes = async () => (await fileInfo([], [])).variables.map((one) => [one.name, one.collection, one.modes]);
    expect(await modes()).toEqual([
      ["red", "Base", [{ name: "Value", value: color(1) }]],
      ["accent", "Tokens", [{ name: "Light", value: color(1), alias: "red" }, { name: "Dark", value: color(0.5) }]],
      ["gap", "Tokens", [{ name: "Light", value: 8 }, { name: "Dark", value: 12 }]],
    ]);
    // Each write stands by itself: one Figma refuses is named by its place, and the others are made.
    expect(await writeTokens([{ id: "gap", value: 10 }, { id: "gap", mode: "Third", value: 1 }, { id: "gone", value: 1 }, { id: "red", value: { r: 0, g: 255, b: 0, a: 1 } }, { id: "gap", mode: "Dark", value: 14 }, { id: "gap", mode: "High", value: 2 }])).toEqual([{ at: 1, why: "in addMode: Limited to 2 modes only" }, { at: 2, why: "variable gone is not in this file" }]);
    expect([all[2]!.valuesByMode, all[0]!.valuesByMode, added]).toEqual([{ m1: 10, m2: 14, m3: 2 }, { b1: { r: 0, g: 1, b: 0, a: 1 } }, ["High"]]);
    (globalThis as Bag).figma = was;
  });

  it("leaves out a family Figma lists and draws no words in, and one it will not load, with no text left behind (0267)", async () => {
    const was = (globalThis as Bag).figma as Bag;
    const texts: Bag[] = [];
    const listed = ["Inter/Regular", "Inter/Bold", "SF Pro/Regular", "Broken/Regular"].map((one) => ({ fontName: { family: one.split("/")[0], style: one.split("/")[1] } }));
    // As the running Figma was seen to on 2026-12-15: it lists SF Pro, and a text in it is 0 wide.
    const createText = () => {
      const text = node("TEXT", "Text", { fontName: { family: "Inter", style: "Regular" }, characters: "" });
      Object.defineProperty(text, "width", { get: () => ((text.fontName as Bag).family === "SF Pro" ? 0 : String(text.characters).length * 7) });
      return texts[texts.push(text) - 1]!;
    };
    (globalThis as Bag).figma = { ...was, createText, listAvailableFontsAsync: async () => listed, loadFontAsync: async (font: Bag) => { if (font.family === "Broken") throw new Error("could not load"); }, variables: { getLocalVariablesAsync: async () => [], getLocalVariableCollectionsAsync: async () => [] } };
    const got = await fileInfo(["Inter", "SF Pro", "Broken"], []).finally(() => ((globalThis as Bag).figma = was));
    expect([Object.keys(got.fonts), texts.length, texts.every((one) => one.removed)]).toEqual([["Inter"], 3, true]);
  });

  it("makes a new set on the page it is given, not on the first page that has its name", async () => {
    const page = () => node("PAGE", "Components");
    const [first, open] = [page(), page()];
    (globalThis as Bag).figma = { ...((globalThis as Bag).figma as Bag), root: { children: [first, open] } };
    const { items } = await applyTargets(open as never, [{ key: "ui.chip", ops: [{ op: "create", name: "Chip", axes: [], props: [] }] }]);
    expect([items[0]!.error, (first.children as Bag[]).length, (open.children as Bag[]).map((child) => [child.name, (child.getPluginData as (key: string) => string)("dsc")])]).toEqual([undefined, 0, [["Chip", "ui.chip"]]]);
  });
});

describe("a distance that comes with a token", () => {
  it("stands at what the variable is worth in this file, not at code's number, so it reads back as the token", async () => {
    // In code the token is 16, the outline 2 wide and 2 away. In this file a designer gave the variables other numbers.
    const [space, wide, away] = [variable("V:space", 20), variable("V:wide", 3), variable("V:away", 5)];
    const line = frame("line");
    const variant = frame("Tone=A", { width: 200 }, [line], {}, "COMPONENT");
    const tokens = { space: { id: space.id }, wide: { id: wide.id }, away: { id: away.id } };
    await applyLook(one(variant) as never, { op: "look", tokens, variants: [{ nodeId: variant.id as string, layers: [{ path: [], set: { outlineWidth: 2, outlineOffset: 2 }, bind: { outlineWidth: "wide", outlineOffset: "away" } }, { path: ["line"], set: { left: 16 }, bind: { left: "space" } }] }] } as never);
    await learn();
    const now = read(variant);
    expect([line.x, now.children[0]!.values.left, now.children[0]!.bound.left]).toEqual([20, 20, "V:space"]);
    expect([now.values.outlineWidth, now.values.outlineOffset, now.bound.outlineWidth, now.bound.outlineOffset]).toEqual([3, 5, "V:wide", "V:away"]);
    // A width token that code has at 0 is bound all the same: in this file it is worth 3.
    const zero = frame("Tone=A", {}, [], {}, "COMPONENT");
    await applyLook(one(zero) as never, { op: "look", tokens, variants: [{ nodeId: zero.id as string, layers: [{ path: [], set: { outlineWidth: 0 }, bind: { outlineWidth: "wide" } }] }] } as never);
    expect([read(zero).values.outlineWidth, read(zero).bound.outlineWidth]).toEqual([3, "V:wide"]);
  });

  it("draws a border's sides in the colors the write asked for, whatever size the frame had before", async () => {
    // The frame is 6 high when its border is written and 40 once its size is set. At 6 the top's band, 4 deep, is the thicker of the two,
    // so the paint read back says the wrong side. The border is fitted again from what the write asked for.
    const [red, black] = [{ r: 255, g: 0, b: 0, a: 1 }, { r: 0, g: 0, b: 0, a: 1 }];
    const variant = frame("Tone=A", { height: 6, strokesIncludedInLayout: true }, [], {}, "COMPONENT");
    const set = one(variant);
    noteGradients(set as never);
    await applyLook(set as never, { op: "look", tokens: {}, variants: [{ nodeId: variant.id as string, layers: [{ path: [], set: { stroke: black, strokeTopWeight: 4, strokeRightWeight: 1, strokeBottomWeight: 1, strokeLeftWeight: 1, strokeTop: red, height: 40 } }] }] } as never);
    settle(set as never);
    const now = read(variant).values;
    expect([variant.height, now.strokeTop, now.stroke, now.strokeBottom]).toEqual([40, red, black, "auto"]);
  });

  it("leaves a border as the write asked for it: bands that a write replaced with one color, or took away, are not painted back when the frame's size changes", async () => {
    const [red, black] = [{ r: 255, g: 0, b: 0, a: 1 }, { r: 0, g: 0, b: 0, a: 1 }];
    const sides = { stroke: black, strokeTopWeight: 1, strokeRightWeight: 1, strokeBottomWeight: 1, strokeLeftWeight: 4, strokeLeft: red };
    for (const [what, again, reads] of [
      // The left side made 1px, with no color of its own: one solid stroke.
      ["one color", { stroke: black, strokeLeft: "auto", strokeLeftWeight: 1, width: 97 }, [black, "auto", "SOLID"]],
      // The border taken away: no side has a line, and nothing is painted.
      ["no border", { strokeTopWeight: 0, strokeRightWeight: 0, strokeBottomWeight: 0, strokeLeftWeight: 0, width: 95 }, [null, "auto", "GRADIENT_LINEAR"]],
    ] as const) {
      const variant = frame("Tone=A", { strokesIncludedInLayout: true }, [], {}, "COMPONENT");
      const set = one(variant);
      const wrote = async (values: object) => {
        noteGradients(set as never);
        await applyLook(set as never, { op: "look", tokens: {}, variants: [{ nodeId: variant.id as string, layers: [{ path: [], set: values }] }] } as never);
        settle(set as never);
      };
      await wrote(sides);
      expect(read(variant).values.strokeLeft).toEqual(red);
      const before = variant.strokes;
      await wrote(again);
      const now = read(variant).values;
      expect([what, now.stroke, now.strokeLeft, (variant.strokes as Bag[])[0]!.type, what === "no border" ? variant.strokes === before : true]).toEqual([what, ...reads, true]);
    }
  });
});

describe("a part that is not displayed (0047)", () => {
  it("reads a hidden layer as not displayed, hides a layer where a write says so, and leaves a layer a true/false property shows, and the variant itself, to themselves", async () => {
    const [note, lent] = [frame("note", { layoutMode: "HORIZONTAL" }), frame("lent", { layoutMode: "HORIZONTAL", visible: false, componentPropertyReferences: { visible: "Shown#1:2" } })];
    const variant = frame("Tone=A", { width: 240, height: 120, layoutMode: "VERTICAL" }, [note, lent], {}, "COMPONENT");
    const shown = () => read(variant).children.map((layer) => layer.values.display);
    // A layer that a property hides is displayed: the property decides, not the look.
    expect(shown()).toEqual(["shown", "shown"]);
    await write(variant, [{ path: [], set: { display: "none" } }, { path: ["note"], set: { display: "none" } }, { path: ["lent"], set: { display: "shown" } }]);
    expect([variant.visible, note.visible, lent.visible, shown()]).toEqual([true, false, false, ["none", "shown"]]);
    await write(variant, [{ path: ["note"], set: { display: "shown" } }]);
    expect([note.visible, shown()]).toEqual([true, ["shown", "shown"]]);
    // One that is hidden whatever the property says is tied to it no longer in this variant (0236).
    await write(variant, [{ path: ["lent"], set: { display: "none" } }]);
    expect([lent.visible, lent.componentPropertyReferences, shown()]).toEqual([false, {}, ["shown", "none"]]);
  });
});

describe("a text trimmed to its capitals (0098)", () => {
  it("reads a text out of the layout as hugging where it takes its own size, though Figma answers fixed (0390)", () => {
    const { children: _, ...icon } = node("TEXT", "icon", { fills: [solid(1)], fontName: { family: "Inter", style: "Regular" }, fontWeight: 400, fontSize: 20, lineHeight: { unit: "PIXELS", value: 20 }, letterSpacing: { unit: "PIXELS", value: 0 }, textCase: "ORIGINAL", textDecoration: "NONE", characters: "check", layoutPositioning: "ABSOLUTE", layoutSizingHorizontal: "FIXED", layoutSizingVertical: "FIXED", textAutoResize: "WIDTH_AND_HEIGHT", width: 20, height: 20 });
    const values = read(frame("root", { layoutMode: "HORIZONTAL", width: 24, height: 24 }, [icon as Bag])).children[0]!.values;
    expect([values.width, values.height]).toEqual(["hug", "hug"]);
  });

  it("reads a text's vertical trim as its text-box, and sets it where a write says so", async () => {
    const label = node("TEXT", "label", { fills: [solid(1)], fontName: { family: "Inter", style: "Regular" }, fontWeight: 400, fontSize: 14, lineHeight: { unit: "AUTO" }, letterSpacing: { unit: "PIXELS", value: 0 }, textCase: "ORIGINAL", textDecoration: "NONE", textAlignHorizontal: "LEFT", textTruncation: "DISABLED", characters: "Hi", leadingTrim: "NONE" });
    const variant = frame("Tone=A", { layoutMode: "VERTICAL" }, [label], {}, "COMPONENT");
    const trim = () => read(variant).children[0]!.values.leadingTrim;
    expect(trim()).toBe("normal");
    await write(variant, [{ path: ["label"], set: { leadingTrim: "cap alphabetic" } }]);
    expect([label.leadingTrim, trim()]).toEqual(["CAP_HEIGHT", "cap alphabetic"]);
    await write(variant, [{ path: ["label"], set: { leadingTrim: "normal" } }]);
    expect(label.leadingTrim).toBe("NONE");
    // One line at most cuts nothing off a text that is as wide as its words, unless it has a largest width (0215).
    const lines = (over: Bag) => {
      const { children: _, ...one } = node("TEXT", "label", { ...label, textTruncation: "ENDING", maxLines: 1, ...over });
      return read(frame("root", { layoutMode: "VERTICAL" }, [one as Bag])).children[0]!;
    };
    const said = (one: ReturnType<typeof lines>) => [one.values.maxLines, one.uncut];
    expect([{ layoutSizingHorizontal: "HUG", textAutoResize: "WIDTH_AND_HEIGHT" }, { layoutSizingHorizontal: "HUG", textAutoResize: "WIDTH_AND_HEIGHT", maxWidth: 80 }, { layoutSizingHorizontal: "FIXED", textAutoResize: "HEIGHT" }].map((one) => said(lines(one)))).toEqual([["none", 1], [1, undefined], [1, undefined]]);
  });
});

describe("a part that is turned (0100)", () => {
  it("turns a layer about its middle, counts clockwise, and reads and sets its sides as it stands before the turn", async () => {
    const tick = frame("tick", { layoutPositioning: "ABSOLUTE", constraints: { horizontal: "MIN", vertical: "MIN" }, x: 7, y: 6, width: 9, height: 5, rotation: 0 });
    const variant = frame("Tone=A", { width: 40, height: 40, layoutMode: "VERTICAL" }, [tick], {}, "COMPONENT");
    const near = (...all: unknown[]) => all.map((n) => Math.round((n as number) * 100) / 100);
    const now = () => ((values) => near(values.turn, values.left, values.top))(read(variant).children[0]!.values);
    expect(now()).toEqual([0, 7, 6]);
    await write(variant, [{ path: ["tick"], set: { turn: -45 } }]);
    // Figma counts the other way round, and holds a turned layer by the corner the turn moved: 4.5 and 2.5 from the middle, turned.
    expect(near(tick.rotation, tick.x, tick.y)).toEqual([45, 6.55, 9.91]);
    expect(now()).toEqual([-45, 7, 6]);
    // A side written to a turned layer moves it as it stands before the turn, and leaves the turn.
    await write(variant, [{ path: ["tick"], set: { left: 10 } }]);
    expect(now()).toEqual([-45, 10, 6]);
    await write(variant, [{ path: ["tick"], set: { turn: 0 } }]);
    expect(near(tick.rotation, tick.x, tick.y)).toEqual([0, 10, 6]);
  });

  it("reads the sizes a layer on its side stands at where it fills its frame, and says which turns Figma makes other room for (0233)", () => {
    const seen = (rotation: number) => read(frame("root", { width: 8, height: 300, layoutMode: "HORIZONTAL" }, [frame("track", { width: 300, height: 6, rotation, layoutSizingHorizontal: "FIXED", layoutSizingVertical: "FILL" })])).children[0]!;
    expect([90, -90, 180, 0, 45].map((by) => [seen(by).values.width, seen(by).values.height, seen(by).values.turn, seen(by).extra.length])).toEqual([[300, 6, -90, 0], [300, 6, 90, 0], [300, "fill", -180, 0], [300, "fill", 0, 0], [300, "fill", -45, 1]]);
  });
});

describe("the one place a layer is given a size", () => {
  it("hands Figma only a size it takes: a size of 0 is drawn at the smallest and read back as 0, and a pair left at auto keeps the size it has", async () => {
    const box = frame("box", { width: 30, height: 30, layoutMode: "HORIZONTAL" });
    const line = frame("line", { layoutPositioning: "ABSOLUTE", constraints: { horizontal: "STRETCH", vertical: "MAX" }, x: 8, width: 224, y: 100, height: 20, layoutSizingHorizontal: "FIXED" });
    const variant = frame("Tone=A", { width: 240, height: 120, layoutMode: "VERTICAL" }, [box, line], {}, "COMPONENT");
    await write(variant, [{ path: ["box"], set: { width: 0, height: 0 } }, { path: ["line"], set: { left: "auto", right: "auto", bottom: 0 } }]);
    const now = read(variant).children;
    expect([box.width, box.height, now[0]!.values.width, now[0]!.values.height, line.width]).toEqual([0.01, 0.01, 0, 0, 224]);
  });

  it("wraps a row, gives its lines the room they are told, and reads both back (0176)", async () => {
    const variant = frame("Tone=A", { itemSpacing: 8, counterAxisSpacing: null, counterAxisAlignContent: "AUTO" }, [], {}, "COMPONENT");
    const said = () => ((values) => [values.wrap, values.gap, values.lineGap])(read(variant).values);
    expect(said()).toEqual(["nowrap", 8, 0]);
    // With no room of its own between the lines, Figma takes the one between the items: a row that begins to wrap starts at none.
    await write(variant, [{ path: [], set: { wrap: "wrap" } }]);
    expect([variant.layoutWrap, said()]).toEqual(["WRAP", ["wrap", 8, 0]]);
    await write(variant, [{ path: [], set: { wrap: "wrap", lineGap: 12 } }]);
    expect([variant.counterAxisSpacing, said()]).toEqual([12, ["wrap", 8, 12]]);
    // A designer's own row with no room of its own, and one whose lines share out the room.
    variant.counterAxisSpacing = null;
    expect(said()).toEqual(["wrap", 8, 8]);
    variant.counterAxisAlignContent = "SPACE_BETWEEN";
    expect(read(variant).cant.lineGap).toBe("the room between its lines is automatic");
    // Turned into a column it wraps no longer: Figma would wrap the column.
    await write(variant, [{ path: [], set: { direction: "column" } }]);
    expect([variant.layoutWrap, said()]).toEqual(["NO_WRAP", ["nowrap", 8, 0]]);
  });
  it("makes a frame a grid with the columns it is told, and reads one back, also a designer's own, only where its items stand in their order (0182)", async () => {
    const items = [0, 1, 2].map((at) => frame(`i${at}`, { gridRowSpan: 1, gridColumnSpan: 1, gridChildHorizontalAlign: "AUTO", gridChildVerticalAlign: "AUTO" }));
    const grid = frame("Tone=A", { itemSpacing: 8, gridRowGap: 0, gridColumnGap: 0, gridColumnSizes: [], gridRowSizes: [], gridAutoTracks: "NONE", gridItemsPositioning: "MANUAL" }, items, {}, "COMPONENT");
    // As Figma did on 2026-12-13: with rows added as needed and items in the order of the layers, the number of columns places everything.
    let count = 1;
    Object.defineProperty(grid, "gridColumnCount", { enumerable: true, get: () => count, set: (next: number) => {
      count = next;
      grid.gridColumnSizes = Array.from({ length: next }, () => ({ type: "FLEX", value: 1 }));
      grid.gridRowSizes = Array.from({ length: Math.ceil(items.length / next) }, () => ({ type: "FLEX" }));
      for (const [at, item] of items.entries()) [item.gridRowAnchorIndex, item.gridColumnAnchorIndex] = [Math.floor(at / next), at % next];
    } });
    const said = () => ((values) => [values.columns, values.direction, values.gap, values.lineGap])(read(grid).values);
    expect(said()).toEqual(["none", "row", 8, 0]);
    await write(grid, [{ path: [], set: { direction: "row", columns: "2fr 40px", gap: 12, lineGap: 16 } }]);
    expect([grid.layoutMode, grid.gridAutoTracks, grid.gridItemsPositioning, grid.gridColumnSizes]).toEqual(["GRID", "ROWS", "ROW_AUTO_FLOW", [{ type: "FLEX", value: 2 }, { type: "FIXED", value: 40 }]]);
    expect([said(), read(grid).cant]).toEqual([["2fr 40px", "row", 12, 16], {}]);
    // A designer's item across two cells, one at the end of its cell, and a row that shares the room.
    const off = (over: Bag, of: Bag) => { const was = Object.fromEntries(Object.keys(over).map((key) => [key, of[key]])); Object.assign(of, over); const now = read(grid).cant.columns; Object.assign(of, was); return now; };
    expect([off({ gridColumnSpan: 2 }, items[2]!), off({ gridChildHorizontalAlign: "MAX" }, items[0]!), off({ gridRowSizes: [{ type: "FLEX" }, { type: "HUG" }] }, grid)]).toEqual([
      "its layout is a grid whose items are not in the order of their layers, one in each cell", "its layout is a grid with an item that does not stand at the start of its cell", "its layout is a grid with a row that is not as high as what is in it",
    ]);
    await write(grid, [{ path: [], set: { direction: "row", columns: "none", gap: 4, lineGap: 0 } }]);
    expect([grid.layoutMode, said()]).toEqual(["HORIZONTAL", ["none", "row", 4, 0]]);
  });
  it("keeps the sizes of what is in a frame that turns from a row to a column: Figma would swap them", async () => {
    const [fills, fixed, text] = [frame("fills", { layoutSizingHorizontal: "FILL", layoutSizingVertical: "HUG", width: 200, height: 16 }), frame("fixed", { layoutSizingHorizontal: "FIXED", layoutSizingVertical: "FILL", width: 48, height: 24 }), node("TEXT", "words", { layoutSizingHorizontal: "FILL", layoutSizingVertical: "HUG" })];
    const label = frame("label", { layoutMode: "HORIZONTAL" }, [fills, fixed, text]);
    await write(frame("Tone=A", { layoutMode: "VERTICAL" }, [label], {}, "COMPONENT"), [{ path: ["label"], set: { direction: "column" } }]);
    expect([label.layoutMode, ...[fills, fixed, text].map((one) => [one.layoutSizingHorizontal, one.layoutSizingVertical].join(" ")), fixed.width]).toEqual(["VERTICAL", "FILL HUG", "FIXED FILL", "FILL HUG", 48]);
  });
  it("keeps the frame's own sizes when it turns from a row to a column (0273)", async () => {
    const label = frame("label", { layoutMode: "HORIZONTAL", layoutSizingHorizontal: "FIXED", layoutSizingVertical: "HUG" }, [frame("mark")]);
    await write(frame("Tone=A", { layoutMode: "VERTICAL" }, [label], {}, "COMPONENT"), [{ path: ["label"], set: { direction: "column" } }]);
    expect([label.layoutMode, label.layoutSizingHorizontal, label.layoutSizingVertical]).toEqual(["VERTICAL", "FIXED", "HUG"]);
  });
  // Seen in Figma on 2026-12-12: a frame that hugs, with every layer in it filling, is as wide as the layer that was set to fill last. A label
  // column was 35 wide, its last line's width, and the two longer lines above it broke.
  it("sets the layers that fill a frame to fill again from the smallest to the largest, a frame before what is in it: a frame that hugs keeps the size of the last", () => {
    const order: string[] = [];
    const filling = (name: string, width: number, children: Bag[] = []) => {
      const made = frame(name, { width, height: width }, children);
      let [wide, high] = ["FILL", "FILL"];
      Object.defineProperty(made, "layoutSizingHorizontal", { enumerable: true, get: () => wide, set: (next) => void ((wide = next), next === "FILL" && order.push(`${name} wide`)) });
      Object.defineProperty(made, "layoutSizingVertical", { enumerable: true, get: () => high, set: (next) => void ((high = next), next === "FILL" && order.push(`${name} high`)) });
      return made;
    };
    const column = frame("column", { layoutMode: "VERTICAL" }, [filling("long", 60, [filling("inner", 10)]), filling("short", 23), filling("middle", 31)]);
    settle(one(frame("Tone=A", { layoutMode: "HORIZONTAL" }, [column], {}, "COMPONENT")) as never);
    expect(order).toEqual(["short wide", "middle wide", "long wide", "inner wide", "short high", "middle high", "long high", "inner high"]);
  });
  it("settles a set the tool wrote to where a layer in it stands in a variable whose value changed, and no other set (0396)", async () => {
    const was = (globalThis as Bag).figma as Bag;
    const hugged: string[] = [];
    const drawn = (name: string, bound: Bag, mark = "1") => {
      const words = frame("words", { width: 100, height: 28, boundVariables: bound });
      let wide = "FILL";
      Object.defineProperty(words, "layoutSizingVertical", { enumerable: true, get: () => wide, set: (next) => void ((wide = next), next === "HUG" && hugged.push(name)) });
      const set = one(frame("Tone=A", { layoutMode: "HORIZONTAL" }, [words], {}, "COMPONENT"));
      (set.setPluginData as (key: string, value: string) => void)("dsc", mark);
      return set;
    };
    const sets = [drawn("bound", { paddingTop: { type: "VARIABLE_ALIAS", id: "space" } }), drawn("other", { paddingTop: { type: "VARIABLE_ALIAS", id: "gap" } }), drawn("theirs", { paddingTop: { type: "VARIABLE_ALIAS", id: "space" } }, "")];
    const space = { id: "space", variableCollectionId: "C:1", valuesByMode: { m1: 8 }, setValueForMode(mode: string, value: number) { (this.valuesByMode as Bag)[mode] = value; } };
    const page = { type: "PAGE", children: sets, loadAsync: async () => {}, findAllWithCriteria: () => sets };
    (globalThis as Bag).figma = { ...was, root: { children: [page] }, variables: { getVariableByIdAsync: async (id: string) => (id === "space" ? space : null), getVariableCollectionByIdAsync: async () => ({ id: "C:1", defaultModeId: "m1", modes: [{ modeId: "m1", name: "Light" }] }) } };
    const refused = await writeTokens([{ id: "space", value: 16 }]).finally(() => ((globalThis as Bag).figma = was));
    expect([refused, space.valuesByMode, hugged]).toEqual([[], { m1: 16 }, ["bound"]]);
  });
  // Seen in Figma on 2026-12-13: the frame is higher for as long as its layers hug, and a hidden layer out of the layout does not follow it back.
  it("puts a layer out of the layout back where it stood before its frame's layers hugged, and writes nothing to one that did not move (0185)", () => {
    const area = frame("area", { layoutPositioning: "ABSOLUTE", constraints: { horizontal: "CENTER", vertical: "CENTER" }, visible: false, x: 0, y: 2, width: 100, height: 44 });
    const mark = frame("mark", { layoutPositioning: "ABSOLUTE", constraints: { horizontal: "MIN", vertical: "MIN" }, x: 3, y: 4, width: 9, height: 9 });
    const held = mark.constraints;
    const words = frame("words", { width: 100, height: 48 });
    let wide = "FILL";
    Object.defineProperty(words, "layoutSizingHorizontal", { enumerable: true, get: () => wide, set: (next) => void ((wide = next), next === "HUG" && ((area.y as number) += 0.5)) });
    const variant = frame("Tone=A", { width: 100, height: 48, layoutMode: "HORIZONTAL" }, [words, area, mark], {}, "COMPONENT");
    settle(one(variant) as never);
    expect([area.y, area.visible, read(variant).children[1]!.values.top, mark.constraints === held]).toEqual([2, false, "center", true]);
  });
  it("turns back a layer out of the layout that Figma turned or mirrored while its frame was at no size for a moment (0264)", () => {
    // Held to both sides 2px in, in a frame that hugs nothing for a moment: Figma turns the layer by 180 degrees, or mirrors it where one size went
    // past zero, and keeps that once the frame is large again. Its box stays where it is.
    const flipped = (after: number[][]) => {
      const icon = frame("icon", { layoutPositioning: "ABSOLUTE", constraints: { horizontal: "STRETCH", vertical: "STRETCH" }, x: 2, y: 2, width: 14, height: 14, rotation: 0, relativeTransform: [[1, 0, 2], [0, 1, 2]] });
      const box = frame("box", { width: 18, height: 18, layoutMode: "HORIZONTAL" }, [icon]);
      let wide = "FILL";
      Object.defineProperty(box, "layoutSizingHorizontal", { enumerable: true, get: () => wide, set: (next) => void ((wide = next), next === "HUG" && Object.assign(icon, { relativeTransform: after, x: after[0]![2], y: after[1]![2] })) });
      settle(one(frame("Tone=A", { width: 18, height: 18, layoutMode: "HORIZONTAL" }, [box], {}, "COMPONENT")) as never);
      return icon.relativeTransform;
    };
    expect([flipped([[-1, 0, 16], [0, -1, 16]]), flipped([[1, 0, 2], [0, -1, 16]])]).toEqual(Array(2).fill([[1, 0, 2], [0, 1, 2]]));
  });
  it("tells a text in a frame with no auto layout neither to hug nor to fill: Figma refuses both there, and the write goes on", async () => {
    const [words, box] = [node("TEXT", "words", { layoutSizingHorizontal: "FIXED", layoutSizingVertical: "FIXED", width: 48, height: 14, fontName: { family: "Inter", style: "Regular" } }), frame("box", { width: 30, height: 30 })];
    const variant = frame("Tone=A", { width: 160, height: 48, layoutMode: "NONE" }, [words, box], {}, "COMPONENT");
    await write(variant, [{ path: ["words"], set: { width: "fill", height: "hug" } }, { path: ["box"], set: { width: 8 } }]);
    expect([words.layoutSizingHorizontal, words.layoutSizingVertical, words.width, box.width]).toEqual(["FIXED", "FIXED", 48, 8]);
  });
  it("gives a frame with no auto layout, in none, no least size: Figma refuses it there, the write goes on, and the frame reads can't compare", async () => {
    const variant = frame("Tone=A", { width: 160, height: 48, layoutMode: "NONE" }, [frame("in", { layoutMode: "NONE" })], {}, "COMPONENT");
    // A set the plugin makes has no auto layout: its variants stand where they are put.
    const set = node("COMPONENT_SET", "Set", { layoutMode: "NONE" }, [variant]);
    await applyLook(set as never, { op: "look", tokens: {}, variants: [{ nodeId: variant.id as string, layers: [{ path: [], set: { minHeight: 36, paddingTop: 6 } }, { path: ["in"], set: { minWidth: 8 } }] }] } as never);
    const got = read(variant);
    expect([variant.minHeight, variant.paddingTop, got.cant.minHeight, got.cant.maxWidth, got.children[0]!.cant.minWidth]).toEqual([null, 6, "it has no auto layout and is in none", "it has no auto layout and is in none", "it has no auto layout and is in none"]);
  });
  it("makes a frame at no size: with nothing in it and no size from the write it reads 0, not the 100 Figma makes a frame at (0083)", async () => {
    const variant = frame("Tone=A", { width: 240, height: 120, layoutMode: "VERTICAL" }, [], {}, "COMPONENT");
    await write(variant, [{ path: ["bar"], make: { type: "frame", index: 0 } }, { path: ["sized"], make: { type: "frame", index: 1 }, set: { width: 8 } }]);
    const [bar, sized] = read(variant).children;
    expect([bar!.values.width, bar!.values.height, sized!.values.width, sized!.values.height]).toEqual([0, 0, 8, 0]);
  });

  it("scales the lines of a drawing with it: Figma scales the shapes of a frame given another size and leaves each stroke as wide as it was (0156)", async () => {
    // Seen in Figma on 2026-12-13: a ring on a canvas of 100 with a line of 16, sized to 16, was a solid square.
    const [ring, filled] = [node("ELLIPSE", "ring", { strokeWeight: 16 }), node("VECTOR", "mark", { strokeWeight: mixed })];
    const icon = frame("icon", { width: 100, height: 100 }, [ring, filled], { "dsc-icon": "icon" });
    const variant = frame("Size=Small", {}, [icon], {}, "COMPONENT");
    await write(variant, [{ path: ["icon"], set: { width: 16, height: 16 } }]);
    expect([icon.width, icon.height, ring.strokeWeight, filled.strokeWeight]).toEqual([16, 16, 2.56, mixed]);
    // The same size again changes nothing, and a larger one makes them wider again.
    await write(variant, [{ path: ["icon"], set: { width: 16, height: 16 } }]);
    await write(variant, [{ path: ["icon"], set: { width: 32, height: 32 } }]);
    expect(ring.strokeWeight).toBe(5.12);
  });
});

describe("what a write leaves alone", () => {
  it("changes nothing but what it was asked to, on a set that has one of each thing a designer might add: everything raw, before and after", async () => {
    const shadow = (over: Bag = {}): Bag => ({ type: "DROP_SHADOW", visible: true, blendMode: "NORMAL", offset: { x: 0, y: 2 }, radius: 4, spread: 0, color: { r: 0, g: 0, b: 0, a: 0.25 }, showShadowBehindNode: true, ...over });
    const stop = (position: number, r: number): Bag => ({ position, color: { r, g: 0, b: 0, a: 1 } });
    // A text with a height of its own that fills in width. An effect style. A variable on a shadow. A border of their own in a gradient, with a
    // line that is turned off, drawn on the middle of the edge. A hidden layer out of the layout, held on two sides, that hugs in height.
    const note = node("TEXT", "note", { layoutSizingHorizontal: "FILL", layoutSizingVertical: "FIXED", height: 40, textAutoResize: "NONE" });
    const styled = frame("styled", { effects: [shadow()], effectStyleId: "S:1" });
    const varied = frame("varied", { effects: [shadow({ boundVariables: { radius: { type: "VARIABLE_ALIAS", id: "V:radius" } } })] });
    const edged = frame("edged", { strokes: [{ type: "GRADIENT_LINEAR", gradientTransform: [[0, 1, 0], [-1, 0, 1]], gradientStops: [stop(0, 1), stop(0.5, 1), stop(0.5, 0.2), stop(1, 0.2)] }, solid(1, { visible: false })], strokeAlign: "CENTER", strokeTopWeight: 2, strokeRightWeight: 2, strokeBottomWeight: 2, strokeLeftWeight: 2, strokesIncludedInLayout: false });
    const line = frame("line", { visible: false, layoutPositioning: "ABSOLUTE", constraints: { horizontal: "STRETCH", vertical: "MAX" }, x: 8, width: 224, y: 100, height: 20, layoutSizingHorizontal: "FIXED" });
    // The variant's own frame has a shadow that is turned off, and its own color.
    const variant = frame("Tone=A", { width: 240, height: 120, fills: [solid(1)], effects: [shadow({ visible: false })] }, [note, styled, varied, edged, line], {}, "COMPONENT");
    const set = one(variant);
    const wrote = async (layers: object[]) => {
      const before = everything(set);
      noteGradients(set as never);
      await applyLook(set as never, { op: "look", tokens: {}, variants: [{ nodeId: variant.id as string, layers }] } as never);
      settle(set as never);
      return changed(before, everything(set));
    };
    // A color for the variant's own frame, and nothing else.
    expect(await wrote([{ path: [], set: { fill: { r: 0, g: 0, b: 255, a: 1 } } }])).toEqual(["Set/0:Tone=A . fills"]);
    // How four frames clip, as they clip already: core sends that with every write of an outline. Each named layer gets the tool's mark, and that is all.
    const clips = ["styled", "varied", "edged"].map((name) => ({ path: [name], set: { clip: "visible" } }));
    expect(await wrote([{ path: [], set: { clip: "visible" } }, ...clips])).toEqual(["Set/0:Tone=A/1:styled . data", "Set/0:Tone=A/2:varied . data", "Set/0:Tone=A/3:edged . data"]);
  });

  it("keeps the fills and the lines a designer turned off when a color or a gradient is written", async () => {
    const off = () => solid(1, { visible: false });
    const shows = (paints: unknown) => (paints as Bag[]).map((paint) => [paint.type, paint.visible !== false, (paint.color as Bag | undefined)?.b]);
    const label = node("TEXT", "label", { fills: [off(), solid(0.5)], fontName: { family: "Inter", style: "Regular" }, characters: "Hi" });
    const variant = frame("Tone=A", { fills: [off(), solid(0.5), toRight(), off()], strokes: [solid(0.5), off()] }, [label], {}, "COMPONENT");
    const blue = { r: 0, g: 0, b: 255, a: 1 };
    await write(variant, [{ path: [], set: { fill: blue, stroke: blue } }, { path: ["label"], set: { color: blue } }]);
    // Only the color that shows is another one. Each fill that was turned off is where it was, under or over what shows.
    expect(shows(variant.fills)).toEqual([["SOLID", false, 0], ["SOLID", true, 1], ["GRADIENT_LINEAR", true, undefined], ["SOLID", false, 0]]);
    expect([shows(variant.strokes), shows(label.fills)]).toEqual([[["SOLID", true, 1], ["SOLID", false, 0]], [["SOLID", false, 0], ["SOLID", true, 1]]]);
    await write(variant, [{ path: [], set: { gradient: "linear-gradient(180deg, #000000 0%, #ffffff 100%), linear-gradient(90deg, #000000 0%, #ffffff 100%)" } }]);
    expect(shows(variant.fills)).toEqual([["SOLID", false, 0], ["SOLID", true, 1], ["GRADIENT_LINEAR", true, undefined], ["GRADIENT_LINEAR", true, undefined], ["SOLID", false, 0]]);
  });


  /** A set of one variant whose frame has a hidden fill, a variable on a gradient's stop, and a layer that is no part with the same. */
  const drawn = () => {
    const fills = () => [solid(0.5), toRight(), solid(1, { visible: false })];
    const stray = frame("stray", { fills: fills() });
    const variant = frame("Tone=A", { fills: fills() }, [stray], {}, "COMPONENT");
    const set = node("COMPONENT_SET", "Set", { layoutMode: "HORIZONTAL" }, [variant]);
    return { set, variant, stray };
  };

  it("touches no fill of a frame that keeps its size, and fits only where a gradient's line runs on one that does not", () => {
    const { set, variant, stray } = drawn();
    const before = [variant.fills, stray.fills];
    noteGradients(set as never);
    variant.width = 200;
    settle(set as never);
    // The layer that is no part kept its size: its fills are the very same, hidden fill and variable and all.
    expect(stray.fills).toBe(before[1]);
    // The variant's frame is wider now. Its gradient's line is fitted to that. The hidden fill, the colors and the stop's variable stay.
    const after = variant.fills as Bag[];
    expect(after.map((paint) => [paint.type, paint.visible !== false])).toEqual([["SOLID", true], ["GRADIENT_LINEAR", true], ["SOLID", false]]);
    expect([(after[1]!.gradientStops as Bag[])[0]!.boundVariables, line(after[1]!)]).toEqual([{ color: { type: "VARIABLE_ALIAS", id: "V:stop" } }, [[1, 0, 0], [0, 0.2, 0.4]]]);
  });

  it("fits a single component's own frame too: it is the node itself", () => {
    const own = frame("Solo", { fills: [toRight()] }, [], {}, "COMPONENT");
    noteGradients(own as never);
    own.width = 200;
    settle(own as never);
    expect(line((own.fills as Bag[])[0]!)).toEqual([[1, 0, 0], [0, 0.2, 0.4]]);
  });

  it("draws the shadow of a frame with no fill on a rectangle of its own, and leaves it on a frame with one (0132)", async () => {
    // Figma draws a frame's drop shadow from what the frame shows: with no fill, none around the box.
    const [bare, filled] = [frame("bare"), frame("filled", { fills: [solid(1)] })];
    const variant = frame("Tone=A", {}, [bare, filled], {}, "COMPONENT");
    const set = node("COMPONENT_SET", "Set", {}, [variant]);
    const shadow = "0px 1px 3px 0px #25201f/30%";
    await applyLook(set as never, { op: "look", tokens: {}, variants: [{ nodeId: variant.id as string, layers: [{ path: ["bare"], set: { shadow } }, { path: ["filled"], set: { shadow } }] }] } as never);
    const under = (one: Bag) => (one.children as Bag[]).map((child) => [child.type, child.name, (child.effects as Bag[]).length]);
    expect([under(bare), (bare.effects as Bag[]).length, under(filled), (filled.effects as Bag[]).length]).toEqual([[["RECTANGLE", "shadow", 1]], 0, [], 1]);
    // Both read the same shadow back, and the rectangle is no layer of the frame's.
    expect([read(bare).values.shadow, read(bare).children, read(filled).values.shadow]).toEqual([shadow, [], shadow]);
  });

  it("draws the shadow of a frame that holds a layer standing out of it on a rectangle of its own, once every layer is there (0382)", async () => {
    // Figma leaves a drop shadow out under all the frame holds: a ring 4px under a button hid its shadow there.
    const ring = frame("ring", { layoutPositioning: "ABSOLUTE", x: 0, y: 0, width: 100, height: 44 });
    const [button, plain] = [frame("button", { fills: [solid(1)], width: 100, height: 40 }, [ring]), frame("plain", { fills: [solid(1)], width: 100, height: 40 })];
    const variant = frame("Tone=A", {}, [button, plain], {}, "COMPONENT");
    const set = node("COMPONENT_SET", "Set", {}, [variant]);
    const shadow = "0px 4px 0px 0px #00401e";
    await applyLook(set as never, { op: "look", tokens: {}, variants: [{ nodeId: variant.id as string, layers: [{ path: ["button"], set: { shadow } }, { path: ["plain"], set: { shadow } }] }] } as never);
    settle(set as never);
    const under = (one: Bag) => (one.children as Bag[]).flatMap((child) => (child.type === "RECTANGLE" ? [[child.name, (child.effects as Bag[]).length]] : []));
    expect([under(button), (button.effects as Bag[]).length, under(plain), (plain.effects as Bag[]).length]).toEqual([[["shadow", 1]], 0, [], 1]);
    expect(read(button).values.shadow).toBe(shadow);
  });

  it("draws the inner shadow of a frame with no fill on a rectangle of its own, also where the frame clips (0149)", async () => {
    // Figma draws a frame's inner shadow on what the frame shows of its own: with no fill, none. A ring inside a track that clips its fill.
    const [bare, filled, both] = [frame("bare", { clipsContent: true }), frame("filled", { clipsContent: true, fills: [solid(1)] }), frame("both", { clipsContent: true })];
    const variant = frame("Tone=A", {}, [bare, filled, both], {}, "COMPONENT");
    const set = node("COMPONENT_SET", "Set", {}, [variant]);
    const [ring, cast] = ["inset 0px 0px 0px 1px #8f8f98", "inset 0px 0px 0px 1px #8f8f98, 0px 1px 3px 0px #25201f/30%"];
    await applyLook(set as never, { op: "look", tokens: {}, variants: [{ nodeId: variant.id as string, layers: [{ path: ["bare"], set: { shadow: ring } }, { path: ["filled"], set: { shadow: ring } }, { path: ["both"], set: { shadow: cast } }] }] } as never);
    const under = (one: Bag) => (one.children as Bag[]).map((child) => [child.type, child.name, (child.effects as Bag[]).length]);
    // With a fill the frame shows it; beside a drop shadow, which a rectangle inside a frame that clips would lose, it stays on the frame.
    expect([under(bare), (bare.effects as Bag[]).length, under(filled), (filled.effects as Bag[]).length, under(both), (both.effects as Bag[]).length]).toEqual([[["RECTANGLE", "shadow", 1]], 0, [], 1, [], 2]);
    expect([read(bare).values.shadow, read(bare).children, read(filled).values.shadow, read(both).values.shadow]).toEqual([ring, [], ring, cast]);
  });

  it("binds a shadow's color to a variable, and reads it back by its place from the bottom (0243)", async () => {
    const box = frame("box", { fills: [solid(1)] });
    const shadow = "0px 1px 3px 0px #25201f/30%, inset 3px 0px 0px 0px #2563eb";
    variables.set("Tokens/mark", { id: "Tokens/mark", name: "mark" });
    const variant = frame("Tone=A", {}, [box], {}, "COMPONENT");
    await applyLook(one(variant) as never, { op: "look", tokens: { mark: { id: "Tokens/mark" } }, variants: [{ nodeId: variant.id as string, layers: [{ path: ["box"], set: { shadow }, bind: { "shadow.1": "mark" } }] }] } as never);
    expect((box.effects as Bag[]).map((effect) => effect.boundVariables)).toEqual([undefined, { color: { id: "Tokens/mark" } }]);
    expect([read(box).values.shadow, read(box).bound]).toEqual([shadow, { "shadow.1": "Tokens/mark" }]);
    // Plain shadows over it take the variable away.
    await write(variant, [{ path: ["box"], set: { shadow } }]);
    expect(read(box).bound).toEqual({});
  });

  it("keeps the spread of a shadow whose color is bound, as Figma gives it back with none (0250)", async () => {
    const box = frame("box", { fills: [solid(1)], clipsContent: true });
    const shadow = "0px 0px 0px 0.48px #2563eb, 0px 1px 2px 0px #25201f/30%";
    variables.set("Tokens/edge", { id: "Tokens/edge", name: "edge" });
    const variant = frame("Tone=A", {}, [box], {}, "COMPONENT");
    await applyLook(one(variant) as never, { op: "look", tokens: { edge: { id: "Tokens/edge" } }, variants: [{ nodeId: variant.id as string, layers: [{ path: ["box"], set: { shadow }, bind: { "shadow.0": "edge" } }] }] } as never);
    expect([read(box).values.shadow, read(box).bound]).toEqual([shadow, { "shadow.0": "Tokens/edge" }]);
  });

  it("binds each length of a shadow to a variable by itself, and reads them back (0249)", async () => {
    const box = frame("box", { fills: [solid(1)] });
    const shadow = "0px 0px 0px 2px #2563eb";
    variables.set("Tokens/ring", { id: "Tokens/ring", name: "ring" });
    variables.set("Tokens/lift", { id: "Tokens/lift", name: "lift" });
    variables.set("Tokens/mark", { id: "Tokens/mark", name: "mark" });
    const variant = frame("Tone=A", {}, [box], {}, "COMPONENT");
    const tokens = { ring: { id: "Tokens/ring" }, lift: { id: "Tokens/lift" }, mark: { id: "Tokens/mark" } };
    await applyLook(one(variant) as never, { op: "look", tokens, variants: [{ nodeId: variant.id as string, layers: [{ path: ["box"], set: { shadow }, bind: { "shadow.0": "mark", "shadow.0.spread": "ring", "shadow.0.y": "lift" } }] }] } as never);
    // A shadow with a spread is drawn on a rectangle in the frame (0132).
    expect([read(box).values.shadow, read(box).bound]).toEqual([shadow, { "shadow.0": "Tokens/mark", "shadow.0.y": "Tokens/lift", "shadow.0.spread": "Tokens/ring" }]);
  });

  it("takes a binding away where a plain number is written over it, also the number it stands at (0250)", async () => {
    const box = frame("box", { paddingLeft: 8, paddingRight: 8, boundVariables: { paddingLeft: { id: "V:space" }, paddingRight: { id: "V:space" } } });
    const variant = frame("Size=1", {}, [box], {}, "COMPONENT");
    const set = node("COMPONENT_SET", "Set", {}, [variant]);
    await applyLook(set as never, { op: "look", tokens: {}, variants: [{ nodeId: variant.id as string, layers: [{ path: ["box"], set: { paddingLeft: 8, paddingRight: 6 } }] }] } as never);
    expect([box.paddingLeft, box.paddingRight, box.boundVariables]).toEqual([8, 6, {}]);
  });

  it("keeps the spread of a frame's shadows where a write ends its clipping (0250)", async () => {
    const ring = "0px 0px 0px 2px #000000/50%";
    const box = frame("box", { clipsContent: true, fills: [solid(1)], effects: [{ type: "DROP_SHADOW", visible: true, blendMode: "NORMAL", offset: { x: 0, y: 0 }, radius: 0, spread: 2, color: { r: 0, g: 0, b: 0, a: 0.5 } }] });
    const variant = frame("Size=1", {}, [box], {}, "COMPONENT");
    const set = node("COMPONENT_SET", "Set", {}, [variant]);
    expect(read(box).values.shadow).toBe(ring);
    await applyLook(set as never, { op: "look", tokens: {}, variants: [{ nodeId: variant.id as string, layers: [{ path: ["box"], set: { clip: "visible" } }] }] } as never);
    expect([box.clipsContent, read(box).values.shadow]).toEqual([false, ring]);
  });

  it("starts an inner shadow inside the border, as CSS does, and keeps what it says when the border is made wider (0165)", async () => {
    // Figma draws an inner shadow from the frame's outer edge, under the border: a ring as thin as the border is hidden by it.
    const box = frame("box", { clipsContent: true, fills: [solid(1)] });
    const variant = frame("Tone=A", {}, [box], {}, "COMPONENT");
    const set = node("COMPONENT_SET", "Set", {}, [variant]);
    const write = (values: Bag) => applyLook(set as never, { op: "look", tokens: {}, variants: [{ nodeId: variant.id as string, layers: [{ path: ["box"], set: values }] }] } as never);
    const wide = (by: number): Bag => Object.fromEntries(["strokeTopWeight", "strokeRightWeight", "strokeBottomWeight", "strokeLeftWeight"].map((key) => [key, by]));
    const spreads = () => (box.effects as Bag[]).map((one) => one.spread);
    const ring = "0px 1px 2px 0px #000000/30%, inset 0px 0px 0px 1px #0f62fe";
    await write({ stroke: { r: 15, g: 98, b: 254, a: 1 }, ...wide(1), shadow: ring });
    expect([spreads(), read(box).values.shadow]).toEqual([[0, 2], ring]);
    await write(wide(3));
    expect([spreads(), read(box).values.shadow]).toEqual([[0, 4], ring]);
    // With sides of their own widths there is no one spread for it, and the shadow is given as it is said.
    await write({ strokeTopWeight: 0 });
    expect([spreads(), read(box).values.shadow]).toEqual([[0, 1], ring]);
  });

  it("puts the rectangle that holds a frame's inner shadows inside its border, where CSS starts them (0317)", async () => {
    // Drawn under the border from the frame's edge, the shadow painted over it: a focus ring's black border was white.
    // Figma's frame has a stroke 1 wide before any is painted: the spreads are counted with the border it had before the write.
    const box = frame("box", { width: 60, height: 36, topLeftRadius: 6, topRightRadius: 6, bottomRightRadius: 6, bottomLeftRadius: 6, strokeTopWeight: 1, strokeRightWeight: 1, strokeBottomWeight: 1, strokeLeftWeight: 1 });
    const variant = frame("Tone=A", {}, [box], {}, "COMPONENT");
    const set = node("COMPONENT_SET", "Set", {}, [variant]);
    const write = (values: Bag) => applyLook(set as never, { op: "look", tokens: {}, variants: [{ nodeId: variant.id as string, layers: [{ path: ["box"], set: values }] }] } as never);
    const wide = (by: number): Bag => Object.fromEntries(["strokeTopWeight", "strokeRightWeight", "strokeBottomWeight", "strokeLeftWeight"].map((key) => [key, by]));
    const shade = () => (box.children as Bag[])[0]!;
    const ring = "inset 0px 0px 0px 2px #ffffff";
    await write({ stroke: { r: 0, g: 0, b: 0, a: 1 }, ...wide(2), shadow: ring });
    expect([shade().x, shade().y, shade().width, shade().height, shade().topLeftRadius, (shade().effects as Bag[]).map((one) => one.spread), read(box).values.shadow]).toEqual([2, 2, 56, 32, 4, [2], ring]);
    await write(wide(3));
    expect([shade().x, shade().width, (shade().effects as Bag[]).map((one) => one.spread), read(box).values.shadow]).toEqual([3, 54, [2], ring]);
    await write(wide(0));
    expect([shade().x, shade().width, (shade().effects as Bag[]).map((one) => one.spread), read(box).values.shadow]).toEqual([0, 60, [2], ring]);
    // One drawn before stands at the frame's edge with the border in its spread, and reads as it did.
    const effects = [{ type: "INNER_SHADOW", visible: true, blendMode: "NORMAL", offset: { x: 0, y: 0 }, radius: 0, spread: 4, color: { r: 1, g: 1, b: 1, a: 1 } }];
    const older = frame("older", { width: 60, height: 36, strokes: [solid(0)], ...wide(2) }, [node("RECTANGLE", "shadow", { effects, width: 60, height: 36 }, [], { "dsc-shade": "shade" })]);
    expect(read(older).values.shadow).toBe(ring);
  });

  it("puts a frame's inner shadows inside its border where drop shadows stand beside them at its edge (0320)", async () => {
    // On one rectangle at the edge, the inner shadow painted over the border: a focus ring hid a button's gray border.
    const box = frame("box", { width: 60, height: 36, topLeftRadius: 4, topRightRadius: 4, bottomRightRadius: 4, bottomLeftRadius: 4, strokeTopWeight: 1, strokeRightWeight: 1, strokeBottomWeight: 1, strokeLeftWeight: 1 });
    const variant = frame("Tone=A", {}, [box], {}, "COMPONENT");
    const set = node("COMPONENT_SET", "Set", {}, [variant]);
    const write = (values: Bag) => applyLook(set as never, { op: "look", tokens: {}, variants: [{ nodeId: variant.id as string, layers: [{ path: ["box"], set: values }] }] } as never);
    // In Figma's order, the one at the bottom first: core turns CSS's round before a write.
    const ring = "inset 0px 0px 0px 1px #0060b9, 0px 0px 0px 3px #0084ff/50%";
    await write({ stroke: { r: 0.8, g: 0.8, b: 0.8, a: 1 }, strokeTopWeight: 1, strokeRightWeight: 1, strokeBottomWeight: 1, strokeLeftWeight: 1, shadow: ring });
    const shades = (box.children as Bag[]).filter((child) => child.type === "RECTANGLE");
    expect(shades.map((one) => [one.x, one.width, one.topLeftRadius, (one.effects as Bag[]).map((effect) => [effect.type, effect.spread])])).toEqual([
      [1, 58, 3, [["INNER_SHADOW", 1]]],
      [0, 60, 4, [["DROP_SHADOW", 3]]],
    ]);
    expect(read(box).values.shadow).toBe(ring);
    await write({ shadow: "none" });
    expect([(box.children as Bag[]).filter((child) => child.type === "RECTANGLE").length, read(box).values.shadow]).toEqual([0, "none"]);
  });

  it("never takes its own outline, shadow or mask layer for a part of that name", async () => {
    const ring = frame("outline", {}, [], { "dsc-ring": "ring" });
    const variant = frame("Tone=A", {}, [ring], {}, "COMPONENT");
    const set = node("COMPONENT_SET", "Set", {}, [variant]);
    const write = applyLook(set as never, { op: "look", tokens: {}, variants: [{ nodeId: variant.id as string, layers: [{ path: ["outline"], set: { gap: 4 } }] }] });
    await expect(write).rejects.toThrow('there is no layer "outline"');
    expect(ring.itemSpacing).toBe(0);
  });
});
