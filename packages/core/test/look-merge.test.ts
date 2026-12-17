import { describe, expect, it } from "vitest";
import { mergeLook } from "../src/look-merge";
import { UNWRITTEN } from "../src/index";
import type { Decision } from "../src/index";

const A = "look/-/default/root/gap";
type Told = string | undefined | { cant: string } | { unread: string };

/** One value on every side: the contract's, then for code and Figma what they have now and what they last agreed with the contract. */
function decide(contract: string | undefined, code: [Told, string?], figma: [Told, string?], prefer?: "contract" | "code" | "figma"): Decision {
  const side = ([now, was]: [Told, string?]) => ({
    reading:
      typeof now === "object" && "unread" in now
        ? now.unread
        : { facts: new Map(typeof now === "string" ? [[A, now]] : []), cant: new Map(typeof now === "object" ? [[A, now.cant]] : []) },
    base: new Map(was === undefined ? [] : [[A, was]]),
  });
  const [d] = mergeLook([A], new Map(contract === undefined ? [] : [[A, contract]]), { code: side(code), figma: side(figma) }, prefer);
  return d!;
}
const short = (d: Decision) => [d.result, d.action, d.winner, d.from.join("+"), d.to.join("+")];
const UNREAD: [Told] = [{ unread: "Figma was not read" }];

describe("mergeLook: the contract in the middle, each side compared with what it last agreed", () => {
  it("has nothing to do when every side says the same", () => {
    expect(short(decide("8px", ["8px", "8px"], ["8px", "8px"]))).toEqual(["match", "none", undefined, "", ""]);
    expect(short(decide("8px", ["8px"], ["8px"]))).toEqual(["match", "none", undefined, "", ""]);
  });

  it("fills a value the contract does not have from the sides", () => {
    expect(short(decide(undefined, ["8px"], UNREAD))).toEqual(["differs", "write", "8px", "code", "contract"]);
    expect(short(decide(undefined, ["8px"], ["8px"]))).toEqual(["differs", "write", "8px", "code+figma", "contract"]);
    // A value taken out of the contract by hand is no statement: the sides still have it.
    expect(short(decide(undefined, ["8px", "8px"], ["8px", "8px"]))).toEqual(["differs", "write", "8px", "code+figma", "contract"]);
  });

  it("writes the contract's value to a side where nothing was written yet (0303)", () => {
    const blank: [Told] = [{ cant: UNWRITTEN }];
    expect(short(decide("#8b93aa", ["#8b93aa", "#8b93aa"], blank))).toEqual(["cant", "write", "#8b93aa", "contract", "figma"]);
    expect(short(decide("#8b93aa", ["#000000", "#8b93aa"], blank))).toEqual(["differs", "write", "#000000", "code", "contract+figma"]);
    // Any other reason a side gives no value stays that side's: nothing is written there.
    expect(short(decide("#8b93aa", ["#8b93aa", "#8b93aa"], [{ cant: "its shapes that take the text color do not all show one color" }]))).toEqual(["cant", "none", undefined, "", ""]);
  });

  it("takes a side's change into the contract and on to the other side", () => {
    expect(short(decide("8px", ["12px", "8px"], ["8px", "8px"]))).toEqual(["differs", "write", "12px", "code", "contract+figma"]);
    expect(short(decide("8px", ["8px", "8px"], ["12px", "8px"]))).toEqual(["differs", "write", "12px", "figma", "contract+code"]);
    expect(short(decide("8px", ["12px", "8px"], ["12px", "8px"]))).toEqual(["differs", "write", "12px", "code+figma", "contract"]);
  });

  it("takes the contract's change to the sides that still have the old value", () => {
    expect(short(decide("12px", ["8px", "8px"], ["8px", "8px"]))).toEqual(["differs", "write", "12px", "contract", "code+figma"]);
    // Code never followed the last change; Figma did. A second change in the contract is still only the contract's.
    expect(short(decide("20px", ["8px", "8px"], ["12px", "12px"]))).toEqual(["differs", "write", "20px", "contract", "code+figma"]);
  });

  it("lets a side change again, and change back, while the other side is behind", () => {
    expect(short(decide("12px", ["8px", "8px"], ["16px", "12px"]))).toEqual(["differs", "write", "16px", "figma", "contract+code"]);
    // Back to what code has had all along: the contract follows and code has nothing left to do.
    expect(short(decide("16px", ["8px", "8px"], ["8px", "16px"]))).toEqual(["differs", "write", "8px", "figma", "contract"]);
  });

  it("calls it a conflict when the contract and a side both changed, or the sides changed in different ways", () => {
    const both = decide("12px", ["10px", "8px"], ["8px", "8px"]);
    expect(short(both)).toEqual(["differs", "conflict", undefined, "contract+code", ""]);
    expect(both.base).toBe("8px");
    expect(short(decide("8px", ["12px", "8px"], ["16px", "8px"]))).toEqual(["differs", "conflict", undefined, "code+figma", ""]);
    expect(short(decide(undefined, ["8px"], ["4px"]))).toEqual(["differs", "conflict", undefined, "code+figma", ""]);
    expect(short(decide("8px", ["12px", "8px"], ["6px", "4px"]))).toEqual(["differs", "conflict", undefined, "contract+figma", ""]);
    // Never agreed before, and both say something: nobody can tell whose word is newer.
    expect(short(decide("8px", ["12px"], UNREAD))).toEqual(["differs", "conflict", undefined, "contract+code", ""]);
  });

  it("settles a conflict for the side that is preferred, where that side has a value, and leaves everything else as it would be", () => {
    // Code and Figma changed in different ways. Each side in turn: its value goes to every side that has another.
    const torn = (prefer: "contract" | "code" | "figma") => decide("8px", ["12px", "8px"], ["16px", "8px"], prefer);
    expect([short(torn("code")), torn("code").settled]).toEqual([["differs", "write", "12px", "code", "contract+figma"], ["code", "figma"]]);
    expect(short(torn("figma"))).toEqual(["differs", "write", "16px", "figma", "contract+code"]);
    expect(short(torn("contract"))).toEqual(["differs", "write", "8px", "contract", "code+figma"]);
    // The contract and a side both changed.
    expect(short(decide("10px", ["12px", "8px"], ["10px", "10px"], "code"))).toEqual(["differs", "write", "12px", "code", "contract+figma"]);
    // A side that has no value there settles nothing: the contract where it never said the fact, Figma where it cannot read it.
    expect(short(decide(undefined, ["12px"], ["16px"], "contract"))[1]).toBe("conflict");
    expect(short(decide("10px", ["12px", "8px"], [{ cant: "it has no auto layout" }], "figma"))[1]).toBe("conflict");
    // What one side alone changed goes its own way, whichever side is preferred, and is not called settled.
    const alone = decide("8px", ["12px", "8px"], ["8px", "8px"], "figma");
    expect([short(alone), alone.settled]).toEqual([["differs", "write", "12px", "code", "contract+figma"], undefined]);
  });

  it("says why a side could not be compared, and still settles the rest", () => {
    const d = decide("8px", [{ cant: "its corners differ" }, "8px"], ["12px", "8px"]);
    expect(short(d)).toEqual(["differs", "write", "12px", "figma", "contract"]);
    expect(d.sides).toEqual(["contract", "figma"]);
    expect(d.cant).toEqual({ code: "its corners differ" });
    expect(d.values).toEqual({ contract: "8px", figma: "12px" });
    expect(short(decide("8px", [{ cant: "its corners differ" }], ["8px", "8px"]))).toEqual(["cant", "none", undefined, "", ""]);
    const alone = decide("8px", [{ unread: "no browser was found" }], UNREAD);
    expect(alone.result).toBe("cant");
    expect(alone.cant).toEqual({ code: "no browser was found", figma: "Figma was not read" });
    expect(decide(undefined, [undefined], [undefined]).cant).toEqual({ code: "it gave no value", figma: "it gave no value" });
  });
});
