import { createHash } from "node:crypto";
import { copyFileSync, existsSync, readdirSync, readFileSync, utimesSync, writeFileSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { CSS_PROPS, OVER, PIECES } from "@dsc/core";
import type { RawLook, RenderJob } from "@dsc/core";
import { renderLooks, waitFor } from "../src/react/render";
import type { Rendered, RenderOptions } from "../src/react/render";
import { cleanup, fixture, scratch } from "./scratch";

afterAll(() => {
  vi.unstubAllEnvs();
  cleanup();
  for (const socket of held) socket.destroy();
  silent.close();
});

// Whether a browser is installed is asked of the reader itself. A job whose file is not there never starts one.
const asked = await renderLooks({ root: fixture, styles: [] }, [{ key: "asked", file: "src/Nowhere.tsx", exportName: "Nowhere", cases: [] }]);
const noBrowser = JSON.stringify([...asked]).includes("no Chrome, Chromium or Edge was found");
const browser = it.skipIf(noBrowser);

const ODD = `export function Odd({ mode }: { mode?: string }) {
  if (mode === "throw") throw new Error("it broke");
  if (mode === "screen") return <p>{["(prefers-color-scheme: dark)", "(forced-colors: active)"].map((query) => matchMedia(query).matches).join()}</p>;
  return mode === "empty" ? null : <p style={{ textDecoration: "underline" }}>{" fine "}<b>bold</b>{" day "}</p>;
}
export default function Plain() {
  return <p>plain</p>;
}
`;
/** Elements side by side in a line, a box's own words in one piece among them, and words with elements in them. */
const INLINE = `export function Inline({ label }: { label?: string }) {
  return (
    <div style={{ textDecoration: "underline", font: "16px/20px Arial" }}>
      <label>{label} <span style={{ color: "red" }}>*</span></label>
      <p><i>one</i> <b style={{ marginLeft: 4 }}>two</b><em>three</em></p>
      <p><u>before</u> the words</p>
      <p>Showing <b>{label}</b> of many</p>
      <p>Words <svg width="8" height="8" /> around a drawing</p>
    </div>
  );
}
`;
/**
 * Words in fonts only the project has, under family names no machine has: one from font files its stylesheet names, one whose address never
 * answers, and one in two pieces, of which the words need the one that is a file and the other never answers.
 */
const SHIPPED = `import styles from "./Shipped.module.css";
export const Shipped = () => <p className={styles.x}>one <b>two</b></p>;
export const Slow = () => <p className={styles.slow}>one <b>two</b></p>;
export const Pieces = () => <p className={styles.pieces}>one <b>two</b></p>;
`;
const shippedCss = (never: string) => `@font-face { font-family: "Shipped by the project"; font-weight: 400; src: url("inter-ui/Inter (web)/Inter-Regular.woff2") format("woff2"); }
@font-face { font-family: "Shipped by the project"; font-weight: 500; src: url("inter-ui/Inter (web)/Inter-Medium.woff2") format("woff2"); }
@font-face { font-family: "Never answers"; src: url("${never}/a.woff2") format("woff2"); }
@font-face { font-family: "In pieces"; unicode-range: U+0-FF; src: url("inter-ui/Inter (web)/Inter-Regular.woff2") format("woff2"); }
@font-face { font-family: "In pieces"; unicode-range: U+400-4FF; src: url("${never}/b.woff2") format("woff2"); }
.x { margin: 0; font: 500 100px/120px "Shipped by the project", serif; }
.slow { margin: 0; font: 100px/120px "Never answers", serif; }
.pieces { margin: 0; font: 100px/120px "In pieces", serif; }
`;
/** A server that takes a request and never answers it. */
const held = new Set<net.Socket>();
const silent = net.createServer((socket) => void held.add(socket));
const values = { variant: "primary", size: "md" };
const props = { ...values, children: "dsc:children" };
const button: RenderJob = {
  key: "ui.button",
  file: "src/Button/Button.tsx",
  exportName: "Button",
  cases: [
    { values, state: "default", props },
    { values, state: "hover", props },
    { values, state: "active", props },
    { values, state: "focus-visible", props },
    { values, state: "disabled", props: { ...props, disabled: true } },
    { values, state: "default", flip: "fullWidth", props: { ...props, fullWidth: true } },
  ],
};
const alertProps = { tone: "info", title: "dsc:title", children: "dsc:children" };
const alert: RenderJob = {
  key: "ui.alert",
  file: "src/Alert/Alert.tsx",
  exportName: "Alert",
  cases: [
    { values: { tone: "info" }, state: "default", props: alertProps },
    { values: { tone: "info" }, state: "default", flip: "dismissible", props: { ...alertProps, dismissible: true } },
  ],
};
const once = (values: Record<string, string>, texts: Record<string, string>) => [{ values, state: "default", props: { ...values, ...texts } }];
const badge: RenderJob = { key: "ui.badge", file: "src/Badge/Badge.tsx", exportName: "Badge", cases: once({ tone: "neutral", size: "md" }, { children: "dsc:children" }) };
const toast: RenderJob = { key: "ui.toast", file: "src/Toast/Toast.tsx", exportName: "Toast", cases: once({ tone: "neutral" }, { title: "dsc:title", description: "dsc:description", actionLabel: "dsc:actionLabel" }) };
const mode = (name: string) => ({ values: {}, state: "default", props: { mode: name } });
const odd: RenderJob = { key: "ui.odd", file: "src/Odd/Odd.tsx", exportName: "Odd", cases: [mode("fine"), mode("throw"), mode("empty")] };
const failing: RenderJob = { ...odd, key: "ui.failing", cases: [mode("throw"), mode("throw")] };
const plain: RenderJob = { ...odd, key: "ui.plain", exportName: "default", cases: [{ values: {}, state: "default", props: {} }] };
const broken: RenderJob = { key: "ui.broken", file: "src/Broken/Broken.tsx", exportName: "Broken", cases: [mode("fine")] };
const empty: RenderJob = { ...button, key: "ui.empty", cases: [] };
const screen: RenderJob = { ...odd, key: "ui.screen", cases: [mode("screen")] };
const inline: RenderJob = { key: "ui.inline", file: "src/Odd/Inline.tsx", exportName: "Inline", cases: [{ values: {}, state: "default", props: { label: "dsc:label" } }] };
const shipped: RenderJob = { key: "ui.shipped", file: "src/Odd/Shipped.tsx", exportName: "Shipped", cases: [{ values: {}, state: "default", props: {} }] };
const [slow, pieces]: RenderJob[] = [{ ...shipped, key: "ui.slow", exportName: "Slow" }, { ...shipped, key: "ui.pieces", exportName: "Pieces" }];
/**
 * Mounts whose boxes are to be given a width (0050): the Alert, a block, in pixels, as a token, as a token that is no custom property, and with
 * none; the Button at rest and in its full-width form; and three roots that fill or do not, whatever rectangle they show.
 */
const wide: RenderJob = { ...alert, key: "ui.wide", cases: ["320px", "{space-10}", "{no-such-token}", undefined, "100.1px"].map((width) => ({ ...alert.cases[0]!, ...(width ? { width } : {}) })) };
const snug: RenderJob = { ...button, key: "ui.snug", cases: [{ ...button.cases[0]!, width: "320px" }, { ...button.cases[5]!, width: "320px" }] };
const jobs = [broken, button, alert, badge, toast, odd, failing, plain, empty, inline, shipped, slow, pieces, wide, snug];
/** Chrome at its usual place on a Mac. The test that needs a browser of its own to wrap is skipped where it is not there. */
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

let options: RenderOptions;
let looks: Map<string, Rendered>;
const look = (job: RenderJob): RawLook => {
  const got = looks.get(job.key);
  if (!got || "error" in got) throw new Error(got ? got.error : `no answer for ${job.key}`);
  return got.look;
};
/** The profile folders of browsers that still run or were left behind. The temp folder is this test's own, inside its scratch copy. */
const profiles = () => readdirSync(os.tmpdir()).filter((name) => name.startsWith("dsc-chrome-"));

beforeAll(async () => {
  await new Promise<void>((done) => silent.listen(0, "127.0.0.1", done));
  const root = scratch({ "src/Odd/Odd.tsx": ODD, "src/Odd/Inline.tsx": INLINE, "src/Odd/Shipped.tsx": SHIPPED, "src/Odd/Shipped.module.css": shippedCss(`http://127.0.0.1:${(silent.address() as net.AddressInfo).port}`), "src/Broken/Broken.tsx": "export function Broken() {\n  return <div>;\n}\n", "tmp/keep": "" });
  for (const name of ["TMPDIR", "TEMP", "TMP"]) vi.stubEnv(name, path.join(root, "tmp"));
  options = { root, styles: ["src/tokens.css"] };
  if (!noBrowser) looks = await renderLooks(options, jobs);
}, 60_000);

browser("finds what a built stylesheet names from its site's root (/assets/...), and reads on where a file named so is not there", async () => {
  const css = `@font-face { font-family: "Built"; src: url(/assets/Inter-Regular.woff2) format("woff2"); }\n@font-face { font-family: "Gone"; src: url(/assets/none.woff2) format("woff2"); }\n.b { margin: 0; color: rgb(1, 2, 3); font: 400 20px/24px "Built", serif; }\n`;
  const root = scratch({ "src/Built/Built.tsx": `export const Built = () => <p className="b">one</p>;\n`, "dist/assets/app.css": css, "tmp/keep": "" });
  let up = root;
  while (!existsSync(path.join(up, "node_modules/inter-ui"))) up = path.dirname(up);
  copyFileSync(path.join(up, "node_modules/inter-ui/Inter (web)/Inter-Regular.woff2"), path.join(root, "dist/assets/Inter-Regular.woff2"));
  const got = (await renderLooks({ root, styles: ["dist/assets/app.css"] }, [{ key: "ui.built", file: "src/Built/Built.tsx", exportName: "Built", cases: [{ values: {}, state: "default", props: {} }] }])).get("ui.built")!;
  expect("error" in got ? got.error : [got.look.mounts[0]!.root!.styles["color"], got.look.missing ?? []]).toEqual(["rgb(1, 2, 3)", []]);
}, 60_000);

browser("does not read a look from a stylesheet a build made before a script of the component was last changed (0073)", async () => {
  const root = scratch({ "src/Late/Late.tsx": `import { word } from "./word";\nexport const Late = () => <p className="b">{word}</p>;\n`, "src/Late/word.ts": `export const word = "one";\n`, "dist/app.css": ".b { margin: 0; color: rgb(1, 2, 3); }\n", "tmp/keep": "" });
  const read = async () => {
    const got = (await renderLooks({ root, styles: ["dist/app.css"], built: ["dist/app.css"] }, [{ key: "ui.late", file: "src/Late/Late.tsx", exportName: "Late", cases: [{ values: {}, state: "default", props: {} }] }])).get("ui.late")!;
    return "error" in got ? got.error : got.look.mounts[0]!.root!.styles["color"];
  };
  const hour = (file: string, ago: number) => utimesSync(path.join(root, file), new Date(Date.now() - ago * 3_600_000), new Date(Date.now() - ago * 3_600_000));
  // Everything was written a moment ago, in this run: a file the run wrote is not held against the stylesheet.
  expect(await read()).toBe("rgb(1, 2, 3)");
  // The stylesheet from three hours ago, a script the component imports from two hours ago.
  for (const [file, ago] of [["dist/app.css", 3], ["src/Late/Late.tsx", 4], ["src/Late/word.ts", 2]] as const) hour(file, ago);
  expect(await read()).toBe("dist/app.css was made before src/Late/word.ts was last changed. Build the stylesheet again");
  hour("dist/app.css", 1);
  expect(await read()).toBe("rgb(1, 2, 3)");
}, 60_000);

browser("puts the values the setup defines in place of their names, and says where to name one that is not defined (0074)", async () => {
  const root = scratch({ "src/Made/Made.tsx": `const at = PACKAGE_VERSION;\nexport const Made = () => <p data-at={at} style={{ margin: 0, color: __DEV__ ? "rgb(9, 9, 9)" : "rgb(1, 2, 3)" }}>one</p>;\n`, "tmp/keep": "" });
  const read = async (define?: Record<string, string>) => {
    const got = (await renderLooks({ root, styles: [], ...(define ? { define } : {}) }, [{ key: "ui.made", file: "src/Made/Made.tsx", exportName: "Made", cases: [{ values: {}, state: "default", props: {} }] }])).get("ui.made")!;
    return "error" in got ? got.error : got.look.mounts[0]!.root!.styles["color"];
  };
  expect(await read()).toBe("Made could not be rendered: ReferenceError: PACKAGE_VERSION is not defined. If your build puts a value there, name it under code.define in dsc.config.json");
  expect(await read({ PACKAGE_VERSION: '"1.2.3"', __DEV__: "false" })).toBe("rgb(1, 2, 3)");
}, 60_000);

browser("takes an .svg file a script imports for a component where the setup or the import says so, and for its address elsewhere (0076)", async () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" stroke-width="2" class="mark"><path d="M1 1h10v10H1z"/></svg>\n`;
  const use = (from: string) => `import Icon from "${from}";\nexport const Shown = () => <p style={{ margin: 0 }}><Icon data-kind="own" /></p>;\n`;
  const root = scratch({ "src/Shown/icon.svg": svg, "src/Shown/Plain.tsx": use("./icon.svg"), "src/Shown/Said.tsx": use("./icon.svg?react"), "tmp/keep": "" });
  const read = async (file: string, svgAs?: "component") => {
    const got = (await renderLooks({ root, styles: [], ...(svgAs ? { svg: svgAs } : {}) }, [{ key: "ui.shown", file, exportName: "Shown", cases: [{ values: {}, state: "default", props: {} }] }])).get("ui.shown")!;
    const drawing = (node: { tag: string; children: unknown[]; svg?: string }): string | undefined => (node.tag === "svg" ? node.svg : (node.children as (typeof node)[]).map(drawing).find(Boolean));
    return "error" in got ? got.error : drawing(got.look.mounts[0]!.root!);
  };
  expect(await read("src/Shown/Plain.tsx")).toBe('Shown could not be rendered: an .svg file is used as a component. If your build makes components of them, say "svg": "component" under code in dsc.config.json');
  // The file's own element: its box, its size, and its stroke on the shape, as the reader hands a drawing on.
  const drawn = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" width="12" height="12"><path d="M1 1h10v10H1z" stroke-width="2px"/></svg>';
  expect([await read("src/Shown/Plain.tsx", "component"), await read("src/Shown/Said.tsx")]).toEqual([drawn, drawn]);
}, 60_000);

browser("answers every job of one call, and leaves no browser profile behind", () => {
  expect([...looks.keys()]).toEqual(jobs.map((job) => job.key));
  expect(profiles()).toEqual([]);
});

browser("draws words with a font file the stylesheet names, waits for no font the words do not need, and lets no font stop it", () => {
  // The room a space takes at 100px tells which font the words were laid out in: the medium weight's, the regular one's, or the font behind (serif).
  const read = (job: RenderJob) => [look(job).missing, Math.round(look(job).mounts[0]!.root!.children[0]!.lead! * 10) / 10];
  // The words are in the medium weight only. The regular one is never fetched, and the family is still not one the machine lacks. Nor is one that
  // comes in pieces, of which the words need one: the other piece, and a font no word is in, never answer here, and nothing waits for them.
  expect([read(shipped), read(pieces)]).toEqual([[undefined, 26.5], [undefined, 28.1]]);
  // A font the words do need that does not come in time is left to the font behind it, and named like a font the machine lacks.
  expect(read(slow)).toEqual([['"Never answers"'], 25]);
});

browser("gives each mount's box the width its case has, hands that width back as it is written, and asks nothing of the component (0050)", () => {
  const at = (job: RenderJob) => look(job).mounts.map((mount) => [mount.width, mount.root!.styles["inline-size"]]);
  // The Alert in a box of 320 pixels, of a token's 40, of a token that gives no length (the box stays as wide as the page, 1264), of no width,
  // and of 100.1 pixels, which the browser lays out as 100.09375 and which is handed back as written (10b-1). The second number is the room
  // inside the Alert's paddings and borders, 37 less than its box.
  expect(at(wide)).toEqual([["320px", "283px"], ["{space-10}", "3px"], ["{no-such-token}", "1227px"], [undefined, "1227px"], ["100.1px", "63.0938px"]]);
  // The Button's box is 320 wide whether the Button fills it or not: the reader does not ask (10b-2). The one that hugs is as wide as its label,
  // as in a box as wide as the page. Whether a component is as wide as its box is core's to say, from this.
  expect(at(snug)).toEqual([["320px", look(button).mounts[0]!.root!.styles["inline-size"]], ["320px", "320px"]]);
});

browser("reads a component at rest: its element, its values, and the token behind each value", () => {
  const { tokens, mounts } = look(button);
  const root = mounts[0]!.root!;
  expect(root.tag).toBe("button");
  expect(root.classes).toEqual(["button", "primary", "md"].map((name) => expect.stringContaining(name)));
  // With the two things only the layout knows: the button is one piece, and nothing sticks out of it.
  expect(Object.keys(root.styles)).toEqual([...CSS_PROPS, PIECES, OVER]);
  expect(Object.keys(root.marked)).toEqual([...CSS_PROPS, PIECES, OVER]);
  expect([root.styles[PIECES], root.styles[OVER]]).toEqual(["1", "0"]);
  expect(root.styles["background-color"]).toBe("rgb(37, 99, 235)");
  // A gradient comes back as the browser prints it, with its colors as they compute.
  expect(root.styles["background-image"]).toBe("linear-gradient(160deg, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0))");
  expect(root.marked["background-color"]).toBe(tokens["color-action-primary-bg"]!.marker);
  expect(tokens["color-action-primary-bg"]!.resolved).toBe("rgb(37, 99, 235)");
  expect(tokens["space-2"]).toMatchObject({ type: "length", resolved: "8px" });
  expect(root.styles["column-gap"]).toBe("8px");
  expect(root.marked["column-gap"]).toBe(tokens["space-2"]!.marker);
  expect(tokens["font-weight-medium"]).toMatchObject({ type: "number", resolved: "500" });
  expect(root.marked["font-weight"]).toBe(tokens["font-weight-medium"]!.marker);
  expect(tokens["font-family-body"]).toMatchObject({ type: "family", resolved: "Inter, system-ui, sans-serif" });
  expect(root.marked["font-family"]).toBe(tokens["font-family-body"]!.marker);
  expect(root.children.map((child) => [child.tag, child.classes, child.text, child.children])).toEqual([["span", [], "dsc:children", []]]);
});

browser("gives every token a marker of its kind, numbered by its place among the sorted names", () => {
  const { tokens } = look(button);
  const names = [...readFileSync(path.join(options.root, "src/tokens.css"), "utf8").matchAll(/^\s*--([\w-]+):/gm)].map((hit) => hit[1]!).sort();
  const n = (name: string) => names.indexOf(name);
  expect(Object.keys(tokens)).toEqual(names.filter((name) => name in tokens));
  expect(tokens["color-action-primary-bg"]!.marker).toBe(`rgb(1, 128, ${128 + n("color-action-primary-bg")})`);
  expect(tokens["font-family-body"]!.marker).toBe(`dsc-token-${n("font-family-body")}`);
  expect(tokens["font-weight-medium"]!.marker).toBe(String(100 + n("font-weight-medium")));
  expect(tokens["space-2"]!.marker).toBe(`${2000 + n("space-2")}px`);
  // A plain number that is no font weight is an opacity. Its marker is a small opacity of its own.
  expect(tokens["opacity-muted"]).toEqual({ type: "number", marker: String(Number(((n("opacity-muted") + 1) / 4096).toPrecision(6))), resolved: "0.7" });
  // A shadow is none of the kinds. It still takes its place in the numbering.
  expect(n("shadow-raised")).toBeLessThan(n("space-2"));
  expect(tokens["shadow-raised"]).toBeUndefined();
});

browser("puts each mount in its state, and hands back the case it was asked for", () => {
  const { tokens, mounts } = look(button);
  expect(mounts.map((mount) => [mount.state, mount.flip, mount.values])).toEqual(button.cases.map((c) => [c.state, c.flip, c.values]));
  expect("flip" in mounts[0]!).toBe(false);
  const [rest, hover, active, focus, disabled, wide] = mounts.map((mount) => mount.root!);
  expect(hover!.styles["background-color"]).toBe("rgb(29, 78, 216)");
  expect(hover!.marked["background-color"]).toBe(tokens["color-action-primary-bg-hover"]!.marker);
  expect(active!.styles["background-color"]).toBe("rgb(30, 64, 175)");
  expect([rest!.styles["outline-style"], focus!.styles["outline-style"]]).toEqual(["none", "solid"]);
  expect(disabled!.styles["background-color"]).toBe("rgb(226, 232, 240)");
  expect([rest!.styles.display, wide!.styles.display]).toEqual(["inline-flex", "flex"]);
  // A size is read as the styles state it, not as it was laid out.
  expect([rest!.styles.width, wide!.styles.width, rest!.styles["max-width"]]).toEqual(["auto", "100%", "none"]);
});

browser("reads the elements under the root as a tree, in document order", () => {
  const [bare, dismissible] = look(alert).mounts.map((mount) => mount.root!);
  expect(bare!.children.map((child) => [child.tag, child.text])).toEqual([["svg", ""], ["div", ""]]);
  expect(dismissible!.children.map((child) => [child.tag, child.text])).toEqual([["svg", ""], ["div", ""], ["button", "×"]]);
  expect(bare!.children[1]!.children.map((child) => [child.tag, child.text])).toEqual([["p", "dsc:title"], ["div", "dsc:children"]]);
  // An svg element is one drawing: its shapes are not elements of the tree, and its size is the one it is laid out at, also under a token's marker.
  const icon = bare!.children[0]!;
  expect([icon.children, icon.svg!.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><circle '), icon.svg!.includes("class=")]).toEqual([[], true, false]);
  expect([icon.styles.width, icon.marked.width, icon.styles.display]).toEqual(["16px", look(alert).tokens["space-4"]!.marker, "block"]);
  // A margin is read as the styles state it, with its token, also where the browser lays it out as something else.
  const title = bare!.children[1]!.children[0]!;
  expect([title.styles["margin-bottom"], title.marked["margin-bottom"], title.styles["margin-top"]]).toEqual(["4px", look(alert).tokens["space-1"]!.marker, "0px"]);
  expect([bare!.children[1]!.styles.display, bare!.children[1]!.styles.position, bare!.children[1]!.styles.float]).toEqual(["block", "static", "none"]);
  expect([bare!.styles.overflow, bare!.children[1]!.styles.overflow]).toEqual(["hidden", "visible"]);
  // A picture is bundled into the page, handed back once with its bytes, and named by the hash of its bytes where a style shows it.
  const { pictures } = look(alert);
  const [hash] = Object.keys(pictures!);
  const bytes = readFileSync(path.join(options.root, "src/Alert/pattern.png"));
  expect(pictures).toEqual({ [createHash("sha1").update(bytes).digest("hex")]: { path: "src/Alert/pattern.png", type: "image/png", bytes: bytes.toString("base64") } });
  // Over it the Alert has a light to a corner, which a browser prints with the side first.
  const both = `linear-gradient(to right bottom, rgba(255, 255, 255, 0.6), rgba(255, 255, 255, 0)), url(#${hash})`;
  expect([bare!.styles["background-image"], bare!.marked["background-image"], bare!.children[1]!.styles["background-image"]]).toEqual([both, both, "none"]);
  // Chrome before 159 says the list once for each background, and since then once.
  expect(["repeat, repeat", "repeat"]).toContain(bare!.styles["background-repeat"]);
});

browser("reads what a stylesheet puts before or after an element's content as a child of it, with its sizes and margins as stated", () => {
  const { tokens, mounts } = look(badge);
  const pill = mounts[0]!.root!;
  expect(pill.children.map((child) => [child.tag, child.text, child.styles.content, child.children])).toEqual([["::before", "", '""', []]]);
  // In a flex box it is an item, so a block. Its margin has its token, and its fill follows the text color's.
  const dot = pill.children[0]!;
  expect([dot.styles.display, dot.styles.width, dot.styles["margin-right"], dot.styles["margin-left"]]).toEqual(["block", "6px", "4px", "0px"]);
  // A corner in percent comes back as written. The size it is a share of is the one laid out, without paddings and borders, where a width comes back as stated.
  expect([dot.styles["border-top-left-radius"], dot.styles["inline-size"], dot.styles["block-size"]]).toEqual(["50%", "6px", "6px"]);
  expect([pill.styles.width, pill.styles["inline-size"].endsWith("px"), pill.styles["block-size"]]).toEqual(["auto", true, "20px"]);
  expect([dot.marked["margin-right"], dot.marked["background-color"]]).toEqual([tokens["space-1"]!.marker, tokens["color-neutral-fg"]!.marker]);
  // In the line it has no size of its own, and the underline of its element runs through it. The element is drawn again after it was asked: an item of its flex box.
  const action = look(toast).mounts[0]!.root!.children[2]!;
  expect([action.text, action.styles.display, action.marked.display, action.styles.content]).toEqual(["dsc:actionLabel", "block", "block", "normal"]);
  expect(action.children.map((child) => [child.tag, child.text, child.styles.display, child.styles.width, child.styles["vertical-align"], child.styles["text-decoration-line"]]))
    .toEqual([["::after", "→", "inline", "auto", "baseline", "underline"]]);
  // One that is out of the flow has its sides as the styles state them, with their tokens, where a browser would give all four as laid out.
  const card = look(toast).mounts[0]!.root!;
  const line = card.children[0]!;
  expect([card.styles.position, line.tag, line.styles.position, line.styles.display, line.styles.transform, line.styles["z-index"]]).toEqual(["relative", "::before", "absolute", "block", "none", "auto"]);
  expect(["top", "right", "bottom", "left", "width", "height"].map((side) => line.styles[side])).toEqual(["auto", "16px", "-1px", "16px", "auto", "2px"]);
  expect([line.marked.left, line.marked.right]).toEqual(Array(2).fill(look(toast).tokens["space-4"]!.marker));
  // Half the box in, and a transform that the browser gives in pixels: half of its own height back.
  const close = card.children[3]!;
  expect([close.styles.top, close.styles.right, close.marked.right, close.styles.bottom]).toEqual(["50%", "12px", look(toast).tokens["space-3"]!.marker, "auto"]);
  expect(close.styles.transform).toBe(`matrix(1, 0, 0, 1, 0, -${Number.parseFloat(close.styles["block-size"]!) / 2})`);
  // What cuts a text off comes back as the styles state it: one line with an ellipsis for the title, two lines for the description.
  const [title, description] = card.children[1]!.children;
  expect([title!.styles["white-space"], title!.styles["text-overflow"], title!.styles.overflow, title!.styles["-webkit-line-clamp"]]).toEqual(["nowrap", "ellipsis", "hidden", "none"]);
  expect([description!.styles["-webkit-line-clamp"], description!.styles.overflow, description!.styles.display]).toEqual(["2", "hidden", "flow-root"]);
  // An element in the flow says nothing of its sides.
  expect(["top", "right", "bottom", "left"].map((side) => action.styles[side])).toEqual(Array(4).fill("auto"));
});

browser("says what a mount threw, and keeps the other mounts", () => {
  const [fine, threw, nothing] = look(odd).mounts;
  // Words with an element in them are one text: all the words in order, each run of white space as one space. The element is left out, and named.
  expect(fine!.root).toMatchObject({ tag: "p", text: "fine bold day", children: [], inner: ["b"] });
  expect(threw).toEqual({ values: {}, state: "default", root: null, error: "it broke" });
  expect(nothing).toEqual({ values: {}, state: "default", root: null });
});

browser("says where an element's own words stand among its children, and the room white space takes in a line", () => {
  const [label, row, after, shown, drawing] = look(inline).mounts[0]!.root!.children;
  // The words are one piece before the asterisk. The space after them is room before the asterisk, as wide as a space is in this font.
  expect(label).toMatchObject({ text: "dsc:label", textAt: 0, children: [{ tag: "span", text: "*" }] });
  const space = label!.children[0]!.lead!;
  expect([space, label!.textLead]).toEqual([4.45, undefined]);
  // A decoration is drawn through what is inside the element that sets it, so the element inside reads it too.
  expect(label!.children[0]!.styles["text-decoration-line"]).toBe("underline");
  // Between elements: white space is the same room, whatever margin stands there too, and no white space is no room.
  expect(row!.children.map((child) => [child.tag, child.lead])).toEqual([["i", undefined], ["b", space], ["em", undefined]]);
  expect([row!.text, row!.textAt]).toEqual(["", undefined]);
  // Words after an element: one element comes before them, and the room is before the words.
  expect(after).toMatchObject({ text: "the words", textAt: 1, textLead: space, children: [{ tag: "u" }] });
  // A prop among other words, and a drawing between words, are not one text: a text property replaces all the words, and a drawing is not words.
  expect([shown!.text, shown!.textAt, shown!.inner, shown!.children.map((child) => child.text)]).toEqual(["Showing of many", undefined, undefined, ["dsc:label"]]);
  expect([drawing!.textAt, drawing!.inner, drawing!.children.map((child) => child.tag)]).toEqual([undefined, undefined, ["svg"]]);
});

browser("gives the job an error when none of its mounts could be rendered", () => {
  expect(looks.get(failing.key)).toEqual({ error: "Odd could not be rendered: it broke. If it needs a theme or a provider around it, name that under code.wrapper in dsc.config.json", own: true });
});

browser("renders a default export", () => {
  expect(look(plain).mounts[0]!.root).toMatchObject({ tag: "p", text: "plain" });
});

browser("gives a file that does not parse its own error, and still renders the others", () => {
  expect(looks.get(broken.key)).toEqual({ error: expect.stringMatching(/^src\/Broken\/Broken\.tsx: \S/), own: true });
  expect(look(button).mounts).toHaveLength(button.cases.length);
});

/** The CSS Modules in the Button's bundle come back with its look. */
const sheets = ["src/Button/Button.module.css"];
const scripts = ["src/Button/Button.tsx"];

browser("reads the tokens of a job that has no cases", () => {
  expect(looks.get(empty.key)).toEqual({ look: { tokens: look(button).tokens, mounts: [] }, sheets, scripts });
});

browser("gives the same answer for the same job, from another browser", async () => {
  const again = await renderLooks(options, [button]);
  expect(again.get(button.key)).toEqual({ look: look(button), sheets, scripts });
  expect(profiles()).toEqual([]);
}, 60_000);

// Chrome's own switches stand in for a computer that is set to dark and to high contrast: a page then sees both, and its colors are replaced.
it.skipIf(noBrowser || !existsSync(CHROME))("reads the plain light look, also from a browser that is in dark mode and in high contrast", async () => {
  const dark = path.join(options.root, "dark-browser");
  writeFileSync(dark, `#!/bin/sh\nexec "${CHROME}" --force-dark-mode --force-high-contrast "$@"\n`, { mode: 0o755 });
  const got = await renderLooks({ ...options, browser: dark }, [screen, button]);
  expect(got.get(screen.key)).toMatchObject({ look: { mounts: [{ root: { text: "false,false" } }] } });
  expect(got.get(button.key)).toEqual({ look: look(button), sheets, scripts });
  expect(profiles()).toEqual([]);
}, 60_000);

// Seen on the first real system (Stage 4): one component took longer than a job was given, and the 24 after it were not read either.
browser("gives a component that takes too long the error alone, and takes two in a row for the browser's own trouble", async () => {
  writeFileSync(path.join(options.root, "src/Odd/Stuck.tsx"), "export function Stuck() {\n  for (;;);\n}\n");
  const stuck: RenderJob = { key: "ui.stuck", file: "src/Odd/Stuck.tsx", exportName: "Stuck", cases: [{ values: {}, state: "default", props: {} }] };
  const late = { error: expect.stringMatching(/^the browser at .+ did not answer within 2\.05 seconds$/) };
  const one = await renderLooks({ ...options, jobMs: 2000 }, [stuck, button, stuck]);
  // A component that is slow by itself is its own fault: generate writes no contract for it (0075).
  expect([...one]).toEqual([[stuck.key, { ...late, own: true }], [button.key, { look: look(button), sheets, scripts }]]);
  const two = await renderLooks({ ...options, jobMs: 2000 }, [stuck, { ...stuck, key: "ui.stuck-too" }, button]);
  expect([...two]).toEqual([stuck.key, "ui.stuck-too", button.key].map((key, i) => [key, i ? late : { ...late, own: true }]));
  expect(profiles()).toEqual([]);
  // Four browsers start in this test, and under a full run each can take seconds: 60 seconds was passed on a loaded machine.
}, 120_000);

// Seen on the first real system (Stage 4): its tokens are set on the class of a component that goes around the page, and bare, nothing had them.
browser("mounts each component inside the wrapper the setup file names, and reads the component, not the wrapper", async () => {
  writeFileSync(path.join(options.root, "src/Odd/Around.tsx"), [
    'import type { ReactNode } from "react";',
    'export function Around({ children }: { children?: ReactNode }) {\n  return <section style={{ ["--pad" as string]: "12px", ["--scale" as string]: "2", ["--gap" as string]: "calc(4px * var(--scale))", ["--size" as string]: "18px", fontSize: "var(--size)" }}>{children}</section>;\n}',
    'export function Under({ mode }: { mode?: string }) {\n  if (mode === "throws") throw new Error("no");\n  return mode === "nothing" ? null : <p style={{ padding: "var(--pad, 0px)", paddingRight: "var(--gap, 0px)" }}>{mode}</p>;\n}',
    "export function Swallows() {\n  return <section />;\n}",
  ].join("\n"));
  const under: RenderJob = { key: "ui.under", file: "src/Odd/Around.tsx", exportName: "Under", cases: ["throws", "plain", "nothing", "wide"].map((m) => ({ ...mode(m), ...(m === "wide" ? { width: "200px" } : {}) })) };
  const read = async (wrapper?: RenderOptions["wrapper"]) => {
    const got = (await renderLooks({ ...options, ...(wrapper ? { wrapper } : {}) }, [under])).get(under.key);
    if (!got || "error" in got) throw new Error(got?.error);
    return got.look.mounts.map((mount) => (mount.root ? [mount.root.tag, mount.root.text, mount.root.styles["padding-left"], mount.root.styles["inline-size"]] : (mount.error ?? null)));
  };
  expect(await read()).toEqual(["no", ["p", "plain", "0px", "1264px"], null, ["p", "wide", "0px", "200px"]]);
  expect(await read({ file: "src/Odd/Around.tsx", exportName: "Around" })).toEqual(["no", ["p", "plain", "12px", "1244px"], null, ["p", "wide", "12px", "180px"]]);
  expect(await read({ file: "src/Odd/Around.tsx", exportName: "Swallows" })).toEqual([null, null, null, null]);
  // A token is a custom property that holds at the box a component is mounted in: one the wrapper sets is one, also where it is a sum,
  // and also where the component only inherits what the wrapper made of it (the size of its letters).
  const tokensOf = async (wrapper?: RenderOptions["wrapper"]) => {
    const got = (await renderLooks({ ...options, ...(wrapper ? { wrapper } : {}) }, [under])).get(under.key);
    if (!got || "error" in got) throw new Error(got?.error);
    const { tokens, mounts } = got.look;
    const name = (marker?: string) => Object.keys(tokens).find((id) => tokens[id]!.marker === marker);
    return [tokens.pad?.resolved, tokens.gap?.resolved, name(mounts[1]!.root!.marked["padding-left"]), name(mounts[1]!.root!.marked["padding-right"]), name(mounts[1]!.root!.marked["font-size"]), Object.keys(tokens).length - Object.keys(look(button).tokens).length];
  };
  expect(await tokensOf()).toEqual([undefined, undefined, undefined, undefined, undefined, 0]);
  expect(await tokensOf({ file: "src/Odd/Around.tsx", exportName: "Around" })).toEqual(["12px", "8px", "pad", "gap", "size", 4]);
  const gone = await renderLooks({ ...options, wrapper: { file: "src/Odd/Nowhere.tsx", exportName: "Around" } }, [under]);
  expect(gone.get(under.key)).toMatchObject({ error: expect.stringContaining("Nowhere") });
}, 60_000);

// Seen on Elastic's EUI: its provider adds the system's global styles for every mount, and 339 mounts made a page the browser could not read in time.
browser("keeps one copy of the styles a wrapper adds for every mount, and the cascade as it was (0292)", async () => {
  writeFileSync(path.join(options.root, "src/Odd/Global.tsx"), [
    'import { useLayoutEffect, type ReactNode } from "react";',
    'const add = (text: string) => document.head.appendChild(document.createElement("style")).append(text);',
    'export function Global({ children }: { children?: ReactNode }) {\n  useLayoutEffect(() => void add(".tone { color: rgb(1, 0, 0); }"), []);\n  return <>{children}</>;\n}',
    'export function Toned({ mode }: { mode?: string }) {\n  useLayoutEffect(() => void (mode === "blue" && add(".tone { color: rgb(0, 0, 1); } /* its own */")), [mode]);\n  return <p className="tone">{[...document.querySelectorAll("style")].filter((one) => one.textContent?.includes("rgb(1, 0, 0)")).length}</p>;\n}',
  ].join("\n"));
  const toned: RenderJob = { key: "ui.toned", file: "src/Odd/Global.tsx", exportName: "Toned", cases: ["plain", "blue", "plain", "plain"].map(mode) };
  const got = (await renderLooks({ ...options, wrapper: { file: "src/Odd/Global.tsx", exportName: "Global" } }, [toned])).get(toned.key);
  if (!got || "error" in got) throw new Error(got?.error);
  // Each mount found the one copy the mounts before it left, and the wrapper's color, which came after the mount's own, wins in every mount.
  expect(got.look.mounts.map((one) => [one.root?.text, one.root?.styles.color])).toEqual([["0", "rgb(1, 0, 0)"], ...[1, 2, 3].map(() => ["1", "rgb(1, 0, 0)"])]);
}, 60_000);

// Seen on Elastic's EUI: its Callout chooses its layout in a ResizeObserver, which answers at the next frame, and two readings differed.
browser("reads a component once what it does on seeing its width has come (0293)", async () => {
  writeFileSync(path.join(options.root, "src/Odd/Narrow.tsx"), [
    'import { useEffect, useRef } from "react";',
    'export function Narrow() {',
    '  const ref = useRef<HTMLParagraphElement>(null);',
    '  useEffect(() => {',
    '    const seen = new ResizeObserver(([entry]) => (entry!.contentRect.width <= 400 ? ref.current!.setAttribute("data-narrow", "") : ref.current!.removeAttribute("data-narrow")));',
    '    seen.observe(ref.current!);',
    '    return () => seen.disconnect();',
    '  }, []);',
    '  return <><style>{"p[data-narrow] { color: rgb(0, 0, 1); }"}</style><p ref={ref}>words</p></>;',
    '}',
  ].join("\n"));
  const narrow: RenderJob = { key: "ui.narrow", file: "src/Odd/Narrow.tsx", exportName: "Narrow", cases: [{ ...mode("plain"), props: {}, width: "200px" }, { ...mode("plain"), props: {}, width: "600px" }] };
  for (const _ of [1, 2, 3]) {
    const got = (await renderLooks(options, [narrow])).get(narrow.key);
    if (!got || "error" in got) throw new Error(got?.error);
    expect(got.look.mounts.map((one) => one.root?.styles.color)).toEqual(["rgb(0, 0, 1)", "rgb(0, 0, 0)"]);
  }
}, 60_000);

it("gives every job the error when there is no browser at the path it was given", async () => {
  const got = await renderLooks({ ...options, browser: "/no/such/browser" }, [button, alert]);
  expect([...got]).toEqual([button, alert].map((job) => [job.key, { error: "there is no browser at /no/such/browser" }]));
});

it("gives every job the error when what is at the path does not answer as a browser", async () => {
  const got = await renderLooks({ ...options, browser: process.execPath }, [broken, button, alert]);
  const error = `the browser at ${process.execPath} closed before it answered`;
  // The file that does not parse is the component's own fault; a browser that does not answer is not.
  expect([...got]).toEqual([[broken.key, { error: expect.stringMatching(/^src\/Broken\/Broken\.tsx: \S/), own: true }], [button.key, { error }], [alert.key, { error }]]);
  expect(profiles()).toEqual([]);
});

it("gives every job the error when what is at the path cannot be started", async () => {
  const got = await renderLooks({ ...options, browser: options.root }, [button, alert]);
  expect([...got]).toEqual([button, alert].map((job) => [job.key, { error: expect.stringMatching(/^the browser at .+ could not be started \(E[A-Z]+\)$/) }]));
  expect(profiles()).toEqual([]);
});

// A stand-in that says two things on the browser's pipe, a bare null and half a message, and then stays until the second thing it is told.
it.skipIf(!existsSync("/bin/bash"))("gives every job the error, and throws nothing, when what is at the path answers with something else than messages", async () => {
  const fake = path.join(options.root, "no-browser");
  writeFileSync(fake, "#!/bin/bash\nprintf 'null\\0{\\0' >&4\nread -r -d '' <&3\nread -r -d '' <&3\n", { mode: 0o755 });
  const got = await renderLooks({ ...options, browser: fake }, [button, alert]);
  expect([...got]).toEqual([button, alert].map((job) => [job.key, { error: `the browser at ${fake} gave an answer that could not be read` }]));
  expect(profiles()).toEqual([]);
});

it("waits longer for a job that holds pictures: a set that looks different takes the longest, and is the one to hear of (0238)", () => {
  const job: RenderJob = { key: "ui.card", file: "Card.tsx", exportName: "Card", cases: Array.from({ length: 64 }, () => ({ values: {}, state: "default", props: {} })) };
  expect([waitFor(job), waitFor({ ...job, pictures: job.cases.map(() => ({ nodeId: "1:1" }) as never) })]).toEqual([33_200, 225_200]);
});
