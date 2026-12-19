import { deflateSync } from "node:zlib";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, expect, it } from "vitest";
import type { FigmaPicture, RenderCase } from "@dsc/core";
import { renderLooks } from "../src/react/render";
import { change, contract, run, simFigma, withFigma } from "./run";
import { cleanup, scratch } from "./scratch";

// Pictures beside the facts (0162). Figma's pictures are painted here, so each test says what stands where.
afterAll(cleanup);

type Box = [x: number, y: number, width: number, height: number, color: [number, number, number, number]];
/** A PNG of some boxes on nothing. */
function png(width: number, height: number, boxes: Box[]): string {
  const rows = Buffer.alloc(height * (width * 4 + 1));
  for (const [x, y, w, h, color] of boxes) for (let row = y; row < y + h; row++) for (let col = x; col < x + w; col++) rows.set(color, row * (width * 4 + 1) + 1 + col * 4);
  const table = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE((body.reduce((c, byte) => table[(c ^ byte) & 255]! ^ (c >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0);
    const size = Buffer.alloc(4);
    size.writeUInt32BE(data.length);
    return Buffer.concat([size, body, sum]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(rows)), chunk("IEND", Buffer.alloc(0))]).toString("base64");
}
const [RED, BLUE, WHITE]: [number, number, number, number][] = [[255, 0, 0, 255], [0, 0, 255, 255], [255, 255, 255, 255]];
const picture = (boxes: Box[], over: Partial<FigmaPicture> = {}, width = 60, height = 24): FigmaPicture => ({ nodeId: "1:1", x: 0, y: 0, width, height, png: png(width, height, boxes), ...over });

const FLAG = `import styles from "./Flag.module.css";
export function Flag({ tone = "red" }: { tone?: "red" | "blue" }) {
  return <div className={\`\${styles.root} \${styles[tone]}\`}><i className={styles.mark} /></div>;
}
`;
const CSS = `.root { display: flex; width: 60px; height: 24px; padding: 8px; box-sizing: border-box; background: #f00; }
.blue { background: #00f; }
.mark { width: 8px; height: 8px; background: #fff; }
`;
function flag(): string {
  const dir = scratch();
  mkdirSync(path.join(dir, "src/Flag"));
  writeFileSync(path.join(dir, "src/Flag/Flag.tsx"), FLAG);
  writeFileSync(path.join(dir, "src/Flag/Flag.module.css"), CSS);
  return dir;
}

it("counts the pixels of a mount that are far from Figma's picture of it, and lets a hair pass", async () => {
  const mark = (x: number): Box => [x, 8, 8, 8, WHITE];
  const ground: Box = [0, 0, 60, 24, RED];
  const pictures = [
    picture([ground, mark(8)]),
    picture([ground, mark(9)]), // a pixel off
    picture([[0, 0, 62, 24, RED], mark(8)], {}, 62), // two pixels wider, as words in another font make a box that hugs
    picture([ground, [8, 8, 8, 8, [255, 215, 215, 255]]]), // fainter by less than a third, as light letters on dark are
    picture([ground, mark(24)]), // 16 pixels off
    picture([ground]), // without its mark
    picture([[0, 0, 60, 24, BLUE], mark(8)]),
    picture([[0, 0, 70, 34, [0, 0, 0, 255]], [5, 5, 60, 24, RED], [13, 13, 8, 8, WHITE]], { x: -5, y: -5, width: 60, height: 24 }, 70, 34), // with a line around it that code has not
    { ...picture([]), png: "" }, // nothing shows
    picture([ground, mark(8), ...Array.from({ length: 10 }, (_, at): Box => [24 + at * 3, 8, 1, 8, [140, 0, 0, 255]])]), // with faint words code has not
    picture([ground, mark(8), ...[30, 38, 46].map((x): Box => [x, 0, 1, 24, [190, 0, 0, 255]])]), // with thin, faint lines code has nothing near (0179)
  ];
  const cases = pictures.map((): RenderCase => ({ values: { tone: "red" }, state: "default", props: { tone: "red" } }));
  const got = (await renderLooks({ root: flag(), styles: [] }, [{ key: "flag", file: "src/Flag/Flag.tsx", exportName: "Flag", cases, pictures }])).get("flag")!;
  const far = "look" in got ? got.look.far! : [got.error];
  expect(far.slice(0, 4)).toEqual([0, 0, 0, 0]);
  expect(far.slice(4).map((count) => Number(count) > 60)).toEqual([true, true, true, true, true, true, true]);
});

it("sees a faint mark on a flat box that is missing, and lets one a pixel off pass (0335)", async () => {
  const dir = flag();
  writeFileSync(path.join(dir, "src/Flag/Flag.module.css"), CSS.replace("#f00", "#e6e6e6").replace("#fff", "#d8d8d8"));
  const ground: Box = [0, 0, 60, 24, [230, 230, 230, 255]];
  const mark = (x: number): Box => [x, 8, 8, 8, [216, 216, 216, 255]];
  const pictures = [picture([ground, mark(8)]), picture([ground, mark(9)]), picture([ground])];
  const cases = pictures.map((): RenderCase => ({ values: { tone: "red" }, state: "default", props: { tone: "red" } }));
  const got = (await renderLooks({ root: dir, styles: [] }, [{ key: "flag", file: "src/Flag/Flag.tsx", exportName: "Flag", cases, pictures }])).get("flag")!;
  const far = "look" in got ? got.look.far! : [got.error];
  expect([far[0], far[1], Number(far[2]) > 20]).toEqual([0, 0, true]);
});

it("gives what stands in a slot the size Figma's stand-in has there, so that the box around it is held against the set's (0225)", async () => {
  const dir = flag();
  mkdirSync(path.join(dir, "src/Sheet"));
  writeFileSync(path.join(dir, "src/Sheet/Sheet.tsx"), `import type { ReactNode } from "react";\nexport function Sheet({ body, tone = "red" }: { body?: ReactNode; tone?: "red" }) {\n  return <div data-tone={tone} style={{ width: 60, padding: 8, boxSizing: "border-box", background: "#f00" }}>{body}</div>;\n}\n`);
  const tall = picture([[0, 0, 60, 46, RED], [8, 8, 60, 30, RED], [16, 16, 8, 8, WHITE]], { width: 60 }, 68, 46);
  const pictures: FigmaPicture[] = [{ ...tall, stood: [["body", "height", 30]] }, tall];
  const cases = pictures.map((): RenderCase => ({ values: { tone: "red" }, state: "default", props: { tone: "red", body: true } }));
  const got = (await renderLooks({ root: dir, styles: [] }, [{ key: "sheet", file: "src/Sheet/Sheet.tsx", exportName: "Sheet", cases, pictures, others: [{ id: "flag", file: "src/Flag/Flag.tsx", exportName: "Flag" }], slots: { body: { id: "flag", props: {} } } }])).get("sheet")!;
  const far = "look" in got ? got.look.far! : [got.error];
  expect([far[0], Number(far[1]) > 200]).toEqual([0, true]);
});

it("lets what words push along stand further along where the words are in another font, and nothing that is missing (0226)", async () => {
  const dir = flag();
  mkdirSync(path.join(dir, "src/Row"));
  writeFileSync(path.join(dir, "src/Row/Row.tsx"), `export function Row({ tone = "red" }: { tone?: "red" }) {\n  return <div data-tone={tone} style={{ display: "flex", width: 120, height: 24, background: "#f00", font: "14px/24px Arial" }}><span style={{ width: 60, color: "#f00" }}>Label</span><i style={{ margin: "8px 0", width: 8, background: "#fff" }} /></div>;\n}\n`);
  const row = (...boxes: Box[]) => picture([[0, 0, 120, 24, RED], ...boxes], {}, 120, 24);
  const pictures = [row([60, 8, 8, 8, WHITE]), row([66, 8, 8, 8, WHITE]), row([90, 8, 8, 8, WHITE]), row()];
  const held = async (lettered: boolean) => ((got) => ("look" in got ? got.look.far!.map((count) => count > 20) : got.error))((await renderLooks({ root: dir, styles: [] }, [{ key: "row", file: "src/Row/Row.tsx", exportName: "Row", lettered, cases: pictures.map((): RenderCase => ({ values: { tone: "red" }, state: "default", props: { tone: "red" } })), pictures }])).get("row")!);
  expect([await held(false), await held(true)]).toEqual([[false, true, true, true], [false, false, true, true]]);
  // The component's own edges do not move: one drawn a little narrower at both ends is another picture.
  pictures.splice(0, 4, picture([[4, 0, 112, 24, RED], [60, 8, 8, 8, WHITE]], {}, 120, 24));
  expect(await held(true)).toEqual([true]);
});

it("finds words that are missing, or dots in their place, where they are in another font (0266)", async () => {
  const dir = flag();
  mkdirSync(path.join(dir, "src/Word"));
  writeFileSync(path.join(dir, "src/Word/Word.tsx"), `export function Word({ tone = "red" }: { tone?: "red" }) {\n  return <div data-tone={tone} style={{ width: 120, height: 24, background: "#f00", color: "#fff", font: "14px/24px Arial" }}>Label</div>;\n}\n`);
  // With the words, without them, and with three dots in their place, as a text left 0 wide in Figma shows (0266).
  const pictures = [picture([[0, 0, 120, 24, RED], [3, 8, 30, 8, WHITE]], {}, 120, 24), picture([[0, 0, 120, 24, RED]], {}, 120, 24), picture([[0, 0, 120, 24, RED], ...[2, 5, 8].map((x): Box => [x, 14, 2, 2, WHITE])], {}, 120, 24)];
  const got = (await renderLooks({ root: dir, styles: [] }, [{ key: "word", file: "src/Word/Word.tsx", exportName: "Word", lettered: true, cases: pictures.map((): RenderCase => ({ values: { tone: "red" }, state: "default", props: { tone: "red" } })), pictures }])).get("word")!;
  expect("look" in got ? got.look.far!.map((count) => count > 20) : got.error).toEqual([false, true, true]);
});

it("holds an icon font's glyph as a picture, not as words in another font (0389)", async () => {
  const dir = flag();
  mkdirSync(path.join(dir, "src/Icon"));
  // Four letters drawn about one letter wide, as a ligature draws "info" in an icon font.
  writeFileSync(path.join(dir, "src/Icon/Icon.tsx"), `export function Icon({ tone = "red" }: { tone?: "red" }) {\n  return <div data-tone={tone} style={{ width: 120, height: 24, background: "#f00", color: "#fff", font: "16px/24px Arial", letterSpacing: "-4px", paddingLeft: 4 }}>info</div>;\n}\n`);
  const pictures = [picture([[0, 0, 120, 24, RED], [4, 6, 12, 12, WHITE]], {}, 120, 24)];
  const got = (await renderLooks({ root: dir, styles: [] }, [{ key: "icon", file: "src/Icon/Icon.tsx", exportName: "Icon", lettered: true, cases: pictures.map((): RenderCase => ({ values: { tone: "red" }, state: "default", props: { tone: "red" } })), pictures }])).get("icon")!;
  expect("look" in got ? got.look.far!.map((count) => count > 20) : got.error).toEqual([true]);
});

it("holds one private-use character as a glyph, not as a word in another font (0397)", async () => {
  const dir = flag();
  mkdirSync(path.join(dir, "src/Mark"));
  // One code point of the private-use area, as an icon font that maps a code point to each icon draws it; Figma has another icon there.
  writeFileSync(path.join(dir, "src/Mark/Mark.tsx"), `export function Mark({ tone = "red" }: { tone?: "red" }) {\n  return <div data-tone={tone} style={{ width: 120, height: 24, background: "#f00", color: "#fff", font: "16px/24px Arial", paddingLeft: 4 }}>{"\\ue88e"}</div>;\n}\n`);
  const pictures = [picture([[0, 0, 120, 24, RED], [4, 6, 12, 12, WHITE]], {}, 120, 24)];
  const got = (await renderLooks({ root: dir, styles: [] }, [{ key: "mark", file: "src/Mark/Mark.tsx", exportName: "Mark", lettered: true, cases: pictures.map((): RenderCase => ({ values: { tone: "red" }, state: "default", props: { tone: "red" } })), pictures }])).get("mark")!;
  expect("look" in got ? got.look.far!.map((count) => count > 20) : got.error).toEqual([true]);
});

it("leaves out the room of words that are seen alone (0362)", async () => {
  const dir = flag();
  mkdirSync(path.join(dir, "src/Busy"));
  writeFileSync(path.join(dir, "src/Busy/Busy.tsx"), `export function Busy({ tone = "red" }: { tone?: "red" }) {\n  return <div data-tone={tone} style={{ position: "relative", width: 120, height: 24, background: "#f00", font: "14px/24px Arial" }}><span style={{ opacity: 0 }}>Label label label</span><i style={{ position: "absolute", left: 56, top: 8, width: 8, height: 8, background: "#fff" }} /></div>;\n}\n`);
  // The mark where code has it, and in the corner under the words nobody sees.
  const pictures = [picture([[0, 0, 120, 24, RED], [56, 8, 8, 8, WHITE]], {}, 120, 24), picture([[0, 0, 120, 24, RED], [4, 2, 8, 8, WHITE]], {}, 120, 24)];
  const got = (await renderLooks({ root: dir, styles: [] }, [{ key: "busy", file: "src/Busy/Busy.tsx", exportName: "Busy", lettered: true, cases: pictures.map((): RenderCase => ({ values: { tone: "red" }, state: "default", props: { tone: "red" } })), pictures }])).get("busy")!;
  expect("look" in got ? got.look.far!.map((count) => count > 20) : got.error).toEqual([false, true]);
});

it("gives a component that covers the window the size its set has (0228)", async () => {
  const dir = flag();
  mkdirSync(path.join(dir, "src/Over"));
  writeFileSync(path.join(dir, "src/Over/Over.tsx"), `export function Over({ tone = "red" }: { tone?: "red" }) {\n  return <div data-tone={tone} style={{ position: "fixed", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "#f00" }}><i style={{ width: 20, height: 20, background: "#fff" }} /></div>;\n}\n`);
  const pictures = [picture([[0, 0, 40, 30, RED], [10, 5, 20, 20, WHITE]], {}, 40, 30)];
  const got = (await renderLooks({ root: dir, styles: [] }, [{ key: "over", file: "src/Over/Over.tsx", exportName: "Over", cases: [{ values: { tone: "red" }, state: "default", props: { tone: "red" } }], pictures }])).get("over")!;
  expect("look" in got ? got.look.far : got.error).toEqual([0]);
});

it("holds a set beside its component where the facts agree, names the variants that look different, and lets it change nothing else", async () => {
  const dir = flag();
  withFigma(dir);
  const figma = simFigma();
  let paint = (tone: string): Box[] => [[0, 0, 60, 24, tone === "Red" ? RED : BLUE], [8, 8, 8, 8, WHITE]];
  const asked: string[] = [];
  const link = { ...figma.link, pictures: async (nodeId: string) => (asked.push(nodeId), figma.sets.get(nodeId)!.variants.map((one) => picture(paint(one.values.Tone!), { nodeId: one.nodeId }))) };
  await run(dir, "generate src/Flag/Flag.tsx");
  // Nothing is held while there is something to write: the facts say it.
  expect((await run(dir, "status Flag", link)).text).not.toContain("Pictures");
  expect(asked).toEqual([]);
  const drawn = await run(dir, "sync --apply Flag", link);
  expect(drawn.text).toContain("Pictures\n  Flag\n    2 of 2 variants look the same as the component");
  expect(drawn.text).not.toContain("Looks different");
  // The blue one has its mark at the wrong end. The facts still agree, so nothing is written and the run ends as it would.
  paint = (tone) => [[0, 0, 60, 24, tone === "Red" ? RED : BLUE], [tone === "Red" ? 8 : 40, 8, 8, 8, WHITE]];
  const before = readFileSync(path.join(dir, "contracts/flag.contract.json"), "utf8");
  const off = await run(dir, "status Flag", link);
  expect(off.text).toContain("Looks different (the facts agree, and the pictures do not)\n  Flag\n    1 of 2 variants: tone=blue.");
  expect(off.text).toContain("1 component: all in agreement, 1 looks different");
  expect(off.code).toBe(0);
  expect(readFileSync(path.join(dir, "contracts/flag.contract.json"), "utf8")).toBe(before);
  // Where the pictures cannot be had, that is said and nothing else changes.
  const none = await run(dir, "status Flag", { ...link, pictures: async () => Promise.reject(new Error("the plugin went away before it answered")) });
  expect([none.code, none.text.includes("not compared: the plugin went away before it answered")]).toEqual([0, true]);
  // A difference is for the facts to say.
  change(dir, "src/Flag/Flag.module.css", "#00f", "#0f0");
  expect((await run(dir, "status Flag", link)).text).not.toContain("Pictures");
  expect(contract(dir, "flag").name).toBe("Flag");
});
