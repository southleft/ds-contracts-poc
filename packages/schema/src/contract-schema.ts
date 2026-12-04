import {scalarTextSizeInput} from './scalar-text-size-input.js';
export {scalarTextSizeInput} from './scalar-text-size-input.js';
import {LineBoxSchema,TextByCombinationSchema,TextBaselineSchema,TextWrapSchema,resolveTextByCombination,type LineBox,type TextBaseline,type TextByCombination,type TextWrap} from './text-by-combination.js';
export * from './text-by-combination.js';
import {VectorStrokeTableSchema,VectorStrokeOverrideSchema} from './vector-stroke.js';
export * from './vector-stroke.js';
import {TextAppearanceOverrideSchema,TextAppearanceTableSchema,type TextAppearanceOverride,type TextAppearanceTable} from './text-appearance.js';
export * from './text-appearance.js';
import {SolidFillSourceBindingsSchema,SolidFillObservedBindingSchema,type SolidFillObservedBinding} from './solid-fill-binding.js';
import {PRESENCE_STATES,validateStatePresence} from './state-presence.js';
export * from './state-presence.js';
import {allocateInstanceAffine} from './instance-affine.js';
export * from './instance-affine.js';
import {nativeLineIssue,nativeLineFootprint} from './native-line.js';
import {normalizeAbsoluteGeometry} from './absolute-geometry.js';
export * from './native-line.js';
/**
 * The contract schema — the shape of the single source of truth. (v2)
 *
 * Defined in Zod so the generator gets runtime validation + inferred TS types,
 * and a JSON Schema can be emitted for editor tooling and non-TS consumers
 * (see scripts/emit-schema.ts → contracts/contract.schema.json).
 *
 * Design lineage (deliberate borrowing, not invention):
 *   - member model shape: Custom Elements Manifest (props/slots/parts)
 *   - prop/value binding grammar: Figma Code Connect
 *   - dual-anchor identity: DTCG $extensions pattern (rename-safe IDs per side),
 *     spelled `bindings.<surface>.anchors` since v17 (one namespace per tool
 *     at every level — see ContractBindingsSchema)
 *
 * v2 adds COMPOSITION — the three concrete decisions:
 *   1. Anatomy is a NESTED TREE (parts contain parts). Contracts are authored
 *      and reviewed by humans; a tree reads like the component. (Streaming
 *      payload formats like A2UI flatten to adjacency lists — that is a
 *      transport concern; a contract is a source document.)
 *   2. SLOTS are constrained insertion points: `accepts` lists contract IDs.
 *      Each surface resolves those IDs through the referenced contracts'
 *      anchors (code importPath / Figma componentSetKey → INSTANCE_SWAP
 *      preferredValues). CEM declares slots but cannot constrain them; the
 *      constraint is what makes generation and parity checkable.
 *   3. NESTED COMPONENT REFS point at other contracts by ID with fixed prop
 *      values (spelled in canonical values; each surface maps them through
 *      the child contract's own bindings). Composition never duplicates a
 *      child's definition.
 */
import {SolidFillCompositionSchema,SolidFillCompositionTableSchema,type SolidFillComposition} from './solid-fill-composition.js';
export {FillStackSchema, FillStackTableSchema, resolveFillStack, fillStackPaintCss, type FillStack, type FillStackPaint, type FillStackTable} from './fill-stack.js';
import {FillStackSchema, FillStackTableSchema, type FillStack, type FillStackTable} from './fill-stack.js';
export {SolidFillCompositionSchema, solidFillCompositionCss, solidFillCompositionTokenCss, solidFillCompositionPaint, SolidFillCompositionTableSchema, resolveSolidFillComposition, resolveSolidFillToken, type SolidFillCompositionTable, type SolidFillComposition} from './solid-fill-composition.js';
import { filledPathMask, filledPathsIssue } from './filled-path.js';
export { filledPathIssue, filledPathsIssue, filledPathMask, type FilledPath } from './filled-path.js';
import { strokedPathGeometryIssue } from './stroked-path.js';
export { strokedPathIssue, strokedPathGeometryIssue, strokedPathDimensionOk, strokedPathSvg, type StrokedPath } from './stroked-path.js';
import * as z from "zod";
import { DECLARABLE_ARCHETYPES } from "./archetype.js";

/** The archetype vocabulary is part of the live document (v19 `archetype`),
 *  so it re-exports from here and the repo's scripts/contract-schema.ts shim
 *  carries it too — one map, reachable by every existing import path. */
export {
  ARCHETYPES,
  DECLARABLE_ARCHETYPES,
  archetypeOf,
  kebabName,
  resolveArchetype,
  type Archetype,
  type DeclaredArchetype,
  type ResolvedArchetype,
} from "./archetype.js";

/** SCHEMA 17 — the v16 → v17 renames, as the refusal messages the schema
 *  prints. One table: the tombstone fields (`figmaRepresentation`,
 *  `figmaStatePreviews`, `anchors`, `slot.figmaProperty`) quote it, the
 *  migrate codemod (./migrate.ts) implements it, CHANGELOG/docs cite it. */
export const LEGACY_V16 = {
  figmaRepresentation:
    "figmaRepresentation was renamed in schema 17 — spell it bindings.figma.representation (codemod: ds-contracts migrate <dir> / npm run contracts:migrate)",
  figmaStatePreviews:
    "figmaStatePreviews was renamed in schema 17 — spell it bindings.figma.statePreviews (codemod: ds-contracts migrate <dir> / npm run contracts:migrate)",
  anchors:
    "anchors was renamed in schema 17 — spell anchors.figma as bindings.figma.anchors and anchors.code as bindings.code.anchors (codemod: ds-contracts migrate <dir> / npm run contracts:migrate)",
  slotFigmaProperty:
    "slot.figmaProperty was renamed in schema 17 — spell it slot.bindings.figma.property (codemod: ds-contracts migrate <dir> / npm run contracts:migrate)",
} as const;

/** THE CLOSED INTERACTION-STATE VOCABULARY. A `state` is a PSEUDO-CLASS
 *  PLANE — a rendering the same component instance takes without any prop
 *  changing. Anything a prop selects (checked, expanded, selected) is a
 *  VARIANT AXIS, not a state, and must be modelled as an enum prop.
 *
 *  This constant is the SINGLE source of that list: the contract `states`
 *  enum below, the extraction's mint-property suffix parser
 *  (`extract/computed/fuse.ts` STATE_SUFFIXES) and the capture-config
 *  load-time referee (`extract/computed/capture.ts` loadConfig) all read it.
 *  Before the state-plane projection round they were three independent
 *  spellings, and a config that named a state outside the list (MUI Switch's
 *  `checked`) minted channels — `background-color-state-checked` — that
 *  re-parsed as nothing and that NO emitter rendered. */
export const CONTRACT_STATES = [
  "hover",
  "active",
  "focus-visible",
  "disabled",
] as const;
export type ContractState = (typeof CONTRACT_STATES)[number];

/** A DTCG token reference, optionally containing `{propName}` substitution
 *  placeholders that expand over an enum prop's values.
 *  e.g. "{color.action.{variant}.background}" */
export const TokenRefSchema = z
  .string()
  .regex(
    /^\{[a-z0-9.{}-]+\}$/i,
    'Token reference must be brace-wrapped, e.g. "{color.action.primary.background}"',
  )
  // B.16 (docs/23) — THE DEFAULTLESS-AXIS WALL, named. The regex above
  // already forbids "_", but its brace-wrap message never said so: a capture
  // config whose `enumeration.unsetLabel` was the old drafter default
  // "__unset" minted that string into every defaultless-axis token path and
  // fusion died with ~40 "must be brace-wrapped" errors, none mentioning the
  // underscore. This refine adds the actual rule BY NAME whenever an
  // underscore-bearing ref is refused; it rejects nothing the regex did not
  // already reject.
  .refine((v) => !v.includes("_"), {
    message:
      'token refs may not contain underscores (path grammar: letters, digits, ".", "-"); ' +
      'if this is the "__unset" defaultless-axis sentinel, the axis needs a reviewed default ' +
      'in the capture config — set enumeration.unsetLabel to a token-ref-legal label ' +
      '(e.g. "unset") and pin the axis in baseCombo',
  });

const EnumTypeSchema = z.strictObject({
  enum: z.array(z.string()).min(1),
});

/** v7: a structured/array prop — a list of records with scalar fields
 *  (Breadcrumbs items, Select options). CODE-ONLY by declared fidelity
 *  limit: the canvas has no list-of-records property type, so the figma
 *  binding kind is 'NONE' and every design-side consumer skips the prop.
 *  Code renders `Array<{ field: type; … }>` with no default (an optional
 *  array — undefined means "not provided", never a silent []). */
const ArrayTypeSchema = z.strictObject({
  arrayOf: z.record(z.string(), z.union([z.enum(["text", "number", "boolean"]), EnumTypeSchema])),
});

// Scoped to the opt-in omission boundary: do not silently reinterpret older
// contracts. Both React emitters bind aliases directly as strict-module local
// identifiers; they also own the names below (parameters, rest binding,
// content/style props, CSS-module import and class composition local).
const OMITTED_BINDING_RESERVED = new Set([
  'await', 'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger',
  'default', 'delete', 'do', 'else', 'enum', 'export', 'extends', 'false',
  'finally', 'for', 'function', 'if', 'implements', 'import', 'in',
  'instanceof', 'interface', 'let', 'new', 'null', 'package', 'private',
  'protected', 'public', 'return', 'static', 'super', 'switch', 'this',
  'throw', 'true', 'try', 'typeof', 'var', 'void', 'while', 'with', 'yield',
  'arguments', 'eval', 'undefined',
  'ref', 'rest', 'classes', 'styles', 'style', 'className', 'children',
]);

export const isSupportedOmittedCodeBinding = (name: string): boolean =>
  /^[a-z][A-Za-z0-9]*$/.test(name) && !OMITTED_BINDING_RESERVED.has(name);

/** Data props, slots and events share one consumer namespace. Event helpers
 * also introduce deterministic local bindings. Check only target omission
 * aliases; unrelated historical admission rules are unchanged. */
export function omittedCodeBindingConflicts(contract: unknown, aliases: readonly string[]): string[] {
  const record = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
  if (!record(contract) || !aliases.length) return [];
  const counts = new Map<string, number>();
  const add = (value: unknown): void => { if (typeof value === 'string') counts.set(value, (counts.get(value) ?? 0) + 1); };
  const codeName = (value: unknown): unknown => record(value) && record(value.bindings) && record(value.bindings.code) ? value.bindings.code.prop : undefined;
  const props = Array.isArray(contract.props) ? contract.props.filter(record) : [];
  props.forEach(p => {
    add(codeName(p));
    if (record(p.bindings) && record(p.bindings.code) && record(p.bindings.code.initial)) add(p.bindings.code.initial.prop);
  });
  const walkPart = (part: unknown): void => {
    if (!record(part)) return;
    if (record(part.slot)) add(part.slot.name);
    if (record(part.parts)) Object.values(part.parts).forEach(walkPart);
  };
  if (record(contract.anatomy)) Object.values(contract.anatomy).forEach(walkPart);
  if (record(contract.selection)) {
    const selection = contract.selection;
    add(codeName(selection));
    const code = codeName(props.find(p => p.name === selection.valueProp));
    if (typeof code === 'string') add(`${code}Prop`);
  }
  for (const event of Array.isArray(contract.events) ? contract.events : []) {
    if (!record(event)) continue;
    add(codeName(event));
    if (typeof event.name === 'string') add(`handle${pascal(event.name)}`);
    if (record(event.toggles)) {
      const code = codeName(props.find(p => p.name === (event.toggles as Record<string, unknown>).prop));
      if (typeof code === 'string') { add(`${code}Prop`); add(`${code}Uncontrolled`); add(`set${pascal(code)}Uncontrolled`); }
    }
  }
  return [...new Set(aliases)].filter(name => (counts.get(name) ?? 0) > 1).sort();
}

export const PropSchema = z
  .strictObject({
    name: z.string(),
    description: z.string().optional(),
    /** "boolean" | "text" | "number" | { enum: [...] } | { arrayOf: {...} } */
    type: z.union([
      z.literal("boolean"),
      z.literal("text"),
      z.literal("number"),
      EnumTypeSchema,
      ArrayTypeSchema,
    ]),
    default: z.union([z.string(), z.boolean(), z.number()]).optional(),
    /** Text props may be required (no default in the code signature). */
    required: z.boolean().optional(),
    /** How this prop manifests on each side. Neither side is primary;
     *  the contract owns the canonical name and value set. */
    bindings: z.strictObject({
      figma: z.strictObject({
        /** 'NONE' (v7): the prop has no canvas manifestation — a declared
         *  fidelity limit; only legal (and required) for arrayOf props. */
        kind: z.enum(["VARIANT", "BOOLEAN", "TEXT", "INSTANCE_SWAP", "NONE"]),
        /** Required unless kind is 'NONE' (enforced below). */
        property: z.string().optional(),
        /** canonical value → Figma variant value, e.g. { "primary": "Primary" } */
        values: z.record(z.string(), z.string()).optional(),
        /** Canvas-only option for an omitted, defaultless enum/boolean prop. This
         * label is NOT a public enum value or a code default. Opt-in keeps
         * historical contracts' named undrawn-base-plane refusal intact. */
        unsetValue: z.string().optional(),
      }),
      code: z.strictObject({
        prop: z.string(),
        /** React uncontrolled initializer for this state axis. Values use the
         * same public mapping; the optional fallback is a canonical enum key. */
        initial: z.strictObject({
          prop: z.string().refine(name => isSupportedOmittedCodeBinding(name) && !['constructor','prototype'].includes(name), 'unsupported initial code prop identifier'),
          default: z.string().optional(),
        }).optional(),
        /** Canonical enum option -> exact public code value. This is an
         * explicit bijection, never a truthiness/string coercion. */
        values: z.record(z.string(), z.union([z.string(), z.boolean(), z.number().finite(), z.null()])).optional(),
      }),
    }),
  })
  .refine(
    (p) =>
      p.bindings.figma.kind === "NONE" ||
      typeof p.bindings.figma.property === "string",
    {
      message: 'bindings.figma.property is required unless kind is "NONE"',
      path: ["bindings", "figma", "property"],
    },
  )
  .refine(
    (p) =>
      p.bindings.figma.kind !== "NONE" ||
      p.bindings.figma.property === undefined,
    {
      message:
        'kind "NONE" declares no canvas property — omit bindings.figma.property',
      path: ["bindings", "figma", "property"],
    },
  )
  .superRefine((p, ctx) => {
    const codeValues = p.bindings.code.values;
    if (codeValues !== undefined) {
      const issue = (message: string) => ctx.addIssue({ code: 'custom', path: ['bindings', 'code', 'values'], message });
      if (typeof p.type !== 'object' || !('enum' in p.type) || p.bindings.figma.kind !== 'VARIANT') {
        issue('code values require an enum with a VARIANT binding');
      } else {
        const keys = Object.keys(codeValues);
        if (keys.length !== p.type.enum.length || !p.type.enum.every(v => Object.hasOwn(codeValues, v)))
          issue('code values must cover exactly every canonical enum option');
        if (p.type.enum.some(v => !/^[a-zA-Z][a-zA-Z0-9-]*$/.test(v))) issue('mapped canonical options must be safe identifiers; code values may use arbitrary strings');
        if (!p.required && p.default === undefined && p.bindings.figma.unsetValue === undefined)
          issue('optional mapped enums without defaults require an explicit native omission option');
        if (p.bindings.figma.property !== p.bindings.figma.property?.trim()) issue('mapped native property must be trimmed');
        const labels = p.type.enum.map(v => p.bindings.figma.values?.[v] ?? v);
        if (new Set(labels).size !== labels.length || labels.some(v => !v.trim() || v !== v.trim() || /[,=\r\n]/.test(v)) || !p.bindings.figma.property?.trim() || /[,=\r\n]/.test(p.bindings.figma.property))
          issue('mapped values require distinct unambiguous native labels and property identity');
        if (Object.values(codeValues).some(v => Object.is(v, -0))) issue('negative zero is not a distinct supported code value');
        const identities = Object.values(codeValues).map(v => JSON.stringify(v));
        if (new Set(identities).size !== identities.length) issue('code values must be distinct typed scalar values');
        if (p.default !== undefined && (typeof p.default !== 'string' || !p.type.enum.includes(p.default)))
          issue('mapped enum default must name a canonical enum option');
        if (!isSupportedOmittedCodeBinding(p.bindings.code.prop)) issue('unsupported mapped code prop identifier');
      }
    }
    const label = p.bindings.figma.unsetValue;
    if (label === undefined) return;
    const path = ['bindings', 'figma', 'unsetValue'];
    if (!(p.type === 'boolean' || (typeof p.type === 'object' && 'enum' in p.type)) ||
        p.bindings.figma.kind !== 'VARIANT' || p.default !== undefined || p.required === true) {
      ctx.addIssue({ code: 'custom', path, message: 'unsetValue requires an optional defaultless enum or boolean with a VARIANT binding' });
      return;
    }
    if (!label.trim() || label !== label.trim() || /[,=\r\n]/.test(label))
      ctx.addIssue({ code: 'custom', path, message: 'unsetValue must be a non-empty, trimmed Figma option without comma, equals or newline delimiters' });
    if (/^(true|false)$/i.test(label))
      ctx.addIssue({ code: 'custom', path, message: 'unsetValue cannot be a boolean-axis option' });
    if (!isSupportedOmittedCodeBinding(p.bindings.code.prop))
      ctx.addIssue({ code: 'custom', path: ['bindings', 'code', 'prop'], message: 'unsupported omitted-plane code binding: invalid identifier or reserved/generated binding collision' });
    const domain = p.type === 'boolean' ? ['false', 'true'] : p.type.enum;
    if (p.type === 'boolean' && Object.keys(p.bindings.figma.values ?? {}).some(v => !domain.includes(v)))
      ctx.addIssue({ code: 'custom', path, message: 'boolean omission bindings may map only false and true' });
    const options = domain.map(v => p.bindings.figma.values?.[v] ?? v);
    if (options.some(v => !v.trim() || v !== v.trim() || /[,=\r\n]/.test(v)) || new Set(options).size !== options.length ||
        !p.bindings.figma.property?.trim() || /[,=\r\n]/.test(p.bindings.figma.property))
      ctx.addIssue({ code: 'custom', path, message: 'unsetValue requires distinct, unambiguous public canvas options and an axis identity without delimiters' });
    const identity = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!identity(label) || domain.some(v => identity(v) === identity(label) || identity(p.bindings.figma.values?.[v] ?? v) === identity(label)))
      ctx.addIssue({ code: 'custom', path, message: 'unsetValue collides with a public variant option after canonicalization' });
  });

// ---------------------------------------------------------------------------
// GRID layout grammar (A2, implements the PINNED proposal
// docs/research/layout-grammar-proposal.md G1–G7 against the probe receipts
// docs/research/grid-recon-probes.md P1–P14). Declared-track grids ONLY: a
// fixed list of row/column tracks, explicit (or order-deterministic)
// placement, spans, two gaps, per-child alignment. The solver half of CSS
// grid is REFUSED BY NAME below — never silently dropped, never approximated.
// ---------------------------------------------------------------------------

/** G7 — the refusal fence. One message per named construct, each citing the
 *  probe-proven dead end. The Zod schemas below quote these verbatim so a
 *  refusal is greppable by its conformance name
 *  (conformance/layout-cases-draft/MANIFEST.json ids). */
export const GRID_REFUSALS: Record<string, string> = {
  "grid-track-zero":
    "grid-track-zero: 0px/0fr tracks are refused — the Plugin API SILENTLY REWRITES them " +
    "(P2b: {FIXED,0} reads back snapped to the rendered px, {FLEX,0} clamps to 1fr); the schema " +
    "refuses so the emitter can never trigger the rewrite",
  "grid-track-percent":
    "grid-track-percent: percent tracks are refused — the track-type enum is FLEX | FIXED | HUG " +
    "(P2b exact error: \"Invalid enum value. Expected 'FLEX' | 'FIXED' | 'HUG', received 'PERCENT'\")",
  "grid-track-minmax":
    "grid-track-minmax: minmax() tracks are refused — no canvas spelling exists " +
    "(P6 exact error: \"Unrecognized key(s) in object: 'min', 'max'\" on gridColumnSizes)",
  "grid-auto-fit-minmax":
    "grid-auto-fit-minmax: repeat(auto-fit/auto-fill, …) is refused — the canvas track count is a " +
    "fixed number with no repeat-to-fit concept (P1 reflection); a viewport-responsive track COUNT " +
    "is a reflow family one frame cannot carry",
  "grid-subgrid":
    "grid-subgrid: subgrid is refused — no track-inheritance property exists anywhere in the " +
    "reflected Plugin API inventory (P1); a nested grid with copied literal tracks is a DIFFERENT " +
    "fact and must not be passed off as subgrid",
  "grid-flow-column":
    "grid-flow-column: grid-auto-flow: column is refused — gridItemsPositioning is exactly " +
    "'MANUAL' | 'ROW_AUTO_FLOW' (P5: COLUMN_AUTO_FLOW rejected); refusing beats a silent transpose",
  "grid-flow-dense":
    "grid-flow-dense: grid-auto-flow: dense is refused — dense packing is SOLVER OUTPUT, not a " +
    "declared fact, and the enum rejects it anyway (P5: DENSE rejected)",
  "grid-implicit-tracks":
    "grid-implicit-tracks: placement beyond the declared track list is refused — the canvas absorbs " +
    "overflow by REWRITING the declaration (P9: MANUAL append grew gridRowCount 2→3) or under-reports " +
    "it (P9: ROW_AUTO_FLOW anchors exceeded gridRowCount); the contract never relies on implicit tracks",
  "grid-align-stretch-keyword":
    "grid-align-stretch-keyword: an explicit stretch ALIGN fact is refused — the canvas align enum " +
    "rejects STRETCH (P3); stretch is spelled as the ABSENCE of alignment plus fill sizing (G3), a " +
    "named LOWERED disposition, never a silent normalization",
  "grid-baseline-align":
    "grid-baseline-align: baseline alignment in a grid cell is refused — the canvas align enum " +
    "rejects BASELINE (P3)",
  "grid-negative-line":
    "grid-negative-line: negative line indexes are refused — the anchor API has no negative-index " +
    "concept (gridRow/ColumnAnchorIndex are 0-based cells, P3); proposers lower RESOLVABLE negatives " +
    "to absolute indexes (LOWERED) and refuse unresolvable ones",
  "grid-child-grow":
    "grid-child-grow: layout.grow on a child of a grid parent is refused — the Plugin API silently " +
    "ACCEPTS layoutGrow on grid children with no layout effect (P4); the schema refuses what the " +
    "platform would silently swallow",
  // --- G7′, added by the composition round (2026-08-08, probes GP1–GP15) ---
  "grid-hug-flex-axis":
    "grid-hug-flex-axis: an intrinsically-sized axis (literals width/height \"fit-content\") is refused " +
    "on an axis whose declared track list contains an {fr} track — NO write order satisfies both " +
    "(GP1/GP5/GP12: hugging AFTER the tracks normalizes every FLEX track on that axis to HUG and the " +
    "ratio is silently gone; GP8/GP1b: hugging BEFORE the tracks preserves the ratio but the hug is " +
    "INERT — the node reports layoutSizing HUG and stays its FIXED size, a readback that lies to the " +
    "differ). CSS agrees: 1fr resolves against a definite size, so this fact exists on neither surface",
  "grid-axis-indefinite":
    "grid-axis-indefinite: a grid part must make each axis DEFINITE — a px/token size, " +
    "\"fit-content\" (G8), or layout.grow (width, flex parent). Absence is refused because it resolves " +
    "DIFFERENTLY per surface: primary/counterAxisSizingMode are INERT on a GRID frame (GP1b/GP8), so " +
    "the canvas keeps createFrame's FIXED 100 while CSS takes content height — the FC-GRID-ROOT-VSIZE " +
    "defect the composition corpus measured on three of five stems",
  "grid-overlay-edge-inversion":
    "grid-overlay-edge-inversion: inverting a captured absolute child (dump `abs`: x/y inside a cell) " +
    "into Part.overlay is refused PERMANENTLY — not a Plugin API dead end but a VOCABULARY one: " +
    "OverlaySchema is four edge values with NO offset channel, while the canvas fact is a point in R² " +
    "plus a 3×3 constraints lattice, so every total map either drops the offsets (a silent geometry " +
    "rewrite) or invents a channel the schema does not have (G9.1). The child is carried out-of-flow " +
    "through the existing abs door (position:absolute + minted insets) and the GRID is carried whole",
  "slot-accepts-cycle":
    "slot-accepts-cycle: a cycle in the slot.accepts dependency graph is refused — accepts is a HARD " +
    "emission-order dependency (a slot naming an absent component throws at compile), so the emitted " +
    "set is ordered topologically (G10); a cycle cannot be satisfied in one pass and dropping an edge " +
    "to break it would make the constraint depend on iteration order",
};

/** G8 — the one spelling for an intrinsically-sized axis. `fit-content` is
 *  already a legal Part literal and already the CSS truth; the canvas twin is
 *  layoutSizing{Horizontal,Vertical} = 'HUG'. No new field: a second spelling
 *  for a fact the grammar already has is the disease this round cures. */
export const HUG_KEYWORD = "fit-content";

/** G1 — a TRACK is exactly one of {"px": n}, {"fr": n}, {"fit": true}: the
 *  three spellings the API round-trips (P2/P2b: FIXED | FLEX | HUG; HUG's
 *  code spelling is fit-content(100%), P14). Values may be fractional (P2b:
 *  33.5px / 2.5fr carried exactly); ZERO is invalid (P2b normalization —
 *  see GRID_REFUSALS['grid-track-zero']). Every G7 track construct refuses
 *  BY NAME through the union's error map. */
const gridTrackRefusal = (input: unknown): string => {
  if (typeof input === "string") {
    const s = input.trim();
    if (/^repeat\(\s*auto-(fit|fill)/.test(s)) return GRID_REFUSALS["grid-auto-fit-minmax"];
    if (s.includes("minmax(")) return GRID_REFUSALS["grid-track-minmax"];
    if (s === "subgrid") return GRID_REFUSALS["grid-subgrid"];
    if (s.includes("%") && !s.startsWith("fit-content")) return GRID_REFUSALS["grid-track-percent"];
  }
  if (typeof input === "object" && input !== null) {
    const o = input as Record<string, unknown>;
    if ("min" in o || "max" in o) return GRID_REFUSALS["grid-track-minmax"];
    if ("percent" in o || o["type"] === "PERCENT") return GRID_REFUSALS["grid-track-percent"];
    if (o["px"] === 0 || o["fr"] === 0) return GRID_REFUSALS["grid-track-zero"];
    if (typeof o["px"] === "number" && o["px"] < 0) return GRID_REFUSALS["grid-negative-line"];
  }
  return (
    'grid track must be exactly one of {"px": number>0}, {"fr": number>0}, {"fit": true} — ' +
    "the three spellings the Plugin API round-trips (P2/P2b: FIXED | FLEX | HUG)"
  );
};
/** Zero names its refusal even when the union matched the option's shape —
 *  Zod surfaces the closest option's inner issue, so the inner check carries
 *  the same named message the union's error map would. */
const positiveTrackValue = z.number().positive({
  error: (iss) =>
    (iss as { input?: unknown }).input === 0
      ? GRID_REFUSALS["grid-track-zero"]
      : "grid track px/fr values must be > 0 (fractional ok — P2b: 33.5px / 2.5fr carried exactly)",
});
export const GridTrackSchema = z.union(
  [
    z.strictObject({ px: positiveTrackValue }),
    z.strictObject({ fr: positiveTrackValue }),
    z.strictObject({ fit: z.literal(true) }),
  ],
  { error: (iss) => gridTrackRefusal((iss as { input?: unknown }).input) },
);
export type GridTrack = z.infer<typeof GridTrackSchema>;

/** G1 — gap.row / gap.column are INDEPENDENT facts (P2: gridRowGap /
 *  gridColumnGap are separate setters); px numbers or token refs. There is
 *  deliberately NO single-`gap` shorthand in the contract — proposers
 *  normalize CSS `gap: 12px 16px` (and one-value `gap: 12px`) into the pair
 *  (a named LOWERED disposition). */
const GridGapValueSchema = z.union([z.number().min(0), TokenRefSchema]);
export const GridGapSchema = z.strictObject({
  row: GridGapValueSchema,
  column: GridGapValueSchema,
});

/** G5 — the ONE bounded auto-flow the canvas has (P5: gridItemsPositioning
 *  is exactly 'MANUAL' | 'ROW_AUTO_FLOW'). Placement fact = CHILD ORDER;
 *  rows must be omitted and derivable as ceil(children / columns.length) —
 *  the emitter declares that many explicit row tracks itself because the
 *  API under-reports implicit rows (P9). column/dense refuse BY NAME. */
const GridFlowSchema = z.literal("row", {
  error: (iss) => {
    const v = (iss as { input?: unknown }).input;
    if (v === "column" || v === "column dense") return GRID_REFUSALS["grid-flow-column"];
    if (v === "dense" || v === "row dense") return GRID_REFUSALS["grid-flow-dense"];
    return (
      'flow must be "row" — the one bounded auto-flow the canvas has ' +
      "(P5: gridItemsPositioning is 'MANUAL' | 'ROW_AUTO_FLOW')"
    );
  },
});

/** G2 — per-cell alignment vocabulary: auto | start | center | end →
 *  AUTO | MIN | CENTER | MAX (P3/P4: exactly those four; STRETCH and
 *  BASELINE are refused BY NAME — stretch is spelled as fill sizing, G3). */
const GridAlignSchema = z.enum(["auto", "start", "center", "end"], {
  error: (iss) => {
    const v = (iss as { input?: unknown }).input;
    if (v === "stretch") return GRID_REFUSALS["grid-align-stretch-keyword"];
    if (v === "baseline") return GRID_REFUSALS["grid-baseline-align"];
    return (
      "grid alignment vocabulary is auto | start | center | end " +
      "(P3/P4: AUTO | MIN | CENTER | MAX — exactly those four)"
    );
  },
});

/** 0-based anchor cell index. Negative line indexes refuse BY NAME (G7). */
const GridIndexSchema = z
  .number()
  .int()
  .nonnegative({ error: () => GRID_REFUSALS["grid-negative-line"] });
const GridSpanSchema = z.number().int().min(1);

/** G2 — explicit child placement on a part whose PARENT declares
 *  `layout.display: "grid"`. Anchors map to child.setGridChildPosition(row,
 *  column) — the child-side setter, the only one that exists (P3); spans map
 *  to gridRowSpan / gridColumnSpan. Bounds and occupancy are validated
 *  contract-side (the part-level referee below) BEFORE emitting, so the
 *  canvas write can never throw mid-script (P3's two named errors). */
export const GridPlacementSchema = z.strictObject({
  row: GridIndexSchema,
  column: GridIndexSchema,
  rowSpan: GridSpanSchema.optional(),
  columnSpan: GridSpanSchema.optional(),
  alignX: GridAlignSchema.optional(),
  alignY: GridAlignSchema.optional(),
});
export type GridPlacement = z.infer<typeof GridPlacementSchema>;

/** G4 — a named area IS a slot anchor: the key is simultaneously a slot
 *  name and a placement rect (same fields as G2 placements minus alignment).
 *  A part (or slot) with the same name under this parent takes the area's
 *  placement; declaring both an area and an explicit `placement` for one
 *  name is schema-invalid (one source of truth). Figma has no native area
 *  names — the CONTRACT owns the names, both surfaces carry the rects. */
export const GridAreaSchema = z.strictObject({
  row: GridIndexSchema,
  column: GridIndexSchema,
  rowSpan: GridSpanSchema.optional(),
  columnSpan: GridSpanSchema.optional(),
});
export type GridArea = z.infer<typeof GridAreaSchema>;

export const LayoutSchema = z
  .strictObject({
    /** First content child paints on top, independently of flow direction. */
    reversePaint: z.boolean().optional(),
    /** Complete child part order before direction reversal. */
    childOrder: z.array(z.string().min(1)).min(1).optional(),
    /** Profile convention repeat-shares-paint-rank: a repeat child of this ranked holder gives every item the repeat's
     *  one paint rank. Written only where the items cannot overlap one another; absent, a repeat child is refused. */
    repeatSharesRank: z.literal(true).optional(),
    /** "grid" joins the flex spellings (G1) — declared-track grids only. */
    display: z.enum(["flex", "inline-flex", "grid"]).optional(),
    /** The REVERSED spellings are here for the same reason they are in
     *  VariantLayoutSchema, and they mean the same thing on both surfaces:
     *  code writes the keyword verbatim, the canvas (which has no reverse)
     *  compiles the children in reversed order. They belong on the BASE
     *  layout because a library's DEFAULT combo can be the reversed one —
     *  Carbon's Accordion `align` prop defaults to `end`, i.e.
     *  `flex-direction: row-reverse`, so a base restricted to row|column had
     *  no slot for the measured keyword at all and dropped the whole
     *  channel. */
    direction: z
      .enum(["row", "column", "row-reverse", "column-reverse"])
      .optional(),
    /** Cross-axis alignment. `baseline` is CARRY-BOTH like the rest: CSS
     *  `align-items: baseline`, canvas `counterAxisAlignItems: 'BASELINE'`
     *  (native on HORIZONTAL auto-layout — on a column the canvas falls back
     *  to MIN, which is what a column baseline draws anyway). */
    align: z.enum(["start", "center", "end", "stretch", "baseline"]).optional(),
    justify: z.enum(["start", "center", "end", "space-between"]).optional(),
    /** Part takes remaining space (code: flex 1 1 auto; Figma: fill container). */
    grow: z.boolean().optional(),
    /** Equal allocation from a zero basis. Omitted preserves legacy content-basis growth. */
    growBasis: z.literal("zero").optional(),
    /** Parent-owned cross-axis stretch; auto restores inherited alignment. center: CSS align-self center, carried by the
     *  React to Figma profile convention align-self-center-in-stretched-box. */
    alignSelf: z.enum(["auto", "stretch", "center"]).optional(),
    /** Children overlap (AvatarGroup): the gap token is applied as a NEGATIVE
     *  child margin in CSS and as negative itemSpacing on the canvas. */
    overlap: z.boolean().optional(),
    /** v15 (S4/matrix a.8): flex-wrap: wrap — natively CARRY-BOTH (Figma
     *  layoutWrap: 'WRAP'). Chip rows and tag groups wrap in every target
     *  system; the counter-axis gap rides the same `gap` token (Figma
     *  counterAxisSpacing follows itemSpacing unless a row-gap fact lands). */
    wrap: z.boolean().optional(),
    /** G1 — the declared track lists ARE the contract fact; counts are
     *  derived (rows.length), never stored (the API's count-before-sizes
     *  ordering, P2, is an EMITTER obligation, not a schema concern). */
    rows: z.array(GridTrackSchema).min(1).optional(),
    columns: z.array(GridTrackSchema).min(1).optional(),
    /** Sizing of extra rows; managed native writes materialize the row count. */
    autoRows: GridTrackSchema.optional(),
    /** G1 — the independent gap pair (see GridGapSchema). */
    gap: GridGapSchema.optional(),
    /** G4 — named areas as slot anchors (see GridAreaSchema). */
    areas: z.record(z.string(), GridAreaSchema).optional(),
    /** G5 — bounded row auto-flow (see GridFlowSchema). */
    flow: GridFlowSchema.optional(),
  })
  .superRefine((l, ctx) => {
    if (l.display === "grid") {
      // G1: direction/justify/align/wrap are flex-only facts. `overlap` joins
      // them: it lowers to negative itemSpacing, a field GRID frames do not
      // have — carrying it would be a dead fact, the grid-child-grow class.
      for (const f of ["direction", "justify", "align", "wrap", "overlap"] as const) {
        if (l[f] !== undefined) {
          ctx.addIssue({
            code: "custom",
            path: [f],
            message: `"${f}" is a flex-only fact and is schema-invalid together with display: "grid" (G1)`,
          });
        }
      }
      if (!l.columns) {
        ctx.addIssue({
          code: "custom",
          path: ["columns"],
          message:
            'display: "grid" requires a declared "columns" track list — the declared tracks ARE the contract fact (G1)',
        });
      }
      if (l.autoRows !== undefined && l.flow !== "row") {
        ctx.addIssue({ code: "custom", path: ["autoRows"],
          message: 'autoRows requires flow: "row"' });
      }
      if (l.flow === "row") {
        // G5′ (2026-08-08): `rows` MAY be declared under flow. GP6/GP6b measured
        // gridItemsPositioning='ROW_AUTO_FLOW' and declared gridRowSizes coexisting
        // natively, in either write order, with anchors still computed row-major
        // from child order (P5). The old omit-only rule was inferred from P9
        // (which is about OVERFLOW) and over-applied. When `rows` IS omitted the
        // emitter still derives ceil(children/columns) × {fr:1}, so no existing
        // flow contract moves; the count bound lives in the part-level referee,
        // which is the only place the child count is visible.
        if (l.areas) {
          ctx.addIssue({
            code: "custom",
            path: ["areas"],
            message:
              'named areas are explicit placements; under flow: "row" placement is CHILD ORDER ' +
              "(P5: position setters are refused under auto-flow) — a grid declares areas or flow, never both",
          });
        }
      } else if (!l.rows) {
        ctx.addIssue({
          code: "custom",
          path: ["rows"],
          message:
            'display: "grid" requires a declared "rows" track list, or flow: "row" with derivable rows (G1/G5)',
        });
      }
    } else {
      for (const f of ["rows", "columns", "autoRows", "gap", "areas", "flow"] as const) {
        if (l[f] !== undefined) {
          ctx.addIssue({
            code: "custom",
            path: [f],
            message: `"${f}" is a grid-only fact — it requires display: "grid" (G1)`,
          });
        }
      }
    }
  });

/** v7: per-enum-value layout overrides (chat sender flip, toolbar density).
 *  A subset of LayoutSchema — plus REVERSED directions, which only make
 *  sense as variant overrides: code emits flex-direction rules under the
 *  enum class; the canvas (which has no reverse) reverses the compiled
 *  child order per variant instead. Grow is parent-owned item placement;
 *  overlap stays a per-part invariant. */
export const VariantLayoutSchema = z.strictObject({
  reversePaint: z.boolean().optional(),
    /** Complete child part order before direction reversal. */
    childOrder: z.array(z.string().min(1)).min(1).optional(),
  display: z.enum(["flex", "inline-flex"]).optional(),
  direction: z
    .enum(["row", "column", "row-reverse", "column-reverse"])
    .optional(),
  align: z.enum(["start", "center", "end", "stretch", "baseline"]).optional(),
  justify: z.enum(["start", "center", "end", "space-between"]).optional(),
  grow: z.boolean().optional(),
  /** Equal allocation from a zero basis. Omitted preserves legacy content-basis growth. */
  growBasis: z.literal("zero").optional(),
  /** Parent-owned cross-axis stretch; auto restores inherited alignment; center as on the part's layout. */
  alignSelf: z.enum(["auto", "stretch", "center"]).optional(),
  /** Profile convention single-row-grid-as-row (the contract step's lowering, not CSS): this value's grid has one non-empty
   *  row and is drawn as this row, with its column gap and the extent of its empty trailing tracks, in px. */
  gridAsRow: z.strictObject({ gap: z.number().nonnegative(), paddingRight: z.number().positive().optional(),
    paddingBottom: z.number().positive().optional() }).optional(),
});

/** v7: layout driven by an enum prop. `map` values are OVERRIDES merged over
 *  the part's base `layout` — partial coverage is the point (only the
 *  values that deviate appear). Code: descendant rules under the root's
 *  enum class (`.sender-user .body { … }`); canvas: resolved per variant at
 *  compile time (the subst machinery already compiles each combo). */
export const InstanceAffineSchema = z.strictObject({
  localSize: z.strictObject({width:z.number().positive().max(1e6),height:z.number().positive().max(1e6)}),
  transform: z.tuple([z.tuple([z.number().finite(),z.number().finite(),z.number().finite()]),z.tuple([z.number().finite(),z.number().finite(),z.number().finite()])]),
}).superRefine((value,ctx)=>{const result=allocateInstanceAffine(value);if('issue'in result)ctx.addIssue({code:'custom',message:result.issue});});

export const InstanceAffineByPropSchema = z.strictObject({
  prop:z.string(), map:z.record(z.string(),InstanceAffineSchema),
});

/** Captured, finite rigid allocations for resized instances. Unlike the
 * invariant affine carrier, dimensions are proved against child root inputs. */
export const InstanceAffineLayoutSchema = z.strictObject({
 props:z.array(z.string()).min(1).max(8),
 rows:z.array(z.strictObject({values:z.array(z.string()).min(1).max(8),geometry:InstanceAffineSchema,fill:z.strictObject({width:z.boolean(),height:z.boolean()})})).min(1).max(4096),
}).superRefine((table,ctx)=>{
 if(new Set(table.props).size!==table.props.length||table.rows.some(row=>row.values.length!==table.props.length)||new Set(table.rows.map(row=>JSON.stringify(row.values))).size!==table.rows.length)
  ctx.addIssue({code:'custom',message:'instance-affine-layout-tuple-invalid'});
 for(const row of table.rows)if((row.fill.width||row.fill.height)&&row.geometry.transform.some(r=>r.slice(0,2).some(v=>Math.abs(v-Math.round(v))>1e-6)))
  ctx.addIssue({code:'custom',message:'instance-affine-fill-requires-quarter-turn'});
});

export const LayoutByPropSchema = z.strictObject({
  prop: z.string(),
  map: z.record(z.string(), VariantLayoutSchema),
});

/** Complete finite layout table: either container direction/alignment or
 * parent-owned item growth. Dimensions and child internals retain their own
 * carriers. Growth coverage excludes explicitly invisible presence planes. */
export const LayoutByCombinationSchema = z.strictObject({
  props: z.array(z.string()).min(1).max(8),
  rows: z.array(z.strictObject({
    values: z.array(z.string()).min(1).max(8),
    layout: z.strictObject({
      reversePaint: z.boolean().optional(),
    /** Complete child part order before direction reversal. */
    childOrder: z.array(z.string().min(1)).min(1).optional(),
      direction: z.enum(['row', 'column', 'row-reverse', 'column-reverse']).optional(),
      justify: z.enum(['start', 'center', 'end', 'space-between']).optional(),
      align: z.enum(['start', 'center', 'end', 'stretch', 'baseline']).optional(),
      grow: z.boolean().optional(),
      growBasis: z.literal('zero').optional(),
      alignSelf:z.enum(['auto','stretch']).optional(),
    }),
  })).min(1).max(4096),
}).superRefine((table,ctx)=>{
  const growth = table.rows.every(row => row.layout.grow !== undefined);
  const stretch = table.rows.every(row=>row.layout.alignSelf!==undefined);
  for (const row of table.rows) {
    if (stretch ? Object.keys(row.layout).some(key=>key!=='alignSelf') : growth ? Object.keys(row.layout).some(key => !['grow','growBasis'].includes(key)) ||
        row.layout.growBasis !== undefined && row.layout.grow !== true :
        row.layout.grow !== undefined || row.layout.growBasis !== undefined ||
        row.layout.direction === undefined || row.layout.justify === undefined || row.layout.align === undefined)
      ctx.addIssue({code:'custom',message:'Layout tables must uniformly carry complete container layouts or parent-owned growth.'});
  }
  if(!growth && !stretch && table.props.length===1 && table.rows.some(row=>row.layout.reversePaint===undefined))ctx.addIssue({code:"custom",message:"Single-axis layout tables require explicit reversePaint."});
});

/** v10: token bindings driven by an enum prop — the VALUE-level sibling of
 *  the substituted ref (owner field case: CBDS Button-Brand Primary, whose
 *  root paddingLeft/paddingRight bind {spacing.200} on large/medium and
 *  {spacing.150} on small, and whose height binds {component-size.xlarge|
 *  large|medium} per size). A substituted ref ({spacing.{size}}) can only
 *  carry bindings whose token NAMES spell the axis value; real foreign
 *  vocabularies name tokens by scale step, so a binding that is a plain
 *  FUNCTION of one enum axis needs a per-value map. `map` values are
 *  OVERRIDES merged over the part's base `tokens` (layoutByProp semantics:
 *  only the values that deviate appear; refs are plain — no placeholders).
 *  Code: enum-modifier rules on the root / descendant rules on nested parts
 *  (exactly the substituted-ref rule shapes); canvas + inline emitters:
 *  resolved per compiled variant via resolveTokens below. */
export const TokensByPropSchema = z.strictObject({
  prop: z.string(),
  map: z.record(z.string(), z.record(z.string(), TokenRefSchema)),
});

/** v14 (Polaris coverage round): a part may carry MULTIPLE tokensByProp
 *  entries — one per driving enum axis (Button: variant colors AND size
 *  paddings; Text: variant scale AND fontWeight map). The single-object
 *  spelling stays valid (every existing contract parses unchanged); an array
 *  is ordered: when two entries (necessarily on DIFFERENT props — see the
 *  refusal rule) override the same channel, the LATER entry wins, mirroring
 *  the CSS source-order cascade the values were extracted from. Refusal
 *  rules (validateContract): two entries may not share BOTH a prop and a
 *  channel — a conflicting channel+prop pair is refused by name. */
export const TokensByPropFieldSchema = z.union([
  TokensByPropSchema,
  z.array(TokensByPropSchema).min(1),
]);

/** A complete token table over two optional enum axes. A null tuple member
 * means the prop is omitted; it is never an enum value or a runtime default.
 * Plain refs keep the table independent of token-path spelling. The contract
 * referee admits disjoint root paint tables only, with every tuple present. */
export const TokensByCombinationSchema = z.strictObject({
  props: z.tuple([z.string(), z.string()]),
  rows: z.array(z.strictObject({
    values: z.tuple([z.string().nullable(), z.string().nullable()]),
    tokens: z.record(z.string(), TokenRefSchema),
  })).min(1),
});

/** Parent-owned pixel offsets for every tuple of finite property values.
 * Null means omission; boolean values use their canonical string spelling. */
export const AbsolutePlacementByCombinationSchema = z.strictObject({
  props: z.array(z.string()).min(1),
  rows: z.array(z.strictObject({
    values: z.array(z.string().nullable()).min(1),
    left: z.number().finite(),
    top: z.number().finite(),
  })).min(1),
});

/** A measured child rectangle and its parent's captured border-box basis.
 * Both surfaces resolve the same carrier; CSS border compensation is explicit.
 * Synthetic or independently bound dimensions are not admissible evidence. */
export const AbsoluteGeometrySchema = z.strictObject({
  box: z.strictObject({
    x: z.number().finite(), y: z.number().finite(),
    width: z.number().finite().nonnegative(), height: z.number().finite().nonnegative(),
    right: z.number().finite(), bottom: z.number().finite(),
    constraints: z.strictObject({
      horizontal: z.enum(['LEFT', 'RIGHT', 'CENTER', 'STRETCH', 'SCALE']),
      vertical: z.enum(['TOP', 'BOTTOM', 'CENTER', 'STRETCH', 'SCALE']),
    }),
  }),
  parent: z.strictObject({width: z.number().finite().positive(), height: z.number().finite().positive()}),
  border: z.strictObject({
    left: z.number().finite().nonnegative(), right: z.number().finite().nonnegative(),
    top: z.number().finite().nonnegative(), bottom: z.number().finite().nonnegative(),
  }),
}).superRefine((geometry, ctx) => {
  try { normalizeAbsoluteGeometry(geometry); }
  catch (error) { ctx.addIssue({code: 'custom', message: String((error as Error).message)}); }
});
export const AbsoluteGeometryByCombinationSchema = z.strictObject({
  props: z.array(z.string().min(1)).min(1),
  rows: z.array(z.strictObject({
    values: z.array(z.string().nullable()).min(1), geometry: AbsoluteGeometrySchema,
  })).min(1),
}).superRefine((table, ctx) => {
  if (new Set(table.props).size !== table.props.length)
    ctx.addIssue({code:'custom', path:['props'], message:'absolute-geometry-duplicate-axis'});
  const seen = new Set<string>();
  table.rows.forEach((row, i) => {
    if (row.values.length !== table.props.length)
      ctx.addIssue({code:'custom', path:['rows',i,'values'], message:'absolute-geometry-tuple-arity'});
    const key = JSON.stringify(row.values);
    if (seen.has(key)) ctx.addIssue({code:'custom', path:['rows',i,'values'], message:'absolute-geometry-duplicate-tuple'});
    seen.add(key);
  });
});

/** v17 (the hover-plane round) — an interaction state whose binding is ALSO a
 *  function of an enum axis: `statesByProp`.
 *
 *  `states` holds ONE ref per channel, and root `states` already expands a ref
 *  carrying a single {prop} placeholder into per-enum-value state rules. That
 *  covers a token FAMILY parameterised by the axis
 *  ({button.bg.hover.{variant}}). It cannot cover the far commoner case: a
 *  design system whose per-variant state colours are UNRELATED NAMES. Eventz's
 *  hover backgrounds are comp/button/primary/color/background/hover for
 *  primary and comp/button/color/background/knockout-hover for knockout —
 *  no family, no shared stem, nothing a placeholder can reach. Measured, that
 *  refusal cost Button and Icon Button their ENTIRE hover and active planes
 *  (6 refusals → 7 states promoted with nothing recoverable), and a state
 *  crossed with a variant axis is the single most common pattern in a real
 *  design system.
 *
 *  So the shape is `tokensByProp`'s, plus the state it applies to: `map`
 *  is value → (CSS property → token ref), identical to TokensByPropSchema's,
 *  which keeps ONE map grammar in the vocabulary rather than two. Entries are
 *  ordered like tokensByProp entries; refs are PLAIN (no placeholders — the
 *  axis is already pinned by the map key, and a second axis would need a
 *  second pin the map has nowhere to put). Rendered as enum-class state rules
 *  (.variant-primary:hover), emitted after the plain `states` rules so the
 *  per-value binding wins at equal specificity — the tokensByProp cascade
 *  discipline applied to a state selector. */
export const StatesByPropSchema = z.strictObject({
  prop: z.string(),
  state: z.string(),
  map: z.record(z.string(), z.record(z.string(), TokenRefSchema)),
});

/** v14: a literal styling value a contract may carry where the SOURCE style
 *  is a component-private literal (Polaris `--pc-*` pixel geometry), resolved
 *  deterministically through a var() chain — never invented, never minted
 *  into a token. Bounded grammar: px/rem/em/unitless numbers, hex and
 *  rgb()/rgba() colors, the CSS keywords transparent/inherit/currentColor,
 *  and (v16, gap-closing round 6) the CONTENT-SIZED keyword `fit-content`.
 *
 *  `fit-content` earns its place because a HUG axis is a FACT, not a number.
 *  A Figma frame that hugs on an axis has no design-authored measure there —
 *  its drawn box is a MEASUREMENT OF ITS DEFAULT CONTENT. Pinning that
 *  measurement as a literal px is a wrong-name: the host that overrides the
 *  content gets a box sized for content it no longer holds (field case: the
 *  UUI Tooltip's hug plane pinned at 112px, drawn from "This is a tooltip",
 *  reused by ProgressBar whose label says "40%" — a 52px bubble adrift in a
 *  112px root whose shadow, the bubble's only edge, drew the wrong
 *  rectangle). `fit-content` is the exact CSS twin of Figma HUG, and it is
 *  the one sizing keyword this grammar admits: `auto`/`max-content`/
 *  `stretch` are NOT synonyms for HUG in a flex context and stay out. */
/** v17 (mui/slider coincident-shadow fold): a BOX-SHADOW STACK is the one
 *  multi-token literal this grammar admits, and only on the `box-shadow`
 *  channel (see SHADOW_LITERAL_CHANNELS). It is admitted because the value is
 *  never invented: it is the browser's own serialization of a captured
 *  computed style, and emit already compiles exactly this spelling into
 *  native Figma DROP_SHADOW/INNER_SHADOW effects (parseBoxShadow /
 *  parseShadowStack in core/emit-figma-script.ts). `none` is a legal value —
 *  a per-axis map needs a spelling for "this variant has no elevation". */
const SHADOW_TOKEN = "(?:-?\\d+(?:\\.\\d+)?(?:px|rem|em)|inset|#[0-9a-fA-F]{3,8}|rgba?\\([\\d ,./%]+\\))";
export const SHADOW_LITERAL_VALUE_RE = new RegExp(
  `^(?:none|${SHADOW_TOKEN}(?:[ ,]+${SHADOW_TOKEN})*)$`,
);
/** The channels on which SHADOW_LITERAL_VALUE_RE is accepted in place of the
 *  scalar grammar. Everything else keeps the scalar bound exactly. */
export const SHADOW_LITERAL_CHANNELS = new Set(["box-shadow"]);
export const LITERAL_VALUE_RE =
  /^(-?\d+(\.\d+)?(px|rem|em|%)?|transparent|inherit|currentColor|fit-content|#[0-9a-fA-F]{3,8}|rgba?\([\d ,./%]+\))$/;
/** Split a CSS value list on TOP-LEVEL commas — commas inside `rgba(…)` do
 *  not split a shadow stack into layers. */
const splitShadowLayers = (value: string): string[] => {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of value) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
};

const SHADOW_LENGTH_RE = /^-?\d+(?:\.\d+)?(?:px|rem|em)$/;
const SHADOW_COLOR_RE = /^(?:#[0-9a-fA-F]{3,8}|rgba?\([\d ,./%]+\))$/;

/** A single shadow LAYER is well-formed when every token is a length, a
 *  colour or `inset`, AND it carries the two offsets CSS requires. The
 *  offset rule is what keeps a bare scalar out: `16px` matches the token
 *  grammar but is not a shadow, and every other literal channel would have
 *  taken it — so without this the widening would quietly swallow scalars. */
const shadowLayerOk = (layer: string): boolean => {
  // Paren-aware: `rgba(0, 0, 0, 0.2)` carries SPACES, so a bare /\s+/ split
  // shreds the colour into four junk tokens and refuses every real
  // browser-serialized stack (measured — that is exactly what the first cut
  // did).
  const tokens: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of layer) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (/\s/.test(ch) && depth === 0) {
      if (cur) tokens.push(cur);
      cur = "";
    } else cur += ch;
  }
  if (cur) tokens.push(cur);
  if (tokens.length === 0) return false;
  let lengths = 0;
  let colors = 0;
  for (const t of tokens) {
    if (t === "inset") continue;
    if (SHADOW_LENGTH_RE.test(t)) { lengths++; continue; }
    if (SHADOW_COLOR_RE.test(t)) { colors++; continue; }
    return false;
  }
  return lengths >= 2 && lengths <= 4 && colors <= 1;
};

/** Channel-specific structured values: shadow stacks and one linear gradient.
 * Other channels retain their scalar grammar. */
export const literalValueOk = (channel: string, value: string): boolean => {
  if (channel === 'text-align') return /^(left|right|center|justify)$/.test(value);
  if (channel === 'font-weight') {
    return /^(?:[1-9]\d*(?:\.\d+)?|0\.\d+)$/.test(value) &&
      Number(value) >= 1 && Number(value) <= 1000;
  }
  if (channel === 'background-image') {
    if (value === 'none') return true;
    const match = /^linear-gradient\((.*)\)$/.exec(value);
    if (!match) return false;
    const args = splitShadowLayers(match[1]);
    if (/^(?:to (?:top|right|bottom|left)|-?\d+(?:\.\d+)?deg)$/.test(args[0] ?? '')) args.shift();
    const stops = args.map(arg => /^(?:#[0-9a-fA-F]{3}|#[0-9a-fA-F]{6}|#[0-9a-fA-F]{8}|rgba?\([\d , .]+\)) (\d+(?:\.\d+)?)%$/.exec(arg));
    return stops.length >= 2 && stops.every((stop, i) => stop && Number(stop[1]) <= 100 &&
      (i === 0 || stops[i-1] && Number(stop[1]) >= Number(stops[i-1]![1])));
  }
  if (!SHADOW_LITERAL_CHANNELS.has(channel)) return LITERAL_VALUE_RE.test(value);
  const v = value.trim();
  if (v === "none") return true;
  if (!SHADOW_LITERAL_VALUE_RE.test(v)) return false;
  const layers = splitShadowLayers(v);
  return layers.length > 0 && layers.every(shadowLayerOk);
};
export const LiteralValueSchema = z
  .string()
  .regex(
    LITERAL_VALUE_RE,
    "Literal value must be a px/rem/em/%/number, hex or rgb()/rgba() color, fit-content, or transparent/inherit/currentColor",
  );

/** v14: the channels a literal may ride — geometry and paint channels where
 *  foreign systems keep component-private literals. Everything else refuses
 *  by name (validateContract). */
export const LITERAL_CHANNELS = new Set([
  "background",
  "background-color",
  "background-image",
  "color",
  "height",
  "width",
  "min-width",
  "min-height",
  "padding-block",
  "padding-inline",
  "gap",
  "border-radius",
  "border-width",
  "font-size",
  "line-height",
  "letter-spacing",
  // v15 (S4/matrix a.4–a.5): per-corner radii and per-side border widths are
  // natively CARRY-BOTH (each corner/side field is independently
  // variable-bindable) — the literal grammar carries them like their
  // uniform shorthands.
  "border-top-left-radius",
  "border-top-right-radius",
  "border-bottom-left-radius",
  "border-bottom-right-radius",
  "border-top-width",
  "border-right-width",
  "border-bottom-width",
  "border-left-width",
  // Round 4: padding longhands — the base-plane literal fallback carries the
  // base combo's captured paddings when per-plane values refuse correlation
  // (Tag's remove-×/link planes shift them; the base plane is exact).
  "padding-left",
  "padding-right",
  "padding-top",
  "padding-bottom",
  // CARBON LIVE-DEFECT ROUND (pseudo-decor v2): placement OFFSETS and border
  // COLOURS. An UNCONDITIONAL absolute decor box (Carbon's checkbox square,
  // its toggle knob) declares `position: absolute` and carries its own
  // offsets — `absolutePartPlacement` has always read them out of
  // `resolveLiterals`, so the emitter expected this spelling before the
  // registry allowed it. Border colours join for the same reason: an
  // unchecked checkbox box is a transparent square with a 1px RING, and a
  // ring is a colour, not only a width.
  "top",
  "right",
  "bottom",
  "left",
  "border-color",
  "border-top-color",
  "border-right-color",
  "border-bottom-color",
  "border-left-color",
  // v17 (mui/slider coincident-shadow fold): a shadow-only pseudo box that is
  // COINCIDENT with its host folds onto the host as a literal — promoting it
  // as its own transparent part would carry the fact and render nothing,
  // because a Figma node casts a shadow from its own alpha.
  "box-shadow",
]);

/** Beta spike (carry, don't drop): the channels a literalsByCombination row
 *  may carry — every literal channel plus node OPACITY, a unitless 0–1
 *  number the dump reads as a literal (Radix Button's content-container is
 *  0.88 on some planes). The canvas sets the node's opacity directly, exactly
 *  as its token case does. Kept apart from LITERAL_CHANNELS on purpose: that
 *  set is also the historical vocabulary of recorded source-reference
 *  evidence, which must reproduce byte for byte.
 *  `text-align` and `max-width` join for two Figma to React profile conventions (text-align-by-combination,
 *  text-box-whole-pixel-beside-fixed-width): a text's alignment keyed by the axes that decide it, and a fixed text box
 *  spelled as min-width = max-width so it clamps a whole-pixel auto-width box instead of contradicting it. */
export const LITERAL_COMBINATION_CHANNELS: ReadonlySet<string> = new Set([...LITERAL_CHANNELS, "opacity", "font-weight", "outline-width", "outline-color", "text-align", "max-width"]);

/** A literals record with channel-aware scalar, shadow and gradient grammars. */
export const LiteralsRecordSchema = z.record(z.string(), z.string()).superRefine((rec, ctx) => {
  for (const [channel, value] of Object.entries(rec)) {
    if (literalValueOk(channel, value)) continue;
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: [channel],
      message: channel === 'background-image'
        ? 'Literal background-image must be none or one linear-gradient with bounded ordered percent stops and hex/rgb colors'
        : SHADOW_LITERAL_CHANNELS.has(channel)
        ? "box-shadow literal must be `none` or a CSS shadow stack (lengths in px/rem/em, hex or rgb()/rgba() colors, optional `inset`)"
        : "Literal value must be a px/rem/em/%/number, hex or rgb()/rgba() color, fit-content, or transparent/inherit/currentColor",
    });
  }
});

/** v14: per-enum-value literal overrides — the literals sibling of
 *  TokensByProp (ProgressBar's per-size `--pc-*` pixel heights, Avatar's
 *  per-size widths). Array-ordered exactly like tokensByProp entries. */
export const LiteralsByPropSchema = z.strictObject({
  prop: z.string(),
  map: z.record(z.string(), LiteralsRecordSchema),
});

/** Beta spike (carry, don't drop): literal overrides keyed by a COMBINATION
 *  of enum/boolean props — the literal a variant set draws when the value is
 *  a function of several axes at once and no token or single-axis rule
 *  spells it (Radix Button's content-container fill is f(variant, color,
 *  highContrast, state)). `literalsByProp` is keyed by ONE prop, and
 *  `tokensByCombination` holds complete two-prop root paint TOKEN tables, so
 *  neither can carry it.
 *
 *  A row applies when EVERY listed prop has exactly the row's value
 *  (boolean props spell 'true'/'false'); an omitted prop matches no row.
 *  Rows are SPARSE on purpose: a combination the design never draws has no
 *  row and keeps the part's base styling — nothing is filled in. Code: one
 *  compound-selector rule per row on the root's own prop classes /
 *  attributes (`.variant-solid.color-accent .label`), emitted after
 *  `literalsByProp`; per-variant surfaces (canvas, inline React) resolve the
 *  matching row through resolveLiterals. validateContract refuses unknown
 *  props or values, duplicate tuples, a channel outside the literal
 *  registry, a channel carried by two tables, and a channel a token already
 *  binds on the same part. */
export const LiteralsByCombinationSchema = z.strictObject({
  props: z.array(z.string()).min(1),
  rows: z.array(z.strictObject({
    values: z.array(z.string()).min(1),
    literals: LiteralsRecordSchema,
  })).min(1),
});

/** Every literal record a part's literalsByCombination tables carry, in
 *  table then row order — the ONE reader for surfaces that ask "which
 *  channels does this part carry" rather than "which rule applies". */
export function literalsByCombinationRecords(part: {
  literalsByCombination?: Array<z.infer<typeof LiteralsByCombinationSchema>>;
}): Array<Record<string, string>> {
  return (part.literalsByCombination ?? []).flatMap((table) => table.rows.map((row) => row.literals));
}

/** v15 (S4 channel lifts — round 1 of the north-star push): a DECLARED FACT
 *  is a keyword/literal styling channel observed as computed truth that has
 *  no token vocabulary (cursor, user-select, text-rendering,
 *  font-feature-settings, …). Declared facts are FIRST-CLASS carried facts:
 *  every code emitter renders them verbatim; the canvas either DRAWS them
 *  natively (verdict 'draw' — textCase, textDecoration, textAlignHorizontal,
 *  fontName per docs/FIGMA-CAPABILITY-MATRIX.md) or DECLARES them without
 *  drawing (verdict 'annotate' — the matrix §b annotation copy lands in the
 *  component description). Channels outside this registry, and values
 *  outside each channel's bounded grammar, refuse by name
 *  (validateContract). */
export interface DeclaredChannelSpec {
  /** Bounded value grammar — anything else refuses by name. */
  value: RegExp;
  /** Canvas verdict per the capability matrix: 'draw' = a native node field
   *  expresses it; 'annotate' = declared-not-drawn (CARRY-CODE-ONLY). */
  canvas: "draw" | "annotate";
  /** Values within a 'draw' channel that DO NOT draw — the rest annotate.
   *
   *  The verdict was per-CHANNEL only, and for two channels that is a lie
   *  either way. `overflow-x/y` is the clear case: hidden|clip IS a native
   *  field (clipsContent) and auto|scroll is scrolling, which the canvas has
   *  no spelling for at all. Marking the channel 'annotate' drops 182 clip
   *  facts the canvas can draw; marking it 'draw' claims 22 `auto` entries
   *  reach a canvas that cannot scroll. Neither is true, so the registry now
   *  carries the split instead of the consumers guessing it — emit-figma-
   *  script already hardcoded exactly one such carve-out
   *  (text-decoration-line/overline), which now lives here.
   *
   *  Absent = the whole channel follows `canvas`. Only meaningful on 'draw'. */
  drawExcept?: RegExp;
  /** Plain-language annotation copy (matrix §b) for the canvas description. */
  note: string;
}

/** Does this channel DRAW at this value? The one place the per-channel verdict
 *  and its per-value exceptions are combined — consumers must not re-derive
 *  it, because a consumer that reads `canvas` alone silently reclassifies
 *  every `drawExcept` value. */
export const channelDraws = (channel: string, value: string): boolean => {
  const reg = DECLARED_CHANNELS[channel];
  if (!reg || reg.canvas !== "draw") return false;
  return !(reg.drawExcept?.test(value) ?? false);
};

const kw = (...words: string[]) => new RegExp(`^(${words.join("|")})$`);

export const DECLARED_CHANNELS: Record<string, DeclaredChannelSpec> = {
  // -- absolute-position round (MUI Slider/Switch): overlay-anatomy facts ---
  transform: {
    // Identity-translate matrices — matrix(1, 0, 0, 1, tx, ty), the shape
    // Chromium computes for translate()/translate(-50%,-50%) on a sized
    // box — fold tx/ty into absolute offsets.
    // FC-SVG-ROTATION: also `rotate(<n>deg)` (CSS-clockwise) for icon parts
    // whose capture path orientation differs from the developed receipt
    // (Polaris Spinner gap 12 o'clock → 3 o'clock). Scales/skews stay
    // outside the grammar (named residue).
    value: /^(?:matrix\(1, 0, 0, 1, -?[\d.]+, -?[\d.]+\)$|rotate\(-?[\d.]+deg\))$/,
    canvas: "draw",
    note: "Identity-translate (absolute offset fold) or rotate(<n>deg) for icon/shape orientation (FC-SVG-ROTATION).",
  },
  // PSEUDO-DECOR v2 ROUND: the INDEPENDENT `translate` longhand — what
  // Tailwind v4's translate-x-full actually compiles to (the toggle knob),
  // NOT `transform`. Bounded exactly like transform's grammar: one or two
  // <len|pct> components, `none` for the resting spelling. Percentages bake
  // against the element's own captured border box at the read boundary
  // (decomposeTranslate); the canvas lowering folds tx/ty into absolute
  // offsets through the very same synthetic translate-x/y channels.
  translate: {
    value: /^(none|-?[\d.]+(px|%)( -?[\d.]+(px|%))?)$/,
    canvas: "draw",
    note: "Independent translate longhand on an absolute part — folded into the canvas absolute offsets (tx/ty).",
  },
  "box-sizing": {
    value: kw("border-box", "content-box"),
    canvas: "draw",
    note: "Box-sizing changes what captured width/height mean — content-box geometry gets padding added when lowered to canvas frame sizes.",
  },
  // -- interaction-only channels (matrix §9: no canvas concept) -------------
  cursor: {
    value: /^[a-z-]+$/,
    canvas: "annotate",
    note: "Cursor changes (pointer on hover) exist only in the coded component.",
  },
  "user-select": {
    value: kw("none", "auto", "text", "all", "contain"),
    canvas: "annotate",
    note: "Text-selection behavior (user-select) exists only in the coded component.",
  },
  "pointer-events": {
    value: kw("none", "auto"),
    canvas: "annotate",
    note: "Pointer-event gating exists only in the coded component.",
  },
  "touch-action": {
    value:
      /^(auto|none|manipulation|(pan-(x|y|left|right|up|down)|pinch-zoom)( (pan-(x|y|left|right|up|down)|pinch-zoom))*)$/,
    canvas: "annotate",
    note: "Touch gesture handling (touch-action) exists only in the coded component.",
  },
  // -- form-control / rendering hints ---------------------------------------
  appearance: {
    value: kw("none", "auto"),
    canvas: "annotate",
    note: "Native form-control appearance is reset only in the coded component.",
  },
  "text-rendering": {
    value: kw(
      "auto",
      "optimizespeed",
      "optimizelegibility",
      "geometricprecision",
    ),
    canvas: "annotate",
    note: "Text rasterization hints (text-rendering) apply only in code.",
  },
  "font-feature-settings": {
    value:
      /^(normal|"[a-z0-9]{4}"( (on|off|\d+))?(, "[a-z0-9]{4}"( (on|off|\d+))?)*)$/i,
    canvas: "annotate",
    note: "Tabular figures / ligature settings apply only in code — Figma's plugin API cannot set OpenType features.",
  },
  // -- motion (standing CODE-ONLY class, now a declared fact) ---------------
  transition: {
    value: /^[a-z0-9 .,()%-]+$/i,
    canvas: "annotate",
    note: "Motion (spin, pulse, easing) runs only in the coded component; the canvas shows one still frame.",
  },
  "transition-property": {
    value: /^(none|all|[a-z-]+(, [a-z-]+)*)$/,
    canvas: "annotate",
    note: "Motion (spin, pulse, easing) runs only in the coded component; the canvas shows one still frame.",
  },
  "transition-duration": {
    value: /^-?[\d.]+m?s(, -?[\d.]+m?s)*$/,
    canvas: "annotate",
    note: "Motion (spin, pulse, easing) runs only in the coded component; the canvas shows one still frame.",
  },
  "transition-timing-function": {
    value: /^[a-z0-9 .,()-]+$/i,
    canvas: "annotate",
    note: "Motion (spin, pulse, easing) runs only in the coded component; the canvas shows one still frame.",
  },
  "transition-delay": {
    value: /^-?[\d.]+m?s(, -?[\d.]+m?s)*$/,
    canvas: "annotate",
    note: "Motion (spin, pulse, easing) runs only in the coded component; the canvas shows one still frame.",
  },
  // -- positioning context. Round 4: 'absolute' joins the grammar for
  //    PROMOTED inset overlays (Thumbnail's img, TextField's backdrop) — the
  //    part's inset channels ride minted tokens; the canvas lowers the
  //    inset-0 pattern to layoutPositioning ABSOLUTE (emit-figma-script
  //    isInsetOverlay). fixed/sticky still refuse. --------------------------
  // @lower schema.position-fixed-sticky-unspellable
  position: {
    value: kw("relative", "static", "absolute"),
    canvas: "annotate",
    note: "Positioning context (relative) or an inset overlay (absolute, lowered to absolute positioning on canvas); fixed/sticky have no carried spelling.",
  },
  // -- intrinsic aspect (round 4): the real component keeps a square (or
  //    fixed-ratio) box via pseudo-element padding hacks the anatomy cannot
  //    carry — the RATIO is the fact (Avatar/Thumbnail 1:1), observed as
  //    equal computed width/height in every combo. Code renders CSS
  //    aspect-ratio; the canvas resolves height from the bound width. ------
  "aspect-ratio": {
    value: /^\d+(\.\d+)?( \/ \d+(\.\d+)?)?$/,
    canvas: "draw", // emit-figma-script sizes height = width / ratio when only width is bound
    note: "The intrinsic aspect ratio renders natively (height follows the bound width).",
  },
  // -- box constraints outside the token grammar ----------------------------
  "max-width": {
    value:
      /^(none|-?\d+(\.\d+)?(px|rem|em|%)|fit-content|max-content|min-content)$/,
    canvas: "annotate",
    note: "Fluid max-width constraints live in code; the canvas draws the component at its real size (standing choice).",
  },
  "max-height": {
    value:
      /^(none|-?\d+(\.\d+)?(px|rem|em|%)|fit-content|max-content|min-content)$/,
    canvas: "annotate",
    note: "Fluid max-height constraints live in code; the canvas draws the component at its real size (standing choice).",
  },
  // -- display keywords outside the flex layout vocabulary ------------------
  display: {
    // CARBON LIVE-DEFECT ROUND (D3): `list-item` and `flow-root` join the
    // grammar. Both are BLOCK-LEVEL boxes in CSS block flow, and leaving them
    // out did not make them safe — it made them SILENT: Carbon's
    // `<li class="cds--accordion__item">` carried no display fact at all, so
    // the canvas fell through to the emitter's row default and drew the 472px
    // panel beside the 174px heading inside a 328px item.
    value: kw(
      "inline",
      "inline-block",
      "block",
      "flow-root",
      "list-item",
      "contents",
      "none",
    ),
    canvas: "annotate",
    // @lower schema.display-block-to-vertical-stack
    note: "CSS display modes outside auto-layout flex (inline, block, list-item) have no direct Figma equivalent; the canvas approximates with frame nesting (a block-level box lowers to a vertical stack).",
  },
  // -- wrapping & overflow --------------------------------------------------
  "text-wrap-mode": {
    value: kw("wrap", "nowrap"),
    canvas: "annotate",
    note: "Line-breaking rules differ: Figma wraps by box width only.",
  },
  "white-space": {
    value: kw(
      "normal",
      "nowrap",
      "pre",
      "pre-wrap",
      "pre-line",
      "break-spaces",
    ),
    canvas: "annotate",
    note: "Line-breaking rules differ: Figma wraps by box width only.",
  },
  // FC-OVERFLOW-CLIP-LOST. `hidden`/`clip` IS a native canvas field —
  // clipsContent — and 182 of the 204 declared overflow values in tree are one
  // of the two (162 hidden, 20 clip, across 102 parts / 34 stems). They were
  // routed to the description footnote by an 'annotate' verdict and never
  // reached a node field. `auto`/`scroll` (22) stay annotate: Figma has no
  // scroll container, so promoting them would claim a canvas capability that
  // does not exist. `visible` is the CSS default and is unrepresented in tree.
  "overflow-x": {
    value: kw("visible", "hidden", "clip", "auto", "scroll"),
    canvas: "draw", // clipsContent = true (matrix §91)
    drawExcept: kw("auto", "scroll", "visible"),
    note: "hidden/clip clip natively (clipsContent). auto/scroll are scrolling, which exists only in code.",
  },
  "overflow-y": {
    value: kw("visible", "hidden", "clip", "auto", "scroll"),
    canvas: "draw", // clipsContent = true (matrix §91)
    drawExcept: kw("auto", "scroll", "visible"),
    note: "hidden/clip clip natively (clipsContent). auto/scroll are scrolling, which exists only in code.",
  },
  "text-overflow": {
    value: kw("clip", "ellipsis"),
    canvas: "draw", // textTruncation: 'ENDING' on text nodes (matrix a.9)
    note: "Text truncation renders natively on the canvas (textTruncation).",
  },
  // -- the A22 text channels (matrix a.2 — natively drawable) ---------------
  "text-transform": {
    value: kw("none", "uppercase", "lowercase", "capitalize"),
    canvas: "draw", // textCase: UPPER | LOWER | TITLE
    note: "Text case renders natively on the canvas (textCase).",
  },
  "text-decoration-line": {
    value: kw("none", "underline", "line-through", "overline"),
    canvas: "draw", // textDecoration: UNDERLINE | STRIKETHROUGH
    // `overline` has no textDecoration enum value. This exception was
    // hardcoded at the emit-figma-script consumer; it belongs here, where
    // every consumer sees it.
    drawExcept: kw("overline"),
    note: "Underline/strikethrough render natively (textDecoration); overline exists only in code.",
  },
  "text-decoration-style": {
    value: kw("solid", "dashed", "dotted", "wavy", "double"),
    canvas: "annotate", // granular textDecorationStyle exists (SOLID|WAVY|DOTTED); carried in code, canvas upgrade deferred by name
    note: "This decoration style variant exists only in code (canvas draws a solid decoration).",
  },
  "text-decoration-thickness": {
    value: /^(auto|from-font|-?\d+(\.\d+)?(px|rem|em|%))$/,
    canvas: "annotate",
    note: "Decoration thickness exists only in code (canvas draws the default thickness).",
  },
  "text-align": {
    value: kw("left", "right", "center", "justify", "start", "end"),
    canvas: "draw", // textAlignHorizontal (start/end map LTR — named limit)
    note: "Text alignment renders natively on the canvas (textAlignHorizontal).",
  },
  "font-family": {
    value: /^[^;{}]+$/,
    canvas: "draw", // fontName.family = first stack entry (named limit: no fallback chain on canvas)
    note: "The first font-family stack entry renders on the canvas; fallback chains exist only in code.",
  },
  // FC-FONT-SLANT-NOT-CARRIED (closed here). The slant was the one text
  // identity channel with NO carried spelling at all: `styledChannels`
  // admitted it, `prepareMint` found it uniform, and then the registry lookup
  // missed and it fell into codeOnly as "no schema channel today" — for every
  // library, not just the one that noticed. Flowbite's Blockquote is
  // `text-xl font-semibold italic`, so what reached the canvas was upright
  // text: not the component.
  //
  // It is a 'draw' verdict because Figma DOES spell the slant — not as a
  // field, but inside `fontName.style` ("Semi Bold Italic"). Calling it
  // 'annotate' would have been the same lie the overflow-x split exists to
  // prevent: a channel the canvas can draw, recorded as one it cannot.
  //
  // The grammar is the two keywords a face can actually be selected by.
  // `oblique <angle>` is a SYNTHESIZED slant with no face behind it and no
  // Figma spelling, so it stays outside and refuses by name.
  "font-style": {
    value: kw("normal", "italic", "oblique"),
    canvas: "draw", // fontName.style gains the " Italic" face suffix (Inter's spelling)
    note: "The slant renders natively on the canvas by selecting the italic face (fontName.style); a family with no italic face falls back to upright and says so (FC-FONT-STYLE-UNRESOLVED).",
  },
  // -- border styles --------------------------------------------------------
  "border-style": {
    value: kw("none", "solid", "dashed", "dotted"),
    canvas: "annotate", // solid is the emitter's standing stroke; dashed/dotted dashPattern upgrade deferred by name
    note: "Non-solid border styles exist only in code; the canvas shows a solid stroke of the same width.",
  },
  "border-top-style": {
    value: kw("none", "solid", "dashed", "dotted"),
    canvas: "annotate",
    note: "This part's borders use different styles per side in code; Figma strokes share one style.",
  },
  "border-right-style": {
    value: kw("none", "solid", "dashed", "dotted"),
    canvas: "annotate",
    note: "This part's borders use different styles per side in code; Figma strokes share one style.",
  },
  "border-bottom-style": {
    value: kw("none", "solid", "dashed", "dotted"),
    canvas: "annotate",
    note: "This part's borders use different styles per side in code; Figma strokes share one style.",
  },
  "border-left-style": {
    value: kw("none", "solid", "dashed", "dotted"),
    canvas: "annotate",
    note: "This part's borders use different styles per side in code; Figma strokes share one style.",
  },
  // -- background sub-channels beyond the color+gradient carriage -----------
  "background-attachment": {
    value: /^(scroll|fixed|local)(, (scroll|fixed|local))*$/,
    canvas: "annotate",
    note: "Background attachment exists only in code.",
  },
  "background-blend-mode": {
    value: /^[a-z-]+(, [a-z-]+)*$/,
    canvas: "annotate",
    note: "Background blend modes exist only in code (per-paint blendMode upgrade deferred by name).",
  },
  "background-clip": {
    value:
      /^(border-box|padding-box|content-box|text)(, (border-box|padding-box|content-box|text))*$/,
    canvas: "annotate",
    note: "Background clipping exists only in code.",
  },
  "background-origin": {
    value:
      /^(border-box|padding-box|content-box)(, (border-box|padding-box|content-box))*$/,
    canvas: "annotate",
    note: "Background origin exists only in code.",
  },
  "background-position": {
    value: /^[a-z0-9.% -]+(, [a-z0-9.% -]+)*$/,
    canvas: "annotate",
    note: "Background positioning exists only in code.",
  },
  "background-repeat": {
    value: /^[a-z-]+( [a-z-]+)?(, [a-z-]+( [a-z-]+)?)*$/,
    canvas: "annotate",
    note: "Background repetition exists only in code (uniform TILE approximation deferred by name).",
  },
  "background-size": {
    value: /^[a-z0-9.% -]+(, [a-z0-9.% -]+)*$/,
    canvas: "annotate",
    note: "Background sizing exists only in code.",
  },
  // -- compositing ----------------------------------------------------------
  isolation: {
    value: kw("auto", "isolate"),
    canvas: "annotate",
    note: "Stacking-context isolation exists only in code.",
  },
  // -- focus-ring styling (the C5 stroke approximation stands on canvas) ----
  "outline-style": {
    value: kw("none", "solid", "dashed", "dotted", "auto"),
    canvas: "annotate",
    note: "Focus outlines render as a bound stroke approximation on canvas state previews (standing C5 approximation).",
  },
};

/** SILENT-LOSS ROUND (task #33, fix 4) — THE TOKEN-CHANNEL REGISTRY.
 *
 *  `tokens` was typed `z.record(z.string(), TokenRefSchema)`: ANY string was a
 *  legal channel, and `validateContract` whitelisted `declared` and
 *  `literals` but never `tokens`. The consequence was live, not theoretical —
 *  `examples/mui/contracts/switch.contract.json` carries
 *  `tokens["translate-y"]`, a SYNTHETIC channel invented by
 *  `decomposeTranslate` (extract/computed/lib.ts), and the React/HTML
 *  emitters wrote `translate-y: var(…)` into the stylesheet: a property no
 *  browser understands, dropped by every UA in silence. That is the same
 *  class as the `-state-checked` bug this repo thought it had closed.
 *
 *  Every channel an emitter can carry is registered HERE, with two verdicts:
 *
 *   · `canvas` — 'draw'       a native Figma field expresses it (applyTokens,
 *                             or one of the named out-of-switch lowerings:
 *                             absolutePartPlacement / insetOverlayOffsets /
 *                             boundFullBleedScrimRoot).
 *                'state-only' drawn ONLY on the state-preview plane (the
 *                             ':outline-preview' stamp — a RESTING CSS
 *                             outline paints nothing, so the base plane
 *                             deliberately does not draw it).
 *                'annotate'   the contract carries a value and the canvas has
 *                             NO field for it. `channelMiss` says so on the
 *                             component (fix 3) — declared-not-drawn, never a
 *                             silent drop.
 *   · `css`    — 'verbatim'   the channel name IS the CSS property.
 *                'canvas-only' a SYNTHETIC channel with no CSS spelling; the
 *                             code emitters refuse it BY NAME in the emitted
 *                             stylesheet instead of writing an invalid
 *                             declaration (see foldTranslateDecls).
 *                'pseudo-element' the channel is real CSS, but it lives on a
 *                             PSEUDO-ELEMENT rule rather than on the element:
 *                             `placeholder-color` is not a property any UA
 *                             has ever had — the authored fact is
 *                             `<sel>::placeholder { color: … }`. Every
 *                             STYLESHEET surface lowers it to that rule
 *                             (finishStylesheet, applied to the finished CSS
 *                             text so no `decls.push` site can route around
 *                             it); the INLINE-STYLE surface, which has no
 *                             selector to hang a pseudo on, refuses it BY
 *                             NAME. `pseudo` below carries the two halves.
 *
 *  An unregistered channel is REFUSED BY NAME by validateContract. Adding a
 *  channel is a deliberate act: you must say what each surface does with it.
 */
export interface TokenChannelSpec {
  canvas: "draw" | "annotate" | "state-only";
  css: "verbatim" | "canvas-only" | "pseudo-element";
  /** REQUIRED when css === 'pseudo-element': the pseudo-element the rule
   *  hangs off, and the CSS property the channel becomes inside it. */
  pseudo?: { selector: string; property: string };
  /** Why this verdict — quoted into the channelMiss note / the refusal. */
  note: string;
}

const drawn = (note: string): TokenChannelSpec => ({
  canvas: "draw",
  css: "verbatim",
  note,
});
const annotated = (note: string): TokenChannelSpec => ({
  canvas: "annotate",
  css: "verbatim",
  note,
});

export const TOKEN_CHANNELS: Record<string, TokenChannelSpec> = {
  // -- paint -----------------------------------------------------------------
  background: drawn("fills[0] (the CSS shorthand colour layer)."),
  "background-color": drawn("fills[0]."),
  "background-image": drawn(
    "a parsed linear gradient appends as a GRADIENT_LINEAR paint; radial/conic/unparseable values fall to gradientMiss.",
  ),
  "box-shadow": drawn(
    "DROP_SHADOW effect / effect stack; values outside the stack grammar fall to shadowMiss.",
  ),
  color: drawn("the text node fill."),
  fill: drawn(
    "baked into the promoted glyph markup (iconSvg), like currentColor bakes the text colour.",
  ),
  // SHADCN ROUND — stroke-drawn icon sets (lucide). Carbon-class glyphs are
  // fill-drawn; lucide-class glyphs are stroke-drawn (`stroke="currentColor"
  // fill="none"` on the <svg>), so the captured icon part carries `stroke`
  // (color) and `stroke-width` (px) as computed channels. Both are DRAWN the
  // same way `fill` is: the promoted glyph markup carries them verbatim, and
  // iconSvg's currentColor→hex pass bakes the stroke paint exactly like it
  // bakes a fill paint. CSS surfaces render the properties verbatim (both are
  // real CSS properties on SVG parts).
  stroke: drawn(
    "the glyph's stroke paint — baked into the promoted glyph markup (iconSvg) via the currentColor pass; the stroke-drawn (lucide-class) counterpart of `fill`.",
  ),
  "stroke-width": drawn(
    "the glyph's stroke weight — carried verbatim in the promoted glyph markup (stroke-width attribute); CSS surfaces render the computed value.",
  ),
  opacity: drawn(
    "the node opacity (literal — Figma opacity is percent-scaled, so the 0-1 token is not bound).",
  ),
  // -- border ----------------------------------------------------------------
  "border-color": drawn("the strokes paint."),
  "border-top-color": drawn(
    "one strokes paint serves all four sides — lowered only when every carried side agrees.",
  ),
  "border-right-color": drawn(
    "one strokes paint serves all four sides — lowered only when every carried side agrees.",
  ),
  "border-bottom-color": drawn(
    "one strokes paint serves all four sides — lowered only when every carried side agrees.",
  ),
  "border-left-color": drawn(
    "one strokes paint serves all four sides — lowered only when every carried side agrees.",
  ),
  "border-width": drawn("strokeWeight."),
  "border-top-width": drawn("strokeTopWeight."),
  "border-right-width": drawn("strokeRightWeight."),
  "border-bottom-width": drawn("strokeBottomWeight."),
  "border-left-width": drawn("strokeLeftWeight."),
  "border-radius": drawn("all four corner radius fields."),
  "border-top-left-radius": drawn("topLeftRadius."),
  "border-top-right-radius": drawn("topRightRadius."),
  "border-bottom-left-radius": drawn("bottomLeftRadius."),
  "border-bottom-right-radius": drawn("bottomRightRadius."),
  // -- box -------------------------------------------------------------------
  width: drawn("a fixed width."),
  height: drawn("a fixed height."),
  "min-width": drawn("minWidth."),
  "min-height": drawn(
    "minHeight (suppressed when the same part carries height — a fixed height is the drawn design truth).",
  ),
  "max-width": drawn(
    "a root/text part bakes it as a fixed width; any other part binds the real maxWidth ceiling and hugs beneath it.",
  ),
  "padding-inline": drawn("paddingLeft + paddingRight."),
  "padding-block": drawn("paddingTop + paddingBottom."),
  "padding-left": drawn("paddingLeft."),
  "padding-right": drawn("paddingRight."),
  "padding-top": drawn("paddingTop."),
  "padding-bottom": drawn("paddingBottom."),
  gap: drawn("itemSpacing."),
  "column-gap": drawn(
    "itemSpacing on a HORIZONTAL stack; on a VERTICAL stack it is the CROSS axis and only matters under wrap — CSS-side there.",
  ),
  "row-gap": drawn(
    "itemSpacing on a VERTICAL stack; on a HORIZONTAL stack it is the CROSS axis — CSS-side there.",
  ),
  "margin-top": drawn(
    "the margin-box wrapper / sibling-gap itemSpacing lowering.",
  ),
  "margin-right": drawn(
    "the margin-box wrapper / sibling-gap itemSpacing lowering.",
  ),
  "margin-bottom": drawn(
    "the margin-box wrapper / sibling-gap itemSpacing lowering.",
  ),
  "margin-left": drawn(
    "the margin-box wrapper / sibling-gap itemSpacing lowering.",
  ),
  // -- absolute placement (lowered OUTSIDE applyTokens) ----------------------
  top: drawn(
    "absolutePartPlacement / insetOverlayOffsets / boundFullBleedScrimRoot — absolute offsets, not a switch case.",
  ),
  right: drawn(
    "absolutePartPlacement / insetOverlayOffsets / boundFullBleedScrimRoot.",
  ),
  bottom: drawn(
    "absolutePartPlacement / insetOverlayOffsets / boundFullBleedScrimRoot.",
  ),
  left: drawn(
    "absolutePartPlacement / insetOverlayOffsets / boundFullBleedScrimRoot.",
  ),
  // -- SYNTHETIC: minted by decomposeTranslate, canvas-only ------------------
  //  CSS has NO per-component translate longhand — `translate` is ONE
  //  property taking 1-3 values. The repo's own contracts condition the two
  //  components on DIFFERENT axes (MUI Switch: translate-y on the base rule,
  //  translate-x per {size}×checked), so no single-property recomposition
  //  exists that would not silently clobber the other component. The canvas
  //  lowering (absolutePartPlacement) folds them into x/y offsets, which is
  //  exactly where a per-axis-conditioned offset belongs; the code emitters
  //  refuse the declaration BY NAME in the stylesheet.
  "translate-x": {
    canvas: "draw",
    css: "canvas-only",
    note: "SYNTHETIC (decomposeTranslate) — folded into absolute x placement on canvas; CSS has no translate-x longhand.",
  },
  "translate-y": {
    canvas: "draw",
    css: "canvas-only",
    note: "SYNTHETIC (decomposeTranslate) — folded into absolute y placement on canvas; CSS has no translate-y longhand.",
  },
  // -- SYNTHETIC: minted by foldPlaceholderInk, lives on ::placeholder -------
  //  RC7 (census 2026-08-24). `::placeholder` has been READ since R7
  //  (extract/computed/lib.ts READ_PSEUDOS — "real ink a designer notices")
  //  and there was NOWHERE TO PUT IT: extract/computed/run.ts states the
  //  policy outright, "Reading is not carrying". So every leaf form control
  //  minted its placeholder text in the control's own `color` — the VALUE
  //  ink — and an empty field read as a filled one on canvas (antd #1f1f1f
  //  against the library's #bfbfbf; Carbon near-black against #a8a8a8).
  //
  //  The channel is SYNTHETIC because a computed-style read enumerates
  //  element properties and `::placeholder`'s plane is a different one; the
  //  fold at the read boundary hoists it onto the element under this name,
  //  exactly as decomposeTranslate hoists the translate components — and,
  //  like `-webkit-text-fill-color`, ONLY when it differs from the ink the
  //  element already carries (where the two agree the existing `color`
  //  already paints the right pixel and no channel is minted).
  "placeholder-color": {
    canvas: "draw",
    css: "pseudo-element",
    pseudo: { selector: "::placeholder", property: "color" },
    note:
      "SYNTHETIC (foldPlaceholderInk) — the placeholder TEXT node's fill on canvas; in CSS it is a `::placeholder { color: … }` RULE, never a `placeholder-color:` declaration (no UA has such a property, so a verbatim declaration would be dropped in silence).",
  },
  // -- type ------------------------------------------------------------------
  "font-family": drawn(
    "the text node family (falls back to Inter when unavailable — named limit).",
  ),
  "font-size": drawn("fontSize."),
  "font-weight": drawn("the font STYLE name (Regular/Medium/Semi Bold/Bold)."),
  "line-height": drawn("pixel lineHeight on text nodes."),
  "letter-spacing": drawn("pixel letterSpacing on text nodes."),
  // -- outline: the OUTSIDE-aligned stroke vocabulary -------------------------
  // ROUND 9: these two stopped being state-preview-only. dump v1.11 captures
  // strokeAlign, and an OUTSIDE-aligned Figma stroke has exactly one faithful
  // CSS twin — an outline, which draws outside the border box and takes no
  // layout space (a border under box-sizing:border-box draws INWARD, and
  // growing the box to hold the ring instead was measured and falsified).
  // They draw on the canvas as an OUTSIDE stroke when carried AS A PAIR;
  // either one alone stays inert and is refused by name, because a CSS
  // outline with no width paints nothing and a width with no colour has
  // nothing to paint.
  "outline-color": {
    canvas: "draw",
    css: "verbatim",
    note: "the strokes paint of an OUTSIDE-aligned stroke — drawn only when outline-width is carried too (a resting outline with no width paints nothing in CSS, and the toned base cells must not gain a ring).",
  },
  "outline-width": {
    canvas: "draw",
    css: "verbatim",
    note: "strokeWeight of an OUTSIDE-aligned stroke — drawn only when outline-color is carried too. emit-react supplies the outline-style:solid the pair needs; without a width no outline-style is written at all.",
  },
  "outline-offset": annotated(
    "Figma strokes have no offset field — an outside-aligned stroke sits flush against the box.",
  ),
  // -- annotate: carried by the contract, NO canvas field --------------------
  "flex-basis": annotated(
    "Figma auto-layout has no flex-basis; sizing is hug/fill/fixed.",
  ),
  "flex-grow": annotated(
    "the canvas approximates growth with layoutGrow/FILL, which is a boolean, not a ratio.",
  ),
  "flex-shrink": annotated(
    "Figma auto-layout children do not shrink below their content — there is no shrink factor.",
  ),
  "grid-template-columns": annotated(
    "Figma has no grid track sizing; the canvas lowers grids to nested auto-layout stacks.",
  ),
  "grid-template-rows": annotated("Figma has no grid track sizing."),
  "grid-column-start": annotated("Figma has no grid placement."),
  "grid-row-start": annotated("Figma has no grid placement."),
  "grid-row-end": annotated("Figma has no grid placement."),
  "max-height": annotated(
    "Figma has no maxHeight field (maxWidth exists; its height twin does not).",
  ),
  "text-indent": annotated(
    "Figma text nodes have no first-line indent. Where the MEASURED indent lays the first line entirely outside the content box (Part.textOutOfBox), the canvas draws NO text child on those combos: the browser paints no text in the box there, so drawing the label at indent 0 would invent ink the library never shows.",
  ),
  // BASELINE ISOLATION ROUND (docs/23 D.36) — `html { tab-size: 4 }` is the
  // first line of every Tailwind-preflight-shaped reset (shadcn, tailwind,
  // astryx). It is PAGE-GLOBAL and inherited, so before the control baseline
  // was isolated it landed on the harness's own control elements too and was
  // cancelled as a user-agent default (the UA default is `8`). It reaches the
  // mint as a plain number, which is a mintable kind — so with the baseline
  // fixed, 32 components' contracts carried a channel the registry did not
  // know and `validateContract` refused the whole component by name. It is a
  // real CSS property the library authored; the canvas has no field for it.
  "tab-size": annotated(
    "Figma text nodes have no tab stop size; a tab character renders as the font's own advance.",
  ),
  "vertical-align": annotated(
    "Figma has no inline baseline alignment; auto-layout counterAxisAlignItems is the nearest, coarser, fact.",
  ),
  "z-index": annotated(
    "paint order on canvas is CHILD ORDER — a z-index a part carries independently of its DOM order has no field.",
  ),
  // FLUENT 2 ROUND — the third INDEPENDENT TRANSFORM longhand (CSS Transforms
  // Level 2: `translate`, `rotate`, `scale`). The repo already knew two of
  // them: `translate` folds into absolute placement through the synthetic
  // translate-x/translate-y channels above, and `rotate` rides the `transform`
  // grammar's rotate(<n>deg) branch for icon orientation. `scale` had no entry
  // at all, so a library that sets it quarantined the whole component.
  //
  // Fluent's DialogSurface settles its open animation at an explicit
  // `scale: 1`. That is a REAL declaration, not a reader artifact — the CSS
  // initial for `scale` is `none`, so the fusion is right to read `1` as a
  // styled fact rather than an unset default, and right to refuse to guess
  // what a canvas should do with it.
  //
  // ANNOTATE, not draw, and the distinction is the point: a Figma node's size
  // IS its box. There is no field that renders a node at a visual size other
  // than its own, so a scale factor cannot be lowered without silently
  // rewriting the box it applies to — which would make the canvas disagree
  // with the contract about how big the component is. Registered so the value
  // is CARRIED and NAMED by channelMiss (declared-not-drawn) instead of
  // quarantining the component or being dropped. `scale: 1` is the identity,
  // so nothing is lost on canvas today; a library that ships a non-identity
  // scale gets a named miss rather than a wrong box.
  scale: annotated(
    "Figma has no scale transform — a node's size IS its box, so a scale factor cannot be lowered without silently rewriting the box; the third independent-transform longhand alongside translate (folded to absolute placement) and rotate (carried by the transform grammar).",
  ),
  "row-rule-color": annotated(
    "a Chromium GAP-DECORATION longhand (CSS gap decorations) that the computed sweep enumerates for every element — nobody authored it, and neither surface paints it. Registered so it is CARRIED and NAMED rather than silently believed.",
  ),
  "column-rule-color": annotated(
    "a column-rule longhand the computed sweep enumerates; the canvas has no column rules.",
  ),
  "caret-color": annotated("the text caret is runtime UI, not canvas ink."),
  "text-decoration-color": annotated(
    "Figma textDecoration is an enum with no independent colour.",
  ),
  "text-emphasis-color": annotated("Figma has no text-emphasis marks."),
};

/** THE PSEUDO-ELEMENT PLANE, in ONE place.
 *
 *  Every `css: 'pseudo-element'` channel, with the selector and property it
 *  lowers to. `finishStylesheet` (packages/core/src/css.ts) reads THIS — no
 *  emitter carries its own copy — and the assertion below makes an entry
 *  without its `pseudo` halves a load-time failure rather than a channel that
 *  reaches a stylesheet as an invalid declaration. */
export const PSEUDO_ELEMENT_CHANNELS: ReadonlyArray<
  readonly [channel: string, selector: string, property: string]
> = Object.entries(TOKEN_CHANNELS)
  .filter(([, spec]) => spec.css === "pseudo-element")
  .map(([channel, spec]) => {
    if (!spec.pseudo) {
      throw new Error(
        `TOKEN_CHANNELS["${channel}"] declares css: 'pseudo-element' but no \`pseudo\` selector/property — a pseudo-element channel with no rule to lower to would reach every stylesheet as an invalid \`${channel}:\` declaration that every UA drops in silence. Declare it or pick another disposition.`,
      );
    }
    return [channel, spec.pseudo.selector, spec.pseudo.property] as const;
  });

/** PER-INSTANCE OVERRIDE CHANNELS (round 2 iteration 9) — THE REGISTRY.
 *
 *  A component-ref part may carry `component.overrides` ONLY for these
 *  channels, and a contract root may declare `overridable` ONLY for these.
 *  Each entry names the CSS channels of the CHILD it overrides (the child's
 *  own declarations become `var(<override var>, <own binding>)` fallback
 *  chains) and the Figma fact the override is observed from — every override
 *  value is minted from OBSERVED per-occurrence data, never invented.
 *  An unregistered channel is REFUSED BY NAME by validateContract. */
export const REF_OVERRIDE_CHANNELS: Record<
  string,
  { css: string[]; note: string }
> = {
  "background-image": {
    css: ["background-image"],
    note: "per-instance IMAGE fill identity (a Figma instance carries its own imageHash — dump v1.9 imageFill observed on the instance node).",
  },
  size: {
    css: ["width", "height"],
    note: "per-instance box (a Figma instance is freely resizable — observed bbox, SQUARE boxes only: one custom property drives width and height, and any nested part binding the same refs, e.g. a stub glyph).",
  },
  "background-color": {
    css: ["background-color"],
    note: "per-instance solid paint (dump v1.7 instancePrimaryFill, fill-shaped) — stub roots declare it (their paint IS the observed instance paint); a real child owns its own paint.",
  },
  "stroke-width": { css: ["stroke-width"], note: "Observed uniform centerline weight on an identity-qualified single-stroke drawing instance." },
  color: {
    css: ["color"],
    note: "per-instance GLYPH INK (gap-closing round 8; dump v1.7 instancePrimaryFill, stroke- or fill-shaped, observed on the nested instance node). The twin of background-color for a vector child: an exported glyph whose whole drawing is ONE ink draws `currentColor`, its own contract binds that ink as `color`, and a host that draws the same glyph in its own ink sets this channel. A glyph with two or more distinct inks is refused by the single-ink test (examples/untitled-ui/glyph-ink.mts) and never reaches this channel — one custom property cannot honestly serve two paints.",
  },
};

/** The override custom property a host sets and a child consumes —
 *  derived from the CHILD contract id, so nesting different children never
 *  crosses channels ("ds.avatar" + "size" → "--ds-avatar-size"). */
export const refOverrideVar = (contractId: string, channel: string): string =>
  `--${contractId.replace(/[^a-zA-Z0-9]+/g, "-")}-${channel}`;

/** Opt-in instance root usage API. Dimensions affect only the root;
 * opacity composites the whole usage without changing descendant paint or identity. */
export const INSTANCE_ROOT_CHANNELS = ['width', 'height', 'padding-left', 'padding-right', 'padding-top', 'padding-bottom', 'opacity', 'background-color', 'outline-color', 'outline-width', 'border-color', 'border-width'] as const;
/** A root paint input replaces one NORMAL solid fill, never an arbitrary CSS background. */
export function instanceRootColor(value:unknown):string {
 if(typeof value!=='string')throw Error('instance-root-input-color-unsupported');
 const text=value.trim();
 if(/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(text)||text==='transparent')return text;
 const match=/^(rgb|rgba)\(([^()]+)\)$/.exec(text),parts=match?.[2].split(',').map(v=>v.trim());
 if(parts && parts.length===(match![1]==='rgba'?4:3) && parts.every((v,i)=>
   /^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(v)&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=(i===3?1:255)))return text;
 throw Error('instance-root-input-color-unsupported');
}
export function instanceRootLengthPx(value:unknown):number {
  const result=typeof value==='number'?value:typeof value==='string'&&/^(?:\d+(?:\.\d+)?|\.\d+)px$/.test(value)?Number.parseFloat(value):NaN;
  if(!Number.isFinite(result)||result<0)throw Error('instance-root-input-value-unsupported');
  return result;
}

/** Opacity is unitless; accepting px or values outside [0,1] would change paint. */
export function instanceRootValue(channel:string,value:unknown):number {
 if(channel !== 'opacity')return instanceRootLengthPx(value);
 const result=typeof value==='number'?value:typeof value==='string'&&/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(value)?Number(value):NaN;
 if(!Number.isFinite(result)||result<0||result>1)throw Error('instance-root-input-value-unsupported:opacity');
 return result;
}

/** Schema-level value guard for declared facts: never a token ref, never a
 *  CSS injection vector. The per-channel grammar refusal lives in
 *  validateContract (generator level) where messages can name the channel. */
export const DeclaredValueSchema = z
  .string()
  .regex(
    /^[^;{}!]+$/,
    'Declared value must be a plain CSS value (no token refs, no "!important", no rule injection)',
  );

/** v7 stylesWhen: the tight whitelist of literal CSS properties a
 *  conditional style may set. Deliberately NOT tokens — these are
 *  behavioral/positional properties with no token vocabulary (a color or a
 *  dimension belongs in `tokens`, and the generator refuses it here). */
export const STYLES_WHEN_ALLOWED = new Set([
  "aspect-ratio",
  // ANTD EXAM (heal loop, 2026-08-23): a border STYLE that varies by an enum
  // axis — antd's `type=dashed` Button — has no token vocabulary and no
  // uniform declared value; per-value literal CSS is its honest spelling
  // (`.type-dashed { border-style: dashed }`), and the canvas lowers it to a
  // dashPattern on that variant's stroke.
  "border-style",
  "border-top-style",
  "border-right-style",
  "border-bottom-style",
  "border-left-style",
  "position",
  "top",
  "right",
  "bottom",
  "left",
  "z-index",
  "overflow",
  "text-overflow",
  "white-space",
  "display",
  "opacity",
  "pointer-events",
  "transform",
  "transition",
  "flex-direction",
  "justify-content",
  "align-items",
  "cursor",
  "text-decoration",
  "text-align",
  // Round 2 iteration 4 (ellipse arcs): an axis-varying arc sweep rides
  // per-value conic-gradient masks — the arcMaskCss spelling, literal CSS
  // with no token vocabulary (exactly the transform/rotation precedent).
  "mask",
]);

/** v7: conditional literal styles — CSS applied only when the prop matches.
 *  Code: boolean conditions ride the existing per-boolean data attribute
 *  (`.root[data-x] .part`), enum conditions the root enum class
 *  (`.prop-value .part`). Canvas v1: not represented — a documented
 *  fidelity limit (boolean props cannot restyle canvas nodes; only
 *  visibility is bindable). */
export const StylesWhenSchema = z.strictObject({
  prop: z.string(),
  /** Required for enums; booleans omit for true or explicitly use "true"/"false". */
  equals: z.string().optional(),
  /** CSS property → literal value. Keys must be in STYLES_WHEN_ALLOWED. */
  styles: z.record(z.string(), z.string()),
});

/** v7 overlay: the part renders OUT of flow, attached to one edge of the
 *  root (Tooltip bubble, Combobox popup). Code: position:absolute with
 *  placement-derived insets, root becomes position:relative. Canvas:
 *  layoutPositioning ABSOLUTE with placement-derived constraints. Four
 *  placements in v1; offset/alignment tuning is a later axis. */
export const OverlaySchema = z.strictObject({
  placement: z.enum(["top", "bottom", "start", "end"]),
});

/** v9 shape: a LEAF decor part that is a parametric vector, not a box —
 *  the projection of dump v1.3 geometry capture (#42; field case: the CBDS
 *  Tooltip pointer triangle). Bounded by construction: exactly three kinds
 *  (polygon by side count / ellipse / rect), an explicit intrinsic size, and
 *  a CSS-clockwise rotation. Everything else about a shape rides existing
 *  channels: fill via `tokens.background-color`, per-variant placement via
 *  `stylesWhen` (position/top/right/bottom/left/transform are already in the
 *  literal whitelist), visibility via `visibleWhen`.
 *  Projections: code surfaces render width/height + clip-path polygon (or
 *  border-radius 50%) + transform rotate — see shapeCssDecls below, the ONE
 *  shared implementation; the Figma generator constructs a REAL
 *  RegularPolygon/Ellipse/Rectangle node with native rotation. Refusal
 *  rules (emit-react validateContract): a shape part must be a leaf (no
 *  parts/slot/component/content/text/icon/meter), sides only on polygons. */
const FilledPathSchema = z.strictObject({
  data: z.string().min(1).max(65536).regex(/^[MLCQZ0-9eE+.,\s-]+$/),
  windingRule: z.enum(["NONZERO", "EVENODD", "NONE"]),
});
const FilledGeometrySchema = z.strictObject({
  width: z.number().positive(), height: z.number().positive(),
  paths: z.array(FilledPathSchema).min(1).max(32).refine(paths => !filledPathsIssue(paths), "filled-path-geometry-unqualified"),
  parentViewport: z.strictObject({ width: z.number().positive(), height: z.number().positive(), x: z.number(), y: z.number() }).optional(),
});
export const RectStrokePatternTableSchema = z.strictObject({
  props:z.array(z.string()).min(1).max(3),
  rows:z.array(z.strictObject({values:z.array(z.string()).min(1).max(3),
    dashes:z.array(z.number().positive().max(1e6)).refine(a=>a.length===0||a.length===2,'rect-stroke-pattern-unsupported')})).min(1).max(4096),
});
const StrokedPathSchema = z.strictObject({
  data: z.string().min(1).max(65536).regex(/^[MLCQHVZ0-9eE+., \t\r\n-]+$/),
  cap: z.enum(['NONE', 'ROUND', 'SQUARE']),
  join: z.enum(['MITER', 'ROUND', 'BEVEL']),
  miterLimit: z.number().min(1).max(1000),
  /** Exact free-frame basis; omitted constraints retain proportional SCALE. */
  constraints: z.strictObject({ horizontal: z.enum(['SCALE', 'STRETCH', 'MIN', 'MAX', 'CENTER']), vertical: z.enum(['SCALE', 'STRETCH', 'MIN', 'MAX', 'CENTER']) }).optional(),
  viewport: z.strictObject({
    width: z.number().positive(), height: z.number().positive(),
    x: z.number(), y: z.number(),
  }),
});
const EllipseArcRowSchema = z.strictObject({
  start: z.number().finite(), end: z.number().finite(), innerRadius: z.number().gt(0).max(1),
  cap: z.enum(['NONE', 'ROUND', 'SQUARE']).optional(),
  align: z.enum(['INSIDE', 'CENTER', 'OUTSIDE']).optional(),
}).refine(a => a.end > a.start && (a.cap
  ? a.innerRadius === 1 && a.end - a.start < Math.PI * 2
  : !a.align && a.innerRadius < 1 && a.end - a.start <= Math.PI * 2 + 0.000001), 'ellipse-row-geometry-invalid');
const EllipseArcCombinationSchema = z.strictObject({
  props: z.array(z.string()).min(1),
  rows: z.array(z.strictObject({values:z.array(z.string()).min(1),arc:EllipseArcRowSchema})).min(1).max(4096),
});
const NonLineShapeSchema = z.strictObject({
  kind: z.enum(["polygon", "ellipse", "rect", "path", "stroked-path"]),
  /** Captured SCALE/SCALE relation to an unpadded free parent. Path bytes
   * remain in their own drawing viewport; these are the parent coordinates. */
  parentViewport: z.strictObject({
    width: z.number().positive(), height: z.number().positive(),
    x: z.number(), y: z.number(),
  }).optional(),
  strokePath: StrokedPathSchema.optional(),
  paths: z.array(FilledPathSchema).min(1).max(32).refine(paths => !filledPathsIssue(paths), "filled-path-geometry-unqualified").optional(),
  pathsByProp: z.strictObject({
    prop: z.string(), map: z.record(z.string(), FilledGeometrySchema),
  }).optional(),
  /** Observed filled-donut or explicitly capped stroke geometry, resolved per tuple. */
  arcByCombination: EllipseArcCombinationSchema.optional(),
  /** Polygon point count, ≥3. Figma's REGULAR_POLYGON default is 3. */
  sides: z.number().int().min(3).optional(),
  /** Intrinsic (pre-rotation) size, px. */
  width: z.number().positive(),
  height: z.number().positive(),
  /** CSS-clockwise degrees (`transform: rotate(<n>deg)`). Omit for 0. */
  rotation: z.number().optional(),
  /** Native ellipse radians (zero at 3 o'clock, increasing clockwise).
   * A filled donut preserves its hole fraction and uses a scalable SVG mask
   * in code; arcByCombination carries jointly varying sweeps and radii.
   * Legacy stroked arcs use a conic mask or their explicit cap projection.
   * Native emission sets the resolved arcData on an editable ellipse. */
  arc: z
    .strictObject({
      start: z.number(),
      end: z.number(),
      innerRadius: z.number().min(0).max(1),
      /** Explicit native cap on a stroked arc. Old arcs retain their conic projection. */
      cap: z.enum(["NONE", "ROUND", "SQUARE"]).optional(),
      align: z.enum(["INSIDE", "CENTER", "OUTSIDE"]).optional(),
    })
    .optional(),
});

const NativeLineSchema = z.strictObject({
  length: z.number().positive(),
  fillWidth: z.literal(true).optional(),
  fillHeight: z.literal(true).optional(),
  transform: z.tuple([
    z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]),
    z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]),
  ]),
  cap: z.enum(['NONE', 'ROUND', 'SQUARE']),
  align: z.enum(['INSIDE', 'CENTER', 'OUTSIDE']),
  source: z.strictObject({ nodeId: z.string().min(1), parentId: z.string().min(1).optional() }).optional(),
  observedSources: z.array(z.strictObject({
    nodeId: z.string().min(1), parentId: z.string().min(1).optional(), variantName: z.string(),
    length: z.number().positive().optional(),
    transform: z.tuple([z.tuple([z.number().finite(),z.number().finite(),z.number().finite()]),z.tuple([z.number().finite(),z.number().finite(),z.number().finite()])]),
  })).optional(),
}).superRefine((line, ctx) => {
  const issue = nativeLineIssue(line);
  if (issue) ctx.addIssue({ code: 'custom', message: issue });
});
const NativeLineShapeSchema = NonLineShapeSchema.omit({kind:true,width:true,height:true}).extend({
  kind: z.literal('line'), width: z.number().positive(), height: z.literal(0), line: NativeLineSchema,
}).superRefine((shape, ctx) => {
  if (shape.width !== shape.line.length) ctx.addIssue({code:'custom',message:'native-line-length-mismatch'});
  for (const key of ['rotation','arc','arcByCombination','paths','pathsByProp','strokePath','sides','parentViewport'] as const)
    if (shape[key] !== undefined) ctx.addIssue({code:'custom',path:[key],message:'native-line-conflicting-geometry'});
});
/** One zero axis is explicit; ordinary filled shapes remain positive. */
const DegenerateStrokeShapeSchema = NonLineShapeSchema.omit({kind:true,width:true,height:true,strokePath:true}).extend({
  kind:z.literal('stroked-path'),width:z.number().nonnegative(),height:z.number().nonnegative(),strokePath:StrokedPathSchema,
}).superRefine((shape,ctx)=>{
  const issue=strokedPathGeometryIssue(shape);
  if(issue)ctx.addIssue({code:'custom',message:issue});
});
export const ShapeSchema = z.union([NonLineShapeSchema, NativeLineShapeSchema, DegenerateStrokeShapeSchema]);

/** Vertex list for a regular n-gon inscribed in its box, as CSS clip-path
 *  percentages — vertex 0 at the top center, matching Figma's
 *  REGULAR_POLYGON (a triangle's apex points up at rotation 0). */
export function polygonClipPath(sides: number): string {
  const pts: string[] = [];
  const fmt = (n: number) => `${Math.round(n * 10000) / 10000}%`;
  for (let k = 0; k < sides; k++) {
    const a = ((-90 + (k * 360) / sides) * Math.PI) / 180;
    pts.push(`${fmt(50 + 50 * Math.cos(a))} ${fmt(50 + 50 * Math.sin(a))}`);
  }
  return `polygon(${pts.join(", ")})`;
}

/** CSS conic-gradient mask for an ELLIPSE arc sweep — the ONE spelling every
 *  code surface uses (shapeCssDecls for a constant arc; the proposer's
 *  per-axis-value `stylesWhen` mask for a variant-conditioned arc). Figma arc
 *  radians (0 = 3 o'clock, clockwise on screen) convert to CSS conic degrees
 *  (0 = 12 o'clock, clockwise) by +90°. Hard color stops render butt caps —
 *  Figma's stroke cap style is not on the dump surface (named residue).
 *  Returns null for empty/full sweeps: nothing to mask. */
export function arcMaskCss(startRad: number, endRad: number): string | null {
  const deg = (r: number) => (r * 180) / Math.PI;
  const r2 = (n: number) => Math.round(n * 100) / 100;
  const sweep = r2(deg(endRad - startRad));
  if (sweep <= 0 || sweep >= 360) return null;
  const from = r2((((deg(startRad) + 90) % 360) + 360) % 360);
  return `conic-gradient(from ${from}deg, #000 0deg ${sweep}deg, transparent ${sweep}deg 360deg)`;
}

/** A filled elliptical annular sector. The mask scales with its host; the
 * contract retains native angles and hole fraction, not a raster snapshot. */
export function filledEllipseMask(arc: {start:number;end:number;innerRadius:number}): string {
  const {start,end,innerRadius:r}=arc, tau=Math.PI*2;
  const point=(a:number,radius:number)=>`${50+50*radius*Math.cos(a)} ${50+50*radius*Math.sin(a)}`;
  let d:string;
  if(end-start>=tau-0.000001) {
    d=`M 100 50 A 50 50 0 1 1 0 50 A 50 50 0 1 1 100 50 Z M ${50+50*r} 50 A ${50*r} ${50*r} 0 1 0 ${50-50*r} 50 A ${50*r} ${50*r} 0 1 0 ${50+50*r} 50 Z`;
  } else {
    const large=end-start>Math.PI?1:0;
    d=`M ${point(start,1)} A 50 50 0 ${large} 1 ${point(end,1)} L ${point(end,r)} A ${50*r} ${50*r} 0 ${large} 0 ${point(start,r)} Z`;
  }
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><path fill="white" fill-rule="evenodd" d="${d}"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g,'%27')}")`;
}

/** Code-only projection of semantic arc rows; native emission resolves arcData. */
export function lowerFilledEllipseVariants(contract: Contract): Contract {
  let changed=false;
  const visit=(part:Part):Part=>{
    const children=part.parts&&Object.fromEntries(Object.entries(part.parts).map(([k,v])=>[k,visit(v)]));
    const by=part.shape?.arcByCombination;
    if(!by || part.shape?.arc?.cap)return children?{...part,parts:children}:part;
    changed=true;
    return {...part,...(children?{parts:children}:{}),literalsByCombination:[...(part.literalsByCombination??[]),
      {props:by.props,rows:by.rows.map(row=>({values:row.values,literals:{mask:filledEllipseMask(row.arc)}}))}]};
  };
  const anatomy=Object.fromEntries(Object.entries(contract.anatomy).map(([k,v])=>[k,visit(v)]));
  return changed?{...contract,anatomy}:contract;
}

/** THE BORDER STYLE KEYWORD — synthesised from a width, shared by every CSS
 *  surface (emit-react generateCss, emit-html, emit-react-inline) so the rule
 *  cannot fork. `border-style` is not carried by the Figma direction: a Figma
 *  stroke has no style axis, and CSS paints NOTHING without the keyword.
 *
 *  TWO RULES, AND THE LINE BETWEEN THEM IS WHAT THE EMITTER CAN SEE.
 *
 *  1. THE SHORTHAND `border-width` EARNS THE SHORTHAND KEYWORD, whatever its
 *     value. This is gap-closing round 9's rule, unchanged: a border COLOUR
 *     alone must NOT earn it (the UA completes the pair with `medium` = 3px —
 *     UUI ButtonGroupBase, 80.15 against a 98.91 ceiling). The keyword rides
 *     the WIDTH.
 *
 *  2. A PER-SIDE LONGHAND WIDTH earns the per-side keyword ONLY WHEN IT IS A
 *     LITERAL — a value this function can read — AND that value is non-zero,
 *     AND the part does not already DECLARE a style for that side.
 *
 *  Rule 2's three conditions are each a measured scar:
 *
 *  · LITERAL ONLY. core/border-style-check.ts recorded the offline regate that
 *    killed the naive version of this: altitude Chip and altitude Button carry
 *    all four `border-*-width` as TOKEN refs and are observed at
 *    `border-*-style: none` — synthesising drew borders neither library has
 *    (Chip 94.309 → 89.431, Button 81.484 → 78.984). A token width's VALUE is
 *    invisible here (`tokenInventory` is a Set of PATHS, not values), so the
 *    emitter cannot tell a drawn 1px from an extractor's inert readout. That
 *    file's own conclusion names the boundary: do "not … synthesise from a
 *    width whose value the emitter cannot see". A LITERAL is exactly the width
 *    whose value it CAN see, so rule 2 stops precisely there. Carrying the
 *    observed `border-*-style` for the token case stays task #24's job.
 *
 *  · NON-ZERO. `border-*-width: 0px` is the extractor's ordinary readout for a
 *    part that draws no border (carbon Checkbox `checked`, polaris TextField
 *    `borderless`). Zero width paints nothing either way, so writing the
 *    keyword there would be pure noise claiming a border exists.
 *
 *  · NOT ALREADY DECLARED. A declared `border-*-style` is an OBSERVED fact; a
 *    synthesised one is a guess. The guess must never be written where the
 *    fact exists — polaris Checkbox and Radio Button declare all four sides
 *    `solid` and must keep exactly the bytes they had. (Rule 1 is deliberately
 *    NOT gated this way: the shorthand keyword and a declared longhand are
 *    different channels that the cascade resolves, and round 9's pairing of
 *    `border-style: solid` with a declared `border-style: dashed` is pinned by
 *    core/border-style-check.ts.)
 *
 *  @param map      the channel map carrying the widths — `tokens`, `literals`,
 *                  or one per-enum-value map of `tokensByProp`/`literalsByProp`.
 *  @param kind     whether that map's values are literals or token refs.
 *  @param declared the owning part's `declared` facts, if any.
 */
export function borderStyleDecls(
  map: Record<string, string> | undefined,
  kind: "literals" | "tokens",
  declared?: Record<string, string>,
): string[] {
  if (!map) return [];
  // Rule 1 — the shorthand width, at whatever scope it appears.
  if ("border-width" in map) return ["border-style: solid"];
  // Rule 2 — per-side, literals only.
  if (kind !== "literals") return [];
  const out: string[] = [];
  for (const side of ["top", "right", "bottom", "left"] as const) {
    const width = map[`border-${side}-width`];
    if (width === undefined) continue;
    const n = Number.parseFloat(width);
    if (!Number.isFinite(n) || n === 0) continue;
    if (declared && (`border-${side}-style` in declared || "border-style" in declared)) continue;
    out.push(`border-${side}-style: solid`);
  }
  return out;
}

/** The shape's CSS declarations — shared by every code-side surface
 *  (emit-react, emit-html, emit-react-inline, the playground canvas
 *  preview) so the projection cannot fork. A polygon with no captured side
 *  count renders the Figma default (3) — the proposer NAMES that assumption
 *  in its notes. */
export function shapeCssDecls(shape: z.infer<typeof ShapeSchema>): string[] {
  if (shape.kind === 'line') {
    const box=nativeLineFootprint(shape.line);
    if(shape.line.fillWidth)return ['width: 100%', 'height: 0px', 'display: block', 'overflow: visible', 'flex-shrink: 0', 'align-self: stretch'];
    if(shape.line.fillHeight)return ['width: 0px', 'display: block', 'position: relative', 'overflow: visible', 'flex-shrink: 0', 'align-self: stretch'];
    return [`width: ${box.width}px`, `height: ${box.height}px`, 'display: block', 'overflow: visible', 'flex-shrink: 0'];
  }
  if (shape.kind === 'stroked-path') return [
    'position: absolute', 'left: 0', 'top: 0', 'width: 100%', 'height: 100%',
    'display: block', 'overflow: visible', 'flex-shrink: 0',
  ];
  const d = [
    `width: ${shape.width}px`,
    `height: ${shape.height}px`,
    "flex-shrink: 0",
  ];
  if (shape.parentViewport) {
    const v = shape.parentViewport;
    if (shape.kind === 'path') {
      d.splice(0, 2, 'width: 100%', 'height: 100%');
      d.push('position: absolute', 'left: 0', 'top: 0');
    } else {
      d.splice(0, 2, `width: ${shape.width / v.width * 100}%`, `height: ${shape.height / v.height * 100}%`);
      d.push('position: absolute', `left: ${v.x / v.width * 100}%`, `top: ${v.y / v.height * 100}%`);
    }
  }
  if (shape.kind === "path" && shape.paths) d.push(`mask: ${filledPathMask({ ...shape, paths: shape.paths })}`);
  if (shape.kind === "polygon")
    d.push(`clip-path: ${polygonClipPath(shape.sides ?? 3)}`);
  if (shape.kind === "ellipse") d.push("border-radius: 50%");
  if (shape.kind === "ellipse" && shape.arc) {
    const mask = shape.arc.innerRadius>0 && shape.arc.innerRadius<1 && !shape.arc.cap
      ? filledEllipseMask(shape.arc) : arcMaskCss(shape.arc.start, shape.arc.end);
    if (mask) d.push(`mask: ${mask}`);
  }
  if (shape.rotation !== undefined && shape.rotation !== 0)
    d.push(`transform: rotate(${shape.rotation}deg)`);
  return d;
}

/** v12: repeated-children collection (P9 — menu items, breadcrumb segments,
 *  tab items, avatar stacks). The part is an ITEM TEMPLATE: a component-ref
 *  part rendered once per record of the `itemsProp` arrayOf prop. Field →
 *  child-prop mapping is BY NAME: every arrayOf field of `itemsProp`, except
 *  the optional identity-only `keyField`, names a prop of the referenced child contract (text field → child text prop,
 *  boolean → boolean, number → number, enum → a subset of the child enum).
 *  Enum item values are canonical; emitters apply the child code binding. Constant child
 *  props ride `component.props` as today.
 *  Projections: the React surface maps the live array
 *  (`{items?.map(…)}` — undefined renders nothing, the arrayOf discipline);
 *  the static surfaces (html, react-inline) and the canvas render `sample` —
 *  the OBSERVED drawn siblings, the collection's honest static state (the
 *  `meter` discipline: the canvas renders the defaults' fraction; here it
 *  renders the drawn items). `sample` records hold field values only. */
export const RepeatSchema = z.strictObject({
  /** The arrayOf prop (by canonical name) the template maps over in code. */
  itemsProp: z.string(),
  /** Optional stable identity for each record. Must name a text field whose
   * nonempty values are unique within the collection. This field is metadata,
   * never forwarded to the child as content or a DOM attribute. No identity is
   * inferred from labels or positions; older repeats retain their behavior. */
  keyField: z.string().regex(/^[a-z][A-Za-z0-9]*$/, 'repeat keyField must be a camelCase field name').optional(),
  /** The OBSERVED design-time sample — one record per drawn sibling, keys ⊆
   *  the arrayOf fields. Required: the canvas/static projection IS the
   *  sample; a sample-less collection would render nothing everywhere but
   *  React. */
  sample: z
    .array(z.record(z.string(), z.union([z.string(), z.boolean(), z.number()])))
    .min(1),
});

/** Conditional part visibility (schema v4, gap G1): the part renders only
 *  when the prop matches. Boolean props map to Figma visibility bindings;
 *  enum conditions resolve per variant. */
export const VisibleWhenSchema = z.strictObject({
  prop: z.string(),
  /** Omit for boolean props (truthy), or use a boolean for typed equality.
   * A single enum value, or — when a
   *  part's canvas presence is predicted by a value SUBSET of one axis
   *  (Untitled UI field case: ButtonBase circle drawn for Icon leading/only/
   *  trailing but not dot/false) — a nonempty array meaning "any of these
   *  values" (membership, order carries no meaning). */
  equals: z.union([z.boolean(), z.string(), z.array(z.string()).min(1)]).optional(),
});

export const StatePresenceSchema = z.strictObject({
 props:z.array(z.string().min(1)).max(8),
 states:z.array(z.enum(PRESENCE_STATES)).min(1).max(5),
 rows:z.array(z.strictObject({values:z.array(z.string().nullable()),state:z.enum(PRESENCE_STATES),present:z.boolean()})).min(1).max(4096),
});

/** Exact finite source presence, independent of property-bound visibility. */
export const PresenceByCombinationSchema = z.strictObject({
  props: z.array(z.string().min(1)).min(1).max(8),
  rows: z.array(z.strictObject({values:z.array(z.string().nullable()),present:z.boolean()})).min(1).max(4096),
}).superRefine((table,ctx)=>{
  if(new Set(table.props).size!==table.props.length)ctx.addIssue({code:'custom',message:'presence-axis-duplicate'});
  const keys=new Set<string>();
  for(const row of table.rows){
    const key=JSON.stringify(row.values);
    if(row.values.length!==table.props.length)ctx.addIssue({code:'custom',message:'presence-row-arity'});
    if(keys.has(key))ctx.addIssue({code:'custom',message:'presence-row-duplicate'});
    keys.add(key);
  }
});

/** Design-time default content for a slot (Curtis's fifth slot property).
 *  Renders as instances inside the slot in Figma and as the sample in code
 *  stories — never baked into the generated component itself. */
export const SlotContentItemSchema = z.strictObject({
  id: z.string(),
  props: z.record(z.string(), z.union([z.string(), z.boolean()])).optional(),
  text: z.string().optional(),
});

/** A constrained insertion point — Nathan Curtis's slot model, aligned with
 *  Figma's two-tier constraint design (preferredValues = prefer;
 *  allowPreferredValuesOnly = restrict). */
export const SlotSchema = z.strictObject({
  /** "children" = the default slot (React children). Any other name becomes
   *  a ReactNode prop of that name. */
  name: z.string(),
  /** Contract IDs this slot accepts. Omit = unconstrained. Resolved
   *  per-surface via each referenced contract's anchors. */
  accepts: z.array(z.string()).optional(),
  /** prefer (default): accepts guides pickers/generators. restrict: only
   *  accepts is legal. open: explicitly anything (the Subframe escape hatch).
   *  Compatibility rule: widening is a minor version; narrowing is major. */
  acceptsMode: z.enum(["prefer", "restrict", "open"]).optional(),
  /** Arity bounds (map to Figma SlotSettings min/maxChildren). */
  min: z.number().int().min(0).optional(),
  max: z.number().int().min(1).optional(),
  required: z.boolean().optional(),
  /** v17: per-surface slot bindings — the slot-level twin of a prop's
   *  `bindings`. `figma.property` is the canvas SLOT / INSTANCE_SWAP
   *  property name (default: PascalCase(name)); the code side needs no
   *  binding because the slot name IS the prop. Mirrors how props spell
   *  `bindings.figma.property`: every tool-specific fact lives under its
   *  surface namespace, at every level of the document. */
  bindings: z
    .strictObject({
      figma: z.strictObject({
        property: z.string().optional(),
        /** Opt-in native typography carrier for an empty root content slot.
         * It is hidden design data, never a React child or default string. */
        textTemplate: z.literal(true).optional(),
      }).optional(),
    })
    .optional(),
  /** v16 spelling — REFUSED BY NAME since schema 17 (see LEGACY_V16). */
  figmaProperty: z.never({ error: LEGACY_V16.slotFigmaProperty }).optional(),
  /** Sample content (see SlotContentItemSchema). Items must be drawn from
   *  `accepts` when accepts is present. NOTE: a slot whose default content
   *  has MULTIPLE items is a multi-child slot — inexpressible as a Figma
   *  INSTANCE_SWAP; it renders its content directly (no swap property) until
   *  the native SLOT property migration. */
  defaultContent: z.array(SlotContentItemSchema).optional(),
  /** Explicit runtime default, used only when the caller omits this slot.
   * null, false and empty text remain deliberate caller replacements.
   * When the slot part has child parts, those matching default-content
   * instances carry its usage-specific fallback anatomy. */
  renderDefault: z.literal(true).optional(),
  /** Direct authored SLOT children, carried in the slot part's `parts`.
   * This is an omitted-caller default, not a component-reference sample.
   * Explicit null/false/empty content clears it. Mutually exclusive with
   * the reference default list and its renderDefault mode. */
  renderDefaultAnatomy: z.literal(true).optional(),
  /** A bare swapped drawing has no independently authored host box. Remove
   * its layout footprint when resolved content is empty, including fragments.
   * Explicit source wrapper frames must not opt into this behavior. */
  collapseWhenEmpty: z.literal(true).optional(),
}).superRefine((slot, ctx) => {
  if (slot.renderDefaultAnatomy && (slot.renderDefault || slot.defaultContent !== undefined))
    ctx.addIssue({code:'custom',path:['renderDefaultAnatomy'],message:'SLOT_DIRECT_DEFAULT_MODE_CONFLICT'});
});

/** A fixed instance of another contract, embedded in this component. */
/** An applied child-prop value that is a LOOKUP of one parent enum prop
 *  (first-variant-freeze fix, Untitled UI field case: SocialButton's nested
 *  icon platform 'x(twitter)' where the parent axis value is 'x' — identity
 *  threading "{parentProp}" cannot spell it). `map` is keyed by the PARENT
 *  prop's canonical values; a parent value absent from the map applies no
 *  value (the child's own default). */
export const PropByPropSchema = z.strictObject({
  prop: z.string(),
  map: z.record(z.string(), z.string()),
});

/** The states a caller may force on a child that opts in with
 *  `bindings.code.statePreviews` (docs/23 §D.164): the pointer and keyboard
 *  states a platform runs as pseudo-classes. `disabled` is excluded — it is
 *  already a boolean prop a caller sets. */
export const CODE_STATE_PREVIEWS = ["hover", "active", "focus-visible"] as const;
export const CodeStatePreviewSchema = z.enum(CODE_STATE_PREVIEWS);

export const BooleanArgumentTableSchema = z.strictObject({
  props: z.array(z.string().min(1)).min(1).max(8),
  rows: z.array(z.strictObject({values:z.array(z.string().nullable()),value:z.boolean().nullable()})).min(1).max(4096),
}).superRefine((table,ctx)=>{
  if(new Set(table.props).size!==table.props.length)ctx.addIssue({code:'custom',message:'component-argument-axis-duplicate'});
  const keys=new Set<string>();
  for(const row of table.rows){const key=JSON.stringify(row.values);
    if(row.values.length!==table.props.length)ctx.addIssue({code:'custom',message:'component-argument-row-arity'});
    if(keys.has(key))ctx.addIssue({code:'custom',message:'component-argument-row-duplicate'});
    keys.add(key);
  }
});
export const PaintArgumentTableSchema = z.strictObject({
  props: z.array(z.string().min(1)).min(1).max(8),
  rows: z.array(z.strictObject({values:z.array(z.string().nullable()),value:z.string().min(1).nullable()})).min(1).max(4096),
}).superRefine((table,ctx)=>{
  if(new Set(table.props).size!==table.props.length)ctx.addIssue({code:'custom',message:'component-argument-axis-duplicate'});
  const keys=new Set<string>();
  for(const row of table.rows){const key=JSON.stringify(row.values);
    if(row.values.length!==table.props.length)ctx.addIssue({code:'custom',message:'component-argument-row-arity'});
    if(keys.has(key))ctx.addIssue({code:'custom',message:'component-argument-row-duplicate'});
    keys.add(key);
  }
});

/** Exact literal TEXT input selection. Null omits the argument; an empty
 * string is an explicit edit. Text values never encode parent-property links. */
export const TextArgumentTableSchema = z.strictObject({
  props: z.array(z.string().min(1)).min(1).max(8),
  rows: z.array(z.strictObject({values:z.array(z.string().nullable()),value:z.string().max(65536).nullable()})).min(1).max(4096),
}).superRefine((table,ctx)=>{
  if(new Set(table.props).size!==table.props.length)ctx.addIssue({code:'custom',message:'component-argument-axis-duplicate'});
  const keys=new Set<string>();
  for(const row of table.rows){const key=JSON.stringify(row.values);
    if(row.values.length!==table.props.length)ctx.addIssue({code:'custom',message:'component-argument-row-arity'});
    if(keys.has(key))ctx.addIssue({code:'custom',message:'component-argument-row-duplicate'});
    keys.add(key);
  }
});

export const SameInkInsideStrokeSchema = z.strictObject({
  weight:z.number().positive(),cap:z.enum(['NONE','ROUND','SQUARE']),
  join:z.enum(['MITER','ROUND','BEVEL']),miterLimit:z.number().min(1).max(1000),
});
const SameInkInsideStrokeTableSchema=z.strictObject({
  props:z.array(z.string().min(1)).max(8),
  rows:z.array(z.strictObject({values:z.array(z.string().nullable()),stroke:SameInkInsideStrokeSchema.nullable()})).min(1).max(4096),
}).superRefine((table,ctx)=>{
  if(new Set(table.props).size!==table.props.length)ctx.addIssue({code:'custom',message:'inside-stroke-axis-duplicate'});
  const seen=new Set<string>();for(const row of table.rows){const key=JSON.stringify(row.values);
    if(row.values.length!==table.props.length||seen.has(key))ctx.addIssue({code:'custom',message:'inside-stroke-row-unqualified'});seen.add(key);
  }
});

export const ComponentRefSchema = z.strictObject({
  /** Route this part's caller-owned parts to a declared child ReactNode slot.
   * Omitted means children. It never renames or changes the child's slot. */
  /** Retains editable native per-instance strokes on one currentColor path.
   * The fill and inside stroke share opaque ink; React paints their union once.
   * Null retains the unstroked main. Rows cover the finite parent domain. */
  sameInkInsideStroke:SameInkInsideStrokeTableSchema.optional(),
  contentSlot: z.string().regex(/^[A-Za-z_$][A-Za-z0-9_$]*$/).optional(),
  /** Routes disjoint caller-owned part keys into several named child slots. */
  contentSlots: z.record(z.string().regex(/^[A-Za-z_$][A-Za-z0-9_$]*$/), z.array(z.string().min(1))).optional(), /** Per-use qualification of caller content for a slot whose placement family is not qualified contract-wide: every child selection this caller makes (one row per selection), each with exactly one present placement of `slot` (slotPlacementsAt). */ callerSlotSelections: z.strictObject({slot: z.string().regex(/^[A-Za-z_$][A-Za-z0-9_$]*$/), rows: z.array(z.record(z.string(), z.union([z.string(), z.boolean()]))).min(1)}).optional(), /** Child slots this caller passes explicitly empty, so an omitted-caller fallback (renderDefaultAnatomy) does not draw there. */ clearedSlots: z.array(z.string().regex(/^[A-Za-z_$][A-Za-z0-9_$]*$/)).min(1).optional(),
  /** The child contract's id, e.g. "ds.avatar". */
  id: z.string(),
  /** Fixed prop values, spelled canonically; mapped through the CHILD
   *  contract's bindings on each surface. A string value of the form
   *  "{parentProp}" forwards a parent enum, text or boolean prop to the child
   *  (code: `childProp={parentProp}`). Text and boolean forwarding must retain
   *  their types. Figma resolves variant axes per combo; dynamic nested TEXT
   *  and BOOLEAN links need a supported target projection or refuse by name.
   *  The object form (PropByPropSchema) is the same idea through a per-value
   *  LOOKUP when the child's spelling differs from the parent's. */
  props: z
    .record(z.string(), z.union([z.string(), z.boolean(), PropByPropSchema]))
    .optional(),
  /** Complete finite Boolean arguments. Null means omit the argument and
   * retain the selected child's default; it never means false. Disjoint
   * from fixed props. Rows use canonical parent VARIANT values. */
  booleanPropsByCombination: z.record(z.string(),BooleanArgumentTableSchema).optional(),
  paintPropsByCombination: z.record(z.string(),PaintArgumentTableSchema).optional(),
  enumPropsByCombination: z.record(z.string(),PaintArgumentTableSchema).optional(),
  textPropsByCombination: z.record(z.string(),TextArgumentTableSchema).optional(),
  /** React mount-only inputs, keyed by canonical child enum property.
   *  Targets bindings.code.initial.prop instead of the controlled prop.
   *  Values are canonical literals or {parentEnum} references. */
  initialProps: z.record(z.string(), z.string()).optional(),
  /** Overrides the child's `children` text prop (code: JSX children;
   *  Figma: TEXT property override on the instance). */
  text: z.string().optional(),
  /** PER-INSTANCE OVERRIDES (round 2 iteration 9): observed per-occurrence
   *  facts of THIS usage that diverge from what the child contract renders
   *  on its own — a Figma instance can carry its own image fill, its own
   *  box, its own solid paint, and the child contract cannot know them.
   *  Keys are REF_OVERRIDE_CHANNELS entries; values are token refs (minted
   *  from the OBSERVED per-occurrence values, axis-substitutable). The
   *  react-css-modules surface carries them as custom properties set by a
   *  structural wrapper (refOverrideVar naming) that the child's own CSS
   *  consumes as var() fallback chains — the child must declare the channel
   *  in its root part's `overridable` list (refused by name otherwise).
   *  The canvas emitter ledgers overrides as channelMiss (declared-not-
   *  drawn) this round. Absent — byte-identical classic behavior. */
  overrides: z.record(z.string(), TokenRefSchema).optional(),
  /** Parent-owned cross-axis FILL on a declared child root dimension. */
  rootFill: z.array(z.enum(['width','height'])).min(1).max(1).optional(),
  rootOverrides: z.partialRecord(z.enum(INSTANCE_ROOT_CHANNELS), TokenRefSchema).optional(),
  /** Profile convention instance-root-alignment-carried: the usage's own main- and cross-axis alignment of the child's
   *  flex root (a Figma instance overriding its main's primary/counter-axis alignment), applied as root style. */
  rootAlignment: z.strictObject({ justify: z.enum(["start", "center", "end", "space-between"]).optional(),
    align: z.enum(["start", "center", "end", "baseline"]).optional() }).optional(),
  /** docs/23 §D.164 — the child's DRAWN interaction state this usage shows.
   *  A designer who draws a wrapper's `state=hover` draws its nested child's
   *  Hover cell; the child runs hover as a pseudo-class, which no caller can
   *  set, so the parent selects the drawing through the child's opt-in
   *  preview input (`bindings.code.statePreviews`). A literal state, or a
   *  per-value LOOKUP of one parent enum prop — a parent value absent from
   *  the map forces nothing (the live pseudo-classes still run). React CSS
   *  Modules renders it; the canvas selects the child's State preview where
   *  it is drawn and ledgers it by name elsewhere; every other surface
   *  refuses by name. Absent — byte-identical classic behavior. */
  statePreview: z
    .union([CodeStatePreviewSchema, z.strictObject({ prop: z.string(), map: z.record(z.string(), CodeStatePreviewSchema) })])
    .optional(),
});

/** Native mask ownership. It affects following siblings in their existing
 * order; the mask layer is not ordinary painted content. */
export const MaskSchema = z.strictObject({
  type: z.enum(['ALPHA', 'VECTOR', 'LUMINANCE']),
  /** Observed primitive identity; dimensions belong to captured geometry. */
  outline: z.enum(['rect','ellipse']).optional(),
  /** Literal native closed-path stroke. Bound, translucent and stacked paints
   * require a separate qualified carrier; never lower them to this evidence. */
  paintedStroke: z.strictObject({
    paths: z.array(FilledPathSchema).min(1).max(32).refine(paths => !filledPathsIssue(paths), 'painted-stroke-path-unqualified'),
    color: z.strictObject({r:z.number().min(0).max(1),g:z.number().min(0).max(1),b:z.number().min(0).max(1)}),
  }).optional(),
  stroke: z.strictObject({
    align: z.literal('INSIDE'), weight: z.number().positive().max(1e6),
    color: z.strictObject({r:z.number().min(0).max(1),g:z.number().min(0).max(1),b:z.number().min(0).max(1)}),
    cap: z.enum(['NONE','ROUND','SQUARE']), join: z.enum(['MITER','ROUND','BEVEL']),
    miterLimit: z.number().min(1).max(1000),
  }).optional(),
}).refine(mask => !(mask.stroke && mask.paintedStroke) && (!mask.paintedStroke || mask.type === 'ALPHA'), 'mask-stroke-carriers-conflict');

/** Strict opt-in boundary shared by schema and direct React emission. */
export function textAppearanceTokenBindingIssues(part: Part): string[] {
  const bindings = part.textAppearanceTokenBindings;
  if (bindings === undefined) return [];
  const issues: string[] = [], table = part.textAppearanceByCombination;
  if (!Array.isArray(bindings) || !bindings.length || bindings.length > 2 || new Set(bindings).size !== bindings.length || bindings.some(c => c !== 'color' && c !== 'font-size')) return ['text-appearance-token-bindings-invalid'];
  if (part.text === undefined || part.content || part.textByProp || part.textByCombination || part.parts || part.component || part.slot || part.repeat || part.icon || part.shape || part.mask || part.textAppearanceOverride || part.textColorOverrideProp ||
      !table || table.props.length !== 0 || table.rows.length !== 1 || table.rows[0].values.length !== 0 || table.rows[0].appearance.runs.length !== 1 || table.rows[0].appearance.characters !== part.text) return ['text-appearance-token-bindings-require-invariant-owned-run'];
  if (['tokensByProp','tokensByCombination','literalsByProp','literalsByCombination','states','statesByProp','declaredStates','stylesWhen','layoutByProp','layoutByCombination'].some(key => Object.keys((part as unknown as Record<string, unknown>)[key] ?? {}).length)) issues.push('text-appearance-token-bindings-competing-styles');
  for (const channel of ['color','font-size'] as const) {
    const ref = part.tokens?.[channel];
    if (ref !== undefined && !bindings.includes(channel)) issues.push('text-appearance-token-binding-unmapped:'+channel);
    if (bindings.includes(channel) && (typeof ref !== 'string' || !/^\{[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*\}$/.test(ref))) issues.push('text-appearance-token-reference-invalid:'+channel);
    if (bindings.includes(channel) && (part.literals?.[channel] !== undefined || part.declared?.[channel] !== undefined)) issues.push('text-appearance-token-binding-competing-channel:'+channel);
  }
  const run = table.rows[0].appearance.runs[0];
  if (run.start !== 0 || run.end !== part.text.length) issues.push('text-appearance-token-bindings-require-complete-run');
  if (run.fill.variableId && !bindings.includes('color')) issues.push('text-appearance-token-binding-unmapped:color');
  if (bindings.includes('font-size') && (run.lineHeight.unit === 'PERCENT' || run.letterSpacing.unit === 'PERCENT' && run.letterSpacing.value !== 0)) issues.push('text-appearance-token-size-dependent-percent-unsupported');
  return issues;
}

export interface Part {
  /** Exact single literal fill composition; host and stacking limits are
   * checked by the shared emitter referee. On a component reference this is
   * a usage override of the child's existing root paint layer, never a new
   * wrapper or a change to the main component's defaults. */
  fillStackSource?: {fileKey:string;setKey:string;contractRevision:string};
  fillStack?: FillStack;
  fillStackByCombination?: FillStackTable;
  solidFillComposition?: SolidFillComposition;
  solidFillCompositionByCombination?: import('./solid-fill-composition.js').SolidFillCompositionTable;
  /** Selected source binding evidence, validated with the emitted alias graph. */
  solidFillCompositionSourceBinding?: unknown;
  /** Observed literal paint with an explicitly unrecreated source binding. */
  solidFillCompositionObservedBinding?: SolidFillObservedBinding[];
  /** Uniform token-backed paint; source binding evidence is required. */
  solidFillCompositionToken?: string;
  mask?: z.infer<typeof MaskSchema>;
  description?: string;
  /** HTML element for this part (code side). Defaults: div (structural),
   *  span (content). Root uses semantics.element. */
  element?: string;
  /** v11: DECLARED exception to the native-semantics lint — a one-sentence
   *  reason why this part claims an ARIA role (via attrs.role) that has a
   *  native HTML equivalent, on a non-native element. Legitimate APG
   *  composites declare it; everything else refuses by name. The sentence
   *  renders on the spec sheet so the exception is reviewable, never silent. */
  roleException?: string;
  layout?: z.infer<typeof LayoutSchema>;
  /** A2 grid (G2): explicit cell placement — legal ONLY on a part whose
   *  PARENT declares layout.display "grid" (the part-level referee refuses
   *  everything else, including placement+overlay: P13's absolute children
   *  report bogus 0,0 anchors, so overlays never carry cells). */
  placement?: z.infer<typeof GridPlacementSchema>;
  /** Exact rigid flow allocation for a referenced component or a proven fixed
   * owned frame. Owned frames currently require invariant literal dimensions. */
  instanceAffine?: z.infer<typeof InstanceAffineSchema>;
  /** Parent-owned live extent on an invariant, owned local frame. */
  instanceAffineFill?: {width:boolean;height:boolean};
  instanceAffineByProp?: z.infer<typeof InstanceAffineByPropSchema>;
  instanceAffineLayout?: z.infer<typeof InstanceAffineLayoutSchema>;
  absolutePlacement?: { left: number; top: number };
  absolutePlacementByCombination?: z.infer<typeof AbsolutePlacementByCombinationSchema>;
  /** Captured ordinary-child geometry, separate from component-root offsets. */
  absoluteGeometry?: z.infer<typeof AbsoluteGeometrySchema>;
  absoluteGeometryByCombination?: z.infer<typeof AbsoluteGeometryByCombinationSchema>;
  /** v7: per-enum-value layout overrides merged over `layout`. */
  layoutByProp?: z.infer<typeof LayoutByPropSchema>;
  layoutByCombination?: z.infer<typeof LayoutByCombinationSchema>;
  /** v7: conditional literal styles (code-side; canvas fidelity limit). */
  stylesWhen?: Array<z.infer<typeof StylesWhenSchema>>;
  /** v7: out-of-flow edge attachment (tooltip/popup anatomy). */
  overlay?: z.infer<typeof OverlaySchema>;
  /** v9: parametric leaf decor (triangle/ellipse/rotated rect — #42). */
  shape?: z.infer<typeof ShapeSchema>;
  /** CSS property → token reference. The CSS Module AND the Figma bindings
   *  are generated from these — there is no handwritten style layer. */
  tokens?: Record<string, string>;
  /** v10: per-enum-value token overrides merged over `tokens`.
   *  v14: a part may carry MULTIPLE entries (one per driving axis) — ordered,
   *  later entries win per channel; conflicting channel+prop pairs refuse. */
  tokensByProp?: z.infer<typeof TokensByPropFieldSchema>;
  tokensByCombination?: Array<z.infer<typeof TokensByCombinationSchema>>;
  /** v14: literal styling values (channel → bounded literal) resolved
   *  deterministically from component-private source literals — carried with
   *  provenance at promotion, never minted into tokens. */
  literals?: Record<string, string>;
  /** v14: per-enum-value literal overrides merged over `literals` — the
   *  literals sibling of tokensByProp (ordered entries, same refusal rules). */
  literalsByProp?: Array<z.infer<typeof LiteralsByPropSchema>>;
  /** Beta spike: sparse literal overrides keyed by a combination of props
   *  (see LiteralsByCombinationSchema) — the observed value per drawn
   *  combination when no token or single-axis rule can carry it. */
  literalsByCombination?: Array<z.infer<typeof LiteralsByCombinationSchema>>;
  /** v15 (S4): DECLARED FACTS — keyword/literal channels with no token
   *  vocabulary (cursor, user-select, text-rendering, …), carried verbatim
   *  by every code emitter; the canvas draws the 'draw'-verdict channels
   *  natively and annotates the rest (DECLARED_CHANNELS registry — channel
   *  and value grammar refusals live in validateContract). */
  declared?: Record<string, string>;
  /** v15 (S4): per-state declared facts (cursor stays pointer on :disabled,
   *  text-decoration-line: underline on :hover, outline-style on
   *  :focus-visible). Same channel registry as `declared`; states must be
   *  drawn from the contract's declared `states`. Rendered as state-selector
   *  rules by the CSS emitters; declared-not-drawn on the canvas. */
  declaredStates?: Record<string, Record<string, string>>;
  /** v18 (antd exam, W4) — CAPTURE-SIDE CODE-ONLY RECEIPTS on this part:
   *  state-plane facts the computed capture OBSERVED and the contract grammar
   *  could not hold (a focus-visible `outline-width` on a nested part — v13
   *  Part.states carries plain color-kind refs only below the root; a state
   *  delta whose value shape is outside every mintable kind; a state outside
   *  the schema vocabulary). Until this field existed those refusals lived in
   *  `enriched.extension.json` / `LEDGER.md` beside the capture and NOWHERE
   *  the canvas ever reads: `figma bundle` compiles `codeOnlyFacts` from the
   *  contract alone, so a designer pasting antd's Checkbox saw no trace that
   *  its keyboard focus ring had been dropped. MEASURED, never hand-authored
   *  (fuse.ts applyMintToContract writes it; promote preserves it); the
   *  code emitters ignore it; the canvas emitter repeats every entry as a
   *  `capture`-kind code-only fact (bundle JSON, plugin report, set plugin
   *  data). A receipt, not a styling instruction — nothing reads it to draw. */
  codeOnly?: Array<{ state?: string; channel: string; value: string; reason: string }>;
  /** v16 (root max-width round, task #37) — MEASURED sizing evidence, never
   *  hand-authored. TRUE when the CAPTURED element's used width stayed
   *  STRICTLY BELOW its captured `max-width` in every enumerated combo: the
   *  max-width is a CEILING the box hugs beneath, not a design width.
   *
   *  Only the `max-width` lowering reads it, and only on a ROOT. A PART has
   *  bound Figma's real `maxWidth` field since the molecule round; a ROOT was
   *  EXEMPTED from that ("golden pins those design widths") and kept baking
   *  max-width as a FIXED width. That exemption is what drew Carbon's Button
   *  320px wide with its label stranded at the left by
   *  `justify: space-between`, while the SAME Carbon button nested in Modal's
   *  footer — a part, so it got the ceiling — hugged correctly at 125px.
   *
   *  The discriminator is the measurement, not a list: width BELOW max-width
   *  means the box hugs (⇒ ceiling); width EQUAL to max-width means it is
   *  sitting at its cap and the value may be a genuine design width (⇒ the
   *  fixed-width lowering). A contract with no captured evidence omits the
   *  field and keeps the design-width lowering — which is why the repo's
   *  hand-authored `{size.card.width}` roots are untouched.
   *
   *  Emitted by extract/computed (fuse.ts `hugEvidence`); a part with no
   *  `max-width` channel must not carry it (validateContract refuses). */
  hugsBelowMaxWidth?: boolean;
  /** Design-led round (dump v1.35) — a CAPTURED canvas fact, never
   *  hand-inferred: this part's stroke is drawn WITHOUT taking layout space.
   *  It is Figma's auto-layout `strokesIncludedInLayout`, under its own name,
   *  and only the non-default value is spelled.
   *
   *  ABSENT is the meaning every contract already had: the part's `border-*`
   *  channels are a CSS border under `box-sizing: border-box` — the box grows
   *  by the weight — which is what the code emitters write and what a frame
   *  THIS pipeline generates reads back as (`true`, measured on the committed
   *  census responses: 160 of 160 generated auto-layout frames, 0 of the
   *  designer-drawn ones). So `true` is never written, a generated set
   *  proposes back to exactly its own contract, and no existing contract
   *  changes meaning.
   *
   *  `false` is a designer's frame at Figma's default: the stroke paints OVER
   *  the padding and the box is content + padding. The `border-width` /
   *  `border-color` channels (and their per-side longhands) keep carrying the
   *  stroke — tokens stay bound, the padding stays the designer's number —
   *  and what changes is how each surface DRAWS them: the code emitters paint
   *  an inset `box-shadow` ring instead of a `border` (strokeRingLowering —
   *  there is no CSS property that says "border, but take no space"); the
   *  canvas writer sets `strokesIncludedInLayout = false` on the frame it
   *  builds. The rejected alternative — rewriting padding to "padding minus
   *  border" — destroys the padding's variable binding and cannot fit a 16px
   *  box around 8+8 padding plus a 2px border at all.
   *
   *  `outline-*` channels (an OUTSIDE stroke) never take layout space in CSS,
   *  so the code surfaces ignore the flag for them; the canvas still honours
   *  it. A part that carries no stroke channel must not carry the flag
   *  (validateContract refuses — the hugsBelowMaxWidth discipline). */
  strokesIncludedInLayout?: false;
  /** An explicitly OUTSIDE square-box stroke, retaining the existing per-side
   * width/color channels without changing layout. Absent keeps prior behavior. */
  strokeAlign?: 'OUTSIDE';
  /** Exact numeric source dash/gap lengths. React only until native qualification. */
  rectStrokePatternByCombination?: z.infer<typeof RectStrokePatternTableSchema>;
  /** Design-led round (dump v1.36) — a CAPTURED canvas fact, never
   *  hand-inferred: this TEXT part's box sizes itself to its text, and a
   *  Figma text box that does so is a WHOLE number of pixels wide — the
   *  glyph advance rounded UP. It is Figma's `textAutoResize`, under its own
   *  name, and only the value the code surfaces lower is spelled:
   *  `WIDTH_AND_HEIGHT` (auto width and height). `NONE`, `HEIGHT` and the
   *  deprecated `TRUNCATE` are a fixed or filled box, which the width /
   *  fill vocabulary already carries, and are never written here.
   *
   *  ABSENT is the meaning every contract already had: the text element is
   *  as wide as its glyph run at the FRACTIONAL advance the browser lays it
   *  out at (`Label` in Inter Semi Bold 14: 31.40625 px where Figma's box is
   *  32). Measured with the design-led consumer check on the 72-variant CBDS
   *  Badge: 26 of the 48 × 16 px `size=small` variants missed the 5 % limit
   *  at 4.4–7.3 % with every content size equal, because the hug root
   *  rendered 47.40625 px wide against Figma's 48 and the right edge
   *  antialiased across two columns. No existing contract or emitted byte
   *  changes when the field is absent.
   *
   *  `WIDTH_AND_HEIGHT` lowers to an intrinsic, non-shrinking text box:
   *  `inline-size: calc-size(max-content, round(up, size, 1px))` and
   *  `flex-shrink: 0`. Tracked text subtracts its final px/em/rem advance and
   *  keeps that advance in an inner line-breaking run. There is no implicit
   *  container maximum: captured HUG text can overflow a constrained parent,
   *  just as it does in native Figma. An authored maximum still constrains
   *  CSS text; native maximum-width fidelity is separately unqualified.
   *  Unflagged text keeps its existing runtime wrapping behavior. A browser
   *  without calc-size drops the sizing declaration; fallback geometry,
   *  including wrapping, is not qualified. Logical properties round the
   *  inline axis in vertical and RTL writing modes. The canvas writer sets
   *  `textAutoResize = 'WIDTH_AND_HEIGHT'` on the node it builds — which is
   *  also what `figma.createText()` is born with, so a set this pipeline wrote
   *  reads the fact back and proposes it: NOT a fixed point in the flagless
   *  direction (Figma has no fractional text box; docs/23 §D.42 names it).
   *
   *  The fact qualifies a text box that HUGS its text: a part that carries
   *  it must own text (`text` / `content` / `textByProp`) and must not carry
   *  a `width` / `inline-size` / `flex` channel, `layout.grow`, or a
   *  truncation channel (`text-overflow`, `-webkit-line-clamp`) — a filled,
   *  fixed or truncated box is not sized by its text; its tracking must be
   *  its own px / em / rem length (never inherited, a %, or unitless); and it
   *  must be block-level where it sits (validateContract refuses each by
   *  name, the hugsBelowMaxWidth discipline). The root never carries it: its
   *  box is padding plus content, and the fact lives on the text part. */
  textAutoResize?: "WIDTH_AND_HEIGHT";
  /** v18 (text-indent off-box round) — MEASURED sizing evidence, never
   *  hand-authored. The enum-axis values on which this element's own
   *  `text-indent` lays its first line ENTIRELY OUTSIDE its content box
   *  (indent ≥ the used content width, in every enumerated combo that value
   *  covers): the browser paints NO text inside the box there.
   *
   *  WHY IT IS NOT ENOUGH TO ANNOTATE. `text-indent` is an `annotate`
   *  channel (TOKEN_CHANNELS below — Figma text nodes have no first-line
   *  indent), and an annotation is the honest answer only while the canvas
   *  still draws WHAT THE BROWSER DRAWS. When the indent evicts the text
   *  from the box the browser draws nothing there, so dropping the offset
   *  and drawing the label at indent 0 does not lose a fact — it INVENTS
   *  one. Field case: altitude's Badge `.al-is-dot` is an 8px status pip
   *  (`min/max-width: 8px`) whose slotted label is pushed away by
   *  `text-indent: 9999px`; the first fresh mint painted "Badge" across the
   *  pip and over its neighbouring cells.
   *
   *  `prop` absent = every enumerated combo (the sr-only spelling:
   *  `text-indent: -9999px` on a label that is never shown).
   *
   *  ONLY the canvas emitter reads it — it compiles no text child on those
   *  combos, and the `text-indent` code-only fact (which already lists the
   *  exact variant names) carries the reason. The code emitters ignore it:
   *  they write the real declaration, which hides the text exactly as the
   *  library does.
   *
   *  Emitted by extract/computed (fuse.ts `textOutOfBoxEvidence`); a part
   *  with no `text-indent` channel, or with no text of its own, must not
   *  carry it (validateContract refuses). */
  textOutOfBox?: { prop?: string; values?: string[] };
  /** interaction state → (CSS property → token reference). On the ROOT:
   *  the full state vocabulary (background-color, outline-*, opacity, …).
   *  v13 (P18 second half): on a NON-ref part (text/icon/box — never a
   *  component ref or slot), COLOR-KIND channels only (color,
   *  background-color, border-color; emit-react PART_STATE_CHANNELS) —
   *  rendered as descendant rules under the root's state selector
   *  (.root:disabled .label { color: … }) and applied inside the canvas
   *  State-preview variants. Unknown state names, undeclared states, ref/
   *  slot parts, and non-color channels refuse by name (validateContract). */
  states?: Record<string, Record<string, string>>;
  /** v17: per-state bindings that are ALSO a function of an enum axis, where
   *  the per-value refs are unrelated names a placeholder cannot reach (see
   *  StatesByPropSchema). Same state/channel discipline as `states`. */
  statesByProp?: Array<z.infer<typeof StatesByPropSchema>>;
  /** Text content bound to a text prop: { prop: "title" }. */
  content?: { prop: string };
  /** Static literal text (a page number, an ellipsis) — same on both
   *  surfaces, not bound to any prop. */
  text?: string;
  /** Per-enum-value text overrides merged over `text` (first-variant-freeze
   *  fix): when a drawn text node's characters vary as a pure function of
   *  ONE enum axis (ProgressBar's Percentage '0%'…'100%', SocialButton's
   *  'Sign in with <platform>'), the deviating values ride a lookup keyed on
   *  that prop's canonical values — the tokensByProp discipline applied to
   *  characters. Requires `text` (the base is the default value's text). */
  textByProp?: z.infer<typeof PropByPropSchema>;
  /** Complete source-present variant tuples; never a caller text default. */
  textByCombination?: TextByCombination;
  /** Profile convention text-baseline-as-drawn: the baseline the browser drew for a one-line literal (see TextBaselineSchema). */
  textBaseline?: TextBaseline;
  /** Profile convention inline-block-line-box-as-drawn: the line box an atomic inline sits alone on (see LineBoxSchema). */
  lineBox?: LineBox;
  /** Profile convention shrunk-text-wraps-at-drawn-width: where a flex row shrank the text until it wrapped (see TextWrapSchema). */
  textWrap?: TextWrap;
  /** Progress fill: width = (valueProp / maxProp) as a percentage of the
   *  parent track. Code computes live; the canvas renders the defaults'
   *  fraction (its honest static state). */
  meter?: { valueProp: string; maxProp: string };
  /** CSS-side motion (spin for spinners, pulse for skeletons). Not
   *  representable on the canvas — documented fidelity scope. */
  animation?: "spin" | "pulse";
  slot?: z.infer<typeof SlotSchema>;
  component?: z.infer<typeof ComponentRefSchema>;
  /** PER-INSTANCE OVERRIDE CONSUMPTION (round 2 iteration 9, ROOT part
   *  only): the listed REF_OVERRIDE_CHANNELS this contract's own styling
   *  consumes through the override custom property (refOverrideVar) with
   *  its own bindings as the var() fallback — absent override, behavior is
   *  value-identical to the plain bindings. Declared at propose time from
   *  the same observed evidence that minted the underlying channels (an
   *  image fill is per-instance identity in Figma; a minted box is the
   *  observed box). Hosts may carry `component.overrides` only for channels
   *  declared here. */
  overridable?: string[];
  instanceRootInputs?: Array<typeof INSTANCE_ROOT_CHANNELS[number]>;
  /** v12: the part is an item TEMPLATE repeated over an arrayOf prop (P9).
   *  Requires `component` (the template is a component ref); refusal rules
   *  in emit-react validateContract. */
  repeat?: z.infer<typeof RepeatSchema>;
  icon?: { asset: string; size?: number };
  attrs?: Record<string, string>;
  visibleWhen?: z.infer<typeof VisibleWhenSchema>;
  presenceByCombination?: z.infer<typeof PresenceByCombinationSchema>;
  /** Exact physical source membership, independent of authored hidden state. */
  availabilityByCombination?: z.infer<typeof PresenceByCombinationSchema>;
  presenceByState?: z.infer<typeof StatePresenceSchema>;
  /** Optional child-owned Boolean code prop. NONE means no native component
   * property: native references override the marked instance layer directly. */
  visibilityOverrideProp?: string;
  /** Captured constant default for an owned node, independent of the optional caller override. */
  visibilityOverrideDefault?: boolean;
  /** Optional finite hex-color input scoped to this owned text node. */
  textColorOverrideProp?: string;
  textAppearanceOverride?:TextAppearanceOverride;
  /** Explicit rendering semantics for verified, invariant one-run authored text.
   * Native IDs do not select token paths; these consume the part's own portable
   * token references. This marker supplies no source or native authority. */
  textAppearanceTokenBindings?: Array<'color' | 'font-size'>;
  /** Exact source-authored range defaults for complete finite variant tuples. */
  textAppearanceByCombination?:TextAppearanceTable;
  imageOverride?: {prop:string;choices:Record<string,{image:string;size:string;position:string}>};
  /** Optional finite solid-color input on this owned frame or shape. */
  vectorStrokeByCombination?: z.infer<typeof VectorStrokeTableSchema>;
  vectorStrokeOverride?: z.infer<typeof VectorStrokeOverrideSchema>;
  shapeFillOverrideProp?: string;
  /** Optional parts render conditionally (code: when the slot prop is
   *  provided; Figma: a "Show X" BOOLEAN controls visibility). */
  optional?: boolean;
  parts?: Record<string, Part>;
}

/** A2 grid — the PART-LEVEL grid referee (G2/G4/G5), run as a superRefine on
 *  every part: the cross-child rules a field schema cannot see. Both P3
 *  canvas throws (span > track count; occupancy collision) are refused HERE,
 *  contract-side, so the compiled canvas write can never throw mid-script. */
/** G9.2 — a part that renders OUT OF FLOW under a grid parent: an `overlay`
 *  part, or one that declares `position: absolute` (the abs door the proposer
 *  uses when `grid-overlay-edge-inversion` refuses the edge spelling). P13's
 *  dump gate already skips both when capturing cells; the referee now matches
 *  the instrument instead of knowing only about `overlay`. */
export function isOutOfFlowPart(part: Part): boolean {
  if (part.overlay) return true;
  return (
    part.declared?.position === "absolute" || part.literals?.position === "absolute"
  );
}

/** G8 — is this axis of a part DEFINITE, and if so how? Returns the spelling
 *  found so the referee can name it, or undefined when the axis is silent
 *  (`grid-axis-indefinite`). `fit-content` is the intrinsic spelling and is
 *  reported separately because it is the one that fights `fr` tracks (G8.2). */
export function gridAxisSizing(
  part: Part,
  axis: "width" | "height",
): "hug" | "definite" | undefined {
  const byProp = [
    ...(part.literalsByProp ?? []),
    ...(part.tokensByProp === undefined
      ? []
      : Array.isArray(part.tokensByProp)
        ? part.tokensByProp
        : [part.tokensByProp]),
  ];
  const seen: Array<string | undefined> = [
    part.literals?.[axis],
    part.tokens?.[axis],
    ...byProp.flatMap((e) =>
      Object.values(e.map ?? {}).map((m) => (m as Record<string, string>)[axis]),
    ),
    ...literalsByCombinationRecords(part).map((m) => m[axis]),
  ];
  let definite = false;
  for (const v of seen) {
    if (v === undefined) continue;
    if (v === HUG_KEYWORD) return "hug";
    definite = true;
  }
  if (definite) return "definite";
  // FILL is a definite axis too: the parent establishes the box (P11).
  if (axis === "width" && part.layout?.grow) return "definite";
  return undefined;
}

/** G8 — the definite-axis referee for ONE grid part. Called from the part's
 *  PARENT (and from the contract root) rather than from the part's own
 *  superRefine, because the exemption needs parent context: a grid part placed
 *  in a parent grid CELL already has a definite box on both surfaces (G3 —
 *  FILL on the canvas, stretch in CSS), so its own axes need no spelling. */
export function checkGridAxesDefinite(
  part: Part,
  path: Array<string | number>,
  ctx: z.core.$RefinementCtx,
): void {
  const l = part.layout;
  if (l?.display !== "grid") return;
  const hasFr = (tracks: GridTrack[] | undefined): boolean =>
    (tracks ?? []).some((t) => "fr" in t);
  // Under flow with `rows` OMITTED the emitter derives ceil(n/cols) × {fr:1},
  // so the ROW axis carries fr even though the contract spells no track.
  const rowsAreFlex = hasFr(l.rows) || (l.autoRows ? hasFr([l.autoRows]) : l.flow === "row" && l.rows === undefined);
  for (const [axis, axisHasFr] of [
    ["width", hasFr(l.columns)],
    ["height", rowsAreFlex],
  ] as const) {
    const sizing = gridAxisSizing(part, axis);
    // THE BOUND (G8.1). Silence is refused exactly where `fit-content` is both
    // AVAILABLE and CORRECT: an axis whose declared tracks are all fixed or
    // content-sized has an intrinsic answer, and the two surfaces resolve
    // silence differently (canvas FIXED 100 vs CSS content). An axis carrying
    // an {fr} track is a different fact — a fraction resolves against a size
    // supplied from OUTSIDE the part, on both surfaces, so a definite box there
    // is the requirement rather than a divergence, and `fit-content` is
    // refused on it anyway (G8.2). Refusing silence there would demand a size
    // the composition, not the part, owns.
    if (sizing === undefined) {
      if (!axisHasFr) {
        ctx.addIssue({
          code: "custom",
          path: [...path, "literals", axis],
          message: GRID_REFUSALS["grid-axis-indefinite"],
        });
      }
    } else if (sizing === "hug" && axisHasFr) {
      ctx.addIssue({
        code: "custom",
        path: [...path, "literals", axis],
        message: GRID_REFUSALS["grid-hug-flex-axis"],
      });
    }
  }
}

function validateGridPart(part: Part, ctx: z.core.$RefinementCtx): void {
  const issue = (path: Array<string | number>, message: string) =>
    ctx.addIssue({ code: "custom", path, message });
  const l = part.layout;
  const children = Object.entries(part.parts ?? {});
  // G8 child sweep — runs for EVERY part, grid or not: a nested grid states
  // its own axes unless this part's grid cell already defines its box.
  {
    const areaNames = new Set(Object.keys(l?.areas ?? {}));
    for (const [name, child] of children) {
      if (child.layout?.display !== "grid") continue;
      const inCell =
        l?.display === "grid" &&
        !isOutOfFlowPart(child) &&
        (child.placement !== undefined || areaNames.has(name) || l.flow === "row");
      if (!inCell) checkGridAxesDefinite(child, ["parts", name], ctx);
    }
  }
  if (l?.display !== "grid") {
    for (const [name, child] of children) {
      if (child.placement) {
        issue(
          ["parts", name, "placement"],
          `part "${name}" carries "placement" but its parent does not declare layout.display "grid" — placement is a grid-cell fact (G2)`,
        );
      }
    }
    return;
  }
  // P10: a layout.mode change physically DESTROYS tracks on the canvas — a
  // per-variant display override reaching a grid part is refused, never
  // compiled into a destructive mode switch.
  if (part.layoutByProp || part.layoutByCombination) {
    issue(
      ["layoutByProp"],
      "a grid part may not carry layoutByProp — a layout.mode change is STRUCTURAL " +
        "(P10: the canvas physically destroys tracks on mode switch); per-variant grids are separate parts",
    );
  }
  const rows = l.rows?.length ?? 0;
  const cols = l.columns?.length ?? 0;
  const flow = l.flow === "row";
  const areas = l.areas ?? {};
  const inFlow = children.filter(([, c]) => !isOutOfFlowPart(c));

  for (const [name, child] of children) {
    if (isOutOfFlowPart(child) && child.placement) {
      issue(
        ["parts", name, "placement"],
        `out-of-flow part "${name}" may not carry placement — overlays and absolutely positioned ` +
          "parts keep the out-of-flow grammar (P13: absolute children even report bogus 0,0 anchors, " +
          "which readers must gate; G9.2)",
      );
    }
    if (child.layout?.grow || Object.values(child.layoutByProp?.map ?? {}).some(value => value.grow)) {
      issue(["parts", name, "layout", "grow"], GRID_REFUSALS["grid-child-grow"]);
    }
    if (child.placement && areas[name]) {
      issue(
        ["parts", name, "placement"],
        `part "${name}" is named by an area AND carries explicit placement — the area name IS the ` +
          "placement anchor; one source of truth (G4)",
      );
    }
  }
  if (flow) {
    for (const [name, child] of inFlow) {
      if (child.placement) {
        issue(
          ["parts", name, "placement"],
          `flow: "row" places by CHILD ORDER — part "${name}" may not carry placement ` +
            "(P5: setGridChildPosition is refused under auto-flow)",
        );
      }
    }
    // G5′ — declared rows are legal under flow (GP6/GP6b: ROW_AUTO_FLOW and
    // declared gridRowSizes coexist natively), but they must COVER the flow.
    // GP10 measured 5 children over 2 columns with 2 declared rows: anchors
    // reached row 2 while gridRowCount stayed 2 and gridRowSizes stayed two
    // entries — P9's lossy readback, reproduced under declared rows.
    if (l.rows !== undefined && l.autoRows === undefined && cols > 0) {
      const needed = Math.max(1, Math.ceil(inFlow.length / cols));
      if (rows < needed) {
        issue(
          ["rows"],
          `${GRID_REFUSALS["grid-implicit-tracks"]} — flow: "row" over ${cols} column(s) with ` +
            `${inFlow.length} in-flow child(ren) needs ${needed} declared row track(s), found ${rows} (G5′)`,
        );
      }
    }
    return;
  }
  // G2: every direct child of a manual grid places explicitly (or takes an
  // area's rect), OR none may (auto-flow, G5). Mixing is schema-invalid.
  const unplaced = inFlow.filter(([n, c]) => !c.placement && !areas[n]).map(([n]) => n);
  if (unplaced.length > 0) {
    issue(
      ["parts"],
      unplaced.length < inFlow.length
        ? "manual grid: every direct child must carry placement (or take an area's), or none may " +
            `(auto-flow, G5) — mixing is schema-invalid; unplaced: ${unplaced.join(", ")}`
        : 'manual grid: no direct child carries placement — declare flow: "row" for order-placed ' +
            "grids (G5) or place every child (G2)",
    );
    return;
  }
  // Bounds + occupancy over child placements AND area rects (empty areas
  // occupy too — G4's shared-placeholder convention keeps their cells).
  const rects: Array<{ who: string; r: number; c: number; rs: number; cs: number }> = [];
  for (const [name, child] of inFlow) {
    const p = child.placement ?? areas[name];
    if (p) rects.push({ who: `part "${name}"`, r: p.row, c: p.column, rs: p.rowSpan ?? 1, cs: p.columnSpan ?? 1 });
  }
  const childNames = new Set(inFlow.map(([n]) => n));
  for (const [name, a] of Object.entries(areas)) {
    if (!childNames.has(name)) {
      rects.push({ who: `area "${name}"`, r: a.row, c: a.column, rs: a.rowSpan ?? 1, cs: a.columnSpan ?? 1 });
    }
  }
  for (const x of rects) {
    if (x.r + x.rs > rows) {
      issue(
        ["parts"],
        `${x.who}: Row span exceeds grid row count — anchor ${x.r} + span ${x.rs} > ${rows} declared ` +
          "rows (P3's exact throw class; the canvas would absorb overflow by rewriting the declaration, P9)",
      );
    }
    if (x.c + x.cs > cols) {
      issue(
        ["parts"],
        `${x.who}: Column span exceeds grid column count — anchor ${x.c} + span ${x.cs} > ${cols} ` +
          "declared columns (P3's exact throw class)",
      );
    }
  }
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i];
      const b = rects[j];
      if (a.r < b.r + b.rs && b.r < a.r + a.rs && a.c < b.c + b.cs && b.c < a.c + a.cs) {
        issue(
          ["parts"],
          `${a.who} and ${b.who} overlap on the grid — placements+spans may not occupy the same cell ` +
            "(P3: the canvas throws the occupancy error mid-script; the contract refuses BEFORE emitting)",
        );
      }
    }
  }
}

/** Every styling channel that can compete with an ordered paint owner or
 * change whether its descendants need the surrounding backdrop. */
export function fillStackStyleRecords(part: Part): Array<Record<string, unknown> | undefined> {
  return [part.tokens, part.literals, part.declared,
    ...Object.values(part.states ?? {}), ...Object.values(part.declaredStates ?? {}),
    ...tokensByPropEntries(part).flatMap(t => Object.values(t.map)),
    ...(part.literalsByProp ?? []).flatMap(t => Object.values(t.map)),
    ...(part.tokensByCombination ?? []).flatMap(t => t.rows.map(r => r.tokens)),
    ...(part.literalsByCombination ?? []).flatMap(t => t.rows.map(r => r.literals)),
    ...(part.statesByProp ?? []).flatMap(t => Object.values(t.map)),
    ...(part.stylesWhen ?? []).map(t => t.styles)];
}

/** Conservative counterpart of the exterior-stroke ownership guard. A
 * referenced component or caller-supplied subtree has no local backdrop proof. */
export function fillStackBackdropDependent(part: Part): boolean {
  return !!part.component || !!part.slot || !!part.repeat ||
    !!part.solidFillComposition || !!part.solidFillCompositionByCombination ||
    !!part.solidFillCompositionToken || !!part.solidFillCompositionSourceBinding ||
    !!part.solidFillCompositionObservedBinding ||
    [part.fillStack, ...(part.fillStackByCombination?.rows.map(r => r.stack) ?? [])].some(stack =>
      stack?.paints.some(p => p.type === 'SOLID' && !!(p.sourceBinding || p.observedBinding || p.unresolvedBinding))) ||
    fillStackStyleRecords(part).some(record => Object.entries(record ?? {}).some(([key, value]) =>
      key === 'mix-blend-mode' && value !== 'normal' || key === 'backdrop-filter' && value !== 'none')) ||
    Object.values(part.parts ?? {}).some(fillStackBackdropDependent);
}

/** Square exterior bands have no rounded-corner or self-clipping approximation.
 * Shared by schema parsing and direct emitter calls that receive typed objects. */
export function outsideStrokeIssues(part: Part): string[] {
  if (part.strokeAlign === undefined) return [];
  const issues: string[] = [];
  if (part.strokeAlign !== 'OUTSIDE' || part.strokesIncludedInLayout !== false ||
      !part.layout || !['flex', 'inline-flex'].includes(part.layout.display ?? 'flex') ||
      part.component || part.shape || part.mask || part.icon || part.meter || part.repeat ||
      part.slot || part.content || part.text !== undefined || part.textByProp || part.overlay ||
      part.placement || part.absoluteGeometry || part.absoluteGeometryByCombination ||
      part.absolutePlacement || part.absolutePlacementByCombination || part.instanceAffine ||
      part.instanceAffineByProp || part.instanceAffineLayout || part.rectStrokePatternByCombination ||
      part.solidFillComposition || part.solidFillCompositionByCombination || part.tokensByCombination?.length)
    issues.push('outside-stroke-requires-owned-square-layout-box');
  const recordsOf = (part: Part) => [part.tokens, part.literals, part.declared,
    ...Object.values(part.states ?? {}), ...Object.values(part.declaredStates ?? {}),
    ...tokensByPropEntries(part).flatMap(t => Object.values(t.map)),
    ...(part.tokensByCombination ?? []).flatMap(t => t.rows.map(r => r.tokens)),
    ...(part.literalsByProp ?? []).flatMap(t => Object.values(t.map)),
    ...(part.literalsByCombination ?? []).flatMap(t => t.rows.map(r => r.literals)),
    ...(part.statesByProp ?? []).flatMap(t => Object.values(t.map)),
    ...(part.stylesWhen ?? []).map(t => t.styles)];
  const records = recordsOf(part);
  // Existing surfaces disagree when a later shorthand and earlier side live
  // in different maps, or the shorthand follows a side within one map. Keep
  // those inputs on the old projection instead of broadening this carrier.
  const sideWidth = (key: string) => /^border-(top|right|bottom|left)-width$/.test(key);
  const widthRecords = records.filter(r => Object.keys(r ?? {}).some(k => k === 'border-width' || sideWidth(k)));
  if (widthRecords.some(record => record?.['border-width'] !== undefined && (
    widthRecords.some(other => other !== record && Object.keys(other ?? {}).some(sideWidth)) ||
    Object.keys(record).some((key, index, keys) => sideWidth(key) && index < keys.indexOf('border-width'))
  ))) issues.push('outside-stroke-width-precedence');
  // A variant literal may override a resting token on the same side, but
  // native side completion retains the binding. Keep this mixed-kind cascade
  // on the prior projection; base literals overridden by variant/state tokens
  // remain admitted. State tokens are intentionally not resting bindings.
  const restingTokens = [part.tokens, ...tokensByPropEntries(part).flatMap(t => Object.values(t.map))];
  const variantLiterals = (part.literalsByProp ?? []).flatMap(t => Object.values(t.map));
  if (variantLiterals.some(record => Object.keys(record).some(key =>
    sideWidth(key) && restingTokens.some(tokens => tokens?.[key] !== undefined))))
    issues.push('outside-stroke-width-precedence');
  if (part.stylesWhen?.some(row => Object.keys(row.styles).some(key => /^(border|outline)(-|$)/.test(key))))
    issues.push('outside-stroke-conditional-style-channel');
  // Isolation keeps the stroke above children without escaping to siblings.
  // A descendant that needs the outside backdrop cannot share that boundary.
  const backdropDependent = (node: Part): boolean => !!node.component || !!node.solidFillComposition ||
    !!node.solidFillCompositionByCombination || recordsOf(node).some(record =>
      Object.entries(record ?? {}).some(([key, value]) => key === 'mix-blend-mode' && value !== 'normal')) ||
    Object.values(node.parts ?? {}).some(backdropDependent);
  if (Object.values(part.parts ?? {}).some(backdropDependent))
    issues.push('outside-stroke-backdrop-dependent-child');
  if (!records.some(r => Object.keys(r ?? {}).some(k => /^border-(top|right|bottom|left)-width$/.test(k))))
    issues.push('outside-stroke-requires-per-side-widths');
  for (const record of records) for (const [key, value] of Object.entries(record ?? {})) {
    if ((/^border.*radius$/.test(key) && !/^0(?:\.0+)?(?:px|em|rem|%)?$/.test(String(value))) ||
        /^border(?:-(?:top|right|bottom|left))?-style$/.test(key) ||
        /^border-(top|right|bottom|left)-color$/.test(key) || /^outline-/.test(key) ||
        (key.startsWith('overflow') && value !== 'visible') ||
        (key === 'position' && value !== 'relative') ||
        ['transform', 'translate', 'rotate', 'scale', 'clip-path', 'mask', 'filter', 'mix-blend-mode'].includes(key))
      issues.push('outside-stroke-competing-channel:' + key);
  }
  return [...new Set(issues)];
}

export const PartSchema: z.ZodType<Part> = z.lazy(() =>
  z.strictObject({
    fillStackSource: z.strictObject({fileKey:z.string().min(1),setKey:z.string().min(1),contractRevision:z.string().min(1)}).optional(),
    fillStack: FillStackSchema.optional(),
    fillStackByCombination: FillStackTableSchema.optional(),
    solidFillComposition: SolidFillCompositionSchema.optional(),
    solidFillCompositionSourceBinding: SolidFillSourceBindingsSchema.optional(),
    solidFillCompositionObservedBinding: z.array(SolidFillObservedBindingSchema).min(1).optional(),
    solidFillCompositionToken: z.string().regex(/^[a-z0-9-]+(?:\.[a-z0-9-]+)*$/i).optional(),
    solidFillCompositionByCombination: SolidFillCompositionTableSchema.optional(),
    description: z.string().optional(),
    mask: MaskSchema.optional(),
    element: z.string().optional(),
    /** v11: named exception to the native-semantics lint (see Part). */
    roleException: z.string().optional(),
    layout: LayoutSchema.optional(),
    /** A2 grid (G2) — see the Part interface + validateGridPart. */
    placement: GridPlacementSchema.optional(),
    instanceAffine: InstanceAffineSchema.optional(),
    instanceAffineFill: z.strictObject({width:z.boolean(),height:z.boolean()}).optional(),
    instanceAffineByProp: InstanceAffineByPropSchema.optional(),
    instanceAffineLayout: InstanceAffineLayoutSchema.optional(),
    absolutePlacement: z.strictObject({left: z.number().finite(), top: z.number().finite()}).optional(),
    absolutePlacementByCombination: AbsolutePlacementByCombinationSchema.optional(),
    absoluteGeometry: AbsoluteGeometrySchema.optional(),
    absoluteGeometryByCombination: AbsoluteGeometryByCombinationSchema.optional(),
    /** v7. */
    layoutByProp: LayoutByPropSchema.optional(),
    layoutByCombination: LayoutByCombinationSchema.optional(),
    /** v7. */
    stylesWhen: z.array(StylesWhenSchema).optional(),
    /** v7. */
    overlay: OverlaySchema.optional(),
    /** v9. */
    shape: ShapeSchema.optional(),
    tokens: z.record(z.string(), TokenRefSchema).optional(),
    /** v10. */
    /** v14: single entry OR ordered array of entries (see TokensByPropFieldSchema). */
    tokensByProp: TokensByPropFieldSchema.optional(),
    tokensByCombination: z.array(TokensByCombinationSchema).min(1).optional(),
    /** v14: bounded literal styling values with promotion-time provenance. */
    literals: LiteralsRecordSchema.optional(),
    /** v14: ordered per-enum-value literal overrides. */
    literalsByProp: z.array(LiteralsByPropSchema).min(1).optional(),
    /** Beta spike: sparse literal overrides keyed by a prop combination. */
    literalsByCombination: z.array(LiteralsByCombinationSchema).min(1).optional(),
    /** v15 (S4): declared facts — DECLARED_CHANNELS registry channels. */
    declared: z.record(z.string(), DeclaredValueSchema).optional(),
    /** v15 (S4): per-state declared facts (state → channel → value). */
    declaredStates: z
      .record(z.string(), z.record(z.string(), DeclaredValueSchema))
      .optional(),
    /** v18 (antd exam, W4): capture-side code-only receipts — see the Part
     *  interface. A receipt the canvas emitter repeats; nothing draws it. */
    codeOnly: z
      .array(
        z.strictObject({
          state: z.string().optional(),
          channel: z.string().min(1),
          value: z.string(),
          reason: z.string().min(1),
        }),
      )
      .min(1)
      .optional(),
    /** v16 (task #37): MEASURED sizing evidence — see the Part interface. */
    hugsBelowMaxWidth: z.boolean().optional(),
    /** dump v1.35: the stroke takes NO layout space — see the Part interface.
     *  Only `false` is spelled; absent keeps the space-taking border. */
    strokesIncludedInLayout: z.literal(false).optional(),
    strokeAlign: z.literal('OUTSIDE').optional(),
    rectStrokePatternByCombination:RectStrokePatternTableSchema.optional(),
    /** dump v1.36: the text box sizes itself to its text and is a whole
     *  number of pixels wide — see the Part interface. Only the auto-width
     *  value is spelled; absent keeps the browser's fractional box. */
    textAutoResize: z.literal("WIDTH_AND_HEIGHT").optional(),
    /** v18: MEASURED text-indent evidence — see the Part interface. */
    textOutOfBox: z
      .strictObject({
        prop: z.string().optional(),
        values: z.array(z.string()).min(1).optional(),
      })
      .optional(),
    /** Root: full state vocabulary. v13: non-ref parts, color-kind channels
     *  only — see the Part interface doc + emit-react validateContract. */
    states: z
      .record(z.string(), z.record(z.string(), TokenRefSchema))
      .optional(),
    /** v17 — see StatesByPropSchema. */
    statesByProp: z.array(StatesByPropSchema).min(1).optional(),
    content: z.strictObject({ prop: z.string() }).optional(),
    text: z.string().optional(),
    /** Per-enum-value text overrides merged over `text` (see Part). */
    textByProp: PropByPropSchema.optional(),
    textByCombination: TextByCombinationSchema.optional(),
    textBaseline: TextBaselineSchema.optional(),
    lineBox: LineBoxSchema.optional(),
    textWrap: TextWrapSchema.optional(),
    meter: z
      .strictObject({ valueProp: z.string(), maxProp: z.string() })
      .optional(),
    animation: z.enum(["spin", "pulse"]).optional(),
    slot: SlotSchema.optional(),
    component: ComponentRefSchema.optional(),
    /** Round 2 iteration 9 (root part only — see Part). */
    overridable: z.array(z.string()).optional(),
    instanceRootInputs: z.array(z.enum(INSTANCE_ROOT_CHANNELS)).min(1).optional(),
    /** v12 (P9). */
    repeat: RepeatSchema.optional(),
    /** Icon part (v4, gap G6): renders assets/icons/<asset>.svg inline on the
     *  code side and as a vector in Figma. '{prop}' substitutes an enum prop
     *  (icon-by-status). Icons are always decorative (aria-hidden). */
    icon: z
      .strictObject({ asset: z.string(), size: z.number().optional() })
      .optional(),
    /** v4, gap G2: HTML/ARIA attributes on this part's element — literal
     *  strings or '{prop}' references. Code-side surface; Figma ignores. */
    attrs: z.record(z.string(), z.string()).optional(),
    /** v4, gap G1. */
    visibleWhen: VisibleWhenSchema.optional(),
    presenceByCombination: PresenceByCombinationSchema.optional(),
    availabilityByCombination: PresenceByCombinationSchema.optional(),
    presenceByState: StatePresenceSchema.optional(),
    visibilityOverrideProp: z.string().min(1).optional(),
    visibilityOverrideDefault: z.boolean().optional(),
    textColorOverrideProp: z.string().min(1).optional(),
    textAppearanceOverride:TextAppearanceOverrideSchema.optional(),
    textAppearanceTokenBindings:z.array(z.enum(['color','font-size'])).min(1).max(2).refine(v=>new Set(v).size===v.length,'text-appearance-token-binding-duplicate').optional(),
    textAppearanceByCombination:TextAppearanceTableSchema.optional(),
    imageOverride: z.strictObject({prop:z.string().min(1),choices:z.record(z.string(),z.strictObject({
      image:z.string().max(11184900).regex(/^url\((['"])data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/]+={0,2}\1\)$/),
      size:z.string().regex(/^(?:cover|contain|(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)% (?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)%)$/),
      position:z.string().regex(/^-?(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)% -?(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)%$/),
    }))}).optional(),
    vectorStrokeByCombination:VectorStrokeTableSchema.optional(),
    vectorStrokeOverride:VectorStrokeOverrideSchema.optional(),
    shapeFillOverrideProp: z.string().min(1).optional(),
    optional: z.boolean().optional(),
    /** Nested anatomy. On a component reference, these are caller-owned
     *  React children supplied to the dependency's unique, unconstrained
     *  children slot, evaluated in the parent contract's scope. An explicit
     *  empty object supplies an empty Fragment; omission leaves children unset. Other
     *  emitters must refuse until they support this projection. */
    parts: z.record(z.string(), PartSchema).optional(),
  }).superRefine(validateGridPart).superRefine((part, ctx) => {
    for (const message of outsideStrokeIssues(part))
      ctx.addIssue({code:'custom',path:['strokeAlign'],message});
    if (part.slot?.renderDefaultAnatomy && (!part.parts || !Object.keys(part.parts).length))
      ctx.addIssue({code:'custom',path:['parts'],message:'SLOT_DIRECT_DEFAULT_ANATOMY_EMPTY'});
    if(part.solidFillCompositionObservedBinding){
      if(!part.solidFillComposition || part.solidFillCompositionByCombination || part.solidFillCompositionToken || part.solidFillCompositionSourceBinding ||
        part.solidFillCompositionObservedBinding.some(row=>JSON.stringify(row.observedPaint)!==JSON.stringify(part.solidFillComposition)))
        ctx.addIssue({code:'custom',message:'observed-paint-literal-owner-required'});
    }
    if(part.solidFillCompositionSourceBinding!==undefined || part.solidFillCompositionToken!==undefined){
      if(!part.solidFillComposition || !part.solidFillCompositionToken || !part.solidFillCompositionSourceBinding || part.solidFillCompositionByCombination)
        ctx.addIssue({code:'custom',path:['solidFillCompositionToken'],message:'bound-paint-uniform-owned-proof-required'});
      const rows=part.solidFillCompositionSourceBinding;
      if(Array.isArray(rows) && rows.some(row=>JSON.stringify(row.binding.paint)!==JSON.stringify(part.solidFillComposition)))
        ctx.addIssue({code:'custom',path:['solidFillCompositionSourceBinding'],message:'bound-paint-source-paint-disagreement'});
    }

    if (!(part.absoluteGeometry || part.absoluteGeometryByCombination)) return;
    if (part.absoluteGeometry && part.absoluteGeometryByCombination)
      ctx.addIssue({code:'custom', message:'absolute-geometry-multiple-carriers'});
    if (part.absolutePlacement || part.absolutePlacementByCombination || part.placement || part.overlay)
      ctx.addIssue({code:'custom', message:'absolute-geometry-competing-placement'});
  }),
);

/** v6: the interaction SURFACE, declared — never the implementation.
 *  An event is a code-side callback (`bindings.code.prop`, e.g. `onToggle`)
 *  fired when the `trigger` part is activated. When `toggles` is present the
 *  generator also emits the whole toggle mechanically: an uncontrolled
 *  fallback (useState) so the component is interactive out of the box, the
 *  flip between exactly two values of an enum prop, and the matching ARIA
 *  state attribute on the trigger. Values of the toggled enum OUTSIDE the
 *  pair map to aria-*="mixed" (e.g. Checkbox `indeterminate`).
 *  The canvas cannot run behavior, so the design surface reflects events as
 *  component-description text only — a declared fidelity limit, like
 *  animation. Complex behavior (drag, typeahead, focus trapping) stays a
 *  hand-written layer; contracts refuse to pretend otherwise. */
export const EventSchema = z.strictObject({
  name: z.string().regex(/^[a-z][a-zA-Z0-9]*$/),
  description: z.string().optional(),
  bindings: z.strictObject({
    code: z.strictObject({
      prop: z.string().regex(/^on[A-Z][a-zA-Z0-9]*$/),
      /** React callback receives the next public value of toggles.prop.
       * Omission preserves the existing zero-argument callback API. */
      argument: z.literal("next-value").optional(),
    }),
  }),
  /** Anatomy part (by name) whose activation fires the event; 'root' allowed. */
  trigger: z.string(),
  toggles: z
    .object({
      prop: z.string(),
      /** [offValue, onValue] — activation flips to the other member; any
       *  non-member value flips to onValue (indeterminate → checked). */
      between: z.tuple([z.string(), z.string()]),
      aria: z.enum(["expanded", "checked", "pressed", "selected"]).optional(),
    })
    .optional(),
});

/** Explicit finite single-selection relationship. Anatomy and enum values
 * supply the complete item-to-panel mapping; labels never imply identity.
 * Panels use the same visibleWhen enum for static/native projections. React
 * keeps inactive panels mounted and supplies the tab-pattern interaction. */
export const SelectionSchema = z.strictObject({
  pattern: z.literal('tabs'),
  valueProp: z.string(),
  listPart: z.string(),
  itemPart: z.string(),
  selected: z.strictObject({ prop: z.string(), on: z.string(), off: z.string() }),
  disabledField: z.string().optional(),
  panels: z.array(z.strictObject({ value: z.string().min(1), part: z.string(), focusable: z.boolean() })).min(1),
  orientation: z.enum(['horizontal', 'vertical']),
  direction: z.enum(['ltr', 'rtl']),
  activation: z.enum(['automatic', 'manual']),
  bindings: z.strictObject({ code: z.strictObject({ prop: z.string().regex(/^on[A-Z][a-zA-Z0-9]*$/) }) }),
});

/** Optional artifact provenance. Old contracts remain valid without it.
 * Cross-field/content hash verification lives at promotion/publication
 * boundaries in core/contract-provenance.ts. */
export const ContractProvenanceSchema = z.strictObject({
  version: z.literal(1),
  canonicalRevision: z.string().regex(/^sha256:[0-9a-f]{64}$/),
  source: z.strictObject({
    kind: z.enum(["code", "design"]),
    adapter: z.string().min(1),
    revision: z.string().regex(/^sha256:[0-9a-f]{64}$/),
  }),
  awaitingCodeAdoption: z
    .strictObject({
      designRevision: z.string().regex(/^sha256:[0-9a-f]{64}$/),
      sourceRevision: z.string().regex(/^sha256:[0-9a-f]{64}$/),
    })
    .optional(),
});

// ---------------------------------------------------------------------------
// v17 — CONTRACT-LEVEL BINDINGS. The 2026-08-22 vendor-neutrality audit found
// four Figma-only fields leaking into the document's top level and anatomy
// (`figmaRepresentation`, `figmaStatePreviews`, `anchors.figma`,
// `slot.figmaProperty`) while props already spelled their design side as
// `bindings.figma.*`. One rule now, at every level: a tool-specific fact
// lives under `bindings.<surface>`. The DTCG `$extensions` bag was the
// other candidate and was rejected: the design surface is a first-class
// conformance target of this spec, not a foreign extension, and props had
// already established the short-key namespace — two conventions in one
// document is worse than one. Unknown surface keys are still REFUSED (strict
// objects): a misspelled surface must never be silently accepted as a new
// tool. Adding a surface is a schema change, by design.
// ---------------------------------------------------------------------------

/** The design tool's stable identifiers, written back after first
 *  generation so renames on either side never fork identity. */
export const FigmaAnchorsSchema = z.strictObject({
  fileKey: z.string().nullable(),
  componentSetKey: z.string().nullable(),
  nodeId: z.string().nullable().optional(),
});

/** The code side's stable identifiers. */
export const CodeAnchorsSchema = z.strictObject({
  importPath: z.string(),
  export: z.string(),
});

/** An opt-in, content-addressed reference to an original code runtime.
 * The artifact retains implementation and dependencies; the interface records
 * the full public API, including inherited and non-writable/ref members; the
 * binding record maps the supported contract projection onto that interface.
 * These identities are deliberately separate. This reference neither reduces
 * the original API to Contract.props nor proves behavioral/design equivalence.
 *
 * Resolution and content verification belong to the trusted emitter context.
 * No executable source, module path or replacement interface is accepted here
 * (including when this inert reference is preserved through a canvas). */
export const CodeRuntimeBindingSchema = z.strictObject({
  version: z.literal(1),
  kind: z.literal("custom-element"),
  artifactRevision: z.string().regex(/^sha256:[0-9a-f]{64}$/),
  interfaceRevision: z.string().regex(/^sha256:[0-9a-f]{64}$/),
  bindingRevision: z.string().regex(/^sha256:[0-9a-f]{64}$/),
});

export const ContractBindingsSchema = z.strictObject({
  figma: z.strictObject({
    /** How this contract manifests on the canvas. 'component' (default)
     *  generates a component (set). 'native' means the concept maps to a
     *  native canvas capability (e.g. layout primitives ARE auto-layout) —
     *  no component is generated and parity does not expect one; the code
     *  surface is still fully generated and checked. (v16: figmaRepresentation) */
    representation: z.enum(["component", "native"]).optional(),
    /** OPT-IN canvas-only interaction previews — the rules are documented on
     *  the contract's `states` field above. (v16: figmaStatePreviews) */
    statePreviews: z.boolean().optional(),
    statePreviewRows: z.array(z.strictObject({state:z.enum(['hover','active','focus-visible','disabled']),props:z.record(z.string(),z.union([z.string(),z.boolean(),z.null()]))})).min(1).max(4096).optional(),
    /** DECLARED UNDRAWN COMBINATIONS (additive, optional). A designer's
     *  component set is often not the full Cartesian product of its variant
     *  axes (a checkbox icon with no `disabled` + `error` cell). Each entry is
     *  ONE complete tuple over the contract's variant axes — every enum prop
     *  and every VARIANT-bound boolean prop, keyed by PROP NAME:
     *
     *      { "selection": "checked", "size": "small", "state": "disabled", "error": true }
     *
     *  An enum axis takes a canonical enum value, a VARIANT-bound boolean a
     *  JSON boolean, and an axis carrying `bindings.figma.unsetValue` may take
     *  `null` for its canvas-only omission option. Complete tuples, never
     *  patterns: a pattern (`{state: disabled, error: true}`) has many
     *  spellings for one set of cells, a tuple list has exactly one — so the
     *  list is canonical (tuples in the product's enumeration order) and
     *  duplicate-free. The order of KEYS inside a tuple is not part of
     *  validity: a JSON object is unordered and key-sorting tools must not
     *  turn a sound contract into a refused one.
     *
     *  Semantics: those combinations are NOT DRAWN ON THE CANVAS — the Figma
     *  writer emits no variant for them and the exact variant projection
     *  expects the product MINUS this list, exactly (a drawn cell the list
     *  calls absent is an extra row; an undrawn cell it does not name is a
     *  missing row). It is a canvas fact only: the code surfaces render any
     *  prop combination by composition and do not read this field
     *  (`undrawn-combination-rendered-by-composition`, docs/23 §D.40).
     *
     *  validateContract refuses, by name: a tuple that is not a member of the
     *  product, a duplicate, a non-canonical order, the default tuple, a list
     *  that leaves an axis value (or the whole product) undrawn, a list that
     *  leaves MORE cells undrawn than drawn (the product is then not a
     *  description of the set), a product above ABSENT_VARIANTS_MAX_PRODUCT,
     *  and the field together with `statePreviews` or a `native`
     *  representation. */
    absentVariants: z
      .array(z.record(z.string(), z.union([z.string(), z.boolean(), z.null()])))
      .min(1)
      .optional(),
    /** Positive domain of complete, canonical prop tuples. Unlike absences,
     * these are the ONLY permitted combinations on both canvas and code.
     * Consumers must reject all other combinations, never compose them. */
    drawnVariants: z
      .array(z.record(z.string(), z.union([z.string(), z.boolean(), z.null()])))
      .min(1)
      .max(4096)
      .optional(),
    /** (v16: anchors.figma) */
    anchors: FigmaAnchorsSchema,
  }),
  code: z.strictObject({
    /** (v16: anchors.code) */
    anchors: CodeAnchorsSchema,
    /** Optional retained implementation; never silently replaced by generated
     * native anatomy when its verified artifact or bindings are unavailable. */
    runtime: CodeRuntimeBindingSchema.optional(),
    /** OPT-IN code-side state previews (docs/23 §D.164) — the code twin of
     *  `bindings.figma.statePreviews`. The generated component accepts a
     *  `statePreview` input that renders one declared pseudo-class state
     *  (hover / active / focus-visible) without the pointer or keyboard, so
     *  a composing parent can show the state its designer drew. The live
     *  pseudo-classes are unchanged; every state rule matches either one at
     *  the same specificity. Requires a single-root contract that declares a
     *  previewable state (refused by name otherwise). */
    statePreviews: z.literal(true).optional(),
  }),
});

export const ContractSchema = z.strictObject({
  $schema: z.string().optional(),
  /** Stable canonical id, never renamed. e.g. "ds.button". The namespace
   *  before the dot is the owning system's — brownfield extractions use
   *  their own (e.g. "acme.chip"); full package-qualified namespacing is a
   *  Phase 3 spec item. */
  id: z.string().regex(/^[a-z][a-z0-9-]*\.[a-z][a-z0-9-]*$/),
  /** Display / export name. e.g. "Button" */
  name: z.string(),
  version: z
    .string()
    .regex(/^\d+\.\d+\.\d+$/, "version must be semver (MAJOR.MINOR.PATCH)"),
  status: z.enum(["draft", "stable", "deprecated"]).default("draft"),
  description: z.string(),
  /** v19 (REQUIRED FACTS) — the docs/23 §C.1.1 component class this contract
   *  belongs to, DECLARED. It is what the required-facts referee reads: per
   *  archetype, the load-bearing facts a set must carry before `figma bundle`
   *  or the plugin engine will mint it (`@ds-contracts/core` required-facts.ts
   *  — a card with no part carrying `direction: "column"` minted as a pill, a
   *  dialog with no column axis minted as ONE ROW; both refuse now, by name).
   *
   *  Optional, and three-way by design:
   *    · declared here  — wins, always. `"none"` is the honest opt-out for a
   *      contract that is not a component archetype (divider, heading, code).
   *    · absent, name recognised — the seeding name-map (archetypeOf) applies,
   *      and `ds-contracts migrate` writes the field so the guess becomes a
   *      reviewed declaration exactly once.
   *    · absent, name unrecognised — NOTHING is enforced and the tool warns
   *      "declare archetype". It never guesses: a wrong archetype would refuse
   *      facts the component does not owe, or mint one that lies.
   *
   *  Carried, never derived at read time; no emitter reads it to draw. */
  archetype: z.enum(DECLARABLE_ARCHETYPES).optional(),
  /** Figma-parity documentation pointers (schema 18, additive/optional):
   *  the component's own documentation links, carried BOTH ways — the
   *  Figma emitter writes them as the set's documentationLinks, and the
   *  design→contract proposal reads them back (dump v1.32). Code emitters
   *  surface them as JSDoc `@see` lines and Storybook docs links, so the
   *  designer's pointer survives into every generated surface. */
  documentationLinks: z
    .array(z.strictObject({ uri: z.string().min(1) }))
    .optional(),
  semantics: z.strictObject({
    element: z.enum([
      "button",
      "span",
      "div",
      "a",
      "input",
      "article",
      "section",
      "header",
      "footer",
      "label",
      "nav",
      "hr",
      "ul",
      "li",
      "p",
      "textarea",
      "select",
      "fieldset",
      "blockquote",
      "code",
      "kbd",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
    ]),
    role: z.string().optional(),
    /** Explicit native activation policy; visual state names never imply behavior. */
    button: z.strictObject({
      prop: z.string().min(1),
      states: z.record(z.string(), z.strictObject({ disabled: z.boolean(), busy: z.boolean() })),
    }).optional(),
    /** v11: DECLARED exception to the native-semantics lint for ROOT-level
     *  role claims (semantics.role, semantics.roleByProp, anatomy.root
     *  attrs.role) — a one-sentence reason why the role rides a non-native
     *  element (e.g. ProgressBar: <progress> cannot host the styled
     *  track/fill anatomy). Renders on the spec sheet; reviewable, never
     *  silent. */
    roleException: z.string().optional(),
    /** v4, gap G7: ARIA role driven by an enum prop (e.g. Banner: error →
     *  alert, info → status). Code emits a lookup; overrides `role`. */
    roleByProp: z
      .object({ prop: z.string(), map: z.record(z.string(), z.string()) })
      .optional(),
    /** v7: HTML element driven by an enum prop (Heading: level "2" → h2).
     *  Mirrors roleByProp — code emits an ELEMENT_MAP lookup and renders a
     *  dynamic tag; `element` is the fallback. The canvas is unaffected
     *  (text nodes carry no element semantics). The map must cover every
     *  enum value and every mapped element must be in the code generator's
     *  element vocabulary — validated at generation time. */
    elementByProp: z
      .object({ prop: z.string(), map: z.record(z.string(), z.string()) })
      .optional(),
  }),
  props: z.array(PropSchema),
  events: z.array(EventSchema).optional(),
  selection: SelectionSchema.optional(),
  states: z.array(z.enum(CONTRACT_STATES)).default([]),
  /** v16 spellings — REFUSED BY NAME since schema 17 (see LEGACY_V16 and
   *  `bindings` below). Declared as tombstones rather than left to the
   *  strict-object "unrecognized key" issue so the refusal names the new
   *  spelling and the codemod that writes it. */
  figmaRepresentation: z.never({ error: LEGACY_V16.figmaRepresentation }).optional(),
  figmaStatePreviews: z.never({ error: LEGACY_V16.figmaStatePreviews }).optional(),
  anchors: z.never({ error: LEGACY_V16.anchors }).optional(),
  /** v12 (§3 theme-mode promotion): RECEIPT-GRADE metadata naming the token
   *  modes a drawn theme/mode variant axis carried (e.g. ['light','dark']).
   *  The axis is NEVER a prop — theming lives in the token collection's
   *  modes, not the component API — so this field changes no emitter output;
   *  it names the fact for reviewers and round-trip tooling. */
  modes: z.array(z.string()).optional(),
  /** OPT-IN canvas-only interaction previews — the mirror image of code-only
   *  events. When true, the FIGMA generator emits an additional "State"
   *  variant axis (State=Default, State=Hover, …) where each non-default
   *  state applies the contract's root state token overrides on top of the
   *  variant's base bindings. The code surface is COMPLETELY unaffected (CSS
   *  pseudo-classes already render these states live). Bounded explosion:
   *  state previews multiply only the PRIMARY enum axis — the one whose
   *  tokens the state overrides substitute — never the full cartesian; all
   *  other axes sit at their defaults in preview variants. Requires declared
   *  `states`, each with root token overrides (refused by name otherwise).
   *
   *  v17: spelled `bindings.figma.statePreviews` — see ContractBindingsSchema. */
  anatomy: z.record(z.string(), PartSchema),
  a11y: z
    .object({
      focusVisible: z.boolean().optional(),
      minHitArea: z.number().optional(),
      contrast: z.enum(["AA", "AAA"]).optional(),
    })
    .optional(),
  /** v17: the contract-level per-surface bindings — the same
   *  `bindings.<surface>` namespace props and slots already use, hoisted to
   *  the document. Everything a single tool owns (its identity anchors, its
   *  representation, its canvas-only previews) lives under its own key; the
   *  vendor-neutral core of the contract carries no tool name at any level. */
  bindings: ContractBindingsSchema,
  /** v1 provenance is optional for backward compatibility. */
  provenance: ContractProvenanceSchema.optional(),
}).superRefine((c, ctx) => {
  if (c.semantics.button) {
    const b = c.semantics.button, p = c.props.find(p => p.name === b.prop);
    const values = p && typeof p.type === 'object' && 'enum' in p.type ? p.type.enum : [];
    const fail = (message: string) => ctx.addIssue({ code: 'custom', path: ['semantics', 'button'], message: 'button-behavior-' + message });
    if (c.props.filter(p => p.name === b.prop).length !== 1 || p && omittedCodeBindingConflicts(c, [p.bindings.code.prop]).length) fail('axis-ambiguous');
    if (!values.length || typeof p?.default !== 'string' || !values.includes(p.default) || p.bindings.code.initial || p.bindings.code.values ||
        !isSupportedOmittedCodeBinding(p.bindings.code.prop) || p.bindings.figma.kind !== 'VARIANT') fail('axis-invalid');
    if (new Set(values).size !== values.length || values.length !== Object.keys(b.states).length || values.some(v => !Object.hasOwn(b.states, v))) fail('states-incomplete');
    if (Object.values(b.states).some(s => s.busy && !s.disabled)) fail('busy-must-disable');
    if (c.semantics.element !== 'button' || c.semantics.role || c.semantics.roleByProp || c.semantics.elementByProp ||
        c.bindings.code.runtime || c.selection || c.events?.length || Object.keys(c.anatomy).join() !== 'root' || c.anatomy.root?.element || c.anatomy.root?.repeat ||
        Object.keys(c.anatomy.root?.attrs ?? {}).length ||
        [...c.props.map(p => p.bindings.code.prop), ...slotsOf(c as Contract).map(p => p.slot.name)]
          .some(name => ['type', 'disabled', 'onClick', 'role', 'aria-disabled', 'aria-busy'].includes(name))) fail('ownership-conflict');
  }
  if(c.bindings.figma.statePreviewRows){
    const fail=(message:string)=>ctx.addIssue({code:'custom',path:['bindings','figma','statePreviewRows'],message:'state-preview-domain-'+message});
    const rows=c.bindings.figma.statePreviewRows,axes=absentVariantAxes(c as Contract),seen=new Set<string>();
    if(!c.bindings.figma.statePreviews || c.bindings.figma.drawnVariants || c.bindings.figma.absentVariants || c.bindings.figma.representation==='native')fail('incompatible-bindings');
    for(const row of rows){
      if(!c.states.includes(row.state))fail('undeclared-state');
      if(Object.keys(row.props).length!==axes.length || axes.some(a=>!Object.hasOwn(row.props,a.prop.name) || !a.options.some(v=>JSON.stringify(v)===JSON.stringify(row.props[a.prop.name]))))fail('invalid-tuple');
      const key=JSON.stringify([row.state,...axes.map(a=>row.props[a.prop.name])]);if(seen.has(key))fail('duplicate');seen.add(key);
    }
    if(c.states.some(state=>!rows.some(row=>row.state===state)))fail('missing-state');
  }
  for (const issue of drawnVariantIssues(c)) {
    ctx.addIssue({ code: 'custom', path: ['bindings', 'figma', 'drawnVariants'], message: issue });
  }
  for (const [index, event] of (c.events ?? []).entries()) {
    if (event.bindings.code.argument !== 'next-value') continue;
    const prop = c.props.find(p => p.name === event.toggles?.prop);
    const values = prop && typeof prop.type === 'object' && 'enum' in prop.type ? prop.type.enum : undefined;
    if (!event.toggles || !values ||
        event.toggles.between[0] === event.toggles.between[1] ||
        event.toggles.between.some(value => !values.map(String).includes(value))) {
      ctx.addIssue({ code: 'custom', path: ['events', index, 'bindings', 'code', 'argument'],
        message: 'next-value requires a toggle between two distinct values of an existing enum prop' });
    }
  }
  const initialProps = c.props.filter(p => p.bindings.code.initial);
  for (const prop of initialProps) {
    const initial = prop.bindings.code.initial!;
    const values = typeof prop.type === 'object' && 'enum' in prop.type ? prop.type.enum : undefined;
    const toggles = c.events?.filter(e => e.toggles?.prop === prop.name) ?? [];
    const selects = c.selection?.valueProp === prop.name;
    const hasController = selects ? toggles.length === 0 : toggles.length === 1 && toggles[0]?.toggles?.between[0] !== toggles[0]?.toggles?.between[1] && !toggles[0]?.toggles?.between.some(value => !values?.includes(value));
    if (!values || !hasController || prop.required || !isSupportedOmittedCodeBinding(prop.bindings.code.prop) ||
        (initial.default !== undefined && !values.includes(initial.default)) ||
        (initial.default !== undefined && prop.default !== undefined && initial.default !== prop.default))
      ctx.addIssue({code:'custom',path:['props',c.props.indexOf(prop),'bindings','code','initial'],message:'initial code binding requires one optional enum toggle or selection and a valid, consistent canonical default'});
  }
  for (const alias of omittedCodeBindingConflicts(c, initialProps.map(p => p.bindings.code.initial!.prop)))
    ctx.addIssue({code:'custom',path:['props'],message:`initial code binding "${alias}" collides with another prop, slot, event or generated binding`});
  const omissionAliases = c.props.filter(p => p.bindings.figma.unsetValue !== undefined).map(p => p.bindings.code.prop);
  for (const alias of omittedCodeBindingConflicts(c, omissionAliases)) {
    ctx.addIssue({ code: 'custom', path: ['props'], message: `omitted-plane code binding "${alias}" collides with another prop, slot, event or generated event binding` });
  }
  // Placement tables describe every plane of their named finite axes. A
  // missing row cannot inherit a different rectangle or an explicit false.
  const visitGeometry = (part: Part, path: Array<string | number>, nested: boolean) => {
    if(part.instanceAffineFill){
      const m=part.instanceAffine?.transform,fill=part.instanceAffineFill;
      if(!nested||!m||part.component||part.instanceAffineByProp||part.instanceAffineLayout||part.shape||part.slot||part.repeat||
        (!fill.width&&!fill.height)||m.some(row=>row.slice(0,2).some(v=>Math.abs(v-Math.round(v))>1e-6)))
        ctx.addIssue({code:'custom',path:[...path,'instanceAffineFill'],message:'owned-affine-fill-unqualified'});
    }
    if(part.instanceAffineLayout){
      const table=part.instanceAffineLayout,axes=absentVariantAxes(c);
      const issue=(message:string)=>ctx.addIssue({code:'custom',path:[...path,'instanceAffineLayout'],message});
      const domains=table.props.map(name=>{const p=c.props.find(p=>p.name===name);return p&&typeof p.type==='object'&&'enum' in p.type&&p.bindings.figma.kind==='VARIANT'&&typeof p.default==='string'?p.type.enum:undefined;});
      if(!nested||!part.component||part.instanceAffine||part.instanceAffineByProp||axes.length!==table.props.length||axes.some(a=>!table.props.includes(a.prop.name))||domains.some(d=>!d))issue('instance-affine-layout-domain-unqualified');
      else {
        let expected=drawnGeometryTupleKeys(c,table.props,part.visibleWhen,part.presenceByCombination);
        if(expected===null){
          const count=domains.reduce((n,d)=>n*d!.length,1);
          if(count>4096)issue('instance-affine-layout-domain-too-large');
          else {
            let tuples:string[][]=[[]];for(const domain of domains)tuples=tuples.flatMap(t=>domain!.map(v=>[...t,v]));
            expected=new Set(tuples.filter(values=>{
              const tuple=Object.fromEntries(table.props.map((prop,i)=>[prop,values[i]]));
              if((c.bindings.figma.absentVariants??[]).some(a=>Object.entries(a).every(([k,v])=>String(v)===tuple[k])))return false;
              if(part.presenceByCombination&&!resolvePresence(part,tuple))return false;
              const w=part.visibleWhen;if(w?.equals!==undefined&&Object.hasOwn(tuple,w.prop)&&!(Array.isArray(w.equals)?w.equals:[w.equals]).map(String).includes(tuple[w.prop]))return false;
              return true;
            }).map(values=>JSON.stringify(values)));
          }
        }
        if(expected&&(table.rows.length!==expected.size||table.rows.some(r=>!expected!.has(JSON.stringify(r.values)))))issue('instance-affine-layout-domain-incomplete');
      }
    }
    if(part.instanceAffineByProp){
      const table=part.instanceAffineByProp,axis=c.props.find(p=>p.name===table.prop);
      const values=axis && typeof axis.type==='object' && 'enum' in axis.type && axis.bindings.figma.kind==='VARIANT' ? axis.type.enum : undefined;
      if(part.instanceAffine || !nested || !part.component || !values ||
          axis?.default===undefined || Object.keys(table.map).length!==values.length ||
          values.some(value=>!Object.hasOwn(table.map,value)))
        ctx.addIssue({code:'custom',path,message:'instance-affine-variant-domain-unqualified'});
      const sizes=new Set(Object.values(table.map).map(value=>JSON.stringify(value.localSize)));
      if(sizes.size!==1)ctx.addIssue({code:'custom',path,message:'instance-affine-local-size-must-be-invariant'});
    }
    if(part.component?.sameInkInsideStroke){
      const table=part.component.sameInkInsideStroke,axes=absentVariantAxes(c);
      const domains=table.props.map(name=>axes.find(a=>a.prop.name===name)?.options.map(v=>v===null?null:String(v)));
      const issue=(message:string)=>ctx.addIssue({code:'custom',path:[...path,'component','sameInkInsideStroke'],message});
      if(!nested||part.repeat||!part.component.overrides?.color||part.component.overrides['stroke-width'])issue('inside-stroke-context-unqualified');
      if(domains.some(d=>!d))issue('inside-stroke-axis-unqualified');
      else {const drawn=reachableVariantTupleKeys(c,table.props);
        if(table.rows.some(r=>r.values.some((v,i)=>!domains[i]?.includes(v))) ||
          (drawn!==null?table.rows.length!==drawn.size||table.rows.some(r=>!drawn.has(JSON.stringify(r.values))):table.rows.length!==domains.reduce((n,d)=>n*d!.length,1)))issue('inside-stroke-domain-incomplete');
      }
    }
    for(const [name,table] of Object.entries(part.component?.booleanPropsByCombination??{})){
      const axes=absentVariantAxes(c),domains=table.props.map(name=>axes.find(a=>a.prop.name===name)?.options.map(v=>v===null?null:String(v)));
      const issue=(message:string)=>ctx.addIssue({code:'custom',path:[...path,'component','booleanPropsByCombination',name],message});
      if(!nested || part.repeat || Object.hasOwn(part.component?.props??{},name))issue('component-argument-context-or-conflict');
      if(domains.some(d=>!d))issue('component-argument-axis-requires-finite-variant-property');
      else {
        if(table.rows.some(r=>r.values.some((v,i)=>!domains[i]?.includes(v))))issue('component-argument-axis-value-unqualified');
        const drawnKeys=reachableVariantTupleKeys(c,table.props);
        if(drawnKeys!==null ? table.rows.length!==drawnKeys.size || table.rows.some(row=>!drawnKeys.has(JSON.stringify(row.values))) : table.rows.length!==domains.reduce((n,d)=>n*d!.length,1))issue('component-argument-domain-incomplete');
      }
    }
    for(const [name,table] of Object.entries(part.component?.paintPropsByCombination??{})){
      const axes=absentVariantAxes(c),domains=table.props.map(name=>axes.find(a=>a.prop.name===name)?.options.map(v=>v===null?null:String(v)));
      const issue=(message:string)=>ctx.addIssue({code:'custom',path:[...path,'component','paintPropsByCombination',name],message});
      if(!nested || part.repeat || Object.hasOwn(part.component?.props??{},name)||Object.hasOwn(part.component?.booleanPropsByCombination??{},name))issue('component-argument-context-or-conflict');
      if(domains.some(d=>!d))issue('component-argument-axis-requires-finite-variant-property');
      else {
        if(table.rows.some(r=>r.values.some((v,i)=>!domains[i]?.includes(v))))issue('component-argument-axis-value-unqualified');
        const drawnKeys=reachableVariantTupleKeys(c,table.props);
        if(drawnKeys!==null ? table.rows.length!==drawnKeys.size || table.rows.some(row=>!drawnKeys.has(JSON.stringify(row.values))) : table.rows.length!==domains.reduce((n,d)=>n*d!.length,1))issue('component-argument-domain-incomplete');
      }
    }
    for(const [name,table] of Object.entries(part.component?.enumPropsByCombination??{})){
      const axes=absentVariantAxes(c),domains=table.props.map(name=>axes.find(a=>a.prop.name===name)?.options.map(v=>v===null?null:String(v)));
      const issue=(message:string)=>ctx.addIssue({code:'custom',path:[...path,'component','enumPropsByCombination',name],message});
      if(!nested || part.repeat || Object.hasOwn(part.component?.props??{},name)||Object.hasOwn(part.component?.booleanPropsByCombination??{},name)||Object.hasOwn(part.component?.paintPropsByCombination??{},name))issue('component-argument-context-or-conflict');
      if(domains.some(d=>!d))issue('component-argument-axis-requires-finite-variant-property');
      else {
        if(table.rows.some(r=>r.values.some((v,i)=>!domains[i]?.includes(v))))issue('component-argument-axis-value-unqualified');
        const drawnKeys=reachableVariantTupleKeys(c,table.props);
        if(drawnKeys!==null ? table.rows.length!==drawnKeys.size || table.rows.some(row=>!drawnKeys.has(JSON.stringify(row.values))) : table.rows.length!==domains.reduce((n,d)=>n*d!.length,1))issue('component-argument-domain-incomplete');
      }
    }
    for(const [name,table] of Object.entries(part.component?.textPropsByCombination??{})){
      const axes=absentVariantAxes(c),domains=table.props.map(name=>axes.find(a=>a.prop.name===name)?.options.map(v=>v===null?null:String(v)));
      const issue=(message:string)=>ctx.addIssue({code:'custom',path:[...path,'component','textPropsByCombination',name],message});
      if(!nested || part.repeat || [part.component?.props,part.component?.booleanPropsByCombination,part.component?.paintPropsByCombination,part.component?.enumPropsByCombination].some(values=>Object.hasOwn(values??{},name)))issue('component-argument-context-or-conflict');
      if(domains.some(d=>!d))issue('component-argument-axis-requires-finite-variant-property');
      else {
        if(table.rows.some(r=>r.values.some((v,i)=>!domains[i]?.includes(v))))issue('component-argument-axis-value-unqualified');
        const drawnKeys=reachableVariantTupleKeys(c,table.props);
        if(drawnKeys!==null ? table.rows.length!==drawnKeys.size || table.rows.some(row=>!drawnKeys.has(JSON.stringify(row.values))) : table.rows.length!==domains.reduce((n,d)=>n*d!.length,1))issue('component-argument-domain-incomplete');
      }
    }
    if(part.rectStrokePatternByCombination){
      const t=part.rectStrokePatternByCombination,issue=(message:string)=>ctx.addIssue({code:'custom',path:[...path,'rectStrokePatternByCombination'],message});
      if(nested || Object.keys(c.anatomy).length!==1 || part.strokesIncludedInLayout!==false ||
        part.component||part.slot||part.repeat||part.shape||part.mask||part.icon||part.text!==undefined||part.content||
        part.solidFillComposition||part.solidFillCompositionByCombination||part.absoluteGeometry||part.absolutePlacement||
        c.states.length || !['div','section','article','button'].includes(c.semantics.element) || c.semantics.elementByProp ||
        part.declared?.position && part.declared.position!=='relative')issue('rect-stroke-pattern-requires-owned-root');
      const axes=absentVariantAxes(c),domains=t.props.map(name=>axes.find(a=>a.prop.name===name)?.options);
      const keys=new Set(t.rows.map(r=>JSON.stringify(r.values)));
      let expected=reachableVariantTupleKeys(c,t.props);
      if(!expected && c.bindings.figma.drawnVariants===undefined && !c.bindings.figma.absentVariants?.length && domains.every(d=>d) && domains.reduce((n,d)=>n*d!.length,1)<=4096) {
        let tuples:string[][]=[[]];for(const d of domains)tuples=tuples.flatMap(t=>d!.map(v=>[...t,String(v)]));expected=new Set(tuples.map(t=>JSON.stringify(t)));
      }
      if(axes.length!==t.props.length||new Set(t.props).size!==t.props.length||domains.some(d=>!d||d.some(v=>typeof v!=='string'))||
        t.rows.some(r=>r.values.length!==t.props.length||r.values.some((v,i)=>!domains[i]?.includes(v)))||keys.size!==t.rows.length||
        !expected||keys.size!==expected.size||[...keys].some(k=>!expected.has(k))||!t.rows.some(r=>r.dashes.length))issue('rect-stroke-pattern-domain-incomplete');
      const maps=[part.tokens,part.literals,part.declared,...Object.values(part.states??{}),...Object.values(part.declaredStates??{}),
        ...tokensByPropEntries(part).flatMap(t=>Object.values(t.map)),...(part.literalsByProp??[]).flatMap(t=>Object.values(t.map)),
        ...(part.tokensByCombination??[]).flatMap(t=>t.rows.map(r=>r.tokens)),...(part.literalsByCombination??[]).flatMap(t=>t.rows.map(r=>r.literals)),...(part.stylesWhen??[]).map(r=>r.styles)];
      if(maps.some(m=>Object.keys(m??{}).some(k=>/^border-(top|right|bottom|left)-/.test(k)||/^border.*style$/.test(k)||/^outline-/.test(k)||['transform','translate','rotate','scale'].includes(k)||/^border-(top|bottom)-(left|right)-radius$/.test(k))))issue('rect-stroke-pattern-competing-channel');
    }
    if(part.vectorStrokeByCombination){
      const table=part.vectorStrokeByCombination,issue=(message:string)=>ctx.addIssue({code:'custom',path:[...path,'vectorStrokeByCombination'],message});
      if(!nested||part.component||part.slot||part.repeat||part.parts||part.shape||part.mask||part.icon||part.text!==undefined||part.content||part.shapeFillOverrideProp||part.presenceByState||!part.availabilityByCombination||c.bindings.figma.drawnVariants===undefined||drawnVariantIssues(c as Contract).length)issue('vector-stroke-requires-owned-closed-source-leaf');
      const axes=absentVariantAxes(c),domains=table.props.map(name=>axes.find(a=>a.prop.name===name)?.options.map(v=>v===null?null:String(v)));
      if(domains.some(d=>!d||d.includes(null))||table.rows.some(r=>r.values.some((v,i)=>v===null||!domains[i]?.includes(v))))issue('vector-stroke-axis-value-unqualified');
      const all=drawnGeometryTupleKeys(c as Contract,table.props),available=all&&new Set([...all].filter(key=>resolveAvailability(part,Object.fromEntries(table.props.map((name,i)=>[name,JSON.parse(key)[i]])))));
      if(!available||table.rows.length!==available.size||table.rows.some(r=>!available.has(JSON.stringify(r.values))))issue('vector-stroke-source-domain-incomplete');
      if(part.vectorStrokeOverride){
        const control=part.vectorStrokeOverride,p=c.props.find(p=>p.name===control.prop),values=p&&typeof p.type==='object'&&'enum'in p.type?p.type.enum:[];
        if(!p||p.default!==undefined||p.required||p.bindings.figma.kind!=='NONE'||values.length!==Object.keys(control.choices).length||!values.length||values.some(v=>!Object.hasOwn(control.choices,v))||walkAnatomy(c as Contract).filter(w=>w.part.vectorStrokeOverride?.prop===control.prop).length!==1)issue('vector-stroke-requires-unique-optional-finite-input');
      }
      const paints=[part.tokens,part.literals,part.declared,...Object.values(part.states??{}),...Object.values(part.declaredStates??{}),...tokensByPropEntries(part).flatMap(t=>Object.values(t.map)),...(part.literalsByProp??[]).flatMap(t=>Object.values(t.map)),...(part.tokensByCombination??[]).flatMap(t=>t.rows.map(r=>r.tokens)),...(part.literalsByCombination??[]).flatMap(t=>t.rows.map(r=>r.literals)),...(part.stylesWhen??[]).map(r=>r.styles)];
      if(paints.some(p=>Object.keys(p??{}).some(k=>/^(?:border|outline|background|mask|stroke|fill|box-shadow)/.test(k))))issue('vector-stroke-competing-paint');
    }else if(part.vectorStrokeOverride)ctx.addIssue({code:'custom',path,message:'vector-stroke-input-without-geometry'});
    if(part.fillStack || part.fillStackByCombination){
      const bad=(message:string)=>ctx.addIssue({code:'custom',path:[...path,'fillStack'],message});
      if(!!part.component!==!!part.fillStackSource)bad('fill-stack-reference-proof-required');
      if(part.fillStack && part.fillStackByCombination || part.solidFillComposition || part.solidFillCompositionByCombination || part.solidFillCompositionToken || part.solidFillCompositionSourceBinding || part.imageOverride)bad('fill-stack-competing-paint-owner');
      if(part.component?.rootOverrides?.['background-color'])bad('fill-stack-competing-root-paint-input');
      if(part.text!==undefined||part.content||part.icon||part.mask||part.slot||part.repeat||part.meter||part.shape)bad('fill-stack-structural-owner-required');
      const records=fillStackStyleRecords(part);
      if(records.some(r=>Object.keys(r??{}).some(k=>k.startsWith('background')||['filter','mix-blend-mode','isolation'].includes(k))))bad('fill-stack-competing-paint');
      if(Object.values(part.parts??{}).some(fillStackBackdropDependent))bad('fill-stack-backdrop-dependent-child');
      if(!nested && (c.a11y?.minHitArea??0)>0)bad('fill-stack-min-hit-area-unqualified');
      const table=part.fillStackByCombination;
      if(table){
       const axes=table.props.map(name=>c.props.find(p=>p.name===name));
       const domains=axes.map(p=>p?.type==='boolean'?['true','false']:p&&typeof p.type==='object'&&'enum'in p.type?p.type.enum:[]);
       if(domains.some(d=>!d.length))bad('fill-stack-axis-unqualified');
       let reachable:Set<string>|null=null;
       if(c.bindings.figma.drawnVariants!==undefined){
        // The positive domain is already bounded and validated. Never expand
        // a potentially enormous Cartesian product merely to filter it back.
        reachable=drawnGeometryTupleKeys(c as Contract,table.props);
        if(!reachable||reachable.size>4096)bad('fill-stack-drawn-domain-unqualified');
       }else{
        const count=domains.reduce((n,domain)=>!domain.length||n>4096/domain.length?Infinity:n*domain.length,1);
        if(count>4096)bad('fill-stack-domain-too-large');
        else{
         const tuples:string[][]=[[]];for(const domain of domains){const prior=tuples.splice(0);for(const v of prior)for(const item of domain)tuples.push([...v,item]);}
         reachable=new Set(tuples.filter(tuple=>!c.bindings.figma.absentVariants?.some(absent=>table.props.every((p,i)=>String((absent as Record<string,unknown>)[p])===tuple[i]))).map(tuple=>JSON.stringify(tuple)));
        }
       }
       if(reachable&&(reachable.size!==table.rows.length||table.rows.some(row=>!reachable!.has(JSON.stringify(row.values)))))bad('fill-stack-complete-reachable-domain-required');
      }
    }
    const presenceIssuesBefore=ctx.issues.length;
    if (part.shapeFillOverrideProp) {
      const prop=c.props.find(p=>p.name===part.shapeFillOverrideProp);
      const colors=prop&&typeof prop.type==='object'&&'enum' in prop.type?prop.type.enum:[];
      const validColor=(v:string)=>{try{instanceRootColor(v);return true;}catch{return false;}};
      if(!nested||!prop||prop.default!==undefined||prop.required||prop.bindings.figma.kind!=='NONE'||!colors.length||!colors.every(validColor))
        ctx.addIssue({code:'custom',path,message:'shape-fill-override-requires-optional-finite-color-input'});
      const paints=[part.tokens,part.literals,part.declared,...Object.values(part.states??{}),...Object.values(part.declaredStates??{}),...tokensByPropEntries(part).flatMap(t=>Object.values(t.map)),...(part.literalsByProp??[]).flatMap(t=>Object.values(t.map)),...(part.tokensByCombination??[]).flatMap(t=>t.rows.map(r=>r.tokens)),...(part.literalsByCombination??[]).flatMap(t=>t.rows.map(r=>r.literals)),...(part.stylesWhen??[]).map(r=>r.styles)];
      if(paints.some(p=>Object.keys(p??{}).some(k=>['background-image','background','mask','mask-image'].includes(k))))ctx.addIssue({code:'custom',path,message:'shape-fill-override-competing-paint'});
      if(part.text!==undefined||part.content||part.component||part.slot||part.repeat||part.mask||part.icon||part.solidFillComposition||part.solidFillCompositionByCombination||part.shape&&part.shape.kind!=='ellipse')
        ctx.addIssue({code:'custom',path,message:'shape-fill-override-requires-owned-normal-shape'});
      if(walkAnatomy(c as Contract).filter(w=>w.part.shapeFillOverrideProp===part.shapeFillOverrideProp).length!==1)
        ctx.addIssue({code:'custom',path,message:'shape-fill-override-target-must-be-unique'});
    }
    for(const message of textByCombinationIssues(c as Contract,part as Part,nested))ctx.addIssue({code:'custom',path:[...path,'textByCombination'],message});
    if(part.textAppearanceByCombination){
      const table=part.textAppearanceByCombination;
      const issue=(message:string)=>ctx.addIssue({code:'custom',path:[...path,'textAppearanceByCombination'],message});
      const textInput=part.content&&c.props.find(p=>p.bindings.code.prop===part.content!.prop);
      const bound=part.text===undefined&&textInput?.type==='text'&&textInput.bindings.figma.kind==='TEXT'&&typeof textInput.default==='string';
      if(!nested||(part.text===undefined&&!bound)||part.component||part.slot||part.repeat||part.parts||part.mask||part.icon||part.shape||part.textColorOverrideProp)
        issue('text-appearance-requires-owned-text');
      const axes=absentVariantAxes(c as Contract);
      const selected=axes.filter(axis=>table.props.includes(axis.prop.name));
      if(selected.length!==table.props.length||selected.some((axis,i)=>axis.prop.name!==table.props[i]))issue('text-appearance-axis-domain-unqualified');
      for(const row of table.rows){
        if(row.values.some((value,i)=>!selected[i]?.options.some(option=>(option===null?null:String(option))===value)))issue('text-appearance-value-unqualified');
      }
      const expected=reachablePresenceTupleKeys(c as Contract,table.props,part);
      if(!expected||expected.size!==table.rows.length||table.rows.some(row=>!expected.has(JSON.stringify(row.values))))issue('text-appearance-source-domain-incomplete');
      for(const row of table.rows){
        const subst=Object.fromEntries(table.props.map((name,i)=>[name,row.values[i]]));
        let characters:unknown;
        try{characters=part.content?textInput?.default:part.textByCombination?resolveTextByCombination(part.textByCombination,subst):part.textByProp?part.textByProp.map[String(subst[part.textByProp.prop])]??part.text:part.text;}catch{issue('text-appearance-source-characters-unqualified');continue;}
        if(typeof characters!=='string'||characters!==row.appearance.characters)issue('text-appearance-source-characters-unqualified');
      }
    }
    for(const message of textAppearanceTokenBindingIssues(part as Part))ctx.addIssue({code:'custom',path:[...path,'textAppearanceTokenBindings'],message});
    if(part.textAppearanceOverride){
      const control=part.textAppearanceOverride;
      const p=c.props.find(p=>p.name===control.prop),values=p&&typeof p.type==='object'&&'enum'in p.type?p.type.enum:[];
      if(!nested||!p||p.default!==undefined||p.required||p.bindings.figma.kind!=='NONE'||!values.length||values.length!==Object.keys(control.choices).length||values.some(v=>!Object.hasOwn(control.choices,v)))
        ctx.addIssue({code:'custom',path,message:'text-appearance-requires-optional-finite-input'});
      const textInput=part.content&&c.props.find(p=>p.bindings.code.prop===part.content!.prop);
      const bound=part.text===undefined&&textInput?.type==='text'&&textInput.bindings.figma.kind==='TEXT'&&typeof textInput.default==='string';
      if((part.text===undefined&&!bound)||part.component||part.slot||part.repeat||part.parts||part.mask||part.textColorOverrideProp)
        ctx.addIssue({code:'custom',path,message:'text-appearance-requires-owned-text'});
      if(walkAnatomy(c as Contract).filter(w=>w.part.textAppearanceOverride?.prop===control.prop).length!==1)
        ctx.addIssue({code:'custom',path,message:'text-appearance-target-must-be-unique'});
    }
    if(part.imageOverride){
      const p=c.props.find(p=>p.name===part.imageOverride!.prop),values=p&&typeof p.type==='object'&&'enum'in p.type?p.type.enum:[];
      if(!nested||!p||p.default!==undefined||p.required||p.bindings.figma.kind!=='NONE'||!values.length||values.length!==Object.keys(part.imageOverride.choices).length||values.some(v=>!Object.hasOwn(part.imageOverride!.choices,v)))
        ctx.addIssue({code:'custom',path,message:'image-override-requires-optional-finite-input'});
      if(part.component||part.slot||part.repeat||part.mask||part.text!==undefined||part.content||part.shape)
        ctx.addIssue({code:'custom',path,message:'image-override-requires-owned-frame'});
      if(walkAnatomy(c as Contract).filter(w=>w.part.imageOverride?.prop===part.imageOverride!.prop).length!==1)
        ctx.addIssue({code:'custom',path,message:'image-override-target-must-be-unique'});
    }
    if (part.textColorOverrideProp) {
      const prop=c.props.find(p=>p.name===part.textColorOverrideProp);
      const colors=prop&&typeof prop.type==='object'&&'enum' in prop.type?prop.type.enum:[];
      if(!nested||!prop||prop.default!==undefined||prop.required||prop.bindings.figma.kind!=='NONE'||!colors.length||colors.some(v=>!/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(v)))
        ctx.addIssue({code:'custom',path,message:'text-color-override-requires-optional-finite-hex-input'});
      // Character bindings keep ownership on this same native text node.
      // Require a real TEXT input and an authored default, not arbitrary content.
      const textInput=part.content&&c.props.find(p=>p.name===part.content!.prop);
      const boundText=part.text===undefined&&textInput?.type==='text'&&textInput.bindings.figma.kind==='TEXT'&&typeof textInput.default==='string';
      if((part.text===undefined&&!boundText)||part.component||part.slot||part.repeat||part.parts||part.mask)
        ctx.addIssue({code:'custom',path,message:'text-color-override-requires-owned-uniform-text'});
      if(walkAnatomy(c as Contract).filter(w=>w.part.textColorOverrideProp===part.textColorOverrideProp).length!==1)
        ctx.addIssue({code:'custom',path,message:'text-color-override-target-must-be-unique'});
    }
    if(part.visibilityOverrideDefault!==undefined&&(!part.visibilityOverrideProp||part.visibleWhen||part.presenceByCombination))
      ctx.addIssue({code:'custom',path:[...path,'visibilityOverrideDefault'],message:'visibility-override-default-requires-constant-owned-control'});
    if (part.visibilityOverrideProp) {
      const prop = c.props.find(p => p.name === part.visibilityOverrideProp);
      if (!nested || !prop || prop.type !== 'boolean' || prop.bindings.figma.kind !== 'NONE' || prop.default !== undefined || prop.required === true)
        ctx.addIssue({code:'custom',path:[...path,'visibilityOverrideProp'],message:'visibility-override-requires-optional-defaultless-node-control'});
      if (walkAnatomy(c as Contract).filter(w=>w.part.visibilityOverrideProp===part.visibilityOverrideProp).length!==1)
        ctx.addIssue({code:'custom',path:[...path,'visibilityOverrideProp'],message:'visibility-override-target-must-be-unique'});
      if (part.visibleWhen && c.props.find(p=>p.name===part.visibleWhen!.prop)?.bindings.figma.kind!=='VARIANT')
        ctx.addIssue({code:'custom',path:[...path,'visibilityOverrideProp'],message:'visibility-override-live-base-control-unqualified'});
      if (part.declared?.display==='none' || part.stylesWhen?.some(s=>s.styles.display==='none'))
        ctx.addIssue({code:'custom',path:[...path,'visibilityOverrideProp'],message:'visibility-override-display-style-unqualified'});
      if (part.slot || part.repeat)
        ctx.addIssue({code:'custom',path:[...path,'visibilityOverrideProp'],message:'visibility-override-requires-owned-native-node'});
    }
    if(part.availabilityByCombination){
      const table=part.availabilityByCombination,axes=absentVariantAxes(c);
      const issue=(message:string)=>ctx.addIssue({code:'custom',path:[...path,'availabilityByCombination'],message});
      const componentHybrid=part.component && (part.text!==undefined || part.textByProp || part.content || part.icon || part.shape || part.meter || part.mask ||
        part.instanceAffine || part.instanceAffineByProp || part.instanceAffineLayout);
      // A part that owns parts qualifies only as a plain container, never as a hybrid owner.
      const hybridContainer=part.parts && (part.component || part.text!==undefined || part.textByProp || part.content || part.icon || part.shape || part.meter || part.mask);
      if(!nested || !part.visibilityOverrideProp || componentHybrid || hybridContainer || part.slot || part.repeat || part.presenceByState || c.bindings.code.runtime)
        issue('structural-availability-requires-owned-visibility-leaf');
      if(c.bindings.figma.drawnVariants===undefined || drawnVariantIssues(c as Contract).length)
        issue('structural-availability-requires-valid-drawn-domain');
      const domains=table.props.map(name=>axes.find(a=>a.prop.name===name)?.options.map(v=>v===null?null:String(v)));
      if(domains.some(d=>!d || d.includes(null)) || table.rows.some(r=>r.values.some((v,i)=>v===null || !domains[i]?.includes(v))))
        issue('structural-availability-axis-value-unqualified');
      const expected=drawnGeometryTupleKeys(c as Contract,table.props);
      if(expected===null || expected.size!==table.rows.length || table.rows.some(r=>!expected.has(JSON.stringify(r.values))))
        issue('structural-availability-domain-incomplete');
    }
    if(part.presenceByState){
      const issue=(message:string)=>ctx.addIssue({code:'custom',path:[...path,'presenceByState'],message});
      if(!nested||part.visibleWhen||part.presenceByCombination||part.visibilityOverrideProp||part.repeat||part.slot||part.component)
        issue('state-presence-conflicting-context');
      const axes=absentVariantAxes(c),domains=Object.fromEntries(axes.map(a=>[a.prop.name,a.options.map(v=>v===null?null:String(v))]));
      try{validateStatePresence(part.presenceByState,domains);}catch(e){issue(e instanceof Error?e.message:String(e));}
      if(part.presenceByState.states.some(state=>state!=='default'&&!c.states.includes(state)))issue('state-presence-undeclared-state');
    }
    if(part.presenceByCombination){
      const presence=part.presenceByCombination,axes=absentVariantAxes(c);
      if(!nested)ctx.addIssue({code:'custom',path,message:'presence-requires-nested-part'});
      const domains=presence.props.map(name=>axes.find(a=>a.prop.name===name)?.options.map(v=>v===null?null:String(v)));
      if(domains.some(d=>!d))ctx.addIssue({code:'custom',path,message:'presence-axis-requires-finite-variant-property'});
      else {
        if(presence.rows.some(r=>r.values.some((v,i)=>!domains[i]?.includes(v))))
          ctx.addIssue({code:'custom',path,message:'presence-axis-value-unqualified'});
        const drawnKeys=reachableVariantTupleKeys(c,presence.props);
        if(drawnKeys !== null
          ? presence.rows.length!==drawnKeys.size || presence.rows.some(row=>!drawnKeys.has(JSON.stringify(row.values)))
          : presence.rows.length!==domains.reduce((n,d)=>n*d!.length,1))
          ctx.addIssue({code:'custom',path,message:'presence-domain-incomplete'});
      }
    }

    const presenceValid=ctx.issues.length===presenceIssuesBefore && (!part.presenceByCombination || PresenceByCombinationSchema.safeParse(part.presenceByCombination).success);
    if (part.mask && !nested) ctx.addIssue({code:'custom',path:[...path,'mask'],message:'mask-requires-sibling-parent'});
    if ((part.absoluteGeometry || part.absoluteGeometryByCombination) && !nested)
      ctx.addIssue({code:'custom', path, message:'absolute-geometry-requires-parent'});
    const table = part.absoluteGeometryByCombination;
    if (table) {
      const axes = absentVariantAxes(c);
      const domains = table.props.map(name => {
        const axis = axes.find(axis => axis.prop.name === name);
        if (!axis) ctx.addIssue({code:'custom', path:[...path,'absoluteGeometryByCombination','props'], message:`absolute-geometry-axis-unqualified: ${name}`});
        return axis?.options.map(value => value === null ? null : String(value));
      });
      const seen = new Set(table.rows.map(row => JSON.stringify(row.values)));
      for (const [i,row] of table.rows.entries()) row.values.forEach((value,j) => {
        if (domains[j] && !domains[j]!.includes(value))
          ctx.addIssue({code:'custom', path:[...path,'absoluteGeometryByCombination','rows',i,'values',j], message:'absolute-geometry-axis-value-unqualified'});
      });
      // Validate completeness by count after domain/duplicate/arity checks;
      // avoid expanding a potentially large Cartesian product.
      if (presenceValid && domains.every(domain => domain !== undefined)) {
        const drawnKeys = drawnGeometryTupleKeys(c, table.props, part.visibleWhen,part.presenceByCombination);
        if (drawnKeys !== null) {
          if (seen.size !== drawnKeys.size || [...seen].some(key => !drawnKeys.has(key)))
            ctx.addIssue({code:'custom', path:[...path,'absoluteGeometryByCombination','rows'], message:'absolute-geometry-drawn-domain-incomplete'});
        } else {
          const complete=domains.reduce((count,domain)=>count*domain!.length,1);
          const visible=absoluteGeometryVisibleDomains(table.props,domains as Array<Array<string|null>>,part.visibleWhen);
          const visibleComplete=visible.reduce((count,domain)=>count*domain.length,1);
          const onlyVisible=table.rows.every(row=>row.values.every((value,i)=>visible[i].includes(value)));
          // Only full-axis, valid declared source absences remove obligations.
          // Projecting an absence onto fewer axes could erase a still-drawn row.
          const declaredAbsent=axes.every(axis=>table.props.includes(axis.prop.name)) && absentVariantIssues(c).length===0
            ? c.bindings.figma.absentVariants ?? [] : [];
          const absentKeys=new Set(declaredAbsent.map(tuple=>JSON.stringify(table.props.map(prop=>tuple[prop]===null?null:String(tuple[prop])))));
          const absentVisible=new Set(declaredAbsent.filter(tuple=>table.props.every((prop,i)=>visible[i].includes(tuple[prop]===null?null:String(tuple[prop]))))
            .map(tuple=>JSON.stringify(table.props.map(prop=>tuple[prop]===null?null:String(tuple[prop])))));
          const sourceComplete=complete-absentKeys.size,sourceVisibleComplete=visibleComplete-absentVisible.size;
          const onlyDrawn=table.rows.every(row=>!absentKeys.has(JSON.stringify(row.values)));
          const presence=part.presenceByCombination;
          const presenceCovered=presence && presence.props.every(prop=>table.props.includes(prop));
          const presenceOnly=presenceCovered && table.rows.every(row=>resolvePresence(part,
            Object.fromEntries(table.props.map((prop,i)=>[prop,row.values[i]]))));
          const presenceComplete=presenceCovered?presence.rows.filter(row=>row.present &&
            row.values.every((value,i)=>visible[table.props.indexOf(presence.props[i])].includes(value)))
            .reduce((n)=>n+table.props.reduce((count,prop,i)=>count*(presence.props.includes(prop)?1:visible[i].length),1),0)
            // Subtract only absent cells included by the projected presence rows.
            // A full-axis table intentionally has no row for an absent cell.
            -declaredAbsent.filter(tuple=>presence.rows.some(row=>row.present && presence.props.every((prop,i)=>row.values[i]===(tuple[prop]===null?null:String(tuple[prop])))) && table.props.every((prop,i)=>visible[i].includes(tuple[prop]===null?null:String(tuple[prop])))).length:0;
          if(!(presenceOnly && onlyVisible && onlyDrawn && seen.size===presenceComplete) && seen.size!==complete&&!(visibleComplete>0&&onlyVisible&&seen.size===visibleComplete) &&
            !(onlyDrawn && (sourceComplete>0&&seen.size===sourceComplete || sourceVisibleComplete>0&&onlyVisible&&seen.size===sourceVisibleComplete)))
            ctx.addIssue({code:'custom', path:[...path,'absoluteGeometryByCombination','rows'], message:'absolute-geometry-combination-incomplete'});
        }
      }
    }
    for (const [key,child] of Object.entries(part.parts ?? {})) visitGeometry(child,[...path,'parts',key],true);
  };
  for (const [name,part] of Object.entries(c.anatomy)) visitGeometry(part,['anatomy',name],false);
  // G8 — the ROOT half of the definite-axis referee. A top-level anatomy part
  // has no parent cell to define its box, so a grid root always states both
  // axes (the nested half runs from each part's own child sweep).
  for (const [name, part] of Object.entries(c.anatomy ?? {})) {
    checkGridAxesDefinite(part as Part, ["anatomy", name], ctx);
  }
});

export type Contract = z.infer<typeof ContractSchema>;
export type ContractBindings = z.infer<typeof ContractBindingsSchema>;
export type FigmaAnchors = z.infer<typeof FigmaAnchorsSchema>;
export type CodeAnchors = z.infer<typeof CodeAnchorsSchema>;
export type CodeRuntimeBinding = z.infer<typeof CodeRuntimeBindingSchema>;
export type ContractProvenance = z.infer<typeof ContractProvenanceSchema>;
export type Prop = z.infer<typeof PropSchema>;
export type ContractEvent = z.infer<typeof EventSchema>;
export type Slot = z.infer<typeof SlotSchema>;
export type ComponentRef = z.infer<typeof ComponentRefSchema>;
export type Repeat = z.infer<typeof RepeatSchema>;
export type Layout = z.infer<typeof LayoutSchema>;
export type VariantLayout = z.infer<typeof VariantLayoutSchema>;

/** The layout a part has under one concrete variant combo: layoutByProp
 *  override (if the combo's value has one) merged over the base layout.
 *  With an empty subst (code side / no enum context) the base layout wins. */
export interface ResolvedLayout {
  reversePaint?: boolean;
  childOrder?: string[];
  repeatSharesRank?: true;
  display?: "flex" | "inline-flex" | "grid";
  direction?: "row" | "column" | "row-reverse" | "column-reverse";
  align?: "start" | "center" | "end" | "stretch" | "baseline";
  justify?: "start" | "center" | "end" | "space-between";
  grow?: boolean;
  growBasis?: "zero";
  alignSelf?: "auto" | "stretch" | "center";
  gridAsRow?: { gap: number; paddingRight?: number; paddingBottom?: number };
  overlap?: boolean;
  /** v15: flex-wrap: wrap (Figma layoutWrap 'WRAP'). */
  wrap?: boolean;
  /** A2 grid (G1/G4/G5) — present only when display is "grid". layoutByProp
   *  can never override these (validateGridPart refuses layoutByProp on grid
   *  parts — P10 mode-switch destruction), so the base layout's grid facts
   *  always survive resolution unchanged. */
  rows?: GridTrack[];
  columns?: GridTrack[];
  autoRows?: GridTrack;
  gap?: { row: number | string; column: number | string };
  areas?: Record<string, GridArea>;
  flow?: "row";
}

export function resolveLayout(
  part: Part,
  subst: Record<string, string>,
): ResolvedLayout | undefined {
  const base = part.layout as ResolvedLayout | undefined;
  const byProp = part.layoutByProp;
  const override = byProp ? byProp.map[subst[byProp.prop] ?? ""] : undefined;
  const table = part.layoutByCombination;
  const joint = table?.rows.find(row => table.props.every((prop, i) => subst[prop] === row.values[i]))?.layout;
  if (!override && !joint) return base;
  return { ...base, ...override, ...joint };
}

/** Component internals remain child-owned; grow places its single root in
 *  the parent's flex layout. Other instance restyling is not implied. */
export function hasComponentGrow(part: Part): boolean {
  return Boolean(part.component && (part.layout?.grow !== undefined ||
    Object.values(part.layoutByProp?.map ?? {}).some(value => value.grow !== undefined) ||
    part.layoutByCombination?.rows.some(row => row.layout.grow !== undefined)));
}

/** A parent may position an ordinary generated child without owning its paint. */
export function hasComponentHostPlacement(part: Part): boolean {
  return hasComponentGrow(part) || Boolean(part.component && (part.absolutePlacement || part.absolutePlacementByCombination || part.absoluteGeometry || part.absoluteGeometryByCombination));
}

/** Shared concrete-plane resolver. Complete table coverage is a validation
 * requirement; omitted props never silently use an explicit false row. */
export function resolveComponentPlacement(part: Part, subst: Record<string, string>): Part['absolutePlacement'] {
  const table = part.absolutePlacementByCombination;
  if (!table) return part.absolutePlacement;
  const row = table.rows.find(row => table.props.every((prop, i) => row.values[i] === (Object.hasOwn(subst, prop) ? subst[prop] : null)));
  if (!row) throw Error('component-absolute-placement-combination-unavailable');
  return { left: row.left, top: row.top };
}

/** A simple enum presence gate excludes only explicitly invisible planes.
 * Geometry remains complete on every plane where this part can be drawn. */
export function absoluteGeometryVisibleDomains(props:readonly string[],domains:ReadonlyArray<readonly (string|null)[]>,when?:Part['visibleWhen']):Array<Array<string|null>> {
  const index=when?.equals!==undefined?props.indexOf(when.prop):-1;
  const values=when?.equals===undefined?[]:Array.isArray(when.equals)?when.equals:[when.equals];
  return domains.map((domain,i)=>domain.filter(value=>i!==index||value!==null&&values.map(String).includes(value)));
}

/** Positive geometry obligations are projections of reachable declared tuples,
 * not the axes' Cartesian product. Projection is deduplicated; visibility is
 * evaluated on the complete tuple before projecting, including an external axis.
 * Invalid declarations never supply permission to omit observations. */
export function drawnGeometryTupleKeys(contract: Contract, props: readonly string[], when?: Part['visibleWhen'],presenceByCombination?:Part['presenceByCombination']): Set<string> | null {
  const drawn = contract.bindings.figma.drawnVariants;
  if (drawn === undefined || drawnVariantIssues(contract).length) return null;
  const axes = absentVariantAxes(contract);
  if (props.some(name => !axes.some(axis => axis.prop.name === name))) return null;
  const visible = drawn.filter(tuple => {
    if(presenceByCombination && !resolvePresence({presenceByCombination},tuple))return false;
    if (!when || !Object.hasOwn(tuple, when.prop)) return true;
    if (when.equals !== undefined) {
      const values = Array.isArray(when.equals) ? when.equals : [when.equals];
      return values.map(String).includes(String(tuple[when.prop]));
    }
    return typeof tuple[when.prop] !== 'boolean' || tuple[when.prop] === true;
  });
  return new Set(visible.map(tuple => JSON.stringify(props.map(name => tuple[name] === null ? null : String(tuple[name])))));
}

/** Child arguments cover reachable parent tuples. An explicitly absent
 * variant must not require an invented argument row. Project only after
 * excluding complete absent tuples, so unrelated axes remain accounted for. */
export function reachableVariantTupleKeys(contract: Contract, props: readonly string[]): Set<string> | null {
  const drawn = drawnGeometryTupleKeys(contract, props);
  if (drawn !== null || contract.bindings.figma.drawnVariants !== undefined) return drawn;
  const absent = contract.bindings.figma.absentVariants;
  if (!absent?.length || absentVariantIssues(contract).length) return null;
  const axes = absentVariantAxes(contract);
  if (props.some(name => !axes.some(axis => axis.prop.name === name)) ||
      axes.reduce((count, axis) => count * axis.options.length, 1) > 4096) return null;
  let tuples: Array<Record<string, string | boolean | null>> = [{}];
  for (const axis of axes) tuples = tuples.flatMap(tuple =>
    axis.options.map(value => ({ ...tuple, [axis.prop.name]: value })));
  return new Set(tuples.filter(tuple => !absent.some(row =>
    Object.entries(row).every(([name, value]) => tuple[name] === value)))
    .map(tuple => JSON.stringify(props.map(name => tuple[name] === null ? null : String(tuple[name])))));
}

/** Layout obligations cover only states where the owner is present. Enumerate
 * complete native tuples before projection, so an external presence axis cannot
 * authorize omission of a visible layout row. Invalid domains grant no waiver. */
export function reachablePresenceTupleKeys(contract: Contract, props: readonly string[], part: Part): Set<string> | null {
  const drawn=drawnGeometryTupleKeys(contract,props,part.visibleWhen,part.presenceByCombination);
  if(drawn!==null || contract.bindings.figma.drawnVariants!==undefined)return drawn;
  if(absentVariantIssues(contract).length)return null;
  const axes=absentVariantAxes(contract);
  const names=[...props,...(part.presenceByCombination?.props??[]),...(part.visibleWhen?[part.visibleWhen.prop]:[])];
  if(names.some(name=>!axes.some(a=>a.prop.name===name)) || axes.reduce((n,a)=>n*a.options.length,1)>4096)return null;
  let tuples:Array<Record<string,string|boolean|null>>=[{}];
  for(const axis of axes)tuples=tuples.flatMap(t=>axis.options.map(v=>({...t,[axis.prop.name]:v})));
  try {
    return new Set(tuples.filter(t=>{
      if((contract.bindings.figma.absentVariants??[]).some(row=>Object.entries(row).every(([k,v])=>t[k]===v)))return false;
      if(!resolvePresence(part,t))return false;
      const w=part.visibleWhen;
      if(w?.equals!==undefined)return (Array.isArray(w.equals)?w.equals:[w.equals]).map(String).includes(String(t[w.prop]));
      return !w || typeof t[w.prop]!=='boolean' || t[w.prop]===true;
    }).map(t=>JSON.stringify(props.map(name=>t[name]===null?null:String(t[name])))));
  } catch {return null;}
}

/** Missing tuples are not an implicit absence or a fallback to another row. */
export function resolvePresence(part: Pick<Part,'presenceByCombination'>, subst: Record<string,unknown>): boolean {
  const table=part.presenceByCombination;if(!table)return true;
  const row=table.rows.find(row=>table.props.every((prop,i)=>row.values[i]===
    (subst[prop]===undefined || subst[prop]===null?null:String(subst[prop]))));
  if(!row)throw Error('presence-combination-unavailable');
  return row.present;
}

/** Public emitters also receive unparsed objects. Validate this opt-in before
 * any projected row or native retained-target shortcut supplies permission. */
export function validateStructuralAvailability(contract: Contract): void {
  if(!walkAnatomy(contract).some(w=>w.part.availabilityByCombination))return;
  const parsed=ContractSchema.safeParse(contract);
  if(!parsed.success)throw Error('STRUCTURAL_AVAILABILITY_INVALID: '+parsed.error.issues.map(i=>i.message).join('; '));
}

/** Structural absence cannot be bypassed by a caller visibility argument.
 * Tables are required to cover the independently declared positive domain. */
export function resolveAvailability(part: Pick<Part,'availabilityByCombination'>, subst: Record<string,unknown>): boolean {
  const table=part.availabilityByCombination;if(!table)return true;
  const values=table.props.map(prop=>Object.hasOwn(subst,prop) && subst[prop]!==undefined && subst[prop]!==null ? String(subst[prop]) : null);
  const row=table.rows.find(row=>row.values.every((value,i)=>value===values[i]));
  if(!row)throw Error('structural-availability-combination-unavailable');
  return row.present;
}

export function assertAvailableVisibilityTarget(part: Part, subst: Record<string,unknown>, supplied: boolean, value: unknown): boolean {
  const available=resolveAvailability(part,subst);
  if(supplied && !available)throw Error('structural-availability-target-unavailable');
  if(supplied && typeof value!=='boolean')throw Error('visibility-override-value-not-boolean');
  return available;
}

/** Resolve a captured plane without substituting omission or another axis value. */
export function resolveAbsoluteGeometry(part: Part, subst: Record<string, string>): Part['absoluteGeometry'] {
  const table = part.absoluteGeometryByCombination;
  if (!table) return part.absoluteGeometry;
  const row = table.rows.find(row => table.props.every((prop,i) =>
    row.values[i] === (Object.hasOwn(subst,prop) ? subst[prop] : null)));
  if (!row) {
    if(!resolvePresence(part,subst))return undefined;
    const when=part.visibleWhen;
    if(when?.equals!==undefined){
      const expected=Array.isArray(when.equals)?when.equals:[when.equals];
      if(!expected.map(String).includes(subst[when.prop]))return undefined;
    }
    throw Error('absolute-geometry-combination-unavailable');
  }
  return row.geometry;
}

/** The token record a part carries under one concrete variant combo:
 *  tokensByProp override (if the combo's value has one) merged over the base
 *  `tokens` (v10 — the resolveLayout shape). With an empty subst (no enum
 *  context) the base tokens win, plus complete tables' omitted rows. The ONE shared resolver for every surface
 *  that compiles per variant (figma script, inline emitter, canvas preview);
 *  the static CSS emitters render the map as enum-class/descendant rules
 *  instead. */
export function resolveTokens(
  part: Part,
  subst: Record<string, string>,
): Record<string, string> {
  let out = part.tokens ?? {};
  // v14: entries merge IN ORDER — later entries win per channel (the CSS
  // source-order cascade the values were extracted from). An axis with no
  // value in `subst` contributes nothing (a defaultless enum prop left unset
  // applies no override — the same rule the React surface renders live).
  for (const entry of tokensByPropEntries(part)) {
    const override = entry.map[subst[entry.prop] ?? ""];
    if (override) out = { ...out, ...override };
  }
  for (const table of part.tokensByCombination ?? []) {
    const row=table.rows.find(row=>table.props.every((prop,i)=>
      row.values[i] === (Object.hasOwn(subst,prop) ? subst[prop] : null)));
    if(row)out={...out,...row.tokens};
  }
  return out;
}

/** v14: normalize the single-or-array tokensByProp field to an ordered list.
 *  The ONE reader every surface goes through — the single-object spelling
 *  and the array spelling cannot diverge. */
export function tokensByPropEntries(
  part: Part,
): Array<z.infer<typeof TokensByPropSchema>> {
  const tbp = part.tokensByProp;
  if (!tbp) return [];
  return Array.isArray(tbp) ? tbp : [tbp];
}

/** v14: the literal record a part carries under one concrete variant combo —
 *  literalsByProp overrides merged over `literals`, resolveTokens semantics. */
export function resolveLiterals(
  part: Part,
  subst: Record<string, string>,
): Record<string, string> {
  let out = part.literals ?? {};
  for (const entry of part.literalsByProp ?? []) {
    const override = entry.map[subst[entry.prop] ?? ""];
    if (override) out = { ...out, ...override };
  }
  // Beta spike: the combination row whose every prop matches (an omitted
  // prop matches no row), merged last — the code surfaces emit these rules
  // after literalsByProp with a strictly more specific selector.
  for (const table of part.literalsByCombination ?? []) {
    const row = table.rows.find((r) =>
      table.props.every((prop, i) => Object.hasOwn(subst, prop) && subst[prop] === r.values[i]));
    if (row) out = { ...out, ...row.literals };
  }
  return out;
}

/** A native CHECKABLE control part — a real `<input type="checkbox|radio">`
 *  inside a presentational box (the wrapper-label + visually-managed-input
 *  pattern; the imported-button P0 applied to checkable controls: native
 *  elements over ARIA re-creation, always). ONE shared predicate so every
 *  surface agrees on the projection:
 *    · code surfaces (react / html / react-inline) render the input as the
 *      focusable, checkable control (checked/indeterminate are DOM state,
 *      never ARIA attributes) and visually manage it over its parent box;
 *    · the canvas surfaces (figma script, canvas preview) draw NOTHING for
 *      it — the box and glyphs are the visual; semantics don't draw. */
export function isNativeCheckablePart(part: Part): boolean {
  return (
    part.element === "input" &&
    (part.attrs?.type === "checkbox" || part.attrs?.type === "radio")
  );
}

/** HTML VOID elements — no closing tag, no children, EVER. React refuses
 *  children inside one at MOUNT, at runtime ("<input> is a void element tag
 *  and must neither have children nor use dangerouslySetInnerHTML"), so a
 *  contract that mounts anatomy children inside a void element renders
 *  NOTHING and no build step ever says why (Eventz field case, 2026-08:
 *  Atoms/Checkbox and Atoms/Input inferred `semantics.element: "input"` over
 *  drawn children — every one of their 10 default-plane fidelity rows painted
 *  nothing). ONE shared spelling so both ends of the pipe agree:
 *    · validateContract (core/emit-react.ts) refuses the shape BY NAME on
 *      every emit surface (react / html / react-inline / figma-script);
 *    · proposeFromDump (core/propose-figma.ts) demotes a void element
 *      inference to a container root with a REVIEW note, so a proposal can
 *      never carry the shape the emitters refuse.
 *  A void element with NO mounted children stays legal — that is
 *  ds.divider's <hr> exactly. */
export const VOID_ELEMENTS: ReadonlySet<string> = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "source",
  "track",
  "wbr",
]);

// ---------------------------------------------------------------------------
// Shared composition helpers (used by both generators and the differ)
// ---------------------------------------------------------------------------

export interface WalkedPart {
  name: string;
  part: Part;
  path: string[];
}

/** Depth-first walk over a contract's anatomy tree. */
export function walkAnatomy(contract: Contract): WalkedPart[] {
  const out: WalkedPart[] = [];
  const visit = (name: string, part: Part, path: string[]) => {
    out.push({ name, part, path });
    for (const [childName, child] of Object.entries(part.parts ?? {})) {
      visit(childName, child, [...path, childName]);
    }
  };
  for (const [name, part] of Object.entries(contract.anatomy))
    visit(name, part, [name]);
  return out;
}

/** How many placements of `slotName` a complete child selection draws: every part on a placement's path must be shown
 *  (visibleWhen) and present (presenceByCombination). Undefined when the selection cannot decide it (a gating prop is
 *  missing, a presence row is unavailable, or a placement is also gated by availability or conditional display). */
export function slotPlacementsAt(contract: Contract, slotName: string, selection: Record<string, string | boolean>): number | undefined {
  const walked = walkAnatomy(contract);
  let count = 0;
  for (const w of walked.filter(x => x.part.slot?.name === slotName)) {
    let shown = true;
    for (const x of walked.filter(x => x.path.length <= w.path.length && x.path.every((name, i) => w.path[i] === name))) {
      if (x.part.availabilityByCombination || x.part.stylesWhen?.some(row => 'display' in row.styles)) return undefined;
      const when = x.part.visibleWhen;
      if (when) {
        if (!Object.hasOwn(selection, when.prop)) return undefined;
        const allowed = when.equals === undefined ? [true] : Array.isArray(when.equals) ? when.equals : [when.equals];
        if (!allowed.map(String).includes(String(selection[when.prop]))) shown = false;
      }
      if (x.part.presenceByCombination) { try { if (!resolvePresence(x.part, selection)) shown = false; } catch { return undefined; } }
    }
    if (shown) count++;
  }
  return count;
}

export const slotsOf = (contract: Contract) =>
  walkAnatomy(contract)
    .filter((w) => w.part.slot)
    .map((w) => ({ ...w, slot: w.part.slot! }));

export const componentRefsOf = (contract: Contract) =>
  walkAnatomy(contract)
    .filter((w) => w.part.component)
    .map((w) => ({ ...w, ref: w.part.component! }));

export const pascal = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------------------------------------------------------------------------
// State previews (figmaStatePreviews) — shared vocabulary for the Figma
// generator (which emits the axis) and the differ (which expects it when the
// contract opts in, and flags a hand-built one as kit-rot drift when it
// doesn't).
// ---------------------------------------------------------------------------

/** The reserved variant-axis property name for canvas state previews. */
export const STATE_PREVIEW_PROPERTY = "State";
/** The axis value carried by every base (non-preview) variant. */
export const STATE_PREVIEW_DEFAULT = "Default";
/** Canonical state → axis value: "hover" → "Hover", "focus-visible" →
 *  "Focus Visible". Deterministic — the differ recomputes the same labels. */
export const statePreviewLabel = (state: string) =>
  state.split("-").map(pascal).join(" ");

// --- base ↔ preview variant NAME pairing -----------------------------------
// ONE rule, one place. The Figma generator builds preview names with it, the
// canvas-gate compiler re-derives them (and THROWS on drift), and the
// prototype-wiring round pairs a State=Default variant with its State=Hover /
// State=Active twin with it. The State= segment is ALWAYS emitted last and
// its values never contain a comma (statePreviewLabel joins with spaces), so
// the split is unambiguous.

/** Append (or replace) the trailing `State=<label>` segment on a variant
 *  name. An empty axis part yields a name that is only the State segment —
 *  the same rule the emitted runtime's `withStateAxis` applies. */
export function withStateSegment(axisPart: string, label: string): string {
  return axisPart
    ? `${axisPart}, ${STATE_PREVIEW_PROPERTY}=${label}`
    : `${STATE_PREVIEW_PROPERTY}=${label}`;
}

/** Split a variant name into its axis segments and its State= value.
 *  `state` is null when the name carries no State segment (a set that does
 *  not opt into previews). */
export function splitStateSegment(variantName: string): {
  axisPart: string;
  state: string | null;
} {
  const m = /^(.*?)(?:, )?State=([^,]*)$/.exec(variantName);
  if (!m) return { axisPart: variantName, state: null };
  return { axisPart: m[1], state: m[2] };
}

/** The name of the BASE (State=Default) twin of a preview variant — the
 *  reaction's source. Returns null for a name that is not a preview variant
 *  (no State segment, or already State=Default): those are destinations of
 *  nothing and sources of nothing. */
export function baseTwinName(previewVariantName: string): string | null {
  const { axisPart, state } = splitStateSegment(previewVariantName);
  if (state === null || state === STATE_PREVIEW_DEFAULT) return null;
  return withStateSegment(axisPart, STATE_PREVIEW_DEFAULT);
}

/** The prop names an opted-in contract's root state overrides substitute
 *  (e.g. "{color.action.{variant}.background-hover}" → "variant"). The
 *  single member (validation refuses more) names the PRIMARY enum axis that
 *  state previews multiply; empty means the overrides are variant-independent
 *  and previews attach to the first enum axis. */
export function statePreviewSubstProps(contract: Contract): string[] {
  const enumNames = new Set(
    contract.props
      .filter((p) => typeof p.type === "object" && "enum" in p.type)
      .map((p) => p.name),
  );
  const out = new Set<string>();
  // Root overrides AND (v13) part-level overrides — a substituted part-state
  // ref names the preview's primary axis exactly like a root one.
  const stateMaps = walkAnatomy(contract).map((w) => w.part.states ?? {});
  for (const state of contract.states) {
    for (const overrides of stateMaps) {
      for (const ref of Object.values(overrides[state] ?? {})) {
        for (const m of ref.matchAll(/\{([a-z][\w-]*)\}/g)) {
          if (enumNames.has(m[1])) out.add(m[1]);
        }
      }
    }
  }
  return [...out];
}

export const slotFigmaProperty = (slot: Slot) =>
  slot.bindings?.figma?.property ?? pascal(slot.name);
export const slotVisibilityProperty = (slot: Slot) =>
  `Show ${slotFigmaProperty(slot)}`;

/** Every contract id a contract depends on, in the order `sortByDependencies`
 *  visits them: anatomy component refs, then per slot its `accepts` entries
 *  and its `defaultContent` items. ONE walk, so a tool that needs "what must
 *  ship beside this contract" (the clean-consumer check) reads the same edges
 *  generation orders by. */
export function contractDependencyEdges(
  contract: Contract,
): Array<
  | { kind: "component"; id: string }
  | { kind: "accepts"; id: string; slot: Slot }
  | { kind: "defaultContent"; id: string; slot: Slot }
> {
  const out: Array<
    | { kind: "component"; id: string }
    | { kind: "accepts"; id: string; slot: Slot }
    | { kind: "defaultContent"; id: string; slot: Slot }
  > = [];
  for (const { ref } of componentRefsOf(contract))
    out.push({ kind: "component", id: ref.id });
  for (const { slot } of slotsOf(contract)) {
    for (const id of slot.accepts ?? []) out.push({ kind: "accepts", id, slot });
    for (const item of slot.defaultContent ?? [])
      out.push({ kind: "defaultContent", id: item.id, slot });
  }
  return out;
}

/** Topologically sort contracts by composition dependencies; throws on
 *  cycles and unknown references — invalid states are refused, not rendered. */
export function sortByDependencies(contracts: Contract[]): Contract[] {
  const byId = new Map(contracts.map((c) => [c.id, c]));
  const sorted: Contract[] = [];
  const state = new Map<string, "visiting" | "done">();
  /** G10: which ids are on the current chain because of an `accepts` edge —
   *  so a cycle closed by one refuses under its own name. */
  const viaAccepts = new Set<string>();
  const visit = (c: Contract, chain: string[]) => {
    if (state.get(c.id) === "done") return;
    if (state.get(c.id) === "visiting") {
      const path = [...chain, c.id].join(" → ");
      throw new Error(
        viaAccepts.has(c.id)
          ? `${GRID_REFUSALS["slot-accepts-cycle"]} — cycle: ${path}`
          : `Circular contract dependency: ${path}`,
      );
    }
    state.set(c.id, "visiting");
    for (const edge of contractDependencyEdges(c)) {
      const dep = byId.get(edge.id);
      if (edge.kind === "component") {
        if (!dep)
          throw new Error(`${c.id}: references unknown contract "${edge.id}"`);
        visit(dep, [...chain, c.id]);
        continue;
      }
      const slot = edge.slot;
      if (edge.kind === "accepts") {
        if (!dep) {
          throw new Error(
            `${c.id}: slot "${slot.name}" accepts unknown contract "${edge.id}"`,
          );
        }
        // G10 — THE `accepts` ORDERING PROPERTY, stated. `accepts` induces a
        // directed edge referenced → referencing over the emitted set, and the
        // emission runs in topological order of that graph: the canvas slot's
        // preferred values resolve through the accepted component's KEY, so it
        // must exist first. (Found by the 2026-07-06 fresh-file rebuild —
        // masked in the original file, where every component already existed.)
        // Runtime-side, an entry pointing OUTSIDE the emitted subset is a named
        // DEFERRAL (`slot-accepts-deferred`, emit-figma-script slotPreferredValues),
        // never a throw — preferredValues is a picker hint and refuses nothing.
        viaAccepts.add(edge.id);
        visit(dep, [...chain, c.id]);
        continue;
      }
      if (!dep) {
        throw new Error(
          `${c.id}: slot "${slot.name}" defaultContent references unknown contract "${edge.id}"`,
        );
      }
      if (
        slot.accepts &&
        slot.accepts.length > 0 &&
        !slot.accepts.includes(edge.id)
      ) {
        throw new Error(
          `${c.id}: slot "${slot.name}" defaultContent includes "${edge.id}" which is not in accepts`,
        );
      }
      visit(dep, [...chain, c.id]);
    }
    state.set(c.id, "done");
    sorted.push(c);
  };
  for (const c of contracts) visit(c, []);
  return sorted;
}

/** THE PIPELINE DEFAULT FAMILY — what "no font-family on the contract" MEANS.
 *  The Figma writer draws every text node in it unless a family is carried,
 *  and the proposer therefore does not carry it (door
 *  propose.font-family-inter-is-default). One definition: the proposer, the
 *  React emitters and the web-components emitter all read this. */
export const DEFAULT_FONT_FAMILY = "Inter";
/** The CSS spelling of that default. A LITERAL stack, not a token ref: a
 *  foreign corpus (design-led `imported.*` tokens) defines no family token, a
 *  `var()` naming one would be an undefined custom property in a clean
 *  consumer, and a corpus whose sans token is not Inter would make code
 *  disagree with the canvas. The face itself is the consumer's to provide
 *  (FC-FONT-SUBSTRATE); the generic tail keeps an absent face sans-serif. */
export const DEFAULT_FONT_STACK = `${DEFAULT_FONT_FAMILY}, system-ui, sans-serif`;

// ---------------------------------------------------------------------------
// bindings.figma.absentVariants — the ONE reading of a declared absence list.
// The referee (validateContract), the Figma writer and the design→contract
// proposer all go through these, so the three cannot disagree about which
// props are variant axes, how a tuple is keyed, or what canonical order is.
// ---------------------------------------------------------------------------

/** One variant axis as the absence vocabulary sees it: the prop, and its
 *  options in DECLARED order (`null` = the canvas-only `unsetValue` option,
 *  first; an enum's values as declared; a VARIANT-bound boolean false, true). */
export interface AbsentVariantAxis {
  prop: Prop;
  options: Array<string | boolean | null>;
}

/** Every enum prop and every VARIANT-bound boolean prop, in prop order — the
 *  same axis list the Figma writer multiplies. */
export function absentVariantAxes(contract: Contract): AbsentVariantAxis[] {
  // These finite enums are instance paint arguments, not component variants.
  // Keep other enum semantics unchanged; the anatomy declaration establishes
  // which NONE-bound inputs have a native per-instance target.
  const paintInputs = new Set(walkAnatomy(contract).flatMap(({part}) =>
    [part.textColorOverrideProp, part.shapeFillOverrideProp, part.vectorStrokeOverride?.prop, part.imageOverride?.prop, part.textAppearanceOverride?.prop].filter((name): name is string => name !== undefined)));
  return contract.props
    .filter(
      (p) =>
        (typeof p.type === "object" && "enum" in p.type &&
          !(p.bindings.figma.kind === "NONE" && (paintInputs.has(p.name)||scalarTextSizeInput(contract,p.name)))) ||
        (p.type === "boolean" && p.bindings.figma.kind === "VARIANT"),
    )
    .map((prop) => {
      const own: Array<string | boolean> =
        typeof prop.type === "object" && "enum" in prop.type
          ? [...prop.type.enum]
          : [false, true];
      return {
        prop,
        options:
          prop.bindings.figma.unsetValue === undefined ? own : [null, ...own],
      };
    });
}

/** The identity of one combination: each axis's option in axis order. A
 *  boolean and the string of the same spelling are different options. */
export const absentVariantKey = (
  axes: readonly AbsentVariantAxis[],
  tuple: Readonly<Record<string, string | boolean | null>>,
): string => JSON.stringify(axes.map((a) => tuple[a.prop.name] ?? null));

/** The default combination — the variant the writer emits FIRST, which Figma
 *  reads positionally as the set's default variant. */
export function defaultVariantTuple(
  axes: readonly AbsentVariantAxis[],
): Record<string, string | boolean | null> {
  return Object.fromEntries(
    axes.map(({ prop, options }) => {
      if (prop.bindings.figma.unsetValue !== undefined) return [prop.name, null];
      if (prop.type === "boolean") return [prop.name, prop.default === true];
      const declared = options.find((o) => o === String(prop.default));
      return [prop.name, prop.default !== undefined && declared !== undefined ? declared : options[0]!];
    }),
  );
}

/** Keys of the declared absences, or an empty set when the contract declares
 *  none. Reads the list as-is: call only on a contract the referee accepted. */
export function absentVariantKeys(contract: Contract): Set<string> {
  const list = contract.bindings?.figma?.absentVariants;
  if (!list || list.length === 0) return new Set();
  const axes = absentVariantAxes(contract);
  return new Set(list.map((t) => absentVariantKey(axes, t)));
}

/** The largest variant product a declaration may range over. A bound on the
 *  REFEREE's work, not on design: the tuple encoding grows with the product
 *  (not with what is drawn), so without it a "star" set on 8 axes × 5 values is
 *  a 35 MB contract and validating one tuple walked 1.68 M cells. The largest
 *  product among this repo's 984 tracked contracts is 216. */
export const ABSENT_VARIANTS_MAX_PRODUCT = 4096;

/** Validate a positive tuple domain without materialising the axis product.
 * Tuple order is lexicographic over option indices in declared prop order.
 * All values and the default must remain addressable on both surfaces. */
export function drawnVariantIssues(contract: Contract): string[] {
  const list = contract.bindings?.figma?.drawnVariants;
  if (list === undefined) return [];
  const issues: string[] = [];
  const fail = (reason: string) => issues.push(`drawn-variants-${reason}`);
  const figma = contract.bindings.figma;
  if (figma.absentVariants !== undefined) fail('with-absent-variants');
  if (figma.statePreviews) fail('with-state-previews');
  if (figma.representation === 'native') fail('native-representation');
  if (!Array.isArray(list) || list.length === 0 || list.length > 4096) {
    fail('invalid-list');
    return issues;
  }
  const axes = absentVariantAxes(contract);
  if (!axes.length) { fail('no-axes'); return issues; }
  const names = new Set(axes.map(axis => axis.prop.name));
  const seen = new Set<string>();
  let previous: number[] | undefined;
  for (const [index, tuple] of list.entries()) {
    if (!tuple || typeof tuple !== 'object' || Array.isArray(tuple)) { fail(`invalid-tuple:${index}`); continue; }
    if (Object.keys(tuple).some(name => !names.has(name))) fail(`unknown-axis:${index}`);
    const positions: number[] = [];
    let valid = true;
    for (const axis of axes) {
      if (!Object.hasOwn(tuple, axis.prop.name)) { fail(`incomplete:${index}:${axis.prop.name}`); valid = false; continue; }
      const position = axis.options.findIndex(option => option === tuple[axis.prop.name]);
      if (position < 0) { fail(`invalid-option:${index}:${axis.prop.name}`); valid = false; }
      positions.push(position);
    }
    if (!valid) continue;
    const key = JSON.stringify(positions);
    if (seen.has(key)) fail(`duplicate:${index}`);
    seen.add(key);
    if (previous) {
      const changed = positions.findIndex((position, axis) => position !== previous![axis]);
      if (changed >= 0 && positions[changed]! < previous[changed]!) fail(`order:${index}`);
    }
    previous = positions;
  }
  const defaults = defaultVariantTuple(axes);
  for (const axis of axes) {
    if (axis.prop.bindings.figma.unsetValue !== undefined) {
      fail(`unset-axis-not-qualified:${axis.prop.name}`);
    }
    if (axis.prop.default === undefined || !axis.options.includes(axis.prop.default as string | boolean | null)) {
      fail(`explicit-default-required:${axis.prop.name}`);
    }
    for (const option of axis.options) {
      if (!list.some(tuple => tuple && tuple[axis.prop.name] === option)) fail(`erased-option:${axis.prop.name}:${JSON.stringify(option)}`);
    }
  }
  if (!list.some(tuple => tuple && axes.every(axis => Object.hasOwn(tuple, axis.prop.name) && tuple[axis.prop.name] === defaults[axis.prop.name]))) {
    fail('default-undrawn');
  }
  return issues;
}

/** Every reason a declared absence list is not acceptable, each NAMED. Empty
 *  when the field is absent or sound. Never materialises the product: each
 *  tuple is checked against the axes directly and ranked by mixed radix, so
 *  the work is O(tuples × axes). */
export function absentVariantIssues(contract: Contract): string[] {
  const list = contract.bindings?.figma?.absentVariants;
  if (list === undefined) return [];
  const at = "bindings.figma.absentVariants";
  const issues: string[] = [];
  if (contract.bindings.figma.representation === "native") {
    issues.push(
      `absent-variants-native-representation: ${at} describes a generated component set — bindings.figma.representation "native" declares there is none`,
    );
  }
  // The two sparse shapes do not compose. State previews draw ONE row per
  // state per primary-axis value with every other axis PINNED to its first
  // value, and the preview axis is not a contract prop — so a tuple over the
  // props cannot address a preview row, and an absent base cell a preview row
  // is pinned to would leave "is its preview drawn?" undefined. Refused rather
  // than guessed; the exact projection ignores the list on such a set too.
  if (contract.bindings.figma.statePreviews) {
    issues.push(
      `absent-variants-with-state-previews: ${at} cannot be combined with bindings.figma.statePreviews — the preview matrix is already sparse by its own rule (one row per state per primary value, other axes pinned) and a tuple over the props cannot address a preview row`,
    );
  }
  const axes = absentVariantAxes(contract);
  if (axes.length === 0) {
    issues.push(
      `absent-variants-no-axes: ${at} is declared but the contract has no variant axis (no enum prop, no VARIANT-bound boolean)`,
    );
    return issues;
  }
  const productSize = axes.reduce((n, a) => n * a.options.length, 1);
  if (productSize > ABSENT_VARIANTS_MAX_PRODUCT) {
    issues.push(
      `absent-variants-product-too-large: ${at} ranges over ${productSize} combinations (${axes.map((a) => `${a.prop.name}×${a.options.length}`).join(" · ")}); a declaration is a list of complete tuples and is refused above ${ABSENT_VARIANTS_MAX_PRODUCT} — a set that large is not described by "a product with a few holes"`,
    );
    return issues;
  }
  const axisNames = new Set(axes.map((a) => a.prop.name));
  const spell = (t: Record<string, unknown>) => JSON.stringify(t);
  const seen = new Set<number>();
  const ranks: number[] = [];
  list.forEach((tuple, i) => {
    const here = `${at}[${i}] ${spell(tuple)}`;
    let ok = true;
    for (const key of Object.keys(tuple)) {
      if (axisNames.has(key)) continue;
      ok = false;
      const prop = contract.props.find((p) => p.name === key);
      issues.push(
        prop
          ? `absent-variant-non-variant-axis: ${here} names prop "${key}", which is not a variant axis (figma kind ${prop.bindings.figma.kind}) — only enum props and VARIANT-bound booleans multiply the component set`
          : `absent-variant-non-variant-axis: ${here} names "${key}", which is not a prop of this contract`,
      );
    }
    const missing = axes.filter((a) => !Object.hasOwn(tuple, a.prop.name)).map((a) => a.prop.name);
    if (missing.length > 0) {
      ok = false;
      issues.push(
        `absent-variant-incomplete: ${here} does not name ${missing.map((m) => `"${m}"`).join(", ")} — an entry is ONE complete combination over every variant axis, never a pattern`,
      );
    }
    // Mixed-radix rank in the product's enumeration order (first axis slowest).
    let rank = 0;
    for (const a of axes) {
      if (!Object.hasOwn(tuple, a.prop.name)) continue;
      const value = tuple[a.prop.name] as string | boolean | null;
      const index = a.options.findIndex((o) => o === value);
      if (index >= 0) {
        rank = rank * a.options.length + index;
        continue;
      }
      ok = false;
      issues.push(
        `absent-variant-not-in-product: ${here} gives "${a.prop.name}" the value ${JSON.stringify(value)}, which is not one of its options (${a.options.map((o) => JSON.stringify(o)).join(", ")})`,
      );
    }
    if (!ok) return;
    if (seen.has(rank)) {
      issues.push(`absent-variant-duplicate: ${here} repeats an earlier entry`);
      return;
    }
    seen.add(rank);
    ranks.push(rank);
  });
  if (issues.length > 0) return issues;
  // Canonical order = the product's own enumeration order (first axis slowest,
  // options as declared). TUPLE order only: the order of KEYS inside a tuple is
  // not part of validity — a JSON object is unordered, and any tool that sorts
  // keys (jq -S, canonicalJson) must not turn a sound contract into a refused
  // one. absentVariantKey reads every tuple in axis order regardless.
  if (ranks.some((r, n) => n > 0 && ranks[n - 1]! > r)) {
    issues.push(
      `absent-variants-order: ${at} is not in canonical order — list the tuples in the product's enumeration order (axes ${axes.map((a) => a.prop.name).join(", ")}; first axis slowest, options as declared), so one set of undrawn cells has one spelling`,
    );
  }
  if (seen.size >= productSize) {
    issues.push(`absent-variants-cover-product: ${at} names all ${productSize} combinations — nothing would be drawn`);
    return issues;
  }
  // MEANING, not convenience: a declaration says "this set is the product of
  // its axes, minus a few cells". When MORE cells are undrawn than drawn the
  // product is not the model of the set (a "star" — the default plus each axis
  // varied alone — is not a product with holes), most of what the code
  // surfaces would render is a composition nobody drew, and the per-axis
  // inferences rest on a minority of the cells they claim to explain.
  const drawn = productSize - seen.size;
  if (seen.size > drawn) {
    issues.push(
      `absent-variants-mostly-undrawn: ${at} leaves ${drawn} of ${productSize} combinations drawn and ${seen.size} undrawn — more undrawn than drawn, so the product of these axes is not a description of the set; model the drawn combinations with fewer or different axes`,
    );
  }
  const defaults = defaultVariantTuple(axes);
  let defaultRank = 0;
  for (const a of axes) defaultRank = defaultRank * a.options.length + a.options.findIndex((o) => o === defaults[a.prop.name]);
  if (seen.has(defaultRank)) {
    issues.push(
      `absent-variants-default-tuple: ${at} names the default combination ${absentVariantKey(axes, defaults)} — the default variant is the one Figma reads every axis default from and must be drawn`,
    );
  }
  for (const a of axes) {
    const cellsPerOption = productSize / a.options.length;
    for (const option of a.options) {
      const undrawn = list.filter((t) => (t[a.prop.name] ?? null) === option).length;
      if (undrawn >= cellsPerOption) {
        issues.push(
          `absent-variants-erase-axis-value: ${at} leaves no drawn combination with "${a.prop.name}" = ${JSON.stringify(option)} — a variant option exists on the canvas only while some variant carries it, so the prop's VARIANT binding could not round-trip`,
        );
      }
    }
  }
  return issues;
}

/** Code-only projection; native compilation resolves the structured paths.
 * Preserve identity when no path variants occur so existing output is stable. */
export function lowerFilledPathVariants(contract: Contract): Contract {
  let changed = false;
  const visit = (part: Part): Part => {
    const parts = part.parts && Object.fromEntries(Object.entries(part.parts).map(([key, value]) => [key, visit(value)]));
    const by = part.shape?.pathsByProp;
    if (!by || part.mask) return parts ? { ...part, parts } : part;
    changed = true;
    return { ...part, ...(parts ? { parts } : {}), stylesWhen: [
      ...(part.stylesWhen ?? []),
      ...Object.entries(by.map).map(([equals, geometry]) => ({
        prop: by.prop, equals,
        styles: { mask: filledPathMask(geometry), width: geometry.parentViewport ? '100%' : `${geometry.width}px`, height: geometry.parentViewport ? '100%' : `${geometry.height}px` },
      })),
    ] };
  };
  const anatomy = Object.fromEntries(Object.entries(contract.anatomy).map(([key, part]) => [key, visit(part)]));
  return changed ? { ...contract, anatomy } : contract;
}

/** Code-only paint projection. Native paths retain border-channel token
 * identities; an SVG stroke paints those channels without a CSS border box. */
export function lowerStrokedPathPaint(contract: Contract): Contract {
  let changed = false;
  const project = (map: Record<string, string>, line: boolean) => Object.fromEntries(Object.entries(map).flatMap(([key, value]) =>
    key === 'border-style' ? [] : [[key === 'border-color' ? 'stroke' : key === 'border-width' ? (line ? '--native-line-stroke-width' : 'stroke-width') : key, value]]));
  const visit = (part: Part): Part => {
    const children = part.parts && Object.fromEntries(Object.entries(part.parts).map(([key, value]) => [key, visit(value)]));
    if (part.shape?.kind !== 'stroked-path' && part.shape?.kind !== 'line') return children ? { ...part, parts: children } : part;
    changed = true;
    const paint = (map: Record<string,string>) => project(map, part.shape!.kind === 'line');
    const maps = (map: Record<string,Record<string,string>>) => Object.fromEntries(Object.entries(map).map(([key,value])=>[key,paint(value)]));
    const by = part.tokensByProp;
    return { ...part, ...(children ? { parts: children } : {}),
      ...(part.tokens ? { tokens: paint(part.tokens) } : {}),
      ...(part.literals ? { literals: paint(part.literals) } : {}),
      ...(part.declared ? { declared: paint(part.declared) } : {}),
      ...(part.states ? { states: maps(part.states) } : {}),
      ...(part.declaredStates ? { declaredStates: maps(part.declaredStates) } : {}),
      ...(by ? { tokensByProp: Array.isArray(by) ? by.map(entry => ({ ...entry, map: maps(entry.map) })) : { ...by, map: maps(by.map) } } : {}),
      ...(part.statesByProp ? { statesByProp: part.statesByProp.map(entry => ({ ...entry, map: maps(entry.map) })) } : {}),
      ...(part.literalsByProp ? { literalsByProp: part.literalsByProp.map(entry => ({ ...entry, map: maps(entry.map) })) } : {}),
      ...(part.literalsByCombination ? { literalsByCombination: part.literalsByCombination.map(table =>
        ({ ...table, rows: table.rows.map(row => ({ ...row, literals: paint(row.literals) })) })) } : {}),
      ...(part.stylesWhen ? { stylesWhen: part.stylesWhen.map(rule => ({ ...rule, styles: paint(rule.styles) })) } : {}),
    };
  };
  const anatomy = Object.fromEntries(Object.entries(contract.anatomy).map(([key, part]) => [key, visit(part)]));
  return changed ? { ...contract, anatomy } : contract;
}


/** Several physical consumers may share one caller input only when complete
 * presence tables prove that at most one exists in every finite input plane. */
export function defaultSlotFamilyIssue(contract: Contract, slotName = 'children'): string | undefined {
  const slots=slotsOf(contract).filter(w=>w.slot.name===slotName);
  if(!slots.length)return 'children-slot-missing';
  if(slots.length===1)return;
  const property=slotFigmaProperty(slots[0].slot);
  if(slots.some(w=>slotFigmaProperty(w.slot)!==property || !w.part.presenceByCombination))return 'children-slot-family-unqualified';
  // One native property serves every physical placement. Shared input
  // metadata and its optional visibility toggle cannot change by variant.
  // Default content, fallback rendering and empty collapse belong to each
  // placement; explicit caller content must not be lost when those differ.
  const canonical=(value:unknown):unknown=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?
    Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([key,entry])=>[key,canonical(entry)])):value;
  const metadata=(slot:typeof slots[number])=>{
    const {defaultContent,renderDefault,renderDefaultAnatomy,collapseWhenEmpty,...input}=slot.slot;
    return JSON.stringify(canonical({slot:input,optional:slot.part.optional===true}));
  };
  if(slots.some(slot=>metadata(slot)!==metadata(slots[0])))return 'children-slot-family-metadata-mismatch';
  const names=[...new Set(slots.flatMap(w=>w.part.presenceByCombination!.props))],axes=absentVariantAxes(contract);
  const domains=names.map(name=>axes.find(a=>a.prop.name===name)?.options);
  const drawnKeys=drawnGeometryTupleKeys(contract,names);
  if(domains.some(d=>!d) || (drawnKeys?.size ?? domains.reduce((n,d)=>n*d!.length,1))>4096)return 'children-slot-domain-unqualified';
  let tuples:Record<string,unknown>[]=[{}];
  if(drawnKeys !== null)tuples=[...drawnKeys].map(key=>{
    const values=JSON.parse(key);return Object.fromEntries(names.map((name,i)=>[name,values[i]]));
  });
  else names.forEach((name,i)=>{tuples=tuples.flatMap(tuple=>domains[i]!.map(value=>({...tuple,[name]:value})));});
  try {if(tuples.some(tuple=>slots.filter(w=>resolvePresence(w.part,tuple)).length>1))return 'children-slot-placements-overlap';}
  catch{return 'children-slot-presence-incomplete';}
}

/** One owner per caller part; grouping changes destinations, never anatomy. */
/** React attributes for ComponentRef.clearedSlots: an explicit null is caller content of nothing, not an omitted caller. */
export const clearedSlotAttrs=(component:{clearedSlots?:string[]}|undefined):string=>(component?.clearedSlots??[]).map(slot=>` ${slot}={null}`).join('');
export function callerContentGroups(part:Part):Array<{slot:string;parts:Record<string,Part>}> {
 const routes=part.component?.contentSlots;
 if(routes===undefined)return part.parts===undefined?[]:[{slot:part.component?.contentSlot??'children',parts:part.parts}];
 const fail=(why:string):never=>{throw Error('COMPONENT_CALLER_SLOTS_INVALID:'+why);};
 if(!part.component||part.component.contentSlot!==undefined||part.parts===undefined)fail('requires caller parts and no contentSlot');
 if(!Object.keys(routes).length)fail('empty routing map');
 const seen=new Set<string>(),groups=Object.entries(routes).map(([slot,keys])=>({slot,parts:Object.fromEntries(keys.map(key=>{
  if(!Object.hasOwn(part.parts!,key)||seen.has(key))fail('missing or repeated part '+key);seen.add(key);return[key,part.parts![key]];
 }))}));
 if(Object.keys(part.parts!).some(key=>!seen.has(key)))fail('unrouted caller part');
 return groups;
}

/** Shared by parsed contracts and direct emitters. Literal tuple text never
 * replaces an explicit TEXT property or borrows absence from missing rows. */
/** An owned literal may omit rows only behind independently evaluable finite
 * ancestor gates. Caller-owned and mutable ancestry supplies no such proof. */
export function ownedLiteralTextDomain(contract:Contract,target:Part):{props:string[];all:Record<string,string|boolean|null>[];visible:Record<string,string|boolean|null>[]} | undefined {
 // Selection runtimes keep inactive panels mounted; their visibleWhen is not an evaluation boundary.
 if(contract.selection)return;
 const paths:Part[][]=[];let visited=0;
 const visit=(part:Part,ancestors:Part[])=>{if(++visited>4096)return;const chain=[...ancestors,part];if(part===target)paths.push(chain);for(const child of Object.values(part.parts??{}))visit(child,chain);};
 for(const part of Object.values(contract.anatomy))visit(part,[]);
 if(visited>4096||paths.length!==1)return;
 const chain=paths[0],axes=absentVariantAxes(contract),props=axes.map(a=>a.prop.name);
 const mutable=(part:Part)=>part.component||part.slot||part.repeat||part.content||part.icon||part.shape||part.mask||part.visibilityOverrideProp||part.presenceByState||
  Object.keys(part.states??{}).length||Object.keys(part.declaredStates??{}).length||part.statesByProp?.length||part.stylesWhen?.length||part.animation||part.optional;
 const visibilityPaint=(part:Part)=>[part.declared,part.literals,part.tokens,...Object.values(part.layoutByProp?.map??{}),
  ...(part.literalsByProp??[]).flatMap(t=>Object.values(t.map)),...tokensByPropEntries(part).flatMap(t=>Object.values(t.map)),
  ...(part.literalsByCombination??[]).flatMap(t=>t.rows.map(r=>r.literals)),...(part.tokensByCombination??[]).flatMap(t=>t.rows.map(r=>r.tokens)),...(part.layoutByCombination?.rows??[]).map(r=>r.layout)]
  .some(map=>Object.keys(map??{}).some(k=>['display','visibility','opacity','content-visibility'].includes(k)));
 const typedGate=(part:Part)=>{const w=part.visibleWhen;if(!w)return true;const axis=axes.find(a=>a.prop.name===w.prop);if(!axis)return false;const eq=w.equals;if(eq===undefined)return axis.prop.type==='boolean';if(axis.prop.type==='boolean')return typeof eq==='boolean';return (Array.isArray(eq)?eq:[eq]).every(value=>typeof value==='string'&&axis.options.includes(value));};
 if(chain.some(part=>mutable(part)||visibilityPaint(part)||!typedGate(part)||
  [...(part.presenceByCombination?.props??[]),...(part.availabilityByCombination?.props??[])].some(p=>!props.includes(p))))return;
 if(axes.reduce((n,a)=>n*a.options.length,1)>4096)return;
 let all:Record<string,string|boolean|null>[];
 if(contract.bindings.figma.drawnVariants!==undefined){if(drawnVariantIssues(contract).length)return;all=contract.bindings.figma.drawnVariants.map(t=>({...t}));}
 else {if(absentVariantIssues(contract).length)return;all=[{}];for(const a of axes)all=all.flatMap(t=>a.options.map(v=>({...t,[a.prop.name]:v})));all=all.filter(t=>!(contract.bindings.figma.absentVariants??[]).some(row=>Object.entries(row).every(([k,v])=>t[k]===v)));}
 try {const visible=all.filter(t=>chain.every(part=>{if(!resolvePresence(part,t)||!resolveAvailability(part,t))return false;const w=part.visibleWhen;if(!w)return true;if(!Object.hasOwn(t,w.prop))throw Error('unbound ancestor');return w.equals===undefined?t[w.prop]===true:(Array.isArray(w.equals)?w.equals:[w.equals]).some(value=>value===t[w.prop]);}));return {props,all,visible};}catch{return;}
}

/** A drawn baseline belongs to a part that owns one line of literal text (no line break, no caller content), over axes the
 *  contract declares; anything else is refused by name. */
export function textBaselineIssues(contract:Contract,part:Part):string[]{
 if(part.textBaseline===undefined)return [];
 const texts=[part.text,...(part.textByCombination?.rows??[]).map(row=>row.text)];
 if(typeof part.text!=='string'||texts.some(text=>/[\n\r]/.test(text??''))||part.content||part.slot||part.component||part.repeat||part.icon||part.shape||!TextBaselineSchema.safeParse(part.textBaseline).success||
  part.textBaseline.props.some(prop=>!absentVariantAxes(contract).some(axis=>axis.prop.name===prop)))return ['text-baseline-unqualified'];
 return [];
}
/** A measured line box belongs to a nested part, over axes the contract declares; anything else is refused by name. */
export function lineBoxIssues(contract:Contract,part:Part,nested:boolean):string[]{
 if(part.lineBox===undefined)return [];
 return !nested||!LineBoxSchema.safeParse(part.lineBox).success||part.lineBox.props.some(prop=>!absentVariantAxes(contract).some(axis=>axis.prop.name===prop))?['line-box-unqualified']:[];
}
/** A drawn wrap belongs to a part that owns literal text (no caller content), over axes the contract declares. */
export function textWrapIssues(contract:Contract,part:Part):string[]{
 if(part.textWrap===undefined)return [];
 return typeof part.text!=='string'||part.content||part.slot||part.component||part.repeat||part.icon||part.shape||!TextWrapSchema.safeParse(part.textWrap).success||
  part.textWrap.props.some(prop=>!absentVariantAxes(contract).some(axis=>axis.prop.name===prop))?['text-wrap-unqualified']:[];
}
export function textByCombinationIssues(contract:Contract,part:Part,nested:boolean):string[]{
 const table=part.textByCombination;if(table===undefined)return [];
 const issues:string[]=[];
 if(!TextByCombinationSchema.safeParse(table).success)return ['literal-text-combination-invalid'];
 // A text field owns the text it draws (its value), which is an attribute, not literal text it contains.
 const field=(part.element==='input'||part.element==='textarea')&&part.text===undefined;
 if(!nested||(typeof part.text!=='string'&&!field)||part.content||part.textByProp||part.component||part.parts||part.slot||part.repeat||part.icon||part.shape||part.mask||part.visibilityOverrideProp)issues.push('literal-text-combination-requires-owned-literal');
 const axes=absentVariantAxes(contract),selected=axes.filter(axis=>table.props.includes(axis.prop.name));
 if(selected.length!==table.props.length||selected.some((axis,i)=>axis.prop.name!==table.props[i]))issues.push('literal-text-combination-axis-domain-unqualified');
 if(table.rows.some(row=>row.values.some((value,i)=>!selected[i]?.options.some(option=>(option===null?null:String(option))===value))))issues.push('literal-text-combination-value-unqualified');
 const matches=(keys:Set<string>|null|undefined)=>!!keys&&keys.size===table.rows.length&&table.rows.every(row=>keys.has(JSON.stringify(row.values)));
 const expected=reachablePresenceTupleKeys(contract,table.props,part);
 // Preserve the existing complete local domain. A smaller domain must prove
 // every omitted row unreachable through the full owned ancestor chain.
 if(!matches(expected)){
  const scope=ownedLiteralTextDomain(contract,part),scoped=scope&&new Set(scope.visible.map(t=>JSON.stringify(table.props.map(p=>t[p]===null?null:String(t[p])))));
  if(!matches(scoped))issues.push('literal-text-combination-source-domain-incomplete');
 }
 return issues;
}
