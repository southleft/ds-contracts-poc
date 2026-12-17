import { describe, expect, it } from "vitest";
import { merge } from "../src/index";
import type { Value } from "../src/index";
import { reading } from "./sample";

const base = (facts: Record<string, Value>) => new Map(Object.entries(facts));
const A = "props/size/default";

describe("merge", () => {
  it("lets the one side that changed win, and writes it to the other two", () => {
    const [d] = merge(base({ [A]: "md" }), {
      contract: reading({ [A]: "md" }),
      code: reading({ [A]: "lg" }),
      figma: reading({ [A]: "md" }),
    });
    expect(d).toMatchObject({ result: "differs", action: "write", winner: "lg", from: ["code"], to: ["contract", "figma"] });
  });

  it("writes only to the side that is behind when two sides made the same change", () => {
    const [d] = merge(base({ [A]: "md" }), {
      contract: reading({ [A]: "lg" }),
      code: reading({ [A]: "lg" }),
      figma: reading({ [A]: "md" }),
    });
    expect(d).toMatchObject({ action: "write", winner: "lg", to: ["figma"] });
  });

  it("calls it a conflict when two sides changed differently, and writes nothing", () => {
    const [d] = merge(base({ [A]: "md" }), {
      contract: reading({ [A]: "md" }),
      code: reading({ [A]: "lg" }),
      figma: reading({ [A]: "sm" }),
    });
    expect(d).toMatchObject({ result: "differs", action: "conflict", to: [] });
  });

  it("does nothing when all three agree", () => {
    const [d] = merge(base({}), { contract: reading({ [A]: "md" }), code: reading({ [A]: "md" }), figma: reading({ [A]: "md" }) });
    expect(d).toMatchObject({ result: "match", action: "none" });
  });

  it("writes everything to Figma on a first sync with nothing agreed yet", () => {
    const [d] = merge(base({}), { contract: reading({ [A]: "md" }), code: reading({ [A]: "md" }), figma: reading({}) });
    expect(d).toMatchObject({ action: "write", winner: "md", to: ["figma"] });
  });

  it("holds a removal until deleting is allowed", () => {
    const O = "props/size/options/lg";
    const sides = { contract: reading({ [O]: true }), code: reading({}), figma: reading({ [O]: true }) };
    expect(merge(base({ [O]: true }), sides)[0]).toMatchObject({ action: "held", to: ["contract", "figma"] });
    const allowed = merge(base({ [O]: true }), sides, { allowDelete: true })[0]!;
    expect(allowed).toMatchObject({ action: "write", to: ["contract", "figma"] });
    expect(allowed.winner).toBeUndefined();
  });

  it("leaves out a side that cannot read the fact", () => {
    const cant = { [A]: "no default found" };
    const quiet = merge(base({ [A]: "md" }), { contract: reading({ [A]: "md" }), code: reading({}, cant), figma: reading({ [A]: "md" }) });
    expect(quiet[0]).toMatchObject({ result: "cant", action: "none", cant: { code: "no default found" } });
    const moved = merge(base({ [A]: "md" }), { contract: reading({ [A]: "lg" }), code: reading({}, cant), figma: reading({ [A]: "md" }) });
    expect(moved[0]).toMatchObject({ action: "write", winner: "lg", to: ["figma"] });
  });

  it("treats a side that was not read at all as unable to compare", () => {
    const [d] = merge(base({ [A]: "md" }), { contract: reading({ [A]: "md" }), code: reading({ [A]: "lg" }), figma: null }, { unread: { figma: "Figma is not connected" } });
    expect(d).toMatchObject({ result: "differs", action: "write", to: ["contract"], cant: { figma: "Figma is not connected" } });
  });

  it("compares a Figma label between the contract and Figma only", () => {
    const L = "props/size/figma/label";
    const [d] = merge(base({ [L]: "Size" }), { contract: reading({ [L]: "Size" }), code: reading({}), figma: reading({ [L]: "Scale" }) });
    expect(d).toMatchObject({ sides: ["contract", "figma"], action: "write", winner: "Scale", to: ["contract"] });
  });

  it("holds back every change to a prop that has a conflict", () => {
    const O = "props/size/options/xl";
    const decisions = merge(base({ [A]: "md" }), {
      contract: reading({ [A]: "md" }),
      code: reading({ [A]: "lg", [O]: true }),
      figma: reading({ [A]: "sm" }),
    });
    expect(decisions.map((d) => [d.address, d.action])).toEqual([
      [A, "conflict"],
      [O, "conflict"],
    ]);
  });

  it("calls it a conflict when one side removed a prop and another side changed it", () => {
    const T = "props/size/type";
    const O = "props/size/options/xl";
    const sides = { contract: reading({}), code: reading({ [T]: "enum" }), figma: reading({ [T]: "enum", [O]: true }) };
    for (const allowDelete of [true, false]) {
      const decisions = merge(base({ [T]: "enum" }), sides, { allowDelete });
      expect(decisions.map((d) => [d.address, d.action, d.to])).toEqual([
        [T, "conflict", []],
        [O, "conflict", []],
      ]);
    }
  });

  it("settles a conflict for the side that is preferred, and nothing else", () => {
    const sides = { contract: reading({ [A]: "md", "props/size/type": "enum" }), code: reading({ [A]: "lg", "props/size/type": "enum" }), figma: reading({ [A]: "sm", "props/size/type": "enum" }) };
    const was = base({ [A]: "md", "props/size/type": "enum" });
    const of = (prefer: "contract" | "code" | "figma") => merge(was, sides, { prefer }).find((d) => d.address === A)!;
    // The preferred side's value goes to every side that has another. `settled` keeps who was in conflict.
    expect(of("figma")).toMatchObject({ action: "write", winner: "sm", from: ["figma"], to: ["contract", "code"], settled: ["code", "figma"] });
    expect(of("code")).toMatchObject({ action: "write", winner: "lg", from: ["code"], to: ["contract", "figma"], settled: ["code", "figma"] });
    // The contract did not change. Preferring it puts both others back.
    expect(of("contract")).toMatchObject({ action: "write", winner: "md", from: ["contract"], to: ["code", "figma"], settled: ["code", "figma"] });
    // A side that could not say the fact settles nothing, and a fact only one side changed goes its own way whichever side is preferred.
    const unread = merge(was, { ...sides, figma: { facts: new Map<string, Value>([["props/size/type", "enum"]]), cant: new Map([[A, "not read"]]) } }, { prefer: "figma" }).find((d) => d.address === A)!;
    expect(unread).toMatchObject({ action: "write", winner: "lg", from: ["code"] });
    const blind = merge(was, { contract: reading({ [A]: "xl" }), code: reading({ [A]: "lg" }), figma: null }, { prefer: "figma" }).find((d) => d.address === A)!;
    expect([blind.action, blind.settled]).toEqual(["conflict", undefined]);
    const alone = merge(was, { ...sides, figma: reading({ [A]: "md", "props/size/type": "enum" }) }, { prefer: "figma" }).find((d) => d.address === A)!;
    expect([alone.action, alone.winner, alone.settled]).toEqual(["write", "lg", undefined]);
  });
  it("takes a prop that one side removed and another changed the preferred side's way, as a whole", () => {
    const [type, def] = ["props/size/type", A];
    const was = base({ [type]: "enum", [def]: "md" });
    const sides = { contract: reading({ [type]: "enum", [def]: "md" }), code: reading({}), figma: reading({ [type]: "enum", [def]: "lg" }) };
    const short = (prefer: "code" | "figma", allowDelete = false) => merge(was, sides, { prefer, allowDelete }).map((d) => [d.address, d.action, d.winner, d.to.join("+")]);
    expect(merge(was, sides).map((d) => d.action)).toEqual(["conflict", "conflict"]);
    // Figma's way: the prop stays, with Figma's default, and comes back to code.
    expect(short("figma")).toEqual([[type, "write", "enum", "code"], [def, "write", "lg", "contract+code"]]);
    // Code's way: the prop goes. A removal still waits for leave to delete.
    expect(short("code")).toEqual([[type, "held", undefined, "contract+figma"], [def, "held", undefined, "contract+figma"]]);
    expect(short("code", true).map((row) => row[1])).toEqual(["write", "write"]);
    // The default was a conflict of its own, settled before the prop was taken as a whole. It still says which sides were in conflict.
    expect(merge(was, sides, { prefer: "figma" }).find((d) => d.address === def)!.settled).toEqual(["code", "figma"]);
  });

  it("says nothing is settled for a conflict that is blocked again, and keeps which sides were in it", () => {
    // The default is a conflict Figma can settle. Where code finds the prop is a conflict between the contract and code, which Figma cannot say.
    const where = "props/size/code/prop";
    const was = base({ "props/size/type": "enum", [A]: "md", [where]: "size" });
    const sides = { contract: reading({ "props/size/type": "enum", [A]: "md", [where]: "scale" }), code: reading({ "props/size/type": "enum", [A]: "lg", [where]: "dimension" }), figma: reading({ "props/size/type": "enum", [A]: "sm" }) };
    const decisions = merge(was, sides, { prefer: "figma" });
    // The prop moves as one, so nothing is written for the default either. It is a conflict between code and Figma again, with nothing settled.
    expect(decisions.filter((d) => d.result === "differs").map((d) => [d.address, d.action, d.settled, d.from, d.to, d.winner])).toEqual([
      [A, "conflict", undefined, ["code", "figma"], [], undefined],
      [where, "conflict", undefined, ["contract", "code"], [], undefined],
    ]);
  });

  it("takes a prop that code or Figma removed the preferred side's way either way: where a side finds the prop follows the prop", () => {
    // Where code finds the prop is a fact of the contract and code alone, and its label one of the contract and Figma alone.
    const [type, where, label] = ["props/size/type", "props/size/code/prop", "props/size/figma/label"];
    const all = { [type]: "enum", [A]: "md", [where]: "size", [label]: "Size" };
    const short = (sides: Parameters<typeof merge>[1], prefer: "contract" | "code" | "figma", allowDelete = false) =>
      merge(base(all), sides, { prefer, allowDelete }).filter((d) => d.result === "differs").map((d) => [d.address, d.action, d.winner, d.to.join("+")]);
    // Code removed the prop, and Figma changed its default.
    const gone = { contract: reading(all), code: reading({}), figma: reading({ [type]: "enum", [A]: "lg", [label]: "Size" }) };
    // Figma's way: the prop stays with Figma's default, and code gets back where it finds it.
    expect(short(gone, "figma")).toEqual([[type, "write", "enum", "code"], [A, "write", "lg", "contract+code"], [where, "write", "size", "code"]]);
    // Code's way: the prop goes, once deleting is allowed.
    expect(short(gone, "code")).toEqual([[type, "held", undefined, "contract+figma"], [A, "held", undefined, "contract+figma"], [where, "held", undefined, "contract"]]);
    expect(short(gone, "contract").map((row) => row[1])).toEqual(["write", "write", "write"]);
    // Figma removed the prop, and code changed its default and renamed its own prop.
    const cut = { contract: reading(all), code: reading({ [type]: "enum", [A]: "lg", [where]: "scale" }), figma: reading({}) };
    // Code's way: the prop stays, with code's default and code's name for it, and Figma gets its label back.
    expect(short(cut, "code")).toEqual([[type, "write", "enum", "figma"], [A, "write", "lg", "contract+figma"], [where, "write", "scale", "contract"], [label, "write", "Size", "figma"]]);
    // Figma's way: the prop goes, and with it where code found it, whatever code called it.
    expect(short(cut, "figma", true)).toEqual([[type, "write", undefined, "contract+code"], [A, "write", undefined, "contract+code"], [where, "write", undefined, "contract+code"], [label, "write", undefined, "contract"]]);
    // A fact the preferred side has a part in and could not read is not one it can say: the prop stays a conflict.
    const unread = { contract: reading({ ...all, [A]: "lg" }), code: reading({}), figma: { facts: new Map<string, Value>([[type, "enum"], [label, "Size"]]), cant: new Map([[A, "not read"]]) } };
    expect(merge(base(all), unread, { prefer: "figma" }).filter((d) => d.result !== "match").map((d) => d.action)).toEqual(["conflict", "conflict", "conflict"]);
  });

  it("forgets a fact that no side has any more", () => {
    const [d] = merge(base({ [A]: "md" }), { contract: reading({}), code: reading({}), figma: reading({}) });
    expect(d).toMatchObject({ result: "match", action: "none", values: {} });
  });
});

describe("merge, when sync itself put a value in the contract for another side", () => {
  const O = "props/size/options/xl";
  const relayed = { [O]: { value: true, from: ["figma" as const] } };

  it("does not call that value the contract's own change", () => {
    const [d] = merge(base({}), { contract: reading({ [O]: true }), code: reading({}), figma: reading({ [O]: true }) }, { relayed });
    expect(d).toMatchObject({ action: "write", winner: true, from: ["figma"], to: ["code"] });
  });

  it("takes it out of the contract when the side it came from took it back, with no leave to delete", () => {
    const [d] = merge(base({}), { contract: reading({ [O]: true }), code: reading({}), figma: reading({}) }, { relayed });
    expect(d).toMatchObject({ result: "differs", action: "write", from: ["figma"], to: ["contract"] });
    expect(d!.winner).toBeUndefined();
  });

  it("puts back what the contract dropped for a side that then brought it back", () => {
    const gone = { [O]: { value: null, from: ["figma" as const] } };
    const [d] = merge(base({ [O]: true }), { contract: reading({}), code: reading({ [O]: true }), figma: reading({ [O]: true }) }, { relayed: gone });
    expect(d).toMatchObject({ action: "write", winner: true, from: ["figma"], to: ["contract"] });
  });

  it("keeps asking the side that is behind while the side it came from is not read", () => {
    const [d] = merge(base({}), { contract: reading({ [O]: true }), code: reading({}), figma: null }, { relayed });
    expect(d).toMatchObject({ action: "write", winner: true, from: ["contract"], to: ["code"] });
  });

  it("counts a hand edit of the contract as the contract's own change again", () => {
    const sides = { contract: reading({ [A]: "sm" }), code: reading({ [A]: "md" }), figma: reading({ [A]: "lg" }) };
    const [d] = merge(base({ [A]: "md" }), sides, { relayed: { [A]: { value: "lg", from: ["figma"] } } });
    expect(d).toMatchObject({ action: "conflict", from: ["contract", "figma"] });
  });

  it("does not call it a conflict when a prop that is taken back still has its names in the contract", () => {
    const T = "props/busy/type";
    const N = "props/busy/code/prop";
    const decisions = merge(base({}), { contract: reading({ [T]: "boolean", [N]: "busy" }), code: reading({}), figma: reading({}) }, { relayed: { [T]: { value: "boolean", from: ["figma"] } } });
    expect(decisions.map((d) => [d.address, d.action])).toEqual([[T, "write"], [N, "write"]]);
    expect(decisions[0]).toMatchObject({ from: ["figma"], to: ["contract"] });
  });
});
