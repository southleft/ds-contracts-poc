// A stand-in for the React reader, for tests only: elements written by hand, with the
// values a browser would compute for them and the markers that stand in for tokens.
import { renderPlan } from "../src/code-look";
import type { CodeComponent, CodeProp, RawLook, RawNode, RawToken, RenderCase } from "../src/index";

export const prop = (name: string, type: CodeProp["type"], extra: Partial<CodeProp> = {}): CodeProp => ({ name, type, optional: true, ...extra });
export const component = (name: string, props: CodeProp[]): CodeComponent => ({ file: `src/${name}/${name}.tsx`, exportName: name, props, notCarried: [], inherited: 0 });

const marks = { length: (n: number) => `${2000 + n}px`, color: (n: number) => `rgb(1, 128, ${128 + n})`, number: (n: number) => `${100 + n}`, family: (n: number) => `dsc-token-${n}` };
/** A few tokens as the reader hands them over: each with the marker that stood in for it. */
export const tokens: Record<string, RawToken> = Object.fromEntries(
  ([
    ["space-1", "length", "4px"], ["space-2", "length", "8px"], ["space-4", "length", "16px"], ["radius-md", "length", "8px"],
    ["color-primary", "color", "rgb(37, 99, 235)"], ["color-primary-hover", "color", "rgb(29, 78, 216)"], ["color-on-primary", "color", "rgb(255, 255, 255)"],
    ["color-disabled", "color", "rgb(226, 232, 240)"], ["color-clear", "color", "rgba(0, 0, 0, 0)"], ["font-body", "family", "Inter, system-ui, sans-serif"],
    ["font-size-sm", "length", "14px"], ["font-weight-medium", "number", "500"], ["line-height-normal", "length", "20px"],
  ] as const).map(([id, type, resolved], n) => [id, { type, marker: marks[type](n + 1), resolved }]),
);

const SIDES = ["top", "right", "bottom", "left"];
/** Short names a test may use for several CSS properties at once. */
const LONG: Record<string, string[]> = {
  gap: ["row-gap", "column-gap"], padding: SIDES.map((side) => `padding-${side}`), margin: SIDES.map((side) => `margin-${side}`),
  "border-width": SIDES.map((side) => `border-${side}-width`), "border-style": SIDES.map((side) => `border-${side}-style`), "border-color": SIDES.map((side) => `border-${side}-color`),
  "border-radius": ["top-left", "top-right", "bottom-right", "bottom-left"].map((corner) => `border-${corner}-radius`),
};
/** What a browser gives an element that nothing is said about. */
const INITIAL: Record<string, string> = {
  display: "block", "flex-direction": "row", gap: "normal", padding: "0px", "background-color": "rgba(0, 0, 0, 0)", "background-image": "none",
  "border-width": "0px", "border-style": "none", "border-color": "rgb(0, 0, 0)", "border-radius": "0px",
  color: "rgb(0, 0, 0)", "font-family": "Times", "font-size": "16px", "font-weight": "400", "font-style": "normal", "line-height": "normal",
  "box-shadow": "none", "text-shadow": "none", opacity: "1", "letter-spacing": "normal", "text-transform": "none", "text-decoration-line": "none", "text-align": "start", "text-box": "normal", margin: "0px",
  "outline-style": "none", "outline-width": "0px", "outline-color": "rgb(0, 0, 0)", "outline-offset": "0px", "align-items": "normal", "justify-content": "normal", "flex-grow": "0", "align-self": "auto", "vertical-align": "baseline", content: "normal", "inline-size": "auto", "block-size": "auto", top: "auto", right: "auto", bottom: "auto", left: "auto", transform: "none", "z-index": "auto", overflow: "visible", "background-size": "auto", "background-repeat": "repeat", "background-position": "0% 0%", "object-fit": "fill", "white-space": "normal", "text-overflow": "clip", "-webkit-line-clamp": "none", "box-sizing": "content-box", position: "static", float: "none",
  width: "auto", height: "auto", "min-width": "auto", "min-height": "auto", "max-width": "none", "max-height": "none",
};
/** One element. A value written "{id}" comes from that token; "a b" under a short name goes around the sides in turn. */
export function el(tag: string, classes: string, text: string, css: Record<string, string> = {}, children: RawNode[] = []): RawNode {
  const node: RawNode = { tag, classes: classes.split(" ").filter(Boolean), text, styles: {}, marked: {}, children };
  for (const [key, value] of Object.entries({ ...INITIAL, ...css })) {
    const list = LONG[key] ? value.split(/ (?![^(]*\))/) : [value];
    (LONG[key] ?? [key]).forEach((name, i) => {
      const one = list[i % list.length]!;
      const token = tokens[one.slice(1, -1)];
      node.styles[name] = token && one.startsWith("{") ? token.resolved : one;
      node.marked[name] = token && one.startsWith("{") ? token.marker : one;
    });
  }
  return node;
}
/** A component as read: every mount of its plan, drawn by `render`. A string stands for an error, null for nothing. `switches`: the true/false props drawn as variants. `near`: how far its contract reaches. */
export const look = (of: CodeComponent, render: (mount: RenderCase) => RawNode | string | null, switches: string[] = [], near?: Parameters<typeof renderPlan>[3]): RawLook => {
  const all = renderPlan(of, "disabled", switches, near).map((mount) => {
    const root = render(mount);
    const { values, state, flip, without } = mount;
    return { values, state, ...(flip ? { flip } : {}), ...(without ? { without } : {}), ...(typeof root === "string" ? { root: null, error: root } : { root }) };
  });
  const bare = all.filter((mount) => mount.without);
  return { tokens, mounts: all.filter((mount) => !mount.without), ...(bare.length ? { bare } : {}) };
};
