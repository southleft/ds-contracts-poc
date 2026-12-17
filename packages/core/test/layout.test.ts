import { describe, expect, it } from "vitest";
import { below, beside, overlaps } from "../src/index";
import { regrid } from "../src/layout";

const box = (x: number, y: number, width = 160, height = 48) => ({ x, y, width, height });
/** Three rows of two, the way the plugin lays a new set out. */
const grid = () => [box(24, 24), box(208, 24), box(24, 96), box(208, 96), box(24, 168), box(208, 168)];

describe("where new things go on the canvas", () => {
  it("puts the copies of one column in a tight column right below what is there", () => {
    const all = grid();
    expect(below(all, [all[1]!, all[3]!, all[5]!], 24)).toEqual([{ x: 208, y: 240 }, { x: 208, y: 312 }, { x: 208, y: 384 }]);
  });

  it("closes the gap between copied rows that were far apart, and keeps each row together", () => {
    const all = grid();
    expect(below(all, [all[0]!, all[1]!, all[4]!, all[5]!], 24)).toEqual([{ x: 24, y: 240 }, { x: 208, y: 240 }, { x: 24, y: 312 }, { x: 208, y: 312 }]);
  });

  it("keeps variants of different heights that share a row on one row", () => {
    const all = [box(0, 0, 100, 40), box(120, 10, 100, 20), box(0, 60, 100, 40)];
    expect(below(all, [all[1]!, all[0]!], 10)).toEqual([{ x: 120, y: 120 }, { x: 0, y: 110 }]);
  });

  it("puts a new set to the right of everything on the page, level with its top", () => {
    expect(beside([], 80)).toEqual({ x: 0, y: 0 });
    expect(beside([box(0, 40, 392, 240), box(500, 10, 100, 900)], 80)).toEqual({ x: 680, y: 10 });
  });
  it("says whether a set that grew lies over anything else, so it can be put where a new set would go", () => {
    const [left, right] = [box(0, 0, 300, 200), box(380, 0, 300, 200)];
    // As wide as the room it had: it only touches its neighbor. One pixel wider, it lies over it. Below the neighbor's height it is clear again.
    expect([overlaps(box(0, 0, 380, 200), [right]), overlaps(box(0, 0, 381, 200), [right]), overlaps(box(0, 200, 900, 50), [left, right]), overlaps(left, [])]).toEqual([false, true, false, false]);
    // Grown over its neighbor, it goes right of everything else, level with the top.
    const grown = box(0, 40, 520, 200);
    expect([overlaps(grown, [right]), beside([right, box(760, 20, 100, 100)], 80)]).toEqual([true, { x: 940, y: 0 }]);
  });
});

describe("placing variants again after their sizes changed", () => {
  it("makes each column as wide and each row as high as its biggest variant, a gap apart and from the edge", () => {
    // Two rows of three, as the plugin laid them out, now drawn: every variant has a size of its own.
    const drawn = [box(24, 24, 60, 30), box(208, 24, 90, 30), box(392, 24, 40, 36), box(24, 96, 72, 44), box(208, 96, 50, 20), box(392, 96, 120, 20)];
    const spots = [{ x: 24, y: 24 }, { x: 120, y: 24 }, { x: 234, y: 24 }, { x: 24, y: 84 }, { x: 120, y: 84 }, { x: 234, y: 84 }];
    expect(regrid(drawn, 24)).toEqual({ spots, width: 378, height: 152 });
  });

  it("gives every box its own spot, in whatever order the boxes come", () => {
    const drawn = [box(208, 96, 50, 20), box(24, 24, 60, 30), box(208, 24, 90, 30), box(24, 96, 72, 44)];
    expect(regrid(drawn, 10).spots).toEqual([{ x: 92, y: 50 }, { x: 10, y: 10 }, { x: 92, y: 10 }, { x: 10, y: 50 }]);
  });

  it("keeps a column in place when a row has nothing in it, and closes rows and columns that were far apart", () => {
    // Copies added later sit in their sources' columns, in a row far below; the second row has no first column.
    const drawn = [box(0, 0, 10, 10), box(500, 0, 30, 10), box(500, 40, 20, 50), box(0, 900, 80, 5)];
    expect(regrid(drawn, 8)).toEqual({ spots: [{ x: 8, y: 8 }, { x: 96, y: 8 }, { x: 96, y: 26 }, { x: 8, y: 84 }], width: 134, height: 97 });
  });

  it("gives an empty set no spots and a size of one gap", () => {
    expect(regrid([], 24)).toEqual({ spots: [], width: 24, height: 24 });
  });
});
