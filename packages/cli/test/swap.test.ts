import { afterAll, describe, expect, it } from "vitest";
import { loadProject } from "../src/react/read-props";
import { ownSheets, placesOf, withSwaps } from "../src/react/swap";
import { cleanup, scratch } from "./scratch";

afterAll(cleanup);

describe("where a stylesheet uses a token", () => {
  const css = [
    ".button {",
    "  gap: var(--space-2);",
    "  /* was: gap: var(--space-2); */",
    "  padding: var( --space-2 ) var(--space-20);",
    "  margin: var(--space-2, 8px);",
    "  width: calc(var(--space-2)*2);",
    "}",
  ].join("\n");

  it("finds var(--name) outside comments, with no fallback, and not a longer name", () => {
    const places = placesOf("a.module.css", css, "var(--space-2)", "var(--space-1)");
    expect(places.map((place) => [place.line, css.slice(place.at, place.at + 7), place.now, place.was])).toEqual([[2, "space-2", "--space-1", "--space-2"], [4, "space-2", "--space-1", "--space-2"], [6, "space-2", "--space-1", "--space-2"]]);
    expect(placesOf("a.module.css", css, "var(--space)", "var(--x)")).toEqual([]);
  });

  it("changes the token's name at the places given, and nothing else", () => {
    const [gap, padding, width] = placesOf("a.module.css", css, "var(--space-2)", "var(--space-10)");
    expect(withSwaps(css, [gap!])).toBe(css.replace("gap: var(--space-2);", "gap: var(--space-10);"));
    // Places are counted in the text as it was, so several change at once whatever their order.
    expect(withSwaps(css, [width!, gap!, padding!])).toBe(css.replace("gap: var(--space-2);", "gap: var(--space-10);").replace("var( --space-2 )", "var( --space-10 )").replace("calc(var(--space-2)", "calc(var(--space-10)"));
    expect(withSwaps(css, [])).toBe(css);
  });

  it("gives a plain value for a token the whole of what stands there (0088)", () => {
    const [gap, padding] = placesOf("a.module.css", css, "var(--space-2)", "6px");
    expect([gap!.now, gap!.was, withSwaps(css, [gap!, padding!])]).toEqual(["6px", "--space-2", css.replace("gap: var(--space-2);", "gap: 6px;").replace("var( --space-2 )", "6px")]);
  });
});

describe("where a stylesheet writes a plain value (0088)", () => {
  const css = [
    ".center, .b12px:hover {",
    "  padding: 8px 12px;",
    "  /* was: gap: 12px; */",
    "  gap: 12px;",
    "  --pad: 12px;",
    "  margin: 112px 12px5 1.12px 12px;",
    "  border-radius: 12PX;",
    "  width: calc(12px * 2);",
    "  color: #2563EB;",
    "  align-items: center;",
    "  text-align: center",
    "}",
    "@media (min-width: 12px) { .x { gap: 12px } }",
  ].join("\n");
  const at = (from: string, to: string, fields: string[]) => placesOf("a.module.css", css, from, to, fields).map((place) => [place.line, css.slice(place.at, place.at + place.from.length), place.to]);

  it("finds it as a word of its own in the value of a declaration that can set the field, and in a custom property", () => {
    // Not in a selector, a comment, a longer number, a media query's condition, or a property of another kind.
    expect(at("12px", "16px", ["padding-left", "padding-right"])).toEqual([[2, "12px", "16px"], [5, "12px", "16px"]]);
    expect(at("12px", "var(--space-3)", ["gap"])).toEqual([[4, "12px", "var(--space-3)"], [5, "12px", "var(--space-3)"], [13, "12px", "var(--space-3)"]]);
    expect(at("12px", "8px", ["margin-right"])).toEqual([[5, "12px", "8px"], [6, "12px", "8px"]]);
    // In either case, and inside a function.
    expect(at("12px", "4px", ["border-top-left-radius"])).toEqual([[5, "12px", "4px"], [7, "12PX", "4px"]]);
    expect(at("12px", "20px", ["width"])).toEqual([[5, "12px", "20px"], [8, "12px", "20px"]]);
    expect(at("#2563eb", "#000000", ["color"])).toEqual([[9, "#2563EB", "#000000"]]);
    // A word: never the class of that name. A property that shares the field's first word is looked at too; the trial decides.
    expect(at("center", "flex-start", ["align-items"])).toEqual([[10, "center", "flex-start"], [11, "center", "flex-start"]]);
    expect(at("center", "left", ["text-align"])).toEqual([[11, "center", "left"]]);
    // With no field named, in a custom property alone.
    expect(at("12px", "16px", [])).toEqual([[5, "12px", "16px"]]);
  });

  it("changes the value at the places given, and nothing else", () => {
    const [padding] = placesOf("a.module.css", css, "12px", "16px", ["padding-left"]);
    expect([padding!.now, padding!.was, withSwaps(css, [padding!])]).toEqual(["16px", "12px", css.replace("padding: 8px 12px;", "padding: 8px 16px;")]);
  });
});

describe("which stylesheets are a component's alone", () => {
  it("counts every way a file can take a stylesheet, decides who builds on it by the path that is named, names the other exports, and takes none outside the folder", () => {
    const sheet = ".root { gap: var(--space-2); }\n";
    const part = (name: string, more = "") => `import styles from "./${name}.module.css";\n${more}export function ${name}() {\n  return <div className={styles.root} />;\n}\n`;
    const files: Record<string, string> = {};
    // Each of these is taken by a second file in another way. None is the component's alone.
    const ways: [string, string][] = [["Req", 'const styles = require("../Req/Req.module.css");\nexport const a = styles;\n'], ["Dyn", 'export const b = () => import("../Dyn/Dyn.module.css");\n'], ["Reex", 'export * from "../Reex/Reex.module.css";\n'], ["Eq", 'import styles = require("../Eq/Eq.module.css");\nexport const c = styles;\n']];
    for (const [name, user] of ways) Object.assign(files, { [`src/${name}/${name}.tsx`]: part(name), [`src/${name}/${name}.module.css`]: sheet, [`src/use/${name}.ts`]: user });
    // Two components whose stylesheets have one file name. Only B's builds on another, and that one is named by its path.
    const same = (name: string) => `import styles from "./styles.module.css";\nexport function ${name}() {\n  return <div className={styles.root} />;\n}\n`;
    Object.assign(files, { "src/A/A.tsx": same("A"), "src/A/styles.module.css": sheet, "src/B/B.tsx": same("B"), "src/B/styles.module.css": '.root { composes: root from "../Base/styles.module.css"; }\n', "src/Base/Base.tsx": same("Base"), "src/Base/styles.module.css": sheet });
    // 5ysec-1: a path the tool cannot resolve, in a stylesheet or in a file, that ends in a stylesheet's file name counts as naming it.
    // One that ends in another file name does not, and neither does one that resolves to another stylesheet of that name (B's, above).
    const one = (name: string) => ({ [`src/${name}/${name}.tsx`]: part(name), [`src/${name}/${name}.module.css`]: sheet });
    Object.assign(files, one("Far"), one("Alias"), one("Near"), { "src/use/far.module.css": '.x { composes: root from "components/Far.module.css"; }\n', "src/use/far.ts": 'import "./far.module.css";\nimport "@/Alias/Alias.module.css";\nimport "@/Alias/Other.module.css";\n' });
    // The component that is rendered is the second thing its file exports.
    files["src/Two/Two.tsx"] = part("Two", "export function Lead() {\n  return null;\n}\n");
    files["src/Two/Two.module.css"] = sheet;
    // A file that exports a number, a text and true/false beside its component (0091), and one that exports a list.
    files["src/Sized/Sized.tsx"] = part("Sized", 'export const SIZE = 20;\nexport const NAME: string = "sized";\nexport const ON = true;\n');
    files["src/Sized/Sized.module.css"] = sheet;
    files["src/Listed/Listed.tsx"] = part("Listed", "export const SIZES = [16, 20];\n");
    files["src/Listed/Listed.module.css"] = sheet;
    // What the component only wraps is the component (0244).
    files["src/Wrapped/Wrapped.tsx"] = 'import { memo } from "react";\nimport styles from "./Wrapped.module.css";\nexport function Plain() {\n  return <div className={styles.root} />;\n}\nconst Inner = memo(Plain);\nexport const Wrapped = Object.assign(Inner, { displayName: "Wrapped" });\n';
    files["src/Wrapped/Wrapped.module.css"] = sheet;
    // A component that imports no stylesheet: the page's own stylesheet brings its in (0255).
    files["src/Paged/Paged.tsx"] = 'export function Paged() {\n  return <div className="rt-Paged" />;\n}\n';
    files["src/Paged/Paged.css"] = ".rt-Paged { padding: 4px; }\n";
    // A stylesheet beside the setup file's folder.
    files["src/Out/Out.tsx"] = 'import styles from "../../../outside.module.css";\nexport function Out() {\n  return <div className={styles.root} />;\n}\n';
    const dir = scratch(files);
    const project = loadProject(dir, "tsconfig.json");
    const why = (file: string, css: string, name: string) => {
      const { own, others } = ownSheets(project, [css], file, name);
      return own.length ? "its own" : others.get(css);
    };
    expect(ways.map(([name]) => why(`src/${name}/${name}.tsx`, `src/${name}/${name}.module.css`, name))).toEqual(ways.map(([name]) => `src/use/${name}.ts imports it, not src/${name}/${name}.tsx alone`));
    expect([why("src/A/A.tsx", "src/A/styles.module.css", "A"), why("src/B/B.tsx", "src/B/styles.module.css", "B"), why("src/Base/Base.tsx", "src/Base/styles.module.css", "Base")]).toEqual(["its own", "its own", "src/B/styles.module.css names it, to build on it"]);
    const guess = " (by a path that was not found; it ends in this file name)";
    expect(["Far", "Alias", "Near"].map((name) => why(`src/${name}/${name}.tsx`, `src/${name}/${name}.module.css`, name))).toEqual([`src/use/far.module.css names it, to build on it${guess}`, `src/use/far.ts imports it, not src/Alias/Alias.tsx alone${guess}`, "its own"]);
    expect([why("src/Two/Two.tsx", "src/Two/Two.module.css", "Two"), why("src/Two/Two.tsx", "src/Two/Two.module.css", "Lead")]).toEqual(["src/Two/Two.tsx also exports Lead, which it may style", "src/Two/Two.tsx also exports Two, which it may style"]);
    expect([why("src/Sized/Sized.tsx", "src/Sized/Sized.module.css", "Sized"), why("src/Listed/Listed.tsx", "src/Listed/Listed.module.css", "Listed")]).toEqual(["its own", "src/Listed/Listed.tsx also exports SIZES, which it may style"]);
    expect(why("src/Wrapped/Wrapped.tsx", "src/Wrapped/Wrapped.module.css", "Wrapped")).toBe("its own");
    expect(why("src/Out/Out.tsx", "../../outside.module.css", "Out")).toBe("it is outside the folder of dsc.config.json");
    // Named in the setup file (code.sheet), it is the component's own; without that, no file imports it.
    const paged = (sheet?: string) => ((got) => (got.own.length ? "its own" : got.others.get("src/Paged/Paged.css")))(ownSheets(project, ["src/Paged/Paged.css"], "src/Paged/Paged.tsx", "Paged", sheet));
    expect([paged(), paged("{file}.css"), paged("{file}.module.css")]).toEqual(["no file of the project imports it, not src/Paged/Paged.tsx", "its own", "no file of the project imports it, not src/Paged/Paged.tsx"]);
  });
});
