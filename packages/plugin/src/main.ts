// The plugin's main thread. It answers requests for the file it is open on: read, apply, and a press of one of its window's buttons.
// Its window has two buttons, Copy and Paste, which it carries out by itself.
import { PROTOCOL, sameFile } from "@dsc/core";
import type { Hello, Reply, Request } from "@dsc/core";
import { find, imagesOf, message, pageOf, picturesOf, readTargets, setsOn } from "./read";
import { fileInfo, writeTokens } from "./look";
import { copy, paste } from "./window";
import { applyTargets } from "./write";

figma.showUI(__html__, { width: 320, height: 440, themeColors: true, title: "DS Contracts" });

const fileKey = figma.fileKey ?? "";
const note = (text: string) => figma.ui.postMessage({ type: "note", text });

/** One of the window's two buttons: pressed by a person there, or by the live loop over the bridge. Both come here. */
const press = (button: "copy" | "paste", text: string): Promise<{ lines: string[]; text?: string; unwritten?: string[] }> => (button === "copy" ? copy() : paste(text).then((lines) => ({ lines })));

async function answer(request: Request): Promise<Reply> {
  if (!sameFile(request.fileKey, fileKey)) throw new Error(`this plugin is open on "${figma.root.name}", which is not the file the request names`);
  if (request.type === "read") {
    const { items, file } = await readTargets(request.targets, request.fonts);
    note(`Read ${items.filter((item) => item.set).length} of ${items.length} component sets.`);
    return { type: "read", id: request.id, items, file, ...(request.page === undefined ? {} : { sets: await setsOn(request.page) }) };
  }
  if (request.type === "apply") {
    const { items, file } = await applyTargets(request.page, request.targets, request.names);
    const failed = items.filter((item) => item.error).length;
    note(`Changed ${items.length - failed} component sets${failed ? `; ${failed} could not be changed` : ""}.`);
    return { type: "apply", id: request.id, items, file };
  }
  if (request.type === "pictures") return { type: "pictures", id: request.id, pictures: await picturesOf(request.nodeId) };
  if (request.type === "images") return { type: "images", id: request.id, images: await imagesOf(request.hashes) };
  if (request.type === "tokens") {
    const refused = await writeTokens(request.writes);
    note(`Changed ${request.writes.length - refused.length} variable values${refused.length ? `; ${refused.length} could not be changed` : ""}.`);
    return { type: "tokens", id: request.id, refused, file: await fileInfo([], []) };
  }
  if (request.type === "press") {
    // The loop plays the person, who selects a set before pressing Copy.
    const node = request.button === "copy" ? await find(request.select) : null;
    const page = node && pageOf(node);
    if (request.button === "copy" && !page) throw new Error(`node ${request.select} is not a component set in this file`);
    if (page) await figma.setCurrentPageAsync(page);
    if (page) page.selection = [node!];
    note(`dsc pressed ${request.button === "copy" ? "Copy" : "Draw"}.`);
    return { type: "press", id: request.id, ...(await press(request.button, request.button === "paste" ? request.text : "")) };
  }
  throw new Error("this plugin does not know that request. Build it again (pnpm build).");
}

// Requests are answered one at a time, in the order they arrive.
let queue: Promise<void> = Promise.resolve();
figma.ui.onmessage = (incoming: Request | { type: "ready" } | { type: "copy" } | { type: "paste"; text: string }) => {
  if (incoming.type === "ready") {
    const hello: Hello = { type: "hello", protocol: PROTOCOL, fileKey, fileName: figma.root.name };
    figma.ui.postMessage(hello);
    return;
  }
  // Pressed in the window. It waits its turn like a request, and its answer stays in the window.
  if (incoming.type === "copy" || incoming.type === "paste") {
    queue = queue.then(async () => {
      const said = await press(incoming.type, incoming.type === "paste" ? incoming.text : "").catch((error) => ({ lines: [message(error)] }));
      figma.ui.postMessage({ type: "said", ...said });
    });
    return;
  }
  queue = queue.then(async () => {
    try {
      figma.ui.postMessage(await answer(incoming));
    } catch (error) {
      const reply: Reply = { type: "error", id: incoming.id, message: message(error) };
      figma.ui.postMessage(reply);
    }
  });
};
