// The three-way merge: contract, code and Figma, each compared with the last agreed value.
import type { Prop, Value } from "./contract";
import { addr, parts, sidesFor } from "./facts";
import type { Facts, Reading, Side } from "./facts";

export interface Decision {
  address: string;
  /** match: every side agrees. differs: two readable sides disagree. cant: a side could not read it. */
  result: "match" | "differs" | "cant";
  base: Value | undefined;
  /** The sides that take part in this fact and could read it. */
  sides: Side[];
  /** What each readable side has. A side listed in `sides` with no entry here does not have the fact. */
  values: Partial<Record<Side, Value>>;
  cant: Partial<Record<Side, string>>;
  /** write: one change wins. held: a removal waiting for --allow-delete. conflict: listed, nothing written. */
  action: "none" | "write" | "held" | "conflict";
  /** The value to write. Undefined with `write` or `held` means "remove it". */
  winner?: Value;
  from: Side[];
  to: Side[];
  /** The sides that were in conflict over it, where `--prefer` settled the conflict. `from` is then the side it was settled for. */
  settled?: Side[];
}

/** A value sync put in the contract for other sides: what it wrote (null: it took the fact out), and for which sides. */
export interface Relay {
  value: Value | null;
  from: Side[];
}

export interface MergeOptions {
  allowDelete?: boolean;
  /** Why a side given as null was not read. */
  unread?: Partial<Record<Side, string>>;
  /** What the contract has only because sync passed it on, by address. */
  relayed?: Record<string, Relay>;
  /** The side whose value settles a conflict. Left out: a conflict writes nothing. */
  prefer?: Side;
  /** The contract's props, for what it keeps on one side (0054). */
  props?: Prop[];
}

const ORDER: Side[] = ["contract", "code", "figma"];

/** Facts that must move together: one prop, or one state with its label. */
export function group(address: string): string {
  const p = parts(address);
  if (p[0] === "props") return addr("props", p[1] ?? "");
  if (p[1] === "figma") return p[2] === "values" ? addr("states", p[3] ?? "") : "states/figma";
  return address;
}

export function merge(base: Facts, sides: Partial<Record<Side, Reading | null>>, options: MergeOptions = {}): Decision[] {
  const addresses = new Set<string>(base.keys());
  for (const side of ORDER) for (const address of sides[side]?.facts.keys() ?? []) addresses.add(address);

  const decisions: Decision[] = [];
  /** Facts the contract gives up again, because the side they came from took them back. */
  const taken = new Set<string>();
  for (const address of addresses) {
    const was = base.get(address);
    // What the other side would call a prop that is kept on one side is no fact.
    if (!sidesFor(address, options.props).length) continue;
    const d: Decision = { address, result: "match", base: was, sides: [], values: {}, cant: {}, action: "none", from: [], to: [] };
    for (const side of sidesFor(address, options.props)) {
      const reading = sides[side];
      const reason = reading ? reading.cant.get(address) : (options.unread?.[side] ?? "not read");
      if (reason !== undefined) {
        d.cant[side] = reason;
        continue;
      }
      d.sides.push(side);
      const value = reading!.facts.get(address);
      if (value !== undefined) d.values[side] = value;
    }
    const now = new Set(d.sides.map((side) => d.values[side]));
    if (d.sides.length < 2 || (now.size === 1 && Object.keys(d.cant).length)) d.result = "cant";
    else if (now.size > 1) {
      d.result = "differs";
      // What sync put in the contract for another side is that side's change, not the contract's own.
      const relay = options.relayed?.[address];
      const passed = relay !== undefined && (d.values.contract ?? null) === relay.value;
      d.from = d.sides.filter((side) => d.values[side] !== was && !(passed && side === "contract"));
      if (relay && !d.from.length) {
        // No other side has it now. Where the side it came from can be read, it was taken back there.
        const back = relay.from.every((side) => d.sides.includes(side));
        d.from = back ? relay.from : ["contract"];
        if (back) taken.add(address);
      }
      const news = new Set(d.from.map((side) => d.values[side]));
      if (news.size === 1) {
        d.winner = [...news][0];
        d.to = d.sides.filter((side) => d.values[side] !== d.winner);
        d.action = d.winner === undefined && !options.allowDelete && !taken.has(address) ? "held" : "write";
      } else d.action = "conflict";
    }
    decisions.push(d);
  }
  /** Settles a fact for the preferred side, where that side can say it: its value as it is now goes to every side that has another. */
  const settle = (d: Decision): boolean => {
    const side = options.prefer;
    if (side === undefined || !d.sides.includes(side)) return false;
    d.winner = d.values[side];
    // Settled once, it keeps the sides that were in conflict, also when the prop is taken as a whole afterwards.
    [d.settled, d.from, d.to] = [d.settled ?? d.from, [side], d.sides.filter((other) => d.values[other] !== d.winner)];
    d.action = d.winner === undefined && !options.allowDelete && !taken.has(d.address) ? "held" : "write";
    return true;
  };
  for (const d of decisions) if (d.action === "conflict") settle(d);
  /**
   * A fact the preferred side has no part in (where code finds a prop, or Figma its label) follows a prop that is taken as a whole:
   * it goes where the prop goes, and where the prop stays, the side that lost the fact gets it back.
   */
  const follow = (d: Decision, stays: boolean): boolean => {
    const has = d.sides.filter((side) => d.values[side] !== undefined);
    if (stays && has.length !== 1) return true;
    [d.winner, d.to] = [stays ? d.values[has[0]!] : undefined, stays ? d.sides.filter((side) => !has.includes(side)) : has];
    [d.settled, d.from, d.action] = [d.settled ?? d.from, [options.prefer!], stays || options.allowDelete ? "write" : "held"];
    return true;
  };

  const blocked = new Set(decisions.filter((d) => d.action === "conflict").map((d) => group(d.address)));
  // A prop removed on one side and changed on another is a conflict, not half a removal.
  for (const d of decisions) {
    const p = parts(d.address);
    const removal = p[0] === "props" && p[2] === "type" && d.winner === undefined && (d.action === "write" || d.action === "held") && !taken.has(d.address);
    const changed = (o: Decision) => o.action === "write" && o.winner !== undefined && group(o.address) === group(d.address);
    // With a preferred side the whole prop goes that side's way, where that side can say every fact of it that differs and that it has a part in.
    const [prefer, whole] = [options.prefer, decisions.filter((o) => o.result === "differs" && group(o.address) === group(d.address))];
    const way = prefer !== undefined && whole.every((o) => o.sides.includes(prefer) || !sidesFor(o.address, options.props).includes(prefer));
    if (removal && decisions.some(changed) && !(way && whole.every((o) => (o.sides.includes(prefer!) ? settle(o) : follow(o, d.values[prefer!] !== undefined))))) blocked.add(group(d.address));
  }
  for (const d of decisions) {
    if (d.action !== "none" && d.action !== "conflict" && blocked.has(group(d.address))) {
      d.action = "conflict";
      d.to = [];
      // Nothing is written for it, so nothing was settled: it is the conflict it was, between the sides it was between.
      if (d.settled) d.from = d.settled;
      if (d.settled) delete d.winner;
      delete d.settled;
    }
  }
  return decisions;
}
