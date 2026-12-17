// A declaration for what no change of a value gives, in styles written in a script (0247): an object of styles, or a template. Which of them is for the
// combinations asked is guessed from the words around it, the likeliest first. As everywhere, a render decides whether it is right.
import ts from "typescript";
import type { LineWanted } from "@dsc/core";
import type { Added, Seen } from "./add-lines";

/** An object or a template of styles. `told`: the words around it that say when it counts: names, conditions, cases. */
interface Block {
  file: string;
  line: number;
  name: string;
  told: string[];
  /** What it says itself, by the property's name in CSS, and where the value stands in an object. */
  says: Map<string, ts.Expression | undefined>;
  /** Where a line goes, what has to stand before it, and the room before each, where each has a line of its own. */
  at: number;
  lead: string;
  room?: string;
  object: boolean;
  quote: string;
  /** Lengths are numbers in it. */
  counts: boolean;
  /** The tokens its file names as objects do (`vars.color.text`), each without its last step. */
  roots: string[][];
}
/** A token whose name a compiler made (vanilla-extract), as an expression of the file: `vars.color.text` for `--color-text__1x2y3z4`. Undefined: the file has no such names. */
const compiled = /^var\(--([\w-]+?)__[a-z0-9]{6,}\)$/i;
const spoken = (value: string, roots: string[][]): string | undefined => {
  const steps = compiled.exec(value)?.[1]?.split("-") ?? [];
  const root = roots.find(([, ...path]) => path.length && path[0] === steps[0]);
  return root && `${root[0]}${steps.map((step) => (/^[A-Za-z_$][\w$]*$/.test(step) ? `.${step}` : `[${/^\d+$/.test(step) ? step : JSON.stringify(step)}]`)).join("")}`;
};
const kebab = (name: string) => name.replace(/[A-Z]/g, (one) => `-${one.toLowerCase()}`);
const camel = (name: string) => name.replace(/-([a-z])/g, (_, one: string) => one.toUpperCase());
const STYLE = /^(background|border|color$|padding|margin|font|line-height|letter-spacing|gap$|display$|width$|height$|min-|max-|opacity$|box-shadow$|text-|align-|justify-|flex|cursor$|position$|outline|overflow|white-space$)/;

/** The blocks of styles in the parts of the scripts that are the component's. */
export function blocksOf(scripts: Map<string, [number, number][]>, texts: Map<string, string>): Block[] {
  const found: Block[] = [];
  /** The words around each use of a name, in any of the scripts: a block in a constant counts where the one use of it does. */
  const uses = new Map<string, string[][]>();
  for (const [file, within] of scripts) {
    const text = texts.get(file)!;
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, /x$/.test(file) ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const quote = text.split("'").length > text.split('"').length ? "'" : '"';
    const roots = [...new Set(text.match(/\b[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)+/g) ?? [])].map((one) => one.split("."));
    const words = (node: ts.Node) => node.getText(source).match(/[A-Za-z][\w-]*|\d+/g) ?? [];
    const say = (node: ts.Node, name: string, told: string[], rest: Pick<Block, "says" | "at" | "lead" | "room" | "object" | "counts">) =>
      found.push({ file, line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1, name, told, quote, roots, ...rest });
    const object = (node: ts.ObjectLiteralExpression, name: string, told: string[], empty: boolean) => {
      const own = node.properties.filter(ts.isPropertyAssignment).flatMap((one) => (ts.isIdentifier(one.name) || ts.isStringLiteral(one.name) ? [[kebab(one.name.text), one.initializer] as const] : []));
      const styles = own.filter(([property, value]) => STYLE.test(property) && !ts.isObjectLiteralExpression(value));
      if (!styles.length && !(empty && !node.properties.length)) return;
      const last = node.properties.at(-1);
      const before = last && /\n([ \t]*)$/.exec(text.slice(0, last.getStart(source)))?.[1];
      say(node, name, told, { says: new Map(styles), at: last ? node.properties.end : node.getStart(source) + 1, lead: !last || node.properties.hasTrailingComma ? "" : ",", ...(before !== undefined ? { room: before } : {}), object: true, counts: styles.some(([, value]) => ts.isNumericLiteral(value)) });
    };
    const walk = (node: ts.Node, name: string, told: string[]): void => {
      const inside = within.some(([a, b]) => node.getStart(source) >= a && node.end <= b);
      if (inside && ts.isObjectLiteralExpression(node)) object(node, name, told, ts.isPropertyAssignment(node.parent) && node.parent.parent.properties.some((one) => ts.isPropertyAssignment(one) && ts.isObjectLiteralExpression(one.initializer) && one.initializer.properties.some((each) => each.name && STYLE.test(kebab(each.name.getText(source))))));
      if (inside && ts.isTaggedTemplateExpression(node)) {
        const [from, inner] = [node.template.getStart(source) + 1, text.slice(node.template.getStart(source) + 1, node.template.end - 1)];
        const room = /\n([ \t]*)[a-z-]+\s*:/.exec(inner)?.[1];
        if (/(^|[;{\n])\s*[a-z-]+\s*:\s*\S/.test(inner)) say(node, name, told, { says: new Map([...inner.matchAll(/([a-z-]+)\s*:/g)].map((hit) => [hit[1]!, undefined])), at: from + inner.trimEnd().length, lead: /[;}]$/.test(inner.trimEnd()) ? "" : ";", ...(room !== undefined ? { room } : {}), object: false, counts: false });
      }
      if (ts.isIdentifier(node) && !(ts.isVariableDeclaration(node.parent) && node.parent.name === node)) uses.set(node.text, [...(uses.get(node.text) ?? []), told]);
      const go = (child: ts.Node | undefined, more: string[] = [], as = name) => child && walk(child, as, [...told, ...more]);
      // `{ props: { tone: "loud" }, style: { … } }`: what stands beside the styles says when they count.
      const beside = ts.isPropertyAssignment(node) && /^(style|styles|css)$/.test(node.name.getText(source)) ? node.parent.properties.filter((one) => one !== node).flatMap(words) : [];
      if (ts.isPropertyAssignment(node)) return void go(node.initializer, [...words(node.name), ...beside], node.name.getText(source));
      if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) return void go(node.initializer, [node.name.text, ...node.name.text.split(/(?=[A-Z])/)], node.name.text);
      if (ts.isConditionalExpression(node)) return void (go(node.condition), go(node.whenTrue, words(node.condition)), go(node.whenFalse));
      if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) return void (go(node.left), go(node.right, words(node.left)));
      if (ts.isIfStatement(node)) return void (go(node.expression), go(node.thenStatement, words(node.expression)), go(node.elseStatement));
      if (ts.isCaseClause(node)) return void node.statements.forEach((one) => go(one, words(node.expression)));
      ts.forEachChild(node, (child) => go(child));
    };
    walk(source, "", []);
  }
  for (const one of found) ((all) => all?.length === 1 && one.told.push(...all[0]!))(uses.get(one.told[0] ?? ""));
  return found;
}

/** A block that is to say something more. */
export interface Styled {
  block: Block;
  styles: [property: string, value: string][];
}
/** How many blocks are tried for one change. */
const MOST_BLOCKS = 4;
const plainly = (text: string) => text.replace(/[^a-z0-9]/gi, "").toLowerCase();

/** The blocks that can be the one for the combinations asked, the likeliest first: the words around it name the options these have and no other. */
export function blocksFor(asked: LineWanted, lines: [string, string][], blocks: Block[], seen: Seen): Styled[][] {
  const cells = [...seen].filter(([, one]) => one.parts.has(asked.part)).map(([cell, one]) => [asked.cells.includes(cell), { ...one.values, "": one.state }] as const);
  const names = [...new Set(cells.flatMap(([, values]) => Object.keys(values)))];
  const its = (name: string, mine: boolean) => [...new Set(cells.filter(([one]) => one || !mine).map(([, values]) => (values as Record<string, string>)[name] ?? ""))];
  /** A word an option is told by: its own, and for one that is on the prop's. */
  const word = (name: string, value: string) => plainly(value === "true" ? name : value);
  const [wanted, not] = [new Set<string>(), new Set<string>()];
  for (const name of names) {
    const [mine, all] = [its(name, true), its(name, false)];
    if (mine.length < all.length && name !== "") mine.forEach((value) => wanted.add(word(name, value)));
    else if (name === "" && mine.length === 1 && mine[0] !== "default" && all.length > 1) wanted.add(mine[0]!.split("-")[0]!);
    all.filter((value) => value !== "default" && !(mine.length < all.length && mine.includes(value))).forEach((value) => not.add(word(name, value)));
  }
  const score = ({ told, says }: Block) => {
    const said = new Set(told.map(plainly));
    const [hits, off] = [[...wanted].filter((one) => said.has(one)).length, [...not].filter((one) => said.has(one) && !wanted.has(one)).length];
    return (wanted.size && !hits) || off ? -1 : hits + (lines.some(([name]) => [...says.keys()].some((one) => name.startsWith(one) || one.startsWith(name))) ? 0.5 : 0);
  };
  return blocks.map((block) => ({ block, n: score(block) })).filter(({ block, n }) => n >= 0 && lines.every(([, value]) => !compiled.test(value) || spoken(value, block.roots))).sort((a, b) => b.n - a.n).slice(0, MOST_BLOCKS).map(({ block }) => [{ block, styles: lines }]);
}

/** The places of what blocks are to say more: one for each value that is there, and one for what is added. */
export function stylePlaces(all: Styled[]): Added[] {
  const by = new Map<Block, Styled["styles"]>();
  for (const { block, styles } of all) by.set(block, [...new Map([...(by.get(block) ?? []), ...styles])]);
  return [...by].flatMap(([block, styles]): Added[] => {
    const { file, line, object, room, quote } = block;
    // A number is a length in pixels in an object of styles, but for the height of a line: there it is a share of the letters.
    const valued = (name: string, value: string) => (spoken(value, block.roots) ? (object ? spoken(value, block.roots)! : `\${${spoken(value, block.roots)}}`) : !object ? value : block.counts && name !== "line-height" && /^-?[\d.]+px$/.test(value) ? value.slice(0, -2) : `${quote}${value}${quote}`);
    const there = styles.flatMap(([name, value]) => ((old) => (old ? [{ file, line, at: old.getStart(), from: old.getText(), to: valued(name, value), was: old.getText(), now: valued(name, value) }] : []))(block.says.get(name)));
    const news = styles.filter(([name]) => !block.says.get(name)).map(([name, value]) => `${object ? camel(name) : name}: ${valued(name, value)}`);
    const end = object ? "," : ";";
    const to = room === undefined ? `${block.lead} ${news.join(`${end} `)}${object ? "" : ";"}` : block.lead + news.map((one) => `\n${room}${one}${end}`).join("");
    return [...there, ...(news.length ? [{ file, line, at: block.at, from: "", to, was: "", now: news.join(`${end} `), rule: block.name || "its styles" }] : [])];
  });
}
