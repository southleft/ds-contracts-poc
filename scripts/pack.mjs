#!/usr/bin/env node
// Makes the folder a beta user is given (0067): the CLI as a package to install, the plugin as a folder to import, and the page that says how.
// Nothing is published. The folder is beta/, which git ignores.
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
await import("./build.mjs");
rmSync(at("beta"), { recursive: true, force: true });
mkdirSync(at("beta/plugin"), { recursive: true });
execFileSync("npm", ["pack", "--pack-destination", at("beta")], { cwd: at("packages/cli"), stdio: ["ignore", "ignore", "inherit"] });
cpSync(at("packages/plugin/manifest.json"), at("beta/plugin/manifest.json"));
cpSync(at("packages/plugin/dist"), at("beta/plugin/dist"), { recursive: true });
cpSync(at("docs/beta-guide.md"), at("beta/README.md"));
console.log(`made beta/: ${readdirSync(at("beta")).join(", ")}`);
