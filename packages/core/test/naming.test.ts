import { describe, expect, it } from "vitest";
import { toLabel, toPropName, toValueName } from "../src/index";

describe("naming", () => {
  it("writes sentence-case Figma labels from code names", () => {
    expect(toLabel("focus-visible", "sentence")).toBe("Focus visible");
    expect(toLabel("fullWidth", "sentence")).toBe("Full width");
    expect(toLabel("aria-label", "sentence")).toBe("Aria label");
    expect(toLabel("sm", "sentence")).toBe("Sm");
  });

  it("writes title-case labels when the config says so", () => {
    expect(toLabel("focus-visible", "title")).toBe("Focus Visible");
  });

  it("leaves names alone when the rule is same", () => {
    expect(toLabel("fullWidth", "same")).toBe("fullWidth");
    expect(toPropName("Full Width", "same")).toBe("Full Width");
    expect(toValueName("Extra Large", "same")).toBe("Extra Large");
  });

  it("names a new code prop from a Figma label", () => {
    expect(toPropName("Full width", "sentence")).toBe("fullWidth");
    expect(toPropName("Aria label", "sentence")).toBe("aria-label");
    expect(toPropName("Size", "title")).toBe("size");
  });

  it("names a new code value from a Figma label", () => {
    expect(toValueName("Extra large", "sentence")).toBe("extra-large");
    expect(toValueName("XL", "sentence")).toBe("xl");
  });
});
