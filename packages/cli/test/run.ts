// Helpers for driving the CLI in a throwaway copy of the fixture.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { ApplyItem, ApplyTarget, Contract, FigmaFile, FigmaSet, Op, RawLayer, ReadItem } from "@dsc/core";
import { onTestFailed } from "vitest";
import { counter, simulate, simulateTokens } from "../../core/test/sim";
import { main } from "../src/cli";
import { renderLooks } from "../src/react/render";
import type { Rendered } from "../src/react/render";
import type { FigmaLink, Render } from "../src/sync";

const seen = new Map<string, Rendered>();
/**
 * The real reader, in the real browser, asked once for each component as its sources stand:
 * most tests look at the same sources many times, and a browser takes a second to start.
 */
export const render: Render = async (options, jobs) => {
  const hash = createHash("sha1");
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.isDirectory()) walk(path.join(dir, entry.name));
      else hash.update(`${path.relative(options.root, path.join(dir, entry.name))}\n`).update(readFileSync(path.join(dir, entry.name)));
    }
  };
  walk(path.join(options.root, "src"));
  const sources = hash.update(JSON.stringify([options.styles, options.browser, options.wrapper, options.define, options.built, options.plugins, options.states, options.serve, options.modes, options.texts])).digest("hex");
  // A trial renders a stylesheet with another text than its file has, so that text is part of what was asked.
  const key = (job: (typeof jobs)[number]) => `${sources} ${JSON.stringify({ ...job, key: "", trial: options.sheets?.[job.key] })}`;
  const fresh = await renderLooks(options, jobs.filter((job) => !seen.has(key(job))));
  for (const job of jobs) if (fresh.has(job.key)) seen.set(key(job), fresh.get(job.key)!);
  return new Map(jobs.map((job) => [job.key, seen.get(key(job))!]));
};

export async function run(dir: string, args: string, link?: FigmaLink, how: { render?: Render } = {}): Promise<{ code: number; text: string }> {
  const lines: string[] = [];
  const connect = link ? async () => link : undefined;
  const code = await main(args.split(" ").filter(Boolean), { cwd: dir, out: (line) => lines.push(line), connect, render: how.render ?? render });
  // When a test fails, what dsc printed in it says more than the assertion does.
  try {
    onTestFailed(() => console.log(`dsc ${args} ended with code ${code}. It printed:\n${lines.join("\n")}\n`));
  } catch {
    // Not inside a test (a beforeAll): there is nothing to hang it on.
  }
  return { code, text: lines.join("\n") };
}

export const file = (dir: string, name: string) => readFileSync(path.join(dir, name), "utf8");
export const contract = (dir: string, name: string): Contract => JSON.parse(file(dir, `contracts/${name}.contract.json`));

/** Replaces one piece of text in a file, and fails loudly when the piece is not there. */
export function change(dir: string, name: string, from: string, to: string): void {
  const text = file(dir, name);
  if (!text.includes(from)) throw new Error(`${name} does not contain ${JSON.stringify(from)}`);
  writeFileSync(path.join(dir, name), text.replace(from, to));
}

export const KEY = "KEY123";
export const withFigma = (dir: string) => change(dir, "dsc.config.json", '"file": ""', `"file": "https://www.figma.com/design/${KEY}/Demo"`);

/** A stand-in for the plugin: component sets kept in memory, changed by the same operations. */
export function simFigma() {
  const sets = new Map<string, FigmaSet>();
  /** The file's variables, and the fonts it can use. */
  const file: FigmaFile = { variables: [], fonts: { Inter: ["Regular", "Medium", "Semi Bold", "Bold", "Italic", "Medium Italic", "Semi Bold Italic", "Bold Italic"] } };
  const id = counter("9");
  const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value));
  const applied: ApplyTarget[] = [];
  /** Like the plugin, an answer lists the styles of the families that were asked for and of those its layers use, and of no other. */
  const info = (asked: string[], items: { set?: FigmaSet }[]): FigmaFile => {
    const wanted = new Set(asked);
    const walk = (layer: RawLayer | undefined): void => {
      if (typeof layer?.values.fontFamily === "string") wanted.add(layer.values.fontFamily);
      layer?.children.forEach(walk);
    };
    for (const item of items) for (const variant of item.set?.variants ?? []) walk(variant.layer);
    return copy({ ...file, fonts: Object.fromEntries(Object.entries(file.fonts).filter(([family]) => wanted.has(family))) });
  };
  const link: FigmaLink = {
    fileName: "Demo",
    async read(targets, fonts, page) {
      const items = targets.map((t): ReadItem => {
        if (t.nodeId) return sets.has(t.nodeId) ? { key: t.key, set: copy(sets.get(t.nodeId)!) } : { key: t.key, gone: true };
        const named = [...sets.values()].filter((set) => set.name === t.name);
        return { key: t.key, candidates: named.map((set) => ({ nodeId: set.nodeId, page: "Components" })) };
      });
      // Asked for a page, it lists the sets that lie on it. Everything the stand-in has is on one page.
      return { items, file: info(fonts, items), ...(page === undefined ? {} : { sets: [...sets.values()].map(({ nodeId, name }) => ({ nodeId, name })) }) };
    },
    async apply(_page, targets, names) {
      applied.push(...targets);
      const items = targets.map((t): ApplyItem => {
        try {
          // Like the plugin, it keeps the names a set is written under with the set.
          const set = { ...simulate(t.nodeId ? (sets.get(t.nodeId) ?? null) : null, t.ops, id, file), ...(names ? { names } : {}) };
          sets.set(set.nodeId, set);
          return { key: t.key, set: copy(set) };
        } catch (error) {
          return { key: t.key, error: (error as Error).message };
        }
      });
      return { items, file: info([], items) };
    },
    async tokens(writes) {
      simulateTokens(file, writes);
      return { refused: [], file: info([], []) };
    },
    close() {},
  };
  /** What a designer does by hand in Figma. Their own copies are drawn as they left them: only what the plugin makes waits to be drawn. */
  const designer = (nodeId: string, ops: Op[]) => {
    const before = new Set(sets.get(nodeId)!.variants.map((variant) => variant.nodeId));
    const set = simulate(sets.get(nodeId)!, ops, id, file);
    for (const variant of set.variants) if (!before.has(variant.nodeId)) delete variant.pending;
    sets.set(nodeId, set);
  };
  return { link, sets, file, applied, designer };
}
