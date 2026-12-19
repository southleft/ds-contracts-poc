import { describe, expect, it } from "vitest";
import { BOX_FIELDS, RESTING, formatContract, parseContract, rested, rulesOf, spaceOf, unfold, validateContract, withPaths, withRules } from "../src/index";
import type { Contract, Rules } from "../src/index";
import { button } from "./sample";

/** The sample button with a small look: a root box and a label. */
function styled(): Contract {
  const c = button();
  c.states = ["hover", "disabled"];
  c.anatomy = {
    root: {
      styles: { "flex-direction": "row", gap: "{space-2}", "background-color": "#2563eb" },
      parts: { label: { text: { prop: "children" }, styles: { color: "#ffffff" }, bindings: { code: { selector: "span" } } } },
    },
  };
  c.when = [
    { if: { size: "sm" }, set: { root: { gap: "{space-1}" } } },
    { if: { size: "md", state: "hover" }, set: { root: { "background-color": "#1d4ed8" }, label: { color: "#eeeeee" } } },
  ];
  return c;
}

describe("validateContract", () => {
  it("accepts a well-formed contract", () => {
    expect(validateContract(button())).toEqual([]);
    // A true/false prop may be a variant in Figma, and a rule may then name it.
    const turned = button() as any;
    turned.props[1].bindings.figma.kind = "VARIANT";
    turned.when = [{ if: { fullWidth: "true" }, set: {} }];
    expect(validateContract(turned)).toEqual([]);
    expect(validateContract({ ...turned, when: [{ if: { fullWidth: "on" }, set: {} }] })).toEqual(['when[0].if.fullWidth: "on" is not an option of fullWidth']);
  });

  it("takes how far the contract reaches: a whole number, one or more (0056)", () => {
    expect([validateContract({ ...button(), reach: 2 }), spaceOf({ ...button(), reach: 2 }).reach, spaceOf(button()).reach]).toEqual([[], 2, undefined]);
    for (const reach of [0, 1.5, "2", -1]) expect(validateContract({ ...button(), reach })).toEqual(["reach: must be a whole number, 1 or more: how many props may be away from rest"]);
    // It is written after the states, and read back as it was written.
    const text = formatContract({ ...button(), reach: 2 });
    expect([/"states": \[[^\]]*\],\n  "reach": 2\n/.test(text), parseContract(text).reach]).toEqual([true, 2]);
  });

  it("takes a part kept on one side, and no root kept on one (0057)", () => {
    const withPart = (only: unknown, root?: unknown) => ({ ...button(), anatomy: { root: { ...(root === undefined ? {} : { only: root }), parts: { mark: { only } } } } });
    expect([validateContract(withPart("code")), validateContract(withPart("figma"))]).toEqual([[], []]);
    expect(validateContract(withPart("both"))).toEqual(['anatomy.mark.only: must be "code" or "figma"']);
    expect(validateContract(withPart("code", "figma"))).toEqual(["anatomy.root.only: the root is on both sides"]);
    // It is written first on the part, and read back as it was written.
    const text = formatContract(withPart("code") as never);
    expect([/"mark": \{\s*"only": "code"/.test(text), parseContract(text).anatomy!.root.parts!.mark!.only]).toEqual([true, "code"]);
  });

  it("names the place of each problem", () => {
    const bad = button() as any;
    bad.props[0].default = "xl";
    bad.props[1].bindings.figma.kind = "TEXT";
    bad.props.push({ name: "size", type: "text" });
    bad.states = ["disabled", "loading"];
    const errors = validateContract(bad);
    expect(errors).toContain('props.size.default: "xl" is not one of the options');
    expect(errors.some((e) => e.startsWith("props.fullWidth.bindings.figma.kind:"))).toBe(true);
    expect(errors).toContain("props.size: is listed twice");
    expect(errors.some((e) => e.startsWith("states:") && e.includes('"loading"'))).toBe(true);
  });

  it("rejects two options that share a Figma label", () => {
    const bad = button();
    bad.props[0]!.bindings!.figma!.values = { sm: "Small", md: "Small" };
    expect(validateContract(bad).some((e) => e.includes('"Small" is used for two options'))).toBe(true);
  });

  it("refuses text that is not a contract, with every problem listed", () => {
    expect(() => parseContract("{", "x.json")).toThrow(/x\.json: not valid JSON/);
    expect(() => parseContract('{"contract":2,"props":[]}', "x.json")).toThrow(/contract: must be 1[\s\S]*id:/);
  });
});

describe("formatContract", () => {
  it("writes keys in one fixed order, whatever order they arrived in", () => {
    const scrambled = {
      states: ["disabled"],
      props: button().props.map((p) => ({ bindings: p.bindings, default: p.default, type: p.type, name: p.name })),
      name: "Button",
      bindings: button().bindings,
      id: "ui.button",
      contract: 1,
    } as any;
    expect(formatContract(scrambled)).toBe(formatContract(button()));
    expect(Object.keys(JSON.parse(formatContract(scrambled)))).toEqual(["contract", "id", "name", "bindings", "props", "states"]);
    expect(Object.keys(JSON.parse(formatContract(scrambled)).props[0])).toEqual(["name", "type", "default", "bindings"]);
  });

  it("gives the same bytes after a round trip", () => {
    const text = formatContract(button());
    expect(formatContract(parseContract(text))).toBe(text);
    expect(text.endsWith("}\n")).toBe(true);
  });

  it("keeps hand-written fields it does not know", () => {
    const withNotes = { ...button(), notes: "ask design", anatomy: { root: { styles: {} } } } as any;
    withNotes.props[0].description = "How big it is.";
    const parsed = JSON.parse(formatContract(withNotes));
    expect(parsed.notes).toBe("ask design");
    // Styles that say nothing are not written.
    expect(parsed.anatomy).toEqual({ root: {} });
    expect(parsed.props[0].description).toBe("How big it is.");
    expect(Object.keys(parsed).at(-1)).toBe("notes");
  });

  it("writes states in the fixed order", () => {
    const c = { ...button(), states: ["disabled", "hover"] } as any;
    expect(JSON.parse(formatContract(c)).states).toEqual(["hover", "disabled"]);
  });
});

describe("a contract written short", () => {
  /** The styled button with every field of its root said, most of them at rest. */
  const long = (): Contract => {
    const c = styled();
    c.anatomy!.root.styles = { ...Object.fromEntries(BOX_FIELDS.flatMap((field) => (RESTING[field] === undefined ? [] : [[field, RESTING[field]!]]))), ...c.anatomy!.root.styles, opacity: "1.0", "padding-left": "0.0px" };
    c.when!.push({ if: { state: "disabled" }, set: { root: { gap: "0px", opacity: "1" } } });
    return c;
  };
  it("leaves out what is at rest in a part's styles, however it is written, and says it in a rule", () => {
    const parsed = JSON.parse(formatContract(long()));
    expect(parsed.anatomy.root.styles).toEqual({ "flex-direction": "row", gap: "{space-2}", "background-color": "#2563eb" });
    expect(parsed.when.at(-1)).toEqual({ if: { state: "disabled" }, set: { root: { gap: "0px", opacity: "1" } } });
    // A part whose styles are all at rest has none.
    const bare = long();
    bare.anatomy!.root.styles = { gap: "0px" };
    expect("styles" in JSON.parse(formatContract(bare)).anatomy.root).toBe(false);
  });
  it("writes an object or a list on one line when all of it fits in 100 characters, and never the ones that have a line for each entry", () => {
    const lines = formatContract(long()).split("\n");
    // Short things are on one line, with their key and their indentation counted.
    expect(lines).toContain('  "states": ["hover", "disabled"],');
    for (const short of ['          "text": { "prop": "children" },', '          "bindings": { "code": { "selector": "span" } }', '      "if": { "size": "sm" },', '        "root": { "gap": "{space-1}" }']) expect(lines).toContain(short);
    expect(Math.max(...lines.filter((line) => /[\]}],?$/.test(line) && /[[{]/.test(line)).map((line) => line.replace(/,$/, "").length))).toBeLessThanOrEqual(100);
    // A part's styles, a rule's set, the parts, the props, the rules and the contract itself always have a line for each entry.
    for (const open of ['          "styles": {', '            "color": "#ffffff"', '      "parts": {', '  "props": [', '  "when": [', '  "anatomy": {', '    "root": {', '      "set": {']) expect(lines).toContain(open);
    expect(lines[0]).toBe("{");
    // One character more than fits, and it is written out.
    const at = (text: string) => formatContract({ ...button(), description: [text] } as never).split("\n").filter((line) => line.includes("description") || line.includes(text));
    const fits = "x".repeat(100 - '  "description": [""]'.length);
    expect([at(fits), at(`${fits}x`)]).toEqual([[`  "description": ["${fits}"],`], ['  "description": [', `    "${fits}x"`]]);
  });
  it("gives the same bytes when it is read and written again, twice, from the long form and from the short", () => {
    const first = formatContract(parseContract(JSON.stringify(long(), null, 2)));
    const second = formatContract(parseContract(first));
    const third = formatContract(parseContract(second));
    expect([second, third]).toEqual([first, first]);
    expect(first.split("\n").length).toBeLessThan(JSON.stringify(long(), null, 2).split("\n").length / 2);
  });
  it("reads a field that is left out as at rest where the last agreed copy holds it, and as not said where it never did", () => {
    const short: Contract = parseContract(formatContract(long()));
    const copy = (fields: Record<string, string | null>, when: Rules["when"] = []): Rules => ({ styles: { root: fields }, when });
    // Code agreed to the padding at rest, and Figma to the opacity under a rule that says nothing is there. Nothing has ever held an outline.
    const read = rested(short, [copy({ "padding-left": "0px", gap: "8px" }), copy({}, [{ if: { state: "hover" }, set: { root: { opacity: null } } }]), undefined]);
    expect(read.anatomy!.root.styles).toEqual({ "flex-direction": "row", gap: "{space-2}", "background-color": "#2563eb", "padding-left": "0px", opacity: "1" });
    expect(read.anatomy!.root.parts!.label!.styles).toEqual({ color: "#ffffff" });
    // What it says itself stays, a field with no resting value is never filled in, and with nothing to fill in it is the same object.
    expect(rested(short, [copy({ gap: "0px", "flex-direction": "column", width: "hug" })]).anatomy!.root.styles).toEqual(short.anatomy!.root.styles);
    expect([rested(short, []), rested(short, [copy({ gap: "0px" })]), rested(short, [undefined, { styles: {}, when: [] }])]).toEqual([short, short, short]);
    expect(rested(short, []) === short).toBe(true);
  });
});

describe("a picture in a contract", () => {
  const [HASH, OTHER] = ["a".repeat(40), "b".repeat(40)];
  const pictured = (): Contract => {
    const c = styled();
    c.anatomy!.root.styles!["background-image"] = `url(old/place.png#${HASH}) cover, linear-gradient(180deg, #000000 0%, #ffffff 100%)`;
    c.when!.push({ if: { state: "disabled" }, set: { root: { "background-image": `url(#${OTHER}) repeat` } } });
    return c;
  };
  it("is a path and a hash, and is compared on the hash alone", () => {
    expect(validateContract(pictured())).toEqual([]);
    const said = unfold(rulesOf(pictured()), spaceOf(pictured()));
    expect([said.get("look/size=md/default/root/background-image"), said.get("look/size=md/disabled/root/background-image")]).toEqual([`url(#${HASH}) cover, linear-gradient(180deg, #000000 0%, #ffffff 100%)`, `url(#${OTHER}) repeat`]);
    const bad = pictured();
    bad.anatomy!.root.styles!["background-image"] = "url(old/place.png) cover";
    expect(validateContract(bad)[0]).toContain("pictures written like url(src/card.png#<hash>) cover");
  });
  it("is written under the path code has for it now, and keeps the path it stands with where code does not show it", () => {
    const moved = withPaths(pictured(), { [HASH]: { path: "src/new place.png" }, [OTHER]: { path: "src/other.png" } });
    expect([moved.anatomy!.root.styles!["background-image"], moved.when!.at(-1)!.set.root!["background-image"]]).toEqual([`url(src/new place.png#${HASH}) cover, linear-gradient(180deg, #000000 0%, #ffffff 100%)`, `url(src/other.png#${OTHER}) repeat`]);
    // A person may have written the path, for a file code is still to use: it stays, and the contract is the same object.
    expect(withPaths(pictured(), {}).anatomy!.root.styles!["background-image"]).toBe(`url(old/place.png#${HASH}) cover, linear-gradient(180deg, #000000 0%, #ffffff 100%)`);
    expect([withPaths(pictured(), {}), withPaths(pictured(), { [OTHER]: { path: "src/other.png" } }).anatomy!.root.styles!["background-image"]]).toEqual([pictured(), pictured().anatomy!.root.styles!["background-image"]]);
    // A folder's name may have a bracket in it. The contract written with such a path is still one the tool reads: it compares on the hash.
    const bracketed = withPaths(pictured(), { [HASH]: { path: "src/(marketing)/hero.png" } });
    expect([validateContract(bracketed), unfold(rulesOf(bracketed), spaceOf(bracketed)).get("look/size=md/default/root/background-image")]).toEqual([[], `url(#${HASH}) cover, linear-gradient(180deg, #000000 0%, #ffffff 100%)`]);
    expect(withPaths(bracketed, { [HASH]: { path: "src/hero.png" } }).anatomy!.root.styles!["background-image"]).toBe(`url(src/hero.png#${HASH}) cover, linear-gradient(180deg, #000000 0%, #ffffff 100%)`);
    // A path the check would not read back is not written: a "#" or a quote in a file's name. The contract keeps what it had, and is still one the tool reads.
    for (const odd of ["src/a#1.png", 'src/a"b.png', "src/a\\b.png", "src/a.png) cover, url(b.png"]) {
      const kept = withPaths(pictured(), { [HASH]: { path: odd } });
      expect([odd, validateContract(kept), kept.anatomy!.root.styles!["background-image"]]).toEqual([odd, [], pictured().anatomy!.root.styles!["background-image"]]);
    }
    // Two pictures are never read as one: a first one with no hash is not taken for the path of the next.
    const two = pictured();
    two.anatomy!.root.styles!["background-image"] = `url(a.png) cover, url(b.png#${HASH}) cover`;
    expect(validateContract(two)[0]).toContain("pictures written like url(src/card.png#<hash>) cover");
    // With the paths it has, it is the same object: nothing is written.
    const same = withPaths(pictured(), { [HASH]: { path: "old/place.png" } });
    expect(withPaths(same, { [HASH]: { path: "old/place.png" } })).toBe(same);
  });
});

describe("the look in a contract", () => {
  it("accepts parts, styles and rules", () => {
    expect(validateContract(styled())).toEqual([]);
  });

  it("names the place of each problem in the anatomy", () => {
    const bad = styled() as any;
    bad.anatomy.root.styles.gap = "1em";
    bad.anatomy.root.styles["box-shadow"] = "0 4px 12px #000000";
    Object.assign(bad.anatomy.root.styles, { width: "wide", height: "fill", "min-width": "none", "max-width": "none" });
    bad.anatomy.root.styles.color = "#ffffff";
    bad.anatomy.root.styles["flex-direction"] = "{dir}";
    bad.anatomy.root.styles["z-order"] = "label icon";
    bad.anatomy.root.styles["background-image"] = "linear-gradient(to right, #ffffff, #000000)";
    // A side's own color is auto, a color or a token. A border's style is one of three words.
    Object.assign(bad.anatomy.root.styles, { "border-top-color": "auto", "border-right-color": "{color-primary}", "border-left-color": "red", "border-style": "wavy" });
    const label = bad.anatomy.root.parts.label;
    label.text = { prop: "fullWidth" };
    // A side is auto, pixels that may be less than zero, or a token. The near side of a pair can say center.
    label.styles = { color: "red", "font-weight": "bold", "line-height": "1.5", "font-size": "{font-size-sm}", opacity: "1.5", "letter-spacing": "-0.5px", top: "center", right: "center", bottom: "{space-1}", left: "50%", "line-clamp": "0" };
    label.bindings = { code: { selector: "div > span" }, figma: { layer: "" } };
    bad.anatomy.root.parts.icon = { visible: { prop: "children" }, parts: { label: { text: "x", parts: {} } } };
    bad.anatomy.root.parts.mark = { svg: "circle", styles: { gap: "1px", color: "#000000" }, parts: {} };
    expect(validateContract(bad)).toEqual([
      'anatomy.root.styles.flex-direction: "{dir}" must be row or column',
      'anatomy.root.styles.gap: "1em" must be pixels (such as 8px) or a token (such as {space-2})',
      'anatomy.root.styles.box-shadow: "0 4px 12px #000000" must be none, or shadows written like 0px 4px 12px 0px #0f172a/16%',
      'anatomy.root.styles.width: "wide" must be hug, fill, pixels or a token',
      'anatomy.root.styles.min-width: "none" must be pixels (such as 8px) or a token (such as {space-2})',
      'anatomy.root.styles.color: a box does not carry "color"',
      'anatomy.root.styles.background-image: "linear-gradient(to right, #ffffff, #000000)" must be none, or gradients written like linear-gradient(180deg, #2563eb 0%, #1d4ed8 100%), or pictures written like url(src/card.png#<hash>) cover',
      'anatomy.root.styles.border-left-color: "red" must be auto, a color (#rrggbb, #rrggbb/50% or transparent) or a token',
      'anatomy.root.styles.border-style: "wavy" must be solid, dashed or dotted',
      'anatomy.label.text: "fullWidth" is not a text prop of this contract',
      'anatomy.label.styles.color: "red" must be a color (#rrggbb, #rrggbb/50% or transparent) or a token',
      'anatomy.label.styles.font-weight: "bold" must be a number (such as 500) or a token',
      'anatomy.label.styles.line-height: "1.5" must be pixels, normal or a token',
      'anatomy.label.styles.opacity: "1.5" must be a number from 0 to 1 or a token',
      'anatomy.label.styles.right: "center" must be auto, pixels or a token',
      'anatomy.label.styles.left: "50%" must be auto, center, pixels or a token',
      'anatomy.label.styles.line-clamp: "0" must be none or a number of lines (such as 2)',
      'anatomy.label.bindings.code.selector: "div > span" is not one step (a tag, tag.class, .class, tag:nth-of-type(n), ::before, ::after, ::placeholder or ::picture, with .dsc-layer-n for one of several)',
      "anatomy.label.bindings.figma.layer: must be a non-empty string",
      'anatomy.icon.visible: "children" is not a true/false prop of this contract',
      'anatomy.icon.parts.label: the name "label" is used for two parts',
      "anatomy.label.parts: a text has no parts",
      "anatomy.mark.svg: must be the markup of an svg element, on a part that has no text",
      'anatomy.mark.styles.gap: a drawing does not carry "gap"',
      "anatomy.mark.parts: a drawing has no parts",
      'anatomy.root.styles.z-order: "label icon" must be auto, or every part of root once, in the order they are drawn (label icon mark)',
    ]);
    // Where a part that a prop shows is always shown (0216): one option prop, with options it has.
    const always = (said: unknown) => validateContract({ ...button(), props: [{ name: "size", type: { enum: ["sm", "md"] } }, { name: "on", type: "boolean", default: false }], anatomy: { root: { parts: { mark: { visible: { prop: "on", always: said } } } } } });
    const wrong = ['anatomy.mark.visible.always: must name one option prop of this contract, or a true/false prop drawn as variants, with a list of its options, such as { "type": ["badge"] }'];
    expect([always({ size: ["sm"] }), always({ size: ["xl"] }), always({ size: [] }), always({ on: ["true"] }), always({})]).toEqual([[], wrong, wrong, wrong, wrong]);
    // A true/false prop that the set has variants for is one too (0232); one that only shows a layer is none, as "on" above.
    const inset = (said: unknown) => validateContract({ ...button(), props: [{ name: "inset", type: "boolean", default: false, bindings: { figma: { property: "Inset", kind: "VARIANT" } } }, { name: "on", type: "boolean", default: false }], anatomy: { root: { parts: { mark: { visible: { prop: "on", always: said } } } } } });
    expect([inset({ inset: ["true"] }), inset({ inset: ["yes"] })]).toEqual([[], wrong]);
    expect(validateContract({ ...button(), anatomy: [] })).toEqual(["anatomy: must be an object with a root part"]);
    expect(validateContract({ ...button(), anatomy: { root: { parts: { root: {} } } } })).toEqual(['anatomy.root.parts.root: the name "root" is used for two parts']);
    // What goes into the files the tool writes: a part's name is a name, and an option has no line break in it. An option may have a quote.
    expect(validateContract({ ...button(), anatomy: { root: { parts: { 'a" b': {} } } } })).toEqual(['anatomy: the part name "a\\" b" is not a name: letters, digits, "_" and "-" only']);
    // A turn has one spelling (0233). The tool itself once wrote -180deg, so that one is read.
    const turned = (rotate: string) => validateContract({ ...button(), anatomy: { root: { parts: { mark: { styles: { rotate } } } } } });
    expect(["-90deg", "180deg", "-180deg"].flatMap(turned)).toEqual([]);
    expect(turned("270deg")).toEqual(['anatomy.mark.styles.rotate: "270deg" must be between -180deg and 180deg: write -90deg, the same turn']);
    const sized = (option: string) => validateContract({ ...button(), props: [{ name: "size", type: { enum: ["sm", option] } }] });
    expect([sized('12" screen'), sized("two\nlines")]).toEqual([[], ["props.size.type: has an option with a line break or another control character in it"]]);
  });

  it("takes a null in a rule for \"nothing here\", and refuses one in a part's own styles", () => {
    const some = styled() as any;
    some.when = [{ if: { size: "sm" }, set: { root: { gap: null }, label: { color: null } } }];
    expect(validateContract(some)).toEqual([]);
    some.anatomy.root.styles.gap = null;
    expect(validateContract(some)).toEqual(["anatomy.root.styles.gap: null must be pixels (such as 8px) or a token (such as {space-2})"]);
  });

  it("names the place of each problem in the rules", () => {
    const bad = styled() as any;
    bad.when = [
      { if: { size: "xl", tone: "info", state: "focus-visible" }, set: { root: { gap: null, color: "#000000" }, icon: {} } },
      { if: { state: "default" }, set: { label: { color: "#00000080" } } },
      { set: {} },
    ];
    expect(validateContract(bad)).toEqual([
      'when[0].if.size: "xl" is not an option of size',
      'when[0].if.tone: "tone" is not an enum prop of this contract, or a true/false prop that is a variant in Figma',
      'when[0].if.state: "focus-visible" is not "default" or one of this contract\'s states',
      'when[0].set.root.color: a box does not carry "color"',
      'when[0].set.icon: "icon" is not a part of this contract',
      'when[1].set.label.color: "#00000080" must be a color (#rrggbb, #rrggbb/50% or transparent) or a token',
      'when[2]: needs an "if" and a "set"',
    ]);
    expect(validateContract({ ...styled(), when: {} })).toEqual(["when: must be a list"]);
    expect(validateContract({ ...button(), when: [{ if: {}, set: { root: {} } }] })).toEqual(['when[0].set.root: "root" is not a part of this contract']);
  });

  it("holds a component part to what it can say (0167)", () => {
    const c = styled() as any;
    const said = (part: object, when: object[] = []) => validateContract({ ...c, anatomy: { root: { ...c.anatomy.root, parts: { ...c.anatomy.root.parts, action: part } } }, when });
    const good = { component: "ui.other", texts: { children: { prop: "children" }, hint: "Now" }, styles: { "prop:size": "sm", state: "default", width: "own", height: "fill" } };
    expect(said(good, [{ if: { size: "lg" }, set: { action: { "prop:size": "md", state: "disabled", display: "none" } } }])).toEqual([]);
    expect(said({ ...good, parts: { in: {} } })).toEqual(["anatomy.action.parts: what is in a component is its own contract's"]);
    expect(said({ ...good, text: "Go" })).toEqual(["anatomy.action: a component has no text and no drawing of its own"]);
    expect(said({ component: c.id })).toEqual(["anatomy.action.component: must be the id of another contract"]);
    expect(said({ styles: { width: "own" } })).toEqual(['anatomy.action.styles.width: a box does not carry "width: own"']);
    expect(said({ texts: {} })).toEqual(["anatomy.action.texts: only a component has texts"]);
    expect(said(good, [{ if: { size: "lg" }, set: { action: { "prop:tone": "loud" } } }])).toEqual([`when[0].set.action.prop:tone: a rule changes "prop:tone", and the part's own styles do not say what it starts with`]);
    const out = JSON.parse(formatContract({ ...c, when: [], anatomy: { root: { parts: { action: { bindings: { code: { selector: "button" } }, styles: { height: "fill", "prop:size": "sm" }, texts: {}, component: "ui.other" } } } } } as any));
    expect([Object.keys(out.anatomy.root.parts.action), Object.keys(out.anatomy.root.parts.action.styles)]).toEqual([["component", "texts", "styles", "bindings"], ["prop:size", "height"]]);
  });

  it("writes parts and rules in one fixed order", () => {
    const c = styled() as any;
    c.anatomy.root = { parts: c.anatomy.root.parts, note: "by hand", styles: { "background-color": "#2563eb", gap: "{space-2}", "flex-direction": "row" } };
    c.anatomy.root.parts.label = { bindings: { code: { selector: "span" }, figma: { layer: "Label" } }, styles: { "font-size": "14px", color: "#ffffff" }, text: { prop: "children" } };
    c.when[1] = { set: { label: { color: "#eeeeee" }, root: { "background-color": "#1d4ed8" } }, if: { state: "hover", size: "md" } };
    const out = JSON.parse(formatContract(c));
    expect(Object.keys(out.anatomy.root)).toEqual(["styles", "parts", "note"]);
    expect(Object.keys(out.anatomy.root.styles)).toEqual(["flex-direction", "gap", "background-color"]);
    expect(Object.keys(out.anatomy.root.parts.label)).toEqual(["text", "styles", "bindings"]);
    expect(Object.keys(out.anatomy.root.parts.label.styles)).toEqual(["color", "font-size"]);
    expect(Object.keys(out.anatomy.root.parts.label.bindings)).toEqual(["figma", "code"]);
    expect(Object.keys(out.when[1])).toEqual(["if", "set"]);
    expect(Object.keys(out.when[1].if)).toEqual(["size", "state"]);
    expect(Object.keys(out.when[1].set)).toEqual(["root", "label"]);
    expect(formatContract(parseContract(formatContract(c)))).toBe(formatContract(c));
  });

  it("lists the combinations a contract has", () => {
    expect(spaceOf(styled())).toEqual({ props: [{ name: "size", options: ["sm", "md", "lg"], default: "md" }], states: ["hover", "disabled"] });
    const odd = button();
    odd.props.push({ name: "state", type: { enum: ["open", "closed"] } }, { name: "tone", type: { enum: ["info"] } });
    // "state" is the word rules use for the state, so a prop of that name takes no part in the look.
    expect(spaceOf(odd).props.map((p) => p.name)).toEqual(["size", "tone"]);
    expect(spaceOf(odd).props[1]).toEqual({ name: "tone", options: ["info"] });
  });

  it("reads the rules out of a contract, and puts changed ones back without touching the rest", () => {
    const c = styled();
    expect(rulesOf(c)).toEqual({ styles: { root: c.anatomy!.root.styles, label: { color: "#ffffff" } }, when: c.when });
    expect(rulesOf(button())).toEqual({ styles: {}, when: [] });
    const next = withRules(c, { styles: { root: { gap: "8px", "border-radius": null }, label: {} }, when: [] });
    expect(next.anatomy!.root.styles).toEqual({ gap: "8px" });
    expect(next.anatomy!.root.parts!.label).toEqual({ text: { prop: "children" }, bindings: { code: { selector: "span" } } });
    expect("when" in next).toBe(false);
    expect(c.anatomy!.root.styles!.gap).toBe("{space-2}");
    expect(withRules(c, { styles: {}, when: [{ if: {}, set: { root: { gap: "0px" } } }] }).when).toEqual([{ if: {}, set: { root: { gap: "0px" } } }]);
  });
});
