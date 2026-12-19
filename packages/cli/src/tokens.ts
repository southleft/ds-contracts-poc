// The values of tokens (0161): code's custom properties and Figma's variables, kept in step mode by mode. Once for a run, not once a
// component. What is to be done is decided in core. Here it is read, written, and said.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { FIRST_MODE, canon, nextTokens, num, pxOf, tokenDecisions, tokenText } from "@dsc/core";
import type { CodeTokens, FigmaFile, FigmaSet, RawToken, TokenBase, TokenDecision } from "@dsc/core";
import type { Config } from "./config";
import { cssValue } from "./react/write-props";

/** What a run says of the tokens' values. `did`: what was written, or in a run that writes nothing what would be. `open`: how many still differ, which ends the command with code 1. */
export interface TokenReport {
  said: string[];
  did: string[];
  left: string[];
  open: number;
}
export interface Holding {
  config: Config;
  used: Map<string, Set<string>>;
  code: CodeTokens;
  file: FigmaFile;
  sets: FigmaSet[];
  made: Set<string>;
  prefer?: "contract" | "code" | "figma";
  /** status compares, sync tries and says what would be written, apply writes it. */
  mode: "status" | "sync" | "apply";
  /** Reads the tokens of a page that has this one again, with other texts for these stylesheets. Undefined where it did not render that way. */
  retry(token: string, texts: Record<string, string>): Promise<CodeTokens | undefined>;
  /** Gives variables their new values. Left out where Figma is only read. */
  write?(writes: TokenDecision[]): Promise<{ refused: { at: number; why: string }[]; file: FigmaFile }>;
}

/** A variable that stands at a family the setup file has Figma draw as another (0268): it was made before the setup said so. */
export const drawnAs = (family: string, to: string) => `${family}, which the setup file has Figma draw as ${to}`;

const fileOf = (config: Config) => path.join(config.root, config.contracts, ".base", "tokens.json");
const shortOf = (config: Config) => path.posix.join(config.contracts, ".base", "tokens.json");

function load(config: Config): TokenBase {
  if (!existsSync(fileOf(config))) return {};
  try {
    const raw = JSON.parse(readFileSync(fileOf(config), "utf8")) as { tokens?: TokenBase };
    if (typeof raw.tokens === "object" && raw.tokens !== null) return raw.tokens;
  } catch {
    // Said below: a file that cannot be read is not written over.
  }
  throw new Error(`${shortOf(config)} cannot be read. It holds the last agreed values of the tokens. Put it right, or remove it to start from none`);
}
const sorted = <T>(bag: Record<string, T>): [string, T][] => Object.entries(bag).sort(([a], [b]) => (a < b ? -1 : 1));
const format = (base: TokenBase): string => `${JSON.stringify({ base: 1, tokens: Object.fromEntries(sorted(base).map(([token, modes]) => [token, Object.fromEntries(sorted(modes))])) }, null, 2)}\n`;

/** A declaration of a token with a plain value. `at`: where the value starts in the text. */
interface Declared {
  file: string;
  at: number;
  line: number;
  value: string;
}
/** Every declaration of a custom property in a stylesheet, outside comments. */
function declarations(file: string, text: string, token: string): Declared[] {
  const bare = text.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, " "));
  const name = token.replace(/[^\w-]/g, "\\$&").replace(/\\/g, "\\\\");
  return [...bare.matchAll(new RegExp(`(?<![\\w-])--${name}(\\s*:\\s*)([^;{}]*?)(?=\\s*(?:!important\\s*)?[;}])`, "g"))].map((hit) => {
    const at = hit.index + hit[0].length - hit[2]!.length;
    return { file, at, line: bare.slice(0, at).split("\n").length, value: text.slice(at, at + hit[2]!.length) };
  });
}

/** A new value as this declaration would say it: in the unit it has, and for a font as the first of the families it lists. Undefined: its value is no plain one. */
function restated(old: string, kind: RawToken, was: string, next: string): string | undefined {
  if (/\b(var|calc|env|min|max|clamp|color-mix|light-dark)\(/.test(old)) return undefined;
  if (kind.type === "family") {
    const [first = "", ...rest] = old.split(",");
    const family = cssValue("font-family", next);
    return family && first.trim() ? [family, ...rest].join(",") : undefined;
  }
  if (kind.type === "color") return cssValue("color", next);
  const [, n, unit] = /^(-?[\d.]+)([a-z]*)$/i.exec(old) ?? [];
  const [from, to] = kind.type === "length" ? [pxOf(was), pxOf(next)] : [Number(was), Number(next)];
  if (n === undefined || from === undefined || to === undefined) return undefined;
  if (kind.type === "number") return num(to);
  // A length in another unit stays in it, where what it is worth now says how much one of it is.
  return unit && unit !== "px" && Number(n) !== 0 && from !== 0 ? `${Number(((to / from) * Number(n)).toFixed(4))}${unit}` : cssValue("width", next) ?? `${num(to)}px`;
}

const named = (d: Pick<TokenDecision, "token" | "mode">) => `{${d.token}}${d.mode === FIRST_MODE ? "" : ` in ${d.mode}`}`;
const worthOf = (code: CodeTokens, d: Pick<TokenDecision, "token" | "mode">) => ((text) => (text === undefined ? undefined : canon(text)))(tokenText(code[d.mode] ?? {}, d.token));

/**
 * Writes one new value into code's stylesheets: the one declaration whose change gives this token its new value in this mode, and gives no
 * other token and no other mode another value but one that is wanted too. Each place is tried in a render; none is guessed. Hands back the
 * place, or why there is none.
 */
async function declare(h: Holding, d: TokenDecision, wanted: Map<string, string>, texts: Map<string, string>, code: CodeTokens): Promise<{ place: Declared; now: string; code: CodeTokens } | string> {
  const all = h.config.code.styles.flatMap((file) => declarations(file, texts.get(file)!, d.token));
  if (!all.length) return "no stylesheet named under code.styles declares it";
  const plain = all.flatMap((place) => ((now) => (now === undefined ? [] : [{ place, now }]))(restated(place.value, code[d.mode]![d.token]!, worthOf(code, d)!, d.figma!)));
  if (!plain.length) return `its value is made of other ones (${all[0]!.value}, ${all[0]!.file} line ${all[0]!.line})`;
  const open = plain.filter(({ place }) => !h.config.code.built.includes(place.file));
  if (!open.length) return `${plain[0]!.place.file} is made by a build, so its source is to be changed`;
  let moved: string[] = [];
  for (const { place, now } of open) {
    const text = texts.get(place.file)!;
    const changed = text.slice(0, place.at) + now + text.slice(place.at + place.value.length);
    const seen = await h.retry(d.token, { ...Object.fromEntries(texts), [place.file]: changed });
    if (!seen || worthOf(seen, d) !== d.figma) continue;
    // Another component's page may have tokens this one's has not. They stay as they were read.
    const got = Object.fromEntries(Object.entries(code).map(([mode, tokens]) => [mode, { ...tokens, ...seen[mode] }]));
    moved = Object.keys(code).flatMap((mode) => Object.keys(code[mode]!).flatMap((token) => {
      const now = worthOf(got, { token, mode });
      return now === worthOf(code, { token, mode }) || now === wanted.get(named({ token, mode })) ? [] : [named({ token, mode })];
    }));
    if (moved.length) continue;
    texts.set(place.file, changed);
    return { place, now, code: got };
  }
  return moved.length ? `a change of its declaration would also change ${moved.slice(0, 3).join(", ")}${moved.length > 3 ? ` and ${moved.length - 3} more` : ""}` : "no one declaration of it under code.styles gives it that value";
}

/** Holds the values of the run's tokens against each other, and with `apply` writes what one side changed to the other. `code`: whether a stylesheet was changed, `file`: Figma's variables as they then are. */
export async function holdTokens(h: Holding): Promise<TokenReport & { changed: boolean; code: CodeTokens; file: FigmaFile }> {
  const [trying, apply] = [h.mode !== "status", h.mode === "apply"];
  const base = load(h.config);
  const prefer = h.prefer === "contract" ? undefined : h.prefer;
  const stale = (d: TokenDecision) => Object.entries(h.config.figma.fonts).some(([from, to]) => d.figma === drawnAs(from, to));
  // A family read back is one of those the setup draws as its stand-in: where code's is another of them, it is code's (0402).
  const shared = (d: TokenDecision, to = h.config.figma.fonts) => d.figma !== undefined && d.figma !== d.code && to[d.figma] !== undefined && to[d.figma] === to[d.code];
  const decide = (code: CodeTokens, file: FigmaFile, agreed = base) => ((got) => ({ ...got, decisions: got.decisions.map((d) => (stale(d) ? { ...d, result: "figma" as const, raw: d.code } : shared(d) ? { ...d, figma: d.code, result: "match" as const } : d)) }))(
    tokenDecisions({ used: h.used, code, file, base: agreed, sets: h.sets, made: h.made, ...(h.config.figma.collection === undefined ? {} : { collection: h.config.figma.collection }), ...(prefer ? { prefer } : {}) }));
  const first = decide(h.code, h.file);
  let [{ decisions }, code, file, changed] = [first, h.code, h.file, false];
  const [lines, done, hand] = [[] as string[], new Set<string>(), new Map<string, string>()];

  const [toCode, toFigma] = (["code", "figma"] as const).map((side) => decisions.filter((d) => d.result === side)) as [TokenDecision[], TokenDecision[]];
  // Into code, one at a time, so that each is proved by itself. A trial writes nothing: a run without --apply says what would be written.
  const texts = new Map(h.config.code.styles.flatMap((name) => ((full) => (existsSync(full) ? [[name, readFileSync(full, "utf8")] as const] : []))(path.join(h.config.root, name))));
  const was = new Map(texts);
  const wanted = new Map(toCode.map((d) => [named(d), d.figma!]));
  for (const d of trying ? toCode : []) {
    // One that follows another token was given its value with that one.
    if (worthOf(code, d) === d.figma) { done.add(named(d)); continue; }
    const got = await declare(h, d, wanted, texts, code);
    if (typeof got === "string") { hand.set(named(d), got); continue; }
    code = got.code;
    done.add(named(d));
    lines.push(`${got.place.file}: ${apply ? "now gives" : "give"} --${d.token}${d.mode === FIRST_MODE ? "" : ` (${d.mode})`} ${got.now} in place of ${got.place.value} (line ${got.place.line})`);
  }
  if (apply) {
    for (const [name, text] of texts) {
      const full = path.join(h.config.root, name);
      // Counted in the text they were proved on: a file changed since is left alone.
      if (text === was.get(name) || readFileSync(full, "utf8") !== was.get(name)) continue;
      writeFileSync(full, text);
      changed = true;
    }
  }
  // Into Figma, all in one request. One that takes its value from another variable is not written: it follows, or a person changes it.
  const sent = toFigma.filter((d) => d.alias === undefined);
  for (const d of toFigma) if (d.alias !== undefined) hand.set(named(d), `its variable takes its value from "${d.alias}"`);
  if (h.write && apply && sent.length) {
    const got = await h.write(sent);
    file = got.file;
    for (const { at, why } of got.refused) hand.set(named(sent[at]!), `Figma refused it (${why})`);
  }
  for (const d of trying && h.write ? sent : []) {
    if (hand.has(named(d))) continue;
    done.add(named(d));
    lines.push(`Figma: ${apply ? `the variable "${d.variable.name}" is now` : `give the variable "${d.variable.name}"`} ${h.config.figma.fonts[d.code] ?? d.code}${d.mode === FIRST_MODE ? "" : ` in ${d.mode}`}${d.figma === undefined ? "" : ` in place of ${d.figma}`}`);
  }

  // Decided once more from what both sides then have: what agrees now is what is recorded.
  const after = apply ? decide(code, file).decisions : decisions;
  const next = format(nextTokens(base, after));
  const recorded = existsSync(fileOf(h.config)) ? readFileSync(fileOf(h.config), "utf8") : format({});
  if (apply && next !== recorded) {
    mkdirSync(path.dirname(fileOf(h.config)), { recursive: true });
    writeFileSync(fileOf(h.config), next);
  }
  const said: string[] = [];
  const open = after.filter((d) => d.result !== "match");
  for (const d of open) {
    const why = hand.get(named(d));
    const state = `${named(d)}: code has ${d.code}, Figma has ${d.figma ?? `no mode named ${d.mode}`}`;
    const next = d.result === "conflict"
      ? d.base === undefined
        ? `They have not agreed on it before, so nothing is written. dsc sync --apply --prefer code or --prefer figma settles it`
        : `Conflict: both changed (last agreed: ${d.base}). dsc sync --apply --prefer code or --prefer figma settles it`
      : `${d.settled ? "Settled" : "Changed"} ${d.settled ? `for ${d.result === "code" ? "Figma" : "code"} by --prefer` : `in ${d.result === "code" ? "Figma" : "code"}`}${why !== undefined ? `. By hand, in ${d.result === "code" ? "code" : "Figma"}: ${why}` : done.has(named(d)) && !apply ? `; sync writes it to ${d.result === "code" ? "code" : "Figma"}` : ""}`;
    said.push(`${state}. ${next}.`);
  }
  return { said, did: lines, left: first.left, open: open.length, changed, code, file };
}
