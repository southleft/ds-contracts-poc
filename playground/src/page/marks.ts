// Which lines and which variants are not what they were. Only for the page's colors: what differs between the sides is the tool's to say.
import type { FigmaSet } from "@dsc/core";

/** A person changed it since the sides last agreed, or the last sync wrote it. */
export type Mark = "changed" | "followed";

/** The lines of `now` that are not in `was`, counted from 1, by the longest run of lines the two share. */
export function newLines(was: string, now: string): number[] {
  if (was === now) return [];
  const [a, b] = [was.split("\n"), now.split("\n")];
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head++;
  let tail = 0;
  while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;
  const [x, y] = [a.slice(head, a.length - tail), b.slice(head, b.length - tail)];
  const longest = Array.from({ length: x.length + 1 }, () => new Uint16Array(y.length + 1));
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) longest[i]![j] = x[i] === y[j] ? longest[i + 1]![j + 1]! + 1 : Math.max(longest[i + 1]![j]!, longest[i]![j + 1]!);
  const out: number[] = [];
  for (let i = 0, j = 0; j < y.length; ) {
    if (i < x.length && x[i] === y[j]) i++, j++;
    else if (i < x.length && longest[i + 1]![j]! >= longest[i]![j + 1]!) i++;
    else out.push(head + ++j);
  }
  // Lines were only taken out: the line that now stands in their place is marked.
  return out.length ? out : [Math.min(head + 1, b.length)];
}

/** Stands in a list of variants for the set's own properties. */
export const PROPERTIES = "properties";
/** The variants of a set that are new or other than they were, by node, and the properties where one of them is. */
export function newVariants(was: FigmaSet | undefined, now: FigmaSet | undefined): string[] {
  const before = new Map(was?.variants.map((one) => [one.nodeId, JSON.stringify(one)]));
  const others = (now?.variants ?? []).filter((one) => before.get(one.nodeId) !== JSON.stringify(one)).map((one) => one.nodeId);
  return JSON.stringify(was?.properties) === JSON.stringify(now?.properties) ? others : [...others, PROPERTIES];
}
