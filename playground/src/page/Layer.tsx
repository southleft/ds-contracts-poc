// Draws a layer of the stand-in set as Figma would lay it out, with the browser's own flex boxes. A layer says in plain values what it is
// (RawLayer in packages/core/src/look.ts); this file turns each into the CSS that looks the same.
import { turnShadows } from "@dsc/core";
import { toLabel } from "@dsc/core";
import type { Contract, FigmaSet, RawLayer, Rgba, Value } from "@dsc/core";
import { createContext, useContext } from "react";
import type { CSSProperties, ReactNode } from "react";

/** The other sets, for an instance of one, and the contract each is drawn from. */
export const Sets = createContext<{ sets: FigmaSet[]; contractOf: (set: string) => Contract | undefined }>({ sets: [], contractOf: () => undefined });
type Part = { component?: string; texts?: Record<string, { prop: string } | string>; parts?: Record<string, Part> };
const partIn = (parts: Record<string, Part> | undefined, name: string): Part | undefined => {
  for (const [key, one] of Object.entries(parts ?? {})) { const found = key === name ? one : partIn(one.parts, name); if (found) return found; }
  return undefined;
};

const rgba = (value: unknown) => (value ? (({ r, g, b, a }: Rgba) => `rgb(${r} ${g} ${b} / ${a})`)(value as Rgba) : "transparent");
/** The engine writes a color with alpha as "#ffffff/16%". */
const colors = (text: string) => text.replace(/#([0-9a-f]{6})\/(\d+)%/g, (_, hex: string, percent: string) => `rgb(${[0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(" ")} / ${percent}%)`);
const length = (value: unknown) => (typeof value === "number" ? `${value}px` : undefined);

function place(v: RawLayer["values"], around: string | undefined): CSSProperties {
  const css: CSSProperties = {};
  for (const [size, limits] of [["width", ["minWidth", "maxWidth"]], ["height", ["minHeight", "maxHeight"]]] as const) {
    const along = around === undefined ? undefined : (around === "row") === (size === "width");
    if (typeof v[size] === "number") Object.assign(css, { [size]: length(v[size]), ...(along ? { flexShrink: 0 } : {}) });
    else if (v[size] === "fill" && along) Object.assign(css, { flexGrow: 1, flexShrink: 1, flexBasis: 0, [limits[0]]: 0 });
    else if (v[size] === "fill" && along === false) css.alignSelf = "stretch";
    else if (around === undefined && size === "width") css.width = "max-content";
    for (const limit of limits) if (typeof v[limit] === "number" && v[limit] !== 0) css[limit] = length(v[limit]);
  }
  const sides = ["top", "right", "bottom", "left"] as const;
  if (sides.some((side) => v[side] !== undefined && v[side] !== "auto")) {
    css.position = "absolute";
    for (const side of sides) css[side] = v[side] === "center" ? "50%" : (length(v[side]) ?? "auto");
    if (v.top === "center" || v.left === "center") css.translate = `${v.left === "center" ? "-50%" : "0"} ${v.top === "center" ? "-50%" : "0"}`;
  }
  if (v.opacity !== 1) css.opacity = v.opacity as number;
  if (v.turn) css.rotate = `${v.turn as number}deg`;
  return css;
}
function frame(v: RawLayer["values"], pictures: Record<string, string>): CSSProperties {
  const gradient = typeof v.gradient === "string" && v.gradient !== "none" ? v.gradient : undefined;
  const layers = gradient?.split(/, (?=linear-gradient\(|radial-gradient\(|url\()/).map((one) => {
    const picture = /^url\(#(\w+)\) (\w+)$/.exec(one);
    return picture ? `url("${pictures[picture[1]!] ?? ""}") ${picture[2] === "repeat" ? "repeat" : `center / ${picture[2]} no-repeat`}` : colors(one);
  });
  const side = (name: string) => (v[`stroke${name}`] === "auto" || v[`stroke${name}`] === undefined ? rgba(v.stroke) : rgba(v[`stroke${name}`]));
  return {
    boxSizing: "border-box",
    ...(v.direction === undefined ? {} : { display: "flex", flexDirection: v.direction as "row", justifyContent: v.justify as string, alignItems: v.align as string, gap: length(v.gap) }),
    padding: ["Top", "Right", "Bottom", "Left"].map((name) => length(v[`padding${name}`]) ?? "0px").join(" "),
    background: [...(layers ?? []), rgba(v.fill)].join(", "),
    // A frame with no stroke takes no room for one.
    ...(v.stroke ? { borderStyle: (v.strokeStyle as string) ?? "solid", borderColor: ["Top", "Right", "Bottom", "Left"].map(side).join(" "), borderWidth: ["Top", "Right", "Bottom", "Left"].map((name) => length(v[`stroke${name}Weight`]) ?? "0px").join(" ") } : {}),
    borderRadius: ["topLeft", "topRight", "bottomRight", "bottomLeft"].map((name) => length(v[`${name}Radius`]) ?? "0px").join(" "),
    ...(typeof v.shadow === "string" && v.shadow !== "none" ? { boxShadow: colors(turnShadows(v.shadow)) } : {}),
    ...(v.outlineWidth ? { outline: `${v.outlineWidth as number}px solid ${rgba(v.outlineColor)}`, outlineOffset: length(v.outlineOffset) } : {}),
    ...(v.clip && v.clip !== "visible" ? { overflow: "hidden" } : {}),
  };
}
function text(v: RawLayer["values"]): CSSProperties {
  return {
    color: rgba(v.color), fontFamily: `"${v.fontFamily as string} (set)", "${v.fontFamily as string}"`, fontWeight: v.fontWeight as number, fontStyle: v.fontSlant as string, fontSize: length(v.fontSize), lineHeight: length(v.lineHeight) ?? "normal", letterSpacing: length(v.letterSpacing),
    textTransform: v.textCase as "none", textDecoration: v.textDecoration as string, textAlign: v.textAlign as "left", whiteSpace: v.width === "hug" ? "nowrap" : undefined,
    ...(v.leadingTrim !== undefined && v.leadingTrim !== "normal" ? { textBox: `trim-both ${v.leadingTrim as string}` } : {}),
    ...(typeof v.maxLines === "number" ? { display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: v.maxLines, overflow: "hidden" } : {}),
  } as CSSProperties;
}

/**
 * An instance of another set (0167): the variant of that set its properties name, at the place and the size the instance has where it is not
 * the component's own. Its words are its own properties, which Figma shows beside the set's own (the instance is exposed): where the contract
 * says that one of them shows a prop of this component, it has what the person gave that prop, as a person would type it there.
 */
function Instance({ layer, says, pictures, around, way, of }: { layer: RawLayer; way: string; says: Record<string, Value>; pictures: Record<string, string>; around?: string; of: string }): ReactNode {
  const { sets, contractOf } = useContext(Sets);
  const { instance } = layer;
  const set = sets.find((one) => one.nodeId === instance!.of);
  const variant = set && (set.variants.find((one) => Object.entries(one.values).every(([name, value]) => instance!.properties[name] === undefined || instance!.properties[name] === value)) ?? set.variants[0]);
  if (!set || !variant?.layer) return null;
  const drawn = variant.layer;
  const here = contractOf(of);
  const texts = partIn(here?.anatomy as Record<string, Part> | undefined, layer.part ?? layer.name)?.texts ?? {};
  // Words this component gives the prop, by the prop's name in the other contract: what a person gave one of this one's props, or always the same.
  const given = (prop: string): Value | undefined => {
    const told = texts[prop];
    if (typeof told === "string") return told;
    const mine = told && here?.props.find((other) => other.name === told.prop);
    return mine ? says[mine.bindings?.figma?.property ?? toLabel(mine.name, "title")] : undefined;
  };
  const theirs = contractOf(set.name);
  const inner: Record<string, Value> = Object.fromEntries(set.properties.filter((one) => one.kind !== "VARIANT").map((one) => [one.name, instance!.properties[one.name] ?? one.default]));
  for (const prop of theirs?.props ?? []) {
    const label = prop.bindings?.figma?.property ?? toLabel(prop.name, "title");
    inner[label] = given(prop.name) ?? inner[label] ?? instance!.properties[label] ?? (prop.default as Value) ?? label;
  }
  const values = { ...drawn.values, ...Object.fromEntries(Object.entries(layer.values).filter(([, value]) => value !== "own")) };
  return <Layer layer={{ ...drawn, name: layer.name, values }} way={way} says={inner} pictures={pictures} around={around} of={set.name} />;
}

/** `way`: the names of the layers it is in, for the ring around it (ring.ts). `says`: what an instance has in the set's text and true/false properties. `of`: the set it is drawn in. */
export function Layer({ layer, says, pictures, around, way = "", of = "" }: { layer: RawLayer; way?: string; says: Record<string, Value>; pictures: Record<string, string>; around?: string; of?: string }): ReactNode {
  const v = layer.values;
  if (layer.instance && v.display !== "none") return <Instance layer={layer} way={way} says={says} pictures={pictures} around={around} of={of} />;
  if (v.display === "none" || (layer.visibleProperty && says[layer.visibleProperty] === false)) return null;
  const at = place(v, around);
  if (layer.type === "text") return <div data-way={way} style={{ ...text(v), ...at }}>{layer.textProperty ? String(says[layer.textProperty] ?? "") : layer.characters}</div>;
  if (layer.type === "icon") {
    const markup = (layer.drawn ?? layer.svg ?? "").replaceAll("currentColor", rgba(v.color));
    return <img data-way={way} alt="" src={`data:image/svg+xml,${encodeURIComponent(markup)}`} style={{ display: "block", ...at }} />;
  }
  const own = frame(v, pictures);
  // The first frame holds what is out of the layout; so does any frame with such a layer in it.
  return <div data-way={way} style={{ position: "relative", ...own, ...at }}>{layer.children.map((child, i) => <Layer key={`${child.name} ${i}`} layer={child} way={`${way}/${child.name}`} says={says} pictures={pictures} of={of} around={(v.direction as string) ?? "none"} />)}</div>;
}
