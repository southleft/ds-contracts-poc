import { afterAll, expect, it } from "vitest";
import { file } from "./run";
import { cleanup, scratch } from "./scratch";

afterAll(cleanup);

it("names no Figma file in a test copy, whatever the fixture's own setup names", () => {
  expect(JSON.parse(file(scratch(), "dsc.config.json")).figma.file).toBe("");
});
