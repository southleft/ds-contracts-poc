import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { BOX_FIELDS, ICON_FIELDS, RADII, TEXT_FIELDS, WIDTHS } from "@dsc/core";
import { loadConfig, main } from "../src/cli";
import { between } from "../src/report";
import { change, contract, file, run, withFigma } from "./run";
import { cleanup, scratch } from "./scratch";

afterAll(cleanup);
const BUTTON = "src/Button/Button.tsx";
const NAMES = ["alert", "badge", "button", "toast"];
/** How many values a box and a text carry. */
// Compared with code alone, a box has every field but the width it is shown at, which is no fact of code's (0050).
const [B, T] = [BOX_FIELDS.length - 1, TEXT_FIELDS.length];

describe("dsc init (0062)", () => {
  /** A project with components and no setup file yet, in a folder with a name of its own. */
  const bare = (name: string, keep = ["src", "tsconfig.json"]) => {
    const home = path.join(scratch(), name);
    mkdirSync(home);
    for (const one of keep) cpSync(path.join(home, "..", one), path.join(home, one), { recursive: true });
    return home;
  };
  const SAID = [
    "  code.styles: empty. Name the stylesheets every component needs, such as the tokens",
    "  code.wrapper: not set. A system that needs a theme or a provider around every component names it there",
    "  code.attributes: not set. Props that are attributes and no text that is shown (an address, a class name, an id) are named there",
    "  figma.file: empty. Figma is not read until it names the file",
    "Then: dsc generate",
  ];

  it("writes a first setup file from where the components are, says what it leaves to a person, and the tool runs on it", async () => {
    const home = bare("My System");
    const first = await run(home, "init src/*/*.tsx");
    expect([first.code, first.text.split("\n")]).toEqual([0, ["wrote dsc.config.json", `  idPrefix: "my-system", from this folder's name. Every contract's id starts with it`, "  code.components: finds 4 files", ...SAID]]);
    expect(JSON.parse(file(home, "dsc.config.json"))).toEqual({
      config: 1, idPrefix: "my-system", contracts: "contracts",
      code: { components: ["src/*/*.tsx"], tsconfig: "tsconfig.json", disabledProp: "disabled", styles: [] },
      figma: { file: "", page: "DS Contracts", labelCase: "sentence", stateProperty: "State", stateDefault: "Default" },
    });
    // The tool runs on it as it is: a contract is written, with the first id.
    const made = await run(home, "generate src/Badge/Badge.tsx");
    expect([made.text.includes("wrote contracts/badge.contract.json"), contract(home, "badge").id]).toEqual([true, "my-system.badge"]);
  });

  it("writes over nothing, writes nothing without being told where the components are, and says where there is no tsconfig.json", async () => {
    const home = bare("lib", ["src"]);
    const none = await run(home, "init");
    expect([none.code, none.text, existsSync(path.join(home, "dsc.config.json"))]).toEqual([2, 'dsc init needs to be told where the components are, as the setup file has it under code.components: dsc init "src/*/*.tsx"', false]);
    const first = await run(home, "init src/*/*.tsx lib/*.tsx");
    expect([first.code, first.text.split("\n")]).toEqual([0, ["wrote dsc.config.json", `  idPrefix: "lib", from this folder's name. Every contract's id starts with it`, "  code.components: finds 4 files", "  code.tsconfig: there is no tsconfig.json in this folder. Name the project's own", ...SAID]]);
    const bytes = file(home, "dsc.config.json");
    const again = await run(home, "init other/*.tsx");
    expect([again.code, again.text, file(home, "dsc.config.json") === bytes]).toEqual([2, "dsc.config.json is already there, and dsc init writes over nothing. Change the file by hand.", true]);
    // Patterns that find nothing are written as told, and the count says so.
    const empty = await run(bare("x y", []), "init nowhere/*.tsx");
    expect([empty.code, empty.text.split("\n")[2]]).toEqual([0, "  code.components: finds no file. Change it until it finds the components"]);
    // A folder with a PostCSS setup file is told that its stylesheets are read as they are written (0110).
    const post = bare("p", []);
    writeFileSync(path.join(post, "postcss.config.cjs"), "module.exports = {};\n");
    expect((await run(post, "init src/*.tsx")).text.split("\n").find((line) => line.includes("code.plugins"))).toBe("  code.plugins: not set, and this folder has postcss.config.cjs. Stylesheets are read as they are written, not as PostCSS leaves them, until a built one is named under code.styles or a script named there runs it");
  });
});

describe("dsc generate", () => {
  it("writes one contract per component, the same bytes every time", async () => {
    const [a, b] = [scratch(), scratch()];
    const first = await run(a, "generate");
    await run(b, "generate");
    expect(first.code).toBe(0);
    for (const name of NAMES) expect(file(a, `contracts/${name}.contract.json`)).toBe(file(b, `contracts/${name}.contract.json`));
    for (const name of NAMES) expect(first.text).toContain(`wrote contracts/${name}.contract.json`);
    expect(first.text).toContain("onClick: a function, which only code can express");
    // The fixture ships its font. No machine lacks it, and what is measured from its letters (the space before "now") is the same on every machine.
    expect(first.text).not.toContain("This machine does not have the font");
    expect(file(a, "contracts/alert.contract.json")).toContain('"gap": "3.48px"');
  });

  it("writes what it read: props, defaults, the states code shows and where the component is", async () => {
    const dir = scratch();
    await run(dir, "generate src/Button/Button.tsx");
    expect(existsSync(path.join(dir, "contracts/badge.contract.json"))).toBe(false);
    const button = contract(dir, "button");
    // Hover and a press change the fill in the styles, and focus draws a ring, which is an outline.
    expect(button).toMatchObject({ contract: 1, id: "ui.button", name: "Button", states: ["hover", "active", "focus-visible", "disabled"] });
    expect(button.bindings).toEqual({ code: { file: BUTTON, export: "Button" } });
    expect(button.props.map((p) => [p.name, p.default])).toEqual([
      ["variant", "primary"],
      ["size", "md"],
      ["fullWidth", false],
      ["aria-label", ""],
      ["children", "Children"],
    ]);
    expect(button.props[1]).toEqual({
      name: "size",
      type: { enum: ["sm", "md", "lg"] },
      default: "md",
      bindings: { figma: { kind: "VARIANT", property: "Size" }, code: { prop: "size" } },
    });
    expect(button.props[3]).toMatchObject({ visual: false, bindings: { figma: { kind: "TEXT", property: "Aria label" } } });
  });

  it("writes how it looks: parts with their styles as tokens, and a rule for what an option or a state changes", async () => {
    const dir = scratch();
    const made = await run(dir, "generate src/Button/Button.tsx");
    const button = contract(dir, "button");
    expect(button.anatomy).toMatchObject({
      root: {
        styles: {
          "flex-direction": "row", "justify-content": "center", "align-items": "center", gap: "{space-2}", "padding-top": "{space-2}", "padding-right": "{space-4}", "padding-bottom": "{space-2}", "padding-left": "{space-4}",
          "background-color": "{color-action-primary-bg}", ...Object.fromEntries(WIDTHS.map((field) => [field, "1px"])), ...Object.fromEntries(RADII.map((field) => [field, "{radius-md}"])),
        },
        parts: {
          children: {
            text: { prop: "children" },
            styles: { color: "{color-action-primary-fg}", "font-family": "{font-family-body}", "font-size": "{font-size-sm}", "font-weight": "{font-weight-medium}", "line-height": "{line-height-normal}" },
            bindings: { code: { selector: "span" } },
          },
        },
      },
    });
    expect(button.when!.map((rule) => rule.if)).toEqual([
      { size: "sm" }, { size: "lg" }, { fullWidth: "true" }, { variant: "secondary" }, { variant: "ghost" }, { state: "disabled" },
      { variant: "primary", state: "hover" }, { variant: "primary", state: "active" }, { variant: "secondary", state: "hover" }, { variant: "secondary", state: "active" },
      { variant: "ghost", state: "hover" }, { variant: "ghost", state: "active" }, { state: "focus-visible" },
    ]);
    expect(button.when![0]!.set).toEqual({
      root: { "padding-top": "{space-1}", "padding-right": "{space-3}", "padding-bottom": "{space-1}", "padding-left": "{space-3}" },
      children: { "line-height": "{line-height-tight}" },
    });
    expect(button.when![6]!.set).toEqual({ root: { "background-color": "{color-action-primary-bg-hover}" } });
    // What code shows and the look does not carry is said by name, never dropped.
    expect(button.when!.at(-1)!.set).toEqual({ root: { "outline-width": "2px", "outline-color": "{color-focus-ring}", "outline-offset": "2px" } });
    // A true/false prop that changes the look is a variant in Figma, and what it changes is a rule.
    expect(button.props.find((prop) => prop.name === "fullWidth")!.bindings!.figma).toEqual({ kind: "VARIANT", property: "Full width" });
    // Where it fills it is shown at the width the setup file declares (0050).
    expect(button.when![2]!.set).toEqual({ root: { width: "fill", "shown-width": "320px" } });
    expect(made.text).not.toContain("fullWidth:");
  });

  it("gives a part to every element, and ties one to the true/false prop that shows it", async () => {
    const dir = scratch();
    await run(dir, "generate src/Alert/Alert.tsx");
    const { root } = contract(dir, "alert").anatomy!;
    expect(Object.keys(root.parts!)).toEqual(["svg", "div", "button"]);
    // The icon is one drawing, not a box for each of its shapes. What follows the text color says so, and takes the tone's color as a token.
    expect(root.parts!.svg).toEqual({
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.5px" stroke-linecap="round"/><path d="M8 7.25v3.5M8 5.25v.5" fill="none" stroke="currentColor" stroke-width="1.5px" stroke-linecap="round"/></svg>',
      // It stands in the flow and is not dimmed. What is at rest is left unsaid.
      styles: { color: "{color-info-fg}", width: "{space-4}", height: "{space-4}" },
      bindings: { code: { selector: "svg" } },
    });
    expect(Object.keys(root.parts!.div!.parts!)).toEqual(["title", "children", "p"]);
    // The title's words and the note beside them stand in one line: a box that is a row on the baseline, with a text for the words, which still show the prop,
    // and a text for the note. The room of the space between them is the row's gap, as wide as a space is in the title's font.
    const title = root.parts!.div!.parts!.title!;
    expect(title).toMatchObject({ styles: { "flex-direction": "row", "align-items": "baseline" }, parts: { "title-text": { text: { prop: "title" } }, span: { text: "now", bindings: { code: { selector: "span" } } } } });
    expect([Object.keys(title.parts!), /^\d\.\d+px$/.test(title.styles!.gap!)]).toEqual([["title-text", "span"], true]);
    // A sentence with a key in it is one text with all its words. The key's own styles are not carried, and a line says so.
    expect(root.parts!.div!.parts!.p).toMatchObject({ text: "Press Esc to dismiss.", visible: { prop: "dismissible" } });
    expect(root.parts!.button).toMatchObject({ visible: { prop: "dismissible" }, parts: { "button-text": { text: "×" } }, bindings: { code: { selector: "button" } } });
    // The close button takes the system's font from the alert around it.
    expect(root.parts!.button!.parts!["button-text"]!.styles!["font-family"]).toBe("{font-family-body}");
  });

  // Seen on the first real system (Stage 4): 22 files export a component named Root, and only the first got a contract.
  it("gives a component the name it is told, where its export's name says too little", async () => {
    const dir = scratch({ "src/Menu/Menu.tsx": "export function Root({ label }: { label: string }) {\n  return <ul>{label}</ul>;\n}\nexport function Item({ label }: { label: string }) {\n  return <li>{label}</li>;\n}\n" });
    const first = await run(dir, "generate src/Menu/Menu.tsx#Root=MenuRoot src/Menu/Menu.tsx#Item");
    expect(first.text).toContain("wrote contracts/menu-root.contract.json");
    expect(first.text).toContain("wrote contracts/item.contract.json");
    expect(JSON.parse(file(dir, "contracts/menu-root.contract.json"))).toMatchObject({ id: "ui.menu-root", name: "MenuRoot", bindings: { code: { file: "src/Menu/Menu.tsx", export: "Root" } } });
    // The name is asked for once: the contract holds it, and the component is found again by its file and its export.
    const again = await run(dir, "generate src/Menu/Menu.tsx#Root=Other src/Menu/Menu.tsx#Item=x-1 src/Button/Button.tsx#Button=");
    expect(again.text).toContain("src/Menu/Menu.tsx: already has a contract (contracts/menu-root.contract.json)");
    expect(again.text).toContain('src/Menu/Menu.tsx#Item=x-1: "x-1" is no name for a component: letters and digits, a letter first');
    expect(again.text).toContain('src/Button/Button.tsx#Button=: "" is no name for a component: letters and digits, a letter first');
    expect(existsSync(path.join(dir, "contracts/other.contract.json"))).toBe(false);
  });

  it("leaves an existing contract alone, and says why a file is skipped", async () => {
    const dir = scratch();
    await run(dir, "generate");
    const before = file(dir, "contracts/button.contract.json");
    const again = await run(dir, "generate src/Button/Button.tsx src/index.ts");
    expect(again.text).toContain("src/Button/Button.tsx: already has a contract (contracts/button.contract.json)");
    expect(again.text).toContain('src/index.ts: no export named "index" and no default export');
    expect(again.code).toBe(1);
    expect(file(dir, "contracts/button.contract.json")).toBe(before);
  });

  it("refuses a component whose name gives no file name, by its name and with the reason, as it does for a set in Figma: one check for every path", async () => {
    // Two components named in another script. Neither gets the hidden file .contract.json, and the second is not refused as already there.
    const dir = scratch({ "src/K/K.tsx": "export function \u041a\u043d\u043e\u043f\u043a\u0430() {\n  return <div />;\n}\nexport function \u0417\u043d\u0430\u043a() {\n  return <div />;\n}\n" });
    const said = await run(dir, "generate src/K/K.tsx#\u041a\u043d\u043e\u043f\u043a\u0430 src/K/K.tsx#\u0417\u043d\u0430\u043a");
    expect([said.code, existsSync(path.join(dir, "contracts"))]).toEqual([1, false]);
    expect(said.text.split("\n").slice(0, 2)).toEqual(["\u041a\u043d\u043e\u043f\u043a\u0430", "\u0417\u043d\u0430\u043a"].map((name) => `src/K/K.tsx: the component's name, "${name}", gives no file name: it has no letter or digit a contract's file can be named with. Nothing is written for it.`));
  });

  it("does not count a component that already has a contract as a failure", async () => {
    const dir = scratch();
    await run(dir, "generate src/Button/Button.tsx");
    const rest = await run(dir, "generate");
    expect(rest.code).toBe(0);
    expect(rest.text).toContain("1 of 4 components already has a contract and is left alone.");
    expect(rest.text).not.toContain("src/Button/Button.tsx: already has a contract");
    const none = await run(dir, "generate");
    expect(none.code).toBe(0);
    expect(none.text).toBe("4 of 4 components already have a contract and are left alone.\nNothing to generate.");
    expect((await run(dir, "generate src/Button/Button.tsx")).code).toBe(0);
  });

  it("fills a contract again after its file was deleted, whatever was agreed before", async () => {
    const dir = scratch();
    await run(dir, "generate src/Badge/Badge.tsx");
    rmSync(path.join(dir, "contracts/badge.contract.json"));
    expect((await run(dir, "generate src/Badge/Badge.tsx")).code).toBe(0);
    expect(contract(dir, "badge").props.map((p) => p.name)).toEqual(["tone", "size", "children"]);
  });
});

describe("what dsc prints", () => {
  it("names the sides that disagreed in a settled row, and never two that made the same change as in conflict with each other", () => {
    const row = (values: Record<string, string>, ...settled: ("contract" | "code" | "figma")[]) => between({ settled, values });
    // Each pair that disagrees.
    expect([row({ contract: "a", code: "b" }, "contract", "code"), row({ contract: "a", figma: "b" }, "contract", "figma"), row({ code: "a", figma: "b" }, "code", "figma")])
      .toEqual(["Conflict between the contract and code", "Conflict between the contract and Figma", "Conflict between code and Figma"]);
    // Two that agree against the third, whichever the third is.
    expect([row({ contract: "a", code: "a", figma: "b" }, "contract", "code", "figma"), row({ contract: "b", code: "a", figma: "a" }, "contract", "code", "figma"), row({ contract: "a", code: "b", figma: "a" }, "contract", "code", "figma")])
      .toEqual(["Conflict between the contract and code, which agree, and Figma", "Conflict between the contract and code and Figma, which agree", "Conflict between the contract and Figma, which agree, and code"]);
    // Sides that made the same change to this fact, and one side alone: the conflict is over another fact of the prop. One that has it against one that does not is a conflict.
    expect([row({ code: "a", figma: "a" }, "code", "figma"), row({ contract: "a", code: "a" }, "contract", "code"), row({ figma: "a" }, "figma"), row({ code: "a" }, "code", "figma")])
      .toEqual(["Part of a prop in conflict", "Part of a prop in conflict", "Part of a prop in conflict", "Conflict between code and Figma"]);
  });

  it("has no control character from a name in it, and stops at a component file outside the setup file's folder", async () => {
    // A name can carry the codes a terminal obeys. One place prints every line, and there each becomes "?".
    const dir = scratch();
    await run(dir, "generate src/Badge/Badge.tsx");
    change(dir, "contracts/badge.contract.json", '"name": "Badge"', '"name": "Bad\\u001b[31mge\\u202egnp.exe\\u2066"');
    const said = await run(dir, "status");
    // The marks that turn text around go the same way: a name must not make a printed line read as another.
    expect([/[\u001b\u202e\u2066]/.test(said.text), said.text.includes("Bad?[31mge?gnp.exe?")]).toEqual([false, true]);
    // A path is held to the folder after it is resolved, not by how it starts. This one starts inside and ends beside the folder.
    const beside = `beside-${path.basename(dir)}`;
    cpSync(path.join(dir, "src/Badge"), path.join(dir, "..", beside), { recursive: true });
    writeFileSync(path.join(dir, "tsconfig.json"), file(dir, "tsconfig.json").replace('"include": ["src"]', `"include": ["src", "../${beside}"]`));
    change(dir, "contracts/badge.contract.json", '"file": "src/Badge/Badge.tsx"', `"file": "src/../../${beside}/Badge.tsx"`);
    const outside = await run(dir, "status");
    rmSync(path.join(dir, "..", beside), { recursive: true });
    expect(outside.text).toContain(`src/../../${beside}/Badge.tsx (bindings.code in contracts/badge.contract.json) is outside the folder of dsc.config.json. A contract names a file inside it.`);
  });
});

describe("dsc sync --prefer", () => {
  it("takes one of the three sides, and only with sync", async () => {
    const dir = scratch();
    const nobody = await run(dir, "sync --prefer design");
    expect([nobody.code, nobody.text]).toEqual([2, "--prefer design: name the side that settles a conflict, contract, code or figma."]);
    const status = await run(dir, "status --prefer figma");
    expect([status.code, status.text]).toEqual([2, "--prefer goes with dsc sync: status writes nothing a conflict could wait for."]);
  });
});

describe("dsc check", () => {
  it("does not call it agreement when nothing was compared", async () => {
    const dir = scratch();
    await run(dir, "generate src/Badge/Badge.tsx");
    change(dir, "contracts/badge.contract.json", '"code": { "file"', '"kode": { "file"');
    const check = await run(dir, "check");
    expect(check.code).toBe(1);
    expect(check.text).toContain("Nothing was compared for it: code was not read (the contract names no component in code); Figma was not read (dsc check compares code with the contracts).");
    expect(check.text).not.toContain("in agreement");
  });

  it("passes when code matches the contracts, and fails by name when it does not", async () => {
    const dir = scratch();
    await run(dir, "generate");
    const ok = await run(dir, "check");
    expect(ok.code).toBe(0);
    expect(ok.text).toContain("4 components: all in agreement");
    // The look counts fact by fact: 4 tones of four boxes, five texts and a drawing for Alert, 10 combinations of a box, its dot and a text for Badge.
    expect(ok.text).toContain("p: its words have elements in them, whose own styles are not carried (kbd)");
    expect(ok.text).toContain(`Facts\n  Alert: 0 differ, ${16 + 4 * (4 * B + 5 * T + ICON_FIELDS.length)} match, 1 can't compare\n  Badge: 0 differ, ${15 + 10 * (2 * B + T)} match, 1 can't compare\n`);
    change(dir, BUTTON, '"sm" | "md" | "lg"', '"sm" | "md" | "lg" | "xl"');
    const bad = await run(dir, "check");
    expect(bad.code).toBe(1);
    expect(bad.text).toContain('option "xl" of size: only in code');
    expect(bad.text).toContain("4 components: 1 with differences");
  });
});

describe("dsc sync without Figma", () => {
  it("shows what it would do, and writes only with --apply", async () => {
    const dir = scratch();
    await run(dir, "generate");
    change(dir, BUTTON, '"sm" | "md" | "lg"', '"sm" | "md" | "lg" | "xl"');
    const before = file(dir, "contracts/button.contract.json");
    const dry = await run(dir, "sync");
    expect(dry.code).toBe(1);
    expect(dry.text).toContain("Figma was not read: figma.file in dsc.config.json is empty");
    expect(dry.text).toContain("Nothing was written. Run dsc sync --apply to write these changes.");
    expect(file(dir, "contracts/button.contract.json")).toBe(before);

    const applied = await run(dir, "sync --apply");
    expect(applied.code).toBe(0);
    expect(applied.text).toContain("wrote contracts/button.contract.json");
    expect(contract(dir, "button").props[1]!.type).toEqual({ enum: ["sm", "md", "lg", "xl"] });
    expect(JSON.parse(file(dir, "contracts/.base/button.json")).facts["props/size/options/xl"]).toBe(true);
  });

  it("treats an option taken out of code as a removal, and holds it until deleting is allowed", async () => {
    const dir = scratch();
    await run(dir, "generate");
    change(dir, BUTTON, ' | "ghost"', "");
    const held = await run(dir, "sync --apply");
    expect(held.code).toBe(1);
    expect(held.text).toContain('option "ghost" of variant: only in the contract. Removed in code;');
    expect(held.text).toContain("--allow-delete");
    expect(contract(dir, "button").props[0]!.type).toEqual({ enum: ["primary", "secondary", "ghost"] });
    const gone = await run(dir, "sync --apply --allow-delete");
    expect(gone.code).toBe(0);
    expect(contract(dir, "button").props[0]!.type).toEqual({ enum: ["primary", "secondary"] });
  });

  it("keeps what a person wrote in the contract when it merges a change in", async () => {
    const dir = scratch();
    await run(dir, "generate");
    change(dir, "contracts/button.contract.json", '"name": "Button",', '"name": "Button",\n  "description": "Starts an action.",\n  "owner": "design-systems",');
    change(dir, BUTTON, 'size = "md"', 'size = "lg"');
    expect((await run(dir, "sync --apply")).code).toBe(0);
    const button = contract(dir, "button") as unknown as Record<string, unknown>;
    expect(button).toMatchObject({ description: "Starts an action.", owner: "design-systems" });
    expect(contract(dir, "button").props[1]!.default).toBe("lg");
  });

  it("says so when the sides agree but that was never recorded", async () => {
    const dir = scratch();
    await run(dir, "generate");
    // A person makes the same change in code and in the contract by hand.
    change(dir, BUTTON, 'size = "md"', 'size = "lg"');
    change(dir, "contracts/button.contract.json", '"default": "md"', '"default": "lg"');
    const status = await run(dir, "status");
    expect(status.code).toBe(1);
    expect(status.text).toContain("  Button\n    What the sides agree on now is not recorded yet. Run dsc sync --apply to record it.");
    expect((await run(dir, "sync")).text).toContain("Run dsc sync --apply to write these changes.");
    const applied = await run(dir, "sync --apply");
    expect(applied.code).toBe(0);
    expect(applied.text).toContain("recorded what the sides agree on (contracts/.base/button.json)");
    expect((await run(dir, "status")).code).toBe(0);
  });

  it("reports a contract it cannot read first, and still handles the others", async () => {
    const dir = scratch();
    await run(dir, "generate");
    change(dir, "contracts/badge.contract.json", '"contract": 1', '"contract": 2');
    change(dir, "contracts/toast.contract.json", "src/Toast/Toast.tsx", "src/Toast/Gone.tsx");
    const status = await run(dir, "status");
    expect(status.code).toBe(1);
    const attention = status.text.indexOf("Needs attention");
    expect(attention).toBeGreaterThan(-1);
    expect(status.text.indexOf("contract: must be 1")).toBeGreaterThan(attention);
    expect(status.text).toContain("src/Toast/Gone.tsx is missing");
    expect(status.text).toContain("4 components: 2 blocked");
  });
});

describe("dsc", () => {
  it("says so when there are no contracts yet, and does not call that agreement", async () => {
    const dir = scratch();
    for (const command of ["status", "check", "sync"]) {
      const empty = await run(dir, command);
      expect(empty.code).toBe(1);
      expect(empty.text).toBe("There are no contracts in contracts/ yet. dsc generate writes one for each component.");
    }
    // It does not wait for the plugin when there is nothing to compare.
    withFigma(dir);
    let asked = false;
    const connect = async (): Promise<never> => {
      asked = true;
      throw new Error("not reached");
    };
    expect(await main(["status"], { cwd: dir, out: () => {}, connect })).toBe(1);
    expect(asked).toBe(false);
  });

  it("explains itself when it is asked for something it does not do", async () => {
    const dir = scratch();
    const unknown = await run(dir, "frobnicate");
    expect(unknown.code).toBe(2);
    expect(unknown.text).toContain("dsc generate");
    const empty = scratch();
    rmSync(path.join(empty, "dsc.config.json"));
    const nowhere = await run(empty, "status");
    expect(nowhere.code).toBe(2);
    expect(nowhere.text).toContain("no dsc.config.json");
    const nobody = await run(dir, "status Nope");
    expect(nobody.code).toBe(2);
    expect(nobody.text).toContain('no contract matches "Nope"');
  });

  it("takes a stylesheet named by a pattern as the files it finds, and stops where it finds none (0071)", async () => {
    const dir = scratch({ "built/assets/index-Ab12.css": ".a { color: red; }\n", "built/assets/extra-Cd34.css": ".b { color: blue; }\n" });
    const setup = JSON.parse(file(dir, "dsc.config.json"));
    const withStyles = (styles: string[]) => writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, styles } }));
    withStyles(["src/tokens.css", "built/assets/*.css"]);
    expect(loadConfig(dir).code.styles).toEqual(["src/tokens.css", "built/assets/extra-Cd34.css", "built/assets/index-Ab12.css"]);
    withStyles(["src/tokens.css", "built/assets/main-*.css"]);
    const stopped = await run(dir, "status");
    expect([stopped.code, stopped.text]).toEqual([2, expect.stringContaining('code.styles: "built/assets/main-*.css" finds no file')]);
  });

  it("takes a stylesheet git passes over for one a build made, where git does not pass over the folder itself (0073)", () => {
    const dir = scratch({ "built/assets/index-Ab12.css": ".a { color: red; }\n", "node_modules/kit/tokens.css": ":root { --a: 1px; }\n", ".gitignore": "built\nnode_modules\n" });
    const setup = JSON.parse(file(dir, "dsc.config.json"));
    // A package's stylesheet is no build of the project's (0401).
    writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, styles: ["src/tokens.css", "node_modules/kit/tokens.css", "built/assets/*.css"] } }));
    // The scratch folder is in a folder the repo's git passes over whole: nothing in it is taken for built.
    expect(loadConfig(dir).code.built).toEqual([]);
    execFileSync("git", ["init", "-q", dir]);
    expect(loadConfig(dir).code.built).toEqual(["built/assets/index-Ab12.css"]);
  });

  it("writes no contract for a component that does not render, and writes it once it does (0075)", async () => {
    const dir = scratch({ "src/Needy/Needy.tsx": `export function Needy({ tone = "calm" }: { tone?: "calm" | "loud" }) {\n  return <p style={{ margin: 0 }} data-tone={tone} data-at={PACKAGE_VERSION}>one</p>;\n}\n` });
    const first = await run(dir, "generate src/Needy/Needy.tsx");
    expect(first.code).toBe(1);
    expect(first.text).toContain("Needy: no contract is written for it: Needy could not be rendered: PACKAGE_VERSION is not defined. If your build puts a value there, name it under code.define in dsc.config.json. Put that right and run dsc generate again.");
    expect(existsSync(path.join(dir, "contracts/needy.contract.json"))).toBe(false);
    const setup = JSON.parse(file(dir, "dsc.config.json"));
    writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, define: { PACKAGE_VERSION: "1.2.3" } } }));
    const second = await run(dir, "generate src/Needy/Needy.tsx");
    expect([second.code, existsSync(path.join(dir, "contracts/needy.contract.json"))]).toEqual([0, true]);
  });

  it("mounts a component with the value the setup file gives an attribute, a picture file as the picture itself, and gives it to no component that does not declare it (0092)", async () => {
    const part = (name: string, props: string, body: string) => ({ [`src/${name}/${name}.module.css`]: ".root { display: block; width: 40px; height: 40px; }\n", [`src/${name}/${name}.tsx`]: `import styles from "./${name}.module.css";\nexport function ${name}(${props}) {\n  return ${body};\n}\n` });
    const dir = scratch({
      ...part("Face", "{ src, title, ...rest }: { src?: string; title?: string }", "<img className={styles.root} src={src} title={title} {...rest} />"),
      // It takes whatever it is given through to its element, and declares neither prop.
      ...part("Plain", "props: { on?: boolean }", '<img className={styles.root} {...(props as object)} data-on={props.on} />'),
    });
    cpSync(path.join(dir, "src/Alert/pattern.png"), path.join(dir, "src/face.png"));
    const setup = JSON.parse(file(dir, "dsc.config.json"));
    const withSamples = (samples: unknown) => writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, attributes: ["title"], samples } }));
    withSamples({ src: "src/face.png", title: "A face" });
    expect([loadConfig(dir).code.samples, loadConfig(dir).code.attributes, loadConfig(scratch()).code.samples]).toEqual([{ src: "src/face.png", title: "A face" }, ["title", "src"], {}]);
    const made = await run(dir, "generate src/Face/Face.tsx src/Plain/Plain.tsx");
    const hash = createHash("sha1").update(readFileSync(path.join(dir, "src/face.png"))).digest("hex");
    const NONE = "root: its picture is no file of the bundle, and is not carried";
    // What the report says is not carried of one component: the lines under its name.
    const lost = (name: string) => (made.text.slice(made.text.indexOf("Not carried")).split(`\n  ${name}\n`)[1] ?? "").split(/\n {2}(?! )/)[0]!;
    expect([made.code, contract(dir, "face").anatomy!.root.styles!["background-image"], lost("Face").includes(NONE), lost("Plain").includes(NONE)]).toEqual([0, `url(src/face.png#${hash}) cover`, false, true]);
    expect(lost("Face")).toContain("src: an attribute (code.attributes in the setup file), which only code can express");
    withSamples({ src: 1 });
    const stopped = await run(dir, "status");
    expect([stopped.code, stopped.text]).toEqual([2, expect.stringContaining("code.samples: must be a table from a prop's name to the text it is mounted with")]);
  });

  it("bundles a component with the build steps the setup file names, and says a script of them that cannot be used by its name (0093)", async () => {
    // A stylesheet in a form of the project's own: its build step makes a CSS Module of it.
    const dir = scratch({
      "src/Chip/Chip.paint": "root: accent\n",
      "src/paint.d.ts": 'declare module "*.paint" {\n  const styles: Record<string, string>;\n  export default styles;\n}\n',
      "src/Chip/Chip.tsx": 'import styles from "./Chip.paint";\nexport function Chip() {\n  return <div className={styles.root} />;\n}\n',
      "build/steps.mjs": 'import { readFileSync } from "node:fs";\nconst paint = { name: "paint", setup: (hooks) => hooks.onLoad({ filter: /\\.paint$/ }, (args) => ({ loader: "local-css", contents: readFileSync(args.path, "utf8").replace(/(\\w+): accent/, ".$1 { width: 40px; height: 40px; background: rgb(1, 2, 3); }") })) };\nexport default [paint];\n',
      "build/none.mjs": "export default { name: 'alone' };\n",
      // A component that imports a script the bundler cannot read: types written in a .js file.
      "src/Typed/Typed.tsx": 'import { label } from "./words.js";\nexport function Typed() {\n  return <b>{label}</b>;\n}\n',
      "src/Typed/words.js": 'export const label = "a";\nconst other = (word: string) => word;\n',
    });
    const setup = JSON.parse(file(dir, "dsc.config.json"));
    const withPlugins = (plugins: unknown) => writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, plugins } }));
    const bare = await run(dir, "generate src/Chip/Chip.tsx");
    // What the bundle could not build says the key that puts it right, and names the file and the line where that is not the component's (0126).
    expect([bare.code, bare.text, existsSync(path.join(dir, "contracts/chip.contract.json"))]).toEqual([1, expect.stringContaining('No loader is configured for ".paint" files: src/Chip/Chip.paint. If your build changes such files before a browser sees them (Sass, Less), name a script with its steps under code.plugins in dsc.config.json'), false]);
    expect((await run(dir, "generate src/Typed/Typed.tsx")).text).toContain('src/Typed/Typed.tsx: src/Typed/words.js:2: Expected ")" but found ":"');
    withPlugins("build/none.mjs");
    const none = await run(dir, "generate src/Chip/Chip.tsx");
    expect([none.code, none.text]).toEqual([1, expect.stringContaining("build/none.mjs (code.plugins in dsc.config.json) does not export a list of plugins as its default")]);
    withPlugins("build/steps.mjs");
    expect([loadConfig(dir).code.plugins, loadConfig(scratch()).code.plugins]).toEqual(["build/steps.mjs", undefined]);
    const made = await run(dir, "generate src/Chip/Chip.tsx");
    expect([made.code, contract(dir, "chip").anatomy!.root.styles!["background-color"]]).toEqual([0, "#010203"]);
    withPlugins("build/gone.mjs");
    const stopped = await run(dir, "status");
    expect([stopped.code, stopped.text]).toEqual([2, expect.stringContaining("code.plugins: build/gone.mjs is not a file in the setup file's folder. It is the script that exports your build's plugins")]);
  });

  it("finds a folder's index that ends in .mjs, as the project's own build does (0150)", async () => {
    // A folder of scripts a tool wrote into the project: its index ends in .mjs, with its types beside it.
    const dir = scratch({
      "src/made/index.mjs": 'export const tone = "rgb(1, 2, 3)";\n',
      "src/made/index.d.ts": "export declare const tone: string;\n",
      "src/Dot/Dot.tsx": 'import { tone } from "../made";\nexport function Dot() {\n  return <div style={{ width: 8, height: 8, background: tone }} />;\n}\n',
    });
    const made = await run(dir, "generate src/Dot/Dot.tsx");
    expect([made.code, made.text.includes("Could not resolve"), contract(dir, "dot").anatomy?.root.styles?.["background-color"]]).toEqual([0, false, "#010203"]);
  });

  it("takes the values a build puts in as the setup file says them, and stops at a name that is none (0074)", async () => {
    const dir = scratch();
    const setup = JSON.parse(file(dir, "dsc.config.json"));
    const withDefine = (define: unknown) => writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, define } }));
    withDefine({ PACKAGE_VERSION: "1.2.3", __DEV__: false, "import.meta.env.MODE": "test" });
    expect(loadConfig(dir).code.define).toEqual({ PACKAGE_VERSION: '"1.2.3"', __DEV__: "false", "import.meta.env.MODE": '"test"' });
    expect(loadConfig(scratch()).code.define).toEqual({});
    withDefine({ "not a name": 1 });
    const stopped = await run(dir, "status");
    expect([stopped.code, stopped.text]).toEqual([2, expect.stringContaining("code.define: must be a table from a name the code uses to its value")]);
  });

  it("stops at a key the setup file does not have, and names the keys it has there", async () => {
    const dir = scratch();
    const setup = JSON.parse(file(dir, "dsc.config.json"));
    // The names at the top level and not under "figma", a key misspelled under "code", and one unknown under "figma".
    const wrong = { ...setup, naming: { labelCase: "title" }, code: { ...setup.code, style: ["src/tokens.css"], width: "20em" }, figma: { ...setup.figma, stateLabel: {} } };
    writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify(wrong));
    const stopped = await run(dir, "status");
    expect(stopped.code).toBe(2);
    expect(stopped.text).toContain("naming: not a key the setup file has at its top. The keys there are: config, idPrefix, contracts, code, figma");
    expect(stopped.text).toContain('code.style: not a key the setup file has under "code". The keys there are: components, ignore, tsconfig, disabledProp, styles, browser, create, width, wrapper, attributes');
    // The width a component that fills is first shown at is pixels or a token (0050).
    expect(stopped.text).toContain("code.width: must be pixels (such as 320px) or a token (such as {space-80})");
    expect(stopped.text).toContain('figma.stateLabel: not a key the setup file has under "figma". The keys there are: file, page, collection, variables, fonts, labelCase, stateProperty, stateDefault, stateLabels');
    // Which variable stands for which token (0058): names, with one star on each side or on neither.
    const lines = { "Spacing/*": "space-*", "A/*/*": "a-*", "B/*": "b", "C": "c-*", "D/1": "d 1", "E/1": 1 };
    writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, figma: { ...setup.figma, variables: lines } }));
    const named = (await run(dir, "status")).text;
    for (const key of ["A/*/*", "B/*", "C", "D/1", "E/1"]) expect(named).toContain(`figma.variables: "${key}" must name a variable and its token ("Spacing/2": "space-2"), with one * in both or in neither ("Spacing/*": "space-*")`);
    expect(named).not.toContain('"Spacing/*" must');
    // One level down, the labels of the states are keyed by the tool's own names too, and checked the same way.
    writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, figma: { ...setup.figma, stateLabels: { hovered: "Over" } } }));
    expect((await run(dir, "status")).text).toContain('figma.stateLabels: "hovered" is not one of hover, active, focus-visible, disabled');
    // The width is text. A list with one width in it reads as that width once it is made into text, and is no width; nor is a bare number.
    for (const width of [["320px"], [["{space-80}"]], 320]) {
      writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, width } }));
      const listed = await run(dir, "status");
      expect([listed.code, listed.text, width]).toEqual([2, expect.stringContaining("code.width: must be pixels (such as 320px) or a token (such as {space-80})"), width]);
    }
    // What goes around every component (0053) is a file of the project and the name it exports: both, and the file has to be there.
    for (const [wrapper, said] of [["src/Button/Button.tsx", "must be a file and the name"], [["src/Button/Button.tsx#Button"], "must be a file and the name"], ["src/Nowhere.tsx#Theme", "src/Nowhere.tsx is not a file"], ["../x.tsx#Theme", "../x.tsx is not a file"]] as const) {
      writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, wrapper } }));
      const listed = await run(dir, "status");
      expect([listed.code, listed.text]).toEqual([2, expect.stringContaining(`code.wrapper: ${said}`)]);
    }
    // The fixture's own setup file has every key the tool knows of in use somewhere, and none it does not know.
    writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, ignore: [], browser: setup.code.browser ?? "/nowhere" }, figma: { ...setup.figma, stateLabels: { hover: "Hover" } } }));
    expect((await run(dir, "status")).text).not.toContain("not a key");
  });
});
