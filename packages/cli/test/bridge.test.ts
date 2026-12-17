import { readFileSync } from "node:fs";
import { createServer } from "node:net";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { WebSocket } from "ws";
import { ASKS, PROTOCOL } from "@dsc/core";
import type { FigmaFile, FigmaSet, Reply, Request } from "@dsc/core";
import { openBridge } from "../src/bridge";

const KEY = "KEY123";
const open: { close(): void }[] = [];
afterEach(() => {
  for (const thing of open.splice(0)) thing.close();
});

const freePort = () =>
  new Promise<number>((resolve) => {
    const probe = createServer().listen(0, "127.0.0.1", () => {
      const { port } = probe.address() as AddressInfo;
      probe.close(() => resolve(port));
    });
  });

/** Opens the bridge on a free port. The plugin has `waitMs` to turn up. */
async function bridge(waitMs = 2000, replyMs = 2000) {
  const port = await freePort();
  const link = openBridge(KEY, { port, waitMs, replyMs });
  link.then((l) => open.push(l), () => {});
  return { port, link };
}

/** A stand-in for the plugin's window. It keeps trying, like the real one, until the bridge is listening. */
function plugin(port: number, { fileKey = KEY, fileName = "Demo", protocol = PROTOCOL, origin = "null", answer = (request: Request): Reply | Reply[] | undefined => undefined } = {}) {
  const seen: Request[] = [];
  let socket: WebSocket | undefined;
  let stopped = false;
  const closed = new Promise<void>((done) => {
    const dial = () => {
      const ws = new WebSocket(`ws://127.0.0.1:${port}`, { origin });
      socket = ws;
      // Reached: the bridge was there, whether it took the connection or turned it away.
      let reached = false;
      ws.on("open", () => {
        reached = true;
        ws.send(JSON.stringify({ type: "hello", protocol, fileKey, fileName }));
      });
      ws.on("message", (data) => {
        const request = JSON.parse(data.toString()) as Request;
        seen.push(request);
        for (const reply of [answer(request) ?? []].flat()) ws.send(JSON.stringify(reply));
      });
      ws.on("error", (error) => void (reached ||= !String(error).includes("ECONNREFUSED")));
      ws.on("close", () => (reached || stopped ? done() : setTimeout(dial, 20)));
    };
    dial();
  });
  const handle = { seen, closed, close: () => ((stopped = true), socket?.terminate()) };
  open.push(handle);
  return handle;
}

const set: FigmaSet = { nodeId: "1:2", name: "Button", type: "COMPONENT_SET", properties: [], variants: [] };
const file: FigmaFile = { variables: [{ id: "VariableID:1:2", name: "space-2", syntax: "var(--space-2)", type: "FLOAT" }], fonts: { Inter: ["Regular", "Medium"] } };

describe("the bridge", () => {
  it("waits for the plugin on the right file, then carries read, apply and a press both ways", async () => {
    const { port, link } = await bridge();
    const names = { naming: { labelCase: "title" as const, stateProperty: "Status", stateDefault: "Rest" }, disabledProp: "isDisabled" };
    const fake = plugin(port, {
      answer: (request) =>
        request.type === "apply" ? { type: "apply", id: request.id, items: [{ key: "ui.button", set }], file }
        // A press is answered with what the window says, and for Copy with the contract.
        : request.type === "press" ? { type: "press", id: request.id, lines: [`pressed ${request.button}`], ...(request.button === "copy" ? { text: "{}" } : {}) }
        : request.type === "pictures" ? { type: "pictures", id: request.id, pictures: [{ nodeId: "1:3", x: -1, y: 0, width: 8, height: 8, png: "AA==" }] }
        : request.type === "tokens" ? { type: "tokens", id: request.id, refused: request.writes.map((one, at) => ({ at, why: one.id })), file }
        : request.type === "images" ? { type: "images", id: request.id, images: Object.fromEntries(request.hashes.map((hash) => [hash, "AA=="])) }
        // A read that names a page is answered with the sets on it, too.
        : { type: "read", id: request.id, items: request.targets.length ? [{ key: "ui.button", set }] : [], file, ...(request.page === undefined ? {} : { sets: [{ nodeId: "1:2", name: "Button" }] }) },
    });
    const figma = await link;
    expect(figma.fileName).toBe("Demo");
    expect(await figma.read([{ key: "ui.button", name: "Button", nodeId: "1:2" }], ["Inter"])).toEqual({ items: [{ key: "ui.button", set }], file });
    expect(await figma.apply("DS Contracts", [{ key: "ui.button", nodeId: "1:2", ops: [{ op: "removeProperty", name: "Icon", kind: "BOOLEAN" }] }])).toEqual({ items: [{ key: "ui.button", set }], file });
    // The page goes over with the read, and the list of its sets comes back with the answer.
    expect(await figma.read([], [], "DS Contracts")).toEqual({ items: [], file, sets: [{ nodeId: "1:2", name: "Button" }] });
    // The names of the setup file go over with an apply that gives them. A press goes over as it is.
    await figma.apply("DS Contracts", [], names);
    expect(await figma.press({ button: "copy", select: "1:2" })).toEqual({ lines: ["pressed copy"], text: "{}" });
    expect(await figma.press({ button: "paste", text: "{}" })).toEqual({ lines: ["pressed paste"] });
    expect(await figma.tokens!([{ id: "V:1", value: 4 }])).toEqual({ refused: [{ at: 0, why: "V:1" }], file });
    expect(await figma.pictures!("1:2", 1)).toEqual([{ nodeId: "1:3", x: -1, y: 0, width: 8, height: 8, png: "AA==" }]);
    expect(await figma.images!(["ab"])).toEqual({ ab: "AA==" });
    const first = fake.seen[0]!.id;
    expect(fake.seen).toEqual([
      { type: "read", id: first, fileKey: KEY, targets: [{ key: "ui.button", name: "Button", nodeId: "1:2" }], fonts: ["Inter"] },
      { type: "apply", id: first + 1, fileKey: KEY, page: "DS Contracts", targets: [{ key: "ui.button", nodeId: "1:2", ops: [{ op: "removeProperty", name: "Icon", kind: "BOOLEAN" }] }] },
      { type: "read", id: first + 2, fileKey: KEY, targets: [], fonts: [], page: "DS Contracts" },
      { type: "apply", id: first + 3, fileKey: KEY, page: "DS Contracts", targets: [], names },
      { type: "press", id: first + 4, fileKey: KEY, button: "copy", select: "1:2" },
      { type: "press", id: first + 5, fileKey: KEY, button: "paste", text: "{}" },
      { type: "tokens", id: first + 6, fileKey: KEY, writes: [{ id: "V:1", value: 4 }] },
      { type: "pictures", id: first + 7, fileKey: KEY, nodeId: "1:2" },
      { type: "images", id: first + 8, fileKey: KEY, hashes: ["ab"] },
    ]);
  });

  it("does not take a late answer to an earlier command for its own", async () => {
    const { port, link } = await bridge();
    const late: Reply = { type: "read", id: 1, items: [{ key: "ui.old", gone: true }], file };
    plugin(port, { answer: (request) => [late, { type: "read", id: request.id, items: [{ key: "ui.button", set }], file }] });
    expect((await (await link).read([], [])).items).toEqual([{ key: "ui.button", set }]);
  });

  it("lets go of every connection when it closes, also one that never said who it was", async () => {
    const { port, link } = await bridge();
    const silent = new WebSocket(`ws://127.0.0.1:${port}`, { origin: "null" });
    open.push({ close: () => silent.terminate() });
    await new Promise((done) => silent.once("open", done));
    plugin(port);
    const figma = await link;
    const state = new Promise<string>((done) => {
      silent.once("close", () => done("closed"));
      setTimeout(() => done("still open"), 400);
    });
    figma.close();
    expect(await state).toBe("closed");
  });

  it("passes on the plugin's refusal in its own words", async () => {
    const { port, link } = await bridge();
    plugin(port, { answer: (request) => ({ type: "error", id: request.id, message: "this plugin is open on another file" }) });
    await expect((await link).read([], [])).rejects.toThrow("the plugin refused: this plugin is open on another file");
  });

  it("says so when no plugin connects in time", async () => {
    const { link } = await bridge(150);
    await expect(link).rejects.toThrow("the plugin did not connect within 0.15 seconds (open the DS Contracts plugin in Figma and leave its window open)");
  });

  it("turns away a plugin that is open on another file, and names that file when nobody else comes", async () => {
    const { port, link } = await bridge(300);
    const other = plugin(port, { fileKey: "OTHER", fileName: "Marketing site" });
    await other.closed;
    await expect(link).rejects.toThrow('the plugin is open on another file ("Marketing site"), not the one named in dsc.config.json');
  });

  it("keeps waiting after the wrong file, and takes the right one when it comes", async () => {
    const { port, link } = await bridge();
    await plugin(port, { fileKey: "OTHER", fileName: "Marketing site" }).closed;
    plugin(port, { fileName: "Design system" });
    expect((await link).fileName).toBe("Design system");
  });

  // The plugin's window says "null" (seen in Figma's desktop app on 2026-12-06). A page on Figma's own site is a web page too.
  it.each(["https://example.com", "https://www.figma.com"])("does not talk to a web page (%s)", async (origin) => {
    const { port, link } = await bridge(300);
    const page = plugin(port, { origin });
    await page.closed;
    expect(page.seen).toEqual([]);
    await expect(link).rejects.toThrow(
      `the plugin did not connect within 0.3 seconds (open the DS Contracts plugin in Figma and leave its window open). A connection from "${origin}" was turned away: only the plugin may connect`,
    );
  });

  it("does not end the command for a hello that is wrong: it closes that socket, keeps waiting, and takes the right plugin when it comes", async () => {
    // Any program on the machine can send such a hello, and needs no file key for it.
    const { port, link } = await bridge();
    await plugin(port, { protocol: 0 }).closed;
    await plugin(port, { fileKey: "" }).closed;
    plugin(port, { fileName: "Design system" });
    expect((await link).fileName).toBe("Design system");
    // When nobody right comes in time, the reason names what came.
    const old = await bridge(300);
    await plugin(old.port, { protocol: 0 }).closed;
    await expect(old.link).rejects.toThrow("the plugin is from another build of this tool (run pnpm build, then run the plugin again)");
    const lost = await bridge(300);
    await plugin(lost.port, { fileKey: "" }).closed;
    await expect(lost.link).rejects.toThrow("the plugin could not tell which file it is in (it must be run as a development plugin from this project's manifest)");
  });

  it("has a window that passes on only what the CLI may ask", () => {
    // The window's own messages to the plugin (ready, copy, paste) are handled before the file is checked, so they must not come over the
    // socket. The window is not run in a test; this holds its one line, and a trial in Figma holds the rest.
    expect(ASKS).toEqual(["read", "apply", "press", "pictures", "images", "tokens"]);
    expect(readFileSync(new URL("../../plugin/src/ui.ts", import.meta.url), "utf8")).toContain("if (ASKS.includes(asked?.type)) parent.postMessage({ pluginMessage: asked }, \"*\");");
  });

  it("says so when the port is taken", async () => {
    const first = await bridge();
    plugin(first.port);
    await first.link;
    await expect(openBridge(KEY, { port: first.port, waitMs: 500 })).rejects.toThrow(`port ${first.port} is in use (is another dsc running?)`);
  });

  it("never passes on an answer that is not of the shape its request asks for: it is handled as a plugin that went away", async () => {
    const odd = "the plugin gave an answer this build of the tool cannot read; it may be from another build (run pnpm build, then run the plugin again)";
    // What the plugin answers, as it comes off the wire. Each is something the CLI would reach into without looking.
    const answers: [string, "read" | "apply" | "press", Record<string, unknown>][] = [
      ["items is not a list", "apply", { type: "apply", items: {}, file }],
      ["an item has no key", "apply", { type: "apply", items: [{ set }], file }],
      ["an item's set has no variants", "read", { type: "read", items: [{ key: "ui.button", set: { nodeId: "1:2", name: "Button", properties: [] } }], file }],
      ["an item's error is not text", "apply", { type: "apply", items: [{ key: "ui.button", error: { message: "no" } }], file }],
      ["the candidates are not a list", "read", { type: "read", items: [{ key: "ui.button", candidates: "1:2" }], file }],
      ["there is no file", "read", { type: "read", items: [] }],
      ["the file's variables are not a list", "apply", { type: "apply", items: [], file: { variables: null, fonts: {} } }],
      ["the page's sets are not a list of sets", "read", { type: "read", items: [], file, sets: [{ name: "Button" }] }],
      ["an answer to another kind of request", "apply", { type: "read", items: [], file }],
      ["the window's lines are not text", "press", { type: "press", lines: [1] }],
      ["the window's lines are missing", "press", { type: "press", text: "{}" }],
      // 5ysec-2: where a set lies is joined by the CLI, so it is looked at too.
      ["where a set lies is not a list of names", "read", { type: "read", items: [], file, sets: [{ nodeId: "1:2", name: "Button", within: "Forms" }] }],
    ];
    const { port, link } = await bridge();
    let next: Record<string, unknown> = {};
    plugin(port, { answer: (request) => ({ ...next, id: request.id }) as unknown as Reply });
    const figma = await link;
    const ask = (kind: "read" | "apply" | "press") => (kind === "read" ? figma.read([], []) : kind === "apply" ? figma.apply("DS Contracts", []) : figma.press({ button: "paste", text: "{}" }));
    for (const [what, kind, answer] of answers) {
      next = answer;
      expect([what, await ask(kind).then(() => "passed on", (error: Error) => error.message)]).toEqual([what, odd]);
    }
    // The link is still good for the next answer, and what is left out where it may be passes.
    next = { type: "read", items: [{ key: "ui.button", gone: true }, { key: "ui.badge", candidates: [{ nodeId: "1:2", page: "P" }] }], file };
    expect((await ask("read") as { items: unknown[] }).items).toHaveLength(2);
  });

  it("does not wait forever for an answer", async () => {
    const quiet = await bridge(2000, 150);
    plugin(quiet.port);
    const figma0 = await quiet.link;
    await expect(figma0.read([], [])).rejects.toThrow("the plugin did not answer within 0.15 seconds");
    // A write gets a sixtieth of that more for each variant it makes or draws (0066): 2 x 3 made and 4 drawn here, so 0.15 s and ten times 0.0025 s.
    const made = { op: "create" as const, name: "Big", axes: [{ property: "A", options: ["x", "y"], default: "x" }, { property: "B", options: ["1", "2", "3"], default: "1" }], props: [] };
    const drawn = { op: "look" as const, tokens: {}, variants: [1, 2, 3, 4].map((n) => ({ nodeId: `1:${n}`, layers: [] })) };
    await expect(figma0.apply("P", [{ key: "a", ops: [made] }, { key: "b", nodeId: "1:0", ops: [drawn] }])).rejects.toThrow("the plugin did not answer within 0.175 seconds");
    await expect(figma0.apply("P", [])).rejects.toThrow("the plugin did not answer within 0.15 seconds");

    const gone = await bridge();
    const fake = plugin(gone.port);
    const figma = await gone.link;
    const asked = figma.read([], []);
    fake.close();
    await expect(asked).rejects.toThrow("the plugin went away before it answered");
    await expect(figma.read([], [])).rejects.toThrow("the plugin went away before it answered");
  });
});
