// The stand-in for Figma: component sets and variables kept as data. What the tool asks of the plugin is carried out by the
// simulator the engine's own tests use (packages/core/test/sim.ts). It holds what we believe Figma does. It is not Figma.
import type { FigmaFile, FigmaSet, Op, RawLayer, VariableWrite } from "@dsc/core";
import type { FigmaLink } from "../../packages/cli/src/sync";
import { simulate, simulateTokens } from "../../packages/core/test/sim";

export interface Figma {
  sets: FigmaSet[];
  file: FigmaFile;
  /** The number of the last node made. */
  last: number;
}
const STYLES = ["Regular", "Medium", "Semi Bold", "Bold"];
export const emptyFigma = (): Figma => ({ sets: [], file: { variables: [], fonts: { Inter: STYLES.flatMap((style) => [style, style === "Regular" ? "Italic" : `${style} Italic`]) } }, last: 0 });
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

/** Carries out operations on one set, as the plugin would. `byHand`: a person did it, so no new variant waits to be drawn. */
export function change(figma: Figma, nodeId: string | undefined, ops: Op[], byHand = false): FigmaSet {
  const before = figma.sets.find((set) => set.nodeId === nodeId) ?? null;
  const set = simulate(before, ops, () => `1:${++figma.last}`, figma.file);
  if (byHand) for (const variant of set.variants) if (!before?.variants.some((one) => one.nodeId === variant.nodeId)) delete variant.pending;
  figma.sets = [...figma.sets.filter((one) => one.nodeId !== set.nodeId), set];
  return set;
}

/** The link the tool is given in place of the one to the plugin. It changes `figma` in place. */
export function linkTo(figma: Figma): FigmaLink {
  /** Like the plugin, an answer lists the styles of the fonts that were asked for and of those the layers use. */
  const about = (asked: string[], sets: (FigmaSet | undefined)[]): FigmaFile => {
    const wanted = new Set(asked);
    const walk = (layer?: RawLayer): void => {
      if (typeof layer?.values.fontFamily === "string") wanted.add(layer.values.fontFamily);
      layer?.children.forEach(walk);
    };
    for (const set of sets) set?.variants.forEach((variant) => walk(variant.layer));
    return copy({ ...figma.file, fonts: Object.fromEntries(Object.entries(figma.file.fonts).filter(([family]) => wanted.has(family))) });
  };
  return {
    fileName: "Stand-in for Figma",
    async read(targets, fonts) {
      const items = targets.map(({ key, name, nodeId }) => {
        const set = figma.sets.find((one) => one.nodeId === nodeId);
        if (nodeId) return set ? { key, set: copy(set) } : { key, gone: true as const };
        return { key, candidates: figma.sets.filter((one) => one.name === name).map((one) => ({ nodeId: one.nodeId, page: "Components" })) };
      });
      return { items, file: about(fonts, items.map((item) => ("set" in item ? item.set : undefined))) };
    },
    async apply(_page, targets, names) {
      const items = targets.map(({ key, nodeId, ops }) => {
        try {
          const set = Object.assign(change(figma, nodeId, ops), names ? { names } : {});
          return { key, set: copy(set) };
        } catch (error) {
          return { key, error: (error as Error).message };
        }
      });
      return { items, file: about([], items.map((item) => ("set" in item ? item.set : undefined))) };
    },
    // A variable's new value (0161), as the plugin writes it. Every layer bound to it shows the value it is worth in the first mode, as in Figma.
    async tokens(writes: VariableWrite[]) {
      simulateTokens(figma.file, writes);
      const worth = new Map(writes.filter((one) => one.mode === undefined).map((one) => [one.id, one.value]));
      const follow = (layer: RawLayer): void => {
        for (const [field, id] of Object.entries(layer.bound ?? {})) if (worth.has(id) && field in layer.values) layer.values[field] = worth.get(id)!;
        layer.children.forEach(follow);
      };
      for (const set of figma.sets) for (const variant of set.variants) if (variant.layer) follow(variant.layer);
      return { refused: [], file: about([], []) };
    },
    close() {},
  };
}
