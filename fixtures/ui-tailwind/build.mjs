// Builds this fixture's stylesheet with Tailwind, into .built/tailwind.css. That file is not committed: the test run calls this.
//   node build.mjs [folder]   the folder to build (a copy of this fixture); left out, this fixture itself
// Tailwind's own compiler makes the CSS. Which classes the components use is read here, from their sources: every run of characters
// that could be a class is offered to Tailwind, and it keeps the ones it knows.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compile } from "tailwindcss";

const root = path.resolve(process.argv[2] ?? path.dirname(fileURLToPath(import.meta.url)));
const require = createRequire(import.meta.url);
const input = path.join(root, "src/tailwind.css");
const compiler = await compile(readFileSync(input, "utf8"), {
  base: path.dirname(input),
  // A stylesheet next to the one that asks for it, or one of Tailwind's own. Its package by name alone is its main stylesheet.
  loadStylesheet: async (id, base) => {
    const file = id.startsWith(".") ? path.resolve(base, id) : require.resolve(id === "tailwindcss" ? "tailwindcss/index.css" : id);
    return { path: file, base: path.dirname(file), content: readFileSync(file, "utf8") };
  },
});
const sources = readdirSync(path.join(root, "src"), { recursive: true }).filter((name) => name.endsWith(".tsx")).sort();
const candidates = new Set(sources.flatMap((name) => readFileSync(path.join(root, "src", name), "utf8").match(/[^\s"`]+/g) ?? []));
mkdirSync(path.join(root, ".built"), { recursive: true });
writeFileSync(path.join(root, ".built/tailwind.css"), compiler.build([...candidates]));
