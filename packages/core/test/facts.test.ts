import { describe, expect, it } from "vitest";
import { addr, applyFacts, contractFacts, parts, sidesFor } from "../src/index";
import type { Prop } from "../src/index";
import { button, naming, plain } from "./sample";

describe("contractFacts", () => {
  it("lists a contract as flat facts under its own names", () => {
    expect(plain(contractFacts(button(), naming))).toEqual({
      "props/size/type": "enum",
      "props/size/default": "md",
      "props/size/options/sm": true,
      "props/size/options/md": true,
      "props/size/options/lg": true,
      "props/size/code/prop": "size",
      "props/size/figma/label": "Size",
      "props/size/figma/values/sm": "Small",
      "props/size/figma/values/md": "Md",
      "props/size/figma/values/lg": "Lg",
      "props/fullWidth/type": "boolean",
      "props/fullWidth/default": false,
      "props/fullWidth/code/prop": "fullWidth",
      "props/fullWidth/figma/label": "Full width",
      "props/fullWidth/figma/kind": "BOOLEAN",
      "props/children/type": "text",
      "props/children/default": "Children",
      "props/children/code/prop": "children",
      "props/children/figma/label": "Label",
      "states/disabled": true,
      "states/figma/label": "State",
      "states/figma/default": "Default",
      "states/figma/values/disabled": "Disabled",
    });
  });

  it("has no state-property facts when the contract has no states", () => {
    const facts = contractFacts({ ...button(), states: [] }, naming);
    expect([...facts.keys()].filter((k) => k.startsWith("states"))).toEqual([]);
  });

  it("keeps a slash inside a name from splitting the address", () => {
    const address = addr("props", "ratio", "options", "1/2");
    expect(address).toBe("props/ratio/options/1%2F2");
    expect(parts(address)).toEqual(["props", "ratio", "options", "1/2"]);
  });

  it("knows which sides a fact belongs to", () => {
    expect(sidesFor("props/size/default")).toEqual(["contract", "code", "figma"]);
    expect(sidesFor("props/size/figma/label")).toEqual(["contract", "figma"]);
    expect(sidesFor("props/size/code/prop")).toEqual(["contract", "code"]);
    expect(sidesFor("states/figma/values/hover")).toEqual(["contract", "figma"]);
    expect(sidesFor("props/figma/type")).toEqual(["contract", "code", "figma"]);
    // Whether a text is given, and the words of one that may be left out, are no defaults of code's (0236).
    const props: Prop[] = [{ name: "hint", type: "text" }, { name: "title", type: "text" }, { name: "showHint", type: "boolean", bindings: { code: { prop: "hint?" } } }];
    expect(["hint", "showHint", "title"].map((name) => sidesFor(`props/${name}/default`, props))).toEqual([["contract", "figma"], ["contract", "figma"], ["contract", "code", "figma"]]);
  });
});

describe("applyFacts", () => {
  it("adds one option and leaves everything else as it was", () => {
    const before = button();
    const after = applyFacts(before, [{ address: "props/size/options/xl", value: true }], naming);
    expect(after.props[0]!.type).toEqual({ enum: ["sm", "md", "lg", "xl"] });
    expect(after.props.slice(1)).toEqual(before.props.slice(1));
    expect(before.props[0]!.type).toEqual({ enum: ["sm", "md", "lg"] });
  });

  it("creates a new prop with both bindings and a default", () => {
    const after = applyFacts(
      button(),
      [
        { address: "props/tone/type", value: "enum" },
        { address: "props/tone/options/calm", value: true },
        { address: "props/tone/options/loud", value: true },
        { address: "props/tone/code/prop", value: "tone" },
      ],
      naming,
    );
    expect(after.props.at(-1)).toEqual({
      name: "tone",
      type: { enum: ["calm", "loud"] },
      default: "calm",
      bindings: { figma: { kind: "VARIANT", property: "Tone" }, code: { prop: "tone" } },
    });
  });

  it("marks a new aria prop as not visual, with an empty default", () => {
    const after = applyFacts(button(), [{ address: "props/aria-label/type", value: "text" }], naming);
    expect(after.props.at(-1)).toMatchObject({ name: "aria-label", type: "text", default: "", visual: false });
    expect(after.props.at(-1)!.bindings!.figma!.property).toBe("Aria label");
  });

  it("removes a prop when its type goes away, ignoring its other facts", () => {
    const after = applyFacts(
      button(),
      [
        { address: "props/fullWidth/default", value: true },
        { address: "props/fullWidth/type", value: undefined },
      ],
      naming,
    );
    expect(after.props.map((p) => p.name)).toEqual(["size", "children"]);
  });

  it("stores a Figma label only when it differs from the naming rule", () => {
    const after = applyFacts(
      button(),
      [
        { address: "props/size/figma/values/sm", value: "Sm" },
        { address: "props/size/figma/values/lg", value: "Large" },
        { address: "props/size/figma/label", value: "Scale" },
      ],
      naming,
    );
    expect(after.props[0]!.bindings!.figma).toEqual({ kind: "VARIANT", property: "Scale", values: { lg: "Large" } });
  });

  it("drops the label of an option that was removed", () => {
    const after = applyFacts(button(), [{ address: "props/size/options/sm", value: undefined }], naming);
    expect(after.props[0]!.type).toEqual({ enum: ["md", "lg"] });
    expect(after.props[0]!.bindings!.figma!.values).toBeUndefined();
  });

  it("keeps states in the fixed order and records unusual state labels", () => {
    const after = applyFacts(
      button(),
      [
        { address: "states/hover", value: true },
        { address: "states/figma/values/hover", value: "Hovered" },
        { address: "states/figma/label", value: "Status" },
        { address: "states/figma/default", value: "Default" },
      ],
      naming,
    );
    expect(after.states).toEqual(["hover", "disabled"]);
    expect(after.bindings.figma).toEqual({ stateProperty: "Status", states: { hover: "Hovered" } });
  });

  it("keeps a default that fits the new type, whatever order the changes come in", () => {
    const changes = [
      { address: "props/children/default", value: "warn" },
      { address: "props/children/type", value: "enum" },
      { address: "props/children/options/info", value: true },
      { address: "props/children/options/warn", value: true },
    ];
    expect(applyFacts(button(), changes, naming).props[2]).toMatchObject({ type: { enum: ["info", "warn"] }, default: "warn" });
    // A default that no longer fits is replaced, not kept as an error.
    expect(applyFacts(button(), [{ address: "props/fullWidth/type", value: "text" }], naming).props[1]).toMatchObject({ type: "text", default: "Full width" });
  });

  it("keeps hand-written fields", () => {
    const before = button();
    before.props[0]!.description = "How big it is.";
    const after = applyFacts(before, [{ address: "props/size/default", value: "lg" }], naming);
    expect(after.props[0]).toMatchObject({ description: "How big it is.", default: "lg" });
  });
});
