import { describe, expect, it } from "vitest";
import { cellKey, cells, pictured, spaceOf } from "@dsc/core";
import type { CodeComponent, Contract, RenderCase } from "@dsc/core";

describe("which mount a variant's picture is held against (0162)", () => {
  const contract = {
    contract: 1, id: "ui.note", name: "Note", bindings: {}, states: [],
    props: [
      { name: "mark", type: { enum: ["none", "dot"] }, default: "none", only: { figma: ["dot"] } },
      { name: "action", type: "text", default: "Save", only: "code" },
      { name: "hint", type: "text", default: "Hint", only: "code" },
      { name: "icon", type: { slot: "ui.plus" }, default: true },
      { name: "end", type: { slot: "ui.plus" }, default: false },
    ],
    anatomy: { root: { parts: { button: { component: "ui.button", texts: { children: { prop: "action" } } } } } },
  } as unknown as Contract;
  const component: CodeComponent = { file: "Note.tsx", exportName: "Note", notCarried: [], inherited: 0, props: ["action", "hint"].map((name) => ({ name, type: "text" as const, optional: true })) };
  const plan: RenderCase[] = [{ values: {}, state: "default", props: { action: "sample", hint: "sample" } }];
  const nodes = new Map(cells(spaceOf(contract)).map((cell, i) => [cellKey(cell), `1:${i}`]));

  it("gives a component in it the words its instance has, a slot what the set shows at first (0171), and leaves out what only Figma has", () => {
    const held = pictured(plan, contract, component, "disabled", nodes);
    expect(held.map((one) => [one.cell.includes("dot"), one.mount.props])).toEqual([[false, { action: "Save", hint: "", icon: true, end: false }]]);
  });

  it("leaves a text out where the set does not show it at first (0236)", () => {
    const asked = (shown: boolean) => ({ ...contract, props: [...contract.props, { name: "note", type: "text", default: "Note" }, { name: "showNote", type: "boolean", default: shown, bindings: { code: { prop: "note?" } } }] }) as unknown as Contract;
    const given = { ...component, props: [...component.props, { name: "note", type: "text" as const, optional: true }, { name: "note?", type: "boolean" as const, default: true, optional: true }] };
    const ids = new Map(cells(spaceOf(asked(true))).map((cell, i) => [cellKey(cell), `1:${i}`]));
    const props = (shown: boolean) => pictured([{ ...plan[0]!, props: { ...plan[0]!.props, note: "sample" } }], asked(shown), given, "disabled", ids)[0]!.mount.props;
    expect([props(true).note, "note" in props(false), "note?" in props(true)]).toEqual(["Note", false, false]);
  });

  it("gives a slot what stands in it where the set always shows it (0232)", () => {
    const inset = { ...contract, props: [...contract.props, { name: "inset", type: "boolean", default: false, bindings: { figma: { property: "Inset", kind: "VARIANT" } } }], anatomy: { root: { parts: { place: { visible: { prop: "end", always: { inset: ["true"] } } } } } } } as unknown as Contract;
    const given = { ...component, props: [...component.props, { name: "inset", type: "boolean" as const, optional: true }] };
    const both = ["false", "true"].map((option): RenderCase => ({ values: {}, state: "default", props: { action: "sample", hint: "sample", inset: option === "true" }, ...(option === "true" ? { flip: "inset" } : {}) }));
    const ids = new Map(cells(spaceOf(inset)).map((cell, i) => [cellKey(cell), `1:${i}`]));
    expect(pictured(both, inset, given, "disabled", ids).map((one) => [one.mount.props.inset, one.mount.props.end])).toEqual([[false, false], [true, true]]);
  });
});
