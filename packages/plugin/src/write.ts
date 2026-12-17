// Carries out the operations the CLI planned. Existing layers are edited in place:
// nothing is rebuilt, and nothing that is already there is moved, except to change the default variant.
import { below, beside, overlaps } from "@dsc/core";
import type { ApplyItem, ApplyTarget, FigmaFile, Names, Op } from "@dsc/core";
import { BLANK, PENDING, applyLook, fileInfo, learn, noteGradients, settle, sketch } from "./look";
import { NAMES, describe, find, layersOf, message } from "./read";
import type { SetNode } from "./read";

/** Sets this plugin made carry the contract's id under this key. */
export const MARK = "dsc";
export const GAP = 24;
const [WIDTH, HEIGHT] = [160, 48];
type Values = Record<string, string>;
type Snapshot = [ComponentNode, Values][];

const named = (values: Values) => Object.entries(values).map(([key, value]) => `${key}=${value}`).join(", ");
/** Every variant with its values, read before anything is changed. */
const snapshot = (set: ComponentSetNode): Snapshot =>
  set.children.flatMap((child): Snapshot => (child.type === "COMPONENT" ? [[child, { ...(child.variantProperties ?? {}) }]] : []));

/** Figma's full name for a property: the label for a variant property, "label#id" for the others. */
export function keyOf(node: SetNode, name: string, kind: string): string {
  const definitions = node.componentPropertyDefinitions;
  const hit = Object.keys(definitions).find((key) => definitions[key]!.type === kind && (kind === "VARIANT" ? key : key.slice(0, key.lastIndexOf("#"))) === name);
  if (!hit) throw new Error(`there is no ${kind} property "${name}"`);
  return hit;
}

/** A copy loses its layers' links to the set's properties when it leaves the set. This puts them back. */
function reattach(from: SceneNode, to: SceneNode): void {
  const links = from.componentPropertyReferences;
  if (links && Object.keys(links).length) to.componentPropertyReferences = links;
  if (!("children" in from) || !("children" in to)) return;
  from.children.forEach((child, index) => {
    const twin = to.children[index];
    if (twin) reattach(child, twin);
  });
}

/** Adds one option by copying variants. The copies go right below everything that is already there. */
function grow(set: ComponentSetNode, sources: Snapshot, property: string, option: string): void {
  if (!sources.length) throw new Error(`there is no variant to copy for ${property}=${option}`);
  const boxes = (list: Snapshot) => list.map(([variant]) => variant);
  // With auto layout the set places the copies itself.
  const spots = set.layoutMode === "NONE" ? below(boxes(snapshot(set)), boxes(sources), GAP) : [];
  sources.forEach(([source, values], index) => {
    const copy = source.clone();
    copy.name = named({ ...values, [property]: option });
    copy.setPluginData(PENDING, source.getPluginData(PENDING) || "1");
    set.appendChild(copy);
    const spot = spots[index];
    if (spot) [copy.x, copy.y] = [spot.x, spot.y];
    reattach(source, copy);
  });
  if (!spots.length) return;
  const now = boxes(snapshot(set));
  set.resizeWithoutConstraints(Math.max(set.width, ...now.map((v) => v.x + v.width + GAP)), Math.max(set.height, ...now.map((v) => v.y + v.height + GAP)));
}

/** `where`: a page's name, or the page itself. Two pages can have one name, so Paste, which draws on the open page, gives the page. */
async function create(op: Extract<Op, { op: "create" }>, where: string | PageNode, marker: string): Promise<SetNode> {
  let page = typeof where === "string" ? figma.root.children.find((candidate) => candidate.name === where) : where;
  if (!page) {
    page = figma.createPage();
    page.name = where as string;
  }
  await page.loadAsync();
  // A set grows downward when it gains options, so new sets go side by side.
  const spot = beside(page.children.flatMap((child) => ("width" in child ? [child] : [])), 80);
  const home = page;
  const made: SceneNode[] = [];
  // A plain gray placeholder, marked as not drawn yet. The look operation draws it.
  const blank = (name: string): ComponentNode => {
    const node = figma.createComponent();
    made.push(node);
    home.appendChild(node);
    node.name = name;
    node.resizeWithoutConstraints(WIDTH, HEIGHT);
    node.fills = [{ type: "SOLID", color: { r: 0.92, g: 0.93, b: 0.95 } }];
    node.cornerRadius = 6;
    node.setPluginData(PENDING, BLANK);
    return node;
  };
  try {
    let whole: SetNode;
    const last = op.axes[op.axes.length - 1];
    if (!last) whole = blank(op.name);
    else {
      let rows: Values[] = [{}];
      for (const axis of op.axes) rows = rows.flatMap((row) => axis.options.map((option) => ({ ...row, [axis.property]: option })));
      const components = rows.map((values) => blank(named(values)));
      const set = figma.combineAsVariants(components, home);
      made.unshift(set);
      set.name = op.name;
      // Figma takes the top-left variant as the default, so each property's default option is placed first.
      const place = (axis: (typeof op.axes)[number], option: string) => (option === axis.default ? 0 : axis.options.filter((o) => o !== axis.default).indexOf(option) + 1);
      rows.forEach((values, index) => {
        const row = op.axes.slice(0, -1).reduce((n, axis) => n * axis.options.length + place(axis, values[axis.property]!), 0);
        components[index]!.x = GAP + place(last, values[last.property]!) * (WIDTH + GAP);
        components[index]!.y = GAP + row * (HEIGHT + GAP);
      });
      set.resizeWithoutConstraints(GAP + last.options.length * (WIDTH + GAP), GAP + (rows.length / last.options.length) * (HEIGHT + GAP));
      whole = set;
    }
    [whole.x, whole.y] = [spot.x, spot.y];
    for (const prop of op.props) whole.addComponentProperty(prop.name, prop.kind, prop.default);
    whole.setPluginData(MARK, marker);
    return whole;
  } catch (error) {
    // Half a set would be found by name on the next run and block it. Leave nothing behind.
    for (const node of made) if (!node.removed) node.remove();
    throw error;
  }
}

/**
 * A set the tool made that lies over anything else on its page, after it was written to, goes where a new set would go.
 * Nothing else is moved to make room, and a set a person made, or put into a frame, never is.
 */
function clear(node: SetNode): void {
  if (!node.getPluginData(MARK) || node.parent?.type !== "PAGE") return;
  const others = node.parent.children.flatMap((child) => (child !== node && "width" in child ? [child] : []));
  if (!overlaps(node, others)) return;
  const spot = beside(others, 80);
  [node.x, node.y] = [spot.x, spot.y];
}

/** Carries out one operation. Returns the set, or null once it has been removed. */
async function step(node: SetNode | null, op: Op, page: string | PageNode, marker: string): Promise<SetNode | null> {
  if (op.op === "create") {
    if (node) throw new Error("create: the set is already there");
    return create(op, page, marker);
  }
  if (!node) throw new Error(`${op.op}: there is no component set yet`);
  switch (op.op) {
    case "remove":
      if (node.getPluginData(MARK) !== op.marker) throw new Error("remove: this plugin did not make this set for that contract");
      node.remove();
      return null;
    case "renameProperty":
      node.editComponentProperty(keyOf(node, op.from, op.kind), { name: op.to });
      return node;
    case "addProperty":
      node.addComponentProperty(op.name, op.kind, op.default);
      return node;
    case "removeProperty":
      node.deleteComponentProperty(keyOf(node, op.name, op.kind));
      return node;
    case "setDefault":
      node.editComponentProperty(keyOf(node, op.name, op.kind), { defaultValue: op.default });
      return node;
    case "look":
      await applyLook(node, op);
      return node;
  }
  if (node.type !== "COMPONENT_SET") throw new Error(`${op.op}: "${node.name}" is a single component, not a component set`);
  const set = node;
  const variants = snapshot(set);
  switch (op.op) {
    case "renameOption":
      keyOf(set, op.property, "VARIANT");
      for (const [variant, values] of variants) if (values[op.property] === op.from) variant.name = named({ ...values, [op.property]: op.to });
      break;
    case "removeOption": {
      keyOf(set, op.property, "VARIANT");
      const out = variants.filter(([, values]) => values[op.property] === op.option);
      if (out.length === variants.length) throw new Error(`removeOption: "${op.option}" is the only option of "${op.property}"`);
      for (const [variant] of out) variant.remove();
      break;
    }
    case "removeAxis":
      if (!variants.some(([, values]) => values[op.property] === op.keep)) throw new Error(`removeAxis: no variant has ${op.property}=${op.keep}`);
      for (const [variant, values] of variants) {
        if (values[op.property] !== op.keep) variant.remove();
        else variant.name = named(Object.fromEntries(Object.entries(values).filter(([key]) => key !== op.property)));
      }
      break;
    case "addAxis":
      set.addComponentProperty(op.property, "VARIANT", op.default);
      for (const option of op.options) if (option !== op.default) grow(set, variants, op.property, option);
      break;
    case "addOption":
      grow(set, variants.filter(([, values]) => values[op.property] === op.cloneFrom), op.property, op.option);
      break;
    case "defaultVariant": {
      const wanted = variants.find(([, values]) => Object.entries(op.values).every(([key, value]) => values[key] === value))?.[0];
      const now = set.defaultVariant;
      if (!wanted) throw new Error(`defaultVariant: no variant is ${named(op.values)}`);
      if (wanted.id === now.id) break;
      // The default is whichever variant is top left, so the two trade places.
      if (set.layoutMode !== "NONE") set.insertChild(0, wanted);
      else [wanted.x, wanted.y, now.x, now.y] = [now.x, now.y, wanted.x, wanted.y];
      break;
    }
    default:
      // An older plugin and a newer CLI: saying nothing would look like the change was made.
      throw new Error(`this plugin does not know the operation "${(op as { op: string }).op}". Build it again (pnpm build).`);
  }
  return set;
}

/** `names`: the names these sets are written under. They are noted on each set, for Copy and Paste to use. */
export async function applyTargets(page: string | PageNode, targets: ApplyTarget[], names?: Names): Promise<{ items: ApplyItem[]; file: FigmaFile }> {
  const items: ApplyItem[] = [];
  for (const target of targets) {
    let node: SetNode | null = null;
    const item: ApplyItem = { key: target.key };
    try {
      node = target.nodeId ? await find(target.nodeId) : null;
      if (target.nodeId && !node) throw new Error(`node ${target.nodeId} is not a component set in this file`);
      if (node) noteGradients(node);
      for (const op of target.ops) node = await step(node, op, page, target.key);
      // Words and sizes may have changed, through a property or through the look. The set is left as a fresh draw would leave it.
      if (node && !node.removed && target.ops.length) settle(node);
      if (node && !node.removed && target.ops.length) clear(node);
      if (node && !node.removed && names) node.setPluginData(NAMES, JSON.stringify(names));
    } catch (error) {
      item.error = message(error);
    }
    // However it went, say how the set reads now.
    try {
      await learn();
      if (node && !node.removed) await sketch(node);
      if (node && !node.removed) item.set = describe(node);
    } catch (error) {
      item.error ??= message(error);
    }
    items.push(item);
  }
  figma.commitUndo();
  return { items, file: await fileInfo([], layersOf(items)) };
}
