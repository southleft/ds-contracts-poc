// What the page says and writes, held against the tool in Node. The built page is opened in the installed Chrome and used as a person uses
// it; the same change is then given to the tool's own passes, on a real disk, in a Chrome the tool starts. The two have to be the same:
// the report line for line, every file, and the whole set.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { Server } from "node:http";
import path from "node:path";
import { chromium } from "playwright-core";
import type { Browser, Page } from "playwright-core";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { copyOfFixture, filesOf, forNode, problemsIn, serve } from "../build.mjs";
import type { Command } from "../src/engine";
import { setOf } from "../src/page/figma";
import { newLines } from "../src/page/marks";
import { NAMES } from "../src/page/library";
import { TRIES } from "../src/page/tries";
import type { First } from "../src/page/work";
import type { State } from "../src/worker";

const first = JSON.parse(readFileSync(new URL("../dist/first.json", import.meta.url), "utf8")) as First;
const PORT = 4174;
let tool: Awaited<ReturnType<typeof forNode>>, server: Server, browser: Browser, page: Page;
const asked: string[] = [];

/** The tool in Node, on a folder that holds these files. `state` is left as the run left it. */
async function inNode(state: State, command: Command): Promise<string[]> {
  const dir = copyOfFixture("test");
  for (const [file, text] of Object.entries(state.files)) {
    mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    writeFileSync(path.join(dir, file), text);
  }
  const { lines } = await tool.perform(dir, state.figma, command);
  state.files = filesOf(dir);
  return lines;
}
/** What the tool in the page last gave back. The page has no hook for this: the messages of its worker are listened to. */
const inPage = () => page.evaluate(() => (window as unknown as { last: { state: State } }).last.state);
const report = async () => (await page.locator(".report pre").textContent())!.split("\n");
/** Waits for the answer to what was just done. A change is answered by a status once a person has stopped typing. */
async function settled(does: () => Promise<unknown>) {
  const before = await page.evaluate(() => (window as unknown as { answers: number }).answers);
  await does();
  await page.waitForFunction((was) => (window as unknown as { answers: number }).answers > was, before);
  await page.waitForSelector('.bar[aria-busy="false"]');
}
const ADDRESS = `http://localhost:${PORT}/playground/`;
/** Each page is opened afresh: an address that differs after its "#" alone would not load it again. */
const go = async (address = "") => {
  await page.goto("about:blank");
  await page.goto(ADDRESS + address);
};
const turnTo = (name: string) => page.locator(".library").getByRole("button", { name: new RegExp(`^${name}\\b`) }).click();
const open = async (name: string) => {
  await go();
  await turnTo(name);
};
/** The components the library marks: something about them waits. */
const marked = () => page.locator(".library li", { has: page.locator(".dot") }).locator("button").evaluateAll((all) => all.map((one) => one.firstChild!.textContent));
const title = () => page.locator(".bar .title").innerText();
const press = (label: string) => settled(() => page.getByRole("button", { name: label, exact: true }).click());
async function same(state: State, command: Command) {
  expect(await report()).toEqual(await inNode(state, command));
  const there = await inPage();
  expect(there.files).toEqual(state.files);
  expect(setOf(there, command.name)).toEqual(setOf(state, command.name));
}

beforeAll(async () => {
  [tool, server, browser] = [await forNode(), await serve(PORT), await chromium.launch({ channel: process.env.CHANNEL ?? "chrome" })];
  page = await browser.newPage();
  page.on("request", (request) => asked.push(request.url()));
  await page.addInitScript(() => {
    const Own = window.Worker;
    const seen = Object.assign(window as unknown as { answers: number; last: unknown }, { answers: 0 });
    window.Worker = class extends Own {
      constructor(...given: ConstructorParameters<typeof Worker>) {
        super(...given);
        this.addEventListener("message", ({ data }) => { if (data.said) { seen.last = data; seen.answers++; } });
      }
    };
  });
});
afterAll(async () => {
  await browser?.close();
  server?.close();
});

describe.each(Object.entries(TRIES))("%s", (name, tries) => {
  test.each(tries.filter((one) => !one.unlisted).map((one) => [one.label, one] as const))("%s", async (label, { make, side }) => {
    const state = make(structuredClone(first.state)) as State;
    await open(name);
    await press(label);
    await same(state, { command: "status", name });
    if (side === "conflict") {
      expect(await title()).toBe("Two sides changed the same thing");
      await settled(() => page.getByRole("button", { name: /^Keep Figma's/ }).click());
      return same(state, { command: "sync", name, apply: true, prefer: "figma" });
    }
    // A change to a component this one holds as an instance (0167) is that component's: it is synced there, and this one still agrees.
    const inner = page.locator(".bar .primary", { hasText: /^Open \w+$/ });
    if (await inner.count()) {
      const other = (await inner.innerText()).slice("Open ".length);
      expect(await title()).toBe("All three still agree");
      await settled(() => inner.click());
      await same(state, { command: "status", name: other });
      await settled(() => page.locator(".bar .primary").click());
      await same(state, { command: "sync", name: other, apply: true });
      // What the sync wrote is the other component's: this one is not read again, and still agrees.
      await turnTo(name);
      await page.waitForSelector('.bar[aria-busy="false"]');
      expect(await title()).toBe("All three still agree");
      return same(state, { command: "status", name });
    }
    const held = await page.getByRole("button", { name: /^Remove it from/ }).count();
    await settled(() => page.locator(".bar .primary").click());
    await same(state, { command: "sync", name, apply: true, ...(held ? { allowDelete: true } : {}) });
  });
});

test("a conflict is settled for the side a person names", async () => {
  const { make, label } = TRIES.Button!.find((one) => one.side === "conflict")!;
  for (const [button, prefer, radius] of [["Keep code's 999px", "code", "--radius-full"], ["Keep the contract's 8px", "contract", "--radius-md"]] as const) {
    const state = make(structuredClone(first.state)) as State;
    await open("Button");
    await press(label);
    expect(await page.getByRole("button", { name: /^Sync/ }).count()).toBe(0);
    await press(button);
    await same(state, { command: "sync", name: "Button", apply: true, prefer });
    expect(state.files["src/Button/Button.module.css"]).toContain(`border-radius: var(${radius})`);
  }
});

test("a change is ticked where it was made, not where it does not fit any more, and half a conflict leaves the other half to make", async () => {
  const one = (slug: string) => TRIES.Badge!.find((other) => other.slug === slug)!;
  const round = one("radius").make(first.state) as State;
  const clash = one("conflict").make(round) as State;
  expect(one("radius").make(round)).toBe("made");
  expect(one("corners").make(clash)).toBe("made");
  expect(one("conflict").make(clash)).toBe("made");
  await open("Badge");
  await press("Use 8px corners");
  await settled(() => page.locator(".bar .primary").click());
  const button = page.getByRole("button", { name: "Square the corners", exact: true });
  expect(await button.getAttribute("aria-disabled")).toBe("true");
  expect(await button.textContent()).toContain("not now");
});

test("what is typed into a file is read, and one that does not build cannot be synced", async () => {
  await open("Badge");
  const state = structuredClone(first.state);
  await page.getByRole("tab", { name: "Badge.tsx" }).click();
  await page.locator(".code .cm-content").click();
  await page.keyboard.press("ControlOrMeta+End");
  await settled(() => page.keyboard.type("export const = 1;"));
  state.files["src/Badge/Badge.tsx"] += "export const = 1;";
  await same(state, { command: "status", name: "Badge" });
  expect(await title()).toBe("The component does not build");
  expect(await page.locator(".bar .detail").innerText()).toContain("src/Badge/Badge.tsx, line ");
  expect(await page.getByRole("button", { name: /^(Sync|Remove)/ }).count()).toBe(0);
  await settled(() => page.keyboard.press("ControlOrMeta+z"));
  expect(await title()).toBe("All three agree");
});

test("a deletion waits until a person allows it, and what else changed can go first", async () => {
  await open("Button");
  await press("Tighten the corners");
  await page.getByRole("tab", { name: "Properties" }).click();
  await press("Delete the option Ghost and its variants");
  await press("Sync the rest");
  expect((await inPage()).files["src/Button/Button.tsx"]).toContain('"ghost"');
  // The corners are carried to code as well: the tool writes a change there where a render proves it.
  expect((await inPage()).files["contracts/button.contract.json"]).toContain('"border-top-left-radius": "{radius-sm}"');
  expect(await title()).toBe("Carried to the contract and code, and a removal waits");
  await settled(() => page.getByRole("button", { name: /^Remove it from/ }).click());
  expect((await inPage()).files["src/Button/Button.tsx"]).not.toContain('"ghost"');
  expect((await inPage()).files["src/Button/Button.module.css"]).toContain("border-radius: var(--radius-sm)");
  expect((await report()).at(-1)).toBe("1 component: all in agreement");
});

test("Undo goes back a step at a time, and Start over to the start", async () => {
  await open("Badge");
  // The editor holds the lines near the ones in view, so the first twenty are compared: the change is in them.
  const css = async () => (await page.locator(".code .cm-content").innerText()).split("\n").slice(0, 20).join("\n");
  const start = await css();
  await press("Use a tighter padding");
  const changed = await css();
  await press("Sync to the contract and Figma");
  expect(await title()).toBe("Carried to the contract and Figma");
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  expect(await title()).toContain("changed in code");
  expect(await css()).toBe(changed);
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  expect(await title()).toBe("All three agree");
  expect(await css()).toBe(start);
  await press("Square the corners");
  await page.getByRole("button", { name: "Start over" }).click();
  expect(await css()).toBe(start);
  expect(await page.getByRole("button", { name: "Undo", exact: true }).count()).toBe(0);
});

describe("an address shows its situation", () => {
  test.each([
    ["#badge/padding", "10 values differ: changed in code"],
    ["#badge/padding/synced", "Carried to the contract and Figma"],
    ["#badge/conflict", "Two sides changed the same thing"],
    ["#badge/conflict/code", "Carried to the contract and Figma"],
    ["#badge/delete", 'Removed in Figma: option "warning" of tone'],
    ["#badge/delete/synced", "Carried to the contract and code"],
    ["#badge/shadow", "All three still agree"],
    ["#badge/mistake", "The component does not build"],
    ["#badge/comma", "The contract cannot be read"],
    ["#toast", "All three agree"],
    ["#badge/no-such-change", "All three agree"],
  ])("%s", async (address, said) => {
    await go(address);
    await page.locator(".bar .title", { hasText: said }).waitFor({ timeout: 60_000 });
    if (!address.includes("no-such")) expect(new URL(page.url()).hash).toBe(address);
  });
  test("a change that was not on offer leaves the address of no situation behind", async () => {
    await go("#badge/padding");
    await page.locator(".bar .title", { hasText: "10 values differ" }).waitFor({ timeout: 60_000 });
    await press("Square the corners");
    expect(new URL(page.url()).hash).toBe("#badge");
  });
});

test("the page stands without its script, with the same three", async () => {
  const plain = await browser.newPage({ javaScriptEnabled: false });
  await plain.goto(ADDRESS);
  expect(await plain.locator(".contract .facts").innerText()).toContain("featured");
  expect(await plain.getByText("needs JavaScript").isVisible()).toBe(true);
  expect(await plain.locator(".bar").isVisible()).toBe(false);
  await plain.close();
});

test("a change to a component it holds is that component's, and the instance in its set follows once it is synced", async () => {
  // The corners the Button in PlanCard's set is drawn with, as the canvas shows them.
  const corners = () => page.locator('.figma [data-way="/button"]').first().evaluate((one) => getComputedStyle(one).borderTopLeftRadius);
  await open("PlanCard");
  const before = await corners();
  await press("Round the ends of the Button it uses");
  expect(await title()).toBe("All three still agree");
  // Button waits, and so does everything else that holds it, until the tool reads it again.
  expect(await marked()).toEqual(["Button", "Comment", "SignInForm", "BillingPage", "SettingsPage", "TeamPage"]);
  await settled(() => page.getByRole("button", { name: "Open Button", exact: true }).click());
  expect(await title()).toBe("360 values differ: changed in code");
  await press("Sync to the contract and Figma");
  expect(await title()).toBe("Carried to the contract and Figma");
  await turnTo("PlanCard");
  await page.waitForSelector('.bar[aria-busy="false"]');
  expect(await title()).toBe("All three still agree");
  expect([before, await corners()]).toEqual(["8px", "999px"]);
  await turnTo("Button");
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  expect(await title()).toBe("360 values differ: changed in code");
  // The change itself was made from PlanCard's page, so it goes back there.
  await turnTo("PlanCard");
  await page.waitForSelector('.bar[aria-busy="false"]');
  await page.getByRole("button", { name: "Start over" }).click();
  expect(await title()).toBe("All three agree");
  expect(await marked()).toEqual([]);
});

test("the component is live, and the set follows it, as it follows the set", async () => {
  const inSet = () => page.locator(".figma .usage code").innerText();
  const live = page.frameLocator(".ground iframe");
  await open("SettingRow");
  expect(await inSet()).toBe("Checked=True, State=Default");
  await live.getByRole("switch").click();
  await page.locator(".figma .usage code", { hasText: "Checked=False" }).waitFor();
  expect(await live.getByRole("switch").getAttribute("aria-checked")).toBe("false");
  await page.locator(".canvas").getByRole("option", { name: "Checked True, State Default" }).click();
  await live.locator('[aria-checked="true"]').waitFor();
  // The field in it has the focus, and not the whole row: what the tool asks (0128).
  await page.locator(".canvas").getByRole("option", { name: "Checked True, State Focus visible" }).click();
  await live.locator('[role="switch"][data-dsc-forced~="focus-visible"]').waitFor();
});

test("each component has every variant of its set on both stages", async () => {
  await go();
  for (const name of NAMES) {
    await turnTo(name);
    const many = setOf(first.state, name)!.variants.length;
    expect(await page.locator(".canvas").getByRole("option").count()).toBe(many);
    if (many === 1) continue;
    await page.getByRole("button", { name: "Every variant" }).click();
    await expect.poll(() => page.frameLocator(".ground iframe").locator("#grid > div > *").count()).toBe(many);
  }
});

test.each([320, 375, 768, 1024, 1180, 1280, 1440, 1920])("nothing runs out of its frame at %i pixels, with everything switched on", async (width) => {
  await page.setViewportSize({ width, height: 812 });
  await go();
  await page.locator(".bar .title", { hasText: "All three agree" }).waitFor();
  for (const name of NAMES) {
    if (width > 1120) await turnTo(name);
    else await page.locator(".jump select").selectOption(name);
    for (const one of await page.locator(".toggle input:not(:checked)").all()) await one.check();
    const out = await page.evaluate(() => {
      const over = [...document.querySelectorAll<HTMLElement>(".stage, .pane, .head, .tries, .bar, .intro, .usage")].filter((box) => box.offsetWidth && (box.scrollWidth > box.clientWidth + 1 || [...box.children].some((one) => one.getBoundingClientRect().right > box.getBoundingClientRect().right + 1)));
      return [...(document.documentElement.scrollWidth > innerWidth ? ["the page"] : []), ...over.map((one) => one.className)];
    });
    expect(out, name).toEqual([]);
  }
  await page.setViewportSize({ width: 1280, height: 720 });
});

test("the build refuses what cannot go on the web", () => {
  const dir = path.join(copyOfFixture("bad"), "bad");
  mkdirSync(dir);
  expect(problemsIn(new URL("../dist", import.meta.url).pathname)).toEqual([]);
  const { file } = JSON.parse(readFileSync(new URL("../../fixtures/ui/dsc.config.json", import.meta.url), "utf8")).figma;
  writeFileSync(path.join(dir, "a.js"), ["", "Users", "someone", "x.js"].join("/"));
  writeFileSync(path.join(dir, "b.js"), "1;\n//# sourceMappingURL=b.js.map\n");
  writeFileSync(path.join(dir, "c.json"), file);
  writeFileSync(path.join(dir, "d.wasm"), Buffer.alloc(25 * 1024 * 1024 + 1));
  expect(problemsIn(dir)).toEqual([
    "a.js has a path of a home folder in it",
    "b.js is or names a source map",
    "c.json has the key of the Figma file in fixtures/ui/dsc.config.json in it",
    "d.wasm is over 25 MiB",
  ]);
});

test("the page asks for nothing but its own files", () => {
  expect(asked.filter((url) => !url.startsWith(`http://localhost:${PORT}/playground/`) && !/^(data|blob|about):/.test(url))).toEqual([]);
});

test("the lines that are marked are those that are new", () => {
  expect(newLines("a\nb\nc", "a\nx\nc\nd")).toEqual([2, 4]);
  expect(newLines("a\nb\nc", "a\nc")).toEqual([2]);
  expect(newLines("a", "a")).toEqual([]);
});
