import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { DEFAULT_NAMES, contractOf, formatContract, tokenOf } from "@dsc/core";
import { loadConfig, main } from "../src/cli";
import { run as sync } from "../src/sync";
import type { Render } from "../src/sync";
import { KEY, change, contract, file, render, run, simFigma, withFigma } from "./run";
import { cleanup, fixture, scratch } from "./scratch";

afterAll(cleanup);
const BUTTON = "src/Button/Button.tsx";
const BADGE = "src/Badge/Badge.tsx";

describe("the six steps of the interface demo, with the look along, against a stand-in for Figma", () => {
  const dir = scratch();
  withFigma(dir);
  const figma = simFigma();
  const go = (args: string) => run(dir, args, figma.link);
  const node = () => contract(dir, "button").bindings.figma!.nodeId!;
  const set = () => figma.sets.get(node())!;

  it("1 and 2: generates four contracts and creates four component sets", async () => {
    expect((await go("generate")).code).toBe(0);
    const dry = await go("sync");
    expect(dry.text).toContain('Figma: connected to "Demo"');
    // Three variants, three sizes, and rest, hover, a press and disabled: the states the styles show.
    expect(dry.text).toContain('create the component set "Button": 90 variants, 2 more properties');
    expect(dry.text).toContain("Figma: then draw the look of the new variants");
    expect(dry.text).toContain("Figma: create variable color-action-primary-bg = #2563eb");
    expect([figma.sets.size, figma.file.variables.length]).toEqual([0, 0]);

    expect(dry.code).toBe(1);
    const before = await go("status");
    expect(before.code).toBe(1);
    expect(before.text).toContain("Figma has no component set for it yet. Sync creates one.");
    expect(before.text).toContain("4 components: 4 with differences");

    const applied = await go("sync --apply");
    expect(applied.code).toBe(0);
    expect(applied.text).not.toContain("Figma has no component set");
    // The run that draws a new set says to look at it, with what "0 differ" does not count (0087), right under the line for the set. No later run does.
    const written = applied.text.split("\n");
    expect(written.filter((line) => line.includes("Look at it beside the component")).length).toBe(4);
    expect(written[written.findIndex((line) => line.includes('create the component set "Button"')) + 1]).toMatch(/^    Look at it beside the component: \d+ values? could not be compared and \d+ things? (is|are) not carried \(both listed below\)\. "0 differ" does not count them\.$/);
    expect([...figma.sets.values()].map((s) => s.name).sort()).toEqual(["Alert", "Badge", "Button", "Toast"]);
    expect(contract(dir, "button").bindings.figma).toEqual({ fileKey: KEY, nodeId: node() });
    expect(set().properties.map((p) => [p.name, p.kind, p.default])).toEqual([
      ["Variant", "VARIANT", "Primary"],
      ["Size", "VARIANT", "Md"],
      ["Full width", "VARIANT", "False"],
      ["State", "VARIANT", "Default"],
      ["Aria label", "TEXT", ""],
      ["Children", "TEXT", "Children"],
    ]);
    expect(set().variants).toHaveLength(90);
    const status = await go("status");
    expect(status.code).toBe(0);
    expect(status.text).toContain("4 components: all in agreement");
    expect((await go("sync --apply")).text).not.toContain("Look at it");
  });

  it("2: the new sets are drawn as code looks, with the tokens bound to variables it made", async () => {
    const variable = (name: string) => figma.file.variables.find((v) => v.name === name)!;
    expect(variable("color-action-primary-bg-hover")).toMatchObject({ type: "COLOR", syntax: "var(--color-action-primary-bg-hover)" });
    expect(variable("space-4").type).toBe("FLOAT");
    expect(variable("font-family-body").type).toBe("STRING");
    const hover = set().variants.find((v) => v.values.Variant === "Primary" && v.values.Size === "Sm" && v.values.State === "Hover")!;
    expect(hover.pending).toBeUndefined();
    expect(hover.layer).toMatchObject({
      type: "frame",
      values: { direction: "row", gap: 8, paddingTop: 4, paddingLeft: 12, fill: { r: 29, g: 78, b: 216, a: 1 }, topLeftRadius: 8 },
      bound: { fill: variable("color-action-primary-bg-hover").id, paddingLeft: variable("space-3").id, topLeftRadius: variable("radius-md").id },
    });
    expect(hover.layer!.children).toHaveLength(1);
    expect(hover.layer!.children[0]).toMatchObject({
      name: "children", type: "text", textProperty: "Children",
      values: { color: { r: 255, g: 255, b: 255, a: 1 }, fontFamily: "Inter", fontWeight: 500, fontSize: 14, lineHeight: 16 },
      bound: { color: variable("color-action-primary-fg").id, lineHeight: variable("line-height-tight").id },
    });
    // Every token the four components use is a variable once, however many layers use it.
    expect(new Set(figma.file.variables.map((v) => v.name)).size).toBe(figma.file.variables.length);
    // The fixture has 56 tokens. One gets no variable: the shadow (no variable holds one).
    expect(figma.file.variables.length).toBe(55);
    // Saying it again sends nothing.
    const sent = figma.applied.length;
    const again = await go("sync --apply");
    expect([again.code, figma.applied.length - sent]).toEqual([0, 0]);
    expect(again.text).toContain("Nothing to write.");
  });

  it("3: a new option in code reaches the contract and Figma", async () => {
    change(dir, BUTTON, '"sm" | "md" | "lg"', '"sm" | "md" | "lg" | "xl"');
    const applied = await go("sync --apply");
    expect(applied.code).toBe(0);
    expect(applied.text).toContain('Figma: add option "Xl" to "Size" (a copy of "Lg")');
    expect(contract(dir, "button").props[1]!.type).toEqual({ enum: ["sm", "md", "lg", "xl"] });
    expect(set().properties[1]!.options).toEqual(["Sm", "Md", "Lg", "Xl"]);
    expect(set().variants).toHaveLength(120);
    // The styles have nothing for the new size, so it looks as a bare button does. That is what code shows, and it is carried as it is.
    expect(contract(dir, "button").when!.at(-1)).toMatchObject({ if: { size: "xl" }, set: { root: { "padding-left": "6px" } } });
    const xl = set().variants.find((v) => v.values.Variant === "Ghost" && v.values.Size === "Xl" && v.values.State === "Default")!;
    expect([xl.pending, xl.layer!.values.paddingLeft, xl.layer!.bound.paddingLeft]).toEqual([undefined, 6, undefined]);
    // Its full-width form fills like the others, at the width the rule for that form declares (0050): its mounts are given that width from the
    // contract's rules, though the contract did not have the option yet. So the new size takes no width back.
    const wide = set().variants.filter((v) => v.values.Size === "Xl").map((v) => `${v.values["Full width"]} ${v.layer!.values.width}`);
    expect([contract(dir, "button").when!.at(-1)!.set.root!["shown-width"], [...new Set(wide)].sort()]).toEqual([undefined, ["False hug", "True 320"]]);
    expect((await go("status")).code).toBe(0);
  });

  it("4: Figma changes reach the contract and code, and a rename changes only the Figma label", async () => {
    figma.designer(node(), [
      { op: "addOption", property: "Size", option: "Huge", cloneFrom: "Xl" },
      { op: "renameProperty", from: "Size", to: "Scale", kind: "VARIANT" },
      { op: "removeOption", property: "State", option: "Disabled" },
    ]);
    const first = await go("sync --apply");
    expect(first.code).toBe(1);
    const size = contract(dir, "button").props[1]!;
    expect(size.type).toEqual({ enum: ["sm", "md", "lg", "xl", "huge"] });
    expect(size.bindings).toEqual({ figma: { kind: "VARIANT", property: "Scale" }, code: { prop: "size" } });
    expect(file(dir, BUTTON)).toContain('size?: "sm" | "md" | "lg" | "xl" | "huge";');
    expect(first.text).toContain(`${BUTTON}: added "huge" to size`);
    expect(first.text).toContain("state disabled: in the contract and code, not in Figma. Removed in Figma;");
    // The state's labels went with it. One row says so, not three.
    expect(first.text).not.toContain("Figma label of the");
    expect(contract(dir, "button").states).toEqual(["hover", "active", "focus-visible", "disabled"]);
    // The designer's copies of "Xl" look as "Xl" does, and that is what the new size looks like in the contract.
    expect(contract(dir, "button").when!.filter((rule) => rule.if.size === "huge").every((rule) => rule.set.root!["padding-left"] === "6px")).toBe(true);

    const second = await go("sync --apply --allow-delete");
    expect(second.code).toBe(1);
    expect(contract(dir, "button").states).toEqual(["hover", "active", "focus-visible"]);
    expect(contract(dir, "button").when!.some((rule) => rule.if.state === "disabled")).toBe(false);
    expect(second.text).toMatch(/src\/Button\/Button\.tsx:8: remove prop disabled\. Not done for you: it breaks src\/Button\/Button\.tsx:19:/);
    expect(file(dir, BUTTON)).toContain("disabled?: boolean;");
    // What is still open after writing is not promised a second time.
    expect(second.text).toContain("state disabled: only in code. Removed in Figma.\n");
    expect((await go("status")).text).toContain("state disabled: only in code.");

    // The person makes the edit the change list asked for, and the three sides agree again.
    change(dir, BUTTON, "  disabled?: boolean;\n", "");
    change(dir, BUTTON, "  disabled = false,\n", "");
    change(dir, BUTTON, " disabled={disabled}", "");
    expect((await go("sync --apply")).code).toBe(0);
    expect((await go("check")).code).toBe(0);
    // The designer took one state away. The others stay.
    expect(set().properties.find((p) => p.name === "State")!.options).toEqual(["Default", "Hover", "Active", "Focus visible"]);
  });

  it("5: a hand edit of the contract reaches both sides", async () => {
    change(dir, "contracts/button.contract.json", '"default": "primary"', '"default": "secondary"');
    const applied = await go("sync --apply");
    expect(applied.code).toBe(0);
    expect(file(dir, BUTTON)).toContain('variant = "secondary",');
    expect(set().properties[0]!.default).toBe("Secondary");
    expect(applied.text).toContain(`${BUTTON}: set the default of variant to "secondary"`);
  });

  it("6: a code change Figma cannot express changes nothing", async () => {
    const before = file(dir, "contracts/button.contract.json");
    const sent = figma.applied.length;
    change(dir, BUTTON, "  onClick?: MouseEventHandler<HTMLButtonElement>;", "  onClick?: MouseEventHandler<HTMLButtonElement>;\n  onHover?: () => void;");
    change(dir, BUTTON, "  return (", "  for (const step of [1, 2, 3]) void step;\n  return (");
    const applied = await go("sync --apply");
    expect(applied.code).toBe(0);
    expect(applied.text).toContain("Nothing to write.");
    expect(applied.text).toContain("onHover: a function, which only code can express");
    expect(file(dir, "contracts/button.contract.json")).toBe(before);
    expect(figma.applied.length).toBe(sent);
  });
});

describe("dsc generate --from figma, against a stand-in for Figma", () => {
  /** Four sets in Figma and no contract: the sets are drawn from code first, and then the contracts and their last agreed copies are thrown away. */
  async function onlyInFigma() {
    const dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    const go = (args: string) => run(dir, args, figma.link);
    await go("generate");
    await go("sync --apply");
    const before = Object.fromEntries(["alert", "badge", "button", "toast"].map((name) => [name, contract(dir, name)]));
    rmSync(path.join(dir, "contracts"), { recursive: true });
    return { dir, figma, go, before, sent: figma.applied.length };
  }

  it("ends with code 1, not 2, when Figma could not be read for it: the command was right, the plugin was not there", async () => {
    const { dir, figma } = await onlyInFigma();
    const lines: string[] = [];
    const away = await main(["generate", "--from", "figma"], { cwd: dir, out: (line) => lines.push(line), connect: async () => Promise.reject(new Error("the plugin did not connect within 20 seconds")) });
    expect([away, lines]).toEqual([1, ["Figma was not read: the plugin did not connect within 20 seconds. Nothing is written."]]);
    // It connects, and then does not answer when asked for the page's sets.
    const mute = await run(dir, "generate --from figma", { ...figma.link, read: () => Promise.reject(new Error("the plugin did not answer within 120 seconds")) });
    expect([mute.code, mute.text, existsSync(path.join(dir, "contracts"))]).toEqual([1, "Figma was not read: the plugin did not answer within 120 seconds. Nothing is written.", false]);
  });

  it("writes no contract from a read that failed", async () => {
    // The sets are listed, and then the plugin goes away before it reads them. An empty contract bound to each set was written all the same,
    // so the next run found nothing to do.
    const { dir, figma, go } = await onlyInFigma();
    const flaky = { ...figma.link, read: ((targets, fonts, page) => (page === undefined ? Promise.reject(new Error("the plugin went away before it answered")) : figma.link.read(targets, fonts, page))) as typeof figma.link.read };
    const failed = await run(dir, "generate --from figma", flaky);
    expect([failed.code, existsSync(path.join(dir, "contracts")), failed.text.includes("wrote contracts/")]).toEqual([1, false, false]);
    expect(failed.text).toContain("Badge: Figma was not read (the plugin went away before it answered), so no contract is written from it.");
    // The next run reads the sets and writes their contracts.
    const made = await go("generate --from figma");
    expect([made.code, made.text.includes("wrote contracts/badge.contract.json"), Object.keys(contract(dir, "badge").anatomy!.root.parts!).length > 0]).toEqual([0, true, true]);
  });

  it("writes a contract for every set on the page that has none, from Figma alone, and leaves the first sync nothing to write", async () => {
    const { dir, figma, go, before, sent } = await onlyInFigma();
    const made = await go("generate --from figma");
    expect(made.text).toContain("wrote contracts/button.contract.json");
    // The set is only read: nothing was sent to Figma to change it.
    expect(figma.applied.length).toBe(sent);
    for (const name of ["alert", "badge", "button", "toast"]) {
      const [now, was] = [contract(dir, name), before[name]!];
      // The same properties, options, defaults and states, and the same set. No component in code is named.
      expect(now.props.map((prop) => [prop.name, prop.type, prop.default])).toEqual(was.props.filter((prop) => prop.bindings?.figma).map((prop) => [prop.name, prop.type, prop.default]));
      expect([now.states, now.bindings]).toEqual([was.states, { figma: was.bindings.figma }]);
    }
    // A set drawn from a contract reads back as that contract: the same parts under the same names, and the same look.
    const [button, was] = [contract(dir, "button"), before.button!];
    expect(Object.keys(button.anatomy!.root.parts!)).toEqual(Object.keys(was.anatomy!.root.parts!));
    // One rule comes back as something else: the full-width Button fills, and is drawn at the width it is shown at. From Figma alone that reads as
    // a width of its own: Figma has no word for a variant that fills (0050).
    expect([button.anatomy!.root.styles, button.when]).toEqual([was.anatomy!.root.styles, was.when!.map((rule) => (rule.if.fullWidth === undefined ? rule : { ...rule, set: { root: { width: "320px" } } }))]);
    expect(button.anatomy!.root.parts!.children).toMatchObject({ text: { prop: "children" } });
    // A part a true/false property shows says so, and a text with words of its own keeps them.
    const alert = contract(dir, "alert").anatomy!.root.parts!;
    expect([alert.button!.visible, alert.button!.parts!["button-text"]!.text, alert.div!.parts!.p!.text]).toEqual([{ prop: "dismissible" }, "×", "Press Esc to dismiss."]);
    // A drawing the tool drew gets no part: its markup is not read back. It is named, and the report counts what did not come across, for its set.
    expect(Object.keys(alert)).toEqual(["div", "button"]);
    expect(made.text).toContain('1 of the 9 layers of its default variant got no part: "svg" (it is a drawing the tool drew, and its markup is not read back)');
    // The last agreed copy came with each contract: the first sync has nothing to write and names no change.
    const first = await go("sync");
    expect([first.text.includes("Nothing to write."), /Changed|Added|Removed|Conflict|only in/.test(first.text), figma.applied.length]).toEqual([true, false, sent]);
    expect([made.code, first.code]).toEqual([0, 0]);
    // Copy in the plugin's window makes its contract with the same code. Given this project's id, it is the file written here, byte for byte.
    for (const name of ["alert", "badge", "button", "toast"]) {
      const set = figma.sets.get(contract(dir, name).bindings.figma!.nodeId!)!;
      const copied = contractOf(set, figma.file, DEFAULT_NAMES.naming, { id: `ui.${name}`, fileKey: KEY, disabledProp: "disabled" });
      expect([copied.errors, formatContract(copied.contract)]).toEqual([[], file(dir, `contracts/${name}.contract.json`)]);
    }
  });

  it("takes the sets that are named, leaves alone one that has a contract, and says so where it cannot tell which set is meant", async () => {
    const { dir, figma, go } = await onlyInFigma();
    const one = await go("generate --from figma Badge");
    expect([one.code, readdirSync(path.join(dir, "contracts")).filter((name) => name.endsWith(".json"))]).toEqual([0, ["badge.contract.json"]]);
    const again = await go("generate --from figma Badge Card");
    expect(again.text).toContain("Badge: already has a contract (contracts/badge.contract.json)");
    expect([again.code, again.text.includes('Figma has no component set named "Card" on the page "DS Contracts".')]).toEqual([1, true]);
    // Two sets with one name are not told apart. Both are said, each with where it lies and the contract that is bound to it, whether or not
    // a contract has that name, whichever of the two lies first on the page, and whether the name was asked for or not. It is a refusal: code 1.
    const twin = structuredClone(figma.sets.get(contract(dir, "badge").bindings.figma!.nodeId!)!);
    const badge = contract(dir, "badge").bindings.figma!.nodeId!;
    for (const [what, name, first, args] of [["no contract has the name", "Toast", false, "Toast"], ["a contract is bound to one of the two", "Badge", false, "Badge"], ["the other one lies first", "Badge", true, "Badge"], ["no name is asked for", "Badge", true, ""]] as const) {
      const own = [...figma.sets.values()].find((set) => set.name === name)!.nodeId;
      // The twin lies in a section, as sets do in real files; the plugin's one listing says where.
      const listed: typeof figma.link.read = async (...asked) => {
        const answer = await figma.link.read(...asked);
        const sets = [...(answer.sets ?? []), { nodeId: "twin", name, within: ["Forms"] }];
        return { ...answer, sets: first ? sets.reverse() : sets };
      };
      const two = await run(dir, `generate --from figma ${args}`, { ...figma.link, read: listed });
      const said = `Figma has 2 component sets named "${name}" on the page "DS Contracts": ${[`node ${own} on the page itself, ${own === badge ? "which contracts/badge.contract.json is bound to" : "with no contract"}`, 'node twin in "Forms", with no contract'][first ? "reverse" : "slice"]().join("; ")}. Give each a name of its own; nothing is written for them.`;
      expect([what, two.code, two.text.includes(said), existsSync(path.join(dir, `contracts/${name.toLowerCase()}.contract.json`))]).toEqual([what, 1, true, name === "Badge"]);
      // With no names every other set that has no contract yet gets one in the same run.
      if (!args) expect(["alert", "button", "toast"].map((other) => two.text.includes(`wrote contracts/${other}.contract.json`))).toEqual([true, true, true]);
      // 5y5-1: the closing line's numbers add up. Of the five sets, the Badge's own has its contract, its twin is refused, and three got theirs here.
      if (!args) expect(two.text).toContain("1 of 5 component sets already has a contract and is left alone.");
    }
    // A set whose name gives no file name, and a second one: each is refused by its name, with that reason. No hidden file is written.
    for (const [id, name] of [["odd", "\u30dc\u30bf\u30f3"], ["odder", "\u2026"]]) figma.sets.set(id, { ...twin, nodeId: id, name });
    const odd = await go("generate --from figma \u30dc\u30bf\u30f3 \u2026");
    expect([odd.code, odd.text.split("\n").slice(0, 2), existsSync(path.join(dir, "contracts/.contract.json"))]).toEqual([1, ["\u30dc\u30bf\u30f3", "\u2026"].map((name) => `Figma has a component set named "${name}", and that name gives no file name: it has no letter or digit a contract's file can be named with. Rename the set in Figma; nothing is written for it.`), false]);
    for (const id of ["odd", "odder"]) figma.sets.delete(id);
    // What is counted is sets: all four have a contract by now, and are left alone.
    expect((await go("generate --from figma")).text).toBe("4 of 4 component sets already have a contract and are left alone.\nNothing to generate.");
  });

  it("never writes a new contract over a file that is there, whatever the case of its name: from code, from Figma, and by the write itself", async () => {
    const { dir, go } = await onlyInFigma();
    // A contract a person named by hand, for something of their own. On a Mac and on Windows Button.contract.json and button.contract.json are one file.
    const own = `${JSON.stringify({ contract: 1, id: "mine.button", name: "My Button", bindings: {}, props: [], states: [] }, null, 2)}\n`;
    const hand = (name: string) => (mkdirSync(path.join(dir, "contracts/.base"), { recursive: true }), writeFileSync(path.join(dir, "contracts", name), own), writeFileSync(path.join(dir, "contracts/.base", name.replace(".contract", "")), "{}\n"));
    const kept = (name: string) => [file(dir, `contracts/${name}`), file(dir, `contracts/.base/${name.replace(".contract", "")}`), readdirSync(path.join(dir, "contracts")).filter((one) => one.toLowerCase().includes("button"))];
    const cased = "contracts/button.contract.json is not written: contracts/Button.contract.json is there for another component, and the two names differ only in case, which is one file on a Mac or on Windows. Nothing is written for this one";
    for (const [what, name, args, said] of [
      ["from code, a name that differs in case", "Button.contract.json", "generate src/Button/Button.tsx", `src/Button/Button.tsx: ${cased}`],
      ["from Figma, a name that differs in case", "Button.contract.json", "generate --from figma Button", `Button: ${cased}`],
      ["from code, the same name", "button.contract.json", "generate src/Button/Button.tsx", "src/Button/Button.tsx: contracts/button.contract.json is already there for another component. To give this one a name of its own: dsc generate src/Button/Button.tsx#Button=Name"],
      ["from Figma, the same name", "button.contract.json", "generate --from figma Button", "Button: contracts/button.contract.json is already there for another component"],
    ] as const) {
      hand(name);
      const made = await go(args);
      expect([what, made.code, made.text.split("\n")[0], kept(name)]).toEqual([what, 1, said, [own, "{}\n", [name]]]);
      rmSync(path.join(dir, "contracts"), { recursive: true });
    }
    // The write itself holds the rule too, for a file that came to be there after the names were looked at: the first write of a new
    // contract fails where a file is, and the file is left as it is.
    hand("button.contract.json");
    const fresh = { path: "contracts/button.contract.json", contract: { contract: 1 as const, id: "ui.button", name: "Button", bindings: { code: { file: BUTTON, export: "Button" } }, props: [], states: [] } };
    rmSync(path.join(dir, "contracts/.base/button.json"));
    const config = loadConfig(dir);
    const late = await sync(config, { targets: [fresh.path], apply: true, allowDelete: false, figma: "not read here", fresh: [fresh] }, async () => Promise.reject(new Error("unused")), render);
    const item = late.items.find((one) => one.path === fresh.path && one.name === "Button")!;
    expect([item.blocked, file(dir, "contracts/button.contract.json")]).toEqual(["contracts/button.contract.json is there already, and a new contract never writes over a file. It was left as it is. Move it away, or give it the contract by hand.", own]);
    // The last agreed copy that is there now is the hand-named contract's own.
    expect(file(dir, "contracts/.base/button.json")).toContain('"mine.button"');
  });
});

describe("a new component from a template, against a stand-in for Figma", () => {
  const bare = { template: "component.template", file: "src/{Name}/{Name}.tsx", box: "div", text: "span" };
  const create = { ...bare, styles: "src/{Name}/{Name}.module.css" };
  /** A template that imports no stylesheet: for a system that writes a new component's styles by hand. */
  const plain = "export type {{Name}}Props = {\n  {{props}}\n};\n\nexport function {{Name}}({\n  {{params}}\n}: {{Name}}Props) {\n  return (\n    {{markup}}\n  );\n}\n";
  /**
   * Sets are in Figma and have contracts made from them. Their components are gone from code, as if a designer had made the sets.
   * `kept`: the contracts are the ones the fixture's own code gave, which names no component any more; what is beside a component (a picture) stays.
   */
  async function designed(how: object = create, names = ["Badge"], template?: string, kept = false) {
    const dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    const go = (args: string) => run(dir, args, figma.link);
    await go(`generate ${names.map((name) => `src/${name}/${name}.tsx`).join(" ")}`);
    await go("sync --apply");
    if (!kept) rmSync(path.join(dir, "contracts"), { recursive: true });
    for (const name of names) for (const one of kept ? [`${name}.tsx`, `${name}.module.css`] : [""]) rmSync(path.join(dir, `src/${name}`, one), { recursive: true });
    for (const name of kept ? names : []) writeFileSync(path.join(dir, `contracts/${name.toLowerCase()}.contract.json`), JSON.stringify({ ...contract(dir, name.toLowerCase()), bindings: { figma: contract(dir, name.toLowerCase()).bindings.figma } }));
    const setup = JSON.parse(file(dir, "dsc.config.json"));
    writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, create: how } }));
    if (template !== undefined) writeFileSync(path.join(dir, "component.template"), template);
    if (!kept) await go("generate --from figma");
    return { dir, figma, go, made: path.join(dir, "src/Badge/Badge.tsx"), sheet: path.join(dir, "src/Badge/Badge.module.css") };
  }

  it("writes the component and its stylesheet with sync --apply, each proved by reading it back, and the contract then names the file", async () => {
    const { dir, go, made, sheet } = await designed();
    // Without --apply it says which file it would write, writes nothing, and ends with code 1: something waits. dsc status says the same.
    const waits = "Code has no component for it yet. dsc sync --apply writes src/Badge/Badge.tsx from component.template.";
    const [dry, before] = [await go("sync"), await go("status")];
    expect([dry.code, dry.text.includes(waits), before.code, before.text.includes(waits), existsSync(made), existsSync(sheet)]).toEqual([1, true, 1, true, false, false]);
    // The closing line of the dry run is true for the file too: it is among what would be written, and the run never ends with "Nothing to write."
    expect([dry.text.includes("write src/Badge/Badge.tsx: a new component, from component.template"), dry.text.split("\n").at(-1), dry.text.includes("Nothing to write.")]).toEqual([true, "Nothing was written. Run dsc sync --apply to write these changes.", false]);
    const applied = await go("sync --apply");
    expect(applied.text).toContain("wrote src/Badge/Badge.tsx: a new component, from component.template. Its boxes are <div> and its texts <span>, as the setup file says. Where another element fits (a button, a link), change the tag by hand.");
    // The template's own lines, the props with the contract's options and defaults, and an element for each part, each with its class and its mark.
    expect(file(dir, "src/Badge/Badge.tsx")).toBe([
      "// Badge: written by dsc from this system's template (component.template). It is yours from here on.",
      'import styles from "./Badge.module.css";',
      "",
      "export type BadgeProps = {",
      '  tone?: "neutral" | "info" | "success" | "warning" | "danger";',
      '  size?: "sm" | "md";',
      "  children?: string;",
      "};",
      "",
      "export function Badge({",
      '  tone = "neutral",',
      '  size = "md",',
      '  children = "Children",',
      "}: BadgeProps) {",
      "  return (",
      '    <div className={styles.root} data-scope="Badge" data-part="root" data-tone={tone} data-size={size}>',
      '      <div className={styles.before} data-scope="Badge" data-part="before"></div>',
      '      <span className={styles.children} data-scope="Badge" data-part="children">{children}</span>',
      "    </div>",
      "  );",
      "}",
      "",
    ].join("\n"));
    // The contract names the file, and finds each part by its mark: no tag is in it, so a person can change one.
    const badge = contract(dir, "badge");
    expect(badge.bindings.code).toEqual({ file: "src/Badge/Badge.tsx", export: "Badge" });
    expect(Object.values(badge.anatomy!.root.parts!).map((part) => part.bindings?.code?.selector)).toEqual(['[data-scope="Badge"][data-part="before"]', '[data-scope="Badge"][data-part="children"]']);
    // The stylesheet: the report counts what was written and what is left, and here nothing is left. All three sides agree.
    expect(applied.text).toContain("wrote src/Badge/Badge.module.css: 320 values of the look written from the contract, each read back from a render; 0 left By hand");
    expect([applied.code, applied.text.includes("By hand:"), (await go("status")).text.includes("1 component: all in agreement")]).toEqual([0, false, true]);
    const css = file(dir, "src/Badge/Badge.module.css");
    // Every box starts as the contract's resting box. A token is var(--name) with no fallback, one declaration on a line. What is at rest is left out.
    expect(css.split("\n").slice(0, 9)).toEqual([
      "/* Badge: written by dsc from its contract. Each value of the contract in it was read back from a render before it was kept. A box's first lines are what every box starts with, and were not compared. It is yours from here on. */",
      "",
      ".root {",
      "  box-sizing: border-box;",
      "  border: 0 solid transparent;",
      "  display: inline-flex;",
      "  flex-direction: row;",
      "  justify-content: flex-start;",
      "  align-items: center;",
    ]);
    expect(css).not.toMatch(/outline|opacity|min-width|var\([^)]*,/);
    // A rule's selector is the part's own path from the root, each class a child of the one before, with the rule's conditions on the root
    // inside :where(). So it reaches no other component, and of two rules the later one wins, as in the contract.
    expect(css).toContain('\n.root:where([data-size="sm"]) > .children {\n  font-size: var(--font-size-xs);\n  line-height: var(--line-height-tight);\n}\n');
    expect([...css.matchAll(/^(\S.*) \{$/gm)].every(([, selector]) => /^\.root(:where\([^ ]+\))?( > \.[\w-]+)*$/.test(selector!))).toBe(true);
    // A second sync writes no file again, and says nothing of one.
    const again = await go("sync --apply");
    expect([again.text.includes("a new component"), again.text.includes("Badge.module.css"), file(dir, "src/Badge/Badge.module.css")]).toEqual([false, false, css]);
    // The one writer: an option added in the contract reaches the file the tool made by its ordinary edit.
    change(dir, "contracts/badge.contract.json", '"enum": ["sm", "md"]', '"enum": ["sm", "md", "lg"]');
    const grown = await go("sync --apply");
    expect(grown.text).toContain("src/Badge/Badge.tsx: added \"lg\" to size");
    expect(file(dir, "src/Badge/Badge.tsx")).toContain('size?: "sm" | "md" | "lg";');
    // And the token swap can edit the stylesheet the tool wrote: a token changed in the contract is swapped in it, in the one place a render proves.
    change(dir, "contracts/badge.contract.json", '"gap": "{space-1}"', '"gap": "{space-2}"');
    const swapped = await go("sync --apply");
    expect(swapped.text).toMatch(/src\/Badge\/Badge\.module\.css: now uses --space-2 in place of --space-1 \(line \d+\)/);
    expect(file(dir, "src/Badge/Badge.module.css")).toContain("  gap: var(--space-2);");
    // A person changes a tag. The parts are still found, so nothing new is said.
    change(dir, "src/Badge/Badge.tsx", "<span className={styles.children}", "<strong className={styles.children}");
    change(dir, "src/Badge/Badge.tsx", "{children}</span>", "{children}</strong>");
    expect((await go("status")).text).not.toMatch(/nothing in code matches|has no part/);
  });

  it("writes the look of the Alert and the Toast made from Figma, but for a picture the contract names no file for, and changes no value that was right", async () => {
    const { dir, go } = await designed(create, ["Alert", "Toast"]);
    // A contract made from Figma has the picture's hash and no file. Before anything is written, and when it is, the report says what a person does.
    const lost = 'the background of root is left By hand: the contract has its picture\'s hash and names no file for it. A picture is written only from a file in this folder that the contract names, before the "#" of its hash: url(path/to/picture.png#...). Put the file there and name it in the contract before sync writes the component, or write the background into the stylesheet yourself afterwards.';
    expect((await go("sync")).text).toContain(lost);
    const applied = await go("sync --apply");
    expect(applied.text).toContain(lost);
    expect(applied.text).toContain("wrote src/Alert/Alert.module.css: 228 values of the look written from the contract, each read back from a render; 4 left By hand");
    expect(applied.text).toContain("wrote src/Toast/Toast.module.css: 273 values of the look written from the contract, each read back from a render; 0 left By hand");
    // Half a background would be a near miss: the gradient over the picture stays one line with it.
    expect([applied.text.includes("module.css changed"), applied.text.match(/^ +By hand: /gm)?.length, applied.text.includes("By hand: src/Alert/Alert.tsx: change background-image of root from none to linear-gradient(")]).toEqual([false, 1, true]);
    expect(applied.text).toContain("Alert: 4 differ, 1194 match, 0 can't compare");
    expect(applied.text).toContain("Toast: 0 differ, 1196 match, 0 can't compare");
    // Along the row above a part fills where it grows, across the column above where it stretches. A part that hugs says nothing.
    const alert = file(dir, "src/Alert/Alert.module.css");
    expect(alert).toMatch(/\n\.root > \.div \{\n(  .*\n)*  flex: 1;\n\}/);
    expect(alert).toMatch(/\n\.root > \.div > \.title \{\n(  .*\n)*  align-self: stretch;\n\}/);
    expect(alert).not.toMatch(/width: auto|flex: 0|align-self: auto|100%|background-image/);
    // The Toast: a part held to the middle of the box it stands in, a text cut off, a gradient and two shadows. The order of its layers follows
    // from where its parts stand, so no z-index is written.
    const toast = file(dir, "src/Toast/Toast.module.css");
    expect(toast).toContain("\n.root {\n  box-sizing: border-box;\n  border: 0 solid transparent;\n  position: relative;\n");
    expect(toast).toMatch(/\n\.root > \.button \{\n(  .*\n)*  position: absolute;\n  top: 50%;\n  translate: 0 -50%;\n  right: var\(--space-3\);\n/);
    expect(toast).toContain("  display: -webkit-box;\n  -webkit-box-orient: vertical;\n  -webkit-line-clamp: 2;\n  overflow: hidden;\n");
    expect(toast).toContain("  background-image: radial-gradient(transparent 0%, rgb(15 23 42 / 6%) 100%);\n");
    expect(toast).toContain("  box-shadow: 0px 4px 12px 0px rgb(15 23 42 / 16%), 0px 0px 0px 1px rgb(15 23 42 / 4%);\n");
    expect(toast).not.toMatch(/z-index|flex: 1;\n  height: 2px/);
  });

  it("writes the tokens a set uses and code does not have into the stylesheet the setup names, once, with what the variables are worth (0077)", async () => {
    const { dir, go } = await designed({ ...create, tokens: "src/made.css" });
    // A folder that starts from Figma: the fonts are there, and no token is.
    const sheet = file(dir, "src/tokens.css");
    writeFileSync(path.join(dir, "src/tokens.css"), sheet.slice(0, sheet.indexOf(":root {")));
    const dry = await go("sync");
    expect(dry.text).toMatch(/write src\/made\.css: \d+ tokens? code does not have, with what the variables in Figma are worth/);
    expect(existsSync(path.join(dir, "src/made.css"))).toBe(false);
    const applied = await go("sync --apply");
    expect(applied.text).toMatch(/wrote src\/made\.css: \d+ tokens? code did not have, with what the variables in Figma are worth \(color-[\w-]+, /);
    expect(applied.text).toMatch(/wrote src\/Badge\/Badge\.module\.css: \d+ values of the look written from the contract, each read back from a render; 0 left By hand/);
    expect(applied.text).toContain("Badge: 0 differ");
    // Each token as the fixture's own stylesheet has it: the same name, the same worth.
    const made = file(dir, "src/made.css");
    expect(made).toMatch(/^\/\* .*\*\/\n:root \{\n(  --[\w-]+: [^;\n]+;\n)+\}\n$/);
    for (const line of made.split("\n").filter((one) => one.startsWith("  --color-"))) expect(sheet.replace(/\s+/g, " ")).toContain(line.trim());
    expect(file(dir, "src/Badge/Badge.module.css")).toContain("var(--");
    // A second run finds every token in code, and writes none again.
    const again = await go("sync --apply");
    expect([again.code, again.text.includes("made.css"), file(dir, "src/made.css")]).toEqual([0, false, made]);
    // A stylesheet for tokens is a plain stylesheet in this folder.
    const setup = JSON.parse(file(dir, "dsc.config.json"));
    writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, create: { ...setup.code.create, tokens: "../made.module.css" } } }));
    const refused = await go("status");
    expect(refused.code).toBe(2);
    expect(refused.text).toContain("code.create.tokens: must be a path inside the folder of dsc.config.json");
    expect(refused.text).toContain("code.create.tokens: must end in .css and not in .module.css: tokens are for every component");
  });

  it("gives a part to a layer some variants do not have, does not display it there in the new component, and makes no layer (0078)", async () => {
    const dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    const go = (args: string) => run(dir, args, figma.link);
    await go("generate src/Badge/Badge.tsx");
    await go("sync --apply");
    // A designer deletes the Badge's dot in the small variants and its text in the others, the default among them: the layers are not
    // hidden there, they are gone.
    const set = [...figma.sets.values()][0]!;
    const small = set.variants.filter((variant) => variant.values.Size === "Sm");
    for (const variant of set.variants) variant.layer!.children = variant.layer!.children.filter((_, n) => (n === 0) !== small.includes(variant));
    rmSync(path.join(dir, "contracts"), { recursive: true });
    rmSync(path.join(dir, "src/Badge"), { recursive: true });
    const setup = JSON.parse(file(dir, "dsc.config.json"));
    writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, create } }));
    const read = await go("generate --from figma");
    expect([read.text.includes("got no part"), Object.keys(contract(dir, "badge").anatomy!.root.parts ?? {}).length]).toEqual([false, 2]);
    const before = JSON.stringify(figma.sets.get(set.nodeId));
    const applied = await go("sync --apply");
    const parts = Object.keys(contract(dir, "badge").anatomy!.root.parts!).sort();
    expect(applied.text).toContain(`2 parts have no layer in the variants where they are not displayed (${parts.join(", ")}): none is made there`);
    expect(applied.text).toContain("Badge: 0 differ");
    // The set is as the designer left it, and the component does not display the text where the set has none.
    expect([JSON.stringify(figma.sets.get(set.nodeId)) === before, set.variants.every((variant) => variant.layer!.children.length === 1)]).toEqual([true, true]);
    expect(file(dir, "src/Badge/Badge.module.css")).toMatch(/\[data-size="sm"\][^{]*\{\n(  .*\n)*  display: none;\n/);
    expect((await go("status")).code).toBe(0);
    // A person says the text is displayed there after all: now it is a difference, and sync draws the layer.
    const mine = contract(dir, "badge");
    const text = JSON.stringify(mine).replaceAll('"display":"none"', '"display":"shown"');
    expect(text).not.toBe(JSON.stringify(mine));
    writeFileSync(path.join(dir, "contracts/badge.contract.json"), text);
    const drawn = await go("sync --apply");
    expect([drawn.text.includes("no layer in the variants"), figma.sets.get(set.nodeId)!.variants.every((variant) => variant.layer!.children.length === 2)]).toEqual([false, true]);
    // Code still hides them: that is changed by hand, as any style of a component that is there.
    expect((await go("status")).text).toContain("By hand: src/Badge/Badge.tsx: change display of children from none to shown (size=md)");
  });

  it("keeps a path a person writes into the contract for a picture code does not show, and names the file in code's line", async () => {
    // The Alert was written from a contract made from Figma, so its background was left By hand. Now the person does what the report said:
    // the file goes into the folder and its path into the contract. The stylesheet is theirs by now, so the tool does not write it.
    const { dir, go } = await designed(create, ["Alert"]);
    await go("sync --apply");
    mkdirSync(path.join(dir, "src/pictures"));
    cpSync(path.join(fixture, "src/Alert/pattern.png"), path.join(dir, "src/pictures/pattern.png"));
    change(dir, "contracts/alert.contract.json", "url(#", "url(src/pictures/pattern.png#");
    const named = "url(src/pictures/pattern.png#afd37676bdf9163b8c6d5bc1e885489603941e37) repeat";
    for (const run of [await go("sync --apply"), await go("sync --apply"), await go("status")]) {
      // The path stays while the hash it stands with is the contract's, run after run, and code's line names the file.
      expect(run.text).toContain(`By hand: src/Alert/Alert.tsx: change background-image of root from none to linear-gradient(to bottom right, #ffffff/60% 0%, transparent 100%), ${named} (every combination)`);
      expect(contract(dir, "alert").anatomy!.root.styles!["background-image"]).toBe(`linear-gradient(to bottom right, #ffffff/60% 0%, transparent 100%), ${named}`);
    }
    // The person writes the background into the stylesheet. The sides agree, and the path is the one code has.
    writeFileSync(path.join(dir, "src/Alert/Alert.module.css"), `${file(dir, "src/Alert/Alert.module.css")}\n.root {\n  background-image: linear-gradient(to bottom right, rgb(255 255 255 / 60%), transparent), url("../pictures/pattern.png");\n}\n`);
    const done = await go("sync --apply");
    expect([done.code, done.text.includes("Alert: 0 differ, 1198 match, 0 can't compare"), contract(dir, "alert").anatomy!.root.styles!["background-image"].endsWith(named)]).toEqual([0, true, true]);
  });

  it("writes the picture a new component shows beside it, from Figma (0206)", async () => {
    const { dir, figma } = await designed(create, ["Alert"]);
    const bytes = readFileSync(path.join(fixture, "src/Alert/pattern.png"));
    const asked: string[][] = [];
    const link = (given: Buffer) => ({ ...figma.link, images: async (hashes: string[]) => (asked.push(hashes), Object.fromEntries(hashes.map((hash) => [hash, given.toString("base64")]))) });
    // Bytes that are not the ones the set shows are not written, and the line for a person stays.
    const other = await run(dir, "sync", link(Buffer.concat([bytes, Buffer.from("more")])));
    expect([other.text.includes("is left By hand: the contract has its picture's hash"), other.text.includes("Alert.png")]).toEqual([true, false]);
    const dry = await run(dir, "sync", link(bytes));
    expect([dry.text.includes("write src/Alert/Alert.png: a picture it shows, from Figma"), dry.text.includes("left By hand"), existsSync(path.join(dir, "src/Alert"))]).toEqual([true, false, false]);
    const applied = await run(dir, "sync --apply", link(bytes));
    expect(applied.text).toContain("wrote src/Alert/Alert.png: a picture it shows, from Figma");
    expect([/^ +By hand: /m.test(applied.text), applied.text.includes("Alert: 0 differ"), readFileSync(path.join(dir, "src/Alert/Alert.png")).equals(bytes)]).toEqual([false, true, true]);
    expect(asked).toEqual(Array(3).fill(["afd37676bdf9163b8c6d5bc1e885489603941e37"]));
    expect(contract(dir, "alert").anatomy!.root.styles!["background-image"]).toContain("url(src/Alert/Alert.png#afd37676bdf9163b8c6d5bc1e885489603941e37) repeat");
    expect(file(dir, "src/Alert/Alert.module.css")).toContain('url("./Alert.png")');
    const status = await run(dir, "status", figma.link);
    expect([status.code, status.text.includes("1 component: all in agreement")]).toEqual([0, true]);
  });

  it("writes the stylesheet of a new component whose contract has a reach: a part a true/false prop shows, which no side holds at the edge of the reach, does not end the proof", async () => {
    // Seen on a kit's Button on 2026-12-12: one part shown by a true/false prop, a reach of 2, and no stylesheet at all.
    const { dir, go } = await designed(create, ["Alert"], undefined, true);
    writeFileSync(path.join(dir, "contracts/alert.contract.json"), JSON.stringify({ ...contract(dir, "alert"), reach: 1 }));
    const applied = await go("sync --apply");
    expect(applied.text).not.toContain("could not be rendered");
    expect(applied.text).toMatch(/wrote src\/Alert\/Alert\.module\.css: \d+ values of the look written from the contract, each read back from a render; 0 left By hand/);
  });
  it("makes each of the four fixture components from its contract alone, with nothing left By hand and nothing unread, a drawing too (0082)", async () => {
    // The contracts are the ones the fixture's own code gave. The Alert's names its picture's file, which is still there.
    const { dir, go } = await designed(create, ["Badge", "Button", "Alert", "Toast"], undefined, true);
    const drawing = contract(dir, "alert").anatomy!.root.parts!.svg!.svg!;
    const applied = await go("sync --apply");
    for (const [name, wrote] of [["Badge", 320], ["Button", 2355], ["Alert", 248], ["Toast", 273]]) expect(applied.text).toContain(`wrote src/${name}/${name}.module.css: ${wrote} values of the look written from the contract, each read back from a render; 0 left By hand`);
    expect([/^ +By hand: /m.test(applied.text), applied.text.includes("module.css changed"), applied.text.includes("Still differs")]).toEqual([false, false, false]);
    // The Alert's icon is a drawing. It is written as its markup, with its mark and JSX's names for its attributes, and it keeps its size in a row.
    expect(file(dir, "src/Alert/Alert.tsx")).toContain('      <svg className={styles.svg} data-scope="Alert" data-part="svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5px" strokeLinecap="round"/>');
    expect(file(dir, "src/Alert/Alert.module.css")).toContain("\n.root > .svg {\n  color: var(--color-info-fg);\n  width: var(--space-4);\n  flex-shrink: 0;\n  height: var(--space-4);\n}\n");
    // The contract holds the drawing as code shows it, which for one that came from code is as it was.
    expect([contract(dir, "alert").anatomy!.root.parts!.svg!.svg, applied.text.includes("its drawing in code is not the one in the contract")]).toEqual([drawing, false]);
    const status = await go("status");
    expect([status.code, status.text.includes("4 components: all in agreement")]).toEqual([0, true]);
    for (const line of ["Alert: 0 differ, 1242 match, 0 can't compare", "Badge: 0 differ, 1186 match, 0 can't compare", "Button: 0 differ, 6163 match, 0 can't compare", "Toast: 0 differ, 1196 match, 0 can't compare"]) expect(status.text).toContain(line);
    // A picture is the way to its file from the stylesheet. A gradient is the contract's text with CSS's colors. A rule says the whole size.
    expect(file(dir, "src/Alert/Alert.module.css")).toContain('  background-image: linear-gradient(to bottom right, rgb(255 255 255 / 60%) 0%, transparent 100%), url("./pattern.png");\n');
    const button = file(dir, "src/Button/Button.module.css");
    expect(button).toContain("  background-image: linear-gradient(160deg, rgb(255 255 255 / 16%) 0%, transparent 100%);\n");
    expect(button).toContain('\n.root:where([data-full-width="true"]) {\n  width: auto;\n  display: flex;\n}\n');
    expect(file(dir, "src/Toast/Toast.module.css")).not.toContain("z-index");
  });

  it("writes a z-index only where the order of layers is not the contract's without it", async () => {
    // The Toast's line under its edge is out of the flow and comes first among its parts. Left alone it lies over the parts in the flow,
    // which is what the fixture's contract has. Here the contract says it lies under them.
    const { dir, go } = await designed(create, ["Toast"], undefined, true);
    const toast = contract(dir, "toast");
    expect(toast.anatomy!.root.styles!["z-order"]).toBe("div actionLabel before button after-2");
    delete toast.anatomy!.root.styles!["z-order"];
    writeFileSync(path.join(dir, "contracts/toast.contract.json"), JSON.stringify(toast));
    const applied = await go("sync --apply");
    expect(applied.text).toContain("wrote src/Toast/Toast.module.css: 270 values of the look written from the contract, each read back from a render; 0 left By hand");
    expect([/^ +By hand: /m.test(applied.text), applied.text.includes("module.css changed")]).toEqual([false, false]);
    expect([...file(dir, "src/Toast/Toast.module.css").matchAll(/^(\.root > \.\w+) \{\n(?:  .*\n)*?  z-index: (\d);/gm)].map((hit) => `${hit[1]} ${hit[2]}`)).toEqual([".root > .before 1", ".root > .div 2", ".root > .actionLabel 3", ".root > .button 4"]);
    expect((await go("status")).text).toContain("Toast: 0 differ, 1196 match, 0 can't compare");
  });

  it("writes every declaration a render proves, and names apart the values the stylesheet itself changed, which stay By hand and travel nowhere", async () => {
    // A part that fills, under a rule of the project's own that lets nothing grow in a row. As a bare block it filled its box; in the flex box
    // the contract asks for it hugs. The stylesheet changed that value. Under a box that is a row or a column by two props together the size is said (0212).
    const { dir, go } = await designed(create, ["Alert"]);
    const alert = contract(dir, "alert");
    writeFileSync(path.join(dir, "src/tokens.css"), `${file(dir, "src/tokens.css")}\n[data-part="div"] { flex-grow: 0 !important; }\n`);
    writeFileSync(path.join(dir, "contracts/alert.contract.json"), JSON.stringify({ ...alert, props: [...alert.props, { name: "room", type: { enum: ["wide", "tight"] }, default: "wide" }], when: [...(alert.when ?? []), { if: { tone: "danger", room: "tight" }, set: { root: { "flex-direction": "column" } } }]}));
    const applied = await go("sync --apply");
    expect(applied.text).toContain("wrote src/Alert/Alert.module.css: 455 values of the look written from the contract, each read back from a render; 15 left By hand, 7 of them changed by the stylesheet itself");
    expect(applied.text).toContain("src/Alert/Alert.module.css changed width of div: without the stylesheet it read fill, as the contract says, and with it it reads hug (7 of 8 combinations). It is left By hand, like the rest.");
    expect(applied.text.match(/Alert\.module\.css changed /g)).toHaveLength(1);
    expect([applied.code, applied.text.includes("Conflict"), applied.text.match(/^ +By hand: /gm)?.length, applied.text.includes("By hand: src/Alert/Alert.tsx: change width of div from hug to fill (7 of 8 combinations)")]).toEqual([1, false, 2, true]);
    expect(file(dir, "src/Alert/Alert.module.css")).not.toMatch(/\n\.root > \.div \{\n(  .*\n)*  flex: 1;\n\}/);
    // What the stylesheet changed is not a change a person made in code: it travels neither to the contract nor to Figma.
    // A second sync writes nothing, says nothing of the stylesheet again, and the contract still says the part fills.
    const kept = [file(dir, "contracts/alert.contract.json"), file(dir, "contracts/.base/alert.json"), file(dir, "src/Alert/Alert.module.css")];
    const again = await go("sync --apply");
    expect([again.text.includes("Nothing to write."), again.text.includes("Written"), again.text.includes("Alert.module.css")]).toEqual([true, false, false]);
    expect([file(dir, "contracts/alert.contract.json"), file(dir, "contracts/.base/alert.json"), file(dir, "src/Alert/Alert.module.css")]).toEqual(kept);
    expect(again.text).toContain('width of div (7 of 8 combinations): the contract has "fill", code has "hug", Figma has "fill". Changed in the contract; in code it is changed by hand.');
    expect(again.text).toContain("Alert: 15 differ, 2359 match, 0 can't compare");
  });

  it("uses a stylesheet's path as it is written with ./ in front, so that every trial is rendered", async () => {
    // The setup file's path finds the trial's stylesheet. With "./" in front it was never found, so every trial rendered the empty file, and
    // what was kept had not been rendered.
    const dotted = await designed({ ...create, styles: "./src/{Name}/{Name}.module.css", file: "./src/{Name}/{Name}.tsx" });
    const applied = await dotted.go("sync --apply");
    expect(applied.text).toContain("wrote src/Badge/Badge.module.css: 320 values of the look written from the contract, each read back from a render; 0 left By hand");
    expect(contract(dotted.dir, "badge").bindings.code).toEqual({ file: "src/Badge/Badge.tsx", export: "Badge" });
    // A path that cannot be used stops the command before anything is written.
    const setup = JSON.parse(file(dotted.dir, "dsc.config.json"));
    writeFileSync(path.join(dotted.dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, create: { ...create, styles: "src\\{Name}\\{Name}.module.css" } } }));
    const slashed = await dotted.go("sync --apply");
    expect([slashed.code, slashed.text]).toEqual([2, 'dsc.config.json:\n  code.create.styles: must be written with "/" between its folders']);
  });

  it("keeps no declaration that no render showed: a rule that a later rule of the contract speaks over everywhere", async () => {
    // Three rules for one value: the third has the conditions of the first, and the second stands between them. The first gives its value
    // nowhere, so no render shows it and it is not kept. The third is written after the second, where the contract has it.
    const { dir, go } = await designed();
    const badge = contract(dir, "badge");
    const gap = (value: string, when: Record<string, string>) => ({ if: when, set: { root: { gap: value } } });
    writeFileSync(path.join(dir, "contracts/badge.contract.json"), JSON.stringify({ ...badge, when: [...(badge.when ?? []), gap("{space-2}", { tone: "info" }), gap("{space-3}", { size: "sm" }), gap("{space-4}", { tone: "info" })] }));
    const applied = await go("sync --apply");
    expect(applied.text).toMatch(/wrote src\/Badge\/Badge\.module\.css: \d+ values of the look written from the contract, each read back from a render; 0 left By hand/);
    const css = file(dir, "src/Badge/Badge.module.css");
    expect([css.includes("gap: var(--space-2);"), css.indexOf("gap: var(--space-3);") < css.indexOf("gap: var(--space-4);")]).toEqual([false, true]);
  });

  it("says so when a trial of a new stylesheet could not be rendered, and writes no declaration from it", async () => {
    // The browser goes away once the stylesheet has declarations to try. That was reported as "0 values written", with no word of a failure.
    const { dir, figma } = await designed();
    const gone: Render = async (options, jobs) => (Object.values(options.sheets ?? {}).some((sheets) => Object.values(sheets).some((text) => text.includes("{"))) ? new Map(jobs.map((job) => [job.key, { error: "the browser went away" }])) : render(options, jobs));
    const applied = await run(dir, "sync --apply", figma.link, { render: gone });
    expect(applied.text).toContain("src/Badge/Badge.module.css: a trial of it could not be rendered (the browser went away), so no declaration was written. The component's whole look is left By hand.");
    expect([applied.code, applied.text.includes("values of the look written"), /^ +By hand: /m.test(applied.text)]).toEqual([1, false, true]);
    expect(file(dir, "src/Badge/Badge.module.css")).not.toContain("{");
  });

  it("writes an option into a rule as itself, whatever is in it: no option ends its string", async () => {
    const dir = scratch();
    withFigma(dir);
    const go = (args: string) => run(dir, args, simFigma().link);
    const setup = JSON.parse(file(dir, "dsc.config.json"));
    writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, create } }));
    const honest = '12" screen';
    const hostile = 'x"]){} :root{background-image:url(https://attacker.example/p)} .root:where([data-size^="x';
    mkdirSync(path.join(dir, "contracts"));
    writeFileSync(path.join(dir, "contracts/chip.contract.json"), JSON.stringify({
      contract: 1, id: "ui.chip", name: "Chip", bindings: {}, states: [],
      props: [{ name: "size", type: { enum: ["sm", honest, hostile] }, default: "sm" }],
      anatomy: { root: { styles: { "flex-direction": "row", "padding-left": "4px", "background-color": "#ff0000" } } },
      when: [{ if: { size: honest }, set: { root: { "padding-left": "8px" } } }, { if: { size: hostile }, set: { root: { "padding-left": "12px" } } }],
    }));
    const applied = await go("sync --apply");
    // Each rule is read back from a render: the honest option's rule holds for that option, and the other's for it alone.
    expect(applied.text).toMatch(/wrote src\/Chip\/Chip\.module\.css: \d+ values of the look written from the contract, each read back from a render; 0 left By hand/);
    const css = file(dir, "src/Chip/Chip.module.css");
    expect(css).toContain('\n.root:where([data-size="12\\" screen"]) {\n  padding-left: 8px;\n}\n');
    expect(css).toContain(`\n.root:where([data-size="${hostile.replaceAll('"', '\\"')}"]) {\n  padding-left: 12px;\n}\n`);
    expect(file(dir, "src/Chip/Chip.tsx")).toContain(`size?: "sm" | ${JSON.stringify(honest)} | ${JSON.stringify(hostile)};`);
  });

  it("writes the component alone where the setup file names no stylesheet: its look is then a person's, line by line, and nothing is a conflict", async () => {
    const { dir, go, sheet } = await designed(bare, ["Badge"], plain);
    const applied = await go("sync --apply");
    expect(file(dir, "src/Badge/Badge.tsx")).toContain('    <div data-scope="Badge" data-part="root" data-tone={tone} data-size={size}>\n      <div data-scope="Badge" data-part="before"></div>');
    expect([existsSync(sheet), applied.text.includes("module.css")]).toEqual([false, false]);
    const status = await go("status");
    expect([status.code, status.text.includes("Conflict"), /only in|Added|Removed/.test(status.text)]).toEqual([1, false, false]);
    expect(status.text).toContain("By hand: src/Badge/Badge.tsx: change gap of root from 0px to {space-1} (every combination)");
    expect(status.text).toContain('gap of root: the contract has "{space-1}", code has "0px", Figma has "{space-1}". Changed in the contract; in code it is changed by hand.');
  });

  it("never writes over a file, and stops where the name or the template gives no component", async () => {
    // A file is there already, and the contract does not name it. That component is not written, and the words say what a person does.
    // The run goes on: the Toast, which has no component either, gets its file in the same run. It ends with code 1.
    const there = await designed(bare, ["Badge", "Toast"], plain);
    mkdirSync(path.dirname(there.made));
    writeFileSync(there.made, "// A person's file.\n");
    const kept = await there.go("sync --apply");
    expect(kept.text).toContain('src/Badge/Badge.tsx is there already, and the contract does not name it. Nothing is written over it. If that file is this component, name it in the contract, under "bindings": "code": { "file": "src/Badge/Badge.tsx", "export": "Badge" }. If it is something else, move it. If a run of dsc that was cut short left it, delete it.');
    expect([kept.code, file(there.dir, "src/Badge/Badge.tsx"), contract(there.dir, "badge").bindings.code]).toEqual([1, "// A person's file.\n", undefined]);
    expect([kept.text.includes("wrote src/Toast/Toast.tsx: a new component"), contract(there.dir, "toast").bindings.code]).toEqual([true, { file: "src/Toast/Toast.tsx", export: "Toast" }]);
    // The stylesheet's place is taken: the component's file, made a moment before, goes again with it, and the person's file stays.
    const taken = await designed();
    mkdirSync(path.dirname(taken.sheet));
    writeFileSync(taken.sheet, "/* A person's stylesheet. */\n");
    const left = await taken.go("sync --apply");
    expect(left.text).toContain("src/Badge/Badge.module.css is there already, where the new component's stylesheet would go. Nothing is written over it. Move it; if a run of dsc that was cut short left it, delete it.");
    expect([existsSync(taken.made), file(taken.dir, "src/Badge/Badge.module.css"), contract(taken.dir, "badge").bindings.code]).toEqual([false, "/* A person's stylesheet. */\n", undefined]);
    // A template that leaves the props out: the file does not read back as the contract, and is taken away again with the folder made for it.
    const lacking = await designed(bare, ["Badge"], "export function {{Name}}() {\n  return (\n    {{markup}}\n  );\n}\n");
    const gone = await lacking.go("sync --apply");
    expect(gone.text).toContain("No component is written for it: src/Badge/Badge.tsx was written from component.template and taken away again: it does not pass the type check");
    expect([gone.code, existsSync(lacking.made), existsSync(path.dirname(lacking.made)), contract(lacking.dir, "badge").bindings.code]).toEqual([1, false, false, undefined]);
    // A template that does not import the stylesheet the way the class names need: the reason says exactly that, and both files go.
    const unstyled = await designed(create, ["Badge"], plain);
    const none = await unstyled.go("sync --apply");
    expect(none.text).toContain('taken away again: the template does not import the stylesheet as `styles`, which the class names on the elements need (import styles from "./Badge.module.css";)');
    expect([existsSync(unstyled.made), existsSync(unstyled.sheet), existsSync(path.dirname(unstyled.made))]).toEqual([false, false, false]);
    // A template that imports a stylesheet from another place than the setup file names: the component does not render with it, and both files go.
    const astray = await designed(create, ["Badge"], `import styles from "./styles.module.css";\n${plain}`);
    const lost = await astray.go("sync --apply");
    expect(lost.text).toMatch(/No component is written for it: it does not render with its stylesheet \(.*\)\. The template has to import src\/Badge\/Badge\.module\.css as `styles`\./);
    expect([existsSync(astray.made), existsSync(astray.sheet), contract(astray.dir, "badge").bindings.code, lost.text.includes("a new component")]).toEqual([false, false, undefined, false]);
    // A name that gives no identifier: no guess at a repair.
    const named = await designed();
    change(named.dir, "contracts/badge.contract.json", '"name": "Badge"', '"name": "2 up"');
    expect((await named.go("sync --apply")).text).toContain('No component is written for it: its name, "2 up", gives no name a component can have in code ("2Up").');
    // dsc status and dsc check write no component.
    const quiet = await designed();
    await quiet.go("status");
    await quiet.go("check");
    expect([existsSync(quiet.made), existsSync(quiet.sheet)]).toEqual([false, false]);
  });

  it("leaves no file the contract does not name: a new component is taken away again where its contract is not written", async () => {
    // The set a contract is bound to is gone from Figma. Figma is read before any code file is made (0048), so no file is written at all.
    const { dir, figma, go, made } = await designed();
    figma.sets.delete(contract(dir, "badge").bindings.figma!.nodeId!);
    const gone = await go("sync --apply");
    expect(gone.text).toContain("its Figma component set");
    expect([gone.code, existsSync(made), existsSync(path.dirname(made)), contract(dir, "badge").bindings.code, gone.text.includes("a new component"), gone.text.includes("taken away again")]).toEqual([1, false, false, undefined, false, false]);
    // Nothing the run took away again is listed as written: not the component, and not its stylesheet.
    expect([existsSync(path.join(dir, "src/Badge/Badge.module.css")), gone.text.includes("wrote src/Badge/Badge.module.css"), gone.text.includes("Written")]).toEqual([false, false, false]);
    // A contract whose merge would not be valid: a designer took away the property a part shows, and deleting is allowed. Nothing is made from it.
    const late = await designed();
    late.figma.designer(contract(late.dir, "badge").bindings.figma!.nodeId!, [{ op: "removeProperty", name: "Children", kind: "TEXT" }]);
    const stopped = await late.go("sync --apply --allow-delete");
    expect(stopped.text).toContain("the contract would not be valid after the merge");
    expect([existsSync(late.made), existsSync(path.join(late.dir, "src/Badge/Badge.module.css")), stopped.text.includes("wrote src/Badge/Badge.module.css"), stopped.text.includes("a new component")]).toEqual([false, false, false, false]);
  });

  it("writes a new component only in a run that read its look: with no rendering nothing of it stays, the reason is the true one, and the next run writes it", async () => {
    // No browser. A stylesheet is written only in the run that writes the component, so a component kept now could never be finished.
    const { dir, figma, go, made } = await designed();
    const blind: Render = async (_, jobs) => new Map(jobs.map((job) => [job.key, { error: "no Chrome, Chromium or Edge was found (set code.browser in dsc.config.json to its path)" }]));
    const said = await run(dir, "sync --apply", figma.link, { render: blind });
    expect(said.text).toContain("No component is written for it: how it looks in code was not read (no Chrome, Chromium or Edge was found (set code.browser in dsc.config.json to its path)), and a new component is written only in a run that reads its look. A run that can read it writes the component.");
    expect([said.code, said.text.includes("The template has to import"), existsSync(made), existsSync(path.join(dir, "src/Badge")), contract(dir, "badge").bindings.code]).toEqual([1, false, false, false, undefined]);
    // 5y4-4: with the component taken away again the contract names no component, and code is read as that: the facts are counted as a
    // run that writes nothing counts them, not as a code side that was to be read and was not.
    const facts = (text: string) => /Badge: \d+ differ, \d+ match, \d+ can't compare/.exec(text)?.[0];
    expect([facts(said.text) !== undefined, facts(said.text), said.text.includes("code: not read")]).toEqual([true, facts((await run(dir, "sync", figma.link, { render: blind })).text), false]);
    // A run that can read the look writes both files.
    expect([(await go("sync --apply")).text.includes("wrote src/Badge/Badge.tsx: a new component"), existsSync(made), file(dir, "src/Badge/Badge.module.css").includes("{")]).toEqual([true, true, true]);
    // 4k1-3: every line the run made about the component goes with it, but for the one that says why. The Alert has a drawing, which a new
    // component gets a line for: add it by hand to a file. Where the file is taken away again, that line is not said.
    const alert = await designed(create, ["Alert"]);
    const gone = await run(alert.dir, "sync --apply", alert.figma.link, { render: blind });
    expect([gone.text.includes("No component is written for it: how it looks in code was not read"), gone.text.includes("Add it by hand"), gone.text.includes("a new component, from"), existsSync(path.join(alert.dir, "src/Alert"))]).toEqual([true, false, false, false]);
  });

  it("writes display: none for a part that is not displayed, proves it by render, and keeps the part's other declarations (0047)", async () => {
    const dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    const setup = JSON.parse(file(dir, "dsc.config.json"));
    writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, create } }));
    mkdirSync(path.join(dir, "contracts"));
    const box = { "flex-direction": "row", "padding-left": "4px", "background-color": "#ff0000" };
    writeFileSync(path.join(dir, "contracts/chip.contract.json"), JSON.stringify({
      contract: 1, id: "ui.chip", name: "Chip", bindings: {}, states: [], props: [{ name: "tone", type: { enum: ["a", "b"] }, default: "a" }],
      anatomy: { root: { styles: { "flex-direction": "row" }, parts: { more: { styles: box, parts: { inner: { styles: box } } } } } },
      when: [{ if: { tone: "b" }, set: { more: { display: "none" } } }],
    }));
    const applied = await run(dir, "sync --apply", figma.link);
    const sheet = file(dir, "src/Chip/Chip.module.css");
    // The rule for tone b hides the part. Where it is hidden the proof asks for nothing else of it or of what is in it, so their own
    // declarations, which render right where the part shows, are kept, and nothing is left By hand.
    expect([/\[data-tone="b"\]\) > \.more \{\n  display: none;\n\}/.test(sheet), sheet.split("background-color: #ff0000;").length - 1, /wrote src\/Chip\/Chip\.module\.css: [1-9]\d* values .*; 0 left By hand/.test(applied.text)]).toEqual([true, 2, true]);
    // Figma has the layer hidden in exactly those variants, and all three sides agree.
    const layers = [...figma.sets.values()][0]!.variants.map((variant) => [variant.values.Tone, variant.layer!.children[0]!.values.display]);
    expect([layers, (await run(dir, "status", figma.link)).text.includes("1 component: all in agreement")]).toEqual([[["A", "shown"], ["B", "none"]], true]);
  });

  it("proves a new stylesheet in the contract as the run leaves it, and counts only values of the look", async () => {
    // 4k1-1: the set loses an option in the same run that writes the component. The proof asks only for the combinations the contract still
    // has, so every declaration that renders right is kept: none is left By hand, and none is dropped without a word.
    const { dir, figma, go } = await designed();
    figma.designer(contract(dir, "badge").bindings.figma!.nodeId!, [{ op: "removeOption", property: "Tone", option: "Danger" }]);
    const applied = await go("sync --apply --allow-delete");
    const sheet = file(dir, "src/Badge/Badge.module.css");
    expect([/wrote src\/Badge\/Badge\.module\.css: [1-9]\d* values of the look written from the contract, each read back from a render; 0 left By hand/.test(applied.text), sheet.includes('[data-tone="info"]'), sheet.includes("danger"), sheet.includes("padding-left")]).toEqual([true, true, false, true]);
    expect([(contract(dir, "badge").props.find((prop) => prop.name === "tone")!.type as { enum: string[] }).enum.includes("danger"), (await go("status")).text.includes("0 differ")]).toEqual([false, true]);
    // 4k1-2: the Button has a hover and a focus ring, which code shows only with the stylesheet. Those are states, not values of the look, and are not counted.
    const button = await designed(create, ["Button"]);
    const wrote = /wrote src\/Button\/Button\.module\.css: (\d+) values of the look/.exec((await button.go("sync --apply")).text)![1];
    // Counted with the three states it was three more: hover, a press and the focus ring each read true once the stylesheet shows them.
    expect(wrote).toBe("2400");
  });

  it("makes a new component from the contract as the run leaves it: Figma is read and merged before any code file is made (0048)", async () => {
    // A contract paired with a set, with no parts yet. Its parts come from the set's layers, and the same run writes the component with them.
    const { dir, go, made } = await designed();
    const badge = contract(dir, "badge");
    writeFileSync(path.join(dir, "contracts/badge.contract.json"), JSON.stringify({ ...badge, anatomy: undefined, when: undefined }));
    const waits = "Code has no component for it yet. dsc sync --apply writes src/Badge/Badge.tsx from component.template.";
    for (const command of ["status", "sync"]) expect([command, (await go(command)).text.includes(waits), existsSync(made)]).toEqual([command, true, false]);
    const first = await go("sync --apply");
    expect([first.text.includes("wrote src/Badge/Badge.tsx: a new component"), Object.keys(contract(dir, "badge").anatomy!.root.parts!), contract(dir, "badge").bindings.code?.file, file(dir, "src/Badge/Badge.tsx").includes('data-part="children"')]).toEqual([true, ["before", "children"], "src/Badge/Badge.tsx", true]);
    // With no set to take them from, nothing is made, and the line says what comes first.
    const lone = await designed();
    writeFileSync(path.join(lone.dir, "contracts/lone.contract.json"), JSON.stringify({ contract: 1, id: "ui.lone", name: "Lone", bindings: {}, props: [], states: [] }));
    expect((await lone.go("sync Lone")).text).toContain("No component is written for it: the contract says nothing of its parts, and this run read no set in Figma to take them from. Write its parts into the contract first.");
    // 5y4-1 and 5y4-2: before the component is written, a designer adds an option and binds another variable to a padding. One run: the
    // component has the option, the stylesheet has the new value and the new option's rules, and nothing that renders right is left By hand.
    const later = await designed();
    const node = contract(later.dir, "badge").bindings.figma!.nodeId!;
    later.figma.designer(node, [{ op: "addOption", property: "Tone", option: "Loud", cloneFrom: "Info" }]);
    // Another variable of the file for the left padding: any length the Badge does not have there now.
    const variable = later.figma.file.variables.find((one) => one.type === "FLOAT" && one.id !== later.figma.sets.get(node)!.variants[0]!.layer!.bound.paddingLeft)!;
    const token = tokenOf(variable);
    later.figma.designer(node, [{ op: "look", tokens: { [token]: { id: variable.id } }, variants: later.figma.sets.get(node)!.variants.map((one) => ({ nodeId: one.nodeId, layers: [{ path: [], set: { paddingLeft: 16 }, bind: { paddingLeft: token } }] })) }]);
    const applied = await later.go("sync --apply");
    const sheet = file(later.dir, "src/Badge/Badge.module.css");
    expect([file(later.dir, "src/Badge/Badge.tsx").includes('"loud"'), sheet.includes(`padding-left: var(--${token});`), sheet.includes('[data-tone="loud"]'), /wrote src\/Badge\/Badge\.module\.css: [1-9]\d* values .*; 0 left By hand/.test(applied.text)]).toEqual([true, true, true, true]);
    expect((await later.go("status")).text).toContain("1 component: all in agreement");
    // 6z2-2: a person changed the contract by hand and a designer changed the set the other way. What --prefer settles in the merge the
    // component is made from is said, once, as in any round: the later look sees a contract that already agrees.
    const torn = await designed();
    change(torn.dir, "contracts/badge.contract.json", '"gap": "{space-1}"', '"gap": "{space-2}"');
    const set = torn.figma.sets.get(contract(torn.dir, "badge").bindings.figma!.nodeId!)!;
    torn.figma.designer(set.nodeId, [{ op: "look", tokens: {}, variants: set.variants.map((one) => ({ nodeId: one.nodeId, layers: [{ path: [], set: { gap: 20 } }] })) }]);
    const settled = await torn.go("sync --apply --prefer figma");
    expect([settled.text.match(/settled (1 conflict|conflicts over \d+ values) for Figma \(--prefer figma\)/g)?.length, existsSync(torn.made), contract(torn.dir, "badge").anatomy!.root.styles!.gap]).toEqual([1, true, "20px"]);
  });

  it("refuses a contract whose part has a name that is no name, before any file is written", async () => {
    // A name with a quote in it would end the attribute it is written into, and what follows would be code.
    const named = await designed();
    const hostile = 'x" data-y={(() => { /* any JavaScript */ return ""; })()} data-z="';
    const [first] = Object.keys(contract(named.dir, "badge").anatomy!.root.parts!);
    writeFileSync(path.join(named.dir, "contracts/badge.contract.json"), file(named.dir, "contracts/badge.contract.json").replaceAll(`"${first}":`, `${JSON.stringify(hostile)}:`));
    const refused = await named.go("sync --apply");
    expect(refused.text).toContain(`anatomy: the part name ${JSON.stringify(hostile)} is not a name: letters, digits, "_" and "-" only`);
    expect([refused.code, existsSync(named.made), existsSync(path.dirname(named.made))]).toEqual([1, false, false]);
  });

  it("never takes away a new component that a written contract names, whatever throws after that", async () => {
    // A contract written by hand, with no set in Figma yet. The first round writes the contract with the new file's name and makes the set.
    // A designer adds a property to the set in that moment, so the second round has the contract to write again, and there the plugin's answer throws.
    const dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    const setup = JSON.parse(file(dir, "dsc.config.json"));
    writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, create } }));
    mkdirSync(path.join(dir, "contracts"));
    writeFileSync(path.join(dir, "contracts/chip.contract.json"), JSON.stringify({
      contract: 1, id: "ui.chip", name: "Chip", bindings: {}, states: [],
      props: [{ name: "size", type: { enum: ["sm", "md"] }, default: "sm" }],
      anatomy: { root: { styles: { "flex-direction": "row", "padding-left": "4px" } } },
    }));
    let applies = 0;
    const apply: typeof figma.link.apply = (...args) => {
      if (++applies === 2) throw new Error("the plugin's answer threw");
      return figma.link.apply(...args).then((reply) => ({ ...reply, items: reply.items.map((item) => ({ ...item, set: item.set && { ...item.set, properties: [...item.set.properties, { name: "Quiet", id: "9:9", kind: "BOOLEAN" as const, default: false }] } })) }));
    };
    const link = { ...figma.link, apply };
    const said = await run(dir, "sync --apply", link);
    // The error comes first, and then what the run had changed before it: the files and the set stay changed, so they are said.
    const lines = said.text.split("\n");
    expect([said.code, lines[0], applies]).toEqual([2, "the plugin's answer threw", 2]);
    expect([lines[2], lines.at(-1)]).toEqual(["Before that error, this run had changed, and it stays changed:", "Nothing after it was written. Run dsc status to see where the sides stand now."]);
    expect(lines.slice(3, -1)).toEqual(expect.arrayContaining(["  Chip: wrote contracts/chip.contract.json", "  Chip: src/Chip/Chip.tsx: added prop quiet (true/false) to the props type. The component does not use it yet.", '  Chip: Figma: create the component set "Chip": 2 variants, 0 more properties']));
    expect(file(dir, "src/Chip/Chip.tsx")).toContain("quiet?: boolean");
    expect(contract(dir, "chip").props.map((prop) => prop.name)).toEqual(["size"]);
    expect([contract(dir, "chip").bindings.code?.file, existsSync(path.join(dir, "src/Chip/Chip.tsx"))]).toEqual(["src/Chip/Chip.tsx", true]);
  });

  it("never ends a run that threw without saying what it had changed, whatever threw after the write", async () => {
    // The contract gets a prop by hand. Sync writes it into the component, and then something throws: the answer to apply is not a
    // list (a link that is not the bridge passes it on), or the render after the edit fails. The component stays edited either way.
    const stopped = async (what: string, breaks: (figma: ReturnType<typeof simFigma>) => { link?: Partial<typeof figma.link>; render?: Render }) => {
      const dir = scratch();
      withFigma(dir);
      const figma = simFigma();
      await run(dir, "generate src/Badge/Badge.tsx", figma.link);
      await run(dir, "sync --apply", figma.link);
      change(dir, "contracts/badge.contract.json", '"props": [', '"props": [\n    { "name": "quiet", "type": "boolean", "default": false },');
      const how = breaks(figma);
      const said = await run(dir, "sync --apply", { ...figma.link, ...how.link }, how.render ? { render: how.render } : {});
      const lines = said.text.split("\n");
      expect([what, said.code, lines[2], lines.includes(`  Badge: ${BADGE}: added prop quiet (true/false) to the props type. The component does not use it yet.`), file(dir, BADGE).includes("quiet?: boolean")]).toEqual([what, 2, "Before that error, this run had changed, and it stays changed:", true, true]);
      return lines[0];
    };
    expect(await stopped("an answer to apply that is not a list", (figma) => ({ link: { apply: async (...args) => ({ ...(await figma.link.apply(...args)), items: 5 as never }) } }))).toContain("is not a function");
    let renders = 0;
    expect(await stopped("the render after the edit throws", () => ({ render: (...args) => (++renders > 1 ? Promise.reject(new Error("the browser went away")) : render(...args)) }))).toBe("the browser went away");
    // 5y4-5: the list holds what is changed, not what was decided. A conflict --prefer settled is on it only as the writes that followed,
    // and here the run threw before any: the contract's file cannot be written.
    const dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Badge/Badge.tsx", figma.link);
    await run(dir, "sync --apply", figma.link);
    change(dir, "contracts/badge.contract.json", '"gap": "{space-1}"', '"gap": "{space-2}"');
    const set = figma.sets.get(contract(dir, "badge").bindings.figma!.nodeId!)!;
    figma.designer(set.nodeId, [{ op: "look", tokens: {}, variants: set.variants.map((one) => ({ nodeId: one.nodeId, layers: [{ path: [], set: { gap: 20 } }] })) }]);
    chmodSync(path.join(dir, "contracts/badge.contract.json"), 0o444);
    const torn = await run(dir, "sync --apply --prefer figma", figma.link);
    chmodSync(path.join(dir, "contracts/badge.contract.json"), 0o644);
    expect([torn.code, torn.text.split("\n")[0]!.includes("EACCES"), torn.text.includes("settled")]).toEqual([2, true, false]);
  });

  it("says a write that failed as what it is, and leaves nothing behind", async () => {
    // The folder is there and cannot be written to. That is not "the file is there already".
    const locked = await designed();
    mkdirSync(path.dirname(locked.made));
    chmodSync(path.dirname(locked.made), 0o555);
    const said = await locked.go("sync --apply");
    chmodSync(path.dirname(locked.made), 0o755);
    expect([said.text.includes("is there already"), existsSync(locked.made), contract(locked.dir, "badge").bindings.code]).toEqual([false, false, undefined]);
    expect(said.text).toMatch(/No component is written for it: src\/Badge\/Badge\.tsx could not be written \(EACCES: permission denied.*\)\./);
  });

  it("takes the component away again where its stylesheet's folder cannot be made, and says the error as it came", async () => {
    // The stylesheet would go under a file. Its folder cannot be made, and by then the component's file is there.
    const { dir, go, made } = await designed({ ...create, styles: "component.template/{Name}.module.css" });
    const said = await go("sync --apply");
    expect([said.code, existsSync(made), existsSync(path.join(dir, "src/Badge")), contract(dir, "badge").bindings.code]).toEqual([1, false, false, undefined]);
    expect(said.text).toMatch(/No component is written for it: component\.template\/Badge\.module\.css could not be written \(EEXIST: file already exists, mkdir .*\)\./);
  });

  it("stops at a template that is not there when the setup file is read, with the path", async () => {
    // Every command stops, before one of them promises to write from it.
    const { dir, go } = await designed();
    rmSync(path.join(dir, "component.template"));
    for (const command of ["status", "sync", "sync --apply"]) expect([command, await go(command)]).toEqual([command, { code: 2, text: "dsc.config.json:\n  code.create.template: component.template is not there. It is the file a new component is written from" }]);
    // A folder of that name is no template either.
    mkdirSync(path.join(dir, "component.template"));
    expect(await go("sync --apply")).toEqual({ code: 2, text: "dsc.config.json:\n  code.create.template: component.template is not a file. It is the file a new component is written from" });
    // A path that runs through a file, and a folder that cannot be searched: whatever the file system answers, the named line, beside the
    // other mistakes of the setup file, and never Node's own message.
    const setup = JSON.parse(file(dir, "dsc.config.json"));
    const withTemplate = (template: string) => writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, create: { ...setup.code.create, template } }, figma: { ...setup.figma, labelCase: "odd" } }));
    withTemplate("dsc.config.json/inside");
    const through = await go("status");
    expect([through.code, through.text.split("\n").length, through.text]).toEqual([2, 3, expect.stringMatching(/code\.create\.template: dsc\.config\.json\/inside (is not there|could not be looked at \(ENOTDIR\))\. It is the file a new component is written from/)]);
    rmSync(path.join(dir, "component.template"), { recursive: true });
    mkdirSync(path.join(dir, "shut"));
    writeFileSync(path.join(dir, "shut/component.template"), "x");
    chmodSync(path.join(dir, "shut"), 0o000);
    withTemplate("shut/component.template");
    const shut = await go("status");
    chmodSync(path.join(dir, "shut"), 0o755);
    expect([shut.code, shut.text.includes("figma.labelCase"), shut.text]).toEqual([2, true, expect.stringContaining("code.create.template: shut/component.template could not be looked at (EACCES). It is the file a new component is written from")]);
  });

  it("stops at a setup file whose new component would land where no component is looked for", async () => {
    const { dir, go } = await designed();
    const setup = JSON.parse(file(dir, "dsc.config.json"));
    const withCreate = (how: object) => writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, create: how } }));
    withCreate({ ...bare, file: "lib/{Name}.tsx" });
    const wrong = await go("sync --apply");
    expect([wrong.code, wrong.text]).toEqual([2, 'dsc.config.json:\n  code.create.file: "lib/{Name}.tsx" is not where code.components finds components (src/*/*.tsx), so a component written there would never be read']);
    withCreate({ ...bare, template: "../component.template", file: "src/Badge.tsx", styles: "/tmp/{Name}.css", tag: "div" });
    const four = await go("status");
    expect(four.code).toBe(2);
    expect(four.text).toContain('code.create.tag: not a key the setup file has under "code.create". The keys there are: template, file, styles, box, text, tokens');
    expect(four.text).toContain("code.create.template: must be a path inside the folder of dsc.config.json");
    expect(four.text).toContain("code.create.styles: must be a path inside the folder of dsc.config.json");
    expect(four.text).toContain("code.create.styles: must have {Name} in it and end in .module.css: the stylesheet of a new component is a CSS Module of its own");
    expect(four.text).toContain("code.create.file: must have {Name} in it, which stands for the component's name");
    expect(existsSync(path.join(dir, "lib"))).toBe(false);
  });
});

describe("dsc sync with Figma, when things are not simple", () => {
  it("hands the code edit to a person when it would break the type check", async () => {
    const dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate", figma.link);
    await run(dir, "sync --apply", figma.link);
    const before = file(dir, BADGE);
    figma.designer(contract(dir, "badge").bindings.figma!.nodeId!, [{ op: "addOption", property: "Size", option: "Lg", cloneFrom: "Md" }]);
    const applied = await run(dir, "sync --apply", figma.link);
    expect(applied.code).toBe(1);
    expect(applied.text).toMatch(/Badge\.tsx:5: add "lg" to size\. Not done for you: it breaks src\/Badge\/Badge\.tsx:13: Property 'lg' is missing/);
    expect(file(dir, BADGE)).toBe(before);
    expect(contract(dir, "badge").props[1]!.type).toEqual({ enum: ["sm", "md", "lg"] });
    const status = await run(dir, "status", figma.link);
    expect(status.text).toContain('option "lg" of size: in the contract and Figma, not in code.');
  });

  it("takes a Figma option out of the contract again when the designer removes it, and adds it back nowhere", async () => {
    const dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate", figma.link);
    await run(dir, "sync --apply", figma.link);
    const node = contract(dir, "badge").bindings.figma!.nodeId!;
    const before = file(dir, BADGE);
    figma.designer(node, [{ op: "addOption", property: "Size", option: "Lg", cloneFrom: "Md" }]);
    await run(dir, "sync --apply", figma.link);
    expect(contract(dir, "badge").props[1]!.type).toEqual({ enum: ["sm", "md", "lg"] });
    expect((await run(dir, "status", figma.link)).text).toContain('option "lg" of size: in the contract and Figma, not in code. Added in Figma; sync adds it to code.');

    figma.designer(node, [{ op: "removeOption", property: "Size", option: "Lg" }]);
    const sent = figma.applied.length;
    const dry = await run(dir, "sync", figma.link);
    expect(dry.text).toContain('option "lg" of size: only in the contract. Removed in Figma; sync removes it from the contract.');
    expect(dry.text).not.toContain("Figma: add option");
    // The record is one of the things sync would write here. It is not called out on its own.
    expect(dry.text).toContain("record what the sides agree on (contracts/.base/badge.json)");
    expect(dry.text).not.toContain("not recorded yet");
    const applied = await run(dir, "sync --apply", figma.link);
    expect(applied.code).toBe(0);
    expect(contract(dir, "badge").props[1]!.type).toEqual({ enum: ["sm", "md"] });
    expect(figma.applied.length).toBe(sent);
    expect(figma.sets.get(node)!.properties[1]!.options).toEqual(["Sm", "Md"]);
    expect(file(dir, BADGE)).toBe(before);
    expect((await run(dir, "status", figma.link)).code).toBe(0);
  });

  it("removes nothing from Figma that was not allowed, when a designer deletes a state's variants", async () => {
    const dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Button/Button.tsx", figma.link);
    await run(dir, "sync --apply", figma.link);
    const node = contract(dir, "button").bindings.figma!.nodeId!;
    figma.designer(node, [{ op: "removeOption", property: "State", option: "Disabled" }]);
    const held = await run(dir, "sync --apply", figma.link);
    expect(held.code).toBe(1);
    expect(held.text).toContain("state disabled: in the contract and code, not in Figma. Removed in Figma;");
    expect(held.text).not.toContain("Figma: remove");
    expect(figma.sets.get(node)!.properties.map((p) => p.name)).toContain("State");
    expect(contract(dir, "button").states).toEqual(["hover", "active", "focus-visible", "disabled"]);
  });

  it("settles a conflict over a default for the side --prefer names, and writes that side's value to the other two", async () => {
    const dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    const go = (args: string) => run(dir, args, figma.link);
    await go("generate src/Badge/Badge.tsx");
    await go("sync --apply");
    // The contract and code each get another default for the tone. Figma still has the one all three agreed on.
    change(dir, BADGE, 'tone = "neutral"', 'tone = "success"');
    change(dir, "contracts/badge.contract.json", '"default": "neutral"', '"default": "info"');
    expect((await go("sync")).text).toContain('Conflict: changed in the contract and code in different ways (last agreed: "neutral"). Nothing is written for');
    // Figma did not change, and its value is taken all the same: both others are put back.
    const dry = await go("sync --prefer figma");
    expect(dry.text).toContain('the contract has "info", code has "success", Figma has "neutral". Conflict between the contract and code, settled for Figma by --prefer; sync writes "neutral" to the contract and code.');
    const applied = await go("sync --apply --prefer figma");
    expect(applied.text).toContain("settled 1 conflict for Figma (--prefer figma)");
    expect([applied.code, contract(dir, "badge").props[0]!.default, file(dir, BADGE).includes('tone = "neutral"')]).toEqual([0, "neutral", true]);
    expect((await go("sync")).text).toContain("Nothing to write.");
  });

  it("takes a prop Figma removed and code changed code's way with --prefer code, and gives Figma the property back", async () => {
    const dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    const go = (args: string) => run(dir, args, figma.link);
    await go("generate src/Button/Button.tsx");
    await go("sync --apply");
    const node = contract(dir, "button").bindings.figma!.nodeId!;
    // A designer takes the property away, and code gives the prop another default.
    figma.designer(node, [{ op: "removeAxis", property: "Full width", keep: "False" }]);
    change(dir, "src/Button/Button.tsx", "fullWidth = false,", "fullWidth = true,");
    expect((await go("sync")).text).toContain("Nothing is written for fullWidth until they agree.");
    // How Figma shows the prop and what it calls it are facts of the contract and Figma alone. Code cannot say them; they follow the prop, which stays.
    const dry = await go("sync --prefer code");
    expect(dry.text).toContain("prop fullWidth: in the contract and code, not in Figma. Part of a prop in conflict, settled for code by --prefer; sync adds it to Figma.");
    const applied = await go("sync --apply --prefer code");
    expect([applied.code, applied.text.includes('Figma: add property "Full width" with options "False", "True"'), contract(dir, "button").props.find((prop) => prop.name === "fullWidth")!.default]).toEqual([0, true, true]);
    expect(figma.sets.get(node)!.properties.find((property) => property.name === "Full width")?.default).toBe("True");
    expect((await go("sync")).text).toContain("Nothing to write.");
  });

  it("never ends with code 0, or says all agree, while sync --apply still has something to write", async () => {
    // A contract paired with its set by hand names the node and not the file. No fact differs, and the contract is still to be written.
    const dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    const go = (args: string) => run(dir, args, figma.link);
    await go("generate src/Badge/Badge.tsx");
    await go("sync --apply");
    change(dir, "contracts/badge.contract.json", `"fileKey": "${KEY}", `, "");
    expect(contract(dir, "badge").bindings.figma).toEqual({ nodeId: contract(dir, "badge").bindings.figma!.nodeId });
    for (const command of ["sync", "status"]) {
      const said = await go(command);
      expect([command, said.code, said.text.includes("all in agreement")]).toEqual([command, 1, false]);
      expect(said.text).toContain("dsc sync --apply still has something to write for it: write contracts/badge.contract.json.");
    }
    const applied = await go("sync --apply");
    expect([applied.code, contract(dir, "badge").bindings.figma!.fileKey, (await go("sync")).code]).toEqual([0, KEY, 0]);
  });

  it("never adopts a set that happens to have the same name", async () => {
    const dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Badge/Badge.tsx", figma.link);
    const [made] = (await figma.link.apply("Components", [
      { key: "x", ops: [{ op: "create", name: "Badge", axes: [{ property: "Size", options: ["Sm", "Md", "Jumbo"], default: "Md" }], props: [] }] },
    ])).items;
    const existing = made!.set!.nodeId;
    const applied = await run(dir, "sync --apply", figma.link);
    expect(applied.code).toBe(1);
    expect(applied.text).toContain(`Figma already has a set named "Badge" (page "Components", node ${existing})`);
    expect(figma.sets.size).toBe(1);
    expect(contract(dir, "badge").bindings.figma).toBeUndefined();

    // Paired by hand: nothing was ever agreed with this set, so what one side lacks is added, not deleted.
    change(dir, "contracts/badge.contract.json", '"bindings": {', `"bindings": {\n    "figma": { "nodeId": "${existing}" },`);
    const paired = await run(dir, "sync --apply", figma.link);
    expect(contract(dir, "badge").props[1]!.type).toEqual({ enum: ["sm", "md", "jumbo"] });
    expect(figma.sets.get(existing)!.properties.map((p) => p.name)).toEqual(["Size", "Tone", "Children"]);
    // The pairing names the file too, so the node id is never looked up in another file.
    expect(contract(dir, "badge").bindings.figma).toEqual({ fileKey: KEY, nodeId: existing });
    expect(paired.text).toMatch(/Badge\.tsx:5: add "jumbo" to size\. Not done for you/);
  });

  it("says in a dry run what the write could not make, as the write says it (0260)", async () => {
    // A component found through a file that only hands it on: its default is not written there.
    const dir = scratch({ "src/Badge/index.ts": 'export { Badge } from "./Badge";\n' });
    withFigma(dir);
    const figma = simFigma();
    const go = (args: string) => run(dir, args, figma.link);
    await go("generate src/Badge/Badge.tsx");
    await go("sync --apply");
    change(dir, "contracts/badge.contract.json", '"file": "src/Badge/Badge.tsx"', '"file": "src/Badge/index.ts"');
    const set = figma.sets.get(contract(dir, "badge").bindings.figma!.nodeId!)!;
    const rest = set.variants.find((one) => one.nodeId === set.defaultNodeId)!.values;
    set.defaultNodeId = set.variants.find((one) => Object.keys(rest).every((key) => one.values[key] === (key === "Size" ? "Sm" : rest[key])))!.nodeId;
    set.properties.find((one) => one.name === "Size")!.default = "Sm";
    const line = 'src/Badge/index.ts: set the default of size to "sm". Not done for you: its default is not written in this file.';
    const [dry, applied] = [await go("sync"), await go("sync --apply")];
    expect([dry.text.includes(`By hand: ${line}`), dry.text.includes('Would write\n  Badge\n    src/Badge/index.ts'), applied.text.includes(`By hand: ${line}`)]).toEqual([true, false, true]);
  });

  it("stops at a component whose Figma set is gone, and at a contract bound to another file", async () => {
    const dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate", figma.link);
    await run(dir, "sync --apply", figma.link);
    figma.sets.delete(contract(dir, "alert").bindings.figma!.nodeId!);
    change(dir, "contracts/toast.contract.json", `"fileKey": "${KEY}"`, '"fileKey": "OTHER"');
    const status = await run(dir, "sync --apply", figma.link);
    expect(status.code).toBe(1);
    expect(status.text).toContain("Alert: its Figma component set (node ");
    expect(status.text).toContain("is gone");
    expect(status.text).toContain("Toast: it is bound to another Figma file (OTHER)");
    expect(figma.sets.size).toBe(3);
  });

  it("says so when the plugin is not there, and still compares the contract with code", async () => {
    const dir = scratch();
    withFigma(dir);
    await run(dir, "generate");
    const lines: string[] = [];
    const { main } = await import("../src/cli");
    const refuse = async () => {
      throw new Error("the plugin did not connect within 1 second");
    };
    const code = await main(["status"], { cwd: dir, out: (line) => lines.push(line), connect: refuse });
    expect(code).toBe(1);
    expect(lines.join("\n")).toContain("Figma was not read: the plugin did not connect within 1 second");
    expect(lines.join("\n")).toContain("4 components: all in agreement (contracts and code only)");
  });

  it("says so when the plugin stops answering after it connected, and still compares the contract with code", async () => {
    const dir = scratch();
    withFigma(dir);
    await run(dir, "generate");
    const silent = async () => {
      throw new Error("the plugin did not answer within 120 seconds");
    };
    const status = await run(dir, "status", { ...simFigma().link, read: silent });
    expect(status.text).toContain("Figma was not read: the plugin did not answer within 120 seconds. Contracts are compared with code only.");
    expect(status.text).toContain("4 components: all in agreement (contracts and code only)");
    expect(status.code).toBe(1);
  });

  it("names the component Figma could not read or change, and why", async () => {
    const dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate", figma.link);
    await run(dir, "sync --apply", figma.link);
    const flaky = {
      ...figma.link,
      read: async (targets: Parameters<typeof figma.link.read>[0], fonts: string[]) => {
        const all = await figma.link.read(targets, fonts);
        return { ...all, items: all.items.map((item) => (item.key === "ui.badge" ? { key: item.key, error: "the page would not load" } : item)) };
      },
      apply: async (_page: string, targets: Parameters<typeof figma.link.apply>[1]) => ({ items: targets.map((target) => ({ key: target.key, error: "the font Inter is missing" })), file: figma.file }),
    };
    const status = await run(dir, "status", flaky);
    expect(status.code).toBe(1);
    expect(status.text).toMatch(/Needs attention\n  Badge\n    Figma could not read it: the page would not load\./);
    expect(status.text).toContain("4 components: 1 waiting on you, 3 in agreement");

    change(dir, BUTTON, '"sm" | "md" | "lg"', '"sm" | "md" | "lg" | "xl"');
    const applied = await run(dir, "sync --apply", flaky);
    expect(applied.code).toBe(1);
    expect(applied.text).toContain("    Figma did not take the changes: the font Inter is missing.");
    expect(applied.text).toContain('option "xl" of size: in the contract and code, not in Figma.');
  });

  it("keeps a removal waiting when the Figma set is made in the same run", async () => {
    const dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Button/Button.tsx", figma.link);
    change(dir, BUTTON, ' | "ghost"', "");
    const made = await run(dir, "sync --apply", figma.link);
    expect(made.text).toContain('option "ghost" of variant: in the contract and Figma, not in code. Removed in code; sync removes it');
    await run(dir, "sync --apply", figma.link);
    expect(file(dir, BUTTON)).toContain('variant?: "primary" | "secondary";');
  });

  it("stops at two contract files that claim the same component", async () => {
    const dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Badge/Badge.tsx", figma.link);
    writeFileSync(path.join(dir, "contracts/pill.contract.json"), file(dir, "contracts/badge.contract.json"));
    const applied = await run(dir, "sync --apply", figma.link);
    expect(applied.code).toBe(1);
    expect(applied.text).toContain("Badge: it has the same id as contracts/pill.contract.json (ui.badge). Give each contract its own.");
    expect(applied.text).toContain("Badge: it has the same id as contracts/badge.contract.json (ui.badge). Give each contract its own.");
    expect(figma.sets.size).toBe(0);
  });

  it("says what it wrote when the plugin goes away before Figma is changed", async () => {
    const dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Button/Button.tsx", figma.link);
    await run(dir, "sync --apply", figma.link);
    change(dir, BUTTON, '"sm" | "md" | "lg"', '"sm" | "md" | "lg" | "xl"');
    const lost = { ...figma.link, apply: async (): Promise<never> => Promise.reject(new Error("the plugin went away before it answered")) };
    const applied = await run(dir, "sync --apply", lost);
    expect(applied.code).toBe(1);
    expect(applied.text).toContain("wrote contracts/button.contract.json");
    expect(applied.text).toContain("Figma did not take the changes: the plugin went away before it answered.");
    expect(contract(dir, "button").props[1]!.type).toEqual({ enum: ["sm", "md", "lg", "xl"] });
  });

  it("says so when Figma took only some of the changes, and lists what is left", async () => {
    const dir = scratch();
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Button/Button.tsx", figma.link);
    await run(dir, "sync --apply", figma.link);
    change(dir, BUTTON, '"sm" | "md" | "lg"', '"sm" | "md" | "lg" | "xl"');
    change(dir, BUTTON, '"secondary" | "ghost"', '"secondary" | "ghost" | "link"');
    // The plugin makes the first change, fails at the second, and says how the set reads now.
    const first = (targets: Parameters<typeof figma.link.apply>[1]) => targets.map((target) => ({ ...target, ops: target.ops.slice(0, 1) }));
    const half = {
      ...figma.link,
      apply: async (page: string, targets: Parameters<typeof figma.link.apply>[1]) => {
        const done = await figma.link.apply(page, first(targets));
        return { ...done, items: done.items.map((item) => ({ ...item, error: "the second change failed" })) };
      },
    };
    const applied = await run(dir, "sync --apply", half);
    expect(applied.code).toBe(1);
    // It is said once, and nothing more is sent to Figma for this component in this run.
    expect(applied.text.match(/Figma took only some of the changes: the second change failed\./g)).toHaveLength(1);
    expect(applied.text.match(/in the contract and code, not in Figma\. Added in code\./g)).toHaveLength(1);
    expect(figma.sets.get(contract(dir, "button").bindings.figma!.nodeId!)!.properties.map((p) => p.options)).toEqual([["Primary", "Secondary", "Ghost", "Link"], ["Sm", "Md", "Lg"], ["False", "True"], ["Default", "Hover", "Active", "Focus visible", "Disabled"], undefined, undefined]);
    // The next run finishes the job: the option that was left, then the look of every new variant.
    const next = await run(dir, "sync --apply", figma.link);
    expect(next.code).toBe(0);
    expect(next.text).toContain('Figma: add option "Xl" to "Size" (a copy of "Lg")');
    expect(next.text).toContain("Figma: draw or change the look of 70 variants");
    expect((await run(dir, "status", figma.link)).code).toBe(0);
  });

  it("draws a component with no props that Figma can show, as a component with no properties (0170)", async () => {
    const dir = scratch({ "src/edge/Dot.tsx": "export function Dot({ onPing }: { onPing?: () => void }) {\n  return <i onClick={onPing} />;\n}\n" });
    withFigma(dir);
    const figma = simFigma();
    expect((await run(dir, "generate src/edge/Dot.tsx", figma.link)).code).toBe(0);
    const applied = await run(dir, "sync --apply", figma.link);
    expect(applied.text).toContain('Figma: create the component "Dot"');
    expect(applied.text).not.toContain("no component is made");
    expect(applied.code).toBe(0);
    expect([...figma.sets.values()].map((set) => [set.type, set.name, set.properties, set.variants.length])).toEqual([["COMPONENT", "Dot", [], 1]]);
    const again = await run(dir, "sync", figma.link);
    expect([again.code, again.text.includes("Would write")]).toEqual([0, false]);
  });
});
