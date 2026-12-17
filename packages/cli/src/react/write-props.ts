// The one React writer. It edits a component's own props type and defaults, and it writes a new component from the system's template.
// Every edit is kept only if the project's type check shows no new errors; otherwise it is undone and handed to a person.
// A new component is kept only if it also reads back as its contract's interface.
import { existsSync, mkdirSync, readFileSync, rmSync, rmdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { COLUMNS, columnsText, GENERIC_FAMILY, INSETS, OWN, PICTURED, REST, RESTING, STATE, WORDS, Z_ORDER, backgroundsOf, canon, capital, cells, color, colorOf, fieldsOf, inkedIn, isToken, optionsOf, slotOf, lookAddr, markStep, ownerOf, ownValue, rulesOf, shadowsOf, spaceOf, swapOnly, textOf, tokenId, typeName, unfold, whether, words } from "@dsc/core";
import type { Cell, CodeEdit, Contract, Others, Part } from "@dsc/core";
import { inside } from "../config";
import { aliasOf, loadProject, locate, readComponent } from "./read-props";
import type { Located, Project } from "./read-props";

type Edit = Exclude<CodeEdit, { kind: "manual" }>;
/** A change to the component's file, with the place a person would look for it. */
interface Splice {
  start: number;
  end: number;
  text: string;
  at: number;
}

const TYPES = { boolean: "true/false", text: "text", enum: "a choice" };
const show = (value: string | boolean) => (typeof value === "string" ? JSON.stringify(value) : String(value));

/** One edit in plain words: as an instruction, or as something done. */
export function phrase(edit: Edit, done = false): string {
  const [add, remove, set] = done ? ["added", "removed", "set"] : ["add", "remove", "set"];
  switch (edit.kind) {
    case "addProp":
      return `${add} prop ${edit.prop} (${TYPES[edit.type]})${done ? " to the props type. The component does not use it yet." : ""}`;
    case "removeProp":
      return `${remove} prop ${edit.prop}`;
    case "addOption":
      return `${add} ${show(edit.option)} to ${edit.prop}`;
    case "removeOption":
      return `${remove} ${show(edit.option)} from ${edit.prop}`;
    case "setDefault":
      return `${set} the default of ${edit.prop} to ${show(edit.value)}`;
  }
}

/** The quote mark of the first string in the file. */
const quoteOf = (node: ts.Node): string | undefined => (ts.isStringLiteral(node) ? node.getText()[0] : ts.forEachChild(node, quoteOf));

/** Works out the text change for one edit, or says why the tool cannot make it. */
function plan(project: Project, found: Located, edit: Edit): Splice | string {
  const checker = project.program.getTypeChecker();
  const here = (node: ts.Node) => node.getSourceFile() === found.source;
  const { text } = found.source;
  // New text is written the way the file is: its quote marks and its line ends.
  const single = quoteOf(found.source) === "'";
  const code = (value: string | boolean) => (single && typeof value === "string" ? `'${JSON.stringify(value).slice(1, -1).replace(/\\"/g, '"').replace(/'/g, "\\'")}'` : show(value));
  /** Past a comment that ends the line, so the comment stays with what it describes. */
  const past = (position: number) => ts.getTrailingCommentRanges(text, position)?.at(-1)?.end ?? position;
  const signatures = found.props.flatMap((p) => (p.valueDeclaration && ts.isPropertySignature(p.valueDeclaration) && here(p.valueDeclaration) ? [p.valueDeclaration] : []));
  const signature = signatures.find((s) => (ts.isIdentifier(s.name) || ts.isStringLiteralLike(s.name)) && s.name.text === edit.prop);
  /** Follows aliases written in this file down to the node that spells the options out. */
  const spelled = (node: ts.TypeNode | undefined, depth = 0): ts.TypeNode | undefined => {
    const alias = node && depth < 5 ? aliasOf(checker, node) : undefined;
    if (alias) return here(alias) ? spelled(alias.type, depth + 1) : undefined;
    return node && ts.isParenthesizedTypeNode(node) ? spelled(node.type, depth) : node;
  };
  const literals = (node: ts.TypeNode | undefined): ts.LiteralTypeNode[] => {
    const at = spelled(node);
    if (at && ts.isUnionTypeNode(at)) return at.types.flatMap(literals);
    return at && ts.isLiteralTypeNode(at) && ts.isStringLiteralLike(at.literal) ? [at] : [];
  };

  switch (edit.kind) {
    case "addProp": {
      const anchor = signatures.at(-1);
      if (!anchor) return "the props type is not written in this file";
      const name = /^[A-Za-z_$][\w$]*$/.test(edit.prop) ? edit.prop : JSON.stringify(edit.prop);
      const type = edit.slot ? NODE : edit.type === "boolean" ? "boolean" : edit.type === "enum" && edit.options.length ? edit.options.map(code).join(" | ") : "string";
      const member = `${name}?: ${type}`;
      const separator = /[;,]$/.exec(anchor.getText())?.[0];
      const line = (position: number) => found.source.getLineAndCharacterOfPosition(position).line;
      const inline = line(anchor.parent.getStart()) === line(anchor.parent.getEnd());
      const indent = /^[ \t]*/.exec(text.slice(found.source.getLineStarts()[line(anchor.getStart())]))![0];
      const added = inline ? (separator ? ` ${member}${separator}` : `; ${member}`) : `${text.includes("\r\n") ? "\r\n" : "\n"}${indent}${member}${separator ?? ""}`;
      return { start: past(anchor.getEnd()), end: past(anchor.getEnd()), text: added, at: anchor.getEnd() };
    }
    case "removeProp":
      if (!signature) return "it is not declared in this file";
      // Its own comments go with it. A comment that ends the line above stays.
      return { start: past(signature.getFullStart()), end: past(signature.getEnd()), text: "", at: signature.getStart() };
    case "addOption": {
      const list = spelled(signature?.type);
      if (!list || !literals(list).length) return "its options are not written in this file";
      return { start: list.getEnd(), end: list.getEnd(), text: ` | ${code(edit.option)}`, at: list.getStart() };
    }
    case "removeOption": {
      const member = literals(signature?.type).find((node) => (node.literal as ts.StringLiteralLike).text === edit.option);
      const union = member && ts.isUnionTypeNode(member.parent) ? member.parent.types : undefined;
      if (!member || !union || union.length < 2) return "that option is not written in this file";
      const index = union.indexOf(member);
      const [start, end] = index > 0 ? [union[index - 1]!.getEnd(), member.getEnd()] : [member.getStart(), union[1]!.getStart()];
      return { start, end, text: "", at: member.getStart() };
    }
    case "setDefault": {
      const element = found.bindings.get(edit.prop);
      if (!element) return `the component does not take "${edit.prop}" apart in its parameters, so there is no default to change`;
      if (!here(element)) return "its default is not written in this file";
      const value = element.initializer;
      if (value) return { start: value.getStart(), end: value.getEnd(), text: code(edit.value), at: value.getStart() };
      return { start: element.getEnd(), end: element.getEnd(), text: ` = ${code(edit.value)}`, at: element.getStart() };
    }
  }
}

interface Problem {
  key: string;
  file: ts.SourceFile | undefined;
  start: number;
  message: string;
}

function errors(project: Project): Problem[] {
  return ts
    .getPreEmitDiagnostics(project.program)
    .filter((d) => d.category === ts.DiagnosticCategory.Error)
    .map((d) => {
      const message = ts.flattenDiagnosticMessageText(d.messageText, "\n").split("\n")[0]!;
      return { key: `${d.file?.fileName}|${d.code}|${message}`, file: d.file, start: d.start ?? 0, message };
    });
}

export interface EditResult {
  done: string[];
  todo: string[];
  /** The project as it is after the edits that were kept. */
  project: Project;
}

/**
 * `done`: where the lines for what was written go, each as soon as its edit is kept. A caller that hands in its own list has them also
 * when a later edit throws. An edit whose check throws is put back before the throw goes on: nothing stays written and unsaid.
 */
export function applyEdits(project: Project, file: string, exportName: string, keep: string[], edits: CodeEdit[], done: string[] = []): EditResult {
  const todo: string[] = [];
  let current = project;
  let known: Set<string> | undefined;
  for (const edit of edits) {
    if (edit.kind === "manual") {
      todo.push(`${file}: ${edit.text}`);
      continue;
    }
    const found = locate(current, file, exportName, keep);
    const source = found.source;
    const original = readFileSync(source.fileName, "utf8");
    const step = original === source.text ? plan(current, found, edit) : "the file is not what the type checker read";
    if (typeof step === "string") {
      todo.push(`${file}: ${phrase(edit)}. Not done for you: ${step}.`);
      continue;
    }
    known ??= new Set(errors(current).map((e) => e.key));
    writeFileSync(source.fileName, original.slice(0, step.start) + step.text + original.slice(step.end));
    let next: Project;
    let after: ReturnType<typeof errors>;
    try {
      next = loadProject(current.root, current.tsconfig);
      after = errors(next);
    } catch (error) {
      writeFileSync(source.fileName, original);
      throw error;
    }
    const broken = after.find((e) => !known!.has(e.key));
    if (!broken) {
      done.push(`${file}: ${phrase(edit, true)}`);
      current = next;
      known = new Set(after.map((e) => e.key));
      continue;
    }
    writeFileSync(source.fileName, original);
    // Report lines as they are in the file that was put back.
    const line = (position: number) => source.getLineAndCharacterOfPosition(position).line + 1;
    const moved = step.text.length - (step.end - step.start);
    const sameFile = broken.file?.fileName === source.fileName;
    const where = !broken.file
      ? "the project"
      : sameFile
        ? `${file}:${line(broken.start >= step.start + step.text.length ? broken.start - moved : Math.min(broken.start, step.start))}`
        : `${path.relative(current.root, broken.file.fileName)}:${broken.file.getLineAndCharacterOfPosition(broken.start).line + 1}`;
    todo.push(`${file}:${line(step.at)}: ${phrase(edit)}. Not done for you: it breaks ${where}: ${broken.message}`);
  }
  return { done, todo, project: current };
}

/** Why the tool cannot make an edit, or nothing where it can: what a dry run asks, as the write does (0260). It writes nothing. */
export const unplanned = (project: Project, file: string, exportName: string, keep: string[], edit: CodeEdit): string | undefined => edit.kind === "manual" ? undefined : ((step) => (typeof step === "string" ? step : undefined))(plan(project, locate(project, file, exportName, keep), edit));

/** What the setup file declares for a new component (`code.create`). */
export interface Creation {
  template: string;
  file: string;
  box: string;
  text: string;
  /** Where the component's stylesheet goes. With it, every element gets its part's class of that stylesheet. */
  styles?: string;
}
/** A new component as text: its name, each part's selector, the props it should read back with, and the parts that got no element. */
interface Draft {
  name: string;
  text: string;
  selectors: Map<string, string>;
  props: { name: string; type: string; options: string[]; preset: string | boolean | undefined; slot?: string; free?: boolean }[];
  left: string[];
}
/** The type of a prop that takes a component (0168): named where it stands, so the file needs no import for it. */
const NODE = 'import("react").ReactNode';
/** The name a component the tool writes goes by, and the mark on its elements. */
const scopeOf = (contract: Contract): string => words(contract.name).map(capital).join("");
const isWord = (name: string): boolean => /^[A-Za-z_$][\w$]*$/.test(name);

/**
 * What a component part is given for one field (0167), as code: the one value, or a choice by the props its rules name. Of two rules the later one
 * wins, as in the contract. Undefined where a rule asks for a state: a component does not know that it is hovered. That it is disabled is a prop (0194).
 */
function givenAs(contract: Contract, part: string, field: string, local: (key: string) => string, say: (value: string) => string, disabledProp: string): string | undefined {
  const { styles, when } = rulesOf(contract);
  let out = say(canon(styles[part]?.[field] ?? RESTING[field] ?? ""));
  for (const { if: asked, set } of when) {
    const value = set[part]?.[field];
    if (value == null) continue;
    const tests = Object.entries(asked).map(([key, option]) => (contract.props.find((prop) => prop.name === key)?.type === "boolean" ? `${option === "true" ? "" : "!"}${local(key)}` : key === STATE ? (option === "disabled" ? local(disabledProp) : option === REST && contract.states.every((state) => state === "disabled") ? `!${local(disabledProp)}` : undefined) : `${local(key)} === ${JSON.stringify(option)}`));
    if (tests.includes(undefined)) return undefined;
    const [test, then] = [tests.join(" && "), say(canon(value))];
    // A yes or a no is the question itself.
    out = then === "true" && out === "false" ? test : then === "false" && out === "true" && tests.length === 1 && /^!?\w+$/.test(test) ? (test.startsWith("!") ? test.slice(1) : `!${test}`) : `${test} ? ${then} : ${out}`;
  }
  return out;
}

/** The drawing a component is nothing but (0195): the one part in its root, always there and as large as it. Its svg is then the component's own element, as a person writes an icon. */
function onlyDrawing(contract: Contract): string | undefined {
  const [[name, part] = [], more] = Object.entries(contract.anatomy?.root?.parts ?? {});
  const { styles, when } = rulesOf(contract);
  const fills = name !== undefined && ["width", "height"].every((field) => styles[name]?.[field] === "fill" && !when.some((rule) => rule.set[name]?.[field] !== undefined));
  return part?.svg !== undefined && !part.visible && !more && fills ? name : undefined;
}

/**
 * The text of a new component for a contract, from the system's template. The template owns everything but four places:
 * {{Name}}, {{props}} (the members of the props type), {{params}} (the props as the function takes them) and {{markup}} (the elements).
 * A string says why there is none.
 */
export function draftComponent(template: string, contract: Contract, how: Creation, disabledProp: string, others: Map<string, Contract> = new Map()): Draft | string {
  const name = scopeOf(contract);
  if (!/^[A-Z][A-Za-z0-9]*$/.test(name)) return `its name, "${contract.name}", gives no name a component can have in code ("${name}")`;
  // A gap with a name (0054): a rule can name what only Figma has, and a new stylesheet would have to leave those out.
  const away = contract.props.find((prop) => prop.only === "figma" || (typeof prop.only === "object" && prop.only.figma?.length));
  if (away) return `it keeps the prop "${away.name}", or options of it, in Figma alone (only), and a new component is not written from such a contract yet`;
  const codeName = (key: string) => contract.props.find((prop) => prop.name === key)?.bindings?.code?.prop ?? key;
  // Whether a text is given is no prop (0236): the text may be left out, and has no words by default.
  const free = (name: string) => contract.props.some((prop) => codeName(prop.name) === whether(name));
  const props: Draft["props"] = contract.props.filter((prop) => textOf(codeName(prop.name)) === undefined).map((prop) => ((name) => ({
    name, type: typeName(prop.type), options: optionsOf(prop), preset: free(name) ? undefined : prop.default, ...(free(name) ? { free: true } : {}), ...(slotOf(prop) ? { slot: slotOf(prop)! } : {}),
  }))(codeName(prop.name)));
  // The disabled state is in code as the prop the setup file declares for it.
  if (contract.states.includes("disabled") && !props.some((prop) => prop.name === disabledProp)) props.push({ name: disabledProp, type: "boolean", options: [], preset: false });
  /** The name a prop goes by inside the function. One that is no identifier ("aria-label") is taken under another. */
  const local = (prop: string): string => textOf(prop) !== undefined ? `Boolean(${local(textOf(prop)!)})` : (isWord(prop) ? prop : words(prop).map((word, n) => (n ? capital(word) : word)).join(""));
  const typed = props.map((prop) => `${isWord(prop.name) ? prop.name : JSON.stringify(prop.name)}${!prop.free && (prop.preset === undefined || (prop.slot && prop.preset === true)) ? "" : "?"}: ${prop.type === "enum" ? prop.options.map((option) => JSON.stringify(option)).join(" | ") : prop.slot ? NODE : prop.type === "boolean" ? "boolean" : "string"};`);
  const taken = props.map((prop) => `${isWord(prop.name) ? prop.name : `${JSON.stringify(prop.name)}: ${local(prop.name)}`}${prop.preset === undefined || prop.slot ? "" : ` = ${JSON.stringify(prop.preset)}`},`);
  const selectors = new Map<string, string>();
  const left: string[] = [];
  // With a stylesheet, each element has its part's class of it. The template imports the stylesheet as `styles`.
  const mark = (part: string) => `${how.styles === undefined ? "" : `className={${isWord(part) ? `styles.${part}` : `styles[${JSON.stringify(part)}]`}} `}data-scope="${name}" data-part=${/^[\w-]+$/.test(part) ? `"${part}"` : `{${JSON.stringify(part)}}`}`;
  // Each enum and true/false prop is on the root, so none is unused and a stylesheet can tell the combinations apart.
  const shown = [...props.filter((prop) => prop.type !== "text"), ...props.flatMap((prop) => (prop.free ? [{ name: whether(prop.name), slot: undefined }] : []))].map((prop) => ` data-${words(prop.name).join("-")}={${prop.slot ? `Boolean(${local(prop.name)})` : local(prop.name)}}`).join("");
  /** The components it uses (0167): each contract's id, with the name it goes by in this file and the line that imports it. */
  const uses = new Map<string, { as: string; line: string }>();
  const use = (other: Contract): string => {
    const [{ file, export: from }, plain] = [other.bindings.code!, words(other.name).map(capital).join("")];
    const taken = new Set([name, ...[...uses.values()].map((one) => one.as)]);
    const as = uses.get(other.id)?.as ?? [plain, `${plain}Part`, ...[...uses.keys(), ""].map((_, n) => `${plain}Part${n + 2}`)].find((one) => !taken.has(one))!;
    const way = path.posix.relative(path.posix.dirname(how.file.replaceAll("{Name}", name)), file.replace(/\.[cm]?[jt]sx?$/, "")).replace(/^(?!\.\.\/)/, "./");
    uses.set(other.id, { as, line: `import ${from === "default" ? as : from === as ? `{ ${as} }` : `{ ${from} as ${as} }`} from ${JSON.stringify(way)};` });
    return as;
  };
  /** A part that is another component, as the one line that uses it. What it is given as its own default is left unsaid. */
  const nested = (part: string, { component, slot, texts = {} }: Part): string[] => {
    if (slot !== undefined) return [`{${local(codeName(slot))}}`];
    const other = others.get(component!);
    if (!other?.bindings.code) return left.push(`${part}: it is a component whose contract (${component}) names none in code, so nothing is written for it. Add it by hand.`), [];
    const codeOf = (key: string) => other.props.find((prop) => prop.name === key);
    const attribute = (key: string, value: string) => (isWord(key) || /^[a-z]+(-[a-z]+)+$/.test(key) ? ` ${key}=${/^"[^"\\&{]*"$/.test(value) ? value : `{${value}}`}` : ` {...{ ${JSON.stringify(key)}: ${value} }}`);
    let [given, inner] = ["", ""];
    for (const field of fieldsOf("instance", contract.anatomy && rulesOf(contract).styles[part])) {
      const prop = field === STATE ? undefined : codeOf(field.replace(/^prop:/, ""));
      if (field !== STATE && (!prop || textOf(prop.bindings?.code?.prop ?? "") !== undefined)) continue;
      // One that has no disabled state is not told (0194).
      if (field === STATE && !other.states.includes("disabled")) continue;
      // What a slot of it holds is written as that component's element (0201).
      const filled = (id: string): string => ((held) => (held?.bindings.code ? `<${use(held)} />` : (left.push(`${part}: its ${prop!.name} holds a component whose contract (${id}) names none in code. Add it by hand.`), "undefined")))(others.get(id));
      const value = givenAs(contract, part, field, (key) => local(codeName(key)), (one) => (prop && slotOf(prop) ? (one === "false" ? "undefined" : filled(one === "true" ? slotOf(prop)! : one)) : field === STATE ? String(one === "disabled") : prop!.type === "boolean" ? one : JSON.stringify(one)), disabledProp);
      const rest = prop && slotOf(prop) ? (swapOnly(prop) ? "" : "undefined") : field === STATE ? "false" : prop!.type === "boolean" ? String(prop!.default ?? false) : JSON.stringify(prop!.default);
      if (value === undefined) left.push(`${part}: its ${field.replace(/^prop:/, "")} changes with a state, which a component is not told. It is left out. Add it by hand.`);
      else if (value !== rest) given += attribute(field === STATE ? disabledProp : (prop!.bindings?.code?.prop ?? prop!.name), value);
    }
    for (const [key, said] of Object.entries(texts)) {
      const [to, mine] = [codeOf(key)?.bindings?.code?.prop ?? key, typeof said === "string" ? JSON.stringify(said) : local(codeName(said.prop))];
      // Where the set is told it has none (0236), it is given none.
      const asked = other.props.find((prop) => prop.bindings?.code?.prop === whether(to));
      const there = asked && givenAs(contract, part, `prop:${asked.name}`, (key) => local(codeName(key)), (one) => one, disabledProp);
      const value = there === undefined || there === "true" ? mine : there === "false" ? '""' : `${there} ? ${mine} : undefined`;
      if (value === '""') continue;
      if (to === "children") inner = /^"[^{}<>&\\]*\S"$/.test(value) && !/^" /.test(value) ? JSON.parse(value) : `{${value}}`;
      else given += attribute(to, value);
    }
    const as = use(other);
    return [inner ? `<${as}${given}>${inner}</${as}>` : `<${as}${given} />`];
  };
  /** What shows a part: its prop, or one of the options where it is always shown (0216, 0232). */
  const shownBy = ({ prop, always }: NonNullable<Part["visible"]>): string =>
    ((ways) => (ways.length > 1 ? `(${ways.join(" || ")})` : ways[0]!))([local(codeName(prop)), ...Object.entries(always ?? {}).flatMap(([key, options]) => options.map((one) => ((has) => (typeName(contract.props.find((prop) => prop.name === key)!.type) === "enum" ? `${has} === ${JSON.stringify(one)}` : one === "true" ? has : `!${has}`))(local(codeName(key)))))]);
  /** One part as lines of markup, with the parts in it. */
  const element = (part: string, one: Part): string[] => {
    const { text, svg, visible, parts } = one;
    // What a slot is given is shown as it is given: nothing, where it is given nothing (0168).
    if (one.component !== undefined) {
      const [lines, there] = [nested(part, one), givenAs(contract, part, "display", (key) => local(codeName(key)), (value) => String(value !== "none"), disabledProp)];
      if (!lines.length) return lines;
      // Nothing is asked of a slot but what hides it: it is there when it is given.
      if (one.slot !== undefined) return there === undefined || there === "true" ? lines : [`{${there.includes(" ? ") ? `(${there})` : there} ? ${local(codeName(one.slot))} : null}`];
      if (there === undefined) left.push(`${part}: whether it is there changes with a state, which a component is not told. It is always there. Change it by hand.`);
      const asked = [...(visible ? [shownBy(visible)] : []), ...(there === undefined || there === "true" ? [] : [there.includes(" ? ") ? `(${there})` : there])];
      return asked.length ? [`{${asked.join(" && ")} ? ${lines[0]} : null}`] : lines;
    }
    const alone = onlyDrawing(contract);
    if (part === "root" && alone !== undefined) return element(alone, one.parts![alone]!);
    if (part !== "root" && part !== alone) selectors.set(part, markStep(name, part));
    // A drawing is written as its markup says, with its mark on its svg element (0082), in the names JSX has for attributes. One whose markup
    // JSX cannot take as it is (a style or a class of its own, a brace) gets no element, but it has its mark: until a person adds one with it, nothing is taken for it.
    if (svg !== undefined && /\s(style|class)=|[{}]/.test(svg)) return left.push(`${part}: its drawing has a style or a class of its own in its markup, and is not written into a new component. Add it by hand, as an element with data-scope="${name}" data-part="${part}"`) ? [] : [];
    const jsx = (svg ?? "").replace(/\s(?!data-|aria-)([a-z]+(?:[-:][a-z]+)+)=/g, (_, attr: string) => ` ${attr.replace(/[-:](.)/g, (_, letter: string) => letter.toUpperCase())}=`).replace(/^<svg\b/, part === alone ? `<svg ${mark("root")}${shown}` : `<svg ${mark(part)}`);
    const tag = text === undefined ? how.box : how.text;
    const open = `<${tag} ${mark(part)}${part === "root" ? shown : ""}>`;
    const inner = text === undefined ? Object.entries(parts ?? {}).flatMap(([child, one]) => element(child, one)) : [];
    const said = text === undefined ? "" : typeof text === "string" ? `{${JSON.stringify(text)}}` : `{${local(codeName(text.prop))}}`;
    const own = svg !== undefined ? jsx.split("\n") : inner.length ? [open, ...inner.map((line) => `  ${line}`), `</${tag}>`] : [`${open}${said}</${tag}>`];
    // A part that a true/false prop shows is there only when the prop is true.
    return visible ? [`{${shownBy(visible)} ? (`, ...own.map((line) => `  ${line}`), ") : null}"] : own;
  };
  const markup = element("root", contract.anatomy?.root ?? {});
  // Each place is filled once, in one pass over the template: what is written into it is the contract's own text and is never scanned for a place.
  // A place that fills several lines keeps the indent of the line it stands on.
  const places: Record<string, string[]> = { Name: [name], props: typed, params: taken, markup };
  const text = template.replace(/\{\{(Name|props|params|markup)\}\}/g, (_, place: string, at: number) => places[place]!.join(`\n${/^[ \t]*/.exec(template.slice(template.lastIndexOf("\n", at - 1) + 1))![0]}`));
  // What it uses is imported before the template's own imports, or after what stands at the top of a file that has none.
  const at = /^import\b/m.exec(text)?.index ?? /^(?:\s*(?:\/\/.*|"use \w+";?)\n)*/.exec(text)![0].length;
  return { name, text: text.slice(0, at) + [...uses.values()].map(({ line }) => `${line}\n`).join("") + text.slice(at), selectors, props, left };
}

/** `undo` takes away again what the call made, and nothing else. */
export type Created = { project: Project; file: string; sheet?: string; exportName: string; selectors: Map<string, string>; left: string[]; undo(): void } | { problem: string };

/**
 * Writes a new component for a contract that names none, and keeps it only if it stands: no new error in the project's type check, and
 * the reader reads back exactly the contract's props, options and defaults. Otherwise what this call made is taken away again.
 * Nothing that is there is ever written over: the file is made with the flag that fails where one exists. `pictures`: what it shows, beside it (0206).
 */
export function createComponent(project: Project, how: Creation, contract: Contract, disabledProp: string, others: Map<string, Contract>, pictures: [file: string, bytes: Buffer][] = []): Created {
  const draft = draftComponent(readFileSync(path.join(project.root, how.template), "utf8"), contract, how, disabledProp, others);
  if (typeof draft === "string") return { problem: draft };
  const file = how.file.replaceAll("{Name}", draft.name);
  const sheet = how.styles?.replaceAll("{Name}", draft.name);
  const before = new Set(errors(project).map((e) => e.key));
  // Only what this call made is ever taken away: each file, and the folders made for it, where they are empty again.
  const made: { file: string; folder?: string; there?: true }[] = [];
  const undo = () => {
    for (const one of made.splice(0).reverse()) {
      if (one.there) rmSync(one.file);
      for (let dir = path.dirname(one.file); one.folder && dir.startsWith(one.folder); dir = path.dirname(dir)) {
        try {
          rmdirSync(dir);
        } catch {
          break;
        }
      }
    }
  };
  // The stylesheet starts with no declarations. They are written once a render has proved them.
  for (const [name, text] of [[file, draft.text], ...(sheet === undefined ? [] : [[sheet, sheetText(draft.name, [])]]), ...pictures] as [string, string | Buffer][]) {
    const one: (typeof made)[number] = { file: path.join(project.root, name) };
    made.push(one);
    try {
      one.folder = mkdirSync(path.dirname(one.file), { recursive: true });
      writeFileSync(one.file, text, { flag: "wx" });
      one.there = true;
    } catch (error) {
      // Whatever fails here, what the call made so far goes. Only a file that is there is said as that; any other failure is said as what it is.
      undo();
      if (!existsSync(one.file)) return { problem: `${name} could not be written (${(error as Error).message})` };
      return { problem: name === file ? THERE(file, draft.name) : `${name} is there already, where the new component's ${name === sheet ? "stylesheet" : "picture"} would go. Nothing is written over it. Move it; if a run of dsc that was cut short left it, delete it.` };
    }
  }
  // From here on the files exist. Whatever fails, they are taken away again.
  let [next, why]: [Project, string | undefined] = [project, undefined];
  try {
    next = loadProject(project.root, project.tsconfig);
    const broken = errors(next).find((e) => !before.has(e.key));
    why = broken && (sheet !== undefined && /Cannot find name 'styles'/.test(broken.message)
      ? `the template does not import the stylesheet as \`styles\`, which the class names on the elements need (import styles from "./${path.basename(sheet)}";)`
      : `it does not pass the type check (${broken.message})`);
    const read = why ? undefined : readComponent(next, file, draft.name, [disabledProp], [], Object.fromEntries(draft.props.flatMap((prop) => (prop.slot ? [[prop.name, prop.slot]] : []))));
    const said = (list: { name: string; type: string; options?: string[]; preset?: unknown }[]) => JSON.stringify(list.map((prop) => [prop.name, prop.type, prop.options ?? [], prop.preset]).sort());
    if (read && said(read.props.map((prop) => ({ ...prop, preset: prop.default }))) !== said(draft.props)) why = "it does not read back with the contract's props, options and defaults";
  } catch (error) {
    why = (error as Error).message;
  }
  if (!why) return { project: next, file, ...(sheet === undefined ? {} : { sheet }), exportName: draft.name, selectors: draft.selectors, left: draft.left, undo };
  undo();
  return { problem: `${file} was written from ${how.template} and taken away again: ${why}` };
}
/** What is said where a new component's file is there already: what a person does, for each thing the file may be. */
export const THERE = (file: string, name: string) =>
  `${file} is there already, and the contract does not name it. Nothing is written over it. If that file is this component, name it in the contract, under "bindings": "code": { "file": "${file}", "export": "${name}" }. If it is something else, move it. If a run of dsc that was cut short left it, delete it.`;
/** Where a new component for this contract would go, or why it can have none. */
export function placeOf(how: Creation, contract: Contract, disabledProp: string, root: string): { file: string; name: string; there: boolean } | string {
  const draft = draftComponent("", contract, how, disabledProp);
  if (typeof draft === "string") return draft;
  const file = how.file.replaceAll("{Name}", draft.name);
  return { file, name: draft.name, there: existsSync(path.join(root, file)) };
}

/**
 * One declaration of a new component's stylesheet: the rule of the contract it comes from (-1: the part's own styles), its part and field,
 * and its lines. Rule -2 is no rule of the contract: it is what every box starts with, the contract's resting box.
 */
export interface Declared {
  rule: number;
  part: string;
  field: string;
  selector: string;
  lines: string[];
  /** The combinations it is proved in, where they are not the ones its rule gives the field in (0212). */
  where?: (cell: Cell) => boolean;
}
/** The fields the writer can write: the CSS property has the field's own name and takes the contract's value as it is. */
const WRITES = new Set([
  "flex-direction", "justify-content", "align-items", "gap", "flex-wrap", "row-gap", "padding-top", "padding-right", "padding-bottom", "padding-left", "min-width", "min-height", "max-width", "max-height",
  "background-color", "border-top-width", "border-right-width", "border-bottom-width", "border-left-width", "border-color", "border-style", "border-top-color", "border-right-color", "border-bottom-color", "border-left-color",
  "border-top-left-radius", "border-top-right-radius", "border-bottom-right-radius", "border-bottom-left-radius", "outline-width", "outline-color", "outline-offset", "overflow", "opacity", "rotate",
  "color", "font-family", "font-size", "font-weight", "font-style", "line-height", "letter-spacing", "text-transform", "text-decoration-line", "text-align", "text-box", "display",
]);
/** A contract's value as a stylesheet says it. Undefined: not one the writer can write for that field. */
export function cssValue(field: string, said: string): string | undefined {
  // The value in the one form the contract's check and the comparison read it in. Every value below is built from that form, never passed
  // on as it was written: no line goes into a stylesheet that a browser's parser would drop.
  const value = canon(said);
  // A token is written as var(--name), where its name is a name.
  if (isToken(value)) return /^[\w-]+$/.test(tokenId(value)) ? `var(--${tokenId(value)})` : undefined;
  // A part that is not displayed. "shown" over an earlier "none" is not written: which display the element had is not known here.
  if (field === "display") return value === "none" ? "none" : undefined;
  if (WORDS[field]) return WORDS[field].includes(value) ? value : undefined;
  // A generic family is the keyword it is. In quotes it would be a font of that name, which no machine has. A named font is a string.
  if (field === "font-family") return GENERIC_FAMILY.test(value) ? value : cssString(value.replace(/^"(.*)"$/, "$1"));
  const tint = colorOf(value);
  if (tint) return tint.a === 0 ? "transparent" : tint.a === 1 ? color(tint) : `rgb(${tint.r} ${tint.g} ${tint.b} / ${Math.round(tint.a * 100)}%)`;
  return /^-?\d+(\.\d+)?(px)?$/.test(value) || (field === "rotate" && /^-?[\d.]+deg$/.test(value)) || (value === "none" && field.startsWith("max-")) ? value : undefined;
}
/** A value as a stylesheet says it for every one of these fields alike (0088): a token, or a value of fields whose property takes it as it is. */
export function written(fields: string[], value: string): string | undefined {
  const length = (field: string) => /px$/.test(value) && ["width", "height", ...INSETS].includes(field);
  const all = new Set(fields.map((field) => (isToken(canon(value)) || WRITES.has(field) || length(field) ? cssValue(field, value) : undefined)));
  return all.size === 1 ? [...all][0] : undefined;
}
const tinted = (text: string) => text.replace(/#[0-9a-f]{6}(?:\/\d{1,2}%)?|\{[^{}]+\}/g, (tint) => cssValue("color", tint) ?? tint);
/** One field as the declarations that say it on an element that has a look already (0241). `bare`: it has no such line or border at all yet. */
export function lineFor(field: string, value: string, bare: boolean): [string, string][] {
  const css = field === "box-shadow" ? (shadowsOf(canon(value)) ? tinted(canon(value)) : undefined) : written([field], value);
  const style = bare && (field === "outline-width" ? "outline-style" : /^border-.*-width$/.test(field) ? field.replace(/width$/, "style") : undefined);
  return css === undefined ? [] : [[field, css], ...(style ? [[style, "solid"] as [string, string]] : [])];
}
const STATES: Record<string, string> = { hover: ":hover", active: ":active", "focus-visible": ":focus-visible" };
/** A text as a string in a stylesheet. Nothing in it can end the string: a quote and a backslash are escaped, a line break and the like are written by number. */
const cssString = (text: string) => `"${text.replace(/["\\]/g, "\\$&").replace(/[\0-\x1f\x7f]/g, (one) => `\\${one.charCodeAt(0).toString(16)} `)}"`;

/**
 * Every declaration the writer can make from a contract's look, in the contract's order: each part's own styles, then each rule.
 * A rule's selector is the part's own path from the root, class by class, each a child of the one before, so it reaches no other component.
 * Its conditions stand on the root inside :where(), which gives them no weight: of two rules the later one wins, as in the contract.
 */
export function declarationsOf(contract: Contract, disabledProp: string, where?: { root: string; sheet: string; lost?: Set<string>; coming?: Set<string> }, others: Map<string, Contract> = new Map()): Declared[] {
  const theirs = new Map<string, Contract>();
  const [paths, texts, drawn] = [new Map<string, string[]>(), new Set<string>(), new Set<string>()];
  const nested = new Map<string, string>();
  const walk = (name: string, part: Part, above: string[], beside: string[] = [], nth = "") => {
    if (!/^[A-Za-z_][\w-]*$/.test(name)) return;
    paths.set(name, [...above, name]);
    // A component in this one has no class of this stylesheet. It is found by the mark on its own element, and is told its size, place and color alone (0194). What a slot is given is any component, where no other stands beside it.
    const other = part.component === undefined ? undefined : others.get(part.component);
    if (other) theirs.set(name, other);
    if (part.component !== undefined) return void (other ? nested.set(name, part.slot !== undefined && !beside.includes("") ? `[data-scope]${[scopeOf(contract), ...beside].map((scope) => `:not([data-scope="${scope}"])`).join("")}` : nth ? `:nth-child(${nth} of [data-scope="${scopeOf(other)}"])` : `[data-scope="${scopeOf(other)}"]`) : paths.delete(name));
    // A text and a drawing (0082) stand in a line where nothing says otherwise.
    if (part.text !== undefined || part.svg !== undefined) texts.add(name);
    if (part.svg !== undefined) drawn.add(name);
    // Of more than one of a component side by side, each is found by which of them it is (0208).
    const which = (child: string, id?: string) => ((same) => (id !== undefined && same.length > 1 ? String(same.indexOf(child) + 1) : ""))(Object.entries(part.parts!).flatMap(([key, each]) => (each.component === id && each.slot === undefined ? [key] : [])));
    for (const [child, one] of Object.entries(part.parts ?? {})) walk(child, one, [...above, name], Object.entries(part.parts!).flatMap(([key, each]) => (key === child || each.component === undefined ? [] : [((its) => (its && each.slot === undefined ? scopeOf(its) : ""))(others.get(each.component))])), which(child, one.slot === undefined ? one.component : undefined));
  };
  walk("root", contract.anatomy?.root ?? {}, []);
  /** The one drawing of a component with nothing else in it that has a color: it takes the color of the component's own element, which what is around it can give it (0194). */
  const sole = drawn.size === 1 && texts.size === 1 && nested.size === 0 ? [...drawn][0] : undefined;
  const rules = rulesOf(contract);
  const sets = [rules.styles, ...rules.when.map((rule) => rule.set)].flatMap((set) => Object.entries(set)).filter(([part]) => paths.has(part));
  const attribute = (prop: string) => `data-${words(contract.props.find((one) => one.name === prop)?.bindings?.code?.prop ?? prop).join("-")}`;
  const hugs = rules.styles.root?.width === "hug";
  const [all, said] = [cells(spaceOf(contract)), unfold(rules, spaceOf(contract))];
  /** Only these combinations are asked about, while a size is said for one option at a time (0204), or again where its box turns (0212). */
  let among: ((cell: Cell) => boolean) | undefined;
  /** What the contract has for one field of a part, in the combinations and states where a rule gives another field: the one value, or null where there are several. */
  const there = (part: string, field: string, at: number, of: string, what: string, as = (value: string | undefined) => value): string | null | undefined => {
    const found = new Set(all.filter((cell) => (among ? among(cell) : ownerOf(rules, cell, part, field) === at - 1)).map((cell) => as(said.get(lookAddr(cell, of, what)))));
    return found.size > 1 ? null : [...found][0];
  };
  /** Out of the flow where a rule gives a field: one of the part's sides is stated there. */
  const lifted = (part: string, field: string, at: number) => INSETS.some((side) => ![undefined, "auto"].includes(there(part, field, at, part, side) ?? undefined) || there(part, field, at, part, side) === null);
  const onSide = (value: string | undefined) => Math.abs(parseFloat(value ?? "0")) % 180 === 90;
  /** The parts in the layout that are turned by 90 degrees somewhere and are no square there (0233). */
  const spun = new Set([...paths.keys()].filter((part) => !nested.has(part) && all.some((cell) => ((of) => onSide(of("rotate")) && of("width") !== of("height") && INSETS.every((side) => (of(side) ?? "auto") === "auto"))((field: string) => said.get(lookAddr(cell, part, field))))));
  /**
   * A size as the reader reads it (0041). A length is the property itself. Hug and fill are how the box above lays the part out: along its
   * direction a part fills where it grows, across it where it stretches. The root fills as a block and hugs as an inline box.
   * A part's own styles leave out what a bare item has; a rule says the whole size, because it may be taking any of it back.
   */
  const sized = (part: string, field: string, value: string, at: number): string[] | undefined => {
    const [fills, length] = [value === "fill", value === "hug" || value === "fill" ? "auto" : cssValue(field, value)];
    if (length === undefined) return undefined;
    const own = `${field}: ${length};`;
    // A drawing that fills is as large as its box, whatever size its markup has (0194). One that is the component's own element is that box (0195).
    if (part === onlyDrawing(contract)) return undefined;
    if (fills && drawn.has(part)) return [`${field}: 100%;`, "display: block;"];
    // A drawing keeps the size it states (0082): along a flex box the browser would shrink it to the size its markup has, which no layer in Figma does.
    if (length !== "auto" && drawn.has(part)) return [own, "flex-shrink: 0;"];
    if (length !== "auto" && at === 0 && !nested.has(part)) return [own];
    // What a root that fills in height would fill is outside the component.
    if (part === "root") return at === 0 || (fills && field === "height") ? undefined : field === "height" ? [own] : [own, `display: ${fills ? "flex" : "inline-flex"};`];
    // The direction of the box above, where this rule gives the size. A row here and a column there: nothing is said of hug and fill.
    // Out of the flow a part is as large as what is in it, or as its two stated sides make it: nothing is said there either.
    const off = lifted(part, field, at);
    // Over a length of another rule, or of the component's own, even that is said (0212).
    if (off && length === "auto" && (at > 0 || nested.has(part))) return [own];
    const way = off ? undefined : there(part, field, at, paths.get(part)!.at(-2)!, "flex-direction");
    if (!way) return length === "auto" ? undefined : [own];
    // An item of a grid fills its cell as it stands, and else stands at its start.
    if ((there(part, field, at, paths.get(part)!.at(-2)!, COLUMNS) ?? "none") !== "none") return [...(at > 0 || length !== "auto" ? [own] : []), `${field === "width" ? "justify" : "align"}-self: ${fills ? "stretch" : "start"};`];
    const how = (field === "width") === (way === "row") ? `flex: ${fills ? "1" : "0 1 auto"};` : `align-self: ${fills ? "stretch" : "auto"};`;
    // What a component in this one has of its own is spoken over (0194).
    return at > 0 || nested.has(part) ? [own, length === "auto" || !nested.has(part) ? how : "flex-shrink: 0;"] : fills ? [how] : undefined;
  };
  /** The parts held to the middle somewhere, and the boxes that hold an out-of-flow part: its sides are told from that box, so the box has a position of its own. */
  const middles = new Set(sets.filter(([, fields]) => fields["top"] === "center" || fields["left"] === "center").map(([part]) => part));
  const holds = new Set(sets.filter(([, fields]) => INSETS.some((side) => fields[side] != null && fields[side] !== "auto")).map(([part]) => paths.get(part)!.at(-2)));
  /**
   * Where an out-of-flow part stands (0042): its position, and the side. Held to the middle is half of the box in and half of the part's own
   * size back. The way back is one `translate` for both directions, so it is said with the top and the left, from what the contract has for both.
   */
  const placed = (part: string, field: string, value: string, at: number): string[] | undefined => {
    const [near, length] = [field === "top" || field === "left", value === "center" ? "50%" : value === "auto" ? value : cssValue(field, value)];
    if (length === undefined || (value === "center" && !near)) return undefined;
    // Where one is the middle in some of the rule's combinations only, no way back is said here: the other side's rules have to give it, and the render tells.
    const [down, across] = near ? ["top", "left"].map((side) => there(part, field, at, part, side, (one) => (one === "center" ? one : "auto"))) : [null, null];
    const back = down === null || across === null ? undefined : `${across === "center" ? "-50%" : "0"} ${down === "center" ? "-50%" : "0"}`;
    return [...(value === "auto" ? [] : ["position: absolute;"]), `${field}: ${length};`, ...(back !== undefined && (back !== "0 0" || (at > 0 && middles.has(part))) ? [`translate: ${back === "0 0" ? "none" : back};`] : [])];
  };
  /** Backgrounds, the top one first as the contract has them. A picture is written only where the contract names its file and the file is there, as the way to it from the stylesheet. */
  const backgrounds = (part: string, value: string): string[] | undefined => {
    const [list, files] = [backgroundsOf(canon(value)), [...value.matchAll(/url\(([^#]*)#([0-9a-f]{40})/g)].map((hit) => hit[1]!)];
    const none = list && files.find((file) => !where || !file || !inside(where.root, file) || !(where.coming?.has(file) || existsSync(path.join(where.root, file))));
    if (none !== undefined) where?.lost?.add(`the background of ${part} is left By hand: ${none ? `the contract names ${none} for its picture, and no such file is in this folder` : "the contract has its picture's hash and names no file for it"}. A picture is written only from a file in this folder that the contract names, before the "#" of its hash: url(path/to/picture.png#...). Put the file there and name it in the contract before sync writes the component, or write the background into the stylesheet yourself afterwards.`);
    if (!list || none !== undefined) return undefined;
    const from = (file: string) => path.posix.relative(path.posix.dirname(where!.sheet), file).replace(/^(?!\.\.\/)/, "./");
    const fits = list.map((one) => ("hash" in one && one.fit !== "repeat" ? one.fit : undefined));
    const layers = tinted(canon(value)).replace(PICTURED, () => `url(${JSON.stringify(from(files.shift()!))})`);
    // A picture that covers its box or fits in it stands in the middle and is not repeated. That is said for every background, in their order.
    const fitted = (plain: string, how: (fit: string) => string) => fits.map((fit) => (fit ? how(fit) : plain)).join(", ");
    return [`background-image: ${layers};`, ...(fits.some(Boolean) ? [`background-size: ${fitted("auto", (fit) => fit.split(" at ")[0]!)};`, `background-position: ${fitted("0% 0%", (fit) => fit.split(" at ")[1] ?? "center")};`, `background-repeat: ${fitted("repeat", () => "no-repeat")};`] : [])];
  };
  /** A part with a border, holding one that reaches into it, and nothing around it that a clip of the whole box would cut off (0217). */
  const edged = (part: string): boolean => {
    const some = (holds: (name: string, field: string, value: string) => boolean) => sets.some(([name, fields]) => Object.entries(fields).some(([field, value]) => value != null && holds(name, field, value)));
    return some((name, field, value) => name === part && /^border-.*-width$/.test(field) && value !== "0px") && some((name, field, value) => paths.get(name)!.at(-2) === part && (INSETS as readonly string[]).includes(field) && value.startsWith("-"))
      && !some((name, field, value) => name === part && (field === "outline-width" ? value !== "0px" : field === "box-shadow" && (shadowsOf(canon(value)) ?? []).some((one) => !one.inset)));
  };
  /** One field of a part as the lines that say it. Undefined: not something the writer can write. */
  const linesOf = (part: string, field: string, value: string, at: number): string[] | undefined => {
    if (field === "width" || field === "height") {
      const lines = sized(part, field, value, at), length = value === "hug" || value === "fill" ? undefined : cssValue(field, value);
      return lines && length !== undefined && spun.has(part) ? [...lines, "flex-shrink: 0;", `--${field}: ${length};`] : lines;
    }
    // Turned on its side in the layout, it takes the room it then covers, as in Figma (0233).
    if (field === "rotate" && spun.has(part)) return [`rotate: ${value};`, `margin: ${onSide(value) ? "calc((var(--width) - var(--height)) / 2) calc((var(--height) - var(--width)) / 2)" : "0"};`];
    if ((INSETS as readonly string[]).includes(field)) return placed(part, field, value, at);
    if (field === "background-image") return backgrounds(part, value);
    // Figma clips at the outer edge of a border, `overflow` inside it (0217).
    if (field === "overflow" && edged(part)) return [`clip-path: ${value === "hidden" ? "border-box" : "none"};`];
    if (field === "box-shadow") return shadowsOf(canon(value)) ? [`box-shadow: ${tinted(canon(value))};`] : undefined;
    // A text cut off after some lines: the box that counts lines, and what is over them hidden.
    if (field === "line-clamp") return value === "none" ? ["-webkit-line-clamp: none;", "overflow: visible;"] : /^[1-9]\d*$/.test(value) ? ["display: -webkit-box;", "-webkit-box-orient: vertical;", `-webkit-line-clamp: ${value};`, "overflow: hidden;"] : undefined;
    // Shown again where a rule before it hides the part (0078): the display the writer's own element has. A text is a span; a box is laid out or it is not.
    if (field === "display" && value === "shown" && at > 0 && part !== "root" && sets.some(([name, fields]) => name === part && fields.display === "none")) {
      return [`display: ${texts.has(part) ? "inline" : there(part, field, at, part, "flex-direction") === undefined ? "block" : "flex"};`];
    }
    const css = WRITES.has(field) ? cssValue(field, value) : undefined;
    // A grid (0182) says its columns beside what makes it one. Its direction says nothing then.
    if (field === COLUMNS) return columnsText(value) === undefined ? undefined : ["display: grid;", `${field}: ${value.replace(/([\d.]+fr)/g, "minmax(0, $1)")};`];
    // `gap` in a stylesheet is also the room between lines, which a row that wraps has a field of its own for (0176).
    if (css !== undefined && field === "gap" && sets.some(([name, fields]) => name === part && (fields["flex-wrap"] === "wrap" || (fields[COLUMNS] ?? "none") !== "none"))) return [`column-gap: ${css};`];
    // A direction means nothing without a flex box, and an outline's width nothing without a line to draw.
    return css === undefined ? undefined : field === "flex-direction" ? [`display: ${part === "root" && hugs ? "inline-flex" : "flex"};`, `${field}: ${css};`] : field === "outline-width" ? ["outline-style: solid;", `${field}: ${css};`] : [`${field}: ${css};`];
  };
  const reach = (part: string, when = "") => [`.root${when ? `:where(${when})` : ""}`, ...paths.get(part)!.slice(1).map((name) => nested.get(name) ?? `.${name}`)].join(" > ");
  const boxes = [...partsOfLook(contract)].filter((part) => paths.has(part) && !nested.has(part)).map((part): Declared => ({ rule: -2, part, field: "", selector: reach(part), lines: [...(part === "root" && onlyDrawing(contract) !== undefined && rules.styles.root?.overflow !== "hidden" ? ["overflow: visible;"] : []), "box-sizing: border-box;", "border: 0 solid transparent;", ...(holds.has(part) ? ["position: relative;"] : [])] }));
  // A box that holds an out-of-flow part always says its order: that part would lie over the others, whatever the contract has.
  /** What a component in this one has of its own (0203), where its contract has one such value: a rule that gives it that again has to say it. */
  const itsOwn = (part: string, field: string, at: number): string | undefined => {
    const [other, of] = [theirs.get(part), field === "color" ? inkedIn(theirs.get(part))[0]?.name : "root"];
    // As it stands at the options it is given where the rule speaks (0212).
    const its = new Set(!other || of === undefined ? [] : all.filter((cell) => ownerOf(rules, cell, part, field) === at - 1).map((cell) => ownValue({ component: other.id }, of, field, (its) => said.get(lookAddr(cell, part, its)), { contracts: others } as Others)));
    return its.size === 1 ? [...its][0] : undefined;
  };
  /** The options that tell apart where the box around a part is a row and where it is a column, for the combinations a rule gives a size in (0204). */
  const turned = (part: string, field: string, at: number): [string, string][] => {
    const box = paths.get(part)!.at(-2);
    const held = box === undefined ? [] : all.filter((cell) => ownerOf(rules, cell, part, field) === at - 1);
    const ways = (some: Cell[]) => new Set(some.map((cell) => said.get(lookAddr(cell, box!, "flex-direction")))).size;
    if (ways(held) < 2) return [];
    const split = spaceOf(contract).props.find(({ name, options }) => options.every((option) => ways(held.filter((cell) => cell.values[name] === option)) < 2));
    return (split?.options ?? []).map((option) => [split!.name, option]);
  };
  const base = { ...rules.styles, ...Object.fromEntries([...holds].map((box) => [box!, { [Z_ORDER]: "auto", ...rules.styles[box!] }])) };
  const declared = [{ if: {}, set: base }, ...rules.when].flatMap((rule, at) => {
    // An option is a string. A state is its pseudo-class, the disabled one the disabled prop's attribute, and at rest is none of the states the contract has.
    const state = (name: string) => STATES[name] ?? `[${attribute(disabledProp)}="true"]`;
    // A press is read with hover on as well, as a browser has it: what the contract says for hover alone does not hold while pressed.
    const alone = (name: string) => (name === "hover" && contract.states.includes("active") ? ":hover:not(:active)" : state(name));
    const when = Object.entries(rule.if).map(([key, value]) => (key !== "state" ? `[${attribute(key)}=${cssString(value)}]` : value !== REST ? alone(value) : contract.states.length ? `:not(${contract.states.map(state).join(", ")})` : "")).join("");
    // A box this rule turns (0212): what is in it hugs and fills the other way round, so a size an earlier rule gave is said again.
    const again = at === 0 ? [] : Object.entries(rule.set).flatMap(([box, set]) => ((set as Record<string, string | null>)["flex-direction"] == null ? [] : [...paths].filter(([, way]) => way.at(-2) === box).flatMap(([part]) => ["width", "height"].flatMap((field): Declared[] => {
      const where = (cell: Cell) => ownerOf(rules, cell, box, "flex-direction") === at - 1 && ownerOf(rules, cell, part, field) < at - 1;
      among = where;
      const value = there(part, field, at, part, field);
      // What the earlier rule says for one option at a time (0204) is said there.
      const told = all.filter(where).some((cell) => ((by) => (by >= 0 || value === "fill") && turned(part, field, by + 1).length > 0)(ownerOf(rules, cell, part, field)));
      const lines = !told && (value === "hug" || value === "fill") ? linesOf(part, field, value, at) : undefined;
      among = undefined;
      return lines ? [{ rule: at - 1, part, field, selector: reach(part, when), lines, where }] : [];
    }))));
    return again.concat(Object.entries(rule.set).flatMap(([part, fields]) => {
      if (!paths.has(part)) return [];
      return Object.entries(fields).flatMap(([field, value]): Declared[] => {
        // A part's own styles leave out what is at rest: a bare element has that already. A rule says it, where it takes something back.
        if (value === null || (value === OWN && at === 0) || (nested.has(part) && (field === "display" || field === STATE || field.startsWith("prop:"))) || (at === 0 && RESTING[field] === value && !(field === Z_ORDER && holds.has(part)))) return [];
        // The order of a box's layers is said on its parts: each has its place in the order as its z-index. With none stated they lie in their own order.
        const under = field === Z_ORDER ? [...paths].filter(([, way]) => way.at(-2) === part).map(([name]) => name) : undefined;
        const order = value === "auto" ? under : value.split(" ");
        if (under) return under.filter((name) => order!.includes(name)).map((name) => ({ rule: at - 1, part, field, selector: reach(name, when), lines: [`z-index: ${order!.indexOf(name) + 1};`] }));
        // Nothing is taken back where no rule before this one spoke.
        const said = value === OWN ? (sets.some(([name, set]) => name === part && set !== fields && ![undefined, null, OWN].includes(set[field])) ? itsOwn(part, field, at) : undefined) : value;
        const lines = said === undefined ? undefined : linesOf(part, field, said, at);
        if (lines) return [{ rule: at - 1, part, field, selector: reach(field === "color" && part === sole ? "root" : part, when), lines }];
        if (said === undefined || (field !== "width" && field !== "height")) return [];
        const split = turned(part, field, at);
        // Where it takes more than one prop to tell the directions apart, it is said as the box is here, and again where a rule turns that (0212).
        const where = (cell: Cell) => ownerOf(rules, cell, part, field) === at - 1 && ownerOf(rules, cell, paths.get(part)!.at(-2)!, "flex-direction") < at;
        among = split.length || part === "root" ? undefined : where;
        const here = among && linesOf(part, field, said, at);
        among = undefined;
        if (here) return [{ rule: at - 1, part, field, selector: reach(part, when), lines: here, where }];
        return split.flatMap(([key, option]) => {
          among = (cell) => cell.values[key] === option && ownerOf(rules, cell, part, field) === at - 1;
          const lines = linesOf(part, field, said, at);
          among = undefined;
          return lines ? [{ rule: at - 1, part, field, selector: reach(part, `${when}[${attribute(key)}=${cssString(option)}]`), lines }] : [];
        });
      });
    }));
  });
  return [...boxes, ...declared];
}
/** The names of a contract's box parts, the root first. */
function* partsOfLook(contract: Contract): Generator<string> {
  const walk = function* (name: string, part: Part): Generator<string> {
    if (part.text === undefined && part.svg === undefined) yield name;
    for (const [child, one] of Object.entries(part.parts ?? {})) yield* walk(child, one);
  };
  yield* walk("root", contract.anatomy?.root ?? {});
}

/** The stylesheet's text: a rule for each selector, in the order the declarations come, one declaration on a line. */
export function sheetText(name: string, kept: Declared[]): string {
  // What every box starts with and a part's own styles are one rule. Each `when` rule keeps its place among the others, also where an
  // earlier one has the same conditions: the later rule has to win, as in the contract.
  const blocks = new Map<string, string[]>();
  for (const one of kept) {
    const place = `${one.selector}\n${Math.max(one.rule, -1)}`;
    blocks.set(place, [...new Set([...(blocks.get(place) ?? []), ...one.lines])]);
  }
  const head = `/* ${name}: written by dsc from its contract. Each value of the contract in it was read back from a render before it was kept. A box's first lines are what every box starts with, and were not compared. It is yours from here on. */\n`;
  return head + [...blocks].map(([place, lines]) => `\n${place.split("\n")[0]} {\n${lines.map((line) => `  ${line}`).join("\n")}\n}\n`).join("");
}
