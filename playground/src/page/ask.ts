// How the page asks the tool for something, and lends it frames to render in.
import { makeBrowser } from "../frame/browser";
import type { Command } from "../engine";
import type { Answer, Ask, State } from "../worker";

type Got<K extends string> = Exclude<Extract<Answer, Record<K, unknown>>, { error: string }>;
type Without<T> = T extends unknown ? Omit<T, "id"> : never;

/** The tool itself did not start, as against what it says of a text it was given. */
export class Stopped extends Error {}
const STOPPED = "The tool could not be loaded";
let worker: Worker | undefined;
let warmed: Promise<unknown> | undefined;
let last = 0;
const waiting = new Map<number, (answer: Answer) => void>();

function tool(): Worker {
  if (worker) return worker;
  const made = new Worker(new URL("worker.js", document.baseURI), { name: "dsc" });
  const browser = makeBrowser((id, text) => made.postMessage({ browser: id, text }));
  made.onmessage = ({ data }: MessageEvent<Answer | { browser: number; text: string }>) => {
    if ("browser" in data) return browser(data.browser, data.text);
    waiting.get(data.id)?.(data);
    waiting.delete(data.id);
  };
  made.onerror = (event) => {
    for (const [id, done] of waiting) done({ id, error: `${STOPPED} (${event.message || "a file did not come"}).` });
    waiting.clear();
    // The next one who asks gets a new one.
    made.terminate();
    worker = warmed = undefined;
  };
  return (worker = made);
}
async function ask<K extends string>(what: Without<Ask>): Promise<Got<K>> {
  const id = ++last;
  const answer = await new Promise<Answer>((done) => {
    waiting.set(id, done);
    tool().postMessage({ id, ...what });
  });
  if ("error" in answer) throw new (answer.error.startsWith(STOPPED) ? Stopped : Error)(answer.error);
  return answer as Got<K>;
}
/** A browser draws nothing in a page that is behind another tab, so what the tool read there counts for nothing. It is asked once the page is seen, and again if it was left meanwhile. */
export async function run(state: State, command: Command): Promise<Got<"said">> {
  for (;;) {
    while (document.hidden) await new Promise((seen) => document.addEventListener("visibilitychange", seen, { once: true }));
    let left = false;
    const leave = () => void (left = true);
    document.addEventListener("visibilitychange", leave);
    const got = await ask<"said">({ do: "run", state, command }).finally(() => document.removeEventListener("visibilitychange", leave));
    if (!left) return got;
  }
}
export const preview = (files: State["files"], name: string) => ask<"js">({ do: "preview", files, name });
export const warm = () => (warmed ??= ask<"warm">({ do: "warm" }));
