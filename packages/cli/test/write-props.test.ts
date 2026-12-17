import { readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import type { CodeEdit, Contract } from "@dsc/core";
import { loadProject, readComponent } from "../src/react/read-props";
import { applyEdits, declarationsOf, draftComponent, sheetText } from "../src/react/write-props";
import { cleanup, scratch } from "./scratch";

afterAll(cleanup);
const BUTTON = "src/Button/Button.tsx";
const BADGE = "src/Badge/Badge.tsx";

function edit(file: string, exportName: string, edits: CodeEdit[], dir = scratch()) {
  const text = () => readFileSync(path.join(dir, file), "utf8");
  const before = text();
  const result = applyEdits(loadProject(dir, "tsconfig.json"), file, exportName, ["disabled"], edits);
  return { ...result, before, after: text(), dir };
}

describe("applyEdits", () => {
  it("adds an option where the options are written", () => {
    const r = edit(BUTTON, "Button", [{ kind: "addOption", prop: "size", option: "xl" }]);
    expect(r.after).toContain('size?: "sm" | "md" | "lg" | "xl";');
    expect(r.done).toEqual([`${BUTTON}: added "xl" to size`]);
    expect(r.todo).toEqual([]);
    expect(readComponent(r.project, BUTTON).props[1]!.options).toEqual(["sm", "md", "lg", "xl"]);
  });

  it("follows a type alias to add the option there", () => {
    const r = edit(BADGE, "Badge", [{ kind: "addOption", prop: "tone", option: "brand" }]);
    expect(r.after).toContain('export type BadgeTone = "neutral" | "info" | "success" | "warning" | "danger" | "brand";');
  });

  it("undoes an edit that breaks the type check, and names both places", () => {
    const r = edit(BADGE, "Badge", [{ kind: "addOption", prop: "size", option: "lg" }]);
    expect(r.after).toBe(r.before);
    expect(r.done).toEqual([]);
    expect(r.todo).toHaveLength(1);
    expect(r.todo[0]).toMatch(/^src\/Badge\/Badge\.tsx:5: add "lg" to size\. Not done for you: it breaks src\/Badge\/Badge\.tsx:13: Property 'lg' is missing/);
  });

  it("removes an option, first, middle or last", () => {
    const r = edit("src/Alert/Alert.tsx", "Alert", [
      { kind: "removeOption", prop: "tone", option: "success" },
      { kind: "removeOption", prop: "tone", option: "danger" },
    ]);
    expect(r.after).toContain('tone?: "info" | "warning";');
    expect(r.done).toHaveLength(2);
    const first = edit(BADGE, "Badge", [{ kind: "removeOption", prop: "tone", option: "info" }]);
    expect(first.after).toContain('BadgeTone = "neutral" | "success"');
  });

  it("changes a default, and writes one where there was none", () => {
    const r = edit(BUTTON, "Button", [
      { kind: "setDefault", prop: "size", value: "lg" },
      { kind: "setDefault", prop: "fullWidth", value: true },
      { kind: "setDefault", prop: "aria-label", value: "Close" },
    ]);
    expect(r.after).toContain('  size = "lg",\n');
    expect(r.after).toContain("  fullWidth = true,\n");
    expect(r.after).toContain('  "aria-label": ariaLabel = "Close",\n');
    expect(r.done[0]).toBe(`${BUTTON}: set the default of size to "lg"`);
  });

  it("adds props to the props type, and takes one out again without a trace", () => {
    const added = edit(BUTTON, "Button", [
      { kind: "addProp", prop: "loading", type: "boolean", options: [] },
      { kind: "addProp", prop: "aria-describedby", type: "text", options: [] },
      { kind: "addProp", prop: "tone", type: "enum", options: ["calm", "loud"] },
    ]);
    expect(added.after).toContain(
      '  onClick?: MouseEventHandler<HTMLButtonElement>;\n  loading?: boolean;\n  "aria-describedby"?: string;\n  tone?: "calm" | "loud";\n};',
    );
    expect(added.done[0]).toBe(`${BUTTON}: added prop loading (true/false) to the props type. The component does not use it yet.`);
    const removed = edit(BUTTON, "Button", [
      { kind: "removeProp", prop: "tone" },
      { kind: "removeProp", prop: "aria-describedby" },
      { kind: "removeProp", prop: "loading" },
    ], added.dir);
    expect(removed.after).toBe(added.before);
  });

  it("leaves a prop in place when the component still uses it", () => {
    const r = edit(BUTTON, "Button", [{ kind: "removeProp", prop: "disabled" }]);
    expect(r.after).toBe(r.before);
    expect(r.todo[0]).toMatch(/^src\/Button\/Button\.tsx:8: remove prop disabled\. Not done for you: it breaks src\/Button\/Button\.tsx:19: /);
  });

  it("writes in the file's own style: its quotes, its line ends, and past a comment that ends a line", () => {
    const STYLED = "src/edge/Styled.tsx";
    const lines = ["interface StyledProps {", "  size?: 'sm' | 'md'; // how big", "}", "export function Styled({ size = 'md' }: StyledProps) {", "  return <i data-size={size} />;", "}", ""];
    const edits: CodeEdit[] = [
      { kind: "addOption", prop: "size", option: "lg" },
      { kind: "setDefault", prop: "size", value: "lg" },
      { kind: "addProp", prop: "tone", type: "enum", options: ["calm", "it's loud"] },
    ];
    const r = edit(STYLED, "Styled", edits, scratch({ [STYLED]: lines.join("\r\n") }));
    expect(r.todo).toEqual([]);
    lines.splice(1, 1, "  size?: 'sm' | 'md' | 'lg'; // how big", "  tone?: 'calm' | 'it\\'s loud';");
    lines[4] = "export function Styled({ size = 'lg' }: StyledProps) {";
    expect(r.after).toBe(lines.join("\r\n"));
  });

  it("takes a prop out with its own comments, and leaves the comment of the line above", () => {
    const NOTED = "src/edge/Noted.tsx";
    const text = (middle: string) => `interface NotedProps {\n  size?: "sm" | "md"; // how big\n${middle}}\nexport function Noted({ size = "md" }: NotedProps) {\n  return <i data-size={size} />;\n}\n`;
    const r = edit(NOTED, "Noted", [{ kind: "removeProp", prop: "tone" }], scratch({ [NOTED]: text('  /** How loud. */\n  tone?: "calm" | "loud"; // not used yet\n') }));
    expect(r.todo).toEqual([]);
    expect(r.after).toBe(text(""));
  });

  it("leaves a default alone when it is written in another file", () => {
    const REEXPORT = "src/edge/Reexport.ts";
    const r = edit(REEXPORT, "Badge", [{ kind: "setDefault", prop: "size", value: "sm" }], scratch({ [REEXPORT]: 'export { Badge } from "../Badge/Badge";\n' }));
    expect(r.after).toBe(r.before);
    expect(r.todo).toEqual([`${REEXPORT}: set the default of size to "sm". Not done for you: its default is not written in this file.`]);
  });

  it("passes on what only a person can do, and says why", () => {
    const DIRECT = "src/edge/Direct.tsx";
    const dir = scratch({
      [DIRECT]: `export function Direct(props: { open?: boolean; size?: "sm" | "md" }) {
  return <i data-open={props.open} data-size={props.size} />;
}
`,
    });
    const r = edit(DIRECT, "Direct", [
      { kind: "manual", text: 'rename prop "size" to "scale"' },
      { kind: "setDefault", prop: "open", value: true },
      { kind: "removeOption", prop: "size", option: "xl" },
      { kind: "addProp", prop: "wide", type: "boolean", options: [] },
    ], dir);
    expect(r.todo).toEqual([
      `${DIRECT}: rename prop "size" to "scale"`,
      `${DIRECT}: set the default of open to true. Not done for you: the component does not take "open" apart in its parameters, so there is no default to change.`,
      `${DIRECT}: remove "xl" from size. Not done for you: that option is not written in this file.`,
    ]);
    expect(r.after).toContain('props: { open?: boolean; size?: "sm" | "md"; wide?: boolean }');
  });
});

describe("the text of a new component", () => {
  const how = { template: "t", file: "src/{Name}.tsx", box: "div", text: "span" };
  const template = "export type {{Name}}Props = {\n  {{props}}\n};\n\nexport function {{Name}}({\n  {{params}}\n}: {{Name}}Props) {\n  return (\n    {{markup}}\n  );\n}\n";
  const card: Contract = {
    contract: 1, id: "ui.trial-card", name: "Trial card", bindings: {}, states: ["hover", "disabled"],
    props: [
      { name: "tone", type: { enum: ["plain", "loud"] }, default: "plain" },
      { name: "fullWidth", type: "boolean", default: false },
      { name: "aria-label", type: "text", default: "" },
      { name: "title", type: "text", default: "Title" },
      { name: "closable", type: "boolean", default: true },
      { name: "kind", type: { enum: ["a", "b"] } },
    ],
    anatomy: { root: { parts: {
      icon: { svg: '<svg viewBox="0 0 8 8" aria-hidden="true"><path d="M0 0h8" stroke-width="2" stroke-linecap="round" xlink:href="#a"/></svg>' },
      body: { parts: { title: { text: { prop: "title" } }, note: { text: 'Say "hi" {now}' } } },
      close: { visible: { prop: "closable" }, parts: { "close-text": { text: "×" } } },
    } } },
  };

  it("fills the template's four places: the name, the props, the parameters and the elements", () => {
    const draft = draftComponent(template, card, how, "disabled");
    if (typeof draft === "string") throw new Error(draft);
    expect(draft.text).toBe([
      "export type TrialCardProps = {",
      '  tone?: "plain" | "loud";',
      "  fullWidth?: boolean;",
      '  "aria-label"?: string;',
      "  title?: string;",
      "  closable?: boolean;",
      // A prop with no default in the contract has none in code, and is not optional.
      '  kind: "a" | "b";',
      // The disabled state is the prop the setup file declares for it.
      "  disabled?: boolean;",
      "};",
      "",
      "export function TrialCard({",
      '  tone = "plain",',
      "  fullWidth = false,",
      // A name that is no identifier is taken under another one.
      '  "aria-label": ariaLabel = "",',
      '  title = "Title",',
      "  closable = true,",
      "  kind,",
      "  disabled = false,",
      "}: TrialCardProps) {",
      "  return (",
      // Each enum and true/false prop is on the root, its name in kebab-case. A text prop is not.
      '    <div data-scope="TrialCard" data-part="root" data-tone={tone} data-full-width={fullWidth} data-closable={closable} data-kind={kind} data-disabled={disabled}>',
      // A drawing is its markup, with its mark, and JSX's names for its attributes (0082).
      '      <svg data-scope="TrialCard" data-part="icon" viewBox="0 0 8 8" aria-hidden="true"><path d="M0 0h8" strokeWidth="2" strokeLinecap="round" xlinkHref="#a"/></svg>',
      '      <div data-scope="TrialCard" data-part="body">',
      '        <span data-scope="TrialCard" data-part="title">{title}</span>',
      // A text's own words are written as a string, so braces and quotes in them stay words.
      '        <span data-scope="TrialCard" data-part="note">{"Say \\"hi\\" {now}"}</span>',
      "      </div>",
      // A part that a true/false prop shows is there only when the prop is true.
      "      {closable ? (",
      '        <div data-scope="TrialCard" data-part="close">',
      '          <span data-scope="TrialCard" data-part="close-text">{"×"}</span>',
      "        </div>",
      "      ) : null}",
      "    </div>",
      "  );",
      "}",
      "",
    ].join("\n"));
    expect([draft.name, [...draft.selectors]]).toEqual(["TrialCard", [["icon", '[data-scope="TrialCard"][data-part="icon"]'], ["body", '[data-scope="TrialCard"][data-part="body"]'], ["title", '[data-scope="TrialCard"][data-part="title"]'], ["note", '[data-scope="TrialCard"][data-part="note"]'], ["close", '[data-scope="TrialCard"][data-part="close"]'], ["close-text", '[data-scope="TrialCard"][data-part="close-text"]']]]);
    expect(draft.left).toEqual([]);
    // A part that a prop shows, and one option always: either brings it (0216).
    const always = draftComponent(template, { ...card, anatomy: { root: { parts: { close: { ...card.anatomy!.root.parts!.close!, visible: { prop: "closable", always: { tone: ["loud"] } } } } } } }, how, "disabled");
    expect(typeof always === "string" ? always : always.text).toContain('{(closable || tone === "loud") ? (');
    // A true/false prop that is drawn as variants is asked as it is (0232).
    const inset = (option: string) => draftComponent(template, { ...card, props: [...card.props, { name: "inset", type: "boolean", default: false, bindings: { figma: { property: "Inset", kind: "VARIANT" } } }], anatomy: { root: { parts: { close: { ...card.anatomy!.root.parts!.close!, visible: { prop: "closable", always: { inset: [option] } } } } } } }, how, "disabled");
    const drafted = [inset("true"), inset("false")].map((one) => (typeof one === "string" ? one : one.text));
    expect(drafted[0]).toContain("{(closable || inset) ? (");
    expect(drafted[1]).toContain("{(closable || !inset) ? (");
    // A drawing whose markup has a style of its own gets no element. It is named, with the mark a person gives the element: the contract finds it by that mark, and until then by nothing.
    const styled = draftComponent(template, { ...card, anatomy: { root: { parts: { icon: { svg: '<svg><mask style="mask-type:alpha"/></svg>' } } } } }, how, "disabled");
    expect(typeof styled === "string" ? styled : styled.left).toEqual(['icon: its drawing has a style or a class of its own in its markup, and is not written into a new component. Add it by hand, as an element with data-scope="TrialCard" data-part="icon"']);
  });

  it("quotes a part's name where it is written, so that no name ends its attribute", () => {
    // Contracts are checked for this before the writer sees them. The writer quotes all the same: one without the other is not enough.
    const hostile = 'x" data-y={(() => { /* any JavaScript */ return ""; })()} data-z="';
    const draft = draftComponent(template, { ...card, anatomy: { root: { parts: { [hostile]: { text: "hi" } } } } }, how, "disabled");
    if (typeof draft === "string") throw new Error(draft);
    expect(draft.text).toContain(`<span data-scope="TrialCard" data-part={${JSON.stringify(hostile)}}>{"hi"}</span>`);
    expect(draft.text).not.toContain('data-part="x" data-y=');
  });

  it("fills each place of the template once, from the template alone: a place's name in the contract's own text stays as it is", () => {
    // A part's words, an option and a default each hold the names of the template's places.
    const sly: Contract = {
      ...card,
      props: [{ name: "kind", type: { enum: ["{{markup}}", "{{Name}}"] }, default: "{{Name}}" }, { name: "title", type: "text", default: "{{params}} {{props}}" }],
      anatomy: { root: { parts: { note: { text: "{{markup}} of {{Name}}" }, title: { text: { prop: "title" } } } } },
    };
    const draft = draftComponent(template, sly, how, "disabled");
    if (typeof draft === "string") throw new Error(draft);
    expect(draft.text.split("\n").filter((line) => line.includes("{{"))).toEqual([
      '  kind?: "{{markup}}" | "{{Name}}";',
      '  kind = "{{Name}}",',
      '  title = "{{params}} {{props}}",',
      '      <span data-scope="TrialCard" data-part="note">{"{{markup}} of {{Name}}"}</span>',
    ]);
    // Every place of the template itself is filled: its name stands nowhere else.
    expect(draft.text.split("\n").filter((line) => line.includes("TrialCard") && !line.includes("data-scope")).length).toBe(template.split("\n").filter((line) => line.includes("{{Name}}")).length);
  });

  const ruled = (when: Contract["when"], props = card.props): Contract => ({ ...card, props, anatomy: { root: { styles: { "flex-direction": "row" } } }, when });
  it("gives a part in the layout that is turned on its side the room it then covers, and a square or one out of the layout none (0233)", () => {
    const said = (styles: Record<string, string>, set: Record<string, string>) =>
      declarationsOf({ ...ruled([{ if: { tone: "loud" }, set: { bar: set } }]), anatomy: { root: { styles: { "flex-direction": "row" }, parts: { bar: { styles } } } } }, "disabled").filter((one) => one.part === "bar" && one.field !== "").map((one) => [one.rule, ...one.lines]);
    expect(said({ width: "300px", height: "6px" }, { rotate: "-90deg", height: "{space-2}" })).toEqual([
      [-1, "width: 300px;", "flex-shrink: 0;", "--width: 300px;"],
      [-1, "height: 6px;", "flex-shrink: 0;", "--height: 6px;"],
      [0, "rotate: -90deg;", "margin: calc((var(--width) - var(--height)) / 2) calc((var(--height) - var(--width)) / 2);"],
      [0, "height: var(--space-2);", "align-self: auto;", "flex-shrink: 0;", "--height: var(--space-2);"],
    ]);
    expect([said({ width: "6px", height: "6px" }, { rotate: "90deg" }).at(-1), said({ width: "9px", height: "6px" }, { rotate: "180deg" }).at(-1), said({ width: "9px", height: "6px", top: "0px" }, { rotate: "90deg" }).at(-1)]).toEqual([[0, "rotate: 90deg;"], [0, "rotate: 180deg;"], [0, "rotate: 90deg;"]]);
  });
  it("clips along the outer edge of a border where a part reaches into it, and inside it where a shadow lies around the box (0217)", () => {
    const clips = (styles: Record<string, string>, left = "-1px") =>
      declarationsOf({ ...card, anatomy: { root: { styles: { width: "80px", overflow: "hidden", "border-left-width": "1px", ...styles }, parts: { bar: { styles: { top: "-1px", left } } } } } }, "disabled").find((one) => one.part === "root" && one.field === "overflow")!.lines;
    expect([clips({}), clips({ "box-shadow": "0px 1px 2px 0px #000000" }), clips({ "outline-width": "1px" }), clips({ "border-left-width": "0px" })]).toEqual([["clip-path: border-box;"], ["overflow: hidden;"], ["overflow: hidden;"], ["overflow: hidden;"]]);
  });

  const gaps = (contract: Contract) => declarationsOf(contract, "disabled").filter((one) => one.field === "gap");

  it("writes a rule for the resting state as none of the states the contract has", () => {
    // It was written as the disabled state, where it never held.
    const rest = ruled([{ if: { state: "default" }, set: { root: { gap: "4px" } } }, { if: { state: "default", tone: "loud" }, set: { root: { gap: "8px" } } }, { if: { state: "hover" }, set: { root: { gap: "2px" } } }]);
    expect(gaps(rest).map((one) => one.selector)).toEqual(['.root:where(:not(:hover, [data-disabled="true"]))', '.root:where(:not(:hover, [data-disabled="true"])[data-tone="loud"])', ".root:where(:hover)"]);
    // A press is read with hover on. A rule for hover alone must not hold while pressed: where the contract says nothing for the press, it
    // has what rest has. Seen on a kit's Button on 2026-12-12, whose pressed color is its resting one.
    expect(gaps({ ...rest, states: ["hover", "active"] }).map((one) => one.selector).at(-1)).toBe(".root:where(:hover:not(:active))");
    // A contract with no states has nothing to tell the resting state from.
    expect(gaps({ ...rest, states: [], when: rest.when!.slice(0, 2) }).map((one) => one.selector)).toEqual([".root", '.root:where([data-tone="loud"])']);
  });

  it("writes every value from the form the contract's check reads it in: a generic family as its keyword, a color no parser drops", () => {
    const said = (field: string, value: string) => declarationsOf({ ...card, anatomy: { root: { styles: { "flex-direction": "row", [field]: value } } } }, "disabled").filter((one) => one.field === field).flatMap((one) => one.lines);
    // 4k2-1: in quotes a generic family would be a font of that name. A named font is a string, also one whose name is a generic word in quotes.
    expect([said("font-family", "sans-serif"), said("font-family", "system-ui"), said("font-family", "Inter"), said("font-family", '"sans-serif"')]).toEqual([["font-family: sans-serif;"], ["font-family: system-ui;"], ['font-family: "Inter";'], ['font-family: "sans-serif";']]);
    // 4k2-2: a color with no alpha at all is transparent, however it is written (the word itself is at rest and needs no line). Capitals
    // and the like are the form the check reads.
    expect([said("background-color", "#ff0000/0%"), said("background-color", "transparent"), said("background-color", "#FF0000"), said("background-color", "#ff0000/50%")])
      .toEqual([["background-color: transparent;"], [], ["background-color: #ff0000;"], ["background-color: rgb(255 0 0 / 50%);"]]);
  });

  it("keeps each rule's place in the stylesheet, also where an earlier rule has the same conditions", () => {
    // The later rule has to win, as in the contract. Rules with one selector were written as one, at the place of the first.
    const twin = ruled([{ if: { tone: "loud" }, set: { root: { gap: "4px" } } }, { if: { kind: "b" }, set: { root: { gap: "8px" } } }, { if: { tone: "loud" }, set: { root: { gap: "12px" } } }]);
    expect([...sheetText("TrialCard", gaps(twin)).matchAll(/^(\.root.*) \{\n  gap: (\w+);\n\}/gm)].map((hit) => `${hit[1]} ${hit[2]}`)).toEqual(['.root:where([data-tone="loud"]) 4px', '.root:where([data-kind="b"]) 8px', '.root:where([data-tone="loud"]) 12px']);
  });

  it("writes an option into a rule as a string nothing in it can end", () => {
    const honest = '12" screen';
    const hostile = 'x"]){} :root{background-image:url(https://attacker.example/p)} .root:where([data-tone^="x';
    const named = ruled([{ if: { kind: honest }, set: { root: { gap: "12px" } } }, { if: { kind: hostile }, set: { root: { gap: "16px" } } }], [...card.props.slice(0, -1), { name: "kind", type: { enum: [honest, hostile] } }]);
    expect(gaps(named).map((one) => one.selector)).toEqual(['.root:where([data-kind="12\\" screen"])', `.root:where([data-kind="${hostile.replaceAll('"', '\\"')}"])`]);
  });

  it("says a part's size as the reader reads it: a length, growing along the box above, stretching across it", () => {
    const sized: Contract = {
      ...card,
      anatomy: { root: { styles: { "flex-direction": "row", width: "hug" }, parts: {
        body: { styles: { "flex-direction": "column", width: "fill", height: "fill" }, parts: { title: { text: { prop: "title" }, styles: { width: "fill" } }, note: { text: "Note", styles: { width: "hug" } } } },
        close: { styles: { "flex-direction": "row", width: "24px", height: "hug" } },
      } } },
      when: [
        { if: { kind: "b" }, set: { root: { width: "fill", height: "fill" }, body: { width: "hug" }, close: { width: "fill" } } },
        { if: { tone: "loud" }, set: { body: { "flex-direction": "row" }, note: { width: "fill" } } },
      ],
    };
    const all = declarationsOf(sized, "disabled");
    const lines = (rule: number, part: string, field: string) => all.find((one) => one.rule === rule && one.part === part && one.field === field)?.lines;
    // In a part's own styles: a length is itself, a fill grows along the row above and stretches across it, and a hug says nothing.
    expect([lines(-1, "body", "width"), lines(-1, "body", "height"), lines(-1, "close", "width"), lines(-1, "close", "height"), lines(-1, "note", "width")]).toEqual([["flex: 1;"], ["align-self: stretch;"], ["width: 24px;"], undefined, undefined]);
    // A rule says the whole size, because it may be taking any of it back. The root fills as a block. What it would fill in height is outside it.
    expect([lines(0, "body", "width"), lines(0, "close", "width"), lines(0, "root", "width"), lines(0, "root", "height")]).toEqual([["width: auto;", "flex: 0 1 auto;"], ["width: auto;", "flex: 1;"], ["width: auto;", "display: flex;"], undefined]);
    // The box above is a row where this rule gives the size, so the fill lies along it.
    expect(lines(1, "note", "width")).toEqual(["width: auto;", "flex: 1;"]);
    // The title's own width holds where its box is a column and where it is a row: it is said once for each (0204).
    expect(all.filter((one) => one.part === "title" && one.field === "width").map((one) => [one.rule, one.selector.split(" ")[0], one.lines])).toEqual([[-1, '.root:where([data-tone="plain"])', ["align-self: stretch;"]], [-1, '.root:where([data-tone="loud"])', ["flex: 1;"]]]);
  });

  it("says the rest of a part's look: where it stands out of the flow, the order of layers, a cut-off text, gradients, shadows and a picture with a file", () => {
    const hash = "afd37676bdf9163b8c6d5bc1e885489603941e37";
    const rest: Contract = {
      ...card,
      anatomy: { root: {
        styles: { "flex-direction": "row", "z-order": "body close badge", "box-shadow": "inset 0px 1px 0px 0px #ffffff/40%, 0px 4px 12px 0px #0f172a/16%", "background-image": `linear-gradient(160deg, #ffffff/16% 0%, transparent 100%), url(src/Alert/pattern.png#${hash}) cover` },
        parts: {
          badge: { styles: { "flex-direction": "row", top: "center", left: "center", width: "fill", height: "8px" } },
          body: { styles: { "flex-direction": "column", "background-image": `url(#${hash}) repeat` }, parts: { title: { text: { prop: "title" }, styles: { "line-clamp": "2" } } } },
          close: { styles: { "flex-direction": "row", top: "{space-2}", right: "-4px", "background-image": `url(src/gone.png#${hash}) repeat` } },
        },
      } },
      when: [
        { if: { kind: "b" }, set: { badge: { left: "8px" }, close: { right: "auto" } } },
        { if: { tone: "loud" }, set: { root: { "z-order": "auto", "background-image": "none" }, title: { "line-clamp": "none" } } },
        { if: { kind: "c" }, set: { root: { "background-image": `url(src/Alert/pattern.png#${hash}) 100% 147.49% at 50% 0%` } } },
      ],
    };
    const lost = new Set<string>();
    const all = declarationsOf(rest, "disabled", { root: scratch(), sheet: "src/TrialCard/TrialCard.module.css", lost });
    const lines = (rule: number, part: string, field: string) => all.find((one) => one.rule === rule && one.part === part && one.field === field)?.lines;
    // A box that holds an out-of-flow part has a position of its own. The part has its position and its side; a token is a var().
    expect(all.find((one) => one.rule === -2 && one.part === "root")?.lines).toEqual(["box-sizing: border-box;", "border: 0 solid transparent;", "position: relative;"]);
    expect([lines(-1, "close", "top"), lines(-1, "close", "right"), lines(0, "close", "right")]).toEqual([["position: absolute;", "top: var(--space-2);"], ["position: absolute;", "right: -4px;"], ["right: auto;"]]);
    // Held to the middle: half of the box in, and one way back for both directions, from what the contract has for both where the rule gives the side.
    // The top's own rule holds where the left is in the middle and where it is not, so it says no way back: the left's rules give it.
    expect([lines(-1, "badge", "top"), lines(-1, "badge", "left"), lines(0, "badge", "left")]).toEqual([["position: absolute;", "top: 50%;"], ["position: absolute;", "left: 50%;", "translate: -50% -50%;"], ["position: absolute;", "left: 8px;", "translate: 0 -50%;"]]);
    // Out of the flow nothing is said of a fill: two stated sides give it. A length is still written.
    expect([lines(-1, "badge", "width"), lines(-1, "badge", "height")]).toEqual([undefined, ["height: 8px;"]]);
    // The order of layers: each part of the box has its place as its z-index. With "auto" they lie in their own order.
    const order = (rule: number) => all.filter((one) => one.rule === rule && one.field === "z-order").map((one) => `${one.selector} ${one.lines}`);
    expect(order(-1)).toEqual([".root > .badge z-index: 3;", ".root > .body z-index: 1;", ".root > .close z-index: 2;"]);
    expect(order(1)).toEqual(['.root:where([data-tone="loud"]) > .badge z-index: 1;', '.root:where([data-tone="loud"]) > .body z-index: 2;', '.root:where([data-tone="loud"]) > .close z-index: 3;']);
    expect([lines(-1, "title", "line-clamp"), lines(1, "title", "line-clamp")]).toEqual([["display: -webkit-box;", "-webkit-box-orient: vertical;", "-webkit-line-clamp: 2;", "overflow: hidden;"], ["-webkit-line-clamp: none;", "overflow: visible;"]]);
    // Shadows and gradients are the contract's text, with each color as CSS has it. A picture is the way to its file from the stylesheet.
    expect(lines(-1, "root", "box-shadow")).toEqual(["box-shadow: inset 0px 1px 0px 0px rgb(255 255 255 / 40%), 0px 4px 12px 0px rgb(15 23 42 / 16%);"]);
    expect([lines(-1, "root", "background-image"), lines(1, "root", "background-image")]).toEqual([
      ['background-image: linear-gradient(160deg, rgb(255 255 255 / 16%) 0%, transparent 100%), url("../Alert/pattern.png");', "background-size: auto, cover;", "background-position: 0% 0%, center;", "background-repeat: repeat, no-repeat;"],
      ["background-image: none;"],
    ]);
    // A cropped one is said with its size and its place (0214).
    expect(lines(2, "root", "background-image")).toEqual(['background-image: url("../Alert/pattern.png");', "background-size: 100% 147.49%;", "background-position: 50% 0%;", "background-repeat: no-repeat;"]);
    // A picture the contract names no file for, or one that is not there, is not written, and the report says what a person does.
    expect([lines(-1, "body", "background-image"), lines(-1, "close", "background-image")]).toEqual([undefined, undefined]);
    expect([...lost].map((line) => line.split(". A picture is written only")[0])).toEqual([
      "the background of body is left By hand: the contract has its picture's hash and names no file for it",
      "the background of close is left By hand: the contract names src/gone.png for its picture, and no such file is in this folder",
    ]);
  });

  it("writes a token only where its name is a name, and a picture only from inside the folder once its path is resolved", () => {
    // A token is written as var(--name). A name with a bracket in it would end that, and what follows would be a declaration of its own.
    const tokens = ruled([{ if: { kind: "b" }, set: { root: { gap: "{space-2); background: url(https://attacker.example/p}" } } }, { if: { tone: "loud" }, set: { root: { gap: "{space-2}" } } }]);
    expect(gaps(tokens).map((one) => one.lines)).toEqual([["gap: var(--space-2);"]]);
    // A path that starts inside the folder and leaves it on the way is outside.
    const dir = scratch();
    writeFileSync(path.join(dir, "../outside.png"), "not a picture");
    const lost = new Set<string>();
    const out = declarationsOf({ ...card, anatomy: { root: { styles: { "background-image": `url(src/../../outside.png#${"a".repeat(40)}) repeat` } } } }, "disabled", { root: dir, sheet: "src/TrialCard/TrialCard.module.css", lost });
    rmSync(path.join(dir, "../outside.png"));
    expect([out.some((one) => one.field === "background-image"), [...lost][0]?.split(". A picture")[0]]).toEqual([false, "the background of root is left By hand: the contract names src/../../outside.png for its picture, and no such file is in this folder"]);
  });

  it("gives no component for a name that is no identifier, and makes no guess at one", () => {
    expect(draftComponent(template, { ...card, name: "2 up" }, how, "disabled")).toBe('its name, "2 up", gives no name a component can have in code ("2Up")');
    expect(draftComponent(template, { ...card, name: "…" }, how, "disabled")).toBe('its name, "…", gives no name a component can have in code ("")');
  });

  it("gives no component for a contract that keeps a prop, or an option, in Figma alone (0054): it is said, and nothing is written", () => {
    const kept = (only: "figma" | { figma: string[] }) => draftComponent(template, { ...card, props: [{ ...card.props[0]!, only }, ...card.props.slice(1)] }, how, "disabled");
    expect(kept("figma")).toBe('it keeps the prop "tone", or options of it, in Figma alone (only), and a new component is not written from such a contract yet');
    expect(kept({ figma: ["loud"] })).toBe('it keeps the prop "tone", or options of it, in Figma alone (only), and a new component is not written from such a contract yet');
    expect(typeof draftComponent(template, { ...card, props: [{ ...card.props[0]!, only: "code" }, ...card.props.slice(1)] }, how, "disabled")).toBe("object");
  });
});

describe("the text of a new component with others in it, or that is an icon", () => {
  const how = { template: "t", file: "src/{Name}/{Name}.tsx", box: "div", text: "span", styles: "src/{Name}/{Name}.module.css" };
  const template = 'import styles from "./{{Name}}.module.css";\n\nexport type {{Name}}Props = {\n  {{props}}\n};\n\nexport function {{Name}}({\n  {{params}}\n}: {{Name}}Props) {\n  return (\n    {{markup}}\n  );\n}\n';
  const made = (name: string, more: Partial<Contract>): Contract => ({ contract: 1, id: `ui.${name.toLowerCase()}`, name, bindings: { code: { file: `src/${name}/${name}.tsx`, export: name } }, props: [], states: [], ...more });
  const icon = made("Check", { anatomy: { root: { styles: { width: "16px", height: "16px" }, parts: { mark: { svg: '<svg viewBox="0 0 16 16"><path d="M2 8h12" stroke="currentColor"/></svg>', styles: { color: "#000000", width: "fill", height: "fill" } } } } } });
  const key = made("Key", { props: [{ name: "icon", type: { slot: icon.id }, default: true, bindings: { figma: { kind: "INSTANCE_SWAP", swap: "icon" } } }, { name: "lit", type: "boolean", default: false }], anatomy: { root: { parts: { check: { component: icon.id, slot: "icon", styles: { color: "own", width: "own", height: "own", display: "shown" } } } } }, when: [{ if: { lit: "true" }, set: { check: { display: "none" } } }] });
  const others = new Map([icon, key].map((one) => [one.id, one]));
  const draft = (contract: Contract) => {
    const out = draftComponent(template, contract, how, "disabled", others);
    if (typeof out === "string") throw new Error(out);
    return out;
  };

  it("writes an icon as its one drawing, which is the component's own element (0195)", () => {
    expect(draft(icon).text).toContain('    <svg className={styles.root} data-scope="Check" data-part="root" viewBox="0 0 16 16"><path d="M2 8h12" stroke="currentColor"/></svg>\n');
    const lines = declarationsOf(icon, "disabled", undefined, others);
    expect(lines.filter((one) => one.part === "mark" && ["width", "height"].includes(one.field))).toEqual([]);
    expect(lines.flatMap((one) => one.lines)).toContain("overflow: visible;");
  });

  it("asks for what a slot always has, and shows none of it where a rule hides it (0196)", () => {
    const { text } = draft(key);
    expect(text).toContain('  icon: import("react").ReactNode;');
    expect(text).toContain("{!lit ? icon : null}");
  });

  it("fills the slot of one in it, and does not tell it of a state it has not (0194, 0201)", () => {
    const bar = made("Bar", { props: [{ name: "mood", type: { enum: ["on", "off"] }, default: "on" }], states: ["disabled"], anatomy: { root: { parts: { key: { component: key.id, styles: { "prop:icon": "true", "prop:lit": "false", width: "own", height: "own" } } } } }, when: [{ if: { mood: "off" }, set: { key: { "prop:icon": "false" } } }] });
    const { text, left } = draft(bar);
    expect(text).toContain('import { Check } from "../Check/Check";');
    expect(text).toContain('<Key icon={mood === "off" ? undefined : <Check />} />');
    expect([text.includes("<Key disabled"), left]).toEqual([false, []]);
    // One that always has something is given it also where that is nothing: code would not pass the type check without it.
    const bare = made("Bare", { anatomy: { root: { parts: { key: { component: key.id, styles: { "prop:icon": "false", "prop:lit": "false" } } } } } });
    expect(draft(bare).text).toContain("<Key icon={undefined} />");
    // What no contract in the folder is for is left to a person, by its name.
    const lost = draft({ ...bar, when: [{ if: { mood: "off" }, set: { key: { "prop:icon": "ui.gone" } } }] });
    expect(lost.left).toEqual(["key: its icon holds a component whose contract (ui.gone) names none in code. Add it by hand."]);
  });

  it("gives one in it its own size and color again where a rule says so, with what its contract has (0203)", () => {
    const tag = (other: Contract) => made("Tag", { props: [{ name: "size", type: { enum: ["sm", "md"] }, default: "sm" }], anatomy: { root: { styles: { "flex-direction": "row" }, parts: { check: { component: other.id, styles: { color: "#ff0000", width: "12px", height: "own" } } } } }, when: [{ if: { size: "md" }, set: { check: { color: "own", width: "own" } } }] });
    const lines = (other: Contract) => declarationsOf(tag(other), "disabled", undefined, new Map([[other.id, other]])).filter((one) => one.part === "check" && one.rule === 0).map((one) => [one.field, one.lines[0]]);
    expect(lines(icon)).toEqual([["color", "color: #000000;"], ["width", "width: 16px;"]]);
    // One whose size changes with its own options is as large as it is at the ones it is given (0212).
    expect(lines({ ...icon, props: [{ name: "big", type: "boolean", default: false }], when: [{ if: { big: "true" }, set: { root: { width: "24px" } } }] })).toEqual([["color", "color: #000000;"], ["width", "width: 16px;"]]);
  });

  it("finds each of two of a component side by side by which of them it is (0208)", () => {
    const bars = made("Area", { anatomy: { root: { styles: { "flex-direction": "row" }, parts: { body: { styles: { width: "20px" } }, down: { component: icon.id, styles: { width: "own", height: "40px" } }, across: { component: icon.id, styles: { width: "40px", height: "own" } } } } } });
    const found = declarationsOf(bars, "disabled", undefined, new Map([[icon.id, icon]])).filter((one) => one.rule === -1 && one.part !== "root" && one.part !== "body").map((one) => [one.selector, one.lines[0]]);
    const mark = `[data-scope="${icon.name}"]`;
    expect(found).toEqual([[`.root > :nth-child(1 of ${mark})`, "height: 40px;"], [`.root > :nth-child(2 of ${mark})`, "width: 40px;"]]);
  });

  it("says a size again where a rule turns the box around it, and over the length of a part that is out of the layout (0212)", () => {
    const area = made("Area", {
      props: [{ name: "way", type: { enum: ["side", "down"] }, default: "side", bindings: { code: { prop: "way" } } }],
      anatomy: { root: { styles: { "flex-direction": "row" }, parts: { body: { styles: { width: "fill", height: "hug" } }, thumb: { styles: { width: "fill", height: "64px", top: "0px", left: "0px", right: "0px" } } } } },
      when: [{ if: { way: "down" }, set: { root: { "flex-direction": "column" }, body: { width: "hug" }, thumb: { width: "64px", height: "fill", right: "auto", bottom: "0px" } } }],
    });
    const down = declarationsOf(area, "disabled").filter((one) => one.rule === 0 && ["width", "height"].includes(one.field)).map((one) => [one.part, one.lines, one.where !== undefined]);
    expect(down).toEqual([["body", ["height: auto;", "flex: 0 1 auto;"], true], ["body", ["width: auto;", "align-self: auto;"], false], ["thumb", ["width: 64px;"], false], ["thumb", ["height: auto;"], false]]);
  });

  it("says a size once for each direction, where the box around the part turns with a prop (0204)", () => {
    const turns = made("Turns", { props: [{ name: "tone", type: { enum: ["a", "b"] }, default: "a" }, { name: "way", type: { enum: ["across", "down"] }, default: "across" }], anatomy: { root: { styles: { "flex-direction": "row", width: "300px" }, parts: { body: { styles: { "flex-direction": "row", width: "fill" } } } } }, when: [{ if: { way: "down" }, set: { root: { "flex-direction": "column" } } }] });
    const widths = (contract: Contract) => declarationsOf(contract, "disabled").filter((one) => one.part === "body" && one.field === "width").map((one) => [one.rule, one.selector, one.lines]);
    expect(widths(turns)).toEqual([[-1, '.root:where([data-way="across"]) > .body', ["flex: 1;"]], [-1, '.root:where([data-way="down"]) > .body', ["align-self: stretch;"]]]);
    // Where it takes two props to tell, it is said as the box is at rest, and again where the rule turns it (0212).
    expect(widths({ ...turns, when: [{ if: { way: "down", tone: "b" }, set: { root: { "flex-direction": "column" } } }] })).toEqual([[-1, ".root > .body", ["flex: 1;"]], [0, '.root:where([data-way="down"][data-tone="b"]) > .body', ["width: auto;", "align-self: stretch;"]]]);
  });

  it("finds a component in it by that component's own mark, and what a slot is given by having neither its own nor its neighbor's (0194)", () => {
    const row = made("Row", { props: [{ name: "lead", type: { slot: icon.id }, default: false }], anatomy: { root: { styles: { "flex-direction": "row" }, parts: { lead: { component: icon.id, slot: "lead", visible: { prop: "lead" }, styles: { color: "own", width: "20px", height: "own" } }, key: { component: key.id, styles: { "prop:icon": "true", "prop:lit": "false", width: "fill", height: "own" } } } } } });
    const at = (part: string) => declarationsOf(row, "disabled", undefined, others).find((one) => one.part === part && one.field === "width")!.selector;
    expect(at("key")).toContain('[data-scope="Key"]');
    expect(at("lead")).toContain('[data-scope]:not([data-scope="Row"]):not([data-scope="Key"])');
  });
});
