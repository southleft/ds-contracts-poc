import { describe, expect, it } from "vitest";
import { applyFacts, contractFacts, emptyBase, formatBase, merge, nextBase, planFigma, readFigma, sameFile, shownIn, propertiesFor, sidesFor, stateParts, validateContract, withStates } from "../src/index";
import type { Base, Contract, Facts, FigmaSet, Op, Value } from "../src/index";
import { button, naming, plain } from "./sample";
import { counter, simulate } from "./sim";

const figmaSide = (facts: Facts): Facts => new Map([...facts].filter(([address]) => sidesFor(address).includes("figma")));
const wanted = (contract: Contract = button()) => figmaSide(contractFacts(contract, naming));
const read = (set: FigmaSet, base: Base | null = null, contract: Contract = button()) =>
  readFigma(set, contractFacts(contract, naming), base, naming);

/** Builds the set a contract asks for, the way a first sync does. */
function build(contract: Contract = button()): FigmaSet {
  const { ops, problems } = planFigma(null, null, wanted(contract), naming, contract.name);
  expect(problems).toEqual([]);
  return simulate(null, ops);
}

/** The last agreed state, as sync stores it once the contract and Figma agree. */
function agreed(set: FigmaSet, contract: Contract = button()): Base {
  const facts = contractFacts(contract, naming);
  const figma = read(set, null, contract);
  const decisions = merge(new Map(), { contract: { facts, cant: new Map() }, code: null, figma });
  return nextBase(emptyBase(contract.id), decisions, set, figma.names);
}

/** Plans the move to `want`, applies it, and checks that Figma then reads back as wanted. */
function settle(set: FigmaSet, change: (want: Map<string, Value>) => void): Op[] {
  const base = agreed(set);
  const want = new Map(read(set, base).facts);
  change(want);
  const { ops, problems } = planFigma(set, read(set, base).names, want, naming, "Button");
  expect(problems).toEqual([]);
  const after = read(simulate(set, ops), base).facts;
  for (const [address, value] of want) expect([address, after.get(address)]).toEqual([address, value]);
  for (const address of after.keys()) if (!want.has(address)) expect(address).toMatch(/\/figma\//);
  return ops;
}

describe("readFigma", () => {
  it("reads back the set a contract asked for as the same facts", () => {
    const set = build();
    expect(set.properties.map((p) => [p.name, p.kind, p.default])).toEqual([
      ["Size", "VARIANT", "Md"],
      ["State", "VARIANT", "Default"],
      ["Full width", "BOOLEAN", false],
      ["Label", "TEXT", "Children"],
    ]);
    expect(set.variants).toHaveLength(6);
    expect(plain(read(set).facts)).toEqual(plain(wanted()));
  });

  it("reads an option the designer added, under a code-style name", () => {
    const set = simulate(build(), [{ op: "addOption", property: "Size", option: "Extra large", cloneFrom: "Lg" }]);
    const facts = read(set).facts;
    expect(facts.get("props/size/options/extra-large")).toBe(true);
    expect(facts.get("props/size/figma/values/extra-large")).toBe("Extra large");
  });

  it("recognizes a renamed variant property by its nodes", () => {
    const set = build();
    const renamed = simulate(set, [{ op: "renameProperty", from: "Size", to: "Scale", kind: "VARIANT" }]);
    const known = read(renamed, agreed(set)).facts;
    expect(known.get("props/size/figma/label")).toBe("Scale");
    expect(known.has("props/scale/type")).toBe(false);
    const unknown = read(renamed).facts;
    expect(unknown.has("props/size/type")).toBe(false);
    expect(unknown.get("props/scale/type")).toBe("enum");
  });

  it("recognizes a renamed option by its nodes", () => {
    const set = build();
    const renamed = simulate(set, [{ op: "renameOption", property: "Size", from: "Small", to: "S" }]);
    const facts = read(renamed, agreed(set)).facts;
    expect(facts.get("props/size/figma/values/sm")).toBe("S");
    expect(facts.has("props/size/options/s")).toBe(false);
  });

  it("finds a property under its last agreed label after the contract renames it", () => {
    const set = build();
    const edited = button();
    edited.props[0]!.bindings!.figma!.property = "Scale";
    const r = read(set, agreed(set), edited);
    expect(r.facts.get("props/size/figma/label")).toBe("Size");
    expect(r.names.axes.get("size")!.label).toBe("Size");
  });

  it("does not take a new variant property for a renamed one when a single old option is all that is left", () => {
    const set = build();
    const changed = simulate(set, [
      { op: "removeAxis", property: "Size", keep: "Md" },
      { op: "addAxis", property: "Tone", options: ["Calm", "Loud"], default: "Calm" },
    ], counter("later"));
    const facts = read(changed, agreed(set)).facts;
    expect(facts.has("props/size/type")).toBe(false);
    expect(facts.get("props/tone/type")).toBe("enum");
  });

  it("follows a true/false property through a rename only if Figma keeps its id", () => {
    const set = build();
    const base = agreed(set);
    const renamed = simulate(set, [{ op: "renameProperty", from: "Full width", to: "Wide", kind: "BOOLEAN" }]);
    expect(read(renamed, base).facts.get("props/fullWidth/figma/label")).toBe("Wide");
    renamed.properties.find((p) => p.name === "Wide")!.id = "fresh";
    const facts = read(renamed, base).facts;
    expect(facts.has("props/fullWidth/type")).toBe(false);
    expect(facts.get("props/wide/type")).toBe("boolean");
  });

  it("follows a true/false property that is drawn as a variant through a rename, by its nodes", () => {
    // A variant property has no id to be known by. It was read as one prop removed and a new one added, so the contract and code got a new prop.
    const drawn = (): Contract => {
      const contract = button();
      const full = contract.props.find((prop) => prop.name === "fullWidth")!;
      full.bindings = { ...full.bindings, figma: { ...full.bindings?.figma, kind: "VARIANT" } };
      return contract;
    };
    const set = build(drawn());
    expect(set.properties.find((p) => p.name === "Full width")?.kind).toBe("VARIANT");
    const base = agreed(set, drawn());
    const renamed = simulate(set, [{ op: "renameProperty", from: "Full width", to: "Wide", kind: "VARIANT" }]);
    const facts = read(renamed, base, drawn()).facts;
    expect([facts.get("props/fullWidth/figma/label"), facts.get("props/fullWidth/type"), facts.has("props/wide/type")]).toEqual(["Wide", "boolean", false]);
    // With nothing agreed before, a property nobody knows is a new prop, as it has to be.
    expect(read(renamed, null, button()).facts.get("props/wide/type")).toBe("boolean");
  });

  it("maps the state property and reports a state it does not know", () => {
    const set = simulate(build(), [
      { op: "addOption", property: "State", option: "Hover", cloneFrom: "Default" },
      { op: "addOption", property: "State", option: "Loading", cloneFrom: "Default" },
    ]);
    const r = read(set);
    expect(r.facts.get("states/hover")).toBe(true);
    expect(r.facts.get("states/figma/values/hover")).toBe("Hover");
    expect(r.notCarried).toEqual(['state "Loading": not one of hover, active, focus-visible, disabled']);
  });

  it("reports an instance-swap property instead of dropping it silently", () => {
    const set = build();
    set.properties.push({ name: "Icon", id: "9:9", kind: "INSTANCE_SWAP", default: "1:2" });
    const r = read(set);
    expect(r.notCarried).toEqual(["Icon: an instance-swap property"]);
    expect(r.facts.has("props/icon/type")).toBe(false);
  });
});

describe("what a kit draws that a contract says another way", () => {
  const none = (id = "kit.tab"): Contract => ({ contract: 1, id, name: "Tab", bindings: { figma: { fileKey: "k", nodeId: "1:0" } }, props: [], states: [] });
  const variant = (nodeId: string, values: Record<string, string>) => ({ nodeId, values });
  const tabs = (options: string[], label = "State"): FigmaSet =>
    ({ nodeId: "1:0", name: "Tab", type: "COMPONENT_SET", defaultNodeId: "1:1", properties: [{ name: label, kind: "VARIANT", options, default: options[0]! }], variants: options.map((option, i) => variant(`1:${i + 1}`, { [label]: option })) });
  const split = (set: FigmaSet) => withStates(set, contractFacts(none(), naming), null, naming);

  it("takes an option of the state property that is no state for a true/false prop, also beside a state (0198)", () => {
    const set = split(tabs(["Default", "Hover", "Disabled", "Selected ✓", "Disabled selected ✓"]));
    expect(set.properties).toEqual([{ name: "State", kind: "VARIANT", options: ["Default", "Hover", "Disabled"], default: "Default" }, { name: "State=Selected ✓", kind: "VARIANT", options: ["False", "True"], default: "False" }]);
    expect(set.variants.map((one) => Object.values(one.values))).toEqual([["Default", "False"], ["Hover", "False"], ["Disabled", "False"], ["Default", "True"], ["Disabled", "True"]]);
    const got = read(set, null, none());
    expect([got.notCarried, got.facts.get("props/selected/type"), got.facts.get("props/selected/figma/label"), got.facts.get("props/selected/figma/kind")]).toEqual([[], "boolean", "State=Selected ✓", "VARIANT"]);
    // Read a second time, nothing more is taken apart.
    expect(split(set)).toBe(set);
    expect(stateParts("disable checked", ["default", "disable"], ["checked", "disable checked"])).toEqual({ state: "disable", on: "checked" });
  });
  it("leaves the state property to its designer: an option for such a prop is made and taken away by hand (0198)", () => {
    const set = split(tabs(["Default", "Hover", "Selected"]));
    const got = read(set, null, none());
    const want = new Map([...got.facts].filter(([address]) => !address.startsWith("props/selected")));
    expect(planFigma(set, got.names, want, naming, "Tab")).toEqual({ ops: [], problems: ['"State" has the option "Selected" for a true/false prop. That is changed by hand in Figma'] });
    // A set made from the contract has a property of its own for it.
    expect(planFigma(null, null, got.facts, naming, "Tab").ops).toMatchObject([{ op: "create", axes: [{ property: "Selected", options: ["False", "True"] }, { property: "State", options: ["Default", "Hover"] }] }]);
  });
  it("takes a state property with no state in it for an option prop (0198)", () => {
    const set = tabs(["Open", "Closed"]);
    expect(split(set)).toBe(set);
    const got = read(set, null, none());
    // A contract's rules have the word "state" for something else, so it goes by another name there (0200).
    expect([got.facts.get("props/stateProp/type"), got.facts.get("props/stateProp/options/closed"), got.facts.get("props/stateProp/figma/label"), got.notCarried]).toEqual(["enum", true, "State", []]);
  });
  it("gives an instance such an option, and reads it (0198)", () => {
    const other: Contract = { ...none(), props: [{ name: "selected", type: "boolean", default: false, bindings: { figma: { kind: "VARIANT", property: "State=Selected" } } }], states: ["hover", "disabled"] };
    const others = { contracts: new Map([[other.id, other]]), naming, disabledProp: "disabled" };
    const part = { component: other.id };
    const shown = (State: string) => ["prop:selected", "state"].map((field) => shownIn({ of: "1:0", properties: { State } }, field, part, others));
    expect([shown("Selected"), shown("Hover")]).toEqual([[{ value: "true" }, { value: "default" }], [{ value: "false" }, { value: "hover" }]]);
    const told = (fields: Record<string, string>) => propertiesFor(part, new Map(Object.entries(fields)), undefined, other, others);
    expect([told({ "prop:selected": "true", state: "default" }), told({ "prop:selected": "false", state: "hover" })]).toEqual([{ properties: { State: "Selected" }, swaps: {}, lost: [] }, { properties: { State: "Hover" }, swaps: {}, lost: [] }]);
    expect(told({ "prop:selected": "true", state: "hover" }).lost).toHaveLength(1);
  });
  it("calls the switch of a text by its own name, where a kit names the two alike (0197)", () => {
    const set: FigmaSet = { ...tabs(["Default", "Hover"]), properties: [{ name: "subtitle", id: "2:0", kind: "BOOLEAN", default: true }, { name: "⮑ ✏️ subtitle", id: "2:1", kind: "TEXT", default: "Words" }] };
    const got = read(set, null, none());
    expect([got.facts.get("props/showSubtitle/type"), got.facts.get("props/subtitle/type"), got.notCarried]).toEqual(["boolean", "text", []]);
    // A contract that has the switch under the plain name keeps it, and the text gives way.
    const had: Contract = { ...none(), props: [{ name: "subtitle", type: "boolean", default: true, bindings: { figma: { kind: "BOOLEAN", property: "subtitle" } } }] };
    expect(read(set, null, had).facts.get("props/subtitleText/type")).toBe("text");
  });
  it("knows true and false in any case, and leaves them in the set's (0199)", () => {
    const set = tabs(["false", "true"], "loading");
    const got = read(set, null, none());
    expect([got.facts.get("props/loading/type"), got.facts.get("props/loading/figma/kind"), got.facts.get("props/loading/default")]).toEqual(["boolean", "VARIANT", false]);
    expect(planFigma(set, got.names, got.facts, naming, "Tab")).toEqual({ ops: [], problems: [] });
  });
});

describe("planFigma", () => {
  it("creates nothing for a contract with nothing Figma can show", () => {
    expect(planFigma(null, null, new Map(), naming, "Empty")).toEqual({ ops: [], problems: [] });
  });

  it("adds an option as clones of the option before it", () => {
    const ops = settle(build(), (want) => want.set("props/size/options/xl", true));
    expect(ops).toEqual([{ op: "addOption", property: "Size", option: "Xl", cloneFrom: "Lg" }]);
  });

  it("renames a property and an option when their labels change", () => {
    const ops = settle(build(), (want) => {
      want.set("props/size/figma/label", "Scale");
      want.set("props/size/figma/values/sm", "S");
      want.set("props/fullWidth/figma/label", "Wide");
    });
    expect(ops.map((op) => op.op)).toEqual(["renameProperty", "renameOption", "renameProperty"]);
    expect(ops[1]).toEqual({ op: "renameOption", property: "Scale", from: "Small", to: "S" });
  });

  it("removes an option, a property and the state property", () => {
    const ops = settle(build(), (want) => {
      for (const key of [...want.keys()]) {
        if (key.endsWith("/lg") || key.startsWith("props/fullWidth/") || key.startsWith("states/")) want.delete(key);
      }
    });
    expect(ops).toEqual([
      { op: "removeOption", property: "Size", option: "Lg" },
      { op: "removeAxis", property: "State", keep: "Default" },
      { op: "removeProperty", name: "Full width", kind: "BOOLEAN", id: "sim:8" },
    ]);
  });

  it("leaves a state property that has only its resting option, and grows it when a state comes back", () => {
    for (const contract of [button(), { ...button(), props: button().props.slice(1) }]) {
      const first = build(contract);
      const base = agreed(first, contract);
      const set = simulate(first, [{ op: "removeOption", property: "State", option: "Disabled" }]);
      const now = read(set, base, contract);
      // Nobody decided to remove the property, so it stays, even when it is the only variant property.
      expect(planFigma(set, now.names, now.facts, naming, "Button")).toEqual({ ops: [], problems: [] });
      const want = new Map(now.facts).set("states/hover", true);
      expect(planFigma(set, now.names, want, naming, "Button").ops).toEqual([{ op: "addOption", property: "State", option: "Hover", cloneFrom: "Default" }]);
    }
  });

  it("moves the default variant when a default changes", () => {
    const ops = settle(build(), (want) => want.set("props/size/default", "lg"));
    expect(ops).toEqual([{ op: "defaultVariant", values: { Size: "Lg", State: "Default" } }]);
  });

  it("adds a new property, a new variant property and a new state", () => {
    const ops = settle(build(), (want) => {
      want.set("props/loading/type", "boolean");
      want.set("props/loading/default", false);
      want.set("props/tone/type", "enum");
      want.set("props/tone/options/calm", true);
      want.set("props/tone/options/loud", true);
      want.set("props/tone/default", "loud");
      want.set("states/hover", true);
      want.set("props/children/default", "Save");
    });
    // The variants already drawn become the new property's default option.
    expect(ops).toEqual([
      { op: "addAxis", property: "Tone", options: ["Calm", "Loud"], default: "Loud" },
      { op: "addOption", property: "State", option: "Hover", cloneFrom: "Default" },
      { op: "setDefault", name: "Label", kind: "TEXT", default: "Save" },
      { op: "addProperty", name: "Loading", kind: "BOOLEAN", default: false },
    ]);
  });

  it("adds before it removes, so the only option of a property can be replaced", () => {
    const contract: Contract = { ...button(), props: [{ name: "tone", type: { enum: ["calm"] }, default: "calm" }], states: [] };
    const set = build(contract);
    const now = read(set, agreed(set, contract), contract);
    const want = new Map(now.facts).set("props/tone/options/loud", true).set("props/tone/default", "loud");
    for (const key of ["props/tone/options/calm", "props/tone/figma/values/calm"]) want.delete(key);
    const { ops, problems } = planFigma(set, now.names, want, naming, "Button");
    expect(problems).toEqual([]);
    expect(ops.map((op) => op.op)).toEqual(["addOption", "removeOption", "defaultVariant"]);
    expect(simulate(set, ops).properties[0]).toMatchObject({ options: ["Loud"], default: "Loud" });
  });

  it("leaves Figma's default variant where it is when the facts name no default it has", () => {
    const set = build();
    const now = read(set, agreed(set));
    const want = new Map(now.facts);
    want.delete("props/size/default");
    expect(planFigma(set, now.names, want, naming, "Button")).toEqual({ ops: [], problems: [] });
    want.set("props/fullWidth/default", true).set("states/hover", true);
    expect(planFigma(set, now.names, want, naming, "Button").ops.map((op) => op.op)).toEqual(["addOption", "setDefault"]);
  });

  it("keeps the default variant in its state under a new label, and rests it when that state goes", () => {
    const drawn = () => simulate(build(), [{ op: "defaultVariant", values: { Size: "Md", State: "Disabled" } }]);
    const renamed = settle(drawn(), (want) => want.set("states/figma/values/disabled", "Off").set("props/size/default", "lg"));
    expect(renamed).toEqual([
      { op: "renameOption", property: "State", from: "Disabled", to: "Off" },
      { op: "defaultVariant", values: { Size: "Lg", State: "Off" } },
    ]);
    const gone = settle(drawn(), (want) => {
      for (const key of ["states/disabled", "states/figma/values/disabled"]) want.delete(key);
      want.set("states/hover", true).set("props/size/default", "lg");
    });
    expect(gone.at(-1)).toEqual({ op: "defaultVariant", values: { Size: "Lg", State: "Default" } });
  });

  it("names every variant property of the set when it moves the default variant", () => {
    const contract: Contract = { ...button(), states: [] };
    const id = counter("more");
    const grown = simulate(build(), [
      { op: "removeOption", property: "State", option: "Disabled" },
      { op: "addAxis", property: "SIZE", options: ["A", "B"], default: "A" },
    ], id);
    const set = simulate(grown, [{ op: "defaultVariant", values: { Size: "Md", State: "Default", SIZE: "B" } }], id);
    const now = read(set, agreed(set, contract), contract);
    expect(now.notCarried).toEqual(['SIZE: its code name "size" is already used by another prop']);
    // A state property left with one option, and a property that is not carried, keep the value they have.
    const { ops } = planFigma(set, now.names, new Map(now.facts).set("props/size/default", "lg"), naming, "Button");
    expect(ops).toEqual([{ op: "defaultVariant", values: { Size: "Lg", State: "Default", SIZE: "B" } }]);
    expect(simulate(set, ops, id).properties.filter((p) => p.kind === "VARIANT").map((p) => p.default)).toEqual(["Lg", "Default", "B"]);
  });

  it("refuses what it cannot do yet, and says so by name", () => {
    const single = simulate(null, [{ op: "create", name: "Dot", axes: [], props: [{ name: "Label", kind: "TEXT", default: "" }] }]);
    const grow = new Map(read(single).facts).set("props/size/type", "enum").set("props/size/options/sm", true);
    expect(planFigma(single, read(single).names, grow, naming, "Dot").problems[0]).toMatch(/single component/);

    const set = build();
    const bare = new Map([...read(set).facts].filter(([key]) => key.startsWith("props/children/")));
    expect(planFigma(set, read(set).names, bare, naming, "Button").problems[0]).toMatch(/last variant property/);

    const retyped = new Map(read(set).facts).set("props/fullWidth/type", "text");
    expect(planFigma(set, read(set).names, retyped, naming, "Button").problems[0]).toMatch(/"Full width"/);
  });
});

describe("a true/false prop that is drawn as a variant", () => {
  const turned = (): Contract => {
    const contract = button();
    contract.props[1]!.bindings!.figma!.kind = "VARIANT";
    return contract;
  };
  it("reads a switch a designer removed and a variant property that was added as a removal and an addition, and a rename only where the variants show it", () => {
    const set = build(turned());
    const base = agreed(set, turned());
    // The switch goes, and in the same step a property with two options comes. The variants that are left all had the switch off, and all
    // have the new property's first option: one old option left out of two proves nothing.
    const swapped = simulate(set, [{ op: "removeAxis", property: "Full width", keep: "False" }, { op: "addAxis", property: "Tone", options: ["A", "B"], default: "A" }]);
    const facts = read(swapped, base, turned()).facts;
    expect([facts.has("props/fullWidth/type"), facts.get("props/tone/type"), facts.get("props/tone/options/a"), facts.get("props/fullWidth/figma/label")]).toEqual([false, "enum", true, undefined]);
    // The true rename: both options are still there on the same variants. The label changes, and nothing else.
    const renamed = read(simulate(set, [{ op: "renameProperty", from: "Full width", to: "Wide", kind: "VARIANT" }]), base, turned()).facts;
    expect([renamed.get("props/fullWidth/figma/label"), renamed.get("props/fullWidth/type"), renamed.get("props/fullWidth/figma/kind"), renamed.has("props/wide/type")]).toEqual(["Wide", "boolean", "VARIANT", false]);
  });
  it("draws and reads a switch whose two options are a kit's own words, as the contract maps them (0258)", () => {
    const worded = turned();
    worded.props[1]!.bindings!.figma!.values = { false: "Off ✦", true: "On" };
    expect(validateContract(worded).filter((line) => line.includes("values"))).toEqual([]);
    const set = build(worded);
    expect(set.properties.find((one) => one.name === "Full width")!.options).toEqual(["Off ✦", "On"]);
    const got = read(set, agreed(set, worded), worded);
    expect([got.facts.get("props/fullWidth/type"), got.notCarried, planFigma(set, got.names, wanted(worded), naming, "Button").ops]).toEqual(["boolean", [], []]);
  });
  it("never takes what an enum carried for a switch: a prop whose type changes is a changed prop on every side", () => {
    // Size was an enum, and code makes it a true/false prop. Every enum carries VARIANT; nobody declared a switch.
    const retyped = applyFacts(button(), [{ address: "props/size/type", value: "boolean" }], naming);
    const size = retyped.props.find((prop) => prop.name === "size")!;
    expect([size.type, size.bindings!.figma!.kind]).toEqual(["boolean", "BOOLEAN"]);
    // Where the same changes declare it, it is one. A switch that was one stays one through any other change, and one that becomes an enum is an enum.
    const declared = applyFacts(button(), [{ address: "props/size/type", value: "boolean" }, { address: "props/size/figma/kind", value: "VARIANT" }], naming);
    const kept = applyFacts(turned(), [{ address: "props/fullWidth/default", value: true }], naming);
    const back = applyFacts(turned(), [{ address: "props/fullWidth/type", value: "enum" }, { address: "props/fullWidth/options/on", value: true }], naming);
    expect([declared, kept, back].map((contract, i) => contract.props.find((prop) => prop.name === (i ? "fullWidth" : "size"))!.bindings!.figma!.kind)).toEqual(["VARIANT", "VARIANT", "VARIANT"]);
    expect(back.props.find((prop) => prop.name === "fullWidth")!.type).toEqual({ enum: ["on"] });
    // 5y6-1: where the contract declares the switch and Figma still has the enum's property under its name, the plan names it: nothing
    // here turns one into the other, and a write is never promised and not sent.
    const old = build();
    const plan = planFigma(old, read(old, agreed(old), declared).names, wanted(declared), naming, "Button");
    expect([plan.ops, plan.problems]).toEqual([[], ['"Size" is a variant property with options of its own in Figma, and a true/false prop in the contract; replace it by hand in Figma']]);
    // Figma still has the enum's property and its options. It is read as the enum it is, not as the switch the contract now expects
    // under that name: there is no match, and the report can say what Figma has and what the contract says.
    const set = build();
    const figma = read(set, agreed(set), retyped).facts;
    expect([figma.get("props/size/type"), figma.get("props/size/figma/kind"), figma.get("props/size/options/md")]).toEqual(["enum", undefined, true]);
    // The other way round: the contract's switch became an enum, and Figma still has the switch's property. Its two options are read as
    // what Figma has, and the contract's new option is not among them: no match there either.
    const there = build(turned());
    const still = read(there, agreed(there, turned()), back).facts;
    expect([still.get("props/fullWidth/options/false"), still.get("props/fullWidth/options/true"), still.get("props/fullWidth/options/on")]).toEqual([true, true, undefined]);
    // A file key that is missing matches nothing: a node id counts only in a file both sides name.
    expect([sameFile("K", "K"), sameFile("K", "L"), sameFile(undefined, undefined), sameFile("", ""), sameFile(undefined, "K"), sameFile("K", undefined)]).toEqual([true, false, false, false, false, false]);
  });
  it("is built as a variant property with the options False and True, and reads back as a true/false prop of that kind", () => {
    const set = build(turned());
    expect(set.properties.map((p) => [p.name, p.kind, p.default, p.options])).toEqual([
      ["Size", "VARIANT", "Md", ["Small", "Md", "Lg"]], ["Full width", "VARIANT", "False", ["False", "True"]], ["State", "VARIANT", "Default", ["Default", "Disabled"]],
      ["Label", "TEXT", "Children", undefined],
    ]);
    expect(set.variants).toHaveLength(12);
    expect(plain(read(set, null, turned()).facts)).toEqual(plain(wanted(turned())));
    // A contract that does not know the prop yet still reads a true/false prop, not an enum with two options.
    const fresh = read(set, null, { ...button(), props: [] }).facts;
    expect(["type", "figma/kind", "default", "options/true"].map((rest) => fresh.get(`props/fullWidth/${rest}`))).toEqual(["boolean", "VARIANT", false, undefined]);
  });
  it("turns a true/false property into a variant property and back", () => {
    const to = settle(build(), (want) => want.set("props/fullWidth/figma/kind", "VARIANT"));
    expect(to.map((op) => op.op)).toEqual(["removeProperty", "addAxis"]);
    const there = build(turned());
    const now = read(there, agreed(there, turned()), turned());
    const back = planFigma(there, now.names, new Map([...now.facts, ["props/fullWidth/figma/kind", "BOOLEAN"]]), naming, "Button");
    expect([back.problems, back.ops.map((op) => op.op)]).toEqual([[], ["addProperty", "removeAxis"]]);
    expect(read(simulate(there, back.ops)).facts.get("props/fullWidth/figma/kind")).toBe("BOOLEAN");
  });
  it("never adds or removes an option of such a property, whatever a designer called them", () => {
    const renamed = simulate(build(turned()), [{ op: "renameOption", property: "Full width", from: "True", to: "On" }]);
    const now = read(renamed, null, turned());
    expect(planFigma(renamed, now.names, wanted(turned()), naming, "Button")).toEqual({ ops: [], problems: [] });
  });
});

describe("nextBase", () => {
  it("moves a fact only when the sides that can read it agree", () => {
    const set = build();
    const base = agreed(set);
    expect(base.facts["props/size/default"]).toBe("md");
    const facts = contractFacts(button(), naming);
    const changed = new Map(facts).set("props/size/default", "lg");
    const figma = read(set, base);
    const decisions = merge(new Map(Object.entries(base.facts)), { contract: { facts: changed, cant: new Map() }, code: null, figma });
    expect(nextBase(base, decisions, set, figma.names).facts["props/size/default"]).toBe("md");
  });

  it("remembers which node had which values, and which id each property had", () => {
    const set = build();
    const base = agreed(set);
    expect(Object.keys(base.figma.variants)).toHaveLength(6);
    expect(base.figma.variants[set.variants[0]!.nodeId]).toEqual({ size: "sm", "@state": "default" });
    expect(Object.keys(base.figma.props)).toEqual(["fullWidth", "children"]);
  });

  it("writes the same bytes whatever order things arrived in", () => {
    const base = agreed(build());
    const shuffled: Base = { ...base, facts: Object.fromEntries(Object.entries(base.facts).reverse()) };
    expect(formatBase(shuffled)).toBe(formatBase(base));
  });
});
