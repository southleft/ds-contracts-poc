import { describe, expect, it } from "vitest";
import { nextTokens, tokenDecisions } from "@dsc/core";
import type { FigmaVariable, RawToken, TokenInput } from "@dsc/core";

const tint = (hex: string): RawToken => ({ type: "color", marker: "", resolved: `rgb(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(", ")})` });
const paint = (hex: string) => ({ r: parseInt(hex.slice(1, 3), 16) / 255, g: parseInt(hex.slice(3, 5), 16) / 255, b: parseInt(hex.slice(5, 7), 16) / 255, a: 1 });
const variable = (name: string, values: (string | number)[], more: Partial<FigmaVariable> = {}): FigmaVariable => ({
  id: `V:${name}`, name, type: typeof values[0] === "number" ? "FLOAT" : "COLOR", collection: "Tokens",
  modes: values.map((value, n) => ({ name: ["Light", "Dark"][n]!, value: typeof value === "string" ? paint(value) : value })), ...more,
});
const input = (over: Partial<TokenInput>): TokenInput => ({ used: new Map([["accent", new Set(["color"])]]), code: { default: { accent: tint("#112233") } }, file: { variables: [variable("accent", ["#112233"])], fonts: {} }, base: {}, sets: [], made: new Set(), collection: "Tokens", ...over });
const said = (over: Partial<TokenInput>) => tokenDecisions(input(over)).decisions.map((d) => [d.token, d.mode, d.result]);

describe("what is done about a token's value (0161)", () => {
  const red = { variables: [variable("accent", ["#ff0000"])], fonts: {} };
  it("gives the side that changed to the other, and nothing where both did or nothing was agreed", () => {
    expect(said({})).toEqual([["accent", "default", "match"]]);
    expect(said({ file: red, base: { accent: { default: "#112233" } } })).toEqual([["accent", "default", "code"]]);
    expect(said({ file: red, base: { accent: { default: "#ff0000" } } })).toEqual([["accent", "default", "figma"]]);
    expect(said({ file: red, base: { accent: { default: "#00ff00" } } })).toEqual([["accent", "default", "conflict"]]);
    expect(said({ file: red })).toEqual([["accent", "default", "conflict"]]);
    // --prefer names the side of a conflict, and not of a change one side alone made.
    expect(said({ file: red, prefer: "code" })).toEqual([["accent", "default", "figma"]]);
    expect(said({ file: red, prefer: "figma" })).toEqual([["accent", "default", "code"]]);
    expect(said({ file: red, prefer: "code", base: { accent: { default: "#112233" } } })).toEqual([["accent", "default", "code"]]);
  });

  it("holds each mode by itself, and adds one to the tool's own collection alone, with every token of it", () => {
    const code = { default: { accent: tint("#112233"), other: tint("#445566") }, Dark: { accent: tint("#ddeeff"), other: tint("#aabbcc") } };
    expect(said({ code, file: { variables: [variable("accent", ["#112233", "#000000"])], fonts: {} }, base: { accent: { default: "#112233", Dark: "#000000" } } })).toEqual([["accent", "default", "match"], ["accent", "Dark", "figma"]]);
    const bare = [variable("accent", ["#112233"]), variable("other", ["#445566"])];
    expect(said({ code, file: { variables: bare, fonts: {} } })).toEqual([["accent", "default", "match"], ["accent", "Dark", "figma"], ["other", "default", "match"], ["other", "Dark", "figma"]]);
    const theirs = tokenDecisions(input({ code, file: { variables: bare, fonts: {} }, collection: "Mine" }));
    expect([theirs.decisions.length, theirs.left]).toEqual([1, ['1 token is not compared there: the collection "Tokens" has no mode named "Dark" (accent)']]);
  });

  it("compares what a variable takes its value from too, and names it on the one that takes it", () => {
    const [from, accent] = [variable("blue", ["#ff0000"]), variable("accent", ["#ff0000"])];
    accent.modes![0]!.alias = "V:blue";
    const { decisions } = tokenDecisions(input({ code: { default: { accent: tint("#112233"), blue: tint("#112233") } }, file: { variables: [from, accent], fonts: {} }, base: { accent: { default: "#112233" }, blue: { default: "#112233" } } }));
    expect(decisions.map((d) => [d.token, d.result, d.alias])).toEqual([["accent", "code", "blue"], ["blue", "code", undefined]]);
  });

  it("reads an opacity, which counts to 100 in Figma, as code has it, and takes no variable of another kind", () => {
    const code = { default: { muted: { type: "number", marker: "", resolved: "0.7" } as RawToken } };
    const used = new Map([["muted", new Set(["opacity"])]]);
    expect(said({ used, code, file: { variables: [variable("muted", [70])], fonts: {} } })).toEqual([["muted", "default", "match"]]);
    expect(tokenDecisions(input({ used, code, file: { variables: [variable("muted", [40])], fonts: {} }, base: { muted: { default: "0.4" } } })).decisions[0]!.raw).toBe(70);
    expect(said({ used, code, file: { variables: [variable("muted", ["#112233"])], fonts: {} } })).toEqual([]);
  });

  it("takes, of two variables of one name, the one a layer is bound to, else the one in the setup's collection", () => {
    const two = [variable("accent", ["#ff0000"], { id: "V:other", collection: "Other system" }), variable("accent", ["#112233"])];
    const taken = (over: Partial<TokenInput>) => tokenDecisions(input({ file: { variables: two, fonts: {} }, ...over })).decisions[0]!.variable.id;
    const sets = [{ variants: [{ layer: { bound: { color: "V:other" }, children: [] } }] }] as unknown as TokenInput["sets"];
    expect([taken({}), taken({ collection: undefined }), taken({ sets })]).toEqual(["V:accent", "V:other", "V:other"]);
  });

  it("records what matches, and leaves the last agreed value where the sides differ", () => {
    const base = { accent: { default: "#000000" }, old: { default: "1px" } };
    expect(nextTokens(base, tokenDecisions(input({ base })).decisions)).toEqual({ accent: { default: "#112233" }, old: { default: "1px" } });
    expect(nextTokens(base, tokenDecisions(input({ base, file: red })).decisions)).toEqual(base);
  });
});
