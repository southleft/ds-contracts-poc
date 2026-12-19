// The starter (0400) is a design system to clone, with its contracts committed. They have to agree with its code as the tool reads it
// now, and draw into a Figma file of a person's own: what a person does first, on a copy of it. Its components are the playground's: the
// fixture's four, byte for byte, and sixteen of its own.
import { cpSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, expect, test } from "vitest";
import { run, simFigma, withFigma } from "./run";
import { cleanup, scratch } from "./scratch";

const STARTER = fileURLToPath(new URL("../../../starter", import.meta.url));
const FIXTURE = fileURLToPath(new URL("../../../fixtures/ui/src", import.meta.url));
const NAMES = readdirSync(path.join(STARTER, "src"), { withFileTypes: true }).filter((one) => one.isDirectory()).map((one) => one.name).sort();
afterAll(cleanup);

test("the starter's Button, Badge, Alert and Toast are the fixture's, byte for byte", () => {
  const fixture = readdirSync(FIXTURE, { withFileTypes: true }).filter((one) => one.isDirectory()).map((one) => one.name);
  expect(fixture.every((one) => NAMES.includes(one))).toBe(true);
  for (const one of fixture) {
    for (const file of readdirSync(path.join(FIXTURE, one))) expect(readFileSync(path.join(STARTER, "src", one, file)), `${one}/${file}`).toEqual(readFileSync(path.join(FIXTURE, one, file)));
  }
});

test("the starter's contracts agree with its code, and draw into an empty Figma file", async () => {
  const dir = scratch({}, STARTER);
  cpSync(path.join(STARTER, "contracts"), path.join(dir, "contracts"), { recursive: true });
  const alone = await run(dir, "status");
  // Brought up to date with `pnpm dsc sync --apply --prefer code` in starter/, where a new reading moved them.
  expect(alone.text, "the starter's contracts no longer agree with its code").toContain(`${NAMES.length} components: all in agreement (contracts and code only)`);
  expect(alone.code).toBe(0);

  withFigma(dir);
  const figma = simFigma();
  const drawn = await run(dir, "sync --apply", figma.link);
  expect(drawn.code).toBe(0);
  expect([...figma.sets.values()].map((set) => set.name).sort()).toEqual(NAMES);
  const after = await run(dir, "status", figma.link);
  expect(after.text).not.toContain("Figma was not read");
  expect(after.text).toContain(`${NAMES.length} components: all in agreement`);
  expect(after.code).toBe(0);
}, 240_000);
