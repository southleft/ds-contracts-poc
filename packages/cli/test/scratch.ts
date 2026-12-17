// Throwaway copies of the fixture. They live inside it so that `react` still resolves.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const fixture = fileURLToPath(new URL("../../../fixtures/ui", import.meta.url));
/** The same four components styled with Tailwind. Its stylesheet is built into each copy, since nothing built is committed. */
export const tailwind = fileURLToPath(new URL("../../../fixtures/ui-tailwind", import.meta.url));
const made: string[] = [];

/** A copy of the Tailwind fixture, with its stylesheet built. */
export function scratchTailwind(extra: Record<string, string> = {}): string {
  const dir = scratch(extra, tailwind);
  execFileSync(process.execPath, [path.join(tailwind, "build.mjs"), dir], { stdio: "pipe" });
  return dir;
}

export function scratch(extra: Record<string, string> = {}, fixture = fileURLToPath(new URL("../../../fixtures/ui", import.meta.url))): string {
  mkdirSync(path.join(fixture, ".tmp"), { recursive: true });
  const dir = mkdtempSync(path.join(fixture, ".tmp", "t-"));
  made.push(dir);
  for (const name of ["src", "tsconfig.json", "component.template"]) if (existsSync(path.join(fixture, name))) cpSync(path.join(fixture, name), path.join(dir, name), { recursive: true });
  // A test never reaches the owner's Figma file: the copy names none, whatever the fixture names.
  const config = JSON.parse(readFileSync(path.join(fixture, "dsc.config.json"), "utf8"));
  writeFileSync(path.join(dir, "dsc.config.json"), `${JSON.stringify({ ...config, figma: { ...config.figma, file: "" } }, null, 2)}\n`);
  for (const [file, text] of Object.entries(extra)) {
    mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    writeFileSync(path.join(dir, file), text);
  }
  return dir;
}

export function cleanup(): void {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
}
