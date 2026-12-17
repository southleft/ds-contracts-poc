// A designer's change of one variant gets a line of its own in the stylesheet (0241).
import { readdirSync, writeFileSync } from "node:fs";
import { afterAll, describe, expect, it } from "vitest";
import { meets, placesFor, rulesIn } from "../src/react/add-lines";
import { withSwaps } from "../src/react/swap";
import type { RawValue } from "@dsc/core";
import { contract, file, run, simFigma, withFigma } from "./run";
import { cleanup, scratch } from "./scratch";

afterAll(cleanup);

const CSS = `.note { display: flex; gap: 8px; padding: 8px 12px; border: 1px solid #222222; border-radius: 8px; font-family: Inter; font-size: 14px; line-height: 20px }
.note--info { background: #e0f2ff; color: #003355; }
.note--danger { background: #ffe0e0; color: #550000; }
.note--danger:hover { background: #ffcccc; }

.note__title {
  font-weight: 600;
}
@media (min-width: 4000px) { .note--danger { border-radius: 0; } }
`;
const TSX = `import "./Note.css";
export function Note({ tone = "info", size = "md", title, children }: { tone?: "info" | "danger" | "quiet"; size?: "md" | "lg"; title: string; children: string }) {
  return <div className={\`note note--\${tone} note--\${size}\`}><strong className="note__title">{title}</strong><span>{children}</span></div>;
}
`;
const corners = (n: number) => ({ topLeftRadius: n, topRightRadius: n, bottomRightRadius: n, bottomLeftRadius: n });

async function drawn() {
  const dir = scratch({ "src/Note/Note.css": CSS, "src/Note/Note.tsx": TSX });
  withFigma(dir);
  const figma = simFigma();
  await run(dir, "generate src/Note/Note.tsx", figma.link);
  await run(dir, "sync --apply", figma.link);
  const node = contract(dir, "note").bindings.figma!.nodeId!;
  const restyle = (on: (values: Record<string, string>) => boolean, set: Record<string, RawValue>, path: string[] = []) =>
    figma.designer(node, [{ op: "look", tokens: {}, variants: figma.sets.get(node)!.variants.filter((one) => on(one.values)).map(({ nodeId }) => ({ nodeId, layers: [{ path, set }] })) }]);
  return { dir, restyle, css: () => file(dir, "src/Note/Note.css"), go: (args: string) => run(dir, args, figma.link) };
}

describe("a change of some variants", () => {
  it("adds the declaration to the rule that is for exactly them, proved by a render, and says which", async () => {
    const w = await drawn();
    w.restyle((one) => one.Tone === "Danger", corners(2));
    const dry = await w.go("sync");
    expect(dry.text).toContain("src/Note/Note.css: add border-radius: 2px in .note--danger (line 3)");
    expect([dry.text.includes("By hand"), w.css()]).toEqual([false, CSS]);
    const applied = await w.go("sync --apply");
    expect(applied.text).toContain("src/Note/Note.css: now has border-radius: 2px in .note--danger (line 3)");
    expect([applied.code, w.css()]).toEqual([0, CSS.replace("color: #550000; }", "color: #550000; border-radius: 2px; }")]);
    expect((await w.go("sync")).text).toContain("Nothing to write.");
  });

  it("writes one side of a shorthand, a shadow, a part's own line, and a rule of its own where there is none", async () => {
    const w = await drawn();
    // Every combination: the base rule takes them, and its last declaration had no end.
    w.restyle(() => true, { paddingLeft: 20 });
    expect([(await w.go("sync --apply")).code, w.css()]).toEqual([0, CSS.replace("line-height: 20px }", "line-height: 20px; padding-left: 20px; }")]);
    // A title's letters: its own rule, on lines of their own.
    const before = w.css();
    w.restyle(() => true, { letterSpacing: 1 }, ["title"]);
    const title = await w.go("sync --apply");
    expect([title.code, title.text.includes("By hand")]).toEqual([0, false]);
    expect(w.css()).toBe(before.replace("  font-weight: 600;\n", "  font-weight: 600;\n  letter-spacing: 1px;\n"));
    // A tone and a size the stylesheet has no rule for: the classes are on the element, and one rule tells them from the others.
    const now = w.css();
    w.restyle((one) => one.Tone === "Quiet" && one.Size === "Lg", { paddingTop: 16 });
    const own = await w.go("sync --apply");
    expect(own.text).toMatch(/src\/Note\/Note\.css: now has a rule \.note\.note--quiet\.note--lg \{ padding-top: 16px; \} after the rule on line \d+/);
    expect([own.code, w.css().length > now.length]).toEqual([0, true]);
    expect(w.css().length).toBeGreaterThan(now.length);
    // A shadow on one tone and a stronger border on the other, in one run: neither is a value the stylesheet has.
    w.restyle((one) => one.Tone === "Info", { shadow: "0px 1px 2px 0px #000000/20%" });
    w.restyle((one) => one.Tone === "Danger", { strokeTopWeight: 2, strokeRightWeight: 2, strokeBottomWeight: 2, strokeLeftWeight: 2 });
    const two = await w.go("sync --apply");
    expect([two.code, two.text.includes("By hand")]).toEqual([0, false]);
    expect(w.css()).toContain(".note--info { background: #e0f2ff; color: #003355; box-shadow: 0px 1px 2px 0px rgb(0 0 0 / 20%); }");
    expect(w.css()).toContain(".note--danger { background: #ffe0e0; color: #550000; border-width: 2px; }");
    expect((await w.go("sync")).text).toContain("Nothing to write.");
  }, 120_000);
});

describe("a color token in a shadow (0243)", () => {
  it("is the token in the contract, a variable in Figma, and the token again in what is written to code", async () => {
    const sheet = `:root { --mark: #2563eb; --other: #dc2626; }\n.tip { display: flex; padding: 8px; box-shadow: inset 3px 0 0 var(--mark), 0 1px 2px 0 color-mix(in srgb, var(--mark) 50%, transparent); font-family: Inter; font-size: 14px; line-height: 20px; }\n.tip--strong { color: #111111; background: #eeeeee; }\n`;
    const dir = scratch({ "src/Tip/Tip.css": sheet, "src/Tip/Tip.tsx": 'import "./Tip.css";\nexport function Tip({ tone = "plain", children }: { tone?: "plain" | "strong"; children: string }) {\n  return <p className={`tip tip--${tone}`}>{children}</p>;\n}\n' });
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Tip/Tip.tsx", figma.link);
    const first = await run(dir, "sync --apply", figma.link);
    // The second color is mixed from the token, and stays plain.
    expect(file(dir, "contracts/tip.contract.json")).toContain('"box-shadow": "inset 3px 0px 0px 0px {mark}, 0px 1px 2px 0px #2563eb/50%"');
    expect([first.code, first.text.includes("created variable mark = #2563eb"), first.text.includes("a token in a shadow")]).toEqual([0, true, false]);
    const set = figma.sets.get(contract(dir, "tip").bindings.figma!.nodeId!)!;
    // Figma counts from the one at the bottom.
    expect(set.variants.map(({ layer }) => [layer!.values.shadow, Object.keys(layer!.bound).filter((key) => key.startsWith("shadow"))])).toEqual(Array(2).fill(["0px 1px 2px 0px #2563eb/50%, inset 3px 0px 0px 0px #2563eb", ["shadow.1"]]));
    // Code says the plain color where the contract does: both are true of it.
    const path = `${dir}/contracts/tip.contract.json`;
    writeFileSync(path, file(dir, "contracts/tip.contract.json").replace("{mark}", "#2563eb"));
    expect((await run(dir, "status", figma.link)).text).toContain('code has "inset 3px 0px 0px 0px #2563eb, 0px 1px 2px 0px #2563eb/50%", Figma has "inset 3px 0px 0px 0px {mark}');
    writeFileSync(path, file(dir, "contracts/tip.contract.json").replace("0px 0px #2563eb,", "0px 0px {mark},").replace('"background-color": "#eeeeee"', '"background-color": "#eeeeee", "box-shadow": "inset 3px 0px 0px 0px {other}"'));
    const other = await run(dir, "sync --apply", figma.link);
    expect(file(dir, "src/Tip/Tip.css")).toContain(".tip--strong { color: #111111; background: #eeeeee; box-shadow: inset 3px 0px 0px 0px var(--other); }");
    expect([other.code, other.text.includes("By hand")]).toEqual([0, false]);
  });
});

describe("a shadow that draws nothing (0245)", () => {
  it("is in no new contract, and stays in one that has it, on every side", async () => {
    const css = ".tip { display: flex; padding: 8px; box-shadow: 0 0 #0000, 0 0 #0000, 0 1px 2px 0 #111111; font-family: Inter; font-size: 14px; line-height: 20px; }\n";
    const dir = scratch({ "src/Tip/Tip.css": css, "src/Tip/Tip.tsx": 'import "./Tip.css";\nexport function Tip({ children }: { children: string }) {\n  return <p className="tip">{children}</p>;\n}\n' });
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Tip/Tip.tsx", figma.link);
    await run(dir, "sync --apply", figma.link);
    const layer = () => figma.sets.get(contract(dir, "tip").bindings.figma!.nodeId!)!.variants[0]!.layer!;
    expect([file(dir, "contracts/tip.contract.json").includes('"box-shadow": "0px 1px 2px 0px #111111"'), layer().values.shadow]).toEqual([true, "0px 1px 2px 0px #111111"]);
    // As every contract made before this, and the set drawn from it.
    const full = "0px 0px 0px 0px transparent, 0px 0px 0px 0px transparent, 0px 1px 2px 0px #111111";
    for (const at of ["contracts/tip.contract.json", "contracts/.base/tip.json"]) writeFileSync(`${dir}/${at}`, file(dir, at).replaceAll("0px 1px 2px 0px #111111", full));
    layer().values.shadow = full.split(", ").reverse().join(", ");
    const old = await run(dir, "status", figma.link);
    expect([old.code, old.text.includes("all in agreement")]).toEqual([0, true]);
    // And a shadow changed in such a contract is no conflict: neither side has moved from what was agreed.
    writeFileSync(`${dir}/contracts/tip.contract.json`, file(dir, "contracts/tip.contract.json").replaceAll(full, "0px 2px 6px 0px #222222"));
    const moved = await run(dir, "sync --apply", figma.link);
    expect([moved.text.includes("Conflict"), layer().values.shadow]).toEqual([false, "0px 2px 6px 0px #222222"]);
  });
});

describe("what a change brings with it (0244)", () => {
  const PLAIN = `.pill { display: inline-flex; padding: 4px 8px; font-family: Inter; font-size: 18px; line-height: 1; }
.pill--loud { background: #eeeeee; }
.pill:disabled { opacity: 0.5; }
.box { display: flex; width: 200px; padding: 0 8px; font-family: Inter; font-size: 14px; line-height: 20px; }
.box--open { background: #eeeeee; }
.switch { display: inline-flex; gap: 8px; font-family: Inter; font-size: 14px; line-height: 20px; }
.switch__track { width: 36px; height: 20px; padding: 0; border: 0; background: #dddddd; }
.switch__track[aria-checked="true"] { background: #2563eb; }
.row { display: flex; padding: 8px; font-family: Inter; font-size: 14px; line-height: 20px; }
.row[data-selected] { background: #eeeeee; }
.face { display: flex; width: 36px; height: 36px; align-items: center; justify-content: center; font-family: Inter; font-size: 14px; line-height: 20px; }
.face--big { width: 48px; }
.face__bar { width: 30%; height: 4px; background: #111111; }
`;
  const COMPONENTS = {
    Pill: `export function Pill({ tone = "calm", disabled = false, children }: { tone?: "calm" | "loud"; disabled?: boolean; children: string }) {\n  return <button className={\`pill pill--\${tone}\`} disabled={disabled}>{children}</button>;\n}\n`,
    Box: `export function Box({ fold = "shut", children }: { fold?: "shut" | "open"; children: string }) {\n  return <div className={\`box box--\${fold}\`}><span>{children}</span></div>;\n}\n`,
    Switch: `export function Switch({ checked = false, label }: { checked?: boolean; label: string }) {\n  return <label className="switch"><button type="button" role="switch" aria-checked={checked} className="switch__track" /><span>{label}</span></label>;\n}\n`,
    Row: `export function Row({ picked = false, children }: { picked?: boolean; children: string }) {\n  return <div className="row" data-selected={picked || undefined}><span>{children}</span></div>;\n}\n`,
    Face: `export function Face({ size = "small" }: { size?: "small" | "big" }) {\n  return <div className={\`face face--\${size}\`}><i className="face__bar" /></div>;\n}\n`,
  };
  /** The stylesheet after one rule was added to the contract and synced, and the report. */
  async function asked(name: keyof typeof COMPONENTS, rule: object) {
    const own = PLAIN.split("\n").filter((line) => line.startsWith(`.${name.toLowerCase()}`)).join("\n") + "\n";
    const dir = scratch({ [`src/${name}/${name}.css`]: own, [`src/${name}/${name}.tsx`]: `import "./${name}.css";\n${COMPONENTS[name]}` });
    const id = name.toLowerCase();
    expect((await run(dir, `generate src/${name}/${name}.tsx`)).code).toBe(0);
    await run(dir, "sync --apply");
    const it = JSON.parse(file(dir, `contracts/${id}.contract.json`)) as { when?: object[] };
    writeFileSync(`${dir}/contracts/${id}.contract.json`, JSON.stringify({ ...it, when: [...(it.when ?? []), rule] }, null, 2));
    const { text } = await run(dir, "sync --apply");
    return { text, css: file(dir, `src/${name}/${name}.css`), own };
  }

  it("says a value that would move with it as it was", async () => {
    const pill = await asked("Pill", { if: { tone: "loud" }, set: { children: { "font-size": "17px" } } });
    expect([pill.text.includes("By hand"), pill.css]).toEqual([false, pill.own.replace("background: #eeeeee;", "background: #eeeeee; font-size: 17px; line-height: 18px;")]);
    const box = await asked("Box", { if: { fold: "open" }, set: { root: { "padding-left": "18px", "padding-right": "18px" } } });
    expect([box.text.includes("By hand"), box.css]).toEqual([false, box.own.replace("background: #eeeeee;", "background: #eeeeee; padding-right: 18px; padding-left: 18px; width: 216px; box-sizing: border-box;")]);
  });

  it("says it again where another rule speaks over it", async () => {
    const { text, css, own } = await asked("Pill", { if: { tone: "loud" }, set: { root: { opacity: "0.6" } } });
    expect([text.includes("By hand"), css]).toEqual([false, `${own.replace("background: #eeeeee;", "background: #eeeeee; opacity: 0.6;").trimEnd()}\n.pill--loud:disabled { opacity: 0.6; }\n`]);
  });

  it("tells an option by the attribute an element has, or one in it has", async () => {
    const row = await asked("Row", { if: { picked: "true" }, set: { root: { opacity: "0.6" } } });
    expect([row.text.includes("By hand"), row.css]).toEqual([false, row.own.replace("background: #eeeeee;", "background: #eeeeee; opacity: 0.6;")]);
    const own = await asked("Switch", { if: { checked: "true" }, set: { root: { gap: "11px" } } });
    expect([own.text.includes("By hand"), own.css]).toEqual([false, own.own.replace("\n.switch__track {", '\n.switch:has([aria-checked="true"]) { gap: 11px; }\n.switch__track {')]);
  });

  it("says why a change stays by hand", async () => {
    // The bar is a share of the room in the border.
    const { text, css, own } = await asked("Face", { if: { size: "big" }, set: { root: { "border-top-width": "3px", "border-right-width": "3px", "border-bottom-width": "3px", "border-left-width": "3px", "border-color": "#123456" } } });
    expect([text.includes("By hand"), css]).toEqual([true, own]);
    expect(text).toMatch(/border-color, border-width of root was tried in the component's own files and not written: it would also change width of \S+ from 14\.4px to \S+px\./);
  });
});

describe("a stylesheet a build step of the project's own makes into CSS (0246)", () => {
  it("is changed in its own words, a name's value and a line of one variant, and nothing of a trial is left beside it", async () => {
    const scss = `@use "../shared";
$ink: #222222; // the "ink
.chip {
  display: inline-flex;
  padding: 4px 8px;
  color: $ink;
  background: #eeeeee;
  font-family: Inter;
  font-size: 14px;
  line-height: 20px;
  &--loud {
    background: #ffcccc;
  }
}
`;
    // What Sass does with it, as far as this file needs: names, comments, nested names, and a shared file found by its way from this one.
    const step = `import { readFileSync } from "node:fs";
import path from "node:path";
const run = (args) => {
  const text = readFileSync(args.path, "utf8");
  readFileSync(path.join(path.dirname(args.path), "../_shared.scss"));
  const css = text.replace(/\\/\\/.*/g, "").replace(/@use.*/, "").replace(/\\$ink: (.*);/, "").replaceAll("$ink", "#222222").replace(/  &--loud (\\{[^}]*\\})\\n\\}/, "}\\n.chip--loud $1");
  return { contents: css, loader: "local-css" };
};
export default [{ name: "mini", setup: (build) => build.onLoad({ filter: /\\.scss$/ }, run) }];
`;
    const dir = scratch({
      "src/_shared.scss": "", "steps.mjs": step, "src/Chip/Chip.module.scss": scss, "src/scss.d.ts": 'declare module "*.scss" { const names: Record<string, string>; export default names; }\n',
      "src/Chip/Chip.tsx": 'import s from "./Chip.module.scss";\nexport function Chip({ tone = "calm", children }: { tone?: "calm" | "loud"; children: string }) {\n  return <b className={`${s.chip} ${s[`chip--${tone}`] ?? ""}`}>{children}</b>;\n}\n',
    });
    const setup = JSON.parse(file(dir, "dsc.config.json")) as { code: object };
    writeFileSync(`${dir}/dsc.config.json`, JSON.stringify({ ...setup, code: { ...setup.code, plugins: "steps.mjs" } }));
    expect((await run(dir, "generate src/Chip/Chip.tsx")).code).toBe(0);
    await run(dir, "sync --apply");
    const at = `${dir}/contracts/chip.contract.json`;
    const it = JSON.parse(file(dir, "contracts/chip.contract.json")) as { when?: object[] };
    writeFileSync(at, JSON.stringify({ ...it, when: [...(it.when ?? []), { if: { tone: "loud" }, set: { root: { "border-top-left-radius": "6px", "border-top-right-radius": "6px", "border-bottom-right-radius": "6px", "border-bottom-left-radius": "6px" } } }] }).replaceAll("#222222", "#7a1f5c"));
    const { text } = await run(dir, "sync --apply");
    expect([text.includes("By hand"), readdirSync(`${dir}/src/Chip`)]).toEqual([false, ["Chip.module.scss", "Chip.tsx"]]);
    expect(file(dir, "src/Chip/Chip.module.scss")).toBe(scss.replace("color: $ink;", "color: #7a1f5c;").replace("background: #ffcccc;", "background: #ffcccc;\n    border-radius: 6px;"));
    expect((await run(dir, "status")).text).toContain("all in agreement");
  });
});

describe("a length token in a shadow (0249)", () => {
  it("is the token in the contract and a variable in Figma, but an inner shadow's spread in a box with a border", async () => {
    const sheet = `:root { --mark: #2563eb; --ring: 3px; --lift: 2px; }\n.tip { display: flex; padding: 8px; box-shadow: 0 var(--lift) 0 var(--ring) var(--mark), inset 0 0 0 var(--ring) #dc2626; font-family: Inter; font-size: 14px; line-height: 20px; }\n`;
    const dir = scratch({ "src/Tip/Tip.css": sheet, "src/Tip/Tip.tsx": 'import "./Tip.css";\nexport function Tip({ children }: { children: string }) {\n  return <p className="tip">{children}</p>;\n}\n' });
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Tip/Tip.tsx", figma.link);
    const first = await run(dir, "sync --apply", figma.link);
    expect(file(dir, "contracts/tip.contract.json")).toContain('"box-shadow": "0px {lift} 0px {ring} {mark}, inset 0px 0px 0px {ring} #dc2626"');
    expect([first.code, first.text.includes("created variable ring = 3px"), first.text.includes("a token in a shadow is not carried")]).toEqual([0, true, false]);
    const set = figma.sets.get(contract(dir, "tip").bindings.figma!.nodeId!)!;
    // Figma counts from the one at the bottom.
    expect(set.variants.map(({ layer }) => [layer!.values.shadow, Object.keys(layer!.bound).filter((key) => key.startsWith("shadow")).sort()])).toEqual([["inset 0px 0px 0px 3px #dc2626, 0px 2px 0px 3px #2563eb", ["shadow.0.spread", "shadow.1", "shadow.1.spread", "shadow.1.y"]]]);
    expect((await run(dir, "status", figma.link)).text).toContain("all in agreement");
    // With a border, the inner one's spread is its plain value.
    writeFileSync(`${dir}/src/Tip/Tip.css`, sheet.replace("padding: 8px;", "padding: 8px; border: 1px solid #000000;"));
    expect((await run(dir, "status", figma.link)).text).toContain("its shadow takes ring in code, and a token in a shadow is not carried");
  });
});

describe("the rules of a stylesheet", () => {
  it("finds where a line goes, with nested rules and layers, and none in a query", () => {
    const text = "@layer a { .x { color: red; &:hover { color: blue } } }\n@media (width > 1px) { .y { color: red } }\n/* .z { } */ .w{}\n";
    expect(rulesIn("a.css", text).map((rule) => [rule.selector, rule.line, rule.inner, rule.lines.map((one) => one.value)])).toEqual([[".x", 1, false, ["red"]], [":is(.x):hover", 1, true, ["blue"]], [".w", 3, false, []]]);
    const [x, hover, w] = rulesIn("a.css", text);
    const places = [...placesFor([{ rule: x!, lines: [["gap", "1px"]] }]), ...placesFor([{ rule: hover!, lines: [["color", "green"], ["gap", "2px"]] }]), ...placesFor([{ rule: w!, lines: [["gap", "3px"]] }])];
    expect(withSwaps(text, places)).toBe("@layer a { .x { color: red; gap: 1px; &:hover { color: green; gap: 2px; } } }\n@media (width > 1px) { .y { color: red } }\n/* .z { } */ .w{ gap: 3px;}\n");
  });

  it("reads nested rules, names and comments as Sass and Less mean them (0246)", () => {
    const text = `$brand: #2563eb; // a "quote, and a {
.card, .tile {
  color: $brand; // why
  @include soft;
  &--big { gap: 2px; &:hover { gap: 3px; } }
  .mark & { gap: 4px; }
  .m-#{$n} { gap: 5px; }
  @media (width > 1px) { gap: 6px; }
}
`;
    const rules = rulesIn("a.scss", text);
    expect(rules.map((rule) => rule.selector)).toEqual([".card, .tile", ".card--big, .tile--big", ":is(.card--big, .tile--big):hover", ".mark :is(.card, .tile)", ":is(.card, .tile) .m-#{$n}"]);
    const now = withSwaps(text, placesFor([{ rule: rules[0]!, lines: [["color", "var(--ink)"], ["gap", "1px"]] }]));
    expect(now).toBe(text.replace("color: $brand", "color: var(--ink)").replace("@include soft;\n", "@include soft;\n  gap: 1px;\n"));
  });

  it("tells which combinations a selector is for, and says where it cannot", () => {
    const it = { tag: "b", classes: ["t"] }, root = { tag: "div", classes: ["r", "big"] };
    const at = (selector: string, state = "default") => meets(selector, it, { state, values: { Tone: "danger", Open: "true" }, all: [it, root] });
    expect([".t", ".big .t", ".small > .t", ".r:hover .t", "div, b", ".t:not(.r)", ":is(.r, .t)", '[data-tone="danger"] .t', "[data-open] .t", '[data-tone="info"] .t', ".t::before"].map((one) => at(one))).toEqual([true, true, false, false, true, true, true, true, true, false, false]);
    // A state the component marks itself, as the setup says (0144).
    expect(["hover", "default"].map((state) => meets(".t[data-hovered]", it, { state, marks: { hover: "[data-hovered]" }, values: {}, all: [it, root] }))).toEqual([true, false]);
    expect([at(".r:hover .t", "hover"), at(".r:hover .t", "active"), at(".t:first-child"), at("[role=menu] .t")]).toEqual([true, true, undefined, undefined]);
  });
});
