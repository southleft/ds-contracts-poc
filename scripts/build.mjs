#!/usr/bin/env node
// Bundles the CLI and the plugin into their dist folders.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const shared = { bundle: true, logLevel: "warning" };

await build({ ...shared, entryPoints: [at("packages/cli/src/cli.ts")], outfile: at("packages/cli/dist/dsc.js"), platform: "node", format: "esm", target: "node20", external: ["typescript", "ws", "esbuild"] });
await build({ ...shared, entryPoints: [at("packages/plugin/src/main.ts")], outfile: at("packages/plugin/dist/main.js"), format: "iife", target: "es2017" });

// The plugin's window is one HTML file, so its script is written into the page.
const ui = await build({ ...shared, entryPoints: [at("packages/plugin/src/ui.ts")], format: "iife", target: "es2017", write: false });
const script = ui.outputFiles[0].text.replace(/<\/script/g, "<\\/script");
mkdirSync(at("packages/plugin/dist"), { recursive: true });
writeFileSync(at("packages/plugin/dist/ui.html"), readFileSync(at("packages/plugin/src/ui.html"), "utf8").replace("/*SCRIPT*/", () => script));
console.log("built packages/cli/dist/dsc.js, packages/plugin/dist/main.js, packages/plugin/dist/ui.html");
