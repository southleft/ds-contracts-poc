// A prop that takes another component (0168), over the whole command, against the stand-in for Figma: an icon that is swapped, a slot that is filled.
import { rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { contract, file, run, simFigma, withFigma } from "./run";
import { cleanup, scratch } from "./scratch";

afterAll(cleanup);
const PANEL = `import type { ComponentType, ReactNode } from "react";
import styles from "./Panel.module.css";

export interface PanelProps {
  tone?: "calm" | "urgent";
  mark?: ReactNode;
  action?: ComponentType<{ className?: string }>;
  children: ReactNode;
}

export function Panel({ tone = "calm", mark, action: Action, children }: PanelProps) {
  return (
    <div className={[styles.panel, styles[tone]].join(" ")}>
      {mark && <span className={styles.mark}>{mark}</span>}
      <p className={styles.words}>{children}</p>
      {Action && <Action />}
    </div>
  );
}
`;
const CSS = `.panel { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-3); font-family: var(--font-family-body); }
.calm { background: var(--color-info-bg); }
.urgent { background: var(--color-danger-bg); }
.mark { display: flex; }
.words { flex: 1; min-width: 0; margin: 0; font-size: var(--font-size-sm); line-height: var(--line-height-normal); color: var(--color-info-fg); }
`;
const setup = (dir: string, more: object) => {
  const now = JSON.parse(file(dir, "dsc.config.json"));
  writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...now, code: { ...now.code, ...more } }));
};

describe("a prop that takes another component (0168)", () => {
  const dir = scratch({ "src/Panel/Panel.tsx": PANEL, "src/Panel/Panel.module.css": CSS });
  withFigma(dir);
  const figma = simFigma();
  const go = (args: string) => run(dir, args, figma.link);
  const set = (name: string) => [...figma.sets.values()].find((one) => one.name === name)!;

  it("stops where no contract has the id a slot names", async () => {
    setup(dir, { slots: { mark: "ui.nothing" } });
    const made = await go("generate src/Panel/Panel.tsx");
    expect([made.code, made.text.includes('mark is shown with "ui.nothing"')]).toEqual([1, true]);
  });

  it("is a prop with a slot for its type, and a part that says which prop it comes through", async () => {
    setup(dir, { slots: { mark: "ui.badge", "src/Panel/Panel.tsx:action": "ui.button" } });
    const made = await go("generate src/Badge/Badge.tsx src/Button/Button.tsx src/Panel/Panel.tsx");
    expect(made.code).toBe(0);
    const { anatomy, props } = contract(dir, "panel");
    expect(props.filter((prop) => typeof prop.type === "object" && "slot" in prop.type)).toMatchObject([{ name: "mark", type: { slot: "ui.badge" }, default: false }, { name: "action", type: { slot: "ui.button" }, default: false }]);
    expect(anatomy!.root.parts!.button).toMatchObject({ component: "ui.button", slot: "action", visible: { prop: "action" } });
    const [, box] = Object.entries(anatomy!.root.parts!).find(([, part]) => part.visible?.prop === "mark")!;
    expect(box.parts).toMatchObject({ badge: { component: "ui.badge", slot: "mark" } });
  });

  it("is drawn as a switch and an instance swap, and all agree", async () => {
    const drawn = await go("sync --apply");
    expect([drawn.code, drawn.text.includes("3 components: all in agreement")]).toEqual([0, true]);
    expect(set("Panel").properties.map((one) => [one.name, one.kind])).toEqual([["Tone", "VARIANT"], ["Mark", "BOOLEAN"], ["Action", "BOOLEAN"], ["Children", "TEXT"], ["Mark swap", "INSTANCE_SWAP"], ["Action swap", "INSTANCE_SWAP"]]);
    for (const { layer } of set("Panel").variants) expect(layer!.children.find((one) => one.name === "button")).toMatchObject({ visibleProperty: "Action", swapProperty: "Action swap" });
    const status = await go("status");
    expect([status.code, status.text.includes("Panel: 0 differ"), status.text.includes("instance-swap")]).toEqual([0, true, false]);
  });

  it("from a designer's set, is written into a new component as a prop that takes an element", async () => {
    rmSync(path.join(dir, "src/Panel"), { recursive: true });
    rmSync(path.join(dir, "contracts/panel.contract.json"));
    rmSync(path.join(dir, "contracts/.base/panel.json"));
    setup(dir, { slots: undefined, create: { template: "component.template", file: "src/{Name}/{Name}.tsx", box: "div", text: "span", styles: "src/{Name}/{Name}.module.css" } });
    await go("generate --from figma");
    expect(contract(dir, "panel").props.find((prop) => prop.name === "mark")).toMatchObject({ type: { slot: "ui.badge" } });
    const done = await go("sync --apply");
    const made = file(dir, "src/Panel/Panel.tsx");
    expect(made).toContain('mark?: import("react").ReactNode;');
    expect(made).toContain("{mark}");
    expect(made).not.toContain("<Badge");
    expect([done.code, done.text.includes("3 components: all in agreement"), done.text.includes("; 0 left By hand")]).toEqual([0, true, true]);
  });

  it("renamed in code, is asked about by its name, as any prop", async () => {
    writeFileSync(path.join(dir, "src/Panel/Panel.tsx"), file(dir, "src/Panel/Panel.tsx").replaceAll("action", "deed"));
    const status = await go("status");
    expect([status.code, /action/.test(status.text.split("Needs attention")[1] ?? "")]).toEqual([1, true]);
  });
});

const PLUS = `export interface PlusProps {
  className?: string;
}

export function Plus({ className }: PlusProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M8 3v10M3 8h10" />
    </svg>
  );
}
`;
const KEY = `import type { ReactNode } from "react";
import styles from "./Key.module.css";

export interface KeyProps {
  tone?: "plain" | "strong";
  icon?: ReactNode;
  children: ReactNode;
}

export function Key({ tone = "plain", icon, children }: KeyProps) {
  return (
    <div className={[styles.key, styles[tone]].join(" ")}>
      {icon}
      <span className={styles.words}>{children}</span>
    </div>
  );
}
`;
const KEYS = `.key { display: inline-flex; align-items: center; gap: var(--space-2); font-family: var(--font-family-body); font-size: var(--font-size-sm); line-height: var(--line-height-normal); }
.plain { color: #000000; }
.strong { color: var(--color-danger-fg); }
.strong svg { width: 20px; height: 20px; }
`;

describe("a slot of Figma's own (0248)", () => {
  const dir = scratch({ "src/Panel/Panel.tsx": PANEL, "src/Panel/Panel.module.css": CSS });
  withFigma(dir);
  const figma = simFigma();
  const go = (args: string) => run(dir, args, figma.link);
  const panel = () => [...figma.sets.values()].find((one) => one.name === "Panel")!;

  it("is drawn where the contract says, read back, and agrees", async () => {
    setup(dir, { slots: { mark: "ui.badge" } });
    expect((await go("generate src/Badge/Badge.tsx src/Panel/Panel.tsx")).code).toBe(0);
    const at = path.join(dir, "contracts/panel.contract.json");
    const it = JSON.parse(file(dir, "contracts/panel.contract.json"));
    const mark = it.props.find((prop: { name: string }) => prop.name === "mark");
    mark.bindings = { ...mark.bindings, figma: { ...mark.bindings?.figma, open: true } };
    writeFileSync(at, JSON.stringify(it));
    const drawn = await go("sync --apply");
    expect([drawn.code, drawn.text.includes("2 components: all in agreement")]).toEqual([0, true]);
    expect(panel().properties.map((one) => [one.name, one.kind])).toEqual([["Tone", "VARIANT"], ["Mark", "BOOLEAN"], ["Children", "TEXT"], ["Mark slot", "SLOT"]]);
    const status = await go("status");
    expect([status.code, status.text.includes("Panel: 0 differ"), status.text.includes("slot property")]).toEqual([0, true, false]);
    // A contract made from the set has the slot as Figma's own.
    rmSync(at);
    rmSync(path.join(dir, "contracts/.base/panel.json"));
    await go("generate --from figma");
    expect(contract(dir, "panel").props.find((prop) => prop.name === "mark")).toMatchObject({ type: { slot: "ui.badge" }, bindings: { figma: { open: true } } });
  });
});

describe("the room beside a part that a prop shows (0171)", () => {
  const CHIP = `import styles from "./Chip.module.css";

export interface ChipProps {
  tone?: "plain" | "strong";
  pinned?: boolean;
  closable?: boolean;
  label: string;
}

export function Chip({ tone = "plain", pinned = false, closable = false, label }: ChipProps) {
  return (
    <div className={[styles.chip, styles[tone]].join(" ")}>
      {pinned && <svg className={styles.pin} viewBox="0 0 8 8" width="8" height="8"><circle cx="4" cy="4" r="4" /></svg>}
      <span className={styles.label}>{label}</span>
      {closable && <svg className={styles.close} viewBox="0 0 10 10" width="10" height="10"><rect width="10" height="2" /></svg>}
    </div>
  );
}
`;
  const sheet = (close: string) => `.chip { display: inline-flex; align-items: center; justify-content: space-between; padding: 4px; font-family: var(--font-family-body); font-size: var(--font-size-sm); }
.strong { background: var(--color-info-bg); }
.pin { margin-right: 6px; }
.close { margin-left: ${close}; }
`;
  const read = async (close: string) => {
    const dir = scratch({ "src/Chip/Chip.tsx": CHIP, "src/Chip/Chip.module.css": sheet(close) });
    withFigma(dir);
    const figma = simFigma();
    const made = await run(dir, "generate src/Chip/Chip.tsx", figma.link);
    expect(made.code).toBe(0);
    return { dir, figma, made, along: contract(dir, "chip").anatomy!.root.styles!["justify-content"], gap: contract(dir, "chip").anatomy!.root.styles!.gap, when: JSON.stringify(contract(dir, "chip").when ?? []) };
  };

  it("is the gap of the box, though without the part there is nothing to stand apart from", async () => {
    const { dir, figma, made, along, gap, when } = await read("6px");
    // It is as wide as what is in it, so there is nothing to share out between its items: they stand at their gap.
    expect([along, gap, when.includes("gap"), made.text.includes("changes gap")]).toEqual(["flex-start", "6px", false, false]);
    expect((await run(dir, "sync --apply", figma.link)).code).toBe(0);
    expect([...figma.sets.values()][0]!.variants.map(({ layer }) => layer!.values.gap)).toEqual([6, 6]);
    expect((await run(dir, "status", figma.link)).code).toBe(0);
  });

  it("is written with the alignment that ends an automatic gap in Figma", async () => {
    const styles = (along: string) => `.chip { display: flex; width: 200px; justify-content: ${along}; gap: 6px; font-family: var(--font-family-body); font-size: var(--font-size-sm); }
.strong { background: var(--color-info-bg); }
`;
    const dir = scratch({ "src/Chip/Chip.tsx": CHIP, "src/Chip/Chip.module.css": styles("space-between") });
    withFigma(dir);
    const figma = simFigma();
    await run(dir, "generate src/Chip/Chip.tsx", figma.link);
    const first = await run(dir, "sync --apply", figma.link);
    expect([first.code, first.text.includes("Figma: its gap is automatic")]).toEqual([0, true]);
    writeFileSync(path.join(dir, "src/Chip/Chip.module.css"), styles("flex-end"));
    const turned = await run(dir, "sync --apply", figma.link);
    expect([turned.code, turned.text.includes("Conflict")]).toEqual([0, false]);
    expect([...figma.sets.values()][0]!.variants.map(({ layer }) => [layer!.values.justify, layer!.values.gap])).toEqual([["flex-end", 6], ["flex-end", 6]]);
  });

  it("stays a line where two such parts leave other rooms", async () => {
    const { made, along, gap } = await read("2px");
    expect([along, gap, made.text.includes("pinned: it changes gap of root")]).toEqual(["space-between", undefined, true]);
  });
});

describe("an icon in a slot (0169)", () => {
  const dir = scratch({ "src/Plus/Plus.tsx": PLUS, "src/Key/Key.tsx": KEY, "src/Key/Key.module.css": KEYS });
  withFigma(dir);
  const figma = simFigma();
  setup(dir, { slots: { icon: "ui.plus" } });

  it("has the color around it, and the size it is given", async () => {
    const made = await run(dir, "generate src/Plus/Plus.tsx src/Key/Key.tsx", figma.link);
    expect(made.code).toBe(0);
    expect(contract(dir, "plus").anatomy!.root).toMatchObject({ styles: { width: "16px", height: "16px" }, parts: { svg: { styles: { color: "#000000", width: "fill", height: "fill" } } } });
    const { anatomy, when } = contract(dir, "key");
    expect(anatomy!.root.parts!.plus).toMatchObject({ component: "ui.plus", slot: "icon", styles: { color: "own", width: "own", height: "own" } });
    expect(when).toEqual([expect.objectContaining({ if: { tone: "strong" }, set: expect.objectContaining({ plus: { color: "{color-danger-fg}", width: "20px", height: "20px" } }) })]);
    const drawn = await run(dir, "sync --apply", figma.link);
    expect([drawn.code, drawn.text.includes("2 components: all in agreement")]).toEqual([0, true]);
    const icons = [...figma.sets.values()].find((one) => one.name === "Key")!.variants.map(({ layer }) => layer!.children.find((one) => one.name === "plus")!);
    expect(icons.map((one) => [one.instance!.own, one.values.width, "color" in one.bound])).toEqual([[["width", "height", "color"], "own", false], [[], 20, true]]);
    const status = await run(dir, "status", figma.link);
    expect([status.code, status.text.includes("Key: 0 differ")]).toEqual([0, true]);
    // A designer shows it at first. Code shows what it is given, and is not written to (0171).
    const set = [...figma.sets.values()].find((one) => one.name === "Key")!;
    set.properties.find((one) => one.kind === "BOOLEAN")!.default = true;
    const turned = await run(dir, "sync --apply", figma.link);
    expect([turned.code, contract(dir, "key").props.find((prop) => prop.name === "icon")!.default, file(dir, "src/Key/Key.tsx")]).toEqual([0, true, KEY]);
    expect((await run(dir, "status", figma.link)).code).toBe(0);
  });
});

describe("what is in the slot of a component in another (0201)", () => {
  const BAR = `import { Key } from "../Key/Key";
import { Minus } from "../Minus/Minus";
import { Plus } from "../Plus/Plus";
import styles from "./Bar.module.css";

export interface BarProps {
  mood?: "more" | "less" | "bare";
}

export function Bar({ mood = "more" }: BarProps) {
  return (
    <div className={styles.bar}>
      <Key icon={mood === "more" ? <Plus /> : mood === "less" ? <Minus /> : null}>Amount</Key>
    </div>
  );
}
`;
  const dir = scratch({
    "src/Plus/Plus.tsx": PLUS, "src/Minus/Minus.tsx": PLUS.replaceAll("Plus", "Minus").replace("M8 3v10M3 8h10", "M3 8h10"), "src/Key/Key.tsx": KEY, "src/Key/Key.module.css": KEYS,
    "src/Bar/Bar.tsx": BAR, "src/Bar/Bar.module.css": ".bar { display: flex; padding: var(--space-2); }\n",
  });
  withFigma(dir);
  const figma = simFigma();
  setup(dir, { slots: { icon: "ui.plus" } });
  const go = (args: string) => run(dir, args, figma.link);
  const set = (name: string) => [...figma.sets.values()].find((one) => one.name === name)!;
  const keys = () => set("Bar").variants.map(({ layer }) => layer!.children.find((one) => one.name === "key")!.instance!).map(({ properties, swaps }) => [properties.Icon, swaps && Object.values(swaps)[0]]);

  it("is read from code, drawn as the instance's swap, and agrees", async () => {
    const made = await go("generate src/Plus/Plus.tsx src/Minus/Minus.tsx src/Key/Key.tsx src/Bar/Bar.tsx");
    expect(made.code).toBe(0);
    const { anatomy, when } = contract(dir, "bar");
    expect(anatomy!.root.parts!.key).toMatchObject({ component: "ui.key", texts: { children: "Amount" }, styles: { "prop:icon": "true" } });
    expect(when).toEqual([{ if: { mood: "less" }, set: { key: { "prop:icon": "ui.minus" } } }, { if: { mood: "bare" }, set: { key: { "prop:icon": "false" } } }]);
    const drawn = await go("sync --apply");
    expect([drawn.code, drawn.text.includes("4 components: all in agreement")]).toEqual([0, true]);
    expect(keys()).toEqual([[true, set("Plus").nodeId], [true, set("Minus").nodeId], [false, undefined]]);
    const status = await go("status");
    expect([status.code, status.text.includes("Bar: 0 differ"), status.text.includes("it is given elements")]).toEqual([0, true, false]);
  });

  it("is a designer's to change: the contract has it, and code is told by hand", async () => {
    Object.assign(set("Bar").variants[0]!.layer!.children[0]!.instance!, { swaps: { [Object.keys(set("Bar").variants[0]!.layer!.children[0]!.instance!.swaps!)[0]!]: set("Minus").nodeId } });
    const turned = await go("sync --apply");
    expect([turned.code, contract(dir, "bar").anatomy!.root.parts!.key!.styles!["prop:icon"]]).toEqual([1, "ui.minus"]);
    expect(turned.text).toContain("By hand");
  });

  it("is written into a new component as the element", async () => {
    for (const gone of ["src/Bar", "contracts/bar.contract.json", "contracts/.base/bar.json"]) rmSync(path.join(dir, gone), { recursive: true });
    setup(dir, { slots: { icon: "ui.plus" }, create: { template: "component.template", file: "src/{Name}/{Name}.tsx", box: "div", text: "span", styles: "src/{Name}/{Name}.module.css" } });
    await go("generate --from figma");
    const done = await go("sync --apply");
    const made = file(dir, "src/Bar/Bar.tsx");
    expect(made).toContain('import { Minus } from "../Minus/Minus";');
    expect(made).toContain('<Key icon={mood === "bare" ? undefined : <Minus />}>Amount</Key>');
    expect([done.code, done.text.includes("4 components: all in agreement")]).toEqual([0, true]);
  });
});
