// One value for another in a CSS Module: where a stylesheet has a value, and which stylesheets may be changed at all (0037, 0088).
// Whether a change is right is not decided here. A render decides it.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import type { Project } from "./read-props";
import { rulesIn } from "./add-lines";
import { classesOf } from "./script-places";

/** One place in a stylesheet where a value stands that is to become another. `at`: where `from` starts in the text. `was`, `now`: as the report names them. */
export interface Place {
  file: string;
  at: number;
  line: number;
  from: string;
  to: string;
  was: string;
  now: string;
}

/** A stylesheet by its ending, also one that the project's own build step makes into CSS (0246). */
export const SHEET = /\.(css|scss|less|pcss)$/;
/** A stylesheet whose classes get a name of their own in each file. */
export const MODULE = /\.module\.(css|scss|less|pcss)$/;
/** A stylesheet's text with its comments blanked out, at their own length, so every place keeps its number. In Sass and Less a line can be one. */
export const uncommented = (file: string, text: string): string =>
  text.replace(/\.(scss|less)$/.test(file) ? /\/\*[\s\S]*?\*\/|(?<![:\w])\/\/[^\n]*/g : /\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, " "));

/** A value of a stylesheet as the report names it: a token by its name. */
export const named = (css: string): string => css.replace(/^var\((--[\w-]+)\)$/, "$1");

/**
 * Where a stylesheet has a value that is to become another (0037, 0088), outside comments. `from` and `to` are as a stylesheet says them.
 * A token is found as `var(--name)` with no fallback, and for another token only its name changes. A plain value is found as a word of its
 * own in the value of a declaration whose property can set one of `fields`: its name has the first word of the field's name in it, or it
 * is a custom property. Whether a place is the right one is not decided here.
 */
export function placesOf(file: string, text: string, from: string, to: string, fields: string[] = []): Place[] {
  const bare = uncommented(file, text);
  const [token, next] = [from, to].map((value) => /^var\(--([\w-]+)\)$/.exec(value)?.[1]);
  const uses = token ? new RegExp(`var\\(\\s*--${token}\\s*\\)`, "g") : new RegExp(`(?<![\\w.#%-])${from.replace(/[^\w-]/g, "\\$&")}(?![\\w.%-])`, "gi");
  return [...bare.matchAll(uses)].flatMap((use) => {
    const [at, was, now] = token && next ? [use.index + use[0].indexOf("--") + 2, token, next] : [use.index, use[0], to];
    const head = bare.slice(Math.max(...["{", ";", "}"].map((end) => bare.lastIndexOf(end, at))) + 1, at);
    const property = head.slice(0, head.indexOf(":")).trim();
    const can = head.includes(":") && bare[at + bare.slice(at).search(/[{;}]/)] !== "{" && (property.startsWith("--") || fields.some((field) => property.includes(field.split("-")[0]!)));
    return token || can ? [{ file, at, line: bare.slice(0, at).split("\n").length, from: was, to: now, was: named(from), now: named(to) }] : [];
  });
}

/** The text with these places changed. Nothing else in it is touched. */
export const withSwaps = (text: string, places: Place[]): string =>
  [...places].sort((a, b) => b.at - a.at).reduce((now, place) => now.slice(0, place.at) + place.to + now.slice(place.at + place.from.length), text);

/**
 * Of the project's stylesheets in a component's bundle, those that style this component alone, as far as the project shows, and for each other one
 * why that is not shown. A stylesheet is the component's alone where it lies in the setup file's folder, the component's own file is the
 * only file of the TypeScript project that names it, that file exports nothing but the component (another component there may use the
 * same classes), and no other stylesheet the project uses names its path (to build on it). Anything less, and a change in it reaches
 * something the trial did not render. A file uses a stylesheet however it takes it: an import, a require, an import() or a re-export.
 * So what counts is its path in a string, anywhere in the file: where the tool cannot tell who uses a stylesheet, it is not the component's own.
 * That holds for a path it cannot resolve too, in a file or in a stylesheet.
 */
export function ownSheets(project: Project, sheets: string[], file: string, exportName?: string, sheet?: string): { own: string[]; others: Map<string, string> } {
  const [checker, importers] = [project.program.getTypeChecker(), new Map<string, string[]>()];
  const short = (full: string) => path.relative(project.root, full).split(path.sep).join("/");
  for (const source of project.program.getSourceFiles()) {
    if (source.isDeclarationFile) continue;
    const named = (node: ts.Node): void => {
      if (ts.isStringLiteralLike(node) && SHEET.test(node.text)) {
        const sheet = path.resolve(path.dirname(source.fileName), node.text);
        if (!importers.get(sheet)?.includes(short(source.fileName))) importers.set(sheet, [...(importers.get(sheet) ?? []), short(source.fileName)]);
      }
      ts.forEachChild(node, named);
    };
    named(source);
  }
  // The stylesheet the setup says is a component's own where its file imports none (0255) is imported by it.
  ((own) => own && importers.set(own, [...(importers.get(own) ?? []), file]))(sheet && path.resolve(project.root, sheet.replace("{file}", file.replace(/\.[^./]+$/, ""))));
  // The stylesheets each stylesheet names, by their paths: `@import`, `composes ... from`, `@value ... from`.
  const builds = [...importers.keys()].map((sheet) => [sheet, existsSync(sheet) ? [...readFileSync(sheet, "utf8").matchAll(/["'(]([^"'()\n]+\.(?:css|scss|less|pcss))["')]|@(?:use|forward|import)\s+["']([^"'\n]+)["']/g)].map((hit) => path.resolve(path.dirname(sheet), hit[1] ?? `${hit[2]}${path.extname(sheet)}`)) : []] as const);
  // What the component's file exports as a value besides the component that is rendered, each thing once: a name and a default for one thing are one.
  const source = project.program.getSourceFile(path.resolve(project.root, file));
  const module = source && checker.getSymbolAtLocation(source);
  const real = (one: ts.Symbol) => (one.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(one) : one);
  const exported = (module ? checker.getExportsOfModule(module) : []).filter((one) => real(one).flags & ts.SymbolFlags.Value);
  const rendered = exported.find((one) => one.name === exportName) ?? exported[0];
  // A text, a number or true/false beside the component is styled by nothing (0091).
  const plain = (one: ts.Symbol) => Boolean(checker.getTypeOfSymbol(real(one)).flags & (ts.TypeFlags.StringLike | ts.TypeFlags.NumberLike | ts.TypeFlags.BooleanLike));
  // What the component is only a wrapper of (`forwardRef(Plain)`) is the component itself (0244).
  const within = new Set<ts.Symbol>();
  const unwrap = (node: ts.Node | undefined): void => {
    if (!node) return;
    if (ts.isCallExpression(node)) return unwrap(node.arguments[0]);
    if (ts.isAsExpression(node) || ts.isParenthesizedExpression(node) || ts.isSatisfiesExpression(node)) return unwrap(node.expression);
    const at = ts.isIdentifier(node) ? checker.getSymbolAtLocation(node) : undefined;
    if (!at || within.has(real(at))) return;
    within.add(real(at));
    const said = real(at).valueDeclaration;
    if (said && ts.isVariableDeclaration(said)) unwrap(said.initializer);
  };
  const declared = rendered && real(rendered).valueDeclaration;
  if (declared && ts.isVariableDeclaration(declared)) unwrap(declared.initializer);
  const beside = [...new Map(exported.filter((one) => (!rendered || real(one) !== real(rendered)) && !within.has(real(one)) && !plain(one)).map((one) => [real(one), one.name])).values()];
  const [own, others] = [[] as string[], new Map<string, string>()];
  // The class names of a plain stylesheet are the page's: another file that has one in a string may be styled by it (0173).
  const shares = (full: string): string | undefined => {
    const text = MODULE.test(full) || !existsSync(full) ? "" : readFileSync(full, "utf8");
    if (text.includes("#{") || text.includes("@{")) return "it makes class names of its own, and who uses them cannot be told";
    const names = new Set(full.endsWith(".css") ? classesOf("", text).keys() : rulesIn(full, text).flatMap(({ selector }) => [...selector.matchAll(/\.((?:\\.|[\w-])+)/g)].map((hit) => hit[1]!)));
    if (!names.size) return undefined;
    for (const other of project.program.getSourceFiles()) {
      if (other.isDeclarationFile || short(other.fileName) === file) continue;
      const hit = [...other.text.matchAll(/(["'`])((?:(?!\1)[^\\\n])*)\1/g)].flatMap((one) => one[2]!.split(/\s+/)).find((word) => names.has(word));
      if (hit !== undefined) return `${short(other.fileName)} has its class ${hit}`;
    }
    return undefined;
  };
  for (const sheet of sheets) {
    const full = path.resolve(project.root, sheet);
    // A path the tool cannot resolve to a file (an alias, a package) that ends in the stylesheet's file name may be this stylesheet: it counts.
    const loose = (named: string) => !existsSync(named) && path.basename(named) === path.basename(full);
    const guess = (paths: readonly string[]) => (paths.some(loose) ? " (by a path that was not found; it ends in this file name)" : "");
    const takers = [...importers].filter(([named]) => named === full || loose(named));
    const from = takers.flatMap(([, files]) => files).filter((one) => one !== file);
    const built = builds.find(([other, names]) => other !== full && names.some((named) => named === full || loose(named)));
    const why = short(full).startsWith("..") || path.isAbsolute(short(full)) ? "it is outside the folder of dsc.config.json"
      : from.length || !importers.has(full) ? `${from.join(" and ") || "no file of the project"} imports it, not ${file}${importers.get(full)?.includes(file) ? " alone" : ""}${guess(takers.map(([named]) => named))}`
      : beside.length ? `${file} also exports ${beside.join(", ")}, which it may style`
        : built ? `${short(built[0])} names it, to build on it${guess(built[1])}` : shares(full);
    if (why === undefined) own.push(sheet);
    else others.set(sheet, why);
  }
  return { own, others };
}
