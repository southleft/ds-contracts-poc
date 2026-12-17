// The dsc command: five commands, one entry point.
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { NO_STEM, stemOf } from "@dsc/core";
import type { Contract } from "@dsc/core";
import { openBridge } from "./bridge";
import { CONFIG_FILE, findFiles, loadConfig } from "./config";
import type { Config } from "./config";
import { loadProject, readComponent } from "./react/read-props";
import { failing, report } from "./report";
import type { Mode } from "./report";
import { listContracts, run } from "./sync";
import type { Connect, Options, Render } from "./sync";

export { openBridge } from "./bridge";
export { loadConfig } from "./config";

export interface IO {
  /** The folder dsc is run from. It must hold dsc.config.json. */
  cwd: string;
  out: (line: string) => void;
  /** How to reach Figma. Left out, it is the bridge to the plugin. */
  connect?: Connect;
  /** How components are rendered to see how they look. Left out, it is the installed browser. */
  render?: Render;
}

const USAGE = `dsc generate [files]      write a contract for each component that has none (reads React);
                          --from figma [names] does it for the component sets on the Figma page
dsc status [names]        compare contracts, code and Figma; writes nothing
dsc sync [names]          show what would change; --apply writes it,
                          --allow-delete lets it remove props, options and states,
                          --prefer contract|code|figma settles conflicts for that side
dsc check [names]         compare code with the contracts only; for CI
dsc init <patterns>       write a first dsc.config.json; the patterns say where the components
                          are ("src/*/*.tsx"). It writes over nothing

Run the others from the folder that has dsc.config.json. status, sync and check end with
code 1 when anything differs, is blocked, or waits on you.`;

/**
 * A new contract is never written over a file that is there, and so its last agreed copy is not either: that one is named after the
 * contract's file. Names are held against each other without case: on a Mac and on Windows "Button" and "button" are one file, and a
 * repo is checked out there too. Hands back the claim for a new file: why it cannot be made, with both names, or nothing, and then
 * the name is taken for this run.
 */
function claims(known: { path: string }[]): (rel: string) => string | undefined {
  const there = known.map((found) => found.path);
  return (rel) => {
    const other = there.find((one) => one.toLowerCase() === rel.toLowerCase());
    there.push(rel);
    if (other === undefined || other === rel) return other && `${rel} is already there for another component`;
    return `${rel} is not written: ${other} is there for another component, and the two names differ only in case, which is one file on a Mac or on Windows. Nothing is written for this one`;
  };
}

/** Finds components that have no contract yet and gives each an empty one to be filled in. */
function newContracts(config: Config, targets: string[], out: IO["out"]): { fresh: NonNullable<Options["fresh"]>; skipped: number } {
  const project = loadProject(config.root, config.code.tsconfig);
  const known = listContracts(config);
  const claim = claims(known);
  const files = targets.length ? targets.map((target) => path.posix.normalize(target.replace(/\\/g, "/"))) : findFiles(config.root, config.code.components, config.code.ignore);
  if (!files.length) out("no component files found (code.components in dsc.config.json says where to look)");
  const fresh: NonNullable<Options["fresh"]> = [];
  const had: string[] = [];
  let skipped = files.length ? 0 : 1;
  for (const target of files) {
    // `file`, `file#Export`, or `file#Export=Name`: the name the component goes by, where its export's name says too little (Root).
    const [file = "", rest] = target.split("#");
    const [wanted, told] = rest === undefined ? [] : rest.split("=");
    try {
      if (told !== undefined && !/^[A-Za-z][A-Za-z0-9]*$/.test(told)) throw new Error(`${target}: "${told}" is no name for a component: letters and digits, a letter first`);
      const found = readComponent(project, file, wanted, [config.code.disabledProp, ...config.code.props], config.code.attributes);
      const has = known.find((k) => k.contract?.bindings.code?.file === file && k.contract.bindings.code.export === found.exportName);
      const name = told ?? (found.exportName === "default" ? path.basename(file).replace(/\.[^.]+$/, "") : found.exportName);
      if (has) had.push(`${file}: already has a contract (${has.path})`);
      if (has) continue;
      const stem = stemOf(name);
      if (stem === undefined) throw new Error(`${file}: the component's name, "${name}", gives no file name: ${NO_STEM}. Nothing is written for it.`);
      const rel = path.posix.join(config.contracts, `${stem}.contract.json`);
      const why = claim(rel);
      if (why !== undefined) throw new Error(`${file}: ${why}${why.endsWith("another component") ? `. To give this one a name of its own: dsc generate ${file}#${found.exportName}=Name` : ""}`);
      const contract: Contract = { contract: 1, id: `${config.idPrefix}.${stem}`, name, bindings: { code: { file, export: found.exportName } }, props: [], states: [] };
      fresh.push({ path: rel, contract });
    } catch (error) {
      out((error as Error).message);
      skipped++;
    }
  }
  return { fresh, skipped: leftAlone(had, files.length, "components", fresh.length, skipped, targets, out) };
}

/** Having a contract already is what generate expects to find, so it is not a failure. Says so, and hands back how many were skipped for another reason. */
function leftAlone(had: string[], all: number, what: string, made: number, skipped: number, targets: string[], out: IO["out"]): number {
  if (targets.length) had.forEach(out);
  else if (had.length) out(`${had.length} of ${all} ${what} already ${had.length === 1 ? "has a contract and is" : "have a contract and are"} left alone.`);
  if (!made && !skipped) out("Nothing to generate.");
  return skipped;
}

/**
 * Finds the component sets on the configured Figma page that have no contract yet, and gives each an empty one, bound to its set, to be
 * filled in from Figma. With names, those sets; with none, every set on the page. Two sets with one name are not told apart, so neither is taken.
 */
async function setContracts(config: Config, targets: string[], connect: Connect, out: IO["out"]): Promise<{ fresh: NonNullable<Options["fresh"]>; skipped: number }> {
  const { fileKey, page } = config.figma;
  if (!fileKey) throw new Error("figma.file in dsc.config.json is empty, so dsc generate --from figma has no file to read.");
  // A read that could not happen is not a mistake in the command: it is said, nothing is written, and the command ends with code 1.
  const sets = await connect(fileKey).then((link) => link.read([], [], page).then((answer) => answer.sets ?? []).finally(() => link.close())).catch((error) => (error as Error).message);
  if (typeof sets === "string") return out(`Figma was not read: ${sets}. Nothing is written.`), { fresh: [], skipped: 1 };
  const known = listContracts(config);
  const claim = claims(known);
  const fresh: NonNullable<Options["fresh"]> = [];
  const had: string[] = [];
  // What is asked for, and counted, is sets: the ones with the names given, or every set of the page, wherever it lies on it.
  const wanted = targets.length ? sets.filter((set) => targets.includes(set.name)) : sets;
  const where = (set: (typeof sets)[number]) => (set.within?.length ? `in "${set.within.join('" > "')}"` : "on the page itself");
  const boundTo = (set: (typeof sets)[number]) => known.find((k) => k.contract?.bindings.figma?.nodeId === set.nodeId);
  if (!sets.length && !targets.length) out(`Figma has no component sets on the page "${page}" (figma.page in dsc.config.json says where to look)`);
  let [skipped, twins] = [sets.length || targets.length ? 0 : 1, false];
  for (const name of targets.filter((target) => !sets.some((set) => set.name === target))) [skipped] = [skipped + 1, out(`Figma has no component set named "${name}" on the page "${page}".`)];
  for (const name of new Set(wanted.map((set) => set.name))) {
    const same = sets.filter((one) => one.name === name);
    // Two sets with one name are not told apart, so neither is taken. Both are always said, each with where it lies and the contract bound to it,
    // whether or not a contract has that name and whichever lies first.
    if (same.length > 1) {
      const each = same.map((set) => `node ${set.nodeId} ${where(set)}, ${boundTo(set) ? `which ${boundTo(set)!.path} is bound to` : "with no contract"}`);
      out(`Figma has ${same.length} component sets named "${name}" on the page "${page}": ${each.join("; ")}. Give each a name of its own; nothing is written for them.`);
      // Each of them is counted once: one a contract is bound to has a contract, any other is refused. Two with one name end the run with code 1 either way.
      for (const set of same) boundTo(set) ? had.push(`${name}: already has a contract (${boundTo(set)!.path})`) : skipped++;
      twins = true;
      continue;
    }
    const [set, stem] = [same[0]!, stemOf(name)];
    const has = boundTo(set) ?? known.find((k) => k.contract?.name === name);
    const rel = path.posix.join(config.contracts, `${stem}.contract.json`);
    const taken = has || stem === undefined ? undefined : claim(rel);
    const why = stem === undefined ? `Figma has a component set named "${name}", and that name gives no file name: ${NO_STEM}. Rename the set in Figma; nothing is written for it.`
      : taken !== undefined ? `${name}: ${taken}` : undefined;
    if (has) had.push(`${name}: already has a contract (${has.path})`);
    else if (why !== undefined) [skipped] = [skipped + 1, out(why)];
    else fresh.push({ path: rel, contract: { contract: 1, id: `${config.idPrefix}.${stem}`, name, bindings: { figma: { fileKey, nodeId: set.nodeId } }, props: [], states: [] } });
  }
  return { fresh, skipped: leftAlone(had, wanted.length, "component sets", fresh.length, skipped, targets, out) || Number(twins) };
}

/** Writes a first setup file (0062): where the components are is declared, the rest is the same first values for every system. */
function init(cwd: string, components: string[], out: IO["out"]): number {
  if (!components.length) throw new Error('dsc init needs to be told where the components are, as the setup file has it under code.components: dsc init "src/*/*.tsx"');
  if (existsSync(path.join(cwd, CONFIG_FILE))) throw new Error(`${CONFIG_FILE} is already there, and dsc init writes over nothing. Change the file by hand.`);
  const idPrefix = path.basename(cwd).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "ds";
  const first = { config: 1, idPrefix, contracts: "contracts", code: { components, tsconfig: "tsconfig.json", disabledProp: "disabled", styles: [] }, figma: { file: "", page: "DS Contracts", labelCase: "sentence", stateProperty: "State", stateDefault: "Default" } };
  writeFileSync(path.join(cwd, CONFIG_FILE), `${JSON.stringify(first, null, 2)}\n`);
  // Read back by the reader every command uses: init leaves no file the tool refuses.
  const found = findFiles(cwd, loadConfig(cwd).code.components, []).length;
  out(`wrote ${CONFIG_FILE}`);
  out(`  idPrefix: "${idPrefix}", from this folder's name. Every contract's id starts with it`);
  out(`  code.components: finds ${found ? `${found} ${found === 1 ? "file" : "files"}` : "no file. Change it until it finds the components"}`);
  if (!existsSync(path.join(cwd, "tsconfig.json"))) out("  code.tsconfig: there is no tsconfig.json in this folder. Name the project's own");
  out("  code.styles: empty. Name the stylesheets every component needs, such as the tokens");
  out("  code.wrapper: not set. A system that needs a theme or a provider around every component names it there");
  out("  code.attributes: not set. Props that are attributes and no text that is shown (an address, a class name, an id) are named there");
  const post = readdirSync(cwd).find((name) => /^(postcss\.config\.|\.postcssrc)/.test(name));
  if (post) out(`  code.plugins: not set, and this folder has ${post}. Stylesheets are read as they are written, not as PostCSS leaves them, until a built one is named under code.styles or a script named there runs it`);
  out("  figma.file: empty. Figma is not read until it names the file");
  out("Then: dsc generate");
  return 0;
}

export async function main(argv: string[], given: IO): Promise<number> {
  // Every line is printed here. A name from a contract or from Figma can carry the codes a terminal obeys, or the marks that turn text around
  // so that a line reads as another: each but the line break becomes "?".
  const io: IO = { ...given, out: (line) => given.out(line.replace(/[\0-\x09\x0b-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g, "?")) };
  try {
    const { values, positionals } = parseArgs({
      args: argv,
      allowPositionals: true,
      options: { apply: { type: "boolean" }, "allow-delete": { type: "boolean" }, prefer: { type: "string" }, from: { type: "string" }, help: { type: "boolean", short: "h" } },
    });
    const [command, ...targets] = positionals;
    if (values.help || !command || !["generate", "status", "sync", "check", "init"].includes(command)) {
      io.out(USAGE);
      return values.help ? 0 : 2;
    }
    if (command === "init") return init(io.cwd, targets, io.out);
    if (values.from && (command !== "generate" || !["react", "figma"].includes(values.from))) throw new Error(command === "generate" ? `dsc generate --from ${values.from}: it reads react or figma.` : "--from goes with dsc generate.");
    const prefer = (["contract", "code", "figma"] as const).find((side) => side === values.prefer);
    if (values.prefer !== undefined && (!prefer || command !== "sync")) throw new Error(prefer ? `--prefer goes with dsc sync: ${command} writes nothing a conflict could wait for.` : `--prefer ${values.prefer}: name the side that settles a conflict, contract, code or figma.`);
    const config = loadConfig(io.cwd);
    const connect = io.connect ?? ((fileKey: string) => openBridge(fileKey));
    const options: Options = { targets, apply: Boolean(values.apply), allowDelete: Boolean(values["allow-delete"]), figma: true, sync: command === "sync", ...(prefer ? { prefer } : {}) };
    let mode: Mode = command === "sync" ? (options.apply ? "apply" : "sync") : "status";
    let skipped = 0;
    if (command === "check") [options.apply, options.figma] = [false, "dsc check compares code with the contracts"];
    if (command === "status") options.apply = false;
    if (command === "generate") {
      const drawn = values.from === "figma";
      const found = drawn ? await setContracts(config, targets, connect, io.out) : newContracts(config, targets, io.out);
      skipped = found.skipped;
      if (!found.fresh.length) return skipped ? 1 : 0;
      // From Figma the set is only read: the contract is made from it, and nothing is written to it.
      Object.assign(options, { targets: found.fresh.map((f) => f.path), apply: true, allowDelete: false, figma: drawn ? true : "dsc generate reads code", fresh: found.fresh, ...(drawn ? { onlyRead: true } : {}) });
      mode = "apply";
    }
    const result = await run(config, options, connect, io.render);
    if (!result.items.length) {
      io.out(`There are no contracts in ${config.contracts}/ yet. dsc generate writes one for each component.`);
      return 1;
    }
    for (const line of report(result, mode)) io.out(line);
    return failing(result) || skipped ? 1 : 0;
  } catch (error) {
    io.out((error as Error).message);
    // A run that threw after it wrote says what it wrote: the error alone would leave changed files unsaid.
    const wrote = (error as { wrote?: string[] }).wrote ?? [];
    if (wrote.length) for (const line of ["", "Before that error, this run had changed, and it stays changed:", ...wrote.map((one) => `  ${one}`), "Nothing after it was written. Run dsc status to see where the sides stand now."]) io.out(line);
    return 2;
  }
}
