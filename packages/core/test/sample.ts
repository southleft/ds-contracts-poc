import type { Contract, Naming, Value } from "../src/index";
import type { Reading } from "../src/index";

export const naming: Naming = { labelCase: "sentence", stateProperty: "State", stateDefault: "Default" };

export function button(): Contract {
  return {
    contract: 1,
    id: "ui.button",
    name: "Button",
    bindings: { code: { file: "src/Button/Button.tsx", export: "Button" } },
    props: [
      {
        name: "size",
        type: { enum: ["sm", "md", "lg"] },
        default: "md",
        bindings: { figma: { kind: "VARIANT", property: "Size", values: { sm: "Small" } }, code: { prop: "size" } },
      },
      {
        name: "fullWidth",
        type: "boolean",
        default: false,
        bindings: { figma: { kind: "BOOLEAN", property: "Full width" }, code: { prop: "fullWidth" } },
      },
      {
        name: "children",
        type: "text",
        default: "Children",
        bindings: { figma: { kind: "TEXT", property: "Label" }, code: { prop: "children" } },
      },
    ],
    states: ["disabled"],
  };
}

export function reading(facts: Record<string, Value>, cant: Record<string, string> = {}): Reading {
  return { facts: new Map(Object.entries(facts)), cant: new Map(Object.entries(cant)) };
}

export const plain = (facts: Map<string, Value>) => Object.fromEntries(facts);
