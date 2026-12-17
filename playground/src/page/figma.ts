// What a person does to the stand-in set: the edits a designer makes in Figma's panels, put as the operations the simulator carries out.
// The tool is not told. It reads the set afterwards, as it reads Figma.
import type { FigmaSet, LayerWrite, Op, RawLayer, Rgba } from "@dsc/core";
import { change } from "../standin";
import type { Figma } from "../standin";
import type { State } from "../worker";

export const setOf = (state: State, name: string): FigmaSet | undefined => state.figma.sets.find((set) => set.name === name);
/** The worth of each token, as the stylesheet says it: a number of pixels, or a color. A variable in the stand-in has the token's name. */
export function worths(files: State["files"]): Map<string, number | Rgba> {
  const found = new Map<string, number | Rgba>();
  for (const [, name, value] of files["src/tokens.css"]!.matchAll(/^\s*--([\w-]+):\s*([^;]+);/gm)) {
    const color = /^#([0-9a-f]{6})$/i.exec(value!)?.[1];
    if (color) found.set(name!, { r: parseInt(color.slice(0, 2), 16), g: parseInt(color.slice(2, 4), 16), b: parseInt(color.slice(4, 6), 16), a: 1 });
    else if (/^[\d.]+(px)?$/.test(value!)) found.set(name!, parseFloat(value!));
  }
  return found;
}

export function edit(state: State, name: string, ops: Op[]): State {
  const figma = structuredClone(state.figma) as Figma;
  change(figma, setOf(state, name)!.nodeId, ops, true);
  return { ...state, figma };
}

/** A row of the panel: one name for the fields of a layer it stands for, as Figma's own panel puts four corners in one box. */
export interface Field {
  label: string;
  keys: string[];
  kind: "color" | "number";
}
const CORNERS = ["topLeftRadius", "topRightRadius", "bottomRightRadius", "bottomLeftRadius"];
const FRAME: Field[] = [
  { label: "Fill", keys: ["fill"], kind: "color" },
  { label: "Stroke", keys: ["stroke"], kind: "color" },
  { label: "Corners", keys: CORNERS, kind: "number" },
  { label: "Gap", keys: ["gap"], kind: "number" },
  { label: "Horizontal padding", keys: ["paddingLeft", "paddingRight"], kind: "number" },
  { label: "Vertical padding", keys: ["paddingTop", "paddingBottom"], kind: "number" },
];
const TEXT: Field[] = [
  { label: "Color", keys: ["color"], kind: "color" },
  { label: "Size", keys: ["fontSize"], kind: "number" },
  { label: "Line height", keys: ["lineHeight"], kind: "number" },
  { label: "Letter spacing", keys: ["letterSpacing"], kind: "number" },
];
/** What can be changed on a layer here. A field the layer has no plain value for is left out. */
export const fieldsOf = (layer: RawLayer): Field[] =>
  (layer.type === "frame" ? FRAME : layer.type === "text" ? TEXT : []).filter(({ keys, kind }) => keys.every((key) => (kind === "number" ? typeof layer.values[key] === "number" : layer.values[key] !== undefined)));

export const layerAt = (root: RawLayer | undefined, path: string[]): RawLayer | undefined => path.reduce<RawLayer | undefined>((at, name) => at?.children.find((child) => child.name === name), root);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export type Reach = "this" | "same" | "every";
export interface Given {
  value: number | Rgba;
  token?: string;
}
/** Gives the fields of one layer a value, in this variant, in the variants where they have the same one, or in every variant that has the layer. */
export function give(state: State, name: string, nodeId: string, path: string[], keys: string[], { value, token }: Given, reach: Reach): State {
  const set = setOf(state, name)!;
  const now = layerAt(set.variants.find((one) => one.nodeId === nodeId)?.layer, path);
  const hit = set.variants.filter((variant) => {
    const layer = layerAt(variant.layer, path);
    return layer && (reach === "every" || variant.nodeId === nodeId || (reach === "same" && now && keys.every((key) => same([layer.values[key], layer.bound[key]], [now.values[key], now.bound[key]]))));
  });
  const all = <T,>(one: T) => Object.fromEntries(keys.map((key) => [key, one]));
  const write = { path, set: all(value), ...(token ? { bind: all(token) } : {}) } as LayerWrite;
  const id = state.figma.file.variables.find((one) => one.name === token)?.id;
  return edit(state, name, [{ op: "look", tokens: token ? { [token]: { id: id! } } : {}, variants: hit.map((variant) => ({ nodeId: variant.nodeId, layers: [write] })) }]);
}
