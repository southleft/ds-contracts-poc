// The tool, running in a worker of the page: its own files, on a disk in memory, with a browser made of frames and a stand-in for Figma.
import { perform } from "./engine";
import type { Command, Said } from "./engine";
import { bundleForStage } from "./bundle";
import { answered, page } from "./node/child_process";
import { build, start } from "./node/esbuild";
import { disk } from "./node/fs";
import type { Figma } from "./standin";

/** What the three surfaces hold. `files`: the project's own, by their path from its folder. */
export interface State {
  files: Record<string, string>;
  figma: Figma;
}
export type Ask = { id: number } & ({ do: "run"; state: State; command: Command } | { do: "preview"; files: Record<string, string>; name: string } | { do: "warm" });
export type Answer = { id: number; error: string } | { id: number; state: State; said: Said; ms: number } | { id: number; js: string; css: string } | { id: number; warm: true };

const ROOT = "/work";
const scope = self as unknown as { postMessage(said: unknown): void; onmessage: ((event: MessageEvent) => void) | null; location: Location };
page.send = (browser, text) => scope.postMessage({ browser, text });

// The tool looks for a browser by its path before it starts one. It finds this one, and starting it opens a frame.
disk.put("/bin/google-chrome", "");
/** The files that never change here: the library of TypeScript, React, the fonts and React's types. Text as it is, anything else in base64. */
const ready = fetch(new URL("disk.json", scope.location.href)).then((got) => got.json()).then((all: Record<string, string | { base64: string }>) => {
  for (const [name, bytes] of Object.entries(all)) disk.put(name, typeof bytes === "string" ? bytes : Uint8Array.from(atob(bytes.base64), (one) => one.charCodeAt(0)));
});
const fixed = /^(node_modules\/|src\/.*\.png$)/;
const project = () => disk.list(ROOT).filter((name) => !fixed.test(name));
function lay(files: Record<string, string>) {
  for (const name of project()) if (!(name in files)) disk.take(`${ROOT}/${name}`);
  for (const [name, text] of Object.entries(files)) disk.put(`${ROOT}/${name}`, text);
}

async function preview(files: Record<string, string>, name: string) {
  lay(files);
  return bundleForStage(build, ROOT, name);
}

async function answer(ask: Ask): Promise<Answer> {
  await ready;
  if (ask.do === "warm") return await start(), { id: ask.id, warm: true };
  if (ask.do === "preview") return { id: ask.id, ...(await preview(ask.files, ask.name)) };
  lay(ask.state.files);
  const [figma, from] = [ask.state.figma, performance.now()];
  const said = await perform(ROOT, figma, ask.command);
  return { id: ask.id, state: { files: Object.fromEntries(project().map((name) => [name, disk.text(`${ROOT}/${name}`)])), figma }, said, ms: performance.now() - from };
}
// One at a time: they share the one disk.
let line = Promise.resolve();
scope.onmessage = ({ data }: MessageEvent<Ask | { browser: number; text: string }>) => {
  if ("browser" in data) return answered(data.browser, data.text);
  line = line.then(() => answer(data).catch((error: unknown) => {
    const { errors, message } = error as Error & { errors?: { text: string; location?: { file: string; line: number } }[] };
    const first = errors?.[0];
    return { id: data.id, error: first ? `${first.location ? `${first.location.file}:${first.location.line}: ` : ""}${first.text}` : message };
  }).then((said) => scope.postMessage(said)));
};
