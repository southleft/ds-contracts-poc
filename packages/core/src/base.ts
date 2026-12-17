// The last agreed copy: what all sides said the last time they matched, fact by fact.
import type { Value } from "./contract";
import type { FigmaNames, FigmaSet } from "./figma";
import type { Rules } from "./look";
import type { Decision, Relay } from "./merge";

export interface Base {
  base: 1;
  id: string;
  facts: Record<string, Value>;
  /** Figma has no stable name for a variant property, so identity is kept here instead. */
  figma: {
    /** The set these facts were agreed with. Another set starts from nothing. */
    nodeId?: string;
    /** Contract prop name to Figma property id, for true/false and text properties. */
    props: Record<string, string>;
    /** Variant node id to the contract values that node had. */
    variants: Record<string, Record<string, string>>;
  };
  /**
   * What sync put in the contract for another side while a third could not follow. Kept
   * until the sides agree on the fact or the contract says something else; left out when empty.
   */
  relayed?: Record<string, Relay>;
  /**
   * The look, per side: what that side and the contract last agreed on, as rules. Where a
   * side is behind, its copy keeps the old value, so it is never taken for a change.
   */
  look?: {
    code: Rules;
    figma: Rules;
    /** Options the contract got from another side whose look code has not shown yet. What code first shows there is where it stands. */
    unseen?: string[];
  };
}

export const emptyBase = (id: string): Base => ({ base: 1, id, facts: {}, figma: { props: {}, variants: {} } });

/**
 * Moves the last agreed copy forward. A fact moves only when every side that can read it
 * agrees, so a side that is still behind stays visibly behind on the next run.
 * Pass `set` as undefined when Figma was not read; its identity records are then kept.
 */
export function nextBase(prev: Base, decisions: Decision[], set: FigmaSet | null | undefined, names?: FigmaNames): Base {
  const read = set !== undefined && names !== undefined;
  const facts = { ...prev.facts };
  const relayed: Record<string, Relay> = {};
  for (const d of decisions) {
    // Figma took part in what was agreed. Without its word now, its facts stay where they are.
    const frozen = !read && prev.figma.nodeId !== undefined && d.cant.figma !== undefined;
    if (d.result !== "differs" && d.sides.length > 1 && !frozen) {
      const value = d.values[d.sides[0]!];
      if (value === undefined) delete facts[d.address];
      else facts[d.address] = value;
    }
    const relay = prev.relayed?.[d.address];
    const mine = d.values.contract ?? null;
    if (relay && relay.value === mine && mine !== (facts[d.address] ?? null)) relayed[d.address] = relay;
  }
  const open = { ...(Object.keys(relayed).length ? { relayed } : {}), ...(prev.look ? { look: prev.look } : {}) };
  if (!read) return { base: 1, id: prev.id, facts, figma: prev.figma, ...open };
  const figma: Base["figma"] = { ...(set ? { nodeId: set.nodeId } : {}), props: {}, variants: {} };
  for (const [key, prop] of names.props) if (prop.id !== undefined) figma.props[key] = prop.id;
  for (const variant of set?.variants ?? []) {
    const row: Record<string, string> = {};
    for (const [key, axis] of names.axes) {
      for (const [option, label] of axis.options) if (variant.values[axis.label] === label) row[key] = option;
    }
    if (Object.keys(row).length) figma.variants[variant.nodeId] = row;
  }
  return { base: 1, id: prev.id, facts, figma, ...open };
}

function sorted(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sorted);
  if (typeof value !== "object" || value === null) return value;
  const bag = value as Record<string, unknown>;
  return Object.fromEntries(Object.keys(bag).sort().map((key) => [key, sorted(bag[key])]));
}

/** Sorted keys, two-space JSON, trailing newline: the same bytes for the same facts. */
export const formatBase = (base: Base): string => JSON.stringify(sorted(base), null, 2) + "\n";
