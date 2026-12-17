// The values of tokens (0161), over the whole command, against the stand-in for Figma: a value changed in code, in Figma, in both, and in a dark look.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { change, file, run, simFigma, withFigma } from "./run";
import { cleanup, scratch } from "./scratch";

afterAll(cleanup);
const CSS = "src/tokens.css";
const hex = (text: string) => ({ r: parseInt(text.slice(1, 3), 16) / 255, g: parseInt(text.slice(3, 5), 16) / 255, b: parseInt(text.slice(5, 7), 16) / 255, a: 1 });

describe("a token's value (0161)", () => {
  const dir = scratch();
  withFigma(dir);
  const figma = simFigma();
  const go = (args: string) => run(dir, args, figma.link);
  const at = (name: string, mode = 0) => figma.file.variables.find((one) => one.name === name)!.modes![mode]!;
  const base = () => JSON.parse(file(dir, "contracts/.base/tokens.json")).tokens as Record<string, Record<string, string>>;

  it("is recorded by the run that makes the variables", async () => {
    await go("generate src/Badge/Badge.tsx src/Button/Button.tsx");
    expect((await go("sync --apply")).code).toBe(0);
    expect([base()["color-info-bg"], base()["space-1"]]).toEqual([{ default: "#eff6ff" }, { default: "4px" }]);
    const status = await go("status");
    expect([status.code, status.text.includes("Tokens")]).toEqual([0, false]);
  });

  it("changed in code goes to the variable, and changed in Figma to the stylesheet, in the unit it has there", async () => {
    change(dir, CSS, "--color-info-bg: #eff6ff", "--color-info-bg: #e0f2fe");
    change(dir, CSS, "--space-1: 4px", "--space-1: 0.25rem");
    expect((await go("status")).text).toContain("{color-info-bg}: code has #e0f2fe, Figma has #eff6ff. Changed in code.");
    at("space-1").value = 6;
    const dry = await go("sync");
    expect([dry.code, dry.text.includes('would write Figma: give the variable "color-info-bg" #e0f2fe in place of #eff6ff'), dry.text.includes("would write src/tokens.css: give --space-1 0.375rem in place of 0.25rem"), dry.text.includes("; 2 token values differ") || dry.text.includes("2 token values differ")]).toEqual([1, true, true, true]);
    expect([at("color-info-bg").value, file(dir, CSS).includes("0.375rem")]).toEqual([hex("#eff6ff"), false]);
    const applied = await go("sync --apply");
    expect([applied.code, at("color-info-bg").value, file(dir, CSS).includes("--space-1: 0.375rem;"), base()["space-1"], base()["color-info-bg"]]).toEqual([0, hex("#e0f2fe"), true, { default: "6px" }, { default: "#e0f2fe" }]);
    expect((await go("status")).code).toBe(0);
  });

  it("changed in both waits for --prefer, and nothing is written before", async () => {
    change(dir, CSS, "--color-info-bg: #e0f2fe", "--color-info-bg: #111111");
    at("color-info-bg").value = hex("#222222");
    const waits = await go("sync --apply");
    expect([waits.code, waits.text.includes("{color-info-bg}: code has #111111, Figma has #222222. Conflict: both changed (last agreed: #e0f2fe)."), file(dir, CSS).includes("#111111")]).toEqual([1, true, true]);
    expect([(await go("sync --apply --prefer figma")).code, file(dir, CSS).includes("--color-info-bg: #222222;")]).toEqual([0, true]);
  });

  it("of another token, or that another token is made of, is left to a person, with the reason", async () => {
    change(dir, CSS, "--color-info-fg: #1e40af", "--deep: #1e40af;\n  --color-info-fg: var(--deep);\n  --aside: var(--color-info-border)");
    at("color-info-fg").value = hex("#333333");
    at("color-info-border").value = hex("#444444");
    const text = (await go("sync --apply")).text;
    expect(text).toContain("{color-info-fg}: code has #1e40af, Figma has #333333. Changed in Figma. By hand, in code: its value is made of other ones (var(--deep), src/tokens.css line ");
    expect(text).toContain("{color-info-border}: code has #bfdbfe, Figma has #444444. Changed in Figma. By hand, in code: a change of its declaration would also change {aside}.");
    expect((await go("sync --apply --prefer code")).code).toBe(1);
    [at("color-info-fg").value, at("color-info-border").value] = [hex("#1e40af"), hex("#bfdbfe")];
    expect((await go("sync --apply")).code).toBe(0);
  });

  it("has a value of its own in each mode the setup names, which is added to the tool's collection", async () => {
    const setup = JSON.parse(file(dir, "dsc.config.json"));
    writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, modes: { Dark: ".dark" } } }));
    writeFileSync(path.join(dir, CSS), `${file(dir, CSS)}\n.dark {\n  --color-info-bg: #0c1a33;\n}\n`);
    expect((await go("status")).text).toContain("{color-info-bg} in Dark: code has #0c1a33, Figma has no mode named Dark.");
    expect((await go("sync --apply")).code).toBe(0);
    expect([at("color-info-bg", 1), at("space-2", 1), base()["color-info-bg"]]).toEqual([{ name: "Dark", value: hex("#0c1a33") }, { name: "Dark", value: 8 }, { default: "#222222", Dark: "#0c1a33" }]);
    // A designer changes the dark value: it goes to the declaration that is dark, and the light one stays.
    at("color-info-bg", 1).value = hex("#0a0a0a");
    const applied = await go("sync --apply");
    expect([applied.code, file(dir, CSS).includes("--color-info-bg: #0a0a0a;"), file(dir, CSS).includes("--color-info-bg: #222222;")]).toEqual([0, true, true]);
    // One the stylesheet has no dark value for is not written over the light one.
    at("space-2", 1).value = 99;
    expect((await go("sync --apply")).text).toContain("{space-2} in Dark: code has 8px, Figma has 99px. Changed in Figma. By hand, in code: ");
  });
});
