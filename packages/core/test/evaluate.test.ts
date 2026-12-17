import { describe, expect, it } from "vitest";
import { emptyBase, evaluate } from "../src/index";
import type { Base, CodeComponent, CodeEdit, Contract, Evaluation, FigmaSet } from "../src/index";
import { naming } from "./sample";
import { counter, simulate } from "./sim";

interface World {
  contract: Contract;
  base: Base;
  code: CodeComponent;
  figma: FigmaSet | null;
}

function world(): World {
  return {
    contract: { contract: 1, id: "ui.button", name: "Button", bindings: { code: { file: "Button.tsx", export: "Button" } }, props: [], states: [] },
    base: emptyBase("ui.button"),
    code: {
      file: "Button.tsx",
      exportName: "Button",
      props: [
        { name: "size", type: "enum", options: ["sm", "md", "lg"], default: "md", optional: true },
        { name: "fullWidth", type: "boolean", default: false, optional: true },
        { name: "disabled", type: "boolean", default: false, optional: true },
        { name: "children", type: "text", optional: false },
        { name: "aria-label", type: "text", optional: true },
      ],
      notCarried: [{ name: "onClick", reason: "a function, which only code can express" }],
      inherited: 0,
    },
    figma: null,
  };
}

/** A stand-in for the React writer: makes the edits on the plain data. */
function edit(component: CodeComponent, edits: CodeEdit[]): void {
  for (const e of edits) {
    if (e.kind === "manual") continue;
    const prop = component.props.find((p) => p.name === e.prop);
    if (e.kind === "addProp") component.props.push({ name: e.prop, type: e.type, optional: true, ...(e.type === "enum" ? { options: e.options } : {}) });
    else if (e.kind === "removeProp") component.props = component.props.filter((p) => p !== prop);
    else if (e.kind === "addOption") prop!.options!.push(e.option);
    else if (e.kind === "removeOption") prop!.options = prop!.options!.filter((o) => o !== e.option);
    else prop!.default = e.value;
  }
}

const id = counter("node");

/**
 * One `sync --apply`: decide, write all three sides, read again, move the last agreed copy.
 * With `byHand`, the code edits are left for a person, as when they would break the type check.
 */
function sync(w: World, allowDelete = false, byHand = false): { first: Evaluation; second: Evaluation } {
  const look = () =>
    evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: w.code, figma: w.figma, createFigma: !w.figma, allowDelete });
  const first = look();
  expect(first.errors).toEqual([]);
  w.contract = first.contract;
  w.base = { ...w.base, relayed: { ...w.base.relayed, ...first.relays } };
  if (!byHand) edit(w.code, first.edits);
  if (first.ops.length) w.figma = simulate(w.figma, first.ops, id);
  const second = look();
  w.base = second.base;
  return { first, second };
}

const settled = (e: Evaluation) => e.decisions.every((d) => d.action === "none") && !e.ops.length && !e.edits.length;
const synced = (): World => {
  const w = world();
  sync(w);
  return w;
};

describe("evaluate", () => {
  it("fills a new contract from code and plans the Figma set, and then everything agrees", () => {
    const w = world();
    const { first, second } = sync(w);
    expect(first.ops.map((op) => op.op)).toEqual(["create"]);
    expect(w.contract.props.map((p) => [p.name, p.default])).toEqual([
      ["size", "md"],
      ["fullWidth", false],
      ["children", "Children"],
      ["aria-label", ""],
    ]);
    expect(w.contract.props[3]!.visual).toBe(false);
    expect(w.contract.states).toEqual(["disabled"]);
    expect(w.figma!.properties.map((p) => [p.name, p.kind, p.default])).toEqual([
      ["Size", "VARIANT", "Md"],
      ["State", "VARIANT", "Default"],
      ["Full width", "BOOLEAN", false],
      ["Children", "TEXT", "Children"],
      ["Aria label", "TEXT", ""],
    ]);
    expect(settled(second)).toBe(true);
    expect(second.contract).toBe(w.contract);
    expect(w.base.facts["props/size/options/lg"]).toBe(true);
    expect(first.notCarried.code).toEqual(["onClick: a function, which only code can express"]);
  });

  it("carries a new option from code to the contract and Figma", () => {
    const w = synced();
    w.code.props[0]!.options!.push("xl");
    const { first, second } = sync(w);
    expect(first.ops).toEqual([{ op: "addOption", property: "Size", option: "Xl", cloneFrom: "Lg" }]);
    expect(first.edits).toEqual([]);
    expect(w.contract.props[0]!.type).toEqual({ enum: ["sm", "md", "lg", "xl"] });
    expect(settled(second)).toBe(true);
  });

  it("carries Figma changes to the contract and code, and holds a deletion until it is allowed", () => {
    const w = synced();
    w.figma = simulate(w.figma, [
      { op: "addOption", property: "Size", option: "Extra large", cloneFrom: "Lg" },
      { op: "renameProperty", from: "Size", to: "Scale", kind: "VARIANT" },
      { op: "removeAxis", property: "State", keep: "Default" },
    ], id);

    const held = sync(w);
    const size = w.contract.props[0]!;
    expect(size.type).toEqual({ enum: ["sm", "md", "lg", "extra-large"] });
    expect(size.bindings).toEqual({ figma: { kind: "VARIANT", property: "Scale" }, code: { prop: "size" } });
    expect(held.first.edits).toEqual([{ kind: "addOption", prop: "size", option: "extra-large" }]);
    expect(held.first.ops).toEqual([]);
    expect(w.contract.states).toEqual(["disabled"]);
    expect(held.second.decisions.filter((d) => d.action === "held").map((d) => d.address)).toContain("states/disabled");
    expect(w.base.facts["states/disabled"]).toBe(true);

    const allowed = sync(w, true);
    expect(allowed.first.edits).toEqual([{ kind: "removeProp", prop: "disabled" }]);
    expect(w.contract.states).toEqual([]);
    expect(settled(allowed.second)).toBe(true);
    expect("states/disabled" in w.base.facts).toBe(false);
  });

  it("removes nothing on any side without leave to delete, wherever the removal started", () => {
    const inFigma = (ops: Parameters<typeof simulate>[1]) => (w: World) => void (w.figma = simulate(w.figma, ops, id));
    const without = (name: string) => (w: World) => void (w.code.props = w.code.props.filter((p) => p.name !== name));
    const starts: [string, (w: World) => void][] = [
      ["Figma loses a state's variants", inFigma([{ op: "removeOption", property: "State", option: "Disabled" }])],
      ["Figma loses the state property", inFigma([{ op: "removeAxis", property: "State", keep: "Default" }])],
      ["Figma loses an option", inFigma([{ op: "removeOption", property: "Size", option: "Lg" }])],
      ["Figma loses a property", inFigma([{ op: "removeProperty", name: "Full width", kind: "BOOLEAN" }])],
      ["code loses an option", (w) => void w.code.props[0]!.options!.pop()],
      ["code loses a prop", without("fullWidth")],
      ["code loses the disabled prop", without("disabled")],
      ["the contract loses an option", (w) => void (w.contract.props[0]!.type as { enum: string[] }).enum.pop()],
      ["the contract loses a prop", (w) => void w.contract.props.splice(1, 1)],
      ["the contract loses a state", (w) => void (w.contract.states = [])],
    ];
    for (const [what, start] of starts) {
      const w = synced();
      const before = JSON.stringify(w.contract);
      start(w);
      const edited = JSON.stringify(w.contract);
      const e = evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: w.code, figma: w.figma });
      expect(e.ops.filter((op) => op.op.startsWith("remove")), what).toEqual([]);
      expect(e.edits.filter((x) => x.kind === "removeProp" || x.kind === "removeOption"), what).toEqual([]);
      // The contract keeps what it had, unless a person took it out of the contract by hand.
      expect(JSON.stringify(e.contract), what).toBe(edited === before ? before : edited);
      expect(e.decisions.some((d) => d.action === "held"), what).toBe(true);
    }
  });

  it("carries a hand edit of the contract to both sides", () => {
    const w = synced();
    w.contract.props[0]!.default = "lg";
    const { first, second } = sync(w);
    expect(first.ops).toEqual([{ op: "defaultVariant", values: { Size: "Lg", State: "Default" } }]);
    expect(first.edits).toEqual([{ kind: "setDefault", prop: "size", value: "lg" }]);
    expect(first.contract).toBe(w.contract);
    expect(settled(second)).toBe(true);
  });

  it("leaves the default variant in the state a designer drew it in, and says so by name", () => {
    const w = synced();
    w.figma = simulate(w.figma, [{ op: "defaultVariant", values: { Size: "Md", State: "Disabled" } }], id);
    const look = evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: w.code, figma: w.figma });
    // Status and sync have to say the same: nothing differs, so nothing is written.
    expect(settled(look)).toBe(true);
    expect(look.notCarried.figma).toEqual(['default variant: its State is "Disabled", not the resting "Default"; it is left as it is']);
    w.contract.props[0]!.default = "lg";
    const { first, second } = sync(w);
    expect(first.ops).toEqual([{ op: "defaultVariant", values: { Size: "Lg", State: "Disabled" } }]);
    expect(settled(second)).toBe(true);
  });

  it("takes an option from the one variant a designer drew for it, in a set that is no longer a full grid", () => {
    const w = synced();
    w.figma!.variants.push({ nodeId: "hand:1", values: { Size: "Huge", State: "Default" } });
    w.figma!.properties[0]!.options!.push("Huge");
    const { first, second } = sync(w);
    expect(first.ops).toEqual([]);
    expect(first.edits).toEqual([{ kind: "addOption", prop: "size", option: "huge" }]);
    expect(w.contract.props[0]!.type).toEqual({ enum: ["sm", "md", "lg", "huge"] });
    expect(settled(second)).toBe(true);
    // A new state is a copy of what is drawn, so the grid stays as the designer left it.
    w.contract.states = ["hover", "disabled"];
    const more = sync(w);
    expect(more.first.ops).toEqual([{ op: "addOption", property: "State", option: "Hover", cloneFrom: "Default" }]);
    expect(w.figma!.variants.filter((v) => v.values.Size === "Huge").map((v) => v.values.State)).toEqual(["Default", "Hover"]);
    expect(settled(more.second)).toBe(true);
  });

  it("sees nothing to do when code changes in a way Figma cannot express", () => {
    const w = synced();
    w.code.notCarried.push({ name: "onHover", reason: "a function, which only code can express" });
    expect(settled(sync(w).first)).toBe(true);
  });

  it("lists a conflict and writes nothing for that prop", () => {
    const w = synced();
    w.contract.props[0]!.default = "sm";
    w.code.props[0]!.default = "lg";
    const { first } = sync(w);
    expect(first.decisions.find((d) => d.address === "props/size/default")!.action).toBe("conflict");
    expect(first.ops).toEqual([]);
    expect(first.edits).toEqual([]);
    expect(first.contract.props[0]!.default).toBe("sm");
    expect(w.base.facts["props/size/default"]).toBe("md");
  });

  it("compares the contract with code alone when Figma was not read", () => {
    const w = synced();
    w.code.props[0]!.options!.push("xl");
    const e = evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: w.code, figma: null, unread: { figma: "the plugin is not connected" } });
    const xl = e.decisions.find((d) => d.address === "props/size/options/xl")!;
    expect(xl).toMatchObject({ action: "write", to: ["contract"], cant: { figma: "the plugin is not connected" } });
    expect(e.ops).toEqual([]);
    expect(e.base.figma).toEqual(w.base.figma);
  });

  it("keeps Figma's facts where they were agreed while Figma is not read", () => {
    const w = synced();
    w.code.props[0]!.options!.push("xl");
    const offline = () =>
      evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: w.code, figma: null, unread: { figma: "the plugin is not connected" } });
    w.contract = offline().contract;
    w.base = offline().base;
    expect("props/size/options/xl" in w.base.facts).toBe(false);
    // So when Figma is back, the missing option is something to add there, not a deletion.
    expect(sync(w).first.ops).toEqual([{ op: "addOption", property: "Size", option: "Xl", cloneFrom: "Lg" }]);
  });

  it("starts from nothing when a contract is first paired with a set that already exists", () => {
    const w = world();
    const alone = () => evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: w.code, figma: null });
    w.contract = alone().contract;
    w.base = alone().base;
    expect(w.base.facts["props/size/options/lg"]).toBe(true);

    const existing = simulate(null, [
      {
        op: "create",
        name: "Button",
        axes: [{ property: "Size", options: ["Sm", "Md", "Huge"], default: "Md" }],
        props: [{ name: "Full width", kind: "BOOLEAN", default: true }],
      },
    ], id);
    const e = evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: w.code, figma: existing });
    const at = (address: string) => e.decisions.find((d) => d.address === address)!;
    expect(at("props/size/options/lg")).toMatchObject({ action: "write", winner: true, to: ["figma"] });
    expect(at("props/size/options/huge")).toMatchObject({ action: "write", winner: true, to: ["contract", "code"] });
    expect(at("states/disabled")).toMatchObject({ action: "write", winner: true, to: ["figma"] });
    expect(at("props/fullWidth/default").action).toBe("conflict");
    expect(e.base.figma.nodeId).toBe(existing.nodeId);
    expect("props/fullWidth/default" in e.base.facts).toBe(false);
  });

  it("takes an option out of the contract again when Figma, where it came from, takes it back", () => {
    const w = synced();
    expect("relayed" in w.base).toBe(false);
    const xl = (e: Evaluation) => e.decisions.find((d) => d.address === "props/size/options/xl");
    w.figma = simulate(w.figma, [{ op: "addOption", property: "Size", option: "Xl", cloneFrom: "Lg" }], id);
    sync(w, false, true);
    expect(w.contract.props[0]!.type).toEqual({ enum: ["sm", "md", "lg", "xl"] });
    expect(w.base.relayed).toEqual({ "props/size/options/xl": { value: true, from: ["figma"] } });

    // While nothing changes, code is the one that is behind. The contract only passed the option on.
    const waiting = sync(w, false, true).first;
    expect(xl(waiting)).toMatchObject({ action: "write", from: ["figma"], to: ["code"] });
    expect(waiting.ops).toEqual([]);

    w.figma = simulate(w.figma, [{ op: "removeOption", property: "Size", option: "Xl" }], id);
    const back = sync(w, false, true);
    expect(xl(back.first)).toMatchObject({ action: "write", from: ["figma"], to: ["contract"] });
    expect([back.first.ops, back.first.edits]).toEqual([[], []]);
    expect(w.contract.props[0]!.type).toEqual({ enum: ["sm", "md", "lg"] });
    expect(settled(back.second)).toBe(true);
    expect("relayed" in w.base).toBe(false);
  });

  it("forgets that the contract only passed a value on once every side has it", () => {
    const w = synced();
    w.figma = simulate(w.figma, [{ op: "addOption", property: "Size", option: "Xl", cloneFrom: "Lg" }], id);
    sync(w, false, true);
    w.code.props[0]!.options!.push("xl");
    expect(settled(sync(w).second)).toBe(true);
    expect(w.base.facts["props/size/options/xl"]).toBe(true);
    expect("relayed" in w.base).toBe(false);
  });

  it("takes a prop out of the contract again with everything that hangs off it, and asks no side for anything", () => {
    const w = synced();
    w.figma = simulate(w.figma, [{ op: "addProperty", name: "Busy", kind: "BOOLEAN", default: false }], id);
    sync(w, false, true);
    expect(w.contract.props.at(-1)).toMatchObject({ name: "busy", type: "boolean" });
    w.figma = simulate(w.figma, [{ op: "removeProperty", name: "Busy", kind: "BOOLEAN" }], id);
    const back = sync(w, false, true);
    expect(back.first.decisions.filter((d) => d.action === "conflict")).toEqual([]);
    expect([back.first.ops, back.first.edits]).toEqual([[], []]);
    expect(w.contract.props.map((p) => p.name)).toEqual(["size", "fullWidth", "children", "aria-label"]);
    expect(settled(back.second)).toBe(true);
  });

  it("puts a state back in the contract when Figma, which dropped it, draws it again", () => {
    const w = synced();
    w.figma = simulate(w.figma, [{ op: "removeAxis", property: "State", keep: "Default" }], id);
    sync(w, true, true);
    expect(w.contract.states).toEqual([]);
    w.figma = simulate(w.figma, [{ op: "addAxis", property: "State", options: ["Default", "Disabled"], default: "Default" }], id);
    const back = sync(w, false, true);
    expect(back.first.decisions.find((d) => d.address === "states/disabled")).toMatchObject({ action: "write", winner: true, from: ["figma"], to: ["contract"] });
    expect([back.first.ops, back.first.edits]).toEqual([[], []]);
    expect(w.contract.states).toEqual(["disabled"]);
    expect(settled(back.second)).toBe(true);
  });

  it("takes it from either side when a true/false prop becomes a variant property, and gives it to the other", () => {
    const kindOf = (w: World) => [w.contract.props[1]!.bindings!.figma!.kind, w.figma!.properties.find((p) => p.name === "Full width")!.kind];
    // A designer replaces the true/false property by a variant property with True and False.
    const w = synced();
    w.figma = simulate(w.figma, [
      { op: "removeProperty", name: "Full width", kind: "BOOLEAN" },
      { op: "addAxis", property: "Full width", options: ["False", "True"], default: "False" },
    ], id);
    const drawn = sync(w);
    expect([drawn.first.ops, drawn.first.edits, kindOf(w)]).toEqual([[], [], ["VARIANT", "VARIANT"]]);
    expect([w.contract.props[1]!.type, w.contract.props[1]!.default, settled(drawn.second)]).toEqual(["boolean", false, true]);
    // A person writes it in the contract, and takes it back again.
    for (const kind of ["BOOLEAN", "VARIANT"] as const) {
      w.contract.props[1]!.bindings!.figma!.kind = kind;
      const written = sync(w);
      expect(written.first.ops.map((op) => op.op)).toEqual(kind === "VARIANT" ? ["removeProperty", "addAxis"] : ["addProperty", "removeAxis"]);
      expect([written.first.edits, kindOf(w), settled(written.second)]).toEqual([[], [kind, kind], true]);
    }
  });

  it("reports a true/false property named like the disabled prop, and does not carry it as a prop", () => {
    const w = synced();
    w.figma = simulate(w.figma, [{ op: "addProperty", name: "Disabled", kind: "BOOLEAN", default: false }], id);
    const { first } = sync(w);
    expect(first.notCarried.figma).toEqual(['Disabled: in code "disabled" is the disabled state; in Figma, draw it as an option of "State"']);
    expect(settled(first)).toBe(true);
    w.contract.props.push({ name: "off", type: "boolean", bindings: { code: { prop: "disabled" } } });
    const e = evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: w.code, figma: w.figma });
    expect(e.errors).toEqual(['props.off: its code prop "disabled" is the one that carries the disabled state; list "disabled" under states instead']);
  });

  it("stops when two things in the contract would get the same name on one side", () => {
    const w = synced();
    w.contract.props.push({ name: "state", type: { enum: ["on", "off"] } }, { name: "scale", type: "text", bindings: { code: { prop: "size" } } });
    w.contract.props[0]!.bindings!.figma!.values = { sm: "Small", md: "Small" };
    const e = evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: w.code, figma: w.figma });
    expect(e.errors).toEqual([
      'props.size.bindings.figma.values: "Small" is used for two options',
    ]);
    delete w.contract.props[0]!.bindings!.figma!.values;
    (w.contract.props[0]!.type as { enum: string[] }).enum.push("extraLarge", "extra-large");
    // Two props under one label: the line says what a person does about it.
    w.contract.props.push({ name: "__size", type: "text" });
    const clash = evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: w.code, figma: w.figma });
    expect(clash.errors).toEqual([
      'option "extra-large" of props.size and option "extraLarge" of props.size have the same Figma label: "Extra large"',
      'props.scale and props.size have the same code prop: "size"',
      'props.__size and props.size have the same Figma label: "Size". Name one of the two under code.attributes in the setup file, or give it a label of its own in its contract',
      'the state property and props.state have the same Figma label: "State"',
    ]);
    expect(clash.ops).toEqual([]);
    expect(clash.edits).toEqual([]);
  });

  it("plans nothing when the merged contract would not be valid", () => {
    const w = synced();
    w.contract.id = "";
    w.code.props[0]!.options!.push("xl");
    const e = evaluate({ contract: w.contract, base: w.base, naming, disabledProp: "disabled", code: w.code, figma: w.figma });
    expect(e.errors).toEqual(["id: must be a non-empty string"]);
    expect(e.contract).toBe(w.contract);
    expect(e.ops).toEqual([]);
    expect(e.edits).toEqual([]);
  });
});
