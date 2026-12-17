// How a name crosses between code and Figma when nothing more specific is declared.
import type { LabelCase } from "./contract";

export const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

export function words(name: string): string[] {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((word) => word.toLowerCase());
}

/** The Figma label for a code name: "focus-visible" becomes "Focus visible". */
export function toLabel(name: string, labelCase: LabelCase): string {
  const list = words(name);
  if (labelCase === "same" || list.length === 0) return name;
  return labelCase === "title" ? list.map(capital).join(" ") : capital(list.join(" "));
}

/** The code prop name for a Figma label: "Full width" becomes "fullWidth". */
export function toPropName(label: string, labelCase: LabelCase): string {
  const list = words(label);
  if (labelCase === "same" || list.length === 0) return label;
  if (list[0] === "aria" || list[0] === "data") return list.join("-");
  return list[0] + list.slice(1).map(capital).join("");
}

/** Whether code is given a text prop that may be left out (0236): `hint?` for `hint`, which is no prop of the component's own. */
export const whether = (text: string): string => `${text}?`;
/** The text prop such a name asks about. Undefined: it is the name of a prop. */
export const textOf = (name: string): string | undefined => (name.endsWith("?") ? name.slice(0, -1) : undefined);

/** The contract's name for a new prop: its own name, but for "state", which is the word a contract's rules have for hover and the like (0200). */
export const nameInContract = (name: string): string => (name === "state" ? "stateProp" : textOf(name) !== undefined ? `show${capital(words(name).map((word, n) => (n ? capital(word) : word)).join(""))}` : name);
/** The name in code of a prop the contract says none for. */
export const nameInCode = (name: string): string => (name === "stateProp" ? "state" : name);

/** The code value for a Figma option label: "Extra large" becomes "extra-large". */
export function toValueName(label: string, labelCase: LabelCase): string {
  const list = words(label);
  return labelCase === "same" || list.length === 0 ? label : list.join("-");
}

/**
 * The stem a contract's file name and the last part of its id are made of: the name's ASCII letters and digits, with dashes between its words.
 * Undefined where the name has none: a name in another script, or only signs. Every path that makes a contract from a name asks here, and
 * refuses such a name with `NO_STEM`: from code, from a set in Figma, and in the plugin's window.
 */
export const stemOf = (name: string): string | undefined => words(name).join("-") || undefined;
export const NO_STEM = "it has no letter or digit a contract's file can be named with";
