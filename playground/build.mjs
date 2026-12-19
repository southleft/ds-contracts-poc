// Builds the playground into dist/: the page, the tool for the browser, the files the tool reads, and the state the page starts from.
// That state is made here, by the tool itself, in Node and in the Chrome, Chromium or Edge of this machine. Nothing of it is committed.
// --serve: also serves dist/ on http://localhost:4173/playground/ and builds again when a source changes.
// --board: also writes .board/, the storyboards of the page (board.mjs), and serves it at http://localhost:4173/board/.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, watch, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import { EARLY, header } from "./src/shared/header.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const at = (...names) => path.join(here, ...names);
const [dist, scratch, fixture, starter] = [at("dist"), at(".tmp"), at("../fixtures/ui"), at("../starter")];
const need = createRequire(at("package.json"));
/** The folder of a package, as it is installed. */
const folder = (name) => realpathSync(at("node_modules", name));
const shared = { bundle: true, logLevel: "warning", absWorkingDir: here };

/** A file imported with "?text" is bundled by itself, and its text is the import. */
const asText = { name: "text", setup: (hooks) => {
  hooks.onResolve({ filter: /\?text$/ }, (args) => ({ path: path.resolve(args.resolveDir, args.path.replace("?text", "")), namespace: "text" }));
  hooks.onLoad({ filter: /.*/, namespace: "text" }, async (args) => ({ contents: (await build({ ...shared, entryPoints: [args.path], write: false, format: "iife", minify: true })).outputFiles[0].text, loader: "text", watchFiles: [args.path] }));
} };
/** What the tool's files take from Node, and its two large tools, come from src/node. Anything else of Node's that TypeScript asks for is empty. */
const STANDS = { "node:fs": "fs", "node:path": "path", "node:os": "rest", "node:crypto": "rest", "node:url": "rest", "node:child_process": "child_process", esbuild: "esbuild", typescript: "typescript" };
const inBrowser = { name: "in-browser", setup: (hooks) => {
  hooks.onResolve({ filter: /^(node:\w+|esbuild|typescript)$/ }, (args) => (STANDS[args.path] ? { path: at("src/node", `${STANDS[args.path]}.ts`) } : undefined));
  hooks.onResolve({ filter: /^(fs|path|os|inspector|perf_hooks|crypto|module|url|source-map-support)$/ }, (args) => (args.importer.endsWith("typescript.js") ? { path: args.path, namespace: "empty" } : undefined));
  hooks.onLoad({ filter: /.*/, namespace: "empty" }, () => ({ contents: "module.exports = {}", loader: "js" }));
} };

/** The tool as Node runs it: the same files, with Node's own disk and bundler. The tests run it too. */
export async function forNode() {
  const outfile = path.join(scratch, "engine.mjs");
  await build({ ...shared, entryPoints: [at("src/node-entry.ts")], outfile, platform: "node", format: "esm", target: "node20", packages: "external", plugins: [{ name: "core", setup: (hooks) => {
    hooks.onResolve({ filter: /^@dsc\/core$/ }, () => ({ path: at("../packages/core/src/index.ts") }));
    // The bridge to the plugin is never opened from here: the one thing it needs is left out.
    hooks.onResolve({ filter: /^ws$/ }, () => ({ path: "ws", namespace: "empty" }));
    hooks.onLoad({ filter: /.*/, namespace: "empty" }, () => ({ contents: "export const WebSocketServer = undefined" }));
  } }] });
  return import(`${pathToFileURL(outfile).href}?${statSync(outfile).mtimeMs}`);
}
/** A copy of the fixture to work in, with the starter's other components beside its own (0400: its first four are the fixture's, byte for byte). It stands in this folder, so that React and its types are found. The Figma file it names is the stand-in. */
export function copyOfFixture(name) {
  const dir = path.join(scratch, name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (const one of ["src", "tsconfig.json"]) cpSync(path.join(fixture, one), path.join(dir, one), { recursive: true });
  for (const one of readdirSync(path.join(starter, "src"), { withFileTypes: true })) {
    if (one.isDirectory() && !existsSync(path.join(fixture, "src", one.name))) cpSync(path.join(starter, "src", one.name), path.join(dir, "src", one.name), { recursive: true });
  }
  setUp(dir);
  return dir;
}
/** The fixture's setup file, for the stand-in. `width`: what a new contract is shown at. */
function setUp(dir, width) {
  const config = JSON.parse(readFileSync(path.join(fixture, "dsc.config.json"), "utf8"));
  const code = { ...config.code, attributes: ["type", "aria-label"], ...(width ? { width } : {}) };
  writeFileSync(path.join(dir, "dsc.config.json"), `${JSON.stringify({ ...config, code, figma: { ...config.figma, file: "standin" } }, null, 2)}\n`);
}
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((one) => (one.isDirectory() ? walk(path.join(dir, one.name)) : [path.join(dir, one.name)]));
/** The files of a project that a person or the tool can change, by their path from its folder. */
export const filesOf = (dir) => Object.fromEntries(walk(dir).filter((file) => !file.endsWith(".png")).map((file) => [path.relative(dir, file), readFileSync(file, "utf8")]));

/** Each component's contract, written from code, and its set, drawn from the contract: `dsc generate`, `dsc sync --apply` and `dsc status`. */
export async function firstState(tool) {
  const [dir, figma, said] = [copyOfFixture("first"), tool.emptyFigma(), {}];
  for (const [name, { width }] of Object.entries(tool.LIBRARY)) {
    setUp(dir, width);
    for (const command of [{ command: "generate" }, { command: "sync", apply: true }, { command: "status" }]) said[name] = await tool.perform(dir, figma, { ...command, name });
    if (said[name].code !== 0) throw new Error(`${name} does not start in agreement:\n${said[name].lines.join("\n")}`);
  }
  setUp(dir);
  const stages = {};
  for (const name of Object.keys(tool.LIBRARY)) stages[name] = await tool.bundleForStage(build, dir, name);
  // The pictures the contracts name, by the hash the engine gives each: the stand-in has no other way to show one.
  const files = filesOf(dir);
  const pictures = Object.fromEntries(Object.values(files).flatMap((text) => [...text.matchAll(/url\(([^#()"]+)#([0-9a-f]{40})\)/g)].map(([, file, hash]) => [hash, `data:image/png;base64,${readFileSync(path.join(dir, file)).toString("base64")}`])));
  return { state: { files, figma }, said, stages, pictures, focused: tool.FOCUSED };
}

/**
 * The starter (0400) for the docs site's Components page: each of its committed contracts drawn on an empty stand-in, as a person's first
 * `dsc sync --apply` into a file of their own draws it, and then `dsc status`. A contract that does not draw in agreement ends the build.
 */
export async function galleryState(tool) {
  const dir = path.join(scratch, "starter");
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (const one of ["src", "contracts", "tsconfig.json"]) cpSync(path.join(starter, one), path.join(dir, one), { recursive: true });
  const config = JSON.parse(readFileSync(path.join(starter, "dsc.config.json"), "utf8"));
  writeFileSync(path.join(dir, "dsc.config.json"), `${JSON.stringify({ ...config, figma: { ...config.figma, file: "standin" } }, null, 2)}\n`);
  const [figma, pieces, stages] = [tool.emptyFigma(), [], {}];
  // In the playground's order, which has a component after those it is made of, so their sets are there for its instances.
  const order = Object.keys(tool.LIBRARY);
  const rank = ({ name }) => (order.includes(name) ? order.indexOf(name) : order.length);
  const all = readdirSync(path.join(dir, "contracts")).filter((one) => one.endsWith(".contract.json")).map((one) => {
    const text = readFileSync(path.join(starter, "contracts", one), "utf8");
    return { file: `contracts/${one}`, text, name: JSON.parse(text).name };
  });
  for (const { file, text, name } of all.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name))) {
    const drawn = await tool.perform(dir, figma, { command: "sync", apply: true, name, file });
    const said = await tool.perform(dir, figma, { command: "status", name, file });
    if (drawn.code || said.code) throw new Error(`The starter's ${name} does not draw in agreement:\n${[...drawn.lines, ...said.lines].join("\n")}`);
    const facts = said.lines.find((line) => line.startsWith(`  ${name}: `))?.slice(name.length + 4) ?? "";
    pieces.push({ name, file, text, facts, props: said.props ?? [] });
    stages[name] = await tool.bundleForStage(build, dir, name);
  }
  return { pieces, sets: figma.sets, stages, focused: tool.FOCUSED };
}

/** What the tool reads and never writes: its library, React, the fonts, and React's types. */
function diskFiles(tool) {
  const files = {};
  const put = (name, file) => (files[name] = /\.(woff2|png)$/.test(file) ? { base64: readFileSync(file).toString("base64") } : readFileSync(file, "utf8"));
  for (const file of tool.libraryOf(path.join(scratch, "first"))) put(file.includes("/typescript/lib/") ? `/lib/${path.basename(file)}` : `/work/node_modules/${file.split("/node_modules/").at(-1)}`, file);
  for (const name of ["@types/react", "csstype", "react", "react-dom", "scheduler"]) put(`/work/node_modules/${name}/package.json`, path.join(folder(name), "package.json"));
  for (const [name, list] of [["react", ["index.js", "jsx-runtime.js", "cjs/react.production.js", "cjs/react-jsx-runtime.production.js"]], ["react-dom", ["index.js", "client.js", "cjs/react-dom.production.js", "cjs/react-dom-client.production.js"]], ["scheduler", ["index.js", "cjs/scheduler.production.js"]]])
    for (const one of list) put(`/work/node_modules/${name}/${one}`, path.join(folder(name), one));
  for (const [, one] of readFileSync(path.join(fixture, "src/tokens.css"), "utf8").matchAll(/url\("(inter-ui\/[^"]+)"\)/g)) put(`/work/node_modules/${one}`, path.join(folder("inter-ui"), one.slice("inter-ui/".length)));
  for (const file of walk(path.join(fixture, "src")).filter((one) => one.endsWith(".png"))) put(`/work/src/${path.relative(path.join(fixture, "src"), file)}`, file);
  return files;
}

/** Bundles one of src/ for this build to run. What is only there in a browser is left out of it. */
async function forBuild(entry) {
  const outfile = path.join(scratch, `${entry}.mjs`);
  await build({ ...shared, entryPoints: [at("src", `${entry}.tsx`)], outfile, platform: "node", format: "esm", jsx: "automatic", packages: "external", define: { "process.env.NODE_ENV": '"production"' }, plugins: [asText, {
    name: "inside",
    setup(hooks) {
      hooks.onResolve({ filter: /^@dsc\/core$/ }, () => ({ path: at("../packages/core/src/index.ts") }));
      hooks.onResolve({ filter: /\.woff2$/ }, ({ path: name }) => ({ path: name, namespace: "none" }));
      hooks.onLoad({ filter: /./, namespace: "none" }, () => ({ contents: 'export default ""' }));
    },
  }] });
  return import(`${pathToFileURL(outfile).href}?${statSync(outfile).mtimeMs}`);
}
/** What the page has in common with the docs site, as it is there, and the three font files its tokens.css names. */
function sharedFiles() {
  for (const name of ["tokens.css", "header.css", "header.js"]) cpSync(at("src/shared", name), at("dist", name));
  for (const [from, to] of [["inter-ui/Inter (web latin)/Inter-roman.var.woff2", "inter"], ["@fontsource-variable/geist/files/geist-latin-wght-normal.woff2", "geist"], ["@fontsource-variable/geist/files/geist-latin-wght-italic.woff2", "geist-italic"], ["@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2", "geist-mono"]])
    cpSync(at("node_modules", from), at("dist/fonts", `${to}.woff2`));
}

async function page(first, starter) {
  const define = { "process.env.NODE_ENV": '"production"' };
  await build({ ...shared, entryPoints: [at("src/worker.ts")], outfile: at("dist/worker.js"), format: "iife", minify: true, target: "es2022", define, inject: [at("src/node/process.ts")], plugins: [inBrowser] });
  await build({ ...shared, entryPoints: { page: at("src/main.tsx") }, outdir: dist, format: "esm", minify: true, target: "es2022", jsx: "automatic", define, plugins: [asText], loader: { ".woff2": "file" }, assetNames: "[name]" });
  // The gallery, for the docs site's Components page: its script and styles, and the page as the build draws it, which the site puts in.
  await build({ ...shared, entryPoints: { gallery: at("src/gallery.tsx") }, outdir: dist, format: "esm", minify: true, target: "es2022", jsx: "automatic", define, plugins: [asText], loader: { ".woff2": "file" }, assetNames: "[name]" });
  sharedFiles();
  const { shell, gallery } = await forBuild("shell");
  writeFileSync(at("dist/gallery.html"), gallery(starter));
  const parts = { early: EARLY, header: header({ link: (url) => `../${url}`, current: "playground" }), shell: shell(first) };
  writeFileSync(at("dist/index.html"), readFileSync(at("src/index.html"), "utf8").replace(/<!--(\w+)-->/g, (_, name) => parts[name]));
}
/** The output goes on the web as it is: no file over what Cloudflare Pages takes, and nothing of this machine or of the Figma file the repository works in. */
export function problemsIn(dir) {
  const { file } = JSON.parse(readFileSync(path.join(fixture, "dsc.config.json"), "utf8")).figma;
  const key = /\/design\/([A-Za-z0-9]+)/.exec(file)?.[1] ?? file;
  const bad = { "a path of a home folder": ["/Users/", homedir()], "the key of the Figma file in fixtures/ui/dsc.config.json": [key] };
  return walk(dir).flatMap((one) => {
    const [name, bytes] = [path.relative(dir, one), readFileSync(one)];
    const text = bytes.toString("latin1");
    return [...(bytes.length > 25 * 1024 * 1024 ? [`${name} is over 25 MiB`] : []), ...(/\.map$/.test(name) || (/\.(js|css)$/.test(name) && /^\/[/*][#@] sourceMappingURL=/m.test(text)) ? [`${name} is or names a source map`] : []), ...Object.entries(bad).filter(([, words]) => words.some((word) => text.includes(word))).map(([what]) => `${name} has ${what} in it`)];
  });
}
async function all() {
  rmSync(dist, { recursive: true, force: true });
  mkdirSync(dist, { recursive: true });
  mkdirSync(scratch, { recursive: true });
  const tool = await forNode();
  const first = await firstState(tool);
  writeFileSync(at("dist/first.json"), JSON.stringify(first));
  writeFileSync(at("dist/react.js"), await tool.reactForStage(build, path.join(scratch, "first")));
  const starter = await galleryState(tool);
  writeFileSync(at("dist/gallery.json"), JSON.stringify(starter));
  await page(first, starter);
  writeFileSync(at("dist/disk.json"), JSON.stringify(diskFiles(tool)));
  cpSync(need.resolve("esbuild-wasm/esbuild.wasm"), at("dist/esbuild.wasm"));
  const problems = problemsIn(dist);
  if (problems.length) throw new Error(`playground/dist cannot go on the web:\n${problems.join("\n")}`);
  const lines = [...walk(at("src")), at("build.mjs"), at("board.mjs")].reduce((sum, file) => sum + readFileSync(file, "utf8").split("\n").length - 1, 0);
  const tests = walk(at("test")).reduce((sum, file) => sum + readFileSync(file, "utf8").split("\n").length - 1, 0);
  console.log(`built playground/dist, and the gallery of the starter's ${starter.pieces.length} components. playground/ holds ${lines} lines of source and ${tests} of tests; the starter's components are its.`);
  return { first, starter };
}

const TYPES = { html: "text/html; charset=utf-8", js: "text/javascript", css: "text/css", json: "application/json", wasm: "application/wasm", woff2: "font/woff2" };
/** Serves dist/ under /playground/, which is where the docs site puts it, and .board/ beside it. */
export function serve(port) {
  return new Promise((done) => {
    const server = createServer((asked, answer) => {
      const [, where, name] = /^\/(playground|board)\/(.*)$/.exec(decodeURIComponent(new URL(asked.url, "http://localhost").pathname)) ?? [];
      const file = path.join(where === "board" ? at(".board") : dist, path.normalize(`/${name || "index.html"}`));
      if (!where) return answer.writeHead(302, { location: "/playground/" }).end();
      if (!existsSync(file)) return answer.writeHead(404).end("not here");
      answer.writeHead(200, { "content-type": TYPES[path.extname(file).slice(1)] ?? "application/octet-stream", "cache-control": "no-store" }).end(readFileSync(file));
    });
    server.listen(port, "localhost", () => done(server));
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { first, starter } = await all();
  const board = process.argv.includes("--board");
  if (board) (await import("./board.mjs")).board();
  if (board || process.argv.includes("--serve")) {
    await serve(4173);
    console.log(`http://localhost:4173/${board ? "board" : "playground"}/`);
    let timer;
    watch(at("src"), { recursive: true }, () => (clearTimeout(timer), (timer = setTimeout(() => page(first, starter).then(() => console.log("built the page again"), () => {}), 100))));
  }
}
