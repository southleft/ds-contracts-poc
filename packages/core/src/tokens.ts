// What a token is worth on each side (0161): code's custom property and Figma's variable, mode by mode. The contract names tokens and
// holds no value, so a value has two sides and a last agreed copy of its own, kept beside the contracts' ones.
import { tokenOf, worth } from "./figma-look";
import type { FigmaSet } from "./figma";
import { canon, color, num, px } from "./look";
import type { FigmaFile, FigmaVariable, RawLayer, RawToken, Rgba } from "./look";

/** The mode a look has at rest: code with no theme set, and the first mode of a variable's collection. */
export const FIRST_MODE = "default";
/** The last agreed value of each token, by its name and the mode. */
export type TokenBase = Record<string, Record<string, string>>;
/** What each token of code's is worth, by the mode and the token's name. */
export type CodeTokens = Record<string, Record<string, RawToken>>;

export interface TokenDecision {
  token: string;
  mode: string;
  /** The variable that stands for the token. */
  variable: FigmaVariable;
  /** What each side says it is worth. Figma has none where its collection has no such mode yet. */
  code: string;
  figma?: string;
  base?: string;
  /** "match", the side the value is to be written to, or "conflict": both changed, or the two never agreed. */
  result: "match" | "code" | "figma" | "conflict";
  /** --prefer named the side. */
  settled?: boolean;
  /** The value as the variable takes it, where it goes to Figma. */
  raw?: Rgba | number | string;
  /** Why the variable cannot be written: it takes its value from this other one. */
  alias?: string;
}

export interface TokenInput {
  /** The tokens the contracts of the run name, each with the fields it is named for. */
  used: Map<string, Set<string>>;
  code: CodeTokens;
  file: FigmaFile;
  base: TokenBase;
  /** The sets of the run: a variable one of their layers is bound to comes before another of the same name. */
  sets: FigmaSet[];
  /** The tool's own collection: a mode it lacks is added to it, and to no other. */
  collection?: string;
  /** Tokens whose variables this run made: code's value in every mode is theirs. */
  made: Set<string>;
  prefer?: "code" | "figma";
}

/** The variables the layers of these sets are bound to. */
function boundIn(sets: FigmaSet[]): Set<string> {
  const ids = new Set<string>();
  const walk = (layer: RawLayer | undefined): void => {
    for (const id of Object.values(layer?.bound ?? {})) if (typeof id === "string") ids.add(id);
    layer?.children.forEach(walk);
  };
  for (const set of sets) for (const variant of set.variants) walk(variant.layer);
  return ids;
}

/** What a variable is worth in a mode, in the words a contract has for a plain value. `percent`: it gives a layer its opacity, which counts to 100 in Figma. */
function figmaText(file: FigmaFile, variable: FigmaVariable, mode: string, type: RawToken["type"], percent: boolean): string | undefined {
  const at = mode === FIRST_MODE ? variable.modes?.[0] : variable.modes?.find((one) => one.name === mode);
  const value = at?.value;
  if (value === undefined) return undefined;
  if (typeof value === "object") return type === "color" ? color({ r: value.r * 255, g: value.g * 255, b: value.b * 255, a: value.a }) : undefined;
  if (typeof value === "string") return type === "family" ? canon(value) : undefined;
  if (typeof value === "boolean") return undefined;
  return type === "length" ? px(value) : type === "number" ? num(percent ? value / 100 : value) : undefined;
}

/**
 * What is to be done about each token's value, in each mode code has. A side that changed since the last agreed value gives it to the
 * other. Where both changed, or nothing was ever agreed, nothing is decided until --prefer names the side: the first run in a file that
 * has variables already may meet another system's variable of the same name (0072). `left`: what cannot be compared, each once.
 */
export function tokenDecisions(input: TokenInput): { decisions: TokenDecision[]; left: string[] } {
  const { code, file, base } = input;
  const [rest, bound, lacking, decisions] = [code[FIRST_MODE] ?? {}, boundIn(input.sets), new Map<string, string[]>(), [] as TokenDecision[]];
  const byId = new Map(file.variables.map((one) => [one.id, one]));
  const own = (variable: FigmaVariable) => input.collection !== undefined && variable.collection === input.collection;
  const further = Object.keys(code).filter((mode) => mode !== FIRST_MODE);
  /** The variable a token of code's stands for, of the kind its value is (0152). */
  const variableOf = (token: string): FigmaVariable | undefined => {
    const type = worth(rest[token])?.type;
    const named = type === undefined ? [] : file.variables.filter((one) => one.type === type && one.modes?.length && tokenOf(one) === token);
    return named.find((one) => bound.has(one.id)) ?? named.find(own) ?? named[0];
  };
  const tokens = new Map([...input.used].flatMap(([token, fields]) => (variableOf(token) ? [[token, fields] as const] : [])));
  const add = (variable: FigmaVariable | undefined) => {
    const token = variable && tokenOf(variable);
    if (token !== undefined && !tokens.has(token) && variableOf(token) === variable) tokens.set(token, new Set());
  };
  // What a variable takes its value from is compared too, where code has a token for it: the change is made there, and the alias follows.
  for (const token of tokens.keys()) for (const mode of variableOf(token)!.modes!) if (mode.alias !== undefined) add(byId.get(mode.alias));
  // A mode that is added gives every variable of the collection a value in it. So every one code has a token for gets code's.
  const bare = file.variables.filter((one) => own(one) && further.some((mode) => !one.modes?.some((at) => at.name === mode)));
  if (bare.length) bare.forEach(add);

  for (const [token, fields] of [...tokens].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const [variable, kind] = [variableOf(token)!, rest[token]!];
    // A token no contract of the run names says no field: a number that is a hundred times code's is an opacity.
    const first = variable.modes![0]!.value;
    const percent = fields.has("opacity") || (!fields.size && kind.type === "number" && typeof first === "number" && num(first / 100) === num(Number(worth(kind)?.raw)));
    for (const mode of [FIRST_MODE, ...further]) {
      const mine = worth(code[mode]![token]);
      if (!mine || mine.type !== variable.type) continue;
      const there = mode === FIRST_MODE ? variable.modes![0] : variable.modes!.find((one) => one.name === mode);
      if (!there && !own(variable)) {
        const key = `the collection "${variable.collection}" has no mode named "${mode}"`;
        lacking.set(key, [...(lacking.get(key) ?? []), token]);
        continue;
      }
      const [said, theirs, agreed] = [canon(mine.text), figmaText(file, variable, mode, kind.type, percent), base[token]?.[mode]];
      // A value of another kind than code's (a variable that holds a word) has no comparison.
      if (there && theirs === undefined) continue;
      const result: TokenDecision["result"] = said === theirs ? "match"
        : theirs === undefined || input.made.has(token) ? "figma"
        : input.prefer !== undefined && said !== agreed && theirs !== agreed ? (input.prefer === "code" ? "figma" : "code")
        : agreed === theirs ? "figma" : agreed === said ? "code" : "conflict";
      decisions.push({
        token, mode, variable, code: said, result, ...(theirs === undefined ? {} : { figma: theirs }), ...(agreed === undefined ? {} : { base: agreed }),
        ...(result !== "match" && theirs !== undefined && !input.made.has(token) && said !== agreed && theirs !== agreed && input.prefer !== undefined ? { settled: true } : {}),
        ...(result === "figma" ? { raw: typeof mine.raw === "number" && percent ? Number(num(mine.raw * 100)) : mine.raw } : {}),
        ...(there?.alias === undefined ? {} : { alias: byId.get(there.alias)?.name ?? "a variable of another file" }),
      });
    }
  }
  return { decisions, left: [...lacking].sort().map(([why, names]) => `${names.length} ${names.length === 1 ? "token is" : "tokens are"} not compared there: ${why} (${names.join(", ")})`) };
}

/** The last agreed values, moved forward by what matches now. */
export function nextTokens(base: TokenBase, decisions: TokenDecision[]): TokenBase {
  const next: TokenBase = JSON.parse(JSON.stringify(base));
  for (const d of decisions) if (d.result === "match") (next[d.token] ??= {})[d.mode] = d.code;
  return next;
}
