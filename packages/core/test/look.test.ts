import { describe, expect, it } from "vitest";
import { STEP, awayCounts, awayOf, backgroundText, backgroundsOf, canon, cellKey, cells, color, colorOf, cornerAngle, cssColor, isToken, lookAddr, lookParts, parts, partsOf, px, pxOf, restCell, tokenId, variantKey } from "../src/index";
import type { Anatomy, Space } from "../src/index";

describe("lengths", () => {
  it("writes whole and fractional pixels one way", () => {
    expect(px(8)).toBe("8px");
    expect(px(13.329999923706055)).toBe("13.33px");
    expect(px(0.5)).toBe("0.5px");
    expect(px(-0)).toBe("0px");
  });
  it("reads a pixel value back, and nothing else", () => {
    expect(pxOf("13.33px")).toBe(13.33);
    expect(pxOf("0px")).toBe(0);
    expect(pxOf("1em")).toBeUndefined();
    expect(pxOf("normal")).toBeUndefined();
  });
});

describe("colors", () => {
  it("writes an opaque color as six hex digits", () => {
    expect(color({ r: 37, g: 99, b: 235, a: 1 })).toBe("#2563eb");
  });
  it("writes alpha as a whole percent, and no alpha as transparent", () => {
    expect(color({ r: 15, g: 23, b: 42, a: 0.16 })).toBe("#0f172a/16%");
    expect(color({ r: 15, g: 23, b: 42, a: 0 })).toBe("transparent");
    expect(color({ r: 0, g: 0, b: 0, a: 0.999 })).toBe("#000000");
  });
  it("reads its own forms back", () => {
    expect(colorOf("#2563eb")).toEqual({ r: 37, g: 99, b: 235, a: 1 });
    expect(colorOf("#0f172a/16%")).toEqual({ r: 15, g: 23, b: 42, a: 0.16 });
    expect(colorOf("transparent")).toEqual({ r: 0, g: 0, b: 0, a: 0 });
    expect(colorOf("red")).toBeUndefined();
    expect(colorOf("{color-text}")).toBeUndefined();
  });
  it("reads the two forms a browser prints", () => {
    expect(cssColor("rgb(37, 99, 235)")).toEqual({ r: 37, g: 99, b: 235, a: 1 });
    expect(cssColor("rgba(15, 23, 42, 0.16)")).toEqual({ r: 15, g: 23, b: 42, a: 0.16 });
    expect(cssColor("rgba(0, 0, 0, 0)")).toEqual({ r: 0, g: 0, b: 0, a: 0 });
    expect(cssColor("lch(50 20 260)")).toBeUndefined();
  });
  it("reads a color told by lightness, strength and hue (oklch), as Tailwind's own colors are, as the red, green and blue it comes to", () => {
    // Tailwind's neutral 900, 400, 200 and 50 and its red 600, against the hex it publishes for each.
    const hex = (text: string) => ((c) => c && [c.r, c.g, c.b].map((n) => n.toString(16).padStart(2, "0")).join(""))(cssColor(text));
    expect(["oklch(0.205 0 0)", "oklch(0.708 0 0)", "oklch(0.922 0 0)", "oklch(0.985 0 0)", "oklch(0.577 0.245 27.325)"].map(hex)).toEqual(["171717", "a1a1a1", "e5e5e5", "fafafa", "e7000b"]);
    expect([cssColor("oklch(1 0 none)"), cssColor("oklch(0.205 0 0 / 0.5)")]).toEqual([{ r: 255, g: 255, b: 255, a: 1 }, { r: 23, g: 23, b: 23, a: 0.5 }]);
  });
  it("reads the two forms a browser prints for a mixed color, as the red, green and blue they come to", () => {
    // What Chrome gives for color-mix(in srgb, ...) and for color-mix(in oklab, ...), which a design system's own stylesheet uses.
    expect(cssColor("color(srgb 0.623529 0.636078 0.665882)")).toEqual({ r: 159, g: 162, b: 170, a: 1 });
    expect(cssColor("color(srgb 0.5 0.25 1 / 0.4)")).toEqual({ r: 128, g: 64, b: 255, a: 0.4 });
    // A color worked out in linear light, as a relative color for words on a background is (0314).
    expect([cssColor("color(srgb-linear 1 1 1)"), cssColor("color(srgb-linear 0.215861 0 0 / 0.5)")]).toEqual([{ r: 255, g: 255, b: 255, a: 1 }, { r: 128, g: 0, b: 0, a: 0.5 }]);
    expect(cssColor("oklab(0.711959 -0.00211899 -0.0270088 / 0.341176)")).toEqual({ r: 154, g: 162, b: 180, a: 0.341176 });
    expect(cssColor("oklab(1 0 0)")).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    // Another color space is still not read.
    expect(cssColor("color(display-p3 1 0 0)")).toBeUndefined();
  });
  it("gives one form for the same color read on either side", () => {
    // Figma keeps opacity as a fraction, a browser prints what was typed: both end as 16%.
    expect(color(cssColor("rgba(15, 23, 42, 0.16)")!)).toBe(color({ r: 15, g: 23, b: 42, a: 0.1599999964237213 }));
  });
});

describe("tokens", () => {
  it("knows a token reference from a raw value", () => {
    expect(isToken("{space-2}")).toBe(true);
    expect(isToken("8px")).toBe(false);
    expect(isToken("{}")).toBe(false);
    expect(tokenId("{space-2}")).toBe("space-2");
  });
});

describe("variant keys", () => {
  it("names a combination the same way whatever order it is given in", () => {
    expect(variantKey({ variant: "primary", size: "sm" })).toBe("size=sm,variant=primary");
    expect(variantKey({})).toBe("-");
  });
});

describe("parts", () => {
  const anatomy: Anatomy = {
    root: {
      styles: { gap: "8px" },
      parts: {
        content: { parts: { title: { text: { prop: "title" } } } },
        close: { visible: { prop: "dismissible" }, parts: { "close-text": { text: "×" } } },
      },
    },
  };
  it("lists parts from the root down, each with its parent and kind", () => {
    expect(partsOf(anatomy).map((p) => [p.name, p.parent, p.kind])).toEqual([
      ["root", undefined, "box"],
      ["content", "root", "box"],
      ["title", "content", "text"],
      ["close", "root", "box"],
      ["close-text", "close", "text"],
    ]);
  });
  it("lists nothing when the contract has no anatomy", () => {
    expect(partsOf(undefined)).toEqual([]);
  });
});

describe("the space of a component", () => {
  const space: Space = {
    props: [
      { name: "variant", options: ["primary", "ghost"], default: "primary" },
      { name: "size", options: ["sm", "md"], default: "md" },
    ],
    states: ["hover"],
  };
  it("lists every combination in every state, props in order, the resting state first", () => {
    expect(cells(space).map(cellKey)).toEqual([
      "size=sm,variant=primary/default", "size=sm,variant=primary/hover",
      "size=md,variant=primary/default", "size=md,variant=primary/hover",
      "size=sm,variant=ghost/default", "size=sm,variant=ghost/hover",
      "size=md,variant=ghost/default", "size=md,variant=ghost/hover",
    ]);
  });
  it("holds only the combinations within reach, where it says how far it reaches (0056)", () => {
    const near: Space = { props: [{ name: "tone", options: ["a", "b", "c"], default: "b" }, { name: "size", options: ["sm", "md"] }, { name: "on", options: ["false", "true"] }], states: ["hover"], reach: 1 };
    const rows = (space: Space) => cells(space).filter((cell) => cell.state === "default").map((cell) => variantKey(cell.values));
    // At most one prop away from rest (tone b, size sm, on false), in the order they have without it, and each in every state.
    expect(rows(near)).toEqual(["on=false,size=sm,tone=a", "on=false,size=sm,tone=b", "on=true,size=sm,tone=b", "on=false,size=md,tone=b", "on=false,size=sm,tone=c"]);
    expect(cells(near)).toHaveLength(10);
    expect([rows({ ...near, reach: 2 }).length, rows({ ...near, reach: 3 }), rows({ ...near, reach: 9 })]).toEqual([10, rows({ ...near, reach: undefined }), rows({ ...near, reach: undefined })]);
    // How many combinations have none, one, two and three props away from rest.
    expect([awayCounts([3, 2, 2]), awayCounts([])]).toEqual([[1, 4, 5, 2], [1]]);
    // The reach is counted in what code has. An option only Figma has (0054) is no step away: nothing is mounted for it, and a set has it in every combination.
    const kept: Space = { props: [{ name: "tone", options: ["a", "b"] }, { name: "mark", options: ["none", "dot"], sides: { code: ["none"], figma: ["none", "dot"] } }, { name: "size", options: ["sm", "md"] }], states: [], reach: 1 };
    expect(rows(kept)).toEqual(["mark=none,size=sm,tone=a", "mark=none,size=md,tone=a", "mark=none,size=sm,tone=b", "mark=dot,size=sm,tone=a", "mark=dot,size=md,tone=a", "mark=dot,size=sm,tone=b"]);
    expect([awayOf(kept, { tone: "b", mark: "dot", size: "sm" }), awayOf(kept, { tone: "b", mark: "none", size: "md" })]).toEqual([1, 2]);
    // An option only code has counts: code is mounted with it.
    const mine: Space = { ...kept, props: [kept.props[0]!, { name: "mark", options: ["none", "dot"], sides: { code: ["none", "dot"], figma: ["none"] } }, kept.props[2]!] };
    expect(rows(mine)).toEqual(["mark=none,size=sm,tone=a", "mark=none,size=md,tone=a", "mark=dot,size=sm,tone=a", "mark=none,size=sm,tone=b"]);
    // Counted: a prop with two options one of which is no step gives two combinations for each of the others'.
    expect(awayCounts([2, 2, 2], [1, 2, 1])).toEqual([2, 4, 2, 0]);
  });
  it("has one combination when there are no enum props", () => {
    expect(cells({ props: [], states: [] }).map(cellKey)).toEqual(["-/default"]);
  });
  it("knows the combination every prop rests in", () => {
    expect(restCell(space)).toEqual({ values: { variant: "primary", size: "md" }, state: "default" });
    expect(restCell({ props: [{ name: "tone", options: ["info", "danger"] }], states: [] })).toEqual({ values: { tone: "info" }, state: "default" });
  });
});

describe("look addresses", () => {
  const cell = { values: { variant: "primary", size: "sm" }, state: "hover" };
  it("names one value of one part in one combination", () => {
    expect(lookAddr(cell, "root", "background-color")).toBe("look/size=sm,variant=primary/hover/root/background-color");
  });
  it("reads an address back, and knows what is not one", () => {
    expect(lookParts("look/size=sm,variant=primary/hover/root/background-color")).toEqual({ cell: "size=sm,variant=primary/hover", part: "root", field: "background-color" });
    expect(lookParts("props/size/type")).toBeUndefined();
  });
  it("keeps a slash in an option out of the way", () => {
    const odd = { values: { ratio: "16/9" }, state: "default" };
    expect(lookParts(lookAddr(odd, "root", "gap"))).toEqual({ cell: cellKey(odd), part: "root", field: "gap" });
    expect(parts(cellKey(odd))[0]).toBe(variantKey(odd.values));
  });
});

describe("hand-written values", () => {
  it("reads them in the one form values are compared in", () => {
    expect(canon("#2563EB")).toBe("#2563eb");
    expect(canon("#FFF")).toBe("#ffffff");
    expect(canon(" 8.0px ")).toBe("8px");
    expect([canon("0.50"), canon(".456"), canon("1.0"), canon("500")]).toEqual(["0.5", "0.46", "1", "500"]);
    expect(canon("#0F172A/16%")).toBe("#0f172a/16%");
    expect(canon("#0f172a/0%")).toBe("transparent");
    expect(canon("#0f172a/100%")).toBe("#0f172a");
  });
  it("leaves tokens and everything else as written", () => {
    expect(canon("{space-2}")).toBe("{space-2}");
    expect(canon("Inter")).toBe("Inter");
    expect(canon("inset 0.0px 1px 2.50px 0px #FFFFFF/50%, 0px 4px 12px 0px #0F172A")).toBe("inset 0px 1px 2.5px 0px #ffffff/50%, 0px 4px 12px 0px #0f172a");
    expect(canon("row")).toBe("row");
    expect(canon("normal")).toBe("normal");
    expect(canon("500")).toBe("500");
  });
});

describe("the step to a part's element", () => {
  it("is a tag, a class, both, or a numbered tag", () => {
    for (const step of ["span", "button.Toast_action", ".Alert_title", "p:nth-of-type(2)", "div.a.b", "::before", "::after"]) expect(STEP.test(step)).toBe(true);
  });
  it("is nothing longer than one step", () => {
    for (const step of ["", "div > span", "div span", "#id", "p:first-child", "p:nth-of-type(0)", "*", "span::before", "::marker", ":before"]) expect(STEP.test(step)).toBe(false);
  });
});

describe("gradients", () => {
  const round = (text: string): string | undefined => { const list = backgroundsOf(text); return list && backgroundText(list); };
  it("reads a line at an angle, a line to a corner and a gradient around the middle, and writes each back as it was", () => {
    const three = "linear-gradient(160deg, #ffffff/16% 0%, transparent 100%), linear-gradient(to bottom right, #000000 0%, #ffffff 100%), radial-gradient(#ffffff/60% 0%, #2563eb 40%, transparent 100%)";
    expect(round(three)).toBe(three);
    expect(backgroundsOf(three)!.map((one) => ("radial" in one ? "radial" : "angle" in one ? one.angle : ""))).toEqual([160, "to bottom right", "radial"]);
  });
  it("takes no line without a direction, no direction around the middle, and no corner named the other way around", () => {
    for (const bad of ["linear-gradient(#000000 0%, #ffffff 100%)", "radial-gradient(90deg, #000000 0%, #ffffff 100%)", "radial-gradient(to top left, #000000 0%, #ffffff 100%)", "linear-gradient(to right bottom, #000000 0%, #ffffff 100%)", "radial-gradient(#000000 0%)", "conic-gradient(#000000 0%, #ffffff 100%)"]) expect(round(bad)).toBeUndefined();
  });
  it("works out the angle of a line to a corner from the size of the box", () => {
    // On a square the four corners are at 45 degrees. On a wide box the line turns toward the long sides, so that the color half way runs through the two other corners.
    expect(["to top right", "to bottom right", "to bottom left", "to top left"].map((corner) => cornerAngle(corner, 80, 80))).toEqual([45, 135, 225, 315]);
    expect(["to top right", "to bottom right", "to bottom left", "to top left"].map((corner) => Math.round(cornerAngle(corner, 200, 100) * 100) / 100)).toEqual([26.57, 153.43, 206.57, 333.43]);
    const turn = (cornerAngle("to bottom right", 300, 40) * Math.PI) / 180;
    // The line runs along (sin, -cos). The two other corners, (300, 0) and (0, 40), are as far along it as each other.
    expect(300 * Math.sin(turn)).toBeCloseTo(40 * -Math.cos(turn), 9);
  });
});
