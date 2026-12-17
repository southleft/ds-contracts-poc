// esbuild, the bundler the tool runs, in its own build for the browser. All this file adds is the disk: which file an import means.
import * as wasm from "esbuild-wasm/esm/browser.js";
import type { BuildOptions, Loader, OnResolveArgs, Plugin } from "esbuild-wasm";
import { existsSync, readFileSync, statSync } from "./fs";
import path from "./path";

let started: Promise<void> | undefined;
export const start = () => (started ??= wasm.initialize({ wasmURL: new URL("esbuild.wasm", self.location.href).href, worker: false }));

const isFile = (name: string) => existsSync(name) && statSync(name)!.isFile();
function find({ path: named, resolveDir, kind }: OnResolveArgs, endings: string[]): string | undefined {
  const asFile = (at: string) => [at, ...endings.map((ending) => at + ending), ...endings.map((ending) => `${at}/index${ending}`)].find(isFile);
  const css = kind === "url-token" || kind === "import-rule";
  if (named.startsWith(".") || named.startsWith("/") || css) {
    const found = asFile(path.resolve(resolveDir, named));
    if (found || !css) return found;
  }
  for (let dir = resolveDir; ; dir = path.dirname(dir)) {
    const found = asFile(path.join(dir, "node_modules", named));
    if (found || dir === "/") return found;
  }
}
const fromDisk = (endings: string[], loaders: Record<string, Loader>, outside: string[]): Plugin => ({
  name: "disk",
  setup(hooks) {
    hooks.onResolve({ filter: /.*/ }, (args) => {
      if (args.kind === "entry-point" || /^(data|https?):/.test(args.path)) return undefined;
      if (outside.some((one) => args.path.endsWith(one.replace("*", "")))) return { path: args.path, external: true };
      const found = find(args, endings);
      return found ? { path: found } : { errors: [{ text: `Could not resolve "${args.path}"` }] };
    });
    hooks.onLoad({ filter: /.*/, namespace: "file" }, (args) => {
      const ending = path.extname(args.path).slice(1);
      const loader = args.path.endsWith(".module.css") ? "local-css" : (loaders[`.${ending}`] ?? ({ mjs: "js", mts: "ts" } as Record<string, Loader>)[ending] ?? (ending as Loader));
      return { contents: readFileSync(args.path) as Uint8Array, loader, resolveDir: path.dirname(args.path) };
    });
  },
});

export async function build(options: BuildOptions) {
  await start();
  return wasm.build({ ...options, plugins: [...(options.plugins ?? []), fromDisk(options.resolveExtensions ?? [".tsx", ".ts", ".jsx", ".js", ".css", ".json"], options.loader ?? {}, options.external ?? [])] });
}
