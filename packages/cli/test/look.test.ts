import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { BOX_FIELDS, RADII, TEXT_FIELDS, codeLook, formatBase, lookAddr, proposeAnatomy, rested, rulesOf } from "@dsc/core";
import type { Base, CodeComponent, Part, RawValue } from "@dsc/core";
import { renderLooks } from "../src/react/render";
import type { Render } from "../src/sync";
import { change, contract, file, render, run, simFigma, withFigma } from "./run";
import { cleanup, scratch } from "./scratch";

afterAll(cleanup);
const CSS = "src/Button/Button.module.css";
const CONTRACT = "contracts/button.contract.json";
/** The four corner radii of a Figma layer. */
const corners = (n: number) => ({ topLeftRadius: n, topRightRadius: n, bottomRightRadius: n, bottomLeftRadius: n });

/** A copy of the fixture with Button generated and drawn in the stand-in for Figma. */
async function drawn() {
  const dir = scratch();
  withFigma(dir);
  const figma = simFigma();
  await run(dir, "generate src/Button/Button.tsx", figma.link);
  await run(dir, "sync --apply", figma.link);
  const node = contract(dir, "button").bindings.figma!.nodeId!;
  const set = () => figma.sets.get(node)!;
  const variant = (kind: string, size: string, state: string) => set().variants.find((one) => one.values.Variant === kind && one.values.Size === size && one.values.State === state)!;
  /** What a designer does to the frames of some variants in Figma's own panels. */
  const restyle = (nodeIds: string[], values: Record<string, RawValue>) =>
    figma.designer(node, [{ op: "look", tokens: {}, variants: nodeIds.map((nodeId) => ({ nodeId, layers: [{ path: [], set: values }] })) }]);
  const variable = (name: string) => figma.file.variables.find((one) => one.name === name);
  return { dir, figma, go: (args: string) => run(dir, args, figma.link), set, variant, restyle, variable };
}

describe("the look loop, against a stand-in for Figma", () => {
  it("carries a style change in code to the contract and Figma, and makes the variable it needs", async () => {
    const w = await drawn();
    change(w.dir, CSS, "padding: var(--space-2) var(--space-4);", "padding: var(--space-2) var(--space-6);");
    const dry = await w.go("sync");
    expect(dry.code).toBe(1);
    expect(dry.text).toContain('padding-right of root (size=md): the contract has "{space-4}", code has "{space-6}", Figma has "{space-4}". Changed in code; sync writes "{space-6}" to the contract and Figma.');
    expect(dry.text).toContain("Figma: draw or change the look of 30 variants");
    expect(dry.text).toContain("Figma: create variable space-6 = 24px");
    expect(w.variable("space-6")).toBeUndefined();

    const applied = await w.go("sync --apply");
    expect(applied.code).toBe(0);
    expect(applied.text).toContain("Figma: created variable space-6 = 24px");
    expect(contract(w.dir, "button").anatomy!.root.styles).toMatchObject({ "padding-top": "{space-2}", "padding-right": "{space-6}", "padding-left": "{space-6}" });
    const md = w.variant("Ghost", "Md", "Active").layer!;
    expect([md.values.paddingRight, md.bound.paddingRight]).toEqual([24, w.variable("space-6")!.id]);
    // The other sizes have rules of their own, and stay as they were.
    expect(w.variant("Ghost", "Sm", "Active").layer!.values.paddingRight).toBe(12);
    expect((await w.go("status")).code).toBe(0);
  });

  it("carries a designer's change to the contract, and leaves code a line to do by hand until it follows", async () => {
    const w = await drawn();
    w.restyle([w.variant("Primary", "Md", "Hover").nodeId], corners(12));
    const where = "variant=primary, size=md, fullWidth=false, state=hover";
    const dry = await w.go("sync");
    expect(dry.text).toContain(`border-radius of root (${where}): the contract has "{radius-md}", code has "{radius-md}", Figma has "12px". Changed in Figma; sync writes "12px" to the contract; in code it is changed by hand.`);

    const applied = await w.go("sync --apply");
    expect(applied.code).toBe(1);
    expect(contract(w.dir, "button").when!.at(-1)).toEqual({ if: { variant: "primary", size: "md", fullWidth: "false", state: "hover" }, set: { root: Object.fromEntries(RADII.map((field) => [field, "12px"])) } });
    expect(applied.text).toContain(`By hand: src/Button/Button.tsx: change border-radius of root from {radius-md} to 12px (${where})`);

    // What is left only a person can do, so no report says that sync --apply settles it.
    const row = `border-radius of root (${where}): the contract has "12px", code has "{radius-md}", Figma has "12px". Changed in the contract; in code it is changed by hand.`;
    const status = await w.go("status");
    expect([status.code, status.text.includes("settles these")]).toEqual([1, false]);
    expect(status.text).toContain(`Needs attention\n  Button\n    ${row}`);
    const dry2 = await w.go("sync");
    expect([dry2.code, dry2.text.includes("Would write"), dry2.text.includes("settles these")]).toEqual([1, false, false]);
    expect(dry2.text).toContain(`By hand: src/Button/Button.tsx: change border-radius of root from {radius-md} to 12px (${where})`);
    expect(dry2.text.split("\n").at(-1)).toBe("Nothing to write.");

    // Saying it again changes nothing: code is behind, it has not changed its mind.
    const before = file(w.dir, CONTRACT);
    const again = await w.go("sync --apply");
    expect([again.code, file(w.dir, CONTRACT) === before, again.text.includes("Conflict")]).toEqual([1, true, false]);
    expect(w.variant("Primary", "Md", "Hover").layer!.values.topLeftRadius).toBe(12);

    // The person makes the change in the styles, and the three agree.
    change(w.dir, CSS, ".primary:hover {", ".primary.md:hover {\n  border-radius: 12px;\n}\n\n.primary:hover {");
    expect((await w.go("sync --apply")).code).toBe(0);
    expect((await w.go("status")).code).toBe(0);
  });

  it("calls it a conflict when code and Figma change the same value in different ways, and writes nothing for it", async () => {
    const w = await drawn();
    change(w.dir, CSS, "border-radius: var(--radius-md);", "border-radius: var(--radius-sm);");
    w.restyle(w.set().variants.map((one) => one.nodeId), corners(12));
    const applied = await w.go("sync --apply");
    expect(applied.code).toBe(1);
    expect(applied.text).toContain(
      'border-radius of root: the contract has "{radius-md}", code has "{radius-sm}", Figma has "12px". Conflict: changed in code and Figma in different ways (last agreed: "{radius-md}"). Nothing is written for it until they agree.',
    );
    expect(contract(w.dir, "button").anatomy!.root.styles!["border-top-left-radius"]).toBe("{radius-md}");
    expect(w.variant("Primary", "Md", "Default").layer!.values.topLeftRadius).toBe(12);

    // One side gives way: the designer's value is written into the styles, and it is not a conflict any more.
    change(w.dir, CSS, "border-radius: var(--radius-sm);", "border-radius: 12px;");
    const settled = await w.go("sync --apply");
    expect([settled.code, contract(w.dir, "button").anatomy!.root.styles!["border-top-left-radius"]]).toEqual([0, "12px"]);
  });
  it("writes a root's size that leaves fill with no conflict: what Figma last agreed to is what Figma read, not what the guard made it read", async () => {
    // The Alert fills in code and in the contract. A variant's own frame has nothing to fill in Figma, so it is drawn at the width declared for it.
    const dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    const go = (args: string) => run(dir, args, figma.link);
    await go("generate src/Alert/Alert.tsx");
    await go("sync --apply");
    expect(contract(dir, "alert").anatomy!.root.styles!.width).toBe("fill");
    // The contract gives the root a width of its own, and a person leaves the width it was shown at: the contract is refused by name, in every
    // command, and nothing a person wrote is taken out of the file (0050).
    change(dir, "contracts/alert.contract.json", '"width": "fill"', '"width": "300px"');
    const [at, left] = [path.join(dir, "contracts/alert.contract.json"), readFileSync(path.join(dir, "contracts/alert.contract.json"), "utf8")];
    const refused = await go("sync --apply");
    expect([refused.code, refused.text.includes('anatomy.root.styles.shown-width: "320px" is said where the root does not fill (every combination), and a root is shown at a width only where it fills: take it out there, or let the root fill'), readFileSync(at, "utf8") === left]).toEqual([1, true, true]);
    // Taken out by the person. Nothing changed in Figma: it is behind, not in conflict.
    writeFileSync(at, left.replace(/\n\s*"shown-width": "320px",/, ""));
    expect(left).toContain('"shown-width": "320px",');
    const said = await go("sync");
    expect(said.text).not.toContain("Conflict");
    expect(said.text).toMatch(/width of root: the contract has "300px", code has "fill", Figma has "320px"\. Changed in the contract; sync writes "300px" to Figma/);
  });

  it("holds a root that fills at its declared width on both sides: a designer's width for it is carried, a token too, and with none declared any size agrees (0050)", async () => {
    // Two tokens: at 24 pixels the Alert's paddings and borders alone are wider, at 40 it is as wide as the token.
    const [token, roomy] = [{ set: { width: 24 }, bind: { width: "space-6" } }, { set: { width: 40 }, bind: { width: "space-10" } }];
    const fault = "By hand: src/Alert/Alert.tsx: root is declared {space-6} wide (shown-width), and the component is 37px wide in a box that wide (every combination)";
    // Two sides: code is mounted at the width, and has no word on it.
    const line = (has: string, figma: string, next: string) => `shown-width of root: the contract has "${has}", Figma has "${figma}". ${next}`;
    const bare = "root: it is as wide as what holds it, and no width is declared for it (shown-width), so code shows it as wide as the page, and Figma as wide as what is in it or as a designer made it";
    for (const [what, steps, said, after] of [
      // With a width declared, the variants are drawn at it, and a designer who resizes them changes it. Code is told nothing: it is rendered at it.
      ["declared, to a number", [{ set: { width: 400 } }], line("320px", "400px", 'Changed in Figma; sync writes "400px" to the contract.'), ["400px", 400, undefined]],
      // Binding a variable is deliberate. It is the declared width, and the root goes on filling. Code is checked at it in the run that says it,
      // and the Alert cannot be that narrow: a fault by name, in the dry run already, and code 1 until a person changes one of the two.
      ["declared, to a token", [token], line("320px", "{space-6}", 'Changed in Figma; sync writes "{space-6}" to the contract.'), ["{space-6}", 24, "var:space-6"]],
      // Hugging says nothing there: the frame is behind, and sync draws it at its width again.
      ["declared, to hug", [{ set: { width: "hug" } }], line("320px", "none", 'Changed in the contract; sync writes "320px" to Figma.'), ["320px", 320, undefined]],
      // With none declared, a designer who widens the frame says nothing: Figma cannot say fill there, and fill stays fill. A variable still is a statement.
      ["not declared, to a number", [{ set: { width: 300 } }], "Nothing to write.", [undefined, 300, undefined]],
      ["not declared, a number to another", [{ set: { width: 300 } }, { set: { width: 320 } }], "Nothing to write.", [undefined, 320, undefined]],
      ["not declared, to a token", [roomy], line("none", "{space-10}", 'Changed in Figma; sync writes "{space-10}" to the contract.'), ["{space-10}", 40, "var:space-10"]],
    ] as const) {
      const dir = scratch();
      withFigma(dir);
      if (what.startsWith("not")) change(dir, "dsc.config.json", ',\n    "width": "320px"', "");
      const figma = simFigma();
      const go = (args: string) => run(dir, args, figma.link);
      await go("generate src/Alert/Alert.tsx");
      const first = await go("sync --apply");
      const set = figma.sets.get(contract(dir, "alert").bindings.figma!.nodeId!)!;
      const root = () => figma.sets.get(set.nodeId)!.variants[0]!.layer!;
      // Drawn at the declared width, or hugging with one line that says no width is declared.
      expect([what, root().values.width, first.text.includes(bare)]).toEqual(what.startsWith("not") ? [what, "hug", true] : [what, 320, false]);
      // The file has the Alert's variables. The designer has one more, for a token the Alert does not use.
      const six = figma.file.variables.find((one) => one.name === "space-6")!;
      figma.file.variables.push({ ...six, id: "var:space-10", name: "space-10", syntax: "var(--space-10)" });
      const tokens = { "space-6": { id: six.id }, "space-10": { id: "var:space-10" } };
      // Each step is a designer's change, with a sync after all but the last: what Figma read then is what the last agreed copy holds.
      for (const [at, write] of steps.entries()) {
        if (at) expect([what, (await go("sync --apply")).code]).toEqual([what, 0]);
        figma.designer(set.nodeId, [{ op: "look", tokens, variants: set.variants.map((one) => ({ nodeId: one.nodeId, layers: [{ path: [], ...write }] })) }]);
      }
      const text = (await go("sync")).text;
      const narrow = what === "declared, to a token";
      expect([what, text.includes("Conflict"), text.includes("By hand"), text.includes(fault), text.includes(said)]).toEqual([what, false, narrow, narrow, true]);
      // The contract leaves fill in the same stretch in which a designer bound a token there: both moved, so that is a conflict, and
      // --prefer settles it. Only a plain size, a number or hug, counts as Figma not having moved.
      if (what === "not declared, to a token") {
        change(dir, "contracts/alert.contract.json", '"width": "fill"', '"width": "400px"');
        const torn = (await go("sync")).text;
        expect(torn).toMatch(/width of root: the contract has "400px", code has "fill", Figma has "\{space-10\}"\. Conflict: changed in the contract and Figma in different ways/);
        const settled = (await go("sync --apply --prefer contract")).text;
        expect([settled.includes(`settled conflicts over ${set.variants.length} values for the contract (--prefer contract)`), contract(dir, "alert").anatomy!.root.styles!.width, root().values.width, root().bound?.width]).toEqual([true, "400px", 400, undefined]);
        continue;
      }
      // The contract leaving fill after that: Figma is behind with what it really has, and it is no conflict.
      if (what === "not declared, a number to another") {
        change(dir, "contracts/alert.contract.json", '"width": "fill"', '"width": "400px"');
        const left = (await go("sync")).text;
        expect([left.includes("Conflict"), left.includes('width of root: the contract has "400px", code has "fill", Figma has "320px". Changed in the contract; sync writes "400px" to Figma')]).toEqual([false, true]);
        continue;
      }
      // Sync settles it: the contract and Figma have the width. Code was rendered again at it before anything was said, in the dry run too, so
      // what the new width changes in code is in both: at the token's 24 pixels the title's two words no longer stand in one line, and their gap
      // goes to Figma. Figma is written there, and where a frame that hugged is drawn at its width again, and nowhere else.
      const applied = await go("sync --apply");
      expect([what, applied.code, applied.text.includes("Figma: draw or change the look of 4 variants")]).toEqual([what, narrow ? 1 : 0, /token|hug/.test(what)]);
      expect([what, contract(dir, "alert").anatomy!.root.styles!["shown-width"], root().values.width, root().bound?.width]).toEqual([what, ...after]);
      // A dry run says everything the apply run then writes (10b-3).
      expect([what, text.includes("Figma: draw or change the look")]).toEqual([what, applied.text.includes("Figma: draw or change the look")]);
      // A second sync has nothing to write, and still names the fault.
      const second = await go("sync");
      expect([what, second.code, second.text.includes(narrow ? fault : "Nothing to write.")]).toEqual([what, narrow ? 1 : 0, true]);
    }
  }, 120_000);

  it("gives the setup file's width only to a component core reads as filling, so generate leaves nothing for the next run to find changed (9b-1)", async () => {
    // As wide as its box, and not filling as core reads it: an inline block with a least width. Its paddings are a share of the width it stands in.
    const dir = scratch({
      "src/Least/Least.module.css": ".root { display: inline-block; box-sizing: border-box; min-width: 100%; padding: 0 5%; }\n",
      "src/Least/Least.tsx": 'import styles from "./Least.module.css";\nexport function Least() {\n  return <div className={styles.root}>Hi</div>;\n}\n',
    });
    const made = await run(dir, "generate src/Least/Least.tsx");
    const styles = contract(dir, "least").anatomy!.root.styles!;
    // It is rendered in the page's own width, 1264, by generate as by every later run: 5% of that, and no width it is shown at.
    expect([made.code, styles["padding-left"], styles["shown-width"], (await run(dir, "sync")).text.includes("Nothing to write.")]).toEqual([0, "63.2px", undefined, true]);
  });

  it("declares no width for a component that is not as wide as the box it was given, leaves the next run nothing to find changed, and ends with code 1 where a person declares one all the same (10c-4, 10c-5)", async () => {
    const one = (name: string, css: string, body: string) => ({ [`src/${name}/${name}.module.css`]: `.root { ${css} }\n`, [`src/${name}/${name}.tsx`]: `import styles from "./${name}.module.css";\nexport function ${name}() {\n  return ${body};\n}\n` });
    // A block that fills up to 200 pixels, and an image that states 100%, whose width the look reads as the pixels it is laid out at.
    const files = { ...one("Capped", "max-width: 200px;", "<div className={styles.root}>Hi</div>"), ...one("Picture", "display: block; width: 100%; height: 40px;", "<img className={styles.root} />") };
    const why = "root: the setup file gives a width of 320px (code.width), and the component is 200px wide in a box that wide, so no width is declared for it";
    // The setup file's width is one width however it is spelled there (11a-1).
    const dirs = ["320.0px", "320px"].map(() => scratch(files));
    change(dirs[0]!, "dsc.config.json", '"width": "320px"', '"width": "320.0px"');
    for (const dir of dirs) {
      const made = await run(dir, "generate src/Capped/Capped.tsx src/Picture/Picture.tsx");
      const widths = ["capped", "picture"].map((name) => contract(dir, name).anatomy!.root.styles!["shown-width"]);
      expect([made.code, widths, made.text.includes(why), (await run(dir, "sync")).text.includes("Nothing to write.")]).toEqual([0, [undefined, undefined], true, true]);
    }
    const dir = dirs[1]!;
    // Declared by hand, in a spelling of its own (every reading of a contract gives its one form, so the mounts are told 320px), it is a fault with a name in every run, with or without --apply, and nothing reads as agreement.
    change(dir, "contracts/capped.contract.json", '"width": "fill"', '"width": "fill",\n        "shown-width": "320.0px"');
    const fault = "By hand: src/Capped/Capped.tsx: root is declared 320px wide (shown-width), and the component is 200px wide in a box that wide (every combination)";
    for (const args of ["status", "sync", "sync --apply", "check"]) {
      const got = await run(dir, args);
      expect([args, got.code, got.text.includes(fault)]).toEqual([args, 1, true]);
    }
  });

  it("writes the setup file's width into a new contract as it is written, also one the browser lays out a fraction off, and none where it is a token that gives no length (10b-1)", async () => {
    // In another spelling it is the same width, and the contract has it in its own form (11a-1).
    for (const [width, has, says] of [["100.1px", "100.1px", false], ["320.0px", "320px", false], ["0320px", "320px", false], ["100.123px", "100.12px", false], ["{no-such-token}", undefined, true]] as const) {
      const dir = scratch();
      change(dir, "dsc.config.json", '"width": "320px"', `"width": "${width}"`);
      const made = await run(dir, "generate src/Alert/Alert.tsx");
      const why = "root: the setup file gives a width of {no-such-token} (code.width), and the token gives no length, so no width is declared for it";
      expect([made.code, contract(dir, "alert").anatomy!.root.styles!["shown-width"], made.text.includes(why), (await run(dir, "sync")).text.includes("Nothing to write.")]).toEqual([0, has, says, true]);
    }
  });

  it("takes a width on a root whose own width the contract leaves unsaid as code has the root: refused by name with nothing written where code's root does not fill, and kept where it fills (0050)", async () => {
    const refused = 'the contract would not be valid after the merge: anatomy.root.styles.shown-width: "320px" is said where the root does not fill (every combination), and a root is shown at a width only where it fills: take it out there, or let the root fill';
    for (const [name, fills] of [["Badge", false], ["Alert", true]] as const) {
      const dir = scratch();
      withFigma(dir);
      const figma = simFigma();
      const go = (args: string) => run(dir, args, figma.link);
      await go(`generate src/${name}/${name}.tsx`);
      await go("sync --apply");
      // A person takes the root's own width out of the contract and leaves, or writes, the width it is shown at.
      const at = path.join(dir, `contracts/${name.toLowerCase()}.contract.json`);
      const edited = JSON.parse(readFileSync(at, "utf8"));
      delete edited.anatomy.root.styles.width;
      edited.anatomy.root.styles["shown-width"] = "320px";
      writeFileSync(at, `${JSON.stringify(edited, null, 2)}\n`);
      // Everything a run could write: the contract, the last agreed copy, the component and its styles, and Figma.
      const all = () => JSON.stringify([at, path.join(dir, `contracts/.base/${name.toLowerCase()}.json`), path.join(dir, `src/${name}/${name}.tsx`), path.join(dir, `src/${name}/${name}.module.css`)].map((one) => readFileSync(one, "utf8")).concat(JSON.stringify([...figma.sets])));
      const before = all();
      const dry = await go("sync");
      const same = all() === before;
      const applied = await go("sync --apply");
      if (!fills) expect([name, dry.code, dry.text.includes(`${name}: ${refused}`), same, applied.code, applied.text.includes(`${name}: ${refused}`), all() === before]).toEqual([name, 1, true, true, 1, true, true]);
      else expect([name, dry.code, same, applied.code, contract(dir, "alert").anatomy!.root.styles, (await go("sync")).text.includes("Nothing to write.")]).toEqual([name, 1, true, 0, expect.objectContaining({ width: "fill", "shown-width": "320px" }), true]);
    }
  });

  it("gives a new contract a reach where it passes the mount limit once it has its switches, records every component, and says by name what a contract without one cannot read (12b-1, 13b-1, 0056)", async () => {
    // Fifteen options, three true/false props that restyle (drawn as variants once the contract has them) and twelve that bring an element: 960 mounts
    // before the contract has the switches, and 15 x 4 x 13 x 8 = 6,240 with them, over the limit of 6,000.
    const [tones, bring] = [Array.from({ length: 15 }, (_, n) => `"t${n}"`), Array.from({ length: 12 }, (_, n) => `e${n + 1}`)];
    const flags = ["r1", "r2", "r3", ...bring];
    const many = `export function Many({ tone = "t0", ${flags.map((flag) => `${flag} = false`).join(", ")} }: { tone?: ${tones.join(" | ")}; ${flags.map((flag) => `${flag}?: boolean`).join("; ")} }) {
  return <div data-tone={tone} style={{ paddingTop: r1 ? 4 : 0, paddingRight: r2 ? 4 : 0, opacity: r3 ? 0.5 : 1 }}>Hi{${bring.map((flag) => `${flag} ? <i>${flag}</i> : null`).join("}{")}}</div>;
}
`;
    const dir = scratch({ "src/Many/Many.tsx": many });
    const made = await run(dir, "generate src/Many/Many.tsx src/Badge/Badge.tsx");
    const why = 'reading its look takes 6240 mounts and the limit is 6000: it has too many combinations of options and true/false props, and its contract does not say how far it reaches ("reach").';
    const [again, unread] = [`How it looks in code cannot be read again with the contract as this run wrote it: ${why}`, `How it looks in code was not read: ${why}`];
    // The run that writes the contract sees that, and gives it a reach: the look it records is the one the contract can be read with again.
    expect([made.code, made.text.includes(again), made.text.includes(unread), typeof contract(dir, "many").reach]).toEqual([0, false, false, "number"]);
    // The last agreed copy holds the look the contract was written from (13b-1), for the one as for the other: read back beside its copy, each
    // contract says what the copy has for code, the resting values of every part too.
    const copy = (name: string) => JSON.parse(file(dir, `contracts/.base/${name}.json`)).look;
    const read = (name: string) => rulesOf(rested(contract(dir, name), [copy(name).code, copy(name).figma]));
    for (const name of ["badge", "many"]) expect([name, copy(name).code]).toEqual([name, read(name)]);
    // A person takes the reach out. The next run says by name why it reads no look, and writes nothing: both files stay byte for byte as they are.
    const files = () => ["contracts/many.contract.json", "contracts/.base/many.json"].map((name) => file(dir, name));
    writeFileSync(path.join(dir, "contracts/many.contract.json"), file(dir, "contracts/many.contract.json").replace(/  "reach": \d+,?\n/, ""));
    expect(contract(dir, "many").reach).toBeUndefined();
    const before = files();
    const next = await run(dir, "sync --apply");
    expect([next.code, next.text.includes(unread), next.text.includes("Nothing to write."), files()]).toEqual([1, true, true, before]);
  });

  it("carries a prop that takes one of its options or a table of them: each option is mounted, and the table is named as not carried (0060)", async () => {
    const tsx = 'import styles from "./Pill.module.css";\ntype Size = "1" | "2" | "3";\nexport function Pill({ size = "2" }: { size?: Size | { initial?: Size; md?: Size } }) {\n  const at = typeof size === "string" ? size : (size.initial ?? "2");\n  return <div className={`${styles.root} ${styles[`s${at}`]}`}>Hi</div>;\n}\n';
    const dir = scratch({ "src/Pill/Pill.module.css": ".root { display: inline-block; }\n.s1 { padding: 2px; }\n.s2 { padding: 4px; }\n.s3 { padding: 8px; }\n", "src/Pill/Pill.tsx": tsx });
    const made = await run(dir, "generate src/Pill/Pill.tsx");
    expect([made.code, made.text.includes("size: it also takes a table of its options (initial, md), and the table is not carried")]).toEqual([0, true]);
    expect(contract(dir, "pill").props.map((prop) => [prop.name, prop.default, prop.type])).toEqual([["size", "2", { enum: ["1", "2", "3"] }]]);
    // The three sizes are three looks, so each was mounted.
    const paddings = new Set(JSON.stringify(contract(dir, "pill")).match(/"(2|4|8)px"/g));
    expect([...paddings].sort()).toEqual(['"2px"', '"4px"', '"8px"']);
    const status = await run(dir, "status");
    expect([status.code, /Pill: 0 differ, \d+ match, 0 can't compare/.test(status.text)]).toEqual([0, true]);
    // A copy from before the tool knew a field, with nothing there in code: the component is not out of step, and no line asks for a sync (0184).
    const file = path.join(dir, "contracts/.base/pill.json");
    const old = JSON.parse(readFileSync(file, "utf8")) as Base;
    for (const field of ["flex-wrap", "row-gap", "grid-template-columns"]) delete old.look!.code.styles.root![field];
    writeFileSync(file, formatBase(old));
    const later = await run(dir, "status");
    expect([readFileSync(file, "utf8").includes("flex-wrap"), later.code, later.text.includes("1 component: all in agreement"), later.text.includes("not recorded")]).toEqual([false, 0, true, false]);
  });

  it("sees a default that code keeps in a table and not in its parameters, by mounting the component once without the prop (0055)", async () => {
    const tsx = 'import styles from "./Tag.module.css";\nconst defs = { tone: { default: "b" } } as const;\nexport function Tag(props: { tone?: "a" | "b" | "c"; edge?: "x" | "y" }) {\n  const tone = props.tone ?? defs.tone.default;\n  return <div className={`${styles.root} ${styles[tone]}`}>Hi</div>;\n}\n';
    const dir = scratch({ "src/Tag/Tag.module.css": ".root { display: inline-block; }\n.a { padding: 4px; }\n.b { padding: 8px; }\n.c { padding: 16px; }\n", "src/Tag/Tag.tsx": tsx });
    const made = await run(dir, "generate src/Tag/Tag.tsx");
    // A prop that changes nothing that is read looks like each of its options: the first is its default (0119).
    expect(made.text).not.toContain("default of edge");
    expect((await run(dir, "status")).text).toContain("Tag: 0 differ, 413 match, 0 can't compare");
    expect(contract(dir, "tag").props.map((prop) => [prop.name, prop.default])).toEqual([["tone", "b"], ["edge", "x"]]);
    expect(contract(dir, "tag").anatomy!.root.styles!["padding-top"]).toBe("8px");
  });
  it("gives a new contract a reach where its mounts pass the limit only once its true/false props are drawn as variants (0056)", async () => {
    // 400 combinations in four states, each twice more for a true/false prop switched alone, are 4,800 mounts. Both props change the
    // look, so the contract has them as variants: every combination with both of them is 6,400.
    const [tones, shades] = [["t", 20], ["s", 20]].map(([letter, length]) => Array.from({ length: length as number }, (_, n) => `"${letter}${n}"`).join(" | "));
    const tsx = `export function Mesh({ tone = "t0", shade = "s0", wide = false, tall = false }: { tone?: ${tones}; shade?: ${shades}; wide?: boolean; tall?: boolean }) {\n  return <div style={{ display: "inline-block", paddingTop: Number(tone.slice(1)), paddingLeft: Number(shade.slice(1)), paddingRight: wide ? 40 : 0, paddingBottom: tall ? 40 : 0 }}>Hi</div>;\n}\n`;
    const dir = scratch({ "src/Mesh/Mesh.tsx": tsx });
    const made = await run(dir, "generate src/Mesh/Mesh.tsx");
    const mesh = contract(dir, "mesh");
    expect([made.code, made.text.includes("cannot be read again"), mesh.props.filter((prop) => prop.type === "boolean" && prop.bindings?.figma?.kind === "VARIANT").map((prop) => prop.name), mesh.reach]).toEqual([0, false, ["wide", "tall"], 3]);
    expect(made.text).toContain(`those with at most ${mesh.reach} props away from rest ("reach": ${mesh.reach})`);
    // The next run reads it as far as that, and everything it holds agrees.
    const next = await run(dir, "status");
    expect([next.code, /Mesh: 0 differ, \d+ match, 0 can't compare/.test(next.text), next.text.includes("mounts and the limit")]).toEqual([0, true, false]);
  }, 120_000);

  it("says a text prop whose text no combination shows, and carries no prop the setup file names as an attribute (0063)", async () => {
    // Given a text, the address makes the component another element. A sample text for it is in every mount.
    const tsx = `export function Go({ label = "Go", href, kind = "plain" }: { label?: string; href?: string; kind?: "plain" | "loud" }) {\n  return href ? <a href={href}>{label}</a> : <button data-kind={kind}>{label}</button>;\n}\n`;
    const SAID = "href: no combination shows its text. If it is an attribute, name it in the setup file (code.attributes)";
    const NAMED = "an attribute (code.attributes in the setup file), which only code can express";
    const dir = scratch({ "src/Go/Go.tsx": tsx });
    const made = await run(dir, "generate src/Go/Go.tsx");
    expect([made.text.includes(SAID), made.text.includes("label: no combination"), contract(dir, "go").props.map((prop) => prop.name)]).toEqual([true, false, ["label", "href", "kind"]]);
    // Named, the address and the choice are in no contract and no mount: the component is read as the button it is without them.
    const named = scratch({ "src/Go/Go.tsx": tsx });
    change(named, "dsc.config.json", '"disabledProp"', '"attributes": ["href", "kind"],\n    "disabledProp"');
    const next = await run(named, "generate src/Go/Go.tsx");
    expect([next.code, next.text.includes(SAID), next.text.includes(`href: ${NAMED}`), next.text.includes(`kind: ${NAMED}`), contract(named, "go").props.map((prop) => prop.name)]).toEqual([0, false, true, true, ["label"]]);
    // A name that is no text is refused.
    change(named, "dsc.config.json", '["href", "kind"]', '["href", 3]');
    expect([(await run(named, "status")).code, (await run(named, "status")).text]).toEqual([2, expect.stringContaining("code.attributes")]);
  }, 120_000);

  it("reads a prop the component takes from React's own types where the setup file names it (0113)", async () => {
    const tsx = `import type { ComponentProps } from "react";\nexport function Tick({ label = "On", ...rest }: { label?: string } & ComponentProps<"input">) {\n  return <label><input type="checkbox" readOnly {...rest} />{label}</label>;\n}\n`;
    const dir = scratch({ "src/Tick/Tick.tsx": tsx });
    expect([(await run(dir, "generate src/Tick/Tick.tsx")).code, contract(dir, "tick").props.map((prop) => prop.name)]).toEqual([0, ["label"]]);
    const named = scratch({ "src/Tick/Tick.tsx": tsx });
    change(named, "dsc.config.json", '"disabledProp"', '"props": ["checked"],\n    "disabledProp"');
    expect([(await run(named, "generate src/Tick/Tick.tsx")).code, contract(named, "tick").props.map((prop) => [prop.name, prop.type])]).toEqual([0, [["label", "text"], ["checked", "boolean"]]]);
    change(named, "dsc.config.json", '["checked"]', '"checked"');
    expect([(await run(named, "status")).code, (await run(named, "status")).text]).toEqual([2, expect.stringContaining("code.props")]);
  }, 120_000);

  it("reads code again in the run that draws true/false props as variants, so that a new contract is whole when it is written", async () => {
    // Each of the two props changes how the root looks, so each is drawn as a variant. With both on, the component was in no mount of the first reading.
    // One value depends on where the component stands on the page, so it reads differently in the second reading, where more is mounted:
    // that reading is decided from the contract as it was before the first, and never held against what the first one found.
    const tsx = `import { useLayoutEffect, useRef, useState } from "react";\nexport function Pad({ wide = false, tall = false }: { wide?: boolean; tall?: boolean }) {\n  const ref = useRef<HTMLDivElement>(null);\n  const [top, setTop] = useState(0);\n  useLayoutEffect(() => setTop(Math.round(ref.current!.getBoundingClientRect().top)), []);\n  return <div ref={ref} style={{ display: "inline-block", paddingLeft: wide ? 9 : 3, paddingTop: tall ? 7 : 1, borderRadius: wide && tall ? 5 : 0, maxHeight: 1000 + top }}>Hi</div>;\n}\n`;
    const dir = scratch({ "src/Pad/Pad.tsx": tsx });
    const made = await run(dir, "generate src/Pad/Pad.tsx");
    expect([made.code, made.text.includes("it was not rendered this way"), /Pad: 0 differ, \d+ match, 0 can't compare/.test(made.text)]).toEqual([0, false, true]);
    // What both props do together is in the contract, and the next run has nothing to add.
    expect(JSON.stringify(contract(dir, "pad").when)).toContain('"border-top-left-radius":"5px"');
    const next = await run(dir, "status");
    expect([next.code, /Pad: 0 differ, \d+ match, 0 can't compare/.test(next.text)]).toEqual([0, true]);
  }, 120_000);

  it("says at the top of a report that a component renders other elements with no words for a text that is none by default (0108)", async () => {
    // The first leaves its label's element out with no words; the second keeps the element, empty.
    const pick = `export function Pick({ label = "" }: { label?: string }) {\n  return <div style={{ display: "flex", justifyContent: "center", width: 80 }}><i style={{ width: 8, height: 8 }} />{label && <span>{label}</span>}</div>;\n}\n`;
    const keep = `export function Keep({ label = "" }: { label?: string }) {\n  return <div style={{ width: 80 }}><span>{label}</span></div>;\n}\n`;
    // A text that may be left out, with no default written, is no words by default too (0114).
    const note = `export function Note({ title = "Note", error }: { title?: string; error?: string }) {\n  return <div style={{ width: 80 }}><b>{title}</b>{error && <p>{error}</p>}</div>;\n}\n`;
    // A part that is one drawing at rest and another with a prop on is drawn as a variant, with the other drawing in its contract (0139), and no line at the top.
    const mark = `export function Mark({ half = false }: { half?: boolean }) {\n  return <div style={{ width: 20, height: 20 }}><svg viewBox="0 0 10 10" width="10" height="10">{half ? <path d="M1 5h8v1H1z" /> : <path d="M1 5l3 3 5-6v2l-5 6-3-3z" />}</svg></div>;\n}\n`;
    const dir = scratch({ "src/Pick/Pick.tsx": pick, "src/Keep/Keep.tsx": keep, "src/Note/Note.tsx": note, "src/Mark/Mark.tsx": mark });
    await run(dir, "generate src/Pick/Pick.tsx src/Keep/Keep.tsx src/Note/Note.tsx src/Mark/Mark.tsx");
    const status = await run(dir, "status");
    const top = status.text.split("\n\n")[0]!.split("\n").slice(1);
    // The mount without a text is no reading of a default (0055): the text's default is can't compare in the words it had.
    expect([status.text.includes("left out it looks like"), status.text.includes("default of error")]).toEqual([false, false]);
    // A new contract has a true/false prop for each of the two (0236), so there is nothing to say at the top. One made before has none, and keeps the line.
    expect([status.code, top]).toEqual([0, []]);
    for (const [name, text] of [["note", "error"], ["pick", "label"]] as const) {
      const made = contract(dir, name);
      const shows = `show${text[0]!.toUpperCase()}${text.slice(1)}`;
      expect(made.props.find((prop) => prop.name === shows)).toEqual({ name: shows, type: "boolean", default: true, bindings: { code: { prop: `${text}?` }, figma: { kind: "BOOLEAN", property: `Show ${text}` } } });
      const part = Object.entries(made.anatomy!.root.parts!).find(([, one]) => one.visible)!;
      expect(part[1].visible).toEqual({ prop: shows });
      delete part[1].visible;
      writeFileSync(path.join(dir, `contracts/${name}.contract.json`), JSON.stringify({ ...made, props: made.props.filter((prop) => prop.name !== shows) }));
      rmSync(path.join(dir, `contracts/.base/${name}.json`));
    }
    const older = await run(dir, "status");
    expect(older.text.split("\n\n")[0]!.split("\n").slice(1)).toEqual(["Note: with no words for error, its default in code, it renders other elements than with words. The set is its look with words.", "Pick: with no words for label, its default in code, it renders other elements than with words. The set is its look with words."]);
    expect(contract(dir, "mark").when).toEqual([{ if: { half: "true" }, set: { svg: { drawing: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path d="M1 5h8v1H1z"/></svg>' } } }]);
  }, 120_000);

  it("gives a prop that, left out, looks like none of its options the word none, and reads an empty word among them as no option (0120, 0263)", async () => {
    const field = `export function Field({ status }: { status?: "warn" | "bad" | "" }) {\n  return <div style={{ width: 80, height: 8, background: status === "warn" ? "orange" : status === "bad" ? "red" : "gray" }} />;\n}\n`;
    // Where none is a word of the prop already, the contract has no other word for it left out: the report says so at the top (0120).
    const named = `export function Named({ status }: { status?: "none" | "warn" }) {\n  return <div style={{ width: 80, height: 8, background: status === "warn" ? "orange" : status === "none" ? "black" : "gray" }} />;\n}\n`;
    const dir = scratch({ "src/Field/Field.tsx": field, "src/Named/Named.tsx": named });
    const made = await run(dir, "generate src/Field/Field.tsx");
    expect([made.code, contract(dir, "field").props.map((prop) => [prop.name, (prop.type as { enum: string[] }).enum, prop.default]), made.text.includes("looks like none")]).toEqual([0, [["status", ["none", "warn", "bad"], "none"]], false]);
    expect(/Field: \d+ differ, \d+ match, 0 can't compare/.exec((await run(dir, "status field")).text)?.[0]).toMatch(/^Field: 0 differ/);
    const other = await run(dir, "generate src/Named/Named.tsx");
    expect(other.text.split("\n\n")[0]!.split("\n").slice(1)).toEqual(["Named: left out, status looks like none of its options, and a contract has no word for a prop that is left out: the set rests at one of them. To draw the component without it, name it in the setup file (code.attributes)."]);
  }, 120_000);

  it("says at the top that a component's scripts asked for files as it ran, which the page does not give (0367)", async () => {
    const icon = `import { useEffect, useState } from "react";\nexport function Icon() {\n  const [svg, setSvg] = useState("");\n  useEffect(() => { fetch("public/img/icons/bell.svg").then((r) => r.text()).then(setSvg, () => {}); }, []);\n  return <span style={{ display: "inline-block", width: 16, height: 16 }} dangerouslySetInnerHTML={{ __html: svg }} />;\n}\n`;
    const dir = scratch({ "src/Icon/Icon.tsx": icon, "src/Bell/Bell.tsx": icon.replace("function Icon", "function Bell"), "icons/bell.svg": '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><rect width="16" height="16" /></svg>', "src/Sprite/Sprite.tsx": 'export function Sprite() {\n  return <svg width="24" height="24"><use href="/sprites/icons.svg#bell" /></svg>;\n}\n', "sprites/icons.svg": '<svg xmlns="http://www.w3.org/2000/svg"><symbol id="bell" viewBox="0 0 8 8"><circle cx="4" cy="4" r="4" /></symbol></svg>' });
    const made = await run(dir, "generate src/Icon/Icon.tsx");
    expect(made.text.split("\n\n")[0]!.split("\n").slice(1)).toEqual(["Icon: its scripts asked for a file as it ran (public/img/icons/bell.svg). The reader's page gives none, so what they bring is in neither its look nor its set."]);
    // Where the setup says the project serves it, the page gives it (0368): the drawing is in the look, and nothing is said.
    const setup = JSON.parse(readFileSync(path.join(dir, "dsc.config.json"), "utf8"));
    writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, serve: { "public/img/icons/": "icons", "/sprites/": "sprites" } } }));
    const served = await run(dir, "generate src/Bell/Bell.tsx");
    expect([served.text.split("\n\n")[0]!.split("\n").length, JSON.stringify(contract(dir, "bell").anatomy).includes("<rect")]).toEqual([1, true]);
    // A use whose shape is a symbol in a file the project serves is that shape in the drawing (0369).
    const sprite = await run(dir, "generate src/Sprite/Sprite.tsx");
    expect([sprite.text.split("\n\n")[0]!.split("\n").length, /viewBox=\\"0 0 8 8\\" width=\\"24\\" height=\\"24\\"><circle/.test(JSON.stringify(contract(dir, "sprite").anatomy))]).toEqual([1, true]);
  }, 120_000);

  it("says a font a stylesheet takes from the web comes from there, and what to do (0374)", async () => {
    const css = '@font-face { font-family: "Webby"; src: url("https://fonts.example.invalid/webby.woff2") format("woff2"); }\n.root { font-family: "Webby", sans-serif; }\n';
    const dir = scratch({ "src/Web/Web.tsx": 'import styles from "./Web.module.css";\nexport function Web() {\n  return <span className={styles.root}>Hi</span>;\n}\n', "src/Web/Web.module.css": css });
    const made = await run(dir, "generate src/Web/Web.tsx");
    expect(made.text.split("\n\n")[0]!.split("\n")[1]).toMatch(/^The font "?Webby"? comes from the web, and the reader's page takes nothing from the web, .* Name in code.styles a stylesheet that declares "?Webby"?, its weights and styles, from files in the project\.$/);
  }, 120_000);

  it("ends the run that draws a new set with what the next run would say: what code cannot state is can't compare, not a value only Figma has", async () => {
    // Code states the dot's top as a share of a box whose height is not set in pixels (0155), which is can't compare, so the contract says nothing
    // there. Drawn, the layer stands somewhere all the same.
    // (With no side stated the browser's place is read, 0103.)
    const tsx = `export function Dot({ tone = "plain" }: { tone?: "plain" | "loud" }) {\n  return <div style={{ position: "relative", width: 40, paddingTop: 20, backgroundColor: tone === "loud" ? "#111111" : "#eeeeee" }}><span style={{ position: "absolute", left: 2, top: "calc(25% + 1px)", width: 8, height: 8, backgroundColor: "#cc0000" }} /></div>;\n}\n`;
    const dir = scratch({ "src/Dot/Dot.tsx": tsx });
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Dot/Dot.tsx", figma.link);
    const drawn = await run(dir, "sync dot --apply", figma.link);
    const facts = (text: string) => /Dot: \d+ differ, \d+ match, \d+ can't compare/.exec(text)?.[0];
    expect([drawn.code, drawn.text.includes("only in Figma"), facts(drawn.text)]).toEqual([0, false, "Dot: 0 differ, 198 match, 2 can't compare"]);
    // Figma holds a layer that is out of the layout to a side, at 0 (seen on 2026-12-10). Code has no word there, so the contract takes Figma's.
    expect(contract(dir, "dot").anatomy!.root.parts!.span!.styles!.top).toBe("0px");
    const next = await run(dir, "sync dot", figma.link);
    expect([next.code, next.text.includes("Nothing to write."), facts(next.text)]).toEqual([0, true, facts(drawn.text)]);
  }, 120_000);

  it("draws the family the setup file names for one Figma does not have, and reads it back as code's (0065)", async () => {
    const tsx = `export function Note({ children }: { children?: string }) {\n  return <span style={{ fontFamily: "-apple-system, sans-serif", fontSize: 14 }}>{children}</span>;\n}\n`;
    // The same with the family in a token: Figma then gets a variable for it, which holds the stand-in.
    const mark = `export function Mark({ children }: { children?: string }) {\n  return <span style={{ fontFamily: "var(--font-sys)", fontSize: 14 }}>{children}</span>;\n}\n`;
    const dir = scratch({ "src/Note/Note.tsx": tsx, "src/Mark/Mark.tsx": mark });
    change(dir, "src/tokens.css", ":root {", ":root {\n  --font-sys: -apple-system, sans-serif;");
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Note/Note.tsx src/Mark/Mark.tsx", figma.link);
    // A run that would draw the sets says the family first, before anything is made (0117).
    const dry = (await run(dir, "sync note mark", figma.link)).text.split("\n");
    expect(dry.filter((line) => line.includes("not a font"))).toEqual(Array(2).fill('    Figma: "-apple-system" is not a font this Figma file can use, so its text would not be drawn as code has it. Name the family Figma draws in its place in the setup file (figma.fonts)'));
    // Without the key the sets are made, their text cannot be drawn as code has it, and the line says what to do.
    const lost = await run(dir, "sync note mark --apply", figma.link);
    expect(lost.text).toContain('"-apple-system" is not a font this Figma file can use. Name the family Figma draws in its place in the setup file (figma.fonts)');
    change(dir, "dsc.config.json", '"page":', '"fonts": { "-apple-system": "Inter" },\n    "page":');
    // The run before left Figma at a font of its own, and the last agreed copy says so. With the key, that is no change a designer made.
    const made = await run(dir, "sync note mark --apply", figma.link);
    const families = ["note", "mark"].flatMap((id) => JSON.stringify(figma.sets.get(contract(dir, id).bindings.figma!.nodeId!)).match(/"fontFamily":"[^"]*"/g));
    expect([made.text.includes("not a font this Figma file can use"), made.text.includes("Conflict"), /Note: 0 differ/.test(made.text), /Mark: 0 differ/.test(made.text), [...new Set(families)]]).toEqual([false, false, true, true, ['"fontFamily":"Inter"', '"fontFamily":"var:font-sys"']]);
    // The second is the variable the token's text is bound to, which was made for it. It was made before the key, at code's family, and
    // now holds the stand-in (0268).
    expect(figma.file.variables.filter((one) => one.name === "font-sys").map((one) => one.modes?.map((mode) => mode.value))).toEqual([["Inter"]]);
    // The contracts still say what code says, and the next run has nothing to do.
    expect([JSON.stringify(contract(dir, "note")).includes("-apple-system"), JSON.stringify(contract(dir, "mark")).includes("{font-sys}")]).toEqual([true, true]);
    const next = await run(dir, "sync note mark", figma.link);
    expect([next.code, /Note: 0 differ/.test(next.text), /Mark: 0 differ/.test(next.text)]).toEqual([0, true, true]);
  }, 120_000);

  it("bundles an old .eot font, and makes the variable of a token named font-family with the stand-in (0305, 0306)", async () => {
    const mark = `import "./old.css";\nexport function Mark({ children }: { children?: string }) {\n  return <span style={{ fontFamily: "var(--font-family)", fontSize: 14 }}>{children}</span>;\n}\n`;
    // No browser reads an .eot file; a stylesheet that names one beside its .woff2 is still bundled (0305).
    const old = `@font-face { font-family: "Old"; src: url("./old.eot"); src: url("./old.eot?#iefix") format("embedded-opentype"); }\n`;
    const dir = scratch({ "src/Mark/Mark.tsx": mark, "src/Mark/old.css": old, "src/Mark/old.eot": "not a font" });
    change(dir, "src/tokens.css", ":root {", ":root {\n  --font-family: -apple-system, sans-serif;");
    withFigma(dir);
    change(dir, "dsc.config.json", '"page":', '"fonts": { "-apple-system": "Inter" },\n    "page":');
    const figma = simFigma();
    const made = await run(dir, "generate src/Mark/Mark.tsx", figma.link);
    expect([made.code, made.text.includes("No loader")]).toEqual([0, false]);
    // The token's name is the property's: the variable is made with the stand-in all the same, and nothing changes it after (0306).
    const drawn = await run(dir, "sync mark --apply", figma.link);
    expect([figma.file.variables.filter((one) => one.name === "font-family").map((one) => one.modes?.map((mode) => mode.value)), drawn.text.includes("in place of")]).toEqual([[["Inter"]], false]);
  }, 120_000);

  it("takes nothing from the web: a sheet a stylesheet imports from an address is not there (0313)", async () => {
    const asked: string[] = [];
    const server = createServer((req, res) => (asked.push(req.url ?? ""), res.writeHead(200, { "content-type": "text/css" }), res.end(".x { background: rgb(1, 2, 3); }")));
    await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
    const port = (server.address() as { port: number }).port;
    try {
      const css = `@import url("http://127.0.0.1:${port}/web.css");\n.x { width: 10px; height: 10px; }\n`;
      const dir = scratch({ "src/Web/Web.module.css": css, "src/Web/Web.tsx": 'import styles from "./Web.module.css";\nexport function Web() {\n  return <div className={[styles.x, "x"].join(" ")} />;\n}\n' });
      const made = await run(dir, "generate src/Web/Web.tsx", simFigma().link);
      expect([made.code, asked, contract(dir, "web").anatomy!.root.styles!["background-color"]]).toEqual([0, [], undefined]);
    } finally {
      server.close();
    }
  }, 120_000);

  it("makes one part of an ::after that two true/false props each bring (0310)", async () => {
    const css = `.root { display: inline-flex; font: 14px/20px Arial; }\n.box::after { display: block; width: 8px; height: 8px; }\n.on::after { content: "a"; }\n.half::after { content: "b"; }\n`;
    const tick = `import styles from "./Tick.module.css";\nexport function Tick({ on = false, half = false }: { on?: boolean; half?: boolean }) {\n  return <span className={styles.root}><i className={[styles.box, on ? styles.on : "", half ? styles.half : ""].join(" ")} /></span>;\n}\n`;
    const dir = scratch({ "src/Tick/Tick.module.css": css, "src/Tick/Tick.tsx": tick });
    const made = await run(dir, "generate src/Tick/Tick.tsx", simFigma().link);
    const parts = (part: Part): string[] => Object.entries(part.parts ?? {}).flatMap(([name, one]) => [name, ...parts(one)]);
    expect([made.code, made.text.includes("is not one step")]).toEqual([0, false]);
    expect(parts(contract(dir, "tick").anatomy!.root).filter((name) => name.startsWith("after"))).toEqual(["after", "after-text"]);
  }, 120_000);

  it("gives a family's variable the stand-in the setup file names once the set was drawn in the family itself (0268)", async () => {
    const mark = `export function Mark({ children }: { children?: string }) {\n  return <span style={{ fontFamily: "var(--font-own)", fontSize: 14 }}>{children}</span>;\n}\n`;
    const dir = scratch({ "src/Mark/Mark.tsx": mark });
    change(dir, "src/tokens.css", ":root {", ":root {\n  --font-own: Blank, sans-serif;");
    withFigma(dir);
    const figma = simFigma();
    // Figma lists the family at first, as it lists SF Pro, and the set is drawn in it.
    figma.file.fonts.Blank = ["Regular"];
    await run(dir, "generate src/Mark/Mark.tsx", figma.link);
    await run(dir, "sync mark --apply", figma.link);
    const value = () => figma.file.variables.filter((one) => one.name === "font-own").map((one) => one.modes?.map((mode) => mode.value));
    expect(value()).toEqual([["Blank"]]);
    // It turns out to draw no words (0267), and the setup file names the family Figma draws in its place.
    delete figma.file.fonts.Blank;
    change(dir, "dsc.config.json", '"page":', '"fonts": { "Blank": "Inter" },\n    "page":');
    const dry = await run(dir, "sync mark", figma.link);
    expect(dry.text).toContain('Figma: give the variable "font-own" Inter in place of Blank, which the setup file has Figma draw as Inter');
    const done = await run(dir, "sync mark --apply", figma.link);
    expect([value(), /Mark: 0 differ/.test(done.text)]).toEqual([[["Inter"]], true]);
    expect((await run(dir, "sync mark", figma.link)).text).toContain("Nothing to write.");
  }, 120_000);

  it("draws two families of code's as one stand-in, and reads each back as code's own (0402)", async () => {
    // A family for each weight, as Visa's Nova has: both are drawn as Inter.
    const pair = `export function Pair({ title, children }: { title?: string; children?: string }) {\n  return <p style={{ margin: 0, fontSize: 14 }}><b style={{ fontFamily: "var(--font-strong)", fontWeight: 600 }}>{title}</b><span style={{ fontFamily: "var(--font-plain)" }}>{children}</span></p>;\n}\n`;
    const dir = scratch({ "src/Pair/Pair.tsx": pair });
    change(dir, "src/tokens.css", ":root {", ":root {\n  --font-strong: Strong, sans-serif;\n  --font-plain: Plain, sans-serif;");
    withFigma(dir);
    change(dir, "dsc.config.json", '"page":', '"fonts": { "Strong": "Inter", "Plain": "Inter" },\n    "page":');
    const figma = simFigma();
    await run(dir, "generate src/Pair/Pair.tsx", figma.link);
    const drawn = await run(dir, "sync pair --apply", figma.link);
    const value = (name: string) => figma.file.variables.filter((one) => one.name === name).map((one) => one.modes?.map((mode) => mode.value));
    expect([drawn.text.includes("not a font"), /Pair: 0 differ/.test(drawn.text), value("font-strong"), value("font-plain")]).toEqual([false, true, [["Inter"]], [["Inter"]]]);
    expect((await run(dir, "sync pair", figma.link)).text).toContain("Nothing to write.");
  }, 120_000);

  it("takes the children React's types give for a new contract where a render shows the text, and not where none does (0064)", async () => {
    // Neither component declares a prop of its own for its content: both get `children` from React's types for the element.
    const key = `import type { ComponentProps } from "react";\nexport function Key({ tone = "plain", ...rest }: ComponentProps<"kbd"> & { tone?: "plain" | "loud" }) {\n  return <kbd {...rest} style={{ display: "inline-block", paddingLeft: tone === "loud" ? 9 : 3 }} />;\n}\n`;
    // An input throws when it is given children: with them it renders in no mount.
    const field = `import type { ComponentProps } from "react";\nexport function Field({ tone = "plain", ...rest }: ComponentProps<"input"> & { tone?: "plain" | "loud" }) {\n  return <input {...rest} style={{ paddingLeft: tone === "loud" ? 9 : 3 }} />;\n}\n`;
    // A rule shows nothing it is given.
    const rule = `import type { ComponentProps } from "react";\nexport function Rule({ tone = "plain" }: ComponentProps<"div"> & { tone?: "plain" | "loud" }) {\n  return <div style={{ height: tone === "loud" ? 3 : 1, width: 40, backgroundColor: "#111111" }} />;\n}\n`;
    // A text area takes them as its value, which is no content (0175).
    const area = `import type { ComponentProps } from "react";\nexport function Area({ tone = "plain", ...rest }: ComponentProps<"textarea"> & { tone?: "plain" | "loud" }) {\n  return <div><textarea {...rest} style={{ paddingLeft: tone === "loud" ? 9 : 3 }} /></div>;\n}\n`;
    const dir = scratch({ "src/Key/Key.tsx": key, "src/Field/Field.tsx": field, "src/Rule/Rule.tsx": rule, "src/Area/Area.tsx": area });
    const made = await run(dir, "generate src/Key/Key.tsx src/Field/Field.tsx src/Rule/Rule.tsx src/Area/Area.tsx");
    const names = (id: string) => contract(dir, id).props.map((prop) => prop.name);
    expect([made.code, names("key"), names("field"), names("rule"), names("area")]).toEqual([0, ["children", "tone"], ["tone"], ["tone"], ["tone"]]);
    // The one that shows it has a part for the text. The others were rendered again without it: nothing says they did not render.
    expect([JSON.stringify(contract(dir, "key").anatomy).includes('"children"'), made.text.includes("did not render"), made.text.includes("in code was not read"), made.text.includes("no combination shows its text")]).toEqual([true, false, false, false]);
    for (const name of ["Key", "Field", "Rule"]) expect(made.text).toMatch(new RegExp(`${name}: 0 differ, \\d+ match`));
    // The contract says it from then on: the next run reads the same props, and has nothing to add.
    const next = await run(dir, "status");
    expect([next.code, /Key: 0 differ/.test(next.text), /Field: 0 differ/.test(next.text), /Rule: 0 differ/.test(next.text)]).toEqual([0, true, true, true]);
  }, 120_000);

  it("reads a box masked by a drawing as that drawing, and unseen where a prop leaves it blank (0271)", async () => {
    const mask = `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'%3e%3cpath fill='%23111418' d='M0 0h8L4 8z'/%3e%3c/svg%3e")`;
    const css = `.root { display: inline-flex; }\n.root::before { content: ""; width: 16px; height: 16px; }\n.on::before { background: rgb(1, 2, 3); mask-image: ${mask}; mask-size: contain; mask-position: center; mask-repeat: no-repeat; }\n`;
    const tsx = 'import styles from "./Tick.module.css";\nexport function Tick({ on = false }: { on?: boolean }) {\n  return <span className={on ? `${styles.root} ${styles.on}` : styles.root} />;\n}\n';
    const dir = scratch({ "src/Tick/Tick.module.css": css, "src/Tick/Tick.tsx": tsx });
    const made = await run(dir, "generate src/Tick/Tick.tsx");
    const tick = contract(dir, "tick");
    const before = Object.values(tick.anatomy!.root.parts ?? {})[0]!;
    expect([made.code, before.svg?.includes('data-cut="mask"'), made.text.includes("mask-image is not carried"), before.styles?.opacity, tick.when]).toEqual([0, true, false, "0", [{ if: { on: "true" }, set: { before: { color: "#010203", opacity: "1" } } }]]);
    const next = await run(dir, "status");
    expect([next.code, /Tick: 0 differ, \d+ match, 0 can't compare/.test(next.text)]).toEqual([0, true]);
  }, 60_000);

  it("makes an item's margin box also where a prop puts its room beyond measure, and hides nothing there (0272)", async () => {
    const css = ".root { display: flex; width: 200px; }\n.x { margin-top: 4px; }\n.far .x { margin-left: auto; }\n";
    const tsx = 'import styles from "./Far.module.css";\nexport function Far({ room = "near" }: { room?: "near" | "far" }) {\n  return <div className={room === "far" ? `${styles.root} ${styles.far}` : styles.root}><span className={styles.x}>Hi</span><b>!</b></div>;\n}\n';
    const dir = scratch({ "src/Far/Far.module.css": css, "src/Far/Far.tsx": tsx });
    const made = await run(dir, "generate src/Far/Far.tsx");
    const far = contract(dir, "far");
    const hides = JSON.stringify(far.when ?? []).includes('"display":"none"');
    expect([made.code, Object.keys(far.anatomy!.root.parts ?? {}).includes("margin"), hides]).toEqual([0, true, false]);
  }, 60_000);

  it("hides the margin box of a label a prop keeps for a screen reader alone (0337)", async () => {
    const css = ".root { display: flex; flex-direction: column; width: 200px; }\n.x { margin-bottom: 8px; }\n.hide .x { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0, 0, 0, 0); border: 0; white-space: nowrap; }\n.w { display: flex; }\n.f { height: 20px; background: rgb(0, 0, 0); }\n";
    const tsx = 'import styles from "./Hid.module.css";\nexport function Hid({ hide = false }: { hide?: boolean }) {\n  return <div className={hide ? `${styles.root} ${styles.hide}` : styles.root}><div className={styles.w}><label className={styles.x}>Name</label></div><i className={styles.f} /></div>;\n}\n';
    const dir = scratch({ "src/Hid/Hid.module.css": css, "src/Hid/Hid.tsx": tsx });
    const made = await run(dir, "generate src/Hid/Hid.tsx");
    const hid = contract(dir, "hid");
    const hidden = hid.when?.find((rule) => rule.if["hide"] === "true")?.set ?? {};
    expect([made.code, JSON.stringify(hid.anatomy).includes('"margin":'), hidden["margin"]?.["display"]]).toEqual([0, true, "none"]);
  }, 60_000);

  it("places a knob that a prop moves back in its box, out of the layout in the margin box it has off (0304)", async () => {
    const css = ".t { position: relative; display: block; width: 28px; height: 16px; overflow: hidden; background: rgb(200, 200, 200); }\n.w { position: absolute; left: 0; right: 4px; height: 100%; }\n.k { width: 12px; height: 12px; margin-top: 2px; background: rgb(0, 0, 0); }\n";
    const tsx = 'import styles from "./Knob.module.css";\nexport function Knob({ on = false }: { on?: boolean }) {\n  return <span className={styles.t}><div className={styles.w} style={{ transform: `translateX(${on ? 10 : 2}px)` }}><div className={styles.k} style={{ transform: `translateX(${on ? -6 : 0}px)` }} /></div></span>;\n}\n';
    const dir = scratch({ "src/Knob/Knob.module.css": css, "src/Knob/Knob.tsx": tsx });
    const made = await run(dir, "generate src/Knob/Knob.tsx");
    const on = contract(dir, "knob").when!.find((rule) => rule.if["on"] === "true")!.set;
    expect([made.code, made.text.includes("placed against an element further up"), on["div-2"]?.["left"], on["div-2"]?.["top"]]).toEqual([0, false, "-6px", "2px"]);
  }, 60_000);

  it("places a knob that a centered track moves along, from where its margin box stands, not from the track's padding (0341)", async () => {
    const css = ".t { display: inline-flex; align-items: center; width: 40px; height: 20px; background: rgb(200, 200, 200); }\n.k { position: relative; width: 22px; height: 16px; margin-left: 2px; background: rgb(0, 0, 0); }\n.on .k { margin-left: 0; left: 16px; }\n";
    const tsx = 'import styles from "./Track.module.css";\nexport function Track({ on = false }: { on?: boolean }) {\n  return <span className={on ? `${styles.t} ${styles.on}` : styles.t}><span className={styles.k} /></span>;\n}\n';
    const dir = scratch({ "src/Track/Track.module.css": css, "src/Track/Track.tsx": tsx });
    const made = await run(dir, "generate src/Track/Track.tsx");
    const on = contract(dir, "track").when!.find((rule) => rule.if["on"] === "true")!.set;
    expect([made.code, on["span"]?.["left"], on["span"]?.["top"]]).toEqual([0, "16px", "0px"]);
  }, 60_000);

  it("sees a true/false prop that is true by default where code does not say so, and reads its look off (0279)", async () => {
    const css = ".root { width: 20px; height: 10px; background: rgb(0, 0, 255); }\n.off { background: rgb(200, 200, 200); }\n";
    const tsx = 'import styles from "./Sw.module.css";\nfunction Inner({ on = true }: { on?: boolean }) {\n  return <div className={on ? styles.root : `${styles.root} ${styles.off}`} />;\n}\nexport function Sw(props: { on?: boolean }) {\n  return <Inner {...props} />;\n}\n';
    const dir = scratch({ "src/Sw/Sw.module.css": css, "src/Sw/Sw.tsx": tsx });
    const made = await run(dir, "generate src/Sw/Sw.tsx");
    const sw = contract(dir, "sw");
    expect([made.code, sw.props.map((prop) => [prop.name, prop.default]), sw.anatomy!.root.styles!["background-color"], JSON.stringify(sw.when ?? []).includes("#c8c8c8")]).toEqual([0, [["on", true]], "#0000ff", true]);
  }, 60_000);

  it("does not take a prop for true by default where it looks so in one combination alone (0282)", async () => {
    // Left out is neither: the tone at rest covers what valid brings, and in the other tone it shows.
    const css = ".root { width: 20px; height: 10px; background: rgb(200, 200, 200); }\n.valid { background: rgb(0, 128, 0); }\n.invalid { background: rgb(255, 0, 0); }\n.a.valid { background: rgb(200, 200, 200); }\n";
    const tsx = 'import styles from "./Vd.module.css";\nexport function Vd({ valid, tone = "a" }: { valid?: boolean; tone?: "a" | "b" }) {\n  return <div className={[styles.root, styles[tone], valid ? styles.valid : valid === false ? styles.invalid : ""].join(" ")} />;\n}\n';
    const dir = scratch({ "src/Vd/Vd.module.css": css, "src/Vd/Vd.tsx": tsx });
    const made = await run(dir, "generate src/Vd/Vd.tsx");
    expect([made.code, contract(dir, "vd").props.find((prop) => prop.name === "valid")?.default]).toEqual([0, false]);
  }, 60_000);

  it("hides fixed words in the combinations that do not show them (0175)", async () => {
    const dir = scratch({ "src/Count/Count.tsx": `export function Count({ type = "number" }: { type?: "number" | "text" }) {\n  return <div><input type={type} readOnly value={type === "number" ? "0" : ""} /></div>;\n}\n` });
    const made = await run(dir, "generate src/Count/Count.tsx");
    const { anatomy, when } = contract(dir, "count");
    expect([made.code, JSON.stringify(anatomy).includes('"text":"0"'), when!.filter((rule) => JSON.stringify(rule.set).includes('"display":"none"')).map((rule) => rule.if)]).toEqual([0, true, [{ type: "text" }]]);
  }, 60_000);

  it("gives a new contract a reach where the component's mounts would pass the limit, reads it as far as that, and says what it holds (0056)", async () => {
    // Two props of 40 options: 1,600 combinations in four states are 6,400 mounts, over the limit of 6,000. With one prop away from rest: 79 combinations.
    const [tones, shades] = ["t", "s"].map((letter) => Array.from({ length: 40 }, (_, n) => `"${letter}${n}"`).join(" | "));
    // A true/false prop brings an element. Switched, it is one prop away like any other, so that element is read at rest alone.
    const tsx = `export function Grid({ tone, shade = "s0", busy = false }: { tone?: ${tones}; shade?: ${shades}; busy?: boolean }) {\n  return <div style={{ display: "inline-block", paddingTop: Number((tone ?? "t5").slice(1)), paddingLeft: Number(shade.slice(1)) }}>Hi{busy ? <i>wait</i> : null}</div>;\n}\n`;
    const dir = scratch({ "src/Grid/Grid.tsx": tsx });
    const made = await run(dir, "generate src/Grid/Grid.tsx");
    const held = 'the contract holds 79 of its 1600 combinations of options and states: those with at most 1 prop away from rest ("reach": 1)';
    expect([made.code, made.text.includes(held), made.text.includes("in code was not read"), made.text.includes("cannot be read again")]).toEqual([0, true, false, false]);
    expect(made.text).toMatch(/1 part that a true\/false prop shows is held only where at most 0 other props are away from rest \([\w-]+\): the prop that shows it, switched, is one more/);
    // The default code does not write is seen (0055), and the combinations are the ones around it: code is read again there, in the same run.
    const grid = contract(dir, "grid");
    expect([grid.reach, grid.props.map((prop) => [prop.name, prop.default]), grid.anatomy!.root.styles!["padding-top"]]).toEqual([1, [["tone", "t5"], ["shade", "s0"], ["busy", false]], "5px"]);
    // No rule names two props: 39 other tones and 39 other shades.
    expect([grid.when!.length, grid.when!.every((rule) => Object.keys(rule.if).length === 1)]).toEqual([78, true]);
    const next = await run(dir, "status");
    expect([next.code, /Grid: 0 differ, \d+ match, 0 can't compare/.test(next.text), next.text.includes(held)]).toEqual([0, true, true]);
    // Where the true/false prop is drawn as a variant, its element is read in each combination's own mount (0124): the prop is in the combination, and nothing is held nearer.
    change(dir, "contracts/grid.contract.json", '"kind": "BOOLEAN"', '"kind": "VARIANT"');
    const drawn = await run(dir, "status");
    expect([drawn.text.includes("it was not rendered this way"), /1 part that a true\/false prop shows is held only where at most 0 other props are away from rest/.test(drawn.text), drawn.text.includes("the contract holds 80 of its 3200 combinations")]).toEqual([false, false, true]);
    // Only a person takes the reach out again. Then the component has too many mounts, and the line says what a contract can say.
    change(dir, "contracts/grid.contract.json", '  "reach": 1,\n', "");
    const whole = await run(dir, "status");
    expect([whole.code, whole.text.includes('How it looks in code was not read: reading its look takes 12800 mounts and the limit is 6000: it has too many combinations of options and true/false props, and its contract does not say how far it reaches ("reach").')]).toEqual([1, true]);
  });
  it("writes nothing, and says why, where the component reads differently at each width it is mounted at, so that its width could not be checked", async () => {
    // It fills, until what holds it is given a width: then it is as wide as its words. So no render is at the widths its own look leaves it with.
    const dir = scratch({ "src/Shy/Shy.module.css": '[style*="width"] > .root { display: inline-flex; }\n', "src/Shy/Shy.tsx": 'import styles from "./Shy.module.css";\nexport function Shy() {\n  return <div className={styles.root}>Hi</div>;\n}\n' });
    const made = await run(dir, "generate src/Shy/Shy.tsx");
    // Nothing is written from a look like that.
    expect([made.code, made.text.includes("Shy: root reads differently at each width it is mounted at, so the width it is shown at (shown-width) could not be checked"), made.text.includes("Nothing to write.")]).toEqual([1, true, true]);
  });

  it("settles a conflict for the side --prefer names, says that it was one, and leaves code's styles to a person where the stylesheet is not the component's alone", async () => {
    const torn = async () => {
      const w = await drawn();
      change(w.dir, CSS, "border-radius: var(--radius-md);", "border-radius: var(--radius-sm);");
      w.restyle(w.set().variants.map((one) => one.nodeId), corners(12));
      return w;
    };
    const state = 'border-radius of root: the contract has "{radius-md}", code has "{radius-sm}", Figma has "12px". Conflict between code and Figma, settled for';
    const radius = (w: Awaited<ReturnType<typeof torn>>) => [contract(w.dir, "button").anatomy!.root.styles!["border-top-left-radius"], w.variant("Primary", "Md", "Default").layer!.values.topLeftRadius];
    // Without --apply it shows what would be written, and writes nothing.
    const code = await torn();
    const dry = await code.go("sync --prefer code");
    expect(dry.text).toContain(`${state} code by --prefer; sync writes "{radius-sm}" to the contract and Figma.`);
    expect(radius(code)).toEqual(["{radius-md}", 12]);
    // For code: its value goes to the contract and to Figma, and nothing is left.
    const coded = await code.go("sync --apply --prefer code");
    expect(coded.text).toContain("settled conflicts over 360 values for code (--prefer code)");
    expect([coded.code, radius(code), (await code.go("sync")).text.includes("Nothing to write.")]).toEqual([0, ["{radius-sm}", 4], true]);
    // For Figma: its value goes to the contract. A second file takes the stylesheet here, so code's styles are changed by a person (0037, 0088):
    // code gets its line and the run still waits on them.
    const figma = await torn();
    writeFileSync(path.join(figma.dir, "src/Button/other.ts"), 'import styles from "./Button.module.css";\n\nexport const other = styles.button;\n');
    const drawnWay = await figma.go("sync --apply --prefer figma");
    expect(drawnWay.text).toContain("settled conflicts over 360 values for Figma (--prefer figma)");
    expect(drawnWay.text).toContain("By hand: src/Button/Button.tsx: change border-radius of root from {radius-sm} to 12px (every combination)");
    expect([drawnWay.code, radius(figma)]).toEqual([1, ["12px", 12]]);
    // What is left after the write says what is true now: settled for the side that was named, and code still to follow by hand. No side is in conflict any more.
    expect(drawnWay.text).toContain('Still differs\n  Button\n    border-radius of root: the contract has "12px", code has "{radius-sm}", Figma has "12px". Settled for Figma by --prefer; in code it is changed by hand.\n');
    expect(drawnWay.text).not.toContain("Conflict");
    // From then on code is behind, not in conflict again: a plain sync asks for the same change by hand, and it ends once a person makes it.
    const after = await figma.go("sync");
    expect(after.text).toContain('border-radius of root: the contract has "12px", code has "{radius-sm}", Figma has "12px". Changed in the contract; in code it is changed by hand.');
    expect(after.text).not.toContain("Conflict");
    change(figma.dir, CSS, "border-radius: var(--radius-sm);", "border-radius: 12px;");
    expect((await figma.go("sync --apply")).code).toBe(0);
    // For the contract, which neither side agrees with any more: Figma is put back, and so is code. Code's change is one token for
    // another, and a render proves the swap, so nothing is left for a person.
    const kept = await torn();
    const back = await kept.go("sync --apply --prefer contract");
    expect(back.text).toContain("settled conflicts over 360 values for the contract (--prefer contract)");
    expect(back.text).toContain("src/Button/Button.module.css: now uses --radius-md in place of --radius-sm (line 10)");
    expect([back.code, /By hand|Conflict|Still differs/.test(back.text), radius(kept)]).toEqual([0, false, ["{radius-md}", 8]]);
  });

  it("carries a hand edit of the contract's look to Figma, and to code where a render proves the token swap", async () => {
    const w = await drawn();
    const css = file(w.dir, CSS);
    change(w.dir, CONTRACT, '"gap": "{space-2}"', '"gap": "{space-1}"');
    // Without --apply the swap is tried and said, and nothing is written. The stylesheet uses the token in two places: the gap, and a padding
    // nobody asked to change. Only the first passes its trial.
    const dry = await w.go("sync");
    expect(dry.text).toContain("src/Button/Button.module.css: use --space-1 in place of --space-2 (line 7)");
    // The row for the gap says what will happen in code, which is not a person's work this time.
    expect(dry.text).toContain('gap of root: the contract has "{space-1}", code has "{space-2}", Figma has "{space-2}". Changed in the contract; sync writes "{space-1}" to Figma; in code sync changes it in the stylesheet.');
    expect([dry.text.includes("By hand"), dry.text.includes("(line 29)"), file(w.dir, CSS)]).toEqual([false, false, css]);
    const applied = await w.go("sync --apply");
    expect(applied.text).toContain("Figma: draw or change the look of 90 variants");
    expect(applied.text).toContain("src/Button/Button.module.css: now uses --space-1 in place of --space-2 (line 7)");
    expect(w.variant("Secondary", "Lg", "Disabled").layer).toMatchObject({ values: { gap: 4 }, bound: { gap: w.variable("space-1")!.id } });
    // The token's name changed in that one place, and nothing else in the file. All three sides agree, with nothing left for a person.
    expect(file(w.dir, CSS)).toBe(css.replace("gap: var(--space-2);", "gap: var(--space-1);"));
    expect([applied.code, applied.text.includes("By hand"), (await w.go("sync")).text.includes("Nothing to write.")]).toEqual([0, false, true]);
  });

  it("follows a designer who binds another variable: the contract takes the token, and the stylesheet too", async () => {
    const w = await drawn();
    const css = file(w.dir, CSS);
    // Every variant's gap is bound to the variable of another token, as a designer does in Figma's own panel.
    const variants = w.set().variants.map((one) => ({ nodeId: one.nodeId, layers: [{ path: [], set: { gap: 4 }, bind: { gap: "space-1" } }] }));
    w.figma.designer(w.set().nodeId, [{ op: "look", tokens: { "space-1": { id: w.variable("space-1")!.id } }, variants }]);
    const applied = await w.go("sync --apply");
    expect(applied.text).toContain("src/Button/Button.module.css: now uses --space-1 in place of --space-2 (line 7)");
    expect([applied.code, applied.text.includes("By hand"), contract(w.dir, "button").anatomy!.root.styles!.gap]).toEqual([0, false, "{space-1}"]);
    expect(file(w.dir, CSS)).toBe(css.replace("gap: var(--space-2);", "gap: var(--space-1);"));
  });

  it("says what is true of a conflict settled against code, where code can follow by a token swap", async () => {
    // Code and a designer each put another token on the gap.
    const w = await drawn();
    change(w.dir, CSS, "  gap: var(--space-2);", "  gap: var(--space-3);");
    const variants = w.set().variants.map((one) => ({ nodeId: one.nodeId, layers: [{ path: [], set: { gap: 4 }, bind: { gap: "space-1" } }] }));
    w.figma.designer(w.set().nodeId, [{ op: "look", tokens: { "space-1": { id: w.variable("space-1")!.id } }, variants }]);
    const css = file(w.dir, CSS);
    // Before the write the row names the conflict, the side it is settled for, and what happens in code: a swap, not a person's work.
    const dry = await w.go("sync --prefer figma");
    expect(dry.text).toContain('gap of root: the contract has "{space-2}", code has "{space-3}", Figma has "{space-1}". Conflict between code and Figma, settled for Figma by --prefer; sync writes "{space-1}" to the contract; in code sync changes it in the stylesheet.');
    expect([dry.text.includes("src/Button/Button.module.css: use --space-1 in place of --space-3 (line 7)"), dry.text.includes("By hand"), file(w.dir, CSS)]).toEqual([true, false, css]);
    // After the write nothing is left to say of it: the conflict is settled, code followed, and all three sides agree.
    const applied = await w.go("sync --apply --prefer figma");
    expect(applied.text).toContain("settled conflicts over 90 values for Figma (--prefer figma)");
    expect(applied.text).toContain("src/Button/Button.module.css: now uses --space-1 in place of --space-3 (line 7)");
    expect([applied.code, /gap of root|By hand|Still differs/.test(applied.text)]).toEqual([0, false]);
    expect(file(w.dir, CSS)).toBe(css.replace("  gap: var(--space-3);", "  gap: var(--space-1);"));
  });

  it("shows a conflict --prefer settled as that, and only for the combinations that were in conflict: never as values added, and never as added to code", async () => {
    const w = await drawn();
    // The contract and the last agreed copies have no word on the gap. Code and a designer each say another.
    const strip = (name: string, at: (json: { anatomy: { root: { styles: object } }; look: Record<string, { styles: { root: object } }> }) => object) => {
      const json = JSON.parse(file(w.dir, name));
      delete (at(json) as { gap?: string }).gap;
      writeFileSync(path.join(w.dir, name), `${JSON.stringify(json, null, 2)}\n`);
    };
    strip(CONTRACT, (json) => json.anatomy.root.styles);
    for (const side of ["code", "figma"]) strip("contracts/.base/button.json", (json) => json.look[side]!.styles.root);
    change(w.dir, CSS, "  gap: var(--space-2);", "  gap: var(--space-3);");
    w.figma.designer(w.set().nodeId, [{ op: "look", tokens: { "space-1": { id: w.variable("space-1")!.id } }, variants: w.set().variants.map((one) => ({ nodeId: one.nodeId, layers: [{ path: [], set: { gap: 4 }, bind: { gap: "space-1" } }] })) }]);
    // A designer gives the medium and the large Button a padding. Code changed the medium one's too, to what the large one has.
    change(w.dir, CSS, "  padding: var(--space-2) var(--space-4);", "  padding: var(--space-2) var(--space-5);");
    w.restyle(w.set().variants.filter((one) => one.values.Size !== "Sm").map((one) => one.nodeId), { paddingRight: 30 });
    const dry = (await w.go("sync --prefer figma")).text;
    expect(dry).toContain('gap of root: the contract has nothing, code has "{space-3}", Figma has "{space-1}". Conflict between code and Figma, settled for Figma by --prefer; sync writes "{space-1}" to the contract; in code sync changes it in the stylesheet.');
    expect([dry.includes("look of root"), dry.includes("to the contract and code")]).toEqual([false, false]);
    // After the write the medium Button's row says it was settled, and the large one's does not: there code was only behind.
    // A second file takes the stylesheet now, so nothing in it is tried (0241 would write the two paddings).
    writeFileSync(path.join(w.dir, "src/Button/other.ts"), 'import styles from "./Button.module.css";\n\nexport const other = styles.button;\n');
    const applied = (await w.go("sync --apply --prefer figma")).text;
    expect(applied).toContain('padding-right of root (size=md): the contract has "30px", code has "{space-5}", Figma has "30px". Settled for Figma by --prefer; in code it is changed by hand.');
    expect(applied).toMatch(/padding-right of root \(size=lg\): the contract has "30px", code has "\{space-5\}", Figma has "30px"\. (?!Settled)/);
  });

  it("does not take a place whose trial moves nothing, and names what it left where it could not judge", async () => {
    // The old token also stands under a media query the reader's page does not meet. Changed alone there, nothing that is rendered moves.
    const w = await drawn();
    change(w.dir, CSS, ".primary {", "@media (min-width: 4000px) {\n  .button {\n    gap: var(--space-2);\n  }\n}\n\n.primary {");
    expect((await w.go("sync")).text).toContain("Nothing to write.");
    const css = file(w.dir, CSS);
    const line = css.slice(0, css.indexOf("    gap: var(--space-2);")).split("\n").length;
    change(w.dir, CONTRACT, '"gap": "{space-2}"', '"gap": "{space-1}"');
    const applied = await w.go("sync --apply");
    // The place that is rendered is swapped. The one under the media query is left, and the report says where it is and why.
    expect(applied.text).toContain("src/Button/Button.module.css: now uses --space-1 in place of --space-2 (line 7)");
    expect(applied.text).toContain(`src/Button/Button.module.css still uses --space-2 on line ${line}: changing it alone changed nothing the tool renders (it may stand under a media query, in a state that is not forced, or in a rule that never wins), so it was not judged and is left as it is.`);
    expect(file(w.dir, CSS)).toBe(css.replace("  gap: var(--space-2);\n  min-width", "  gap: var(--space-1);\n  min-width"));
    expect(file(w.dir, CSS)).toContain("    gap: var(--space-2);\n  }\n}");
    // The padding that uses the same token moved something nobody asked for. That place is left without a word: it is not the one that was meant.
    expect(applied.text).not.toContain("on line 29");
    // With nothing but the media query's place, nothing is proved, and the change stays a line for a person. The same for a plain value (0088):
    // the gap that is rendered is in a rule that cannot be told (by where the element stands), and the one under the media query moves nothing.
    const only = await drawn();
    change(only.dir, CSS, "  gap: var(--space-2);\n", "");
    change(only.dir, CSS, ".primary {", ".button:only-child {\n  gap: 0.5rem;\n}\n\n.primary {");
    change(only.dir, CSS, ".primary {", "@media (min-width: 4000px) {\n  .button {\n    gap: 8px;\n  }\n}\n\n.primary {");
    await only.go("sync --apply");
    const before = file(only.dir, CSS);
    change(only.dir, CONTRACT, '"gap": "8px"', '"gap": "{space-1}"');
    const left = await only.go("sync --apply");
    expect([left.text.includes("in place of"), left.text.includes("By hand: src/Button/Button.tsx: change gap of root from 8px to {space-1}"), file(only.dir, CSS)]).toEqual([false, true, before]);
    expect(left.text).toMatch(/src\/Button\/Button\.module\.css still uses 8px on line \d+: changing it alone changed nothing the tool renders/);
    // A build step of the project's that reads each stylesheet from the disk is given the trial too, and nothing of it is left there (0246).
    const own = await drawn();
    mkdirSync(path.join(own.dir, "build"), { recursive: true });
    writeFileSync(path.join(own.dir, "build/steps.mjs"), `import { readFile } from "node:fs/promises";\nexport default [{ name: "own", setup: (build) => build.onLoad({ filter: /\\.module\\.css$/ }, async (args) => ({ contents: await readFile(args.path, "utf8"), loader: "local-css" })) }];\n`);
    change(own.dir, "dsc.config.json", '"disabledProp"', '"plugins": "build/steps.mjs",\n    "disabledProp"');
    change(own.dir, CONTRACT, '"gap": "{space-2}"', '"gap": "{space-1}"');
    const seen = await own.go("sync --apply");
    expect([seen.text.includes("By hand"), readdirSync(path.join(own.dir, "src/Button")).filter((name) => name.startsWith("."))]).toEqual([false, []]);
    expect(seen.text).toMatch(/src\/Button\/Button\.module\.css: now uses --space-1 in place of --space-2 \(line \d+\)/);
    // More places than the tool tries in one run: none is tried, and the report says where the token stands.
    const many = await drawn();
    change(many.dir, CSS, ".primary {", `${Array.from({ length: 8 }, (_, n) => `.extra${n} {\n  margin: var(--space-2);\n}\n`).join("\n")}\n.primary {`);
    change(many.dir, CONTRACT, '"gap": "{space-2}"', '"gap": "{space-1}"');
    const over = await many.go("sync");
    // The rule that is for exactly these combinations has the property: that one is changed, as if it stood alone (0241).
    expect([over.text.includes("use --space-1 in place of --space-2 (line 7)"), over.text.includes("none was tried"), over.text.includes("By hand")]).toEqual([true, false, false]);
    // Where that rule cannot be told, they are named.
    change(many.dir, CSS, "  gap: var(--space-2);\n", "");
    change(many.dir, CSS, ".primary {", ".button:only-child {\n  gap: var(--space-2);\n}\n\n.primary {");
    const named = await many.go("sync");
    expect(named.text).toMatch(/src\/Button\/Button\.module\.css still uses --space-2 on lines 28(, \d+){9}: with 10 places to try, more than the 8 the tool tries for one component in one run, none was tried\./);
    expect([named.text.includes("in place of"), named.text.includes("By hand: src/Button/Button.tsx: change gap of root from {space-2} to {space-1}")]).toEqual([false, true]);
  });

  it("leaves a token change to a person where no single place gives exactly what was asked, or the stylesheet is not the component's alone", async () => {
    // One corner of four: the one declaration that uses the token gives all four, so its trial moves three values nobody asked for. The corner gets a line of its own (0241).
    const corner = await drawn();
    const css = file(corner.dir, CSS);
    change(corner.dir, CONTRACT, '"border-top-left-radius": "{radius-md}"', '"border-top-left-radius": "{radius-sm}"');
    const one = await corner.go("sync --apply");
    expect(one.text).toContain("src/Button/Button.module.css: now has border-top-left-radius: var(--radius-sm) in .button (line 2)");
    expect([one.code, one.text.includes("in place of"), one.text.includes("By hand"), file(corner.dir, CSS)]).toEqual([0, false, false, css.replace("  transition: background-color 120ms ease;\n", "  transition: background-color 120ms ease;\n  border-top-left-radius: var(--radius-sm);\n")]);
    // A second file of the project imports the stylesheet: what a change does there is not seen, so nothing is tried.
    const shared = await drawn();
    writeFileSync(path.join(shared.dir, "src/Button/other.ts"), 'import styles from "./Button.module.css";\n\nexport const other = styles.button;\n');
    change(shared.dir, CONTRACT, '"gap": "{space-2}"', '"gap": "{space-1}"');
    const two = await shared.go("sync --apply");
    expect(two.text).toContain("By hand: src/Button/Button.tsx: change gap of root from {space-2} to {space-1} (every combination)");
    expect([two.code, two.text.includes("in place of"), file(shared.dir, CSS)]).toEqual([1, false, css]);
    // dsc status and dsc check try nothing.
    const token = await drawn();
    change(token.dir, CONTRACT, '"gap": "{space-2}"', '"gap": "{space-1}"');
    expect([(await token.go("status")).text.includes("in place of"), (await token.go("check")).text.includes("in place of")]).toEqual([false, false]);
  });

  it("changes a plain value in the stylesheet the same way: for a token, for another plain value, and a token for it (0088)", async () => {
    const w = await drawn();
    const css = file(w.dir, CSS);
    const all = () => w.set().variants.map((one) => one.nodeId);
    // A designer types a corner radius where a token stood. The dry run says what it would write, and writes nothing.
    w.restyle(all(), corners(12));
    const dry = await w.go("sync");
    expect([dry.text.includes("src/Button/Button.module.css: use 12px in place of --radius-md (line 10)"), dry.text.includes("By hand"), file(w.dir, CSS)]).toEqual([true, false, css]);
    const first = await w.go("sync --apply");
    const typed = css.replace("border-radius: var(--radius-md);", "border-radius: 12px;");
    expect([first.code, first.text.includes("src/Button/Button.module.css: now uses 12px in place of --radius-md (line 10)"), first.text.includes("By hand"), file(w.dir, CSS)]).toEqual([0, true, false, typed]);
    expect((await w.go("sync")).text).toContain("Nothing to write.");
    // Another number: the plain value is found where it stands, in a property that can set a corner.
    w.restyle(all(), corners(10));
    const second = await w.go("sync --apply");
    expect([second.code, second.text.includes("src/Button/Button.module.css: now uses 10px in place of 12px (line 10)"), file(w.dir, CSS)]).toEqual([0, true, typed.replace("12px", "10px")]);
    // A token in the contract where the plain value stood.
    for (const corner of ["top-left", "top-right", "bottom-right", "bottom-left"]) change(w.dir, CONTRACT, `"border-${corner}-radius": "10px"`, `"border-${corner}-radius": "{radius-sm}"`);
    const third = await w.go("sync --apply");
    expect([third.code, third.text.includes("src/Button/Button.module.css: now uses --radius-sm in place of 10px (line 10)"), file(w.dir, CSS)]).toEqual([0, true, css.replace("var(--radius-md)", "var(--radius-sm)")]);
    // One side of a shorthand that gives two: the other would move unasked, so the side gets a line of its own after it (0241).
    w.restyle(w.set().variants.filter((one) => one.values.Size === "Md").map((one) => one.nodeId), { paddingRight: 30 });
    const side = await w.go("sync --apply");
    expect([side.code, side.text.includes("src/Button/Button.module.css: now has padding-right: 30px in .md (line 28)"), side.text.includes("By hand"), file(w.dir, CSS).includes("  line-height: var(--line-height-normal);\n  padding-right: 30px;\n}")]).toEqual([0, true, false, true]);
    // Both sides of the large one: the one place gives exactly what was asked, and no line is added.
    w.restyle(w.set().variants.filter((one) => one.values.Size === "Lg").map((one) => one.nodeId), { paddingLeft: 30, paddingRight: 30 });
    const both = await w.go("sync --apply");
    expect([both.code, both.text.includes("now uses 30px in place of --space-5"), both.text.includes("now has"), file(w.dir, CSS).includes("  padding: var(--space-3) 30px;")]).toEqual([0, true, false, true]);
  });

  it("writes a swap only into a stylesheet that styles the rendered component alone, and says why it tried nothing elsewhere", async () => {
    // A component inside another has a stylesheet of its own. One file imports it, but it is not the file of the component that was rendered:
    // it styles the inner component wherever that is used. And a file with two components shares one stylesheet between them.
    const dir = scratch({
      "src/Dot/Dot.module.css": ".dot { display: block; width: var(--space-2); height: var(--space-3); }\n",
      "src/Dot/Dot.tsx": 'import styles from "./Dot.module.css";\nexport function Dot() {\n  return <span className={styles.dot} />;\n}\n',
      "src/Tag/Tag.module.css": ".tag { display: inline-flex; }\n",
      "src/Tag/Tag.tsx": 'import { Dot } from "../Dot/Dot";\nimport styles from "./Tag.module.css";\nexport function Tag({ tone = "a" }: { tone?: "a" | "b" }) {\n  return <span className={styles.tag} data-tone={tone}><Dot /></span>;\n}\n',
      "src/Pair/Pair.module.css": ".item { display: inline-flex; gap: var(--space-2); }\n",
      "src/Pair/Pair.tsx": 'import styles from "./Pair.module.css";\nexport function Pair({ tone = "a" }: { tone?: "a" | "b" }) {\n  return <span className={styles.item} data-tone={tone}><i>a</i><i>b</i></span>;\n}\nexport function Trail() {\n  return <span className={styles.item}><i>c</i><i>d</i></span>;\n}\n',
    });
    withFigma(dir);
    const figma = simFigma();
    const go = (args: string) => run(dir, args, figma.link);
    await go("generate src/Tag/Tag.tsx src/Pair/Pair.tsx");
    await go("sync --apply");
    const before = [file(dir, "src/Dot/Dot.module.css"), file(dir, "src/Pair/Pair.module.css")];
    change(dir, "contracts/tag.contract.json", '"width": "{space-2}"', '"width": "{space-1}"');
    change(dir, "contracts/pair.contract.json", '"gap": "{space-2}"', '"gap": "{space-1}"');
    const applied = await go("sync --apply");
    expect([file(dir, "src/Dot/Dot.module.css"), file(dir, "src/Pair/Pair.module.css"), applied.text.includes("in place of")]).toEqual([...before, false]);
    expect(applied.text).toContain("By hand: src/Tag/Tag.tsx: change width of span from {space-2} to {space-1} (every combination)");
    expect(applied.text).toContain("By hand: src/Pair/Pair.tsx: change gap of root from {space-2} to {space-1} (every combination)");
    expect(applied.text).toContain("src/Dot/Dot.module.css uses --space-2 on line 1, and it is not this component's alone: src/Dot/Dot.tsx imports it, not src/Tag/Tag.tsx. Nothing was tried there.");
    expect(applied.text).toContain("src/Pair/Pair.module.css uses --space-2 on line 1, and it is not this component's alone: src/Pair/Pair.tsx also exports Trail, which it may style. Nothing was tried there.");
  });

  it("says a value that more than three stylesheets not the component's own use in one line, and the values of one such file (0261)", async () => {
    const sheet = (name: string) => [`src/Side/${name}.module.css`, `.${name} { width: var(--space-2); }\n`];
    const dir = scratch({
      ...Object.fromEntries(["a", "b", "c", "d"].map(sheet)),
      "src/Side/e.module.css": ".e { height: var(--space-3); border-radius: var(--radius-sm); background-color: var(--color-info-bg); border: 1px solid var(--color-info-border); outline: 1px solid var(--color-warning-border); }\n",
      "src/Side/side.ts": `${["a", "b", "c", "d", "e"].map((one) => `import ${one} from "./${one}.module.css";`).join("\n")}\nexport const side = [a, b, c, d, e].length;\n`,
      "src/Tag/Tag.module.css": ".tag { display: inline-flex; }\n.dot { display: block; box-sizing: border-box; width: var(--space-2); height: var(--space-3); border-radius: var(--radius-sm); background-color: var(--color-info-bg); border: 1px solid var(--color-info-border); outline: 1px solid var(--color-warning-border); }\n",
      "src/Tag/Tag.tsx": 'import { side } from "../Side/side";\nimport styles from "./Tag.module.css";\nexport function Tag({ tone = "a" }: { tone?: "a" | "b" }) {\n  return <span className={styles.tag} data-tone={tone} data-side={side}><i className={styles.dot} /></span>;\n}\n',
    });
    withFigma(dir);
    const figma = simFigma();
    const go = (args: string) => run(dir, args, figma.link);
    await go("generate src/Tag/Tag.tsx");
    await go("sync --apply");
    const tag = path.join(dir, "contracts/tag.contract.json");
    writeFileSync(tag, [["{space-2}", "{space-1}"], ["{space-3}", "{space-1}"], ["{radius-sm}", "{radius-md}"], ["{color-info-bg}", "{color-success-bg}"], ["{color-info-border}", "{color-success-border}"], ["{color-warning-border}", "{color-neutral-border}"]].reduce((text, [from, to]) => text.replaceAll(`"${from}"`, `"${to}"`), readFileSync(tag, "utf8")));
    const applied = await go("sync --apply");
    expect(applied.text).toMatch(/src\/Side\/e\.module\.css uses 5 of the values asked for, among them (--[\w-]+, ){3}and it is not this component's alone: src\/Side\/side\.ts imports it, not src\/Tag\/Tag\.tsx\. Nothing was tried there\./);
    expect([applied.text.match(/--space-2 is in 4 stylesheets that are not this component's alone, among them src\/Side\/\w\.module\.css, src\/Side\/\w\.module\.css, src\/Side\/\w\.module\.css\. Nothing was tried there\./) !== null, applied.text.includes("uses --space-2 on line")]).toEqual([true, false]);
  });

  it("tries no swap to a token whose name is no name", async () => {
    // The new name is written into the trial's stylesheet as it is. One with a bracket in it would end var(--...) there.
    const w = await drawn();
    const css = file(w.dir, CSS);
    change(w.dir, CONTRACT, '"gap": "{space-2}"', '"gap": "{space-1); color: red; --x: (y}"');
    const tried: string[] = [];
    const watching: Render = (options, jobs) => (tried.push(JSON.stringify(options.sheets ?? {})), render(options, jobs));
    await run(w.dir, "sync --apply", w.figma.link, { render: watching });
    expect([tried.some((text) => text.includes("color: red")), file(w.dir, CSS)]).toEqual([false, css]);
  });

  it("never writes a swap from places counted in a text that another write of the run has changed", async () => {
    // Two contracts name one component, and both ask for the same swap. Both are proved on the stylesheet as it was. The second is not written
    // on top of the first: its places are counted in a text that is gone, and a longer name would run into what follows it.
    const dir = scratch({
      "src/Solo/Solo.module.css": ".solo { display: inline-flex; gap: var(--space-2); padding: var(--space-3); }\n",
      "src/Solo/Solo.tsx": 'import styles from "./Solo.module.css";\nexport function Solo({ tone = "a" }: { tone?: "a" | "b" }) {\n  return <span className={styles.solo} data-tone={tone}><i>a</i><i>b</i></span>;\n}\n',
    });
    withFigma(dir);
    const figma = simFigma();
    const go = (args: string) => run(dir, args, figma.link);
    await go("generate src/Solo/Solo.tsx");
    await go("sync --apply");
    const twin = contract(dir, "solo");
    writeFileSync(path.join(dir, "contracts/solo-b.contract.json"), JSON.stringify({ ...twin, id: "ui.solo-b", name: "Solo B", bindings: { code: twin.bindings.code } }));
    await go("sync --apply");
    for (const name of ["solo", "solo-b"]) change(dir, `contracts/${name}.contract.json`, '"gap": "{space-2}"', '"gap": "{space-10}"');
    const applied = await go("sync --apply");
    expect(file(dir, "src/Solo/Solo.module.css")).toBe(".solo { display: inline-flex; gap: var(--space-10); padding: var(--space-3); }\n");
    expect(applied.text.match(/now uses --space-10 in place of --space-2/g)).toHaveLength(1);
    // The stylesheet is read again after the write, so both contracts see the new token: nothing about the gap is left.
    expect([applied.text.includes("By hand"), (await go("status")).text.includes("gap of root")]).toEqual([false, false]);
  });

  it("puts back the way a frame clips where a designer changed it, and says so in the report, though no fact differs", async () => {
    const w = await drawn();
    // The Button clips. Under focus it has an outline, so it is clipped by the mask; at rest by "Clip content".
    const focused = () => w.variant("Primary", "Md", "Focus visible").layer!;
    expect([focused().clipsBy, w.variant("Primary", "Md", "Default").layer!.clipsBy]).toEqual(["mask", "content"]);
    // A designer turns "Clip content" on over the mask, which cuts off the outline. The frame reads as hidden, as before.
    focused().clipsBy = "both";
    const line = 'change how root clips from the mask and "Clip content" to the mask (variant=primary, size=md, fullWidth=false, state=focus-visible)';
    for (const command of ["status", "sync"]) {
      const said = await w.go(command);
      expect([said.code, said.text.includes(`In Figma a frame clips another way than its outline or its shadow needs. Sync will ${line}.`), said.text.includes("Button: 0 differ")]).toEqual([1, true, true]);
    }
    expect((await w.go("sync")).text).toContain(`Would write\n  Button\n    Figma: draw or change the look of 1 variant\n    Figma: ${line}`);
    const applied = await w.go("sync --apply");
    expect(applied.text).toContain(`Written\n  Button\n    Figma: draw or change the look of 1 variant\n    Figma: ${line}`);
    expect([applied.code, focused().clipsBy, (await w.go("sync")).text.includes("Nothing to write.")]).toEqual([0, "mask", true]);
  });

  it("compares a picture on the hash of its bytes: a file that moves is no difference, and a picture a designer swaps gives code a line", async () => {
    const dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    const go = (args: string) => run(dir, args, figma.link);
    await go("generate src/Alert/Alert.tsx");
    await go("sync --apply");
    const bytes = readFileSync(path.join(dir, "src/Alert/pattern.png"));
    const hash = createHash("sha1").update(bytes).digest("hex");
    const said = () => contract(dir, "alert").anatomy!.root.styles!["background-image"];
    // Over the picture the Alert has a light to a corner, which stays as it is all the way.
    const light = "linear-gradient(to bottom right, #ffffff/60% 0%, transparent 100%)";
    // The contract has the file's path and the hash of its bytes. The bytes went to Figma once, with the look, and Figma has the picture by its hash.
    expect(said()).toBe(`${light}, url(src/Alert/pattern.png#${hash}) repeat`);
    const sent = figma.applied.flatMap((target) => target.ops).flatMap((op) => (op.op === "look" && op.pictures ? [op.pictures] : []));
    expect(sent).toEqual([{ [hash]: bytes.toString("base64") }]);
    const node = contract(dir, "alert").bindings.figma!.nodeId!;
    expect(figma.sets.get(node)!.variants[0]!.layer!.values.gradient).toBe(`url(#${hash}) repeat, ${light}`);

    // The file moves, with the same bytes. Nothing differs, and the contract is written with the path code has now. Until it is, something
    // waits: the run says so and ends with code 1, though no fact differs.
    renameSync(path.join(dir, "src/Alert/pattern.png"), path.join(dir, "src/Alert/texture.png"));
    change(dir, "src/Alert/Alert.module.css", "./pattern.png", "./texture.png");
    const moved = await go("sync");
    expect([moved.code, moved.text.includes("Alert: 0 differ"), moved.text.includes("all in agreement")]).toEqual([1, true, false]);
    expect(moved.text).toContain("dsc sync --apply still has something to write for it: write contracts/alert.contract.json.");
    // Only the contract is written. Nothing goes to Figma.
    expect(moved.text.slice(moved.text.indexOf("Would write"), moved.text.indexOf("Facts")).trim().split("\n").map((line) => line.trim())).toEqual(["Would write", "Alert", "write contracts/alert.contract.json"]);
    await go("sync --apply");
    expect(said()).toBe(`${light}, url(src/Alert/texture.png#${hash}) repeat`);
    expect((await go("sync")).text).toContain("Nothing to write.");

    // A designer puts another picture there. The contract takes its hash, with no path, and code gets a line. No file is written into the repo.
    const other = "f".repeat(40);
    const files = () => readdirSync(path.join(dir, "src/Alert")).sort();
    const before = files();
    figma.designer(node, [{ op: "look", tokens: {}, variants: figma.sets.get(node)!.variants.map((variant) => ({ nodeId: variant.nodeId, layers: [{ path: [], set: { gradient: `url(#${other}) repeat, ${light}` } }] })) }]);
    const swapped = await go("sync --apply");
    expect(swapped.text).toContain(`By hand: src/Alert/Alert.tsx: change background-image of root from ${light}, url(#${hash}) repeat to ${light}, url(#${other}) repeat (every combination)`);
    expect([said(), files(), existsSync(path.join(dir, "src/Alert/texture.png"))]).toEqual([`${light}, url(#${other}) repeat`, before, true]);
  });

  it("names a border Figma cannot draw as a whole, so that a second sync has nothing left to write", async () => {
    // Four colors: they differ from left to right and from top to bottom too. Widths with no color would be no border in Figma, and would differ again every time.
    const four = () => change(dir, CSS, "  border: 1px solid transparent;", "  border: 1px solid transparent;\n  border-color: red green blue orange !important;");
    const settled = async (go: (args: string) => ReturnType<typeof run>) => {
      const again = await go("sync");
      expect([again.code, again.text.includes("Nothing to write."), again.text.includes("Button: 0 differ")]).toEqual([0, true, true]);
      expect(again.text).toContain("(code: its border differs in color from left to right, and from top to bottom too)");
    };
    // Drawn from nothing with such a border: the Button has no border in Figma, and the contract says none.
    let dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    four();
    await run(dir, "generate src/Button/Button.tsx", figma.link);
    // A new variant has a border in Figma all the same (none), and the contract, which code could not tell, has no word on it. That is what
    // the draw left, not a value only Figma has: the run that draws the set ends as the next one would, with nothing that still differs.
    expect((await run(dir, "sync --apply", figma.link)).text).not.toMatch(/only in Figma|Still differs/);
    expect((await run(dir, "sync --apply", figma.link)).text).not.toContain("Still differs");
    await settled((args) => run(dir, args, figma.link));
    const root = contract(dir, "button").anatomy!.root.styles!;
    expect([figma.sets.get(contract(dir, "button").bindings.figma!.nodeId!)!.variants[0]!.layer!.values.stroke ?? null, root["border-top-width"], root["border-color"]]).toEqual([null, undefined, undefined]);
    // Given such a border after it was drawn: nothing is taken for a change, and the border the sides agreed on stays.
    const w = await drawn();
    dir = w.dir;
    four();
    await w.go("sync --apply");
    await settled(w.go);
    expect(contract(w.dir, "button").anatomy!.root.styles!["border-top-width"]).toBe("1px");
  });
  it("reads from a real browser what shows: a drawing's size once, a size of 0 as the whole box, an item that grows, a text's own shadow, a part a variant shows, and the room of a space", async () => {
    const one = (name: string, css: string, body: string, props = `{ tone = "a" }: { tone?: "a" | "b" }`, attrs = "data-tone={tone}") => ({
      [`src/${name}/${name}.module.css`]: `.root { display: flex; font: 14px/20px Arial; }\n${css}\n`,
      [`src/${name}/${name}.tsx`]: `import styles from "./${name}.module.css";\nexport function ${name}(${props}) {\n  return (\n    <div className={styles.root} ${attrs}>\n${body}\n    </div>\n  );\n}\n`,
    });
    const line = (how: string) => `.root { flex-direction: column; font: 10px/12px Arial; }\n.line { margin: 0; font: 40px/44px Arial; ${how} }`;
    const words = `<p className={styles.line}><b>One</b> <i>now</i></p>`;
    const dir = scratch({
      // A drawing with a padding and a border comes from the reader at the size it is laid out: 16 + 8 + 4.
      ...one("Pic", ".icon { padding: 4px; border: 2px solid red; }", `<svg className={styles.icon} width="16" height="16" viewBox="0 0 16 16"><path d="M0 0h16v16H0z" fill="currentColor" /></svg>`),
      // The reviewer's two inputs: a tooltip's arrow made of borders, and a box whose height is its padding.
      ...one("Zero", `.root::after { content: ""; width: 0; height: 0; border: 6px solid transparent; border-top-color: #333333; }\n.ratio { width: 200px; height: 0; padding-bottom: 80px; }`, `<div className={styles.ratio} />`),
      // An item that states a length and grows past it, and one that states a length and is laid out smaller.
      // Two sides of two colors that meet (0045): a box with two wide sides, and one with a wide side beside hairlines.
      ...one("Joint", ".wide { width: 48px; height: 32px; border: 4px solid blue; border-top-color: red; }\n.hair { width: 48px; height: 32px; border: 1px solid blue; border-left: 4px solid red; }", `<div className={styles.wide} /><div className={styles.hair} />`),
      // A part that is not displayed in one combination, with a text in it, beside one that is.
      ...one("Off", `.root { gap: 8px; }\n.root[data-tone="b"] .more { display: none; }\n.ico { height: 12px; }`, `<span>A</span><span className={styles.more}><b>B</b><svg className={styles.ico} viewBox="0 0 12 12"><path d="M0 0h12v12H0z" /></svg></span>`),
      ...one("Grow", ".root { width: 400px; }\n.fixed { width: 100px; }\n.grow { flex-grow: 1; width: 50px; }", `<span className={styles.fixed}>A</span><span className={styles.grow}>B</span>`),
      ...one("Shrink", ".root { width: 400px; }\n.wide { width: 600px; }", `<span className={styles.wide}>C</span>`),
      // A text's own element with a shadow, and one with a gradient behind it: each is a box with the text in it.
      ...one("Shade", ".tag { box-shadow: 0px 1px 2px #000000; }\n.mark { background-image: linear-gradient(#ff0000, #0000ff); }", `<span className={styles.tag}>Hi</span><span className={styles.mark}>Ho</span>`),
      ...one("Shown", `.root[data-wide="true"] { padding: 8px; }`, `<span>Hi</span>{wide ? <span>More</span> : null}`, `{ wide = false }: { wide?: boolean }`, "data-wide={wide}"),
      // The room of a space in a 40px font, with a font property the canvas could not be told. A smaller text stands before one and after the other.
      ...one("SpaceA", line("font-variant-numeric: tabular-nums;"), `<span>x</span>${words}`),
      ...one("SpaceB", line('font-feature-settings: "tnum";'), `${words}<span>x</span>`),
    });
    const go = (args: string) => run(dir, args, simFigma().link);
    const styles = (name: string, ...at: string[]) => at.reduce((part, key) => part.parts![key]!, contract(dir, name).anatomy!.root).styles!;
    for (const order of ["SpaceB SpaceA", "Pic Zero Joint Off Grow Shrink Shade Shown SpaceA SpaceB"]) {
      rmSync(path.join(dir, "contracts"), { recursive: true, force: true });
      const made = await go(`generate ${order.split(" ").map((name) => `src/${name}/${name}.tsx`).join(" ")}`);
      // Measured from the layout, in the element's own font, whichever was measured before.
      expect([order, styles("space-a", "p").gap, styles("space-b", "p").gap]).toEqual([order, "11.12px", "11.12px"]);
      if (order.length < 20) continue;
      expect([styles("pic", "svg").width, styles("pic", "svg").height]).toEqual(["28px", "28px"]);
      expect([styles("zero", "after").width, styles("zero", "after").height, styles("zero", "div").height]).toEqual(["12px", "12px", "80px"]);
      // The arrow is all joints, and the box with two wide sides has two: their borders are not carried. Beside hairlines a wide side is.
      const joined = "two of its sides that meet differ in color and are both wider than 1px: code joins them in a diagonal, and Figma draws each side to the corner";
      expect([made.text.split(joined).length - 1, styles("zero", "after")["border-top-width"], styles("joint", "div")["border-top-width"]]).toEqual([2, undefined, undefined]);
      expect([styles("joint", "div-2")["border-left-color"], styles("joint", "div-2")["border-color"], styles("joint", "div-2")["border-left-width"]]).toEqual(["#ff0000", "#0000ff", "4px"]);
      // A part that is not displayed is carried as that (0047): one rule says so for the combination, and nothing else. Its other values, and
      // what is in it, read as their elements have them, so nothing reads can't compare and no rule says "nothing here".
      expect(contract(dir, "off").when).toEqual([{ if: { tone: "b" }, set: { "span-2": { display: "none" } } }]);
      // 6z1-2: so does a drawing in it: it has the size it shows at, 12px, in every combination, and no rule gives it 0px where its part is not displayed.
      expect([made.text.includes("Off: 0 differ, 295 match, 0 can't compare"), made.text.includes("not displayed"), styles("off", "span-2", "svg").width]).toEqual([true, false, "12px"]);
      expect([styles("grow", "span").width, styles("grow", "span-2").width, styles("shrink", "span").width]).toEqual(["100px", "fill", undefined]);
      expect(made.text).toContain("width of span (code: it states 600px and is laid out at 400px: it shrinks in its box, which a layer in Figma does not)");
      expect([styles("shade", "span")["box-shadow"], styles("shade", "span-2")["background-image"], contract(dir, "shade").anatomy!.root.parts!.span!.parts!["span-text"]!.text]).toEqual(["0px 1px 2px 0px #000000", "linear-gradient(180deg, #ff0000 0%, #0000ff 100%)", "Hi"]);
    }
    // SVG files as pictures: each is read with its own bytes, hash and path, and the reason names what is true, not a size limit.
    // The third has a bare "%" in it, as an ordinary icon has (width="100%", a stop at 50%): a browser leaves a "%" that starts no escape as it is.
    const svg = (fill: string, more = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"${more}><path d="M0 0h8v8H0z" fill="${fill}"/></svg>\n`;
    const percent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8" width="100%"><linearGradient id="g"><stop offset="50%" stop-color="#ff0000"/></linearGradient><path d="M0 0h8v8H0z" fill="url(#g)"/><text>100%25 caf\u00e9</text></svg>\n`;
    const files = { "one.svg": svg("#ff0000"), "two.svg": svg("#0000ff"), "percent.svg": percent, ...one("Svg", `.a { background-image: url("./one.svg"); }\n.b { background-image: url("./two.svg"); }\n.c { background-image: url("./percent.svg"); }`, `<div className={styles.a} /><div className={styles.b} /><div className={styles.c} />`) };
    for (const [file, text] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(dir, file.includes("/") ? file : `src/Svg/${file}`)), { recursive: true });
      writeFileSync(path.join(dir, file.includes("/") ? file : `src/Svg/${file}`), text);
    }
    // A run of three components. The second cannot even be asked for (its props are no JSON): that is its failure alone, and the third is still read.
    const job = (key: string, name: string, props: Record<string, unknown> = {}) => ({ key, file: `src/${name}/${name}.tsx`, exportName: name, cases: [{ values: {}, state: "default", props: props as Record<string, string> }] });
    const looked = await renderLooks({ root: dir, styles: [] }, [job("svg", "Svg"), job("odd", "Pic", { n: 10n }), job("pic", "Pic")]);
    const pictures = (got: (typeof looked extends Map<string, infer R> ? R : never) | undefined) => (got && "look" in got ? Object.values(got.look.pictures ?? {}).map((picture) => [picture.path, picture.type, picture.bytes.length > 0]).sort() : got);
    expect(pictures(looked.get("svg"))).toEqual(["one", "percent", "two"].map((name) => [`src/Svg/${name}.svg`, "image/svg+xml", true]));
    expect([looked.get("odd"), "look" in looked.get("pic")!]).toEqual([{ error: expect.stringMatching(/^Pic could not be read: .*BigInt/) }, true]);
    const pictured = (await go("generate src/Svg/Svg.tsx")).text;
    expect([pictured.includes("(code: its picture is a file Figma does not take as a fill (image/svg+xml))"), pictured.includes("larger than")]).toEqual([true, false]);
    // A part a prop shows, where that prop is drawn as a variant: it is found in the combinations where the prop is on. The prop also changes the
    // component's own element, so the tool drew it as one by itself (0336).
    expect(readFileSync(path.join(dir, "contracts/shown.contract.json"), "utf8")).toContain('"kind": "VARIANT"');
    await go("generate src/Shown/Shown.tsx");
    const shown = await go("status Shown");
    expect([shown.text.includes("it was not rendered this way"), shown.text.includes("0 can't compare")]).toEqual([false, true]);
  });

  it("reads from a real browser, round four: a state under a switch, an element a prop adds after the words, a centered line, an icon an option sizes, and a shape its styles hide or move", async () => {
    const one = (name: string, css: string, body: string, props = `{ tone = "a" }: { tone?: "a" | "b" }`, attrs = "data-tone={tone}") => ({
      [`src/${name}/${name}.module.css`]: `.root { display: flex; font: 14px/20px Arial; }\n${css}\n`,
      [`src/${name}/${name}.tsx`]: `import styles from "./${name}.module.css";\nexport function ${name}(${props}) {\n  return (\n    <div className={styles.root} ${attrs}>\n${body}\n    </div>\n  );\n}\n`,
    });
    const icon = (more: string) => `<svg className={styles.icon} width="16" height="16" viewBox="0 0 16 16">${more}</svg>`;
    const dir = scratch({
      // A hover that shows only while a switch is on. The switch changes the look by itself, so it is drawn as a variant.
      ...one("Lit", `.root[data-strong="true"] { padding: 8px; }\n.root[data-strong="true"]:hover { background-color: #ff0000; }`, "<span>Hi</span>", "{ strong = false }: { strong?: boolean }", "data-strong={strong}"),
      // An icon before a button's words and one after, each added by a prop.
      ...one("Ends", "", "<button>{lead ? <i>L</i> : null}Go{trail ? <i>T</i> : null}</button>", "{ lead = false, trail = false }: { lead?: boolean; trail?: boolean }", ""),
      // A row of inline items in a block: the line stands where text-align puts it.
      ...one("Line", ".row { display: block; width: 300px; text-align: center; }\n.right { display: block; width: 300px; text-align: right; }", "<div className={styles.row}><b>A</b><i>B</i></div><div className={styles.right}><b>A</b><i>B</i></div>"),
      // The same drawing at another size under an option.
      ...one("Sized", `.root[data-tone="b"] .icon { width: 24px; height: 24px; }`, icon(`<path d="M0 0h16v16H0z" fill="currentColor" />`)),
      // A checkbox's check and dash are two shapes, and a class hides one. What the drawing refers to is kept. A shape a class turns is not the markup's.
      // A transform that moves nothing changes no shape (0302).
      ...one("Check", ".dash { display: none; filter: blur(1px); }\n.gone { visibility: hidden; transform: rotate(10deg); }\n.turn { transform: rotate(45deg); }\n.still { transform: translateX(0); }",
        `${icon(`<defs><linearGradient id="g"><stop offset="0" stopColor="#ff0000" /></linearGradient></defs><path className={styles.still} d="M2 8l4 4 8-8" fill="url(#g)" /><path className={styles.dash} d="M2 8h12" /><path className={styles.gone} d="M1 1h1" /><g className={styles.dash}><path className={styles.turn} d="M3 3h1" /></g>`)}${icon(`<path className={styles.turn} d="M2 8h12" />`)}`),
      // White space between inline parts, wherever it lies: in the element's own text between two text nodes, at the end of a child's words,
      // at the start of the next child's, nowhere, twice where it shows once, and in the parent's text between two children. A pressed look scales the box.
      ...one("Words", ".root { flex-direction: column; }\n.line { margin: 0; font: 40px/44px Arial; }\n.small { transform: scale(0.5); }",
        ['{"One"} {"now"}', "<b>One </b><i>now</i>", "<b>One</b><i> now</i>", "<b>One</b><i>now</i>", '<b>One</b>{"  "}<i>now</i>', "<b>One</b> <i>now</i>"].map((words) => `<p className={styles.line}>${words}</p>`).join("") + `<p className={styles.line + " " + styles.small}><b>One</b> <i>now</i></p>`
        // 5y3-1: an icon after the space is the child's edge, and no room; a space at the end of a child's child is room. 5y3-3: a no-break space stays; under pre-line runs of spaces fold and line breaks stay.
        + `<p className={styles.line}><b>One <svg width="8" height="8" /></b><i>now</i></p><p className={styles.line}><b><u>One </u></b><i>now</i></p><p className={styles.line}>{"10\u00a0MB"}</p><p className={styles.line} style={{ whiteSpace: "pre-line" }}>{"a  b\\nc"}</p>`
        // 6z2-1: a no-break space is a letter for every reader of text: alone between two parts it is words, and at the edge of a child's words it is no room.
        // 6z2-4: an element that takes no room is no edge: the space before one that is not displayed, or is empty, shows next to the following part.
        + `<p className={styles.line}><b>One</b>{"\u00a0"}<i>now</i></p><p className={styles.line}><b>{"One\u00a0"}</b><i>now</i></p><p className={styles.line}><b>One <span style={{ display: "none" }}>x</span></b><i>now</i></p><p className={styles.line}><b>One <span></span></b><i>now</i></p>`
        // 7w2-3: the third way to take no room in the line. An element out of the flow is no edge either.
        + `<p className={styles.line}><b>One <span style={{ position: "absolute" }}>x</span></b><i>now</i></p>`),
    });
    const made = await run(dir, `generate ${["Lit", "Ends", "Line", "Sized", "Check", "Words"].map((name) => `src/${name}/${name}.tsx`).join(" ")}`, simFigma().link);
    const part = (name: string, ...at: string[]) => at.reduce((found, key) => found.parts![key]!, contract(dir, name).anatomy!.root);
    // 4c1a-1: the state reaches the contract, for the combinations where it shows.
    expect([contract(dir, "lit").states, contract(dir, "lit").when]).toEqual([["hover"], expect.arrayContaining([{ if: { strong: "true", state: "hover" }, set: { root: { "background-color": "#ff0000" } } }])]);
    // 4c1b-2: each icon stands where the browser shows it in the mount that has it.
    expect(Object.entries(part("ends", "button").parts!).map(([name, { visible }]) => [name, visible?.prop])).toEqual([["i", "lead"], ["button-text", undefined], ["i-2", "trail"]]);
    // 4c1b-4: where the line stands.
    expect([part("line", "div").styles!["justify-content"], part("line", "div-2").styles!["justify-content"]]).toEqual(["center", "flex-end"]);
    // 4c1b-8: the icon's size is carried by its width and height, and its drawing is the contract's in every combination.
    expect([made.text.includes("its drawing in code is not the one in the contract"), contract(dir, "sized").when]).toEqual([false, [{ if: { tone: "b" }, set: { svg: { width: "24px", height: "24px" } } }]]);
    // 4k3-6: the hidden shapes are not in the markup, what the check's fill refers to is, and the turned shape makes its drawing can't compare.
    const [check, turned] = [part("check", "svg").svg!, "its styles change a shape of the drawing beyond its paint (transform), which the drawing's markup does not carry"];
    expect([check.includes("M2 8l4 4 8-8"), check.includes("linearGradient"), check.includes("M2 8h12"), check.includes("M1 1h1"), check.includes("M3 3h1"), made.text.includes(`(code: ${turned})`)]).toEqual([true, true, false, false, false, true]);
    // 6z2-3: a turned shape in a group that is not displayed has a display of its own, and is gone with the group all the same.
    // 5y3-2: the two hidden shapes are blurred and turned too, and take no part: only the second drawing, whose shape shows, reads can't compare.
    expect(made.text).toMatch(/Check: 0 differ, 121 match, 22 can't compare/);
    // 4k3-3, 4k3-5, 4k3-2: an element's words read with the space the browser shows, and the room between two parts is their gap wherever the
    // space lies. Each child's words are without it. A transform on the box does not change the room.
    const lines = Object.entries(part("words").parts!);
    expect(lines.slice(0, 7).map(([, line]) => line.text ?? Object.values(line.parts!).map((child) => child.text).join("|"))).toEqual(["One now", "One|now", "One|now", "One|now", "One|now", "One|now", "One|now"]);
    expect([lines[7]![1].styles?.gap, lines[8]![1].styles?.gap, lines[9]![1].text, lines[10]![1].text]).toEqual([undefined, "11.12px", "10\u00a0MB", "a b\nc"]);
    expect(lines.slice(11, 13).map(([, line]) => [Object.values(line.parts!).map((child) => child.text).join("|"), line.styles?.gap])).toEqual([["One|\u00a0|now", undefined], ["One\u00a0|now", undefined]]);
    expect(lines.slice(13).map(([, line]) => line.styles?.gap)).toEqual(["11.12px", "11.12px", "11.12px"]);
    // The room is as wide as a space is where the white space lies, wherever in the line the parts stand. With no space there is no room.
    expect(lines.slice(1, 7).map(([, line]) => line.styles!.gap)).toEqual(["11.12px", "11.12px", undefined, "11.12px", "11.12px", "11.12px"]);
  });

  it("gives the contract no \"nothing here\" for what only the layout says of a part that is not displayed: a corner in percent reads as where the part shows, and a second sync has nothing to do", async () => {
    // A dot as large as what is in it, round by a corner in percent, hidden under an option. Where it is hidden the browser gives its box no
    // size, so the corner has nothing to be a share of. Read as can't compare there, the contract said "nothing here" for four corners, Figma's
    // hidden layer had 0px for each, and the second sync took those into the contract: how the first try of the hidden part went wrong (0047).
    const dir = scratch({
      "src/Dot/Dot.module.css": `.root { display: flex; gap: 8px; font: 14px/20px Inter; }\n.more { display: inline-block; border-radius: 50%; background: rgb(255, 0, 0); }\n.in { display: block; width: 20px; height: 20px; }\n.root[data-tone="b"] .more { display: none; }\n`,
      "src/Dot/Dot.tsx": `import styles from "./Dot.module.css";\nexport function Dot({ tone = "a" }: { tone?: "a" | "b" }) {\n  return (\n    <div className={styles.root} data-tone={tone}>\n      <span>A</span>\n      <span className={styles.more}><i className={styles.in} /></span>\n    </div>\n  );\n}\n`,
    });
    withFigma(dir);
    const figma = simFigma();
    const go = (args: string) => run(dir, args, figma.link);
    const made = await go("generate src/Dot/Dot.tsx");
    const says = () => [contract(dir, "dot").anatomy!.root.parts!["span-2"]!.styles!["border-top-left-radius"], contract(dir, "dot").when];
    const hidden = [{ if: { tone: "b" }, set: { "span-2": { display: "none" } } }];
    expect([says(), /Dot: 0 differ, \d+ match, 0 can't compare/.test(made.text)]).toEqual([["10px", hidden], true]);
    await go("sync --apply");
    const [again, status] = [await go("sync --apply"), await go("status")];
    expect([again.text.includes("Nothing to write."), says(), status.text.includes("1 component: all in agreement")]).toEqual([true, ["10px", hidden], true]);
  });

  it("reads a size from a real browser by the nine rules of 0046: one table of cases, each in a box 300px wide", async () => {
    const edged = "padding: 4px; border: 1px solid red;";
    const limits = "min-width: 50px; max-width: 200px; min-height: 10px; max-height: 80px;";
    const flex = "display: flex;";
    const down = "display: flex; flex-direction: column; height: 200px;";
    const uneven = "can't: it fills its box unevenly with another part that fills it; in Figma such parts are even";
    /** A row: what it holds, the box's styles, its items (tag, styles, words), and what each item reads: [item, field, value]. A RegExp where the number is the browser's. */
    const rows: [string, string, [string, string, string?][], [number, string, string | RegExp][]][] = [
      // Rule 1: a length is the whole box. Under content-box the paddings and borders are added, once, for every size field.
      ["content-box, every field", "", [["div", `width: 100px; height: 40px; ${limits} ${edged}`]], [[0, "width", "110px"], [0, "height", "50px"], [0, "min-width", "60px"], [0, "max-width", "210px"], [0, "min-height", "20px"], [0, "max-height", "90px"]]],
      ["border-box, every field", "", [["div", `box-sizing: border-box; width: 100px; height: 40px; ${limits} ${edged}`]], [[0, "width", "100px"], [0, "height", "40px"], [0, "min-width", "50px"], [0, "max-width", "200px"], [0, "min-height", "10px"], [0, "max-height", "80px"]]],
      // Rule 2: an image or a drawing has its width and height as the layout gives them, once, and its minimum and maximum as any element.
      ["an image, content-box", "", [["img", `width: 100px; height: 40px; min-width: 50px; max-width: 200px; ${edged}`]], [[0, "width", "110px"], [0, "height", "50px"], [0, "min-width", "60px"], [0, "max-width", "210px"]]],
      ["a drawing with a padding", "", [["svg", "width: 16px; height: 16px; padding: 4px;"]], [[0, "width", "24px"], [0, "height", "24px"]]],
      // Rule 3: only a minimum of 0 is none. A width or a height of 0 is the whole box.
      ["a size of 0", "", [["div", "width: 0; height: 0; min-width: 0; padding: 4px 6px;"]], [[0, "width", "12px"], [0, "height", "8px"], [0, "min-width", "0px"]]],
      // Rule 4: sizes come from the layout, before any transform.
      ["an image that is scaled", "", [["img", "width: 100px; height: 40px; transform: scale(2);"]], [[0, "width", "100px"], [0, "height", "40px"]]],
      ["a drawing that is turned", "", [["svg", "width: 16px; height: 16px; transform: rotate(45deg);"]], [[0, "width", "16px"], [0, "height", "16px"]]],
      // Rule 5: along a flex box, the length an item states is its flex-basis where that is not auto.
      ["a basis along a row", flex, [["div", "flex-basis: 100px; width: 50px; height: 10px;"]], [[0, "width", "100px"]]],
      ["a basis along a column", down, [["div", "flex-basis: 40px; height: 10px;"]], [[0, "height", "40px"]]],
      ["a basis in percent", flex, [["div", "flex-basis: 40%; height: 10px;"]], [[0, "width", "can't: its flex-basis is 40%"]]],
      // Rule 6: a stated length reads as stated where the layout shows it after the element's own minimum and maximum.
      ["a minimum above the length", flex, [["div", "width: 100px; min-width: 150px; height: 10px;"]], [[0, "width", "100px"], [0, "min-width", "150px"]]],
      ["a maximum under the basis", flex, [["div", "flex: 0 0 100px; max-width: 80px; height: 10px;"]], [[0, "width", "100px"], [0, "max-width", "80px"]]],
      // Rule 7: where it does not, fill where the item fills alone, the rule of 0043 where several fill, else can't compare with the true reason.
      ["grows alone past its length", flex, [["div", "width: 50px; flex-grow: 1; height: 10px;"]], [[0, "width", "fill"]]],
      ["two grow from different lengths", flex, [["div", "width: 50px; flex-grow: 1; height: 10px;"], ["div", "width: 100px; flex-grow: 1; height: 10px;"]], [[0, "width", uneven], [1, "width", uneven]]],
      ["two grow from nothing", flex, [["div", "flex: 1; height: 10px;"], ["div", "flex: 1; height: 10px;"]], [[0, "width", "fill"], [1, "width", "fill"]]],
      ["shrinks", flex, [["div", "width: 600px; height: 10px;"]], [[0, "width", "can't: it states 600px and is laid out at 300px: it shrinks in its box, which a layer in Figma does not"]]],
      ["kept larger by what is in it", flex, [["div", "flex-basis: 20px; background: red;", "Unbreakable"]], [[0, "width", /^can't: it states 20px and is laid out at [\d.]+px: what is in it keeps it larger than that$/]]],
      // Rule 8: with no stated length, fill or hug by what the browser does for that element there.
      ["a block in a block", "", [["div", "height: 10px;"]], [[0, "width", "fill"], [0, "height", "10px"]]],
      ["an inline block", "", [["div", "display: inline-block; padding: 2px;", "Hi"]], [[0, "width", "hug"]]],
      ["a width of 100%", "", [["div", "width: 100%; height: 10px;"]], [[0, "width", "fill"]]],
      ["a width of 50%", "", [["div", "width: 50%; height: 10px;"]], [[0, "width", "150px"]]],
      ["a button that is a block", "", [["button", "display: block;", "Go"]], [[0, "width", "hug"]]],
      ["a button that is a flex box", "", [["button", "display: flex;", "Go"]], [[0, "width", "hug"]]],
      ["fit-content", "", [["div", "width: fit-content; padding: 2px;", "Hi"]], [[0, "width", "hug"]]],
      ["max-content", "", [["div", "width: max-content; padding: 2px;", "Hi"]], [[0, "width", "hug"]]],
      ["a button across a column", down, [["button", "", "Go"]], [[0, "width", "fill"]]],
      ["fit-content across a column", down, [["div", "width: fit-content; padding: 2px;", "Hi"]], [[0, "width", "hug"]]],
      ["a button in a grid", "display: grid;", [["button", "", "Go"]], [[0, "width", "fill"]]],
      ["fit-content in a grid", "display: grid;", [["div", "width: fit-content; padding: 2px;", "Hi"]], [[0, "width", "hug"]]],
      ["out of the flow, held on both sides", "position: relative; height: 40px;", [["div", "position: absolute; left: 0; right: 0; height: 10px;"]], [[0, "width", "fill"]]],
      ["out of the flow, held on one side", "position: relative; height: 40px;", [["div", "position: absolute; left: 0; height: 10px; padding: 2px;", "Hi"]], [[0, "width", "hug"]]],
      ["a button out of the flow, held on both sides", "position: relative; height: 40px;", [["button", "position: absolute; left: 0; right: 0;", "Go"]], [[0, "width", "fill"]]],
      // Rule 9: whether a part grows is judged whole box against whole box. The second stands at exactly what it states, so the first fills alone.
      // 5y2-1 and 5y2-2: a flex-basis is the stated length for an image as for any element, and for the other size of an aspect-ratio.
      ["an image with a basis", flex, [["img", `flex-basis: 100px; height: 40px; ${edged}`]], [[0, "width", "110px"]]],
      ["a basis with an aspect-ratio", `${flex} align-items: flex-start;`, [["div", "flex-basis: 100px; aspect-ratio: 2 / 1;"]], [[0, "width", "100px"], [0, "height", "50px"]]],
      ["beside a part that is told to grow and cannot", flex, [["div", "flex: 1; height: 10px;"], ["div", "flex-grow: 1; width: 100px; max-width: 100px; padding: 0 10px; height: 10px;"]], [[0, "width", "fill"], [1, "width", "120px"], [1, "max-width", "120px"]]],
    ];
    const css = rows.map(([, box, items], k) => `.w${k} { width: 300px; ${box} }\n${items.map(([, item], j) => `.i${k}_${j} { ${item} }`).join("\n")}`).join("\n");
    const tsx = rows.map(([, , items], k) => `      <div className={styles.w${k}}>${items.map(([tag, , words = ""], j) => (tag === "img" || tag === "svg" ? `<${tag} className={styles.i${k}_${j}} />` : `<${tag} className={styles.i${k}_${j}}>${words}</${tag}>`)).join("")}</div>`).join("\n");
    const dir = scratch({ "src/Sizes/Sizes.module.css": `.root { font: 14px/20px Arial; }\n${css}\n`, "src/Sizes/Sizes.tsx": `import styles from "./Sizes.module.css";\nexport function Sizes() {\n  return (\n    <div className={styles.root}>\n${tsx}\n    </div>\n  );\n}\n` });
    const sizes: CodeComponent = { file: "src/Sizes/Sizes.tsx", exportName: "Sizes", props: [], notCarried: [], inherited: 0 };
    const got = (await renderLooks({ root: dir, styles: [] }, [{ key: "sizes", file: sizes.file, exportName: "Sizes", cases: [{ values: {}, state: "default", props: {} }] }])).get("sizes")!;
    if (!("look" in got)) throw new Error(got.error);
    const anatomy = proposeAnatomy(got.look, sizes, new Map());
    const look = codeLook(got.look, anatomy, { props: [], states: [] }, sizes, new Map(), "disabled");
    const boxes = Object.values(anatomy.root.parts!);
    const read = (part: string, field: string) => look.facts.get(lookAddr({ values: {}, state: "default" }, part, field)) ?? `can't: ${look.cant.get(lookAddr({ values: {}, state: "default" }, part, field))}`;
    /** An item's whole width as the browser laid it out, for the check of fill and hug against the layout itself. */
    const laid = (k: number, j: number) => {
      const { styles } = got.look.mounts[0]!.root!.children[k]!.children[j]!;
      const px = (prop: string) => Number.parseFloat(styles[prop] ?? "0");
      return px("inline-size") + (styles["box-sizing"] === "border-box" ? 0 : px("padding-left") + px("padding-right") + px("border-left-width") + px("border-right-width"));
    };
    const seen = rows.map(([what, , items, wants], k) => [what, ...wants.map(([j, field]) => `${j} ${field}: ${read(Object.keys(boxes[k]!.parts!)[j]!, field)}`), ...(items.length === 1 ? [`laid ${laid(k, 0)}`] : [])]);
    const wanted = rows.map(([what, , items, wants], k) => [what, ...wants.map(([j, field, value]) => (typeof value === "string" ? `${j} ${field}: ${value}` : expect.stringMatching(new RegExp(`^${j} ${field}: ${value.source.slice(1)}`)))), ...(items.length === 1 ? [expect.any(String)] : [])]);
    expect(seen).toEqual(wanted);
    // A part alone in its box reads fill only where the browser laid it out as wide as the box, and hug only where it did not.
    for (const [k, [what, , items, wants]] of rows.entries()) for (const [, field, value] of items.length === 1 ? wants : []) if (field === "width" && (value === "fill" || value === "hug")) expect([what, value, laid(k, 0) === 300]).toEqual([what, value, value === "fill"]);
  });

  it("reads can't compare where two parts that fill one row come out uneven in the browser, and fill where they come out even", async () => {
    // Two items that grow from what is in them, a short text and a long one: each keeps its own size and they share what is left over.
    // With `flex: 1` they share the row from nothing, as Figma draws parts that fill.
    const pair = (name: string, grow: string) => ({
      [`src/${name}/${name}.module.css`]: `.root { display: flex; width: 400px; font: 14px/20px Arial; }\n.one, .two { ${grow} }\n`,
      [`src/${name}/${name}.tsx`]: `import styles from "./${name}.module.css";\nexport function ${name}({ tone = "a" }: { tone?: "a" | "b" }) {\n  return (\n    <div className={styles.root} data-tone={tone}>\n      <span className={styles.one}>Hi</span>\n      <span className={styles.two}>A much longer line of words</span>\n    </div>\n  );\n}\n`,
    });
    const dir = scratch({ ...pair("Uneven", "flex-grow: 1;"), ...pair("Even", "flex: 1;") });
    const made = await run(dir, "generate src/Uneven/Uneven.tsx src/Even/Even.tsx", simFigma().link);
    expect(made.text).toContain("width of span, width of span-2 (code: it fills its box unevenly with another part that fills it; in Figma such parts are even)");
    expect(made.text).toContain("Uneven: 0 differ, 175 match, 4 can't compare");
    const widths = (name: string) => Object.values(contract(dir, name).anatomy!.root.parts!).map((part) => part.styles?.width);
    expect([widths("uneven"), widths("even")]).toEqual([[undefined, undefined], ["fill", "fill"]]);
  });

  it("shows a text prop with the words the contract has for it, where they are someone's own (0099): a look code picks by the words is read with them", async () => {
    // Two letters are set larger than a longer text, as an avatar does with initials.
    const dir = scratch({
      "src/Initials/Initials.module.css": ".root { display: inline-flex; font: 12px/16px Arial; }\n.two { font-size: 20px; }\n",
      "src/Initials/Initials.tsx": 'import styles from "./Initials.module.css";\nexport function Initials({ fallback }: { fallback: string }) {\n  return <span className={[styles.root, fallback.length === 2 ? styles.two : ""].join(" ")}>{fallback}</span>;\n}\n',
    });
    await run(dir, "generate src/Initials/Initials.tsx", simFigma().link);
    const sized = () => JSON.stringify(contract(dir, "initials").anatomy).match(/"font-size":"(\d+px)"/)?.[1];
    expect([sized(), contract(dir, "initials").props[0]!.default]).toEqual(["12px", "Fallback"]);
    // The tool's own words stand for no text, and words with a space at their end are not what a page gives back: the sample text is shown.
    change(dir, "contracts/initials.contract.json", '"default": "Fallback"', '"default": "AB "');
    expect((await run(dir, "sync", simFigma().link)).text).not.toContain("font-size");
    // A person's two letters: code is shown with them, and its larger letters are a change in code.
    change(dir, "contracts/initials.contract.json", '"default": "AB "', '"default": "AB"');
    const dry = await run(dir, "sync", simFigma().link);
    expect(dry.text).toContain('font-size of fallback: the contract has "12px", code has "20px". Changed in code; sync writes "20px" to the contract.');
    await run(dir, "sync --apply", simFigma().link);
    expect([sized(), (await run(dir, "status", simFigma().link)).text]).toEqual(["20px", expect.stringContaining("all in agreement")]);
  });

  it("takes a layer a designer deleted in one variant as not displayed there (0078), and draws it again when a person says it is shown", async () => {
    // The Toast's layers are not in their own order: its line lies over the parts that come after it. With one layer gone, the order read
    // from Figma listed fewer parts than the box has, which the contract's own check refuses: the component was blocked.
    const dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    const go = (args: string) => run(dir, args, figma.link);
    await go("generate src/Toast/Toast.tsx");
    await go("sync --apply");
    expect(contract(dir, "toast").anatomy!.root.styles!["z-order"]).toBe("div actionLabel before button after-2");
    const layers = () => figma.sets.get(contract(dir, "toast").bindings.figma!.nodeId!)!.variants[0]!.layer!.children;
    layers().splice(layers().findIndex((child) => child.part === "actionLabel"), 1);
    const dry = await go("sync");
    expect([dry.text.includes("would not be valid"), dry.text.includes("blocked")]).toEqual([false, false]);
    // A layer that is gone is a part that is not displayed, as one a designer hid: the designer's change, which code gets by hand.
    const applied = await go("sync --apply");
    expect(applied.text).toContain("By hand: src/Toast/Toast.tsx: change display of actionLabel from shown to none (tone=neutral)");
    expect([applied.text.includes("blocked"), layers().some((child) => child.part === "actionLabel")]).toEqual([false, false]);
    // A person who does not want that says so in the contract, and sync draws the layer again.
    const mine = file(dir, "contracts/toast.contract.json");
    writeFileSync(path.join(dir, "contracts/toast.contract.json"), mine.replaceAll('"display": "none"', '"display": "shown"'));
    expect(file(dir, "contracts/toast.contract.json")).not.toBe(mine);
    expect((await go("sync --apply")).text).toContain("Figma: draw or change the look of 1 variant");
    expect([(await go("status")).text.includes("1 component: all in agreement"), layers().some((child) => child.part === "actionLabel")]).toEqual([true, true]);
  });

  it("fails dsc check when the styles in code no longer match the contract", async () => {
    const w = await drawn();
    expect((await run(w.dir, "check")).code).toBe(0);
    change(w.dir, CSS, "background-color: var(--color-action-primary-bg-hover);", "background-color: var(--color-action-primary-bg-active);");
    const check = await run(w.dir, "check");
    expect(check.code).toBe(1);
    expect(check.text).toContain('background-color of root (variant=primary, state=hover): the contract has "{color-action-primary-bg-hover}", code has "{color-action-primary-bg-active}".');
    // One line for the three sizes it holds in, full width or not, and six facts in the count. The width a box is shown at is no fact of code's (0050).
    expect(check.text).toContain(`Button: 6 differ, ${17 + 90 * (BOX_FIELDS.length - 1 + TEXT_FIELDS.length)} match, 2 can't compare`);
  });

  it("says so when there is no browser, and takes that for a side it could not read, never for a change", async () => {
    const w = await drawn();
    const why = "no Chrome, Chromium or Edge was found";
    const none: Render = async (_options, jobs) => new Map(jobs.map((job) => [job.key, { error: why }]));
    const before = file(w.dir, CONTRACT);
    const sent = w.figma.applied.length;
    const applied = await run(w.dir, "sync --apply", w.figma.link, { render: none });
    expect(applied.code).toBe(1);
    expect(applied.text).toContain(`How it looks in code was not read: ${why}.`);
    expect(applied.text).toContain("Nothing to write.");
    expect([file(w.dir, CONTRACT) === before, w.figma.applied.length - sent]).toEqual([true, 0]);
    // The check for CI needs the browser too. Without one it does not pass.
    expect((await run(w.dir, "check", undefined, { render: none })).code).toBe(1);
    // With the browser back, everything still agrees.
    expect((await w.go("status")).code).toBe(0);
  });

  it("writes plain values and says why when no variable collection is declared", async () => {
    const dir = scratch();
    withFigma(dir);
    change(dir, "dsc.config.json", '    "collection": "Tokens",\n', "");
    const figma = simFigma();
    await run(dir, "generate src/Badge/Badge.tsx", figma.link);
    const applied = await run(dir, "sync --apply", figma.link);
    expect(applied.code).toBe(1);
    expect(applied.text).toContain("Figma cannot follow yet: no variable collection is declared (figma.collection), so new tokens are written as plain values.");
    expect(applied.text).not.toContain("variable space");
    expect(figma.file.variables).toEqual([]);
    const badge = figma.sets.get(contract(dir, "badge").bindings.figma!.nodeId!)!;
    expect(badge.variants[0]!.layer).toMatchObject({ values: corners(999), bound: {} });
    // It is Figma that is behind, and it is said the same way on every run.
    const again = await run(dir, "sync --apply", figma.link);
    expect([again.code, again.text.includes("Conflict")]).toEqual([1, false]);
    // With the collection declared, the same run binds the values.
    change(dir, "dsc.config.json", '"page": "DS Contracts",', '"page": "DS Contracts",\n    "collection": "Tokens",');
    expect((await run(dir, "sync --apply", figma.link)).code).toBe(0);
    expect(figma.file.variables.map((one) => one.name)).toContain("radius-full");
  });

  it("binds a token to the variable the setup file names for it, and makes none beside it (0058)", async () => {
    const dir = scratch();
    withFigma(dir);
    change(dir, "dsc.config.json", '"page": "DS Contracts",', '"page": "DS Contracts",\n    "variables": { "Radius/*": "radius-*" },');
    const figma = simFigma();
    figma.file.variables.push({ id: "K:full", name: "Radius/full", type: "FLOAT" });
    await run(dir, "generate src/Badge/Badge.tsx", figma.link);
    const applied = await run(dir, "sync --apply", figma.link);
    const names = figma.file.variables.map((one) => one.name);
    expect([applied.code, names.includes("Radius/full"), names.includes("radius-full"), applied.text.includes("variable radius-full")]).toEqual([0, true, false, false]);
    const badge = figma.sets.get(contract(dir, "badge").bindings.figma!.nodeId!)!;
    expect(Object.values(badge.variants[0]!.layer!.bound)).toContain("K:full");
    // The next run reads the file again, and the kit's variable is the token there too.
    const again = await run(dir, "sync", figma.link);
    expect([again.code, again.text.includes("Conflict"), again.text.includes("Radius-full")]).toEqual([0, false, false]);
  });

  it("leaves a pointer state Figma dropped to a person in code, and never asks for --allow-delete for code", async () => {
    const w = await drawn();
    w.figma.designer(contract(w.dir, "button").bindings.figma!.nodeId!, [{ op: "removeOption", property: "State", option: "Hover" }]);
    const held = await w.go("sync --apply");
    expect(held.text).toContain("state hover: in the contract and code, not in Figma. Removed in Figma; sync removes it from the contract only with --allow-delete; in code it is taken out by hand.");
    expect(held.text).not.toContain(":hover styles");
    const by = "By hand: src/Button/Button.tsx: take out its :hover styles";
    expect((await w.go("sync --apply --allow-delete")).text).toContain(by);
    expect(contract(w.dir, "button").states).toEqual(["active", "focus-visible", "disabled"]);
    const later = await w.go("status");
    expect([later.code, later.text.includes("--allow-delete"), later.text.includes("settles these")]).toEqual([1, false, false]);
    expect(later.text).toContain("in code it is taken out by hand.");
    expect(later.text).toContain(by);
    // The person takes out the :hover rules, and the three agree.
    for (const kind of ["primary", "secondary", "ghost"]) change(w.dir, CSS, `.${kind}:hover {\n  background-color: var(--color-action-${kind}-bg-hover);\n}\n`, "");
    expect((await w.go("sync --apply")).code).toBe(0);
    expect((await w.go("status")).code).toBe(0);
  });

  it("says so when the component throws in some of the ways it is mounted", async () => {
    const dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Badge/Badge.tsx", figma.link);
    expect((await run(dir, "sync --apply", figma.link)).code).toBe(0);
    change(dir, "src/Badge/Badge.tsx", "  return <span", '  if (tone === "danger") throw new Error("boom");\n  return <span');
    for (const command of ["status", "check"]) {
      const out = await run(dir, command, figma.link);
      expect(out.text).toContain("How it looks in code was read only in part: 8 of its 40 mounts did not render (boom).");
      expect([out.code, out.text.includes("all in agreement")]).toEqual([1, false]);
    }
  });

  it("does not call it agreement while Figma still has variants to draw", async () => {
    const dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Badge/Badge.tsx", figma.link);
    // The plugin goes away after the set is made and before its look is drawn.
    let sent = 0;
    const gone = { ...figma.link, apply: async (...args: Parameters<typeof figma.link.apply>) => {
      if (++sent === 2) throw new Error("the plugin went away before it answered");
      return figma.link.apply(...args);
    } };
    expect((await run(dir, "sync --apply", gone)).code).toBe(1);
    const status = await run(dir, "status", figma.link);
    expect(status.text).toContain("Figma has 10 variants that are not drawn as the contract says yet. Sync draws them.");
    expect([status.code, status.text.includes("all in agreement")]).toEqual([1, false]);
    const applied = await run(dir, "sync --apply", figma.link);
    expect([applied.code, applied.text.split("\n").at(-1)]).toEqual([0, "1 component: all in agreement"]);
  });
});
