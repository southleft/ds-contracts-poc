import { describe, expect, it } from "vitest";
import { merge, planCode, readCode } from "../src/index";
import type { CodeComponent, Value } from "../src/index";
import { plain, reading } from "./sample";

const component = (): CodeComponent => ({
  file: "src/Button/Button.tsx",
  exportName: "Button",
  props: [
    { name: "size", type: "enum", options: ["sm", "md", "lg"], default: "md", optional: true },
    { name: "disabled", type: "boolean", default: false, optional: true },
    { name: "tone", type: "enum", options: ["calm", "loud"], optional: true },
    { name: "children", type: "text", optional: false },
  ],
  notCarried: [{ name: "onClick", reason: "a function, which only code can express" }],
  inherited: 3,
});
const none = new Map<string, Value>();

describe("readCode", () => {
  it("lists props as facts and turns the disabled prop into a state", () => {
    expect(plain(readCode(component(), none, none, "disabled").facts)).toEqual({
      "props/size/type": "enum",
      "props/size/default": "md",
      "props/size/options/sm": true,
      "props/size/options/md": true,
      "props/size/options/lg": true,
      "props/size/code/prop": "size",
      "props/tone/type": "enum",
      "props/tone/options/calm": true,
      "props/tone/options/loud": true,
      "props/tone/code/prop": "tone",
      "props/children/type": "text",
      "props/children/code/prop": "children",
      "states/disabled": true,
    });
  });

  it("says why it cannot read a default", () => {
    const r = readCode(component(), none, none, "disabled");
    expect(r.cant.get("props/tone/default")).toMatch(/no default/);
    expect(r.cant.get("props/children/default")).toMatch(/required/);
    expect(r.cant.has("states/disabled")).toBe(false);
  });

  it("takes hover, active and focus-visible from the rendered look, and says why one is not there", () => {
    const shown = readCode(component(), none, none, "disabled", { hover: true, active: false });
    expect(shown.facts.get("states/hover")).toBe(true);
    expect(shown.cant.has("states/hover")).toBe(false);
    expect(shown.cant.get("states/active")).toBe("nothing the look carries changes under active in code");
    expect(shown.cant.get("states/focus-visible")).toBe("nothing the look carries changes under focus-visible in code");
    // With no rendered look at all, the reason is why it was not read.
    expect(readCode(component(), none, none, "disabled", "no browser was found").cant.get("states/hover")).toBe("no browser was found");
    expect(readCode(component(), none, none, "disabled").cant.get("states/hover")).toBe("the look was not read");
  });

  it("reports what it does not carry, by name", () => {
    expect(readCode(component(), none, none, "disabled").notCarried).toEqual([
      "onClick: a function, which only code can express",
      "3 props declared outside the project (DOM attributes and the like)",
    ]);
  });

  it("names the props a package declares, with the key that reads them (0262)", () => {
    expect(readCode({ ...component(), packaged: ["size", "tone"] }, none, none, "disabled").notCarried).toContain(
      "3 props declared outside the project (DOM attributes and the like), among them size, tone from a package: name them under code.props to read them",
    );
  });

  it("says more than ten props that are not carried for one reason in one line (0151)", () => {
    // A library that gives a component a prop for each CSS property: twelve read the same, in the order the compiler gave them.
    const styled = ["mt", "alignItems", "zIndex", "all", "gap", "px", "py", "mb", "ml", "mr", "color", "bg"].map((name) => ({ name, reason: "content other than children" }));
    const ten = styled.slice(0, 10).map((prop) => ({ ...prop, reason: "an object or mixed type" }));
    const read = readCode({ ...component(), notCarried: [styled[0]!, ...ten, { name: "onClick", reason: "a function, which only code can express" }, ...styled.slice(1)], inherited: 0 }, none, none, "disabled");
    expect(read.notCarried).toEqual([
      "12 props: content other than children (alignItems, all, bg, color, gap, mb and 6 more)",
      ...ten.map((prop) => `${prop.name}: an object or mixed type`),
      "onClick: a function, which only code can express",
    ]);
  });

  it("follows the contract's code binding", () => {
    const contract = new Map<string, Value>([
      ["props/scale/type", "enum"],
      ["props/scale/code/prop", "size"],
    ]);
    const r = readCode(component(), contract, none, "disabled");
    expect(r.facts.get("props/scale/default")).toBe("md");
    expect(r.facts.has("props/size/type")).toBe(false);
  });

  it("still finds a prop under its last agreed name while a rename is pending", () => {
    const contract = new Map<string, Value>([
      ["props/size/type", "enum"],
      ["props/size/code/prop", "scale"],
    ]);
    const r = readCode(component(), contract, new Map([["props/size/code/prop", "size"]]), "disabled");
    expect(r.facts.get("props/size/code/prop")).toBe("size");
    expect(r.names.get("size")).toBe("size");
  });
});

describe("planCode", () => {
  const agreed = () => plain(readCode(component(), none, none, "disabled").facts);
  function edits(change: (contract: Record<string, Value>) => void) {
    const contract = agreed();
    change(contract);
    const code = readCode(component(), new Map(Object.entries(contract)), new Map(Object.entries(agreed())), "disabled");
    const decisions = merge(new Map(Object.entries(agreed())), { contract: reading(contract), code, figma: null }, { allowDelete: true });
    return planCode(decisions, code, new Map(Object.entries(contract)), "disabled");
  }

  it("adds and removes options", () => {
    expect(edits((c) => void (c["props/size/options/xl"] = true))).toEqual([{ kind: "addOption", prop: "size", option: "xl" }]);
    expect(edits((c) => void delete c["props/size/options/lg"])).toEqual([{ kind: "removeOption", prop: "size", option: "lg" }]);
  });

  it("adds an option before it makes that option the default", () => {
    const result = edits((c) => {
      c["props/size/default"] = "xl";
      c["props/size/options/xl"] = true;
    });
    expect(result).toEqual([
      { kind: "addOption", prop: "size", option: "xl" },
      { kind: "setDefault", prop: "size", value: "xl" },
    ]);
  });

  it("changes a default", () => {
    expect(edits((c) => void (c["props/size/default"] = "lg"))).toEqual([{ kind: "setDefault", prop: "size", value: "lg" }]);
  });

  it("adds a prop that only the contract has, under its code name", () => {
    const result = edits((c) => {
      c["props/emphasis/type"] = "enum";
      c["props/emphasis/options/low"] = true;
      c["props/emphasis/options/high"] = true;
      c["props/emphasis/code/prop"] = "weight";
    });
    expect(result).toEqual([{ kind: "addProp", prop: "weight", type: "enum", options: ["low", "high"] }]);
  });

  it("removes a prop the contract dropped", () => {
    const result = edits((c) => {
      for (const key of Object.keys(c)) if (key.startsWith("props/tone/")) delete c[key];
    });
    expect(result).toEqual([{ kind: "removeProp", prop: "tone" }]);
  });

  it("adds or removes the disabled prop with the disabled state", () => {
    expect(edits((c) => void delete c["states/disabled"])).toEqual([{ kind: "removeProp", prop: "disabled" }]);
  });

  it("leaves a rename or a type change to a person, in plain words", () => {
    expect(edits((c) => void (c["props/size/code/prop"] = "scale"))).toEqual([
      { kind: "manual", text: 'rename prop "size" to "scale"' },
    ]);
    expect(edits((c) => void (c["props/size/type"] = "text"))).toEqual([
      { kind: "manual", text: 'change prop "size" from enum to text' },
    ]);
  });
});
