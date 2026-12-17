// Reads component sets into the plain shape the CLI compares. No judgment here.
import { PICTURE_LIMIT } from "@dsc/core";
import type { FigmaFile, FigmaPicture, FigmaProperty, FigmaSet, FigmaVariant, Names, RawLayer, ReadItem, ReadTarget, SetName } from "@dsc/core";
import { PENDING, fileInfo, learn, readLayer, sketch } from "./look";
import { MARK } from "./write";

/** A component set, or a single component that is not a variant inside one. */
export type SetNode = ComponentSetNode | ComponentNode;

export const message = (error: unknown): string => (error instanceof Error ? error.message : String(error));

export const isSet = (node: BaseNode | null): node is SetNode =>
  node !== null && !node.removed && (node.type === "COMPONENT_SET" || (node.type === "COMPONENT" && node.parent?.type !== "COMPONENT_SET"));

export function pageOf(node: BaseNode): PageNode | null {
  let at: BaseNode | null = node;
  while (at && at.type !== "PAGE") at = at.parent;
  return at;
}

/** The set with this id, with its page loaded. Null when it is gone or is something else. */
export async function find(nodeId: string): Promise<SetNode | null> {
  const node = await figma.getNodeByIdAsync(nodeId);
  // One that was deleted is still handed over for a while, with no page above it (0227).
  if (!isSet(node) || !pageOf(node)) return null;
  await pageOf(node)?.loadAsync();
  await sketch(node);
  return node;
}

/** One variant as it is drawn now, and whether the tool still has to draw it. */
const variant = (node: ComponentNode, values: Record<string, string>): FigmaVariant => ({ nodeId: node.id, values, ...(node.getPluginData(PENDING) ? { pending: true } : {}), layer: readLayer(node) });

/** The layers of every set in an answer, for the fonts they use. */
export const layersOf = (items: { set?: FigmaSet }[]): RawLayer[] => items.flatMap((item) => (item.set?.variants ?? []).flatMap((one) => (one.layer ? [one.layer] : [])));

/** The note on a set that sync or Paste wrote to: the names it was written under. */
export const NAMES = "dsc-names";
/** What that note says, where it says it in full. */
function namesOf(node: SetNode): { names?: Names } {
  try {
    const names = JSON.parse(node.getPluginData(NAMES)) as Names;
    const whole = [names.naming.labelCase, names.naming.stateProperty, names.naming.stateDefault, names.disabledProp].every((one) => typeof one === "string" && one !== "");
    return whole ? { names } : {};
  } catch {
    return {};
  }
}

export function describe(node: SetNode): FigmaSet {
  const properties = Object.entries(node.componentPropertyDefinitions).map(([key, definition]): FigmaProperty => {
    // A variant property is known by its label. The others are "label#id".
    const cut = definition.type === "VARIANT" ? -1 : key.lastIndexOf("#");
    return {
      name: cut < 0 ? key : key.slice(0, cut),
      ...(cut < 0 ? {} : { id: key.slice(cut + 1) }),
      kind: definition.type,
      default: definition.defaultValue,
      ...(definition.variantOptions ? { options: [...definition.variantOptions] } : {}),
    };
  });
  if (node.type === "COMPONENT") {
    return { nodeId: node.id, name: node.name, type: "COMPONENT", properties, variants: [variant(node, {})], defaultNodeId: node.id, ...namesOf(node) };
  }
  const variants = node.children.flatMap((child) => (child.type === "COMPONENT" ? [variant(child, { ...(child.variantProperties ?? {}) })] : []));
  return { nodeId: node.id, name: node.name, type: "COMPONENT_SET", properties, variants, defaultNodeId: node.defaultVariant.id, ...namesOf(node) };
}

/** Each variant of a set as a picture (0162). */
export async function picturesOf(nodeId: string): Promise<FigmaPicture[]> {
  const set = await find(nodeId);
  const pictures: FigmaPicture[] = [];
  for (const one of set?.type === "COMPONENT_SET" ? set.children : set ? [set] : []) {
    if (one.type !== "COMPONENT") continue;
    const [box, shown] = [one.absoluteBoundingBox!, one.absoluteRenderBounds];
    pictures.push({ nodeId: one.id, x: shown ? shown.x - box.x : 0, y: shown ? shown.y - box.y : 0, width: box.width, height: box.height, png: shown ? figma.base64Encode(await one.exportAsync({ format: "PNG" })) : "" });
  }
  return pictures;
}

/** The files behind pictures, by their hash (0206). */
export async function imagesOf(hashes: string[]): Promise<Record<string, string>> {
  const images: Record<string, string> = {};
  for (const hash of hashes) {
    const bytes = await figma.getImageByHash(hash)?.getBytesAsync();
    if (bytes && bytes.length <= PICTURE_LIMIT) images[hash] = figma.base64Encode(bytes);
  }
  return images;
}

/**
 * Every set of a page, wherever it lies under it: on the page itself, or inside sections and frames, where real files keep them.
 * The one way to list a page's sets: Paste, the readers, `generate --from figma` and the loop's checks all look here, so none sees a set another misses.
 */
export const setsUnder = (page: PageNode): SetNode[] => page.findAllWithCriteria({ types: ["COMPONENT_SET", "COMPONENT"] }).filter(isSet);
/** What a set lies in on its page, outermost first. */
function within(node: BaseNode): string[] {
  const names: string[] = [];
  for (let at = node.parent; at && at.type !== "PAGE" && at.type !== "DOCUMENT"; at = at.parent) names.unshift(at.name);
  return names;
}
/** The sets of the page with this name, in the order of its layers, each with where it lies and the contract the tool made it for. None when there is no such page. */
export async function setsOn(page: string): Promise<SetName[]> {
  const found = figma.root.children.find((candidate) => candidate.name === page);
  await found?.loadAsync();
  return (found ? setsUnder(found) : []).map((node) => ({ nodeId: node.id, name: node.name, ...(node.getPluginData(MARK) ? { marker: node.getPluginData(MARK) } : {}), ...(within(node).length ? { within: within(node) } : {}) }));
}

export async function readTargets(targets: ReadTarget[], fonts: string[]): Promise<{ items: ReadItem[]; file: FigmaFile }> {
  let all: SetNode[] | undefined;
  const items: ReadItem[] = [];
  await learn();
  for (const target of targets) {
    try {
      if (target.nodeId) {
        const node = await find(target.nodeId);
        items.push(node ? { key: target.key, set: describe(node) } : { key: target.key, gone: true });
        continue;
      }
      // Not paired yet: look for sets with the same name, so one is never made twice by accident.
      if (!all) {
        await figma.loadAllPagesAsync();
        all = figma.root.children.flatMap(setsUnder);
      }
      const named = all.filter((node) => node.name === target.name);
      items.push({ key: target.key, candidates: named.map((node) => ({ nodeId: node.id, page: pageOf(node)?.name ?? "" })) });
    } catch (error) {
      items.push({ key: target.key, error: message(error) });
    }
  }
  return { items, file: await fileInfo(fonts, layersOf(items)) };
}
