// A layer's look: read into plain values, and written from plain values. No judgment here; core decides what to write.
import { AXIS, INSETS, UNWRITTEN, backgroundText, backgroundsOf, bandsOf, capital, cornerAngle, dashesOf, layerNamed, mostOf, pieceOf, regrid, shadowText, shadowsOf, switchOf } from "@dsc/core";
import type { Background, FigmaFile, FigmaVariable, InstanceOf, LayerWrite, LookOp, RawLayer, RawValue, Rgba, Shadow, VariableWorth, VariableWrite } from "@dsc/core";
import type { SetNode } from "./read";
import { NAMES } from "./read";
import { GAP, MARK, keyOf } from "./write";

/** A variant the tool made and has not drawn yet carries this plugin data. */
export const PENDING = "dsc-pending";
/** What the note says on a variant that is still the gray placeholder it was made as. On a copy of a drawn variant it says "1". */
export const BLANK = "blank";
/** A layer the tool made or found carries the name it was made or found under, so a rename by a designer does not lose it. */
const PART = "dsc-part";
/** A drawing the tool made from an SVG carries "icon" under this key. A shape in it carries what takes the text color: its fill ("f"), its stroke ("s"), or both. */
const ICON = "dsc-icon";
const DRAWN = "dsc-drawn";
/** The frame the plugin draws an outline as carries "ring" under this key, or the id of the variable its distance came from. */
const RING = "dsc-ring";
/** The rectangle the plugin draws a frame's shadows on, where one has a spread and the frame does not clip, carries "shade" under this key. */
const SHADE = "dsc-shade";
/** The rectangle the plugin clips a frame with, where the frame also has an outline, carries "mask" under this key. */
const MASK = "dsc-mask";
/** A layer whose place came from variables carries them under this key: side to the variable's id and the distance it stood for. */
const PLACE = "dsc-place";
/** A frame with a gradient the tool wrote to run to a corner carries the backgrounds it wrote under this key. The gradient reads as that corner for as long as it runs there. */
const GRADE = "dsc-grade";
/** The color of each side of a border where it is not the border's own, from the top around to the right. */
const STROKES = ["strokeTop", "strokeRight", "strokeBottom", "strokeLeft"] as const;
const PADDINGS = ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft"] as const;
const SIDES = ["strokeTopWeight", "strokeRightWeight", "strokeBottomWeight", "strokeLeftWeight"] as const;
const CORNERS = ["topLeftRadius", "topRightRadius", "bottomRightRadius", "bottomLeftRadius"] as const;
const TEXT_FIELDS = ["fontSize", "lineHeight", "letterSpacing", "fontWeight", "fontFamily"] as const;
const SIZES = ["width", "height"] as const;
const LIMITS = ["minWidth", "minHeight", "maxWidth", "maxHeight"] as const;
type Field = VariableBindableNodeField | VariableBindableTextField;
/** The keys a write can bind, each with the field Figma binds for it, in the order they are bound. Colors come after these. */
const BINDS: (readonly [string, Field])[] = [
  ["gap", "itemSpacing"],
  ["lineGap", "counterAxisSpacing"],
  ...[...PADDINGS, ...SIDES, ...CORNERS, ...TEXT_FIELDS, ...LIMITS, "opacity" as const].map((key) => [key, key] as const),
];

/** Figma's words for where an auto layout puts its items, along its direction and across it, to the look's. */
const ALONG = { MIN: "flex-start", CENTER: "center", MAX: "flex-end", SPACE_BETWEEN: "space-between", SPACE_AROUND: "space-around", SPACE_EVENLY: "space-evenly" } as const;
const ACROSS = { MIN: "flex-start", CENTER: "center", MAX: "flex-end", BASELINE: "baseline" } as const;
/** Figma's words for a text's case, decoration and alignment, to the look's. */
const CASE = { ORIGINAL: "none", UPPER: "uppercase", LOWER: "lowercase", TITLE: "capitalize" } as const;
const LINE = { NONE: "none", UNDERLINE: "underline", STRIKETHROUGH: "line-through" } as const;
const ALIGNED = { LEFT: "left", CENTER: "center", RIGHT: "right", JUSTIFIED: "justify" } as const;
/** A text's vertical trim, in the words of `text-box` (0098). */
const TRIM = { NONE: "normal", CAP_HEIGHT: "cap alphabetic" } as const;
const back = <K extends string>(words: Record<K, string>, word: RawValue | undefined): K | undefined => (Object.keys(words) as K[]).find((key) => words[key] === word);

type Frame = FrameNode | ComponentNode;
/** A layer the tool gives a size and a place: a frame, a text, or another component in this one (0167). */
type Layer = Frame | TextNode | InstanceNode;
const isLayer = (node: BaseNode): node is Layer => isFrame(node) || node.type === "TEXT" || node.type === "INSTANCE";
/** A layer inside an instance. It is its own component's, and nothing here reads, sizes or moves it. */
const within = (node: BaseNode): boolean => node.id.startsWith("I");
const laid = (node: BaseNode | null): boolean => node !== null && "layoutMode" in node && (node.layoutMode === "HORIZONTAL" || node.layoutMode === "VERTICAL" || node.layoutMode === "GRID");
/** A grid whose items stand in the order of their layers, a row at a time, each in one cell, at its start, in rows as high as what is in them (0182): its columns as the look writes them. Else why it is none. */
function columnsOf(frame: Frame): { columns: string } | { why: string } {
  const items = frame.children.filter((child) => "gridRowAnchorIndex" in child && !lifted(child)) as (SceneNode & GridChildrenMixin)[];
  if (items.some((one, at) => one.gridRowSpan !== 1 || one.gridColumnSpan !== 1 || one.gridRowAnchorIndex * frame.gridColumnCount + one.gridColumnAnchorIndex !== at)) return { why: "its layout is a grid whose items are not in the order of their layers, one in each cell" };
  if (items.some((one) => [one.gridChildHorizontalAlign, one.gridChildVerticalAlign].some((word) => word !== "AUTO" && word !== "MIN"))) return { why: "its layout is a grid with an item that does not stand at the start of its cell" };
  if (frame.gridRowSizes.some((row) => row.type !== "HUG")) return { why: "its layout is a grid with a row that is not as high as what is in it" };
  return { columns: frame.gridColumnSizes.map((one) => (one.type === "HUG" ? "auto" : `${Math.round((one.value ?? 1) * 100) / 100}${one.type === "FLEX" ? "fr" : "px"}`)).join(" ") };
}
/** Inside an auto layout, and placed by it. Only such a layer can fill. */
const inside = (node: SceneNode): boolean => laid(node.parent) && "layoutPositioning" in node && node.layoutPositioning === "AUTO";
/** Out of its frame's auto layout, and held by its constraints. */
const lifted = (node: SceneNode): boolean => node.parent !== null && isFrame(node.parent) && laid(node.parent) && "layoutPositioning" in node && node.layoutPositioning === "ABSOLUTE";
type Paints = ReadonlyArray<Paint> | PluginAPI["mixed"];
const isFrame = (node: BaseNode): node is Frame => node.type === "FRAME" || node.type === "COMPONENT";
type Ties = { slotContentId?: string; visible?: string; mainComponent?: string; characters?: string };
const tiesOf = (node: BaseNode | null): Ties => (node && "componentPropertyReferences" in node ? ((node.componentPropertyReferences ?? {}) as Ties) : {});
/** A frame that is a slot of Figma's own (0248). It is no part: what is in it is read, placed, ordered and shown as if it stood where the frame does. */
const slotted = (node: BaseNode | null): node is FrameNode => node !== null && (node.type === "SLOT" || tiesOf(node).slotContentId !== undefined);
/** What stands in a layer's place in its frame: the slot it is in, or the layer. */
const seatOf = (layer: SceneNode): SceneNode => (slotted(layer.parent) ? layer.parent : layer);
const isColor = (value: RawValue | undefined): value is Rgba | null => typeof value === "object";
/** A property's label: Figma's key for it without the "#id" at the end. */
const labelOf = (key: string): string => (key.includes("#") ? key.slice(0, key.lastIndexOf("#")) : key);

/** A color of Figma's, which counts from 0 to 1, as one that counts to 255. */
const rgba = (c: RGB, a: number): Rgba => ({ r: Math.round(c.r * 255), g: Math.round(c.g * 255), b: Math.round(c.b * 255), a });
/** The opacity a color variable has for a layer. */
const alphaOf = (variable: Variable | undefined, layer: SceneNode): number => ((worth) => (typeof worth === "object" && "a" in worth ? (worth as RGBA).a : 1))(variable?.resolveForConsumer(layer).value);
/**
 * The variable a paint's color is bound to, where the paint shows that color as it is: at full opacity, or at the opacity the variable itself
 * has for this layer. Figma gives a frame's bound fill the second and leaves a text's at the first (both seen on 2026-12-10). At another
 * opacity what shows is another color, and no variable speaks for it.
 */
function whole(paint: SolidPaint | null | undefined, layer: SceneNode): string | undefined {
  const id = paint?.boundVariables?.color?.id;
  return id !== undefined && [1, alphaOf(known.get(id), layer)].some((full) => Math.abs((paint!.opacity ?? 1) - full) < 0.001) ? id : undefined;
}
const isIcon = (node: BaseNode): node is FrameNode => node.type === "FRAME" && node.getPluginData(ICON) === "icon";
/** The shapes of a drawing that take the text color. */
const inked = (icon: FrameNode) => icon.findAll((shape) => shape.getPluginData(ICON) !== "") as (SceneNode & GeometryMixin)[];
/** Draws an SVG with Figma's own import. The text color goes in as a color no drawing has, so the shapes that take it are found again. */
function drawing(svg: string): FrameNode {
  const frame = figma.createNodeFromSvg(svg.replace(/currentColor/g, "#010203"));
  frame.setPluginData(ICON, "icon");
  frame.setPluginData(DRAWN, svg);
  const stands = (paints: Paints) => paints !== figma.mixed && paints.some((paint) => paint.type === "SOLID" && rgba(paint.color, 1).r === 1 && rgba(paint.color, 1).g === 2 && rgba(paint.color, 1).b === 3);
  for (const shape of frame.findAll((node) => "fills" in node && "strokes" in node) as (SceneNode & GeometryMixin)[]) {
    shape.setPluginData(ICON, `${stands(shape.fills) ? "f" : ""}${stands(shape.strokes) ? "s" : ""}`);
    // The drawing keeps its shape when its frame is given another size.
    if ("constraints" in shape) shape.constraints = { horizontal: "SCALE", vertical: "SCALE" };
  }
  return frame;
}
/** Gives the shapes of a drawing that take the text color this paint. */
function ink(icon: FrameNode, paint: SolidPaint[]): void {
  for (const shape of inked(icon)) {
    if (shape.getPluginData(ICON).includes("f")) shape.fills = kept(shape.fills, paint);
    if (shape.getPluginData(ICON).includes("s")) shape.strokes = kept(shape.strokes, paint);
  }
}
/** The room a frame's border takes on each side. What is in the frame is placed from the inside of it, as in CSS. */
/** Whether a frame's border is what CSS calls an outline (0189): outside it and in no layout, in one color and of one width, with no dashes. */
const worn = (frame: Frame): boolean =>
  frame.strokeAlign === "OUTSIDE" && !!onePaint(frame.strokes) && typeof frame.strokeWeight === "number" && frame.strokeWeight > 0 && !frame.dashPattern.length && !(laid(frame) && frame.strokesIncludedInLayout);
/** Whether a frame's border is drawn inside it and takes no room in its layout (0191), in one color and of one width, with no dashes. Core says whether it is an outline. */
const roomless = (frame: Frame): boolean =>
  frame.strokeAlign === "INSIDE" && laid(frame) && !frame.strokesIncludedInLayout && !!onePaint(frame.strokes) && typeof frame.strokeWeight === "number" && frame.strokeWeight > 0 && !frame.dashPattern.length && !ringOf(frame)?.visible;
const edges = (frame: Frame): [top: number, right: number, bottom: number, left: number] =>
  frame.strokes.some((stroke) => stroke.visible !== false) && !worn(frame) ? [frame.strokeTopWeight, frame.strokeRightWeight, frame.strokeBottomWeight, frame.strokeLeftWeight] : [0, 0, 0, 0];
/** How much deeper an inner shadow starts in CSS than in Figma (0165): at the inner edge of the border, which here has one width on all four sides. */
const rimOf = (frame: Frame): number => (edges(frame).every((width, _, all) => width === all[0]) ? edges(frame)[0] : 0);
/** Where a layer's top left corner would stand were it upright (0100): Figma turns a layer about that corner, and a turn here is about the middle. */
const corner = (layer: Layer): [x: number, y: number] => {
  const [t, w, h] = [((layer.rotation || 0) * Math.PI) / 180, layer.width / 2, layer.height / 2];
  return [layer.x + Math.cos(t) * w + Math.sin(t) * h - w, layer.y - Math.sin(t) * w + Math.cos(t) * h - h];
};
/** A layer held to both sides of a frame that was smaller than its gaps for a moment, which Figma turned or mirrored and keeps so (0264), as it was, where it stands. */
const unflip = (layer: Layer, [[a, b], [c, d]]: Transform, [[e, f, x], [g, k, y]] = layer.relativeTransform, at = (p: number, q: number) => Math.min(0, p * layer.width) + Math.min(0, q * layer.height)): Transform => [[a!, b!, x + at(e, f) - at(a!, b!)], [c!, d!, y + at(g, k) - at(c!, d!)]];
/** Turns a layer about its middle, counter-clockwise as Figma counts. */
function turn(layer: Layer, degrees: number): void {
  const [[x, y], t, w, h] = [corner(layer), (degrees * Math.PI) / 180, layer.width / 2, layer.height / 2];
  layer.rotation = degrees;
  [layer.x, layer.y] = [x + w - Math.cos(t) * w - Math.sin(t) * h, y + h + Math.sin(t) * w - Math.cos(t) * h];
}
type Side = number | "auto" | "center";
type Place = Record<(typeof INSETS)[number], Side>;
/**
 * What holds a layer along one direction, as code can say it (0205). One that scales with its frame, or is held to the middle and does not
 * stand there, is held to the near side: a variant is one size. One that scales and covers its frame is held to both.
 */
function heldBy(how: ConstraintType, near: number, far: number, [before, after]: [number, number]): ConstraintType {
  // Covered is the frame inside its border, or with it.
  if (how === "SCALE") return [[0, 0], [before, after]].some(([a, b]) => Math.abs(near + a!) < 0.01 && Math.abs(far + b!) < 0.01) ? "STRETCH" : "MIN";
  // Figma rounds a text that hugs to a whole pixel, and a layer held to the middle of one is then half a pixel off.
  return how === "CENTER" && Math.abs(near - far) > 1.01 ? "MIN" : how;
}
/** What holds a layer across and down, with its distance to each side of its frame. */
function holdOf(layer: Layer): { across: ConstraintType; down: ConstraintType; gaps: [top: number, right: number, bottom: number, left: number] } {
  const frame = layer.parent as Frame;
  const [[top, right, bottom, left], [x, y]] = [edges(frame), corner(layer)];
  const gaps: [number, number, number, number] = [y - top, frame.width - right - x - layer.width, frame.height - bottom - y - layer.height, x - left];
  return { across: heldBy(layer.constraints.horizontal, gaps[3], gaps[1], [left, right]), down: heldBy(layer.constraints.vertical, gaps[0], gaps[2], [top, bottom]), gaps };
}
/**
 * Where a layer that is out of the layout stands: its distance to each side its constraints hold it to, and "auto" for a side they do not.
 * Held to the middle and standing there, to within half a pixel, its near side says "center". Nothing where neither is so.
 */
function placeOf(layer: Layer): Place {
  const held = (how: ConstraintType, near: number, far: number): [Side, Side] => (how === "MAX" ? ["auto", far] : how === "STRETCH" ? [near, far] : how === "CENTER" ? ["center", "auto"] : [near, "auto"]);
  const { across, down, gaps } = holdOf(layer);
  const [[left, right], [top, bottom]] = [held(across, gaps[3], gaps[1]), held(down, gaps[0], gaps[2])];
  return { top, right, bottom, left };
}
/** The layers under a variant that are out of their frame's layout, a frame before what is in it. An outline is not one: it follows its layer by itself. */
const liftedIn = (variant: ComponentNode) => variant.findAll((node) => isLayer(node) && !within(node) && lifted(node) && node.getPluginData(RING) === "") as Layer[];
/**
 * Takes a layer out of its frame's layout when a write gives one of its sides a distance, and puts it back when it gives none.
 * Hands back where the layer is to stand once every size is set: where it stood before anything was written, with what the write says.
 */
function lift(layer: Layer, set: Record<string, RawValue>, bind: Record<string, string>, variable: (token: string) => Variable, stood?: Place): Place {
  const want: Place = stood ? { ...stood } : { top: "auto", right: "auto", bottom: "auto", left: "auto" };
  const sides = INSETS.filter((side) => set[side] !== undefined || bind[side] !== undefined);
  if (!sides.length || !layer.parent || !isFrame(layer.parent) || !laid(layer.parent)) return want;
  const noted: Record<string, [id: string, value: number]> = lifted(layer) && layer.getPluginData(PLACE) ? JSON.parse(layer.getPluginData(PLACE)) : {};
  for (const side of sides) {
    const [value, token] = [set[side], bind[side]];
    // A distance that comes with a token stands at what the variable is worth in this file, as a bound field does. Code's number may be another.
    want[side] = token !== undefined ? Number(variable(token).resolveForConsumer(layer).value) : (value as Side);
    if (token !== undefined && typeof want[side] === "number") noted[side] = [variable(token).id, want[side]];
    else delete noted[side];
  }
  layer.layoutPositioning = INSETS.some((side) => typeof want[side] === "number" || want[side] === "center") ? "ABSOLUTE" : "AUTO";
  layer.setPluginData(PLACE, Object.keys(noted).length ? JSON.stringify(noted) : "");
  return want;
}
/**
 * The one place a layer is given a size. Figma takes none under 0.01, so a size of 0 is drawn at that and read back as 0. A size that is
 * not a number never reaches Figma: it is refused here, by the layer's name.
 */
function sizeTo(layer: { name: string; resize(width: number, height: number): void }, width: number, height: number): void {
  if (!Number.isFinite(width) || !Number.isFinite(height)) throw new Error(`layer "${layer.name}" was to be made ${width} wide and ${height} high, which is no size`);
  layer.resize(Math.max(0.01, width), Math.max(0.01, height));
}
/** Puts a layer where its four sides say, in a frame that has auto layout. A side that is not given stays as it is. */
function place(layer: Layer, want: Place): void {
  const frame = layer.parent;
  if (!frame || !isFrame(frame) || !laid(frame) || !lifted(layer)) return;
  const [top, right, bottom, left] = edges(frame);
  // A turned layer is placed upright and turned again: its sides are those it has before the turn.
  const turned = layer.rotation || 0;
  if (turned) turn(layer, 0);
  const hold = (near: Side, far: Side, now: ConstraintType): ConstraintType =>
    near === "center" ? "CENTER" : typeof near === "number" ? (typeof far === "number" ? "STRETCH" : "MIN") : typeof far === "number" ? "MAX" : now;
  const { horizontal, vertical } = (layer.constraints = { horizontal: hold(want.left, want.right, layer.constraints.horizontal), vertical: hold(want.top, want.bottom, layer.constraints.vertical) });
  // Held on both sides, it is as large as the room between them. Figma fixes both sizes on a resize, so one that hugged and is not held hugs again.
  const [wide, high] = [layer.layoutSizingHorizontal, layer.layoutSizingVertical];
  // Where neither side of a pair is given, the layer keeps the hold it has and the size it has along that pair.
  const span = (how: ConstraintType, size: number, room: number, near: unknown, far: unknown) => (how === "STRETCH" && typeof near === "number" && typeof far === "number" ? room - near - far : size);
  if (horizontal === "STRETCH" || vertical === "STRETCH") {
    sizeTo(layer, span(horizontal, layer.width, frame.width - left - right, want.left, want.right), span(vertical, layer.height, frame.height - top - bottom, want.top, want.bottom));
    if (horizontal !== "STRETCH" && wide === "HUG") layer.layoutSizingHorizontal = "HUG";
    if (vertical !== "STRETCH" && high === "HUG") layer.layoutSizingVertical = "HUG";
  }
  if (want.left === "center") layer.x = left + (frame.width - left - right - layer.width) / 2;
  else if (typeof want.left === "number") layer.x = left + want.left;
  else if (typeof want.right === "number") layer.x = frame.width - right - want.right - layer.width;
  if (want.top === "center") layer.y = top + (frame.height - top - bottom - layer.height) / 2;
  else if (typeof want.top === "number") layer.y = top + want.top;
  else if (typeof want.bottom === "number") layer.y = frame.height - bottom - want.bottom - layer.height;
  if (turned) turn(layer, turned);
}
/** The file's variables, as they were when the plugin last looked. A note that names a variable counts while the layer still stands at what the variable is worth. */
const known = new Map<string, Variable>();
export async function learn(): Promise<void> {
  known.clear();
  for (const variable of await figma.variables.getLocalVariablesAsync()) known.set(variable.id, variable);
}
/** Whether a layer's distance is what the variable with this id is worth for it now. */
function holds(id: string, layer: SceneNode, distance: number): boolean {
  const worth = known.get(id)?.resolveForConsumer(layer).value;
  return typeof worth === "number" && Math.abs(worth - distance) < 0.005;
}
/** Puts an outline where a browser paints it (0221): outside the box under its parts, where what is larger than the box covers it, and inside its edge over them. */
const seat = (frame: Frame, ring: FrameNode): void => (ring.x <= -(ring.strokeWeight as number) ? frame.insertChild(shadesOf(frame).length, ring) : frame.appendChild(ring));
const ringOf = (frame: Frame): FrameNode | undefined => frame.children.find((child): child is FrameNode => child.type === "FRAME" && child.getPluginData(RING) !== "");
/**
 * An outline is a frame of its own inside the layer: no fill, a stroke, out of the layout, larger than the layer by the
 * outline's distance and width on every side and pinned to all four, so it follows the layer. It goes when the width is nothing.
 */
function outline(frame: Frame, set: Record<string, RawValue>, bind: Record<string, string>, variable: (token: string) => Variable, own = false): void {
  let ring = ringOf(frame);
  // A designer's own border outside the frame is its outline, and is written where it is (0189). So is one inside it that takes no room (0191).
  if (worn(frame) || (own && roomless(frame))) {
    if (set.outlineWidth === 0 && bind.outlineWidth === undefined) return void (frame.strokes = []);
    if (isColor(set.outlineColor)) frame.strokes = kept(frame.strokes, solid(set.outlineColor));
    if (typeof set.outlineWidth === "number") frame.strokeWeight = set.outlineWidth;
    if (bind.outlineWidth !== undefined) frame.setBoundVariable("strokeWeight", variable(bind.outlineWidth));
    if (bind.outlineColor !== undefined) frame.strokes = kept(frame.strokes, tint(frame, frame.strokes, variable(bind.outlineColor)));
    return;
  }
  // A width of nothing takes the outline away. A width that comes with a token is bound, whatever code's number for it is.
  if (set.outlineWidth === 0 && bind.outlineWidth === undefined) return void ring?.remove();
  if (!ring && typeof set.outlineWidth !== "number" && bind.outlineWidth === undefined) return;
  // A width or a distance that comes with a token is what the variable is worth in this file, so the ring stands where it then reads.
  const worth = (key: string) => (bind[key] === undefined ? set[key] : Number(variable(bind[key]).resolveForConsumer(frame).value));
  let made = false;
  if (!ring) {
    ring = figma.createFrame();
    ring.name = "outline";
    ring.fills = [];
    ring.clipsContent = false;
    ring.setPluginData(RING, "ring");
    frame.appendChild(ring);
    made = true;
    if (laid(frame)) ring.layoutPositioning = "ABSOLUTE";
    ring.constraints = { horizontal: "STRETCH", vertical: "STRETCH" };
    // A new frame stands where the layout put it, with a line one wide. Read as a distance that would be nonsense: a new outline starts at none.
    [ring.x, ring.y, ring.strokeWeight] = [0, 0, 0];
  }
  if (typeof worth("outlineWidth") === "number") ring.visible = true;
  const [was, color, wide, away] = [ring.strokeWeight as number, set.outlineColor, worth("outlineWidth"), worth("outlineOffset")];
  const width = typeof wide === "number" ? wide : was;
  const out = (typeof away === "number" ? away : -ring.x - was) + width;
  if (isColor(color)) border(ring, solid(color));
  ring.strokeWeight = width;
  [ring.x, ring.y] = [-out, -out];
  sizeTo(ring, frame.width + 2 * out, frame.height + 2 * out);
  if (made) seat(frame, ring);
  // A browser rounds an outline as it rounds the box, further out. A square corner stays square.
  for (const corner of CORNERS) ring[corner] = frame[corner] > 0 ? Math.max(0, frame[corner] + out) : 0;
  if (bind.outlineWidth !== undefined) ring.setBoundVariable("strokeWeight", variable(bind.outlineWidth));
  if (bind.outlineColor !== undefined) border(ring, tint(ring, ring.strokes, variable(bind.outlineColor)));
  // Its dashes are a border's (0403).
  if (typeof set.outlineStyle === "string") ring.dashPattern = dashesOf(set.outlineStyle, width);
  // Figma cannot bind a position. The variable is noted, so the distance still reads as its token.
  if (set.outlineOffset !== undefined || bind.outlineOffset !== undefined) ring.setPluginData(RING, bind.outlineOffset === undefined ? "ring" : variable(bind.outlineOffset).id);
}
/** Takes a border that is an outline off its frame and draws it as the tool draws one (0189, 0191), where the frame gets a border of its own besides or the outline another distance. */
function loosen(frame: Frame): void {
  const inset = !worn(frame);
  const [paints, width, id] = [frame.strokes, frame.strokeWeight as number, frame.boundVariables?.strokeTopWeight?.id];
  const { color, opacity } = onePaint(paints) as SolidPaint;
  frame.strokes = [];
  for (const side of SIDES) frame[side] = 0;
  outline(frame, { outlineWidth: width, outlineColor: rgba(color, opacity ?? 1), outlineOffset: inset ? -width : 0 }, {}, () => known.get(id!)!);
  const ring = ringOf(frame)!;
  ring.strokes = paints;
  if (known.has(id!)) ring.setBoundVariable("strokeWeight", known.get(id!)!);
  if (frame.clipsContent) clip(frame, "mask");
}
/** The rectangles that hold a frame's shadows: one at its edge, and one inside its border for inner shadows (0317, 0320). */
const shadesOf = (frame: Frame): RectangleNode[] => frame.children.filter((child): child is RectangleNode => child.type === "RECTANGLE" && child.getPluginData(SHADE) !== "");
const shadeOf = (frame: Frame): RectangleNode | undefined => shadesOf(frame)[0];
/**
 * A rectangle that holds only inner shadows stands inside the frame's border, where CSS starts them, with their spreads as CSS gives them (0317): this much in.
 * Its note says so ("inside"). One drawn before stands at the frame's edge with the border in its spreads, and is read as it was.
 */
const sunken = (shade?: RectangleNode): boolean => shade?.getPluginData(SHADE) === "inside" && shade.effects.filter(isShadow).every((one) => one.type === "INNER_SHADOW");
const sunk = (frame: Frame, shade?: RectangleNode): number => (sunken(shade) ? rimOf(frame) : 0);
/** The shadows of a frame's rectangles as they would be on the frame: with the border added back where one stands inside it. */
const shaded = (frame: Frame, shown = false): Effect[] =>
  shadesOf(frame).flatMap((shade) => (shown && !shade.visible ? [] : shade.effects.map((one) => (one.type === "INNER_SHADOW" && sunk(frame, shade) ? { ...one, spread: (one.spread ?? 0) + sunk(frame, shade) } : one))));
/** The rectangle the plugin made to clip a frame with, whether or not it still masks. */
const clipOf = (frame: Frame): RectangleNode | undefined => frame.children.find((child): child is RectangleNode => child.type === "RECTANGLE" && child.getPluginData(MASK) !== "");
/** That rectangle while it is a mask that shows. A designer can turn that off, or hide the layer, and then the frame clips nothing with it. */
const maskOf = (frame: Frame): RectangleNode | undefined => {
  const made = clipOf(frame);
  return made?.isMask && made.visible ? made : undefined;
};
/** The plugin's own layers in a frame: its outline, the rectangle that holds its shadows, its mask. None is ever a part, whatever a part is named. */
const helper = (child: SceneNode): boolean => child.getPluginData(SHADE) !== "" || child.getPluginData(MASK) !== "" || child.getPluginData(RING) !== "";
/** How many layers at the bottom of a frame are the plugin's own: the shadows, and under a mask the outline, and the mask. The parts come after them. */
const owned = (frame: Frame): number => {
  const first = frame.children.findIndex((child) => !helper(child));
  return first < 0 ? frame.children.length : first;
};
/**
 * Makes a frame clip the way it is told: not at all, with "Clip content", or with a mask. A frame that clips cuts off its own layers,
 * and its outline is one of them, so core asks for the mask where a frame both clips and has an outline: a rectangle under the parts.
 */
function clip(frame: Frame, way: RawValue | undefined): void {
  if (way !== "visible" && way !== "content" && way !== "mask") return;
  // A frame does not cut off its own border: where that is its outline (0189) it needs no mask.
  if (way === "mask" && worn(frame)) way = "content";
  frame.clipsContent = way === "content";
  const mask = clipOf(frame);
  if (way !== "mask") {
    // The outline lay under the mask. With the mask gone it goes where a fresh drawing has it.
    const ring = mask && ringOf(frame);
    if (ring) seat(frame, ring);
    return void mask?.remove();
  }
  if (mask) return void ([mask.isMask, mask.visible] = [true, true]);
  const made = figma.createRectangle();
  made.name = "clip";
  made.setPluginData(MASK, "mask");
  frame.insertChild(owned(frame), made);
  if (laid(frame)) made.layoutPositioning = "ABSOLUTE";
  made.constraints = { horizontal: "STRETCH", vertical: "STRETCH" };
  made.isMask = true;
}
/** Fits a frame's mask to it, and puts its outline under the mask, right over its shadows: a mask cuts off what is over it and nothing under it. */
function fitMask(frame: Frame): void {
  const [mask, ring] = [maskOf(frame), ringOf(frame)];
  if (!mask) return;
  if (ring) frame.insertChild(shadesOf(frame).length, ring);
  // CSS clips to the padding box, inside the border, with corners smaller by it (0318).
  const [top, right, bottom, left] = edges(frame);
  [mask.x, mask.y] = [left, top];
  sizeTo(mask, frame.width - left - right, frame.height - top - bottom);
  const sides: Record<(typeof CORNERS)[number], number> = { topLeftRadius: Math.max(top, left), topRightRadius: Math.max(top, right), bottomRightRadius: Math.max(bottom, right), bottomLeftRadius: Math.max(bottom, left) };
  for (const corner of CORNERS) mask[corner] = Math.max(0, frame[corner] - sides[corner]);
}
const isShadow = (effect: Effect): effect is DropShadowEffect | InnerShadowEffect => effect.type === "DROP_SHADOW" || effect.type === "INNER_SHADOW";
/** A frame's shadows as one text, in Figma's order, from the frame and from the rectangle that holds them where one has a spread. Undefined when it has an effect that is no plain shadow. */
function shadowsNow(frame: Frame): { text: string; bound: Record<string, string | undefined>[] } | undefined {
  // A hidden layer shows nothing, whatever it holds.
  const effects = [...frame.effects, ...shaded(frame, true)].filter((effect) => effect.visible);
  const cast = effects.flatMap((effect) => (isShadow(effect) && effect.blendMode === "NORMAL" ? [effect] : []));
  if (cast.length < effects.length) return undefined;
  const text = shadowText(cast.map((one) => ({ inset: one.type === "INNER_SHADOW", x: one.offset.x, y: one.offset.y, blur: one.radius, spread: Math.round(((one.spread ?? 0) - (one.type === "INNER_SHADOW" ? rimOf(frame) : 0)) * 1000) / 1000, color: rgba(one.color, one.color.a) })));
  return { text, bound: cast.map((one) => Object.fromEntries(Object.entries(EFFECT).map(([key, field]) => [key, one.boundVariables?.[field]?.id]))) };
}
/** What each part of a shadow is called in Figma's effect: its color (0243) and its lengths (0249). */
const EFFECT = { "": "color", ".x": "offsetX", ".y": "offsetY", ".blur": "radius", ".spread": "spread" } as const;
/** A shadow of the look as Figma's effect, on a frame with this much border (0165), with the variables its parts are bound to by their keys. */
const effectOf = (one: Shadow, rim: number, ink: (key: string) => Variable | undefined): Effect => {
  const shared = { color: { r: one.color.r / 255, g: one.color.g / 255, b: one.color.b / 255, a: one.color.a }, offset: { x: one.x, y: one.y }, radius: one.blur, spread: one.spread + (one.inset ? rim : 0), visible: true, blendMode: "NORMAL" as const };
  const effect: Effect = one.inset ? { type: "INNER_SHADOW", ...shared } : { type: "DROP_SHADOW", ...shared, showShadowBehindNode: false };
  // An inner shadow's spread here is the variable's and the border's together, which no variable is: it stays plain (0249).
  // Figma gives a shadow back with no spread when any part of it is bound (0250): the spread is put back each time.
  return Object.entries(EFFECT).reduce<Effect>((bound, [key, field]) => ((variable) => (variable && !(key === ".spread" && one.inset && rim) ? { ...figma.variables.setBoundVariableForEffect(bound, field, variable), spread: (bound as DropShadowEffect).spread } : bound))(ink(key)), effect);
};
// An inner shadow is drawn on what a frame shows of its own: with no fill there is none (0149). With no drop shadow beside it, it goes on the rectangle too, also where the frame clips.
/** The frames a write gave shadows: once every layer is there, `settle` asks again where theirs are drawn (0382). */
const casted = new Set<Frame>();
// A drop shadow that is not drawn behind its frame is left out under all the frame holds, so a layer that stands out of it hides the shadow there (0382).
const apartOn = (frame: Frame, shadows: readonly Effect[], bare = !(frame.fills as readonly Paint[]).some((paint) => paint.visible !== false), shown = shadows.filter(isShadow).filter((one) => one.visible)): boolean =>
  (!frame.clipsContent && shown.some((one) => one.spread || (one.type === "DROP_SHADOW" && (bare || outward(frame))))) || (bare && shown.length > 0 && shown.every((one) => one.type === "INNER_SHADOW"));
const outward = (frame: Frame): boolean =>
  frame.children.some((child) => isLayer(child) && child.layoutPositioning === "ABSOLUTE" && (child.x < -0.01 || child.y < -0.01 || child.x + child.width > frame.width + 0.01 || child.y + child.height > frame.height + 0.01));
/**
 * Gives a frame its shadows, in Figma's order. Figma draws a spread only on a frame that clips, or on a shape, and the drop shadow of a frame with no fill that shows
 * from the layers in it (0132). So on a frame that does not clip, such shadows all go on a rectangle of their own, under everything else in the frame (`apartOn`).
 */
function cast(frame: Frame, shadows: readonly Effect[], counted = rimOf(frame)): void {
  const apart = apartOn(frame, shadows), inner = (one: Effect) => one.type === "INNER_SHADOW";
  // Beside drop shadows, inner ones go on a rectangle of their own inside the border (0320); where it has none, one holds all.
  // The two stand in the order the shadows are listed in, so that they read back in it: the kind listed first lies under.
  const both = [shadows.filter((one) => inner(one) === inner(shadows[0]!)), shadows.filter((one) => inner(one) !== inner(shadows[0]!))];
  const groups = !apart ? [] : counted && shadows.some(inner) && !shadows.every(inner) ? both : [shadows];
  const have = shadesOf(frame);
  for (const extra of have.slice(groups.length)) extra.remove();
  frame.effects = [...(apart ? [] : shadows), ...frame.effects.filter((one) => !isShadow(one))];
  groups.forEach((group, i) => {
    const shade = have[i] ?? figma.createRectangle();
    if (!have[i]) {
      shade.name = "shadow";
      frame.insertChild(i, shade);
      if (laid(frame)) shade.layoutPositioning = "ABSOLUTE";
      shade.constraints = { horizontal: "STRETCH", vertical: "STRETCH" };
    }
    // The border the spreads were counted with comes off (0317): a write counts the one the frame had before it.
    const only = group.every(inner), rim = only ? counted : 0;
    [shade.effects, shade.visible] = [group.map((one) => (inner(one) && rim ? { ...one, spread: ((one as InnerShadowEffect).spread ?? 0) - rim } : one)), true];
    shade.setPluginData(SHADE, only ? "inside" : "shade");
  });
  fitShade(frame);
}
/**
 * Where a frame's shadows are drawn depends on whether it clips. Once that has changed they are moved, where they then stand wrong, and as
 * they are: one that is turned off, their variables and their numbers. A write that leaves the clipping as it is touches no effect.
 */
function recast(frame: Frame, all = shadowsOn(frame)): void {
  const shade = shadeOf(frame);
  if (shade?.visible !== false && apartOn(frame, all) !== (shade !== undefined)) cast(frame, all);
}
/** A frame's shadows, from it and from the rectangle that holds them. Taken before a frame stops clipping: Figma then drops their spread (0250). */
const shadowsOn = (frame: Frame): Effect[] => [...frame.effects, ...shaded(frame)].filter(isShadow);
/** Keeps what a frame's inner shadows say where a write has made its border this much wider (0165). */
function rebase(frame: Frame, by: number): void {
  const shades = shadesOf(frame), shade = shades.find((one) => !sunken(one));
  // Inside the border its shadows hold whatever the border: the rectangle only moves (0317).
  if (shades.length && !shade?.effects.some((one) => one.type === "INNER_SHADOW")) return fitShade(frame);
  const all = [...frame.effects, ...(shade?.effects ?? [])].filter(isShadow);
  if (by && shade?.visible !== false && all.some((one) => one.type === "INNER_SHADOW" && one.visible)) cast(frame, all.map((one) => (one.type === "INNER_SHADOW" ? { ...one, spread: (one.spread ?? 0) + by } : one)));
}
/** Fits the rectangle that holds a frame's shadows to the frame: its size, its corners, and its color at 1%, which is enough for Figma to cast a shadow from it. */
function fitShade(frame: Frame): void {
  for (const shade of shadesOf(frame)) fitOne(frame, shade);
}
function fitOne(frame: Frame, shade: RectangleNode): void {
  const rim = sunk(frame, shade);
  [shade.x, shade.y] = [rim, rim];
  sizeTo(shade, frame.width - 2 * rim, frame.height - 2 * rim);
  for (const corner of CORNERS) shade[corner] = Math.max(0, frame[corner] - rim);
  shade.fills = [{ type: "SOLID", color: split(frame.fills).base?.color ?? { r: 0, g: 0, b: 0 }, opacity: 0.01 }];
}
/** A layer's paints with what shows replaced. A paint a designer turned off stays, under or over what shows as it was: a write of a color changes nothing else. */
function kept(paints: Paints, shown: readonly Paint[]): Paint[] {
  const all = paints === figma.mixed ? [] : paints;
  const first = all.findIndex((paint) => paint.visible !== false);
  const cut = first < 0 ? all.length : first;
  const off = (list: readonly Paint[]) => list.filter((paint) => paint.visible === false);
  return [...off(all.slice(0, cut)), ...shown, ...off(all.slice(cut))];
}
/** A frame's fills that show, as the look has them: one solid color at the bottom, or none, and what lies over it. */
function split(paints: Paints): { base: SolidPaint | null; over: Paint[] } {
  const shown = paints === figma.mixed ? [] : paints.filter((paint) => paint.visible !== false);
  const base = shown[0]?.type === "SOLID" ? shown[0] : null;
  return { base, over: shown.slice(base ? 1 : 0) };
}
/** Half of the square root of two: how far the corners of a square are from its middle, for a side of one. */
const REACH = Math.SQRT1_2;
/**
 * A gradient as a Figma paint, for a frame of this size. CSS runs a line through the middle of the box at an angle, as long as the box is
 * across that angle, or to a corner, and Figma places a gradient in the frame's own unit square, so the paint of an angle depends on the size.
 * A gradient around the middle is an ellipse of the box's shape through its corners: the same paint at every size.
 */
function gradientPaint(one: Exclude<Background, { hash: string }>, width: number, height: number): GradientPaint {
  const [w, h] = [Math.max(width, 0.01), Math.max(height, 0.01)];
  const turn = "radial" in one ? 0 : ((typeof one.angle === "number" ? one.angle : cornerAngle(one.angle, w, h)) * Math.PI) / 180;
  const [dx, dy] = [Math.sin(turn), -Math.cos(turn)];
  const length = Math.abs(w * dx) + Math.abs(h * dy);
  const row = (x: number, y: number): [number, number, number] => [(w * x) / length, (h * y) / length, 0.5 - (w * x + h * y) / (2 * length)];
  // A browser fades to a color with no opacity without changing the hue. Figma would fade through that color's own hue, which is black.
  // So such a color takes the hue of its neighbor, and where its two neighbors differ, one of each at the same place.
  const stops = one.stops.flatMap((stop, i) => {
    const near = stop.color.a > 0 ? [stop] : [one.stops[i - 1], one.stops[i + 1]].flatMap((other) => (other && other.color.a > 0 ? [other] : []));
    const hues = (near.length ? near : [stop]).map((other) => ({ ...other.color, a: stop.color.a }));
    return hues.filter((hue, k) => k === 0 || JSON.stringify(hue) !== JSON.stringify(hues[0])).map((hue) => ({ at: stop.at, color: hue }));
  });
  return {
    ...("radial" in one
      ? { type: "GRADIENT_RADIAL", gradientTransform: [[REACH, 0, (1 - REACH) / 2], [0, REACH, (1 - REACH) / 2]] }
      : { type: "GRADIENT_LINEAR", gradientTransform: [row(dx, dy), row(-dy, dx)] }),
    gradientStops: stops.map((stop) => ({ position: stop.at / 100, color: { r: stop.color.r / 255, g: stop.color.g / 255, b: stop.color.b / 255, a: stop.color.a } })),
  };
}
/** How Figma fits a picture to a frame, to the look's words. */
const FITS = { FILL: "cover", FIT: "contain", TILE: "repeat" } as const;
/** A crop is the piece of the picture the frame shows, as parts of the picture. Said as CSS says it: how large the picture is for the box, and where it stands (0214). */
function cropped({ imageHash, imageTransform }: ImagePaint): Background | undefined {
  const [[a, b, x], [c, d, y]] = imageTransform ?? [[1, 0, 0], [0, 1, 0]];
  const held = [[a, x], [d, y]].every(([part, from]) => part! > 0 && from! > -0.0005 && from! + part! < 1.0005);
  const fit = held && Math.abs(b) + Math.abs(c) < 0.0005 ? pieceOf([100 / a, 100 / d], [(100 * x) / (1 - a), (100 * y) / (1 - d)]) : undefined;
  return fit && { hash: imageHash!, fit };
}
/** The same the other way. */
function cropOf(hash: string, fit: string): ImagePaint {
  const [w, h, x, y] = fit.match(/[\d.]+/g)!.map((one) => Number(one) / 100) as [number, number, number, number];
  return { type: "IMAGE", imageHash: hash, scaleMode: "CROP", imageTransform: [[1 / w, 0, x * (1 - 1 / w)], [0, 1 / h, y * (1 - 1 / h)]] };
}
/**
 * A Figma paint as a background of the look: a picture that covers the frame, fits in it or is tiled at its own size, a gradient along a line
 * that runs through the middle of the frame from edge to edge, or one around the middle that reaches the corners, as CSS has them.
 * `said` is what the tool wrote here, if it wrote a line to a corner: the line reads as that corner while it still runs there.
 */
function backgroundOf(paint: Paint, w: number, h: number, said?: Background): Background | undefined {
  if ((paint.blendMode ?? "NORMAL") !== "NORMAL" || (paint.opacity ?? 1) !== 1 && paint.type === "IMAGE") return undefined;
  // A picture that is turned or filtered does not show as its bytes. Its scale counts only where it is tiled: Figma uses the factor for
  // nothing else, and a paint that was a tile once may still carry it.
  const plain = paint.type === "IMAGE" && !paint.rotation && Object.values(paint.filters ?? {}).every((amount) => !amount);
  if (paint.type === "IMAGE") return plain && paint.imageHash && paint.scaleMode === "CROP" ? cropped(paint) : plain && paint.imageHash && paint.scaleMode !== "CROP" && (paint.scaleMode !== "TILE" || (paint.scalingFactor ?? 1) === 1) ? { hash: paint.imageHash, fit: FITS[paint.scaleMode] } : undefined;
  if (paint.type !== "GRADIENT_LINEAR" && paint.type !== "GRADIENT_RADIAL") return undefined;
  const [[a, b, tx], [c, d, ty]] = paint.gradientTransform;
  const off = (...values: number[]): boolean => values.some((value) => Math.abs(value) > 0.005);
  if (off(a / 2 + b / 2 + tx - 0.5)) return undefined;
  const all = paint.gradientStops.map((stop) => ({ color: rgba(stop.color, stop.color.a * (paint.opacity ?? 1)), at: stop.position * 100 }));
  // Two colors with no opacity at one place are one: the plugin writes them so, to fade as a browser does.
  const stops = all.filter((stop, i) => !(i > 0 && stop.color.a === 0 && all[i - 1]!.color.a === 0 && stop.at === all[i - 1]!.at));
  // Around the middle: the same reach along both of the frame's sides, however the paint is turned.
  if (paint.type === "GRADIENT_RADIAL") return off(Math.hypot(a, b) - REACH, Math.hypot(c, d) - REACH, a * c + b * d, c / 2 + d / 2 + ty - 0.5) ? undefined : { radial: true, stops };
  const [dx, dy] = [a / w, b / h];
  const angle = (Math.round((Math.atan2(dx, -dy) * 18000) / Math.PI) / 100 + 360) % 360;
  const across = Math.abs(w * Math.sin((angle * Math.PI) / 180)) + Math.abs(h * Math.cos((angle * Math.PI) / 180));
  if (Math.abs(1 / Math.hypot(dx, dy) - across) > 0.5) return undefined;
  const corner = said && "angle" in said && typeof said.angle === "string" && Math.abs(cornerAngle(said.angle, w, h) - angle) < 0.011 ? said.angle : angle;
  return { angle: corner, stops };
}
/** The backgrounds over a frame's solid fill, as the look has them. One the look has no word for is undefined. */
function backgroundsNow(frame: Frame): (Background | undefined)[] {
  const said = backgroundsOf(frame.getPluginData(GRADE) || "none") ?? [];
  return split(frame.fills).over.map((paint, i) => backgroundOf(paint, frame.width, frame.height, said[i]));
}
/**
 * The gradients the tool wrote in this run, and the ones that stood before it, each with the size its frame had then. One whose frame ends
 * with another size is fitted to it again. A frame that keeps its size is not touched.
 */
const graded = new Map<Frame, { text: string; size: string }>();
/**
 * The same for borders in bands of color: the ones this run drew, and the ones that stood as the tool draws them, each with its frame's size
 * and its sides' colors. The colors are the ones the write asked for, or the ones read while the paint still fitted its frame: read from a
 * paint that no longer fits, the thinner band would be taken for the side, which it need not be.
 */
const banded = new Map<Frame, { size: string; sides: Tint[] }>();
const sizeOf = (frame: Frame): string => `${frame.width} ${frame.height}`;
/** Every frame of a set, and the set's own where it is one component: that one is a frame itself, and findAll leaves the node out. */
const framesOf = (node: SetNode): Frame[] => [...(node.type === "COMPONENT" ? [node] : []), ...(node.findAll((layer) => isFrame(layer) && !within(layer)) as Frame[])];
/** Notes the gradients of every frame under a set before anything is written to it, as they stand at the size the frame has now. */
export function noteGradients(node: SetNode): void {
  graded.clear();
  banded.clear();
  for (const frame of framesOf(node)) {
    // A border counts as the tool's where it is drawn as the tool would draw it now. Any other gradient is somebody's own.
    const [sides, now] = [sidesNow(frame), frame.strokes.filter((paint) => paint.visible !== false)[0]];
    const any = sides?.find((tint) => tint);
    const all = sides && any ? sides.map((tint) => tint ?? any) : undefined;
    const own = now?.type === "GRADIENT_LINEAR" && all ? bands(frame, all) : undefined;
    const places = (paint: Paint | undefined) => (paint?.type === "GRADIENT_LINEAR" ? paint.gradientStops.map((stop) => stop.position.toFixed(3)).join() : "");
    if (own && all && places(own) === places(now)) banded.set(frame, { size: sizeOf(frame), sides: all });
    const lines = backgroundsNow(frame);
    if (lines.length && lines.every((line) => line)) graded.set(frame, { text: backgroundText(lines as Background[]), size: sizeOf(frame) });
  }
}
/**
 * Fits a frame's gradients to the size it has now. Only where a line runs is told in the frame's own size, so only that is written: every
 * paint keeps its colors, their variables and its opacity, and a fill that is hidden, or a picture, is not touched.
 */
function fit(frame: Frame, text: string): void {
  const [list, fills] = [backgroundsOf(text) ?? [], frame.fills as readonly Paint[]];
  const shown = fills.filter((paint) => paint.visible !== false);
  const over = shown.slice(shown[0]?.type === "SOLID" ? 1 : 0);
  frame.fills = fills.map((paint) => {
    const one = list[over.indexOf(paint)];
    return paint.type === "GRADIENT_LINEAR" && one && "angle" in one ? { ...paint, gradientTransform: gradientPaint(one, frame.width, frame.height).gradientTransform } : paint;
  });
}
/** Gives a frame its backgrounds, written as text in Figma's order, over its solid fill: gradients at the size the frame has now, and pictures by the hash of their bytes. */
function grade(frame: Frame, text: string): void {
  const [list, { base }] = [backgroundsOf(text), split(frame.fills)];
  // A picture has to be in the file: one that was there, or one made from the bytes that came with the operation.
  const lost = (list ?? []).find((one) => "hash" in one && !figma.getImageByHash(one.hash));
  if (lost && "hash" in lost) throw new Error(`the picture ${lost.hash} is not in this Figma file, and code does not have it to send`);
  const paint = (one: Background): Paint =>
    "hash" in one ? / at /.test(one.fit) ? cropOf(one.hash, one.fit) : { type: "IMAGE", imageHash: one.hash, scaleMode: back(FITS, one.fit as "cover")!, ...(one.fit === "repeat" ? { scalingFactor: 1 } : {}) } : gradientPaint(one, frame.width, frame.height);
  if (!list) return;
  frame.fills = kept(frame.fills, [...(base ? [base] : []), ...list.map(paint)]);
  frame.setPluginData(GRADE, list.some((one) => "angle" in one && typeof one.angle === "string") ? text : "");
}
/** The one solid paint that shows. Null when nothing shows, undefined when what shows is anything else. */
function onePaint(paints: Paints): SolidPaint | null | undefined {
  if (paints === figma.mixed) return undefined;
  const shown = paints.filter((paint) => paint.visible !== false);
  const first = shown[0];
  if (!first) return null;
  return shown.length === 1 && first.type === "SOLID" && !blended(first) ? first : undefined;
}
/** A paint in a blend mode other than normal does not show as its own color. */
const blended = (paint: Paint | null | undefined): boolean => (paint?.blendMode ?? "NORMAL") !== "NORMAL";
const BLENDED = "is in a blend mode other than normal, so it does not show as its own color";

/**
 * How a layer is sized along one axis. Figma answers "fixed" for a layer that is hidden, whatever it is set to, and a part that a true/false
 * property shows is hidden in its component. So for a hidden layer the answer is told from what stays set on it: whether it stretches or
 * grows in its frame, and how a text or a frame takes its own size. Turned on its side, a layer that fills covers the frame's height with
 * its own width, so the word says nothing of its own two sizes (0233; seen on a kit's slider): it has those it stands at.
 */
function sizing(node: Layer, wide: boolean): "FIXED" | "HUG" | "FILL" {
  const told = sizedAs(node, wide);
  return told === "FILL" && Math.abs((Math.abs(node.rotation || 0) % 180) - 90) < 0.01 ? "FIXED" : told;
}
function sizedAs(node: Layer, wide: boolean): "FIXED" | "HUG" | "FILL" {
  // A text out of the layout answers "fixed" while it takes its own size (0390): Kaizen's icon in its box.
  if (node.visible && !(node.type === "TEXT" && "layoutPositioning" in node && node.layoutPositioning === "ABSOLUTE")) return wide ? node.layoutSizingHorizontal : node.layoutSizingVertical;
  const along = node.parent !== null && "layoutMode" in node.parent && node.parent.layoutMode === (wide ? "HORIZONTAL" : "VERTICAL");
  if (inside(node) && (along ? node.layoutGrow === 1 : node.layoutAlign === "STRETCH")) return "FILL";
  if (node.type === "TEXT") return (wide ? node.textAutoResize === "WIDTH_AND_HEIGHT" : node.textAutoResize !== "NONE" && node.textAutoResize !== "TRUNCATE") ? "HUG" : "FIXED";
  const own = node.layoutMode === "NONE" ? "FIXED" : node.layoutMode === (wide ? "HORIZONTAL" : "VERTICAL") ? node.primaryAxisSizingMode : node.counterAxisSizingMode;
  return own === "AUTO" ? "HUG" : "FIXED";
}
/**
 * A rectangle as a frame with no auto layout and nothing in it (0079): it has a frame's size, paint, border, corners and shadows. One with
 * a blend mode is not read: without the blend, which the look does not carry, it would lie over what is under it.
 */
const BOX: Record<string, unknown> = { type: "FRAME", layoutMode: "NONE", clipsContent: false, children: [] };
const boxed = (node: SceneNode): Frame | undefined =>
  node.type !== "RECTANGLE" || (node.blendMode !== "PASS_THROUGH" && node.blendMode !== "NORMAL")
    ? undefined
    : (new Proxy(node, { get: (to, key) => (key in BOX ? BOX[key as string] : ((value: unknown) => (typeof value === "function" ? value.bind(to) : value))(Reflect.get(to, key))) }) as unknown as Frame);
/** One layer with everything under it. A value that is not one plain value is left out and named in `cant`. */
/** The markup of each drawing a designer made, by its layer: Figma's own SVG of it, with its one color as the text color (0082). */
const drawings = new Map<string, string>();
/** A paint under half a percent shows as nothing: a kit gives each icon such a fill, for the pointer to hit. */
const shows = (paints: Paints): boolean => ((one) => one !== null && !(one && (one.opacity ?? 1) < 0.005))(onePaint(paints));
/**
 * What a layer a designer drew is painted with, where that is one color (0082): the fill and the line of everything in it that shows, each the
 * same plain paint. Nothing where it is no such drawing: it holds a text, a blend mode, a gradient, a picture or a second color, or nothing shows.
 */
function inksOf(node: SceneNode): Paints[] | undefined {
  const all = [node, ...("findAll" in node ? node.findAll((one) => one.visible) : [])];
  if (!("constraints" in node) || all.some((one) => one.type === "TEXT" || ("blendMode" in one && one.blendMode !== "PASS_THROUGH" && one.blendMode !== "NORMAL"))) return undefined;
  const inks = all.flatMap((one) => ("fills" in one && "strokes" in one ? [one.fills as Paints, one.strokes] : [])).filter(shows);
  const said = (paints: Paints) => ((one) => (one ? JSON.stringify([one.color, one.opacity ?? 1]) : "another"))(onePaint(paints));
  return inks.length && inks.every((one) => onePaint(one) && said(one) === said(inks[0]!)) ? inks : undefined;
}
/** The key a component's one drawing is held under, beside its own id: the component is the frame it is in. */
const WHOLE = "drawing";
/** A component that is an icon (0195): a frame of one size with no auto layout, nothing of its own that shows, and nothing in it but shapes of one color. A single rectangle is a box. */
const iconic = (node: SceneNode): boolean =>
  node.type === "COMPONENT" && node.layoutMode === "NONE" && !shows(node.fills) && !shows(node.strokes) && node.effects.length === 0 && node.children.some((one) => !boxed(one))
  && node.children.every((one) => !isFrame(one) && one.type !== "TEXT" && one.type !== "INSTANCE" && one.getPluginData(PART) === "") && inksOf(node) !== undefined;
/** The component each instance comes from, by the instance's id: Figma hands it over only when it is waited for (0167). */
const mains = new Map<string, ComponentNode>();
/** The set, or the component in none, of each component an instance swap stands at, by that component's id (0201). */
const swapped = new Map<string, string>();
/** Asks Figma for the markup of every drawing a designer made under a set, and the component of every instance, before the set is read: only frames are gone into, as in a read. */
export async function sketch(set: SceneNode): Promise<void> {
  const [found, instances] = [[] as [key: string, node: SceneNode][], [] as InstanceNode[]];
  drawings.clear();
  mains.clear();
  const walk = (node: SceneNode): void => {
    if (isIcon(node)) return;
    if (node.type === "INSTANCE") instances.push(node);
    if (iconic(node)) found.push([node.id + WHOLE, node]);
    else if (isFrame(node) || node.type === "COMPONENT_SET") node.children.forEach(walk);
    else if (node.type !== "TEXT" && !boxed(node) && inksOf(node)) found.push([node.id, node]);
  };
  walk(set);
  await Promise.all(instances.map(async (node) => ((main) => void (main && mains.set(node.id, main)))(await node.getMainComponentAsync().catch(() => null))));
  for (const id of new Set(instances.flatMap((node) => Object.values(node.componentProperties).flatMap(({ type, value }) => (type === "INSTANCE_SWAP" ? [String(value)] : []))))) {
    const held = await figma.getNodeByIdAsync(id).catch(() => null);
    if (held) swapped.set(id, held.parent?.type === "COMPONENT_SET" ? held.parent.id : held.id);
  }
  await Promise.all(found.map(async ([key, node]) => {
    const { color: { r, g, b }, opacity = 1 } = onePaint(inksOf(node)![0]!)!;
    const hex = [r, g, b].map((part) => Math.round(part * 255).toString(16).padStart(2, "0")).join("");
    // Figma writes white and black by their names. It gives no markup for a layer that is hidden: that one stays a layer the tool does not read.
    const named = hex === "ffffff" ? "|white" : hex === "000000" ? "|black" : "";
    const markup = await node.exportAsync({ format: "SVG_STRING" }).catch(() => undefined);
    // Only a paint at the drawing's own opacity is its color: the same color at another opacity stays as it is written.
    const own = (all: string, attr: string, said?: string) => (Math.abs(Number(said ?? 1) - opacity) < 0.006 ? `${attr}="currentColor"` : all);
    // What the frame of an icon has for the pointer to hit, Figma writes as a rectangle at one percent: no drawing of a person's has it.
    const drawn = key === node.id ? markup : markup?.replace(/<rect [^>]*fill-opacity="0\.0[01]\d*"[^>]*\/>\n?/g, "");
    if (drawn !== undefined) drawings.set(key, drawn.replace(new RegExp(`(fill|stroke)="(?:#${hex}${named})"(?: \\1-opacity="([^"]*)")?`, "gi"), own));
  }));
}
/** What an instance is (0167): the set it comes from, the properties it stands at, and the sides along which it is as large as its component. */
function instanceOf(node: InstanceNode, main: ComponentNode): InstanceOf {
  const properties = Object.entries(node.componentProperties).flatMap(([key, { type, value }]): [string, string | boolean][] => (type === "VARIANT" ? [[key, value]] : type === "BOOLEAN" || type === "TEXT" ? [[labelOf(key), value]] : []));
  const own = SIZES.filter((key) => ((wide) => sizing(node, wide) === (wide ? main.layoutSizingHorizontal : main.layoutSizingVertical) && (sizing(node, wide) === "HUG" || Math.abs(node[key] - main[key]) < 0.01))(key === "width"));
  const swaps = Object.entries(node.componentProperties).flatMap(([key, { type, value }]): [string, string][] => ((id) => (type === "INSTANCE_SWAP" && id !== undefined ? [[labelOf(key), id]] : []))(swapped.get(String(value))));
  return { of: main.parent?.type === "COMPONENT_SET" ? main.parent.id : main.id, properties: Object.fromEntries(properties), ...(swaps.length ? { swaps: Object.fromEntries(swaps) } : {}), ...(own.length ? { own } : {}) };
}
type Shape = SceneNode & GeometryMixin;
/**
 * The shapes of an instance that take the text color, each with its component's own and which paints of it do (0169). `icon`: the frame of the
 * drawing it is in, where the tool made that. A component in this one's component has its drawings to itself.
 */
function inkIn(node: InstanceNode, main: ComponentNode): { mine: Shape; its: Shape; paints: ("fills" | "strokes")[]; icon?: [mine: SceneNode, its: SceneNode] }[] {
  const walk = (mine: SceneNode, its: SceneNode, icon?: [SceneNode, SceneNode]): ReturnType<typeof inkIn> => {
    if (its.type === "INSTANCE" || its.type === "TEXT") return [];
    const [mark, made] = [its.getPluginData(ICON), isIcon(its) ? ([mine, its] as [SceneNode, SceneNode]) : icon];
    const drawn = !made && !isFrame(its) && !boxed(its) && "fills" in its && "strokes" in its;
    const paints = (["fills", "strokes"] as const).filter((key) => (made ? mark !== "icon" && mark.includes(key[0]!) : drawn && ((paint) => paint !== null)(onePaint((its as Shape)[key] as Paints))));
    return [...(paints.length ? [{ mine: mine as Shape, its: its as Shape, paints, ...(made ? { icon: made } : {}) }] : []), ...("children" in its && "children" in mine ? its.children.flatMap((child, at) => (mine.children[at] ? walk(mine.children[at], child, made) : [])) : [])];
  };
  return main.children.flatMap((child, at) => (node.children[at] ? walk(node.children[at], child) : []));
}
/**
 * What a designer changed inside an instance that no property of it says (0209), in words: each layer is held against the same one of its
 * component. The color around its drawings is told apart (0169), and a place whose component was changed for another is not gone into.
 */
function changedIn(node: InstanceNode, main: ComponentNode): string[] {
  const inked = new Set<SceneNode>(inkIn(node, main).map(({ mine }) => mine));
  const other = (a: unknown, b: unknown) => a !== figma.mixed && b !== figma.mixed && JSON.stringify(a) !== JSON.stringify(b);
  // A paint that does not show is none, however it does not show.
  const seen = (paints: Paints) => (paints === figma.mixed ? paints : paints.filter((one) => one.visible !== false && (one.opacity ?? 1) >= 0.005));
  const walk = (mine: SceneNode, its: SceneNode): string[] => {
    const [links, name, top] = [its.componentPropertyReferences ?? {}, `"${mine.name}"`, mine === node];
    if (!top && (mine.type !== its.type || links.mainComponent)) return [];
    if (!top && !links.visible && mine.visible !== its.visible) return [`${name} is ${mine.visible ? "shown" : "hidden"}`];
    if (!mine.visible) return [];
    const said = (there: boolean, word: string) => (there ? [top ? `it has another ${word}` : `${name} has another ${word}`] : []);
    const found = [
      ...("fills" in mine && "fills" in its && !inked.has(mine) ? said(other(seen(mine.fills as Paints), seen(its.fills as Paints)), "fill") : []),
      ...("strokes" in mine && "strokes" in its && !inked.has(mine) ? said(other(seen(mine.strokes), seen(its.strokes)), "border") : []),
      ...("effects" in mine && "effects" in its ? said(other(mine.effects, its.effects), "effect") : []),
      ...(mine.type === "TEXT" && its.type === "TEXT" && !links.characters ? said(mine.characters !== its.characters, "text") : []),
    ];
    if (mine.type === "INSTANCE" && its.type === "INSTANCE") {
      const [now, was] = [mine.componentProperties, its.componentProperties];
      const moved = Object.keys(was).filter((key) => now[key] && was[key]!.type !== "INSTANCE_SWAP" && now[key]!.value !== was[key]!.value);
      if (Object.keys(was).some((key) => !now[key])) return found;
      // What follows from its other options is no change of its own.
      if (moved.length) return [...found, `${name} at ${moved.map((key) => `${labelOf(key)}=${now[key]!.value}`).join(", ")}`];
    }
    const [under, its_] = ["children" in mine ? mine.children : [], "children" in its ? its.children : []];
    return under.length === its_.length ? [...found, ...under.flatMap((child, at) => walk(child, its_[at]!))] : found;
  };
  return walk(node, main);
}
/** The one drawing of a component that is an icon, as a layer that fills it (0195). */
function iconOf(seen: SceneNode, svg: string): RawLayer {
  const ink = onePaint(inksOf(seen)![0]!)!;
  const id = whole(ink, seen);
  return {
    name: WHOLE, type: "icon", svg, shape: true, extra: [], children: [], cant: {}, bound: id ? { color: id } : {}, laidOut: [(seen as ComponentNode).width, (seen as ComponentNode).height],
    values: { color: rgba(ink.color, ink.opacity ?? 1), width: "fill", height: "fill", opacity: 1, turn: 0, display: "shown", ...Object.fromEntries(INSETS.map((side) => [side, "auto"])) },
  };
}
export function readLayer(seen: SceneNode): RawLayer {
  const [node, svg, main] = [(boxed(seen) ?? seen) as Frame | TextNode, drawings.get(seen.id), mains.get(seen.id)];
  const layer: RawLayer = { name: node.name, type: isIcon(node) || svg !== undefined ? "icon" : isFrame(node) ? "frame" : seen.type === "TEXT" ? "text" : "other", values: {}, cant: {}, bound: {}, extra: [], children: [], ...(node === seen && svg === undefined ? {} : { shape: true as const }), ...(svg === undefined ? {} : { svg }), ...(seen.getPluginData(DRAWN) ? { drawn: seen.getPluginData(DRAWN) } : {}) };
  if (node.getPluginData(PART)) layer.part = node.getPluginData(PART);
  if (seen.type === "INSTANCE" && main) layer.instance = instanceOf(seen, main);
  if (!isFrame(node) && seen.type !== "TEXT" && svg === undefined && !layer.instance) return layer;
  layer.laidOut = [node.width, node.height];
  const { values, cant, bound } = layer;
  const variables = node.boundVariables ?? {};
  const links = node.componentPropertyReferences ?? {};
  const tie = (key: string, id: string | undefined) => {
    if (id) bound[key] = id;
  };
  const plain = (key: string, value: number | PluginAPI["mixed"], why: string) => {
    if (value === figma.mixed) cant[key] = why;
    else values[key] = value;
  };
  const paint = (key: string, paints: Paints, what: string) => {
    const one = onePaint(paints);
    if (one === undefined) cant[key] = paints !== figma.mixed && paints.filter((each) => each.visible !== false).some(blended) ? `its ${what} ${BLENDED}` : `it has more than one ${what}, or a ${what} that is not one solid color`;
    else values[key] = one && rgba(one.color, one.opacity ?? 1);
    tie(key, whole(one, node));
  };
  values.opacity = node.opacity;
  values.turn = -node.rotation || 0;
  tie("opacity", variables.opacity?.id);
  // A layer a designer or the tool hid is not displayed (0047). One that a true/false property shows is hidden by that property: it is displayed.
  values.display = node.visible || node.componentPropertyReferences?.visible ? "shown" : "none";
  const auto = laid(node);
  // Out of the layout: taken out of an auto layout, or in a frame that has none, where a layer stands as its constraints hold it (0081).
  const out = lifted(node) || (node.type !== "COMPONENT" && node.parent !== null && isFrame(node.parent) && !laid(node.parent));
  // A frame that hugs nothing the tool reads (an instance, a vector, or nothing at all) is as large as it stands (0080), as an empty box is in code.
  // What is out of an instance's layout is no more in it than what is out of a frame's (0210).
  const aside = (one: SceneNode) => lifted(one) || (seen.type === "INSTANCE" && laid(seen) && "layoutPositioning" in one && one.layoutPositioning === "ABSOLUTE");
  const hollow = "children" in node && !node.children.some((one) => !aside(one) && (isFrame(one) || one.type === "TEXT" || boxed(one) || drawings.has(one.id)));
  // A size is "hug", "fill" or pixels. A layer that is out of the layout fills where its constraints hold it on both sides.
  // A layer at the smallest size Figma takes is one the tool drew for a size of 0, and reads as that.
  // A drawing a designer made is as large as it stands (0082), also where it fills or hugs: that is how code's reader gives one.
  const hold = out ? holdOf(node) : undefined;
  const word = (mode: string, length: number, held?: ConstraintType) => (svg !== undefined ? length : out && held === "STRETCH" ? "fill" : mode === "HUG" && !hollow ? "hug" : mode === "FILL" ? "fill" : length <= 0.01 ? 0 : length);
  [values.width, values.height] = [word(sizing(node, true), node.width, hold?.across), word(sizing(node, false), node.height, hold?.down)];
  // Where nothing is in it but instances, core knows whether they are parts, and then it hugs them.
  if (hollow && (seen.type === "INSTANCE" || (isFrame(node) && node.children.some((one) => mains.has(one.id) && !lifted(one))))) layer.hugs = SIZES.filter((key) => sizing(node, key === "width") === "HUG");
  // In the layout a layer has no place of its own, and neither has a variant's own frame.
  const stands = out ? placeOf(node) : undefined;
  const noted: Record<string, [id: string, value: number]> = out && node.getPluginData(PLACE) ? JSON.parse(node.getPluginData(PLACE)) : {};
  for (const side of INSETS) {
    const value = stands ? stands[side] : "auto";
    values[side] = value;
    // Figma cannot bind a position. The variable was noted, and counts while the layer stands at what the variable is worth.
    if (typeof value === "number" && noted[side] && holds(noted[side][0], node, value)) tie(side, noted[side][0]);
  }
  for (const key of SIZES) tie(key, variables[key]?.id);
  if (layer.instance) {
    // What an instance looks like is its own component's. Which one it is, where it stands, and the color around it are all that is this one's.
    if (links.visible) layer.visibleProperty = labelOf(links.visible);
    if (links.mainComponent) layer.swapProperty = labelOf(links.mainComponent);
    const inks = inkIn(seen as InstanceNode, main!).flatMap(({ mine, its, paints }) => paints.map((key) => [mine[key] as Paints, its[key] as Paints] as const));
    const said = (paints: Paints) => JSON.stringify(onePaint(paints) ?? "another");
    // Held to both sides of its frame, it has that size from there, whatever its component's own is (0205).
    if (layer.instance.own && out) layer.instance.own = layer.instance.own.filter((key) => key === "color" || values[key] !== "fill");
    if (inks.every(([mine, its]) => said(mine) === said(its))) layer.instance.own = [...(layer.instance.own ?? []), "color"];
    // One that shows one color is a drawing too (0082), for a set whose contract names no component for it: core takes it as what its part is.
    if (svg !== undefined) layer.instance.fills = SIZES.filter((key) => sizing(node, key === "width") === "FILL");
    else if (Math.abs(node.rotation) > 0.01) layer.extra.push("a rotation");
    if (svg === undefined) {
      if (inks.some(([mine]) => said(mine) !== said(inks[0]![0]))) cant.color = "the drawings in it do not all show one color";
      else if (inks.length && !layer.instance.own?.includes("color")) paint("color", inks[0]![0], "color");
      const changes = [...new Set(changedIn(seen as InstanceNode, main!))];
      if (changes.length) layer.extra.push(`a change inside it that no property of it says (${changes.slice(0, 3).join("; ")}${changes.length > 3 ? `; and ${changes.length - 3} more` : ""})`);
      return layer;
    }
  }
  if (isIcon(node) || svg !== undefined) {
    // A drawing has one color: every shape that takes the text color has to show the same one, in its fill and in its line.
    const marks = (shape: SceneNode & GeometryMixin): Paints[] => [...(shape.getPluginData(ICON).includes("f") ? [shape.fills as Paints] : []), ...(shape.getPluginData(ICON).includes("s") ? [shape.strokes] : [])];
    const inks = svg !== undefined ? (inksOf(seen) ?? []) : inked(node as FrameNode).filter((shape) => shape.visible).flatMap(marks);
    // "Nothing shows" and "something the tool cannot name" are two answers, so a shape with no paint beside one with a gradient is two colors.
    const said = (paints: Paints) => (onePaint(paints) === null ? "none" : JSON.stringify(onePaint(paints) ?? "another"));
    if (!inks.length) cant.color = "nothing in it takes the text color";
    else if (inks.some((one) => said(one) !== said(inks[0]!))) cant.color = "its shapes that take the text color do not all show one color";
    // The mark the drawing was made with is no color: none was written to it (0303).
    else if (((one) => !!one && [rgba(one.color, 1).r, rgba(one.color, 1).g, rgba(one.color, 1).b].join() === "1,2,3")(onePaint(inks[0]!))) cant.color = UNWRITTEN;
    else paint("color", inks[0]!, "color");
  } else if (isFrame(node)) {
    // Figma takes a least or a largest size only on a frame with auto layout or in one (seen on 2026-12-13): elsewhere it has none to compare.
    for (const key of LIMITS) {
      if (!auto && !laid(node.parent)) cant[key] = "it has no auto layout and is in none";
      else values[key] = node[key] ?? (key.startsWith("min") ? 0 : "none");
      tie(key, variables[key]?.id);
    }
    const grid = auto && node.layoutMode === "GRID" ? columnsOf(node) : undefined;
    if (grid && "columns" in grid) {
      Object.assign(values, { direction: "row", justify: "flex-start", align: "flex-start", wrap: "nowrap", columns: grid.columns, gap: node.gridColumnGap, lineGap: node.gridRowGap });
      for (const key of PADDINGS) values[key] = node[key];
      tie("lineGap", variables.gridRowGap?.id);
    } else if (auto && !grid) {
      values.columns = "none";
      values.direction = node.layoutMode === "HORIZONTAL" ? "row" : "column";
      values.justify = ALONG[node.primaryAxisAlignItems];
      values.align = ACROSS[node.counterAxisAlignItems];
      for (const key of PADDINGS) values[key] = node[key];
      if (node.primaryAxisAlignItems.startsWith("SPACE")) cant.gap = "its gap is automatic";
      else values.gap = node.itemSpacing;
      // A row that wraps, and the room between its lines (0176): with none of its own, Figma takes the one between its items.
      const wraps = node.layoutWrap === "WRAP" && node.layoutMode === "HORIZONTAL";
      values.wrap = wraps ? "wrap" : "nowrap";
      if (wraps && node.counterAxisAlignContent === "SPACE_BETWEEN") cant.lineGap = "the room between its lines is automatic";
      else values.lineGap = wraps ? (node.counterAxisSpacing ?? node.itemSpacing) : 0;
      if (wraps) tie("lineGap", variables.counterAxisSpacing?.id);
    } else {
      for (const key of ["direction", "justify", "align", "gap", "wrap", "lineGap", "columns", ...PADDINGS]) cant[key] = grid && "why" in grid ? grid.why : "it has no auto layout";
    }
    // A frame's fill is one solid color, or none, and over it gradients that run along a line.
    const { base, over } = split(node.fills);
    const lines = backgroundsNow(node);
    if (blended(base)) cant.fill = cant.gradient = `its fill ${BLENDED}`;
    else if (node.fills === figma.mixed || over.some((one) => one.type === "SOLID")) cant.fill = cant.gradient = "it has more than one fill, or a fill that is not one solid color";
    else {
      values.fill = base && rgba(base.color, base.opacity ?? 1);
      tie("fill", whole(base, node));
      if (lines.every((line) => line)) values.gradient = backgroundText(lines as Background[]);
      else cant.gradient = `it has ${over.some((one) => one.type === "IMAGE" && (one.rotation || Object.values(one.filters ?? {}).some((amount) => amount))) ? "a picture that is turned or filtered, or " : ""}a fill that is not a solid color, a picture that covers it, fits in it, is cropped or is tiled, a gradient that runs through its middle from edge to edge, or one around its middle that reaches its corners`;
    }
    // A border is one color, or where the tool drew sides in colors of their own, the color most sides have and each other side's.
    const sides = sidesNow(node);
    const main = mostOf((sides ?? []).flatMap((tint) => (tint ? [tintKey(tint)] : [])));
    const put = (key: string, tint: Tint | undefined) => {
      values[key] = tint ? rgba(tint.color, tint.color.a) : null;
      tie(key, tint?.id);
    };
    if (!sides) for (const key of ["stroke", ...STROKES]) cant[key] = "it has more than one border, or a border that is not one solid color or bands of color straight down or across";
    else put("stroke", sides.find((tint) => tint && tintKey(tint) === main));
    for (const [side, key] of sides ? STROKES.entries() : []) {
      if (!sides![side] || tintKey(sides![side]!) === main) values[key] = "auto";
      else put(key, sides![side]);
    }
    // Dashes of a length of their own are dashes (0207). Code cannot say how long.
    values.strokeStyle = dashesNow(node) ?? (node.dashPattern[0]! > Math.max(...edges(node)) ? "dashed" : "dotted");
    const shadows = shadowsNow(node);
    if (shadows === undefined) cant.shadow = "it has an effect that is not a plain shadow";
    else (values.shadow = shadows.text), shadows.bound.forEach((ids, n) => Object.entries(ids).forEach(([key, id]) => tie(`shadow.${n}${key}`, id)));
    const masked = maskOf(node) !== undefined;
    values.clip = node.clipsContent || masked ? "hidden" : "visible";
    if (node.clipsContent || masked) layer.clipsBy = !masked ? (worn(node) ? "mask" : "content") : node.clipsContent ? "both" : "mask";
    tie("gap", (grid ? variables.gridColumnGap : variables.itemSpacing)?.id);
    const own = worn(node);
    for (const key of [...SIDES, ...CORNERS]) values[key] = node[key];
    if (own) for (const key of SIDES) values[key] = 0;
    for (const key of [...PADDINGS, ...(own ? [] : SIDES), ...CORNERS]) tie(key, variables[key]?.id);
    const made = ringOf(node);
    const ring = made?.visible ? made : undefined;
    [values.outlineWidth, values.outlineOffset] = ring ? [ring.strokeWeight as number, -ring.x - (ring.strokeWeight as number)] : [0, 0];
    paint("outlineColor", ring ? ring.strokes : [], "outline");
    values.outlineStyle = (ring && ["dashed", "dotted"].find((word) => dashesOf(word, ring.strokeWeight as number).join() === ring.dashPattern.join())) ?? "solid";
    tie("outlineWidth", ring?.boundVariables?.strokeTopWeight?.id);
    if (own) {
      [values.outlineWidth, values.outlineOffset] = [node.strokeWeight as number, 0];
      paint("outlineColor", node.strokes, "border");
      tie("outlineWidth", variables.strokeTopWeight?.id);
    }
    tie("outlineOffset", ring && holds(ring.getPluginData(RING), ring, values.outlineOffset as number) ? ring.getPluginData(RING) : undefined);
    if (roomless(node)) layer.roomless = true;
    const icon = drawings.get(seen.id + WHOLE);
    if (icon !== undefined) layer.children = [iconOf(seen, icon)];
    else layer.children = node.children.filter((child) => child !== made && !shadesOf(node).includes(child as RectangleNode) && child !== clipOf(node)).flatMap((child) => (slotted(child) ? slotIn(child) : [readLayer(child)]));
  } else {
    paint("color", node.fills, "fill");
    if (node.fontName === figma.mixed) cant.fontFamily = "it has more than one font";
    else values.fontFamily = node.fontName.family;
    plain("fontWeight", (node.fontName !== figma.mixed && (node.fontName as { variationSettings?: Record<string, number> }).variationSettings?.[AXIS]) || node.fontWeight, "it has more than one font weight");
    // An italic is one of the styles a font comes in.
    if (node.fontName !== figma.mixed) values.fontSlant = /Italic$/.test(node.fontName.style) ? "italic" : "normal";
    else cant.fontSlant = "it has more than one font";
    plain("fontSize", node.fontSize, "it has more than one font size");
    const height = node.lineHeight;
    if (height === figma.mixed) cant.lineHeight = "it has more than one line height";
    else if (height.unit === "PERCENT") cant.lineHeight = "its line height is a percentage";
    else values.lineHeight = height.unit === "AUTO" ? "normal" : height.value;
    // Figma's own unit for letter spacing is percent of the font size.
    const spacing = node.letterSpacing;
    const size = node.fontSize;
    if (spacing === figma.mixed) cant.letterSpacing = "it has more than one letter spacing";
    else if (spacing.unit === "PIXELS") values.letterSpacing = spacing.value;
    else if (size === figma.mixed) cant.letterSpacing = "its letter spacing is a percentage of more than one font size";
    else values.letterSpacing = (spacing.value * size) / 100;
    const say = (key: string, words: Record<string, string>, word: string | PluginAPI["mixed"], what: string) => {
      if (typeof word === "string" && words[word]) values[key] = words[word];
      else cant[key] = word === figma.mixed ? `it has more than one ${what}` : `its ${what} is one the look has no word for`;
    };
    say("textCase", CASE, node.textCase, "case");
    say("textDecoration", LINE, node.textDecoration, "decoration");
    say("textAlign", ALIGNED, node.textAlignHorizontal, "alignment");
    say("leadingTrim", TRIM, node.leadingTrim, "vertical trim");
    // A text is cut off with an ellipsis after a number of lines, or not at all.
    // One that is as wide as its words, with no largest width, has one line whatever is set (0215).
    const uncut = node.textTruncation === "ENDING" && values.width === "hug" && !node.maxWidth;
    if (uncut && node.maxLines) layer.uncut = node.maxLines;
    if (uncut || node.textTruncation !== "ENDING") values.maxLines = "none";
    else if (node.maxLines === null) cant.maxLines = "it is cut off at its height, not after a number of lines";
    else values.maxLines = node.maxLines;
    layer.characters = node.characters;
    // On a text these are lists, one entry per stretch of text.
    for (const field of TEXT_FIELDS) tie(field, variables[field]?.length === 1 ? variables[field][0]?.id : undefined);
  }
  if (links.characters) layer.textProperty = labelOf(links.characters);
  if (links.visible) layer.visibleProperty = labelOf(links.visible);
  // What the look does not carry, each in plain words.
  const notes: [boolean, string][] = [
    [node.type === "TEXT" && node.effects.some((effect) => effect.visible), "an effect (a shadow or a blur)"],
    [node.strokes.some((stroke) => stroke.visible !== false) && node.strokeAlign !== "INSIDE" && !(isFrame(node) && worn(node)), node.strokeAlign === "OUTSIDE" ? "a border outside its frame, which makes the box larger in code," : "a border on the middle of its frame's edge"],
    [Math.abs(node.rotation) > 0.01 && node.type === "TEXT", "a rotation"],
    [!out && node.type !== "TEXT" && node.type !== "COMPONENT" && Math.abs(node.rotation % 90) > 0.01, "a turn in an auto layout, which makes room for it as it is turned, and a browser as it is before the turn,"],
    [(isFrame(node) || isIcon(node)) && dashesNow(node) === undefined, `the length of its border's dashes (${node.dashPattern.join(", ")})`],
    [node.blendMode !== "PASS_THROUGH" && node.blendMode !== "NORMAL", "a blend mode"],
    [isFrame(node) && node.layoutMode === "VERTICAL" && node.layoutWrap === "WRAP", "a column that wraps"],
  ];
  layer.extra = notes.filter(([there]) => there).map(([, words]) => words);
  return layer;
}

const isAlias = (value: VariableValue | undefined): value is VariableAlias => typeof value === "object" && "type" in value && value.type === "VARIABLE_ALIAS";
/** What a variable is worth in a mode, through every variable it takes its value from: in each one's mode of the same name, else in its first. */
async function worthIn(variable: Variable, mode: { name: string; modeId: string }): Promise<VariableWorth | undefined> {
  let value: VariableValue | undefined = variable.valuesByMode[mode.modeId];
  for (let hops = 0; isAlias(value) && hops < 8; hops++) {
    const from: Variable | null = await figma.variables.getVariableByIdAsync(value.id);
    const collection = from && (await figma.variables.getVariableCollectionByIdAsync(from.variableCollectionId));
    if (!from || !collection) return undefined;
    value = from.valuesByMode[collection.modes.find((one) => one.name === mode.name)?.modeId ?? collection.defaultModeId];
  }
  if (value === undefined || isAlias(value)) return undefined;
  if (typeof value !== "object") return value;
  return "r" in value ? { r: value.r, g: value.g, b: value.b, a: "a" in value ? value.a : 1 } : undefined;
}

/** Gives variables new values (0161), each by itself. A mode a collection lacks is added to it. Says what Figma refused, by the write's place in the list. */
export async function writeTokens(writes: VariableWrite[]): Promise<{ at: number; why: string }[]> {
  const refused: { at: number; why: string }[] = [];
  for (const [at, { id, mode, value }] of writes.entries()) {
    try {
      const variable = await figma.variables.getVariableByIdAsync(id);
      const collection = variable && (await figma.variables.getVariableCollectionByIdAsync(variable.variableCollectionId));
      if (!variable || !collection) throw new Error(`variable ${id} is not in this file`);
      const there = mode === undefined ? collection.defaultModeId : (collection.modes.find((one) => one.name === mode)?.modeId ?? collection.addMode(mode));
      variable.setValueForMode(there, typeof value === "object" ? held(value) : value);
    } catch (error) {
      refused.push({ at, why: (error as Error).message });
    }
  }
  // A layer that fills a frame that hugs keeps the size it had when a length it stands in changes (0396): each set the tool wrote to that has
  // a layer bound to a changed variable is left as a fresh draw would leave it. CDS's banner kept its old height when its padding's token grew.
  const changed = new Set(writes.filter((_, at) => !refused.some((one) => one.at === at)).map(({ id }) => id));
  const bound = (layer: SceneNode) => Object.values(("boundVariables" in layer && layer.boundVariables) || {}).flat().some((one) => changed.has((one as VariableAlias).id));
  for (const page of changed.size ? figma.root.children : []) {
    await page.loadAsync();
    for (const set of page.findAllWithCriteria({ types: ["COMPONENT_SET"] })) if ((set.getPluginData(MARK) || set.getPluginData(NAMES)) && set.findAll(bound).length) settle(set);
  }
  return refused;
}
const held = (value: Rgba): RGBA => ({ r: value.r / 255, g: value.g / 255, b: value.b / 255, a: value.a });

/** The file's own variables, and the styles it can use of the families asked for and the families the layers use. */
export async function fileInfo(families: string[], seen: RawLayer[]): Promise<FigmaFile> {
  const collections = new Map((await figma.variables.getLocalVariableCollectionsAsync()).map((one) => [one.id, one]));
  const variables: FigmaVariable[] = [];
  for (const variable of await figma.variables.getLocalVariablesAsync()) {
    const [syntax, collection] = [variable.codeSyntax.WEB, collections.get(variable.variableCollectionId)];
    const modes: NonNullable<FigmaVariable["modes"]> = [];
    for (const mode of collection?.modes ?? []) {
      const [value, first] = [await worthIn(variable, mode), variable.valuesByMode[mode.modeId]];
      if (value !== undefined) modes.push({ name: mode.name, value, ...(isAlias(first) ? { alias: first.id } : {}) });
    }
    variables.push({ id: variable.id, name: variable.name, ...(syntax ? { syntax } : {}), type: variable.resolvedType as FigmaVariable["type"], ...(collection ? { collection: collection.name, modes } : {}) });
  }
  const wanted = new Set(families);
  const walk = (layer: RawLayer) => {
    if (typeof layer.values.fontFamily === "string") wanted.add(layer.values.fontFamily);
    layer.children.forEach(walk);
  };
  seen.forEach(walk);
  const available = await figma.listAvailableFontsAsync();
  const fonts: Record<string, string[]> = {};
  for (const family of wanted) {
    const styles = available.filter((font) => font.fontName.family === family).map((font) => font.fontName.style);
    if (styles.length && (await draws(family, styles.includes("Regular") ? "Regular" : styles[0]!))) fonts[family] = [...styles, ...(figma.getFontFamilyVariationAxes?.(family)?.includes(AXIS) ? [AXIS] : [])];
  }
  return { variables, fonts };
}

/** Whether Figma draws words in a family it lists (0267): it lists SF Pro and draws its words 0 wide. Tried once while the plugin runs. */
const drawn = new Map<string, boolean>();
async function draws(family: string, style: string): Promise<boolean> {
  if (!drawn.has(family)) {
    const text = figma.createText();
    try {
      await figma.loadFontAsync({ family, style });
      text.fontName = { family, style };
      text.characters = "Hg";
      drawn.set(family, text.width > 0);
    } catch {
      drawn.set(family, false);
    } finally {
      text.remove();
    }
  }
  return drawn.get(family)!;
}

/** The variable of every token an operation names: one that is there, or one that is made first. */
async function variablesFor(tokens: LookOp["tokens"]): Promise<Map<string, Variable>> {
  const locals = await figma.variables.getLocalVariablesAsync();
  const collections = await figma.variables.getLocalVariableCollectionsAsync();
  const found = new Map<string, Variable>();
  for (const [token, use] of Object.entries(tokens)) {
    if ("id" in use) {
      const there = await figma.variables.getVariableByIdAsync(use.id);
      if (!there) throw new Error(`variable ${use.id} is not in this file`);
      found.set(token, there);
      continue;
    }
    // Making a variable under a name that is taken throws, so one with the token's name and kind is used as it is (0152). Figma takes no dot in a name (0137).
    let variable = locals.find((candidate) => candidate.name === token.replace(/\./g, "_") && candidate.resolvedType === use.make.type);
    if (!variable) {
      const { type, value, collection: name } = use.make;
      let collection = collections.find((candidate) => candidate.name === name);
      if (!collection) collections.push((collection = figma.variables.createVariableCollection(name)));
      variable = figma.variables.createVariable(token.replace(/\./g, "_"), collection, type);
      variable.setValueForMode(collection.defaultModeId, typeof value === "object" ? held(value) : value);
      variable.setVariableCodeSyntax("WEB", `var(--${token})`);
    }
    found.set(token, variable);
  }
  return found;
}

const solid = (value: Rgba | null): SolidPaint[] => (value ? [{ type: "SOLID", color: { r: value.r / 255, g: value.g / 255, b: value.b / 255 }, opacity: value.a }] : []);
/** The layer's one paint, bound to a color variable. A layer with no paint gets a black one to bind. A frame takes the variable's opacity by itself; a text does not (0163). */
const tint = (layer: SceneNode, paints: Paints, variable: Variable): SolidPaint[] => [
  figma.variables.setBoundVariableForPaint({ ...(onePaint(paints) ?? { type: "SOLID", color: { r: 0, g: 0, b: 0 } }), opacity: alphaOf(variable, layer) }, "color", variable),
];

/** A color of a border as Figma has it, and the variable it comes from. */
type Tint = { color: RGBA; id?: string | undefined };
const tintKey = (tint: Tint): string => tint.id ?? JSON.stringify(tint.color);
/**
 * The colors of a frame's border, side by side from the top around to the right: undefined for a side with no line. One solid stroke is
 * one color. A gradient straight down or straight across, in up to three bands with hard steps, is the tool's way to draw sides of
 * different colors: the first band is the top or the left, the last the bottom or the right, and of two the thinner one is the side.
 * It need not fit the frame any more. Undefined where the stroke is anything else.
 */
function sidesNow(frame: Frame): (Tint | undefined)[] | undefined {
  const shown = frame.strokes.filter((paint) => paint.visible !== false);
  const [paint, lined] = [shown[0], edges(frame).map((weight) => weight > 0)];
  if (shown.length > 1 || (paint && (paint.blendMode ?? "NORMAL") !== "NORMAL")) return undefined;
  if (!paint || paint.type === "SOLID") {
    const tint = paint && { color: { ...paint.color, a: paint.opacity ?? 1 }, id: whole(paint, frame) };
    return lined.map((has) => (has ? tint : undefined));
  }
  const [a, b] = paint.type === "GRADIENT_LINEAR" && (paint.opacity ?? 1) === 1 ? paint.gradientTransform[0] : [0, 0];
  const down = Math.abs(a) < 0.001 && b > 0;
  if (paint.type !== "GRADIENT_LINEAR" || (!down && !(Math.abs(b) < 0.001 && a > 0))) return undefined;
  const bands: { tint: Tint; size: number }[] = [];
  for (const [i, from] of paint.gradientStops.entries()) {
    if (i % 2) continue;
    const [to, tint] = [paint.gradientStops[i + 1], { color: from.color, id: from.boundVariables?.color?.id }];
    if (!to || tintKey(tint) !== tintKey({ color: to.color, id: to.boundVariables?.color?.id }) || Math.abs(from.position - (paint.gradientStops[i - 1]?.position ?? 0)) > 0.0001) return undefined;
    bands.push({ tint, size: to.position - from.position });
  }
  const [first, last] = [bands[0], bands[bands.length - 1]];
  if (!first || !last || bands.length > 3) return undefined;
  const middle = bands.length === 3 ? bands[1]! : first.size >= last.size ? first : last;
  const around = down ? [first, middle, last, middle] : [middle, last, middle, first];
  return lined.map((has, side) => (has ? around[side]!.tint : undefined));
}
/**
 * Draws a frame's border in the colors of its sides, as one gradient with hard steps: in bands down the frame where left and right are
 * one color, across it where top and bottom are. A band is as deep as its side is wide, so the gradient depends on the frame's size.
 */
function bands(frame: Frame, sides: Tint[]): Paint | undefined {
  const weights = [frame.strokeTopWeight, frame.strokeRightWeight, frame.strokeBottomWeight, frame.strokeLeftWeight];
  const keys = sides.map((tint, side) => (weights[side]! > 0 ? tintKey(tint) : undefined));
  const way = bandsOf(keys);
  if (!way) throw new Error("a border that differs in color from left to right, and from top to bottom too, cannot be drawn");
  const [first, last, size] = way === "down" ? [0, 2, frame.height] : [3, 1, frame.width];
  const middle = sides[[(first + 1) % 4, (first + 3) % 4].find((side) => keys[side] !== undefined) ?? first]!;
  const list: [Tint, number][] = [];
  for (const [tint, deep] of [[sides[first]!, weights[first]!], [middle, size - weights[first]! - weights[last]!], [sides[last]!, weights[last]!]] as const) {
    const before = list[list.length - 1];
    if (before && tintKey(before[0]) === tintKey(tint)) before[1] += Math.max(deep, 0);
    else if (deep > 0) list.push([tint, deep]);
  }
  // One color on every side that has a line is the one solid stroke the frame has by now.
  if (list.length < 2 && frame.strokes[0]?.type === "SOLID") return undefined;
  let at = 0;
  const stop = (tint: Tint, position: number): ColorStop => ({ position: Math.min(position / size, 1), color: tint.color, ...(tint.id ? { boundVariables: { color: { type: "VARIABLE_ALIAS", id: tint.id } } } : {}) });
  const gradientStops = list.flatMap(([tint, deep]) => [stop(tint, at), stop(tint, (at += deep))]);
  return { type: "GRADIENT_LINEAR", gradientTransform: way === "down" ? [[0, 1, 0], [-1, 0, 1]] : [[1, 0, 0], [0, 1, 0]], gradientStops };
}
function band(frame: Frame, sides: Tint[]): void {
  const paint = bands(frame, sides);
  if (paint) border(frame, [paint]);
  // Its bands are fitted again once the frame has its size.
  if (paint) banded.set(frame, { size: "", sides });
}
/** The word whose dashes a border has, as a browser draws them at its width. None: they have a length of their own. */
const dashesNow = (node: Layer) => ["solid", "dashed", "dotted"].find((word) => dashesOf(word, Math.max(...edges(node as Frame))).join() === node.dashPattern.join());
/** A frame has its border's one color by now. Each side takes that, or the color the write gives it; then the dashes. */
function edge(frame: Frame, set: Record<string, RawValue>, bind: Record<string, string>, variable: (token: string) => Variable): void {
  const now = sidesNow(frame)?.find((tint) => tint);
  const own = (key: string): Tint | undefined => {
    const [value, id] = [set[key], bind[key] === undefined ? undefined : variable(bind[key]).id];
    return isColor(value) && value ? { color: { r: value.r / 255, g: value.g / 255, b: value.b / 255, a: value.a }, id } : id ? { color: { r: 0, g: 0, b: 0, a: 1 }, id } : undefined;
  };
  const sides = STROKES.map((key) => own(key) ?? now);
  if (sides.every((tint): tint is Tint => tint !== undefined) && STROKES.some((key) => own(key))) band(frame, sides);
  if (typeof set.strokeStyle === "string") frame.dashPattern = dashesOf(set.strokeStyle, Math.max(...edges(frame)));
}

/** A border is drawn inside the layer and takes up room, the way a CSS border does. */
function border(node: Frame | TextNode, paints: Paint[]): void {
  // A border that is written is what the write asked for. Bands noted before it are not this border's any more.
  if (isFrame(node)) banded.delete(node);
  node.strokes = kept(node.strokes, paints);
  if (!paints.length) return;
  node.strokeAlign = "INSIDE";
  if (isFrame(node) && node.layoutMode !== "NONE") node.strokesIncludedInLayout = true;
}

/** Hug on both axes. A frame that just got auto layout is fixed on one of them. */
function hug(frame: Frame, nested: boolean): void {
  frame.primaryAxisSizingMode = "AUTO";
  frame.counterAxisSizingMode = "AUTO";
  if (!nested) return;
  frame.layoutSizingHorizontal = "HUG";
  frame.layoutSizingVertical = "HUG";
}

/**
 * The layer under a frame that a name stands for: the one that carries the name as its mark, else the first with that name.
 * A mark counts where one layer under the frame carries it. Two are a layer and its copy: core writes to neither, nothing is made beside them, and neither is moved.
 */
function named(parent: SceneNode, name: string): SceneNode | undefined {
  const under: readonly SceneNode[] = isFrame(parent) ? parent.children.flatMap((child) => (slotted(child) ? child.children : [child])) : [];
  const marked = under.filter((child) => child.getPluginData(PART) === name);
  if (marked.length > 1) throw new Error(`${marked.length} layers under "${parent.name}" are marked as "${name}"`);
  return marked[0] ?? layerNamed(under.filter((child) => !helper(child)), name);
}
/** A new instance of another set (0167), at that set's default. Its properties show in the panel where this component is used. */
function instantiate(set: SetNode | undefined, name: string): InstanceNode {
  if (!set) throw new Error(`the set that "${name}" is an instance of is not in this file`);
  return (set.type === "COMPONENT_SET" ? set.defaultVariant : set).createInstance();
}
/** The instance swap with this label (0168): the set's own, or one made now, with this component as its default. */
function swapOf(node: SetNode, label: string, main: ComponentNode): string {
  const hit = Object.entries(node.componentPropertyDefinitions).find(([key, { type }]) => type === "INSTANCE_SWAP" && labelOf(key) === label);
  return hit?.[0] ?? node.addComponentProperty(label, "INSTANCE_SWAP", main.id);
}
/** Puts an instance in a slot of Figma's own with this label (0248): the set's property, or one made now, and a frame of the variant's tied to it. */
function slot(node: SetNode, instance: InstanceNode, label: string): void {
  const key = Object.keys(node.componentPropertyDefinitions).find((one) => node.componentPropertyDefinitions[one]!.type === "SLOT" && labelOf(one) === label) ?? node.addComponentProperty(label, "SLOT", "");
  let frame = instance.parent;
  if (!slotted(frame)) {
    frame = figma.createFrame();
    [frame.name, frame.fills, frame.clipsContent, frame.layoutMode] = [label, [], false, "HORIZONTAL"];
    const parent = instance.parent as Frame;
    parent.insertChild(parent.children.indexOf(instance), frame);
    hug(frame, true);
    frame.appendChild(instance);
  }
  const { visible, mainComponent: _, ...rest } = tiesOf(instance);
  (instance as { componentPropertyReferences: Ties }).componentPropertyReferences = rest;
  (frame as { componentPropertyReferences: Ties }).componentPropertyReferences = { ...(visible && { visible }), slotContentId: key };
  if (!instance.visible) [frame.visible, instance.visible] = [false, true];
}
/** What a slot of Figma's own holds, read as if it stood in the slot's place (0248): one instance, which a true/false property shows with the slot. Else the slot is read as it was before. */
function slotIn(frame: FrameNode): RawLayer[] {
  const [only, ties] = [frame.children[0], tiesOf(frame)];
  if (frame.children.length !== 1 || only?.type !== "INSTANCE") return [readLayer(frame)];
  const layer = { ...readLayer(only), swapProperty: labelOf(ties.slotContentId ?? frame.name), open: true as const };
  if (ties.visible) layer.visibleProperty = labelOf(ties.visible);
  if (!frame.visible && !ties.visible) layer.values.display = "none";
  return [layer];
}
/** Sets an instance's properties, by their labels: which variant it is first, and then its words, in the fonts that variant has. */
async function tell(instance: InstanceNode, properties: InstanceOf["properties"], swaps: InstanceOf["swaps"] = {}, sets?: Map<string, SetNode>): Promise<void> {
  for (const words of [false, true]) {
    const all = Object.entries(instance.componentProperties);
    const given = Object.entries(properties).flatMap(([label, value]): [string, string | boolean][] => {
      const [key, has] = all.find(([one, { type }]) => (type === "VARIANT" ? one : labelOf(one)) === label) ?? [];
      if (key === undefined || !has) throw new Error(`"${instance.name}" has no property "${label}"`);
      // The options of a true/false prop are told in the case the set writes them (0199).
      const [now, want] = [has.type === "VARIANT" ? switchOf(has.value) : undefined, switchOf(value)];
      const said = now === undefined || want === undefined ? value : now === want ? has.value : has.value === String(has.value).toUpperCase() ? want.toUpperCase() : has.value === now ? want : capital(want);
      return (has.type === "TEXT") === words && has.value !== said ? [[key, said]] : [];
    });
    if (!given.length) continue;
    const texts = instance.findAllWithCriteria({ types: ["TEXT"] });
    await Promise.all(texts.flatMap((text) => (text.characters ? text.getRangeAllFontNames(0, text.characters.length) : text.fontName === figma.mixed ? [] : [text.fontName])).map((font) => figma.loadFontAsync(font)));
    instance.setProperties(Object.fromEntries(given));
  }
  for (const [label, id] of Object.entries(swaps)) {
    const [key, has] = Object.entries(instance.componentProperties).find(([one, { type }]) => type === "INSTANCE_SWAP" && labelOf(one) === label) ?? [];
    const [held, set] = [has && (await figma.getNodeByIdAsync(String(has.value))), sets?.get(id)];
    if (key === undefined || !set) throw new Error(`"${instance.name}" has no instance swap "${label}", or what goes in it is not in this file`);
    if (held?.id !== id && held?.parent?.id !== id) instance.setProperties({ [key]: (set.type === "COMPONENT_SET" ? set.defaultVariant : set).id });
  }
}

/** The layer a write is for: down its path, at each step the layer the name stands for. A missing last one is made when the write says how. */
function reach(variant: ComponentNode, write: LayerWrite, sets?: Map<string, SetNode>): SceneNode {
  let layer: SceneNode = variant;
  for (const [depth, name] of write.path.entries()) {
    const parent: SceneNode = layer;
    let next = named(parent, name);
    // A drawing that is to be another is taken out and made again in its place (0139).
    const place = next && write.svg !== undefined && depth === write.path.length - 1 && isFrame(parent) ? [parent.children.indexOf(next), next.remove()][0] : undefined;
    if (!next || place !== undefined) {
      if (!write.make || depth < write.path.length - 1 || !isFrame(parent)) throw new Error(`there is no layer "${name}"`);
      next = write.make.type === "frame" ? figma.createFrame() : write.make.type === "icon" ? drawing(write.svg ?? "<svg/>") : write.make.type === "instance" ? instantiate(sets?.get(write.instance?.of ?? ""), name) : figma.createText();
      next.name = name;
      // The rectangle that holds the frame's shadows stays under everything else.
      parent.insertChild(place ?? Math.min(write.make.index + owned(parent), parent.children.length), next);
      // Its own properties stand in the panel with the set's. Figma takes this only once it is in a component, and only for one with a property on
      // something in it: an icon with none is refused (seen on 2026-12-13).
      if (next.type === "INSTANCE" && next.findAll((one) => Object.keys(one.componentPropertyReferences ?? {}).length > 0 || (one.type === "INSTANCE" && one.isExposedInstance)).length) next.isExposedInstance = true;
      if (write.make.type === "frame" && next.type === "FRAME") {
        // A new frame is 100 by 100, white, and clips what is in it. One that hugs nothing keeps the size it has, so it starts at none (0083).
        sizeTo(next, 0, 0);
        next.layoutMode = "HORIZONTAL";
        hug(next, true);
        next.fills = [];
        next.clipsContent = false;
      }
    }
    if (next.getPluginData(PART) !== name) next.setPluginData(PART, name);
    layer = next;
  }
  return layer;
}

/** Puts the named layers of a frame in the order given, the bottom one first, in the places they have between them. Any other layer keeps its place. */
function arrange(frame: Frame, names: string[]): void {
  const moved = names.flatMap((name) => named(frame, name) ?? []).map(seatOf);
  const places = moved.map((child) => frame.children.indexOf(child)).sort((a, b) => a - b);
  const wanted = [...frame.children];
  places.forEach((place, i) => (wanted[place] = moved[i]!));
  wanted.forEach((child, i) => frame.children[i] !== child && frame.insertChild(i, child));
}

/**
 * Sets a layer's size along one axis: "hug", "fill" or pixels. A word the layer cannot take is left out: Figma refuses one for a text in a frame with no auto layout.
 * A variant's own frame has nothing to fill, so it hugs: its parts can still fill once an instance is resized.
 */
function resize(layer: Layer, key: "width" | "height", value: RawValue): void {
  const [axis, before] = [key === "width" ? "layoutSizingHorizontal" : "layoutSizingVertical", layer.width] as const;
  if (slotted(layer.parent)) layer.parent[axis] = value === "fill" && inside(layer.parent) ? "FILL" : "HUG";
  if (value === "own" && layer.type === "INSTANCE") {
    // As large as its component has it: it hugs where that hugs, and else has that one's size.
    const main = mains.get(layer.id);
    if (!main) return;
    if (main[axis] === "HUG") layer[axis] = "HUG";
    else resize(layer, key, main[key]);
  } else if (typeof value === "number") {
    layer[axis] = "FIXED";
    const [other, was] = key === "width" ? (["layoutSizingVertical", layer.layoutSizingVertical] as const) : (["layoutSizingHorizontal", layer.layoutSizingHorizontal] as const);
    sizeTo(layer, key === "width" ? value : layer.width, key === "height" ? value : layer.height);
    // A resize can fix the other size of an instance too, and nobody asked for that one.
    if (layer.type === "INSTANCE" && layer[other] !== was) layer[other] = was;
  } else if (value === "fill" && inside(layer)) layer[axis] = "FILL";
  else if (laid(layer) || (layer.type === "TEXT" && laid(layer.parent))) layer[axis] = "HUG";
  // A drawing's lines are scaled with it (0156): Figma scales the shapes of a frame that is given another size, and leaves each stroke as wide as it was.
  if (key === "width" && isIcon(layer) && layer.width !== before) for (const shape of layer.findAll((one) => "strokeWeight" in one && typeof one.strokeWeight === "number") as (SceneNode & { strokeWeight: number })[]) shape.strokeWeight *= layer.width / before;
}
/** Scales the lines of the drawings in an instance whose size is not its component's, from what the component has (0169). */
function rescale(node: InstanceNode, main: ComponentNode): void {
  for (const { mine, its, icon } of inkIn(node, main)) {
    if (!icon || typeof its.strokeWeight !== "number" || typeof mine.strokeWeight !== "number") continue;
    const weight = (its.strokeWeight * icon[0].width) / icon[1].width;
    if (Math.abs(mine.strokeWeight - weight) > 0.001) mine.strokeWeight = weight;
  }
}

/** A frame's plain values. Only the keys that are given are written, always in this order. `rim`: the border it had before (0165). */
function drawFrame(frame: Frame, set: Record<string, RawValue>, nested: boolean, rim: number, ink: (key: string) => Variable | undefined): void {
  if (set.direction === "row" || set.direction === "column") {
    // The first time, this is what turns a gray placeholder into a real frame, which hugs until it is told its size.
    const cells = typeof set.columns === "string" && set.columns !== "none" ? set.columns.split(" ") : undefined;
    const [placeholder, mode] = [frame.layoutMode === "NONE", cells ? "GRID" : set.direction === "row" ? "HORIZONTAL" : "VERTICAL"] as const;
    // Figma keeps, for each layer in a frame, whether it fills along the frame's direction or across it. A turn swaps the two sizes of every
    // layer in it, which no write named: each gets its own back. Seen on 2026-12-12.
    const were = placeholder || frame.layoutMode === mode ? [] : frame.children.flatMap((child) => ("layoutSizingHorizontal" in child && !lifted(child) ? [{ child, wide: child.layoutSizingHorizontal, high: child.layoutSizingVertical, width: child.width, height: child.height }] : []));
    // The frame's own two sizes change places too (0273).
    const own = were.length || (!placeholder && frame.layoutMode !== mode) ? [frame.layoutSizingHorizontal, frame.layoutSizingVertical] as const : undefined;
    if (mode !== "HORIZONTAL" && frame.layoutMode === "HORIZONTAL" && frame.layoutWrap === "WRAP") frame.layoutWrap = "NO_WRAP";
    frame.layoutMode = mode;
    if (own && frame.layoutSizingHorizontal !== own[0]) frame.layoutSizingHorizontal = own[0];
    if (own && frame.layoutSizingVertical !== own[1]) frame.layoutSizingVertical = own[1];
    for (const { child, wide, high, width, height } of were) {
      if ("resize" in child && ((wide === "FIXED" && child.width !== width) || (high === "FIXED" && child.height !== height))) child.resize(width, height);
      if (child.layoutSizingHorizontal !== wide) child.layoutSizingHorizontal = wide;
      if (child.layoutSizingVertical !== high) child.layoutSizingVertical = high;
    }
    if (placeholder) hug(frame, nested);
    if (cells) {
      // A grid that hugs has no room to share out, and Figma takes no share there: it is told its width after this.
      if (cells.some((one) => one.endsWith("fr"))) frame.layoutSizingHorizontal = "FIXED";
      frame.gridAutoTracks = "ROWS";
      frame.gridItemsPositioning = "ROW_AUTO_FLOW";
      frame.gridColumnCount = cells.length;
      for (const [at, one] of cells.entries()) Object.assign(frame.gridColumnSizes[at]!, one === "auto" ? { type: "HUG" } : { type: one.endsWith("fr") ? "FLEX" : "FIXED", value: parseFloat(one) });
      for (const row of frame.gridRowSizes) row.type = "HUG";
    }
  }
  const [along, across] = [back(ALONG, set.justify), back(ACROSS, set.align)];
  if (along) frame.primaryAxisAlignItems = along;
  if (across) frame.counterAxisAlignItems = across;
  if (isColor(set.fill)) frame.fills = kept(frame.fills, [...solid(set.fill), ...split(frame.fills).over]);
  if (typeof set.gradient === "string") graded.set(frame, { text: set.gradient, size: "" });
  if (typeof set.gradient === "string") grade(frame, set.gradient);
  if (typeof set.gap === "number") frame[frame.layoutMode === "GRID" ? "gridColumnGap" : "itemSpacing"] = set.gap;
  // A row that begins to wrap has no room between its lines until it is told some: left alone it would take the room between its items.
  if (set.wrap !== undefined && frame.layoutMode === "HORIZONTAL" && (set.wrap === "wrap") !== (frame.layoutWrap === "WRAP")) {
    frame.layoutWrap = set.wrap === "wrap" ? "WRAP" : "NO_WRAP";
    if (set.wrap === "wrap") frame.counterAxisSpacing = 0;
  }
  if (typeof set.lineGap === "number" && frame.layoutMode === "GRID") frame.gridRowGap = set.lineGap;
  else if (typeof set.lineGap === "number" && frame.layoutWrap === "WRAP") frame.counterAxisSpacing = set.lineGap;
  if (isColor(set.stroke)) border(frame, solid(set.stroke));
  const [clipped, shadows, held] = [frame.clipsContent, typeof set.shadow === "string" ? shadowsOf(set.shadow) : undefined, shadowsOn(frame)];
  clip(frame, set.clip);
  if (shadows) cast(frame, shadows.map((one, n) => effectOf(one, rim, (key) => ink(`shadow.${n}${key}`))), rim), casted.add(frame);
  else if (frame.clipsContent !== clipped) recast(frame, held);
  // Dashes as a browser draws them are as long as the border is wide.
  const dashes = dashesNow(frame);
  for (const key of [...PADDINGS, ...SIDES, ...CORNERS]) {
    const value = set[key];
    if (typeof value === "number") frame[key] = value;
  }
  if (dashes !== undefined && dashes !== "solid" && SIDES.some((key) => typeof set[key] === "number")) frame.dashPattern = dashesOf(dashes, Math.max(...edges(frame)));
  // Figma has no minimum of nothing and no maximum of "none": the limit is taken away.
  for (const key of LIMITS) {
    const value = set[key];
    if (value !== undefined && (laid(frame) || laid(frame.parent))) frame[key] = typeof value === "number" && value > 0 ? value : null;
  }
}

/** Draws or changes the look of variants, write by write, the way core planned it. */
export async function applyLook(node: SetNode, op: LookOp): Promise<void> {
  // A picture the file does not have yet is made from the bytes that came along. Figma knows it by the hash of those bytes.
  for (const [hash, bytes] of Object.entries(op.pictures ?? {})) {
    if (figma.getImageByHash(hash)) continue;
    const made = figma.createImage(figma.base64Decode(bytes)).hash;
    if (made !== hash) throw new Error(`Figma knows the picture ${hash} under another hash (${made})`);
  }
  const variables = await variablesFor(op.tokens);
  const variable = (token: string): Variable => {
    const hit = variables.get(token);
    if (!hit) throw new Error(`the operation names no variable for the token {${token}}`);
    return hit;
  };
  const fonts = await figma.listAvailableFontsAsync();
  const stylesOf = (family: string) => fonts.filter((font) => font.fontName.family === family).map((font) => font.fontName.style);
  const loaded = new Set<string>();
  /** Loads every style of a family. Figma picks the style itself when a family or a weight is bound, so all have to be ready. */
  const load = async (family: unknown) => {
    if (typeof family !== "string" || loaded.has(family)) return;
    loaded.add(family);
    await Promise.all(stylesOf(family).map((style) => figma.loadFontAsync({ family, style })));
  };
  const drawText = async (text: TextNode, write: LayerWrite) => {
    const [set, bind] = [write.set ?? {}, write.bind ?? {}];
    // Nothing on a text can be changed before its font is loaded.
    const current = text.fontName === figma.mixed ? text.getRangeAllFontNames(0, text.characters.length) : [text.fontName];
    await Promise.all(current.map((font) => figma.loadFontAsync(font)));
    const now = current[0]!;
    const family = typeof set.fontFamily === "string" ? set.fontFamily : now.family;
    if (set.fontFamily !== undefined || set.fontStyle !== undefined || bind.fontFamily !== undefined || bind.fontWeight !== undefined) {
      await load(family);
      if (bind.fontFamily !== undefined) await load(variable(bind.fontFamily).resolveForConsumer(text).value);
    }
    if (set.fontFamily !== undefined || set.fontStyle !== undefined) {
      const styles = stylesOf(family);
      const style = typeof set.fontStyle === "string" ? set.fontStyle : now.style;
      const pick = styles.includes(style) ? style : styles.includes("Regular") ? "Regular" : styles[0];
      if (pick === undefined) throw new Error(`"${family}" is not a font this Figma file can use`);
      text.fontName = { family, style: pick };
    }
    if (typeof set.fontWeight === "number") text.fontName = { ...(text.fontName as FontName), variationSettings: { [AXIS]: set.fontWeight } } as FontName;
    // A text that is linked to a property gets its words from the property.
    const characters = write.textProperty === undefined ? write.characters : undefined;
    if (characters !== undefined) text.characters = characters;
    if (typeof set.fontSize === "number") text.fontSize = set.fontSize;
    if (set.lineHeight !== undefined) text.lineHeight = typeof set.lineHeight === "number" ? { unit: "PIXELS", value: set.lineHeight } : { unit: "AUTO" };
    if (typeof set.letterSpacing === "number") text.letterSpacing = { unit: "PIXELS", value: set.letterSpacing };
    const [textCase, line, aligned, trim] = [back(CASE, set.textCase), back(LINE, set.textDecoration), back(ALIGNED, set.textAlign), back(TRIM, set.leadingTrim)];
    if (trim) text.leadingTrim = trim;
    if (textCase) text.textCase = textCase;
    if (line) text.textDecoration = line;
    if (aligned) text.textAlignHorizontal = aligned;
    if (set.maxLines === "none") text.textTruncation = "DISABLED";
    else if (typeof set.maxLines === "number") [text.textTruncation, text.maxLines] = ["ENDING", set.maxLines];
    if (isColor(set.color)) text.fills = kept(text.fills, solid(set.color));
  };

  const sets = new Map<string, SetNode>();
  for (const id of new Set(op.variants.flatMap((entry) => entry.layers.flatMap((write) => (write.instance ? [write.instance.of, ...Object.values(write.instance.swaps ?? {})] : []))))) {
    const set = await figma.getNodeByIdAsync(id);
    if (set && (set.type === "COMPONENT_SET" || set.type === "COMPONENT")) sets.set(id, set);
  }
  for (const entry of op.variants) {
    const variant = await figma.getNodeByIdAsync(entry.nodeId);
    if (variant?.type !== "COMPONENT" || (variant.id !== node.id && variant.parent?.id !== node.id)) throw new Error(`variant ${entry.nodeId} is not in this set`);
    // The placeholder's gray and its round corners are the plugin's own, to show that nothing is drawn yet. They go before the drawing, so none of it stays where the look says nothing.
    if (variant.getPluginData(PENDING) === BLANK) [variant.fills, variant.cornerRadius] = [[], 0];
    // Sizes are set once every layer of the variant is drawn: first what hugs or is fixed, then what fills.
    const sized: [Layer, Record<string, RawValue>, Record<string, string>][] = [];
    /** The layers whose own border is their outline, and takes no room (0191). */
    const owns = new Set<string>();
    // Where every layer that is out of the layout stands now. A write can change its size, or its frame's size or border, and it is to stand there after that too.
    const places = new Map(liftedIn(variant).map((layer) => [layer.id, placeOf(layer)]));
    for (const write of entry.layers) {
      const layer = reach(variant, write, sets);
      const bind = write.bind ?? {};
      if (layer.type === "INSTANCE") {
        if (write.instance) await tell(layer, write.instance.properties, write.instance.swaps, sets);
        const main = await layer.getMainComponentAsync();
        if (main) mains.set(layer.id, main);
        // Its drawings take the color around them (0169), or have their component's own again.
        const ink = bind.color !== undefined ? tint(layer, [], variable(bind.color)) : isColor(write.set?.color) ? solid(write.set.color) : undefined;
        if (main && (ink || write.set?.color === "own")) for (const { mine, its, paints } of inkIn(layer, main)) for (const key of paints) mine[key] = ink ? kept(mine[key] as Paints, ink) : (its[key] as Paint[]);
      }
      const own = write.own === true && isFrame(layer) && roomless(layer);
      if (own) owns.add(layer.id);
      const rim = isFrame(layer) && !own ? rimOf(layer) : 0;
      if (isIcon(layer)) {
        if (isColor(write.set?.color)) ink(layer, solid(write.set.color));
        if (bind.color !== undefined) ink(layer, tint(layer, [], variable(bind.color)));
      } else if (isFrame(layer)) {
        const told = (key: string) => write.set?.[key] !== undefined || bind[key] !== undefined;
        // Its own border, as its outline, is as far from the edge as it always is: 0 outside it, and inside it as far as it is wide.
        const far = own ? -(typeof write.set?.outlineWidth === "number" ? write.set.outlineWidth : (layer.strokeWeight as number)) : 0;
        const apart = (told("outlineOffset") && (write.set?.outlineOffset !== far || bind.outlineOffset !== undefined)) || (typeof write.set?.outlineStyle === "string" && write.set.outlineStyle !== "solid");
        if ((worn(layer) || own) && (["stroke", "strokeStyle", ...SIDES, ...STROKES].some(told) || apart)) loosen(layer);
        drawFrame(layer, { ...write.set, ...(own && roomless(layer) && write.set?.clip === "mask" && { clip: "content" }) }, layer.id !== variant.id, rim, (key) => (bind[key] === undefined ? undefined : variable(bind[key])));
      } else if (layer.type === "TEXT") await drawText(layer, write);
      if (isLayer(layer)) {
        if (typeof write.set?.opacity === "number") layer.opacity = write.set.opacity;
        if (typeof write.set?.turn === "number") turn(layer, -write.set.turn || 0);
        // Hidden in exactly the variants the contract says, but for a variant's own frame. Where a true/false property shows a layer the property decides,
        // and a layer that is hidden whatever it says has none (0236).
        const [display, { visible: by, ...free }] = [layer.id === variant.id ? undefined : write.set?.display, layer.componentPropertyReferences ?? {}];
        if (by && display === "none") layer.componentPropertyReferences = free;
        if (display !== undefined && (!by || display === "none")) layer.visible = display !== "none";
        sized.push([layer, write.set ?? {}, bind]);
        places.set(layer.id, lift(layer, write.set ?? {}, bind, variable, places.get(layer.id)));
        // A plain value written over a bound field takes the binding away, so binding comes after. Figma keeps it where the number is the same:
        // the plugin takes it away itself (0250).
        for (const [key, plain] of BINDS) {
          const field = "layoutMode" in layer && layer.layoutMode === "GRID" ? (({ gap: "gridColumnGap", lineGap: "gridRowGap" } as Record<string, Field>)[key] ?? plain) : plain;
          if (bind[key] !== undefined) layer.setBoundVariable(field, variable(bind[key]));
          else if (typeof write.set?.[key] === "number" && (layer.boundVariables as Record<string, unknown> | undefined)?.[field]) layer.setBoundVariable(field, null);
        }
        // A frame's color is its solid fill at the bottom. What lies over it stays.
        if (bind.color !== undefined && !isIcon(layer) && layer.type !== "INSTANCE") layer.fills = kept(layer.fills, tint(layer, layer.fills, variable(bind.color)));
        if (bind.fill !== undefined && isFrame(layer) && !isIcon(layer)) {
          const { base, over } = split(layer.fills);
          layer.fills = kept(layer.fills, [...tint(layer, base ? [base] : [], variable(bind.fill)), ...over]);
        }
        if (bind.stroke !== undefined && layer.type !== "INSTANCE") border(layer, tint(layer, layer.strokes, variable(bind.stroke)));
        if (isFrame(layer) && !isIcon(layer)) {
          edge(layer, write.set ?? {}, bind, variable);
          if (!own || !roomless(layer)) rebase(layer, rimOf(layer) - rim);
        }
      } else if (write.set || write.bind) throw new Error(`layer "${layer.name}" is not a frame, a text or an instance`);
      const links = { ...(layer.componentPropertyReferences ?? {}) };
      if (write.textProperty !== undefined) links.characters = keyOf(node, write.textProperty, "TEXT");
      if (write.visibleProperty !== undefined) links.visible = keyOf(node, write.visibleProperty, "BOOLEAN");
      const main = write.swapProperty === undefined ? undefined : mains.get(layer.id);
      if (main && !write.open) links.mainComponent = swapOf(node, write.swapProperty!, main);
      if (write.textProperty !== undefined || write.visibleProperty !== undefined || main) layer.componentPropertyReferences = links;
      // In a slot of Figma's own the frame of the slot is what shows and hides (0248).
      if (main && write.open && layer.type === "INSTANCE") slot(node, layer, write.swapProperty!);
    }
    // The order of layers is also where they stand in an auto layout, so it is set before any size, once every layer is there.
    for (const write of entry.layers) {
      const frame = write.order ? reach(variant, { path: write.path }) : undefined;
      if (frame && isFrame(frame)) arrange(frame, write.order!);
    }
    // A layer that a true/false property hides does not take a size the way it is told while it is hidden. It is shown for as long as the sizes are set.
    const hidden = sized.flatMap(([layer]) => (seatOf(layer).visible ? [] : [seatOf(layer)]));
    for (const layer of hidden) layer.visible = true;
    for (const fills of [false, true]) {
      for (const [layer, set] of sized) for (const key of SIZES) if (set[key] !== undefined && (set[key] === "fill") === fills) resize(layer, key, set[key]!);
    }
    for (const [layer, , bind] of sized) for (const key of SIZES) if (bind[key] !== undefined) layer.setBoundVariable(key, variable(bind[key]));
    for (const [layer] of sized) if (layer.type === "INSTANCE" && mains.has(layer.id)) rescale(layer, mains.get(layer.id)!);
    for (const layer of hidden) layer.visible = false;
    // A layer that is out of the layout is put in its place once its frame and it have their sizes: a frame before what is in it.
    for (const layer of liftedIn(variant)) place(layer, places.get(layer.id) ?? placeOf(layer));
    // An outline is fitted last, to the size and the corners its layer has by now, and then the mask and the shadows' rectangle around it.
    for (const [layer, set, bind] of sized) {
      if (!isFrame(layer) || isIcon(layer)) continue;
      outline(layer, set, bind, variable, owns.has(layer.id));
      fitMask(layer);
      fitShade(layer);
    }
    variant.setPluginData(PENDING, "");
  }
}

/**
 * Leaves a set as a fresh draw would, after anything was written to it. A layer that fills a frame that hugs keeps the size it had,
 * so the frame would be as wide as the words its texts held before. Every layer that fills is let hug for a moment, so that each frame
 * takes the size of what is in it now, and is set to fill again, a frame before what is in it.
 */
export function settle(node: SetNode): void {
  const variants = node.type === "COMPONENT" ? [node] : node.children.filter((child): child is ComponentNode => child.type === "COMPONENT");
  const axes = ["layoutSizingHorizontal", "layoutSizingVertical"] as const;
  for (const variant of variants) {
    const stood = liftedIn(variant).map((layer) => [layer, placeOf(layer), holdOf(layer).gaps, layer.relativeTransform] as const);
    const filling = (variant.findAll((layer) => isLayer(layer) && !within(layer) && inside(layer)) as Layer[])
      .map((layer) => [layer, axes.filter((axis) => layer[axis] === "FILL")] as const);
    // A text that hugs on one axis hugs on the other too (seen in Figma). The size it had there is put back.
    const fixed = filling.flatMap(([layer, fills]) => (layer.type === "TEXT" && fills.length === 1 && layer[axes[fills[0] === axes[0] ? 1 : 0]] === "FIXED" ? [[layer, fills[0] === axes[0], layer.width, layer.height] as const] : []));
    for (const [layer, fills] of filling) for (const axis of fills) if (laid(layer) || layer.type === "TEXT") layer[axis] = "HUG";
    for (const [layer, wide, width, height] of fixed) {
      layer[axes[wide ? 1 : 0]] = "FIXED";
      sizeTo(layer, wide ? layer.width : width, wide ? height : layer.height);
    }
    // A frame that hugs, with every layer in it filling, keeps the size of the layer that is set to fill last: the largest goes last.
    const deep = (layer: BaseNode): number => (layer === variant || !layer.parent ? 0 : 1 + deep(layer.parent));
    for (const [at, axis] of axes.entries())
      for (const [layer] of filling.flatMap(([layer, fills]) => (fills.includes(axis) ? [[layer, deep(layer), at ? layer.height : layer.width] as const] : [])).sort((a, b) => a[1] - b[1] || a[2] - b[2])) layer[axis] = "FILL";
    // A hidden layer out of the layout does not follow its frame back in Figma (0185). What stands elsewhere now is put where it stood.
    for (const [layer, was, [top, right, bottom, left], turned] of stood) {
      if (turned?.some((row, i) => row.slice(0, 2).some((one, j) => Math.abs(one - layer.relativeTransform[i]![j]!) > 0.01))) layer.relativeTransform = unflip(layer, turned); // (0264)
      const [now, { gaps }] = [placeOf(layer), holdOf(layer)];
      // Held to the middle, it may have moved by less than its place tells.
      const strayed = (was.top === "center" && Math.abs(gaps[0] - gaps[2] - top + bottom) > 0.02) || (was.left === "center" && Math.abs(gaps[3] - gaps[1] - left + right) > 0.02);
      if (strayed || INSETS.some((side) => (typeof was[side] === "number" && typeof now[side] === "number" ? Math.abs(was[side] - now[side]) > 0.01 : was[side] !== now[side]))) place(layer, was);
    }
  }
  // Where a frame's shadows are drawn depends on the layers it holds (0382), which are all there now.
  for (const frame of casted) if (!frame.removed) recast(frame);
  casted.clear();
  // A gradient's angle is told in the frame's own unit square. Each is fitted again, now that every frame has its size.
  for (const [frame, { text, size }] of graded) if (!frame.removed && sizeOf(frame) !== size) fit(frame, text);
  graded.clear();
  // So is a border in bands of color: each band is as deep as its side is wide. Only the paint is written, and only where the size changed.
  for (const [frame, { size, sides }] of banded) {
    // Only a border that is still in bands, on a frame that still has a line, and whose frame has another size.
    const still = !frame.removed && sizeOf(frame) !== size && edges(frame).some((weight) => weight > 0) && frame.strokes.find((paint) => paint.visible !== false)?.type === "GRADIENT_LINEAR";
    const paint = still ? bands(frame, sides) : undefined;
    if (paint) frame.strokes = kept(frame.strokes, [paint]);
  }
  banded.clear();
  // A set does not grow when its variants do, and it clips them. A set a person made is never rearranged.
  if (node.type === "COMPONENT_SET" && node.layoutMode === "NONE" && node.getPluginData(MARK)) {
    const grid = regrid(variants.map(({ x, y, width, height }) => ({ x, y, width, height })), GAP);
    variants.forEach((variant, index) => ([variant.x, variant.y] = [grid.spots[index]!.x, grid.spots[index]!.y]));
    node.resizeWithoutConstraints(grid.width, grid.height);
  }
}
