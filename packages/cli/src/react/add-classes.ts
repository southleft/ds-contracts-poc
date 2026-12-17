// A class for what no change of a class gives (0242): which text of classes in a component's script is for exactly the combinations asked, and
// which class says the value. As everywhere, a render decides whether it is right.
import ts from "typescript";
import type { LineWanted } from "@dsc/core";
import { besides, meets, type Added, type Seen } from "./add-lines";
import { escaped, gives, singles, solely, stemOf, whenOf, type Classes, type Rule } from "./script-places";
import type { Place } from "./swap";

/** A text of classes in a script. `end`: where a class is added. `alone`: the classes no other text of the component has. */
interface Text {
  file: string;
  line: number;
  words: { at: number; name: string }[];
  end: number;
  alone: string[];
}
/** The texts of classes in the parts of the scripts that are the component's. */
export function textsOf(scripts: Map<string, [number, number][]>, texts: Map<string, string>, classes: Classes): Text[] {
  const found: Omit<Text, "alone">[] = [];
  for (const [file, within] of scripts) {
    const text = texts.get(file)!;
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, /x$/.test(file) ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const walk = (node: ts.Node): void => {
      const start = node.getStart(source);
      if (within.some(([a, b]) => start >= a && node.end <= b) && (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node))) {
        const [opens, goesOn] = [ts.isTemplateMiddleOrTemplateTail(node), ts.isTemplateHead(node) || ts.isTemplateMiddle(node)];
        const inside = text.slice(start + 1, node.end - (goesOn ? 2 : 1));
        // A word that touches what a script puts in is a piece of one.
        const words = [...inside.matchAll(/\S+/g)].filter((hit) => !(opens && hit.index === 0) && !(goesOn && hit.index + hit[0].length === inside.length)).map((hit) => ({ at: start + 1 + hit.index, name: hit[0] }));
        if (words.some(({ name }) => classes.has(name)) && !/;|:\s/.test(inside)) found.push({ file, line: source.getLineAndCharacterOfPosition(words.at(-1)!.at).line + 1, words, end: words.at(-1)!.at + words.at(-1)!.name.length });
      }
      ts.forEachChild(node, walk);
    };
    walk(source);
  }
  return found.map((one) => ({ ...one, alone: one.words.map(({ name }) => name).filter((name) => !found.some((other) => other !== one && other.words.some((word) => word.name === name))) }));
}

/** A class that is to be in a text. `drop`: the one of that text that says the same property. `rule`: what the build has yet to make for it. */
export interface Worded {
  text: Text;
  name: string;
  drop?: { at: number; name: string };
  rule?: Place;
}

/** The places of the classes that are to be in texts: one for each that is replaced, and one for what is added to a text. */
export function wordPlaces(all: Worded[]): (Added & { rules?: Place[] })[] {
  const by = new Map<string, Worded[]>();
  for (const one of all) ((key, had) => had.some((other) => other.name === one.name) || by.set(key, [...had, one]))(`${one.text.file} ${one.text.end}`, by.get(`${one.text.file} ${one.text.end}`) ?? []);
  return [...by.values()].flatMap((some) => {
    const { file, line, end, words } = some[0]!.text;
    const rules = (from: Worded[]) => ((made) => (made.length ? { rules: made } : {}))(from.flatMap((one) => (one.rule ? [one.rule] : [])));
    const news = some.filter((one) => !one.drop);
    const said = news.map((one) => one.name).join(" ");
    return [
      ...some.filter((one) => one.drop).map((one) => ({ file, line, at: one.drop!.at, from: one.drop!.name, to: one.name, was: one.drop!.name, now: one.name, ...rules([one]) })),
      ...(news.length ? [{ file, line, at: end, from: "", to: ` ${said}`, was: "", now: said, rule: `"${words.slice(0, 3).map(({ name }) => name).join(" ")}${words.length > 3 ? " ..." : ""}"`, ...rules(news) }] : []),
    ];
  });
}

/** Two sides that one class can say. */
const PAIRS = ["padding", "margin"].flatMap((name) => [[`${name}-left`, `${name}-right`, `${name}-inline`], [`${name}-top`, `${name}-bottom`, `${name}-block`]] as const);

/** The ways a few declarations on the same combinations can be said with classes: with the stylesheet's own where it has them, and with the form for a value of one's own. */
export function wordsFor(asked: LineWanted, lines: [string, string][], texts: Text[], classes: Classes, seen: Seen, has: (cell: string, part: string, field: string) => string | undefined, worth: (token: string) => string | undefined, forms?: string): Worded[][] {
  // The second form the setup can have says the property by its own name (0244).
  const [form, exact] = ["{name}", "{property}"].map((word) => forms?.split(" ").find((one) => one.includes(word)));
  const [by, loose] = [singles(classes, worth), singles(classes, worth, true)];
  const stems = new Map([...loose.keys()].map((key) => [key, stemOf(by.get(key) ?? loose.get(key)!, (name) => classes.get(name)![0]!.body)]));
  // What is to be said, by what one class says.
  const said = new Map(lines);
  for (const [a, b, both] of PAIRS) {
    const key = [both, `${a} ${b}`].find((one) => loose.has(one));
    if (key && said.has(a) && said.get(a) === said.get(b)) (said.set(key, said.get(a)!), said.delete(a), said.delete(b));
  }
  const inner = (rule: Rule) => /\{([^{}]*)\}/.exec(rule.body)?.[1] ?? rule.body;
  /** The rule of a class that says a property, or where there is none one that says some other alone: the build puts them together. */
  const first = (key: string) => ((rule) => ({ ...rule, body: inner(rule) }))((classes.get((by.get(key) ?? loose.get(key) ?? [...by.values()][0])?.[0] ?? "") ?? [...classes.values()][0]!)[0]!);
  // A class for a line's width can bring its style with it.
  for (const key of [...said.keys()]) ((width) => said.has(width) && (!loose.has(key) || (loose.has(width) && first(width).body.includes(key))) && said.delete(key))(/-style$/.test(key) ? key.replace(/style$/, "width") : "");
  /** The classes that say a value, the best first, each with its rule where the stylesheets have none. */
  const names = (key: string, value: string): { name: string; body?: string }[] => {
    const all = by.get(key) ?? [];
    const there = all.filter((name) => gives(classes.get(name)![0]!, key, value, worth)).map((name) => ({ name }));
    const valueIn = (rule: Rule) => new RegExp(`(?<![\\w-])${key.split(" ")[0]}\\s*:\\s*([^;}]+)`).exec(rule.body)![1]!.trim();
    // A class whose name ends in a number that its rule has as well is one of a scale.
    const step = all.flatMap((name) => {
      const [rule, count, wants] = [classes.get(name)![0]!, /-(\d+(?:\.\d+)?)$/.exec(name)?.[1], /^([\d.]+)px$/.exec(value)?.[1]];
      const unit = count && wants ? /^calc\((?:var\((--[\w-]+)\)|([\d.]+(?:px|rem)))\s*\*\s*([\d.]+)\)$/.exec(valueIn(rule)) : null;
      const size = unit?.[3] === count ? /^([\d.]+)(px|rem)$/.exec((unit?.[1] ? worth(unit[1]) : unit?.[2]) ?? "") : null;
      const next = size ? Number(wants) / (Number(size[1]) * (size[2] === "rem" ? 16 : 1)) : NaN;
      return next > 0 && (next * 2) % 1 === 0 ? [{ name: `${name.slice(0, -count!.length)}${next}`, body: rule.body.replace(/(\*\s*)[\d.]+/g, `$1${next}`) }] : [];
    }).slice(0, 1);
    const stem = stems.get(key);
    // A token in a name that two properties share does not tell which of the two is meant.
    const clear = stem && (!value.startsWith("var(") || ![...stems].some(([other, its]) => other !== key && its === stem));
    // A token that names a class of another property (`bg-primary`) names one for this property too (0244), where this property has such classes.
    const named = (said: string, some: string[]) => some.flatMap((other) => (by.get(other) ?? []).flatMap((name) => {
      const [end, tokens] = [name.slice((stems.get(other) ?? name).length + 1), [...inner(classes.get(name)![0]!).matchAll(/var\((--[\w-]+)\)/g)].map((hit) => hit[0])];
      return end && tokens.length && name === `${stems.get(other)}-${end}` && tokens.every((one) => one.endsWith(`${end})`) && (!said || one === said)) ? [end] : [];
    }));
    const end = value.startsWith("var(") && named("", [key]).length ? named(value, [...by.keys()])[0] : undefined;
    const token = end ? [{ name: `${stem}-${end}`, body: `${key}:${value}` }] : [];
    return [...there, ...step, ...token, ...(form && clear ? [{ name: form.replace("{name}", stem).replace("{value}", value.replace(/\s+/g, "_")), body: first(key).body.replaceAll(valueIn(first(key)), value) }]
      : exact && !key.includes(" ") ? [{ name: exact.replace("{property}", key).replace("{value}", value.replace(/\s+/g, "_")), body: `${key}:${value}` }] : [])].map((one) => (classes.has(one.name) ? { name: one.name } : one));
  };
  /** What stands before a class so that it counts in a state, with a class that has it. */
  const before = new Map<string, { when: string; name: string; rule: Rule }>();
  const cells = [...seen].filter(([, one]) => one.parts.has(asked.part));
  const counts = (state: string, one: (typeof cells)[number][1]) => meets(`*${state}`, { tag: "", classes: [] }, { state: one.state, values: one.values, all: [] });
  for (const [name, rules] of classes) {
    const [when, rule] = [whenOf(name), rules[0]!];
    const state = when && rules.length === 1 ? `${rule.selector.replace(`.${escaped(name)}`, "")}${/&((?::[\w-]+|\[[^\]]*\])+)\s*\{/.exec(rule.body)?.[1] ?? ""}` : "";
    if (/^(:[\w-]+|\[[^\]]*\])+$/.test(state) && !before.has(state) && cells.every(([, one]) => counts(state, one) !== undefined) && !/@(?!media\s*\(hover:\s*hover\))/.test(rule.body)) before.set(state, { when, name, rule });
  }
  const right = (cell: string) => Object.entries(asked.set).every(([field, value]) => ((now) => now === undefined || now === value)(has(cell, asked.part, field)));
  const near = besides(asked, seen);
  const told = texts.filter((text) => text.alone.length).flatMap((text) => {
    const on = cells.filter(([, one]) => one.parts.get(asked.part)!.classes.some((name) => text.alone.includes(name)));
    return [undefined, ...before.keys()].map((state) => ({ text, state, on: on.filter(([, one]) => !state || counts(state, one)).map(([cell]) => cell) }));
  }).filter(({ on }) => on.length && on.every((cell) => right(cell) || near(cell)));
  /** The class of a text that says a property, in a state or with no word for one. */
  const saying = ({ text, state }: (typeof told)[number], key: string) => text.words.find(({ name }) => {
    const [when, rules] = [state ? before.get(state)!.when : "", classes.get(name)];
    return whenOf(name) === when && !!rules?.length && rules.every((rule) => solely([{ ...rule, body: inner(rule) }], worth) === key);
  });
  // The widest first, and one with no state before one with.
  const cover = (some: typeof told): typeof told => {
    const [left, taken] = [new Set(asked.cells), [] as typeof told];
    while (left.size) {
      const gain = (one: (typeof told)[number]) => one.on.filter((cell) => left.has(cell)).length;
      const best = some.reduce((top: typeof told, one) => (gain(one) > (top[0] ? gain(top[0]) : 0) ? [one] : top), [])[0];
      if (!best) return [];
      taken.push(best);
      for (const cell of best.on) left.delete(cell);
    }
    return taken;
  };
  // A text that has the value already is not what is wrong.
  const fresh = told.filter((one) => ![...said].every(([key, value]) => ((word) => word && gives(classes.get(word.name)![0]!, key, value, worth))(saying(one, key))));
  const strict = cover(fresh.filter(({ on }) => on.every(right)));
  const taken = strict.length ? strict : cover(fresh);
  const all = [...said].map(([key, value]) => ({ key, found: names(key, value) }));
  if (!taken.length || all.some(({ found }) => !found.length)) return [];
  const way = (pick: <T>(of: T[]) => T) => taken.flatMap(({ text, state }) => all.map(({ key, found }): Worded => {
    const [{ name: plain, body }, front] = [pick(found), state ? before.get(state)! : undefined];
    const name = `${front?.when ?? ""}${plain}`;
    const mine = [...classes.keys()].filter((one) => whenOf(one) === (front?.when ?? "") && classes.get(one)!.some((rule) => key.split(" ").some((property) => new RegExp(`(?<![\\w-])${property}\\s*:`).test(rule.body))));
    // A library's class (`alert-warning`) stays, though it says this value alone today: only one named as the others for this property goes (0244).
    const drop = ((word) => (word && [stems.get(key), stemOf([word.name], (one) => classes.get(one)![0]!.body), "["].some((stem) => stem && word.name.slice(whenOf(word.name).length).startsWith(stem)) ? word : undefined))(saying({ text, state, on: [] }, key));
    if (classes.has(name)) return { text, name, ...(drop ? { drop } : {}) };
    // Its rule goes before every other of that property in its layer: what is right there does not hang on where the build puts it.
    const old = first(key), says = body ?? classes.get(plain)![0]!.body;
    const there = mine.flatMap((one) => classes.get(one) ?? []).filter((rule) => rule.file === (front?.rule ?? old).file && rule.layer === (front?.rule ?? old).layer).sort((a, b) => a.at - b.at)[0];
    const selector = front ? front.rule.selector.replace(`.${escaped(front.name)}`, `.${escaped(name)}`) : `.${escaped(name)}`;
    const whole = `${selector}{${front && front.rule.body.includes("{") ? front.rule.body.replace(/\{[^{}]*\}/, () => `{${says}}`) : says}}`;
    return { text, name, ...(drop ? { drop } : {}), rule: { file: (front?.rule ?? old).file, at: there?.at ?? (front?.rule ?? old).at, line: 0, from: "", to: whole, was: "", now: "" } };
  }));
  const ways = [way((of) => of[0]!), way((of) => of.at(-1)!)];
  return all.some(({ found }) => found.length > 1) ? ways : ways.slice(0, 1);
}
