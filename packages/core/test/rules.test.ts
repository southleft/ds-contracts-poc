import { describe, expect, it } from "vitest";
import { cellKey, cells, lookAddr } from "../src/index";
import type { Cell, Rules, Space } from "../src/index";
import { cover, matches, prune, settle, unfold } from "../src/rules";

const BG = "background-color";
const space: Space = {
  props: [
    { name: "variant", options: ["primary", "secondary", "ghost"], default: "primary" },
    { name: "size", options: ["sm", "md", "lg"], default: "md" },
  ],
  states: ["hover", "active", "disabled"],
};
const empty = (): Rules => ({ styles: {}, when: [] });
/** One value for one field of the root, in the combinations a test picks. */
const patch = (field: string, value: string | null, pick: (cell: Cell) => boolean): Map<string, string | null> =>
  new Map(cells(space).filter(pick).map((cell): [string, string | null] => [lookAddr(cell, "root", field), value]));

describe("matches", () => {
  const cell: Cell = { values: { variant: "ghost", size: "sm" }, state: "hover" };
  const holds = (cond: Record<string, string>, at: Cell = cell) => matches({ if: cond, set: {} }, at);
  it("holds when every entry does: a prop by its name, the state by `state`, and any state when none is named", () => {
    const yes: Record<string, string>[] = [{}, { variant: "ghost" }, { size: "sm", variant: "ghost", state: "hover" }];
    const no: Record<string, string>[] = [{ variant: "ghost", size: "md" }, { variant: "ghost", state: "active" }, { state: "default" }, { tone: "info" }];
    expect(yes.map((cond) => holds(cond))).toEqual([true, true, true]);
    expect(no.map((cond) => holds(cond))).toEqual([false, false, false, false]);
    expect(holds({ state: "default" }, { ...cell, state: "default" })).toBe(true);
  });
});

describe("unfold", () => {
  const small: Space = { props: [{ name: "size", options: ["sm", "md"], default: "md" }], states: ["hover"] };
  it("starts from styles, lets later rules win, and writes every value the one way", () => {
    const rules: Rules = {
      styles: { root: { gap: "8.0px", [BG]: "#FFF" }, label: { color: "{fg}" } },
      when: [
        { if: { size: "sm" }, set: { root: { gap: "4px" }, icon: { color: "#2563EB" } } },
        { if: { state: "hover" }, set: { root: { [BG]: null, "border-width": "1px" } } },
        { if: { size: "sm", state: "hover" }, set: { root: { gap: null } } },
      ],
    };
    // One line per combination. A null takes the background away under hover, and the gap too at sm.
    expect([...unfold(rules, small)].map(([address, value]) => `${address.slice(5)} ${value}`)).toEqual([
      "size=sm/default/root/gap 4px", "size=sm/default/root/background-color #ffffff", "size=sm/default/label/color {fg}", "size=sm/default/icon/color #2563eb",
      "size=sm/hover/root/border-width 1px", "size=sm/hover/label/color {fg}", "size=sm/hover/icon/color #2563eb",
      "size=md/default/root/gap 8px", "size=md/default/root/background-color #ffffff", "size=md/default/label/color {fg}",
      "size=md/hover/root/gap 8px", "size=md/hover/root/border-width 1px", "size=md/hover/label/color {fg}",
    ]);
    expect(unfold(empty(), small).size).toBe(0);
  });
});

/** The fixture's button: a background per variant at rest, under hover and when active, and one for all when disabled. */
const background = (): Map<string, string | null> =>
  new Map(cells(space).map((cell): [string, string | null] => {
    const [variant, state] = [cell.values.variant, cell.state];
    const value = state === "disabled" ? "{bg-disabled}" : state !== "default" ? `{bg-${variant}-${state}}` : variant === "ghost" ? "transparent" : `{bg-${variant}}`;
    return [lookAddr(cell, "root", BG), value];
  }));

describe("settle", () => {
  const set = (value: string | null) => ({ root: { [BG]: value } });
  const fold = () => settle(empty(), background(), space);
  /** A patch that puts one value wherever another is now. */
  const swap = (rules: Rules, from: string, to: string | null): Map<string, string | null> =>
    new Map([...unfold(rules, space)].filter(([, value]) => value === from).map(([address]): [string, string | null] => [address, to]));
  it("folds the button's background into a start value, a rule per variant, and rules per state", () => {
    const first = fold();
    expect(first).toEqual({
      styles: { root: { [BG]: "{bg-primary}" } },
      when: [
        { if: { variant: "secondary" }, set: set("{bg-secondary}") },
        { if: { variant: "ghost" }, set: set("transparent") },
        { if: { state: "disabled" }, set: set("{bg-disabled}") },
        { if: { variant: "primary", state: "hover" }, set: set("{bg-primary-hover}") },
        { if: { variant: "primary", state: "active" }, set: set("{bg-primary-active}") },
        { if: { variant: "secondary", state: "hover" }, set: set("{bg-secondary-hover}") },
        { if: { variant: "secondary", state: "active" }, set: set("{bg-secondary-active}") },
        { if: { variant: "ghost", state: "hover" }, set: set("{bg-ghost-hover}") },
        { if: { variant: "ghost", state: "active" }, set: set("{bg-ghost-active}") },
      ],
    });
    expect(Object.keys(first.when[3]!.if)).toEqual(["variant", "state"]);
    expect(Object.fromEntries(unfold(first, space))).toEqual(Object.fromEntries(background()));
  });
  it("edits the owner in place when every combination it owns wants the same value", () => {
    const first = fold();
    const brand = settle(first, swap(first, "{bg-primary}", "{bg-brand}"), space);
    expect(brand).toEqual({ styles: { root: { [BG]: "{bg-brand}" } }, when: first.when });
    const ghost = settle(first, swap(first, "transparent", "{bg-ghost}"), space);
    expect([ghost.when.length, ghost.when[1]]).toEqual([9, { if: { variant: "ghost" }, set: set("{bg-ghost}") }]);
  });
  it("keeps a null in a rule and takes a null out of styles", () => {
    const first = fold();
    const off = settle(first, swap(first, "{bg-disabled}", null), space);
    expect([off.when.length, unfold(off, space).size, off.when[2]]).toEqual([9, 27, { if: { state: "disabled" }, set: set(null) }]);
    expect(settle(first, swap(first, "{bg-primary}", null), space)).toEqual({ styles: { root: {} }, when: first.when });
  });
  it("takes a value away where a patch says so, and leaves the rest", () => {
    const after = settle({ styles: { root: { gap: "8px" } }, when: [] }, patch("gap", null, (cell) => cell.values.size === "sm"), space);
    expect(after).toEqual({ styles: { root: { gap: "8px" } }, when: [{ if: { size: "sm" }, set: { root: { gap: null } } }] });
    expect([...unfold(after, space).values()]).toEqual(Array(24).fill("8px"));
  });
  it("puts a value into a rule with the same if, unless a later rule sets that field", () => {
    const small = patch("gap", "4px", (cell) => cell.values.size === "sm");
    const pad = { if: { size: "sm" }, set: { root: { "padding-left": "8px" } }, note: "by hand" };
    const one = settle({ styles: { root: { gap: "8px" } }, when: [pad] }, small, space);
    expect(one.when).toEqual([{ if: { size: "sm" }, set: { root: { "padding-left": "8px", gap: "4px" } }, note: "by hand" }]);
    // The input is left as it was, and what is not touched keeps its place, its entries and its unknown keys.
    const ghost = { if: { variant: "ghost" }, set: { root: { gap: "2px" } } };
    const two = settle({ styles: { root: { gap: "8px" } }, when: [pad, ghost] }, small, space);
    expect(two.when).toEqual([pad, ghost, { if: { size: "sm" }, set: { root: { gap: "4px" } } }]);
    expect(pad.set).toEqual({ root: { "padding-left": "8px" } });
  });
  it("tries conditions on earlier props first and the state last, and settles the fields the rules name before the patch's own", () => {
    const hover = patch("gap", "2px", (cell) => cell.values.variant === "primary" && cell.state === "hover");
    const tight = patch("gap", "6px", (cell) => cell.values.variant === "ghost" && cell.values.size === "sm");
    const large = [...patch(BG, "{bg}", () => true), ...patch(BG, "{bg-lg}", (cell) => cell.values.size === "lg")];
    const after = settle({ styles: { root: { gap: "8px" } }, when: [] }, new Map([...large, ...hover, ...tight]), space);
    expect(after.when.map((rule) => rule.if)).toEqual([{ variant: "ghost", size: "sm" }, { variant: "primary", state: "hover" }, { size: "lg" }]);
  });
  it("leaves a hand-written value alone when it already says what is wanted, and ignores addresses outside the space", () => {
    const rules: Rules = { styles: { root: { [BG]: "#FFF" } }, when: [] };
    expect(settle(rules, patch(BG, "#FFFFFF", () => true), space)).toEqual(rules);
    // Also while another owner of the field is edited: only an owner with something wrong is written.
    const ghost = (value: string): Rules => ({ ...rules, when: [{ if: { variant: "ghost" }, set: { root: { [BG]: value } } }] });
    expect(settle(ghost("#000"), new Map([...patch(BG, "#ffffff", () => true), ...patch(BG, "#111", (cell) => cell.values.variant === "ghost")]), space)).toEqual(ghost("#111111"));
    expect(settle(rules, new Map([["look/size=xl,variant=primary/default/root/gap", "8px"], ["props/size/type", "enum"]]), space)).toEqual(rules);
    // Such an address has no say in the order either: the label is first named inside the space after the root's gap.
    const order = new Map([["look/size=xl/default/label/color", "{fg}"], ...patch("gap", "8px", () => true), [lookAddr(cells(space)[0]!, "label", "color"), "{fg}"]]);
    expect(Object.keys(settle(empty(), order, space).styles)).toEqual(["root", "label"]);
  });
  it("starts a new field from the resting combination, or from the first value there is when that one has none", () => {
    const by = (size: string, gap: string | null) => ({ if: { size }, set: { root: { gap } } });
    const sizes = [...patch("gap", "4px", (cell) => cell.values.size === "sm"), ...patch("gap", "12px", (cell) => cell.values.size === "lg")];
    const every = settle({ styles: { root: { gap: null } }, when: [] }, new Map([...patch("gap", "8px", () => true), ...sizes]), space);
    expect(every).toEqual({ styles: { root: { gap: "8px" } }, when: [by("sm", "4px"), by("lg", "12px")] });
    const large = settle(empty(), patch("gap", "12px", (cell) => cell.values.size === "lg"), space);
    expect(large).toEqual({ styles: { root: { gap: "12px" } }, when: [by("sm", null), by("md", null)] });
  });
  it("folds only a field nothing is said about yet: once it has a start or a rule, a new value becomes a rule", () => {
    const md = settle({ styles: { root: { gap: "8px" } }, when: [] }, patch("gap", "10px", (cell) => cell.values.size === "md"), space);
    expect(md).toEqual({ styles: { root: { gap: "8px" } }, when: [{ if: { size: "md" }, set: { root: { gap: "10px" } } }] });
    const hover = { if: { state: "hover" }, set: { root: { gap: "2px" } } };
    const sm = settle({ styles: {}, when: [hover] }, patch("gap", "4px", (cell) => cell.values.size === "sm" && cell.state !== "hover"), space);
    const each = ["default", "active", "disabled"].map((state) => ({ size: "sm", state }));
    expect([sm.styles, sm.when.map((rule) => rule.if)]).toEqual([{}, [{ state: "hover" }, ...each]]);
  });
  it("treats a part or a field named like a built-in as any other, and stops at a prop named state, which a rule cannot name", () => {
    const odd = ([["constructor", "name"], ["__proto__", "gap"], ["root", "__proto__"]] as const).map(([part, field]) => lookAddr(cells(space)[0]!, part, field));
    expect(odd.map((at) => [...unfold(settle(empty(), new Map([[at, "4px"]]), space), space)])).toEqual(odd.map((at) => [[at, "4px"]]));
    expect(Object.name).toBe("Object");
    const wanted = new Map([["look/state=open/default/root/gap", "4px"], ["look/state=closed/default/root/gap", "8px"]]);
    expect(() => settle(empty(), wanted, { props: [{ name: "state", options: ["open", "closed"] }], states: [] })).toThrow(/another name/);
  });
});

describe("prune", () => {
  it("drops parts, props, options and states that no longer exist, and rules this leaves with nothing to set", () => {
    const [kept, blank] = [{ if: { state: "default", size: "sm" }, set: { root: { gap: "2px" } }, note: "by hand" }, { if: { size: "sm" }, set: {} }];
    const rules: Rules = {
      styles: { root: { gap: "8px" }, icon: { color: "{fg}" } },
      when: [
        { if: { variant: "ghost" }, set: { root: { gap: "4px" }, icon: { color: "{fg-ghost}" } } },
        { if: { variant: "ghost" }, set: { icon: { color: "{fg-ghost}" } } },
        { if: { tone: "info" }, set: { root: { gap: "2px" } } },
        { if: { size: "xl" }, set: { root: { gap: "2px" } } },
        { if: { state: "focus-visible" }, set: { root: { gap: "2px" } } },
        kept, blank,
      ],
    };
    const before = JSON.stringify(rules);
    expect(prune(rules, space, ["root", "label"])).toEqual({ styles: { root: { gap: "8px" } }, when: [{ if: { variant: "ghost" }, set: { root: { gap: "4px" } } }, kept, blank] });
    expect(JSON.stringify(rules)).toBe(before);
  });
});

describe("cover", () => {
  const keys = (pick: (cell: Cell) => boolean) => cells(space).filter(pick).map(cellKey);
  it("names the one condition that matches exactly these combinations, and counts them when no one condition does", () => {
    expect(cover(keys((cell) => cell.values.variant === "primary" && cell.state === "hover"), space)).toBe("variant=primary, state=hover");
    expect(cover(keys((cell) => cell.values.size === "lg"), space)).toBe("size=lg");
    expect(cover(keys((cell) => cell.state === "default"), space)).toBe("state=default");
    expect(cover(new Set(["size=md,variant=ghost/active"]), space)).toBe("variant=ghost, size=md, state=active");
    expect(cover(keys(() => true), space)).toBe("every combination");
    expect(cover(["-/default"], { props: [], states: [] })).toBe("every combination");
    expect(cover(keys((cell) => cell.values.variant !== "ghost" && cell.state === "default"), space)).toBe("6 of 36 combinations");
    expect(cover([], space)).toBe("0 of 36 combinations");
  });

  // Seen on the first real system (Stage 4): every line of a report asks here, and each time every condition there is was tried against
  // every combination. A component with nine props has 408,240 conditions, and its report of 1,164 combinations took four minutes.
  it("says it without trying every condition: the same words as trying them all, also where a prop has one option", () => {
    // The slow way, as it was: the first condition, fewest entries first, that holds for exactly these combinations.
    const slow = (given: Set<string>, over: Space): string => {
      const all = cells(over);
      const axes: [string, string[]][] = [...over.props.map((prop): [string, string[]] => [prop.name, prop.options]), ["state", ["default", ...over.states]]];
      const picks: number[][] = [[]];
      for (const pick of picks) for (let next = (pick[pick.length - 1] ?? -1) + 1; next < axes.length; next++) picks.push([...pick, next]);
      const conditions = picks.flatMap((pick) => pick.reduce<[string, string][][]>((rows, index) => rows.flatMap((row) => axes[index]![1].map((option): [string, string][] => [...row, [axes[index]![0], option]])), [[]]));
      const exact = conditions.find((entries) => all.every((cell) => entries.every(([key, value]) => (key === "state" ? cell.state : cell.values[key]) === value) === given.has(cellKey(cell))));
      return exact ? exact.map(([key, value]) => `${key}=${value}`).join(", ") || "every combination" : `${all.filter((cell) => given.has(cellKey(cell))).length} of ${all.length} combinations`;
    };
    const random = seeded(11);
    const spaces: Space[] = [space, { props: [{ name: "only", options: ["one"] }, { name: "size", options: ["sm", "md"] }], states: ["hover"] }, { props: [{ name: "only", options: ["one"] }], states: [] }, { props: [], states: ["hover", "disabled"] }];
    for (let round = 0; round < 400; round++) {
      const over = random.pick(spaces);
      const all = cells(over);
      // A condition's own combinations, a handful picked by chance, or a condition's with one taken out.
      const one = random.pick(all);
      const held = all.filter((cell) => (random.below(2) ? cell.state === one.state : true) && over.props.every((prop) => random.below(2) === 1 || cell.values[prop.name] === one.values[prop.name]));
      const given = new Set([held, random.some(all), held.slice(random.below(2))][round % 3]!.map(cellKey));
      expect(cover(given, over), `round ${round}`).toBe(slow(given, over));
    }
    expect(cover(["no/such"], space)).toBe("0 of 36 combinations");
  });
  it("answers at once for a component with many props, and counts where a prop is kept on one side (0054)", () => {
    const wide: Space = { props: Array.from({ length: 12 }, (_, i) => ({ name: `p${i}`, options: ["a", "b"] })), states: [] };
    const all = cells(wide);
    const started = Date.now();
    // One combination takes every prop to say, so no shorter condition answers first: a million conditions were tried for each.
    for (const cell of all.slice(0, 20)) expect(cover([cellKey(cell)], wide)).toBe(wide.props.map((prop) => `${prop.name}=${cell.values[prop.name]}`).join(", "));
    expect(cover(all.slice(1).map(cellKey), wide)).toBe("4095 of 4096 combinations");
    expect(Date.now() - started).toBeLessThan(5_000);
    // No side shows a prop kept in code together with one kept in Figma, so the fewest words that pick the combinations out are enough.
    const two: Space = { props: [{ name: "tone", options: ["a", "b"], sides: { code: ["a", "b"], figma: ["a"] } }, { name: "kind", options: ["x", "y"], sides: { code: ["x"], figma: ["x", "y"] } }], states: [] };
    expect(cells(two).map(cellKey)).toEqual(["kind=x,tone=a/default", "kind=x,tone=b/default", "kind=y,tone=a/default"]);
    expect([cover(["kind=x,tone=b/default"], two), cover(["kind=y,tone=a/default"], two), cover(["kind=x,tone=a/default", "kind=x,tone=b/default"], two), cover([], two)]).toEqual(["tone=b", "kind=y", "kind=x", "0 of 3 combinations"]);
  });
});

/** A linear congruential generator: the same seed gives the same numbers, so a failing round can be run again. */
function seeded(seed: number) {
  let state = seed;
  const below = (n: number): number => Math.floor(((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32) * n);
  return { below, pick: <T>(list: readonly T[]): T => list[below(list.length)]!, some: <T>(list: readonly T[]): T[] => list.filter(() => below(2) === 1) };
}

describe("settle, on random spaces, rules and patches", () => {
  const AXES: [string, string[]][] = [["tone", ["info", "danger", "ok"]], ["size", ["sm", "md"]], ["shape", ["round", "square", "pill"]]];
  const [PARTS, FIELDS, SAID] = [["root", "label"], ["gap", "color"], ["4px", "8px", "{space-2}", "#2563eb", "transparent", null]];
  it("gives every wanted value, changes nothing else, and leaves its input alone", () => {
    for (let round = 1; round <= 200; round++) {
      const r = seeded(round);
      const space: Space = {
        props: r.some(AXES).map(([name, options]) => ({ name, options: options.slice(0, 1 + r.below(options.length)), default: r.pick(options) })),
        states: r.some(["hover", "disabled"]),
      };
      const all = cells(space);
      const sets = () => Object.fromEntries(r.some(PARTS).map((part) => [part, Object.fromEntries(r.some(FIELDS).map((field) => [field, r.pick([...SAID, "8.0px", "#FFF"])]))]));
      // An `if` can name an option, a state or a prop that the space does not have.
      const entries = (): [string, string][] => [
        ...space.props.map((prop): [string, string] => [prop.name, r.pick([...prop.options, "gone"])]), ["state", r.pick(["default", "hover", "disabled"])], ["lost", "x"],
      ];
      const rules: Rules = { styles: sets(), when: Array.from({ length: r.below(5) }, () => ({ if: Object.fromEntries(entries().filter(() => r.below(3) === 0)), set: sets() })) };
      // Single values scattered about, then a few blocks: one value wherever an option or a state is shared.
      const wanted = new Map<string, string | null>();
      for (const cell of all) for (const part of [...PARTS, "icon"]) for (const field of FIELDS) if (r.below(5) === 0) wanted.set(lookAddr(cell, part, field), r.pick(SAID));
      for (let block = r.below(4); block > 0; block--) {
        const [part, field, value, like, axis] = [r.pick(PARTS), r.pick(FIELDS), r.pick(SAID), r.pick(all), r.pick(["state", ...space.props.map((prop) => prop.name)])];
        for (const cell of all) if (axis === "state" ? cell.state === like.state : cell.values[axis] === like.values[axis]) wanted.set(lookAddr(cell, part, field), value);
      }
      const expected = [...new Map<string, string | null>([...unfold(rules, space), ...wanted])].filter(([, value]) => value !== null);
      wanted.set("look/zone=north/default/root/gap", "1px").set("props/size/type", "enum"); // Not in the space: ignored.
      const before = JSON.stringify(rules);
      const after = settle(rules, wanted, space);
      expect(JSON.stringify(rules), `round ${round}: the input`).toBe(before);
      expect(Object.fromEntries(unfold(after, space)), `round ${round}: what unfolds`).toEqual(Object.fromEntries(expected));
      expect(after.when.slice(0, rules.when.length).map((rule) => rule.if), `round ${round}: the rules that were there`).toEqual(rules.when.map((rule) => rule.if));
      expect(settle(after, wanted, space), `round ${round}: a second run`).toEqual(after);
    }
  });
});

describe("settle, in a space of many props (0056)", () => {
  // Fourteen props of three options, held one prop away from rest: 29 combinations. Every condition there could be over them is 4 to the 14th, 268 million.
  const wide: Space = { props: Array.from({ length: 14 }, (_, index) => ({ name: `p${index}`, options: ["a", "b", "c"], default: "a" })), states: [], reach: 1 };
  it("tries the conditions a wrong combination matches, not every condition there could be", () => {
    const wanted = new Map(cells(wide).map((cell): [string, string | null] => [lookAddr(cell, "root", BG), cell.values.p13 === "c" ? "red" : cell.values.p3 === "b" ? "blue" : "white"]));
    const rules = settle(empty(), wanted, wide);
    expect(rules).toEqual({ styles: { root: { [BG]: "white" } }, when: [{ if: { p3: "b" }, set: { root: { [BG]: "blue" } } }, { if: { p13: "c" }, set: { root: { [BG]: "red" } } }] });
    expect([...unfold(rules, wide)].every(([address, value]) => wanted.get(address) === value)).toBe(true);
  });
});
