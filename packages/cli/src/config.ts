// dsc.config.json: what a design system declares about itself. Nothing here is guessed.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { FIRST_MODE, STATES, canon } from "@dsc/core";
import type { LabelCase, Naming, State } from "@dsc/core";

export interface Config {
  /** The folder that holds dsc.config.json. Every path in the config is relative to it. */
  root: string;
  idPrefix: string;
  contracts: string;
  code: {
    components: string[];
    ignore: string[];
    tsconfig: string;
    disabledProp: string;
    /** Stylesheets every component needs to look right (tokens, resets), relative to the root. */
    styles: string[];
    /** Where a component's own stylesheet is, where its file imports none (0255): `{file}` is the component's file without its extension. */
    sheet?: string;
    /** Those of `styles` a build made (0073): git passes over them, and not over the folder of the setup file. */
    built: string[];
    /** Names the project's build puts a value in place of (0074), each with its value as JSON text. */
    define: Record<string, string>;
    /** "component": an .svg file a script imports is a component (0076). Left out: its address. */
    svg?: "component";
    /** Props that are attributes (an address, a class name, an id): not carried, and given no sample text (0063). */
    attributes: string[];
    /** Props that take a component, each with the id of the contract it is shown with (0168); `file:prop` for one component's alone. */
    slots: Record<string, string>;
    /** Props to read though the component takes them from React's types or from a package (0113). */
    props: string[];
    /** What an attribute is mounted with, by the prop's name (0092): a text, or the path of a picture file, given as the picture. Each is an attribute too. */
    samples: Record<string, string>;
    /** The attributes a script sets on an element in place of a state the browser knows (0144), by that state: hover, active, focus, focus-visible. */
    states: Record<string, string>;
    /** The start of an address a script asks for, to the folder of the project whose files the app serves there (0368). */
    serve: Record<string, string>;
    /** Each further mode of Figma's collections, by its name, and how code shows it (0161): a class, an attribute, or the media query for a dark screen. */
    modes: Record<string, string>;
    /** The browser that renders the components. Left out: Chrome, Chromium or Edge, where they are usually installed. */
    browser?: string;
    /** The width a component that fills is first shown at (0050): pixels or a token, in the contract's form however the file spells it. A new contract takes it; left out, none is declared. */
    width?: string;
    /** The component every component is mounted inside (0053), written `file#Export` in the setup file. Left out: each is mounted bare. */
    wrapper?: { file: string; exportName: string };
    /** The script that exports the project's own build steps, as plugins for the reader's bundler (0093). */
    plugins?: string;
    /** The form of a utility class for a value of one's own, such as "{name}-[{value}]" (0173), and after a space one that names the property, such as "[{property}:{value}]" (0244). */
    classes?: string;
    /**
     * How a new component is written for a contract that names none. Left out: none is written. `template`: the template's file.
     * `file`: where the component goes, with `{Name}` for its name. `box` and `text`: the element a box part and a text part are written as.
     * `styles`: where its stylesheet goes, a CSS Module. Left out: none is written.
     */
    create?: { template: string; file: string; box: string; text: string; styles?: string; tokens?: string };
  };
  /**
   * `fileKey` is empty until the owner names the one file this project may write to.
   * `collection`: the variable collection new variables are made in. Left out: none are made.
   * `variables`: the token a variable stands for where its code syntax in Figma names none (0058): `"Spacing/*": "space-*"`.
   */
  figma: { fileKey: string; page: string; collection?: string; variables?: Record<string, string>; fonts: Record<string, string> };
  naming: Naming;
}

export const CONFIG_FILE = "dsc.config.json";
/** Whether a path from a contract stays in the setup file's folder. It is resolved first: one that starts inside and leaves on the way is outside. */
export function inside(root: string, file: string): boolean {
  const way = path.relative(root, path.resolve(root, file));
  return way !== "" && way.split(path.sep)[0] !== ".." && !path.isAbsolute(way);
}
const CASES: LabelCase[] = ["sentence", "title", "same"];
type Bag = Record<string, unknown>;
const bag = (value: unknown): Bag => (typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Bag) : {});

export function loadConfig(root: string): Config {
  const file = path.join(root, CONFIG_FILE);
  if (!existsSync(file)) throw new Error(`no ${CONFIG_FILE} in ${root}. Run dsc from the folder that has one.`);
  let raw: Bag;
  try {
    raw = bag(JSON.parse(readFileSync(file, "utf8")));
  } catch (error) {
    throw new Error(`${CONFIG_FILE}: not valid JSON (${(error as Error).message})`);
  }
  const errors: string[] = [];
  const text = (value: unknown, where: string): string => {
    if (typeof value === "string" && value) return value;
    errors.push(`${where}: must be a non-empty string`);
    return "";
  };
  const list = (value: unknown, where: string, required: boolean): string[] => {
    if (Array.isArray(value) && value.every((item) => typeof item === "string") && (value.length || !required)) return value;
    if (value !== undefined || required) errors.push(`${where}: must be a list of ${required ? "at least one string" : "strings"}`);
    return [];
  };
  const maybe = (value: unknown, where: string) => (value === undefined ? {} : { [where.split(".")[1]!]: text(value, where) });
  const code = bag(raw.code);
  const figma = bag(raw.figma);
  // A key the tool does not know is a mistake: misspelled, or at the wrong level. Ignored, the tool would run on something nobody declared.
  const only = (given: Bag, known: string[], under: string) => {
    for (const key of Object.keys(given)) if (!known.includes(key)) errors.push(`${under}${key}: not a key the setup file has ${under ? `under "${under.slice(0, -1)}"` : "at its top"}. The keys there are: ${known.join(", ")}`);
  };
  only(raw, ["config", "idPrefix", "contracts", "code", "figma"], "");
  only(code, ["components", "ignore", "tsconfig", "disabledProp", "styles", "browser", "create", "width", "wrapper", "attributes", "slots", "props", "samples", "states", "serve", "modes", "define", "svg", "plugins", "classes", "sheet"], "code.");
  const outside = (file: string) => path.isAbsolute(file) || path.relative(root, path.resolve(root, file)).startsWith("..") || !statSync(path.resolve(root, file), { throwIfNoEntry: false })?.isFile();
  if (code.plugins !== undefined && outside(text(code.plugins, "code.plugins"))) errors.push(`code.plugins: ${String(code.plugins)} is not a file in the setup file's folder. It is the script that exports your build's plugins`);
  const forms = code.classes === undefined ? [] : [code.classes].flat();
  if (forms.some((one) => !/^\S*\{(name|property)\}\S*\{value\}\S*$/.test(String(one))) || forms.length > 2) errors.push('code.classes: must hold {name} and {value}, such as "{name}-[{value}]", or be a list of that and a form with {property}, such as "[{property}:{value}]"');
  const samples = bag(code.samples) as Record<string, string>;
  const slots = bag(code.slots) as Record<string, string>;
  if (Object.values(slots).some((value) => typeof value !== "string" || !value)) errors.push("code.slots: must be a table from a prop's name to the id of the contract it is shown with");
  const states = bag(code.states) as Record<string, string>;
  if (Object.entries(states).some(([state, names]) => !/^(hover|active|focus|focus-visible)$/.test(state) || typeof names !== "string")) errors.push("code.states: must be a table from hover, active, focus or focus-visible to the attributes a script sets in that state");
  const serve = bag(code.serve) as Record<string, string>;
  for (const [start, folder] of Object.entries(serve)) if (typeof folder !== "string" || path.isAbsolute(folder) || path.relative(root, path.resolve(root, folder)).startsWith("..") || !statSync(path.resolve(root, folder), { throwIfNoEntry: false })?.isDirectory()) errors.push(`code.serve: "${start}" must name a folder in the setup file's folder, whose files the app serves at that address (0368)`);
  const modes = bag(code.modes) as Record<string, string>;
  for (const [mode, how] of Object.entries(modes)) {
    if (mode === FIRST_MODE) errors.push(`code.modes: "${FIRST_MODE}" is the name the last agreed values have for the first mode, the look at rest. Name the further modes only`);
    if (typeof how !== "string" || !/^(\.[\w-]+|\[[\w-]+(=(["']?)[\w-]+\3)?\]|\(prefers-color-scheme: *dark\))$/.test(how)) errors.push(`code.modes: "${mode}" must name a class (.dark), an attribute ([data-theme=dark]) or (prefers-color-scheme: dark)`);
  }
  if (Object.values(samples).some((value) => typeof value !== "string")) errors.push("code.samples: must be a table from a prop's name to the text it is mounted with, or to the path of a picture");
  // Text, and nothing made into text: a list with one width in it would read as that width.
  if (code.width !== undefined && !(typeof code.width === "string" && /^(\d+(\.\d+)?px|\{[\w-]+\})$/.test(code.width))) errors.push("code.width: must be pixels (such as 320px) or a token (such as {space-80})");
  // A component of the project, by its file and its name: what the system needs around every component (a theme, a provider).
  const [, wrapFile = "", wrapName = ""] = /^([^#]+)#([A-Za-z_$][\w$]*)$/.exec(typeof code.wrapper === "string" ? code.wrapper : "") ?? [];
  if (code.wrapper !== undefined && !wrapFile) errors.push("code.wrapper: must be a file and the name it exports the component under, such as src/Theme.tsx#Theme");
  else if (wrapFile && outside(wrapFile)) {
    errors.push(`code.wrapper: ${wrapFile} is not a file in the setup file's folder. It is the component every component is mounted inside`);
  }
  const made = code.create === undefined ? undefined : bag(code.create);
  if (made) only(made, ["template", "file", "styles", "box", "text", "tokens"], "code.create.");
  const create = made && {
    // A path is used as it is written, to find a file and to name it. So it is written the one way: "./src/x" is "src/x".
    template: path.posix.normalize(text(made.template, "code.create.template")), file: path.posix.normalize(text(made.file, "code.create.file")), box: text(made.box, "code.create.box"), text: text(made.text, "code.create.text"),
    ...(made.styles === undefined ? {} : { styles: path.posix.normalize(text(made.styles, "code.create.styles")) }),
    ...(made.tokens === undefined ? {} : { tokens: path.posix.normalize(text(made.tokens, "code.create.tokens")) }),
  };
  // Every path stays in this folder, and a new component goes where components are looked for: else the tool would write a file it never reads.
  for (const key of ["template", "file", "styles", "tokens"] as const) {
    const place = create?.[key];
    if (place !== undefined && (path.isAbsolute(place) || place.split(/[\\/]/).includes(".."))) errors.push(`code.create.${key}: must be a path inside the folder of ${CONFIG_FILE}`);
    else if (place?.includes("\\")) errors.push(`code.create.${key}: must be written with "/" between its folders`);
  }
  if (create?.styles !== undefined && !(create.styles.includes("{Name}") && create.styles.endsWith(".module.css"))) errors.push("code.create.styles: must have {Name} in it and end in .module.css: the stylesheet of a new component is a CSS Module of its own");
  if (create?.tokens !== undefined && !/(?<!\.module)\.css$/.test(create.tokens)) errors.push("code.create.tokens: must end in .css and not in .module.css: tokens are for every component");
  const sample = create?.file.replaceAll("{Name}", "Name") ?? "";
  const [components, ignore] = [list(code.components, "code.components", true), list(code.ignore, "code.ignore", false)];
  // A template that is not there, or is no file, is a mistake in the setup file. It is found here, not when sync --apply comes to read it.
  if (create && !errors.some((error) => error.startsWith("code.create.template"))) {
    // Whatever the file system answers for the path, it is said here by name: a path that runs through a file, or a folder that cannot be searched, too.
    let found: string;
    try {
      const stat = statSync(path.join(root, create.template), { throwIfNoEntry: false });
      found = stat === undefined ? "is not there" : stat.isFile() ? "" : "is not a file";
    } catch (error) {
      found = `could not be looked at (${(error as NodeJS.ErrnoException).code ?? (error as Error).message})`;
    }
    if (found) errors.push(`code.create.template: ${create.template} ${found}. It is the file a new component is written from`);
  }
  if (create && !create.file.includes("{Name}")) errors.push("code.create.file: must have {Name} in it, which stands for the component's name");
  else if (create && (!components.map(pattern).some((p) => p.test(sample)) || ignore.map(pattern).some((p) => p.test(sample)))) {
    errors.push(`code.create.file: "${create.file}" is not where code.components finds components (${components.join(", ")}), so a component written there would never be read`);
  }
  only(figma, ["file", "page", "collection", "variables", "fonts", "labelCase", "stateProperty", "stateDefault", "stateLabels"], "figma.");
  for (const [from, to] of Object.entries(bag(figma.fonts))) if (typeof to !== "string" || !to.trim()) errors.push(`figma.fonts: "${from}" must name the family Figma draws in its place`);
  const stars = (name: unknown) => (typeof name === "string" && name.trim() && name.split("*").length < 3 ? name.split("*").length : 0);
  for (const [from, to] of Object.entries(bag(figma.variables))) {
    if (!stars(from) || stars(from) !== stars(to) || !/^[\w*-]+$/.test(to as string)) errors.push(`figma.variables: "${from}" must name a variable and its token ("Spacing/2": "space-2"), with one * in both or in neither ("Spacing/*": "space-*")`);
  }
  const link = typeof figma.file === "string" ? figma.file : "";
  const fileKey = /figma\.com\/(?:design|file)\/([A-Za-z0-9]+)/.exec(link)?.[1] ?? (/^[A-Za-z0-9]*$/.test(link) ? link : "");
  if (link && !fileKey) errors.push("figma.file: must be a Figma file link, a file key, or empty");
  if (!CASES.includes(figma.labelCase as LabelCase)) errors.push(`figma.labelCase: must be one of ${CASES.join(", ")}`);
  const stateLabels: Partial<Record<State, string>> = {};
  for (const [state, label] of Object.entries(bag(figma.stateLabels))) {
    if (STATES.includes(state as State)) stateLabels[state as State] = text(label, `figma.stateLabels.${state}`);
    else errors.push(`figma.stateLabels: "${state}" is not one of ${STATES.join(", ")}`);
  }
  // A name with a star in it is a pattern (0071): a build names its stylesheet anew each time.
  const styles = list(code.styles, "code.styles", false).flatMap((name) => (name.includes("*") ? (found => (found.length ? found : (errors.push(`code.styles: "${name}" finds no file`), [])))(findFiles(root, [name], [])) : [name]));
  // The stylesheet the tool writes tokens into (0077) is one of the page's from the day it is there.
  if (create?.tokens !== undefined && !styles.includes(create.tokens) && existsSync(path.join(root, create.tokens))) styles.unshift(create.tokens);
  const passed = styles.length ? (spawnSync("git", ["-C", root, "check-ignore", "-z", "--stdin"], { input: [".", ...styles].join("\0"), encoding: "utf8" }).stdout?.split("\0") ?? []) : [];
  if (code.define !== undefined && (code.define !== bag(code.define) || Object.keys(bag(code.define)).some((name) => !/^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)*$/.test(name)))) errors.push('code.define: must be a table from a name the code uses to its value ("PACKAGE_VERSION": "1.0.0")');
  if (code.svg !== undefined && code.svg !== "component") errors.push('code.svg: must be "component", or left out');
  const config: Config = {
    root,
    idPrefix: text(raw.idPrefix, "idPrefix"),
    contracts: text(raw.contracts, "contracts"),
    code: {
      components,
      ignore,
      tsconfig: text(code.tsconfig, "code.tsconfig"),
      disabledProp: text(code.disabledProp, "code.disabledProp"),
      styles,
      // A package's stylesheet is no build of the project's, though git passes over it (0401).
      built: passed.includes(".") ? [] : styles.filter((name) => passed.includes(name) && !name.split(/[\\/]/).includes("node_modules")),
      attributes: [...new Set([...list(code.attributes, "code.attributes", false), ...Object.keys(samples)])],
      props: list(code.props, "code.props", false),
      slots,
      samples,
      states,
      serve,
      modes,
      define: Object.fromEntries(Object.entries(bag(code.define)).map(([name, value]) => [name, JSON.stringify(value)])),
      ...(code.svg === "component" ? { svg: "component" as const } : {}),
      ...(code.sheet === undefined ? {} : { sheet: text(code.sheet, "code.sheet") }),
      ...maybe(code.browser, "code.browser"),
      ...maybe(code.plugins, "code.plugins"),
      ...(forms.length ? { classes: forms.join(" ") } : {}),
      ...(code.width === undefined ? {} : { width: canon(String(code.width)) }),
      ...(wrapFile ? { wrapper: { file: wrapFile.replace(/\\/g, "/"), exportName: wrapName } } : {}),
      ...(create ? { create } : {}),
    },
    figma: { fileKey, page: text(figma.page, "figma.page"), ...maybe(figma.collection, "figma.collection"), ...(figma.variables === undefined ? {} : { variables: bag(figma.variables) as Record<string, string> }), fonts: bag(figma.fonts) as Record<string, string> },
    naming: {
      labelCase: figma.labelCase as LabelCase,
      stateProperty: text(figma.stateProperty, "figma.stateProperty"),
      stateDefault: text(figma.stateDefault, "figma.stateDefault"),
      ...(Object.keys(stateLabels).length ? { stateLabels } : {}),
    },
  };
  if (errors.length) throw new Error(`${CONFIG_FILE}:\n  ${errors.join("\n  ")}`);
  return config;
}

/** A glob with * (inside one folder) and ** (any depth), as a pattern over forward-slash paths. */
function pattern(glob: string): RegExp {
  const escape = (part: string) => part.replace(/[.+^${}()|[\]\\?]/g, "\\$&");
  const body = glob
    .split("**/")
    .map((piece) => piece.split("**").map((part) => part.split("*").map(escape).join("[^/]*")).join(".*"))
    .join("(?:.*/)?");
  return new RegExp(`^${body}$`);
}

/** The files under `root` that match one of `globs` and none of `ignore`, sorted. */
export function findFiles(root: string, globs: string[], ignore: string[]): string[] {
  const wanted = globs.map(pattern);
  const unwanted = ignore.map(pattern);
  const walk = (dir: string): string[] =>
    readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((entry) => {
      if (entry.name.startsWith(".") || entry.name === "node_modules") return [];
      const rel = path.posix.join(dir, entry.name);
      return entry.isDirectory() ? walk(rel) : [rel];
    });
  return walk("")
    .filter((file) => wanted.some((p) => p.test(file)) && !unwanted.some((p) => p.test(file)))
    .sort();
}
