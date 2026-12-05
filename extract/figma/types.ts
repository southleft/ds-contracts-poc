import type {SourceFillComposition} from './solid-fill-observation.js';
import type {SourceFillStack} from './fill-stack-observation.js';
import type { StrokedPath, Part } from '../../scripts/contract-schema.js';

/** Canonical plugin capture includes consuming-node variable modes and values
 * and original open vector centerlines, which the REST producer cannot read.
 * flow-check pins the standalone script stamp. */
export const PLUGIN_DUMP_VERSION = '1.84';
/**
 * Design-side node-tree dump format (dump v1) — the shapes produced by
 * extract/figma/dump.plugin.js and consumed by extract/figma/propose.ts.
 *
 * This is the ANATOMY-BEARING counterpart of extract/figma-dump.js (which
 * reads only the API surface). A dump is a per-component-set tree of the
 * canvas facts the extractor can invert: auto-layout geometry, variable
 * bindings, paints, text, and component-property references. Everything the
 * extractor cannot see is a declared fidelity limit, not a guess — see the
 * classification rules in roundtrip.ts.
 *
 * Fixture ground truth: extract/figma/fixtures/main-file-dumps.json (live
 * dumps of the contract-generated Badge / Switch / Card sets).
 *
 * CURRENT FORMAT: dump v1.31 (Phase 2 fix round 2, 2026-08-23). Two producers
 * write it — extract/figma/dump.plugin.js (Plugin API; stamps
 * `_provenance.dumpVersion` 1.31) and extract/figma/rest/map.ts (REST nodes
 * response) — and the v1.31 fields (fillHeight, text.fontFamily,
 * text.textAlign, effectStyle/effectStyleKey, effects[].bound, reactions,
 * hostOverrides, fixedSwaps, itemReverseZIndex, targetAspectRatio) are
 * spelled identically by both; extract/figma/conformance pins each construct
 * at BOTH boundaries (rest-* cases and their plugin-shape twins). Every field
 * is additive: a v1.31 reader accepts every earlier dump (absence = not
 * captured, never a value).
 */

/** One declared grid track (dump v1.17) — the NORMALIZED spelling shared by
 *  both producers (the plugin dump reads the structured
 *  gridRowSizes/gridColumnSizes arrays, the REST mapper parses the CSS-string
 *  gridRowsSizing/gridColumnsSizing) and by the contract grammar
 *  (GridTrackSchema): exactly one of {px}, {fr}, {fit: true}. Values are
 *  captured VERBATIM (fractional ok — P2b: 33.5px / 2.5fr carried exactly);
 *  the proposer, not the capture, refuses invalid values by name. */
export interface DumpGridTrack {
  px?: number;
  fr?: number;
  fit?: true;
  /** REST only (measured, docs/23 §D.166): Figma's CSS spelling prints an
   *  integer FIXED track as `36px`, but a fractional FIXED track AND an
   *  unoccupied HUG track both as a two-decimal resolved size (`12.50px`,
   *  `1.00px`). Such a `px` is either; the plugin dump never sets this. */
  resolved?: true;
}

/** GRID layout facts (dump v1.17, additive — the A2 layout grammar's
 *  design-side capture; docs/research/grid-recon-probes.md P1–P14).
 *  Declared-track grids only: tracks, the independent gap pair, and the one
 *  bounded auto-flow. Absence on a `mode: 'GRID'` layout means the producer
 *  predates v1.17 — NOT an empty grid; consumers refuse by name. */
export interface DumpGrid {
  /** Managed implicit-row recipe; extraction must validate against drawn tracks. */
  flowRows?: unknown;
  rows: DumpGridTrack[];
  columns: DumpGridTrack[];
  /** Literal gridRowGap / gridColumnGap (px) — INDEPENDENT facts (P2).
   *  Bound gap variables ride `bound.gridRowGap` / `bound.gridColumnGap`. */
  rowGap: number;
  columnGap: number;
  /** gridItemsPositioning === 'ROW_AUTO_FLOW' → 'row' (P5: the enum is
   *  exactly MANUAL | ROW_AUTO_FLOW — no column, no dense). Absent = MANUAL.
   *  Under auto-flow the placement fact is CHILD ORDER, so children carry no
   *  `cell` (P5: position setters are refused there). */
  flow?: 'row';
}

/** Auto-layout facts, as the Plugin API spells them. */
export interface DumpLayout {
  /** dump v1.17: 'GRID' joins the flex modes. A GRID layout carries `grid`
   *  and OMITS the flex-era `primary`/`counter`/`spacing` fields — they read
   *  as inert defaults on GRID frames and would be invented facts. */
  mode: 'HORIZONTAL' | 'VERTICAL' | 'GRID';
  /** Absent exactly when mode is 'GRID' (dump v1.17). */
  primary?: 'MIN' | 'CENTER' | 'MAX' | 'SPACE_BETWEEN';
  /** Absent exactly when mode is 'GRID' (dump v1.17). */
  counter?: 'MIN' | 'CENTER' | 'MAX' | 'BASELINE';
  /** Literal itemSpacing (px). The bound variable, if any, is in
   *  `bound.itemSpacing`. Absent exactly when mode is 'GRID' (dump v1.17). */
  spacing?: number;
  /** Literal padding in CSS order: [top, right, bottom, left]. */
  padding: [number, number, number, number];
  /** dump v1.12: layoutWrap === 'WRAP'. Absent means a single line. */
  wrap?: true;
  /** dump v1.12: counterAxisSpacing, captured ONLY when it differs from
   *  `spacing` — Figma leaves it null to follow itemSpacing, which is exactly
   *  what a single CSS `gap` already says. */
  rowSpacing?: number;
  primarySizing: 'FIXED' | 'AUTO';
  counterSizing: 'FIXED' | 'AUTO';
  /** GRID facts (dump v1.17) — present exactly when mode is 'GRID' and the
   *  producer captures grid (see DumpGrid). */
  grid?: DumpGrid;
}

/** A solid paint: bound to a variable (`var`, slash-form name) or raw (`hex`). */
export interface DumpPaint {
  var?: string;
  hex?: string;
  /** Effective paint opacity 0–1 (color alpha × paint opacity), dump v1.1,
   *  additive — OMITTED when 1. Field case: Eventz secondary/bare fills are
   *  black at 5% opacity; dump v1 dropped it and every consumer rendered
   *  opaque black. Absence in older dumps means opaque, a declared limit. */
  alpha?: number;
}

/** A LINEAR gradient fill (dump v1.16, additive) — captured when the node's
 *  first visible fill is GRADIENT_LINEAR (the Eventz field case: Badge
 *  accent/info/warning/featured and Alert grounds, refused wholesale by dump
 *  ≤ v1.15's solid-only projection and scored as unpainted ground).
 *  Handles are NORMALIZED OBJECT SPACE points: `start` maps to ramp position
 *  0 and `end` to ramp position 1 — the REST surface's
 *  gradientHandlePositions[0]/[1] verbatim; the plugin producer inverts
 *  gradientTransform to the same two points (the transform maps object space
 *  → gradient space, so the handles are its inverse applied to (0, 0.5) and
 *  (1, 0.5)). Stops carry the RESOLVED color (+ the bound variable's
 *  slash-form name when the stop rides one — REST cannot name it, a plugin
 *  capture can). RADIAL/ANGULAR/DIAMOND gradients remain paint-unsupported
 *  degradation receipts — absence of this field on older dumps means NOT
 *  CAPTURED, never "no gradient". */
export interface DumpGradient {
  start: { x: number; y: number };
  end: { x: number; y: number };
  stops: Array<{ position: number; hex: string; alpha?: number; var?: string }>;
  /** Effective paint opacity 0–1 — OMITTED when 1 (the DumpPaint.alpha rule). */
  alpha?: number;
}

export interface DumpText {
  /** Complete captured UTF-16 appearance runs; observation is not override authority. */
  sourceAppearance?: import('./text-appearance-observation.js').TextAppearanceObservation;
  characters: string;
  fontSize: number;
  /** Inter style name ('Medium', 'Semi Bold', …) — the canvas projection of a
   *  font-weight token through FONT_STYLE_BY_WEIGHT. */
  fontStyle: string;
  /** Line height in PX (dump v1.3, additive) — the height one line of this
   *  node DRAWS. PIXELS is copied verbatim (REST lineHeightUnit 'PIXELS' /
   *  Plugin unit 'PIXELS'). Since REST dump v1.44 / plugin dump v1.48 a
   *  PERCENT line height is resolved against the node's own font size (REST
   *  lineHeightPercentFontSize × fontSize / 100, Plugin value × fontSize /
   *  100 — the letterSpacing precedent), and REST also copies the pixel value
   *  Figma reports for an AUTO line height (lineHeightPx under
   *  'INTRINSIC_%'); the Plugin API reports no number for AUTO, so there it
   *  stays absent. `lineHeightUnit` names which of the two was resolved.
   *  Absence means not captured (or AUTO on the plugin route), never 0.
   *  Field case: CBDS Tooltip rides 16px line height on 12px text — dropping
   *  it distorts the text block's proportions. */
  lineHeight?: number;
  /** The designer's line-height UNIT when it is not PIXELS (REST dump v1.44 /
   *  plugin dump v1.48, additive): 'PERCENT' (REST 'FONT_SIZE_%', Plugin
   *  'PERCENT') or 'AUTO' (REST 'INTRINSIC_%', Plugin 'AUTO' — the font's
   *  own line height, CSS `line-height: normal`). Absence means PIXELS, a
   *  mixed value, or an older dump. Provenance for `lineHeight`: the carried
   *  number is always pixels. */
  lineHeightUnit?: 'PERCENT' | 'AUTO';
  /** Text decoration line (REST dump v1.44 / plugin dump v1.48, additive) —
   *  REST style.textDecoration / Plugin textDecoration, UNDERLINE or
   *  STRIKETHROUGH, the canvas fact behind CSS text-decoration-line
   *  (underline / line-through). Absence means none or not captured (older
   *  dumps receipted the channel as text-channel-unsupported). */
  textDecoration?: 'UNDERLINE' | 'STRIKETHROUGH';
  /** Name of the named TextStyle the node rides, when it rides one — derived
   *  styles mirror semantic size-token paths ('badge' ← font.badge.size,
   *  'control/sm' ← font.control.size.sm), so this is a token identity. */
  style?: string;
  /** Published TextStyle key when available (dump v1.15, additive). Local
   *  styles may have no portable key; their exact name remains the identity. */
  styleKey?: string;
  /** Variable bound to `fontSize`, slash-form (dump v1.19, additive) — the
   *  size token's identity on a node that rides NO named style. A style and
   *  this field are mutually exclusive by construction: Figma clears
   *  textStyleId on any fontName write, so a node whose contract overrides
   *  the style group's weight keeps its size token here instead. Absence in
   *  older dumps means not captured, never "no size token". */
  fontSizeVar?: string;
  /** Native uniform weight binding, or legacy emitter stamp when unbound.
   * Mixed ranges do not fall back to a stamp (plugin v1.43). */
  fontWeightVar?: string;
  /** Uniform observed numeric CSS weight; independent of face label or binding. */
  fontWeight?: number;
  /** Native uniform line-height binding, or a legacy emitter stamp when
   * unbound. Mixed native ranges never fall back to a stamp (plugin v1.42). */
  lineHeightVar?: string;
  /** Variable behind the text fill (slash-form), when bound. */
  fillVar?: string;
  /** Non-ORIGINAL text case (dump v1.16, additive) — the canvas fact behind
   *  CSS text-transform (UPPER→uppercase, LOWER→lowercase, TITLE→capitalize).
   *  Absence in older dumps means not captured (their captures receipted the
   *  channel as text-channel-unsupported), never "as typed". Field case:
   *  Eventz Badge labels ride textCase UPPER and rendered "Label" for
   *  "LABEL". */
  textCase?: 'UPPER' | 'LOWER' | 'TITLE';
  /** Font FAMILY (dump v1.31, additive) — the Plugin API's fontName.family /
   *  REST style.fontFamily, verbatim. The emitter renders Inter when the
   *  contract declares nothing, so a non-Inter family with no field was a
   *  SILENT substitution (Phase 2 exam: Manrope on 44 Heading/Kicker nodes).
   *  propose carries a uniform non-Inter family as the declared `font-family`
   *  channel (DECLARED_CHANNELS, canvas: draw) and NAMES a mixed axis.
   *  Plugin v1.64 also recovers a mixed aggregate when full, contiguous text
   *  range evidence proves one identical FontName across every character.
   *  Absence in older dumps means not captured, never "Inter". */
  fontFamily?: string;
  /** Additive canvas-facts bridge channel: resolved letter spacing in pixels.
   * Percent observations are resolved against the observed font size. Absence
   * in older dumps means not captured, never zero. No token identity implied. */
  letterSpacing?: number;
  /** Horizontal text alignment (dump v1.31, additive) — textAlignHorizontal
   *  verbatim, including observed LEFT. All four values carry as the
   *  declared `text-align` channel
   *  (canvas: draw — the emitter writes textAlignHorizontal back). Absence in
   *  older dumps means not captured (their captures receipted the channel as
   *  text-channel-unsupported). */
  textAlign?: 'LEFT' | 'CENTER' | 'RIGHT' | 'JUSTIFIED';
  /** How the text box sizes itself (dump v1.36, additive) — Figma's
   *  `textAutoResize`, verbatim, on EVERY text node: WIDTH_AND_HEIGHT (the
   *  box hugs its text on both axes), HEIGHT (fixed width, auto height),
   *  NONE (fixed box) or the deprecated TRUNCATE. A Figma text box that
   *  sizes itself to its text is a WHOLE number of pixels wide — the glyph
   *  advance rounded up (REST: `Label` in Inter Semi Bold 14 reports
   *  absoluteBoundingBox.width 32 where Chromium lays the same run out at
   *  31.40625) — so WIDTH_AND_HEIGHT inverts to `Part.textAutoResize:
   *  'WIDTH_AND_HEIGHT'` and the code surfaces round the element's
   *  fit-content inline size up to the pixel. The other values are a fixed
   *  or filled box, which fillWidth / the width vocabulary already carry;
   *  they are copied so the fact is captured, and propose lowers none of
   *  them. Absence in older dumps means not captured (dump ≤ v1.35), never
   *  auto-width: those dumps propose the bytes they always did. Found by the
   *  design-led consumer check — 26 of the CBDS Badge's 48 × 16 px small
   *  variants missed the limit with every content size equal. */
  textAutoResize?: 'NONE' | 'HEIGHT' | 'WIDTH_AND_HEIGHT' | 'TRUNCATE';
}

/** One visible effect (dump v1.2, additive). Shadows carry their full
 *  geometry + color; blur types carry the type (and radius) only — enough
 *  for propose.ts to NAME the gap instead of losing the channel silently. */
export interface DumpEffect {
  type: 'DROP_SHADOW' | 'INNER_SHADOW' | 'LAYER_BLUR' | 'BACKGROUND_BLUR' | string;
  /** Shadow color (shadow types only) — same {hex, alpha} shape as paints. */
  color?: { hex: string; alpha?: number };
  offset?: { x: number; y: number };
  radius?: number;
  /** Omitted when 0. */
  spread?: number;
  /** Variable bindings on the effect's channels (dump v1.31, additive):
   *  channel → slash-form variable NAME, present only for bindings the
   *  producer could name (REST: the variables response; plugin: the local
   *  collection). A binding the producer could NOT name stays a
   *  variable-unresolved receipt at capture and the resolved literal rides
   *  the effect as before. The contract's box-shadow is ONE token, so propose
   *  carries the literal stack and NAMES these per-channel bindings — never
   *  drops them (Phase 2 exam: 5 Button hover roots × radius/spread/color/
   *  offsetX/offsetY bound, SILENT). */
  bound?: Partial<Record<'radius' | 'spread' | 'color' | 'offsetX' | 'offsetY', string>>;
}

/** A prototype reaction on a node (dump v1.31, additive) — the REST
 *  `interactions[]` / Plugin `reactions[]` wiring, READ ONLY TO BE NAMED.
 *  `destinationName` is the target variant's name when the destination node
 *  is a sibling variant of the same set (the CHANGE_TO state-preview idiom);
 *  propose never invents onClick/onHover from it (dump v1.27 rule — the
 *  State axis + statePreviewAxis recover the matrix). */
export interface DumpReaction {
  /** ON_HOVER | ON_CLICK | ON_PRESS | … (trigger.type). */
  trigger: string;
  /** CHANGE_TO | NAVIGATE | OVERLAY | … (action navigation / type). */
  action?: string;
  /** Destination node id (transitionNodeID / destinationId). */
  destination?: string;
  /** The destination node's NAME when resolvable in the mapped scope. */
  destinationName?: string;
  /** SMART_ANIMATE | DISSOLVE | … */
  transition?: string;
  /** Milliseconds. */
  duration?: number;
}

/** A HOST override on a nested instance's internals (dump v1.31, additive)
 *  — Figma's own record (InstanceNode.overrides / REST overrides[]) that the
 *  host changed a descendant of the instance. Instance internals are elided
 *  by rule (the child contract owns them), but the override is a HOST fact
 *  (the icon colour per variant) and must be named, never dropped. `path`
 *  is the overridden descendant's name path inside the instance; `fields`
 *  is Figma's overriddenFields; `fill` is the descendant's captured first
 *  solid when "fills" is among them (so the note can say WHICH colour).
 *  Character overrides keep their own channel (textOverrides, dump v1.10). */
export interface DumpHostOverride {
  /** Complete source paint array, including empty and hidden/unsupported layers. */
  sourceFillStack?: SourceFillStack;
  /** Uniform scalar typography on an exact descendant. The range index and
   * table are original REST evidence; mixed/ranged text is not this channel. */
  textSizeOverride?: {
    kind:'scalar-text-size-v1';ownerId:string;ownerComponentId:string;ownerComponentKey:string;
    target:NonNullable<DumpHostOverride['solidFillTarget']>;
    text:DumpText;lineHeightUnit:'PIXELS';characterStyleOverrides:number[];styleOverrideTable:Record<string,unknown>;
  };
  /** Observed fills: [] on the identity-qualified shape or vector target. Missing paint
   * data and invisible paint entries are not an empty list. */
  sourceEmptyFill?: true;
  /** Actual nested property values and numeric occurrence path. These do not
   * by themselves authorize changing the shared main or promoting child APIs. */
  instanceProperties?: {
    ownerId:string; ownerComponentId:string; ownerComponentKey:string;
    nodeId:string; componentId:string; componentKey:string; componentSetKey?:string;
    path:number[];
    properties:Record<string,{type:'VARIANT'|'TEXT'|'BOOLEAN'|'INSTANCE_SWAP';value:string|boolean;
      selected?:{nodeId:string;componentKey:string};
      /** Actual current slot roots; undefined is uncaptured, [] is observed absence. */
      observedInstances?:DumpFixedSwap['observedInstances']}>;
    /** Actual occurrence-to-parent geometry. Optional: missing layout never
     * weakens the independent property/selection identity witness. */
    layout?: {
      kind:'nested-instance-layout-v1';nodeId:string;componentId:string;parentId:string;
      localSize:{width:number;height:number};parentSize:{width:number;height:number};
      relativeTransform:number[][];sizing:NonNullable<DumpNode['instanceSizing']>;
      inFlow:boolean;
      /** True for size bindings, non-default min/max bounds or an aspect lock. */
      sizeBound:boolean;
    };
  };
  /** Original solid vector or shape paint plus the exact consuming binding
   * and alias chain. Never inferred from the variable table or style name. */
  sourceNormalFillComposition?: DumpNode['sourceNormalFillComposition'];
  /** Plugin 1.65: stroke paint uses its own consuming binding, not fill's. */
  sourceNormalStrokeComposition?: DumpNode['sourceNormalFillComposition'];
  /** Native outlines remain centered regardless of strokeAlign. INSIDE needs
   * intersection with fillGeometry; OUTSIDE needs its complement. */
  vectorStrokeGeometry?: {
    target: NonNullable<DumpHostOverride['solidStrokeTarget']>;
    width:number; height:number; relativeTransform:number[][];
    fillGeometry:Array<{data:string;windingRule:'NONZERO'|'EVENODD'}>;
    centeredStrokeGeometry:Array<{data:string;windingRule:'NONZERO'|'EVENODD'}>;
    strokeAlign:'INSIDE'|'CENTER'|'OUTSIDE'; strokeWeight:number;
    strokeJoin:string; strokeCap:string; strokeMiterLimit:number; dashPattern:number[];
    opacity:number; blendMode:string; effects:unknown[];
  };
  variableConsumers?: Record<string, DumpVariableConsumer>;
  path: string;
  fields: string[];
  fill?: DumpPaint;
  stroke?: DumpPaint;
  /** Observed weight on the identity-qualified stroke target, including resized instances. */
  strokeWeight?: number;
  /** Actual descendant visibility plus the nearest instance owner and numeric paths.
   * A display-name path alone does not authorize a generated-child override. */
  visibilityTarget?: NonNullable<DumpHostOverride['solidFillTarget']> & {visible:boolean};
  /** Single NORMAL solid paint on a frame, rectangle, or ellipse descendant.
   * Captured owner identity only; applying it requires independent main matching. */
  shapeFillTarget?: NonNullable<DumpHostOverride['solidFillTarget']>;
  /** Uniform solid text fill owner; separate from vector paint qualification. */
  textFillTarget?: NonNullable<DumpHostOverride['solidFillTarget']>;
  /** Observed empty strokes on this exact solid-fill owner; absence is unknown. */
  emptyStrokeTarget?: NonNullable<DumpHostOverride['solidFillTarget']>;
  solidStrokeTarget?: { nodeId: string; instanceId: string; componentId: string; instancePath: number[]; childPath: number[] };
  /** Exact paint owner, captured only for a VECTOR with one visible normal
   * SOLID fill or an explicitly empty list (sourceEmptyFill). The nearest instance's actual main identity and numeric
   * child path disambiguate duplicate layer names and nested swaps. This
   * describes the observed node, not the main's complete anatomy. */
  solidFillTarget?: {
    nodeId: string;
    instanceId: string;
    componentId: string;
    instancePath: number[];
    childPath: number[];
  };
}

/** A FIXED INSTANCE_SWAP value on a nested instance (dump v1.31, additive):
 *  the main component the host swapped in for the child's swap property,
 *  keyed by the suffix-stripped property name. Swap values bound to a HOST
 *  property ride propRefs (mainComponent) instead; this is the UNBOUND
 *  case — a configured nested instance (Chip's Icon, Toast's Button (Icon)).
 *  The composition grammar's component ref carries props only, so propose
 *  NAMES the fixed swap with the swapped component's identity. */
export interface DumpFixedSwap {
  /** The swapped-in main component's node id. */
  id: string;
  /** Its name / publish key when the producer could resolve them. */
  name?: string;
  key?: string;
  /** Actual selected instances, matched by the complete property reference,
   * not their display names. Dimensions and transforms are local, unrounded
   * observations; an omitted list means uncaptured, while [] retains no matches
   * in the observed subtree. Caller absence additionally needs keyed child
   * props and the linked presence gate; this list alone does not assert that
   * a truncated source subtree contains no further occurrences. */
  observedInstances?: Array<{
    nodeId: string;
    path: number[];
    componentId?: string;
    size?: { width: number; height: number };
    parentSize?: { width: number; height: number };
    relativeTransform?: number[][];
    constraints?: { horizontal: string; vertical: string };
    /** Actual single-stroke straight-edge network, distinct from main defaults. */
    strokeDrawing?: {nodeId:string;parentId:string;width:number;height:number;relativeTransform:number[][];
      edges:number[][];cap:'NONE'|'ROUND'|'SQUARE';join:'ROUND'|'BEVEL';strokeWeight:number;color:string};
    /** Current selected instance, captured separately from its slot placeholder.
     * Layout-produced local pixels do not assert authored width/height overrides. */
    selectedRoot?: {
      kind: 'selected-slot-root-v1'; hostId: string; hostMainId: string; property: string;
      componentKey: string; componentSetKey?: string;
      mainSize: {width:number;height:number};
      parentId: string; parentLayout: DumpLayout;
      sizing: NonNullable<DumpNode['instanceSizing']>;
      fields: string[]; properties: Record<string,string|boolean>;
      inFlow: boolean; sizeBound: boolean; layoutGrow: number;
    };
  }>;
}

/** Decor-shape geometry (dump v1.3, additive) — captured for the closed set
 *  of parametric vector nodes the pipeline can carry faithfully:
 *  REGULAR_POLYGON, ELLIPSE, and rotated RECTANGLE (#42). Arbitrary-path
 *  vectors (VECTOR / STAR / LINE / BOOLEAN_OPERATION) remain named
 *  degradation receipts — their geometry is not parametric.
 *  Field case: the CBDS Tooltip "Pointer" triangle (12×12 REGULAR_POLYGON,
 *  rotated per placement, absolutely positioned against the bubble). */
export interface DumpShape {
  /** Original filled-path matrix under a native GROUP; qualified during projection. */
  affineTransform?: number[][];
  /** Since dump v1.7 an UNROTATED RECTANGLE is also captured when nothing
   *  else carries its size — parent not auto-layout, or the node is
   *  ABSOLUTE (field case: Untitled UI slider/progress tracks, which
   *  collapsed to 0×0 with only fill+radius surviving). Inside auto-layout
   *  an unrotated rect still returns no shape (existing channels carry it). */
  kind: 'polygon' | 'ellipse' | 'rect' | 'path' | 'stroked-path' | 'line';
  /** Native zero-height LINE, exact unit-axis affine transform and identity. */
  line?: import('../../packages/schema/src/native-line.js').NativeLineGeometry & { source?: { nodeId: string; parentId?: string } };
  /** Independent current parent allocation for a horizontal zero-height FILL line. */
  lineFlow?: {kind:'horizontal-fill-line-v1';nodeId:string;parentId:string;parentWidth:number;parentHeight:number;padding:[number,number,number,number];length:number;transform:number[][]};
  /** Plugin capture only: original open centerline and SCALE parent basis. */
  strokePath?: StrokedPath;
  paths?: Array<{ data: string; windingRule: 'NONZERO' | 'EVENODD' | 'NONE' }>;
  /** Polygon point count (Plugin API pointCount). The REST surface does not
   *  expose it — ABSENT means not captured; the proposer assumes the Figma
   *  default of 3 with a named review note, never silently. */
  sides?: number;
  /** Intrinsic (pre-rotation) size, px. REST exposes only the post-rotation
   *  bounding box; for quarter-turn rotations the intrinsic size is derived
   *  exactly (±90° swaps the axes). Non-quarter-turn rotations approximate
   *  by the bounding box, NAMED in a degradation receipt. */
  width: number;
  height: number;
  /** ELLIPSE arc geometry (dump v1.7, additive) — captured when the drawn
   *  ellipse is not a full disc (partial sweep) or is a donut
   *  (innerRadius > 0). Angles are the Plugin API's RADIANS, verbatim.
   *  NOT yet consumed by the proposer (a planned iteration renders arcs);
   *  presence is ledgered by name, never a throw. */
  arc?: { start: number; end: number; innerRadius: number; cap?: "NONE" | "ROUND" | "SQUARE" };
  /** CSS-clockwise degrees: `transform: rotate(<n>deg)` reproduces the
   *  canvas rendering. The REST `rotation` field rides RADIANS with the same
   *  visual sign (verified against absoluteRenderBounds of the CBDS Tooltip
   *  pointers); the Plugin API's degrees are counterclockwise → negated.
   *  Omitted when 0. */
  rotation?: number;
  /** Placement within the PARENT box (px), captured only for out-of-flow
   *  nodes (layoutPositioning ABSOLUTE): offsets of the intrinsic box's
   *  top-left from the parent's top-left (x, y) and the mirror distances to
   *  the parent's right/bottom edges — spelled so that rotating the
   *  intrinsic box about its center reproduces the captured bounding box. */
  x?: number;
  y?: number;
  right?: number;
  bottom?: number;
  /** Figma constraints, normalized to ONE spelling for both readers:
   *  LEFT|RIGHT|CENTER|STRETCH|SCALE × TOP|BOTTOM|CENTER|STRETCH|SCALE (the
   *  Plugin API's MIN/MAX become LEFT/TOP and RIGHT/BOTTOM; REST's
   *  LEFT_RIGHT / TOP_BOTTOM become STRETCH since REST dump v1.44) — how the
   *  placement generalizes when the parent resizes; the proposer picks which
   *  offset spelling to carry from these. */
  constraints?: { horizontal: string; vertical: string };
}

export interface DumpVariableConsumer {
  name: string;
  collectionId: string;
  modeId: string;
  modeName: string;
  resolvedType: 'FLOAT' | 'COLOR' | 'STRING' | 'BOOLEAN';
  /** Native precision; unlike the global token table, colors are not rounded. */
  value: number | string | boolean | { r: number; g: number; b: number; a?: number };
  /** Raw selected-mode value, including a VARIABLE_ALIAS when present.
   * The optional aliasChain corroborates only this selected path. */
  selectedValue: unknown;
  /** Plugin v1.44: selected targets in traversal order, at most 16 edges.
   * Every target includes its own inherited consuming mode and native value.
   * Absent means uncaptured; it never authorizes an alias projection. */
  aliasChain?: Array<Omit<DumpVariableConsumer, 'aliasChain'> & { id: string }>;
}

export interface DumpNode {
  /** Positive blend/smoothing observations for an owned outline and its parent. */
  nativeOutlineGeometry?: {nodeId:string;blendMode:string;cornerSmoothing:number};
  /** REST v1.70 / plugin v1.81: original paired-frame coordinates, including
   * a zero-width parent that ordinary positive localGeometry cannot carry. */
  reflectedHugGeometry?: import('./reflected-hug-geometry.js').ReflectedHugGeometry;
  /** Raw node-to-parent affine observation. Bounds are never substituted for
   * local dimensions. Capturing this does not qualify a rendering transform. */
  localGeometry?: {
    nodeId:string; parentId:string;
    transform:[[number,number,number],[number,number,number]];
    localSize:{width:number;height:number}; parentSize:{width:number;height:number};
  };
  /** Stable identity of a captured component main, local or remote. */
  componentKey?: string;
  /** Explicit outlined-stroke conversion; width is baked into the paths.
   * Source identity is retained without claiming a native centerline. */
  straightVectorSource?: { nodeId: string; networkWidth: number; scaleX: number; canonicalJoin: 'MITER'; canonicalMiterLimit: 4 };
  paintedStrokeSource?: { nodeId: string; strokeWeight: number; representation: 'fixed-outline' };
  /** Plugin v1.57: exact native node identity, including variant rows. The
   * public checker requires these IDs to fetch independent images/content. */
  nodeId?: string;
  /** Plugin v1.56: raw affine bases and containing-frame identity for GROUPs
   * and their immediate children. GROUPs do not own native constraints.
   * Missing/malformed facts must remain unqualified; no CSS projection implied. */
  nativeContainerPlane?: {
    nodeId: string; parentId?: string; containerId?: string; containerType?: string;
    size?: { width?: number; height?: number };
    containerSize?: { width?: number; height?: number };
    relativeTransform?: unknown; absoluteTransform?: unknown;
    containerAbsoluteTransform?: unknown; constraints?: unknown; issue?: string;
  };
  /** Plugin v1.56: visible native IMAGE paints, at their original stack index.
   * Metadata does not mean asset bytes are exported or crop CSS is qualified. */
  imagePaints?: Array<{index: number; imageHash?: unknown; scaleMode?: unknown;
    imageTransform?: unknown; rotation?: unknown; scalingFactor?: unknown;
    opacity?: unknown; blendMode?: unknown; filters?: unknown}>;
  /** REST v1.72 / plugin v1.82: complete raw paint array in source order.
   * This observation does not itself qualify any rendering or mutation. */
  sourceFillStack?: SourceFillStack;
  /** REST v1.73 / plugin v1.83: complete original stroke array, including hidden entries and unresolved aliases; absence is unobserved. */
  sourceStrokeStack?: SourceFillStack;
  /** Positive stroke pattern read; REST's documented omitted empty default is normalized only by that reader. */
  sourceStrokePattern?: {version:1;complete:true;dashes:unknown[];defaulted?:true};
  /** Explicit mask ownership. Sibling order scopes the mask; absence is not
   * evidence that a legacy reader observed this channel. Unknown/missing types
   * remain unknown instead of being defaulted to ALPHA. */
  mask?: { type?: string; stroke?: NonNullable<Part['mask']>['stroke']; paintedStroke?: NonNullable<Part['mask']>['paintedStroke'] };
  /** Native local dimensions and affine basis for a FRAME mask. Absence
   * means uncaptured; an axis-aligned bounding box is not this evidence. */
  maskFramePlane?: {
    nodeId: string; parentId: string;
    size: { width: number; height: number };
    parentSize: { width: number; height: number };
    relativeTransform: number[][];
    parentRelativeTransform: number[][];
  };
  /** The same native proof for a FRAME painted through an earlier sibling mask. */
  maskedFramePlane?: DumpNode['maskFramePlane'];
  /** Retained selection identity. Malformed values must reach validation. */
  selectionIdentity?: unknown;
  name: string;
  /** Plugin v1.42: direct binding variable ID → this node's inherited mode
   * and resolved value. Missing means uncaptured, never the default mode. */
  variableConsumers?: Record<string, DumpVariableConsumer>;
  /** Node type. 'SLOT' (dump v1.5): a NATIVE Figma slot node (Schema 2025) —
   *  captured verbatim where the API exposes it; propose.ts maps it to the
   *  same contract `slot` part the INSTANCE_SWAP spelling maps to, with a
   *  named provenance note (regeneration should reproduce the spelling). */
  type: 'COMPONENT' | 'FRAME' | 'TEXT' | 'INSTANCE' | 'SLOT' | string;
  /** dump v1.14: authoritative realized VARIANT values for a direct child of
   *  a COMPONENT_SET. Keys are preserved verbatim from Figma's component
   *  property API; consumers must not reconstruct this tuple from `name`.
   *  Absence means legacy/not captured, never an empty tuple. */
  variantProperties?: Record<string, string>;
  layout?: DumpLayout;
  /** clipsContent === true on a frame-like node (dump v1.20, additive) — the
   *  canvas fact `core/emit-figma-script.ts` has written from a declared
   *  `overflow-x`/`overflow-y` of hidden|clip since FC-OVERFLOW-CLIP-LOST,
   *  and that NEITHER reader read back: the clip went to the canvas and died
   *  there. Captured ONLY when true, mirroring `layout.wrap` — absence means
   *  the node does not clip, which is CSS's own default (`visible`).
   *
   *  It is NOT inverted into a declared `overflow` by propose-figma, and that
   *  is deliberate: Figma's own FrameNode default for this field is ALSO
   *  true, so a drawn clip and a declared one are byte-identical on the
   *  canvas. Measured on the committed REST fixtures, the true-valued nodes
   *  are a COMPONENT_SET wrapper, a root COMPONENT and an INSTANCE — none of
   *  which declares overflow in its contract, so a blanket inversion would
   *  MINT three facts nobody wrote. The boolean is carried so the fact is
   *  recoverable; deciding which clips were authored is a separate question
   *  than reading them. */
  clipsContent?: true;
  /** Literal corner radius when uniform and nonzero. Bound radii are in `bound`. */
  cornerRadius?: number;
  /** Observed nonuniform TL, TR, BR, BL radii; zero smoothing only. */
  cornerRadii?: [number, number, number, number];
  /** Bound variables: Plugin-API field name → variable name (slash-form),
   *  e.g. { paddingLeft: 'space/inset-x/sm', width: 'size/switch/width' }. */
  bound?: Record<string, string>;
  /** Explicit empty source fill list. Absence is not evidence of emptiness. */
  sourceEmptyFill?: true;
  fill?: DumpPaint;
  /** Exact non-normal source fill, independent of rounded legacy hex/alpha. */
  sourceFillComposition?: SourceFillComposition;
  /** Exact NORMAL peer paint for a mixed-composition occurrence owner. It is
   * not a promotion flag; ordinary NORMAL proposals ignore this additive fact. */
  sourceNormalFillComposition?: SourceFillComposition;
  /** First visible GRADIENT_LINEAR fill (dump v1.16, additive — see
   *  DumpGradient). Carried ALONE, or alongside `fill` when a visible SOLID
   *  sits BELOW it in the paint stack (Figma paints draw bottom-to-top, so
   *  that pair is exactly CSS background-color under background-image). A
   *  gradient hidden under a solid keeps the truncation receipt instead.
   *  Absence in older dumps means not captured, never "no gradient". */
  gradient?: DumpGradient;
  stroke?: DumpPaint;
  /** The ONE literal stroke weight, when all four sides share it. Since dump
   *  v1.34 it is ABSENT on a node whose sides differ (see `strokeWeights`):
   *  such a node has no uniform weight, and the number Figma reports in its
   *  place (REST says 0 for sides [1, 0, 1, 0]; the Plugin API says
   *  `figma.mixed`) is not a drawn fact. */
  strokeWeight?: number;
  /** Per-side literal stroke weights in px (dump v1.34, additive) — written
   *  ONLY when the four sides are not all equal (a header rule drawn top 1 /
   *  right 0 / bottom 1 / left 0), in place of `strokeWeight`, never beside
   *  it: one node carries exactly one of the two spellings, so no consumer
   *  can read a uniform weight AND a per-side one off the same stroke. A
   *  side's 0 is a DRAWN fact here (the designer drew no rule on that side)
   *  and is kept. Inverts to the `border-top-width` / `border-right-width` /
   *  `border-bottom-width` / `border-left-width` literal channels. Bound
   *  per-side weights ride `bound` (strokeTopWeight…) instead. Absence means
   *  not captured (dump ≤ v1.33 receipted it as `stroke-weights-nonuniform`),
   *  never zero. */
  strokeWeights?: { top: number; right: number; bottom: number; left: number };
  /** Where the stroke weight is drawn relative to the node box (dump v1.11,
   *  additive). Captured on EVERY stroke, INSIDE included — an ABSENT field
   *  means "not captured" (dump ≤ v1.10), which is NOT the same fact as
   *  INSIDE and must not be read as one; that conflation is what let
   *  Untitled UI's OUTSIDE Avatar focus ring lower to an inward CSS border
   *  for eight rounds. OUTSIDE inverts to the outline vocabulary, INSIDE to
   *  border, CENTER is refused BY NAME (stroke-align-unsupported). */
  strokeAlign?: 'INSIDE' | 'CENTER' | 'OUTSIDE';
  /** Whether the stroke takes LAYOUT SPACE (dump v1.35, additive) — Figma's
   *  auto-layout `strokesIncludedInLayout`, written ONLY on an auto-layout
   *  frame that draws a visible stroke (the one place the fact changes a
   *  pixel), and then ALWAYS, `false` included. `false` is Figma's default for
   *  a designer-drawn frame: the stroke paints over the padding and the box is
   *  content + padding; `true` is CSS `border` under `box-sizing: border-box`
   *  (the box grows by the weight) and is what every set THIS pipeline
   *  generates reads back as. An ABSENT field means "not captured" (dump
   *  ≤ v1.34), never `false`: those dumps keep lowering to a space-taking
   *  border exactly as they did. Found by the design-led consumer check — the
   *  24 outline variants of a designer's Badge rendered 4px wider, and the
   *  16px-high small one 20px high. Inverts to `Part.strokesIncludedInLayout:
   *  false`. */
  strokesIncludedInLayout?: boolean;
  /** Exact source-owned rectangular stroke input. Unsupported patterns stay absent. */
  rectStrokePattern?: {nodeId:string;weight:number;radius:number;dashes:number[]};
  /** Literal min/max sizing in px (dump v1.4, additive) — carried as
   *  min-width/min-height/max-width/max-height style facts (a drawn
   *  minHeight 44 is a tap-target fact). Bound min/max variables ride
   *  `bound` instead. dump v1.30 omits 0 (Figma's FrameNode default);
   *  propose also ignores a literal 0 so a pre-v1.30 dump cannot mint
   *  `min-width: 0`. Absence in older dumps means not captured (their
   *  captures receipted the channel as min-max-size-unsupported). */
  minWidth?: number;
  minHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
  /** layoutSizingHorizontal === 'FILL' — the canvas projection of both
   *  `layout.grow` (in a row parent) and `align: stretch` (on children of a
   *  column parent); propose.ts disambiguates by parent direction. */
  fillWidth?: boolean;
  /** layoutSizingVertical === 'FILL' (dump v1.31, additive) — the vertical
   *  twin of fillWidth. Under a ROW parent it is the cross-axis STRETCH
   *  (parent `align: stretch` when every eligible sibling fills, else the
   *  part's own `height: 100%` literal under a FIXED-height parent — NAMED
   *  under a HUG parent, where no grammar spelling is exact); under a COLUMN
   *  parent it is `layout.grow`. Absence in older dumps means not captured,
   *  never HUG. */
  fillHeight?: boolean;
  /** EFFECT style identity (dump v1.31, additive): the name (and publish
   *  key) of the EffectStyle this node's effects ride — REST styles.effect
   *  resolved through the response's styles map, Plugin effectStyleId. The
   *  resolved layers still ride `effects`; the identity carries as
   *  provenance in the proposal notes (the same way text.style names a
   *  TextStyle) — there is no effect-style token class to mint into yet. */
  effectStyle?: string;
  effectStyleKey?: string;
  /** Prototype reactions (dump v1.31, additive) — see DumpReaction. Named,
   *  never inverted to events. Producers that only receipt reactions
   *  (dump v1.27 prototype-reactions-unsupported) may omit the field. */
  reactions?: DumpReaction[];
  /** HOST overrides of this INSTANCE's internals (dump v1.31, additive) —
   *  see DumpHostOverride. INSTANCE nodes only. */
  hostOverrides?: DumpHostOverride[];
  /** FIXED INSTANCE_SWAP values on this INSTANCE (dump v1.31, additive) —
   *  see DumpFixedSwap. INSTANCE nodes only. */
  fixedSwaps?: Record<string, DumpFixedSwap>;
  /** What each selected instance of a fixedSwaps property draws here, read from the requested set's own response, by the
   *  property key and the selected instance's `observedInstances` path: a complete drawing only (drawing nodes, no nested
   *  instance or text). A usage observation, never the selected main's API; kept beside fixedSwaps, not inside it. */
  fixedSwapDrawings?: Record<string, Array<{ path: number[]; root: DumpNode }>>;
  /** Auto-layout paint order reversed (dump v1.31, additive): Figma's
   *  itemReverseZIndex. Render-inert unless children overlap; no contract
   *  field (z-index is declared-but-inert in the schema) — NAMED. Captured
   *  only when true. */
  itemReverseZIndex?: true;
  /** Aspect-ratio lock (dump v1.31, additive): Figma's targetAspectRatio
   *  {x, y}. A FRAME part carries it as the declared `aspect-ratio` channel
   *  ("x / y"); an INSTANCE (child-owned box) is NAMED. */
  targetAspectRatio?: { x: number; y: number };
  /** visible === false on the node (dump v1.1, additive). Positive evidence
   *  only: a visibility-bound part hidden in the default variant recovers a
   *  boolean-prop default of false. Absence means visible (REST mapper) or
   *  not captured (dump v1 fixtures) — never inverted into `true`. */
  hidden?: boolean;
  /** NODE opacity 0–1 (dump v1.2, additive) — OMITTED when 1. Distinct from
   *  paint alpha: Eventz disables whole variants with `opacity: 0.4` on the
   *  variant ROOT while the paints stay byte-identical to enabled; dump v1.1
   *  dropped the channel and every surface rendered disabled at full ink.
   *  Absence in older dumps means opaque, a declared limit. */
  opacity?: number;
  /** VISIBLE effects (dump v1.2, additive) — omitted when none. A single
   *  DROP_SHADOW mints as a box-shadow value; everything else is a NAMED
   *  proposal note. Absence in older dumps means not captured. */
  effects?: DumpEffect[];
  /** Decor-shape geometry (dump v1.3, additive — see DumpShape). Absence in
   *  older dumps means not captured, never "no shape". */
  sourceUnboundStroke?: true;
  sourceStrokeWeightBinding?: string;
  instanceStrokeGroup?: {nodeId:string;mainId:string;children:Array<{
    target:NonNullable<DumpHostOverride['solidStrokeTarget']>;shape:DumpShape;stroke:DumpPaint;strokeWeight:number;weightUnbound?:true;sourceStrokeWeightBinding?:string;bound?:DumpNode['bound'];
    sourceNormalStrokeComposition:NonNullable<DumpHostOverride['sourceNormalStrokeComposition']>;variableConsumers?:DumpHostOverride['variableConsumers'];
  }>} ;
  shape?: DumpShape;
  /** ABSOLUTE placement for ALL node types (dump v1.7, additive) — the
   *  center-preserving spelling DumpShape placement uses, captured when the
   *  node is layoutPositioning ABSOLUTE or its parent is not auto-layout
   *  (where every child is placed by x/y). The REST reader carries it since
   *  REST dump v1.44 (before, an out-of-flow FRAME/TEXT/INSTANCE re-entered
   *  the flow on that route — a named capture gap). The proposer carries it
   *  as absolute placement (carryAbsPlacement) or ledgers it by name.
   *  Absence in older dumps means not captured. */
  abs?: {
    x: number;
    y: number;
    right: number;
    bottom: number;
    width: number;
    height: number;
    constraints?: { horizontal: string; vertical: string };
  };
  /** Fixed drawn size of an IN-FLOW box no other channel carries (dump v1.8,
   *  additive): an in-flow child of an AUTO-layout parent that is NOT itself
   *  auto-layout gets no `layout` (needs auto-layout), no `abs` (needs
   *  ABSOLUTE or a non-auto parent), no `shape` (parametric decor only) and
   *  no `bbox` (COMPONENT roots / INSTANCE stubs) — yet its drawn box is a
   *  hard fact when layoutSizing is FIXED. Values come from
   *  absoluteBoundingBox (the DRAWN box — rotation-safe; UUI's tooltip arrow
   *  strip draws 6×16 from a 90°-rotated 16×6 frame). Per-axis: only FIXED
   *  axes carry (a rotated box carries only when BOTH axes are FIXED).
   *  Absence in older dumps means not captured, never "no size". */
  fixedSize?: { width?: number; height?: number };
  /** Authored instance usage sizing inside auto-layout. Local dimensions are
   * recorded only for explicit FIXED axes; bbox is not sizing authority. */
  instanceSizing?: {
    horizontal?: 'FIXED' | 'HUG' | 'FILL'; vertical?: 'FIXED' | 'HUG' | 'FILL';
    width?: number; height?: number;
  };
  /** Rotated auto-layout FRAME local geometry. A captured HUG/FILL extent is
   * an observation, never permission to freeze it into fixed dimensions. */
  nativeFlowGeometry?: {
    nodeId:string;parentId:string;localSize:{width:number;height:number};
    parentSize:{width:number;height:number};relativeTransform:number[][];
    sizing:{horizontal:'FIXED'|'HUG'|'FILL';vertical:'FIXED'|'HUG'|'FILL'};
    primarySizing:string;counterSizing:string;layoutGrow:number;layoutAlign:string;
  };
  /** Observed local geometry, independent of override authority. Transform is
   * relative to the source parent; local size is never an axis-aligned bbox.
   * This witness does not authorize resizing or restyling a linked child. */
  instanceGeometry?: {
    nodeId: string; componentId: string;
    transform: [[number, number, number], [number, number, number]];
    localSize: { width: number; height: number };
  };
  /** Explicit root overrides reported by Figma, independently of HUG/FILL
   * sizing modes. Identity and unrounded LOCAL dimensions are observations,
   * not permission to resize a linked contract. Missing size is not bbox. */
  /** An empty fields array means the override list was observed and the root
   * was unchanged. Absence means authority was not captured. Empty fields alone
   * never authorize dimensions or another explicitly overridden property. A
   * matching mainSize and instanceGeometry can prove a retained default. */
  instanceRootOverrides?: {
    nodeId: string; componentId: string; fields: string[];
    componentKey?: string; componentSetKey?: string;
    localTransform?: number[][];
    localSize?: { width?: number; height?: number };
    /** Independently captured local dimensions of the referenced main. */
    mainSize?: { width?: number; height?: number };
    /** Independently observed main auto-layout padding: top, right, bottom, left. */
    mainPadding?: [number, number, number, number];
  };
  /** First visible SOLID fill found in an INSTANCE's subtree (dump v1.7,
   *  additive) — the stub-paint channel: a child stub with observed geometry
   *  but no paint rendered invisible (field case: Untitled UI Badge's _Dot,
   *  hex 9e77ed). Same {var|hex, alpha?} shape as paints; the node's OWN
   *  `fill` (when present) still wins downstream. Stroke-aware (additive):
   *  when NO subtree node carries a visible SOLID fill (line icons draw
   *  with strokes only — field case: Untitled UI Button's leading circle
   *  icon), the first visible SOLID stroke carries instead, flagged
   *  `{ stroke: true, weight }` so consumers render a border, never a
   *  background; a CIRCULAR stroke source (ELLIPSE node, or a VECTOR whose
   *  network is a pure ring) adds `ellipse: true` — the observed fact that
   *  makes a circular border-radius DERIVABLE (corner radius inside an
   *  instance is otherwise uncaptured) — plus, when the source is verified
   *  CENTERED in the instance, `src` (the source node's own box, px) and
   *  `align` (its strokeAlign) so the ring can render at the DRAWN radius.
   *  Absence in older dumps means not captured, never "no paint". */
  instancePrimaryFill?: DumpPaint & { stroke?: boolean; weight?: number; ellipse?: boolean; src?: number; align?: string };
  /** Actual descendant paint and selected variable context; absent in older captures. */
  instancePrimaryFillBinding?: {
    version: 1; instanceId: string; componentId: string; ownerId: string;
    path: Array<{nodeId: string; index: number}>; channel: 'fill' | 'stroke';
    paintIndex: number; paints: unknown[]; variableId: string; consumer: DumpVariableConsumer;
  };
  /** The node's first visible fill is an IMAGE paint (dump v1.7, additive).
   *  dump v1.9: the STRING form carries the paint's imageHash — the exported
   *  asset's name (<hash>.png, exported by the bridge alongside the dump);
   *  boolean true (v1.7/v1.8 dumps, or a hashless paint) means captured BY
   *  NAME with no exported bytes — consumers render the documented
   *  placeholder gradient. Absence means no image fill or not captured. */
  imageFill?: boolean | string;
  /** Positive observation: TEXT has an explicit paint array with no visible fills. */
  textFillAbsent?: true;
  text?: DumpText;
  /** componentPropertyReferences, property-id suffixes stripped:
   *  characters → TEXT property, mainComponent → INSTANCE_SWAP property,
   *  visible → BOOLEAN property (the "Show X" optional-part convention). */
  propRefs?: Record<string, string>;
  /** For SLOT nodes (dump v1.18, additive): the UNSTRIPPED slotContentId —
   *  the SLOT property's id. Slot identity IS the id (instance content is
   *  stored against it, live probe 2d), so two same-named slots are only
   *  distinguishable here. Absence means an older dump, never "unbound". */
  slotKey?: string;
  /** For INSTANCE nodes: the main component's owning set/component name. */
  instanceOf?: string;
  /** For INSTANCE nodes (dump v1.5, additive): the main COMPONENT's publish
   *  key. Identity that survives renames — the session-linking resolver
   *  matches it against in-scope contracts' anchors. Absence in older dumps
   *  means not captured, never "no key". */
  instanceKey?: string;
  /** For INSTANCE nodes (dump v1.5, additive): the main component's OWNING
   *  COMPONENT_SET publish key (absent when the main component is not in a
   *  set). Matches contracts' bindings.figma.anchors.componentSetKey — checked FIRST
   *  by the resolver; instanceKey is the fallback for setless components. */
  instanceSetKey?: string;
  /** Selection items only: identity read from the actual main/set, not the instance stamp. */
  instanceContractId?: string;
  /** OBSERVED bounding box (dump v1.5, additive; post-layout width/height,
   *  px) on two node classes:
   *  · INSTANCE nodes — dump v1 stops at instance boundaries by design;
   *    this is the honest OBSERVED geometry a child STUB renders (a
   *    correctly-sized box, never invented anatomy).
   *  · variant ROOT (COMPONENT) nodes — when a root axis is drawn FIXED
   *    (primary/counterSizing), the drawn dimension is otherwise
   *    unrecoverable (field case: the CBDS Dialog's per-size fixed widths —
   *    without them the body text never wraps and every variant renders
   *    hundreds of px too wide).
   *  Absence in older dumps means not captured. */
  bbox?: { width: number; height: number };
  /** For INSTANCE nodes: applied component property values (dump v1.1,
   *  additive — the shipped fixtures predate it; propose.ts treats absence
   *  as a declared fidelity limit and never invents the values).
   *  KEYS (dump v1.5): keep their "#id" suffix, the Plugin API's own
   *  spelling — a suffixed string key is a TEXT property with certainty
   *  (promoteBaseInstanceCaptures' rule); v1.1–v1.4 producers stripped the
   *  suffix, so bare string keys stay VARIANT/TEXT-ambiguous. Consumers
   *  split on '#' for the property NAME either way. */
  componentProperties?: Record<string, string | boolean>;
  // dump v1.31 NOTE: the REST route copies a SLOT-typed property value
  // through as the API's own `{ guid: … }` OBJECT (it is a slot-content node
  // reference, not a value). The type above is the carriable grammar; the
  // proposer strips any non-scalar value BY NAME before it can reach the
  // contract schema (Phase 2 exam: Card Grid refused whole-set on one such
  // value). Producers should prefer omitting SLOT-typed values.
  /** For INSTANCE nodes (dump v1.10): the characters this HOST set on the
   *  instance's text descendants, keyed by the overridden node's NAME PATH
   *  inside the instance ("Content/Text"). Source: InstanceNode.overrides
   *  filtered to 'characters' — Figma's own record, not a computed diff
   *  (since dump v1.31 the REST route reads the same record off
   *  `overrides[]` against the returned instance subtree).
   *  The channel exists because a child component with NO TEXT property has
   *  nowhere else to carry a per-usage label: `componentProperties` is empty
   *  of it by construction. Absence = no override observed (or a pre-v1.10
   *  producer); consumers never invent text from it. */
  textOverrides?: Record<string, string>;
  /** Identity of each captured character override. Name paths alone cannot
   * authorize edits to a generated child. Absent on legacy captures. */
  textOverrideTargets?: Record<string, NonNullable<DumpHostOverride['solidFillTarget']>>;
  /** GRID-cell placement (dump v1.17, additive) — captured on every IN-FLOW
   *  child of a MANUAL GRID parent: 0-based anchors
   *  (gridRowAnchorIndex/gridColumnAnchorIndex — read-only getters, P3),
   *  spans only when > 1 (gridRowSpan/gridColumnSpan), aligns only when not
   *  AUTO (gridChildHorizontalAlign/gridChildVerticalAlign — the API's own
   *  MIN | CENTER | MAX spelling; P3/P4: STRETCH and BASELINE do not exist).
   *  GATED on layoutPositioning !== 'ABSOLUTE' (P13 quirk: absolute children
   *  still report anchors 0,0 — reading them would invent a placement).
   *  Absent under ROW_AUTO_FLOW (placement fact = child order, P5) and on
   *  pre-v1.17 dumps (not captured, never "cell 0,0"). */
  cell?: {
    row: number;
    column: number;
    rowSpan?: number;
    columnSpan?: number;
    alignX?: 'MIN' | 'CENTER' | 'MAX';
    alignY?: 'MIN' | 'CENTER' | 'MAX';
  };
  /** REST observed-instance content. A bounded FRAME/TEXT/GROUP subtree from
   * this usage, with the instance root represented as a FRAME. It is not the
   * main component, its complete API, or evidence of an unobserved variant.
   * Readers must check every observed use before sharing a static fallback. */
  instanceContent?: { root: DumpNode; propertyTypes: Record<string, string> };
  /** REST drawing of a swap-bound instance at this usage, mapped as a FRAME
   * (drawing nodes only). A usage fact, never the selected main or its API. */
  instanceSwapContent?: { root: DumpNode };
  /** Captured caller occurrence; never the remote main or its full API. */
  instanceComposition?: {
    source: {nodeId:string;componentId:string;key:string};
    applied: Record<string,string|boolean>;
    root: DumpNode;
  };
  /** Opt-in: the same captured occurrence where the drawn subtree holds nested instances (each drawn as a FRAME). */
  instanceNestedComposition?: DumpNode['instanceComposition'];
  /** Fully observed vector appearance at this usage; never a remote main API. */
  instanceVectorContent?: {
    source: Array<{nodeId:string;componentId:string;key:string}>;
    shape: DumpShape;
    paint: DumpPaint;
  };
  /** Complete observed native occurrence internals, not caller assignment authority.
   * Only the explicit _occurrences channel uses this witness. */
  instanceSlotObservation?: DumpInstanceSlotObservation;
  children?: DumpNode[];
}

/** One INSTANCE_SWAP preferred value (dump v1.5) — the component (or set)
 *  publish key the design names as preferred slot content. Keys resolve
 *  through in-scope contracts' anchors (componentSetKey / component key) into
 *  slot `accepts`; unresolvable keys stay NAMED notes, never guessed ids. */
export interface DumpPreferredValue {
  type: 'COMPONENT' | 'COMPONENT_SET' | string;
  key: string;
}

/** dump v1.14: the full set-level component property definition. Property
 *  keys are preserved verbatim, including Figma's `#…` identity suffixes.
 *  Keeping the discriminated shape lets exact-projection validation compare
 *  the authoritative axis inventory against every realized row before any
 *  name normalization or semantic state/theme promotion occurs. */
export type DumpPropertyDefinition =
  | {
      type: 'VARIANT';
      defaultValue: string;
      variantOptions: string[];
    }
  | {
      type: 'BOOLEAN';
      defaultValue: boolean;
    }
  | {
      type: 'TEXT';
      defaultValue: string;
    }
  | {
      type: 'INSTANCE_SWAP';
      defaultValue: string;
      /** Carried AS RETURNED — `[]` is a canvas fact (an unconstrained
       *  swap), absence means the producer did not capture the list. */
      preferredValues?: DumpPreferredValue[];
    }
  | {
      type: 'SLOT';
      /** Optional since the Phase 2 exam (2026-08-22): REST returns a SLOT
       *  definition's defaultValue as a `{ guid }` node reference (-1/-1 =
       *  no default content), which the mapper omits rather than invents. */
      defaultValue?: string;
      /** Carried AS RETURNED — `[]` is a canvas fact (an unconstrained
       *  slot), absence means the producer did not capture the list. */
      preferredValues?: DumpPreferredValue[];
      description?: string;
      slotSettings?: Record<string, unknown>;
    };

/** Plugin 1.45 raw multi-collection template evidence. Nothing is resolved
 * through an invented cross-collection default or discarded as unused. */
export interface DumpTemplateVariableGraph {
  version: 1;
  fileKey: string;
  collections: Array<{ id: string; key: string; name: string; remote: boolean; defaultModeId: string;
    modes: Array<{ modeId: string; name: string }>; variableIds: string[] }>;
  variables: Array<{ id: string; key: string; name: string; collectionId: string; resolvedType: string;
    remote: boolean; scopes: string[]; valuesByMode: Record<string, unknown> }>;
  consumers: Array<{ nodeId: string; variantName: string; specPath: number[];
    explicitVariableModes: Record<string, string>; resolvedVariableModes: Record<string, string> }>;
}

export interface DumpSet {
  /** Storage alias for distinct observed remote mains sharing a source name/key. */
  captureAlias?: {sourceName:string;nodeId:string};
  /** Detached readable definition; capture location grants no library ownership. */
  detachedSnapshot?: {kind:'detached-main-snapshot';captureFileKey:string;componentKey:string;nodeId:string;lookup:{nodeId:string;componentKey:string}};
  /** Readable remote main observed in a consuming file. This does not grant
   * original-library ownership or establish unseen remote variants. */
  remoteSnapshot?: {kind:'remote-main-snapshot';captureFileKey:string;componentKey:string;nodeId:string} | {kind:'remote-set-snapshot';captureFileKey:string;componentKey:string;nodeId:string;variants:Array<{nodeId:string;componentKey:string;values:Record<string,string>}>};
  /** Retained API, corroborated against all native relationship nodes. */
  selectionApi?: unknown;
  setName: string;
  type: 'COMPONENT_SET' | 'COMPONENT';
  /** Set-level anchors (dump v1.1, additive). */
  nodeId?: string;
  key?: string;
  /** The set's own description (dump v1.32, additive) — the DESIGNER'S words
   *  (REST: components/componentSets response metadata; Plugin:
   *  node.description). Absent when empty or when the producer predates
   *  v1.32 — absence means not captured, never "no description". */
  description?: string;
  /** Figma documentation links on the set (dump v1.32, additive) — the same
   *  two sources. Absent when empty or pre-v1.32. */
  documentationLinks?: Array<{ uri: string }>;
  /** Full, verbatim component-property definitions (dump v1.14, additive).
   *  New exact consumers prefer this field. Absence means the producer did
   *  not capture structured metadata, so exactness is unverified. */
  propertyDefinitions?: Record<string, DumpPropertyDefinition>;
  /** The emitter's DECLARED sparse State-preview matrix (dump v1.21,
   *  additive), read from `ds_contracts/statePreviewAxis` on the set. A
   *  bindings.figma.statePreviews set draws Cartesian(axes)×{Default} PLUS one row per
   *  state per primary value, so without this the exact reader held it to a
   *  full cartesian and refused sets this repo itself drew. Absence means the
   *  set was not drawn by this pipeline (or predates v1.21) and the full
   *  cartesian remains the expectation. */
  /** The contract's declared semantics (dump v1.24, additive), read from
   *  `ds_contracts/semantics` on the set. Figma draws no element/role/ARIA, so
   *  without this the reader guesses from a name/axis table — and a guess can
   *  be WRONG, not merely absent. Absence means the set was not drawn by this
   *  pipeline (or predates v1.24), which is when the inference is correct. */
  semantics?: { element?: string; role?: string };
  /** Figma property name → the contract's prop name (dump v1.25, additive).
   *  The canvas carries only the design-facing spelling ("Content"), so
   *  without this the reader canonicalises it and a contract's `children`
   *  returns as `content`. Absence means the set was not drawn by this
   *  pipeline (or predates v1.25). */
  propNames?: Record<string, string>;
  /** The contract id this pipeline stamped (dump v1.26, additive), read from
   *  `ds_contracts/contractId` on the set. Without it the reader slugs the
   *  drawn set name and a pipeline-drawn Flowbite Alert returns as
   *  `ds.alert-flowbite-alert`. Absence means the set was not drawn by this
   *  pipeline (or predates v1.26). */
  contractId?: string;
  /** The emit specHash this pipeline stamped (dump v1.28, additive), read from
   *  `ds_contracts/specHash` on the set. Without it a live dump cannot say
   *  whether the set matches the current engine. Absence means the set was
   *  not drawn by this pipeline (or predates v1.28). */
  specHash?: string;
  /** The authored contract version this pipeline stamped (dump v1.29,
   *  additive), read from `ds_contracts/version`. Without it propose invents
   *  `0.1.0`. Absence means the set was not drawn by this pipeline (or
   *  predates v1.29). */
  version?: string;
  /** Shared plugin-data omission declaration. Kept unknown deliberately:
   * malformed metadata must reach the proposal refusal, not disappear. */
  unsetVariantAxes?: unknown;
  /** Typed code API mappings; malformed metadata remains visible to readers. */
  codeValueAxes?: unknown;
  /** Raw positive domain stamp, never authority without an independent contract. */
  drawnVariants?: unknown;
  /** Compiler-owned root content container; preserve even malformed metadata. */
  rootSlot?: unknown;
  /** Complete raw graph captured independently; inverse validation is required. */
  templateVariableGraph?: DumpTemplateVariableGraph;
  statePreviewAxis?: {
    axis: string;
    default: string;
    states: string[];
    primary: string | null;
    pinned: Record<string, string>;
    /** Explicit non-default rows in Figma labels; validated against the observed domain. */
    rows?: Record<string,string>[];
  };
  /** INSTANCE_SWAP property definitions' preferredValues (dump v1.5,
   *  additive), keyed by property name with the "#id" suffix stripped —
   *  the same spelling propRefs.mainComponent carries. Absence in older
   *  dumps means not captured (their proposals note "author `accepts`
   *  manually"), never "no preferred values". */
  swapPreferredValues?: Record<string, DumpPreferredValue[]>;
  /** SLOT property `description` strings (dump v1.18, additive), keyed by
   *  suffix-stripped property name. Figma cannot enforce `min`/`max`/
   *  `required`/`acceptsMode: "restrict"`, so the emitter writes them here in
   *  words — the description is the only carriage, which makes reading it the
   *  only way propose can NAME the limit rather than lose it. */
  slotDescriptions?: Record<string, string>;
  /** BOOLEAN property definitions' defaultValues (dump v1.5, additive),
   *  keyed by suffix-stripped property name. The one property default the
   *  variants alone cannot recover (TEXT defaults ride characters, VARIANT
   *  defaults ride canvas order): a visibility-bound part's boolean prop
   *  default comes from HERE as captured evidence — field case: Eventz
   *  Button hasStartIcon/hasEndIcon default true, previously "default not
   *  recoverable, review". Absence in older dumps means not captured. */
  boolDefaults?: Record<string, boolean>;
  /** Each variant's node tree. Variant names carry the axes
   *  ("Variant=Info", "Value=Off, Size=Sm"); a standalone COMPONENT has a
   *  single entry named after the component. Order is the canvas order —
   *  the first variant is the set's default variant. */
  variants: DumpNode[];
}

/** One capture-side degradation receipt (dump v1.2) — the plugin dump's
 *  mirror of extract/figma/rest/map.ts MapDegradation: every channel the
 *  capture reads but cannot carry is NAMED, never dropped silently.
 *  dump v1.27 adds `prototype-reactions-unsupported` for CHANGE_TO /
 *  ON_HOVER / ON_PRESS wiring (not inverted into `onClick`).
 *  dump v1.31 adds, on both producers: `variable-unresolved` for an effect
 *  channel alias the producer could not name (effects[i].<channel>),
 *  `effect-style-unresolved` (an effect style id with no name),
 *  `host-override-unlocated` (an overrides[] id the instance subtree does
 *  not contain) beside the plugin's `text-override-*` family, which the REST
 *  route now raises too. */
export interface DumpDegradation {
  code: string;
  /** setName:variant/child/… — same spelling as propose.ts note paths. */
  nodePath: string;
  message: string;
}

/** One captured variable (dump v1.4) — the resolved value for the consuming
 *  mode plus the Plugin API's resolvedType. COLOR values are '#rrggbb' (or
 *  8-digit '#rrggbbaa'); FLOAT values are raw numbers (the consumer decides
 *  px vs unitless from usage — opacity-bound variables are unitless).
 *  STRING/BOOLEAN variables are carried for completeness but are not
 *  registrable as CSS custom properties (named receipt downstream). */
export interface DumpVariable {
  type: 'COLOR' | 'FLOAT' | 'STRING' | 'BOOLEAN' | string;
  value: string | number | boolean;
  /** Per-mode resolved values, keyed by MODE NAME (dump v1.6, additive) —
   *  captured only when the variable's collection has more than one mode.
   *  The consuming mode's value stays `value` (v1.4 shape); the captured-
   *  token layer projects `modes` as per-mode token trees (the repo's own
   *  tokens/modes/*.tokens.json shape) so a §3-promoted theme axis resolves
   *  per mode instead of losing the non-default modes. Absence in older
   *  dumps means not captured, never "single-mode". */
  modes?: Record<string, string | number | boolean>;
}

/** Plugin v1.58: original native bitmap bytes, deduplicated by imageHash.
 * No cropped/node raster or consumer equivalence is implied. */
export type DumpImageAsset = {
  imageHash: string;
  mimeType: 'image/png' | 'image/jpeg' | 'image/gif' | 'image/webp';
  byteLength: number;
  base64: string;
} | {imageHash: string; refused: string};

/** Observed native owner/main/slot relationships; none classifies assignment. */
export interface DumpInstanceSlotObservation {
  instanceId: string;
  mainComponentId: string;
  mainComponentKey: string;
  ownerId: string;
  ownerType: 'COMPONENT_SET' | 'COMPONENT';
  ownerKey: string;
  componentProperties: Record<string, unknown>;
  overrides: unknown;
  propertyDefinitions: Record<string, unknown>;
  slots: Array<{
    propertyId: string;
    mainSlotNodeId: string;
    occurrenceSlotNodeId: string;
    mainChildNodeIds: string[];
    occurrenceChildNodeIds: string[];
    mainLimitViolations?: unknown;
    occurrenceLimitViolations?: unknown;
    assignmentDisposition: { status: 'unsupported'; code: 'caller-slot-assignment-disposition-unobserved' };
  }>;
}

/** A full observed usage tree, never a reusable main or source-owned API.
 * INSTANCE children preserve inherited chrome too. Their presence does not
 * authorize routing them into a child slot or modifying that main. */
export interface DumpCallerOccurrence {
  source: { fileKey: string; nodeId: string; type: 'FRAME' | 'GROUP' | 'INSTANCE' };
  ancestry: Array<{nodeId: string; type: string; visible?: boolean;
    explicitVariableModes?: unknown; resolvedVariableModes?: unknown}>;
  root: DumpNode;
  requiredMains: Array<{componentId: string; componentKey: string;
    ownerId: string; ownerType: 'COMPONENT_SET' | 'COMPONENT'; ownerKey: string}>;
  lowering: {status: 'unsupported'; code: 'caller-occurrence-lowering-unimplemented'};
}

export interface DumpCallerOccurrences {
  version: 1;
  requested: string[];
  roots: DumpCallerOccurrence[];
  /** Complete, bounded dependencies were serialized; no assignment authority. */
  dependencyInventory: 'complete';
}

export interface DumpFile {
  /** `dumpVersion` (dump v1.5, additive): producers that capture the FULL
   *  v1.5 surface stamp '1.5' here. Consumers use it as POSITIVE evidence
   *  for channels whose absence is ambiguous in older dumps — e.g. a
   *  visibility-bound node NOT hidden in the default variant recovers a
   *  boolean default of true only when the producer is known to capture
   *  `hidden` (absent marker → absence stays "not captured"). */
  _provenance?: {
    fileKey?: string | null;
    extractedAt?: string | number;
    note?: string;
    dumpVersion?: string;
    /** READ-LIMIT receipts (REST route, 2026-08-03): channels this dump's
     *  PRODUCER cannot capture, one human-readable entry each. Stamped by
     *  extract/figma/rest/map.ts; the propose pass surfaces them as a named
     *  note so "absent from the dump" and "absent from the design" stay
     *  different facts. Absent on plugin dumps (full capture) and on
     *  hand-authored fixtures — absence adds no note, so committed corpora
     *  are byte-stable. */
    captureGaps?: string[];
    /** The reader's request could have returned `ds_contracts/*` stamps (REST:
     *  the fetch layer asked for `plugin_data=shared` and says so). Written
     *  only as `true`; absent = not established, never false-by-default
     *  evidence that a set is designer-drawn. */
    stampsObservable?: true;
    /** The variables channel's own receipt (REST route, Phase 2 exam
     *  2026-08-22): what `/v1/files/:key/variables/local` answered, or WHY it
     *  did not — `cause` is `scope` (the token lacks `file_variables:read`,
     *  user-fixable: `fix` says how), `unknown` (a refusal naming no scope —
     *  plan tier UNVERIFIED), `network`, or `not-fetched`. Absent on plugin
     *  dumps (the Plugin API resolves names on every plan). */
    variables?:
      | {
          status: 'resolved';
          count: number;
          collections: number;
          modeSource: string;
        }
      | {
          status: 'unavailable';
          cause: 'scope' | 'unknown' | 'network' | 'not-fetched';
          httpStatus?: number;
          message: string;
          fix: string | null;
        };
    /** The REST import's dependency closure (docs/23 §D.43): the sets the
     *  caller requested, the same-file sets followed from their instances,
     *  and every reference that could not be followed with its reason.
     *  Absent when no closure ran (`--no-closure`, plugin dumps, fixtures). */
    closure?: import('./rest/closure.js').DumpClosure;
    /** Native usage drawing visibility, including hidden ancestor authority. */
    nativeInstanceVisibility?: Array<{
      nodeId: string;
      ancestry: Array<{nodeId:string;type:string;visible?:boolean}>;
      effectiveVisible: boolean;
    }>;
  };
  /** dump v1.2, additive — absent in older dumps (their captures were run
   *  before the channel existed; absence means "not receipted", not clean).
   *  Written by BOTH producers since the Phase 2 exam: dump.plugin.js and
   *  the REST mapper (its MapReport rows, field folded into the message). */
  _degradations?: DumpDegradation[];
  /** dump v1.4, additive — every variable the capture resolved a binding
   *  through, keyed by its slash-form name, with the resolved value for the
   *  consuming mode. Absent in older dumps (names-only capture) and in REST
   *  dumps whose token lacked `file_variables:read` (the mapper writes it
   *  when the variables endpoint answered — `_provenance.variables` names
   *  which; value-only minting stays the degraded route otherwise). */
  _variables?: Record<string, DumpVariable>;
  /** Original bytes or a named read/format/budget refusal, never a placeholder. */
  _imageAssets?: Record<string, DumpImageAsset>;
  /** Explicit observed usages; has no variants field and is not a DumpSet. */
  _occurrences?: DumpCallerOccurrences;
  [setName: string]: DumpSet | DumpFile['_provenance'] | DumpDegradation[] | Record<string, DumpVariable> | Record<string, DumpImageAsset> | DumpCallerOccurrences | undefined;
}

export const isDumpSet = (v: unknown): v is DumpSet =>
  typeof v === 'object' && v !== null && 'variants' in (v as Record<string, unknown>);
