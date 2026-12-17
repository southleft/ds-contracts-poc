// The component for the page to show: bundled by the bundler the tool uses, from the same files, with a function that mounts it. The fonts
// are left as they are named, the class names too (the ring finds a part by the contract's selector), and the page puts them in (Stage.tsx):
// the frame may load nothing, and they are the same every time. So is React, which is bundled once for every component (reactForStage).
import type { BuildOptions, BuildResult, Plugin } from "esbuild";

type Build = (options: BuildOptions) => Promise<BuildResult>;
const REACT = ["react", "react/jsx-runtime", "react-dom", "react-dom/client"];
const options = (root: string, contents: string): BuildOptions => ({
  stdin: { contents, resolveDir: root, loader: "js" }, absWorkingDir: root, bundle: true, write: false, outdir: "out", format: "iife", platform: "browser", jsx: "automatic", logLevel: "silent",
  minifySyntax: true, minifyWhitespace: true, define: { "process.env.NODE_ENV": '"production"' }, loader: { ".png": "dataurl" }, external: ["*.woff2"],
});
const given: Plugin = { name: "given", setup: (hooks) => {
  hooks.onResolve({ filter: /^react(-dom)?(\/|$)/ }, ({ path }) => (REACT.includes(path) ? { path, namespace: "given" } : undefined));
  hooks.onLoad({ filter: /./, namespace: "given" }, ({ path }) => ({ contents: `module.exports = window.given[${JSON.stringify(path)}]`, loader: "js" }));
} };

export async function reactForStage(build: Build, root: string): Promise<string> {
  const { outputFiles } = await build(options(root, `window.given = { ${REACT.map((name) => `${JSON.stringify(name)}: require(${JSON.stringify(name)})`).join(", ")} };`));
  return outputFiles![0]!.text;
}
export async function bundleForStage(build: Build, root: string, name: string): Promise<{ js: string; css: string }> {
  const contents = `import "./src/tokens.css";
import { ${name} as Component } from "./src/${name}/${name}";
import { createElement } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
const roots = new Map();
let threw;
window.show = (at, props) => {
  threw = undefined;
  if (!roots.has(at)) roots.set(at, createRoot(at, { onUncaughtError: (error) => { threw = error; roots.delete(at); } }));
  flushSync(() => roots.get(at).render(createElement(Component, props)));
  if (threw) throw threw;
};`;
  const { outputFiles } = await build({ ...options(root, contents), plugins: [given] });
  const text = (ending: string) => outputFiles!.find((file) => file.path.endsWith(ending))?.text ?? "";
  return { js: text(".js"), css: text(".css") };
}
