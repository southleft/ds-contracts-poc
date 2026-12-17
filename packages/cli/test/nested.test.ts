// A component inside another (0167), over the whole command, against the stand-in for Figma: which of its options it is given, and its words.
import { rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { change, contract, file, run, simFigma, withFigma } from "./run";
import { cleanup, scratch } from "./scratch";

afterAll(cleanup);
const NOTICE = `import type { ReactNode } from "react";
import { Badge } from "../Badge/Badge";
import { Button } from "../Button/Button";
import styles from "./Notice.module.css";

export interface NoticeProps {
  tone?: "calm" | "urgent";
  busy?: boolean;
  closable?: boolean;
  actionLabel: string;
  children: ReactNode;
}

export function Notice({ tone = "calm", busy = false, closable = false, actionLabel, children }: NoticeProps) {
  return (
    <div className={styles.notice}>
      <Badge tone={tone === "urgent" ? "danger" : "info"}>New</Badge>
      <p className={styles.words}>{children}</p>
      <Button variant={tone === "urgent" ? "primary" : "secondary"} size="sm" disabled={busy}>{actionLabel}</Button>
      {closable && <div className={styles.close}><Button variant="ghost" size="sm">Close</Button></div>}
    </div>
  );
}
`;
const CSS = `.notice { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-3); font-family: var(--font-family-body); }
.words { flex: 1; min-width: 0; margin: 0; font-size: var(--font-size-sm); line-height: var(--line-height-normal); color: var(--color-info-fg); }
.close { display: flex; }
`;

describe("a component inside another (0167)", () => {
  const dir = scratch({ "src/Notice/Notice.tsx": NOTICE, "src/Notice/Notice.module.css": CSS });
  withFigma(dir);
  const figma = simFigma();
  const go = (args: string) => run(dir, args, figma.link);
  const set = (name: string) => [...figma.sets.values()].find((one) => one.name === name)!;
  const instance = (values: Record<string, string>, name: string) => set("Notice").variants.find((one) => Object.entries(values).every(([key, value]) => one.values[key] === value))!.layer!.children.find((one) => one.name === name)!.instance!;

  it("is a part that names its contract, with the options it is given", async () => {
    const made = await go("generate src/Badge/Badge.tsx src/Button/Button.tsx src/Notice/Notice.tsx");
    expect(made.code).toBe(0);
    const { anatomy, when, props } = contract(dir, "notice");
    expect(anatomy!.root.parts!.badge).toEqual({ component: "ui.badge", texts: { children: "New" }, styles: { "prop:tone": "info", "prop:size": "md", width: "own", height: "own" }, bindings: { code: { selector: "span" } } });
    expect(anatomy!.root.parts!.button).toMatchObject({ component: "ui.button", texts: { children: { prop: "actionLabel" } }, styles: { "prop:variant": "secondary", "prop:size": "sm", "prop:fullWidth": "false" } });
    expect(when).toEqual([{ if: { tone: "urgent" }, set: { badge: { "prop:tone": "danger" }, button: { "prop:variant": "primary" } } }, { if: { busy: "true" }, set: { button: { state: "disabled" } } }]);
    // Its words reach no property of this set: the instance's own stands in Figma's panel.
    expect(props.find((prop) => prop.name === "actionLabel")).toMatchObject({ only: "code", default: "Action label" });
  });

  it("is drawn as an instance of the other set, and all agree", async () => {
    const drawn = await go("sync --apply");
    expect([drawn.code, drawn.text.includes("3 components: all in agreement")]).toEqual([0, true]);
    expect(instance({ Tone: "Urgent", Busy: "True" }, "button")).toEqual({ of: set("Button").nodeId, properties: { Variant: "Primary", Size: "Sm", "Full width": "False", State: "Disabled", Children: "Action label", "Aria label": "" }, own: ["width", "height", "color"] });
    const status = await go("status");
    expect([status.code, status.text.includes("Notice: 0 differ")]).toEqual([0, true]);
  });

  it("given another option in code, is told the same in Figma, and nothing else is written", async () => {
    change(dir, "src/Notice/Notice.tsx", 'size="sm" disabled', 'size="md" disabled');
    const before = figma.applied.length;
    const done = await go("sync --apply");
    expect([done.code, instance({ Tone: "Calm" }, "button").properties.Size, instance({ Tone: "Calm" }, "badge").properties.Size]).toEqual([0, "Md", "Md"]);
    const ops = figma.applied.slice(before).flatMap((one) => one.ops);
    expect(ops).toMatchObject([{ op: "look" }]);
    expect(ops.flatMap((op) => (op.op === "look" ? op.variants.flatMap((one) => one.layers) : []))).toEqual(Array(4).fill({ path: ["button"], instance: { of: set("Button").nodeId, properties: { Size: "Md" } } }));
  });

  it("given another option by a designer, changes the contract, and code is left to a person by the component's name", async () => {
    for (const one of set("Notice").variants.filter((each) => each.values.Tone === "Calm")) one.layer!.children.find((child) => child.name === "button")!.instance!.properties.Variant = "Ghost";
    const done = await go("sync --apply");
    expect(contract(dir, "notice").anatomy!.root.parts!.button!.styles!["prop:variant"]).toBe("ghost");
    expect([done.code, done.text.includes("By hand: src/Notice/Notice.tsx: give Button (button) another variant: from secondary to ghost (tone=calm)")]).toEqual([1, true]);
    change(dir, "src/Notice/Notice.tsx", '"primary" : "secondary"', '"primary" : "ghost"');
    expect((await go("sync --apply")).code).toBe(0);
  });

  it("is written into a new component as the component it is, with its import and what decides each option", async () => {
    // The set stays, and the contract is made from it: as if a designer had put the Button and the Badge into it.
    rmSync(path.join(dir, "src/Notice"), { recursive: true });
    rmSync(path.join(dir, "contracts/notice.contract.json"));
    rmSync(path.join(dir, "contracts/.base/notice.json"));
    const setup = JSON.parse(file(dir, "dsc.config.json"));
    writeFileSync(path.join(dir, "dsc.config.json"), JSON.stringify({ ...setup, code: { ...setup.code, create: { template: "component.template", file: "src/{Name}/{Name}.tsx", box: "div", text: "span", styles: "src/{Name}/{Name}.module.css" } } }));
    await go("generate --from figma");
    const done = await go("sync --apply");
    const made = file(dir, "src/Notice/Notice.tsx");
    expect(made).toContain('import { Badge } from "../Badge/Badge";\nimport { Button } from "../Button/Button";\nimport styles from "./Notice.module.css";\n');
    expect(made).toContain('<Badge tone={tone === "urgent" ? "danger" : "info"}>New</Badge>');
    expect(made).toContain('<Button variant={tone === "urgent" ? "primary" : "ghost"} disabled={busy}>Action label</Button>');
    expect(made).toContain('<Button variant="ghost" size="sm">Close</Button>');
    expect([done.code, done.text.includes("3 components: all in agreement"), done.text.includes("; 0 left By hand")]).toEqual([0, true, true]);
  });
});
