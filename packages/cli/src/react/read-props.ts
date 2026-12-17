// Reads a component's props with the TypeScript type checker, so the styling method does not matter.
import path from "node:path";
import ts from "typescript";
import type { CodeComponent, CodeProp, TypeName, Value } from "@dsc/core";

export interface Project {
  /** The folder that holds dsc.config.json. Files are named relative to it. */
  root: string;
  tsconfig: string;
  program: ts.Program;
  /** The other projects the tsconfig names (its references), where it has no file of its own: a new Vite project's is so. */
  others?: string[];
}

export function loadProject(root: string, tsconfig: string): Project {
  const file = path.resolve(root, tsconfig);
  if (!ts.sys.fileExists(file)) throw new Error(`${tsconfig}: no such file (code.tsconfig in dsc.config.json points to it)`);
  const fail = (d: ts.Diagnostic) => {
    throw new Error(`${tsconfig}: ${ts.flattenDiagnosticMessageText(d.messageText, " ")}`);
  };
  const parsed = ts.getParsedCommandLineOfConfigFile(file, { noEmit: true }, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: fail });
  if (!parsed) throw new Error(`${tsconfig}: could not be read`);
  const others = parsed.fileNames.length ? [] : (parsed.projectReferences ?? []).map((one) => path.relative(root, one.path).split(path.sep).join("/"));
  return { root, tsconfig, program: ts.createProgram({ rootNames: parsed.fileNames, options: parsed.options }), ...(others.length ? { others } : {}) };
}

/** A component found in the program: its own props and where its defaults are written. */
export interface Located {
  exportName: string;
  source: ts.SourceFile;
  /** Props declared in the project (or named in `keep`), in the order written. */
  props: ts.Symbol[];
  /** How many more props come from outside the project. */
  inherited: number;
  /** Those of them a package declares, not React's own types (0262). */
  packaged: string[];
  /** Props that only some shapes of a union props type have: those read (0069), and those the shapes give different types, which are not. */
  some: string[];
  partial: string[];
  /** Where the component takes its props apart, when it does. */
  pattern?: ts.ObjectBindingPattern;
  bindings: Map<string, ts.BindingElement>;
}

export const outside = (program: ts.Program, node: ts.Node): boolean => {
  const source = node.getSourceFile();
  return program.isSourceFileFromExternalLibrary(source) || program.isSourceFileDefaultLibrary(source) || source.fileName.includes("/node_modules/");
};

const resolved = (checker: ts.TypeChecker, symbol: ts.Symbol) => (symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol);

/** The function behind a component, through forwardRef, memo and the like. */
function functionOf(checker: ts.TypeChecker, symbol: ts.Symbol, depth = 0): ts.FunctionLikeDeclaration | undefined {
  const unwrap = (node: ts.Expression): ts.FunctionLikeDeclaration | undefined => {
    if (ts.isArrowFunction(node) || ts.isFunctionExpression(node)) return node;
    if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) return unwrap(node.expression);
    if (ts.isCallExpression(node) && node.arguments[0]) return unwrap(node.arguments[0]);
    const target = ts.isIdentifier(node) && depth < 5 ? checker.getSymbolAtLocation(node) : undefined;
    return target && functionOf(checker, resolved(checker, target), depth + 1);
  };
  for (const d of symbol.getDeclarations() ?? []) {
    if (ts.isFunctionDeclaration(d)) return d;
    const start = ts.isVariableDeclaration(d) ? d.initializer : ts.isExportAssignment(d) ? d.expression : undefined;
    const found = start && unwrap(start);
    if (found) return found;
  }
  return undefined;
}

function patternOf(fn: ts.FunctionLikeDeclaration | undefined): ts.ObjectBindingPattern | undefined {
  const param = fn?.parameters[0];
  if (!fn || !param) return undefined;
  if (ts.isObjectBindingPattern(param.name)) return param.name;
  if (!ts.isIdentifier(param.name) || !fn.body || !ts.isBlock(fn.body)) return undefined;
  for (const statement of fn.body.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const d of statement.declarationList.declarations) {
      const fromProps = d.initializer && ts.isIdentifier(d.initializer) && d.initializer.text === param.name.text;
      if (fromProps && ts.isObjectBindingPattern(d.name)) return d.name;
    }
  }
  return undefined;
}

/**
 * Finds a component. With no export name it takes the export named like the file, then
 * the default export, then the one export that is named like the file but for its capitals, dashes and underscores. `keep` lists props to read even when they are declared outside the project.
 */
export function locate(project: Project, file: string, exportName?: string, keep: string[] = []): Located {
  const { program } = project;
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(path.resolve(project.root, file));
  if (!source) throw new Error(`${file}: not part of the TypeScript project (${project.tsconfig})${project.others ? `. ${project.tsconfig} names other projects (${project.others.join(", ")}): set code.tsconfig in dsc.config.json to the one this file is in` : ""}`);
  const module = checker.getSymbolAtLocation(source);
  const exports = module ? checker.getExportsOfModule(module) : [];
  const stem = path.basename(file).replace(/\.[^.]+$/, "");
  // Named like the file: spelled as it is, or, with no such export and no default one, whatever its capitals, dashes and underscores
  // (icon-button.tsx gives IconButton), where one export is.
  const plain = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
  const like = exports.filter((e) => plain(e.name) === plain(stem));
  const chosen = exportName
    ? exports.find((e) => e.name === exportName)
    : (exports.find((e) => e.name === stem) ?? exports.find((e) => e.name === "default") ?? (like.length === 1 ? like[0] : undefined));
  const which = !exportName && like.length > 1 ? `. ${like.map((e) => e.name).join(" and ")} are both named like the file: say which, as ${file}#${like[0]!.name}` : "";
  if (!chosen) throw new Error(`${file}: no export named "${exportName ?? stem}"${exportName ? "" : " and no default export"}${which}`);
  const symbol = resolved(checker, chosen);
  const type = checker.getTypeOfSymbol(symbol);
  // A component that takes another element through "as" has a generic signature first, whose props are not known until it is used: the plain one is read.
  // A class is read by what its constructor takes (0127): it has no parameters to find a default in, so each is seen in the look.
  const signature = type.getCallSignatures().find((one) => !one.typeParameters?.length) ?? type.getCallSignatures()[0] ?? type.getConstructSignatures()[0];
  if (!signature) throw new Error(`${file}: "${chosen.name === "default" ? symbol.name : chosen.name}" is not a function component`);
  const first = signature.getParameters()[0];
  const shape = first && checker.getTypeOfSymbol(first);
  const all = shape ? checker.getPropertiesOfType(shape) : [];
  const own = (p: ts.Symbol) => keep.includes(p.name) || (p.getDeclarations() ?? []).some((d) => !outside(program, d));
  const props = all.filter(own);
  const packaged = all.filter((p) => !own(p) && (p.getDeclarations() ?? []).every((d) => /\/node_modules\//.test(d.getSourceFile().fileName) && !/\/@types\/react\//.test(d.getSourceFile().fileName))).map((p) => p.name).sort();
  // A prop that only some shapes of a union have is read where every shape that has it gives it the same type (0069). TypeScript keeps no order of the shapes.
  const shapes = shape?.isUnion() ? shape.types : [];
  const names = [...new Set(shapes.flatMap((one) => checker.getPropertiesOfType(one).filter(own).map((p) => p.name)))].filter((name) => !all.some((p) => p.name === name));
  const held = names.map((name) => shapes.flatMap((one) => one.getProperty(name) ?? []));
  const agreed = held.map((symbols) => new Set(symbols.map((each) => checker.typeToString(checker.getNonNullableType(checker.getTypeOfSymbol(each))))).size === 1);
  const some = held.filter((_, i) => agreed[i]).map((symbols) => symbols[0]!);
  const partial = names.filter((_, i) => !agreed[i]);
  props.push(...some);
  const pattern = patternOf(functionOf(checker, symbol));
  const bindings = new Map<string, ts.BindingElement>();
  for (const element of pattern?.elements ?? []) {
    const key = element.propertyName ?? element.name;
    if (!element.dotDotDotToken && (ts.isIdentifier(key) || ts.isStringLiteralLike(key))) bindings.set(key.text, element);
  }
  return { exportName: chosen.name, source, props, inherited: all.length - props.length + some.length, packaged, some: some.map((each) => each.name), partial, pattern, bindings };
}

/** The alias a bare type name points to, when it is one. */
export function aliasOf(checker: ts.TypeChecker, node: ts.TypeNode): ts.TypeAliasDeclaration | undefined {
  if (!ts.isTypeReferenceNode(node) || node.typeArguments) return undefined;
  const symbol = checker.getSymbolAtLocation(node.typeName);
  const declaration = symbol && resolved(checker, symbol).declarations?.[0];
  return declaration && ts.isTypeAliasDeclaration(declaration) ? declaration : undefined;
}

/** The string options a type node spells out, in the order written. */
function written(checker: ts.TypeChecker, node: ts.TypeNode | undefined, depth = 0): string[] | undefined {
  if (!node || depth > 5) return undefined;
  if (ts.isParenthesizedTypeNode(node)) return written(checker, node.type, depth);
  if (node.kind === ts.SyntaxKind.UndefinedKeyword || ts.isTypeLiteralNode(node)) return [];
  if (ts.isLiteralTypeNode(node)) return ts.isStringLiteralLike(node.literal) ? [node.literal.text] : undefined;
  if (ts.isUnionTypeNode(node)) {
    const lists = node.types.map((member) => written(checker, member, depth));
    return lists.every((list) => list !== undefined) ? lists.flatMap((list) => list ?? []) : undefined;
  }
  const alias = aliasOf(checker, node);
  return alias ? written(checker, alias.type, depth + 1) : undefined;
}

type Kind = { type: TypeName; options?: string[]; note?: string; switched?: true };

/** What a prop is in contract terms, or the reason it is not carried. Null when TypeScript could not work its type out. */
function classify(checker: ts.TypeChecker, symbol: ts.Symbol): Kind | string | null {
  if (symbol.name === "ref" || symbol.name === "key") return "React's own, which is no prop of the component";
  const type = checker.getNonNullableType(checker.getTypeOfSymbol(symbol));
  if ((type as { intrinsicName?: string }).intrinsicName === "error") return null;
  // What React shows, typed any: content, as React's own children is (0089).
  if (type.flags & (ts.TypeFlags.Any | ts.TypeFlags.Unknown)) return symbol.name === "children" ? { type: "text" } : "typed any or unknown";
  const members = type.isUnion() ? type.types : [type];
  if (members.every((m) => m.flags & ts.TypeFlags.BooleanLike)) return { type: "boolean" };
  // One of its words, a list of them, or a table whose every key takes a word, a list or a table again (a size for each screen width): a choice of the words (0060, 0136). An empty word is none (0120). A type that holds itself is followed once.
  const values = members.flatMap((m) => (m.isStringLiteral() && m.value ? [m.value] : []));
  const within = (type: ts.Type, seen: Set<ts.Type>) => (type.getNumberIndexType() ? [type.getNumberIndexType()!] : checker.getPropertiesOfType(type).map((key) => checker.getTypeOfSymbol(key))).map((one) => worded(checker.getNonNullableType(one), seen));
  const worded = (m: ts.Type, seen = new Set<ts.Type>()): boolean => (m.isUnion() ? m.types : [m]).every((one) => (one.isStringLiteral() ? values.includes(one.value) : (one.flags & ts.TypeFlags.Object) !== 0 && (seen.has(one) || ((holds) => holds.length > 0 && holds.every(Boolean))(within(seen.add(one) && one, seen)))));
  // True, false or a word (`boolean | "indeterminate"`): a choice of the three, true and false given as such (0253).
  if (values.length && members.some((m) => m.flags & ts.TypeFlags.BooleanLike) && members.every((m) => m.flags & ts.TypeFlags.BooleanLike || m.isStringLiteral())) return { type: "enum", options: ["false", "true", ...values], switched: true };
  // Text that the type keeps apart from its words (`string & {}`) leaves the prop a choice of the words (0109).
  const apart = (m: ts.Type) => m.isIntersection() && m.types.some((one) => one.flags & ts.TypeFlags.String);
  const [listed, names] = [members.some((m) => !m.isStringLiteral() && !apart(m) && m.getNumberIndexType()), members.flatMap((m) => (m.isStringLiteral() || apart(m) || m.getNumberIndexType() ? [] : checker.getPropertiesOfType(m).map((key) => key.name))).sort()];
  if (values.length && members.every((m) => m.isStringLiteral() || apart(m) || worded(m))) {
    const declaration = symbol.valueDeclaration;
    const order = [...new Set(written(checker, declaration && ts.isPropertySignature(declaration) ? declaration.type : undefined) ?? [])].filter(Boolean);
    const usable = order.length === values.length && order.every((value) => values.includes(value));
    // The three words every CSS property takes: a style handed through, and no choice of the component's (0109).
    if (["inherit", "initial", "unset"].every((word) => values.includes(word))) return "a CSS property handed through, which only code can express";
    return { type: "enum", options: usable ? order : [...values].sort(), ...(listed || names.length ? { note: `it also takes ${listed ? (names.length ? "a list and a table" : "a list") : "a table"} of its options${names.length ? ` (${names.slice(0, 6).join(", ")}${names.length > 6 ? ` and ${names.length - 6} more` : ""})` : ""}, and ${listed ? (names.length ? "they are" : "the list is") : "the table is"} not carried` } : members.some(apart) ? { note: "it also takes any other text, which is not carried" } : {}) };
  }
  const text = checker.getStringType();
  const takesText = checker.isTypeAssignableTo(text, type);
  if (takesText && checker.isTypeAssignableTo(type, text)) return { type: "text" };
  if (members.some((m) => m.getCallSignatures().length)) return "a function, which only code can express";
  if (members.every((m) => m.flags & ts.TypeFlags.NumberLike)) return "a number";
  // What React shows as it is given (a node) takes a text, a number and true/false alike. Such a prop is content, whatever its name: it is shown with a text.
  const content = takesText && checker.isTypeAssignableTo(checker.getNumberType(), type) && checker.isTypeAssignableTo(checker.getTrueType(), type);
  // A text or an element (`string | ReactElement`) is content too (0283): an element is told by its `type` and `props`.
  const shown = members.every((m) => m.flags & ts.TypeFlags.StringLike || ["type", "props"].every((key) => checker.getPropertyOfType(m, key)));
  if (takesText) return symbol.name === "children" || content || shown ? { type: "text" } : "content other than children";
  return "an object or mixed type";
}

function literal(node: ts.Expression | undefined): Value | undefined {
  if (node && ts.isStringLiteralLike(node)) return node.text;
  if (node?.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node?.kind === ts.SyntaxKind.FalseKeyword) return false;
  return undefined;
}

export function readComponent(project: Project, file: string, exportName?: string, keep: string[] = [], attributes: string[] = [], slots: Record<string, string> = {}): CodeComponent {
  const found = locate(project, file, exportName, [...keep, ...Object.keys(slots)]);
  const checker = project.program.getTypeChecker();
  const props: CodeProp[] = [];
  const notCarried: CodeComponent["notCarried"] = [];
  for (const symbol of found.props) {
    // A prop the setup file names as an attribute (0063), for every component or for this file's alone (0133), is not read further: only code has it.
    const kind = [symbol.name, `${file}:${symbol.name}`].some((name) => attributes.includes(name)) ? "an attribute (code.attributes in the setup file), which only code can express" : classify(checker, symbol);
    // A prop that takes a component (0168): something is in it, or nothing is. It is left out where nothing is.
    const slot = typeof kind === "string" && kind.startsWith("an attribute") ? undefined : slots[symbol.name];
    if (slot !== undefined) {
      const free = (symbol.flags & ts.SymbolFlags.Optional) !== 0 || found.some.includes(symbol.name);
      props.push({ name: symbol.name, type: "boolean", default: !free, optional: free, ...(free ? { absent: true } : {}), slot, ...(typeof kind === "string" && kind.startsWith("a function") ? { bare: true } : {}) });
      continue;
    }
    if (kind === null) {
      throw new Error(`${file}: TypeScript cannot work out the type of prop "${symbol.name}" (a broken import, most likely). Fix that first; read as it is, the prop would look removed.`);
    }
    if (typeof kind === "string") {
      // One code requires is not given at all (0284): where the component then does not render, the line names it.
      notCarried.push({ name: symbol.name, reason: kind, ...((symbol.flags & ts.SymbolFlags.Optional) === 0 && !found.some.includes(symbol.name) && !kind.startsWith("React's own") ? { required: true as const } : {}) });
      continue;
    }
    const { note, ...carried } = kind;
    if (note) notCarried.push({ name: symbol.name, reason: note });
    const loose = found.some.includes(symbol.name);
    if (loose) notCarried.push({ name: symbol.name, reason: "only some shapes of the props have it (the props type is a union): read as a prop that may be left out" });
    const optional = loose || (symbol.flags & ts.SymbolFlags.Optional) !== 0;
    const element = found.bindings.get(symbol.name);
    let value = ((written) => (kind.switched && typeof written === "boolean" ? String(written) : written))(literal(element?.initializer));
    // With no default written (or one of null, 0129), a true/false prop that may be left out is false, and left out of a mount at rest (0121).
    const absent = value === undefined && /^(|null|undefined)$/.test(element?.initializer?.getText() ?? "") && optional && kind.type === "boolean";
    if (absent) value = false;
    const fits = kind.type === "boolean" ? typeof value === "boolean" : typeof value === "string" && (kind.options?.includes(value) ?? true);
    // A text that is no words by default is still mounted with sample words, so the look is not the one with none (0106).
    if (kind.type === "text" && value === "") notCarried.push({ name: symbol.name, reason: "no words by default in code, so its look is read with sample words: with no words the component can look different" });
    props.push({ name: symbol.name, ...carried, ...(fits ? { default: value } : {}), optional, ...(absent ? { absent } : {}) });
  }
  for (const name of found.partial) notCarried.push({ name, reason: "the shapes of the props give it different types (the props type is a union), so it is not read" });
  return { file, exportName: found.exportName, props, notCarried, inherited: found.inherited, packaged: found.packaged };
}
