// How the variants of a set are laid out: the options of one property side by side, and a row for each combination of the others. The
// canvas and the component's stage use the same rows and columns, so that the two can be compared.
import type { FigmaSet, FigmaVariant } from "@dsc/core";

export interface Grid {
  columns: string[];
  rows: { name: string; variants: (FigmaVariant | undefined)[] }[];
}
const many = (set: FigmaSet) => set.properties.filter((one) => (one.options?.length ?? 0) > 1);
/** A true/false property says its own name, and not "True": "Checked: on" by itself, "Full width" among others. */
const said = (property: string, value: string, alone: boolean) => (value === "True" ? (alone ? `${property}: on` : property) : value === "False" ? (alone ? `${property}: off` : "") : value);

/** `by`: the property whose options are the columns. Without one, the variants stand in one column. */
export function gridOf(set: FigmaSet, by: string | undefined): Grid {
  const across = many(set).find((one) => one.name === by);
  const rest = many(set).filter((one) => one !== across);
  const rows = new Map<string, FigmaVariant[]>();
  for (const variant of set.variants) {
    const key = JSON.stringify(rest.map(({ name }) => variant.values[name]));
    rows.set(key, [...(rows.get(key) ?? []), variant]);
  }
  return {
    columns: across?.options!.map((option) => said(across.name, option, true)) ?? [],
    rows: [...rows.values()].map((all) => ({
      name: rest.map(({ name }) => said(name, all[0]!.values[name] ?? "", rest.length === 1)).filter(Boolean).join(", "),
      variants: across ? across.options!.map((option) => all.find((one) => one.values[across.name] === option)) : all,
    })),
  };
}
/** The columns that let the set be shown largest in this room, for variants of this size. */
export function bestFor(set: FigmaSet, size: { w: number; h: number }, room: { w: number; h: number }): string | undefined {
  const choices = [undefined, ...many(set).map((one) => one.name)].map((by) => {
    const { columns, rows } = gridOf(set, by);
    return { by, fits: Math.min(room.w / ((columns.length || 1) * (size.w + 24)), room.h / (rows.length * (size.h + 24))) };
  });
  return choices.reduce((best, one) => (one.fits > best.fits * 1.05 ? one : best)).by;
}
