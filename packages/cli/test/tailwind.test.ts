// The same four components, styled with Tailwind's utility classes and the same tokens, read against the CSS Modules fixture (0038).
// The reader looks only at what the browser computed, so both should give the same facts.
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { DEFAULT_NAMES, contractFacts, partsOf, rulesOf, spaceOf, unfold } from "@dsc/core";
import type { Contract } from "@dsc/core";
import { contract, run } from "./run";
import { cleanup, fixture, scratch, scratchTailwind, tailwind } from "./scratch";

afterAll(cleanup);

/**
 * Everything `dsc generate` found for one component, as facts: its props and states, its parts, and every value of its look in every
 * combination and state. Left out: where a part is found in code (a class of a CSS Module there, a place among its siblings here), and
 * the path of a picture, which is compared by the hash of its bytes.
 */
function facts(found: Contract): Map<string, string> {
  const all = new Map<string, string>();
  for (const [address, value] of contractFacts(found, DEFAULT_NAMES.naming)) if (!address.includes("/code/")) all.set(address, JSON.stringify(value));
  for (const { name, parent, kind, part } of partsOf(found.anatomy)) all.set(`part/${name}`, JSON.stringify([parent, kind, part.text, part.visible, part.svg]));
  for (const [address, value] of unfold(rulesOf(found), spaceOf(found))) all.set(address, value.replace(/url\([^()#"]*#/g, "url(#"));
  return all;
}

describe("the same components styled with Tailwind", () => {
  it("has the tokens and the picture of the CSS Modules fixture", () => {
    for (const file of ["src/tokens.css", "src/Alert/pattern.png"]) expect(readFileSync(path.join(tailwind, file)).equals(readFileSync(path.join(fixture, file)))).toBe(true);
  });

  it("gives the same facts as the CSS Modules fixture, component by component", async () => {
    const [modules, utilities] = [scratch(), scratchTailwind()];
    const [first, second] = [await run(modules, "generate"), await run(utilities, "generate")];
    expect([first.code, second.code]).toEqual([0, 0]);
    for (const name of ["alert", "badge", "button", "toast"]) {
      const [a, b] = [facts(contract(modules, name)), facts(contract(utilities, name))];
      const all = [...new Set([...a.keys(), ...b.keys()])];
      const differs = all.filter((address) => a.get(address) !== b.get(address));
      // For a person who wants to see the counts (docs/demo-stage-3.md): DSC_SHOW=1 prints them, what differs first.
      if (process.env.DSC_SHOW) {
        const alone = differs.filter((address) => !a.has(address) || !b.has(address)).length;
        const first = differs.slice(0, 10).map((address) => `\n  ${address}: CSS Modules ${a.get(address)}, Tailwind ${b.get(address)}`).join("");
        process.stdout.write(`${contract(modules, name).name}: ${all.length} facts. ${differs.length - alone} differ, ${alone} on one side only, ${all.length - differs.length} match.${first}\n`);
      }
      expect(differs.map((address) => `${address}: CSS Modules ${a.get(address)}, Tailwind ${b.get(address)}`)).toEqual([]);
    }
    // What the reader could not compare, and what it does not carry, is the same list for both, line for line.
    const rest = (text: string) => text.slice(text.indexOf("Can't compare"));
    expect(rest(second.text)).toBe(rest(first.text));
  });
});
