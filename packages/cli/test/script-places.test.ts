// A designer's change lands in code however the component is styled (0173): where a value or a class stands in a script, and what a class can
// become. The last tests run the whole command in a real browser, with the stand-in for Figma: a plain stylesheet, styles in a script, and
// utility classes.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { loadProject } from "../src/react/read-props";
import { blocksFor, blocksOf, stylePlaces } from "../src/react/add-styles";
import { classesOf, ownScripts, placesIn } from "../src/react/script-places";
import { withSwaps } from "../src/react/swap";
import type { RawValue } from "@dsc/core";
import { change, contract, file, run, simFigma, withFigma } from "./run";
import { cleanup, scratch, scratchTailwind, tailwind } from "./scratch";

afterAll(cleanup);

const SHEET = `@layer utilities {
  .px-4 { padding-inline: calc(var(--spacing) * 4); }
  .p-\\[16px\\] { padding: 16px; }
  .rounded-\\(--radius-md\\) { border-radius: var(--radius-md); }
  .bg-brand { background-color: var(--brand); }
  .bg-accent { background-color: var(--accent); }
  .hover\\:bg-brand { &:hover { @media (hover: hover) { background-color: var(--brand); } } }
  .text-sm { font-size: 14px; line-height: 20px; }
}
/* .ghost { color: red } */ @font-face { src: url("a{b"); }
`;
const classes = classesOf("app.css", SHEET);
const swaps = (script: string, from: string, to: string, fields: string[], form?: string) =>
  placesIn("a.tsx", script, [[0, script.length]], { from, to, fields }, classes, (token) => ({ "--spacing": "4px" })[token], form).map((one) => [one.from, one.to, one.line, (one.rules ?? []).map((rule) => rule.to)]);

describe("where a value stands in a script", () => {
  it("finds the classes of a stylesheet, whatever stands around them", () => {
    expect([...classes.keys()]).toEqual(["px-4", "p-[16px]", "rounded-(--radius-md)", "bg-brand", "bg-accent", "hover:bg-brand", "text-sm"]);
    expect(SHEET.slice(0, classes.get("hover:bg-brand")![0]!.end).endsWith("} } }")).toBe(true);
  });

  it("changes a class for one that sets the wanted value, and says the rule the build has yet to make", () => {
    const form = "{name}-[{value}]";
    // The number of a scale, and then the form for a value of one's own. A value that is on no step of the scale has the second alone.
    expect(swaps('const a = "flex px-4";', "16px", "20px", ["padding-left", "padding-right"], form)).toEqual([
      ["px-4", "px-5", 1, [".px-5{ padding-inline: calc(var(--spacing) * 5); }"]], ["px-4", "px-[20px]", 1, [".px-\\[20px\\]{ padding-inline: 20px; }"]]]);
    expect(swaps('const a = "px-4";', "16px", "19px", ["padding-left"], form).map((one) => one[1])).toEqual(["px-[19px]"]);
    expect(swaps('const a = "px-4";', "16px", "19px", ["padding-left"])).toEqual([]);
    // The value in the class's own name, and a token alone in round brackets.
    expect(swaps('const a = "p-[16px]";', "16px", "20px", ["padding-left"])).toEqual([["p-[16px]", "p-[20px]", 1, [".p-\\[20px\\]{ padding: 20px; }"]]]);
    expect(swaps('const a = "rounded-(--radius-md)";', "var(--radius-md)", "var(--radius-sm)", ["border-top-left-radius"]).map((one) => one[1])).toEqual(["rounded-(--radius-sm)"]);
    expect(swaps('const a = "rounded-(--radius-md)";', "var(--radius-md)", "6px", ["border-top-left-radius"]).map((one) => one[1])).toEqual(["rounded-[6px]"]);
    // A class that is there already needs no rule, and one with a condition keeps it.
    expect(swaps('const a = "bg-brand";', "var(--brand)", "var(--accent)", ["background-color"])).toEqual([["bg-brand", "bg-accent", 1, []]]);
    expect(swaps('const a = "hover:bg-brand";', "var(--brand)", "#ff0000", ["background-color"], form)).toEqual([
      ["hover:bg-brand", "hover:bg-[#ff0000]", 1, [".hover\\:bg-\\[\\#ff0000\\]{ &:hover { @media (hover: hover) { background-color: #ff0000; } } }"]]]);
    // A class that sets another field is no place, nor one that is known to give another value or to set the other two sides.
    expect(swaps('const a = "text-sm bg-brand";', "16px", "20px", ["padding-left"], form)).toEqual([]);
    expect(swaps('const a = "px-4 p-[16px]";', "12px", "20px", ["padding-left"], form)).toEqual([]);
    expect(swaps('const a = "px-4";', "16px", "20px", ["padding-top"], form)).toEqual([]);
  });

  it("finds a value in a template, in an object and as a number", () => {
    const script = 'const A = styled.div`\n  color: red;\n  padding: 12px ${x} 12px;\n`;\nconst b = { paddingInline: "12px", gap: 12, width: wide ? "12px" : 3 };\nconst c = "12px";\n';
    expect(swaps(script, "12px", "16px", ["padding-left", "padding-right"])).toEqual([["12px", "16px", 3, []], ["12px", "16px", 5, []]]);
    expect(swaps(script, "12px", "16px", ["column-gap", "gap"])).toEqual([["12", "16", 5, []]]);
    expect(swaps(script, "12px", "var(--space-3)", ["gap"])).toEqual([["12", '"var(--space-3)"', 5, []]]);
    expect(swaps(script, "12px", "16px", ["width"])).toEqual([["12px", "16px", 5, []]]);
  });
});

it("takes as a component's own what it alone is made with", () => {
  const dir = scratch({
    "src/Two/Two.styles.ts": 'export const two = "a";\n', "src/Two/shared.ts": 'export const both = "b";\n', "src/Two/Other.tsx": 'import { both } from "./shared";\nexport const Other = () => <i className={both} />;\n',
    "src/Two/Two.tsx": 'import { both } from "./shared";\nimport { two } from "./Two.styles";\nconst mine = "c";\nconst ours = "d";\nexport const variants = { a: mine };\nexport function Two() {\n  return <b className={`${two} ${both} ${ours} ${variants.a}`} />;\n}\nexport function Tail() {\n  return <i className={ours} />;\n}\n',
  });
  const own = ownScripts(loadProject(dir, "tsconfig.json"), ["src/Two/Two.tsx", "src/Two/Two.styles.ts", "src/Two/shared.ts"], "src/Two/Two.tsx", "Two");
  const text = file(dir, "src/Two/Two.tsx");
  expect([...own.keys()]).toEqual(["src/Two/Two.tsx", "src/Two/Two.styles.ts"]);
  expect(own.get("src/Two/Two.tsx")!.map(([a, b]) => text.slice(a, b).split("\n")[0]).sort()).toEqual(["const mine = \"c\";", "export const variants = { a: mine };", "export function Two() {"]);
});

describe("a designer's change, over the whole command", () => {
  const changed = async (dir: string, target: string, set: Record<string, number>) => {
    withFigma(dir);
    const figma = simFigma();
    await run(dir, `generate ${target}`, figma.link);
    const first = await run(dir, "sync --apply", figma.link);
    const one = [...figma.sets.values()][0]!;
    figma.designer(one.nodeId, [{ op: "look", tokens: {}, variants: one.variants.map((variant) => ({ nodeId: variant.nodeId, layers: [{ path: [], set }] })) }]);
    const second = await run(dir, "sync --apply", figma.link);
    return { first, second, figma };
  };
  const SIDES = { paddingLeft: 20, paddingRight: 20 };

  it("goes into a plain stylesheet, where no other component has its classes", async () => {
    const files = (extra = "") => ({
      "src/Note/Note.css": ".note { margin: 0; padding: 4px 12px; font-family: Inter; }\n",
      "src/Note/Note.tsx": 'import "./Note.css";\nexport function Note({ children }: { children: string }) {\n  return <p className="note">{children}</p>;\n}\n',
      ...(extra ? { "src/Note/Use.tsx": extra } : {}),
    });
    const dir = scratch(files());
    const { second } = await changed(dir, "src/Note/Note.tsx", SIDES);
    expect([second.code, second.text.includes("src/Note/Note.css: now uses 20px in place of 12px (line 1)"), file(dir, "src/Note/Note.css")]).toEqual([0, true, ".note { margin: 0; padding: 4px 20px; font-family: Inter; }\n"]);
    const shared = scratch(files('export const Use = () => <p className="note wide" />;\n'));
    const other = await changed(shared, "src/Note/Note.tsx", SIDES);
    expect([other.second.code, other.second.text.includes("src/Note/Use.tsx has its class note"), file(shared, "src/Note/Note.css").includes("12px")]).toEqual([1, true, true]);
  });

  it("goes into styles in a script", async () => {
    const dir = scratch({
      "src/Note/Note.tsx": 'const look = { margin: 0, paddingInline: 12, paddingBlock: "4px", fontFamily: "Inter" };\nexport function Note({ children }: { children: string }) {\n  return <p style={look}>{children}</p>;\n}\n',
    });
    const { second } = await changed(dir, "src/Note/Note.tsx", SIDES);
    expect([second.code, second.text.includes("src/Note/Note.tsx: now uses 20 in place of 12 (line 1)"), file(dir, "src/Note/Note.tsx").split("\n")[0]]).toEqual([0, true, 'const look = { margin: 0, paddingInline: 20, paddingBlock: "4px", fontFamily: "Inter" };']);
  });

  it("goes into the classes of a component, and says that the styles have to be built", async () => {
    const dir = scratchTailwind({
      "src/Note/Note.tsx": 'const look = "inline-flex px-3 py-1 [font-family:Inter]";\nexport function Note({ children }: { children: string }) {\n  return <p className={look}>{children}</p>;\n}\n',
    });
    change(dir, "dsc.config.json", '"width": "320px"', '"width": "320px", "classes": "{name}-[{value}]"');
    const { first, second, figma } = await changed(dir, "src/Note/Note.tsx", SIDES);
    expect([first.code, second.code, second.text.includes("px-5 in place of px-3 (line 1)"), second.text.includes("has no rule yet for px-5. Build your styles before the next run.")]).toEqual([0, 1, true, true]);
    expect(file(dir, "src/Note/Note.tsx").split("\n")[0]).toBe('const look = "inline-flex px-5 py-1 [font-family:Inter]";');
    execFileSync(process.execPath, [path.join(tailwind, "build.mjs"), dir], { stdio: "pipe" });
    const built = await run(dir, "status", figma.link);
    expect([built.code, built.text.includes("all in agreement")]).toEqual([0, true]);
  });

  it("gives one variant a class of its own, and replaces the one that says the same (0242)", async () => {
    const dir = scratchTailwind({
      "src/Note/Note.tsx": `const base = "inline-flex px-3 py-1 [font-family:Inter]";
const tones = { info: "bg-[#e0f2ff]", danger: "bg-[#ffe0e0] hover:bg-[#ffcccc]", quiet: "rounded-[8px] bg-[#eeeeee]" };
export function Note({ tone = "info", children }: { tone?: keyof typeof tones; children: string }) {
  return <p className={[base, tones[tone]].join(" ")}>{children}</p>;
}
`,
    });
    change(dir, "dsc.config.json", '"width": "320px"', '"width": "320px", "classes": "{name}-[{value}]"');
    execFileSync(process.execPath, [path.join(tailwind, "build.mjs"), dir], { stdio: "pipe" });
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Note/Note.tsx", figma.link);
    await run(dir, "sync --apply", figma.link);
    const node = contract(dir, "note").bindings.figma!.nodeId!;
    const restyle = (on: (values: Record<string, string>) => boolean, set: Record<string, RawValue>) =>
      figma.designer(node, [{ op: "look", tokens: {}, variants: figma.sets.get(node)!.variants.filter((one) => on(one.values)).map(({ nodeId }) => ({ nodeId, layers: [{ path: [], set }] })) }]);
    const corners = (n: number) => ({ topLeftRadius: n, topRightRadius: n, bottomRightRadius: n, bottomLeftRadius: n });
    restyle((one) => one.Tone === "Danger", corners(2));
    const first = await run(dir, "sync --apply", figma.link);
    expect(first.text).toContain('src/Note/Note.tsx: now has rounded-[2px] in "bg-[#ffe0e0] hover:bg-[#ffcccc]" (line 2)');
    expect([first.text.includes("By hand"), file(dir, "src/Note/Note.tsx").includes('danger: "bg-[#ffe0e0] hover:bg-[#ffcccc] rounded-[2px]"')]).toEqual([false, true]);
    execFileSync(process.execPath, [path.join(tailwind, "build.mjs"), dir], { stdio: "pipe" });
    const built = await run(dir, "status", figma.link);
    expect([built.code, built.text.includes("all in agreement")]).toEqual([0, true]);
    // In one state alone, with what stands before a class for it.
    restyle((one) => one.Tone === "Danger" && one.State === "Hover", corners(6));
    const hover = await run(dir, "sync --apply", figma.link);
    expect([hover.text.includes("By hand"), file(dir, "src/Note/Note.tsx").includes("rounded-[2px] hover:rounded-[6px]")]).toEqual([false, true]);
    execFileSync(process.execPath, [path.join(tailwind, "build.mjs"), dir], { stdio: "pipe" });
    expect((await run(dir, "status", figma.link)).text).toContain("all in agreement");
    // Taken back in Figma, one after the other, each goes out again: what is left gives the value.
    for (const [state, n, gone, left] of [["Hover", 2, "hover:rounded-[6px]", " rounded-[2px]"], ["", 0, "rounded-[2px]", ""]] as const) {
      restyle((one) => one.Tone === "Danger" && (!state || one.State === state), corners(n));
      const back = await run(dir, "sync --apply", figma.link);
      expect(back.text).toContain(`src/Note/Note.tsx: no longer has ${gone} (line 2)`);
      expect([back.code, file(dir, "src/Note/Note.tsx").includes(`danger: "bg-[#ffe0e0] hover:bg-[#ffcccc]${left}"`)]).toEqual([0, true]);
    }
  }, 120_000);

  it("uses what stands before a class for an option, a token\'s own name, and a form that names the property (0244)", async () => {
    const dir = scratchTailwind({
      "src/tailwind.css": '@import "tailwindcss/theme.css" layer(theme);\n@import "tailwindcss/utilities.css" layer(utilities);\n@import "./tokens.css";\n@theme inline { --color-brand: var(--brand); --color-line: var(--line); }\n:root { --brand: #2563eb; --line: #cbd5e1; }\n',
      "src/Note/Note.tsx": `export function Note({ size = "md", children }: { size?: "md" | "sm"; children: string }) {
  return <p data-size={size} className="inline-flex border border-line px-3 text-brand data-[size=sm]:px-2 data-[size=sm]:gap-1 [font-family:Inter]">{children}</p>;
}
`,
    });
    change(dir, "dsc.config.json", '"width": "320px"', '"width": "320px", "classes": ["{name}-[{value}]", "[{property}:{value}]"]');
    expect((await run(dir, "generate src/Note/Note.tsx")).code).toBe(0);
    const it = JSON.parse(file(dir, "contracts/note.contract.json")) as { when?: object[] };
    writeFileSync(path.join(dir, "contracts/note.contract.json"), JSON.stringify({ ...it, when: [...(it.when ?? []), { if: { size: "sm" }, set: { root: { "border-color": "{brand}", "box-shadow": "0px 2px 6px 0px #000000/20%" } } }] }));
    const { text } = await run(dir, "sync");
    expect(text).toMatch(/Note\.tsx: add data-\[size=sm\]:border-brand data-\[size=sm\]:\[box-shadow:0px_2px_6px_0px_rgb\(0_0_0_\/_20%\)\] in /);
    expect(text).not.toContain("By hand");
    change(dir, "dsc.config.json", '"[{property}:{value}]"', '"{value}"');
    expect((await run(dir, "status")).text).toContain("code.classes: must hold {name} and {value}");
  });

  it("takes a library's class for no name a value can stand behind, and puts its own over the library's layer (0244)", async () => {
    const dir = scratchTailwind({
      "src/tailwind.css": '@import "tailwindcss/theme.css" layer(theme);\n@import "tailwindcss/utilities.css" layer(utilities);\n@import "./tokens.css";\n@layer utilities { @layer lib { .tag { background-color: #eeeeee; font-size: 14px; line-height: 20px; } .tag-warn { background-color: #ffeecc; } } }\n@source "./Tag";\n',
      "src/Tag/Tag.tsx": `const TONES = { plain: "tag-plain", warn: "tag-warn" };
export function Tag({ tone = "plain", children }: { tone?: "plain" | "warn"; children: string }) {
  return <p className={\`tag \${TONES[tone]} inline-flex px-3 [font-family:Inter]\`}>{children}</p>;
}
`,
    });
    change(dir, "dsc.config.json", '"width": "320px"', '"width": "320px", "classes": ["{name}-[{value}]", "[{property}:{value}]"]');
    expect((await run(dir, "generate src/Tag/Tag.tsx")).code).toBe(0);
    const it = JSON.parse(file(dir, "contracts/tag.contract.json")) as { when?: object[] };
    writeFileSync(path.join(dir, "contracts/tag.contract.json"), JSON.stringify({ ...it, when: [...(it.when ?? []), { if: { tone: "warn" }, set: { root: { "background-color": "#123456" } } }] }));
    const { text } = await run(dir, "sync");
    expect(text).toContain('Tag.tsx: add [background-color:#123456] in "tag-warn"');
    expect(text).not.toContain("By hand");
  });

  it("tells the block of a variant by the words around it, in the forms people write (0247)", () => {
    const cells = ["calm", "loud"].flatMap((tone) => ["default", "hover"].map((state) => [`${tone}/${state}`, { state, values: { tone, wide: String(tone === "loud") }, parts: new Map([["root", { tag: "p", classes: [] }]]) }] as const));
    const added = (text: string, on: string[], value = "6px") => {
      const blocks = blocksOf(new Map([["a.ts", [[0, text.length]]]]), new Map([["a.ts", text]]));
      const [first] = blocksFor({ part: "root", set: {}, at: {}, cells: on }, [["border-radius", value]], blocks, new Map(cells));
      return first && withSwaps(text, stylePlaces(first));
    };
    const loud = ["loud/default", "loud/hover"];
    const forms: [string, string[], string | undefined][] = [
      ['const P = styled.p`color: red;${(p) => p.$tone === "loud" && css`color: blue;`}`;', loud, 'const P = styled.p`color: red;${(p) => p.$tone === "loud" && css`color: blue; border-radius: 6px;`}`;'],
      ['const P = styled.p`color: red;${(p) => p.wide ? css`color: blue` : css`color: tan`}`;', loud, 'const P = styled.p`color: red;${(p) => p.wide ? css`color: blue; border-radius: 6px;` : css`color: tan`}`;'],
      ['const P = styled("p")({ color: "red", variants: [{ props: { tone: "loud" }, style: { color: "blue" } }] });', loud, 'const P = styled("p")({ color: "red", variants: [{ props: { tone: "loud" }, style: { color: "blue", borderRadius: "6px" } }] });'],
      ['const loudStyles = style({ color: vars.ink.deep, "&:hover": { color: "tan" } });', ["loud/hover"], 'const loudStyles = style({ color: vars.ink.deep, "&:hover": { color: "tan", borderRadius: "6px" } });'],
      ["switch (tone) { case 'calm': return css({ color: 'red' }); case 'loud': return css({}); }", loud, undefined],
      ["const tones = { calm: { color: 'red' }, loud: {} };", loud, "const tones = { calm: { color: 'red' }, loud: { borderRadius: '6px'} };"],
      ["const tones = { calm: { color: 'red' } };", loud, undefined],
    ];
    for (const [text, on, now] of forms) expect(added(text, on)).toBe(now);
    // A token a compiler named is said as the file says the others, and never by that name.
    expect(added('const loud = style({ color: vars.ink.deep });', loud, "var(--ink-pale__1x2y3z4)")).toBe('const loud = style({ color: vars.ink.deep, borderRadius: vars.ink.pale });');
    expect(added('const loud = style({ color: "red" });', loud, "var(--ink-pale__1x2y3z4)")).toBe(undefined);
  });

  it("adds a line to the object or the template that is for the variant, as the file writes its own (0247)", async () => {
    const tsx = `import type { CSSProperties } from "react";
const made = new Map<string, string>();
function css(text: TemplateStringsArray, ...values: unknown[]) {
  const body = String.raw(text, ...values);
  if (!made.has(body)) {
    made.set(body, "x" + made.size);
    document.head.appendChild(document.createElement("style")).textContent = "." + made.get(body) + " {" + body + "}";
  }
  return made.get(body)!;
}
const base: CSSProperties = { display: 'inline-flex', padding: 8, fontFamily: 'Inter', fontSize: 14, lineHeight: '20px' };
const tones: Record<string, CSSProperties> = {
  calm: { background: '#eeeeee' },
  loud: {
    background: '#ffcccc',
  },
};
const thick = css\`
  border: 2px solid #222222;
  &:hover { opacity: 0.8; }
\`;
export function Lid({ tone = 'calm', size = 'md', children }: { tone?: 'calm' | 'loud'; size?: 'md' | 'lg'; children: string }) {
  return <p className={size === 'lg' ? thick : undefined} style={{ ...base, ...tones[tone] }}>{children}</p>;
}
`;
    const dir = scratch({ "src/Lid/Lid.tsx": tsx });
    const at = path.join(dir, "contracts/lid.contract.json");
    expect((await run(dir, "generate src/Lid/Lid.tsx")).code).toBe(0);
    await run(dir, "sync --apply");
    const ask = async (rule: object) => {
      const it = JSON.parse(file(dir, "contracts/lid.contract.json")) as { when?: object[] };
      writeFileSync(at, JSON.stringify({ ...it, when: [...(it.when ?? []), rule] }));
      const { text } = await run(dir, "sync --apply");
      return [text.includes("By hand"), text] as const;
    };
    const round = (length: string) => Object.fromEntries(["top-left", "top-right", "bottom-right", "bottom-left"].map((one) => [`border-${one}-radius`, length]));
    const [hand, text] = await ask({ if: { tone: "loud" }, set: { root: round("6px") } });
    const one = tsx.replace("    background: '#ffcccc',\n", "    background: '#ffcccc',\n    borderRadius: '6px',\n");
    expect([hand, file(dir, "src/Lid/Lid.tsx")]).toEqual([false, one]);
    expect(text).toContain("src/Lid/Lid.tsx: now has borderRadius: '6px' in loud (line 14)");
    // The template under the condition that is for the size, after what it has.
    expect((await ask({ if: { size: "lg" }, set: { children: { "letter-spacing": "1px" } } }))[0]).toBe(false);
    const two = one.replace("{ opacity: 0.8; }\n", "{ opacity: 0.8; }\n  letter-spacing: 1px;\n");
    expect(file(dir, "src/Lid/Lid.tsx")).toBe(two);
    // All of them: the object that every one has, in numbers as it has them. What moves along is held, and a line's height keeps its unit.
    expect((await ask({ if: {}, set: { root: { gap: "4px" }, children: { "line-height": "22px" } } }))[0]).toBe(false);
    expect(file(dir, "src/Lid/Lid.tsx")).toBe(two.replace("lineHeight: '20px' }", "lineHeight: '22px', gap: 4 }"));
    expect((await run(dir, "status")).text).toContain("all in agreement");
  });
});
