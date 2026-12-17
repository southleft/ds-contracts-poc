// The rules of a look: what they say in every combination, the one way they are changed, and the words for a set of combinations.
import { RADII, REST, WIDTHS, canon, cellKey, cells, lookAddr, lookParts, restCell } from "./look";
import type { Cell, Rule, Rules, Space } from "./look";

type Sets = Rules["styles"];
/** The entries of an `if`: an enum prop and its option, or "state" and a state. */
type Entries = [string, string][];

const has = (bag: object, key: string): boolean => Object.prototype.hasOwnProperty.call(bag, key);
/** Puts an entry into a bag as its own, also under a name such as "__proto__", which a plain assignment would not keep. */
const put = <T>(bag: Record<string, T>, key: string, value: T): T => (Object.defineProperty(bag, key, { value, writable: true, enumerable: true, configurable: true }), value);
/** What a `styles` or a `set` says for one field of one part: a value, null for "nothing here", undefined when it is silent. */
const said = (sets: Sets, part: string, field: string): string | null | undefined => (has(sets, part) && has(sets[part]!, field) ? sets[part]![field] : undefined);
const holds = (entries: Entries, cell: Cell): boolean => entries.every(([key, value]) => (key === "state" ? cell.state : cell.values[key]) === value);

/** True where every entry of the rule's `if` holds. `state` names the state; any other key is an enum prop. */
export function matches(rule: Rule, cell: Cell): boolean {
  return holds(Object.entries(rule.if), cell);
}

/** Adds fields of a part to the names seen so far. What was seen first stays first. */
function note(names: Map<string, string[]>, part: string, fields: string[]): void {
  const list = names.get(part) ?? [];
  names.set(part, list);
  for (const field of fields) if (!list.includes(field)) list.push(field);
}

/** The parts the rules name, each with its fields, in first-seen order: `styles` first, then every rule. */
function named(rules: Rules): Map<string, string[]> {
  const names = new Map<string, string[]>();
  for (const sets of [rules.styles, ...rules.when.map((rule) => rule.set)]) {
    for (const [part, fields] of Object.entries(sets)) note(names, part, Object.keys(fields));
  }
  return names;
}

/** The place of the last rule that sets this field where the combination is. -1: none does, so `styles` has the say. */
export function ownerOf(rules: Rules, cell: Cell, part: string, field: string): number {
  for (let index = rules.when.length - 1; index >= 0; index--) {
    const rule = rules.when[index]!;
    if (said(rule.set, part, field) !== undefined && matches(rule, cell)) return index;
  }
  return -1;
}

/**
 * The rules that set one field, the last first, each with its place and its `if` as entries: the only ones that can own the field. Found once
 * for all combinations: asking every rule in every combination for every field took minutes on the first real system's Button (0056).
 */
type Setter = { index: number; entries: Entries };
const setters = (rules: Rules, part: string, field: string): Setter[] => rules.when.flatMap((rule, index): Setter[] => (said(rule.set, part, field) !== undefined ? [{ index, entries: Object.entries(rule.if) }] : [])).reverse();
/** As valueAt, among the rules that set the field. */
const valueAmong = (rules: Rules, among: Setter[], cell: Cell, part: string, field: string): string | null => {
  const owner = among.find((one) => holds(one.entries, cell));
  const value = said(owner ? rules.when[owner.index]!.set : rules.styles, part, field);
  return typeof value === "string" ? canon(value) : null;
};

/** What the rules say for one field in one combination, written the one way. Null: nothing. */
export function valueAt(rules: Rules, cell: Cell, part: string, field: string): string | null {
  const owner = ownerOf(rules, cell, part, field);
  const value = said(owner < 0 ? rules.styles : rules.when[owner]!.set, part, field);
  return typeof value === "string" ? canon(value) : null;
}

/** Every look address the rules give a value, with that value: `styles` first, then each matching rule, later rules winning. */
export function unfold(rules: Rules, space: Space): Map<string, string> {
  const out = new Map<string, string>();
  const fields = [...named(rules)].flatMap(([part, list]) => list.map((field) => ({ part, field, among: setters(rules, part, field) })));
  for (const cell of cells(space)) {
    for (const { part, field, among } of fields) {
      const value = valueAmong(rules, among, cell, part, field);
      if (value !== null) out.set(lookAddr(cell, part, field), value);
    }
  }
  return out;
}

/**
 * The conditions that at least one of the combinations still wrong (`left`) matches, each with the combinations of
 * `pool` it matches, in the order they are tried: fewest entries first, then earlier props first (the state counts
 * as after every prop), then options and states as listed. They are made a set of props at a time, from the
 * combinations themselves: every condition there could be is the product of all the options, and a contract
 * paired with a set that has other props had 248 million of them for one field.
 */
function* conditions(space: Space, withState: boolean, pool: Cell[], left: () => Cell[]): Generator<[Entries, Cell[]]> {
  const axes = space.props.map((prop): [string, string[]] => [prop.name, prop.options]);
  if (withState) axes.push(["state", [REST, ...space.states]]);
  // Which axes a condition names: none, then each one, then each pair, and so on.
  const picks: number[][] = [[]];
  for (const pick of picks) {
    if (!left().length) return;
    for (let next = (pick[pick.length - 1] ?? -1) + 1; next < axes.length; next++) picks.push([...pick, next]);
    const place = (cell: Cell) => pick.map((index) => axes[index]![1].indexOf((axes[index]![0] === "state" ? cell.state : cell.values[axes[index]![0]]) ?? ""));
    const rows = new Map<string, { at: number[]; hit: Cell[] }>();
    for (const at of left().map(place)) if (!rows.has(at.join())) rows.set(at.join(), { at, hit: [] });
    for (const cell of pool) rows.get(place(cell).join())?.hit.push(cell);
    const inOrder = [...rows.values()].sort((a, b) => a.at.reduce((d, at, n) => d || at - b.at[n]!, 0));
    for (const { at, hit } of inOrder) yield [pick.map((index, n): [string, string] => [axes[index]![0], axes[index]![1][at[n]!]!]), hit];
  }
}

const sameIf = (cond: Record<string, string>, entries: Entries): boolean => Object.keys(cond).length === entries.length && entries.every(([key, value]) => cond[key] === value);
const copy = (sets: Sets, keep: (part: string) => boolean = () => true): Sets =>
  Object.fromEntries(Object.entries(sets).filter(([part]) => keep(part)).map(([part, fields]) => [part, { ...fields }]));

/**
 * Changes rules so that every address in `wanted` unfolds to its value (null: to nothing) and
 * every other address of the space unfolds as before. Addresses outside the space are ignored.
 * The answer is a new object, kept small and readable: a field nothing is said about yet starts
 * from the resting combination, a value is edited in place where that is enough, and else the
 * least specific condition that fits is added.
 */
export function settle(rules: Rules, wanted: Map<string, string | null>, space: Space): Rules {
  const out: Rules = { ...rules, styles: copy(rules.styles), when: rules.when.map((rule) => ({ ...rule, if: { ...rule.if }, set: copy(rule.set) })) };
  const all = cells(space);
  const inside = new Set(all.map(cellKey));
  const names = named(rules);
  for (const address of wanted.keys()) {
    const at = lookParts(address);
    if (at && inside.has(at.cell)) note(names, at.part, [at.field]);
  }
  for (const [part, fields] of names) for (const field of fields) settleField(out, wanted, space, all, part, field);
  return out;
}

/** Settles one field of one part, in `out` itself. */
function settleField(out: Rules, wanted: Map<string, string | null>, space: Space, all: Cell[], part: string, field: string): void {
  // What each combination has to unfold to: the wanted value, or else what it unfolds to now.
  const target = new Map<Cell, string | null>();
  // The rules that set this field. Nothing here writes another field, so they are found again only after a write.
  let among = setters(out, part, field);
  const now = (cell: Cell) => valueAmong(out, among, cell, part, field);
  for (const cell of all) {
    const want = wanted.get(lookAddr(cell, part, field));
    target.set(cell, want === undefined ? now(cell) : want === null ? null : canon(want));
  }
  let wrong = new Set<Cell>();
  const check = () => void (wrong = new Set(all.filter((cell) => now(cell) !== target.get(cell))));
  const sets = (rule: Rule) => said(rule.set, part, field) !== undefined;
  /** Writes a value into an owner: a rule by its place, or `styles` (-1), where null takes the entry out. */
  const write = (owner: number, value: string | null, touched?: Cell[]) => {
    const bag = owner < 0 ? out.styles : out.when[owner]!.set;
    const fields = has(bag, part) ? bag[part]! : put(bag, part, {});
    if (owner < 0 && value === null) delete fields[field];
    else put(fields, field, value);
    // The rules that set the field are found once: a write only ever adds its own rule to them, the last one first.
    if (owner >= 0 && !among.some((one) => one.index === owner)) among = [...among, { index: owner, entries: Object.entries(out.when[owner]!.if) }].sort((a, b) => b.index - a.index);
    if (!touched) return check();
    for (const cell of touched) if (target.get(cell) === value) wrong.delete(cell); else wrong.add(cell);
  };
  /**
   * Adds the first condition that fits, again and again, until nothing in the pool is wrong. A condition
   * fits when the pool's combinations it matches share one target and one of them is wrong. One pass
   * is enough: a condition that does not fit now never will, because nothing right is made wrong.
   */
  const append = (pool: Cell[], withState: boolean) => {
    let left = pool.filter((cell) => wrong.has(cell));
    for (const [entries, hit] of conditions(space, withState, pool, () => left)) {
      if (!left.length) return;
      if (!hit.some((cell) => wrong.has(cell))) continue;
      const value = target.get(hit[0]!) ?? null;
      if (hit.some((cell) => target.get(cell) !== value)) continue;
      // A rule with the same `if` takes the value, unless a later rule would then speak over it.
      const last = among[0]?.index ?? 0;
      let twin = last;
      while (twin < out.when.length && !sameIf(out.when[twin]!.if, entries)) twin++;
      if (twin === out.when.length) twin = -1;
      // No later rule sets the field, so this write changes the combinations the condition matches and no other: only those are looked at again.
      // (Looking at every combination under every rule after each write took minutes on the first real system's Button.)
      write(twin < 0 ? out.when.push({ if: Object.fromEntries(entries), set: {} }) - 1 : twin, value, pool === all ? hit : all.filter((cell) => holds(entries, cell)));
      left = left.filter((cell) => wrong.has(cell));
    }
  };

  check();
  if (!wrong.size) return;
  if (typeof said(out.styles, part, field) !== "string" && !out.when.some(sets)) {
    // First fold: nothing is said yet. Start from the resting combination, then tell the resting ones apart.
    const rest = cellKey(restCell(space));
    const start = [all.find((cell) => cellKey(cell) === rest), ...all].map((cell) => cell && target.get(cell)).find((value) => typeof value === "string");
    if (typeof start === "string") write(-1, start);
    append(all.filter((cell) => cell.state === REST), false);
  }
  // Edit in place: an owner whose combinations all want one value takes that value.
  const owners = all.map((cell) => among.find((one) => holds(one.entries, cell))?.index ?? -1);
  const owned = new Map<number, Cell[]>();
  all.forEach((cell, index) => (owned.get(owners[index]!) ?? owned.set(owners[index]!, []).get(owners[index]!)!).push(cell));
  for (const [owner, list] of owned) {
    const value = target.get(list[0]!) ?? null;
    // A write to an owner changes the combinations it owns and no other, so only those are looked at again.
    if (list.some((cell) => wrong.has(cell)) && list.every((cell) => target.get(cell) === value)) write(owner, value, list);
  }
  append(all, true);
  if (wrong.size) throw new Error(`cannot write rules for ${part}/${field}: a prop named "state" reads as the state, so give that prop another name in the contract`);
}

/**
 * The rules without what no longer exists: parts that are not in `parts`, rules whose `if` names a prop,
 * an option or a state the space does not have, and rules that this leaves with nothing to set.
 */
export function prune(rules: Rules, space: Space, parts: string[]): Rules {
  const known = (key: string, value: string) => (key === "state" ? [REST, ...space.states] : (space.props.find((prop) => prop.name === key)?.options ?? [])).includes(value);
  const keep = (part: string) => parts.includes(part);
  const when = rules.when.flatMap((rule) => {
    const set = copy(rule.set, keep);
    const emptied = Object.keys(rule.set).length > 0 && !Object.keys(set).length;
    return emptied || !Object.entries(rule.if).every(([key, value]) => known(key, value)) ? [] : [{ ...rule, if: { ...rule.if }, set }];
  });
  return { ...rules, styles: copy(rules.styles, keep), when };
}

/**
 * The combinations with these keys, in words: the one condition that matches exactly them
 * ("size=sm, state=hover", or "every combination"), or else how many of all they are.
 */
export function cover(keys: Iterable<string>, space: Space): string {
  const given = new Set(keys);
  const all = cells(space);
  const meant = all.filter((cell) => given.has(cellKey(cell)));
  const count = `${meant.length} of ${all.length} combinations`;
  if (!meant.length) return count;
  // The condition holds for each of them, so it is made of what they all share, prop by prop and then the state. Trying every condition
  // there is took minutes for a component with nine props.
  const of = (cell: Cell, key: string) => (key === "state" ? cell.state : cell.values[key]);
  const shared = [...space.props.map((prop) => prop.name), "state"].filter((key) => meant.every((cell) => of(cell, key) === of(meant[0]!, key)));
  // Which of those hold in each combination, as bits: a pick of them says exactly these where no other combination has every bit of it.
  const bits = all.map((cell) => shared.reduce((n, key, i) => (of(cell, key) === of(meant[0]!, key) ? n | (1 << i) : n), 0));
  const exact = (pick: number[]) => ((mask) => bits.reduce((n, held) => n + Number((held & mask) === mask), 0) === meant.length)(pick.reduce((n, i) => n | (1 << i), 0));
  if (!exact(shared.map((_, i) => i))) return count;
  // The fewest entries first, then earlier props first, as before.
  const picks: number[][] = [[]];
  for (const pick of picks) {
    if (exact(pick)) return pick.map((i) => `${shared[i]}=${of(meant[0]!, shared[i]!)}`).join(", ") || "every combination";
    for (let next = (pick[pick.length - 1] ?? -1) + 1; next < shared.length; next++) picks.push([...pick, next]);
  }
  return count;
}

/**
 * Four sides or four corners that say the same thing in the same combinations are told as one,
 * under `border-width` or `border-radius`. `keyOf` gives the key a line would have under another field.
 */
export function foldSides<T extends { field: string; cells: string[] }>(lines: Map<string, T>, keyOf: (line: T, field: string) => string): void {
  for (const [short, longs] of [["border-width", WIDTHS], ["border-radius", RADII]] as const) {
    for (const first of [...lines.values()].filter((line) => line.field === longs[0])) {
      const keys = longs.map((field) => keyOf(first, field));
      if (keys.some((key) => lines.get(key)?.cells.join() !== first.cells.join())) continue;
      for (const key of keys.slice(1)) lines.delete(key);
      first.field = short;
    }
  }
}
