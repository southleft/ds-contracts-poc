import { afterAll, describe, expect, it } from "vitest";
import { loadProject, readComponent } from "../src/react/read-props";
import { cleanup, fixture, scratch } from "./scratch";

afterAll(cleanup);
const FUNCTION = "a function, which only code can express";

describe("readComponent on the fixture", () => {
  const project = loadProject(fixture, "tsconfig.json");

  it("reads Button's own props, options in the order written, and defaults", () => {
    const button = readComponent(project, "src/Button/Button.tsx");
    expect(button.exportName).toBe("Button");
    expect(button.props).toEqual([
      { name: "variant", type: "enum", options: ["primary", "secondary", "ghost"], default: "primary", optional: true },
      { name: "size", type: "enum", options: ["sm", "md", "lg"], default: "md", optional: true },
      { name: "disabled", type: "boolean", default: false, optional: true },
      { name: "fullWidth", type: "boolean", default: false, optional: true },
      { name: "aria-label", type: "text", optional: true },
      { name: "children", type: "text", optional: false },
    ]);
    expect(button.notCarried).toEqual([{ name: "onClick", reason: FUNCTION }]);
    expect(button.inherited).toBe(0);
  });

  it("follows a type alias to its options", () => {
    const badge = readComponent(project, "src/Badge/Badge.tsx");
    expect(badge.props.map((p) => [p.name, p.options, p.default])).toEqual([
      ["tone", ["neutral", "info", "success", "warning", "danger"], "neutral"],
      ["size", ["sm", "md"], "md"],
      ["children", undefined, undefined],
    ]);
  });

  it("reads through forwardRef, and counts what React adds instead of listing it", () => {
    const toast = readComponent(project, "src/Toast/Toast.tsx");
    expect(toast.props.map((p) => [p.name, p.type, p.default, p.optional])).toEqual([
      ["tone", "enum", "neutral", true],
      ["title", "text", undefined, false],
      ["description", "text", undefined, true],
      ["actionLabel", "text", undefined, true],
    ]);
    expect(toast.notCarried.map((n) => n.name)).toEqual(["onAction", "onClose"]);
    expect(toast.inherited).toBe(2);
  });

  it("says plainly when a file or an export is not a component it can read", () => {
    expect(() => readComponent(project, "src/Button/Button.tsx", "Nope")).toThrow('src/Button/Button.tsx: no export named "Nope"');
    expect(() => readComponent(project, "src/index.ts")).toThrow('no export named "index" and no default export');
    expect(() => readComponent(project, "src/Missing.tsx")).toThrow("src/Missing.tsx: not part of the TypeScript project");
    // A tsconfig that only names other projects, as a new Vite project has: the line names them.
    const split = scratch({ "tsconfig.json": '{ "files": [], "references": [{ "path": "./tsconfig.app.json" }, { "path": "./tsconfig.node.json" }] }', "tsconfig.app.json": '{ "compilerOptions": { "composite": true, "jsx": "react-jsx" }, "include": ["src"] }', "tsconfig.node.json": '{ "compilerOptions": { "composite": true }, "include": ["vite.config.ts"] }', "src/A.tsx": "export const A = () => <i />;\n" });
    expect(() => readComponent(loadProject(split, "tsconfig.json"), "src/A.tsx")).toThrow("src/A.tsx: not part of the TypeScript project (tsconfig.json). tsconfig.json names other projects (tsconfig.app.json, tsconfig.node.json): set code.tsconfig in dsc.config.json to the one this file is in");
  });
});

describe("readComponent on other ways of writing a component", () => {
  const dir = scratch({
    "src/edge/Arrow.tsx": `import type { ReactNode } from "react";
interface ArrowProps {
  size?: "sm" | "md";
  icon?: ReactNode;
  count?: number;
  open?: boolean;
  label: string;
  style?: { color: string };
  kind?: "a" | (string & {});
  mode?: "x" | "y";
  state?: "" | "warn" | "bad";
  align?: "left" | "inherit" | "initial" | "unset" | "right";
  valid?: boolean | null;
  checked?: boolean | "indeterminate";
  pressed?: boolean | "mixed";
}
const fallback: "x" | "y" = "x";
export const Arrow = (props: ArrowProps) => {
  const { size = "md", label, mode = fallback, valid = null, pressed = false } = props;
  return <span data-size={size} data-mode={mode}>{label}</span>;
};
`,
    "src/edge/Reffed.tsx": `interface ReffedProps {
  label?: string;
  /** A system that types its components for any element declares these among its own props. */
  ref?: string;
  key?: string;
}
export function Reffed({ label = "" }: ReffedProps) {
  return <button>{label}</button>;
}
`,
    "src/edge/Cut.tsx": `type All = "sm" | "md" | "lg" | "xl";
export function Cut({ size }: { size?: Exclude<All, "xl"> }) {
  return <span data-size={size} />;
}
`,
    "src/edge/Sized.tsx": `type Size = "1" | "2" | "3";
type At<T> = T | { initial?: T; sm?: T; md?: T };
interface SizedProps {
  size?: At<Size>;
  tone?: "a" | "b" | { wide?: "b" | "a" };
  gap?: "1" | "2" | { sm?: "1" | "9" };
  pad?: string | { sm?: string };
  flag?: boolean | { sm?: boolean };
  list?: "x" | "y" | ("x" | "y")[];
  deep?: Deep<"p" | "q">;
  mixed?: "x" | ("a" | "b")[];
}
type Deep<V> = V | Array<V | null> | { [K in "base" | "sm" | "md" | "lg" | "xl" | "_hover" | "_dark" | "_focus"]?: Deep<V> };
export function Sized({ size, tone = "b" }: SizedProps) {
  return <span data-size={typeof size === "string" ? size : undefined} data-tone={typeof tone === "string" ? tone : undefined} />;
}
`,
    "src/edge/Wrapped.tsx": `import { memo } from "react";
import type { ButtonHTMLAttributes } from "react";
interface WrappedProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: "calm" | "loud";
}
function Inner({ tone = "calm", ...rest }: WrappedProps) {
  return <button data-tone={tone} {...rest} />;
}
export default memo(Inner);
`,
    "src/edge/Klass.tsx": `import { Component } from "react";
export class Klass extends Component<{ open?: boolean }> {
  render() {
    return null;
  }
}
`,
    "src/edge/Plain.ts": "export const Plain = 3;\n",
    // A component that takes another element through "as": its type has a generic call signature first, then the plain one.
    "src/edge/Poly.tsx": `import * as React from "react";
type Merge<A, B> = Omit<A, keyof B> & B;
interface Polymorphic<E extends keyof React.JSX.IntrinsicElements, Own> extends React.ForwardRefExoticComponent<Merge<React.ComponentPropsWithRef<E>, Own & { as?: E }>> {
  <As = E>(props: As extends "" ? { as: keyof React.JSX.IntrinsicElements } : As extends React.ComponentType<infer P> ? Merge<P, Own & { as: As }> : As extends keyof React.JSX.IntrinsicElements ? Merge<React.JSX.IntrinsicElements[As], Own & { as: As }> : never): React.ReactElement | null;
}
export type PolyProps = { tone?: "plain" | "loud"; size?: "small" | "large" };
const Poly = React.forwardRef(function Poly({ as: Component = "span", tone = "plain", size = "small", ...rest }, ref) {
  return <Component ref={ref} data-tone={tone} data-size={size} {...rest} />;
}) as Polymorphic<"span", PolyProps>;
export default Poly;
`,
    // The same through a generic signature alone: TypeScript gives children the type any there.
    "src/edge/Loose.tsx": `import * as React from "react";
type Spread<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
type Props<As extends React.ElementType, Default extends React.ElementType, Own> = Spread<React.ComponentPropsWithRef<React.ElementType extends As ? Default : As>, "as"> & Spread<Own, "as"> & { as?: As };
type Own = { quiet?: boolean; data?: any };
type Fixed = <T, P = object>(render: (props: P, ref: React.Ref<T>) => React.ReactNode) => (props: P & React.RefAttributes<T>) => React.ReactNode;
const Unwrapped = <As extends React.ElementType = "a">(props: Props<As, "a", Own>, ref: React.ForwardedRef<unknown>) => {
  const { as: Component = "a", quiet = false, data, ...rest } = props;
  return React.createElement(Component, { ...rest, ref, "data-quiet": quiet });
};
export const Loose = (React.forwardRef as Fixed)(Unwrapped);
`,
    "src/edge/Either.tsx": `type EitherProps = { kind: "link"; href: string; size?: "sm" } | { kind: "button"; pressed?: boolean } | { kind: "button"; size?: number };
export function Either(props: EitherProps) {
  return <i data-kind={props.kind} />;
}
`,
    "src/edge/Broken.tsx": `import type { Tone } from "./nowhere";
export function Broken({ tone, label }: { tone?: Tone; label?: string }) {
  return <span data-tone={tone}>{label}</span>;
}
`,
  });
  const project = loadProject(dir, "tsconfig.json");

  it("reads an arrow function that takes its props apart in the body", () => {
    const arrow = readComponent(project, "src/edge/Arrow.tsx");
    expect(arrow.props).toEqual([
      { name: "size", type: "enum", options: ["sm", "md"], default: "md", optional: true },
      // What React can show, given as a prop of its own, is content like children (0068).
      { name: "icon", type: "text", optional: true },
      // No default written: false, and left out of a mount at rest (0121).
      { name: "open", type: "boolean", default: false, optional: true, absent: true },
      { name: "label", type: "text", optional: false },
      // Its words, or any other text: a choice of the words (0109).
      { name: "kind", type: "enum", options: ["a"], optional: true },
      { name: "mode", type: "enum", options: ["x", "y"], optional: true },
      // An empty word among its words is no option: the prop left out (0120).
      { name: "state", type: "enum", options: ["warn", "bad"], optional: true },
      // A default of null is no default (0129): false, and left out of a mount at rest.
      { name: "valid", type: "boolean", default: false, optional: true, absent: true },
      // True, false or a word: a choice of the three, true and false given as such (0253). A default false is the option "false".
      { name: "checked", type: "enum", options: ["false", "true", "indeterminate"], switched: true, optional: true },
      { name: "pressed", type: "enum", options: ["false", "true", "mixed"], switched: true, default: "false", optional: true },
    ]);
    expect(arrow.notCarried).toEqual([
      { name: "count", reason: "a number" },
      { name: "style", reason: "an object or mixed type" },
      { name: "kind", reason: "it also takes any other text, which is not carried" },
      // A choice with the three words every CSS property takes is a style handed through (0109).
      { name: "align", reason: "a CSS property handed through, which only code can express" },
    ]);
  });

  it("never takes ref or key for a prop: they are React's own, and a text given for one stops the render", () => {
    const reffed = readComponent(project, "src/edge/Reffed.tsx");
    expect(reffed.props).toEqual([{ name: "label", type: "text", default: "", optional: true }]);
    // A text that is no words by default is read with sample words, and the report says so (0106).
    expect(reffed.notCarried).toEqual([
      { name: "label", reason: "no words by default in code, so its look is read with sample words: with no words the component can look different" },
      { name: "ref", reason: "React's own, which is no prop of the component" },
      { name: "key", reason: "React's own, which is no prop of the component" },
    ]);
  });

  it("does not carry a prop the setup file names as an attribute, whatever it takes (0063)", () => {
    const named = readComponent(project, "src/edge/Reffed.tsx", undefined, [], ["label", "nowhere"]);
    expect([named.props, named.notCarried[0]]).toEqual([[], { name: "label", reason: "an attribute (code.attributes in the setup file), which only code can express" }]);
    const sized = readComponent(project, "src/edge/Sized.tsx", undefined, [], ["size"]);
    expect([sized.props.map((prop) => prop.name), sized.notCarried[0]]).toEqual([["tone", "list", "deep"], { name: "size", reason: "an attribute (code.attributes in the setup file), which only code can express" }]);
    // Named with a component's file, it is an attribute of that component alone (0133).
    const own = readComponent(project, "src/edge/Sized.tsx", undefined, [], ["src/edge/Sized.tsx:size"]);
    const other = readComponent(project, "src/edge/Sized.tsx", undefined, [], ["src/edge/Reffed.tsx:size"]);
    expect([own.props.map((prop) => prop.name), own.notCarried[0]?.name, other.props.map((prop) => prop.name).includes("size")]).toEqual([["tone", "list", "deep"], "size", true]);
  });

  it("reads a prop that takes one of its options, or a table of them, as a choice of those options, and says the table is not carried (0060)", () => {
    const sized = readComponent(project, "src/edge/Sized.tsx");
    expect(sized.props).toEqual([
      { name: "size", type: "enum", options: ["1", "2", "3"], optional: true },
      { name: "tone", type: "enum", options: ["a", "b"], default: "b", optional: true },
      { name: "list", type: "enum", options: ["x", "y"], optional: true },
      { name: "deep", type: "enum", options: ["p", "q"], optional: true },
    ]);
    // A table that takes a word the prop does not, any text or true/false, and a list of other words: as before.
    // A list of its own words, and a table whose keys take a word, a list or a table again, leave it a choice (0136).
    expect(sized.notCarried).toEqual([
      { name: "size", reason: "it also takes a table of its options (initial, md, sm), and the table is not carried" },
      { name: "tone", reason: "it also takes a table of its options (wide), and the table is not carried" },
      { name: "gap", reason: "an object or mixed type" },
      { name: "pad", reason: "content other than children" },
      { name: "flag", reason: "an object or mixed type" },
      { name: "list", reason: "it also takes a list of its options, and the list is not carried" },
      { name: "deep", reason: "it also takes a list and a table of its options (_dark, _focus, _hover, base, lg, md and 2 more), and they are not carried" },
      { name: "mixed", reason: "an object or mixed type" },
    ]);
  });

  it("gives options whose order is not written out (a type made by another) by the alphabet: TypeScript's own order changes with what else was read", () => {
    expect(readComponent(project, "src/edge/Cut.tsx").props.map((p) => [p.name, p.options])).toEqual([["size", ["lg", "md", "sm"]]]);
  });
  it("reads a default export wrapped in memo, and a DOM prop only when asked to keep it", () => {
    const plain = readComponent(project, "src/edge/Wrapped.tsx");
    expect(plain.exportName).toBe("default");
    expect(plain.props).toEqual([{ name: "tone", type: "enum", options: ["calm", "loud"], default: "calm", optional: true }]);
    expect(plain.inherited).toBeGreaterThan(100);
    const kept = readComponent(project, "src/edge/Wrapped.tsx", undefined, ["disabled"]);
    expect(kept.props.map((p) => p.name).sort()).toEqual(["disabled", "tone"]);
    expect(kept.inherited).toBe(plain.inherited - 1);
  });

  it("reads a prop that only some shapes of a union props type have as one that may be left out, and says so (0069)", () => {
    const either = readComponent(project, "src/edge/Either.tsx");
    expect(either.props).toEqual([
      { name: "kind", type: "enum", options: ["button", "link"], optional: false },
      { name: "href", type: "text", optional: true },
      { name: "pressed", type: "boolean", default: false, optional: true, absent: true },
    ]);
    const reason = "only some shapes of the props have it (the props type is a union): read as a prop that may be left out";
    // Where the shapes give a prop different types, it is not read.
    expect(either.notCarried).toEqual([{ name: "href", reason }, { name: "pressed", reason }, { name: "size", reason: "the shapes of the props give it different types (the props type is a union), so it is not read" }]);
  });

  it("reads a component that takes another element through \"as\" from the call signature that is not generic", () => {
    const poly = readComponent(project, "src/edge/Poly.tsx");
    // "as" is a prop like any other, typed as the one element it stands for: a system names it under code.attributes (0063).
    expect(poly.props.map((p) => [p.name, p.options, p.default]).sort()).toEqual([["as", ["span"], "span"], ["size", ["small", "large"], "small"], ["tone", ["plain", "loud"], "plain"]]);
    expect(readComponent(project, "src/edge/Poly.tsx", undefined, [], ["as"]).props.map((p) => p.name).sort()).toEqual(["size", "tone"]);
  });

  it("reads children typed any as content where it is asked for, and no other prop typed any (0089)", () => {
    const loose = readComponent(project, "src/edge/Loose.tsx", undefined, ["children"], ["as"]);
    expect(loose.props.map((p) => [p.name, p.type])).toEqual([["children", "text"], ["quiet", "boolean"]]);
    expect(loose.notCarried.filter((one) => one.name === "data")).toEqual([{ name: "data", reason: "typed any or unknown" }]);
    expect(readComponent(project, "src/edge/Loose.tsx", undefined, [], ["as"]).props.map((p) => p.name)).toEqual(["quiet"]);
  });

  it("stops at a prop whose type TypeScript cannot work out, instead of reading it as gone", () => {
    expect(() => readComponent(project, "src/edge/Broken.tsx")).toThrow(
      'src/edge/Broken.tsx: TypeScript cannot work out the type of prop "tone" (a broken import, most likely). Fix that first; read as it is, the prop would look removed.',
    );
  });

  it("reads a class component by the props its constructor takes, with no default (0127), and refuses a thing that is not a component, by name", () => {
    expect(readComponent(project, "src/edge/Klass.tsx").props.map((p) => [p.name, p.type, p.default, p.absent])).toEqual([["open", "boolean", false, true]]);
    expect(() => readComponent(project, "src/edge/Plain.ts")).toThrow('src/edge/Plain.ts: "Plain" is not a function component');
  });
});

describe("readComponent on a file that is not spelled like its component", () => {
  // Seen on the first real system (Stage 4): button.tsx exports Button, icon-button.tsx exports IconButton.
  const dir = scratch({
    "src/kebab/icon-button.tsx": "export const helper = 1;\nexport function IconButton({ label }: { label: string }) {\n  return <button>{label}</button>;\n}\n",
    "src/kebab/tab_nav.tsx": "export function TabNav() {\n  return <nav />;\n}\nexport function Tabnav() {\n  return <nav />;\n}\n",
    "src/kebab/Both.tsx": "export function both() {\n  return <i />;\n}\nexport function Both() {\n  return <b />;\n}\n",
  });
  const project = loadProject(dir, "tsconfig.json");
  it("takes the export named like the file whatever its capitals, dashes and underscores, and only where one is", () => {
    expect(readComponent(project, "src/kebab/icon-button.tsx").exportName).toBe("IconButton");
    expect(readComponent(project, "src/kebab/Both.tsx").exportName).toBe("Both");
    expect(() => readComponent(project, "src/kebab/tab_nav.tsx")).toThrow('src/kebab/tab_nav.tsx: no export named "tab_nav" and no default export. TabNav and Tabnav are both named like the file: say which, as src/kebab/tab_nav.tsx#TabNav');
  });
});

describe("readComponent on a component that takes a package's props as they are (0262)", () => {
  const dir = scratch({
    "node_modules/kit/package.json": '{ "name": "kit", "types": "index.d.ts" }\n',
    "node_modules/kit/index.d.ts": 'import type { ButtonHTMLAttributes } from "react";\nexport interface KitProps extends ButtonHTMLAttributes<HTMLButtonElement> { tone?: "info" | "bad"; size?: "sm" | "lg"; }\n',
    "src/kit/Wrap.tsx": 'import type { KitProps } from "kit";\nexport function Wrap(props: KitProps) {\n  return <button {...props} />;\n}\n',
  });

  it("names the package's props, and not React's own", () => {
    const wrap = readComponent(loadProject(dir, "tsconfig.json"), "src/kit/Wrap.tsx");
    expect([wrap.props.map((prop) => prop.name), wrap.packaged, wrap.inherited > 100]).toEqual([[], ["size", "tone"], true]);
  });
});

describe("readComponent on a prop that takes a text or an element (0283, 0284)", () => {
  const dir = scratch({
    "src/slim/Slim.tsx": 'import type { ReactElement } from "react";\nexport function Slim({ message, style, size }: { message: string | ReactElement; style: { a: number }; size?: string | { b: number } }) {\n  return <p>{message}{size ? "" : style.a}</p>;\n}\n',
  });
  it("reads a text or an element as content, and marks a prop code requires that is not carried", () => {
    const slim = readComponent(loadProject(dir, "tsconfig.json"), "src/slim/Slim.tsx");
    expect([slim.props.map((prop) => [prop.name, prop.type]), slim.notCarried]).toEqual([
      [["message", "text"]],
      [
        { name: "style", reason: "an object or mixed type", required: true },
        { name: "size", reason: "content other than children" },
      ],
    ]);
  });
});
