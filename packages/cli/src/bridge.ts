// The one transport: a WebSocket on localhost that the plugin's window connects to.
// Only data crosses it. The CLI asks (read, apply); the plugin answers. The live loop also asks for a press of a button in the plugin's window.
import { WebSocketServer } from "ws";
import type { RawData, WebSocket } from "ws";
import { BRIDGE_PORT, PROTOCOL } from "@dsc/core";
import type { ApplyTarget, FigmaPicture, Hello, Reply, Request } from "@dsc/core";
import type { FigmaLink } from "./sync";

/** A plugin window has no origin of its own, so it says "null". A web page says its site, and is turned away. */
const ORIGINS = ["null"];
const GONE = "the plugin went away before it answered";
const ODD = "the plugin gave an answer this build of the tool cannot read; it may be from another build (run pnpm build, then run the plugin again)";

export interface BridgeOptions {
  port?: number;
  /** How long to wait for the plugin to connect. */
  waitMs?: number;
  /** How long to wait for one answer. */
  replyMs?: number;
}

/** The link, and what only the live loop asks: a press of Copy with a set selected, or of Paste with a text in the box. */
export interface Bridge extends FigmaLink {
  press(what: { button: "copy"; select: string } | { button: "paste"; text: string }): Promise<{ lines: string[]; text?: string; unwritten?: string[] }>;
}

type Loose = Record<string, unknown>;
const text = (value: unknown): boolean => typeof value === "string";
const thing = (value: unknown): value is Loose => typeof value === "object" && value !== null && !Array.isArray(value);
const list = (value: unknown, each: (one: unknown) => boolean): boolean => Array.isArray(value) && value.every(each);
const maybe = (value: unknown, is: (one: unknown) => boolean): boolean => value === undefined || is(value);
/**
 * Whether an answer is of the shape its request asks for, as far as the CLI reaches into it without looking: the lists it goes through
 * and the names it finds things by. An answer that is not is never passed on. It is handled as a plugin that went away.
 */
function shaped(reply: Loose): boolean {
  if (reply.type === "press") return list(reply.lines, text) && maybe(reply.text, text) && maybe(reply.unwritten, (lines) => list(lines, text));
  if (reply.type === "pictures") return list(reply.pictures, (one) => thing(one) && text(one.nodeId) && text(one.png));
  if (reply.type === "images") return thing(reply.images) && Object.values(reply.images).every(text);
  const set = (one: unknown) => thing(one) && text(one.nodeId) && text(one.name) && Array.isArray(one.properties) && Array.isArray(one.variants);
  const item = (one: unknown) => thing(one) && text(one.key) && maybe(one.set, set) && maybe(one.error, text) && maybe(one.candidates, (found) => list(found, (c) => thing(c) && text(c.nodeId) && text(c.page)));
  const file = thing(reply.file) && Array.isArray(reply.file.variables) && thing(reply.file.fonts);
  if (reply.type === "tokens") return file && list(reply.refused, (one) => thing(one) && typeof one.at === "number" && text(one.why));
  return list(reply.items, item) && file && maybe(reply.sets, (sets) => list(sets, (one) => thing(one) && text(one.nodeId) && text(one.name) && maybe(one.marker, text) && maybe(one.within, (names) => list(names, text))));
}

const parse = (data: RawData): unknown => {
  try {
    return JSON.parse(data.toString());
  } catch {
    return undefined;
  }
};

/** The variants a write makes (a new set has every combination of its variant properties) or draws. Figma takes about a second for one, so a big write gets more time (0066). */
const variantsIn = (targets: ApplyTarget[]): number =>
  targets.flatMap((target) => target.ops).reduce((sum, op) => sum + (op.op === "create" ? op.axes.reduce((all, axis) => all * axis.options.length, 1) : op.op === "look" ? op.variants.length : 0), 0);

/** Opens the bridge and waits for the plugin that has `fileKey` open. */
export function openBridge(fileKey: string, { port = BRIDGE_PORT, waitMs = 20_000, replyMs = 120_000 }: BridgeOptions = {}): Promise<Bridge> {
  return new Promise((resolve, reject) => {
    let elsewhere: string | undefined;
    /** What a client that was turned away for its hello would have meant, if it was the plugin: said when nobody right comes. */
    let wrong: string | undefined;
    let stranger: string | undefined;
    let taken = false;
    const server = new WebSocketServer({
      host: "127.0.0.1",
      port,
      verifyClient: ({ origin }: { origin?: string }) => {
        const known = ORIGINS.includes(origin ?? "null");
        if (!known) stranger = origin;
        return known;
      },
    });
    const fail = (why: string) => {
      clearTimeout(timer);
      for (const client of server.clients) client.terminate();
      server.close();
      reject(new Error(why));
    };
    const timer = setTimeout(() => {
      if (elsewhere !== undefined) return fail(`the plugin is open on another file ("${elsewhere}"), not the one named in dsc.config.json`);
      if (wrong !== undefined) return fail(wrong);
      const turned = stranger === undefined ? "" : `. A connection from "${stranger}" was turned away: only the plugin may connect`;
      fail(`the plugin did not connect within ${waitMs / 1000} seconds (open the DS Contracts plugin in Figma and leave its window open)${turned}`);
    }, waitMs);
    server.on("error", (error: NodeJS.ErrnoException) => fail(error.code === "EADDRINUSE" ? `port ${port} is in use (is another dsc running?)` : error.message));
    server.on("connection", (socket) => {
      if (taken) return socket.close();
      socket.on("error", () => socket.terminate());
      socket.once("message", (data) => {
        const hello = parse(data) as Partial<Hello> | undefined;
        if (taken || hello?.type !== "hello") return socket.close();
        // A hello that is wrong ends nothing: any program on this machine can send one. That socket is closed, and the wait goes on.
        if (hello.protocol !== PROTOCOL) wrong = "the plugin is from another build of this tool (run pnpm build, then run the plugin again)";
        else if (!hello.fileKey) wrong = "the plugin could not tell which file it is in (it must be run as a development plugin from this project's manifest)";
        else if (hello.fileKey !== fileKey) elsewhere = hello.fileName ?? "";
        if (hello.protocol !== PROTOCOL || hello.fileKey !== fileKey) return socket.close();
        taken = true;
        clearTimeout(timer);
        resolve(link(server, socket, fileKey, hello.fileName ?? "", replyMs));
      });
    });
  });
}

function link(server: WebSocketServer, socket: WebSocket, fileKey: string, fileName: string, replyMs: number): Bridge {
  type Waiting = { resolve: (answer: never) => void; reject: (error: Error) => void; timer: NodeJS.Timeout; type: Request["type"] };
  const waiting = new Map<number, Waiting>();
  // Ids start at the clock, so a late answer to an earlier command never passes for an answer to this one.
  let last = Date.now();
  const settle = (id: number): Waiting | undefined => {
    const entry = waiting.get(id);
    if (entry) clearTimeout(entry.timer);
    waiting.delete(id);
    return entry;
  };
  socket.on("message", (data) => {
    const reply = parse(data) as Reply | undefined;
    const entry = reply && settle(reply.id);
    if (!reply || !entry) return;
    if (reply.type === "error") return entry.reject(new Error(`the plugin refused: ${reply.message}`));
    if (reply.type !== entry.type || !shaped(reply as unknown as Loose)) return entry.reject(new Error(ODD));
    // The answer is everything the plugin said but which request it answers.
    const { type: _type, id: _id, ...answer } = reply;
    entry.resolve(answer as never);
  });
  socket.on("close", () => {
    for (const id of [...waiting.keys()]) settle(id)?.reject(new Error(GONE));
  });
  const ask = <T>(make: (id: number) => Request, wait = replyMs): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      if (socket.readyState !== socket.OPEN) return reject(new Error(GONE));
      const id = ++last;
      const timer = setTimeout(() => settle(id)?.reject(new Error(`the plugin did not answer within ${wait / 1000} seconds`)), wait);
      const request = make(id);
      waiting.set(id, { resolve: resolve as Waiting["resolve"], reject, timer, type: request.type });
      socket.send(JSON.stringify(request));
    });
  return {
    fileName,
    read: (targets, fonts, page) => ask((id) => ({ type: "read", id, fileKey, targets, fonts, ...(page === undefined ? {} : { page }) })),
    apply: (page, targets, names) => ask((id) => ({ type: "apply", id, fileKey, page, targets, ...(names === undefined ? {} : { names }) }), replyMs + (variantsIn(targets) * replyMs) / 60),
    pictures: (nodeId, count) => ask<{ pictures: FigmaPicture[] }>((id) => ({ type: "pictures", id, fileKey, nodeId }), replyMs + (count * replyMs) / 60).then((got) => got.pictures),
    images: (hashes) => ask<{ images: Record<string, string> }>((id) => ({ type: "images", id, fileKey, hashes })).then((got) => got.images),
    tokens: (writes) => ask((id) => ({ type: "tokens", id, fileKey, writes })),
    press: (what) => ask((id) => ({ type: "press", id, fileKey, ...what })),
    close: () => {
      socket.close();
      // The plugin answers a goodbye at once. If it does not, the command still ends.
      setTimeout(() => socket.terminate(), 500).unref();
      // Whatever else connected and never said who it was would keep the command from ending.
      for (const client of server.clients) if (client !== socket) client.terminate();
      server.close();
    },
  };
}
