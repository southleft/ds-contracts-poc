// A declaration for what no change of a value gives (0241): which rule of a component's own stylesheets counts in which combinations, and
// where a line or a rule goes. As for a value (swap.ts), whether it is right is not decided here. A render decides it.
import path from "node:path";
import type { LineWanted } from "@dsc/core";
import { sets } from "./script-places";
import { MODULE, named, uncommented, type Place } from "./swap";

/** A rule of a stylesheet. `selector`: with the rules around it in it. `put`: where a declaration is added, and whether the one before it lacks its end. */
interface Sheeted {
  file: string;
  line: number;
  end: number;
  selector: string;
  said: string;
  lines: { name: string; at: number; line: number; value: string }[];
  put: number;
  open: boolean;
  /** On one line, or with this much room before each declaration. */
  room?: string;
  /** It stands in another rule. */
  inner: boolean;
}

/** The rules of a stylesheet that count at any width: none in a media or a container query, in keyframes or a font. */
export function rulesIn(file: string, text: string): Sheeted[] {
  // What stands in quotes is no sign of a rule, nor are the brackets around a name that Sass or Less puts together.
  const bare = uncommented(file, text).replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|[#@]\{[^{}\n]*\}/g, (one) => one.replace(/[^\n]/g, " "));
  const found: Sheeted[] = [];
  const open: { rule?: Sheeted; selector: string; off: boolean }[] = [];
  let from = 0;
  const declare = (to: number, ended: boolean) => {
    const [rule, hit] = [open.at(-1)?.rule, /^(\s*)([\w-]+)(\s*:\s*)(\S[\s\S]*?)\s*$/.exec(bare.slice(from, to))];
    // What a mixin says in a rule speaks over the lines before it (0246).
    if (rule && ended && /^\s*(@|\.[\w-]+\()/.test(bare.slice(from, to))) [rule.put, rule.open, rule.room] = [to + 1, false, rule.room ?? /\n([ \t]*)\S/.exec(bare.slice(from, to))?.[1]];
    if (!rule || !hit) return;
    const at = from + hit[1]!.length + hit[2]!.length + hit[3]!.length;
    rule.lines.push({ name: hit[2]!, at, line: bare.slice(0, at).split("\n").length, value: text.slice(at, at + hit[4]!.length) });
    [rule.put, rule.open] = [ended ? to + 1 : at + hit[4]!.length, !ended];
    rule.room = hit[1]!.includes("\n") ? hit[1]!.slice(hit[1]!.lastIndexOf("\n") + 1) : undefined;
  };
  for (let at = 0; at < bare.length; at++) {
    const sign = bare[at];
    if (sign === "\\") at++;
    else if (sign === ";") (declare(at, true), (from = at + 1));
    else if (sign === "{") {
      const [around, said] = [open.at(-1), uncommented(file, text.slice(from, at)).trim()];
      const [lead, above] = [from + (/^\s*/.exec(bare.slice(from, at))?.[0].length ?? 0), around?.selector ?? ""];
      if (said.startsWith("@")) open.push({ selector: above, off: (around?.off ?? false) || !/^@layer\b/.test(said) });
      else {
        const selector = above === "" ? said : said.includes("&") ? cut(said, /,/).map((one) => (/&[\w-]/.test(one) ? cut(above, /,/).map((outer) => one.replace(/&/g, outer)).join(", ") : one.replace(/&/g, `:is(${above})`))).join(", ") : `:is(${above}) ${said}`;
        const rule: Sheeted = { file, line: bare.slice(0, lead).split("\n").length, end: at + 1, selector, said, lines: [], put: at + 1, open: false, inner: above !== "" };
        open.push({ rule, selector, off: around?.off ?? false });
      }
      from = at + 1;
    } else if (sign === "}") {
      declare(at, false);
      const one = open.pop();
      from = at + 1;
      if (one?.rule && !one.off) found.push(Object.assign(one.rule, { end: at + 1 }));
    }
  }
  return found.sort((a, b) => a.put - b.put);
}

/** An element as a selector meets it, and the combination it is in. */
interface Met {
  tag: string;
  classes: string[];
  attrs?: Record<string, string>;
}
interface Where {
  /** The attributes the setup says a state is marked with (0144), by state. */
  marks?: Record<string, string>;
  state: string;
  values: Record<string, string>;
  all: Met[];
  /** The parts in the component's own element. */
  rest?: Met[];
}
const DEEP = "\\((?:[^()]|\\((?:[^()]|\\((?:[^()]|\\([^()]*\\))*\\))*\\))*\\)";
const PIECE = new RegExp(`::?[\\w-]+(?:${DEEP})?|\\.(?:\\\\.|[\\w-])+|\\[[^\\]]*\\]|#(?:\\\\.|[\\w-])+|\\*|[a-zA-Z][\\w-]*`, "g");
/** A text cut at a sign that stands outside brackets. */
function cut(text: string, at: RegExp): string[] {
  const parts = [""];
  let deep = 0;
  for (const sign of text) {
    deep += "([".includes(sign) ? 1 : ")]".includes(sign) ? -1 : 0;
    if (deep === 0 && at.test(sign)) parts.push("");
    else parts[parts.length - 1] += sign;
  }
  return parts.map((one) => one.trim()).filter(Boolean);
}
export const STATED: Record<string, (state: string) => boolean> = {
  // A press is read with hover on as well.
  ":hover": (state) => state === "hover" || state === "active",
  ":active": (state) => state === "active",
  ":focus-visible": (state) => state === "focus-visible", ":focus": (state) => state === "focus-visible", ":focus-within": (state) => state === "focus-visible",
  ":disabled": (state) => state === "disabled", "[disabled]": (state) => state === "disabled", ":enabled": (state) => state !== "disabled",
};
const plainly = (text: string) => text.replace(/[^a-z0-9]/gi, "").toLowerCase();
/** Whether a selector is for an element in a combination. Undefined: it cannot be told from what the reader knows. */
export function meets(selector: string, it: Met, where: Where): boolean | undefined {
  const any = (all: (boolean | undefined)[]) => (all.includes(true) ? true : all.includes(undefined) ? undefined : false);
  const every = (all: (boolean | undefined)[]) => (all.includes(false) ? false : all.includes(undefined) ? undefined : true);
  const one = (piece: string, at: Met): boolean | undefined => {
    if (piece === "*") return true;
    if (piece.startsWith(".")) return at.classes.includes(piece.slice(1).replace(/\\(.)/g, "$1"));
    const marked = Object.entries(where.marks ?? {}).find(([, mark]) => mark === piece)?.[0];
    if (marked) return STATED[`:${marked}`]?.(where.state);
    if (STATED[piece]) return STATED[piece](where.state);
    const call = /^:(not|is|where)\(([\s\S]*)\)$/.exec(piece);
    if (call) return ((hit) => (call[1] === "not" && hit !== undefined ? !hit : hit))(meets(call[2]!, at, where));
    const holds = /^:has\(([\s\S]*)\)$/.exec(piece);
    if (holds) return any((where.rest ?? []).map((other) => meets(holds[1]!, other, where)));
    // An attribute as the element has it (0244). Where the reader gave none: one a script sets to say an option or a prop that is on. Any other cannot be told.
    const asks = /^\[((?:data|aria)-[\w-]+|role|type|open|checked)(?:(=)"?'?([^"'\]]*)"?'?)?\]$/.exec(piece);
    if (asks && at.attrs) return at.attrs[asks[1]!] !== undefined && (!asks[2] || at.attrs[asks[1]!] === asks[3]);
    const said = /^\[(?:data-|aria-)?([\w-]+)(?:="?([^"\]]*)"?)?\]$/.exec(piece);
    const value = said && Object.entries(where.values).find(([name]) => plainly(name) === plainly(said[1]!))?.[1];
    if (value) return plainly(value) === plainly(said![2] ?? "true");
    return /^[a-z]/i.test(piece) ? at.tag === piece.toLowerCase() : piece.startsWith("::") ? false : undefined;
  };
  return any(cut(selector, /,/).map((each) => {
    const steps = cut(each, /[\s>+~]/).map((step) => step.match(PIECE) ?? []);
    const own = every((steps.pop() ?? []).map((piece) => one(piece, it)));
    return every([own, ...steps.map((step) => any(where.all.map((at) => every(step.map((piece) => one(piece, at))))))]);
  }));
}

/** Each combination, with the elements of its parts. */
export type Seen = Map<string, { state: string; values: Record<string, string>; parts: Map<string, Met> }>;

/** Whether a combination is one asked for in another state: there a rule of its own can speak over what is said for all of them, and the render decides (0244). */
export const besides = (asked: LineWanted, seen: Seen): ((cell: string) => boolean) => {
  const its = (cell: string) => JSON.stringify(Object.entries(seen.get(cell)?.values ?? {}).sort());
  const forms = new Set(asked.cells.map(its));
  return (cell) => forms.has(its(cell));
};

/** A place that adds a line to a rule, or a rule. `rule`: the rule, as the report names it. */
export interface Added extends Place {
  rule?: string;
  after?: true;
}
type Lines = [property: string, value: string][];
/** What is to be said in a rule that is there, or in a new one after it. */
export interface Put {
  rule: Sheeted;
  selector?: string;
  lines: Lines;
}

/** The places of what is to be said: one for each value that is there, and one for what is added to a rule. */
export function placesFor(puts: Put[]): Added[] {
  const by = new Map<string, Put>();
  for (const put of puts) ((key) => by.set(key, { ...put, lines: [...new Map([...(by.get(key)?.lines ?? []), ...put.lines])] }))(`${put.rule.file} ${put.rule.put} ${put.selector ?? ""}`);
  return [...by.values()].flatMap(({ rule, selector, lines }): Added[] => {
    const { file, line, room } = rule;
    const add = (at: number, to: string, text: string, rest: Partial<Added>): Added => ({ file, at, line, from: "", to, was: "", now: text, ...rest });
    const say = (some: Lines) => some.map(([name, value]) => `${name}: ${value};`);
    if (selector !== undefined) return [add(rule.end, room === undefined ? `\n${selector} { ${say(lines).join(" ")} }` : `\n\n${selector} {\n${say(lines).map((one) => `${room}${one}\n`).join("")}}`, say(lines).join(" "), { rule: selector, after: true })];
    const there = ([name]: [string, string]) => rule.lines.filter((one) => one.name === name).at(-1);
    const news = lines.filter((one) => !there(one));
    const put = `${rule.open ? ";" : ""}${say(news).map((one) => (room === undefined ? ` ${one}` : `\n${room}${one}`)).join("")}`;
    return [
      ...lines.filter(there).map((one): Added => ((old) => ({ file, at: old.at, line: old.line, from: old.value, to: one[1] + (/\s*!important$/.exec(old.value)?.[0] ?? ""), was: named(old.value), now: named(one[1]) }))(there(one)!)),
      ...(news.length ? [add(rule.put, put, say(news).join(" ").replace(/;$/, ""), { rule: rule.said.replace(/\s+/g, " ") })] : []),
    ];
  });
}

/** Four fields that one property says where they are alike. */
const FOURS: [string, string[]][] = [
  ["border-radius", ["border-top-left-radius", "border-top-right-radius", "border-bottom-right-radius", "border-bottom-left-radius"]],
  ["border-width", ["border-top-width", "border-right-width", "border-bottom-width", "border-left-width"]],
  ["border-style", ["border-top-style", "border-right-style", "border-bottom-style", "border-left-style"]],
  ["padding", ["padding-top", "padding-right", "padding-bottom", "padding-left"]],
];
export function shorter(lines: Lines): Lines {
  const said = new Map(lines);
  return FOURS.reduce((all, [name, four]) => {
    const [a, b, c, d] = four.map((field) => said.get(field));
    const value = !a || !b || a !== c || b !== d ? undefined : a === b ? a : name === "padding" ? `${a} ${b}` : undefined;
    return value === undefined ? all : [...all.filter(([field]) => !four.includes(field)), [name, value]];
  }, lines);
}

/** How many classes and states tell a new rule's combinations from the others, at most, and how many new rules one change may take. */
const [MOST_WORDS, MOST_RULES] = [3, 3];
const escaped = (name: string) => name.replace(/^\d|[^\w-]/g, (one) => (/\d/.test(one) ? `\\3${one} ` : `\\${one}`));

/**
 * The ways one value, or a few on the same combinations, can be said in a component's own stylesheets: the best first. `sheets`: their text. `seen`: each
 * combination, with its parts' elements. `wants`: what code has for a field once everything asked is done.
 */
export function waysFor(asked: LineWanted, lines: Lines, sheets: Map<string, string>, seen: Seen, wants: (cell: string, part: string, field: string) => string | undefined, marks: Record<string, string> = {}): Put[][] {
  const rules = [...sheets].flatMap(([file, text]) => rulesIn(file, text));
  /** The names a stylesheet has for an element's classes: in a CSS Module the bundle puts the file's name before each. */
  const namesIn = (file: string, classes: string[]) => (MODULE.test(file) ? ((leads) => classes.flatMap((one) => leads.filter((lead) => one.startsWith(lead)).slice(0, 1).map((lead) => one.slice(lead.length))))([/\.\w+$/, MODULE].map((end) => `${path.basename(file).replace(end, "").replace(/[^\w]/g, "_")}_`)) : classes);
  const cells = [...seen].filter(([, one]) => one.parts.has(asked.part));
  const inFile = (file: string) => new Map(cells.map(([cell, one]) => ((met) => [cell, { it: met(one.parts.get(asked.part)!), root: met(one.parts.get("root") ?? { tag: "", classes: [] }), where: { state: one.state, values: one.values, marks, all: [...one.parts.values()].map(met), rest: [...one.parts].filter(([name]) => name !== "root").map(([, at]) => met(at)) } }] as const)((at: Met) => ({ ...at, classes: namesIn(file, at.classes) }))));
  const files = new Map([...sheets.keys()].map((file) => [file, inFile(file)]));
  const right = (cell: string) => Object.entries(asked.set).every(([field, value]) => ((has) => has === undefined || has === value)(wants(cell, asked.part, field)));
  const told = rules.flatMap((rule) => {
    const hits = [...files.get(rule.file)!].map(([cell, { it, where }]) => [cell, meets(rule.selector, it, where)] as const);
    const on = hits.filter(([, hit]) => hit).map(([cell]) => cell);
    // A rule that says all of it already is not what is wrong.
    const says = lines.every(([name, value]) => rule.lines.filter((one) => one.name === name).at(-1)?.value === value);
    return on.length && !says && !hits.some(([, hit]) => hit === undefined) ? [{ rule, on }] : [];
  });
  /** Rules that count nowhere but where the value is wanted, the widest first, until every combination has one. What is left gets rules of its own. */
  const cover = (some: typeof told, anew: boolean): Put[] | undefined => {
    const [left, puts] = [new Set(asked.cells), [] as Put[]];
    const gain = (on: string[]) => on.filter((cell) => left.has(cell)).length;
    while (left.size) {
      const best = some.reduce((top, one) => (gain(one.on) >= Math.max(1, top ? gain(top.on) : 0) ? one : top), undefined as (typeof told)[number] | undefined) ?? (anew && puts.filter((put) => put.selector !== undefined).length < MOST_RULES ? made(left) : undefined);
      if (!best) return undefined;
      puts.push({ rule: best.rule, lines, ...("selector" in best ? { selector: best.selector as string } : {}) });
      for (const cell of best.on) left.delete(cell);
    }
    return puts;
  };
  /** A new rule for some of the combinations: the fewest classes and states that tell them from every one that is not to have the value. */
  const made = (left: Set<string>): { rule: Sheeted; on: string[]; selector: string } | undefined => {
    let best: { rule: Sheeted; on: string[]; selector: string; words: number } | undefined;
    for (const [file, met] of files) {
      const known = new Set(rules.filter((rule) => rule.file === file).flatMap((rule) => [...rule.selector.matchAll(/\.((?:\\.|[\w-])+)/g)].map((hit) => hit[1]!.replace(/\\(.)/g, "$1"))));
      const here = [...met].filter(([cell]) => left.has(cell));
      const apart = here.some(([, { it, root }]) => it.classes.join(" ") !== root.classes.join(" "));
      const names = (of: "it" | "root") => [...new Set(here.flatMap(([, one]) => one[of].classes))];
      const word = (kind: "own" | "root" | "mark" | "over" | "state", text: string, holds: (one: ReturnType<typeof inFile> extends Map<string, infer T> ? T : never) => boolean) => ({ kind, text, on: new Set([...met].filter(([, one]) => holds(one)).map(([cell]) => cell)) });
      const states = new Set(here.map(([, { where }]) => where.state));
      const all = [
        ...names("it").map((name) => word("own", name, ({ it }) => it.classes.includes(name))),
        ...(apart ? names("root").map((name) => word("root", name, ({ root }) => root.classes.includes(name))) : []),
        // An option the component marks itself with, where the stylesheet has that mark: on this element, on the component's own, or on one in that (0244).
        ...[...new Set(rules.filter((rule) => rule.file === file).flatMap((rule) => rule.selector.match(/\[[\w-]+(="[^"\]]*"|='[^'\]]*')?\]/g) ?? []))].filter((text) => !Object.values(marks).includes(text)).flatMap((text) => [
          word("mark", text, ({ it, where }) => meets(text, it, where) === true),
          ...(apart ? [word("over", text, ({ root, where }) => meets(text, root, where) === true)] : []),
          word(apart ? "over" : "mark", `:has(${text})`, ({ root, where }) => meets(`:has(${text})`, root, where) === true),
        ]).filter((one) => one.on.size > 0 && one.on.size < met.size),
        ...[":hover", ":hover:not(:active)", ":active", ":focus-visible", ":disabled"].filter((text) => states.has(/\w[\w-]*/.exec(text)![0])).map((text) => text.replace(/:([a-z][\w-]*)/g, (all, name: string) => (name === "not" ? all : (marks[name] ?? all)))).map((text) => word("state", text, ({ where }) => meets(text, { tag: "", classes: [] }, where) === true)),
      ];
      const walk = (from: number, words: typeof all): void => {
        const own = words.filter((one) => one.kind === "own");
        if (own.length && (words.every((one) => one.kind !== "over") || words.some((one) => one.kind === "root")) && words.some((one) => /own|root/.test(one.kind) && known.has(one.text))) {
          const on = [...met.keys()].filter((cell) => words.every((one) => one.on.has(cell)));
          const gain = on.filter((cell) => left.has(cell)).length;
          const had = best ? best.on.filter((cell) => left.has(cell)).length : 0;
          const after = gain && on.every(right) && (gain > had || (gain === had && words.length < best!.words)) ? rules.filter((rule) => rule.file === file && !rule.inner && words.some((one) => /own|root/.test(one.kind) && new RegExp(`\\.${escaped(one.text).replace(/\\/g, "\\\\")}(?![\\w-])`).test(rule.selector))) : [];
          const [state, outer] = [words.filter((one) => one.kind === "state").map((one) => one.text).join(""), words.filter((one) => one.kind === "root")];
          const join = (some: typeof all) => some.map((one) => `.${escaped(one.text)}`).join("");
          const [mark, over] = ["mark", "over"].map((kind) => words.filter((one) => one.kind === kind).map((one) => one.text).join(""));
          if (after.length) best = { rule: [...after, ...rules.filter((rule) => rule.file === file && !rule.inner && rule.lines.some((one) => lines.some(([name]) => name === one.name)) && on.some((cell) => meets(rule.selector, met.get(cell)!.it, met.get(cell)!.where)))].sort((a, b) => a.end - b.end).at(-1)!, on, words: words.length, selector: outer.length ? `${join(outer)}${over}${state} ${join(own)}${mark}` : `${join(own)}${mark}${state}` };
        }
        if (words.length < MOST_WORDS) for (let n = from; n < all.length; n++) if (all[n]!.kind !== "state" || !words.some((one) => one.kind === "state")) walk(n + 1, [...words, all[n]!]);
      };
      walk(0, []);
    }
    return best;
  };
  // A rule that has the property already is right to change also where another rule speaks over it: there the value does not move.
  const says = told.filter(({ rule }) => rule.lines.some((one) => lines.some(([name]) => name === one.name) || sets(one.name, Object.keys(asked.set))));
  const near = besides(asked, seen);
  const ways = [cover(told.filter(({ on }) => on.every(right)), true), cover(says, false)].filter((way): way is Put[] => way !== undefined);
  const wide = cover(told.filter(({ on }) => !on.every(right) && on.every((cell) => right(cell) || near(cell))), false);
  const weight = (way: Put[]) => way.filter((put) => put.selector !== undefined).length * 10 + way.length;
  return [...ways.sort((a, b) => weight(a) - weight(b)), ...(wide ? [wide] : [])];
}
