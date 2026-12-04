import {nativeDisclosureStamp,disclosureCanvas,nativeDisclosureRetirementGuard} from './figma-native-disclosure.js';
import {nativeTextInputStamp,nativeTextInputRetirementGuard} from './figma-native-text-input.js';
import {compileNativeFillStack,NATIVE_FILL_STACK_RUNTIME,type NativeFillStack} from './native-fill-stack.js';
import {inheritedNestedDrawingInk} from './nested-drawing-ink.js';
import {resolveFillStack} from '../packages/schema/src/fill-stack.js';
import {independentIntrinsicHeight} from './independent-intrinsic-height.js';
import {scalarTextSizeInput} from '../packages/schema/src/scalar-text-size-input.js';
import {nativeTextSizeTarget,mapNativeTextSizes,NATIVE_SCALAR_TEXT_SIZE_FUNCTION,type NativeTextSize} from './native-scalar-text-size.js';
import {resolveLineBox,resolveTextBaseline,resolveTextByCombination,resolveTextWrap} from '../scripts/contract-schema.js';
import {outsideStrokeIssues} from '../scripts/contract-schema.js';
import {refuseVectorStrokeSurface} from '../scripts/contract-schema.js';
import {validateStructuralAvailability, resolveAvailability, assertAvailableVisibilityTarget} from '../scripts/contract-schema.js';
import {nativeLiteralTextBox,NATIVE_LITERAL_TEXT_BOX_RUNTIME} from './native-text-box.js';
import {NATIVE_FONT_NAME_EXACT_RUNTIME} from './native-font-profile.js';
import {mapNativeTextAppearances,attachNativeAuthoredTextAppearance,NATIVE_EXPLICIT_TEXT_AXIS_RUNTIME,NATIVE_AUTHORED_TEXT_OVERRIDE_RUNTIME,NATIVE_AUTHORED_TEXT_APPEARANCE_FUNCTIONS,type NativeScalarTextRecipe,type NativeAuthoredTextRecipes,type NativeAuthoredTextInstanceRecipe} from './native-text-appearance.js';
import type {QualifiedTextAppearance} from './source-text-appearance-control.js';
import {mapNativeImageArguments,NATIVE_IMAGE_CONTROL_RUNTIME} from './native-image-control.js';
import {solidFillPartTokenError,solidFillPartBindingPlan} from './solid-fill-binding-tokens.js';
import {statePresenceRows,type PresenceState} from './state-presence.js';
import {nativeImageFill,NATIVE_IMAGE_FILL_RUNTIME,type NativeImageFill} from './native-image-fill.js';
import {textStateProp,textStateTarget} from '../packages/core/src/text-state-target.js';
import {callerContentGroups} from '../scripts/contract-schema.js';
import { capturedStyleLineHeight, sameStyleLineHeight, type StyleLineHeight } from './text-style-line-height.js';
import {planInstancePropertyAmend,INSTANCE_PROPERTY_AMEND_RUNTIME,type InstancePropertyAmend} from './native-instance-property-amend.js';
import {instanceInsideStrokeTokenErrors,resolvedInstanceInsideStroke} from '../packages/core/src/instance-inside-stroke.js';
import {resolveBooleanArguments} from './component-boolean-arguments.js';
import {instanceAffineTokenErrors} from '../packages/core/src/instance-affine-tokens.js';
import {allocateInstanceAffine,type InstanceAffineAllocation} from '../scripts/contract-schema.js';
import {resolvePresence, defaultSlotFamilyIssue, slotsOf} from '../scripts/contract-schema.js';
import {instanceRootValue,instanceRootColor} from '../scripts/contract-schema.js';
import {planSolidFillBindingTokens} from './solid-fill-binding-tokens.js';
import {SOLID_FILL_COMPOSITION_NATIVE_RUNTIME,BOUND_SOLID_FILL_LAYER_NATIVE_RUNTIME} from './solid-fill-composition-native.js';
import {solidFillCompositionRules} from '../packages/core/src/css.js';
import {solidFillCompositionPaint, resolveSolidFillComposition, resolveSolidFillToken} from '@ds-contracts/schema';
import {normalizeAbsoluteGeometry, resolveNativeAbsoluteGeometry} from '@ds-contracts/schema';
import { strokedPathNativeData } from './stroked-path-native.js';
import {contractDependencyEdges, resolveAbsoluteGeometry, resolveComponentPlacement} from '../scripts/contract-schema.js';
import { lowerNativeFilledPath } from './native-filled-path.js';
import { ROOT_CONTENT_EMPTY_WIDTH_SEED } from './native-float32.js';
import { figmaSelectionApi, type FigmaSelectionApi, type SelectionIdentity } from './figma-selection-api.js';
import { compiledBorderInsets, lowerAbsoluteInsets } from './absolute-box.js';
import { selectedSampleKey, selectionErrors } from '../packages/core/src/selection.js';
import { lowerPaddingBoxBackground } from './figma-background-clip.js';
import { materializeFlowRows, type GridFlowRows } from './grid-flow-rows.js';
import { prepareNativeContractComparison, nativeContractComparisonRuntime, type NativeContractComparisonInput, type NativeContractSampleIdentity } from './native-contract-comparison.js';
import { buttonStamp, buttonRetirementGuard, type ButtonStamp } from './figma-button-behavior.js';
import {nativeButtonStamp,nativeButtonRetirementGuard,type NativeButtonStamp} from './figma-native-button.js';
import {nativeDisabledDrawing} from './figma-native-button-drawing.js';
import {checkableStamp,checkableRetirementGuard} from './figma-checkable-behavior.js';
import { codeValueAxes, type CodeValueAxes } from './figma-code-values.js';
import { componentLookupValue } from './code-values.js';
import { prepareNativePreparedLibraryComponent, type NativePreparedLibrarySource } from './native-prepared-library.js';
import { layeredNativeTokenModes } from './layered-native-token-modes.js';
import { prepareNativeContractDraft, type NativeContractDraftSource, type NativeContractPartIdentity } from './native-contract-draft.js';
/**
 * Contract → Figma sync-script text — the PURE core of scripts/generate-figma.ts.
 *
 * Everything here is string-in/string-out: token trees + icon assets +
 * contracts in, deterministic Figma Plugin API script TEXT out. No node:*
 * imports — this module runs unchanged in a browser (core/index.ts,
 * npm run core:browser-check). The CLI shell (scripts/generate-figma.ts)
 * owns file discovery and writes into figma-sync/; its output is
 * byte-guarded by evals/golden.json.
 *
 * The emitted scripts are TRANSPORT-AGNOSTIC: they run unchanged through
 * any tool that executes Plugin API JS in the file — the Figma MCP's
 * `use_figma`, or figma-console-mcp's `figma_execute`.
 *
 *   tokens script       variables (collections, modes, aliases, scopes,
 *                       codeSyntax) — unchanged from v1
 *   component script    one component (set) per contract. v2 compiles each
 *                       contract's anatomy tree into a NODE SPEC executed by
 *                       a generic runtime: nested auto-layout frames, fixed
 *                       instances of dependency contracts, TEXT-bound content
 *                       parts, and slots (NATIVE Figma SlotNodes minted by
 *                       `component.createSlot()`, unified to ONE set-level
 *                       SLOT property; `accepts` → preferredValues; optional
 *                       slots get a "Show X" BOOLEAN).
 *
 * Fidelity scope (deliberate, documented in docs/05 + docs/08):
 * - fontSize/family/weight are not variable-bindable → set numerically from
 *   resolved token values (weight → Inter style name).
 * - Interaction states are CSS concerns; not represented in Figma.
 * - Slots are NATIVE (Figma Schema 2025, pinned by docs/research/
 *   native-slots-proposal.md against the receipts in slots-recon-probes.md).
 *   `accepts` maps to the SLOT property's `preferredValues` — a picker hint,
 *   never enforcement — plus a `description` naming what the API cannot
 *   express (`min`/`max`/`required`/`acceptsMode: "restrict"`). GRID inside a
 *   slot and slot-in-slot are REFUSED BY NAME at compile.
 */
import {
  DECLARED_CHANNELS,
  absentVariantAxes,
  absentVariantKey,
  absentVariantKeys,
  drawnVariantIssues,
  channelDraws,
  TOKEN_CHANNELS,
  gridAxisSizing,
  STATE_PREVIEW_DEFAULT,
  STATE_PREVIEW_PROPERTY,
  isNativeCheckablePart,
  pascal,
  resolveLayout,
  resolveLiterals,
  resolveTokens,
  strokedPathDimensionOk,
  slotFigmaProperty,
  slotVisibilityProperty,
  statePreviewLabel,
  statePreviewSubstProps,
  withStateSegment,
  baseTwinName,
  sortByDependencies,
  walkAnatomy,
  type ComponentRef,
  type Contract,
  type Part,
  type Prop,
  PropSchema,
  omittedCodeBindingConflicts,
} from '../scripts/contract-schema.js';
import { flattenTokens, aliasTarget, px, pxOrNull, type TokenEntry, type TokenTreeInput } from './tokens.js';
import { guardedValueUpsertRuntime, ownedCollectionPruneRuntime, okColorToRgba } from './token-set.js';
import { refuseRetainedRuntime } from '../packages/core/src/runtime-emission.js';
import { FINGERPRINT_SRC, FINGERPRINT_VERSION } from './canvas-fingerprint.js';
import { SNAPSHOT_STORAGE_SRC } from './canvas-snapshot-storage.js';
import { isMultiRoot, topRoots, validateContract } from './emit-react.js';
import { checkRequiredFacts, type Posture } from './required-facts.js';
import { canonicalJson, revisionOf } from './contract-provenance.js';
import {intrinsicAbsoluteRight,mapNativeIntrinsicPlacements,nativeIntrinsicPlacementTarget,NATIVE_INTRINSIC_PLACEMENT_RUNTIME,type NativeIntrinsicPlacements} from './native-intrinsic-placement.js';
import {
  resolveNativeSourceProjection,
  type NativeSourcePartIdentity,
  type NativeSourceProjectionContext,
} from './native-source-projection.js';
import { prepareNativeSourceWrite, wrapNativeSourceWrite, type NativeSourceWriteContext } from './native-source-write.js';
import {applyNativeObservedLayout, checkNativeObservedLayout, type NativeObservedLayoutContext} from './native-observed-layout.js';
import { planNativeRootTextTemplateGraph, type NativeRootTextTemplateGraphInput } from './native-root-text-template-graph.js';
import { prepareNativeSourceComparisons, NATIVE_COMPARISONS_RUNTIME, type NativeSourceSampleIdentity } from './native-source-comparisons.js';


/** A2 grid: a compiled track — the Plugin API's own structured spelling
 *  (P2: gridRow/ColumnSizes entries are {type:'FIXED'|'FLEX'|'HUG', value}).
 *  HUG carries value 1, matching the API's readback noise (P2b). */
export interface GridTrackSpec {
  type: 'FIXED' | 'FLEX' | 'HUG';
  value: number;
}

export interface LayoutSpec {
  mode: 'HORIZONTAL' | 'VERTICAL' | 'GRID';
  primary: 'MIN' | 'CENTER' | 'MAX' | 'SPACE_BETWEEN';
  /** BASELINE is native, but ONLY on HORIZONTAL auto-layout — Figma throws on
   *  a VERTICAL frame. `layoutSpec` never produces it under mode VERTICAL. */
  counter: 'MIN' | 'CENTER' | 'MAX' | 'BASELINE';
  stretchChildren?: boolean;
  /** v15 (S4/matrix a.8): flex-wrap: wrap → layoutWrap 'WRAP' (native). */
  wrap?: boolean;
  /** A2 grid (G1/G5/G6): the declared tracks, both gaps (compile-resolved to
   *  px), and the bounded auto-flow. Present exactly when mode is 'GRID'.
   *  Under flow, `rows` holds the EMITTER-DECLARED explicit tracks —
   *  ceil(children/columns) × {FLEX,1} — because the API under-reports
   *  implicit rows (P9); the contract never relies on implicit tracks. */
  grid?: {
    rows: GridTrackSpec[];
    columns: GridTrackSpec[];
    rowGap: number;
    columnGap: number;
    flow?: 'ROW_AUTO_FLOW';
    flowRows?: GridFlowRows;
    /** G8 (2026-08-08) — an INTRINSICALLY SIZED axis: the contract's
     *  `literals.width/height: "fit-content"` lowered to the canvas's
     *  layoutSizing{Horizontal,Vertical} = 'HUG'. `primary/counterAxisSizingMode`
     *  are INERT on a GRID frame (GP1b/GP8: they read back HUG while the frame
     *  stays its FIXED size), so this is the ONLY faithful spelling — and it is
     *  written LAST, after resize and after every child, because a later
     *  `resize()` of a hugged axis silently reverts both the sizing mode and the
     *  track list (GP4b). The schema refuses it on an axis carrying an {fr}
     *  track (`grid-hug-flex-axis`, GP1/GP5/GP12), so it can never destroy one. */
    hugWidth?: true;
    hugHeight?: true;
  };
}

type ResolvedShape<T> = T extends unknown ? Omit<T, 'pathsByProp' | 'arcByCombination'> : never;

export interface NodeSpec {
  /** Compiler-derived intrinsic anchor and identity; coordinates never come from metadata. */
  intrinsicAbsolute?: true;
  intrinsicPlacementTarget?: string;
  instanceIntrinsicPlacements?: NativeIntrinsicPlacements;
  /** Native responsive ratio, seeded from an independently known width. */
  nativeAspectRatio?: number;
  /** Draft resolved per-fill paint; public writing remains refused. */
  solidFillComposition?: ReturnType<typeof solidFillCompositionPaint>;
  /** Internal qualified token receiver; ordinary public compilation refuses. */
  solidFillCompositionToken?: string;
  mask?: NonNullable<Part['mask']>;
  type: 'root' | 'frame' | 'text' | 'instance' | 'slot' | 'svg' | 'shape';
  backgroundClip?: 'padding-box';
  /** Synthetic, independently verified paint plane; not a content/API part. */
  backgroundPaint?: {inset:number;radius:number};
  /** Qualified in-flow padding-box frame around an empty native root SLOT. */
  rootSlotFlow?: {inset:number;radius:number};
  /** Round 4: intrinsic glyph size for svg specs (contract icon.size). */
  iconSize?: number;
  name: string;
  /** Private compile-only source identity; never inferred from a layer name. */
  selectionIdentity?: SelectionIdentity;
  nativeSourcePart?: NativeSourcePartIdentity;
  nativeContractPart?: NativeContractPartIdentity;
  /** Authenticated filled-path drawing area and its unresized native ink. */
  nativePathViewport?: true;
  nativePathInk?: true;
  nativeMaskPath?: true;
  nativePaintedStrokeMask?: true;
  nativePathScale?: true;
  pathParentViewport?: { width: number; height: number; x: number; y: number };
  scalablePathParent?: true;
  instanceSize?: { px: number; varName: string };
  instanceRootOverrides?: Record<string,{px:number;varName:string}>;
  /** Exact caller width replacing a borrowed dependency default under a
   * proved parent Fill allocation; independently checked on readback. */
  instanceCallerFillWidth?: true;
  instanceRootFill?: {varName:string};
  instanceRootStroke?: {color:string;width:string;px:number;align?:'INSIDE';paint?:{r:number;g:number;b:number;a?:number}};
  instanceRootStrokeInput?: 'INSIDE';
  instanceInk?: { varName: string; writeProtocol: 'attached-v1'; paintKind?: 'stroke' };
  instanceStrokeGroup?: number;
  instanceStrokeWeight?: { px: number; varName: string };
  instanceInsideStroke?: NonNullable<NonNullable<Part['component']>['sameInkInsideStroke']>['rows'][number]['stroke'];
  nativeContractSample?: NativeContractSampleIdentity;
  nativeSourceSample?: NativeSourceSampleIdentity;
  /** Qualified empty-main whole-wrapper state, never a public component prop. */
  nativeSourceVisible?: false;
  /** Synthetic native content container; never a new React element. */
  rootSlotContent?: true;
  /** Explicit hidden, empty native text carrier; never default caller content. */
  slotTextTemplate?: true;
  /** Synthetic grid inside a root SLOT; sized after the slot joins its root. */
  rootSlotGridContent?: true;
  layout?: LayoutSpec;
  bindings?: Record<string, string>;
  fill?: string;
  stroke?: string;
  /** Round 5d (owner finding: the Banner focus ring drew on the bottom
   *  portion only): a stroke lowered from a CSS OUTLINE. CSS outlines sit
   *  OUTSIDE the border box and paint over everything — an INSIDE-aligned
   *  Figma stroke is painted over by opaque children (the Banner tone
   *  ribbon covered the top arc). The runtime aligns these strokes OUTSIDE
   *  so the ring wraps the full root bounds; the preview renders a CSS
   *  outline. */
  strokeOutside?: boolean;
  /** Resolved CSS outline band; offset tokens require recompilation. */
  outlineStrokeAlign?: 'INSIDE' | 'CENTER';
  /** The public Part model carries only false, for a stroke outside layout.
   *  Internally true also enables explicit CSS border-box layout when a
   *  uniform state width replaces literal or bound resting sides. Retained
   *  nodes can carry an outside-layout value; this transition must write its
   *  layout policy instead of relying on that prior state. */
  strokesIncludedInLayout?: boolean;
  /** Compiled inset-ring representation; requires independent layout-policy readback. */
  insetRingStroke?: true;
  itemReverseZIndex?: boolean;
  /** ANTD EXAM (heal loop): a stylesWhen `border-*-style: dashed|dotted` on
   *  this combo lowers to a Figma dashPattern on the stroke (solid otherwise). */
  dashPattern?: number[];
  fixedWidth?: { px: number; varName: string };
  fixedHeight?: { px: number; varName?: string };
  /** Convention line-break-alone-draws-empty-line: a <br> part's line height, for lowerLineBreaks (compile only). */
  lineBreak?: { px: number; varName?: string };
  /** CSS flex-grow follows the parent main axis after append. */
  grow?: boolean;
  /** Compile-only placement fact; checked and removed after fill allocation. */
  growBasis?: 'zero';
  crossStretch?: boolean;
  /** Convention align-self-center-in-stretched-box: drawn in a box that stretches across its parent and centers it. */
  crossCenter?: boolean;
  /** Convention svg-box-snapped-as-painted: this svg's drawing is snapped to the whole pixel at run time (snapPaintedSvgs). */
  paintSnap?: boolean;
  /** Convention text-box-snapped-as-painted: this text's baseline box is moved onto the whole pixel at run time (snapTextBoxes). */
  textBoxSnap?: true;
  /** Convention text-box-snapped-in-placed-box: a snapped text its row does not center is held in a placed box (snapTextBoxes). */
  textBoxPlace?: true;
  /** Convention relative-offset-drawn: this part is position: relative; its drawing is shifted by (x, y) from the flow box
   *  it keeps, placed in its margin box (applyMarginBox). */
  relativeOffset?: { x: number; y: number };
  /** Convention shrunk-text-wraps-at-drawn-width: once laid out, this TEXT takes `px` and grows to its lines (wrapTexts),
   *  where the browser drew `lines`. */
  wrapWidth?: { px: number; lines: number };
  /** Convention wrapped-text-truncates-at-its-box: a truncating text held in a styled box fills it once laid out (fillTruncatedTexts). */
  truncFill?: true;
  /** Convention truncation-set-after-auto-resize: the text's truncation is set again once laid out (truncateLast). */
  truncLast?: true;
  resolvedMinHeight?: number;
  /** Literal width:100%, independent of flex main-axis growth. */
  widthFill?: true;
  /** Parent-established vertical main-axis growth. */
  fillH?: true;
  /** Compile-decided horizontal FILL (2026-07-21, live-canvas finding —
   *  handoff 08#1). CSS stretch/grow lowers to layoutSizing FILL only when
   *  the parent's width is ESTABLISHED (fixed/literal width, itself filling,
   *  or hugging ≥1 intrinsic non-filling child). A FILL child under a
   *  width-less hug parent is real Figma's degenerate cycle — the composite
   *  dialog collapsed to ~3px live; such candidates now HUG instead. The
   *  runtime applies this flag verbatim (see annotateFillW). */
  fillW?: true;
  /** D7 hug-ceiling (exact-conversion wave): this box carries the MEASURED
   *  `hugsBelowMaxWidth` fact — it HUGS beneath a bound maxWidth ceiling.
   *  A FILL child inside a hugging box contributes no intrinsic width (real
   *  Figma and the mock agree), so filling would collapse the measurement:
   *  inline-notification's grow:true details row shrank its own hug root to
   *  min-width 288 while its text-wrapper measured 331 (the D3 overflow).
   *  Children of such a box therefore never become fillW candidates. */
  hugCeiling?: true;
  /** FC-TEXT-FILL-ALIGNMENT (landing round for the exact-conversion wave):
   *  the compiler PROVED hugging displaces this text — the parent's
   *  horizontal alignment (primary on rows, counter on stacks) does not
   *  match the text's own textAlignH, so a hugged box is packed somewhere
   *  the CSS grow-box's glyphs never sit (MUI accordion title: grow:1 text
   *  in a justify-center summary paints LEFT in CSS, but a hugged 120px box
   *  centers in the 288px row — Live Defect 5a resurfaced). Only text
   *  carrying this flag may take layoutSizingHorizontal FILL; alignment-safe
   *  text keeps the Carbon Tabs HUG rule (FILL in a snug box truncates
   *  glyph overhang under font substitution). */
  fillText?: true;
  /** Convention sized-text-box-packs-by-text-align: how the runtime wrapper of a bare text part with a fixed size, no
   *  layout and no paint of its own packs the line along its row, as the part's text-align places it in CSS. */
  textBoxPack?: 'MIN' | 'CENTER' | 'MAX';
  /** FC-FIGMA-CLIP-DEFAULT: opt into Figma clipsContent. Default false —
   *  createFrame clips by default but CSS overflow is visible; clipping HUG
   *  text truncates Semi Bold overhang (Carbon Tabs "Settings"). */
  clipsContent?: true;
  /** A2 grid (G2/G4): this node's cell under a GRID parent — 0-based anchor,
   *  spans only when >1, aligns only when not AUTO (deterministic minimal
   *  spec). The runtime applies it AFTER append in the probe-pinned order:
   *  place ALL children (child.setGridChildPosition, P3) → spans (all
   *  placements before any span — the occupancy throw) → FILL → aligns.
   *  Absent under flow (placement fact = child order, P5). */
  cell?: {
    row: number;
    column: number;
    rowSpan?: number;
    columnSpan?: number;
    hAlign?: 'MIN' | 'CENTER' | 'MAX';
    vAlign?: 'MIN' | 'CENTER' | 'MAX';
  };
  /** visibleWhen on a boolean prop → node visibility bound to its BOOLEAN
   *  component property. (visibleWhen.equals is resolved at compile time:
   *  the part is simply omitted from non-matching variants.) */
  visibleProp?: string;
  visibleDefault?: boolean;
  visibilityTarget?: {key:string; visible:boolean};
  instanceVisibility?: Record<string,boolean>;
  literalTextBox?:{width:number;height?:number};
  textAppearanceTarget?:string;
  textSizeTarget?:string;
  instanceTextSizes?:Record<string,NativeTextSize>;
  authoredTextAppearance?:QualifiedTextAppearance;
  authoredTextAppearanceTarget?:string;
  authoredTextScalar?:NativeScalarTextRecipe;
  authoredTextInstanceTarget?:string;
  instanceAuthoredTextAppearance?:true;
  instanceAuthoredTextRecipes?:NativeAuthoredTextRecipes;
  instanceTextAppearances?:Record<string,QualifiedTextAppearance>;
  imageTarget?: string;
  instanceImages?: Record<string,NativeImageFill>;
  textColorTarget?: string;
  shapeFillTarget?: string;
  instanceShapeFills?: Record<string,{r:number;g:number;b:number;a?:number}>;
  instanceTextColors?: Record<string,string>;
  /** Meter fill: fraction of the parent track's width (the canvas renders
   *  the contract defaults' state). Runtime resizes after append. */
  pct?: number;
  /** v7 overlay: runtime sets layoutPositioning ABSOLUTE after append, with
   *  placement-derived constraints and position. */
  overlay?: { placement: 'top' | 'bottom' | 'start' | 'end' };
  /** NODE opacity (dump v1.2 channel, inverted back out): a stylesWhen
   *  `opacity` whose condition resolves TRUE for this compiled combo. The
   *  runtime sets node.opacity after construction. */
  opacity?: number;
  /** v9 shape (#42): the runtime constructs a REAL RegularPolygon / Ellipse /
   *  Rectangle node — pointCount from sides, exact resize, NATIVE rotation
   *  (the contract's CSS-clockwise degrees negate into the Plugin API's
   *  counterclockwise degrees). Rotation here is already resolved per combo
   *  (base shape.rotation, or the stylesWhen rotate for this combo).
   *  A constant ellipse arc sweep (round 2 iteration 4) sets native arcData
   *  — the same radians the dump captured. An AXIS-VARYING sweep rides
   *  stylesWhen `mask` rules, which the canvas slice does not compile — the
   *  documented canvas stylesWhen fidelity limit. */
  shape?: ResolvedShape<NonNullable<Part['shape']>>;
  /** Fixed free frame used by captured SCALE/SCALE open paths. */
  affineViewport?: true;
  instanceAffineAllocation?: InstanceAffineAllocation;
  instanceAffineFill?: {width:boolean;height:boolean};
  strokeViewport?: true;
  /** v9 shape placement — compiled from the part's stylesWhen entries whose
   *  condition holds for this combo (the proposer's closed placement
   *  grammar: position:absolute + px/50% offsets + translate(-50%)). The
   *  runtime sets layoutPositioning ABSOLUTE + constraints + exact offsets
   *  after append. h/v: MIN pins left/top, MAX right/bottom, CENTER centers. */
  capturedAbsoluteGeometry?: NonNullable<Part['absoluteGeometry']>;
  absolute?: { h: 'MIN' | 'MAX' | 'CENTER' | 'STRETCH'; v: 'MIN' | 'MAX' | 'CENTER' | 'STRETCH'; left?: number; right?: number; top?: number; bottom?: number };
  /** Single DROP_SHADOW (dump v1.2 box-shadow grammar), parsed at compile
   *  time from the resolved box-shadow token value — the runtime applies it
   *  as a native effect. color is 6- or 8-digit hex. */
  dropShadow?: { x: number; y: number; radius: number; spread?: number; color: string };
  /** v15 (S4/matrix a.1): a FULL box-shadow stack — multi-layer and inset
   *  layers included — parsed at compile time (parseShadowStack) when the
   *  resolved value is outside the single-drop dump grammar. The runtime
   *  applies the whole list as native DROP_SHADOW/INNER_SHADOW effects
   *  (effects is an array; order preserved). */
  effectStack?: Array<{
    inner?: boolean;
    x: number;
    y: number;
    radius: number;
    spread?: number;
    color: { r: number; g: number; b: number; a?: number };
  }>;
  /** v15 (S4/matrix a.3): a CSS linear-gradient background-image layer parsed
   *  at compile time (parseCssGradient) → native GRADIENT_LINEAR paint,
   *  appended OVER the fill paint (CSS lists the top layer first; Figma's
   *  last paint renders topmost — the documented order inversion). Radial/
   *  conic gradients stay a named description limit. Angle is CSS degrees
   *  (0 = to top, clockwise); stops are 0–1 positions. */
  gradient?: { angle: number; stops: Array<{ color: { r: number; g: number; b: number; a?: number }; position: number }> };
  /** COMPILE-INTERNAL: a background-image whose resolved value did NOT parse
   *  as a linear gradient (radial/conic/foreign grammar). Collected into a
   *  named description limit by compileComponentData and STRIPPED before the
   *  spec JSON is emitted — never a silent drop, never emitted noise. */
  gradientMiss?: string;
  fillStack?: NativeFillStack;
  imagePaint?: NativeImageFill;
  /** Compile-only full original data URL, finalized after declared sizing. */
  imageCandidate?: string;
  /** COMPILE-INTERNAL (B-3 finding 6 companion): a box-shadow whose resolved
   *  value parsed NEITHER as the single-drop dump grammar NOR as a full
   *  effect stack — genuinely inexpressible / foreign grammar. Collected by
   *  compileComponentData into the code-only-fact footnote (†) and STRIPPED
   *  before the spec JSON is emitted — never a silent drop. */
  shadowMiss?: string;
  /** SILENT-LOSS ROUND (task #33, fix 3) — CHANNEL MISSES.
   *
   *  `applyTokens`/`applyLiterals` both ended in `default: break;`. Three
   *  separate rounds of the SAME defect are documented in this file's own
   *  comments — padding longhands (Round 4), column-gap (Round 5), the
   *  RadioButton ring — each one found on a canvas, by a person, after
   *  shipping. A channel the contract CARRIES and the canvas has no field
   *  for is a fact that was measured and then dropped, and until now the
   *  drop left no trace anywhere.
   *
   *  Mirrors the existing good precedent in this file: `gradientMiss` and
   *  `shadowMiss` are explicit "I had a value and could not draw it" markers
   *  that reach the component description. `channelMiss` is the same marker
   *  for the whole registry — TOKEN_CHANNELS says, per channel, whether a
   *  native field exists; anything that is not `canvas: 'draw'` lands here,
   *  as do the three CONDITIONAL lowerings that silently no-op (cross-axis
   *  gap longhands, disagreeing per-side border colours). Collected by
   *  compileComponentData into `ComponentData.codeOnlyFacts` (the named
   *  receipt — every miss keeps its channel, value and reason) and STRIPPED
   *  from the spec before the JSON is emitted. */
  channelMiss?: CodeOnlyFactSeed[];
  /** B-3 finding 5: inset-0 overlay lowering. Compiled when a part carries
   *  ALL FOUR inset channels (top/right/bottom/left) resolving to 0 and does
   *  not itself declare position:relative (TextField's backdrop). The
   *  runtime pulls the node out of flow — layoutPositioning ABSOLUTE, x/y 0,
   *  STRETCH/STRETCH constraints, sized to the parent — and places it BEHIND
   *  the in-flow siblings (insert index 0), matching the declared anatomy
   *  and the paired HTML render. Round 5: a part DECLARING position:absolute
   *  with NO carried inset channels whose box is parent-bound (declared
   *  aspect-ratio, or max-width/max-height 100%) lowers the same way — the
   *  floor-promoted Checkbox glyph overlay (real CSS centers it with a 50%
   *  translate the capture cannot carry; the parent-square lowering is the
   *  honest approximation, receipted in the canvas fidelity notes). */
  insetOverlay?: boolean;
  /** Round 5: NON-ZERO inset offsets for an inset overlay (the Checkbox
   *  indeterminate glyph rides inset -2px — the 22px dash overhangs its
   *  parent square). Absent = inset 0 (byte-stable for existing specs). */
  insetOffsets?: { top: number; right: number; bottom: number; left: number };
  /** Round 5 (canvas-gate): margin channels the floor-promoted contracts
   *  carry (Badge pip -2/-2/-8, Checkbox control spacing), resolved to
   *  literal px at compile. Round 5d (owner findings: the Checkbox/Radio
   *  control↔label gap was missing on canvas; the Badge pip drew oversized):
   *  margins now APPLY on canvas — a uniform positive sibling gap lowers to
   *  the parent's itemSpacing at compile (variable-bound when the margin
   *  rode one token), and every residual margin becomes the child's CSS
   *  margin box at runtime (a wrapper frame, clipsContent false: auto layout
   *  padded by the margins when none is negative; else fixed, the child placed
   *  at (left, top), so the glyph overhangs as in CSS). The canvas preview keeps
   *  rendering residual margins as CSS margins.
   *  A ROOT spec cannot wrap itself (SET children are the component). Those
   *  margins are named and stripped (FC-EMIT-ROOT-MARGIN-SILENT). */
  margins?: { top?: number; right?: number; bottom?: number; left?: number };
  /** Convention filled-child-keeps-margin-box: this child grows or fills, so its margin box takes that FILL at run time
   *  and the child fills the box's content box. */
  marginBoxFills?: true;
  /** Round 5d: variable names for token-carried margin channels — consumed
   *  by the sibling-gap → itemSpacing lowering (the gap then BINDS the
   *  margin's own variable), stripped before serialization.
   *  FC-EMIT-ROOT-MARGIN-SILENT: a ROOT spec's margins are refused (no
   *  parent to wrap) — named and stripped, never left as a runtime no-op. */
  marginVars?: { top?: string; right?: string; bottom?: string; left?: string };
  /** Round 5: an `img` element part — raster content is runtime data with no
   *  canvas projection; the part draws the standard image-placeholder wash
   *  (compiled into lits.fillColor) and this flag names it in the preview
   *  fidelity notes. */
  imgPlaceholder?: boolean;
  /** Round 5: a block-display root with no width channel fills its container
   *  in CSS (the real ProgressBar track is a width-auto block). The canvas
   *  preview renders width:100%; the sync runtime keeps hug sizing — a named
   *  preview-only stage fact (the component has no intrinsic width). */
  blockRoot?: boolean;
  /** Full-width reusable root; its standalone canvas width is a preview only. */
  rootFillWidth?: true;
  /** CARBON LIVE-DEFECT ROUND (D5): the root is a VIEWPORT-PINNED overlay
   *  scrim (`inset: 0` on all four edges) whose captured width/height
   *  measured the CAPTURE STAGE, not the component. The canvas box is bound
   *  to the overlay's content instead — a deliberate canvas-vs-DOM
   *  divergence, stripped before serialization and named in the code-only
   *  facts. The CONTRACT still carries the inset/width/height channels
   *  unchanged: what the DOM does is not edited, only what the canvas draws. */
  scrimBounded?: boolean;
  /** Line height for text nodes. Bare numbers stay PIXEL (dump v1.3).
   *  Object form carries unit — CSS unitless ratios (`1.4286`) compile to
   *  PERCENT so Figma does not treat them as ~1.4px (Astryx Toast clip). */
  lineHeight?: number | { value: number; unit: 'PIXELS' | 'PERCENT' };
  /** v15 (S4/matrix a.2): PIXEL letter spacing on text nodes — literal, the
   *  lineHeight discipline (binding upgrade deferred by name). */
  letterSpacing?: number;
  /** v15 (S4): declared text facts with NATIVE canvas fields (the 'draw'
   *  verdicts in DECLARED_CHANNELS): text-transform → textCase,
   *  text-decoration-line → textDecoration, text-align →
   *  textAlignHorizontal, font-family (first stack entry) → fontName.family,
   *  text-overflow: ellipsis → textTruncation 'ENDING'. */
  textCase?: 'UPPER' | 'LOWER' | 'TITLE' | 'ORIGINAL';
  textDecoration?: 'UNDERLINE' | 'STRIKETHROUGH' | 'NONE';
  textAlignH?: 'LEFT' | 'CENTER' | 'RIGHT' | 'JUSTIFIED';
  fontFamily?: string;
  textTruncation?: boolean;
  /** dump v1.36 — `Part.textAutoResize: 'WIDTH_AND_HEIGHT'`: the text box
   *  sizes itself to its text, and a Figma text box that does so is a whole
   *  number of pixels wide. The runtime writes `node.textAutoResize` on the
   *  TEXT node — the value `figma.createText()` is born with, so a script
   *  with no spec carrying it is byte-identical and its text nodes read the
   *  same value back (a set this pipeline wrote proposes the fact; docs/23
   *  §D.42). Only this value is ever carried; it is the part's own fact and
   *  is never inherited by a nested text child. */
  textAutoResize?: 'WIDTH_AND_HEIGHT';
  /** Profile convention text-baseline-as-drawn: the TEXT node draws its line at `line` px, top-aligned in a box kept at
   *  `height` (the carried line height) and at the width it measured, so its baseline lands where the browser drew it. */
  baselineBox?: { line: number; height: number };
  /** Convention wrapped-text-baseline-as-drawn: a text the browser drew on several lines is moved whole by this many px, its
   *  line height kept, so its first baseline lands where the browser drew it (shiftTextBaselines). */
  baselineShift?: number;
  /** v14 literals: literal-fidelity channels resolved from component-private
   *  source literals (schema `literals`/`literalsByProp`) — there is no
   *  variable to bind, so the runtime applies plain values. Colors are
   *  compile-parsed to RGBA so the runtime stays dumb; `fillClear` renders
   *  an explicit `transparent` as NO paint (never a default gray artifact).
   *  Applied by a CONDITIONAL runtime block: contracts without literals emit
   *  byte-identical scripts (the golden discipline). */
  lits?: {
    fillClear?: boolean;
    fillColor?: { r: number; g: number; b: number; a?: number };
    width?: number;
    height?: number;
    minWidth?: number;
    minHeight?: number;
    paddingTop?: number;
    paddingBottom?: number;
    paddingLeft?: number;
    paddingRight?: number;
    itemSpacing?: number;
    radius?: number;
    strokeWeight?: number;
    /** v15 (S4/matrix a.4): per-corner literal radii. */
    radiusCorners?: { tl?: number; tr?: number; bl?: number; br?: number };
    /** v15 (S4/matrix a.5): per-side literal border widths. */
    strokeSides?: { top?: number; right?: number; bottom?: number; left?: number };
    /** CARBON LIVE-DEFECT ROUND (D2): a LITERAL border colour. Token-bound
     *  border colours have lowered to `spec.stroke` since round 4, but a
     *  literal one had no case at all in applyLiterals — it was a SILENT
     *  CANVAS DROP, and it is exactly what an unchecked Carbon checkbox box
     *  is made of (transparent fill, 1px solid #161616 ring). Figma strokes
     *  carry ONE paint, so the same uniform-sides rule the token path uses
     *  applies: disagreeing sides keep the CSS-side truth. */
    strokeColor?: { r: number; g: number; b: number; a?: number };
  };
  // svg (icon parts) — markup with currentColor resolved to the variant's
  // literal foreground color (SVG paint is not variable-bindable on import)
  svg?: string;
  /** Round 5d (owner finding: the Badge pip fill inspected as a bare hex):
   *  when the whole glyph rides ONE contract paint (every explicit fill/
   *  stroke in the baked markup is the same resolved literal), this is that
   *  paint's variable name — the sync runtime re-binds the imported vectors'
   *  paints to it after createNodeFromSvg, so the inspector shows the token. */
  svgPaintVar?: string;
  /** FC-SVG-ROTATION: CSS-clockwise degrees from declared `transform:
   *  rotate(<n>deg)` on an icon part. Plugin API is counterclockwise. */
  rotation?: number;
  // text
  characters?: string;
  fontSize?: number;
  fontStyle?: string;
  fontVariationSettings?: NativeScalarTextRecipe['fontVariationSettings'];
  /** Name of the derived text style whose definition the node's font
   *  bindings exactly match — the runtime sets textStyleId when the style
   *  exists in the file (raw fontName/fontSize stand as the fallback). */
  textStyle?: string;
  /** FC-WEIGHT-IDENTITY — the size token's Figma VARIABLE (slash form), bound
   *  to `fontSize` on text nodes that CANNOT ride a derived text style.
   *
   *  A text style is the canvas's carrier of size-token identity, but it is
   *  all-or-nothing: setting `fontName` after `setTextStyleIdAsync` CLEARS
   *  `textStyleId` (live-verified against the Plugin API — Figma has no
   *  text-style weight override). So a contract that binds a group's size
   *  and overrides that group's weight — `{font.control.size.sm}` +
   *  `{font.weight.regular}`, which four first-party contracts do since the
   *  FC-WEIGHT-DEFAULT round — used to draw a bare 14px/Regular node with no
   *  token identity on the canvas at all: the design→contract inverter could
   *  see 14px but not WHICH 14px token, and 14 is ambiguous (font.avatar
   *  .size.md and font.control.size.sm both resolve to it). Binding the
   *  variable puts the identity back where a reader can see it. */
  fontSizeVar?: string;
  /** Weight token identity. Historical output carries a plugin-data stamp;
   * native contract drafts also bind the native fontWeight field. */
  fontWeightVar?: string;
  /** Line-height token identity. Historical output carries a plugin-data
   * stamp; explicit empty text templates also use a native lineHeight binding. */
  lineHeightVar?: string;
  textFill?: string;
  /** R7 LITERAL INK: the TEXT node's fill when the contract carries
   *  `literals.color` and no variable binds the channel — a literal SOLID
   *  paint at runtime (no variable to bind), the text twin of lits.fillColor.
   *  Absent whenever textFill is set (a bound paint wins). */
  textFillLit?: { r: number; g: number; b: number; a?: number };
  contentProp?: string;
  /** Caller-owned text inside an INSTANCE SLOT cannot reference an enclosing
   * component property. It remains a directly editable native TEXT node and
   * carries this exact contract-property identity for deterministic readback. */
  callerContentProp?: string;
  // instance
  dep?: string;
  /** Authoritative semantic identity for a nested component. Names are only
   *  the explicit legacy-generated fallback at runtime. */
  depContractId?: string;
  /** Stable Figma identity when the child contract already has an anchor. */
  depAnchorKey?: string;
  depProps?: Record<string, string | boolean>;
  /** Authored mount-only mapping; depProps is its static fresh-mount preview,
   * not evidence that a canvas property implements React state lifetime. */
  depInitialProps?: Record<string, string>;
  /** Reuse this slot on the containing child instance; never create a parent
   * slot property or replace the child main. Children belong to the caller. */
  callerSlotProperty?: string;
  /** This visibility binding belongs to the reused child slot, not the caller. */
  callerSlotVisibleProp?: string;
  callerRootFillWidth?: true;
  // slot
  slotProperty?: string;
  slotOptional?: boolean;
  slotCollapseWhenEmpty?: boolean;
  slotAccepts?: Array<{ dep: string; contractId: string; anchorKey?: string }>;
  /** The SLOT property's `description` — the ONE surface Figma gives a slot
   *  for facts it cannot enforce. Carries `accepts` in words plus every
   *  refused constraint BY NAME (`min`/`max`/`required`/`acceptsMode:
   *  "restrict"`), so a designer reads the limit in the property panel
   *  instead of discovering it by violating it. Absent when the slot
   *  declares nothing beyond its name. */
  slotDescription?: string;
  /** Design-time default content — appended INSIDE the native SlotNode of the
   *  main component (instances inherit it; `resetSlot()` returns to it). Any
   *  number of items carries: a native slot holds a child SEQUENCE, so the
   *  old one-instance INSTANCE_SWAP ceiling is gone. */
  slotDefault?: Array<{ dep: string; contractId: string; anchorKey?: string; props?: Record<string, string | boolean>; nativeContractPart?: NativeContractPartIdentity; authoredTextInstanceTarget?:string } & Partial<NativeAuthoredTextInstanceRecipe> & {instanceTextSizes?:Record<string,NativeTextSize>;instanceIntrinsicPlacements?:NativeIntrinsicPlacements}>;
  children?: NodeSpec[];
}

export interface VariantSpec {
  name: string;
  row: number;
  col: number;
  spec: NodeSpec;
}

/** ONE fact the contract carries and the canvas cannot. THE receipt shape —
 *  the same object rides the emitted script (`COMPONENTS[i].codeOnlyFacts`),
 *  the `figma bundle` JSON (`bundle.codeOnlyFacts[i].facts`), the plugin's
 *  plan step, the built set's shared plugin data (`ds_contracts/
 *  codeOnlyFacts`) and the plugin UI's run report. Until 2026-08-22 every
 *  one of these was computed and then discarded: the only consumer was
 *  `.size`, feeding a single trailing `†` in the set description.
 *
 *  `part` is the anatomy part the fact sits on (`root`, `label`, …; for an
 *  event, its trigger part). `kind` names the honesty channel it came
 *  through; `channel` the CSS channel / event / property; `value` what the
 *  contract carried ('' when the fact has no single value); `reason` why the
 *  canvas has no field for it. `variants` says WHICH compiled variants carry
 *  the fact: `count === of` is every variant (names omitted — the common
 *  case, and what a contract-wide fact such as a declared channel or an
 *  event always reports); otherwise `names` lists them, the first
 *  CODE_ONLY_FACT_VARIANT_NAMES of them, with `more` counting the rest.
 *
 *  ONE entry per distinct (part, kind, channel, value, reason) — never one
 *  per variant. Measured before this fold, polaris.text-field produced
 *  47,655 per-variant entries for 89 distinct facts (the bundle path compiles
 *  the full cartesian) and the fluent genesis paste grew by 1.8 MB. Lists are
 *  sorted on that key and duplicate-free, so the same contract always names
 *  its facts in the same order. */
export interface CodeOnlyFact {
  part: string;
  /** `capture` (antd exam, W4): a state-plane fact the computed capture
   *  observed and the contract grammar refused — carried on the part as
   *  `Part.codeOnly` so the bundle, the plugin report and the set's plugin
   *  data repeat it. The channel is spelled `outline-width [focus-visible]`. */
  kind: 'channel' | 'declared' | 'gradient' | 'shadow' | 'event' | 'meter' | 'scrim' | 'preview' | 'capture';
  channel: string;
  value: string;
  reason: string;
  variants: { count: number; of: number; names?: string[]; more?: number };
}

/** The kinds a collector observes PER COMPILED VARIANT (the rest — declared
 *  channels, events, meters — are contract-wide by construction). Summaries
 *  spell out variant coverage for these only. */
export const CODE_ONLY_PER_VARIANT_KINDS: ReadonlySet<CodeOnlyFact['kind']> = new Set(['channel', 'gradient', 'shadow', 'scrim', 'preview']);

/** How many variant NAMES a partial-coverage fact spells out before it
 *  counts the rest (`more`). */
export const CODE_ONLY_FACT_VARIANT_NAMES = 24;

/** A channel miss BEFORE it knows its part (pushed onto `NodeSpec.channelMiss`
 *  by the lowering that refused it; compileComponentData adds the part). */
export type CodeOnlyFactSeed = Pick<CodeOnlyFact, 'channel' | 'value' | 'reason'>;

/** A fact as the collectors see it — one observation in one compiled
 *  variant ('' = contract-wide). foldCodeOnlyFacts turns observations into
 *  the receipt entries. */
export interface CodeOnlyFactObservation extends CodeOnlyFactSeed {
  part: string;
  variant: string;
  kind: CodeOnlyFact['kind'];
}

const factKey = (f: CodeOnlyFactSeed & { part: string; kind: string }): string =>
  JSON.stringify([f.part, f.kind, f.channel, f.value, f.reason]);

/** Observations → receipt entries: folded per distinct fact, sorted on the
 *  fact key, duplicate-free, with the variant coverage counted against
 *  `totalVariants` (the compiled variant + state-preview total). Plain
 *  string comparison (never localeCompare): the order must not depend on
 *  the host's locale, because the emitted bytes are golden-pinned. */
export function foldCodeOnlyFacts(observations: Iterable<CodeOnlyFactObservation>, totalVariants: number): CodeOnlyFact[] {
  const folded = new Map<string, { fact: Omit<CodeOnlyFact, 'variants'>; names: string[]; seen: Set<string>; all: boolean }>();
  for (const o of observations) {
    const key = factKey(o);
    let entry = folded.get(key);
    if (!entry) {
      entry = {
        fact: { part: o.part, kind: o.kind, channel: o.channel, value: o.value, reason: o.reason },
        names: [],
        seen: new Set(),
        all: false,
      };
      folded.set(key, entry);
    }
    if (o.variant === '') entry.all = true;
    else if (!entry.seen.has(o.variant)) {
      entry.seen.add(o.variant);
      entry.names.push(o.variant);
    }
  }
  const of = Math.max(totalVariants, 1);
  return [...folded.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([, { fact, names, all }]) => {
      if (all || names.length >= of) return { ...fact, variants: { count: of, of } };
      const shown = names.slice(0, CODE_ONLY_FACT_VARIANT_NAMES);
      const more = names.length - shown.length;
      return { ...fact, variants: { count: names.length, of, names: shown, ...(more > 0 ? { more } : {}) } };
    });
}

/** The short label a summary line uses for one fact — `column-gap`,
 *  `event dismiss`, `declared overflow-x`, `gradient background-image`. */
export function codeOnlyFactLabel(f: CodeOnlyFact): string {
  if (f.kind === 'channel') return f.channel;
  return `${f.kind} ${f.channel}`;
}

/** The one-line per-contract summary `figma bundle` prints — counts per
 *  label so 225 Button facts read as a dozen channels with multipliers:
 *  `Button: 225 facts stay code-only (border-top-color ×45, …) — see
 *  bundle.codeOnlyFacts`. */
export function summarizeCodeOnlyFacts(name: string, facts: CodeOnlyFact[], maxGroups = 12): string {
  if (facts.length === 0) return `${name}: 0 facts stay code-only`;
  const verb = facts.length === 1 ? 'fact stays' : 'facts stay';
  const counts = new Map<string, number>();
  for (const f of facts) {
    const label = codeOnlyFactLabel(f);
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  const groups = [...counts.entries()].map(([label, n]) => (n > 1 ? `${label} ×${n}` : label));
  // A per-variant fact carried by several variants says so — Badge's
  // row-gap is one fact on all 24 variants, not one fact. Contract-wide
  // kinds (declared channels, events, meters) hold everywhere by
  // construction and carry no coverage suffix.
  const withCoverage = groups.map((g, i) => {
    const label = [...counts.keys()][i];
    const entries = facts.filter((f) => codeOnlyFactLabel(f) === label);
    const one = entries.length === 1 ? entries[0] : null;
    if (!one || !CODE_ONLY_PER_VARIANT_KINDS.has(one.kind) || one.variants.of <= 1) return g;
    return `${g} (${one.variants.count === one.variants.of ? 'all ' : `${one.variants.count} of `}${one.variants.of} variants)`;
  });
  const shown = withCoverage.slice(0, maxGroups);
  const rest = withCoverage.length - shown.length;
  return `${name}: ${facts.length} ${verb} code-only (${shown.join(', ')}${rest > 0 ? `, +${rest} more channel${rest === 1 ? '' : 's'}` : ''}) — see bundle.codeOnlyFacts`;
}

export interface ComponentData {
  /** bindings.figma.absentVariants as canvas variant NAMES. Present only when
   *  the contract declares any, so every other contract's data (and specHash)
   *  is byte-identical. The writer never DELETES a variant; the amend path uses
   *  this to keep saying so, on every sync, while a set written earlier still
   *  holds one (docs/23 §D.40). */
  absentVariants?: string[];
  /** Positive canonical tuple declaration; readback requires an independent contract. */
  drawnVariants?: Array<Record<string, string | boolean | null>>;
  nativeContractDraft?: { revision: string; acceptedContract: null };
  /** Unaccepted inspection output. The writer refuses this until an exact
   * native token and operation context has a separately qualified path. */
  nativeSourceCandidate?: {
    revision: string;
    purpose: 'source-candidate-inspection';
    acceptedContract: null;
  };
  setName: string;
  contractId: string;
  /** Authored contract version — stamped as `ds_contracts/version` so dump
   *  can recover it. Propose used to invent `0.1.0` (FC-DUMP-PROPOSE-VERSION-INVENTED). */
  version: string;
  anchorKey: string | null;
  description: string;
  /** schema 18 documentationLinks — written onto the set as Figma's own
   *  documentationLinks so the pointer survives contract → canvas too.
   *  OMITTED (not []) when the contract declares none, so the serialized
   *  ComponentData in every generated sync script is byte-identical for the
   *  corpus (figma:fresh) and specHash never moves for a link-less contract. */
  documentationLinks?: Array<{ uri: string }>;
  isSet: boolean;
  boolProps: Array<{ property: string; default: boolean }>;
  /** Text props with no bound text node (aria-label-only props like
   *  StatusDot.label) — added as unbound TEXT properties so the API surface
   *  matches the contract. */
  textProps: Array<{ property: string; default: string }>;
  /** Expose existing child controls; never invent a parent property alias.
   * Included in the spec hash so earlier compositions receive this update. */
  nestedPropertyControls?: 1;
  fontStyles: string[];
  variants: VariantSpec[];
  /** bindings.figma.statePreviews: canvas-only preview variants carrying the "State"
   *  axis. Kept SEPARATE from `variants` (the pure enum-API cartesian) —
   *  the runtimes merge them via withStateAxis, renaming base variants with
   *  an explicit State=Default segment. Omitted entirely when the contract
   *  does not opt in, so unchanged contracts keep a stable specHash. */
  stateVariants?: VariantSpec[];
  /** The DECLARED shape of the sparse State matrix, stamped onto the set as
   *  `ds_contracts/statePreviewAxis` so the design→contract inverter can hold
   *  the drawn rows to the matrix the emitter MEANT to draw.
   *
   *  Without it the inverter assumed a full Cartesian and refused every
   *  previews set this emitter produced (EXACT_MATRIX_RAGGED — Badge draws 24
   *  where the Cartesian is 36, Button 45 where it is 125), so Path A could
   *  not invert the two most important Flowbite stems. `pinned` is carried
   *  EXPLICITLY rather than re-derived because the emitter pins each
   *  non-primary axis to its contract-declared first value while the reader
   *  sorts options alphabetically. Omitted when the contract does not opt in,
   *  so unchanged contracts keep a stable specHash. */
  /** The contract's SEMANTICS, stamped so the inverter reads the host element
   *  instead of guessing it. Figma draws no element, no role and no ARIA, so
   *  the reader fell back to a name/axis table: Label came back a `div` and
   *  Badge — a `span` whose only crime is carrying hover/active variants —
   *  came back a `button`, because an interaction-state axis reads as
   *  "interactive". A wrong element is worse than a missing one: it changes
   *  what the generated component IS. Omitted when the contract declares no
   *  semantics, so a set drawn elsewhere keeps the inference. */
  semantics?: { element?: string; role?: string } & Partial<ButtonStamp> & {nativeButton?:NativeButtonStamp;nativeTextInput?:ReturnType<typeof nativeTextInputStamp>;nativeDisclosure?:ReturnType<typeof nativeDisclosureStamp>};
  /** Figma property name → the CONTRACT's prop name for it. Figma carries the
   *  design-facing spelling ("Content"), the contract carries the code-facing
   *  one ("children"), and nothing on the canvas relates the two — so the
   *  reader canonicalised the design name and Alert's `children` came back as
   *  `content`. The reader was right to refuse to guess (renaming by
   *  convention would break design-property fidelity); this gives it the
   *  answer instead of a convention. Omitted when no prop declares a Figma
   *  binding. */
  propNames?: Record<string, string>;
  /** Canonical native options retain exact typed React values. */
  codeValueAxes?: CodeValueAxes;
  selectionApi?: FigmaSelectionApi;
  rootSlot?: ({ version: 1; property: string; display?: 'inline-flex' } | { version: 2; property: string; display: 'grid' } |
    { version: 3; property: string; display: 'flex' | 'inline-flex' | 'grid'; width: 'fill' } |
    { version: 4; property: string; display: 'block'; width: 'fill' }) & { textTemplate?: 1 };
  /** Explicit omission semantics, not a new public enum value. */
  unsetVariantAxes?: {
    version: 1 | 2;
    axes: Array<{ property: string; propName: string; codeProp: string; unsetValue: string; valueType?: 'boolean' | 'enum'; values: Array<{ value: string; label: string }> }>;
  };
  statePreviewAxis?: {
    axis: string;
    default: string;
    states: string[];
    primary: string | null;
    pinned: Record<string, string>;
    rows?: Record<string,string>[];
  };
  /** PROTOTYPE WIRING: deterministic Figma prototype reactions binding each
   *  base (State=Default) variant to its hover/active preview twin, so a
   *  generated set actually SWAPS in presentation mode. Names, never node
   *  ids — the runtime resolves them against the set it just built/amended.
   *  Omitted entirely when empty (a contract that does not opt in keeps a
   *  byte-identical specHash). NEVER carried inside spec/NodeSpec: the
   *  canvas-gate channels cannot measure reactions and must not grow the
   *  concept. */
  stateReactions?: StateReaction[];
  /** THE NAMED RECEIPT (2026-08-22): every fact this contract carries that
   *  the canvas cannot — see CodeOnlyFact. Sorted, duplicate-free. Omitted
   *  entirely when empty, so a contract with nothing to name keeps a stable
   *  specHash; a contract WITH facts changes hash once (its description
   *  changes anyway — the count now rides beside the dagger). The runtime
   *  stamps it as `ds_contracts/codeOnlyFacts` (capped) and returns it in
   *  the per-set result, which is what the plugin report lists. */
  codeOnlyFacts?: CodeOnlyFact[];
  colW: number;
}

/** One wired interaction. `trigger` is the Figma Trigger type verbatim; the
 *  action is always `{type:'NODE', navigation:'CHANGE_TO', transition:null}`
 *  (see figma-sync/plugin/typings/reactions.d.ts for the vendored shapes). */
export interface StateReaction {
  /** Variant name of the source — always a `State=Default` variant. */
  from: string;
  trigger: 'ON_HOVER' | 'ON_PRESS';
  /** Variant name of the destination preview twin. */
  to: string;
}

/**
 * The trigger map, in CANONICAL emission order.
 *
 * hover  → ON_HOVER  CHANGE_TO State=Hover
 * active → ON_PRESS  CHANGE_TO State=Active
 *
 * Both auto-revert (Figma restores the source variant when the pointer
 * leaves / the press ends), so no return wiring is emitted and preview
 * variants carry ZERO reactions.
 *
 * EXCLUDED BY NAME — `focus-visible` and `disabled`: Figma's prototyping
 * Trigger union has no focus or disabled trigger at all (ON_CLICK, ON_HOVER,
 * ON_PRESS, ON_DRAG, AFTER_TIMEOUT, MOUSE_*, ON_KEY_DOWN, ON_MEDIA_*). Their
 * preview variants stay PREVIEW-ONLY: reachable by hand on the canvas,
 * destinations of nothing in the prototype. Not a gap in this round — a
 * limit of the target surface, positively asserted by the plugin-engine gate.
 *
 * The order is FIXED here, not read from `contract.states[]`: MUI Button
 * declares ["disabled","active","focus-visible","hover"] and Polaris Button
 * declares ["disabled","focus-visible","active","hover"] — same semantics
 * must emit the same bytes.
 */
type ContractState = Contract['states'][number];
const STATE_REACTION_TRIGGERS: ReadonlyArray<{ state: ContractState; trigger: StateReaction['trigger'] }> = [
  { state: 'hover', trigger: 'ON_HOVER' },
  { state: 'active', trigger: 'ON_PRESS' },
];

/** Data the engine needs — parsed trees and assets, never paths. */
export interface FigmaEngineInput {
  tokens: TokenTreeInput;
  /** Host-authenticated finite observation registry. It permits compilation
   * only; it does not grant native writes or qualify the retained runtime. */
  nativeSourceCandidate?: NativeSourceProjectionContext;
  /** Context for compile-time token literals, including numeric typography.
   * Omission preserves the historical light/default projection. This does
   * not select native Figma variable modes or grant runtime admission. */
  mode?: 'light' | 'dark';
  brand?: string;
  /** Icon asset name → SVG markup (assets/icons/*.svg on the CLI side). */
  icons: Map<string, string>;
  /** Engine conventions a system profile switches on (core/profile-conventions.ts); each is off when absent. */
  conventions?: ReadonlySet<string>;
  /** When set, duplicate variable names resolve from this Figma collection
   *  (FC-THEME-ISO: console-loop shares one file across DS bundles). */
  variableCollection?: string;
  /** REQUIRED-FACTS posture. `'refuse'` makes the engine refuse to compile a
   *  contract that is missing a load-bearing fact for its archetype — the
   *  refusal rides HERE, in the compile, so a bundle built by an older CLI and
   *  pasted into the plugin inherits it. `'warn'` (the default) compiles
   *  unchanged and leaves the naming to the shell, so today's measured wave
   *  (parity/receipts/v1/REQUIRED-FACTS.md) does not block anyone mid-
   *  burn-down. The shells decide: `figma bundle --strict`,
   *  `DS_REQUIRED_FACTS=refuse`, or a bundle that declares the posture. */
  requiredFacts?: Posture;
}

/** Everything a single-contract emission needs (the playground surface). */
export interface FigmaScriptCtx extends FigmaEngineInput {
  /** Every known contract by id — composition refs resolve through it. */
  contracts: Map<string, Contract>;
  /** Overrides the anchor file key baked into the script's WRONG FILE guard
   *  (the CLI passes FIGMA_FILE_KEY for rebuild-into-a-fresh-file support). */
  fileKey?: string;
  /** Minted provisional tokens (the playground's `imported.*` layer, a DTCG
   *  tree). When present and non-empty, the component script gains a preamble
   *  that upserts one Figma variable per minted leaf into an 'Imported
   *  (provisional)' collection — so the script's variable lookups resolve in
   *  the ORIGIN file the designer pastes it back into, which never synced
   *  these tokens. Absent or empty → no preamble, byte-identical output
   *  (evals/golden.json safety: repo contracts mint nothing). */
  mintedTokens?: Record<string, unknown>;
}

/** FC-SLOT-BIRTH-BOX — Figma's 100x100 BIRTH BOX outlives the sizing writes
 *  that should dissolve it, on ANY childless auto-layout node.
 *
 *  Measured live 2026-08-10, twice, on two different node kinds:
 *   · DS Contracts Testing, Card 1:459 / Body SLOT 67:10995 — createSlot()
 *     mints 100x100 (probe 2b); after applyFrameSpec the node reported
 *     layoutSizingVertical 'HUG', primaryAxisSizingMode 'AUTO', ZERO children
 *     and 8+8 padding, and still measured 100 tall where hug is 16. The card
 *     shipped 320x142 against a 320x58 reference.
 *   · MUI Test 1, Divider 83:1610 variant FullWidth — a plain COMPONENT, 0
 *     children, 0 padding, reporting HUG, measuring 288x100 where the library
 *     divider is 288x1. Its scorecard read 0.00% PASS because the scorer crops
 *     both sides to their ink box and 99 transparent rows have no ink.
 *
 *  Re-asserting HUG is a NO-OP — Figma already believes it is hugging. Only a
 *  FIXED resize round-trip forces the relayout a childless node never gets.
 *  An unconstrained zero reset is required for truly empty content: a 1px
 *  seed contributes 1px forever, and ordinary resize(0,0) stores a nonzero
 *  minimum. Live FRAME, COMPONENT and SLOT probes on 2026-09-23 retained exact
 *  zero with resizeWithoutConstraints, while padding and declared sizes held.
 *
 *  GRID is excluded by the caller: a resize on a GRID frame silently reverts
 *  HUG tracks to FLEX (G8/GP4b), so the repair would cost more than the defect.
 *  A refusal, not a swallow: an axis that will not round-trip is named. */
const birthBoxRuntime = (has: boolean): string =>
  has
    ? `
function remeasureBirthBox(node, label, hasW, hasH) {
  for (const axis of ['Vertical', 'Horizontal']) {
    // A DECLARED SIZE IS NOT A BIRTH BOX. This repair dissolves Figma's
    // 100x100 default by shrinking a HUG axis to 0 and letting it re-measure
    // — which is right for a node whose size is supposed to come from its
    // content, and destructive for one the CONTRACT sized. A childless frame
    // has nothing to re-measure against, so its seed stays as empty extent.
    // MUI's switch-track is declared 34x14 and previously shipped 1x1 exactly
    // this way (the compile receipt's pin caught it, and the pin was right).
    if (axis === 'Horizontal' && hasW) continue;
    if (axis === 'Vertical' && hasH) continue;
    const prop = 'layoutSizing' + axis;
    let mode;
    try { mode = node[prop]; } catch (e) { degrade('FC-RT-BIRTH-BOX-UNREADABLE', node, '"' + label + '": ' + prop + ' could not be read, so the HUG birth-box re-measure was skipped on this axis', e); continue; }
    if (mode !== 'HUG') continue;
    try {
      node[prop] = 'FIXED';
      node.resizeWithoutConstraints(axis === 'Horizontal' ? 0 : node.width, axis === 'Vertical' ? 0 : node.height);
      node[prop] = 'HUG';
    } catch (e) {
      throw new Error(
        '"' + label + '": ' + axis.toLowerCase() + " axis reports HUG but kept Figma's 100px " +
        'birth box, and the FIXED round-trip that forces the re-measure was refused (' +
        e.message + ') — FC-SLOT-BIRTH-BOX',
      );
    }
  }
}
`
    : '';

/** Emits the birth-box re-measure at ONE of its two call sites.
 *
 *  TWO sites, because a variant COMPONENT reaches the canvas by two different
 *  paths and only one of them ran the repair. Measured on MUI Divider
 *  (set 83:1610, `amended:true, rebuiltVariants:3`): after the rt9 rebuild
 *  Inset was still 216x100 and Middle still 256x100. The AMEND path preserves
 *  the existing variant COMPONENT node and rebuilds only its interior, so
 *  buildNode — where the only call site lived — never runs on the root and the
 *  root keeps Figma's 100px birth box forever.
 *
 *  The layout default MIRRORS applyFrameSpec's (`spec.layout || {mode:
 *  'HORIZONTAL', ...}`). The first spelling guarded on `spec.layout &&`, which
 *  silently skipped every root that declares no layout — those nodes are
 *  auto-layout HORIZONTAL on canvas, not layout-less, so the guard was reading
 *  a fact the emitter had already defaulted away. */
const birthBoxCall = (has: boolean, nodeExpr: string, specExpr: string): string =>
  has
    ? `
  // FC-SLOT-BIRTH-BOX: dissolve Figma's 100x100 birth box now that every child
  // (including a slot's defaultContent) is in place. Only a node that ENDED UP
  // childless is affected — one with children has already relaid out — and GRID
  // is excluded because a resize there reverts HUG tracks to FLEX (G8/GP4b).
  // A DECLARED layout is required, and that is not the timidity it looks like.
  // I relaxed it to applyFrameSpec's default on the theory that a layout-less
  // root was a latent hole. It was speculation — the divider roots this fix
  // exists for all declare layout — and the canvas refuted it: MUI Switch's
  // switch-track is a childless FRAME with no declared layout that measures
  // 34x14 FIXED live (read from 21:612). Under the relaxed guard it entered
  // the re-measure, hugged to nothing and shipped 1x1, breaking the mui
  // compile receipt's 34x14 pin. A node the contract gave no layout is not a
  // node whose sizing this repair understands.
  //
  // \`children\` IS the container test, and it stays explicit: a TEXT node
  // answers 'layoutSizingVertical' in node just as truthfully as a frame does
  // and has no children array at all. Only FRAME / COMPONENT / SLOT carry a
  // birth box; a text or vector leaf measures itself.
  if (${specExpr}.layout && ${specExpr}.layout.mode !== 'GRID' &&
      'layoutSizingVertical' in ${nodeExpr} && ${nodeExpr}.children &&
      (${specExpr}.type === 'slot' || ${nodeExpr}.children.length === 0)) {
    // A compiled FILL is assigned by the parent after this child is built.
    // Do not reset that pending allocation to exact zero: Figma can retain
    // the zero extent after reporting FILL, hiding an otherwise valid paint.
    remeasureBirthBox(${nodeExpr}, ${specExpr}.type === 'slot' ? ${specExpr}.slotProperty : ${specExpr}.name,
      Boolean(${specExpr}.fillW || ${specExpr}.rootFillWidth || ${specExpr}.fixedWidth || (${specExpr}.lits && ${specExpr}.lits.width !== undefined)),
      Boolean(${specExpr}.fillH || ${specExpr}.fixedHeight || (${specExpr}.lits && ${specExpr}.lits.height !== undefined)));
  }`
    : '';

/** Runtime template revision — the emitted runtime salts specHash with this
 *  value (bump it whenever the RUNTIME template changes without a COMPONENTS
 *  JSON delta, or amend skips as "unchanged" and canvas keeps the old runtime
 *  behavior). EXPORTED because the plugin engine's specHash mirror
 *  (figma-sync/plugin/engine/entry.ts specHashOf) must salt identically:
 *  the exact-conversion wave introduced the salt in the emitted runtime only,
 *  and stored-vs-mirror equality (plugin-engine-check's own pin) failed by
 *  construction the moment the zip-stale failure in front of it was fixed. */
export const RUNTIME_EMIT_REV = 'rt23-lossless-canvas-snapshot-storage';

function componentHasJointPropertyReferences(component: ComponentData): boolean {
  const visit = (spec: NodeSpec): boolean =>
    Boolean(spec.visibleProp && (spec.contentProp || spec.type === 'slot')) ||
    (spec.children ?? []).some(visit);
  return [...component.variants, ...(component.stateVariants ?? [])].some(v => visit(v.spec));
}

function componentHasTextAppearanceFinalization(component:ComponentData):boolean {
  const visit=(s:NodeSpec):boolean=>Boolean(s.authoredTextAppearance||s.instanceAuthoredTextAppearance||s.textAppearanceTarget||s.instanceTextAppearances||s.textSizeTarget||s.instanceTextSizes||s.instanceIntrinsicPlacements)||
    Boolean(s.slotDefault?.some(item=>item.instanceAuthoredTextAppearance||item.instanceTextAppearances||item.instanceTextSizes||item.instanceIntrinsicPlacements))||(s.children??[]).some(visit);
  return [...component.variants,...(component.stateVariants??[])].some(v=>visit(v.spec));
}

/** Salt only components whose property or text-appearance paths changed.
 * Keep the plugin preview hash aligned with emitted specHash. */
export function figmaRuntimeRevision(component: ComponentData): string {
  return RUNTIME_EMIT_REV + (componentHasJointPropertyReferences(component)
    ? '|joint-property-references-v1' : '') + (componentHasTextAppearanceFinalization(component)
    ? '|text-appearance-property-finalization-v1' : '');
}

/** Contract → the single-component sync script text (pure). */
export function emitFigmaScript(contract: Contract, ctx: FigmaScriptCtx): string {
  return createFigmaEngine(ctx).buildComponentScript(
    contract,
    ctx.contracts,
    ctx.fileKey,
    ctx.mintedTokens,
  );
}

/** Native Figma cannot bind an enclosing component's properties to content
 * inside an instance slot. Insertion strips existing references; rebinding
 * throws. Keep compilation inspectable, but refuse writes before allocation. */
export function nativeCallerPropertyBlockers(data: ComponentData) {
  const found = new Map<string, { property: string; kind: 'TEXT' | 'BOOLEAN'; nodeName: string }>();
  const visit = (node: NodeSpec, insideCallerSlot: boolean) => {
    const inside = insideCallerSlot || node.callerSlotProperty !== undefined;
    if (inside) for (const [property, kind] of [[node.contentProp, 'TEXT'], [node.visibleProp, 'BOOLEAN']] as const) {
      if (property) found.set(JSON.stringify([property, kind, node.name]), { property, kind, nodeName: node.name });
    }
    node.children?.forEach(child => visit(child, inside));
  };
  [...data.variants, ...(data.stateVariants ?? [])].forEach(variant => visit(variant.spec, false));
  return [...found.values()];
}

/** Promote parent TEXT mappings inside caller slots to direct canvas editing.
 * Figma strips or rejects enclosing component-property references at this
 * boundary, while the TEXT node itself remains editable. BOOLEAN visibility
 * mappings still require a different representation and remain blockers. */
function lowerNativeCallerContentSpecs(variants: VariantSpec[]) {
  const visit = (node: NodeSpec, insideCallerSlot: boolean) => {
    const inside = insideCallerSlot || node.callerSlotProperty !== undefined;
    if (inside && node.contentProp !== undefined) {
      if (node.type !== 'text' || node.callerContentProp !== undefined)
        throw Error('FIGMA_CALLER_SLOT_TEXT_MAPPING_INVALID');
      node.callerContentProp = node.contentProp;
      delete node.contentProp;
    }
    node.children?.forEach(child => visit(child, inside));
  };
  variants.forEach(variant => visit(variant.spec, false));
}

export function nativeCallerContentMappings(data: ComponentData) {
  const found = new Map<string, { property: string; nodeName: string }>();
  const visit = (node: NodeSpec) => {
    if (node.callerContentProp)
      found.set(JSON.stringify([node.callerContentProp, node.name]), {
        property: node.callerContentProp, nodeName: node.name,
      });
    node.children?.forEach(visit);
  };
  [...data.variants, ...(data.stateVariants ?? [])].forEach(variant => visit(variant.spec));
  return [...found.values()];
}

/**
 * The compiled engine over one token corpus: reuse it across contracts (the
 * CLI builds it once for all 51). All functions inside are the generator's
 * own code, moved verbatim — evals/golden.json guards every emitted byte.
 */
export function createFigmaEngine(input: FigmaEngineInput) {
  // Actual source Part objects are paired at the existing lowering sites. A
  // post-hoc layer-name walk cannot establish this identity (names can repeat,
  // and layout lowering may reorder or expand nodes).
  const nativePartOrigins = new WeakMap<NodeSpec, Part>();
  // Proof-only state: native channel misses must not turn a collapsing CSS
  // height ceiling into a positive sibling allocation. Resolve at the exact
  // source lowering site while this variant's substitutions are available.
  const nativePositiveHeightCeiling = new WeakMap<NodeSpec, boolean>();
  const borrowedCallerWidths = new WeakMap<NodeSpec,{fixed?:NodeSpec['fixedWidth'];literal?:number;rootNeutral:boolean}>();
  const nativeWidthFacts = new WeakMap<NodeSpec,{neutralBox:boolean;zeroOwn:boolean;noOwnWidth:boolean}>();
  const recordNativePartOrigin = (spec:NodeSpec, part:Part, subst:Record<string,string>):void => {
    nativePartOrigins.set(spec,part);
    const refs=resolveTokens(part,subst),literals={...resolveLiterals(part,subst),...part.declared};
    const widthValue=(channel:string):unknown=>{
      const token=refs[channel];if(token===undefined)return literals[channel];
      try{return resolveLiteral(token.slice(1,-1).replace(/\{([^}]+)\}/g,(_,name:string)=>subst[name]??`{${name}}`));}catch{return undefined;}
    };
    const absent=(channel:string)=>refs[channel]===undefined&&literals[channel]===undefined;
    const zero=(channel:string)=>absent(channel)||widthValue(channel)===0||widthValue(channel)==='0px';
    const constraints=['min-width','min-inline-size','padding','padding-inline','padding-block','padding-left','padding-right','padding-top','padding-bottom','margin','margin-inline','margin-block','margin-left','margin-right','margin-top','margin-bottom','border-width','border-left-width','border-right-width','border-top-width','border-bottom-width','gap','column-gap','row-gap'];
    const display=absent('display')?part.layout?.display:widthValue('display');
    const widthOwningDisplay=absent('display')&&display===undefined||['block','inline-block','flex','inline-flex','grid','inline-grid','flow-root'].includes(String(display));
    const neutralBox=widthOwningDisplay&&!part.stylesWhen?.length&&!part.states&&!part.statesByProp&&absent('aspect-ratio')&&constraints.every(zero)&&
      ['border-style','border-left-style','border-right-style','border-top-style','border-bottom-style'].every(channel=>absent(channel)||['none','hidden'].includes(String(widthValue(channel))))&&
      ['max-width','max-inline-size'].every(channel=>absent(channel)||widthValue(channel)==='none');
    nativeWidthFacts.set(spec,{neutralBox,
      zeroOwn:neutralBox&&['width','inline-size'].every(channel=>zero(channel)||['auto','fit-content','min-content','max-content'].includes(String(widthValue(channel)))),
      noOwnWidth:['width','inline-size','min-width','max-width','min-inline-size','max-inline-size','flex-basis','flex'].every(absent)});
    const ref=refs['max-height'];
    let value:unknown=literals['max-height'];
    if(ref!==undefined){
      const path=ref.slice(1,-1).replace(/\{([^}]+)\}/g,(_,name:string)=>subst[name]??`{${name}}`);
      try{value=resolveLiteral(path);}catch{value=undefined;}
    }
    const absentMaximum=ref===undefined&&literals['max-height']===undefined;
    const positive=typeof value==='number'?Number.isFinite(value)&&value>0:
      typeof value==='string'&&/^(?:\d+(?:\.\d+)?|\.\d+)px$/.test(value)&&parseFloat(value)>0;
    nativePositiveHeightCeiling.set(spec,absentMaximum||value==='none'||positive);
  };
  // This new carrier alone gets complete side initialization; outline previews
  // and the older inward stroke paths retain their existing compilation.
  const outsideBorderSpecs = new WeakSet<NodeSpec>();
  const compilingCallerDeps = new Set<string>();
  const compiledData = new WeakMap<ComponentData, string>();
  const nativeCandidateData = new WeakSet<ComponentData>();
  const boundPaintPermit = Symbol('bound-paint-comparison');
  const boundPaintData = new WeakSet<ComponentData>();
  const variableCollection = input.variableCollection;
  const mode = input.mode === undefined ? 'light' : input.mode;
  const brand = input.brand === undefined ? 'default' : input.brand;
  const isTree = (value: unknown): value is Record<string, unknown> =>
    value !== null && typeof value === 'object' && !Array.isArray(value);
  if ((mode !== 'light' && mode !== 'dark') ||
      !Object.hasOwn(input.tokens, mode) || !isTree(input.tokens[mode])) {
    throw new Error('FIGMA_CONTEXT_MODE_INVALID: select an existing light or dark token tree');
  }
  if (typeof brand !== 'string' || !brand || !isTree(input.tokens.brands) ||
      !Object.hasOwn(input.tokens.brands, brand) || !isTree(input.tokens.brands[brand])) {
    throw new Error('FIGMA_CONTEXT_BRAND_INVALID: select an existing brand token tree');
  }
  const flatten = flattenTokens;
  const primitives = flatten(input.tokens.primitives);
  const semantic = flatten(input.tokens.semantic);
  const light = flatten(input.tokens.light);
  const dark = flatten(input.tokens.dark);

  // Brand dimension (mirrors scripts/build-tokens.mjs discovery): one Figma
  // collection "Brand" whose modes are the brand names — the enterprise
  // collection-per-dimension pattern. Semantic aliases route through it.
  const brandNames = Object.keys(input.tokens.brands)
    .sort((a, b) => (a === 'default' ? -1 : b === 'default' ? 1 : a.localeCompare(b)));
  const brandModes = new Map(
    brandNames.map((n) => [n, flatten(input.tokens.brands[n])]),
  );

  const figmaName = (dotPath: string) => dotPath.split('.').join('/');
  const cssVarName = (dotPath: string) => `var(--${dotPath.split('.').join('-')})`;

  // Token entries and selected context are fixed for this engine instance.
  const all = new Map([...primitives, ...brandModes.get(brand)!, ...semantic, ...(mode === 'dark' ? dark : light)]);

  function resolveLiteral(dotPath: string): unknown {
    // All compile-time scalar lowering shares the host-selected context;
    // native variable binding/mode selection remains a separate operation.
    let entry = all.get(dotPath);
    let guard = 0;
    while (entry && guard++ < 10) {
      const target = aliasTarget(entry.value);
      if (!target) {
        // A composite (DTCG shadow/typography object, an array) is not a
        // literal any emitter can place: `String()` downstream spelled it
        // "[object Object]" and px() made it NaN, silently. Refuse by name.
        if (entry.value !== null && typeof entry.value === 'object') {
          throw new Error(
            `Token "${dotPath}" resolves to a ${Array.isArray(entry.value) ? 'array' : 'object-form'} $value ` +
              `(${Array.isArray(entry.value) ? `${entry.value.length} entries` : Object.keys(entry.value as object).join(', ')}) — ` +
              'Figma variables hold one string/number/colour; flatten the composite into scalar tokens.',
          );
        }
        return entry.value;
      }
      entry = all.get(target);
    }
    throw new Error(`Cannot resolve token "${dotPath}"`);
  }

const FONT_STYLE_BY_WEIGHT: Record<number, string> = {
  100: 'Thin',
  200: 'Extra Light',
  300: 'Light',
  400: 'Regular',
  500: 'Medium',
  600: 'Semi Bold',
  700: 'Bold',
  800: 'Extra Bold',
  900: 'Black',
};

/**
 * EVERYTHING THAT WAS NOT A COLOUR OR A FONT STACK USED TO BECOME A FLOAT, and
 * `figmaValue` forced it through `px()`, which strips the unit. Polaris ships a
 * `0ms` duration token: it was published as the Figma FLOAT 0, i.e. as ZERO
 * PIXELS — a different fact from "no delay", and nothing said so. `100%` would
 * have become a hard 100px the same way.
 *
 * `core/token-set.ts` — the sibling that compiles a foreign token set — already
 * had this right: try a numeric read, fall back to STRING. A Figma STRING
 * variable holds "0ms" losslessly. Two doors into the same product disagreeing
 * about a token's type is worse than either rule alone, so they now agree.
 * Carriage, not refusal: the fact survives, it just stops claiming to be px.
 */
function figmaType(entry: TokenEntry): 'COLOR' | 'FLOAT' | 'STRING' {
  if (entry.type === 'color') return 'COLOR';
  if (entry.type === 'fontFamily') return 'STRING';
  // AN ALIAS IS NOT A LITERAL — but it is not automatically a FLOAT either.
  // Brand and semantic entries carry "{space.150}", a pointer, and the emitted
  // record spells the target in `perBrand`/`light`/`dark`, using this only to
  // declare the Figma resolvedType. Running the dimension test on the alias
  // TEXT retyped every aliasing dimension token to STRING (the golden manifest
  // caught it); answering "always FLOAT" then broke it the other way. An
  // adversarial probe reproduced the failure through the real
  // buildTokensScript: primitive `motion/duration/fast` correctly became
  // STRING while a semantic alias to it stayed FLOAT, and the runtime does
  // createVariable(..., 'FLOAT') then setValueForMode({type:'VARIABLE_ALIAS'})
  // — FIGMA REFUSES AN ALIAS ACROSS RESOLVED TYPES, so that is a hard
  // live-canvas failure where the old (wrong but bindable) code merely lied.
  // Resolve the chain and type on the TERMINAL entry.
  const target = aliasTarget(entry.value);
  if (target !== null) {
    const seen = new Set<string>();
    let cur: string | null = target;
    while (cur !== null && !seen.has(cur)) {
      seen.add(cur);
      const hop: TokenEntry | undefined = primitives.get(cur);
      if (!hop) return 'FLOAT'; // unresolvable target: keep the historical spelling
      const next = aliasTarget(hop.value);
      if (next === null) return figmaType(hop);
      cur = next;
    }
    return 'FLOAT';
  }
  return pxOrNull(entry.value) === null ? 'STRING' : 'FLOAT';
}

function figmaValue(entry: TokenEntry): unknown {
  if (entry.type === 'color' || entry.type === 'fontFamily') return entry.value;
  if (aliasTarget(entry.value) !== null) return entry.value;
  const n = pxOrNull(entry.value);
  return n === null ? String(entry.value) : n;
}

/** The tokens step's shape referee: a `$value` that is not a string or number
 *  (an object-form shadow/typography composite, an array of layers, a
 *  boolean, null) has no Figma variable shape. `String()` turned it into
 *  "[object Object]" and that text shipped as a STRING variable — reported as
 *  synced, drawing nothing. Refused BY NAME at plan time (figma:plan / the
 *  CLI), so the first-party script can never carry one. */
function refuseCompositeValue(dotPath: string, entry: TokenEntry): void {
  const v = entry.value;
  if (typeof v === 'string' || typeof v === 'number') return;
  const shape =
    v === undefined ? 'no $value'
    : v === null ? 'null'
    : Array.isArray(v) ? `array[${v.length}]`
    : typeof v === 'object' ? `object-form {${Object.keys(v as object).join(', ')}}`
    : typeof v;
  throw new Error(
    `Token "${dotPath}" carries a $value no Figma variable can hold (${shape}) — ` +
      'variables hold one string/number/colour; flatten the composite (shadow → color/offsetX/offsetY/blur/spread, ' +
      'typography → fontFamily/fontSize/…) into scalar tokens before generating.',
  );
}

function scopesFor(dotPath: string, entry: TokenEntry): string[] {
  if (entry.type === 'color') return ['ALL_FILLS', 'STROKE_COLOR'];
  if (dotPath.startsWith('space')) return ['GAP', 'WIDTH_HEIGHT'];
  if (dotPath.startsWith('size') || dotPath.startsWith('container')) return ['WIDTH_HEIGHT'];
  if (dotPath.startsWith('radius')) return ['CORNER_RADIUS'];
  if (dotPath.startsWith('border-width') || dotPath.startsWith('border.width'))
    return ['STROKE_FLOAT'];
  if (entry.type === 'fontWeight') return ['FONT_WEIGHT'];
  if (entry.type === 'fontFamily') return ['FONT_FAMILY'];
  if (dotPath.includes('font') && dotPath.includes('size')) return ['FONT_SIZE'];
  if (dotPath.startsWith('opacity')) return ['OPACITY'];
  return ['ALL_SCOPES'];
}

// ---------------------------------------------------------------------------
// Text styles derived from semantic typography tokens.
//
// Real design systems ship NAMED text styles, not per-node font soup. Every
// semantic `font.<group>.size` leaf mints one style whose name mirrors the
// token path ("control/md" ← font.control.size.md, "badge" ← font.badge.size).
// The style's weight comes from the group's `font.<group>.weight` token when
// declared, else the runtimes' text default ('Medium') — the same fallback a
// bound text node gets, so definitions and consumers can match EXACTLY.
// Family is Inter: font stacks are not canvas-representable (documented
// fidelity scope, same as raw text nodes today). Primitive font.size.* stays
// style-less — text styles are semantic roles, not a size ramp.
// ---------------------------------------------------------------------------

let preferNativeTextVariables = false;
const implicitTextStyles = new Set<DerivedTextStyle>();
interface DerivedTextStyle {
  lineHeight?: StyleLineHeight;
  name: string;
  /** The semantic size-token dot-path — the style's IDENTITY marker on the
   *  canvas (sharedPluginData ds_contracts/textStyleToken; rename-safe). */
  tokenPath: string;
  fontSize: number;
  fontStyle: string;
  sourceStyleKey?: string;
}

function deriveTextStyles(): {
  /** Canvas upsert list — one entry per semantic style name. */
  styles: DerivedTextStyle[];
  /** Every font-size token path that carries identity → its style (aliases
   *  share one canvas style when names match). */
  byTokenPath: Map<string, DerivedTextStyle>;
} {
  const styles: DerivedTextStyle[] = [];
  const byTokenPath = new Map<string, DerivedTextStyle>();
  const byName = new Map<string, DerivedTextStyle>();
  for (const [p] of semantic) {
    const m = p.match(/^font\.(.+?)\.size(?:\.([^.]+))?$/);
    if (!m) continue;
    const group = m[1];
    const name = [group, ...(m[2] ? [m[2]] : [])].join('/').split('.').join('/');
    const weightPath = `font.${group}.weight`;
    const fontStyle = semantic.has(weightPath)
      ? (FONT_STYLE_BY_WEIGHT[px(resolveLiteral(weightPath))] ?? 'Medium')
      : 'Medium';
    const style: DerivedTextStyle = {
      name,
      tokenPath: p,
      fontSize: px(resolveLiteral(p)),
      fontStyle,
    };
    implicitTextStyles.add(style);
    styles.push(style);
    byName.set(name, style);
    byTokenPath.set(p, style);
  }
  // Exact text-style identity from mint metadata. Prefer imported.text.*
  // (designer vocabulary shared across components) as the canonical upsert
  // tokenPath, then map every component-path axis leaf
  // (imported.avatar.text.font-size.xl) to the same style by name so
  // matchTextStyle resolves whichever path the contract binds.
  const importedFontSize = /^(.+)\.font-size(?:\.[^.]+)?$/;
  const preferShared = (path: string) => path.startsWith('imported.text.');
  const candidates: Array<{
    path: string;
    identity: { name: string; key?: string; weight?: number };
  }> = [];
  for (const [p, entry] of primitives) {
    if (!importedFontSize.test(p)) continue;
    const identity = (
      entry.extensions as
        | {
            dsContracts?: {
              textStyle?: {
                name?: unknown;
                key?: unknown;
                weight?: unknown;
              };
            };
          }
        | undefined
    )?.dsContracts?.textStyle;
    if (!identity || typeof identity.name !== 'string') continue;
    candidates.push({
      path: p,
      identity: {
        name: identity.name,
        ...(typeof identity.key === 'string' ? { key: identity.key } : {}),
        ...(typeof identity.weight === 'number' ? { weight: identity.weight } : {}),
      },
    });
  }
  candidates.sort((a, b) => {
    const pref = Number(preferShared(b.path)) - Number(preferShared(a.path));
    return pref !== 0 ? pref : a.path.localeCompare(b.path);
  });
  for (const { path: p, identity } of candidates) {
    const group = p.replace(/\.font-size(?:\.[^.]+)?$/, '');
    const weightPath = `${group}.font-weight`;
    const knownStyle = byName.get(identity.name);
    const fontSize = px(resolveLiteral(p));
    const keyedPeer = identity.key && knownStyle?.sourceStyleKey === identity.key && knownStyle.fontSize === fontSize ? knownStyle : undefined;
    const fontStyle =
      typeof identity.weight === 'number'
        ? (FONT_STYLE_BY_WEIGHT[identity.weight] ?? 'Medium')
        : primitives.has(weightPath)
          ? (FONT_STYLE_BY_WEIGHT[px(resolveLiteral(weightPath))] ?? 'Medium')
          : keyedPeer?.fontStyle ?? 'Medium';
    const lineHeight = capturedStyleLineHeight(p, identity, (path) => {
      const entry = primitives.get(path);
      if (!entry) return undefined;
      const extensions = entry.extensions as { dsContracts?: { textStyle?: { name?: unknown; key?: unknown } } } | undefined;
      return { value: resolveLiteral(path), identity: extensions?.dsContracts?.textStyle };
    });
    let style = byName.get(identity.name);
    if (!style) {
      style = {
        name: identity.name,
        tokenPath: p,
        fontSize,
        fontStyle,
        ...(lineHeight ? { lineHeight } : {}),
        ...(identity.key ? { sourceStyleKey: identity.key } : {}),
      };
      styles.push(style);
      byName.set(identity.name, style);
    } else if (style.fontSize !== fontSize || style.fontStyle !== fontStyle || !sameStyleLineHeight(style.lineHeight, lineHeight)) {
      // Same semantic name with contradictory size/weight — never let one
      // definition silently win (exact text-style identity fails closed).
      throw new Error(
        `text-style-identity-refused: text style ${JSON.stringify(identity.name)} has conflicting definitions ` +
          `(${style.fontSize}px/${style.fontStyle} via ${style.tokenPath} vs ${fontSize}px/${fontStyle} via ${p})`,
      );
    } else if (!style.sourceStyleKey && identity.key) {
      style.sourceStyleKey = identity.key;
    }
    implicitTextStyles.delete(style);
    byTokenPath.set(p, style);
  }
  styles.sort((a, b) => a.name.localeCompare(b.name));
  return { styles, byTokenPath };
}

const { styles: derivedTextStyles, byTokenPath: textStyleByTokenPath } =
  deriveTextStyles();

// ---------------------------------------------------------------------------
// 01-tokens.js (unchanged mechanism from v1)
// ---------------------------------------------------------------------------

function buildTokensScript(fileKey: string | null): string {
  for (const [p, entry] of primitives) refuseCompositeValue(p, entry);
  for (const [p, entry] of semantic) refuseCompositeValue(p, entry);
  for (const [p, entry] of light) refuseCompositeValue(p, entry);
  for (const [p, entry] of dark) refuseCompositeValue(p, entry);
  for (const [, tokens] of brandModes) for (const [p, entry] of tokens) refuseCompositeValue(p, entry);
  const prim = [...primitives].map(([p, entry]) => ({
    name: figmaName(p),
    type: figmaType(entry),
    value: figmaValue(entry),
    scopes: scopesFor(p, entry),
    codeSyntax: cssVarName(p),
  }));

  // Brand collection payload: per-variable alias target per brand mode.
  const brandDefault = brandModes.get('default')!;
  const brand: Array<Record<string, unknown>> = [];
  for (const [p, entry] of brandDefault) {
    const perBrand: Record<string, string> = {};
    for (const [brandName, tokens] of brandModes) {
      const target = aliasTarget(tokens.get(p)?.value);
      if (!target) throw new Error(`Brand token "${p}" must be an alias in brand "${brandName}"`);
      perBrand[pascal(brandName)] = figmaName(target);
    }
    brand.push({
      name: figmaName(p),
      type: figmaType(entry),
      perBrand,
      scopes: scopesFor(p.replace(/^brand\./, ''), entry),
      codeSyntax: cssVarName(p),
    });
  }

  const sem: Array<Record<string, unknown>> = [];
  for (const [p, entry] of semantic) {
    const target = aliasTarget(entry.value);
    if (!target) throw new Error(`Semantic token "${p}" must be an alias`);
    sem.push({
      name: figmaName(p),
      type: figmaType(entry),
      light: figmaName(target),
      dark: figmaName(target),
      scopes: scopesFor(p, entry),
      codeSyntax: cssVarName(p),
    });
  }
  for (const [p, entry] of light) {
    const lightTarget = aliasTarget(entry.value);
    const darkEntry = dark.get(p);
    const darkTarget = darkEntry ? aliasTarget(darkEntry.value) : null;
    if (!lightTarget || !darkTarget)
      throw new Error(`Mode token "${p}" must be an alias in both modes`);
    sem.push({
      name: figmaName(p),
      type: figmaType(entry),
      light: figmaName(lightTarget),
      dark: figmaName(darkTarget),
      scopes: scopesFor(p, entry),
      codeSyntax: cssVarName(p),
    });
  }

  return `// GENERATED by scripts/generate-figma.ts — DO NOT EDIT.
// Source of truth: tokens/*.tokens.json
// Upserts variable collections: Primitives (mode "Value"), Brand (one mode
// per brand), Semantic (modes "Light"/"Dark", aliasing primitives AND brand).
// Leftovers in those three collections are NAMED; they are removed only when
// globalThis.DS_PRUNE_TOKENS === true (opt-in, FC-APPLY-TOKENS-NOT-PRUNED).
// Designer-edited variable VALUES are NAMED (variableDrift) and kept unless
// globalThis.DS_OVERWRITE_TOKENS === true (FC-APPLY-TOKENS-KEEP-EDITS).
const PRIMITIVES = ${JSON.stringify(prim)};
const BRAND = ${JSON.stringify(brand)};
const BRAND_MODES = ${JSON.stringify(brandNames.map((n) => pascal(n)))};
const SEMANTIC = ${JSON.stringify(sem)};
// Named text styles derived from semantic font.<group>.size tokens.
const TEXT_STYLES = ${JSON.stringify(derivedTextStyles)};

// File guard: multi-file bridge routing has been observed to hit the wrong
// file — never write without verifying the target, nor when Figma names none.
const EXPECTED_FILE_KEY = ${JSON.stringify(fileKey)};
if (EXPECTED_FILE_KEY && figma.fileKey !== EXPECTED_FILE_KEY) {
  throw new Error('WRONG FILE: expected ' + EXPECTED_FILE_KEY + ', got ' + (figma.fileKey || 'no file key from Figma'));
}

function hexToRgb(value) {
  // Foreign DTCG wraps carry color values VERBATIM — Polaris spells them as
  // 'rgba(r, g, b, a)' strings, not hex (the Phase B live run failed on
  // setValueForMode with NaN channels; the fix now lives at the source).
  // Accepts #rgb / #rrggbb / #rrggbbaa and rgb() / rgba(); alpha preserved.
  const v = String(value).trim();
  const fn = v.match(/^rgba?\\(([^)]+)\\)$/);
  if (fn) {
    const parts = fn[1].split(/[\\s,/]+/).filter(Boolean).map(parseFloat);
    const c = { r: parts[0] / 255, g: parts[1] / 255, b: parts[2] / 255 };
    if (parts.length > 3 && !Number.isNaN(parts[3])) c.a = parts[3];
    return c;
  }
  let h = v.replace('#', '');
  if (h.length === 3) h = h.split('').map((ch) => ch + ch).join('');
  const c = {
    r: parseInt(h.slice(0, 2), 16) / 255,
    g: parseInt(h.slice(2, 4), 16) / 255,
    b: parseInt(h.slice(4, 6), 16) / 255,
  };
  if (h.length === 8) c.a = parseInt(h.slice(6, 8), 16) / 255;
  return c;
}

const collections = await figma.variables.getLocalVariableCollectionsAsync();
const allVars = await figma.variables.getLocalVariablesAsync();
const varsIn = (col) => allVars.filter((v) => v.variableCollectionId === col.id);
${guardedValueUpsertRuntime()}
let prim = collections.find((c) => c.name === 'Primitives');
if (!prim) prim = figma.variables.createVariableCollection('Primitives');
if (prim.modes[0].name !== 'Value') prim.renameMode(prim.modes[0].modeId, 'Value');
const primModeId = prim.modes[0].modeId;
const primByName = {};
for (const v of varsIn(prim)) primByName[v.name] = v;
let createdPrim = 0;
for (const t of PRIMITIVES) {
  let v = primByName[t.name];
  const isNew = !v;
  if (!v) {
    v = figma.variables.createVariable(t.name, prim, t.type);
    primByName[t.name] = v;
    createdPrim++;
  }
  applyValue(v, primModeId, 'Value', t.type === 'COLOR' ? hexToRgb(t.value) : t.value, isNew);
  v.scopes = t.scopes;
  v.setVariableCodeSyntax('WEB', t.codeSyntax);
}

let brandCol = collections.find((c) => c.name === 'Brand');
if (!brandCol) brandCol = figma.variables.createVariableCollection('Brand');
if (brandCol.modes[0].name !== BRAND_MODES[0]) brandCol.renameMode(brandCol.modes[0].modeId, BRAND_MODES[0]);
const brandModeIds = {};
brandModeIds[BRAND_MODES[0]] = brandCol.modes[0].modeId;
for (const modeName of BRAND_MODES.slice(1)) {
  const existing = brandCol.modes.find((m) => m.name === modeName);
  brandModeIds[modeName] = existing ? existing.modeId : brandCol.addMode(modeName);
}
const brandByName = {};
for (const v of varsIn(brandCol)) brandByName[v.name] = v;
let createdBrand = 0;
for (const t of BRAND) {
  let v = brandByName[t.name];
  const isNew = !v;
  if (!v) {
    v = figma.variables.createVariable(t.name, brandCol, t.type);
    brandByName[t.name] = v;
    createdBrand++;
  }
  for (const modeName of BRAND_MODES) {
    const target = primByName[t.perBrand[modeName]];
    if (!target) throw new Error('Missing primitive ' + t.perBrand[modeName] + ' for ' + t.name);
    applyValue(v, brandModeIds[modeName], modeName, { type: 'VARIABLE_ALIAS', id: target.id }, isNew);
  }
  v.scopes = t.scopes;
  v.setVariableCodeSyntax('WEB', t.codeSyntax);
}

let sem = collections.find((c) => c.name === 'Semantic');
if (!sem) sem = figma.variables.createVariableCollection('Semantic');
if (sem.modes[0].name !== 'Light') sem.renameMode(sem.modes[0].modeId, 'Light');
const lightModeId = sem.modes[0].modeId;
let darkMode = sem.modes.find((m) => m.name === 'Dark');
const darkModeId = darkMode ? darkMode.modeId : sem.addMode('Dark');
const semByName = {};
for (const v of varsIn(sem)) semByName[v.name] = v;
let createdSem = 0;
for (const t of SEMANTIC) {
  let v = semByName[t.name];
  const isNew = !v;
  if (!v) {
    v = figma.variables.createVariable(t.name, sem, t.type);
    semByName[t.name] = v;
    createdSem++;
  }
  const lightVar = primByName[t.light] || brandByName[t.light];
  const darkVar = primByName[t.dark] || brandByName[t.dark];
  if (!lightVar || !darkVar) throw new Error('Missing primitive/brand for ' + t.name);
  applyValue(v, lightModeId, 'Light', { type: 'VARIABLE_ALIAS', id: lightVar.id }, isNew);
  applyValue(v, darkModeId, 'Dark', { type: 'VARIABLE_ALIAS', id: darkVar.id }, isNew);
  v.scopes = t.scopes;
  v.setVariableCodeSyntax('WEB', t.codeSyntax);
}

const owned = new Map();
owned.set(prim.id, new Set(PRIMITIVES.map((t) => t.name)));
owned.set(brandCol.id, new Set(BRAND.map((t) => t.name)));
owned.set(sem.id, new Set(SEMANTIC.map((t) => t.name)));
${ownedCollectionPruneRuntime()}

// Text styles: upsert by IDENTITY MARKER (ds_contracts/textStyleToken =
// the semantic size-token path), never by name — a rename on either side
// must not fork identity, and a foreign style that happens to share a name
// is never touched (same rule as component sets). Idempotent: re-runs
// update the marked style in place.
const localTextStyles = await figma.getLocalTextStylesAsync();
const styleByToken = {};
for (const s of localTextStyles) {
  const tp = s.getSharedPluginData('ds_contracts', 'textStyleToken');
  if (tp) styleByToken[tp] = s;
}
let createdStyles = 0;
for (const t of TEXT_STYLES) {
  let s = styleByToken[t.tokenPath];
  if (!s) {
    s = figma.createTextStyle();
    s.setSharedPluginData('ds_contracts', 'textStyleToken', t.tokenPath);
    styleByToken[t.tokenPath] = s;
    createdStyles++;
  }
  if (t.sourceStyleKey) {
    s.setSharedPluginData('ds_contracts', 'sourceTextStyleKey', t.sourceStyleKey);
  }
  await figma.loadFontAsync({ family: 'Inter', style: t.fontStyle });
  s.name = t.name;
  s.fontName = { family: 'Inter', style: t.fontStyle };
  s.fontSize = t.fontSize;
  s.lineHeight = t.lineHeight || { unit: 'AUTO' };
  s.description = 'ds_contracts: derived from tokens/' + t.tokenPath;
}

reportVariableDrift('Primitives/Brand/Semantic');
return {
  primitives: { collectionId: prim.id, total: PRIMITIVES.length, created: createdPrim },
  brand: { collectionId: brandCol.id, modes: BRAND_MODES, total: BRAND.length, created: createdBrand },
  semantic: { collectionId: sem.id, total: SEMANTIC.length, created: createdSem },
  textStyles: { total: TEXT_STYLES.length, created: createdStyles },
  pruned,
  leftovers,
  pruneSkipped,
  variableDrift,
  driftOverwritten: DS_OVERWRITE_TOKENS,
};
`;
}

// ---------------------------------------------------------------------------
// Node specs — the compiled form of a contract's anatomy tree
// ---------------------------------------------------------------------------



interface TextCtx {
  textFill?: string;
  /** Token dot-path behind textFill — icon parts resolve it to a literal hex. */
  textFillPath?: string;
  /** R7 LITERAL INK (2026-08-22, core/root-text-check.ts): a part's
   *  `literals.color`, compile-parsed — the TEXT fill when no token binds
   *  the channel on the same part. Inherited by text / icon children exactly
   *  as textFill is; a child's own `color` (token OR literal) replaces it.
   *  Until this round applyLiterals had no `color` case: the ink compiled to
   *  nothing, the text drew Figma's default black, and nothing named it. */
  textFillLit?: { r: number; g: number; b: number; a?: number };
  /** The same literal as CSS text — what an icon child bakes into its glyph
   *  markup in place of the token path's resolved literal (iconSvg). */
  textFillLitCss?: string;
  /** RC7 — THE PLACEHOLDER PLANE'S INK. `placeholder-color` is a SYNTHETIC
   *  channel (extract/computed/lib.ts foldPlaceholderInk hoists
   *  `::placeholder{color}` onto its host when it DIFFERS from the host's
   *  own `color`). It rides the text context exactly as `color` does so a
   *  child control inherits nothing it was not given, and it is consumed
   *  ONLY by the placeholder text node — the control's own `color` keeps
   *  painting the VALUE ink everywhere else. */
  placeholderFill?: string;
  placeholderFillLit?: { r: number; g: number; b: number; a?: number };
  placeholderFillLitCss?: string;
  /** Round 4: token dot-path behind a part's CSS `fill` channel — promoted
   *  svg hosts' glyph paint (attribute-less paths inherit it). */
  glyphFillPath?: string;
  fontSize?: number;
  fontStyle?: string;
  /** Token dot-path behind fontSize — text nodes whose bindings exactly match
   *  a derived text style's definition carry that style (see matchTextStyle). */
  fontSizePath?: string;
  /** The same token in Figma's slash spelling — bound to `fontSize` when the
   *  node cannot ride a style (see NodeSpec.fontSizeVar). */
  fontSizeVar?: string;
  /** Weight token in slash form. See NodeSpec.fontWeightVar for the legacy
   * stamp and explicit text-template binding paths. */
  fontWeightVar?: string;
  /** Line-height token in slash form. See NodeSpec.lineHeightVar. */
  lineHeightVar?: string;
  /** Resolved line height — see NodeSpec.lineHeight. */
  lineHeight?: number | { value: number; unit: 'PIXELS' | 'PERCENT' };
  /** v15: PIXEL letter spacing — resolved literal (lineHeight discipline). */
  letterSpacing?: number;
  /** v15 declared text facts (draw verdicts) — inherited to text children
   *  like every other text channel. */
  textCase?: NodeSpec['textCase'];
  textDecoration?: NodeSpec['textDecoration'];
  textAlignH?: NodeSpec['textAlignH'];
  fontFamily?: string;
  textTruncation?: boolean;
  /** FC-FONT-SLANT-NOT-CARRIED: the declared `font-style` slant. It is kept
   *  SEPARATE from `fontStyle` (which is Figma's WEIGHT name) rather than
   *  baked into it, because the two arrive from different channels and in
   *  either order — a child that binds its own `font-weight` token rewrites
   *  `fontStyle` wholesale (applyTokens), which would silently erase a slant
   *  inherited from its parent. Composed into the face name once, at the
   *  spec boundary (figmaFaceStyle). */
  fontItalic?: boolean;
}

/** TextCtx → the Figma face name. Inter spells the italic faces
 *  "<Weight> Italic", except weight 400 whose italic is plain "Italic" (there
 *  is no "Regular Italic"). Non-italic contexts return exactly what the
 *  weight resolution produced, so slant-free corpora emit byte-identically. */
const figmaFaceStyle = (ctx: TextCtx): string => {
  const weight = ctx.fontStyle ?? 'Medium';
  if (!ctx.fontItalic) return weight;
  return weight === 'Regular' ? 'Italic' : `${weight} Italic`;
};

/** The dump v1.2 single-DROP_SHADOW box-shadow grammar
 *  ("0px 2px 4px [2px] #00000029") → the runtime effect struct. Anything
 *  else (multi-shadow, keywords, rgba()) has no canvas projection — the
 *  proposer only ever mints this grammar; foreign spellings stay CSS-only. */
function parseBoxShadow(value: string): NodeSpec['dropShadow'] | undefined {
  const m = value.trim().match(/^(-?[\d.]+)px (-?[\d.]+)px ([\d.]+)px(?: (-?[\d.]+)px)? (#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?)$/);
  if (!m) return undefined;
  const out: NodeSpec['dropShadow'] = { x: parseFloat(m[1]), y: parseFloat(m[2]), radius: parseFloat(m[3]), color: m[5].toLowerCase() };
  if (m[4] !== undefined && parseFloat(m[4]) !== 0) out.spread = parseFloat(m[4]);
  return out;
}

/** Split a CSS value list on TOP-LEVEL commas (commas inside function
 *  parentheses — rgba(), gradients — do not split). */
function splitTopLevel(value: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of value) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** A CSS color literal → RGBA floats, using the shared OKLab conversion. */
function parseCssColor(v: string): { r: number; g: number; b: number; a?: number } | undefined {
  const modern = okColorToRgba(v);
  if (modern) return Object.values(modern).every(Number.isFinite)
    ? { r: modern.r / 255, g: modern.g / 255, b: modern.b / 255, a: modern.a } : undefined;
  return parseLitColor(v);
}

/** v15 (S4/matrix a.1): the FULL box-shadow stack grammar — multi-layer,
 *  inset, hex OR rgb()/rgba() colors (browser-serialized values put the
 *  color first; authored values may put it last — both accepted). Layers the
 *  single-drop dump grammar already carries never reach here (parseBoxShadow
 *  runs first, keeping existing emissions byte-identical). Lengths accept
 *  px/rem/em (rem/em at the documented 1rem = 16px base) — B-3 finding 6:
 *  Polaris spells its shadow tokens in rem (`0rem -0.0625rem … inset`), and
 *  the px-only grammar refused the whole stack, silently dropping the
 *  secondary/tertiary Button border ring. Unparseable layers refuse the
 *  WHOLE stack (undefined) — a partial shadow would lie. */
function parseShadowStack(value: string): NodeSpec['effectStack'] | undefined {
  if (value.trim() === 'none') return [];
  const layers = splitTopLevel(value.trim());
  const out: NonNullable<NodeSpec['effectStack']> = [];
  for (const layer of layers) {
    let rest = layer.trim();
    let inner = false;
    if (/(^| )inset( |$)/.test(rest)) {
      inner = true;
      rest = rest.replace(/(^| )inset( |$)/, ' ').trim();
    }
    const colorMatch = rest.match(/(#[0-9a-fA-F]{3,8}|(?:rgba?|oklab|oklch)\([^)]*\))/);
    if (!colorMatch) return undefined;
    const color = parseCssColor(colorMatch[1]);
    if (!color) return undefined;
    rest = rest.replace(colorMatch[1], '').trim();
    const lengths = rest.split(/\s+/).filter(Boolean);
    if (lengths.length < 2 || lengths.length > 4) return undefined;
    const px4 = lengths.map((l) => {
      const m = l.match(/^(-?[\d.]+)(px|rem|em)?$/);
      if (!m) return NaN;
      const n = parseFloat(m[1]);
      if (m[2] === 'rem' || m[2] === 'em') return n * 16;
      // A bare number is only valid CSS as 0 — anything else is foreign.
      return m[2] === 'px' || n === 0 ? n : NaN;
    });
    if (px4.some(Number.isNaN)) return undefined;
    const e: NonNullable<NodeSpec['effectStack']>[number] = {
      ...(inner ? { inner: true } : {}),
      x: px4[0],
      y: px4[1],
      radius: px4[2] ?? 0,
      color,
    };
    if (px4[3] !== undefined && px4[3] !== 0) e.spread = px4[3];
    out.push(e);
  }
  return out;
}

/** v15 (S4/matrix a.3): CSS linear-gradient() → angle + stops. Radial/conic
 *  gradients and unparseable stops return undefined — the caller names the
 *  limit in the component description, never drops it silently. */
function parseCssGradient(value: string): NodeSpec['gradient'] | undefined {
  const m = value.trim().match(/^linear-gradient\((.*)\)$/s);
  if (!m) return undefined;
  const args = splitTopLevel(m[1]);
  if (args.length === 0) return undefined;
  let angle = 180; // CSS default: to bottom
  let stopArgs = args;
  const first = args[0].trim();
  const deg = first.match(/^(-?[\d.]+)deg$/);
  if (deg) {
    angle = parseFloat(deg[1]);
    stopArgs = args.slice(1);
  } else if (first.startsWith('to ')) {
    const DIR: Record<string, number> = { 'to top': 0, 'to right': 90, 'to bottom': 180, 'to left': 270 };
    if (!(first in DIR)) return undefined; // corner directions: box-ratio-dependent — named limit
    angle = DIR[first];
    stopArgs = args.slice(1);
  }
  if (stopArgs.length < 2) return undefined;
  const stops: NonNullable<NodeSpec['gradient']>['stops'] = [];
  for (const s of stopArgs) {
    const parts = s.trim().match(/^(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\))(?:\s+(-?[\d.]+)%)?$/);
    if (!parts) return undefined; // double-position / length stops / hints — named limit
    const color = parseCssColor(parts[1]);
    if (!color) return undefined;
    stops.push({ color, position: parts[2] !== undefined ? parseFloat(parts[2]) / 100 : -1 });
  }
  // Missing positions interpolate evenly (the CSS rule) between neighbors.
  if (stops[0].position === -1) stops[0].position = 0;
  if (stops[stops.length - 1].position === -1) stops[stops.length - 1].position = 1;
  for (let i = 0; i < stops.length; i++) {
    if (stops[i].position !== -1) continue;
    let j = i;
    while (stops[j].position === -1) j++;
    const prev = stops[i - 1].position;
    const step = (stops[j].position - prev) / (j - i + 1);
    for (let k = i; k < j; k++) stops[k].position = prev + step * (k - i + 1);
  }
  for (const s of stops) s.position = Math.min(1, Math.max(0, s.position));
  return { angle: ((angle % 360) + 360) % 360, stops };
}

const ALIGN_FIGMA: Record<string, 'MIN' | 'CENTER' | 'MAX' | 'BASELINE'> = {
  start: 'MIN',
  center: 'CENTER',
  end: 'MAX',
  stretch: 'MIN',
  // Native counterAxisAlignItems value — see the VERTICAL guard in layoutSpec.
  baseline: 'BASELINE',
};
const JUSTIFY_FIGMA: Record<string, LayoutSpec['primary']> = {
  start: 'MIN',
  center: 'CENTER',
  end: 'MAX',
  'space-between': 'SPACE_BETWEEN',
};

/** CARBON LIVE-DEFECT ROUND (D5) — BOUND A VIEWPORT-PINNED OVERLAY SCRIM.
 *
 *  Carbon's Modal is `position: fixed; inset: 0` with a VISIBLE
 *  rgba(0,0,0,.6) scrim, so `demoteFullBleedScrim` correctly REFUSES to
 *  demote it (that rule is what keeps MUI's Dialog whole). The consequence
 *  was faithful to the DOM and useless on canvas: four modal variants as
 *  900×1000 dim rectangles — the exact width and height of the capture
 *  viewport. MUI's Dialog carries the same shape (measured: 900×126 — the
 *  900 is the stage, not the dialog), so this is a SHARED pre-existing
 *  canvas defect that Carbon made unmissable by pinning the height too.
 *
 *  The signature is exact and needs no new capture fact: only an OUT-OF-FLOW
 *  box has computed insets at all, so a ROOT carrying all four of
 *  top/right/bottom/left resolving to 0 IS `inset: 0` on a fixed/absolute
 *  layer. Its width/height then measured whatever contained it — the stage.
 *
 *  What changes: the CANVAS box only. The scrim keeps its fill, its layout,
 *  its inset and z-index channels, and the contract is not edited — the
 *  component simply bounds to the overlay's own content (the paper) instead
 *  of reproducing the capture viewport. Named in the code-only facts. */
function boundFullBleedScrimRoot(
  rootSpec: NodeSpec,
  root: Part,
  subst: Record<string, string>,
  notes: CodeOnlyFactObservation[],
): void {
  // A `position: relative | static | sticky` root's inset channels are INERT
  // in CSS — the box is still in flow and its width/height are its own. Only
  // an OUT-OF-FLOW layer can be pinned to the viewport. (Same exclusion
  // `insetOverlayOffsets` makes for parts, and the reason it matters: MUI's
  // Accordion / Checkbox / Slider / Switch roots all declare position
  // relative AND carry inset-0 channels — bounding those would have thrown
  // away four real component boxes.)
  const pos = root.declared?.['position'];
  if (pos === 'relative' || pos === 'static' || pos === 'sticky') return;
  const tokens = resolveTokens(root, subst);
  const lits = resolveLiterals(root, subst);
  const sides = ['top', 'right', 'bottom', 'left'] as const;
  const zero = sides.every((s) => {
    if (tokens[s] !== undefined) {
      let tokenPath = tokens[s].slice(1, -1);
      for (const [propName, v] of Object.entries(subst)) tokenPath = tokenPath.replaceAll(`{${propName}}`, v);
      return px(resolveLiteral(tokenPath)) === 0;
    }
    if (lits[s] !== undefined) return px(lits[s]) === 0;
    return false;
  });
  if (!zero) return;
  const hadW = rootSpec.fixedWidth !== undefined || rootSpec.lits?.width !== undefined;
  const hadH = rootSpec.fixedHeight !== undefined || rootSpec.lits?.height !== undefined;
  if (!hadW && !hadH) return;
  const was = `${rootSpec.fixedWidth?.px ?? rootSpec.lits?.width ?? '—'}×${rootSpec.fixedHeight?.px ?? rootSpec.lits?.height ?? '—'}`;
  delete rootSpec.fixedWidth;
  delete rootSpec.fixedHeight;
  if (rootSpec.lits) {
    delete rootSpec.lits.width;
    delete rootSpec.lits.height;
  }
  if (rootSpec.bindings) {
    delete rootSpec.bindings.width;
    delete rootSpec.bindings.height;
  }
  rootSpec.scrimBounded = true;
  notes.push({
    part: 'root',
    variant: rootSpec.name,
    kind: 'scrim',
    channel: 'inset',
    value: was,
    reason:
      "viewport-pinned overlay scrim (inset:0) — the captured box is the CAPTURE STAGE, not the component; the canvas box is bound to the overlay's content (deliberate canvas-vs-DOM divergence; the contract's inset/width/height channels are unchanged)",
  });
}

/** A2 grid: contract align vocabulary → the canvas enum (P3/P4's four).
 *  'auto' never compiles — AUTO is the canvas default, omitted for a
 *  deterministic minimal spec. */
const GRID_ALIGN_FIGMA: Record<string, 'MIN' | 'CENTER' | 'MAX'> = {
  start: 'MIN',
  center: 'CENTER',
  end: 'MAX',
};

/** Grid gaps are two independent, bindable fields. Apply declarations in the
 * same order as CSS: layout, tokens, then literals; a shorthand sets both. */
function applyGridGap(spec: NodeSpec, channel: string, value: number | undefined, variable?: string): boolean {
  if (spec.layout?.mode !== 'GRID' || !['gap', 'row-gap', 'column-gap'].includes(channel)) return false;
  if (value === undefined || !Number.isFinite(value) || value < 0)
    throw new Error(`FIGMA_GRID_GAP_UNSUPPORTED: ${channel} needs a nonnegative resolved length`);
  const grid = spec.layout.grid!;
  for (const [css, key, field] of [
    ['row-gap', 'rowGap', 'gridRowGap'], ['column-gap', 'columnGap', 'gridColumnGap'],
  ] as const) {
    if (channel !== 'gap' && channel !== css) continue;
    grid[key] = value;
    if (variable) (spec.bindings ??= {})[field] = variable;
    else if (spec.bindings) delete spec.bindings[field];
  }
  return true;
}

function layoutSpec(part: Part, isRoot: boolean, subst: Record<string, string> = {}): LayoutSpec {
  // v7 layoutByProp: each canvas variant is compiled with every enum axis's
  // value (subst), so the per-variant layout override resolves right here.
  const l = resolveLayout(part, subst);
  // The display this variant draws: a value that varies by an enum value rides stylesWhen (fuse.display-by-axis-carried),
  // the later matching rule winning as in CSS; `none` hides the variant and leaves the axis as declared.
  const display = (part.stylesWhen ?? []).reduce((d, rule) => rule.equals !== undefined && subst[rule.prop] === rule.equals &&
    rule.styles['display'] !== undefined && rule.styles['display'] !== 'none' ? rule.styles['display'] : d, part.declared?.['display']);
  // A2 grid (G1): declared tracks compile to the API's structured spelling;
  // gaps resolve to px at compile time (numbers or token refs). Zero tracks
  // can never reach here — the schema refuses them (P2b silent rewrite).
  if (l?.display === 'grid') {
    // @lower emit.grid-tracks-to-native-grid
    const toTrack = (t: NonNullable<typeof l.rows>[number]): GridTrackSpec =>
      'px' in t ? { type: 'FIXED', value: t.px }
      : 'fr' in t ? { type: 'FLEX', value: t.fr }
      : { type: 'HUG', value: 1 };
    const gapPx = (v: number | string | undefined): number => {
      if (v === undefined) return 0;
      if (typeof v === 'number') return v;
      let tokenPath = v.slice(1, -1);
      for (const [propName, val] of Object.entries(subst)) tokenPath = tokenPath.replaceAll(`{${propName}}`, val);
      const n = pxOrNull(String(resolveLiteral(tokenPath)));
      if (n === null) throw new Error(`grid gap token "${v}" does not resolve to a px value`);
      return n;
    };
    return {
      // primary/counter are flex fields — inert under GRID (the runtime's
      // grid branch never writes them); pinned to MIN for determinism.
      mode: 'GRID',
      primary: 'MIN',
      counter: 'MIN',
      grid: {
        // Under flow, rows are re-declared per compiled variant by
        // stampGridCells (ceil of the ACTUAL child count — G5/P9).
        rows: (l.rows ?? []).map(toTrack),
        ...(l.autoRows ? { flowRows: { version: 1 as const, rows: (l.rows ?? []).map(toTrack), autoRows: toTrack(l.autoRows) } } : {}),
        columns: (l.columns ?? []).map(toTrack),
        // @lower emit.grid-gap-pair-kept
        rowGap: gapPx(l.gap?.row),
        columnGap: gapPx(l.gap?.column),
        ...(l.flow === 'row' ? { flow: 'ROW_AUTO_FLOW' as const } : {}),
        // G8: the intrinsic-axis fact. `fit-content` was always a legal Part
        // literal and always the CSS truth; the grid path simply dropped it.
        ...(gridAxisSizing(part, 'width') === 'hug' ? { hugWidth: true as const } : {}),
        ...(gridAxisSizing(part, 'height') === 'hug' ? { hugHeight: true as const } : {}),
      },
    };
  }
  // Polaris TextField live finding: root carries `layout.align: center` AND
  // `declared.display: block`. Presence of `l` used to short-circuit the
  // block-flow VERTICAL rule below, so label sat BESIDE the input (row).
  // CSS block roots still stack; align without direction must not force a row.
  // @lower emit.axis-block-declared-vertical
  if (l && !l.direction && display === 'block') {
    const counter = l.align ? ALIGN_FIGMA[l.align] : 'MIN';
    return {
      mode: 'VERTICAL',
      primary: l.justify ? JUSTIFY_FIGMA[l.justify] : 'MIN',
      counter: counter === 'BASELINE' ? 'MIN' : counter,
      stretchChildren: true,
    };
  }
  if (!l && isRoot) {
    // BLOCK-FLOW ROOT (Card live-paste-4 finding): a declared display:block
    // root is CSS block flow — children stack vertically from the top-left
    // and block children span the width. The centered default is for
    // control-like roots (Button); centering a Card's content is wrong.
    if (display === 'block') {
      return { mode: 'VERTICAL', primary: 'MIN', counter: 'MIN', stretchChildren: true };
    }
    return { mode: 'HORIZONTAL', primary: 'CENTER', counter: 'CENTER' };
  }
  // BLOCK-FLOW PART (round 6, Menu live finding): the block-flow rule above
  // was ROOT-ONLY, so a display:block container DEEPER in the tree fell
  // through to the HORIZONTAL default. MUI's `ul.MuiList-root` is exactly
  // that — the live paste drew the three MenuItems SIDE BY SIDE (and the
  // second one clipped off the paper). CSS decides by the CHILDREN's
  // outside display: a block box whose in-flow children are all BLOCK-LEVEL
  // stacks them vertically; inline-level children (MUI's inline-flex
  // IconButtons in an end-adornment, the pagination arrows) form a LINE box
  // and stay horizontal. `layout.display` is 'flex' | 'inline-flex' by
  // schema, so the two cases are distinguishable without guessing. A
  // single-child block box is left alone (one child lays out the same in
  // both modes and the byte-neutrality of every prior contract matters),
  // unless `single-block-child-fills-its-box` is on: one child places the
  // same in both modes, but a block-level child fills its box's width in CSS
  // and hugs in the row default (Carbon's nested Layer drew 173 of 1196 px).
  //
  // CARBON LIVE-DEFECT ROUND (D3) — the rule was too narrow in TWO ways and
  // both of them drew overlapping children on the live canvas:
  //   (a) the TRIGGER was `display:block` only. Carbon's accordion item is an
  //       `<li>` (display:list-item) and its toggle label is an `inline` box —
  //       both are CSS block CONTAINERS, and both drew a 472px panel beside a
  //       174px heading inside a 328px item / the word "Toggle" on top of the
  //       track. list-item / flow-root / inline join block.
  //   (b) a `display:none` child was counted as an in-flow sibling, so one
  //       hidden part (accordion's second wrapper) vetoed the whole rule.
  // And the CSS truth the `every` test approximated is BLOCKIFICATION: a
  // block container with AT LEAST ONE block-level in-flow child wraps every
  // child in anonymous block boxes and stacks them. `every` is only the safe
  // half of that. The `some` half is taken here ONLY when no two inline-level
  // children are ADJACENT — a run of ≥2 inline siblings shares one anonymous
  // block (one LINE), which a flat VERTICAL frame cannot express, so that
  // shape keeps the row default and is named residue rather than guessed at.
  const BLOCK_FLOW_CONTAINER = new Set(['block', 'list-item', 'flow-root', 'inline']);
  if (!l && !isRoot && BLOCK_FLOW_CONTAINER.has(display ?? '')) {
    const outOfFlow = (k: Part): boolean =>
      Boolean(k.absoluteGeometry || k.absoluteGeometryByCombination) || k.declared?.['position'] === 'absolute' ||
      k.declared?.['position'] === 'fixed' ||
      k.declared?.['display'] === 'none' ||
      // …and a part placed absolutely by a CONDITION (the v9 decor spelling:
      // `stylesWhen … styles.position = absolute`) is out of flow too. Polaris's
      // RadioButton dot is exactly that, and counting it as an in-flow inline
      // sibling is what made this rule's answer depend on a node that never
      // participates in the flow.
      (k.stylesWhen ?? []).some((sw) => sw.styles['position'] === 'absolute' || sw.styles['position'] === 'fixed');
    const kids = Object.values(part.parts ?? {}).filter((k) => !outOfFlow(k));
    const blockLevel = (k: Part): boolean => {
      const d = k.layout?.display ?? k.declared?.['display'];
      return d === 'flex' || d === 'block' || d === 'grid' || d === 'list-item' || d === 'table' || d === 'flow-root';
    };
    const adjacentInlines = kids.some((k, i) => i > 0 && !blockLevel(k) && !blockLevel(kids[i - 1]));
    const lone = kids.length === 1 && blockLevel(kids[0]) && input.conventions?.has('single-block-child-fills-its-box') === true;
    // @lower emit.axis-blockification
    if (lone || (kids.length >= 2 && (kids.every(blockLevel) || (kids.some(blockLevel) && !adjacentInlines)))) {
      return { mode: 'VERTICAL', primary: 'MIN', counter: 'MIN', stretchChildren: true };
    }
  }
  const mode: 'HORIZONTAL' | 'VERTICAL' = l?.direction?.startsWith('column') ? 'VERTICAL' : 'HORIZONTAL';
  const counter = l?.align ? ALIGN_FIGMA[l.align] : 'MIN';
  return {
    mode,
    primary: l?.justify ? JUSTIFY_FIGMA[l.justify] : 'MIN',
    // counterAxisAlignItems = 'BASELINE' is a runtime THROW on a VERTICAL
    // auto-layout frame; a column's baseline is its start edge anyway, so the
    // column projection is MIN. (No-op for every other value.)
    counter: counter === 'BASELINE' && mode === 'VERTICAL' ? 'MIN' : counter,
    // Round 4 (CSS truth): flex align-items DEFAULTS to stretch — an
    // align-unset flex container stretches children on the counter axis
    // (the Banner ribbon spans the card). Explicit align values behave as
    // before.
    stretchChildren: (l?.align === 'stretch' || (l !== undefined && l.align === undefined)) || undefined,
    // v15 (S4/matrix a.8): flex-wrap → native layoutWrap 'WRAP'.
    ...(l?.wrap ? { wrap: true } : {}),
  };
}

/** Reversed flex directions have no auto-layout equivalent — the honest
 *  canvas rendering is the same children in reversed order, resolved per
 *  variant at compile time. */
const isReversed = (part: Part, subst: Record<string, string>): boolean =>
  resolveLayout(part, subst)?.direction?.endsWith('-reverse') ?? false;

/** Distribute a part's CSS token bindings into Figma spec fields. */
function applyTokens(
  spec: NodeSpec,
  tokens: Record<string, string>,
  subst: Record<string, string>,
  ctx: TextCtx,
  /** task #37: the part's MEASURED sizing evidence for its max-width
   *  channel — see the `max-width` case below and Part.hugsBelowMaxWidth. */
  hugsBelowMaxWidth?: boolean,
  /** The part's DECLARED keyword facts. Only `outline-style` is read here,
   *  and it is the fact that decides whether the outline pair is a drawn
   *  ring (an OUTSIDE-aligned canvas stroke) or a resting CSS
   *  focus-ring reservation that paints nothing — see the outline cases. */
  declared?: Record<string, string>,
  /** R7: whether THIS combo places the part absolutely — the emitter's own
   *  gate (isAbsoluteThisCombo: declared position OR a matching stylesWhen
   *  `position: absolute`). The inset default below used to read only the
   *  DECLARED position, so a part that goes absolute under one enum value
   *  (Astryx Slider's vertical readout, Carbon's checked checkmark) had its
   *  lowered offsets named as an in-flow drop — a false receipt. Callers
   *  that do not pass it keep the declared-only test byte-identically. */
  absoluteThisCombo?: boolean,
  /** Convention undrawn-border-side-never-votes: the part's literals, read for a side's width when no token carries it. */
  voteLiterals?: Record<string, string>,
): TextCtx {
  const next: TextCtx = { ...ctx };
  const inFlowInsets = absoluteThisCombo === undefined ? (declared?.position ?? 'static') !== 'absolute' : !absoluteThisCombo;
  // ROUND 9 — DOES THIS OUTLINE ACTUALLY PAINT?
  //
  // A CSS outline with no `outline-style` draws NOTHING, and `outline: Npx
  // solid transparent` is a standard idiom for reserving focus-ring space,
  // so CSS-extracted contracts carry resting outline pairs in bulk — Carbon
  // alone has them on Tabs, TextInput, InlineNotification and Tag, the last
  // with OPAQUE per-tone colours. None of those is a drawn ring, and turning
  // them into canvas strokes put a 2px outline around every Tag in the
  // library. The pair alone therefore cannot decide; the declared KEYWORD
  // can, and dump v1.11's inversion declares it for exactly the strokes that
  // are drawn OUTSIDE.
  const outlinePaints =
    declared?.['outline-style'] !== undefined && declared['outline-style'] !== 'none';
  // Round 5c (canvas-gate finding): the floor promotes border-COLOR
  // longhands (border-top/right/bottom/left-color — the RadioButton ring
  // rode them and silently dropped, so the unchecked circle never drew).
  // Figma strokes carry ONE paint: lower to the stroke when every carried
  // side resolves to the same variable; disagreeing sides keep the CSS-side
  // truth (the same one-paint limit the per-side width fields do not have).
  const SIDE_COLOR_CHANNELS = ['border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color'];
  const sidePaths = SIDE_COLOR_CHANNELS.filter((chn) => tokens[chn] !== undefined).map((chn) => {
    let p = tokens[chn].slice(1, -1);
    for (const [propName, value] of Object.entries(subst)) p = p.replaceAll(`{${propName}}`, value);
    return p;
  });
  // Uniformity is a VALUE question (the floor mints one leaf PER SIDE —
  // four different names, one color); the bound paint uses the first side's
  // variable. A width source must exist: a border-color with border-width 0
  // is INVISIBLE in CSS, and lowering it without a width would let the
  // renderer's 1px default manufacture a ring the real component never
  // draws (the Tag disabled state carries recolored 0-width borders).
  const sideValues = new Set(sidePaths.map((p) => String(resolveLiteral(p))));
  const hasWidthSource = ['border-width', 'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width']
    .some((chn) => tokens[chn] !== undefined);
  let uniformSideStroke = sidePaths.length > 0 && sideValues.size === 1 && hasWidthSource ? figmaName(sidePaths[0]) : null;
  // CENSUS (fluent.input) — the one-paint rule, refined twice, both honest:
  //   1. A side whose carried WIDTH resolves to 0 draws nothing in CSS, so
  //      its colour cannot constrain the paint (fluent underline carries
  //      four side colours but only the bottom has a non-zero width — the
  //      old uniformity test read the three invisible sides and refused the
  //      one that draws, so the underline minted ZERO ink).
  //   2. When the DRAWN sides genuinely disagree, the value the MAJORITY of
  //      them share lowers to the paint and each outvoted side is a NAMED
  //      code-only fact (fluent outline: top/left/right #d1d1d1, the
  //      accessible bottom darker — three sides of true ink beat four sides
  //      of nothing). A tie refuses exactly as before.
  // Components whose carried sides all agree keep their old bytes: the
  // refinement only runs where the old rule refused.
  const outvotedSides = new Set<string>();
  if (uniformSideStroke === null && sidePaths.length > 0 && hasWidthSource) {
    const sideInfo = SIDE_COLOR_CHANNELS.filter((chn) => tokens[chn] !== undefined).map((chn) => {
      const side = chn.split('-')[1];
      let cp = tokens[chn].slice(1, -1);
      for (const [propName, value] of Object.entries(subst)) cp = cp.replaceAll(`{${propName}}`, value);
      const wRef = tokens[`border-${side}-width`] ?? tokens['border-width'];
      let drawn = true;
      if (wRef !== undefined) {
        let wp = wRef.slice(1, -1);
        for (const [propName, value] of Object.entries(subst)) wp = wp.replaceAll(`{${propName}}`, value);
        const w = px(resolveLiteral(wp));
        if (Number.isFinite(w) && w === 0) drawn = false;
      }
      // Convention undrawn-border-side-never-votes: a side with no carried width (no token, no literal) draws nothing in
      // CSS, its computed width 0, so it never votes; a literal width votes as a token does, above 0 only.
      else if (voteLiterals) drawn = (parseLitPx(voteLiterals[`border-${side}-width`] ?? voteLiterals['border-width'] ?? '') ?? 0) > 0;
      return { chn, path: cp, value: String(resolveLiteral(cp)), drawn };
    });
    const drawn = sideInfo.filter((s) => s.drawn);
    const tally = new Map<string, number>();
    for (const s of drawn) tally.set(s.value, (tally.get(s.value) ?? 0) + 1);
    let majority: string | null = null;
    let best = 0;
    let tied = false;
    for (const [v, n] of tally) {
      if (n > best) { best = n; majority = v; tied = false; }
      else if (n === best) tied = true;
    }
    if (drawn.length > 0 && majority !== null && !tied) {
      const winner = drawn.find((s) => s.value === majority)!;
      uniformSideStroke = figmaName(winner.path);
      for (const s of drawn) if (s.value !== majority) outvotedSides.add(s.chn);
    }
  }
  // Decided BEFORE the loop so it cannot depend on which channel the switch
  // happens to reach first: a Figma node has ONE strokes paint, so a drawn
  // outline and a drawn border compete for it, and the winner must not be
  // whichever key `Object.entries` yields last. The BORDER wins — it is the
  // resting fact — and the outline is then refused by name.
  const borderClaimsStroke = tokens['border-color'] !== undefined || uniformSideStroke !== null;
  // …and the colour has to actually paint. `outline: 2px solid transparent`
  // is the focus-ring-reservation idiom, so a CSS-extracted contract really
  // does declare outline-style: solid over a fully transparent colour
  // (Carbon's InlineNotification close button, TextInput, Tabs). This is the
  // SAME value test `hasWidthSource` above already applies to the border
  // pair — the file does not lower stroke facts that render nothing — and it
  // is evaluated per variant-combination, so Avatar's per-state ring draws a
  // canvas stroke on its FOCUSED variants and none on default/hover, which
  // is exactly what the canvas draws.
  const outlineColorPaints = (() => {
    const ref = tokens['outline-color'];
    if (ref === undefined) return false;
    let path = ref.slice(1, -1);
    for (const [propName, value] of Object.entries(subst)) path = path.replaceAll(`{${propName}}`, value);
    const v = String(resolveLiteral(path)).trim().toLowerCase();
    if (v === 'transparent' || v === 'none') return false;
    if (/^#[0-9a-f]{6}00$/.test(v) || /^#[0-9a-f]{3}0$/.test(v)) return false;
    const rgba = v.match(/^rgba?\([^)]*?,\s*0*(?:\.0+)?\s*\)$/);
    return rgba === null;
  })();
  const outlineDrawsStroke =
    outlinePaints &&
    outlineColorPaints &&
    tokens['outline-width'] !== undefined &&
    !borderClaimsStroke;
  for (const [cssProp, ref] of Object.entries(tokens)) {
    let tokenPath = ref.slice(1, -1);
    for (const [propName, value] of Object.entries(subst)) {
      tokenPath = tokenPath.replaceAll(`{${propName}}`, value);
    }
    const varName = figmaName(tokenPath);
    if (spec.layout?.mode === 'GRID' && ['gap', 'row-gap', 'column-gap'].includes(cssProp)) {
      applyGridGap(spec, cssProp, parseLitPx(String(resolveLiteral(tokenPath))), varName);
      continue;
    }
    switch (cssProp) {
      // `background` carries the same single-token binding as
      // `background-color` (the promotion's CSS-shorthand color layer; the
      // HTML surface renders it as `background:`) — the cross-generator gap
      // the Phase B canvas surfaced: Avatar's HTML carried
      // p.color-avatar-bg-fill while this emitter dropped the channel.
      case 'background':
      case 'background-color':
        spec.fill = varName;
        break;
      case 'border-color':
        spec.stroke = varName;
        break;
      case 'border-top-color':
      case 'border-right-color':
      case 'border-bottom-color':
      case 'border-left-color':
        // The outvoted side of a majority-lowered paint stays code-only BY
        // NAME (the one-paint limit — see the majority rule above).
        if (outvotedSides.has(cssProp)) {
          miss(spec, cssProp, 'a Figma node carries ONE strokes paint and the majority of the DRAWN sides claims it — this side\'s colour disagrees and stays code-only (the one-paint limit, named per side).', ref);
          break;
        }
        if (uniformSideStroke !== null && spec.stroke === undefined) spec.stroke = uniformSideStroke;
        // fix 3: ONE strokes paint list serves all four sides (matrix §2), so
        // per-side colours only lower when every carried side agrees AND a
        // width source exists. Disagreeing sides used to no-op in silence.
        else if (uniformSideStroke === null) {
          miss(spec, cssProp, 'per-side border COLOURS disagree (or no border width is carried) — one Figma strokes paint list serves all four sides.', ref);
        }
        break;
      case 'border-width':
        spec.bindings = { ...spec.bindings, strokeWeight: varName };
        break;
      case 'color':
        next.textFill = varName;
        next.textFillPath = tokenPath;
        // R7: a bound ink on THIS part replaces an inherited literal one.
        next.textFillLit = undefined;
        next.textFillLitCss = undefined;
        break;
      // RC7: the placeholder plane's ink. Stored, never applied to this
      // node — the host frame paints no text; its placeholder CHILD does.
      case 'placeholder-color':
        next.placeholderFill = varName;
        next.placeholderFillLit = undefined;
        next.placeholderFillLitCss = undefined;
        break;
      // Round 4 (canvas-gate finding): the CSS `fill` channel — promoted svg
      // hosts carry per-axis glyph paint as `fill` (attribute-less paths
      // inherit it in CSS); the canvas bakes it into the glyph markup
      // (iconSvg) exactly like currentColor bakes the text color.
      case 'fill':
        next.glyphFillPath = tokenPath;
        break;
      case 'font-size':
        next.fontSize = px(resolveLiteral(tokenPath));
        next.fontSizePath = tokenPath;
        next.fontSizeVar = varName;
        break;
      case 'font-weight':
        next.fontStyle = FONT_STYLE_BY_WEIGHT[px(resolveLiteral(tokenPath))] ?? 'Medium';
        // The face name alone is lossy — 'Medium' is also what a node with no
        // weight token draws. Keep the token so the canvas can say WHICH.
        next.fontWeightVar = varName;
        break;
      case 'font-family': {
        // v15 (S4/matrix a.6): the first font-family stack entry rides the
        // text node (retires the everything-renders-Inter fiat; the runtime
        // falls back to Inter when the family is unavailable — named limit).
        const family = firstFamily(String(resolveLiteral(tokenPath)));
        if (family) next.fontFamily = family;
        break;
      }
      case 'padding-inline':
        spec.bindings = { ...spec.bindings, paddingLeft: varName, paddingRight: varName };
        break;
      case 'padding-block':
        spec.bindings = { ...spec.bindings, paddingTop: varName, paddingBottom: varName };
        break;
      // Round 4 (canvas-gate finding): padding LONGHANDS fell through this
      // switch and were silently dropped — the floor-promoted contracts bind
      // per-side paddings (Tag root 6px/0px), each independently bindable.
      case 'padding-left':
        // @lower emit.padding-longhand-bound
        spec.bindings = { ...spec.bindings, paddingLeft: varName };
        break;
      case 'padding-right':
        spec.bindings = { ...spec.bindings, paddingRight: varName };
        break;
      case 'padding-top':
        spec.bindings = { ...spec.bindings, paddingTop: varName };
        break;
      case 'padding-bottom':
        spec.bindings = { ...spec.bindings, paddingBottom: varName };
        break;
      case 'gap':
        spec.bindings = { ...spec.bindings, itemSpacing: varName };
        break;
      // Round 5 (canvas-gate finding): the floor promotion carries the gap
      // LONGHANDS (column-gap/row-gap — Banner's InlineStack icon–title gap
      // rode column-gap and was silently dropped). The main-axis longhand
      // maps to itemSpacing; the cross-axis one only matters under wrap and
      // stays CSS-side.
      case 'column-gap':
        // @lower emit.gap-token-main-axis
        if ((spec.layout?.mode ?? 'HORIZONTAL') === 'HORIZONTAL') {
          spec.bindings = { ...spec.bindings, itemSpacing: varName };
        } else {
          // fix 3: the CROSS axis of a vertical stack — only observable
          // under wrap, which Figma auto-layout expresses differently. It
          // used to no-op in silence.
          // @lower emit.gap-token-cross-axis-refused
          miss(spec, cssProp, 'the cross axis of a VERTICAL stack — Figma has one itemSpacing and it is the main axis.', ref);
        }
        break;
      case 'row-gap':
        if (spec.layout?.mode === 'VERTICAL') {
          spec.bindings = { ...spec.bindings, itemSpacing: varName };
        } else {
          miss(spec, cssProp, 'the cross axis of a HORIZONTAL stack — Figma has one itemSpacing and it is the main axis.', ref);
        }
        break;
      // Round 5 (canvas-gate finding): margin channels — the floor-promoted
      // contracts carry them (Badge pip margin -2/-2/-8 is what keeps the
      // real pill 20px tall) and this switch silently dropped them. Resolved
      // to literal px; round 5d records the variable name too, so the
      // sibling-gap → itemSpacing lowering can BIND the margin's own token
      // (the Checkbox/Radio control↔label gap rides
      // imported.*.choice-control.margin-right).
      case 'margin-top': {
        const v = px(resolveLiteral(tokenPath));
        if (!Number.isNaN(v)) {
          spec.margins = { ...spec.margins, top: v };
          spec.marginVars = { ...spec.marginVars, top: varName };
        }
        break;
      }
      case 'margin-right': {
        const v = px(resolveLiteral(tokenPath));
        if (!Number.isNaN(v)) {
          spec.margins = { ...spec.margins, right: v };
          spec.marginVars = { ...spec.marginVars, right: varName };
        }
        break;
      }
      case 'margin-bottom': {
        const v = px(resolveLiteral(tokenPath));
        if (!Number.isNaN(v)) {
          spec.margins = { ...spec.margins, bottom: v };
          spec.marginVars = { ...spec.marginVars, bottom: varName };
        }
        break;
      }
      case 'margin-left': {
        const v = px(resolveLiteral(tokenPath));
        if (!Number.isNaN(v)) {
          spec.margins = { ...spec.margins, left: v };
          spec.marginVars = { ...spec.marginVars, left: varName };
        }
        break;
      }
      // Round 5d (owner finding: the Banner focus ring drew bottom-only): a
      // STATE-PREVIEW outline lowers to an OUTSIDE-aligned stroke, never an
      // inside border — outlines sit outside the border box and paint over
      // children, so the inside approximation let the opaque tone ribbon
      // cover the top arc. ONLY the ':outline-preview' spellings (stamped by
      // translateStateOverrides) reach these cases: a BASE-plane
      // outline-color/outline-width carried at rest must keep falling
      // through, because the real resting outline-style is none and CSS
      // draws nothing (the Button tone maps carry resting outline channels —
      // drawing them inflated every critical/success base cell by the ring).
      case 'outline-color:outline-preview':
        spec.stroke = varName;
        spec.strokeOutside = true;
        break;
      case 'outline-width:outline-preview':
        spec.bindings = { ...spec.bindings, strokeWeight: varName };
        break;
      // ROUND 9 — THE RETURN LEG FOR AN OUTSIDE-ALIGNED STROKE.
      //
      // dump v1.11 captures strokeAlign, and propose lowers an OUTSIDE
      // stroke to the outline vocabulary because that is its only exact CSS
      // twin. This is where that spelling has to survive the trip BACK: the
      // canvas fact it came from is `strokeAlign = 'OUTSIDE'`, and emitting
      // it as a default INSIDE stroke would silently return a different
      // drawing than the one captured — the ring would move 4px inward and
      // the round trip would report a match.
      //
      // The machinery is the state-preview path's, unchanged: spec.stroke +
      // spec.strokeOutside, which strokeAlignJs lowers to a literal
      // `'OUTSIDE'` at every stroke site (frame, shape, boxed-text wrapper).
      //
      // PAIR-GATED, exactly as translateStateOverrides gates the preview
      // stamp, and for the reason the comment above records: a LONE resting
      // outline channel must stay inert. A CSS outline with no width paints
      // nothing, emit-react only writes `outline-style: solid` when the
      // WIDTH is carried, and the Button tone maps carry resting outline
      // colours that must not become canvas rings. Both halves or neither —
      // the same rule the border pair got this round.
      case 'outline-color':
        if (outlineDrawsStroke) {
          spec.stroke = varName;
          spec.strokeOutside = true;
        } else {
          miss(spec, cssProp, outlineRefusal(outlinePaints && outlineColorPaints, borderClaimsStroke, 'outline-width'), ref);
        }
        break;
      case 'outline-width':
        if (outlineDrawsStroke) {
          spec.bindings = { ...spec.bindings, strokeWeight: varName };
        } else {
          miss(spec, cssProp, outlineRefusal(outlinePaints && outlineColorPaints, borderClaimsStroke, 'outline-color'), ref);
        }
        break;
      case 'border-radius':
        spec.bindings = {
          ...spec.bindings,
          topLeftRadius: varName,
          topRightRadius: varName,
          bottomLeftRadius: varName,
          bottomRightRadius: varName,
        };
        break;
      // v15 (S4/matrix a.4): per-corner radii — each corner field is
      // independently variable-bindable; the vocabulary now carries the four
      // longhand keys.
      case 'border-top-left-radius':
        spec.bindings = { ...spec.bindings, topLeftRadius: varName };
        break;
      case 'border-top-right-radius':
        spec.bindings = { ...spec.bindings, topRightRadius: varName };
        break;
      case 'border-bottom-left-radius':
        spec.bindings = { ...spec.bindings, bottomLeftRadius: varName };
        break;
      case 'border-bottom-right-radius':
        spec.bindings = { ...spec.bindings, bottomRightRadius: varName };
        break;
      // v15 (S4/matrix a.5): per-side border widths — strokeTopWeight etc.
      // are independently bindable (per-side border COLORS stay CODE-ONLY:
      // one strokes paint list serves all four sides — matrix §2).
      case 'border-top-width':
        spec.bindings = { ...spec.bindings, strokeTopWeight: varName };
        break;
      case 'border-right-width':
        spec.bindings = { ...spec.bindings, strokeRightWeight: varName };
        break;
      case 'border-bottom-width':
        spec.bindings = { ...spec.bindings, strokeBottomWeight: varName };
        break;
      case 'border-left-width':
        spec.bindings = { ...spec.bindings, strokeLeftWeight: varName };
        break;
      // v15 (S4/matrix a.3): gradient background layer — parsed at compile
      // time into a native GRADIENT_LINEAR paint appended over the fill.
      // Radial/conic/unparseable values are a NAMED description limit
      // (declaredNotes in compileComponentData), never a silent drop.
      case 'background-image': {
        const resolved = String(resolveLiteral(tokenPath));
        if (resolved !== 'none') {
          const g = parseCssGradient(resolved);
          if (resolved.startsWith('url(')) spec.imageCandidate=resolved;
          else if (g) spec.gradient = g;
          else spec.gradientMiss = resolved.slice(0, 60);
        }
        break;
      }
      // GAP-CLOSING ROUND 6 — a size channel may resolve to the CONTENT-SIZED
      // keyword `fit-content` (a HUG axis: the inversion states the sizing
      // MODE it observed instead of pinning a measurement of the default
      // content). Figma's twin is HUG, and HUG is exactly what these two
      // runtimes do when no fixedWidth/fixedHeight is compiled:
      // primaryAxisSizingMode / counterAxisSizingMode are initialised to
      // 'AUTO' and only forced FIXED inside `if (spec.fixedWidth ||
      // spec.fixedHeight)`. So the fact goes back as HUG by carrying
      // NOTHING here — and, crucially, we never reach `px('fit-content')`,
      // which would have compiled `node.resize(NaN, …)` plus a bound
      // variable whose value is the string 'fit-content'.
      case 'width': {
        if (isHugKeyword(resolveLiteral(tokenPath))) break;
        // TASK #37 / D7 (exact-conversion wave): a part carrying the MEASURED
        // `hugsBelowMaxWidth` fact HUGS beneath its max-width ceiling in every
        // enumerated combo — so any width channel captured alongside it (the
        // inline-notification `showcase-width`, the exhibit's used width at
        // the capture viewport) is a harness fact, not a design width. Baking
        // it as fixedWidth re-creates the 320-wide-Carbon-Button defect the
        // hug-ceiling pin exists to catch; the ceiling binds via the
        // `max-width` case below and the box keeps HUG.
        if (hugsBelowMaxWidth === true) break;
        spec.fixedWidth = { px: px(resolveLiteral(tokenPath)), varName };
        break;
      }
      case 'max-width': {
        // ROUND 6 (live paste): max-width is a CEILING, not a width.
        //
        // For a PART, baking it was catastrophic twice in one paste: MUI's
        // Tab carries max-width 360, so three 360px tabs overflowed a 288px
        // strip and only "Overview" reached the canvas; MUI's Tooltip bubble
        // carries max-width 300, so the bubble stretched to 300px instead of
        // hugging "Tooltip text". A PART binds the real Figma `maxWidth`
        // field and HUGS beneath it — the CSS semantics exactly. Text nodes
        // have no maxWidth field (Figma sizes text by textAutoResize), so a
        // bare-text part keeps the lowering.
        //
        // TASK #37 (the owner's live canvas: "the buttons are messed up").
        // That round EXEMPTED roots — "a component's root box has no
        // container to be fluid inside" — and the exemption was wrong for
        // any root that hugs. Carbon's Button is `inline-size: max-content;
        // max-inline-size: 20rem`: the root box HUGS its label under a 320px
        // ceiling. Baking 320 as a fixed width drew a mostly-empty box, and
        // the root's own `justify: space-between` stranded the label at its
        // left edge. The CONTROL was in the same paste: the SAME Carbon
        // button nested in Modal's footer rendered at 125px and 111px —
        // correct — because a nested part got the ceiling treatment.
        //
        // The discriminator is a MEASUREMENT carried on the contract, not a
        // list of components: `hugsBelowMaxWidth` is set by the capture when
        // the element's used width stayed STRICTLY BELOW its max-width in
        // every enumerated combo. A root sitting AT its cap, and any root
        // with no measurement at all (every hand-authored `{size.card.width}`
        // contract in this repo), keeps the fixed-width lowering — which is
        // exactly what the golden design widths depend on.
        const value = px(resolveLiteral(tokenPath));
        // @lower emit.size-maxwidth-ceiling-or-fixed
        const ceiling = spec.type !== 'text' && Number.isFinite(value) &&
          (spec.type !== 'root' || hugsBelowMaxWidth === true);
        if (ceiling) {
          spec.bindings = { ...spec.bindings, maxWidth: varName };
          // The MEASURED hug fact also disqualifies this box's children from
          // horizontal FILL (see NodeSpec.hugCeiling / annotateFillW): a
          // hugging box has no surplus space for flex-grow to distribute, so
          // FILL is a no-op in CSS terms and a hug-collapse in Figma terms.
          if (hugsBelowMaxWidth === true) spec.hugCeiling = true;
        } else {
          spec.fixedWidth = { px: value, varName };
        }
        break;
      }
      case 'min-width': {
        spec.bindings = { ...spec.bindings, minWidth: varName };
        const minimum = pxOrNull(resolveLiteral(tokenPath));
        if (minimum !== null) boundMinWidth.set(spec, minimum);
        break;
      }
      // Round 5 (canvas-gate finding): min-height is NOT redundant chrome —
      // the floor-promoted Button carries min-height {p.height-800} (32px)
      // and the real package's sub-768px bucket (the floor capture's own
      // viewport) sizes the control BY IT: dropping the channel drew every
      // canvas Button 4px shorter than the captured truth. minHeight is a
      // bindable field, exactly like minWidth — but ONLY when the part
      // carries no fixed height: a HUG keyword still needs its minimum, while
      // a FIXED height is the drawn design truth
      // (the repo Button's captured Figma boxes are 32/40/48 while its
      // min-height 44 is a code-side a11y fact — the reviewed canvas-box
      // parity pin, evals design-canvas-box-parity).
      case 'min-height': {
        // @lower emit.size-minheight-dropped-under-height
        let heightPath = tokens['height']?.slice(1, -1);
        if (heightPath !== undefined)
          for (const [propName, value] of Object.entries(subst)) heightPath = heightPath.replaceAll(`{${propName}}`, value);
        if (heightPath === undefined || isHugKeyword(resolveLiteral(heightPath))) {
          spec.bindings = { ...spec.bindings, minHeight: varName };
          const minimum = pxOrNull(resolveLiteral(tokenPath));
          if (minimum !== null && Number.isFinite(minimum)) spec.resolvedMinHeight = minimum;
        }
        break;
      }
      case 'height': {
        if (isHugKeyword(resolveLiteral(tokenPath))) break; // see `width` above
        spec.fixedHeight = { px: px(resolveLiteral(tokenPath)), varName };
        break;
      }
      case 'opacity': {
        // Only reachable via state-preview overrides today (no base token
        // uses it). NOT bound as a variable: Figma's opacity field is
        // PERCENT-scaled (0-100), so binding the repo's 0-1 number token
        // (opacity.disabled = 0.5) rendered the synced disabled preview at
        // 0.5% — nearly invisible (visual-parity receipt: Button
        // State=Disabled washed to #ffffff, 93.91% masked, vs the CSS
        // surfaces' correct 0.5 fade). A ×100 shadow variable would fork the
        // token's value; the honest rendering is the literal on the node —
        // the same node-opacity channel the dump v1.2 inversion uses.
        const value = px(resolveLiteral(tokenPath));
        if (!Number.isNaN(value)) spec.opacity = Math.min(1, Math.max(0, value));
        break;
      }
      case 'box-shadow': {
        // dump v1.3: the resolved single-DROP_SHADOW value projects as a
        // native effect (runtime) / CSS box-shadow (canvas preview). v15
        // (S4/matrix a.1): values outside that grammar — multi-layer stacks,
        // inset layers, rgba() colors — parse as a FULL effect stack; the
        // single-drop path stays first so existing emissions are
        // byte-identical.
        const value = String(resolveLiteral(tokenPath));
        const shadow = parseBoxShadow(value);
        if (shadow) spec.dropShadow = shadow;
        else {
          const stack = parseShadowStack(value);
          if (stack) spec.effectStack = stack;
          // B-3 finding 6: a token-referenced shadow the stack grammar still
          // cannot express is a NAMED code-only fact (the † footnote), never
          // a silent drop.
          else spec.shadowMiss = value.slice(0, 60);
        }
        break;
      }
      case 'line-height':
        // dump v1.3 PIXELS + CSS unitless ratios → PERCENT (compileLineHeight).
        next.lineHeight = compileLineHeight(resolveLiteral(tokenPath));
        // R7: compileLineHeight swallows its own parse failure (`catch {
        // return undefined }`); a token whose value it cannot spell is named.
        if (next.lineHeight === undefined) miss(spec, cssProp, `the token resolves to "${String(resolveLiteral(tokenPath))}", which is not a px/rem/em measure or a unitless ratio the canvas line height can hold`, ref);
        // The resolved number cannot say WHICH token produced it, and 20px is
        // not unique. Keep the token so the reader binds it instead of minting
        // a second name for a token the corpus already carries.
        next.lineHeightVar = varName;
        break;
      case 'letter-spacing': {
        // v15 (S4/matrix a.2): PIXEL letter spacing — literal on the text
        // node (the lineHeight discipline; binding upgrade deferred by name).
        const v = px(resolveLiteral(tokenPath));
        if (!Number.isNaN(v)) next.letterSpacing = v;
        break;
      }
      default: {
        // SILENT-LOSS ROUND (task #33, fix 3): this was a bare `break`. A
        // channel that reaches here is either lowered OUTSIDE this switch
        // (top/right/bottom/left and the synthetic translate-x/translate-y,
        // handled by absolutePartPlacement / insetOverlayOffsets /
        // boundFullBleedScrimRoot — TOKEN_CHANNELS marks those `draw`), or
        // it has NO canvas field at all. The second class is now named.
        const reg = TOKEN_CHANNELS[cssProp];
        if (reg && reg.canvas !== 'draw') miss(spec, cssProp, reg.note, ref);
        // SILENT-LOSS ROUND, the half that was left open. The comment above
        // is right that top/right/bottom/left are lowered OUTSIDE this switch
        // — but only for parts those paths actually claim (absolute,
        // inset-overlay, full-bleed scrim). Bind an inset on an IN-FLOW box
        // and no path claims it, `canvas: 'draw'` sends it down the silent
        // branch, and the binding vanishes with no receipt anywhere. That is
        // ToggleSwitch's `part-0`, which binds all four to size-0 under
        // `position: relative` — TJ-TEST.md §A7 listed the `bottom` half of
        // it as a silent loss and could not say where it went.
        //
        // Figma has no offset field for an in-flow child, so this cannot be
        // drawn and must not be invented. Name it instead. Read from the
        // part's DECLARED position (a contract fact) rather than from spec
        // flags, which the placement passes have not set yet at this point.
        else if (reg && INSET_CHANNELS.has(cssProp) && inFlowInsets) {
          miss(
            spec,
            cssProp,
            `bound on an in-flow box (position: ${declared?.position ?? 'static'}) — Figma lowers offsets only for absolutely-placed, inset-overlay and full-bleed parts, and has no offset field for a child in auto-layout, so this binding draws nothing and cannot be read back`,
            ref,
          );
        }
        break;
      }
    }
  }
  return next;
}

/** ROUND 9: why an outline channel did not become a canvas stroke. Three
 *  distinct reasons, each named rather than collapsed into one, because they
 *  are three different things an adopter would fix differently. */
function outlineRefusal(paints: boolean, borderWins: boolean, sibling: string): string {
  if (!paints) {
    return 'a resting outline with no drawn `outline-style` paints nothing in CSS — this is the focus-ring-reservation idiom (`outline: Npx solid transparent`), so it correctly draws no canvas stroke either. An OUTSIDE-aligned canvas stroke declares outline-style and DOES draw.';
  }
  if (borderWins) {
    return 'a Figma node carries ONE strokes paint and a border already claims it — a drawn border and a drawn outline cannot both be strokes, so the BORDER (the resting fact) wins and the outline is named here.';
  }
  return `a drawn outline needs BOTH halves and ${sibling} is not carried — carry the pair and it returns as an OUTSIDE-aligned stroke.`;
}

/** SILENT-LOSS ROUND (task #33, fix 3): record a carried-but-undrawable
 *  channel on the spec. Deduplicated and sorted at collection time. */
/** The CSS inset quartet. Lowered only by the absolute / inset-overlay /
 *  full-bleed-scrim paths; on any other part there is no canvas field to
 *  carry them, which is why the default branch names them. */
const INSET_CHANNELS = new Set(['top', 'right', 'bottom', 'left']);

function miss(spec: NodeSpec, cssProp: string, why: string, value = ''): void {
  (spec.channelMiss ??= []).push({ channel: cssProp, value, reason: why });
}

/** GAP-CLOSING ROUND 6 — the CONTENT-SIZED keyword a HUG axis carries
 *  (v16 literal grammar / mint `size` kind). Its canvas twin is Figma HUG,
 *  which both frame runtimes express by leaving primary/counterAxisSizingMode
 *  at their 'AUTO' default — i.e. by compiling no fixed size at all. */
const isHugKeyword = (value: unknown): boolean => String(value ?? '').trim() === 'fit-content';

/** v14 literals: parse a bounded literal dimension to px (rem/em at the
 *  documented 1rem = 16px base — same conversion the engine tree applies). */
function parseLitPx(value: string): number | undefined {
  const m = value.trim().match(/^(-?\d+(?:\.\d+)?)(px|rem|em)?$/);
  if (!m) return undefined;
  const n = parseFloat(m[1]);
  return m[2] === 'rem' || m[2] === 'em' ? n * 16 : n;
}

/** Compile a CSS line-height token/literal for Figma text nodes.
 *  Unitless ratios in (0, 4] → PERCENT (×100). px/rem/em and larger bare
 *  numbers → PIXELS. Prevents `1.4286` becoming a 1.4px line box. */
function compileLineHeight(raw: unknown): NodeSpec['lineHeight'] | undefined {
  if (raw === undefined || raw === null || raw === '') return undefined;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    if (raw > 0 && raw <= 4) return { value: raw * 100, unit: 'PERCENT' };
    return { value: raw, unit: 'PIXELS' };
  }
  const s = String(raw).trim();
  if (/^\d+(\.\d+)?%$/.test(s)) return { value: parseFloat(s), unit: 'PERCENT' };
  if (/^\d+(\.\d+)?$/.test(s)) {
    const n = parseFloat(s);
    if (n > 0 && n <= 4) return { value: n * 100, unit: 'PERCENT' };
    return { value: n, unit: 'PIXELS' };
  }
  const n = pxOrNull(s);
  if (n === null) {
    try {
      return { value: px(s), unit: 'PIXELS' };
    } catch {
      return undefined;
    }
  }
  return { value: n, unit: 'PIXELS' };
}

/** v14 literals: parse a hex / rgb() / rgba() literal color to RGBA floats
 *  (compile-time — the runtime never parses color strings). */
function parseLitColor(value: string): { r: number; g: number; b: number; a?: number } | undefined {
  const v = value.trim();
  const fn = v.match(/^rgba?\(([^)]+)\)$/);
  if (fn) {
    const parts = fn[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat);
    if (parts.length < 3 || parts.slice(0, 3).some(Number.isNaN)) return undefined;
    const c: { r: number; g: number; b: number; a?: number } = {
      r: parts[0] / 255, g: parts[1] / 255, b: parts[2] / 255,
    };
    if (parts.length > 3 && !Number.isNaN(parts[3])) c.a = parts[3];
    return c;
  }
  let h = v.replace('#', '');
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$|^[0-9a-fA-F]{8}$/.test(h)) return undefined;
  if (h.length === 3) h = h.split('').map((ch) => ch + ch).join('');
  const c: { r: number; g: number; b: number; a?: number } = {
    r: parseInt(h.slice(0, 2), 16) / 255,
    g: parseInt(h.slice(2, 4), 16) / 255,
    b: parseInt(h.slice(4, 6), 16) / 255,
  };
  if (h.length === 8) c.a = parseInt(h.slice(6, 8), 16) / 255;
  return c;
}

/** R7 (2026-08-22): the literal-channel receipt. EVERY literal a part
 *  carries that does not become a canvas field lands here, through the same
 *  `miss` collector the token path uses (→ NodeSpec.channelMiss →
 *  codeOnlyFacts, kind `channel`). The reason always opens with the same
 *  words so a reader can grep the receipt for the class:
 *    "no canvas field for this literal channel — <why>". */
const LITERAL_MISS = 'no canvas field for this literal channel';
function literalMiss(spec: NodeSpec, cssProp: string, value: string, why: string): void {
  miss(spec, cssProp, `${LITERAL_MISS} — ${why}`, value.trim());
}

/** R7: parse a literal dimension for a px-shaped canvas field, NAMING the
 *  value the parser cannot spell (`50%`, `inherit`, `auto`) instead of
 *  returning undefined into an `if (n !== undefined)` that drops it. The
 *  storybook circle/dot pills carry `border-radius: 50%` — Figma's
 *  cornerRadius is px, and until this round the percentage vanished with no
 *  receipt. HUG keywords are the caller's business (they compile to no
 *  fixed size on purpose) and are never a miss. */
function litPx(spec: NodeSpec, cssProp: string, value: string): number | undefined {
  const n = parseLitPx(value);
  if (n === undefined && !isHugKeyword(value)) {
    literalMiss(spec, cssProp, value, `"${value.trim()}" is not a px/rem/em measure and the canvas field is px-shaped (percentages and keywords have no twin here)`);
  }
  return n;
}

/** v14 literals: distribute a part's resolved literal channels into the
 *  spec's `lits` struct (frame-kind runtime application) and the text ctx
 *  (font-size/line-height/colour). `inherit`/`currentColor` paints keep the
 *  inherited context (that IS the canvas behaviour — nothing is lost);
 *  everything else that cannot become a field is NAMED (R7 — see
 *  literalMiss; the `default` branch is no longer a bare `break`).
 *  @param placement whether THIS combo places the part absolutely (the
 *                   emitter's own gate, isAbsoluteThisCombo — declared OR a
 *                   matching stylesWhen) plus the declared position for the
 *                   receipt's wording; decides whether an inset literal is
 *                   lowered elsewhere (absolutePartPlacement) or has no
 *                   canvas field at all.
 *  @param tokens    the part's OWN resolved token bindings — a token on the
 *                   same channel wins over the literal, by name. */
function applyLiterals(
  spec: NodeSpec,
  lits: Record<string, string>,
  ctx: TextCtx,
  placement?: { absolute: boolean; position: string; outlineStyle?: string },
  tokens?: Record<string, string>,
): TextCtx {
  const next: TextCtx = { ...ctx };
  const li = () => (spec.lits ??= {});
  for (const [cssProp, value] of Object.entries(lits)) {
    if (spec.layout?.mode === 'GRID' && ['gap', 'row-gap', 'column-gap'].includes(cssProp)) {
      applyGridGap(spec, cssProp, parseLitPx(value));
      continue;
    }
    switch (cssProp) {
      case 'outline-width':
      case 'outline-color': {
        const width=lits['outline-width'],color=lits['outline-color'];
        if(tokens?.['outline-width'] || tokens?.['outline-color']) {
          literalMiss(spec,cssProp,value,'literal outline pair competes with a token outline binding');break;
        }
        if(placement?.outlineStyle!=='solid' || width===undefined || color===undefined) {
          literalMiss(spec,cssProp,value,'literal outline requires a complete pair and explicit solid style');break;
        }
        const weight=parseLitPx(width),paint=color==='transparent'?{r:0,g:0,b:0,a:0}:parseLitColor(color);
        if(weight===undefined||!Number.isFinite(weight)||weight<0||!paint) {
          literalMiss(spec,cssProp,value,'literal outline width/color cannot be resolved');break;
        }
        const borderWidth=(key:string)=>/^border(?:-(?:top|right|bottom|left))?-width$/.test(key);
        if(spec.stroke || Object.keys(tokens??{}).some(borderWidth) || Object.keys(lits).some(k=>borderWidth(k)&&(parseLitPx(lits[k])??0)>0)) {
          literalMiss(spec,cssProp,value,'literal outline competes with a border stroke');break;
        }
        li().strokeWeight=weight;li().strokeColor=paint;spec.strokeOutside=true;
        break;
      }
      // R7 LITERAL INK — the case this switch never had. The text twin of
      // the `background-color` literal above: a literal SOLID paint on the
      // TEXT node (runtime), and the ink an icon child bakes into its glyph.
      // A token binding the same channel on THIS part wins (applyTokens ran
      // first) — the literal is then named, not dropped. inherit /
      // currentColor keep the inherited context: that is what the canvas
      // child inherits anyway, so nothing is lost and nothing is claimed.
      case 'color': {
        const v = value.trim();
        if (tokens?.color !== undefined) {
          literalMiss(spec, cssProp, value, 'a token binds the same channel on this part — the bound variable is the canvas fill, the literal is not drawn');
          break;
        }
        if (v === 'inherit' || v === 'currentColor') break; // inherited ink — the child context carries it
        const c = v === 'transparent' ? { r: 0, g: 0, b: 0, a: 0 } : parseLitColor(v);
        if (!c) {
          literalMiss(spec, cssProp, value, `"${v}" is not a hex / rgb() / rgba() colour the canvas can paint`);
          break;
        }
        next.textFillLit = c;
        next.textFillLitCss = v;
        next.textFill = undefined;
        next.textFillPath = undefined;
        break;
      }
      // RC7: the LITERAL twin of the token case — the same parse, the same
      // refusals, stored on the placeholder plane instead of the text plane.
      case 'placeholder-color': {
        const v = value.trim();
        if (tokens?.['placeholder-color'] !== undefined) {
          literalMiss(spec, cssProp, value, 'a token binds the same channel on this part — the bound variable is the canvas placeholder fill, the literal is not drawn');
          break;
        }
        if (v === 'inherit' || v === 'currentColor') break;
        const c = v === 'transparent' ? { r: 0, g: 0, b: 0, a: 0 } : parseLitColor(v);
        if (!c) {
          literalMiss(spec, cssProp, value, `"${v}" is not a hex / rgb() / rgba() colour the canvas can paint`);
          break;
        }
        next.placeholderFillLit = c;
        next.placeholderFillLitCss = v;
        next.placeholderFill = undefined;
        break;
      }
      case 'background':
      case 'background-color': {
        // #60 fix 1 (compile side): fill + fillClear on one spec = fill wins.
        // applyTokens runs first in applyStyling, so a token-bound fill is
        // already on the spec here — the base transparent literal is the
        // CSS-cascade LOSER and must not compile at all.
        if (value === 'transparent') { if (!spec.fill) li().fillClear = true; break; }
        const c = parseLitColor(value);
        if (c) li().fillColor = c;
        break;
      }
      case 'width': {
        // GAP-CLOSING ROUND 6 — a percentage width is a RELATION to the
        // parent, not a measure, and `parseLitPx` cannot spell one, so it
        // used to fall out of this switch and vanish on the return leg. The
        // only percentage the inversion emits is `100%`: the CROSS-AXIS half
        // of a Figma FILL (crossAxisFillByProp — a child drawn fillWidth
        // under a parent whose auto-layout mode is a function of an axis).
        // Its canvas twin is horizontal FILL regardless of the parent's main
        // axis. Keep that width relation separate from flex-grow. Any OTHER
        // percentage refuses BY NAME through the channelMiss registry rather
        // than falling out of the switch.
        if (value.trim() === '100%') { spec.widthFill = true; break; }
        if (isHugKeyword(value)) break; // HUG = no fixed size compiled (see applyTokens)
        const n = parseLitPx(value);
        if (n !== undefined) li().width = n;
        else if (value.trim().endsWith('%')) {
          miss(spec, 'width', 'a fractional width has no canvas twin (Figma sizing is FIXED / HUG / FILL; only 100% lowers, as FILL)', value.trim());
        } else {
          // R7: every other unparsable width (auto / inherit / calc) is named
          // through the same literal receipt as the px-shaped cases below.
          litPx(spec, cssProp, value);
        }
        break;
      }
      case 'height': {
        if (isHugKeyword(value)) break; // HUG = no fixed size compiled (see applyTokens)
        const n = litPx(spec, cssProp, value);
        if (n !== undefined) li().height = n;
        break;
      }
      case 'min-width': { const n = litPx(spec, cssProp, value); if (n !== undefined) li().minWidth = n; break; }
      case 'min-height': { const n = litPx(spec, cssProp, value); if (n !== undefined) li().minHeight = n; break; }
      case 'padding-block': { const n = litPx(spec, cssProp, value); if (n !== undefined) { li().paddingTop = n; li().paddingBottom = n; } break; }
      case 'padding-inline': { const n = litPx(spec, cssProp, value); if (n !== undefined) { li().paddingLeft = n; li().paddingRight = n; } break; }
      // Round 4 (canvas-gate finding): literal padding longhands were dropped.
      case 'padding-left': { const n = litPx(spec, cssProp, value); if (n !== undefined) li().paddingLeft = n; break; }
      case 'padding-right': { const n = litPx(spec, cssProp, value); if (n !== undefined) li().paddingRight = n; break; }
      case 'padding-top': { const n = litPx(spec, cssProp, value); if (n !== undefined) li().paddingTop = n; break; }
      case 'padding-bottom': { const n = litPx(spec, cssProp, value); if (n !== undefined) li().paddingBottom = n; break; }
      case 'gap': { const n = litPx(spec, cssProp, value); if (n !== undefined) li().itemSpacing = n; break; }
      // Round 5: gap longhands (see the token side) — main-axis only.
      case 'column-gap': {
        const n = litPx(spec, cssProp, value);
        if (n !== undefined && (spec.layout?.mode ?? 'HORIZONTAL') === 'HORIZONTAL') li().itemSpacing = n;
        break;
      }
      case 'row-gap': {
        const n = litPx(spec, cssProp, value);
        if (n !== undefined && spec.layout?.mode === 'VERTICAL') li().itemSpacing = n;
        break;
      }
      // Round 5: literal margin channels — same lowering as the token side.
      case 'margin-top': { const n = litPx(spec, cssProp, value); if (n !== undefined) spec.margins = { ...spec.margins, top: n }; break; }
      case 'margin-right': { const n = litPx(spec, cssProp, value); if (n !== undefined) spec.margins = { ...spec.margins, right: n }; break; }
      case 'margin-bottom': { const n = litPx(spec, cssProp, value); if (n !== undefined) spec.margins = { ...spec.margins, bottom: n }; break; }
      case 'margin-left': { const n = litPx(spec, cssProp, value); if (n !== undefined) spec.margins = { ...spec.margins, left: n }; break; }
      case 'border-radius': { const n = litPx(spec, cssProp, value); if (n !== undefined) li().radius = n; break; }
      case 'border-width': { const n = litPx(spec, cssProp, value); if (n !== undefined) li().strokeWeight = n; break; }
      // v15 (S4): per-corner literal radii and per-side literal widths.
      case 'border-top-left-radius': { const n = litPx(spec, cssProp, value); if (n !== undefined) (li().radiusCorners ??= {}).tl = n; break; }
      case 'border-top-right-radius': { const n = litPx(spec, cssProp, value); if (n !== undefined) (li().radiusCorners ??= {}).tr = n; break; }
      case 'border-bottom-left-radius': { const n = litPx(spec, cssProp, value); if (n !== undefined) (li().radiusCorners ??= {}).bl = n; break; }
      case 'border-bottom-right-radius': { const n = litPx(spec, cssProp, value); if (n !== undefined) (li().radiusCorners ??= {}).br = n; break; }
      case 'border-top-width': { const n = litPx(spec, cssProp, value); if (n !== undefined) (li().strokeSides ??= {}).top = n; break; }
      case 'border-right-width': { const n = litPx(spec, cssProp, value); if (n !== undefined) (li().strokeSides ??= {}).right = n; break; }
      case 'border-bottom-width': { const n = litPx(spec, cssProp, value); if (n !== undefined) (li().strokeSides ??= {}).bottom = n; break; }
      case 'border-left-width': { const n = litPx(spec, cssProp, value); if (n !== undefined) (li().strokeSides ??= {}).left = n; break; }
      // D2: LITERAL border colour (see lits.strokeColor). A token-bound
      // border colour wins (applyTokens ran first and set spec.stroke); the
      // per-side spellings only lower when every carried side agrees, the
      // same one-paint rule the token path applies.
      case 'border-color': {
        const c = parseLitColor(value);
        if (c && !spec.stroke) li().strokeColor = c;
        break;
      }
      case 'border-top-color':
      case 'border-right-color':
      case 'border-bottom-color':
      case 'border-left-color': {
        if (spec.stroke) break;
        const sides = ['border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color']
          .filter((ch) => lits[ch] !== undefined)
          .map((ch) => lits[ch]);
        if (new Set(sides).size !== 1) break; // disagreeing sides: CSS-side truth
        const c = parseLitColor(value);
        if (c) li().strokeColor = c;
        break;
      }
      case 'font-weight': {
        // Preserve a local token binding; validateContract names collisions.
        if (tokens?.['font-weight'] !== undefined) {
          literalMiss(spec, cssProp, value, 'a token binds the same channel');
          break;
        }
        const weight = Number(value);
        const face = FONT_STYLE_BY_WEIGHT[weight];
        if (!/^(?:[1-9]\d*(?:\.\d+)?|0\.\d+)$/.test(value) ||
            weight < 1 || weight > 1000 || face === undefined) {
          literalMiss(spec, cssProp, value, 'no exact native face for this literal weight');
          break;
        }
        next.fontStyle = face;
        // This child literal replaces the inherited binding as well as its face.
        next.fontWeightVar = undefined;
        break;
      }
      case 'letter-spacing': { const n = litPx(spec, cssProp, value); if (n !== undefined) next.letterSpacing = n; break; }
      // Beta spike (carry, don't drop): a literal node opacity — the token
      // case's literal twin (node opacity, never a bound variable). A token
      // on the same part wins, and the literal is named.
      case 'opacity': {
        if (tokens?.opacity !== undefined) {
          literalMiss(spec, cssProp, value, 'a token binds the same channel on this part — the token opacity is drawn, the literal is not');
          break;
        }
        const n = Number(value.trim());
        if (!Number.isFinite(n)) {
          literalMiss(spec, cssProp, value, `"${value}" is not a number the canvas can set as opacity`);
          break;
        }
        spec.opacity = Math.min(1, Math.max(0, n));
        break;
      }
      case 'font-size': {
        const n = litPx(spec, cssProp, value);
        if (n !== undefined) { next.fontSize = n; next.fontSizePath = undefined; }
        break;
      }
      case 'line-height': {
        const lh = compileLineHeight(value);
        if (lh !== undefined) next.lineHeight = lh;
        // R7: compileLineHeight swallows its own parse failure (`catch {
        // return undefined }`) — the literal then died in this `if`. Named.
        else literalMiss(spec, cssProp, value, `"${value.trim()}" is not a px/rem/em measure or a unitless ratio the canvas line height can hold`);
        break;
      }
      case 'background-image': {
        // Literal and token image layers share one native gradient grammar.
        // Retain the base fill separately, including its antialiased edge.
        if (tokens?.['background-image'] !== undefined) break;
        if (value !== 'none') {
          const gradient = parseCssGradient(value);
          if (value.startsWith('url(')) spec.imageCandidate=value;
          else if (gradient) spec.gradient = gradient;
          else spec.gradientMiss = value.slice(0, 60);
        } else delete spec.gradient;
        break;
      }
      case 'box-shadow': {
        // v17 (mui/slider coincident-shadow fold). The literal path projects
        // a shadow through the SAME two grammars the token path uses above
        // (single DROP_SHADOW first, so existing emissions stay byte-equal;
        // then the full multi-layer/inset stack). Reached because a
        // shadow-only pseudo that is coincident with its host now folds onto
        // the host as a literal — see pseudoDecorParts in
        // extract/computed/anatomy.ts. `none` parses to an EMPTY stack, which
        // CLEARS the node's effects: that is the spelling MUI's `size=small`
        // thumb needs, since only `medium` carries the elevation.
        const shadow = parseBoxShadow(value);
        if (shadow) spec.dropShadow = shadow;
        else {
          const stack = parseShadowStack(value);
          if (stack) spec.effectStack = stack;
          else spec.shadowMiss = value.slice(0, 60);
        }
        break;
      }
      default: {
        // R7 — THE NAMED DEFAULT. This was a bare `break` (the fourth
        // occurrence of the S9 class: applyTokens' default, padding
        // longhands, column-gap, the RadioButton ring — each found on a
        // canvas, by a person, after shipping). A literal the schema admits
        // (LITERAL_CHANNELS) that reaches here is one of:
        //   · an inset (top/right/bottom/left) — lowered OUTSIDE this switch
        //     by absolutePartPlacement / insetOverlayOffsets /
        //     boundFullBleedScrimRoot for parts those paths claim; on an
        //     IN-FLOW box no path claims it, and Figma has no offset field
        //     for a child in auto-layout. The token default names exactly
        //     this case (declared position, not spec flags) — mirrored.
        //   · a channel the registry marks non-draw — the registry's own
        //     reason rides the receipt, as on the token path.
        //   · a channel with no literal case at all (the `color` hole this
        //     round closed lived here) — named so the NEXT one cannot hide.
        const reg = TOKEN_CHANNELS[cssProp];
        if (INSET_CHANNELS.has(cssProp)) {
          if (!(placement?.absolute ?? false)) {
            literalMiss(
              spec,
              cssProp,
              value,
              `carried on an in-flow box (position: ${placement?.position ?? 'static'}) — Figma lowers offsets only for absolutely-placed, inset-overlay and full-bleed parts, and has no offset field for a child in auto-layout, so this literal draws nothing and cannot be read back`,
            );
          }
        } else if (reg && reg.canvas !== 'draw') {
          literalMiss(spec, cssProp, value, reg.note);
        } else {
          literalMiss(
            spec,
            cssProp,
            value,
            `the literal lowering has no case for \`${cssProp}\`${reg ? ' (the token path draws it — carry it as a token, or add the literal case)' : ' (the channel registry does not know it either)'}`,
          );
        }
        break;
      }
    }
  }
  // Wave B.2 residual: transparent-fill + exactly one non-zero border side
  // is a CSS "bar" — collapse to a filled rect (Figma miters make an L-nub).
  collapseSingleSideStrokeBar(spec);
  // FC-PSEUDO-STROKE-GLYPH: transparent-fill + exactly two ADJACENT border
  // sides is a CSS checkmark/L — Figma per-side RECT strokes look like a
  // thin V. Collapse to a ROUND-cap polyline SVG (any DS using the trick).
  collapseTwoSideStrokeGlyph(spec);
  if (spec.lits && Object.keys(spec.lits).length === 0) delete spec.lits;
  return next;
}

/** Pending absolute adjust for collapseSingleSideStrokeBar (placement runs later). */
const barCollapsePending = new WeakMap<
  NodeSpec,
  { side: 'top' | 'right' | 'bottom' | 'left'; prior: number }
>();

/** See applyLiterals — single-side stroke → filled bar. */
function collapseSingleSideStrokeBar(spec: NodeSpec): void {
  if (spec.strokeOutside) return; // Explicit outside paint is not an inward CSS bar.
  const li = spec.lits;
  if (!li?.strokeSides || !li.strokeColor) return;
  if (spec.fill || li.fillColor) return;
  if (!(li.fillClear || li.fillColor === undefined)) return;
  const sw = li.strokeSides;
  const sides = (['top', 'right', 'bottom', 'left'] as const).filter(
    (s) => (sw[s] ?? 0) > 0,
  );
  if (sides.length !== 1) return;
  const side = sides[0];
  const t = sw[side]!;
  const color = li.strokeColor;
  const h = li.height ?? spec.shape?.height;
  const w = li.width ?? spec.shape?.width;
  li.fillColor = color;
  delete li.fillClear;
  delete li.strokeSides;
  delete li.strokeColor;
  delete li.strokeWeight;
  if (side === 'bottom' || side === 'top') {
    if (h != null && Number.isFinite(h)) {
      barCollapsePending.set(spec, { side, prior: h });
      li.height = t;
      if (spec.shape) spec.shape.height = t;
    }
  } else if (w != null && Number.isFinite(w)) {
    barCollapsePending.set(spec, { side, prior: w });
    li.width = t;
    if (spec.shape) spec.shape.width = t;
  }
}

/** Apply deferred top/left bump once absolute placement is on the shape. */
function applyBarCollapseAbsolute(spec: NodeSpec): void {
  const pending = barCollapsePending.get(spec);
  if (!pending || !spec.absolute) return;
  const t =
    pending.side === 'bottom' || pending.side === 'top'
      ? (spec.lits?.height ?? spec.shape?.height)
      : (spec.lits?.width ?? spec.shape?.width);
  if (t == null) return;
  const delta = pending.prior - t;
  if (pending.side === 'bottom' && spec.absolute.top != null) {
    spec.absolute.top += delta;
  } else if (pending.side === 'right' && spec.absolute.left != null) {
    spec.absolute.left += delta;
  }
  barCollapsePending.delete(spec);
}

const ADJACENT_CORNERS: ReadonlyArray<ReadonlyArray<'top' | 'right' | 'bottom' | 'left'>> = [
  ['left', 'bottom'],
  ['left', 'top'],
  ['right', 'bottom'],
  ['right', 'top'],
];

function rgbaToSvgStroke(c: { r: number; g: number; b: number; a?: number }): string {
  const R = Math.round(c.r * 255);
  const G = Math.round(c.g * 255);
  const B = Math.round(c.b * 255);
  if (c.a !== undefined && c.a < 1) return `rgba(${R},${G},${B},${c.a})`;
  return `rgb(${R},${G},${B})`;
}

/** Polyline through stroke centers for an L built from two adjacent borders. */
function lStrokePolylinePoints(
  a: 'top' | 'right' | 'bottom' | 'left',
  b: 'top' | 'right' | 'bottom' | 'left',
  W: number,
  H: number,
  t: number,
): string {
  const half = t / 2;
  const key = [a, b].sort().join('+');
  // Sort order: bottom,left / left,top / bottom,right / right,top
  // Inset endpoints by half stroke so ROUND caps stay inside the viewBox
  // (otherwise createNodeFromSvg overflows the host checkbox box).
  if (key === 'bottom+left') {
    return `${half},${half} ${half},${H - half} ${W - half},${H - half}`;
  }
  if (key === 'left+top') {
    return `${half},${H - half} ${half},${half} ${W - half},${half}`;
  }
  if (key === 'bottom+right') {
    return `${W - half},${half} ${W - half},${H - half} ${half},${H - half}`;
  }
  if (key === 'right+top') {
    return `${W - half},${H - half} ${W - half},${half} ${half},${half}`;
  }
  return '';
}

/**
 * FC-PSEUDO-STROKE-GLYPH — CSS checkmarks are often a transparent box with
 * two adjacent borders (left+bottom) rotated -45°. Figma's per-side rect
 * strokes miter into a thin V. Replace with a ROUND-cap polyline SVG that
 * rides the same absolute box + shape.rotation.
 */
function collapseTwoSideStrokeGlyph(spec: NodeSpec): void {
  if (spec.strokeOutside) return;
  if (spec.type !== 'shape' || !spec.shape) return;
  const li = spec.lits;
  if (!li?.strokeSides || !li.strokeColor) return;
  if (spec.fill || li.fillColor) return;
  if (!(li.fillClear || li.fillColor === undefined)) return;
  if (spec.svg) return;
  const sw = li.strokeSides;
  const sides = (['top', 'right', 'bottom', 'left'] as const).filter(
    (s) => (sw[s] ?? 0) > 0,
  );
  if (sides.length !== 2) return;
  const [s0, s1] = sides;
  const adjacent = ADJACENT_CORNERS.some(
    ([a, b]) => (a === s0 && b === s1) || (a === s1 && b === s0),
  );
  if (!adjacent) return;
  const t0 = sw[s0]!;
  const t1 = sw[s1]!;
  if (t0 !== t1) return; // unequal weights — leave as rect strokes
  const t = t0;
  const W = li.width ?? spec.shape.width;
  const H = li.height ?? spec.shape.height;
  if (!(W > 0) || !(H > 0) || !(t > 0)) return;
  const points = lStrokePolylinePoints(s0, s1, W, H, t);
  if (!points) return;
  const stroke = rgbaToSvgStroke(li.strokeColor);
  spec.svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none">` +
    `<polyline points="${points}" stroke="${stroke}" stroke-width="${t}" ` +
    `stroke-linecap="round" stroke-linejoin="round"/>` +
    `</svg>`;
  delete li.fillClear;
  delete li.strokeSides;
  delete li.strokeColor;
  delete li.strokeWeight;
}

/**
 * FC-PSEUDO-STROKE-GLYPH / FC-CHECKBOX-SVG-GLYPH placement: CSS capture offsets
 * for a rotated L often sit the layout box off-center in the control (Carbon
 * left:7 in a 16×16 host → ✓ bleeds right after -45°). SVG glyph hosts
 * (Polaris Checkbox check / indeterminate minus) pin top-left when the svg
 * rides auto-layout inside an ABSOLUTE-stretched overlay. When a glyph shares
 * a parent with a roughly-square host rect, center it on that host.
 * Library-agnostic checkbox/radio pattern — not Carbon/Polaris coordinates.
 */
function centerSvgGlyphsInHosts(children: NodeSpec[]): void {
  const hosts = children.filter(
    (c) =>
      c.type === 'shape' &&
      c.shape?.kind === 'rect' &&
      !c.svg &&
      c.shape.width >= 12 &&
      c.shape.height >= 12 &&
      Math.abs(c.shape.width - c.shape.height) <= 2,
  );
  if (hosts.length === 0) return;
  const host = hosts[0]!;
  const hw = host.shape!.width;
  const hh = host.shape!.height;
  for (const overlay of children) {
    if (overlay.type !== 'frame' || !overlay.insetOverlay || !overlay.children?.length) continue;
    for (const glyph of overlay.children) {
      if (glyph.type !== 'svg' || !glyph.iconSize) continue;
      const size = glyph.iconSize;
      glyph.absolute = {
        h: 'MIN',
        v: 'MIN',
        left: (hw - size) / 2,
        top: (hh - size) / 2,
      };
      // CENTERING SUPERSEDES STRETCHING — and the two must never both be
      // stamped on one node. Now that the icon early-return carries a boxless
      // icon part's declared position/insets, a glyph whose contract says
      // `position:absolute` + inset 0 arrives here ALREADY marked
      // `insetOverlay` (polaris Checkbox's `icon-6` is exactly that shape).
      // Left alone it would carry both "stretch to the parent" and "sit at
      // (hw-size)/2" — a contradiction each reader is free to resolve
      // differently, which is the class of silent disagreement this engine
      // exists to refuse. This pass is the MORE SPECIFIC decision: it can see
      // the host rect and the glyph's intrinsic `iconSize`, so a 14px check
      // stays 14px centred on its 18px box instead of being stretched to fill
      // it. Dropping the marks here keeps polaris byte-identical.
      delete glyph.insetOverlay;
      delete glyph.insetOffsets;
    }
  }
}

function centerStrokeGlyphsInHosts(children: NodeSpec[]): void {
  centerSvgGlyphsInHosts(children);
  const hosts = children.filter(
    (c) =>
      c.type === 'shape' &&
      c.shape?.kind === 'rect' &&
      !c.svg &&
      c.absolute?.left != null &&
      c.absolute?.top != null &&
      c.shape.width >= 12 &&
      c.shape.height >= 12 &&
      Math.abs(c.shape.width - c.shape.height) <= 2,
  );
  if (hosts.length === 0) return;
  for (const g of children) {
    if (g.type !== 'shape' || !g.svg || !g.shape || !g.absolute) continue;
    const rot = g.shape.rotation;
    if (typeof rot !== 'number' || Math.abs(Math.abs(rot) - 45) > 1) continue;
    const gw = g.shape.width;
    const gh = g.shape.height;
    // Prefer the host whose center is closest to the glyph's current center.
    const gcx = (g.absolute.left ?? 0) + gw / 2;
    const gcy = (g.absolute.top ?? 0) + gh / 2;
    let best = hosts[0]!;
    let bestD = Infinity;
    for (const h of hosts) {
      const hcx = h.absolute!.left! + h.shape!.width / 2;
      const hcy = h.absolute!.top! + h.shape!.height / 2;
      const d = (hcx - gcx) ** 2 + (hcy - gcy) ** 2;
      if (d < bestD) {
        bestD = d;
        best = h;
      }
    }
    const hcx = best.absolute!.left! + best.shape!.width / 2;
    const hcy = best.absolute!.top! + best.shape!.height / 2;
    g.absolute.left = hcx - gw / 2;
    g.absolute.top = hcy - gh / 2;
    // L→✓ ink mass sits toward the acute vertex after ±45°; a small nudge
    // opposite that vertex makes the mark read centered in the host (AABB
    // centering alone leaves a bottom-biased check).
    const nudge = Math.min(gw, gh) * 0.2;
    if (rot < 0) {
      g.absolute.top -= nudge;
    } else {
      g.absolute.top += nudge;
    }
    g.absolute.h = 'MIN';
    g.absolute.v = 'MIN';
  }
}

/** v15: first font-family stack entry, unquoted — the canvas family.
 *
 *  THE KEYWORD HOLE (2026-08-09). The denylist covered the GENERIC families
 *  but not the SYSTEM-FONT keywords, so a stack opening `-apple-system, …`
 *  returned `-apple-system` as if it were a typeface. Figma has no such
 *  family, `loadFontAsync` throws, and the node keeps the runtime's Inter
 *  fallback. Measured on astryx, the only lane whose stack opens with one:
 *  148 emitted `fontFamily": "-apple-system"` declarations across 10 scripts
 *  and zero `Figtree`, while every reference render draws Figtree — a whole
 *  lane mis-fonted from one missing alternation. (Altitude emits
 *  "IBM Plex Sans", mui "Roboto", first-party "Inter"; none is affected.)
 *
 *  WHY THIS DOES NOT FALL THROUGH TO THE NEXT ENTRY, which was the proposed
 *  repair and is worse. `-apple-system, BlinkMacSystemFont, "Segoe UI", …`
 *  falls through to Segoe UI — a font the browser would never pick on the
 *  platform the reference was captured on, where the keyword resolves to San
 *  Francisco. Falling through trades a family Figma REFUSES for one it
 *  accepts and draws wrongly, turning a loud failure into a quiet one. So a
 *  keyword-only head yields NO family: the runtime keeps its documented
 *  fallback and, since rt7, says so on the console with a stable code. The
 *  right long-term answer is a real substitution table mapping each system
 *  keyword to the face that platform actually resolves it to; that needs the
 *  capture platform recorded per lane and is not invented here. */
const NON_FAMILY_KEYWORDS =
  /^(sans-serif|serif|monospace|cursive|fantasy|math|system-ui|ui-sans-serif|ui-serif|ui-monospace|ui-rounded|-apple-system|BlinkMacSystemFont|inherit|initial|revert|revert-layer|unset)$/i;
function firstFamily(stack: string): string | undefined {
  const first = splitTopLevel(stack)[0]?.trim().replace(/^["']|["']$/g, '');
  return first && !NON_FAMILY_KEYWORDS.test(first) ? first : undefined;
}

/** v15 (S4): declared facts with a NATIVE canvas field (the 'draw' verdicts
 *  in DECLARED_CHANNELS) compile into the text context; every 'annotate'
 *  verdict lands in the component DESCRIPTION instead (declaredNotes in
 *  compileComponentData) — declared-not-drawn, never silently dropped. */
function applyDeclared(declared: Record<string, string> | undefined, ctx: TextCtx): TextCtx {
  if (!declared) return ctx;
  const next: TextCtx = { ...ctx };
  for (const [prop, value] of Object.entries(declared)) {
    switch (prop) {
      case 'text-transform': {
        const CASE: Record<string, NodeSpec['textCase']> = {
          uppercase: 'UPPER', lowercase: 'LOWER', capitalize: 'TITLE', none: 'ORIGINAL',
        };
        if (CASE[value]) next.textCase = CASE[value];
        break;
      }
      case 'text-decoration-line':
        // overline has no textDecoration enum value — annotate verdict path.
        if (value === 'underline') next.textDecoration = 'UNDERLINE';
        else if (value === 'line-through') next.textDecoration = 'STRIKETHROUGH';
        else if (value === 'none') next.textDecoration = 'NONE';
        break;
      case 'text-align': {
        const ALIGN: Record<string, NodeSpec['textAlignH']> = {
          left: 'LEFT', start: 'LEFT', center: 'CENTER', right: 'RIGHT', end: 'RIGHT', justify: 'JUSTIFIED',
        };
        if (ALIGN[value]) next.textAlignH = ALIGN[value];
        break;
      }
      case 'font-family': {
        const family = firstFamily(value);
        if (family) next.fontFamily = family;
        break;
      }
      case 'text-overflow':
        if (value === 'ellipsis') next.textTruncation = true;
        break;
      // FC-FONT-SLANT-NOT-CARRIED: the slant selects a FACE, so it cannot be
      // written here — the weight half of the same face name may not have
      // been resolved yet, and a descendant may rebind it. The flag rides the
      // context and figmaFaceStyle composes both halves at the spec boundary.
      // `oblique` selects the same italic face Figma has (the synthesized
      // angled form is outside the grammar and never reaches here).
      case 'font-style':
        next.fontItalic = value === 'italic' || value === 'oblique';
        break;
      default:
        break; // annotate verdicts — description notes, not node fields
    }
  }
  return next;
}

/** CSS outline-offset moves the whole stroke band without consuming layout.
 * Only the three native alignments have an exact single-stroke equivalent. */
function applyOutlineOffset(spec: NodeSpec, tokens: Record<string,string>, literals: Record<string,string>, subst: Record<string,string>): void {
  delete spec.outlineStrokeAlign;
  if (!spec.strokeOutside) return;
  const read=(channel:string):number|undefined=>{
    const ref=tokens[channel];
    if(ref!==undefined){let path=ref.slice(1,-1);for(const [k,v]of Object.entries(subst))path=path.replaceAll(`{${k}}`,v);return parseLitPx(String(resolveLiteral(path)));}
    return literals[channel]===undefined?undefined:parseLitPx(literals[channel]);
  };
  const explicit=tokens['outline-offset']!==undefined||literals['outline-offset']!==undefined;
  if(!explicit)return;
  const offset=read('outline-offset'),width=read('outline-width');
  if(offset===undefined||width===undefined||!Number.isFinite(offset)||!Number.isFinite(width)||width<=0)return;
  if(offset===-width)spec.outlineStrokeAlign='INSIDE';
  else if(offset===-width/2)spec.outlineStrokeAlign='CENTER';
  else if(offset!==0)return;
  spec.channelMiss=spec.channelMiss?.filter(x=>x.channel!=='outline-offset');
  if(tokens['outline-offset'])miss(spec,'outline-offset',`resolved to native ${spec.outlineStrokeAlign??'OUTSIDE'} stroke alignment; offset has no live variable binding and requires recompilation`,tokens['outline-offset']);
}

/** Token bindings + literal channels + declared facts for one part under one
 *  combo — the ONE styling entry point every part kind compiles through. */
function applyStyling(
  spec: NodeSpec,
  part: Part,
  subst: Record<string, string>,
  ctx: TextCtx,
): TextCtx {
  const tokens = resolveTokens(part, subst);
  if (part.strokeAlign === 'OUTSIDE') {
    spec.strokeOutside = true;
    outsideBorderSpecs.add(spec);
  }
  if (spec.layout?.mode === 'GRID') {
    const gap = resolveLayout(part, subst)?.gap;
    for (const [axis, channel] of [['row', 'row-gap'], ['column', 'column-gap']] as const) {
      const value = gap?.[axis];
      if (typeof value !== 'string') continue;
      let path = value.slice(1, -1);
      for (const [name, val] of Object.entries(subst)) path = path.replaceAll(`{${name}}`, val);
      applyGridGap(spec, channel, parseLitPx(String(resolveLiteral(path))), figmaName(path));
    }
  }
  // R7: both passes read the SAME absolute gate the placement pass uses
  // (isAbsoluteThisCombo — declared OR this combo's stylesWhen), so an inset
  // that absolutePartPlacement lowers is never named as an in-flow drop.
  const absolute = isAbsoluteThisCombo(part, subst);
  const t = applyTokens(spec, tokens, subst, ctx, part.hugsBelowMaxWidth, part.declared, absolute,
    input.conventions?.has('undrawn-border-side-never-votes') ? resolveLiterals(part, subst) : undefined);
  // The literal pass also sees the part's own token map (a token on the
  // same channel wins, by name).
  const l = applyLiterals(spec, resolveLiterals(part, subst), t, { absolute, position: part.declared?.['position'] ?? 'static', outlineStyle:part.declared?.['outline-style'] }, tokens);
  if(spec.imageCandidate!==undefined){
    try{spec.imagePaint=nativeImageFill(spec.imageCandidate,part.declared);}
    catch(error){miss(spec,'background-image',String(error),spec.imageCandidate.slice(0,60));}
    delete spec.imageCandidate;
  }
  applyOutlineOffset(spec, tokens, resolveLiterals(part, subst), subst);
  // absolute-position round: content-box geometry means captured width/
  // height EXCLUDE padding — a canvas frame resize is border-box, so the
  // carried paddings are added back (MUI's Slider root declares
  // box-sizing: content-box; every border-box part is untouched).
  if (part.declared?.['box-sizing'] === 'content-box' && spec.lits) {
    const li = spec.lits;
    if (li.height !== undefined) li.height += (li.paddingTop ?? 0) + (li.paddingBottom ?? 0);
    if (li.width !== undefined) li.width += (li.paddingLeft ?? 0) + (li.paddingRight ?? 0);
  }
  // Convention text-align-packs-text-box: a <button>'s user-agent stylesheet centers its text, a value the contract step
  // drops as the element's own default; a Figma text has no user-agent stylesheet, so the writer supplies it.
  const centered = input.conventions?.has('text-align-packs-text-box') && part.element === 'button' && part.declared?.['text-align'] === undefined;
  let d = applyDeclared(centered ? { 'text-align': 'center', ...part.declared } : part.declared, l);
  // Enum-conditioned text alignment inherits through the same text context
  // as a uniform declared alignment. Later matching rules win, as in CSS.
  for (const rule of part.stylesWhen ?? []) {
    const alignment = rule.styles['text-align'];
    if (alignment !== undefined && rule.equals !== undefined && subst[rule.prop] === rule.equals)
      d = applyDeclared({ 'text-align': alignment }, d);
    // Convention text-decoration-line-by-axis-drawn: a decoration line carried per value of an axis (stylesWhen spells it
    // text-decoration) draws in that value.
    const line = rule.styles['text-decoration'];
    if (line !== undefined && rule.equals !== undefined && subst[rule.prop] === rule.equals && input.conventions?.has('text-decoration-line-by-axis-drawn'))
      d = applyDeclared({ 'text-decoration-line': line }, d);
  }
  // FC-OVERFLOW-CLIP-LOST: declared overflow hidden/clip draws natively as
  // clipsContent. It is set HERE, beside the other spec-level declared reads,
  // and not in applyDeclared — that function returns a TextCtx, has no `spec`
  // to write to, and its `default: break` was the unreceipted sink that ate
  // all 102 parts. auto|scroll are excluded by the registry's drawExcept, so
  // they still take the annotate path: Figma has no scroll container.
  for (const axis of ['overflow-x', 'overflow-y'] as const) {
    const v = part.declared?.[axis];
    if (v !== undefined && channelDraws(axis, v)) spec.clipsContent = true;
  }
  // dump v1.35: a stroke that takes no layout space is a FRAME fact, not a
  // stroke fact — it holds whichever vocabulary draws the stroke (border or
  // outline, token or literal, this combo or another), so it is read here,
  // beside the other spec-level facts, and not in the stroke cases above.
  const paintLayout=resolveLayout(part,subst);
  // Profile convention single-row-grid-as-row (contract step): a one-row grid drawn as a row spaces its items by the
  // column gap and keeps the extent of its empty trailing tracks as end padding.
  // @lower emit.grid-single-row-as-row
  if (paintLayout?.gridAsRow) Object.assign(spec.lits ??= {}, { itemSpacing: paintLayout.gridAsRow.gap },
    paintLayout.gridAsRow.paddingRight ? { paddingRight: paintLayout.gridAsRow.paddingRight } : {}, paintLayout.gridAsRow.paddingBottom ? { paddingBottom: paintLayout.gridAsRow.paddingBottom } : {});
  if(paintLayout?.reversePaint!==undefined)spec.itemReverseZIndex=paintLayout.reversePaint !== (paintLayout.direction?.endsWith('-reverse')??false);
  // layout.repeatSharesRank: the canvas stacks each repeat item as its own child under itemReverseZIndex, which draws the
  // shared rank exactly when the items cannot overlap (the field's condition). Without a stacking it is refused by name.
  if(part.layout?.repeatSharesRank && paintLayout?.reversePaint===undefined && !paintLayout?.childOrder)throw Error(`repeat-shared-rank-without-stacking:${spec.name}`);
  // Convention outline-takes-no-layout: a stroke drawn from a CSS outline takes no layout space, as an outline never does
  // in CSS; counted in layout, its weight would inset the frame's children and push them past its edges.
  if (part.strokesIncludedInLayout === false || (spec.strokeOutside && input.conventions?.has('outline-takes-no-layout'))) spec.strokesIncludedInLayout = false;
  // A state shorthand replacing literal or bound side widths needs border-box layout
  // on both resting and state frames. Write it explicitly because retained
  // native values may differ; ordinary CSS borders include widths in layout.
  else if ((spec.lits?.strokeSides || ['strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight'].some(field => spec.bindings?.[field] !== undefined)) && (
    Object.values(part.states ?? {}).some(state => state['border-width'] !== undefined) ||
    (part.statesByProp ?? []).some(entry => Object.values(entry.map).some(state => state['border-width'] !== undefined))
  )) {
    spec.strokesIncludedInLayout = true;
  }
  // Resolve enum-conditioned ratios with the same later-rule precedence as CSS.
  let aspect = part.declared?.['aspect-ratio'];
  for (const rule of part.stylesWhen ?? [])
    if (rule.equals !== undefined && subst[rule.prop] === rule.equals && rule.styles['aspect-ratio'] !== undefined)
      aspect = rule.styles['aspect-ratio'];
  applyAspectRatio(spec, aspect);
  // Convention inline-block-line-box-as-drawn (Part.lineBox): the line box an atomic inline sits alone on reaches above
  // and below its margin box (the parent line's strut and baseline); that space joins its margin box, which draws nothing.
  const line = input.conventions?.has('inline-block-line-box-as-drawn') && part.lineBox ? resolveLineBox(part.lineBox, subst) : undefined;
  if (line && (line.top || line.bottom) && Object.values(spec.margins ?? {}).every((v) => (v ?? 0) >= 0))
    spec.margins = { ...spec.margins, top: (spec.margins?.top ?? 0) + line.top, bottom: (spec.margins?.bottom ?? 0) + line.bottom };
  // Convention relative-offset-drawn: a part positioned relative in this variant keeps its flow box and draws shifted by
  // left/top (-right/-bottom where left/top are not carried), as CSS draws it; siblings do not move. A measured line box
  // (read without the offset) joins the margin box it is drawn in.
  // @lower emit.relative-offset-drawn
  if (input.conventions?.has('relative-offset-drawn') && !isAbsoluteThisCombo(part, subst)) {
    let position = part.declared?.['position'];
    for (const rule of part.stylesWhen ?? [])
      if (rule.equals !== undefined && subst[rule.prop] === rule.equals && rule.styles['position'] !== undefined) position = rule.styles['position'];
    const lits = resolveLiterals(part, subst), at = (k: string): number | undefined => {
      let v: unknown = lits[k];
      if (tokens[k] !== undefined) { let p = tokens[k].slice(1, -1); for (const [n, val] of Object.entries(subst)) p = p.replaceAll(`{${n}}`, val); v = resolveLiteral(p); }
      const n = typeof v === 'number' ? v : v === undefined ? undefined : parseLitPx(String(v)); return n !== undefined && Number.isFinite(n) ? n : undefined;
    };
    const x = at('left') ?? -(at('right') ?? 0), y = at('top') ?? -(at('bottom') ?? 0);
    if (position === 'relative' && (Math.abs(x) >= 0.001 || Math.abs(y) >= 0.001)) spec.relativeOffset = { x, y };
  }
  return d;
}

/** The receipt every aspect-ratio lowering opens with, so a reader can grep
 *  the code-only facts for the class. */
const ASPECT_MISS = 'native aspect-ratio projection is unavailable for this geometry';

/** Parse the declared grammar (`<n>` or `<n> / <n>`) to a width/height ratio;
 *  undefined when it does not parse or is not positive. */
function aspectRatioOf(aspect: string): number | undefined {
  const m = /^([\d.]+)(?: \/ ([\d.]+))?$/.exec(aspect);
  if (!m) return undefined;
  const ratio = Number(m[1]) / Number(m[2] ?? '1');
  return Number.isFinite(ratio) && ratio > 0 ? ratio : undefined;
}

const fmtPx = (n: number): string => `${Math.round(n * 100) / 100}px`;

/** Seed a native ratio lock from this part's known width when no height
 * channel is carried. Other geometry retains a named limited lowering. */
function applyAspectRatio(spec: NodeSpec, aspect: string | undefined): void {
  if (aspect === undefined) return;
  const ratio = aspectRatioOf(aspect);
  if (ratio === undefined) {
    miss(spec, 'aspect-ratio', `${ASPECT_MISS} — "${aspect}" did not parse as <n> or <n> / <n>, so nothing was derived from it`, aspect);
    return;
  }
  if (spec.fixedHeight !== undefined || spec.lits?.height !== undefined) {
    miss(spec, 'aspect-ratio', `${ASPECT_MISS} — this part already carries a height channel, which wins; the ratio itself is not enforced on the canvas`, aspect);
    return;
  }
  if (spec.fixedWidth && Number.isFinite(spec.fixedWidth.px)) {
    const h = spec.fixedWidth.px / ratio;
    spec.fixedHeight = { px: h };
    if (['root','frame'].includes(spec.type) && spec.fixedWidth.px > 0 && h > 0) {
      spec.nativeAspectRatio = ratio;
      return;
    }
    miss(spec, 'aspect-ratio', `${ASPECT_MISS} — LOWERED to a fixed height of ${fmtPx(h)} (bound width ${fmtPx(spec.fixedWidth.px)} ÷ ${ratio}); the ratio does not reach the canvas, a width change there will not follow it, and the dump reads back a fixed height`, aspect);
    return;
  }
  if (spec.lits?.width !== undefined) {
    const h = spec.lits.width / ratio;
    spec.lits.height = h;
    if (['root','frame'].includes(spec.type) && spec.lits.width > 0 && h > 0) {
      spec.nativeAspectRatio = ratio;
      return;
    }
    miss(spec, 'aspect-ratio', `${ASPECT_MISS} — LOWERED to a fixed height of ${fmtPx(h)} (literal width ${fmtPx(spec.lits.width)} ÷ ${ratio}); the ratio does not reach the canvas, a width change there will not follow it, and the dump reads back a fixed height`, aspect);
    return;
  }
  miss(spec, 'aspect-ratio', `${ASPECT_MISS} — this part carries no bound or literal width to derive a height from, so nothing was drawn from the ratio (a parent that takes its height from this part's ratio names that lowering on itself)`, aspect);
}

/** Round 5 (canvas-gate): parent aspect lowering. A frame with a known width
 *  and NO height whose ABSOLUTE child declares aspect-ratio takes its height
 *  from that child — the promoted Avatar/Thumbnail pattern: the root carries
 *  the per-size width literal; the real square rides the inset-0 child's
 *  aspect-ratio (the root's own height is a pseudo-element padding hack the
 *  capture cannot carry). Applied AFTER applyStyling, before children build. */
function applyChildAspect(spec: NodeSpec, part: Part): void {
  const w = spec.fixedWidth?.px ?? spec.lits?.width;
  if (w === undefined || !Number.isFinite(w)) return;
  if (spec.fixedHeight || spec.lits?.height !== undefined) return;
  for (const [childName, child] of Object.entries(part.parts ?? {})) {
    const aspect = child.declared?.['aspect-ratio'];
    if (!aspect || child.declared?.['position'] !== 'absolute') continue;
    const ratio = aspectRatioOf(aspect);
    if (ratio === undefined) continue;
    const h = w / ratio;
    (spec.lits ??= {}).height = h;
    // R8: the lowering is named on the frame that took the height (the
    // child's own receipt says it carried no width of its own).
    miss(spec, 'aspect-ratio', `${ASPECT_MISS} — child "${childName}"'s declared aspect-ratio LOWERED to this frame's fixed height of ${fmtPx(h)} (width ${fmtPx(w)} ÷ ${ratio}); the ratio does not reach the canvas and a width change there will not follow it`, aspect);
    return;
  }
}

/** State-preview overrides pass through applyTokens with one honest
 *  translation. Round 5d: outline-color/outline-width used to be respelled
 *  as border-* here, which drew the focus ring as an INSIDE stroke that
 *  opaque children painted over (the Banner ribbon covered the top arc).
 *  They are now stamped ':outline-preview' so applyTokens lowers them to an
 *  OUTSIDE-aligned stroke (spec.strokeOutside) — the stamp exists because
 *  the lowering is a STATE-PREVIEW approximation only: a base-plane resting
 *  outline channel draws nothing in CSS (resting outline-style is none) and
 *  must keep falling through applyTokens untranslated. Still an
 *  approximation of a CSS outline (no outline-offset carriage), documented
 *  as such. */
function translateStateOverrides(overrides: Record<string, string>): Record<string, string> {
  // The ring preview needs the FULL pair: an outline-color override alone
  // (the Button hover/active/disabled recolors) is INERT in CSS — the
  // resting outline-style/width still suppress the ring — so lowering it
  // would draw a default-width ring the web never shows (caught by the 5d
  // gate re-run: five critical secondary/tertiary state cells inflated by a
  // phantom ring).
  const ring = overrides['outline-color'] !== undefined && overrides['outline-width'] !== undefined;
  const out: Record<string, string> = {};
  for (const [cssProp, ref] of Object.entries(overrides)) {
    if (cssProp === 'outline-color' || cssProp === 'outline-width') {
      if (ring) out[`${cssProp}:outline-preview`] = ref;
      // lone outline channel: fall through untranslated (inert, like base)
    } else out[cssProp] = ref;
  }
  return out;
}

/** v13 part-level states (P18 second half): inside a State-axis PREVIEW
 *  variant, every part carrying `states[stateName]` renders with those
 *  color-kind overrides merged over its base tokens (the same
 *  translateStateOverrides rule as the root), recursively — so the drawn
 *  Disabled preview shows the disabled label color, not the default one
 *  (owner field case: #556275 on the #dfe3eb disabled fill). Returns the
 *  SAME object when nothing overrides, so base compiles stay byte-identical. */
function withPartStateOverrides(
  parts: Record<string, Part>,
  stateName: string,
  /** v17 — the preview variant's own combo, so a per-enum-value state binding
   *  resolves to THIS cell's value. Without it a statesByProp-only state would
   *  draw its preview identically to Default while the CSS surfaces render it,
   *  which is the canvas half of the same silent loss. */
  subst: Record<string, string> = {},
): Record<string, Part> {
  let changed = false;
  const out: Record<string, Part> = {};
  for (const [key, part] of Object.entries(parts)) {
    let next = part;
    if(part.presenceByState){
      const rows=statePresenceRows(part.presenceByState,subst);
      if(!(rows.get(stateName as PresenceState)??rows.get('default'))){changed=true;continue;}
      next={...part};delete next.presenceByState;
    }
    const nested = part.parts ? withPartStateOverrides(part.parts, stateName, subst) : undefined;
    if (nested && nested !== part.parts) next = { ...next, parts: nested };
    const byPropOverrides: Record<string, string> = {};
    for (const e of part.statesByProp ?? []) {
      if (e.state !== stateName) continue;
      const v = subst[e.prop];
      if (v !== undefined) Object.assign(byPropOverrides, e.map[v] ?? {});
    }
    const overrides = { ...(part.states?.[stateName] ?? {}), ...byPropOverrides };
    if (Object.keys(overrides).length > 0 && !part.slot) {
      next = part.component
        ? {...next,component:{...part.component,overrides:{...part.component.overrides,...overrides}}}
        : { ...next, tokens: { ...(next.tokens ?? {}), ...translateStateOverrides(overrides) } };
    }
    if (next !== part) changed = true;
    out[key] = next;
  }
  return changed ? out : parts;
}

/** The derived text style a compiled text node rides, or undefined. EXACT
 *  definition match only: the node's font-size token must be a style's
 *  identity path AND the node's effective weight (its own font-weight
 *  binding, or the 'Medium' runtime default) must equal the style's — a
 *  node that overrides the group's weight keeps raw props, honestly. */
function matchTextStyle(ctx: TextCtx): string | undefined {
  if (!ctx.fontSizePath) return undefined;
  const t = textStyleByTokenPath.get(ctx.fontSizePath);
  if (!t || preferNativeTextVariables && implicitTextStyles.has(t)) return undefined;
  if (t.fontSize !== ctx.fontSize || t.fontStyle !== figmaFaceStyle(ctx)) return undefined;
  // Attaching a style resets line height. Match the complete captured value,
  // including its unit; an incomplete or overridden style keeps raw typography.
  const lineHeight = typeof ctx.lineHeight === 'number'
    ? { value: ctx.lineHeight, unit: 'PIXELS' as const } : ctx.lineHeight;
  if (!sameStyleLineHeight(t.lineHeight, lineHeight)) return undefined;
  return t.name;
}

/** FC-WEIGHT-IDENTITY — put the size token's identity on the canvas by the
 *  ONE carrier the node can actually hold.
 *
 *  Riding a derived text style is the preferred carrier and stays the exact
 *  bytes it always was. A node that overrides its group's weight cannot ride
 *  one (Figma clears textStyleId on any fontName write — live-verified), and
 *  used to fall through to a bare literal size: identity gone. It now binds
 *  the size VARIABLE, which is a canvas fact the inverter can read back to
 *  the token it came from. The two carriers are mutually exclusive by
 *  construction, so nothing double-declares. */
function textIdentity(
  ctx: TextCtx,
): { textStyle?: string; fontSizeVar?: string; fontWeightVar?: string } {
  // The weight token is ORTHOGONAL to the size/style carrier: a node riding a
  // text style still gets it, because the style holds the weight only until
  // someone overrides it, and the reader must not have to infer which case
  // it is looking at.
  const weight = {
    ...(ctx.fontWeightVar !== undefined ? { fontWeightVar: ctx.fontWeightVar } : {}),
    ...(ctx.lineHeightVar !== undefined ? { lineHeightVar: ctx.lineHeightVar } : {}),
  };
  const textStyle = matchTextStyle(ctx);
  if (textStyle !== undefined) return { textStyle, ...weight };
  return ctx.fontSizeVar !== undefined ? { fontSizeVar: ctx.fontSizeVar, ...weight } : weight;
}

function applyTextIdentity(spec: NodeSpec, ctx: TextCtx): void {
  Object.assign(spec, textIdentity(ctx));
}

const isEnum = (p: Prop): p is Prop & { type: { enum: string[] } } =>
  typeof p.type === 'object' && 'enum' in p.type;

/** RETURN-LEG bool axes (boolean-axis-placeholder fix): a boolean prop whose
 *  figma binding is kind VARIANT is a variant AXIS on the canvas — exactly
 *  like an enum — and its `{prop}` minted-path placeholders substitute as the
 *  two canonical value strings 'true'/'false' (the mint's own spelling:
 *  imported.avatar.root.background-image.false.true). BOOLEAN-kind props keep
 *  the component-property lowering byte-identically — measured: every
 *  committed library binds its booleans as kind BOOLEAN (487/487); the 13
 *  VARIANT-bound booleans all live in the Untitled UI proposal set. */
const isVariantBool = (p: Prop): boolean =>
  p.type === 'boolean' && p.bindings.figma.kind === 'VARIANT';

/** The two bool-axis values, canonical spelling, contract default FIRST (the
 *  same default-first invariant orderedValues gives enum axes). */
const boolAxisValues = (p: Prop): string[] =>
  p.default === true ? ['true', 'false'] : ['false', 'true'];

/** A dependency whose variant axes multiply to ONE combo (every enum axis
 *  single-valued, no VARIANT-bound booleans, no state previews) emits as a
 *  STANDALONE component — combineAsVariants never runs, so its VARIANT
 *  properties DO NOT EXIST on the emitted node (single-variant-dep-collapse).
 *  Mirrors compileComponentData's isSet computation exactly. */
const depEmitsStandalone = (dep: Contract): boolean => {
  const combos = absentVariantAxes(dep).map(axis => axis.prop)
    .reduce((n, p) => n * ((isEnum(p) ? p.type.enum.length : 2) + (p.bindings.figma.unsetValue === undefined ? 0 : 1)), 1);
  const hasPreviews = Boolean(dep.bindings.figma.statePreviews) && dep.states.length > 0;
  return combos === 1 && !hasPreviews;
};

// Icon assets (assets/icons/*.svg) — same source the code generator inlines.
const iconAssets = input.icons;

/** Compile an icon part to a concrete SVG for one variant: resolve the
 *  `{prop}` asset reference through subst, and bake currentColor to the
 *  inherited foreground color's literal value (SVG paint is not
 *  variable-bindable on import — documented fidelity scope). */
/** Round 5d (owner finding: the Badge pip fill inspected as a bare hex, no
 *  variable): when the baked markup's explicit paints (fill/stroke attrs,
 *  'none' excluded) collapse to the ONE resolved literal of the part's
 *  paint token, the glyph is single-painted and the sync runtime can
 *  re-bind the imported vectors to that token's variable. Multi-paint
 *  glyphs (distinct per-path fills) keep their baked literals — one
 *  variable cannot honestly serve two paints. */
function svgSinglePaintVar(markup: string, hex: string, paintPath: string | undefined): string | undefined {
  if (!paintPath) return undefined;
  const paints = new Set<string>();
  for (const m of markup.matchAll(/\s(?:fill|stroke)="([^"]+)"/g)) {
    if (m[1] !== 'none') paints.add(m[1]);
  }
  return paints.size === 1 && paints.has(hex) ? figmaName(paintPath) : undefined;
}

function iconSvg(part: Part, subst: Record<string, string>, ctx: TextCtx): { markup: string; paintPath?: string; paintHex: string } {
  let asset = part.icon!.asset;
  const ref = asset.match(PARENT_PROP_REF);
  if (ref) {
    const resolved = subst[ref[1]];
    if (resolved === undefined)
      throw new Error(`Cannot resolve icon asset reference "{${ref[1]}}"`);
    asset = resolved;
  }
  const svg = iconAssets.get(asset);
  if (!svg) throw new Error(`Unknown icon asset "${asset}" (expected assets/icons/${asset}.svg)`);
  // Inherited SVG fill and CSS currentColor are independent paint channels.
  // A stroke using currentColor follows `color`, even when an ancestor's
  // initial SVG fill is black. Attribute-less filled shapes use `fill`.
  const paintPath = ctx.glyphFillPath ?? ctx.textFillPath;
  // R7: a LITERAL ink (literals.color on the part or an ancestor) bakes into
  // the glyph exactly as the token path's resolved literal does.
  const hex = paintPath ? String(resolveLiteral(paintPath)) : (ctx.textFillLitCss ?? '#000000');
  const hasPaint = paintPath !== undefined || ctx.textFillLitCss !== undefined;
  const currentHex = ctx.textFillPath ? String(resolveLiteral(ctx.textFillPath)) : (ctx.textFillLitCss ?? '#000000');
  const usesCurrentColor = svg.includes('currentColor');
  let out = svg.replaceAll('currentColor', currentHex);
  // Bake the resolved paint as a `fill` ONLY for icons that declare no fill
  // anywhere — pure CSS-inherited glyphs. If the <svg> tag itself already sets
  // fill (e.g. stroke-based icons carry `fill="none"`, coloured via the
  // currentColor→hex pass above) or a child does, injecting a second `fill`
  // produces an <svg> with two `fill` attributes — invalid XML that the REAL
  // Figma createNodeFromSvg refuses ("Failed to convert SVG file"). The mock
  // parsed it leniently, so this only surfaced on a live canvas.
  const svgTagHasFill = /<svg\b[^>]*\sfill=/.test(out);
  const childHasFill = /<(path|circle|rect|polygon|ellipse|g)[^>]*\sfill=/.test(out);
  // REJECTED-SETS ROUND (shadcn.checkbox census reject): a STROKE-drawn glyph
  // whose markup carries no fill anywhere (the lucide check: an OPEN path with
  // stroke=currentColor) must NOT get the paint injected as fill — SVG's
  // initial fill is BLACK, so the open check path renders as a filled blob
  // (the browser truth was fill="none" on the <svg> tag; older reconstructed
  // assets dropped it). Inject fill="none" instead: the stroke pass above
  // already carries the paint, and the explicit none neutralises the black
  // default for both the real importer and the committed stroke-only assets.
  const childHasStroke = /<(path|circle|rect|polygon|ellipse|polyline|line|g)[^>]*\sstroke=/.test(out);
  if (!svgTagHasFill && !childHasFill && childHasStroke) {
    out = out.replace(/^<svg /, `<svg fill="none" `);
  } else if (hasPaint && !svgTagHasFill && !childHasFill) {
    out = out.replace(/^<svg /, `<svg fill="${hex}" `);
  }
  if (part.icon!.size) {
    // Round 5 (canvas-gate finding): anchor the size rewrite to the ROOT
    // <svg> tag's OWN width/height attributes. The old unanchored regex hit
    // the FIRST width-ish match anywhere — on viewBox-only assets (the 22
    // floor-reconstructed glyphs) that was a path's stroke-width, so the
    // Checkbox check drew at stroke-width 14 (a blob) and the Avatar xl
    // silhouette at stroke-width 40 (a filled square). Assets without a
    // root width/height must receive an explicit viewport too: resizing a
    // Figma SVG frame after import scales its paths but leaves strokes at
    // their original weight. Import at the intended viewport so viewBox
    // geometry, strokes and preserveAspectRatio are evaluated together.
    out = out.replace(/^<svg\b[^>]*>/, tag => {
      for (const dimension of ['width', 'height']) {
        const attribute = new RegExp(`\\s${dimension}=(?:"[^"]*"|'[^']*')`);
        tag = attribute.test(tag)
          ? tag.replace(attribute, ` ${dimension}="${part.icon!.size}"`)
          : tag.replace(/^<svg\b/, `<svg ${dimension}="${part.icon!.size}"`);
      }
      return tag;
    });
  }
  return { markup: out, paintPath: usesCurrentColor ? ctx.textFillPath : paintPath, paintHex: usesCurrentColor ? currentHex : hex };
}

const PLACEHOLDER_ATTR_REF = /^\{([a-z][\w-]*)\}$/;

/** RC7 — THE PLACEHOLDER CONCEPT, DECIDED IN ONE PLACE.
 *
 *  A form control has a placeholder if, and only if, one of two CONTRACT
 *  facts says so:
 *   · it carries `attrs.placeholder` — the contract spells the HTML attribute
 *     outright, either as a literal string or as a `{prop}` reference; or
 *   · the contract exposes a TEXT prop whose CODE binding IS the `placeholder`
 *     attribute (`bindings.code.prop === 'placeholder'`). That is the name the
 *     DOM gives the attribute and the name emit-html/emit-react actually write
 *     it under for a non-`children` text prop — it is the element grammar, not
 *     a component name and not a layer name. (antd's Input is this shape: no
 *     `attrs`, one `placeholder` text prop defaulting to "Input".)
 *
 *  WHY IT MATTERS THAT THIS BE NARROW. 28 of the 33 input/textarea parts in
 *  contracts/ and examples/ have NO placeholder: every checkbox, radio,
 *  switch, slider thumb and native select input. A guard that keys on "the
 *  drawn placeholder string came out empty" is TRUE for all of them, and it
 *  would seed the loss ledger, the "(N code-only facts)" set description and
 *  the plugin report with facts that do not exist about contracts that never
 *  had the concept. Those are the instruments this project measures itself
 *  with; poisoning them is its own defect. Returns null for "no placeholder". */
function placeholderConcept(
  attrs: Record<string, string> | undefined,
  contract: Contract,
): { prop?: Prop; literal?: string } | null {
  const attr = attrs?.placeholder;
  if (typeof attr === 'string') {
    const ref = attr.match(PLACEHOLDER_ATTR_REF);
    if (ref) {
      const prop = contract.props.find((p) => p.type === 'text' && p.name === ref[1]);
      return prop ? { prop } : { literal: '' };
    }
    return { literal: attr };
  }
  const prop = contract.props.find((p) => p.type === 'text' && p.bindings.code.prop === 'placeholder');
  return prop ? { prop } : null;
}

/** RC7 — the text context the PLACEHOLDER node draws in. The control's own
 *  `color` (the VALUE ink) keeps painting everywhere else; only this node
 *  swaps to the placeholder plane's ink, and only when the contract carries
 *  it. `carried: false` is the honest fallback — the value ink is then the
 *  only ink there is, it IS drawn, and the caller NAMES the substitution. */
function placeholderInkCtx(ctx: TextCtx): { ctx: TextCtx; carried: boolean } {
  if (ctx.placeholderFill !== undefined) {
    return {
      ctx: { ...ctx, textFill: ctx.placeholderFill, textFillPath: undefined, textFillLit: undefined, textFillLitCss: undefined },
      carried: true,
    };
  }
  if (ctx.placeholderFillLit !== undefined) {
    return {
      ctx: { ...ctx, textFill: undefined, textFillPath: undefined, textFillLit: ctx.placeholderFillLit, textFillLitCss: ctx.placeholderFillLitCss },
      carried: true,
    };
  }
  return { ctx, carried: false };
}

/** The two NAMED walls of this class, worded once. */
const PLACEHOLDER_INK_FALLBACK_REASON =
  'this contract carries no `placeholder-color`, so the placeholder text is drawn in the control\'s OWN `color` — the VALUE ink. An empty field therefore reads as a filled one. The ink IS measurable (`::placeholder{color}` is read on every capture and folds to `placeholder-color`); re-derive this contract to carry it.';
const PLACEHOLDER_VALUE_INK_REASON =
  'this control paints its placeholder in `placeholder-color`, so its own `color` — the ink the field would draw a TYPED VALUE in — is on no node. An EMPTY field has no value text, and Figma has no second text plane to hold the ink of text that is not there. Carried by the CSS surfaces (`color` on the control), NAMED here rather than painted over the placeholder (which is the RC7 defect this class exists to close).';
const PLACEHOLDER_STRING_REASON =
  'the placeholder STRING is an HTML attribute the browser renders through `::placeholder`, not DOM text — a computed-style capture reads its ink and never its characters, and this contract carries no default for the bound text prop and no literal `placeholder` attr. The TEXT node is kept so the Figma TEXT property can bind to it, and it is left EMPTY rather than filled with an invented string.';

/** Form-control parts (input/textarea) render as a real element in code via
 *  attrs; on the canvas the same part becomes a framed box whose placeholder
 *  text binds to the referenced TEXT property. */
function formControlSpec(
  name: string,
  part: Part,
  contract: Contract,
  ctx: TextCtx,
  subst: Record<string, string>,
): NodeSpec | null {
  if (part.element !== 'input' && part.element !== 'textarea') return null;
  const spec: NodeSpec = {
    type: 'frame',
    name,
    layout: { mode: 'HORIZONTAL', primary: 'MIN', counter: 'CENTER' },
    grow: resolveLayout(part, subst)?.grow || undefined,
  };
  const childCtx = applyStyling(spec, part, subst, ctx);
  // A field that draws a value in this variant (`textByCombination`: the value it was observed drawing, '' for none)
  // draws it in its own ink, the value ink; an empty value leaves the placeholder below.
  const value = part.textByCombination ? resolveTextByCombination(part.textByCombination, subst) : '';
  if (value) {
    spec.children = [{ type: 'text', name: 'value', characters: value, fontSize: childCtx.fontSize ?? 16, fontStyle: figmaFaceStyle(childCtx),
      ...(childCtx.lineHeight !== undefined ? { lineHeight: childCtx.lineHeight } : {}), ...textExtras(childCtx), ...textIdentity(childCtx), textFill: childCtx.textFill }];
    return spec;
  }
  // RC7: the placeholder CONCEPT decides everything below — whether there is
  // a string to draw, whether an empty one is a LOSS, and whether the ink
  // fallback is worth naming. A control with no placeholder (every checkbox,
  // radio, switch and slider thumb in the corpus) reaches none of it.
  const concept = placeholderConcept(part.attrs, contract);
  const prop = concept?.prop;
  // Never paint an unresolved `{placeholder}` brace form on canvas (Polaris
  // TextField live finding). Prefer the prop default; otherwise a short
  // showcase string when the attr is a prop-ref; only use a literal attr
  // when it is real text.
  let placeholderCharacters = '';
  if (typeof prop?.default === 'string' && prop.default.length) {
    placeholderCharacters = prop.default;
  } else if (prop) {
    placeholderCharacters = '';
  } else {
    placeholderCharacters = concept?.literal ?? '';
  }
  const ink = placeholderInkCtx(childCtx);
  if (concept !== null && !ink.carried && (childCtx.textFill !== undefined || childCtx.textFillLit !== undefined)) {
    miss(spec, 'placeholder-color', PLACEHOLDER_INK_FALLBACK_REASON, childCtx.textFill ?? childCtx.textFillLitCss ?? '');
  }
  if (ink.carried && (part.tokens?.['color'] !== undefined || part.literals?.['color'] !== undefined)) {
    miss(spec, 'color', PLACEHOLDER_VALUE_INK_REASON, part.tokens?.['color'] ?? part.literals?.['color'] ?? '');
  }
  if (concept !== null && placeholderCharacters === '') {
    miss(spec, 'placeholder', PLACEHOLDER_STRING_REASON, '');
  }
  spec.children = [
    {
      type: 'text',
      name: 'placeholder',
      characters: placeholderCharacters,
      fontSize: childCtx.fontSize ?? 16,
      fontStyle: figmaFaceStyle(childCtx),
      ...(childCtx.lineHeight !== undefined ? { lineHeight: childCtx.lineHeight } : {}),
      ...textExtras(ink.ctx),
      ...textIdentity(childCtx),
      // B-3 finding 1: the placeholder paint comes from the CONTRACT — the
      // control part's own carried `color` channel (childCtx.textFill), the
      // same paint the coded input's text renders. The previous hardcoded
      // repo vocabulary name (`color/input/placeholder`) is a variable no
      // foreign token set mints: Polaris text-field.figma.js threw `Missing
      // variable` at run time. When the contract carries no color channel,
      // NO placeholder-specific variable reference is emitted at all.
      //
      // RC7: when the contract DOES carry the placeholder plane's own ink
      // (`placeholder-color`, folded from `::placeholder{color}` at the read
      // boundary) that ink wins here — it is the pixel the library draws, and
      // painting the value ink instead is what made every empty field read as
      // a filled one. The variable is the contract's, never a repo name.
      textFill: ink.ctx.textFill,
      contentProp: prop?.bindings.figma.property,
    },
  ];
  return spec;
}

/** RC7 — THE ROOT THAT *IS* THE CONTROL.
 *
 *  Two of the five graded rows have no control PART at all: the component is
 *  one <input> (shadcn's Input, semantics.element = input, `parts: {}`,
 *  `props: []`; antd's is the same shape with a `placeholder` TEXT prop).
 *  formControlSpec never runs for them, so:
 *   · antd drew its placeholder through the generic root textProp label — in
 *     the ROOT's own `color`, the VALUE ink, exactly the RC7 defect; and
 *   · shadcn, having no text prop either, drew NOTHING — the blank sliver
 *     the census graded.
 *
 *  This returns the label spec for both, in PLACEHOLDER ink, and names the
 *  value-ink fallback on the root when the contract does not carry the ink.
 *  It draws a literal `attrs.placeholder` only when there is no bound text
 *  prop to own the string — the prop stays the per-usage API wherever one
 *  exists. */
function rootPlaceholderLabel(
  root: Part,
  contract: Contract,
  ctx: TextCtx,
  rootSpec: NodeSpec,
  textProp: Prop | undefined,
  label: string,
): NodeSpec[] {
  const concept = placeholderConcept(root.attrs, contract);
  if (concept === null) return [];
  // The label the ROOT draws is the placeholder only when the text prop IS
  // the placeholder (or there is no prop and the attr is literal).
  const isPlaceholderLabel = textProp === undefined || concept.prop?.name === textProp.name;
  if (!isPlaceholderLabel) return [];
  const characters = textProp ? label : (concept.literal ?? '');
  const ink = placeholderInkCtx(ctx);
  if (!ink.carried && (ctx.textFill !== undefined || ctx.textFillLit !== undefined)) {
    miss(rootSpec, 'placeholder-color', PLACEHOLDER_INK_FALLBACK_REASON, ctx.textFill ?? ctx.textFillLitCss ?? '');
  }
  if (ink.carried && (root.tokens?.['color'] !== undefined || root.literals?.['color'] !== undefined)) {
    miss(rootSpec, 'color', PLACEHOLDER_VALUE_INK_REASON, root.tokens?.['color'] ?? root.literals?.['color'] ?? '');
  }
  if (characters === '') {
    miss(rootSpec, 'placeholder', PLACEHOLDER_STRING_REASON, '');
    if (textProp === undefined) return []; // nothing to draw and no property to bind
  }
  return [
    {
      type: 'text',
      name: textProp ? 'label' : 'placeholder',
      characters,
      fontSize: ctx.fontSize ?? 16,
      fontStyle: figmaFaceStyle(ctx),
      ...textIdentity(ctx),
      textFill: ink.ctx.textFill,
      ...(ctx.lineHeight !== undefined ? { lineHeight: ctx.lineHeight } : {}),
      ...textExtras(ink.ctx),
      ...(textProp ? { contentProp: textProp.bindings.figma.property } : {}),
    },
  ];
}

const PARENT_PROP_REF = /^\{([a-z][\w-]*)\}$/;

/** Map canonical prop values to Figma property/value pairs through the CHILD
 *  contract's bindings. `{parentProp}` values resolve through `subst` first. */
function mapInstanceTextColors(dep:Contract,props:NonNullable<ComponentRef['props']>,subst:Record<string,string>):Record<string,string>|undefined {
 const out:Record<string,string>={};
 for(const {part} of walkAnatomy(dep)) {
  const name=part.textColorOverrideProp;if(!name||!Object.hasOwn(props,name))continue;
  const raw=props[name];let value:unknown=typeof raw==='object'?raw.map[subst[raw.prop]??'']:raw;
  if(typeof raw==='string'&&/^\{[\w-]+\}$/.test(raw))value=subst[raw.slice(1,-1)];
  if(value===undefined)continue;
  const prop=dep.props.find(p=>p.name===name);
  if(typeof value!=='string'||!/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(value)||!prop||typeof prop.type!=='object'||!('enum' in prop.type)||!prop.type.enum.includes(value))throw Error('text-color-override-value-unqualified');
  out[dep.id+':'+name]=value;
 }
 return Object.keys(out).length?out:undefined;
}
function mapInstanceShapeFills(dep:Contract,props:NonNullable<ComponentRef['props']>,subst:Record<string,string>):Record<string,{r:number;g:number;b:number;a?:number}>|undefined {
 const out:Record<string,{r:number;g:number;b:number;a?:number}>={};
 for(const {part} of walkAnatomy(dep)) {
  const name=part.shapeFillOverrideProp;if(!name||!Object.hasOwn(props,name))continue;
  const raw=props[name];let value:unknown=typeof raw==='object'?raw.map[subst[raw.prop]??'']:raw;
  if(typeof raw==='string'&&/^\{[\w-]+\}$/.test(raw))value=subst[raw.slice(1,-1)];
  if(value===undefined)continue;
  const prop=dep.props.find(p=>p.name===name);
  if(typeof value!=='string'||!prop||typeof prop.type!=='object'||!('enum' in prop.type)||!prop.type.enum.includes(value))throw Error('shape-fill-override-value-unqualified');
  instanceRootColor(value);const paint=parseCssColor(value);if(!paint)throw Error('shape-fill-override-paint-unqualified');out[dep.id+':'+name]=paint;
 }
 return Object.keys(out).length?out:undefined;
}

function mapInstanceVisibility(dep:Contract,props:NonNullable<ComponentRef['props']>,subst:Record<string,string>,parent:Contract,literalProps?:ReadonlySet<string>):Record<string,boolean>|undefined {
  validateStructuralAvailability(dep);
  const out:Record<string,boolean>={};
  for(const {part} of walkAnatomy(dep)) {
    const name=part.visibilityOverrideProp;if(!name||!Object.hasOwn(props,name))continue;
    const raw=props[name];let value:unknown=raw;
    if(typeof raw==='object' && raw!==null)value=raw.map[subst[raw.prop]??''];
    else if(typeof raw==='string' && /^\{[\w-]+\}$/.test(raw)) {
      const source=raw.slice(1,-1),prop=parent.props.find(p=>p.name===source);
      if(!prop||prop.bindings.figma.kind!=='VARIANT')throw Error('visibility-override-live-parent-link-unqualified');
      value=subst[source];
    }
    if(value===undefined)continue;
    if(value==='true')value=true;else if(value==='false')value=false;
    if(part.availabilityByCombination){
      // Use the same child variant/default selection and full drawn-domain
      // refusal as ordinary native composition before the projected table.
      const mapped=mapDepProps(dep,props,subst,undefined,undefined,parent,undefined,true,literalProps);
      const childTuple:Record<string,unknown>={};
      for(const {prop} of absentVariantAxes(dep)){
        const wired=mapped[prop.bindings.figma.property!];
        const chosen=orderedVariantValues(prop).find(v=>wired===undefined || axisLabel(prop,v)===String(wired));
        if(chosen===undefined)throw Error('structural-availability-combination-unavailable');
        childTuple[prop.name]=chosen===null?null:prop.type==='boolean'?chosen==='true':chosen;
      }
      assertAvailableVisibilityTarget(part,childTuple,true,value);
    }
    if(typeof value!=='boolean')throw Error('visibility-override-value-not-boolean');
    out[dep.id+':'+name]=value;
  }
  return Object.keys(out).length?out:undefined;
}

function mapDepProps(
  dep: Contract,
  props: Record<string, string | boolean | { prop: string; map: Record<string, string> }>,
  subst: Record<string, string>,
  text?: string,
  /** Named-loss sink (single-variant-dep-collapse): the caller appends these
   *  to the instance spec's channelMiss footnote — never a silent drop. */
  ledger?: CodeOnlyFactSeed[],
  parent?: Contract,
  /** docs/23 §D.164 — the ref's forced child state (component.statePreview). */
  statePreview?: ComponentRef['statePreview'],
  visibilityConsumed:boolean|{textAppearances:ReadonlySet<string>;textSizes?:ReadonlySet<string>} = false,
  literalProps?:ReadonlySet<string>,
): Record<string, string | boolean> {
  const out: Record<string, string | boolean> = {};
  const standalone = depEmitsStandalone(dep);
  for (const [propName, rawValue] of Object.entries(props)) {
    const depProp = dep.props.find((p) => p.name === propName);
    if (!depProp) continue;
    if (depProp.bindings.figma.kind === 'NONE') {
      if(scalarTextSizeInput(dep,propName)){if(visibilityConsumed!==true&&!(typeof visibilityConsumed==='object'&&visibilityConsumed.textSizes?.has(propName)))throw Error('scalar-text-size-context-unqualified');continue;}
      const controls=walkAnatomy(dep).filter(w=>w.part.visibilityOverrideProp===propName||w.part.textColorOverrideProp===propName||w.part.shapeFillOverrideProp===propName||w.part.imageOverride?.prop===propName||w.part.textAppearanceOverride?.prop===propName);
      if(controls.length){
        // Ordinary references retain their existing complete-consumption flag.
        // Slot defaults consume only the qualified text-appearance channel;
        // another control sharing this NONE prop must still refuse.
        const appearanceConsumed=typeof visibilityConsumed==='object'&&visibilityConsumed.textAppearances.has(propName)&&controls.every(({part})=>
          part.textAppearanceOverride?.prop===propName&&part.visibilityOverrideProp!==propName&&part.textColorOverrideProp!==propName&&
          part.shapeFillOverrideProp!==propName&&part.imageOverride?.prop!==propName);
        if(visibilityConsumed!==true&&!appearanceConsumed)throw Error('visibility-override-context-unqualified');
        continue;
      }
      // code-only (v7 arrayOf; ROUND 3 promoted character overrides). An
      // arrayOf value never reaches here (the emitter refuses it in
      // anatomy); a fixed text value is a REAL canvas loss — ledgered.
      if (typeof rawValue === 'string' || typeof rawValue === 'object') {
        ledger?.push({
          channel: `${dep.name} prop "${propName}"`,
          value: typeof rawValue === 'object' ? `a per-value lookup on "${rawValue.prop}"` : JSON.stringify(rawValue),
          reason: `not wired — the dependency binds it figma kind NONE (code-only), so the canvas instance renders ${dep.name}'s own default`,
        });
      }
      continue;
    }
    let value: string | boolean;
    if (typeof rawValue === 'object') {
      // PropByProp lookup: resolve against this combo's subst at compile
      // time; a parent value absent from the map applies nothing (child
      // default).
      const resolved = rawValue.map[subst[rawValue.prop] ?? ''];
      if (resolved === undefined) continue;
      value = componentLookupValue(depProp, resolved);
    } else {
      value = rawValue;
    }
    if (typeof value === 'string') {
      const parentRef = literalProps?.has(propName) ? null : value.match(PARENT_PROP_REF);
      if (parentRef) {
        const parentProp = parent?.props.find(p => p.name === parentRef[1]);
        if (parentProp?.type === 'text') {
          throw new Error(`FIGMA_NESTED_TEXT_PROP_LINK_UNSUPPORTED: ${parent!.id}.${parentProp.name} -> ${dep.id}.${propName}. This compiler does not support live parent-to-child text links in Figma; an editable nested-control projection must be qualified first.`);
        }
        if (parentProp?.type === 'boolean' && !isVariantBool(parentProp)) {
          throw new Error(`FIGMA_NESTED_BOOLEAN_PROP_LINK_UNSUPPORTED: ${parent!.id}.${parentProp.name} -> ${dep.id}.${propName}. This compiler does not support live parent-to-child BOOLEAN links in Figma; use an explicit VARIANT state axis or qualify an editable nested-control projection.`);
        }
        const resolved = subst[parentRef[1]];
        if (resolved === undefined) {
          if (parentProp && (parentProp.type === 'boolean' || isEnum(parentProp)) && parentProp.bindings.figma.unsetValue !== undefined) continue;
          throw new Error(`Cannot resolve parent prop mapping "{${parentRef[1]}}"`);
        }
        value = parentProp?.type === 'boolean' ? resolved === 'true' : resolved;
      }
    }
    const fig = depProp.bindings.figma;
    // single-variant-dep-collapse fix (parent side): a standalone dep exposes
    // NO variant properties — a VARIANT binding whose value IS the dep's sole
    // axis value is already guaranteed by the single-variant form (drop, the
    // honest no-op); any OTHER value is unrenderable and refuses BY NAME at
    // compile time instead of the runtime setInstanceProps throw.
    if (fig.kind === 'VARIANT' && standalone) {
      // A standalone dep exposes NO variant properties, so the binding cannot
      // be wired either way. Two dispositions, and the difference matters:
      //   · the bound value IS the dep's sole axis value — the single form
      //     already renders exactly it, so dropping the wire is a no-op;
      //   · any OTHER value is a real LOSS (the icon renders its only form,
      //     not the requested one) — LEDGERED by name, never a hard refusal.
      // It is a ledger and not a refusal because the parent still builds
      // correctly in every other respect: aborting a whole component set over
      // one unwireable nested property destroys working output and, measured,
      // regressed the owner's own two-import session (cross-import-check's
      // dialog + linked button, which compiled before this branch existed).
      const canonical = typeof value === 'boolean' ? String(value) : value;
      const sole =
        isEnum(depProp) && depProp.type.enum.length === 1 ? depProp.type.enum[0] : undefined;
      if (sole === undefined || canonical !== sole) {
        ledger?.push({
          channel: `${dep.name} variant property "${fig.property}"`,
          value: canonical,
          reason: `not wired — the dependency emits standalone (single variant, no variant properties) and renders its only form${sole !== undefined ? ` ("${sole}")` : ''}`,
        });
      }
      continue;
    }
    if (typeof value === 'boolean') {
      // A VARIANT-bound boolean is an axis: the wired value is the axis's
      // figma value name ('True'/'False'), the same spelling the dep's own
      // variant names use. BOOLEAN-kind keeps the raw boolean byte-identically.
      if (fig.kind === 'VARIANT') out[fig.property!] = fig.values?.[String(value)] ?? String(value);
      else out[fig.property!] = value;
    } else out[fig.property!] = fig.values?.[value] ?? value;
  }
  if (text !== undefined) {
    const textProp = dep.props.find((p) => p.type === 'text' && p.bindings.code.prop === 'children');
    // ROUND 3: a text prop promoted from a raw instance character override
    // binds figma kind NONE — there is no component property to write, and
    // `out[undefined]` would have minted a garbage key. Named loss instead.
    if (textProp && textProp.bindings.figma.kind === 'NONE') {
      ledger?.push({
        channel: `${dep.name} children text`,
        value: text,
        reason: `not wired — ${dep.id} exposes no TEXT component property for it (the canvas carries such labels as raw instance overrides, which the contract vocabulary does not model)`,
      });
    } else if (textProp) out[textProp.bindings.figma.property!] = text;
  }
  // bindings.figma.statePreviews (child side): a BOOLEAN state prop paints
  // nothing, so a parent that sets it true must also select the child's drawn
  // State preview. Previews multiply only the primary axis and pin every other
  // axis to its default (the explosion below in compileComponentData), so the
  // selection is made only where the wired axes sit on those pins; anywhere
  // else the state is undrawn and is ledgered BY NAME instead of silently
  // rendering rest ink (live 2026-09-25: CBDS Checkbox disabled cells).
  // docs/23 §D.164: a forced pseudo-class state (component.statePreview) is
  // the same selection — one more active state, resolved for this combo.
  const forced = typeof statePreview === 'string' ? statePreview : statePreview?.map[subst[statePreview.prop] ?? ''];
  if (forced !== undefined && (!dep.bindings?.figma?.statePreviews || standalone)) {
    ledger?.push({
      channel: `${dep.name} state "${forced}"`,
      value: 'statePreview',
      reason: `not drawn — ${dep.id} draws no State previews on the canvas, so this instance renders the base variant's ink`,
    });
  }
  if (dep.bindings?.figma?.statePreviews && !standalone) {
    const active = dep.states.filter((s) => {
      const p = dep.props.find((q) => q.name === s && q.type === 'boolean' && q.bindings.figma.kind === 'BOOLEAN');
      return p !== undefined && out[p.bindings.figma.property!] === true;
    });
    if (forced !== undefined && !active.includes(forced)) active.push(forced);
    if (active.length > 0) {
      const axes = absentVariantAxes(dep).map(axis => axis.prop);
      const substProps = statePreviewSubstProps(dep);
      const primaryIdx = Math.max(0, axes.findIndex((a) => substProps.includes(a.name)));
      const offPin = axes.filter((a, i) => {
        if (i === primaryIdx) return false;
        const wired = out[a.bindings.figma.property!];
        return wired !== undefined && String(wired) !== axisLabel(a, orderedVariantValues(a)[0]!);
      });
      if (active.length === 1 && offPin.length === 0) out[STATE_PREVIEW_PROPERTY] = statePreviewLabel(active[0]);
      else ledger?.push({
        channel: `${dep.name} state "${active.join('+')}"`,
        value: 'true',
        reason: active.length > 1
          ? `not drawn — ${dep.id} draws one State preview at a time, so combined states render the base variant's ink`
          : `not drawn — ${dep.id} draws its State previews only at ${offPin.map((a) => `${a.bindings.figma.property}=${axisLabel(a, orderedVariantValues(a)[0]!)}`).join(', ')}, so this instance renders the base variant's ink`,
      });
    }
  }
  // bindings.figma.absentVariants (child side): an instance can only select a
  // variant the child set DRAWS. The wired values plus the child's defaults
  // for every axis left unwired name one combination; when the child declares
  // it absent the runtime setProperties would throw mid-paste, so it refuses
  // here BY NAME instead. Positive domains use the same selected tuple and
  // refuse any combination outside their independent declaration.
  const depAbsent = absentVariantKeys(dep);
  const depDrawn = dep.bindings.figma.drawnVariants;
  if ((depAbsent.size > 0 || depDrawn !== undefined) && !standalone) {
    const depAxes = absentVariantAxes(dep);
    const tuple: Record<string, string | boolean | null> = {};
    for (const { prop } of depAxes) {
      const wired = out[prop.bindings.figma.property!];
      const chosen = orderedVariantValues(prop).find((v) =>
        wired === undefined ? true : axisLabel(prop, v) === String(wired));
      if (chosen === undefined) { tuple[prop.name] = '\u0000unresolved'; continue; }
      tuple[prop.name] = chosen === null ? null : prop.type === 'boolean' ? chosen === 'true' : chosen;
    }
    if (depDrawn !== undefined && !depDrawn.some(row => absentVariantKey(depAxes, row) === absentVariantKey(depAxes, tuple))) {
      throw new Error(`FIGMA_COMPONENT_REF_UNDRAWN_VARIANT: ${parent?.id ?? 'a parent'} selects undeclared tuple ${JSON.stringify(tuple)} of ${dep.id}`);
    }
    if (depAbsent.has(absentVariantKey(depAxes, tuple))) {
      throw new Error(
        `FIGMA_COMPONENT_REF_ABSENT_VARIANT: ${parent?.id ?? 'a parent'} places ${dep.id} at ${JSON.stringify(tuple)}, a combination ${dep.id} declares undrawn (bindings.figma.absentVariants) — there is no variant to instantiate; draw it (remove the entry) or change the reference`,
      );
    }
  }
  return out;
}

function orderedVariantValues(p: Prop): Array<string | null> {
    if (!isEnum(p)) return p.bindings.figma.unsetValue === undefined ? boolAxisValues(p) : [null, ...boolAxisValues(p)];
    const values = [...p.type.enum];
    const i = p.default !== undefined ? values.indexOf(String(p.default)) : -1;
    if (i > 0) {
      values.splice(i, 1);
      values.unshift(String(p.default));
    }
    return p.bindings.figma.unsetValue === undefined ? values : [null, ...values];
}
const axisLabel = (p: Prop, value: string | null): string =>
    value === null ? p.bindings.figma.unsetValue! : (p.bindings.figma.values?.[value] ?? value);

/** Compile caller content in parent property scope and child typography scope.
 * The child compiler remains authoritative for slot geometry and variant layout. */
function callerSlotSpec(part: Part, dep: Contract, props: Record<string, string | boolean>,
  parent: Contract, byId: Map<string, Contract>, ctx: TextCtx, subst: Record<string, string>) {
  const fail = (why: string): never => { throw Error('FIGMA_COMPONENT_CALLER_PARTS_UNSUPPORTED: ' + why); };
  const contentSlot = part.component!.contentSlot ?? 'children';
  const slots = walkAnatomy(dep).filter(w => w.part.slot?.name === contentSlot);
  if (defaultSlotFamilyIssue(dep, contentSlot)) fail(`dependency needs a qualified ${contentSlot} slot family`);
  const slot = slots[0].part.slot!;
  if (slots.some(w=>w.part.slot!.acceptsMode === 'restrict' || w.part.slot!.required || w.part.slot!.min !== undefined || w.part.slot!.max !== undefined))
    fail('constrained caller slots need a separate projection');
  if (part.repeat || part.component!.text !== undefined || part.slot || part.content || part.text !== undefined || part.icon || part.meter ||
      dep.props.some(p => p.bindings.code.prop === contentSlot && Object.hasOwn(part.component!.props ?? {}, p.name)))
    fail('competing caller content');
  const childSubst: Record<string, string> = {}, names: string[] = [];
  for (const axis of absentVariantAxes(dep).map(axis => axis.prop)) {
    if (axis.bindings.figma.kind !== 'VARIANT') fail('child axis has no native variant binding');
    const values = orderedVariantValues(axis), wanted = props[axis.bindings.figma.property!];
    const selected = wanted === undefined ? [values[0]] : values.filter(v => axisLabel(axis, v) === String(wanted));
    if (selected.length !== 1) fail('child variant is ambiguous');
    const value = selected[0];
    if (value !== null) childSubst[axis.name] = value;
    names.push(`${axis.bindings.figma.property}=${axisLabel(axis, value)}`);
  }
  if (compilingCallerDeps.has(dep.id)) fail('cyclic caller dependency');
  compilingCallerDeps.add(dep.id);
  let data: ComponentData;
  try { data = compileComponentData(dep, byId); }
  finally { compilingCallerDeps.delete(dep.id); }
  const variant = data.variants.find(v => v.name === (names.join(', ') || dep.name));
  if (!variant) fail('child variant is unavailable');
  const property = slotFigmaProperty(slot), matches: NodeSpec[] = [];
  const visit = (spec: NodeSpec) => { if (spec.type === 'slot' && spec.slotProperty === property) matches.push(spec); (spec.children ?? []).forEach(visit); };
  visit(variant!.spec);
  const activeSlots=slots.filter(w=>resolvePresence(w.part,childSubst));
  if(!activeSlots.length && !matches.length && slots.every(w=>w.part.presenceByCombination))return {root:variant!.spec,slot:undefined};
  if (matches.length !== 1 || activeSlots.length!==1) fail('selected variant has no unique caller slot');
  let childCtx = ctx;
  const path = activeSlots[0].path;
  for (const entry of walkAnatomy(dep)) if (entry.path.length <= path.length && entry.path.every((p, i) => p === path[i]))
    childCtx = applyStyling({ type: 'frame', name: entry.name }, entry.part, childSubst, childCtx);
  const children = variantParts(part.parts!, subst).flatMap(([name, child]) => partToSpecs(name, child, parent, byId, childCtx, subst));
  const result = structuredClone(matches[0]);
  result.callerSlotProperty = property;
  if (result.visibleProp) {
    result.callerSlotVisibleProp = result.visibleProp;
    delete result.visibleProp;
    delete result.visibleDefault;
  }
  delete result.slotDefault;
  if (result.children?.[0]?.rootSlotGridContent) {
    const carrier = result.children[0], grid = carrier.layout!.grid!;
    if (result.children.length !== 1 || grid.flow !== 'ROW_AUTO_FLOW') fail('unsupported content carrier');
    carrier.children = children;
    if (grid.flowRows) grid.rows = materializeFlowRows(grid.flowRows, grid.columns.length, children.length);
    if (children.length > grid.rows.length * grid.columns.length) fail('caller content exceeds declared grid capacity');
  } else {
    // Explicit caller content replaces runtime fallback anatomy on both
    // surfaces. Preserve the compiled slot's own box and visibility, but do
    // not retain its omitted-input children beside the caller's selection.
    const runtimeFallback = (activeSlots[0].part.slot?.renderDefault === true || activeSlots[0].part.slot?.renderDefaultAnatomy === true) && !!activeSlots[0].part.parts;
    if (result.children?.length && !runtimeFallback) fail('unsupported existing slot anatomy');
    result.children = children;
  }
  assertSlotCollapseVisibility(result);
  return { slot: result, root: variant!.spec };
}

/** Native collapse is resolved for a variant snapshot. A populated slot may
 * retain its own visibility control: content presence is then constant and
 * the BOOLEAN is the only live condition. Descendant controls still refuse. */
function assertSlotCollapseVisibility(spec: NodeSpec): void {
  const live = (node: NodeSpec): boolean => Boolean(node.visibleProp || node.callerSlotVisibleProp || node.slotOptional) || (node.children ?? []).some(live);
  const fixedContent = Boolean(spec.slotDefault?.length) || (spec.children ?? []).some(child => child.type === 'instance');
  const ownControlOnly = !spec.slotOptional && !(spec.children ?? []).some(live);
  if (spec.slotCollapseWhenEmpty && live(spec) && !(fixedContent && ownControlOnly))
    throw new Error('SLOT_COLLAPSE_LIVE_VISIBILITY_UNSUPPORTED:' + spec.name);
}

/** A canvas variant depicts a fresh mount, not a running React instance.
 * Resolve declared finite initializers independently, then let supplied
 * controlled values win. Never reinterpret text/visibility as state. */
function mapDepInitialProps(dep: Contract, initial: Record<string, string>,
  subst: Record<string, string>, parent: Contract): Record<string, string | boolean> {
  const values: Record<string, string> = {};
  for (const [name, raw] of Object.entries(initial)) {
    const child = dep.props.find(p => p.name === name);
    if (!child || !isEnum(child) || !child.bindings.code.initial || child.bindings.figma.kind !== 'VARIANT')
      throw new Error('FIGMA_COMPONENT_INITIAL_PROPS_UNSUPPORTED: initializer needs a declared child enum and native variant');
    const ref = raw.match(PARENT_PROP_REF);
    let value = raw;
    if (ref) {
      const prop = parent.props.find(p => p.name === ref[1]);
      if (!prop || !isEnum(prop) || prop.bindings.figma.kind !== 'VARIANT' ||
          prop.type.enum.some(v => !child.type.enum.includes(v)))
        throw new Error('FIGMA_COMPONENT_INITIAL_PROPS_UNSUPPORTED: parent initializer domain is not a compatible variant axis');
      const resolved = subst[prop.name] ?? child.bindings.code.initial.default ?? child.default;
      // Match React's initializer fallback while retaining true omission.
      if (resolved === undefined) continue;
      value = String(resolved);
    }
    if (!child.type.enum.includes(value))
      throw new Error('FIGMA_COMPONENT_INITIAL_PROPS_UNSUPPORTED: initializer value is outside the child domain');
    values[name] = value;
  }
  return mapDepProps(dep, values, subst, undefined, undefined, parent);
}

/** visibleWhen on a boolean prop → runtime visibility binding fields.
 *  (Enum-valued visibleWhen.equals never reaches here — those parts are
 *  filtered out of non-matching variants at compile time.) */
function applyVisibleWhen(spec: NodeSpec, part: Part, contract: Contract, subst: Record<string,string>): void {
  if(part.shapeFillOverrideProp)spec.shapeFillTarget=contract.id+':'+part.shapeFillOverrideProp;
  if(part.textAppearanceOverride)spec.textAppearanceTarget=contract.id+':'+part.textAppearanceOverride.prop;
  if(spec.type==='text'){const target=nativeTextSizeTarget(contract,part);if(target!==undefined)spec.textSizeTarget=target;}
  if(part.imageOverride)spec.imageTarget=contract.id+':'+part.imageOverride.prop;
  if(part.textColorOverrideProp)spec.textColorTarget=contract.id+':'+part.textColorOverrideProp;
  if (part.visibilityOverrideProp) {
    const {visibilityOverrideProp, ...source} = part;
    const defaults = Object.fromEntries(contract.props.filter(p=>p.type==='boolean' && p.bindings.figma.kind==='BOOLEAN').map(p=>[p.name,String(p.default===true)]));
    spec.visibilityTarget = {key:contract.id+':'+visibilityOverrideProp, visible:part.visibilityOverrideDefault??(variantParts({source},{...defaults,...subst}).length>0)};
    return;
  }
  if (typeof part.visibleWhen?.equals === 'boolean') {
    const prop = contract.props.find(p => p.name === part.visibleWhen!.prop);
    if (prop?.bindings.figma.kind !== 'VARIANT')
      throw Error('FIGMA_BOOLEAN_EQUALITY_VISIBILITY_UNQUALIFIED: inverse live BOOLEAN binding cannot be preserved');
  }
  if (!part.visibleWhen || part.visibleWhen.equals !== undefined) return;
  const prop = contract.props.find((p) => p.name === part.visibleWhen!.prop);
  if (!prop || prop.type !== 'boolean') return;
  // A VARIANT-bound boolean is a variant axis: presence is compiled per combo
  // in variantParts, and there is no BOOLEAN component property to bind (the
  // old binding registered a key the runtime never mints — the visibles loop
  // silently `continue`d and the node stayed visible in every variant).
  if (prop.bindings.figma.kind === 'VARIANT') return;
  spec.visibleProp = prop.bindings.figma.property;
  spec.visibleDefault = prop.default === true;
}

/** Drop parts whose visibleWhen.equals doesn't match this variant's values. */
/** v7 stylesWhen, canvas slice: OPACITY is the one whitelisted literal the
 *  canvas can honestly render (node opacity — the dump v1.2 channel inverted
 *  back out; field case: Eventz `isDisabled` roots at 0.4). A condition
 *  resolves at COMPILE time: enum `equals` against the combo's subst; a
 *  boolean against its contract DEFAULT (boolean-true combos are not
 *  compiled — the documented canvas limit). Every other stylesWhen key stays
 *  the documented canvas fidelity limit (schema note on StylesWhenSchema). */
function applyStylesWhenOpacity(
  spec: NodeSpec,
  part: Part,
  contract: Contract,
  subst: Record<string, string>,
): void {
  for (const sw of part.stylesWhen ?? []) {
    const raw = sw.styles['opacity'];
    const applies =
      sw.equals !== undefined
        ? subst[sw.prop] === sw.equals
        : subst[sw.prop] !== undefined
          ? subst[sw.prop] === 'true' // VARIANT-bound bool: a compiled axis
          : contract.props.find((p) => p.name === sw.prop)?.default === true;
    if (!applies) continue;
    // Conditional clipping uses the existing overflow vocabulary. Resolve
    // after declared clipping so visible can restore the unclipped plane.
    const overflow = sw.styles['overflow'];
    if (overflow === 'hidden' || overflow === 'clip') spec.clipsContent = true;
    else if (overflow === 'visible') spec.clipsContent = undefined;
    // ANTD EXAM (heal loop): a per-value border STYLE on this combo — antd's
    // dashed Button type drew a SOLID stroke, a wrong fact rather than a
    // named one. dashed → [3,3], dotted → [1,2] (Chromium's 1px rendering).
    const styles = ['border-style', 'border-top-style', 'border-right-style', 'border-bottom-style', 'border-left-style'].map((k) => sw.styles[k]).filter(Boolean);
    if (styles.includes('dashed')) spec.dashPattern = [3, 3];
    else if (styles.includes('dotted')) spec.dashPattern = [1, 2];
    if (raw === undefined) continue;
    const value = Number.parseFloat(raw);
    if (!Number.isNaN(value)) spec.opacity = value;
  }
}

/** v9 shape placement, compiled per combo from the part's stylesWhen — the
 *  PROPOSER'S closed grammar only (position:absolute; left/right/top/bottom
 *  as '<n>px' or '50%'; transform of translateX/Y(-50%) and rotate(<n>deg)).
 *  A condition holds like applyStylesWhenOpacity: enum `equals` against the
 *  combo's subst, a boolean against its contract default. Styles outside the
 *  grammar keep the documented canvas stylesWhen fidelity limit. */
function shapePlacement(
  part: Part,
  contract: Contract,
  subst: Record<string, string>,
): { absolute?: NodeSpec['absolute']; rotation?: number } {
  const out: { absolute?: NodeSpec['absolute']; rotation?: number } = {};
  const PX = /^(-?[\d.]+)px$/;
  for (const sw of part.stylesWhen ?? []) {
    const applies =
      sw.equals !== undefined
        ? subst[sw.prop] === sw.equals
        : subst[sw.prop] !== undefined
          ? subst[sw.prop] === 'true' // VARIANT-bound bool: a compiled axis
          : contract.props.find((p) => p.name === sw.prop)?.default === true;
    if (!applies) continue;
    const st = sw.styles;
    if (st['position'] !== 'absolute') {
      const rot = (st['transform'] ?? '').match(/rotate\((-?[\d.]+)deg\)/);
      if (rot) out.rotation = parseFloat(rot[1]);
      continue;
    }
    const a: NonNullable<NodeSpec['absolute']> = { h: 'MIN', v: 'MIN' };
    const t = st['transform'] ?? '';
    const px = (v: string | undefined) => {
      const m = (v ?? '').match(PX);
      return m ? parseFloat(m[1]) : undefined;
    };
    if (st['left'] === '50%' && t.includes('translateX(-50%)')) a.h = 'CENTER';
    else if (px(st['right']) !== undefined) { a.h = 'MAX'; a.right = px(st['right']); }
    else if (px(st['left']) !== undefined) { a.h = 'MIN'; a.left = px(st['left']); }
    if (st['top'] === '50%' && t.includes('translateY(-50%)')) a.v = 'CENTER';
    else if (px(st['bottom']) !== undefined) { a.v = 'MAX'; a.bottom = px(st['bottom']); }
    else if (px(st['top']) !== undefined) { a.v = 'MIN'; a.top = px(st['top']); }
    out.absolute = a;
    const rot = t.match(/rotate\((-?[\d.]+)deg\)/);
    if (rot) out.rotation = parseFloat(rot[1]);
  }
  return out;
}

/** True when this combo places the part absolutely — declared, or a matching
 *  stylesWhen `position: absolute` (Astryx Slider vertical valueDisplay=text
 *  pins the readout beside the thumb; horizontal stays in-flow). */
function isAbsoluteThisCombo(part: Part, subst: Record<string, string>): boolean {
  if (part.absoluteGeometry || part.absoluteGeometryByCombination) return true;
  if (part.declared?.['position'] === 'absolute' || part.declared?.['position'] === 'fixed') return true;
  return (part.stylesWhen ?? []).some(
    (sw) =>
      sw.equals !== undefined &&
      subst[sw.prop] === sw.equals &&
      (sw.styles['position'] === 'absolute' || sw.styles['position'] === 'fixed'),
  );
}

function applyAbsoluteThisCombo(spec: NodeSpec, part: Part, subst: Record<string, string>): void {
  if (!isAbsoluteThisCombo(part, subst)) return;
  const a = absolutePartPlacement(part, subst);
  if (a) spec.absolute = a;
}

/** ABSOLUTE-POSITION ROUND (MUI Slider/Switch live finding): a declared
 *  position:absolute part whose offset facts were ADMITTED to fusion
 *  (absolute-geometry-admitted receipts) lowers to exact absolute placement.
 *  Offsets resolve from tokens/literals per combo; a declared identity-
 *  translate transform (matrix(1,0,0,1,tx,ty)) folds into them. Both sides
 *  carried → STRETCH (rail: left 0 + right 0 = full width at fixed height).
 *  No offset carried at all → null (the inset-overlay / parent-bound
 *  lowerings own those shapes). */
function absolutePartPlacement(
  part: Part,
  subst: Record<string, string>,
): NodeSpec['absolute'] | null {
  const tokens = resolveTokens(part, subst);
  const lits = resolveLiterals(part, subst);
  const num = (ch: string): number | undefined => {
    const ref = tokens[ch];
    let value: string | undefined;
    if (ref) {
      let tokenPath = ref.slice(1, -1);
      for (const [propName, v] of Object.entries(subst)) tokenPath = tokenPath.replaceAll(`{${propName}}`, v);
      value = String(resolveLiteral(tokenPath));
    } else if (lits[ch] !== undefined) value = String(lits[ch]);
    if (value === undefined) return undefined;
    return parseLitPx(value);
  };
  const left = num('left');
  const right = num('right');
  const top = num('top');
  const bottom = num('bottom');
  // Existing percentage + independent translate grammar, with an exact
  // vertical-center spelling. Do not parse arbitrary percentages/transforms.
  const centerY=lits.top==='50%'&&lits.bottom===undefined&&tokens.top===undefined&&tokens.bottom===undefined&&
    part.declared?.translate==='0px -50%'&&
    ['transform','rotate','scale'].every(k=>part.declared?.[k]===undefined)&&
    ['translate-x','translate-y'].every(k=>tokens[k]===undefined&&lits[k]===undefined);
  if (left === undefined && right === undefined && top === undefined && bottom === undefined&&!centerY) return null;
  // Per-axis translate rides the SYNTHETIC channels (minted planes resolve
  // per combo); a uniform declared identity matrix is the fallback spelling.
  const tm = /^matrix\(1, 0, 0, 1, (-?[\d.]+), (-?[\d.]+)\)$/.exec(part.declared?.['transform'] ?? '');
  const tx = num('translate-x') ?? (tm ? parseFloat(tm[1]) : 0);
  const ty = num('translate-y') ?? (tm ? parseFloat(tm[2]) : 0);
  // Profile convention absolute-overhang-whole-pixel: an offset past the containing box's edge (an overhang, e.g. a
  // tooltip centered under a narrower anchor at -46.21) snaps outward to the whole pixel, as the browser's paint extent
  // does (it paints that bubble from -47); an offset inside the box, or any offset with the convention off, is kept. An
  // offset that rounds to 0 at the browser's layout unit (1/64 px), such as a transform's float residue of -0.0002, paints
  // nothing past the edge: it is placed at 0, where flooring it would move the part a whole pixel out.
  const out = (v: number): number => (v < 0 && input.conventions?.has('absolute-overhang-whole-pixel') ? (Math.round(v * 64) < 0 ? Math.floor(v) : 0) : v);
  const a: NonNullable<NodeSpec['absolute']> = { h: 'MIN', v: 'MIN' };
  // Profile convention absolute-box-from-size-and-margins: an inset places the box's MARGIN edge, so the box sits a margin
  // further in; and a box with its own width (height) between two insets is over-constrained, so it keeps that size at the
  // start inset (the computed style reports an auto inset's used value, so both are carried). Off, both insets stretch it.
  const boxed = input.conventions?.has('absolute-box-from-size-and-margins') ?? false, m = (ch: string) => (boxed ? num(ch) ?? 0 : 0);
  if (left !== undefined && right !== undefined && !(boxed && num('width') !== undefined)) { a.h = 'STRETCH'; a.left = out(left + tx); a.right = out(right - tx); }
  else if (left !== undefined) { a.h = 'MIN'; a.left = out(left + m('margin-left') + tx); }
  else if (right !== undefined) { a.h = 'MAX'; a.right = out(right + m('margin-right') - tx); }
  else { a.h = 'MIN'; a.left = out(tx); }
  if (centerY) a.v='CENTER';
  else if (top !== undefined && bottom !== undefined && !(boxed && num('height') !== undefined)) { a.v = 'STRETCH'; a.top = out(top + ty); a.bottom = out(bottom - ty); }
  else if (top !== undefined) { a.v = 'MIN'; a.top = out(top + m('margin-top') + ty); }
  else if (bottom !== undefined) { a.v = 'MAX'; a.bottom = out(bottom + m('margin-bottom') - ty); }
  else { a.v = 'MIN'; a.top = out(ty); }
  return a;
}

/** B-3 finding 5: overlay-anatomy detection. A part whose FOUR inset
 *  channels (top/right/bottom/left) are ALL carried (tokens or literals) and
 *  ALL resolve to ~0 is an inset-0 overlay (`position: absolute; inset: 0`
 *  anatomy — TextField's backdrop): it must NOT flow as an auto-layout
 *  sibling. A part that itself declares `position: relative` (the in-flow
 *  element the overlay sits behind — TextField's input) is excluded: its
 *  inset channels are inert in CSS too. */
function insetOverlayOffsets(
  part: Part,
  subst: Record<string, string>,
): { top: number; right: number; bottom: number; left: number } | null {
  if (part.declared?.['position'] === 'relative') return null;
  const tokens = resolveTokens(part, subst);
  const lits = resolveLiterals(part, subst);
  const offsets = { top: 0, right: 0, bottom: 0, left: 0 };
  let carried = 0;
  let numeric = true;
  for (const ch of ['top', 'right', 'bottom', 'left'] as const) {
    let value: string | undefined;
    const ref = tokens[ch];
    if (ref) {
      let tokenPath = ref.slice(1, -1);
      for (const [propName, v] of Object.entries(subst)) {
        tokenPath = tokenPath.replaceAll(`{${propName}}`, v);
      }
      value = String(resolveLiteral(tokenPath));
    } else if (lits[ch] !== undefined) {
      value = String(lits[ch]);
    }
    if (value === undefined) continue;
    carried++;
    const n = parseLitPx(value);
    if (n === undefined) numeric = false;
    else offsets[ch] = n;
  }
  // All four inset channels carried and numeric → an inset overlay at those
  // offsets (Round 5: offsets generalized beyond 0 — the Checkbox
  // indeterminate glyph rides inset -2px; B-3 finding 5 was the 0 case).
  // Absolute-position round: carried SYNTHETIC translate channels shift the
  // box (MUI centers rails/thumbs via translate(-50%) idioms) — folded into
  // the offsets here. Contracts without the channels are byte-unchanged.
  // @lower emit.position-inset-overlay-four-sides
  if (carried === 4 && numeric) {
    const tnum = (ch: string): number => {
      const ref = tokens[ch];
      if (ref) {
        let tokenPath = ref.slice(1, -1);
        for (const [propName, v] of Object.entries(subst)) tokenPath = tokenPath.replaceAll(`{${propName}}`, v);
        const n = parseLitPx(String(resolveLiteral(tokenPath)));
        return n ?? 0;
      }
      const n = lits[ch] !== undefined ? parseLitPx(String(lits[ch])) : undefined;
      return n ?? 0;
    };
    const tx = tnum('translate-x');
    const ty = tnum('translate-y');
    if (tx !== 0 || ty !== 0) {
      return { top: offsets.top + ty, bottom: offsets.bottom - ty, left: offsets.left + tx, right: offsets.right - tx };
    }
    return offsets;
  }
  // Round 5: a DECLARED position:absolute part with NO carried inset
  // channels whose box is parent-bound (declared aspect-ratio, or max
  // dimensions 100%) lowers to the inset-0 overlay — the floor-promoted
  // Checkbox glyph host (real CSS centers it via a 50% translate the
  // computed capture cannot carry; parent attachment is the honest
  // approximation, named in the canvas fidelity notes).
  if (
    carried === 0 &&
    part.declared?.['position'] === 'absolute' &&
    (part.declared?.['aspect-ratio'] !== undefined ||
      part.declared?.['max-width'] === '100%' ||
      part.declared?.['max-height'] === '100%')
  ) {
    return { top: 0, right: 0, bottom: 0, left: 0 };
  }
  return null;
}

function orderedVariantParts(part: Part, subst: Record<string,string>): Array<[string,Part]> {
  const children=variantParts(part.parts??{},subst),order=resolveLayout(part,subst)?.childOrder;
  if(order)children.sort(([a],[b])=>order.indexOf(a)-order.indexOf(b));
  return children;
}

function variantParts(
  parts: Record<string, Part>,
  subst: Record<string, string>,
): Array<[string, Part]> {
  // CSS PAINT ORDER (Switch live finding): OUT-OF-FLOW elements paint ABOVE
  // in-flow siblings, each group in DOM order — the thumb-bearing absolute
  // switchBase must sit over the in-flow track. Stable partition: in-flow
  // first, positioned after (TextField's backdrop→input pair keeps its DOM
  // order inside the positioned group).
  //
  // ORGANISM round — position:relative NO LONGER PARTITIONS. A relative box
  // stays IN FLOW: CSS paints it above overlapping siblings but never moves
  // it in the layout. In an auto-layout row there is no overlap to resolve,
  // so the partition only reordered the row — MUI's TablePagination select
  // jumped to the END of its toolbar (…label, displayedRows, actions, select)
  // and Autocomplete's relative chips fell BEHIND their input. Absolute parts
  // (the Switch/Slider overlay pins) partition exactly as before.
  const entries = Object.entries(parts);
  // Wave B.2 (Carbon checkbox): ::after check only declares position via
  // stylesWhen for shown values, while ::before has declared absolute. Treating
  // only `declared.position` as out-of-flow sorted the check BEFORE the box so
  // the filled ::before painted over the white L. Honor combo-matching
  // stylesWhen position:absolute too (CSS ::after still paints above ::before
  // when both are absolute — document order among the positioned group).
  const positioned = (p: Part): boolean =>
    Boolean(p.absoluteGeometry || p.absoluteGeometryByCombination || p.absolutePlacement || p.absolutePlacementByCombination) || p.declared?.['position'] === 'absolute' ||
    (p.stylesWhen ?? []).some(
      (sw) =>
        sw.styles['position'] === 'absolute' &&
        (sw.equals === undefined || subst[sw.prop] === sw.equals),
    );
  entries.sort((x, y) => Number(positioned(x[1])) - Number(positioned(y[1])));
  return entries.filter(([, p]) => {
    if (!resolveAvailability(p,subst)) return false;
    if (p.visibilityOverrideProp) return true;
    if(p.presenceByState&&!statePresenceRows(p.presenceByState,subst).get('default'))return false;
    if (!resolvePresence(p,subst)) return false;
    // v11: a native checkable control (input[type=checkbox|radio]) is CODE
    // semantics — the presentational box and glyphs are the visual; the
    // canvas doesn't draw semantics, so the part compiles to no node at all.
    if (isNativeCheckablePart(p)) return false;
    const vw = p.visibleWhen;
    if (vw && vw.equals !== undefined) {
      const value = subst[vw.prop];
      const eqs = (Array.isArray(vw.equals) ? vw.equals : [vw.equals]).map(String);
      // Omission cannot satisfy an explicit equality predicate. In particular,
      // an optional enum's native unset plane must not acquire its "on" icon.
      if (value === undefined || !eqs.includes(value)) return false;
    } else if (vw && subst[vw.prop] !== undefined && subst[vw.prop] !== 'true') {
      // Boolean visibleWhen over a VARIANT-bound bool: the bool is a variant
      // axis, so its value is in subst — the part exists only in the 'true'
      // half of the grid, resolved at COMPILE time exactly like enum equals.
      // BOOLEAN-kind props never enter subst and keep the runtime visibility
      // binding (absent-bool no-op).
      return false;
    }
    // v9: an enum-conditioned stylesWhen display:none that matches this combo
    // suppresses the part (the shape-placement spelling for axis values where
    // the decor is hidden in every drawn variant); round 4 base-hidden
    // presence: declared display:none (sr-only parts, defaultless-axis glyphs)
    // is the BASE state a matching non-none rule restores. Under the profile
    // convention styles-when-display-last-wins the matching rules apply in
    // order instead, the later winning as in CSS, so a rule hiding the part on
    // one axis is undone by a later one showing it on another. Boolean-
    // conditioned entries evaluate at the drawn cell's boolean defaults
    // (false) — a named canvas limit.
    const matching = (p.stylesWhen ?? []).filter((sw) => sw.equals !== undefined && subst[sw.prop] === sw.equals && sw.styles['display'] !== undefined);
    if (input.conventions?.has('styles-when-display-last-wins')) return (matching.at(-1)?.styles['display'] ?? p.declared?.['display']) !== 'none';
    if (matching.some((sw) => sw.styles['display'] === 'none')) return false;
    return p.declared?.['display'] !== 'none' || matching.length > 0;
  });
}

/** v12 repeat (P9): a repeat part compiles to its OBSERVED sample — one REAL
 *  instance per drawn sibling (the meter discipline: the canvas renders the
 *  collection's honest static state; the array prop is code-only, kind
 *  'NONE'). Every other part kind compiles to exactly one spec. */
/** v15 text extras: conditional spread — absent facts add NO fields, so
 *  contracts without them emit byte-identical specs (golden discipline). */
function textExtras(ctx: TextCtx): Partial<NodeSpec> {
  return {
    // R7 LITERAL INK: rides every text-spec site through this one spread (the
    // child text part, the boxed text, the bound-prop label, the auto-injected
    // label, the input placeholder). A bound fill on the context wins.
    ...(ctx.textFillLit !== undefined && ctx.textFill === undefined ? { textFillLit: ctx.textFillLit } : {}),
    ...(ctx.letterSpacing !== undefined ? { letterSpacing: ctx.letterSpacing } : {}),
    ...(ctx.textCase !== undefined ? { textCase: ctx.textCase } : {}),
    ...(ctx.textDecoration !== undefined ? { textDecoration: ctx.textDecoration } : {}),
    ...(ctx.textAlignH !== undefined ? { textAlignH: ctx.textAlignH } : {}),
    ...(ctx.fontFamily !== undefined ? { fontFamily: ctx.fontFamily } : {}),
    ...(ctx.textTruncation ? { textTruncation: true } : {}),
  };
}

/** A2 grid (G2/G4/G5): stamp compiled cells onto a GRID parent's children.
 *  Runs AFTER the parent's children are compiled (specs carry the part
 *  names, which is how a cell finds its part). Three jobs:
 *    · manual mode — each child takes its part's `placement`, or the area
 *      rect its NAME anchors to (G4: the area name IS the slot anchor);
 *      spans of 1 and AUTO aligns are omitted (deterministic minimal spec).
 *    · empty areas — an area with no matching child compiles a PLACEHOLDER
 *      frame carrying the area's rect, so the grid's shape is visible with
 *      nothing in it. G4's convention is now STRUCTURAL (presence + name +
 *      placement box), not placeholder pixels: an area that IS a slot part
 *      compiles a native SLOT node with the contract's own styling and no
 *      chrome at all (native-slots-proposal §2 supersedes the dashed
 *      placeholder; layout-grammar-proposal G4 revised to match).
 *    · flow mode — placement fact is CHILD ORDER (P5); the emitter DECLARES
 *      the derived row tracks itself (ceil(children/columns) × {FLEX,1})
 *      because the API under-reports implicit rows (P9).
 *  Overlay/absolute parts keep the out-of-flow grammar and never take cells
 *  (P13: absolute children report bogus 0,0 anchors). */
function stampGridCells(parentSpec: NodeSpec, part: Part, subst: Record<string, string>): void {
  const g = parentSpec.layout?.grid;
  if (!g || parentSpec.layout?.mode !== 'GRID') return;
  const children = parentSpec.children ?? [];
  if (g.flow) {
    // G5′ (2026-08-08): declared rows under flow are the contract fact and are
    // written verbatim — GP6/GP6b measured ROW_AUTO_FLOW and declared
    // gridRowSizes coexisting natively. Only an OMITTED row list is derived,
    // so every pre-G5′ flow contract compiles to the same bytes.
    // @lower emit.grid-managed-flow-rows
    if (g.flowRows) {
      g.rows = materializeFlowRows(g.flowRows, g.columns.length, children.filter(c => !c.overlay && !c.insetOverlay && !c.absolute).length);
    } else if (g.rows.length === 0) {
      const inFlow = children.filter((c) => !c.overlay && !c.insetOverlay && !c.absolute).length;
      const rowsN = Math.max(1, Math.ceil(inFlow / Math.max(1, g.columns.length)));
      g.rows = Array.from({ length: rowsN }, () => ({ type: 'FLEX' as const, value: 1 }));
    }
    return;
  }
  const areas = (resolveLayout(part, subst)?.areas ?? {});
  const parts = part.parts ?? {};
  for (const child of children) {
    const src = parts[child.name];
    if (!src || src.overlay) continue;
    const placement = src.placement ?? areas[child.name];
    if (!placement) continue;
    const alignX = ('alignX' in placement ? placement.alignX : undefined) as
      | 'auto' | 'start' | 'center' | 'end' | undefined;
    const alignY = ('alignY' in placement ? placement.alignY : undefined) as
      | 'auto' | 'start' | 'center' | 'end' | undefined;
    child.cell = {
      row: placement.row,
      column: placement.column,
      ...(placement.rowSpan && placement.rowSpan > 1 ? { rowSpan: placement.rowSpan } : {}),
      ...(placement.columnSpan && placement.columnSpan > 1 ? { columnSpan: placement.columnSpan } : {}),
      ...(alignX && alignX !== 'auto' ? { hAlign: GRID_ALIGN_FIGMA[alignX] } : {}),
      ...(alignY && alignY !== 'auto' ? { vAlign: GRID_ALIGN_FIGMA[alignY] } : {}),
    };
  }
  const childNames = new Set(children.map((c) => c.name));
  for (const [areaName, rect] of Object.entries(areas)) {
    if (childNames.has(areaName)) continue;
    children.push({
      type: 'frame',
      name: areaName,
      layout: { mode: 'HORIZONTAL', primary: 'MIN', counter: 'MIN' },
      children: [],
      cell: {
        row: rect.row,
        column: rect.column,
        ...(rect.rowSpan && rect.rowSpan > 1 ? { rowSpan: rect.rowSpan } : {}),
        ...(rect.columnSpan && rect.columnSpan > 1 ? { columnSpan: rect.columnSpan } : {}),
      },
    });
  }
  parentSpec.children = children;
}

function applyInstanceRootInputs(spec: NodeSpec, name: string, part: Part, dep: Contract, contract: Contract, subst: Record<string, string>): void {
    if(part.component!.rootAlignment)throw Error(`instance-root-alignment-not-drawn:${name}`); // code surfaces only (named limit)
    if(dep.anatomy.root.instanceRootInputs?.includes('border-color')&&dep.anatomy.root.instanceRootInputs.includes('border-width'))spec.instanceRootStrokeInput='INSIDE';
    for(const [channel,ref] of Object.entries(part.component!.rootOverrides??{})) {
      if(!dep.anatomy.root.instanceRootInputs?.includes(channel as never))throw Error(`instance-root-input-undeclared:${name}:${channel}`);
      const tokenPath=ref.slice(1,-1).replace(/\{([^}]+)\}/g,(_,key:string)=>{
        const prop=contract.props.find(p=>p.name===key);
        return subst[key]??(prop?.type==='boolean'&&typeof prop.default==='boolean'?String(prop.default):`{${key}}`);
      });
      const value=resolveLiteral(tokenPath);
      if(channel==='background-color') {
        instanceRootColor(value);
        spec.instanceRootFill={varName:tokenPath.replaceAll('.','/')};
        continue;
      }
      if(channel==='outline-color'||channel==='outline-width') {
        if(channel==='outline-color')instanceRootColor(value);
        const stroke=(spec.instanceRootStroke??={color:'',width:'',px:0});
        if(channel==='outline-color')stroke.color=tokenPath.replaceAll('.','/');
        else {stroke.width=tokenPath.replaceAll('.','/');stroke.px=instanceRootValue(channel,value);}
        continue;
      }
      if(channel==='border-color'||channel==='border-width') {
        const stroke=(spec.instanceRootStroke??={color:'',width:'',px:0,align:'INSIDE'});
        if(channel==='border-color') {instanceRootColor(value);const paint=parseCssColor(String(value));if(!paint)throw Error('instance-inside-stroke-color-unqualified');stroke.paint=paint;stroke.color=tokenPath.replaceAll('.','/');}
        else {stroke.width=tokenPath.replaceAll('.','/');stroke.px=instanceRootValue(channel,value);}
        continue;
      }
      const numeric=instanceRootValue(channel,value);
      // Figma opacity variable bindings use percent; contract values use 0..1.
      // Reuse the literal opacity lowering, including stale-binding removal.
      if (channel === 'opacity') { spec.opacity = numeric; continue; }
      (spec.instanceRootOverrides??={})[channel]={px:numeric,varName:tokenPath.replaceAll('.','/')};
    }
}

// Descendants can be replaced in a reused engine/map while this intermediate
// Contract object stays identical. Share recipes only within one synchronous
// root compilation, never across independent compileComponentData calls.
let authoredTextRecipeCache=new WeakMap<Contract,NativeAuthoredTextRecipes>();
let authoredTextRecipeActive=new WeakSet<Contract>();
let authoredTextCompileDepth=0;
// This is feature reachability, not recipe construction. Opaque legacy
// cycles have no authored recipe to reject. Keep visited state local to this
// complete scan; never memoize a negative answer from an in-progress cycle.
function hasAuthoredTextDependency(contract:Contract,byId:Map<string,Contract>,visited=new Set<Contract>()):boolean {
  if(visited.has(contract))return false;
  visited.add(contract);
  return walkAnatomy(contract).some(({part})=>!!part.textAppearanceByCombination||
    [...(part.component?[part.component.id]:[]),...(part.slot?.defaultContent??[]).map(item=>item.id)].some(id=>{
      const dep=byId.get(id);if(!dep)throw Error('authored-text-appearance-dependency-unavailable');
      return hasAuthoredTextDependency(dep,byId,visited);
    }));
}
function nativeAuthoredInstanceFields(dep:Contract,byId:Map<string,Contract>) {
  const recipes=compileAuthoredTextRecipes(dep,byId);
  return recipes?{instanceAuthoredTextAppearance:true as const,instanceAuthoredTextRecipes:recipes}:{};
}
function compileAuthoredTextRecipes(contract:Contract,byId:Map<string,Contract>):NativeAuthoredTextRecipes|undefined {
  if(!hasAuthoredTextDependency(contract,byId))return;
  const cached=authoredTextRecipeCache.get(contract);if(cached)return cached;
  if(authoredTextRecipeActive.has(contract))throw Error('authored-text-appearance-dependency-cycle');
  authoredTextRecipeActive.add(contract);
  try{
    const data=compileComponentData(contract,byId);
    const variants=data.stateVariants?.length
      ? [...data.variants.map(v=>({...v,name:v.name.includes('=')?v.name+', State='+STATE_PREVIEW_DEFAULT:'State='+STATE_PREVIEW_DEFAULT})),...data.stateVariants]
      : data.variants;
    const result:NativeAuthoredTextRecipes={contractId:data.contractId,isSet:data.isSet,variants:variants.map(v=>{
      const plans:NativeAuthoredTextRecipes['variants'][number]['plans']=[];
      const instances:NonNullable<NativeAuthoredTextRecipes['variants'][number]['instances']>=[];
      const addInstance=(n:Pick<NodeSpec,'depContractId'|'instanceAuthoredTextAppearance'|'instanceAuthoredTextRecipes'|'instanceTextAppearances'|'authoredTextInstanceTarget'>)=>{
        if(!n.instanceAuthoredTextAppearance)return;
        if(!n.depContractId||!n.instanceAuthoredTextRecipes||!n.authoredTextInstanceTarget)throw Error('authored-text-appearance-nested-recipe-missing');
        instances.push({target:n.authoredTextInstanceTarget,spec:{depContractId:n.depContractId,instanceAuthoredTextAppearance:true,
          instanceAuthoredTextRecipes:structuredClone(n.instanceAuthoredTextRecipes),
          ...(n.instanceTextAppearances?{instanceTextAppearances:structuredClone(n.instanceTextAppearances)}:{})}});
      };
      const scan=(n:NodeSpec)=>{if(n.type==='instance'){addInstance(n);return;}if(n.authoredTextAppearance){
        if(!n.authoredTextAppearanceTarget||!n.authoredTextScalar)throw Error('authored-text-appearance-scalar-recipe-missing');
        plans.push({target:n.authoredTextAppearanceTarget,appearance:n.authoredTextAppearance,scalar:{...n.authoredTextScalar}});
      }for(const item of n.slotDefault??[])addInstance(item);for(const child of n.children??[])scan(child);};scan(v.spec);
      return {name:v.name,plans,...(instances.length?{instances}:{})};
    })};
    authoredTextRecipeCache.set(contract,result);return result;
  }finally{authoredTextRecipeActive.delete(contract);}
}

function partToSpecs(
  name: string,
  part: Part,
  contract: Contract,
  byId: Map<string, Contract>,
  ctx: TextCtx,
  subst: Record<string, string>,
): NodeSpec[] {
  if (part.mask && (part.repeat || part.declared?.display === 'contents'))
    throw Error('native-mask-owner-ambiguous:' + name);
  const selection = contract.selection;
  const selected = selection ? selectedSampleKey(contract, subst[selection.valueProp]) : undefined;
  const panel = selection?.panels.find(panel => panel.part === name);
  if (panel && panel.value !== selected) return [];
  if (part.repeat && part.component) {
    const dep = byId.get(part.component.id)!; // resolvability guaranteed by refuseUnresolvableRefs
    return part.repeat.sample.map((rec, i) => {
      // Field values map through the child's bindings exactly like fixed
      // props (numbers spell as strings on the canvas — TEXT properties).
      const fields: Record<string, string | boolean> = {};
      for (const [k, v] of Object.entries(rec)) {
        if (k !== part.repeat!.keyField) fields[k] = typeof v === 'number' ? String(v) : v;
      }
      if (selection?.itemPart === name) fields[selection.selected.prop] =
        rec[part.repeat!.keyField!] === selected ? selection.selected.on : selection.selected.off;
      const spec: NodeSpec = {
        type: 'instance',
        grow: resolveLayout(part, subst)?.grow || undefined,
        growBasis: resolveLayout(part, subst)?.growBasis,
        ...(selection?.itemPart === name ? {selectionIdentity: {version: 1 as const, role: 'item' as const, key: String(rec[part.repeat!.keyField!])}} : {}),
        name: i === 0 ? name : `${name} ${i + 1}`,
        dep: dep.name,
        depContractId: dep.id,
        ...(dep.bindings.figma.anchors.componentSetKey ? { depAnchorKey: dep.bindings.figma.anchors.componentSetKey } : {}),
        instanceVisibility: mapInstanceVisibility(dep,{ ...(part.component!.props ?? {}), ...fields },subst,contract),
        instanceTextAppearances:mapNativeTextAppearances(dep,{ ...(part.component!.props ?? {}), ...fields },subst),
        ...nativeAuthoredInstanceFields(dep,byId),
        instanceImages: mapNativeImageArguments(dep,{ ...(part.component!.props ?? {}), ...fields },subst),
        instanceTextColors: mapInstanceTextColors(dep,{ ...(part.component!.props ?? {}), ...fields },subst),
        instanceShapeFills: mapInstanceShapeFills(dep,{ ...(part.component!.props ?? {}), ...fields },subst),
        depProps: mapDepProps(dep, { ...(part.component!.props ?? {}), ...fields }, subst, part.component!.text, undefined, contract, undefined, true),
      };
      applyInstanceRootInputs(spec, spec.name, part, dep, contract, subst);
      applyVisibleWhen(spec, part, contract, subst);
      return spec;
    });
  }
  // Wave B.4 / FC-ABS-SIZE residual (Astryx Slider live): `display:contents`
  // must not become a clipped hug frame. CSS makes the element's children
  // participate in the grandparent's box — hoist them so absolute thumbs
  // (left≈10 inside a ~49px track) are not half-clipped by a 20×20 wrapper.
  // Parent `stylesWhen display:none` is already applied by variantParts when
  // this part is selected; defend in-place for direct calls.
  if (part.declared?.['display'] === 'contents') {
    for (const sw of part.stylesWhen ?? []) {
      if (
        sw.equals !== undefined &&
        subst[sw.prop] === sw.equals &&
        sw.styles['display'] === 'none'
      ) {
        return [];
      }
    }
    return variantParts(part.parts ?? {}, subst).flatMap(([childName, child]) =>
      partToSpecs(childName, child, contract, byId, ctx, subst),
    );
  }
  const spec = partToSpec(name, part, contract, byId, ctx, subst);
  if (selection?.listPart === name) spec.selectionIdentity = {version: 1, role: 'list'};
  if (panel) spec.selectionIdentity = {version: 1, role: 'panel', value: panel.value};
  return [spec];
}

/** ROOT TEXT (canvas round-trip gate, 2026-08-22 — core/root-text-check.ts).
 *
 *  A contract whose ROOT carries `text` — `<div>Sample</div>` captured as
 *  one element (the conformance cases color-hex / custom-prop-two-hop /
 *  var-fallback-chain / webkit-text-fill-color / text-overflow-ellipsis;
 *  Fluent's Tooltip, whose root is the copy plus an arrow part) — was never
 *  lowered. `partToSpecs` reads `part.text` for CHILD parts only, and the
 *  root handling in compileComponentData knew `icon`, `parts` and the
 *  `children` text prop, not `text`: the variant compiled to `children: []`,
 *  the canvas drew a 1×1 empty box, and the root's characters, colour,
 *  font-size, font-weight and text-overflow vanished with ZERO code-only
 *  facts — five of the gate's six SILENT rows.
 *
 *  The root is a COMPONENT (a frame — it cannot itself be a TEXT node), so
 *  it HOSTS one TEXT child named `label`: the name the generator already
 *  gives the auto-injected `children` label, and the name the proposer's
 *  sole-root-text hoist looks for. The child is projected through
 *  partToSpecs exactly as a CHILD text part is — a part carrying only the
 *  text inherits the root's compiled text context (fill, size, weight,
 *  truncation, case, family) the way every child text part inherits its
 *  parent's — so nothing bespoke is invented: the root simply hosts the
 *  text it declared. `textByProp` rides along unchanged. */
function rootTextSpecs(
  root: Contract['anatomy']['root'],
  contract: Contract,
  byId: Map<string, Contract>,
  ctx: TextCtx,
  subst: Record<string, string>,
): NodeSpec[] {
  // ANTD EXAM (Tag, 2026-08-23): the root's text can also be PROP-BOUND —
  // `content: { prop: 'children' }` on a root that ALSO has parts (antd's
  // Tag: `<span class="ant-tag">Tag<span class="anticon">…</span></span>`).
  // The literal branch above was the only one this function knew, so a
  // prop-bound root label beside a part compiled to no text node at all —
  // the compile receipt's "no TEXT node carrying Tag" pin was the only
  // thing that noticed, and nothing named it. The bound label is hosted the
  // same way a child `content` part is (a TEXT child named `label` linked to
  // the text property). A root with NO parts keeps the `children` branch.
  if (root.text === undefined && root.content === undefined) return [];
  // MINT ROUND (2026-08-25): the root's own `text-indent` was MEASURED
  // laying its first line entirely outside its content box on this combo
  // (Part.textOutOfBox) — the browser paints no text in the box there, so
  // the canvas hosts none. The `text-indent` code-only fact names the drop
  // and already lists these exact variants.
  if (textOutOfBoxOn(root as Part, subst)) return [];
  if(root.textByCombination)throw Error('literal-text-combination-root-unqualified');
  // Convention root-text-baseline-as-drawn: the hosted label draws the root's carried baseline.
  const baseline = root.textBaseline && input.conventions?.has('root-text-baseline-as-drawn') ? { textBaseline: root.textBaseline } : {};
  const hosted: Part = root.text !== undefined
    ? ({ text: root.text, ...(root.textByProp ? { textByProp: root.textByProp } : {}), ...baseline } as Part)
    : ({ content: root.content } as Part);
  return partToSpecs('label', hosted, contract, byId, ctx, subst);
}

function partToSpec(
  name: string,
  part: Part,
  contract: Contract,
  byId: Map<string, Contract>,
  ctx: TextCtx,
  subst: Record<string, string>,
): NodeSpec {
  // Explicit boolean conditions distinguish an omitted defaultless input
  // from false. A non-variant BOOLEAN control contributes its authored
  // default to this canvas still frame, just as truthy opacity already does.
  if ((part.stylesWhen ?? []).some(rule => rule.equals === 'false' || rule.equals === 'true')) {
    const defaults: Record<string, string> = {};
    for (const rule of part.stylesWhen ?? []) {
      const prop = contract.props.find(p => p.name === rule.prop);
      if (prop?.type === 'boolean' && typeof prop.default === 'boolean' && subst[prop.name] === undefined)
        defaults[prop.name] = String(prop.default);
    }
    if (Object.keys(defaults).length) subst = {...defaults, ...subst};
  }
  // Convention align-self-center-in-stretched-box: align-self is the parent's to place, so the part is drawn as it would
  // be without it, and marked for the centering box (boxCrossCenter).
  const centerSelf = resolveLayout(part, subst)?.alignSelf === 'center' && input.conventions?.has('align-self-center-in-stretched-box') === true;
  if (centerSelf) part = withoutCenterSelf(part);
  if(part.mask?.outline) {
    if(part.shape && part.shape.kind!==part.mask.outline)throw Error(`native-mask-outline-conflict:${name}`);
    if(!part.shape) {
      const g=resolveAbsoluteGeometry(part,subst);
      if(!g)throw Error(`native-mask-outline-geometry-unqualified:${name}`);
      part={...part,shape:{kind:part.mask.outline,width:g.box.width,height:g.box.height}};
    }
  }
  const spec = partToSpecInner(name, part, contract, byId, ctx, subst);
  if (part.mask) spec.mask = {...part.mask};
  const captured = resolveAbsoluteGeometry(part, subst);
  if (captured) {
    const normalized = normalizeAbsoluteGeometry(captured);
    if (normalized.native.width <= 0 || normalized.native.height <= 0)
      throw Error('absolute-placement-native-zero-extent-unqualified');
    spec.capturedAbsoluteGeometry = structuredClone(captured);
    spec.absolute = {h:'MIN',v:'MIN',left:normalized.native.x,top:normalized.native.y};
    spec.lits = {...spec.lits,width:normalized.native.width,height:normalized.native.height};
  }
  // Convention line-break-alone-draws-empty-line: an in-flow <br> carries its line height (bound to its token where it has
  // one) for lowerLineBreaks, which decides from its siblings whether it draws a line.
  if (part.element === 'br' && !captured && !part.overlay && input.conventions?.has('line-break-alone-draws-empty-line')) {
    let path = resolveTokens(part, subst)['line-height']?.slice(1, -1);
    for (const [prop, value] of Object.entries(subst)) path = path?.replaceAll(`{${prop}}`, value);
    const lh = pxOrNull(path !== undefined ? resolveLiteral(path) : resolveLiterals(part, subst)['line-height']);
    if (lh !== null && lh > 0) spec.lineBreak = { px: lh, ...(path !== undefined ? { varName: figmaName(path) } : {}) };
  }
  // v7 overlay: stamped on whatever node kind the part compiled to; the
  // runtime applies it after the node is appended (layoutPositioning
  // requires an auto-layout parent).
  if (part.overlay) spec.overlay = part.overlay;
  applyStylesWhenOpacity(spec, part, contract, subst);
  const stack=resolveFillStack(part,subst);
  if(stack){
   if(part.component){const child=byId.get(part.component.id),proof=part.fillStackSource;
    if(!child?.anatomy.root||!proof||proof.fileKey!==contract.bindings.figma.anchors.fileKey||proof.fileKey!==child.bindings.figma.anchors.fileKey||proof.setKey!==child.bindings.figma.anchors.componentSetKey||proof.contractRevision!==revisionOf(child))throw Error('fill-stack-reference-owner-unqualified');
   }
   spec.fillStack=compileNativeFillStack(stack,path=>parseCssColor(String(resolveLiteral(path))));
  }
  const resolvedPaint=resolveSolidFillComposition(part,subst);
  if (resolvedPaint) spec.solidFillComposition=solidFillCompositionPaint(resolvedPaint);
  const selectedPaintToken=resolveSolidFillToken(part,subst);
  if(selectedPaintToken!==undefined)spec.solidFillCompositionToken=selectedPaintToken;
  const paintTable=part.solidFillCompositionByCombination;
  if(paintTable?.rows.some(row=>row.empty && paintTable.props.every((prop,i)=>subst[prop]===row.values[i])))
    spec.lits={...spec.lits,fillClear:true};
  recordNativePartOrigin(spec, part, subst);
  spec.growBasis = resolveLayout(part, subst)?.growBasis;
  if (resolveLayout(part, subst)?.alignSelf === 'stretch') spec.crossStretch = true;
  if (centerSelf) spec.crossCenter = true;
  if(intrinsicAbsoluteRight(part,subst)!==undefined){
    if(spec.type!=='frame'||spec.children?.length!==1||spec.children[0].type!=='text')throw Error('intrinsic-placement-native-children-unqualified:'+name);
    spec.intrinsicAbsolute=true;
    spec.intrinsicPlacementTarget=nativeIntrinsicPlacementTarget(contract,part,subst);
  }
  return spec;
}

/** MINT ROUND (2026-08-25) — MEASURED text-indent evidence
 *  (Part.textOutOfBox, extract/computed fuse.ts `textOutOfBoxEvidence`): on
 *  these combos CSS lays the element's first line entirely outside its own
 *  content box, so the browser paints no text in the box. `text-indent` is
 *  an `annotate` channel (Figma text nodes have no first-line indent) — but
 *  annotating an offset and then drawing the label at indent 0 does not
 *  lose a fact, it INVENTS one (altitude's Badge dot pip, whose 8px cell
 *  came back from the first fresh mint with "Badge" painted across it). An
 *  EMPTY condition means every combo. */
function textOutOfBoxOn(part: Part, subst: Record<string, string>): boolean {
  const ev = part.textOutOfBox;
  if (!ev) return false;
  if (ev.prop === undefined) return true;
  const value = subst[ev.prop];
  return value !== undefined && (ev.values ?? []).includes(value);
}

function partToSpecInner(
  name: string,
  part: Part,
  contract: Contract,
  byId: Map<string, Contract>,
  ctx: TextCtx,
  subst: Record<string, string>,
): NodeSpec {
  // The box still paints (background, border, size) — only its own text is
  // withheld, exactly as the browser withholds it. A part that carried
  // nothing but that text compiles to the empty box CSS draws.
  if (
    textOutOfBoxOn(part, subst) &&
    (part.text !== undefined || part.content !== undefined)
  ) {
    const stripped = { ...part };
    delete stripped.text;
    delete stripped.content;
    delete stripped.textByProp;
    delete stripped.textByCombination;
    part = stripped;
  }
  if (part.icon) {
    // The part's own tokens (e.g. a color override) apply to the glyph.
    const iconBox: NodeSpec = { type: 'frame', name: '_' };
    const iconCtx = applyTokens(iconBox, resolveTokens(part, subst), subst, ctx);
    const { markup, paintPath, paintHex } = iconSvg(part, subst, iconCtx);
    // R7: a literal ink has no variable to re-bind (svgPaintVar stays unset);
    // the baked hex is the literal itself.
    const paintVar = svgSinglePaintVar(markup, paintHex, paintPath);
    // FC-SVG-ROTATION: declared transform rotate(<n>deg) on bare (and
    // box-hosted) icon parts — Polaris Spinner capture gaps at 12 o'clock
    // while developed receipts open at ~3 o'clock.
    const declaredRot = (part.declared?.['transform'] ?? '').match(
      /rotate\((-?[\d.]+)deg\)/,
    );
    const svgRotation = declaredRot ? parseFloat(declaredRot[1]) : undefined;
    const spec: NodeSpec = {
      type: 'svg',
      name,
      svg: markup,
      ...(paintVar ? { svgPaintVar: paintVar } : {}),
      grow: resolveLayout(part, subst)?.grow || undefined,
      // Round 4 (canvas-gate finding): a viewBox-only svg has no intrinsic
      // size — the icon draws 0×0 in shrink-to-fit contexts. The contract's
      // icon.size (captured glyph size) sizes the node on every surface.
      ...(part.icon.size ? { iconSize: part.icon.size } : {}),
      ...(svgRotation !== undefined && !Number.isNaN(svgRotation)
        ? { rotation: svgRotation }
        : {}),
    };
    // CARBON LIVE-DEFECT ROUND (D6) — AN ICON PART CAN ALSO BE A BOX.
    //
    // The icon lowering compiled the part to a BARE svg node sized by
    // `icon.size` and threw the part's own box away — every fill, border,
    // padding, radius and width/height channel it carried. Carbon's
    // IconButton is exactly that shape: `button.cds--btn` carries the
    // per-kind background + 1px border + the 24/32/40/48 control box AND
    // hosts the glyph, so the live canvas drew a bare 16px glyph with no
    // button chrome at all (measured: `btn` 16×16 inside a 24×24 wrapper).
    //
    // Same lowering the MUI round gave box-carrying TEXT parts (`wrapTextInBox`
    // below): a box-carrying icon part becomes FRAME(box) → svg child; a
    // box-less icon part keeps the plain svg lowering BYTE-IDENTICALLY.
    // "Carries a box" = paints one (background / border / shadow) or reserves
    // space around the glyph (padding; or, under the profile convention
    // icon-box-keeps-glyph-size, a width/height larger than the glyph and
    // none smaller: a wrapper box folded into its icon part, whose glyph
    // keeps its size instead of being stretched to the box). A part whose
    // only geometry is a width/height equal to the glyph is NOT a box.
    const glyphSize = part.icon.size, lits = resolveLiterals(part, subst);
    const sides = [iconBox.fixedWidth?.px ?? parseLitPx(lits.width ?? ''), iconBox.fixedHeight?.px ?? parseLitPx(lits.height ?? '')]
      .filter((v): v is number => v !== undefined);
    const iconPartHasBox = (): boolean => {
      const chans = [...Object.keys(resolveTokens(part, subst)), ...Object.keys(lits)];
      if (input.conventions?.has('icon-box-keeps-glyph-size') && glyphSize && sides.some((v) => v > glyphSize + 0.5) &&
        sides.every((v) => v > glyphSize - 0.5)) return true;
      return chans.some(
        (c) =>
          c === 'background-color' ||
          c === 'background-image' ||
          c === 'box-shadow' ||
          c.startsWith('padding') ||
          /^border-(top|right|bottom|left)-width$/.test(c),
      );
    };
    if (!iconPartHasBox()) {
      // AN ICON PART'S DECLARED POSITION WAS DROPPED IN SILENCE.
      //
      // This early return is the whole bug. `partToSpecs` handles `part.icon`
      // FIRST, and a boxless icon returned here — while the inset-overlay /
      // absolute lowering lives further down, on the general frame path. So a
      // contract could declare `position: absolute` plus all four inset
      // channels on an icon part and the emitter would carry NONE of it, with
      // nothing refused and nothing logged. The part just flowed as an
      // ordinary sibling.
      //
      // Measured on MUI Radio, which is two real committed SVGs — the
      // RadioButtonUnchecked donut and the RadioButtonChecked dot, the dot
      // declaring `position:absolute` + inset 0 so it rides ON the ring. Both
      // carry `grow`, so with the position dropped they became two in-flow
      // children of a 24px HORIZONTAL frame and split it 50/50: a squashed
      // ring with the dot BESIDE it instead of concentric circles. That is
      // the visible half of a 38.50% AA score whose boxes otherwise agree
      // exactly (20×20 both) — the reference was already falsified as the
      // cause (all 28 sibling gate-shots score identically).
      //
      // Applied to the BARE SVG here, and to the box-carrying FRAME below —
      // both, because each `if (part.icon)` branch RETURNS. The first cut of
      // this fix said the opposite in a comment ("a box-carrying icon builds a
      // frame that reaches the general lowering on its own"), and that was
      // FALSE: the frame branch does `applyVisibleWhen(frame, …); return frame`
      // ~15 lines below, while the general lowering lives ~250 lines further
      // on, unreachable from either. A confident sentence about control flow is
      // still a guess until the `return` between the two points is looked at.
      //
      // An icon part declaring no position and no insets is byte-unchanged on
      // both branches, so this is inert for every icon part in the corpus that
      // does not ask for placement.
      const io = insetOverlayOffsets(part, subst);
      if (io) {
        spec.insetOverlay = true;
        if (io.top !== 0 || io.right !== 0 || io.bottom !== 0 || io.left !== 0) spec.insetOffsets = io;
      } else {
        applyAbsoluteThisCombo(spec, part, subst);
      }
      // Convention bare-icon-keeps-its-margins: the glyph keeps the margins its own box resolved, in flow and none negative,
      // so the writer's margin lowering places it (a sibling gap, or the padding of a hugging margin box).
      if (input.conventions?.has('bare-icon-keeps-its-margins') && !spec.insetOverlay && !isAbsoluteThisCombo(part, subst) && !part.overlay) {
        const m: NonNullable<NodeSpec['margins']> = {}, v: NonNullable<NodeSpec['marginVars']> = {};
        for (const side of ['top', 'right', 'bottom', 'left'] as const) {
          const px = iconBox.margins?.[side] ?? parseLitPx(lits[`margin-${side}`] ?? '');
          if (px === undefined || px === 0) continue;
          m[side] = px;
          if (iconBox.margins?.[side] !== undefined && iconBox.marginVars?.[side]) v[side] = iconBox.marginVars[side];
        }
        if (Object.keys(m).length && Object.values(m).every((px) => px > 0)) { spec.margins = m; if (Object.keys(v).length) spec.marginVars = v; }
      }
      applyVisibleWhen(spec, part, contract, subst);
      return spec;
    }
    const frame: NodeSpec = {
      type: 'frame',
      name,
      // The glyph sits in the middle of its control unless the part says
      // otherwise — a button's own layout wins when it declares one.
      layout: resolveLayout(part, subst)
        ? layoutSpec(part, false, subst)
        : { mode: 'HORIZONTAL', primary: 'CENTER', counter: 'CENTER' },
      grow: resolveLayout(part, subst)?.grow || undefined,
      children: [{ ...spec, name: `${name}-icon`, grow: undefined }],
    };
    applyStyling(frame, part, subst, ctx);
    // THE SAME LOWERING THE BARE-SVG BRANCH GETS. A box-carrying icon part can
    // declare placement too — carbon's `inline-notification__close-button`
    // carries `top`/`right` alongside a background, four paddings and four
    // border widths — and this branch dropped it with nothing refused and
    // nothing logged, exactly like the boxless one did before cf7d9027.
    //
    // Nine icon parts across five libraries reach here with a position or
    // insets declared. All nine currently declare `position: relative`, which
    // `insetOverlayOffsets` early-returns null on and `isAbsoluteThisCombo`
    // rejects, so this is BYTE-NEUTRAL today — it closes the door before the
    // first part walks through it, rather than after.
    const frameIo = insetOverlayOffsets(part, subst);
    if (frameIo) {
      frame.insetOverlay = true;
      if (frameIo.top !== 0 || frameIo.right !== 0 || frameIo.bottom !== 0 || frameIo.left !== 0) frame.insetOffsets = frameIo;
    } else {
      applyAbsoluteThisCombo(frame, part, subst);
    }
    applyVisibleWhen(frame, part, contract, subst);
    return frame;
  }
  // v9 shape (#42): a REAL parametric node — geometry from the contract,
  // fill from tokens, placement/rotation from the compiled stylesWhen.
  if (part.shape) {
    const { pathsByProp, arcByCombination, ...baseShape } = part.shape;
    let selected = baseShape;
    if (baseShape.kind === 'line') {
      if(baseShape.line.fillWidth||baseShape.line.fillHeight)throw Error(`native-${baseShape.line.fillWidth?'horizontal':'vertical'}-fill-line-unqualified:`+name);
      // Capture identities stay in the contract and receipts, not in every
      // native variant's paint spec. Repeating all observedSources on every
      // node would multiply the full source inventory by the variant count.
      const { length, transform, cap, align } = baseShape.line;
      selected = { ...baseShape, line: { length, transform, cap, align } };
    }
    if (arcByCombination) {
      const values=arcByCombination.props.map(name=>String(subst[name] ?? contract.props.find(p=>p.name===name)?.default));
      const row=arcByCombination.rows.find(row=>row.values.every((value,i)=>value===values[i]));
      if(!row)throw Error('filled-ellipse-variant-missing:'+values.join('|'));
      selected={...selected,arc:row.arc};
    }
    if (pathsByProp && baseShape.kind !== 'line') {
      const prop = contract.props.find((p) => p.name === pathsByProp.prop);
      const value = subst[pathsByProp.prop] ?? prop?.default;
      const key = typeof value === 'string' ? value
        : prop?.type === 'boolean' && typeof value === 'boolean' ? String(value) : undefined;
      const geometry = key === undefined ? undefined : pathsByProp.map[key];
      if (!geometry) throw new Error(`filled-path-variant-missing:${pathsByProp.prop}:${String(value)}`);
      selected = { ...baseShape, ...geometry };
    }
    const spec: NodeSpec = { type: 'shape', name, shape: selected, grow: resolveLayout(part, subst)?.grow || undefined };
    const shapeContext = applyStyling(spec, part, subst, ctx);
    if (selected.kind === 'path' && !spec.fill && resolveLiterals(part,subst)['background-color'] === 'currentColor') {
      if (shapeContext.textFill) spec.fill = shapeContext.textFill;
      else if (shapeContext.textFillLit) (spec.lits ??= {}).fillColor = shapeContext.textFillLit;
      else throw new Error('filled-path-current-color-unresolved:' + name);
    }
    // Wave B.1 — per-variant shape resize. `literalsByProp` may carry
    // width/height when size factors by one enum axis (Tailwind
    // ToggleSwitch thumbs at 16/20/24). applyLiterals already resolved
    // those into lits; sync onto shape so create + absolute placement both
    // see the combo's intrinsic box (shapeRuntime resizes from shape.*,
    // applyShapeAbsolute centers from shape.*).
    if (selected.kind === 'line' && (spec.lits?.width !== undefined || spec.lits?.height !== undefined)) {
      throw new Error('native-line-css-box-resize-unqualified:' + name);
    }
    if (spec.lits?.width !== undefined) spec.shape!.width = spec.lits.width;
    if (spec.lits?.height !== undefined) spec.shape!.height = spec.lits.height;
    const placement = shapePlacement(part, contract, subst);
    if (placement.absolute) spec.absolute = placement.absolute;
    // CARBON LIVE-DEFECT ROUND (D2): UNCONDITIONAL absolute decor. v1 decor
    // could only be placed through `stylesWhen` — it needed an enum
    // condition to hang the placement on, so a box drawn in EVERY combo
    // (Carbon's checkbox square) was refused outright rather than placed.
    // A shape that declares position:absolute and carries offsets falls
    // back to the same `absolutePartPlacement` every other absolute part
    // uses; per-variant offsets ride `literalsByProp` (the toggle knob).
    else if (part.declared?.['position'] === 'absolute') {
      const abs = absolutePartPlacement(part, subst);
      if (abs) spec.absolute = abs;
    }
    // Merge literalsByProp top/left over stylesWhen defaults when both exist
    // (Carbon checkbox ::after checked vs indeterminate offsets).
    const absFromLits = absolutePartPlacement(part, subst);
    if (absFromLits) {
      if (spec.absolute) {
        if (absFromLits.left != null) spec.absolute.left = absFromLits.left;
        if (absFromLits.top != null) spec.absolute.top = absFromLits.top;
        if (absFromLits.right != null) spec.absolute.right = absFromLits.right;
        if (absFromLits.bottom != null) spec.absolute.bottom = absFromLits.bottom;
      } else {
        spec.absolute = absFromLits;
      }
    }
    if (selected.kind === 'stroked-path') {
      spec.shape = { ...spec.shape!, strokePath: { ...selected.strokePath!, data: strokedPathNativeData(selected.strokePath!.data) } };
      const inheritWidth = resolveLiterals(part, subst)['border-width'] === 'inherit';
      const ref = inheritWidth ? resolveTokens(contract.anatomy.root, subst)['stroke-width'] : resolveTokens(part, subst)['border-width'];
      const value = ref ? resolveLiteral(ref.slice(1, -1)) : resolveLiterals(part, subst)['border-width'];
      if (inheritWidth) { (spec.lits ??= {}).strokeWeight = px(value); if(ref)(spec.bindings??={}).strokeWeight=ref.slice(1,-1).replaceAll('.', '/'); }
      if (resolveLiterals(part, subst)['border-color'] === 'currentColor') {
        if (shapeContext.textFill) spec.stroke = shapeContext.textFill;
        else if (shapeContext.textFillLit) (spec.lits ??= {}).strokeColor = shapeContext.textFillLit;
      }
      if (!strokedPathDimensionOk(value)) throw new Error(`stroked-path-width-unsupported:${name}`);
      if (!spec.stroke && !spec.lits?.strokeColor) throw new Error(`stroked-path-paint-unsupported:${name}`);
      const v = selected.strokePath!.viewport;
      spec.absolute = { h: 'MIN', v: 'MIN', left: v.x, top: v.y };
    }
    applyBarCollapseAbsolute(spec);
    if (placement.rotation !== undefined) spec.shape!.rotation = placement.rotation;
    if (spec.shape!.rotation === undefined) delete spec.shape!.rotation;
    if (selected.parentViewport) {
      const v = selected.parentViewport;
      spec.absolute = { h: 'MIN', v: 'MIN', left: v.x, top: v.y };
    }
    // Masks acquire sibling ownership and captured geometry in partToSpec.
    // Their native lowering must wait until that ownership is attached.
    if (selected.kind === 'path' && !part.mask) lowerNativeFilledPath(spec);
    applyVisibleWhen(spec, part, contract, subst);
    return spec;
  }
  {
    const control = formControlSpec(name, part, contract, ctx, subst);
    if (control) {
      applyVisibleWhen(control, part, contract, subst);
      return control;
    }
  }
  if (part.component) {
    const dep = byId.get(part.component.id)!; // resolvability guaranteed by refuseUnresolvableRefs
    const initialProps = part.component.initialProps
      ? mapDepInitialProps(dep, part.component.initialProps, subst, contract) : undefined;

    const depLedger: CodeOnlyFactSeed[] = [];
    const resolvedArguments=resolveBooleanArguments(dep,part.component,subst,contract);
    const spec: NodeSpec = {
      type: 'instance',
      grow: resolveLayout(part, subst)?.grow || undefined,
      name,
      fillW: part.component.rootFill?.includes('width') || undefined,
      fillH: part.component.rootFill?.includes('height') || undefined,
      dep: dep.name,
      depContractId: dep.id,
      ...(dep.bindings.figma.anchors.componentSetKey ? { depAnchorKey: dep.bindings.figma.anchors.componentSetKey } : {}),
      instanceInsideStroke: resolvedInstanceInsideStroke(part.component,subst),
      instanceVisibility: mapInstanceVisibility(dep,resolvedArguments,subst,contract,new Set(Object.keys(part.component.textPropsByCombination??{}))),
      instanceTextAppearances:mapNativeTextAppearances(dep,resolvedArguments,subst),
      instanceTextSizes:mapNativeTextSizes(dep,resolvedArguments,subst),
      instanceIntrinsicPlacements:mapNativeIntrinsicPlacements(dep,resolvedArguments,subst),
      ...nativeAuthoredInstanceFields(dep,byId),
      instanceImages: mapNativeImageArguments(dep,resolvedArguments,subst),
      instanceTextColors: mapInstanceTextColors(dep,resolvedArguments,subst),
      instanceShapeFills: mapInstanceShapeFills(dep,resolvedArguments,subst),
      depProps: { ...initialProps, ...mapDepProps(dep, resolvedArguments, subst, part.component.text, depLedger, contract, part.component.statePreview, true, new Set(Object.keys(part.component.textPropsByCombination??{}))) },
      ...(part.component.initialProps ? { depInitialProps: { ...part.component.initialProps } } : {}),
    };
    const placement = resolveComponentPlacement(part, subst);
    if (placement) spec.absolute = {h: 'MIN', v: 'MIN', ...placement};
    if (part.parts !== undefined) {
      const callers=callerContentGroups(part).map(group=>callerSlotSpec({...part,component:{...part.component!,contentSlots:undefined,contentSlot:group.slot},parts:group.parts},dep,spec.depProps!,contract,byId,ctx,subst));
      const caller=callers[0];
      spec.children=callers.flatMap(c=>c.slot?[c.slot]:[]);
      spec.layout = structuredClone(caller.root.layout);
      if (caller.root.fixedWidth) spec.fixedWidth = structuredClone(caller.root.fixedWidth);
      if (caller.root.lits?.width !== undefined) spec.lits = { width: caller.root.lits.width };
      if(spec.fixedWidth||spec.lits?.width!==undefined)borrowedCallerWidths.set(spec,{fixed:spec.fixedWidth,literal:spec.lits?.width,rootNeutral:nativeWidthFacts.get(caller.root)?.neutralBox===true});
      if (caller.root.rootFillWidth) spec.callerRootFillWidth = true;
    }
    for (const line of depLedger) (spec.channelMiss ??= []).push(line);
    applyInstanceRootInputs(spec, name, part, dep, contract, subst);
    // Round 2 iteration 9 — per-instance overrides (component.overrides):
    // natively a resize / image-fill / paint override on THIS instance, but
    // the canvas lowering is not carried this round — declared-not-drawn,
    // ledgered through the existing channelMiss footnote (never a silent
    // drop; the instance renders the child's own defaults).
    for (const [channel, ref] of Object.entries(part.component.overrides ?? {})) {
      const textProp=textStateProp(channel);
      if(textProp){
        if(!textStateTarget(dep,channel))throw Error('instance-state-text-target-unqualified:'+channel);
        const tokenPath=ref.slice(1,-1).replace(/\{([^}]+)\}/g,(_,key:string)=>subst[key]??`{${key}}`);
        const value=String(resolveLiteral(tokenPath));
        const prop=dep.props.find(p=>p.name===textProp)!;
        if(typeof prop.type!=='object'||!('enum' in prop.type)||!prop.type.enum.includes(value))throw Error('instance-state-text-value-unqualified:'+channel);
        (spec.instanceTextColors??={})[dep.id+':'+textProp]=value;
        continue;
      }
      if (channel === 'color' && dep.anatomy.root?.overridable?.includes('color')) {
        const paths = Object.values(dep.anatomy.root.parts ?? {});
        const strokeGroup=paths.length>1&&paths.length<=64&&paths.every(p=>p.shape?.kind==='stroked-path'&&p.literals?.['border-color']==='currentColor');
        const ink=strokeGroup?paths[0]:paths.length === 1 && (paths[0].shape?.kind === 'path' && paths[0].literals?.['background-color'] === 'currentColor' ||
             paths[0].shape?.kind === 'stroked-path' && paths[0].shape.strokePath && paths[0].literals?.['border-color'] === 'currentColor') ? paths[0] : inheritedNestedDrawingInk(dep.anatomy.root);
        if (ink) {
          const tokenPath = ref.slice(1,-1).replace(/\{([^}]+)\}/g,(_,key:string)=>subst[key] ?? `{${key}}`);
          if (!parseLitColor(String(resolveLiteral(tokenPath)))) throw new Error('filled-path-instance-ink-unsupported:' + name);
          spec.instanceInk = {varName:tokenPath.replaceAll('.', '/'),writeProtocol:'attached-v1', ...(ink.shape?.kind === 'stroked-path' ? {paintKind:'stroke' as const} : {})};
          if(strokeGroup)spec.instanceStrokeGroup=paths.length;
          continue;
        }
      }
      if (channel === 'size' && dep.anatomy.root?.overridable?.includes('size') &&
          Object.values(dep.anatomy.root.parts ?? {}).length > 0 &&
          Object.values(dep.anatomy.root.parts ?? {}).every(child => child.shape?.kind === 'path' && child.shape.parentViewport || child.shape?.kind === 'stroked-path' && child.shape.strokePath)) {
        const tokenPath = ref.slice(1, -1).replace(/\{([^}]+)\}/g, (_, key: string) => subst[key] ?? `{${key}}`);
        const value = resolveLiteral(tokenPath);
        if (!strokedPathDimensionOk(value)) throw new Error(`filled-path-instance-size-unsupported:${name}`);
        spec.instanceSize = {px:px(value), varName:tokenPath.replaceAll('.', '/')};
        continue;
      }
      if (channel === 'stroke-width' && dep.anatomy.root?.overridable?.includes('stroke-width')) {
        const paths = Object.values(dep.anatomy.root.parts ?? {});
        if (paths.length > 0 && paths.length<=64 && paths.every(p=>p.shape?.kind==='stroked-path'&&p.literals?.['border-width']==='inherit')) {
          const tokenPath = ref.slice(1,-1).replace(/\{([^}]+)\}/g,(_,key:string)=>subst[key] ?? `{${key}}`);
          const value = resolveLiteral(tokenPath);
          if (!strokedPathDimensionOk(value)) throw Error('stroked-path-instance-weight-unsupported:' + name);
          spec.instanceStrokeWeight = {px:px(value),varName:tokenPath.replaceAll('.', '/')};
          if(paths.length>1)spec.instanceStrokeGroup=paths.length;
          continue;
        }
      }
      miss(
        spec,
        `per-instance override "${channel}"`,
        "canvas emission not carried this round — the instance draws the child's own defaults",
        String(ref),
      );
    }
    // Boolean-toggled component-ref parts (CBDS icon toggles): the instance's
    // visibility binds to the BOOLEAN property like every other part kind.
    applyVisibleWhen(spec, part, contract, subst);
    const affineRow=part.instanceAffineLayout?.rows.find(row=>part.instanceAffineLayout!.props.every((prop,i)=>row.values[i]===String(subst[prop])));
    if(part.instanceAffineLayout&&!affineRow){
      const w=part.visibleWhen,hidden=w?.equals!==undefined&&!(Array.isArray(w.equals)?w.equals:[w.equals]).map(String).includes(String(subst[w.prop]));
      if(!hidden)throw Error('instance-affine-layout-combination-unavailable:'+name);
    }
    const affine=affineRow?.geometry ?? part.instanceAffine ?? (part.instanceAffineByProp ? part.instanceAffineByProp.map[String(subst[part.instanceAffineByProp.prop])] : undefined);
    if (affine) {
      const result=allocateInstanceAffine(affine);if('issue'in result)throw Error(result.issue);
      const a=result.allocation;
      spec.instanceAffineAllocation=a;
      if(affineRow){spec.instanceAffineFill=affineRow.fill;delete spec.grow;delete spec.fillW;delete spec.fillH;}
      spec.absolute={h:'MIN',v:'MIN',left:0,top:0};
      const host:NodeSpec={type:'frame',name,affineViewport:true,lits:{width:a.allocation.width,height:a.allocation.height},children:[spec],...(affineRow?{fillW:affineRow.fill.width||undefined,fillH:affineRow.fill.height||undefined}: {})};
      applyVisibleWhen(host, part, contract, subst);
      return host;
    }
    return spec;
  }
  if (part.slot) {
    const spec: NodeSpec = {
      type: 'slot',
      name,
      layout: layoutSpec(part, false, subst),
      // r10: a slot part's `layout.grow` lowers to layoutSizingHorizontal FILL
      // exactly like every other part class (the fillW runtime reads
      // `grow` on any in-flow child) — it was the one spec built without it,
      // so a proposed slot grow regenerated as a HUG slot (canvas conformance
      // slot-primary-axis-fill).
      grow: resolveLayout(part, subst)?.grow || undefined,
      slotProperty: slotFigmaProperty(part.slot),
      slotOptional: part.optional || undefined,
      slotCollapseWhenEmpty: part.slot.collapseWhenEmpty || undefined,
      slotAccepts: (part.slot.accepts ?? []).map((id) => {
        const dep = byId.get(id)!;
        return {
          dep: dep.name,
          contractId: dep.id,
          ...(dep.bindings.figma.anchors.componentSetKey ? { anchorKey: dep.bindings.figma.anchors.componentSetKey } : {}),
        };
      }),
    };
    const description = slotPropertyDescription(part.slot);
    if (description) spec.slotDescription = description;
    if ((part.slot.renderDefault || part.slot.renderDefaultAnatomy) && part.parts) {
      spec.children = variantParts(part.parts, subst).flatMap(([childName, child]) => partToSpecs(childName, child, contract, byId, ctx, subst));
    } else if ((part.slot.defaultContent?.length ?? 0) > 0) {
      spec.slotDefault = part.slot.defaultContent!.map((item) => {
        const dep = byId.get(item.id)!;
        const authored=nativeAuthoredInstanceFields(dep,byId);
        // The same finite mapper validates present appearance arguments and
        // preserves absent lookup rows as omission before consumption is granted.
        const appearances=authored.instanceAuthoredTextAppearance?mapNativeTextAppearances(dep,item.props??{},subst):undefined;
        const textSizes=mapNativeTextSizes(dep,item.props??{},subst);
        const intrinsicPlacements=mapNativeIntrinsicPlacements(dep,item.props??{},subst);
        const consumedTextSizes=new Set(Object.keys(item.props??{}).filter(name=>scalarTextSizeInput(dep,name)!==undefined));
        const consumedAppearances=new Set(authored.instanceAuthoredTextAppearance?walkAnatomy(dep).flatMap(({part})=>
          part.textAppearanceOverride&&Object.hasOwn(item.props??{},part.textAppearanceOverride.prop)?[part.textAppearanceOverride.prop]:[]):[]);
        return {
          dep: dep.name,
          contractId: dep.id,
          ...(dep.bindings.figma.anchors.componentSetKey ? { anchorKey: dep.bindings.figma.anchors.componentSetKey } : {}),
          props: mapDepProps(dep, item.props ?? {}, subst, item.text,undefined,contract,undefined,{textAppearances:consumedAppearances,textSizes:consumedTextSizes}),
          ...(authored.instanceAuthoredTextAppearance?{depContractId:dep.id,...authored,instanceTextAppearances:appearances}:{}),
          ...(textSizes?{instanceTextSizes:textSizes}:{}),
          ...(intrinsicPlacements?{instanceIntrinsicPlacements:intrinsicPlacements}:{}),
        };
      });
    }
    applyStyling(spec, part, subst, ctx);
    applyVisibleWhen(spec, part, contract, subst);
    assertSlotCollapseVisibility(spec);
    return spec;
  }
  // MUI round (Chip live finding): a text-holder part can carry BOX channels
  // — MUI's Chip label span owns the pill's side padding (literals
  // padding-left/right 12px). A Figma TEXT node has no padding, so box-
  // carrying text parts lower to FRAME(padding) → TEXT child; box-less text
  // parts keep the plain TEXT lowering byte-identically.
  // PADDING only — the one box fact a TEXT node cannot express. Fills and
  // radii on text parts keep their proven styled-TEXT lowering (the repo
  // Switch thumb compiles as a styled TEXT spec — pinned by eval).
  const textPartHasBox = (): boolean => {
    const chans = [...Object.keys(resolveTokens(part, subst)), ...Object.keys(resolveLiterals(part, subst))];
    return chans.some((c) => c.startsWith('padding'));
  };
  // Convention text-baseline-as-drawn (Part.textBaseline): Figma sets a line's baseline (L − (a + d)·s)/2 + a·s below
  // its top, unrounded (a, d: the font's ascent and descent per em); a glyph line of 2·b − (a − d)·s puts it b below the
  // top, where the browser drew it. The box keeps the carried line height, so nothing around it moves. A sized text is
  // wrapped at run time in a box of its size, its own box inside it; it is drawn so only with sized-text-baseline-as-drawn.
  const drawnBaseline = (spec: NodeSpec): void => {
    const row = input.conventions?.has('text-baseline-as-drawn') && part.textBaseline ? resolveTextBaseline(part.textBaseline, subst) : undefined;
    const height = typeof spec.lineHeight === 'number' ? spec.lineHeight : spec.lineHeight?.unit === 'PIXELS' ? spec.lineHeight.value : undefined;
    const sized = Boolean(spec.fixedWidth || spec.fixedHeight) && !input.conventions?.has('sized-text-baseline-as-drawn');
    if (!row || height === undefined || !spec.fontSize || sized || spec.textStyle) return;
    // Convention wrapped-text-baseline-as-drawn: a changed line height would move every later line, so the text keeps it and
    // is moved whole from Figma's first baseline (half the leading above the ascent, rounded half up) to the drawn one.
    if (row.wrapped) {
      const shift = +(row.px - Math.floor(height / 2 + (row.ascent - row.descent) * spec.fontSize / 2 + 0.5)).toFixed(4);
      if (input.conventions?.has('wrapped-text-baseline-as-drawn') && Math.abs(shift) >= 0.05) spec.baselineShift = shift;
      return;
    }
    const line = +(2 * row.px - (row.ascent - row.descent) * spec.fontSize).toFixed(4);
    if (line > 0 && line !== height) spec.baselineBox = { line, height };
    // @lower emit.text-box-snapped-as-painted
    if (spec.baselineBox && input.conventions?.has('text-box-snapped-as-painted')) spec.textBoxSnap = true;
    // @lower emit.text-box-snapped-in-placed-box
    if (spec.textBoxSnap && input.conventions?.has('text-box-snapped-in-placed-box')) spec.textBoxPlace = true;
  };
  // Convention shrunk-text-wraps-at-drawn-width (Part.textWrap): in a variant where a flex row shrank the text until it
  // wrapped, the TEXT is given the width its lines broke at once laid out (Figma auto layout has no flex-shrink).
  const drawnWrap = (spec: NodeSpec): void => {
    const row = input.conventions?.has('shrunk-text-wraps-at-drawn-width') && part.textWrap ? resolveTextWrap(part.textWrap, subst) : undefined;
    if (row) spec.wrapWidth = { px: row.width, lines: row.lines };
  };
  const wrapTextInBox = (textSpec: NodeSpec): NodeSpec => {
    // ORGANISM round: the wrapper frame is the PART's box — when the part
    // carries a layout, that layout is the box's layout. The hardcoded
    // MIN/MIN default drew every text TABLE CELL's glyphs at the top-left of
    // a 57.8px-tall cell instead of vertically centered (and ignored
    // align="right" columns). Parts with no layout keep the MIN/MIN default
    // byte-identically.
    const frame: NodeSpec = {
      type: 'frame',
      name,
      layout: resolveLayout(part, subst) ? layoutSpec(part, false, subst) : { mode: 'HORIZONTAL', primary: 'MIN', counter: 'MIN' },
      grow: resolveLayout(part, subst)?.grow || undefined,
      children: [textSpec],
    };
    const textCtx = applyStyling(frame, part, subst, ctx);
    // Convention text-align-packs-text-box: in CSS a block's text-align places its line inside the box; a box with no
    // layout of its own hugs its text, so the box packs it the same way (center → CENTER, right/end → MAX).
    const packed = ({ CENTER: 'CENTER', RIGHT: 'MAX' } as const)[textCtx.textAlignH as 'CENTER' | 'RIGHT'];
    if (packed && !resolveLayout(part, subst) && input.conventions?.has('text-align-packs-text-box')) frame.layout = { ...frame.layout!, primary: packed };
    // Convention text-box-stacks-block-children: the part's own text is an inline run ahead of its child parts, so a
    // block-flow text part with no layout stacks them as CSS blockification does (a list item's line above its nested list).
    if (!resolveLayout(part, subst) && Object.keys(part.parts ?? {}).length > 0 && input.conventions?.has('text-box-stacks-block-children')) {
      const flow = layoutSpec({ ...part, parts: { [`${name}-text`]: { declared: { display: 'inline' } } as Part, ...part.parts } }, false, subst);
      if (flow.mode === 'VERTICAL') frame.layout = flow;
    }
    // Convention closed-select-draws-selected-label: a closed select (its label as text, its options dropped) draws that one
    // line centered on its box's vertical axis, as Chromium lays out a menulist, whatever layout the select box carries.
    if (part.element === 'select' && typeof part.text === 'string' && input.conventions?.has('closed-select-draws-selected-label') &&
      !Object.values(part.parts ?? {}).some((c) => c.element === 'option' || c.element === 'optgroup'))
      frame.layout = { ...frame.layout!, ...((frame.layout!.mode ?? 'HORIZONTAL') === 'VERTICAL' ? { primary: 'CENTER' as const } : { counter: 'CENTER' as const }) };
    textSpec.name = `${name}-text`;
    textSpec.fontSize = textCtx.fontSize ?? 14;
    textSpec.fontStyle = figmaFaceStyle(textCtx);
    applyTextIdentity(textSpec, textCtx);
    textSpec.textFill = textCtx.textFill;
    if (textCtx.lineHeight !== undefined) textSpec.lineHeight = textCtx.lineHeight;
    Object.assign(textSpec, textExtras(textCtx));
    attachNativeAuthoredTextAppearance(textSpec,part,contract,subst);
    if(part.textAppearanceByCombination&&frame.textAppearanceTarget){textSpec.textAppearanceTarget=frame.textAppearanceTarget;delete frame.textAppearanceTarget;}
    const textSizeTarget=nativeTextSizeTarget(contract,part);if(textSizeTarget!==undefined)textSpec.textSizeTarget=textSizeTarget;
    // dump v1.36: the wrapper is the part's box; the TEXT NODE inside it is
    // the box that sizes itself to its text, so the fact rides the text spec.
    if (part.textAutoResize === 'WIDTH_AND_HEIGHT') textSpec.textAutoResize = 'WIDTH_AND_HEIGHT';
    drawnBaseline(textSpec);
    drawnWrap(textSpec);
    // MOLECULE round (Tooltip finding): a text part can CONTAIN parts — the
    // Tooltip bubble's label carries the absolute-positioned arrow span. The
    // old text lowering silently DROPPED child parts; here they compile
    // after the text child (childless text parts push nothing — byte-
    // identical for every prior contract).
    frame.children!.push(
      ...variantParts(part.parts ?? {}, subst).flatMap(([childName, child]) =>
        partToSpecs(childName, child, contract, byId, textCtx, subst),
      ),
    );
    applyAbsoluteThisCombo(frame, part, subst);
    applyVisibleWhen(frame, part, contract, subst);
    return frame;
  };
  if (part.text !== undefined) {
    // textByProp (first-variant-freeze fix): per-enum-value characters
    // resolve at COMPILE time against this combo's subst; unmapped values
    // keep the base text.
    const partText = part.textByCombination ? resolveTextByCombination(part.textByCombination,subst) : part.textByProp
      ? (part.textByProp.map[subst[part.textByProp.prop] ?? ''] ?? part.text)
      : part.text;
    // A TEXT node has no children — a child-BEARING text part must take the
    // frame lowering even without box channels (same Tooltip finding).
    if (textPartHasBox() || Object.keys(part.parts ?? {}).length > 0) {
      const textSpec: NodeSpec = { type: 'text', name, characters: partText };
      return wrapTextInBox(textSpec);
    }
    const spec: NodeSpec = { type: 'text', name };
    // ROUND 6 (Accordion live finding): `layout.grow` was carried on frame
    // parts and DROPPED on bare-text parts. MUI's AccordionSummary content
    // span is exactly that — flex-grow:1 inside a ButtonBase whose computed
    // justify-content is `center`, so the dropped grow left a hugging text
    // node CENTERED in the summary row. MUI left-aligns it because the span
    // fills the row. Carrying grow makes the text a fill candidate (and, as
    // a CSS consequence, skips the residual-margin box — a grown child has
    // no residual margin to reserve).
    if (part.layout?.grow) spec.grow = true;
    const textCtx = applyStyling(spec, part, subst, ctx);
    spec.characters = partText;
    spec.fontSize = textCtx.fontSize ?? 14;
    spec.fontStyle = figmaFaceStyle(textCtx);
    applyTextIdentity(spec, textCtx);
    spec.textFill = textCtx.textFill;
    if (textCtx.lineHeight !== undefined) spec.lineHeight = textCtx.lineHeight;
    Object.assign(spec, textExtras(textCtx));
    attachNativeAuthoredTextAppearance(spec,part,contract,subst);
    if (part.textAutoResize === 'WIDTH_AND_HEIGHT') spec.textAutoResize = 'WIDTH_AND_HEIGHT'; // dump v1.36 — the part's own box, never inherited
    // Convention sized-text-box-packs-by-text-align: a sized bare text is wrapped in a box at run time; with no layout
    // or paint of its own the box packs the line as text-align does (start → MIN), not centered as a drawn chip's glyph.
    if ((spec.fixedWidth || spec.fixedHeight) && !spec.fill && !spec.stroke && !resolveLayout(part, subst) && input.conventions?.has('sized-text-box-packs-by-text-align'))
      spec.textBoxPack = ({ CENTER: 'CENTER', RIGHT: 'MAX' } as const)[textCtx.textAlignH as 'CENTER' | 'RIGHT'] ?? 'MIN';
    // Convention flex-text-box-packs-by-justify: a sized bare text that is itself a one-line flex row is that row's only
    // item, as wide as its text, so the box packs it where justify-content puts it; a fixed cross axis only when centered.
    const row = resolveLayout(part, subst);
    if ((spec.fixedWidth || spec.fixedHeight) && !spec.fill && !spec.stroke && row && /flex$/.test(row.display ?? '') && (row.direction ?? 'row') === 'row'
      && !row.wrap && (!spec.fixedHeight || row.align === 'center') && input.conventions?.has('flex-text-box-packs-by-justify'))
      spec.textBoxPack = ({ center: 'CENTER', end: 'MAX' } as const)[row.justify as 'center' | 'end'] ?? 'MIN';
    drawnBaseline(spec);
    drawnWrap(spec);
    // Convention wrapped-text-truncates-at-its-box: a truncating text (text-overflow: ellipsis) the writer holds in a styled
    // box at run time (it carries a fill, a size or bindings) takes that box's width once laid out, where its ellipsis draws.
    // @lower emit.wrapped-text-truncates-at-its-box
    if (spec.textTruncation && (spec.fill || spec.fixedWidth || spec.fixedHeight || spec.bindings) && input.conventions?.has('wrapped-text-truncates-at-its-box')) spec.truncFill = true;
    // Convention truncation-set-after-auto-resize: Figma clears a text's truncation whenever its auto-resize is set to NONE,
    // as the baseline box and the fill pass do after it was set; it is set again once the text is laid out, last.
    if (spec.textTruncation && input.conventions?.has('truncation-set-after-auto-resize')) spec.truncLast = true;
    applyAbsoluteThisCombo(spec, part, subst);
    applyVisibleWhen(spec, part, contract, subst);
    return spec;
  }
  if (part.meter) {
    const num = (propName: string, fallback: number) => {
      const pr = contract.props.find((p) => p.name === propName);
      return typeof pr?.default === 'number' ? pr.default : fallback;
    };
    const fraction = Math.min(1, Math.max(0, num(part.meter.valueProp, 0) / (num(part.meter.maxProp, 100) || 100)));
    const spec: NodeSpec = { type: 'frame', name, layout: { mode: 'HORIZONTAL', primary: 'MIN', counter: 'MIN' }, pct: fraction, children: [] };
    applyStyling(spec, part, subst, ctx);
    applyVisibleWhen(spec, part, contract, subst);
    return spec;
  }
  // Round 5: a content part with fallback anatomy (per-value glyph children)
  // and NO prop default draws the CONTRACT'S OWN unset state — the children —
  // instead of fabricating a component-name placeholder (the Avatar initials
  // pattern: unset initials render the promoted person-silhouette glyphs; the
  // name placeholder forced a 6-char overflow no real mount shows). The TEXT
  // property still reaches the Figma surface via textProps (unbound). A
  // content part WITHOUT children keeps the design-time name placeholder.
  const contentFallsThrough =
    part.content !== undefined &&
    part.parts !== undefined &&
    Object.keys(part.parts).length > 0 &&
    typeof contract.props.find(
      (p) => p.type === 'text' && p.bindings.code.prop === part.content!.prop,
    )?.default !== 'string';
  if (part.content && !contentFallsThrough) {
    const prop = contract.props.find(
      (p) => p.type === 'text' && p.bindings.code.prop === part.content!.prop,
    )!;
    const characters = typeof prop.default === 'string' ? prop.default : contract.name;
    if (textPartHasBox()) {
      const textSpec: NodeSpec = { type: 'text', name, characters, contentProp: prop.bindings.figma.property };
      return wrapTextInBox(textSpec);
    }
    const spec: NodeSpec = { type: 'text', name };
    if (part.layout?.grow) spec.grow = true; // round 6 — see the text branch above
    const textCtx = applyStyling(spec, part, subst, ctx);
    spec.characters = characters;
    spec.fontSize = textCtx.fontSize ?? 16;
    spec.fontStyle = figmaFaceStyle(textCtx);
    applyTextIdentity(spec, textCtx);
    spec.textFill = textCtx.textFill;
    if (textCtx.lineHeight !== undefined) spec.lineHeight = textCtx.lineHeight;
    Object.assign(spec, textExtras(textCtx));
    attachNativeAuthoredTextAppearance(spec,part,contract,subst);
    if (part.textAutoResize === 'WIDTH_AND_HEIGHT') spec.textAutoResize = 'WIDTH_AND_HEIGHT'; // dump v1.36 — the part's own box, never inherited
    spec.contentProp = prop.bindings.figma.property;
    applyVisibleWhen(spec, part, contract, subst);
    return spec;
  }
  const spec: NodeSpec = {
    type: 'frame',
    name,
    layout: layoutSpec(part, false, subst),
    grow: resolveLayout(part, subst)?.grow || undefined,
  };
  if (Object.values(part.parts ?? {}).some(child => child.shape?.kind === 'stroked-path')) spec.strokeViewport = true;
  // B-3 finding 5: inset overlay parts lower to ABSOLUTE + STRETCH behind
  // the in-flow siblings instead of flowing as one (Round 5: non-zero
  // offsets carried too).
  {
    const io = insetOverlayOffsets(part, subst);
    const authoredLayout = resolveLayout(part, subst);
    const tokens = resolveTokens(part, subst), literals = resolveLiterals(part, subst);
    const absoluteFlow = io && isAbsoluteThisCombo(part, subst) &&
      authoredLayout && ['flex', 'inline-flex'].includes(authoredLayout.display ?? 'flex') &&
      (authoredLayout.display !== undefined || authoredLayout.direction !== undefined) &&
      Object.keys(part.parts ?? {}).length > 0 &&
      ['width', 'height'].every(channel => tokens[channel] === undefined && literals[channel] === undefined);
    // An authored flex container keeps its alignment and definite allocation.
    // The legacy overlay route centers glyphs and does not establish child FILL.
    if (absoluteFlow) {
      spec.absolute = absolutePartPlacement(part, subst)!;
    } else if (io) {
      spec.insetOverlay = true;
      if (io.top !== 0 || io.right !== 0 || io.bottom !== 0 || io.left !== 0) spec.insetOffsets = io;
    } else if (isAbsoluteThisCombo(part, subst)) {
      // absolute-position round: overlay anatomy with carried offsets
      // (declared or stylesWhen-matched for this combo).
      const a = absolutePartPlacement(part, subst);
      if (a) spec.absolute = a;
    }
  }
  const childCtx = applyStyling(spec, part, subst, ctx);
  // Round 5: `img` parts — raster content is runtime data; the frame draws
  // the standard image-placeholder wash (#D9D9D9), named in the fidelity
  // notes via the flag. A contract-carried fill always wins.
  if (part.element === 'img') {
    spec.imgPlaceholder = true;
    if (!spec.fill && spec.lits?.fillColor === undefined && spec.lits?.fillClear === undefined) {
      (spec.lits ??= {}).fillColor = { r: 217 / 255, g: 217 / 255, b: 217 / 255 };
    }
  }
  // Round 5: parent aspect lowering (Avatar/Thumbnail square roots).
  applyChildAspect(spec, part);
  spec.children = orderedVariantParts(part, subst).flatMap(([childName, child]) =>
    partToSpecs(childName, child, contract, byId, childCtx, subst),
  );
  applyFilledPathParent(spec);
  applyStrokedPathParent(spec, part, subst);
  // @lower emit.axis-reverse-as-child-order
  if (isReversed(part, subst)) spec.children.reverse();
  centerStrokeGlyphsInHosts(spec.children);
  // A2 grid: cells stamp AFTER the child list is final (reversal is a flex
  // fact and cannot occur here — direction is schema-invalid with grid).
  stampGridCells(spec, part, subst);
  // Round 5f (CLASS 3): an inset-0 overlay that CONTAINS content — the
  // Checkbox check glyph, the RadioButton dot — must CENTER it in the control
  // box. The captured display:block carried no centering, so the glyph pinned
  // top-left (owner: the check glyph is not centered vertically/horizontally).
  // An empty backdrop overlay (TextField backdrop) has no children and is
  // unaffected — byte-neutral for those.
  if (spec.insetOverlay && spec.layout && spec.children.length > 0) {
    spec.layout = { ...spec.layout, primary: 'CENTER', counter: 'CENTER' };
  }
  applyVisibleWhen(spec, part, contract, subst);
  if (part.instanceAffine && !part.component) {
    const result=allocateInstanceAffine(part.instanceAffine);
    if('issue' in result)throw Error(result.issue);
    const a=result.allocation;
    spec.instanceAffineAllocation=a;
    if(part.instanceAffineFill){spec.instanceAffineFill=part.instanceAffineFill;delete spec.grow;delete spec.fillW;delete spec.fillH;}
    spec.absolute={h:'MIN',v:'MIN',left:0,top:0};
    const host:NodeSpec={type:'frame',name,affineViewport:true,lits:{width:a.allocation.width,height:a.allocation.height},children:[spec],
      ...(part.instanceAffineFill?{fillW:part.instanceAffineFill.width||undefined,fillH:part.instanceAffineFill.height||undefined}:{})};
    if(part.instanceAffineFill?.width)delete host.lits!.width;
    if(part.instanceAffineFill?.height)delete host.lits!.height;
    applyVisibleWhen(host,part,contract,subst);
    return host;
  }
  return spec;
}

// ---------------------------------------------------------------------------
// Component script emission
// ---------------------------------------------------------------------------



/** Slot part names anywhere BELOW this part (slot-in-slot detection). */
function nestedSlotNames(part: Part): string[] {
  const out: string[] = [];
  const walk = (p: Part): void => {
    for (const [childName, child] of Object.entries(p.parts ?? {})) {
      if (child.slot) out.push(childName);
      walk(child);
    }
  };
  walk(part);
  return out;
}

/** Keep the source box on the component; its sole native slot owns only
 * child flow. Padding/paint/borders stay on the source box and are not doubled.
 * Runtime sizing is selected after append from the actual parent axes. */
function rootContentSlot(root: Part, rootSpec: NodeSpec, contract: Contract, byId: Map<string, Contract>, ctx: TextCtx, subst: Record<string, string>): NodeSpec {
  const textTemplate = root.slot?.bindings?.figma?.textTemplate;
  if (textTemplate && (!root.layout || !['flex', 'inline-flex'].includes(root.layout.display ?? '') ||
      root.slot!.name !== 'children' || root.slot!.defaultContent?.length || root.slot!.accepts?.length ||
      root.slot!.acceptsMode === 'restrict' || root.slot!.min !== undefined || root.slot!.max !== undefined || root.slot!.required))
    throw Error('FIGMA_SLOT_TEXT_TEMPLATE_SHAPE_UNSUPPORTED: requires an unconstrained empty flex root children slot');
  if (!rootSpec.layout || rootSpec.layout.wrap || isReversed(root, subst))
    throw new Error('FIGMA_ROOT_SLOT_LAYOUT_UNSUPPORTED: root content requires supported forward flow');
  if (root.declared?.display === 'block' && !root.layout &&
      (rootSpec.bindings?.itemSpacing || rootSpec.lits?.itemSpacing))
    throw new Error('FIGMA_ROOT_SLOT_LAYOUT_UNSUPPORTED: block flow has no flex gap');
  const spec = partToSpecs('root-content', { slot: root.slot } as Part, contract, byId, ctx, subst)[0];
  if (!spec || spec.type !== 'slot') throw new Error('FIGMA_ROOT_SLOT_INVALID: no native slot projection');
  spec.rootSlotContent = true;
  // @lower emit.root-content-parent-width
  if (resolveLiterals(root, subst).width === '100%') {
    if (rootSpec.fixedWidth) throw Error('FIGMA_ROOT_SLOT_FILL_WIDTH_BOUND_SIZE_CONFLICT');
    rootSpec.rootFillWidth = true;
  }
  if (rootSpec.layout.mode === 'GRID') {
    const grid = rootSpec.layout.grid!;
    if (grid.flowRows) grid.rows = materializeFlowRows(grid.flowRows, grid.columns.length, 0);
    if (!grid.rows.length || !grid.columns.length || grid.flow !== 'ROW_AUTO_FLOW' || spec.slotDefault?.length)
      throw new Error('FIGMA_ROOT_SLOT_LAYOUT_UNSUPPORTED: grid content requires declared tracks, row flow and no default content');
    if ((!grid.hugWidth && !rootSpec.rootFillWidth && !rootSpec.fixedWidth && rootSpec.lits?.width === undefined) ||
        (!grid.hugHeight && !rootSpec.fixedHeight && rootSpec.lits?.height === undefined))
      throw new Error('FIGMA_ROOT_SLOT_LAYOUT_UNSUPPORTED: grid content axes need declared fixed or intrinsic sizing');
    // GRID is illegal directly on SLOT. A neutral slot holds the grid frame;
    // the source root alone retains its paint, padding and declared dimensions.
    const carrier: NodeSpec = { type: 'frame', name: 'Content layout', rootSlotContent: true,
      rootSlotGridContent: true, layout: structuredClone(rootSpec.layout), children: [] };
    spec.layout = { mode: 'VERTICAL', primary: 'MIN', counter: 'MIN' };
    rootSpec.layout = { ...spec.layout };
    spec.children = [carrier];
    // Move the two gap bindings with their drawn grid facts. Neutral wrappers
    // must not retain bindings that would become active after a token edit.
    for (const field of ['gridRowGap', 'gridColumnGap']) {
      if (rootSpec.bindings?.[field] !== undefined) {
        (carrier.bindings ??= {})[field] = rootSpec.bindings[field];
        delete rootSpec.bindings[field];
      }
    }
    return spec;
  }
  spec.layout = { ...rootSpec.layout };
  // Figma ignores the minimum gap under SPACE_BETWEEN. Refuse that semantic
  // mismatch rather than silently overlap changing caller content.
  if (spec.layout.primary === 'SPACE_BETWEEN')
    throw new Error('FIGMA_ROOT_SLOT_DISTRIBUTION_UNSUPPORTED: native space-between does not preserve the CSS minimum gap');
  if (rootSpec.bindings?.itemSpacing !== undefined) spec.bindings = { itemSpacing: rootSpec.bindings.itemSpacing };
  if (rootSpec.lits?.itemSpacing !== undefined) spec.lits = { itemSpacing: rootSpec.lits.itemSpacing };
  if (textTemplate) {
    const line = typeof ctx.lineHeight === 'number' ? ctx.lineHeight
      : ctx.lineHeight?.unit === 'PIXELS' ? ctx.lineHeight.value : undefined;
    if (!ctx.fontFamily || !ctx.fontStyle || !Number.isFinite(ctx.fontSize) || ctx.fontSize! <= 0 ||
        !Number.isFinite(line) || line! <= 0 || !ctx.textFill || !ctx.fontSizeVar || !ctx.fontWeightVar || !ctx.lineHeightVar ||
        ctx.textTruncation || (ctx.textDecoration && ctx.textDecoration !== 'NONE'))
      throw Error('FIGMA_SLOT_TEXT_TEMPLATE_TYPOGRAPHY_UNQUALIFIED: explicit font and bound size, weight, pixel line height and ink required');
    const template: NodeSpec = { type: 'text', name: 'Content text template', characters: '',
      slotTextTemplate: true, fontSize: ctx.fontSize, fontStyle: figmaFaceStyle(ctx),
      lineHeight: { unit: 'PIXELS', value: line! }, textAutoResize: 'WIDTH_AND_HEIGHT', textFill: ctx.textFill, ...textExtras(ctx) };
    applyTextIdentity(template, ctx);
    template.letterSpacing = ctx.letterSpacing ?? 0;
    // Native bindings carry identity on the empty node; a shared text style
    // would own overlapping fields and could clear those bindings on update.
    delete template.textStyle;
    if (ctx.fontSizeVar) template.fontSizeVar = ctx.fontSizeVar;
    spec.children = [template];
  }
  return spec;
}

/** The SLOT property `description` — Figma's only surface for a slot fact it
 *  cannot enforce. `accepts` carries functionally as `preferredValues`, which
 *  is a PICKER HINT: it sorts the listed components to the top of the swap
 *  menu and blocks nothing (probe 2b — an off-list append succeeded). So the
 *  description says, in words a designer reads in the property panel, both
 *  what the slot wants and which constraints the canvas cannot hold:
 *  `min`/`max`/`required`/`acceptsMode: "restrict"` have NO API analogue
 *  (docs/research/native-slots-proposal.md §5). Deterministic: declared
 *  order, no interpolation of anything canvas-side. */
function slotPropertyDescription(slot: NonNullable<Part['slot']>): string {
  const parts: string[] = [];
  const accepts = slot.accepts ?? [];
  const mode = slot.acceptsMode ?? (accepts.length > 0 ? 'prefer' : 'open');
  if (accepts.length > 0) {
    parts.push(
      mode === 'restrict'
        ? `Accepts ONLY: ${accepts.join(', ')} — REFUSED BY FIGMA: acceptsMode "restrict" has no canvas enforcement (preferredValues is a picker hint), so off-list content is a differ finding, not a canvas impossibility.`
        : `Accepts: ${accepts.join(', ')} (preferred — Figma sorts these first; any component may still be placed).`,
    );
  }
  if (slot.min !== undefined || slot.max !== undefined) {
    const range =
      slot.min !== undefined && slot.max !== undefined
        ? `${slot.min}–${slot.max}`
        : slot.min !== undefined
          ? `at least ${slot.min}`
          : `at most ${slot.max}`;
    parts.push(`Expects ${range} item(s) — REFUSED BY FIGMA: a slot carries no count constraint.`);
  }
  if (slot.required) {
    parts.push('Required — REFUSED BY FIGMA: an empty slot is always legal on canvas.');
  }
  return parts.join(' ');
}

/** NAMED REFUSAL for unresolvable contract references — the same discipline
 *  (and the same wording) as emit-react's validateContract. Field failure:
 *  the design-proposed CBDS Button carried a `ds.icon` component ref with no
 *  contract in scope and the compile crashed `undefined.name` inside
 *  partToSpecInner — the one place the "named refusal, never a crash" rule
 *  broke. The canvas stays deliberately MORE tolerant than emit-react (a
 *  child's unknown props are skipped by the runtime's setInstanceProps, so a
 *  foreign-kit composite still constructs) — only references that cannot
 *  resolve at all are refused here. */
function refuseUnresolvableRefs(contract: Contract, byId: Map<string, Contract>): void {
  const errors: string[] = [];
  for (const { name, part, path } of walkAnatomy(contract)) {
    if (part.slot?.bindings?.figma?.textTemplate && part !== contract.anatomy.root)
      errors.push('FIGMA_SLOT_TEXT_TEMPLATE_ROOT_REQUIRED');
    if ((part.component?.contentSlot !== undefined || part.component?.contentSlots !== undefined) && part.parts === undefined) errors.push('FIGMA_COMPONENT_CALLER_PARTS_UNSUPPORTED: contentSlot requires caller parts'); if (part.component?.callerSlotSelections) errors.push(`FIGMA_COMPONENT_CALLER_SLOT_SELECTIONS_UNSUPPORTED: ${name} passes ${part.component.callerSlotSelections.slot} content qualified per use; a native instance swap reaches every placement of the property`); if (part.component?.clearedSlots) errors.push(`FIGMA_COMPONENT_CLEARED_SLOT_UNSUPPORTED: ${name} clears ${part.component.clearedSlots.join(', ')}; a native instance cannot hold an empty swap, and drawing the child's default there would substitute another glyph`);
    if (part.component && (path.length === 1 || part.repeat)) {
      if (part.parts !== undefined) errors.push('FIGMA_COMPONENT_CALLER_PARTS_UNSUPPORTED: caller parts require a non-repeated nested instance');
      if (part.component.initialProps) errors.push('FIGMA_COMPONENT_INITIAL_PROPS_UNSUPPORTED: initializers require a non-repeated nested instance');
    }
    if (part.component && !byId.has(part.component.id)) {
      errors.push(
        `${contract.id}: part "${name}" references component "${part.component.id}" which has no contract in scope`,
      );
    }
    for (const item of part.slot?.defaultContent ?? []) {
      if (!byId.has(item.id)) {
        errors.push(
          `${contract.id}: slot "${part.slot!.name}" defaultContent references "${item.id}" which has no contract in scope`,
        );
      }
    }
    for (const id of part.slot?.accepts ?? []) {
      if (!byId.has(id)) {
        errors.push(
          `${contract.id}: slot "${part.slot!.name}" accepts "${id}" which has no contract in scope`,
        );
      }
    }
    // NATIVE SLOTS — the two shapes the Plugin API refuses outright
    // (docs/research/native-slots-proposal.md §5, probe 2b/2f). Both are
    // schema-valid and legal CSS, so they are refused HERE (canvas emission)
    // rather than in the shared contract validator: the code surface renders
    // them fine.
    if (part.slot && part.layout?.display === 'grid' && part !== contract.anatomy.root) {
      errors.push(
        // @lower emit.slot-grid-refused
        `${contract.id}: slot "${part.slot.name}" declares display:grid — Figma refuses it verbatim ("GRID layoutMode cannot be applied to Slot frames"); a slot interior is NONE/HORIZONTAL/VERTICAL only`,
      );
    }
    if (part.slot) {
      const nested = nestedSlotNames(part);
      if (nested.length > 0) {
        errors.push(
          `${contract.id}: slot "${part.slot.name}" contains slot part(s) "${nested.join('", "')}" — slot-in-slot is out of contract (API-tolerated but unspecified; the emitter never produces one)`,
        );
      }
    }
  }
  // Code can test arbitrary prop truthiness; the canvas only lowers a
  // BOOLEAN property or an explicit enum equality. Otherwise it silently
  // draws an unconditional part (or treats an enum as the string "true").
  for (const { name, part } of walkAnatomy(contract)) {
    if (typeof part.visibleWhen?.equals === 'boolean') {
      const prop = contract.props.find(p => p.name === part.visibleWhen!.prop);
      if (prop?.bindings.figma.kind !== 'VARIANT') errors.push('FIGMA_BOOLEAN_EQUALITY_VISIBILITY_UNQUALIFIED: inverse live BOOLEAN binding cannot be preserved');
    }
    if (!part.visibleWhen || part.visibleWhen.equals !== undefined) continue;
    const prop = contract.props.find((p) => p.name === part.visibleWhen!.prop);
    if (prop?.type !== 'boolean') errors.push(
      `${contract.id}: part "${name}" visibleWhen truthiness for "${part.visibleWhen.prop}" is not a boolean canvas condition (FC-VISIBLE-WHEN-TRUTHY-NONBOOLEAN) — declare an explicit enum equality or preserve the source predicate through a supported carrier; refusing to draw it unconditionally`,
    );
  }
  // Two slots sharing one Figma property name would mint one property and
  // silently share content between unrelated areas.
  const byProperty = new Map<string, string[]>();
  for (const { name, part } of walkAnatomy(contract)) {
    if (!part.slot) continue;
    const key = slotFigmaProperty(part.slot);
    byProperty.set(key, [...(byProperty.get(key) ?? []), name]);
  }
  for (const [property, names] of byProperty) {
    const members=walkAnatomy(contract).filter(w=>w.part.slot && slotFigmaProperty(w.part.slot)===property);
    const inputs=new Set(members.map(w=>w.part.slot!.name));
    const qualifiedFamily=inputs.size===1 && defaultSlotFamilyIssue(contract,members[0].part.slot!.name)===undefined;
    if (names.length > 1 && !qualifiedFamily) {
      errors.push(
        `${contract.id}: slot parts "${names.join('", "')}" all resolve to the Figma property "${property}" — one SLOT property cannot serve two areas (set slot.bindings.figma.property to disambiguate)`,
      );
    }
  }
  if (errors.length > 0) {
    throw new Error(
      `Refused — ${errors.length} contract violation(s):\n${errors.map((e) => `  - ${e}`).join('\n')}`,
    );
  }
}

function applyStrokedPathParent(spec: NodeSpec, part: Part, subst: Record<string, string>): void {
  if (!Object.values(part.parts ?? {}).some(child => child.shape?.kind === 'stroked-path')) return;
  spec.strokeViewport = true;
  if (spec.strokeViewport) {
    const refs = resolveTokens(part, subst), literals = resolveLiterals(part, subst);
    for (const key of ['width', 'height']) {
      const ref = refs[key];
      if (!strokedPathDimensionOk(ref ? resolveLiteral(ref.slice(1, -1)) : literals[key]))
        throw new Error(`stroked-path-parent-dimension-unsupported:${spec.name}:${key}`);
    }
    const width = spec.lits?.width ?? spec.fixedWidth?.px;
    const height = spec.lits?.height ?? spec.fixedHeight?.px;
    for (const child of spec.children ?? []) {
      const basis = child.shape?.strokePath?.viewport;
      if (!basis || width !== basis.width || height !== basis.height)
        throw new Error(`stroked-path-parent-basis-mismatch:${spec.name}`);
    }
  }
}

/** 2026-07-21 (live-canvas finding, handoff 08#1): decide horizontal FILL at
 *  COMPILE time, gated on the parent's width being ESTABLISHED. Real Figma
 *  resolves "hug-width parent whose every child fills" to the auto-layout
 *  minimum (~3px — the live composite dialog), because no node contributes
 *  an intrinsic width on the axis. The legitimate mixed pattern survives
 *  (Banner: an intrinsic sibling sets the hug width, the ribbon FILLs to
 *  span it): a parent is "ready" when it has a fixed/literal width, is
 *  itself filling, or hugs at least one NON-filling child that can
 *  contribute intrinsic width. Legacy candidates under an unready parent
 *  HUG; explicit zero-basis growth refuses if its fill cannot be preserved.
 *  Candidate selection replicates the old runtime
 *  conditions for horizontal growth and cross-axis stretch. Column growth
 *  fills height only when that height is declared or inherited from a
 *  definite allocation; intrinsic siblings cannot establish spare height.
 *  Literal width:100% remains a separate horizontal relation. */
function applyFilledPathParent(spec: NodeSpec): void {
  const children = spec.children ?? [];
  if (!children.some(child => child.pathParentViewport)) return;
  const width = spec.fixedWidth?.px ?? spec.lits?.width;
  const height = spec.fixedHeight?.px ?? spec.lits?.height;
  if (children.some(child => !child.pathParentViewport || child.pathParentViewport.width !== width || child.pathParentViewport.height !== height))
    throw new Error(`filled-path-parent-basis-mismatch:${spec.name}`);
  spec.scalablePathParent = true;
}

/** Convention align-self-center-in-stretched-box: Figma has no per-child cross-axis alignment, so an in-flow child CSS
 *  centers on its flex parent's cross axis is drawn in a box that draws nothing, stretches across the parent (the cross
 *  stretch below sizes it) and centers it, its margins as the box's padding. The box needs the parent's own cross size;
 *  without it the child keeps its parent's alignment and the miss is named. */
/** The part without its alignSelf: center, on its layout and its per-value overrides (emptied ones dropped). */
function withoutCenterSelf(part: Part): Part {
  const out = { ...part } as Part;
  if (out.layout?.alignSelf === 'center') { const { alignSelf: _, ...rest } = out.layout; if (Object.keys(rest).length) out.layout = rest as Part['layout']; else delete out.layout; }
  if (out.layoutByProp) {
    const map = Object.fromEntries(Object.entries(out.layoutByProp.map).flatMap(([v, o]) => { if (o.alignSelf !== 'center') return [[v, o]]; const { alignSelf: _, ...rest } = o; return Object.keys(rest).length ? [[v, rest]] : []; }));
    if (Object.keys(map).length) out.layoutByProp = { ...out.layoutByProp, map } as Part['layoutByProp']; else delete out.layoutByProp;
  }
  return out;
}

function boxCrossCenter(s: NodeSpec): void {
  for (const c of s.children ?? []) boxCrossCenter(c);
  const mode = s.layout?.mode, sized = mode === 'HORIZONTAL' ? s.fixedHeight !== undefined || s.lits?.height !== undefined || (s.lits?.minHeight ?? s.resolvedMinHeight ?? 0) > 0
    : mode === 'VERTICAL' && (s.fixedWidth !== undefined || s.lits?.width !== undefined);
  if (s.children) s.children = s.children.map((c) => {
    if (!c.crossCenter) return c;
    delete c.crossCenter;
    if (!sized || c.overlay || c.insetOverlay || c.absolute) { miss(c, 'align-self', 'FC-EMIT-ALIGN-SELF-CENTER-UNBOXED — CSS centers it on its parent\'s cross axis; the parent has no cross size of its own to center it in, so it takes the parent\'s alignment', 'center'); return c; }
    // @lower emit.align-self-center-stretched-box
    const m = c.margins ?? {}, v = c.marginVars ?? {}, sides = (['top', 'right', 'bottom', 'left'] as const).filter((k) => m[k]), field = (k: string) => `padding${k[0]!.toUpperCase()}${k.slice(1)}`;
    const pad = Object.fromEntries(sides.map((k) => [field(k), m[k]])), bound = Object.fromEntries(sides.filter((k) => v[k]).map((k) => [field(k), v[k]]));
    delete c.margins; delete c.marginVars;
    return { type: 'frame', name: `${c.name} (center box)`, layout: { mode: mode === 'HORIZONTAL' ? 'VERTICAL' : 'HORIZONTAL', primary: 'CENTER', counter: 'MIN' },
      crossStretch: true, ...(sides.length ? { lits: pad } : {}), ...(Object.keys(bound).length ? { bindings: bound } : {}), children: [c] } as NodeSpec;
  });
}

/** Convention line-break-alone-draws-empty-line: the writer's block flow stacks each in-flow child of a vertical auto
 *  layout on its own line. A <br> after a line holding content ends that line and draws nothing, so it is dropped; a <br>
 *  that starts the stack or follows another <br> holds a line alone, which CSS draws at its line height, so it becomes a
 *  frame of that height. An out-of-flow child takes no line, and a <br> under any other layout is drawn as before. */
function lowerLineBreaks(s: NodeSpec): void {
  if (s.layout?.mode === 'VERTICAL' && s.children?.some((c) => c.lineBreak)) {
    let before: NodeSpec | undefined;
    s.children = s.children.filter((c) => {
      if (c.overlay || c.insetOverlay || c.absolute) return true;
      const prev = before; before = c;
      if (!c.lineBreak) return true;
      if (prev && !prev.lineBreak) return false;
      c.fixedHeight = { ...c.lineBreak };
      return true;
    });
  }
  delete s.lineBreak;
  for (const c of s.children ?? []) lowerLineBreaks(c);
}

function annotateFillW(rootSpec: NodeSpec, context: string, byId: Map<string, Contract>): void {
  applyFilledPathParent(rootSpec);
  const inFlow = (s: NodeSpec): boolean => !s.overlay && !s.insetOverlay && !s.absolute;
  const hasOwnWidth = (s: NodeSpec): boolean =>
    s.fixedWidth !== undefined || s.lits?.width !== undefined || s.pct != null;
  const canHug = (s: NodeSpec): boolean => {
    if (s.callerRootFillWidth && !hasOwnWidth(s)) return false;
    if (hasOwnWidth(s) || s.type === 'text' || s.type === 'svg' || s.type === 'instance' || s.shape !== undefined) {
      return true;
    }
    return (s.children ?? []).filter(inFlow).some(canHug);
  };
  const hasOwnHeight = (s: NodeSpec): boolean => s.fixedHeight !== undefined || s.lits?.height !== undefined;
  const independentHeight = (s: NodeSpec, depth = 0): boolean => {
    const origin = nativePartOrigins.get(s);
    if(nativePositiveHeightCeiling.get(s)===false)return false;
    if (origin?.absolutePlacement || origin?.absolutePlacementByCombination ||
        origin?.declared?.position === 'absolute' || origin?.declared?.position === 'fixed' ||
        origin?.declared?.display === 'none' || origin?.stylesWhen?.length) return false;
    if (depth > 32 || !inFlow(s) || s.fillH || s.crossStretch || s.nativeSourceVisible === false ||
        s.visibleDefault === false || s.visibilityTarget?.visible === false || s.rotation || s.shape?.rotation || s.affineViewport ||
        s.instanceAffineAllocation || s.layout?.wrap || s.layout?.mode === 'GRID') return false;
    if (hasOwnHeight(s)) return (s.fixedHeight?.px ?? s.lits?.height ?? 0) > 0;
    if (s.type === 'text') {
      const line = typeof s.lineHeight === 'number' ? s.lineHeight
        : s.lineHeight?.unit === 'PIXELS' ? s.lineHeight.value
        : (s.fontSize ?? 0) * (s.lineHeight?.value ?? 0) / 100;
      return /\S/u.test(s.characters ?? '') && line > 0;
    }
    if (s.shape) return s.shape.height > 0;
    if (s.type === 'svg') return (s.iconSize ?? 0) > 0;
    if (s.type === 'instance') {
      const dep = s.depContractId && byId.get(s.depContractId);
      if (!dep || s.instanceVisibility || s.instanceTextAppearances || s.instanceAuthoredTextAppearance || s.depInitialProps) return false;
      const height=s.instanceRootOverrides?.height;
      if(height && (!Number.isFinite(height.px)||height.px<=0||!height.varName))return false;
      const values: Record<string,string> = {};
      for (const prop of dep.props) {
        const wanted = s.depProps?.[prop.bindings.figma.property!];
        if (wanted === undefined) continue;
        if (prop.bindings.figma.kind === 'VARIANT') {
          const selected = orderedVariantValues(prop).filter(value => axisLabel(prop,value) === String(wanted));
          if (selected.length !== 1 || selected[0] === null) return false;
          values[prop.name] = selected[0];
        } else if (prop.bindings.figma.kind === 'BOOLEAN' || prop.bindings.figma.kind === 'TEXT') {
          values[prop.name] = String(wanted);
        } else return false;
      }
      if (s.depProps?.[STATE_PREVIEW_PROPERTY] !== undefined) return false;
      if(s.children?.length){
        // Only callerSlotSpec's already-qualified projections may accompany
        // the instance. Their payloads never contribute to this certificate:
        // the independent owned branch below cannot cross a slot boundary.
        if(origin?.component?.id!==dep.id)return false;
        let groups:ReturnType<typeof callerContentGroups>;
        try{groups=callerContentGroups(origin);}catch{return false;}
        const seen=new Set<string>();
        for(const child of s.children){
          if(child.type!=='slot'||!child.callerSlotProperty||child.callerSlotProperty!==child.slotProperty||seen.has(child.slotProperty))return false;
          seen.add(child.slotProperty);
          const family=slotsOf(dep).filter(w=>slotFigmaProperty(w.slot)===child.slotProperty);
          const names=new Set(family.map(w=>w.slot.name));
          if(names.size!==1||!groups.some(group=>group.slot===family[0].slot.name)||defaultSlotFamilyIssue(dep,family[0].slot.name)!==undefined)return false;
          try{if(family.filter(w=>resolvePresence(w.part,values)).length!==1)return false;}catch{return false;}
        }
      }
      return independentIntrinsicHeight(dep,values,resolveLiteral);
    }
    return !!s.layout && (s.children ?? []).some(child => independentHeight(child, depth + 1));
  };
  const zeroFlowWidth=(s:NodeSpec,depth=0):boolean=>{
    if(!inFlow(s))return true;
    if(depth>32||!['frame','root'].includes(s.type)||!nativeWidthFacts.get(s)?.zeroOwn||s.grow||s.fillW||s.pct!=null||s.hugCeiling||s.rotation||s.instanceAffineAllocation||s.affineViewport||s.layout?.wrap||s.layout?.mode==='GRID')return false;
    if(s.fixedWidth&&s.fixedWidth.px!==0||s.lits?.width!==undefined&&s.lits.width!==0)return false;
    return (s.children??[]).every(child=>zeroFlowWidth(child,depth+1));
  };
  const ownNumericWidth=(s:NodeSpec):number|undefined=>{
    const value=s.instanceRootOverrides?.width?.px??s.fixedWidth?.px??s.lits?.width;
    return typeof value==='number'&&Number.isFinite(value)&&value>0?value:undefined;
  };
  const walk = (s: NodeSpec, established: boolean, establishedHeight: boolean, allocatedWidth?:number): void => {
    const kids = s.children ?? [];
    const knownWidth=allocatedWidth??ownNumericWidth(s);
    const innerWidth=nativeWidthFacts.get(s)?.neutralBox&&!s.rotation&&!s.instanceAffineAllocation&&!s.affineViewport?knownWidth:undefined;
    const fullAllocation=(child:NodeSpec):number|undefined=>
      s.layout&&!s.layout.wrap&&s.layout.mode!=='GRID'&&innerWidth!==undefined&&
      (s.layout.mode==='VERTICAL'||kids.every(other=>other===child||zeroFlowWidth(other)))?innerWidth:undefined;
    for(const child of kids){
      const borrowed=borrowedCallerWidths.get(child),origin=nativePartOrigins.get(child),width=child.instanceRootOverrides?.width;
      const allocation=fullAllocation(child),dep=child.depContractId&&byId.get(child.depContractId);
      if(!borrowed||!borrowed.rootNeutral||child.type!=='instance'||!inFlow(child)||!child.grow||child.growBasis!=='zero'||!width||
         !Number.isFinite(width.px)||width.px<=0||!width.varName||allocation!==width.px||kids.filter(inFlow).length!==1||
         !dep||origin?.component?.id!==dep.id||!dep.anatomy.root.instanceRootInputs?.includes('width')||
         !origin.component.rootOverrides?.width||!nativeWidthFacts.get(child)?.noOwnWidth||!nativeWidthFacts.get(child)?.neutralBox||
         child.instanceAffineAllocation||child.pct!=null||child.hugCeiling||
         child.fixedWidth!==borrowed.fixed||child.lits?.width!==borrowed.literal)continue;
      // Only the copied dependency default is retired. The caller's bound
      // width remains in instanceRootOverrides and must equal this allocation.
      delete child.fixedWidth;
      if(child.lits)delete child.lits.width;
      child.instanceCallerFillWidth=true;
    }
    // CSS truth (Phase B live-in-mock finding, 2026-07-22): an EXPLICIT
    // width — token-bound OR literal — beats align-items:stretch. The first
    // gate only excluded fixedWidth (token) children; a lits.width child
    // (the Astryx DropdownMenu 240px menu) still got force-FILLed under its
    // hug container and collapsed. Explicit-width children are never fill
    // candidates on that axis.
    // Absolute-position round (Switch track pin): a measured explicit width
    // beats flex-grow too — the captured size IS the post-grow used size, so
    // re-applying FILL on canvas double-counts the stretch (34px track
    // ballooned to the 58px root). Explicit-width children never fill.
    // ROUND 6 (Tabs live finding): `stretchChildren` is CSS
    // `align-items: stretch` — a CROSS-axis fact. Under a VERTICAL layout
    // the cross axis IS horizontal (block flow: a block child spans its
    // container), which is what this annotation lowers. Under a HORIZONTAL
    // layout the cross axis is VERTICAL, so horizontal FILL is simply the
    // wrong axis: it makes every flex row child as wide as the whole row.
    // It went unnoticed while such children carried a baked width (MUI's
    // Tab rode `max-width: 360` as a fixed width); the moment max-width
    // became a real ceiling, all three Tabs FILLed to the strip width and
    // stacked on top of each other. Main-axis growth still lowers — through
    // `grow` (flex-grow), which is the channel that actually means it.
    // Carbon Tabs live finding: bare text with flex-grow compiled to fillW,
    // then layoutSizingHorizontal FILL inside a fixed-width label wrapper
    // clipped "Overview"/"Activity"/"Settings" on canvas. CSS grow fills
    // remaining space; Figma FILL in a fixed box truncates glyphs unless
    // textTruncation is explicitly declared — so non-truncating text HUGS…
    //
    // …WHEN HUGGING IS ALIGNMENT-SAFE (FC-TEXT-FILL-ALIGNMENT, the landing
    // round's refinement). Hug and fill place the glyphs identically only
    // when the box's horizontal packing agrees with the text's own
    // textAlignH (LEFT↔MIN, CENTER↔CENTER, RIGHT↔MAX; the horizontal axis is
    // primary on rows and counter on stacks). Carbon's tab labels are
    // MIN-packed LEFT text — hug is the fix and stays. MUI's accordion title
    // is LEFT text in a justify-CENTER summary: hugging re-centered it and
    // resurfaced Live Defect 5a, so alignment-displaced text keeps FILL and
    // carries `fillText` so the runtime can tell the two cases apart.
    const hugTextSafe = (c: NodeSpec): boolean => {
      const packed = (s.layout?.mode ?? 'HORIZONTAL') === 'VERTICAL'
        ? (s.layout?.counter ?? 'MIN')
        : (s.layout?.primary ?? 'MIN');
      const glyphs = ({ LEFT: 'MIN', CENTER: 'CENTER', RIGHT: 'MAX' } as const)[
        (c.textAlignH ?? 'LEFT') as 'LEFT' | 'CENTER' | 'RIGHT'
      ];
      // JUSTIFIED (and SPACE_BETWEEN packing) never proves equivalence.
      return glyphs !== undefined && packed === glyphs;
    };
    const isCandidate = (c: NodeSpec): boolean =>
      inFlow(c) &&
      !hasOwnWidth(c) &&
      // @lower emit.size-text-hug-vs-fill
      // Equal glyph origins do not prove equal allocated boxes. An explicit
      // zero basis must keep its requested Fill when width is established.
      !(c.type === 'text' && !c.textTruncation && hugTextSafe(c) &&
        !(c.grow === true && c.growBasis === 'zero')) &&
      (c.callerRootFillWidth === true || c.widthFill === true ||
        (c.grow === true && (s.layout?.mode ?? 'HORIZONTAL') === 'HORIZONTAL') ||
        (s.layout?.stretchChildren === true &&
          (s.layout?.mode ?? 'HORIZONTAL') === 'VERTICAL' &&
          c.type !== 'instance' && c.shape === undefined));
    const intrinsic = kids.some((c) => inFlow(c) && !isCandidate(c) && canHug(c));
    // D7 hug-ceiling: a box MEASURED hugging beneath its maxWidth ceiling
    // never grants FILL — its width IS its content, so a FILL child would
    // subtract itself from the very measurement (inline-notification's
    // grow:true details collapsed the root to min-width 288 under a 331px
    // text-wrapper — the D3 overflow the compile receipt caught).
    const ready = (established || intrinsic) && s.hugCeiling !== true;
    // A2 grid: a GRID parent's children are cell-sized by the grid runtime
    // (G3 FILL default — place→span→FILL→align), never flex fillW
    // candidates; their own subtrees ARE width-established (the declared
    // tracks size the cell the way a fixed width sizes a box).
    const gridParent = s.layout?.mode === 'GRID';
    const heightCandidate = (c: NodeSpec): boolean => inFlow(c) &&
      s.layout?.mode === 'VERTICAL' && c.grow === true && !hasOwnHeight(c);
    // Intrinsic siblings in a column do not establish spare main-axis space.
    // The column needs a declared height or an inherited definite allocation.
    const heightReady = establishedHeight;
    for (const c of kids) {
      if (c.callerRootFillWidth && (!ready || (!gridParent && s.layout?.mode !== 'VERTICAL')))
        throw Error('FIGMA_COMPONENT_CALLER_PARTS_UNSUPPORTED: full-width child needs a definite column or grid' +
          ` (child ${c.name}, parent ${s.name}, mode ${s.layout?.mode ?? 'none'}, width established ${ready})`);
      const crossWidth = c.crossStretch === true && s.layout?.mode === 'VERTICAL';
      const crossHeight = c.crossStretch === true && s.layout?.mode === 'HORIZONTAL';
      // A positive observed minimum establishes a nonzero cross-axis floor
      // without turning a HUG parent into a fixed-size box.
      const minimumHeight = (s.lits?.minHeight ?? s.resolvedMinHeight ?? 0) > 0;
      const siblingHeight = crossHeight && !establishedHeight && !minimumHeight && !s.layout?.wrap &&
        kids.some(sibling => sibling !== c && independentHeight(sibling));
      const crossHeightReady = establishedHeight || minimumHeight || siblingHeight;
      if (c.crossStretch && (!inFlow(c) || gridParent ||
          (crossWidth && (!ready || hasOwnWidth(c))) ||
          (crossHeight && (!crossHeightReady || hasOwnHeight(c))) || (!crossWidth && !crossHeight)))
        throw Error(`FIGMA_CROSS_AXIS_STRETCH_UNSUPPORTED: ${context}: ${c.name} has no qualified cross-axis allocation`);
      const fills = !gridParent && ready && (isCandidate(c) || crossWidth);
      if (fills) {
        c.fillW = true;
        // FC-TEXT-FILL-ALIGNMENT: a text candidate only reaches here when
        // hugging displaces it; the flag is the runtime's proof.
        if (c.type === 'text' && !c.textTruncation) c.fillText = true;
      }
      const fillsHeight = !gridParent && ((heightReady && heightCandidate(c)) || (crossHeight && crossHeightReady));
      if (fillsHeight) c.fillH = true;
      // A zero basis is a requested allocation rule, not permission to fall
      // back to each child's intrinsic size. In particular, FILL under HUG
      // cannot preserve CSS's intrinsic zero-basis distribution. Refuse
      // before any script or native allocation instead of silently hugging.
      const axis = s.layout?.mode ?? 'HORIZONTAL';
      if (inFlow(c) && c.grow && c.growBasis === 'zero' &&
          ((axis === 'HORIZONTAL' && !fills) || (axis === 'VERTICAL' && !fillsHeight))) {
        throw Error(`FIGMA_ZERO_BASIS_GROWTH_UNSUPPORTED: ${context}: ` +
          `part "${c.name}" in "${s.name}" requests zero-basis ${axis === 'HORIZONTAL' ? 'width' : 'height'} allocation, ` +
          'but this native layout cannot establish that fill; intrinsic child sizes are not an equivalent result');
      }
      delete c.growBasis;
      delete c.crossStretch;
      // REJECTED-SETS ROUND: an hAligned grid occupant HUGS its width (the
      // runtime skips FILL for it — CSS justify-self beats the stretch
      // default), so its subtree is NOT width-established; treating it as
      // established FILLed the dialog's Close button into its whole cell.
      // Root content slots and their neutral grid carriers inherit an already
      // established source box through sizeRootContent. They do not create a
      // new intrinsic width; carrying that fact lets nested full-width
      // instances use the same known width without inventing a fixed size.
      // An absolute box pinned to both edges inherits a definite allocation.
      // Its in-flow descendants can fill that box even though the box itself
      // cannot participate in its parent's flex layout.
      walk(c, fills || hasOwnWidth(c) || (c.absolute?.h === 'STRETCH' && established) || (c.rootSlotContent === true && established) ||
        (gridParent && c.cell?.hAlign === undefined),
        fillsHeight || hasOwnHeight(c) || (c.absolute?.v === 'STRETCH' && establishedHeight) || (c.rootSlotContent === true && establishedHeight),
        fills?fullAllocation(c):undefined);
    }
  };
  walk(rootSpec, hasOwnWidth(rootSpec), hasOwnHeight(rootSpec));
  const clearResolvedMinimum = (s: NodeSpec): void => {
    delete s.resolvedMinHeight;
    for (const child of s.children ?? []) clearResolvedMinimum(child);
  };
  clearResolvedMinimum(rootSpec);
}

/** REQUIRED FACTS — the refuse-to-mint referee, applied at COMPILE time so it
 *  rides every door into the canvas: `emitFigmaScript`, the batch script, and
 *  the plugin engine compiling a bundle a designer pasted (entry.ts calls this
 *  same `compileComponentData`). A contract missing a load-bearing fact for its
 *  archetype is named and refused; an ugly mint is worse than an honest
 *  refusal.
 *
 *  WARN is the default posture, so the measured wave is visible one full cycle
 *  before anything blocks — see parity/receipts/v1/REQUIRED-FACTS.md and the
 *  frozen baseline the `required-facts:check` gate holds. Under `'refuse'` the
 *  compile throws with every missing fact listed by name. */
function refuseMissingRequiredFacts(contract: Contract): void {
  if (input.requiredFacts !== 'refuse') return;
  const { missing } = checkRequiredFacts(contract);
  if (missing.length === 0) return;
  throw new Error(
    `Refused — ${missing.length} required fact(s) missing; this set would mint but would not be recognisable:\n` +
      missing.map((f) => `  - ${f.line}`).join('\n'),
  );
}

function compileComponentData(contract: Contract, byId: Map<string, Contract>, permit?:typeof boundPaintPermit): ComponentData {
  const outermost=authoredTextCompileDepth===0;
  if(outermost){authoredTextRecipeCache=new WeakMap();authoredTextRecipeActive=new WeakSet();}
  authoredTextCompileDepth++;
  try{return compileComponentDataInner(contract,byId,permit);}
  finally{
    authoredTextCompileDepth--;
    if(outermost){authoredTextRecipeCache=new WeakMap();authoredTextRecipeActive=new WeakSet();}
  }
}

function compileComponentDataInner(contract: Contract, byId: Map<string, Contract>, permit?:typeof boundPaintPermit): ComponentData {
  if(input.conventions?.has('native-button-inputs'))contract=nativeDisabledDrawing(contract);
  const retainedNativeButton=input.conventions?.has('native-button-inputs')?nativeButtonStamp(contract,byId):undefined;
  if(retainedNativeButton)contract={...contract,props:retainedNativeButton.props};
  const retainedNativeTextInput=input.conventions?.has('native-text-input')?nativeTextInputStamp(contract,byId):undefined;
  if(retainedNativeTextInput)contract={...contract,props:retainedNativeTextInput.bindings.props};
  const retainedDisclosure=input.conventions?.has('native-disclosure')?nativeDisclosureStamp(contract,byId):undefined;
  if(retainedDisclosure)contract=disclosureCanvas(contract,retainedDisclosure);
  const seenButtonPolicy = new Set<string>();
  const validateButtonPolicy = (c: Contract): void => {
    if (seenButtonPolicy.has(c.id)) return;
    seenButtonPolicy.add(c.id);
    buttonStamp(c);
    for (const { part } of walkAnatomy(c)) for (const id of [part.component?.id, ...(part.slot?.defaultContent ?? []).map(item => item.id)]) {
      const child = id && byId.get(id); if (child) validateButtonPolicy(child);
    }
  };
  validateButtonPolicy(contract);
  validateStructuralAvailability(contract);
  // Convention font-weight-initial-normal: a text no part's font-weight reaches draws at CSS's initial weight (normal,
  // 400: Regular), as the browser does; off, at the writer's fallback face (Medium).
  const rootTextCtx = (): TextCtx => (input.conventions?.has('font-weight-initial-normal') ? { fontStyle: 'Regular' } : {});
  for (const {part} of walkAnatomy(contract)) {
    const issues = outsideStrokeIssues(part);
    if (issues.length) throw Error(issues.join('; '));
  }
  if(walkAnatomy(contract).some(({part})=>part.rectStrokePatternByCombination))throw Error('native-rect-stroke-pattern-unsupported');
  const insideStrokeErrors=instanceInsideStrokeTokenErrors(contract,byId,input.tokens);if(insideStrokeErrors.length)throw Error(insideStrokeErrors.join('; '));
  if(permit!==boundPaintPermit)for(const {part} of walkAnatomy(contract)){const error=solidFillPartTokenError(part,input.tokens);if(error)throw Error(error);}
  if (walkAnatomy(contract).some(({part})=>part.solidFillComposition || part.solidFillCompositionByCombination)) solidFillCompositionRules(contract,undefined,undefined,byId);
  const drawnProblems = drawnVariantIssues(contract);
  if (drawnProblems.length) throw new Error(drawnProblems.join("\n"));
  const selectionProblems = selectionErrors(contract, byId);
  if (selectionProblems.length) throw Error(`FIGMA_SELECTION_INVALID: ${selectionProblems.join('; ')}`);
  const nativeSource = contract.bindings.code.runtime && input.nativeSourceCandidate
    ? resolveNativeSourceProjection(contract, { tokens: input.tokens, mode, brand }, input.nativeSourceCandidate)
    : undefined;
  // The qualified source fence rejects every composition itself. All other
  // calls retain the original recursive guard, including ordinary parents
  // containing retained-runtime children or slot defaults.
  if (!nativeSource) refuseRetainedRuntime(contract, 'figma-script', byId);
  // compileComponentData is also a public entry, used without schema parsing.
  // Validate every opt-in, including malformed non-axis uses filtered below.
  for (const p of contract.props) if (p.bindings.figma.unsetValue !== undefined) PropSchema.parse(p);
  const aliasConflicts = omittedCodeBindingConflicts(contract, contract.props.filter(p => p.bindings.figma.unsetValue !== undefined).map(p => p.bindings.code.prop));
  if (aliasConflicts.length) throw new Error(`FIGMA_UNSET_BINDING_COLLISION: ${aliasConflicts.join(', ')} collides with a prop, slot, event or generated event binding`);
  refuseVectorStrokeSurface(contract,byId,'figma-script');
  refuseUnresolvableRefs(contract, byId);
  refuseMissingRequiredFacts(contract);
  if (contract.anatomy.root?.slot) {
    const r = contract.anatomy.root;
    if (r.slot!.name !== 'children' || r.parts || r.content || r.text !== undefined || r.icon || r.component || r.optional)
      throw new Error('FIGMA_ROOT_SLOT_SHAPE_UNSUPPORTED: root content must be one unconditional children slot');
    const blockContent = r.declared?.display === 'block' && !r.layout &&
      r.literals?.width === '100%' && r.literals?.height === 'fit-content' && !r.layoutByProp;
    if (!blockContent && (!r.layout || !['flex', 'inline-flex', 'grid'].includes(r.layout.display ?? '') || r.layout.wrap || r.layout.direction?.endsWith('-reverse')))
      throw new Error('FIGMA_ROOT_SLOT_LAYOUT_UNSUPPORTED: root slots require supported forward flex or grid layout');
    if (Object.values(r.layoutByProp?.map ?? {}).some(layout => layout.display !== undefined && layout.display !== r.layout!.display))
      throw new Error('FIGMA_ROOT_SLOT_LAYOUT_UNSUPPORTED: changing outer display across variants needs per-plane content metadata');
  }
  // Use the schema's variant domain, excluding declared per-instance paint
  // controls. Other enum and VARIANT-bound Boolean semantics are unchanged.
  const axisProps = absentVariantAxes(contract).map(axis => axis.prop);
  // ANTD EXAM (heal loop): a root with no parts and no `children` prop can
  // still carry its text through another TEXT prop — antd's Input draws
  // its `placeholder`. The canvas label follows the first text prop when no
  // `children` exists (an <input> has no children in any grammar) — but ONLY
  // on a root the browser itself draws that text for: a text control
  // (`semantics.element` input/textarea, whose placeholder/value is visible
  // ink). Any other element's TEXT prop can be consumed invisibly — the
  // catalog's StatusDot binds `label` to `aria-label` alone, and the CSS
  // surface (emit-html textDefaultOf) renders NO text for it: "text props
  // used solely by attrs remain attributes, not content". The first cut of
  // this fallback keyed on "no parts" only and drew a 97×25 'Status' label
  // over an 8×8 dot (catalog gate: text-overflows-root-canvas ×5) — the
  // canvas must mirror the code surface's discipline, not out-draw it.
  const rootIsTextControl = contract.semantics?.element === 'input' || contract.semantics?.element === 'textarea';
  const textProp =
    contract.props.find((p) => p.type === 'text' && p.bindings.code.prop === 'children') ??
    (contract.anatomy.root?.parts || !rootIsTextControl
      ? undefined
      : contract.props.find((p) => p.type === 'text' && p.bindings.figma.kind === 'TEXT'));
  // VARIANT-bound booleans are axes, not BOOLEAN component properties.
  const boolPropsData = contract.props
    .filter((p) => p.type === 'boolean' && !isVariantBool(p) && p.bindings.figma.kind !== 'NONE')
    .map((p) => ({ property: p.bindings.figma.property!, default: p.default === true }));
  // A root that carries literal `text` beside a `children` prop with no
  // string default draws its own text as the bound label's characters — the
  // prop stays the per-usage API, the literal is its default (see
  // rootTextSpecs). Byte-identical whenever the prop carries a default.
  // (`root?.` — a MULTI-ROOT composite such as Modal = {dialog, backdrop}
  // has no `anatomy.root`; it takes the container branch below.)
  const label =
    typeof textProp?.default === 'string' ? textProp.default : (contract.anatomy.root?.text ?? contract.name);
  // ROOT TEXT (see rootTextSpecs): the root hosts its own text child unless
  // the `children` prop branch below is the one drawing it (no parts + a
  // bound text prop — the literal is that label's default, never a second
  // text node).
  const hostsRootText = (contract.anatomy.root?.text !== undefined || contract.anatomy.root?.content !== undefined) && !(textProp && !contract.anatomy.root?.parts);

  // null is an internal discriminant only; it is never written to subst or
  // the public enum. Omission therefore resolves the actual base carriers.
  const root = contract.anatomy.root;
  /** D5: viewport-pinned-scrim bounding notes (code-only facts, never silent). */
  const scrimNotes: CodeOnlyFactObservation[] = [];
  const variants: VariantSpec[] = [];
  // N-axis variant support: EVERY enum prop AND VARIANT-bound boolean prop
  // becomes a variant axis, in prop declaration order, with each axis's
  // DEFAULT value first (orderedValues; a bool axis's values are the two
  // canonical strings 'true'/'false' — the mint's own minted-path spelling).
  // The cartesian product is enumerated with axis 0 slowest and the last
  // axis fastest, so the FIRST emitted variant is the all-defaults combo —
  // Figma's default variant is positional (first child), and the create +
  // amend paths both rely on that ordering invariant.
  // Grid mapping: rows = axis 0's values; columns = the ordered cartesian
  // product of axes 1..n (a 5×3×2 component renders 5 rows × 6 columns).
  const axes = axisProps.map((p) => ({ prop: p, values: orderedVariantValues(p) }));
  const drawn = contract.bindings.figma.drawnVariants;
  let combos: number[][];
  if (drawn !== undefined) {
    // The positive declaration is the complete domain. Never expand its product.
    combos = drawn.map(tuple => axes.map(({ prop, values }) => {
      const value = tuple[prop.name];
      const index = values.indexOf(typeof value === 'boolean' ? String(value) : value);
      if (index < 0) throw new Error('FIGMA_DRAWN_VARIANT_INVALID_OPTION');
      return index;
    }));
    const defaultIndex = combos.findIndex(combo => combo.every(index => index === 0));
    if (defaultIndex < 0) throw new Error('FIGMA_DRAWN_VARIANT_DEFAULT_UNDRAWN');
    if (defaultIndex > 0) combos.unshift(...combos.splice(defaultIndex, 1));
  } else {
    combos = [[]];
    for (const axis of axes) {
      const next: number[][] = [];
      for (const combo of combos) {
        for (let i = 0; i < axis.values.length; i++) next.push([...combo, i]);
      }
      combos = next;
    }
  }
  // bindings.figma.absentVariants: the declared undrawn combinations emit NO
  // variant — so the generated set is the product minus the list, which is
  // exactly what the exact variant projection expects of it. Grid cells keep
  // their Cartesian row/col (an undrawn cell is a hole, never a reflow), and
  // the default combo is never absent (validateContract), so the first
  // emitted variant is still the all-defaults one. No declaration → the
  // filter is never built and `combos` is untouched, byte-identically.
  const absentKeys = absentVariantKeys(contract);
  /** The canvas NAMES of the declared-absent combinations, in enumeration
   *  order — what the amend path needs to recognise a variant the contract
   *  says is undrawn but a set written earlier still holds. */
  const absentVariantNames: string[] = [];
  if (absentKeys.size > 0) {
    const absenceAxes = absentVariantAxes(contract);
    combos = combos.filter((combo) => {
      const tuple: Record<string, string | boolean | null> = {};
      const nameParts: string[] = [];
      axes.forEach(({ prop, values }, a) => {
        const v = values[combo[a]!] ?? null;
        tuple[prop.name] = v === null ? null : prop.type === 'boolean' ? v === 'true' : v;
        nameParts.push(`${prop.bindings.figma.property}=${axisLabel(prop, v)}`);
      });
      const absent = absentKeys.has(absentVariantKey(absenceAxes, tuple));
      if (absent) absentVariantNames.push(nameParts.join(', '));
      return !absent;
    });
  }
  const fontStyles = new Set<string>(['Medium']);

  const drawnColumns = drawn === undefined ? 0 : Math.ceil(Math.sqrt(combos.length));
  for (const [comboIndex, combo] of combos.entries()) {
    // Every axis's value for this combo feeds BOTH the `{prop}` token
    // substitutions and the visibleWhen part filtering (variantParts).
    const subst: Record<string, string> = {};
    const nameParts: string[] = [];
    let col = 0;
    for (let a = 0; a < axes.length; a++) {
      const { prop, values } = axes[a];
      const value = values[combo[a]];
      if (value !== null) subst[prop.name] = value;
      nameParts.push(
        `${prop.bindings.figma.property}=${axisLabel(prop, value)}`,
      );
      if (drawn === undefined && a >= 1) col = col * values.length + combo[a];
    }
    // Packing a positive domain must not allocate Cartesian grid holes either.
    // Its board dimensions scale with declared rows, even for many sparse axes.
    if (drawn !== undefined) col = comboIndex % drawnColumns;
    const row = drawn === undefined ? combo[0] ?? 0 : Math.floor(comboIndex / drawnColumns);

    // MULTI-ROOT composite: a Figma component/variant is ONE frame, so the N
    // anatomy roots (Modal = {dialog, backdrop}) become CHILDREN of a SYNTHETIC
    // container frame — the only place a wrapper is introduced, and ONLY for
    // multi-root. A single-root contract NEVER enters this branch, so its
    // variant frame IS the root (byte-identical — no synthetic wrapper).
    if (isMultiRoot(contract)) {
      // The container is a plain vertical auto-layout frame with no styling of
      // its own; each top-level root compiles through the same partToSpecs
      // path as any child part and is appended as a sibling child.
      const container: Part = { layout: { display: 'flex', direction: 'column' } } as Part;
      const rootSpec: NodeSpec = {
        type: 'root',
        name: nameParts.join(', ') || contract.name,
        layout: layoutSpec(container, true, subst),
      };
      const ctx = applyStyling(rootSpec, container, subst, rootTextCtx());
      rootSpec.children = topRoots(contract).flatMap(([childName, child]) =>
        partToSpecs(childName, child, contract, byId, ctx, subst),
      );
      const collectStylesMR = (s: NodeSpec) => {
        if (s.fontStyle) fontStyles.add(s.fontStyle);
        (s.children ?? []).forEach(collectStylesMR);
      };
      collectStylesMR(rootSpec);
      variants.push({ name: rootSpec.name, row, col, spec: rootSpec });
      continue;
    }

    const rootSpec: NodeSpec = {
      type: 'root',
      name: nameParts.join(', ') || contract.name,
      layout: layoutSpec(root, true, subst),
    };
    const rootStack=resolveFillStack(root,subst);
    if(rootStack)rootSpec.fillStack=compileNativeFillStack(rootStack,path=>parseCssColor(String(resolveLiteral(path))));
    const resolvedRootPaint=resolveSolidFillComposition(root,subst);
    if (resolvedRootPaint) rootSpec.solidFillComposition=solidFillCompositionPaint(resolvedRootPaint);
    const selectedRootPaintToken=resolveSolidFillToken(root,subst);
    if(selectedRootPaintToken!==undefined)rootSpec.solidFillCompositionToken=selectedRootPaintToken;
    recordNativePartOrigin(rootSpec, root, subst);
    // resolveTokens, not root.tokens: the root's tokensByProp overrides (v10
    // — per-size padding-inline/height on the owner's Button) resolve per
    // combo exactly like every child part's. Byte-neutral for contracts
    // without tokensByProp (resolveTokens returns the base map unchanged).
    const ctx = applyStyling(rootSpec, root, subst, rootTextCtx());
    const rootPaintTable=root.solidFillCompositionByCombination;
    if(rootPaintTable?.rows.some(row=>row.empty && rootPaintTable.props.every((prop,i)=>subst[prop]===row.values[i])))
      rootSpec.lits={...rootSpec.lits,fillClear:true};
    applyStylesWhenOpacity(rootSpec, root, contract, subst);
    boundFullBleedScrimRoot(rootSpec, root, subst, scrimNotes);
    // Round 5: parent aspect lowering + block-root width fact (see NodeSpec).
    applyChildAspect(rootSpec, root);
    if (
      root.declared?.['display'] === 'block' &&
      !rootSpec.fixedWidth &&
      rootSpec.lits?.width === undefined
    ) {
      rootSpec.blockRoot = true;
    }
    if (root.slot) {
      rootSpec.children = [rootContentSlot(root, rootSpec, contract, byId, ctx, subst)];
    } else if (root.icon && Object.keys(root.parts ?? {}).length === 0) {
      // FC-ROOT-ICON-NOT-EMITTED (Flowbite Spinner, 2026-08-14).
      //
      // A contract may promote the icon onto the ROOT itself — Flowbite's
      // Spinner is one `<svg>` and nothing else, so capture gives
      // `anatomy.root = { icon: {...}, parts: {} }`. This branch did not
      // exist: children came ONLY from `root.parts`, so the root's own icon
      // was silently dropped and the emitted spec was `children: []`. On
      // canvas that is a 32x1 empty box — measured, 40 variants of nothing,
      // while capture had scored the stem at 100.000% computed equality.
      //
      // The glyph is projected through partToSpecs exactly as a CHILD icon
      // part is: same iconSvg, same single-paint variable binding, same
      // icon.size intrinsic sizing. Nothing bespoke is invented here — the
      // root simply hosts the part it already declared. The root's own
      // tokens ride along so the glyph keeps its paint (Spinner's root
      // carries `color`, which IS the spinner's fill).
      //
      // The guard counts KEYS rather than testing `root.parts` for truth:
      // promotion writes `parts: {}` on a part-less root, and `{}` is truthy,
      // so a `!root.parts` guard never fires. Measured — the first cut of
      // this fix emitted `children: []` exactly as before.
      rootSpec.children = partToSpecs(
        'icon',
        { icon: root.icon, tokens: root.tokens, declared: root.declared } as Part,
        contract, byId, ctx, subst,
      );
    } else if (root.parts || hostsRootText) {
      // ROOT TEXT: the root's own text child comes FIRST (DOM order — the
      // text precedes the element children), then the parts; a root with
      // no parts hosts the text alone. Reversal applies to the whole list
      // (CSS row-reverse reverses the anonymous text box too). Byte-neutral
      // for every root without `text`.
      rootSpec.children = [
        ...rootTextSpecs(root, contract, byId, ctx, subst),
        ...orderedVariantParts(root, subst).flatMap(([childName, child]) =>
          partToSpecs(childName, child, contract, byId, ctx, subst),
        ),
      ];
      if (isReversed(root, subst)) rootSpec.children.reverse();
      centerStrokeGlyphsInHosts(rootSpec.children);
      applyStrokedPathParent(rootSpec, root, subst);
      stampGridCells(rootSpec, root, subst); // A2 grid — see stampGridCells
    } else if (textProp && !textOutOfBoxOn(root as Part, subst)) {
      // MINT ROUND (2026-08-25): a bound root label is withheld on the
      // combos where the MEASURED text-indent laid the first line outside
      // the box — the same discipline as rootTextSpecs (Part.textOutOfBox).
      // ANTD EXAM (heal loop): a root whose label is a NON-children text prop
      // is an <input> drawing its placeholder — text starts at the padding
      // edge (antd `text-align: start`), it is never centred like a Button.
      if (textProp.bindings.code.prop !== 'children' && rootSpec.layout && rootSpec.layout.primary === 'CENTER') rootSpec.layout = { ...rootSpec.layout, primary: 'MIN' };
      // RC7: when that label IS the placeholder it takes PLACEHOLDER ink.
      const ph = rootPlaceholderLabel(root, contract, ctx, rootSpec, textProp, label);
      rootSpec.children = ph.length > 0 ? ph : [
        {
          type: 'text',
          name: 'label',
          characters: label,
          fontSize: ctx.fontSize ?? 16,
          fontStyle: figmaFaceStyle(ctx),
          ...textIdentity(ctx),
          textFill: ctx.textFill,
          ...(ctx.lineHeight !== undefined ? { lineHeight: ctx.lineHeight } : {}),
          ...textExtras(ctx),
          contentProp: textProp.bindings.figma.property,
        },
      ];
    } else if (rootIsTextControl && !root.parts) {
      // RC7: a root that IS the control with NO text prop (shadcn's Input)
      // drew nothing at all — no branch above claims it. It draws its
      // MOUNTED placeholder string, in placeholder ink; where the contract
      // carries no string the gap is NAMED and nothing is invented.
      //
      // CENSUS (shadcn.input, merged in): the leaf text control is an
      // <input> — its text starts at the padding edge exactly as the
      // textProp branch above insists, never centred like a Button. Without
      // this the placeholder RC7 now draws would be centred in the field.
      // The census branch reached the same line from the other side (it
      // drew an EMPTY placeholder to reserve the line box; RC7's version
      // supersedes that by drawing the REAL mounted string, so only the
      // alignment fact survives the merge).
      if (rootSpec.layout && rootSpec.layout.primary === 'CENTER') rootSpec.layout = { ...rootSpec.layout, primary: 'MIN' };
      rootSpec.children = rootPlaceholderLabel(root, contract, ctx, rootSpec, undefined, label);
    }
    const collectStyles = (s: NodeSpec) => {
      if (s.fontStyle) fontStyles.add(s.fontStyle);
      (s.children ?? []).forEach(collectStyles);
    };
    collectStyles(rootSpec);
    variants.push({ name: rootSpec.name, row, col, spec: rootSpec });
  }

  // bindings.figma.statePreviews: compile the canvas-only "State" preview variants.
  // Bounded explosion: only the PRIMARY enum axis (the one whose tokens the
  // state overrides substitute; the first axis when overrides are variant-
  // independent) is multiplied — every other axis sits at its default.
  // Button (4 variants × 3 sizes, 3 states): 12 base + 4×3 = 24, not 48.
  const stateVariants: VariantSpec[] = [];
  let statePreviewAxis: ComponentData['statePreviewAxis'];
  if (contract.bindings?.figma?.statePreviews && contract.states.length > 0) {
    const overrides = root.states ?? {};
    const substProps = statePreviewSubstProps(contract); // validated: ≤1
    const primaryIdx = Math.max(0, axes.findIndex((a) => substProps.includes(a.prop.name)));
    const primary = axes[primaryIdx] as (typeof axes)[number] | undefined;
    const primaryValues = primary ? primary.values : [null];
    // The descriptor is written from the SAME primaryIdx/values[0] rule the
    // loop below draws with, so the two can never disagree.
    const figmaLabel = (a: (typeof axes)[number], value: string | null) => axisLabel(a.prop, value);
    statePreviewAxis = {
      axis: STATE_PREVIEW_PROPERTY,
      default: STATE_PREVIEW_DEFAULT,
      states: contract.states.map((s) => statePreviewLabel(s)),
      ...(contract.bindings.figma.statePreviewRows ? {rows:contract.bindings.figma.statePreviewRows.map(row=>Object.fromEntries([[STATE_PREVIEW_PROPERTY,statePreviewLabel(row.state)],...axes.map(a=>[a.prop.bindings.figma.property,figmaLabel(a,row.props[a.prop.name]===null?null:String(row.props[a.prop.name]))])]))} : {}),
      primary: primary?.prop.bindings.figma.property ?? null,
      pinned: Object.fromEntries(
        axes
          .filter((_, i) => i !== primaryIdx || !primary)
          .map((a) => [a.prop.bindings.figma.property, figmaLabel(a, a.values[0]!)]),
      ),
    };
    // Base grid columns = ordered cartesian of axes 1..n; preview variants
    // occupy appended columns so the grid never collides.
    const baseColsN = axes.slice(1).reduce((n, a) => n * a.values.length, 1);
    for (let si = 0; si < contract.states.length; si++) {
      const stateName = contract.states[si];
      const explicitRows=contract.bindings.figma.statePreviewRows?.filter(row=>row.state===stateName);
      for (let pi = 0; pi < (explicitRows?.length ?? primaryValues.length); pi++) {
        const subst: Record<string, string> = {};
        const nameParts: string[] = [];
        for (let a = 0; a < axes.length; a++) {
          const { prop, values } = axes[a];
          const selected=explicitRows?.[pi].props[prop.name];
          const value = explicitRows ? (selected===null?null:String(selected)) : a === primaryIdx ? values[pi]! : values[0];
          if (value !== null) subst[prop.name] = value;
          nameParts.push(
            `${prop.bindings.figma.property}=${axisLabel(prop, value)}`,
          );
        }
        // Disabled previews drive the same Boolean input as the live component.
        if(stateName==='disabled'&&contract.props.some(p=>p.name==='disabled'&&p.type==='boolean'))subst.disabled='true';
        const previewName = withStateSegment(nameParts.join(', '), statePreviewLabel(stateName));
        const row = explicitRows ? pi : primaryIdx === 0 && primary ? pi : 0;
        const col =
          explicitRows || primaryIdx === 0 || !primary
            ? baseColsN + si
            : baseColsN + si * primaryValues.length + pi;
        const rootSpec: NodeSpec = {
          type: 'root',
          name: previewName,
          layout: layoutSpec(root, true, subst),
        };
        // Same resolveTokens rule as the base loop: per-combo tokensByProp
        // overrides apply BEFORE the state overrides layer on top.
        const baseCtx = applyStyling(rootSpec, root, subst, rootTextCtx());
        // v17 — the root's per-enum-value state bindings resolved for THIS
        // preview cell, layered over the single-ref state overrides.
        const byPropState: Record<string, string> = {};
        for (const e of root.statesByProp ?? []) {
          if (e.state !== stateName) continue;
          const v = subst[e.prop];
          if (v !== undefined) Object.assign(byPropState, e.map[v] ?? {});
        }
        const stateTokens = translateStateOverrides({ ...(overrides[stateName] ?? {}), ...byPropState });
        // The later state shorthand replaces every base-side width in CSS.
        // Retaining these literals would overwrite its native binding at
        // applyFrameSpec's tail and quietly redraw the resting border.
        if (stateTokens['border-width'] !== undefined) {
          if (rootSpec.lits) {
            delete rootSpec.lits.strokeSides;
            delete rootSpec.lits.strokeWeight;
          }
          for (const field of ['strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight']) {
            if (rootSpec.bindings) delete rootSpec.bindings[field];
          }
        }
        const ctx = applyTokens(
          rootSpec,
          stateTokens,
          subst,
          baseCtx,
          root.hugsBelowMaxWidth,
        );
        const outlineStateTokens={...resolveTokens(root,subst),...stateTokens};
        for(const channel of ['outline-width','outline-color'])if(stateTokens[channel+':outline-preview']!==undefined)outlineStateTokens[channel]=stateTokens[channel+':outline-preview'];
        applyOutlineOffset(rootSpec,outlineStateTokens,resolveLiterals(root,subst),subst);
        applyStylesWhenOpacity(rootSpec, root, contract, subst);
        boundFullBleedScrimRoot(rootSpec, root, subst, scrimNotes);
        // Round 5: same parent-aspect + block-root facts as the base loop.
        applyChildAspect(rootSpec, root);
        if (
          root.declared?.['display'] === 'block' &&
          !rootSpec.fixedWidth &&
          rootSpec.lits?.width === undefined
        ) {
          rootSpec.blockRoot = true;
        }
        if (root.slot) {
          rootSpec.children = [rootContentSlot(root, rootSpec, contract, byId, ctx, subst)];
        } else if (root.parts || hostsRootText) {
          // v13: part-level state overrides apply INSIDE the preview variant
          // (withPartStateOverrides) — the State=Disabled cell draws the
          // disabled label color, mirroring .root:disabled .label on the CSS
          // surfaces.
          const stateParts = withPartStateOverrides(root.parts ?? {}, stateName, subst);
          // ROOT TEXT — the same text-first rule as the base loop; the
          // state's root overrides already ride `ctx`, so the text child
          // draws the state's ink.
          rootSpec.children = [
            ...rootTextSpecs(root, contract, byId, ctx, subst),
            ...orderedVariantParts({...root,parts:stateParts}, subst).flatMap(([childName, child]) =>
              partToSpecs(childName, child, contract, byId, ctx, subst),
            ),
          ];
          if (isReversed(root, subst)) rootSpec.children.reverse();
          centerStrokeGlyphsInHosts(rootSpec.children);
      applyStrokedPathParent(rootSpec, root, subst);
          stampGridCells(rootSpec, root, subst); // A2 grid — see stampGridCells
        } else if (textProp && !textOutOfBoxOn(root as Part, subst)) {
          // MINT ROUND (2026-08-25): the state-preview twin of the withheld
          // out-of-box label — same Part.textOutOfBox discipline as the base
          // loop above.
          // RC7: the state-preview twin of the base branch — a preview cell
          // whose disabled plane repaints the placeholder must repaint the
          // PLACEHOLDER ink, not the value ink.
          const ph = rootPlaceholderLabel(root, contract, ctx, rootSpec, textProp, label);
          rootSpec.children = ph.length > 0 ? ph : [
            {
              type: 'text',
              name: 'label',
              characters: label,
              fontSize: ctx.fontSize ?? 16,
              fontStyle: figmaFaceStyle(ctx),
              ...textIdentity(ctx),
              textFill: ctx.textFill,
              ...(ctx.lineHeight !== undefined ? { lineHeight: ctx.lineHeight } : {}),
              ...textExtras(ctx),
              contentProp: textProp.bindings.figma.property,
            },
          ];
        } else if (rootIsTextControl && !root.parts) {
          // The leaf-text-control line box, in the preview loop too — the
          // census's state cells (State=Active / Focus Visible) are drawn
          // here, and they collapsed to the same 288x8 sliver.
          if (rootSpec.layout && rootSpec.layout.primary === 'CENTER') rootSpec.layout = { ...rootSpec.layout, primary: 'MIN' };
          rootSpec.children = rootPlaceholderLabel(root, contract, ctx, rootSpec, undefined, label);
        }
        const collectStyles = (s: NodeSpec) => {
          if (s.fontStyle) fontStyles.add(s.fontStyle);
          (s.children ?? []).forEach(collectStyles);
        };
        collectStyles(rootSpec);
        stateVariants.push({ name: rootSpec.name, row, col, spec: rootSpec });
      }
    }
  }

  // PROTOTYPE WIRING (this round): pair every base State=Default variant that
  // HAS a hover/active twin with that twin. Derived from the preview names by
  // the ONE shared pairing rule (baseTwinName / withStateSegment) — the same
  // rule the runtime's withStateAxis applies when it renames base variants.
  //
  // COVERAGE LIMIT, RECEIPTED: preview variants pin every non-primary axis to
  // values[0] (see the bounded-explosion loop above), so ONLY base variants
  // whose non-primary axes sit at their defaults get a twin — and therefore a
  // reaction. Every other base variant (MUI Button Size=Small/Large, every
  // Color≠the-primary-axis cell) carries ZERO reactions BY CONSTRUCTION. That
  // is a named exclusion, not a silent skip: the plugin-engine gate asserts
  // the off-default cells are empty, and the emitted script's stateReactions
  // list is the human-readable receipt of exactly which cells are wired.
  //
  // Standalone COMPONENT contracts are skipped by name: a contract with state
  // previews always has ≥2 compiled variants, so `isSet` is true below and a
  // non-set can never reach the wiring (asserted by the isSet guard).
  const stateReactions: StateReaction[] = [];
  if (stateVariants.length > 0) {
    const previewNames = new Set(stateVariants.map((v) => v.name));
    const seenBase = new Set<string>();
    for (const sv of stateVariants) {
      const from = baseTwinName(sv.name);
      if (from === null || seenBase.has(from)) continue;
      seenBase.add(from);
      const axisPart = from === `${STATE_PREVIEW_PROPERTY}=${STATE_PREVIEW_DEFAULT}`
        ? ''
        : from.slice(0, from.length - `, ${STATE_PREVIEW_PROPERTY}=${STATE_PREVIEW_DEFAULT}`.length);
      for (const { state, trigger } of STATE_REACTION_TRIGGERS) {
        if (!contract.states.includes(state)) continue;
        const to = withStateSegment(axisPart, statePreviewLabel(state));
        if (!previewNames.has(to)) continue;
        stateReactions.push({ from, trigger, to });
      }
    }
  }

  // Caller text remains native and editable inside the instance slot, but it
  // cannot reference the enclosing component's property. Lower that boundary
  // before classifying unbound properties so no inert parent TEXT control is
  // minted for content represented directly on the canvas.
  lowerNativeCallerContentSpecs([...variants, ...stateVariants]);

  // Text props bound to a text node somewhere in the compiled specs.
  const boundTextProps = new Set<string>();
  const collectBound = (s: NodeSpec) => {
    if (s.contentProp) boundTextProps.add(s.contentProp);
    if (s.callerContentProp) boundTextProps.add(s.callerContentProp);
    (s.children ?? []).forEach(collectBound);
  };
  variants.forEach((v) => collectBound(v.spec));
  const textOnlyProps = contract.props
    .filter(
      (p) =>
        (p.type === 'text' || p.type === 'number') &&
        // ROUND 3: kind NONE carries NO property name — declaring one here
        // would mint a Figma property literally named "undefined". Such a
        // prop is code-only by construction (a promoted raw-override label).
        p.bindings.figma.kind !== 'NONE' &&
        !boundTextProps.has(p.bindings.figma.property!),
    )
    .map((p) => ({
      property: p.bindings.figma.property!,
      default:
        typeof p.default === 'string' ? p.default : typeof p.default === 'number' ? String(p.default) : '',
    }));

  // THE NAMED RECEIPT (2026-08-22). Every code-only fact this function
  // learns about lands in `facts` — declared-not-drawn channels, gradient /
  // shadow grammar misses, channel misses, root margins, events, meters,
  // scrim bounding, preview-only washes — and leaves as
  // `ComponentData.codeOnlyFacts` (sorted, duplicate-free). Until this round
  // the lists below were Sets of strings whose ONLY consumer was `.size`,
  // feeding one trailing `†`: 279 channel misses and 19 declared facts on
  // the eight Flowbite contracts collapsed to 8 bare daggers, and nothing a
  // designer could open named a single one of them.
  const backgroundLowering=new Map<Part,boolean[]>();
  const imageLowering=new Map<Part,boolean[]>();
  const lowerBackground=(spec:NodeSpec) => {
    (spec.children??[]).forEach(lowerBackground);
    const part=nativePartOrigins.get(spec);
    if(part)imageLowering.set(part,[...imageLowering.get(part)??[],!!spec.imagePaint]);
    if(part?.declared?.['background-clip']!=='padding-box')return;
    // @lower emit.padding-box-background-plane
    const lowered=lowerPaddingBoxBackground(spec,name=>{
      try{return pxOrNull(resolveLiteral(name.split('/').join('.')))??undefined;}catch{return undefined;}
    });
    backgroundLowering.set(part,[...backgroundLowering.get(part)??[],lowered]);
  };
  variants.forEach(v=>lowerBackground(v.spec));
  const qualifyLiteralTextBoxes=(spec:NodeSpec)=>{const box=nativeLiteralTextBox(spec);if(box)spec.literalTextBox=box;spec.children?.forEach(qualifyLiteralTextBoxes);};
  [...variants,...stateVariants].forEach(v=>qualifyLiteralTextBoxes(v.spec));
  const verifyImageTarget=(spec:NodeSpec)=>{if(spec.imageTarget&&(!spec.imagePaint||spec.type!=='frame'))throw Error('native-image-target-original-unqualified');spec.children?.forEach(verifyImageTarget);};
  variants.forEach(v=>verifyImageTarget(v.spec));
  {
    for(const {part} of walkAnatomy(contract))if(part.component && (part.solidFillCompositionToken || part.solidFillCompositionByCombination?.rows.some(row=>row.token))){
      const root=byId.get(part.component.id)?.anatomy.root;
      const cells=part.solidFillCompositionByCombination?.rows ?? [{paint:part.solidFillComposition,token:part.solidFillCompositionToken,empty:false}];
      if(!root?.instanceRootInputs?.includes('background-color') || root.solidFillComposition || root.solidFillCompositionByCombination ||
          cells.some(cell=>cell.empty || !cell.token || cell.paint?.blendMode!=='NORMAL'))
        throw Error('bound-instance-paint-native-unqualified');
    }
    for(const {part} of walkAnatomy(contract))if(part.solidFillCompositionSourceBinding && !part.solidFillCompositionToken)
      throw Error('bound-paint-source-token-missing');
    for(const {part} of walkAnatomy(contract)){
      const planned=solidFillPartBindingPlan(part);if(!planned)continue;
      if(permit===boundPaintPermit)for(const [path,leaf] of flatten(planned.tokens)){
        if(canonicalJson(primitives.get(path))!==canonicalJson(leaf)||semantic.has(path)||light.has(path)||dark.has(path)||
          [...brandModes.values()].some(tree=>tree.has(path)))throw Error('bound-paint-source-token-graph-disagreement');
      }
    }
    const carry=(spec:NodeSpec)=>{
      const part=nativePartOrigins.get(spec),path=spec.solidFillCompositionToken??part?.solidFillCompositionToken;
      if(path!==undefined){
        if(!['root','frame'].includes(spec.type)||!spec.solidFillComposition||spec.layout?.mode==='GRID'||
          !/^[a-z0-9-]+(?:\.[a-z0-9-]+)*$/i.test(path))
          throw Error('bound-paint-compiled-owner-unqualified');
        const color=parseCssColor(String(resolveLiteral(path))),paint=spec.solidFillComposition;
        if(!color||['r','g','b'].some(k=>Math.fround(color[k as 'r'|'g'|'b'])!==paint.color[k as 'r'|'g'|'b'])||
          Math.fround(color.a??1)!==paint.opacity)throw Error('bound-paint-token-value-disagreement');
        spec.solidFillCompositionToken=path;
      }
      (spec.children??[]).forEach(carry);
    };
    [...variants,...stateVariants].forEach(v=>carry(v.spec));
  }

  const facts: CodeOnlyFactObservation[] = [];
  if (contract.selection) facts.push({
    part: contract.selection.itemPart, variant: '', kind: 'event', channel: contract.selection.bindings.code.prop,
    value: JSON.stringify(contract.selection),
    reason: 'selection keyboard, focus and callbacks execute in React; the canvas draws finite enum states from the observed sample; bounded recapture restores retained relationships only after checking native identities and appearances; it does not observe interaction',
  });
  for (const { name: partName, part } of walkAnatomy(contract)) {
    if (part.slot?.collapseWhenEmpty) facts.push({
      part: partName, variant: '', kind: 'declared', channel: 'slot.collapseWhenEmpty', value: 'true',
      reason: 'the writer resolves empty-slot visibility for each default or caller snapshot; later manual canvas content changes need regeneration to recompute it; React recomputes on each render',
    });
    if (part.repeat?.keyField !== undefined) facts.push({
      part: partName, variant: '', kind: 'declared', channel: 'repeat.keyField', value: part.repeat.keyField,
      reason: 'stable collection identity is code metadata; the canvas draws the observed sample; explicit selection identities can return after validation, while other repeats do not reconstruct these keys',
    });
  }
  // v15 (S4): declared-not-drawn facts. 'draw'-verdict base facts render
  // natively and need no receipt; state-plane declared facts are always
  // code-only (state previews do not draw declared facts yet — a named limit).
  for (const { name: partName, part } of walkAnatomy(contract)) {
    const note = (channel: string, value: string, state?: string) => {
      if(channel==='background-clip'&&!state&&value==='padding-box'&&backgroundLowering.get(part)?.every(Boolean))return;
      const reg = DECLARED_CHANNELS[channel];
      // R8 (2026-08-22): a channel the registry does not know used to
      // `return` here — "refused upstream by validateContract" — which is
      // true only on the paths that validate first. A compile reached any
      // other way dropped the declared fact in silence. Name it: nothing
      // draws it and no registry note describes it.
      if (!reg) {
        facts.push({
          part: partName,
          variant: '',
          kind: 'declared',
          channel,
          value,
          reason: state
            ? `declared for the ${state} state on a channel outside the DECLARED_CHANNELS registry — nothing draws it and no registry note describes it (validateContract refuses it by name; named here so an unvalidated compile can never drop it in silence)`
            : 'declared channel outside the DECLARED_CHANNELS registry — nothing draws it and no registry note describes it (validateContract refuses it by name; named here so an unvalidated compile can never drop it in silence)',
        });
        return;
      }
      // channelDraws owns the per-value exceptions (drawExcept) that used to
      // be spelled out here — overflow-x/y auto|scroll annotate while
      // hidden|clip draw, and text-decoration-line/overline annotates.
      if(!state&&['background-size','background-position','background-repeat'].includes(channel)&&imageLowering.get(part)?.every(Boolean))return;
      const drawn = channelDraws(channel, value) && !state;
      if (drawn) return;
      // Part D (owner directive, 2026-07-19): the annotation COPY does not
      // land on the canvas as description text — it rides the receipt.
      facts.push({
        part: partName,
        variant: '',
        kind: 'declared',
        channel,
        value,
        reason: state
          ? `declared for the ${state} state — state previews do not draw declared facts (a named limit)`
          : reg.canvas === 'draw'
            ? `declared value outside the canvas grammar for this channel — ${reg.note}`
            : reg.note,
      });
    };
    for (const [ch, v] of Object.entries(part.declared ?? {})) note(ch, v);
    for (const [state, m] of Object.entries(part.declaredStates ?? {})) {
      for (const [ch, v] of Object.entries(m)) note(ch, v, state);
    }
  }
  // FC-EMIT-ROOT-MARGIN-SILENT: applyMarginBox wraps a CHILD inside a parent
  // auto-layout. The variant ROOT is the COMPONENT itself — a SET cannot
  // wrap it — so compiled root margins were a runtime no-op (HelperText
  // margin-top 8px sat on every variant spec and nothing drew it). Name
  // the drop and strip the field so the plugin never carries a silent miss.
  const refuseRootMargins = (spec: NodeSpec) => {
    const m = spec.margins;
    if (!m) return;
    const sides = (['top', 'right', 'bottom', 'left'] as const).filter((s) => m[s]);
    if (sides.length === 0) return;
    miss(
      spec,
      sides.map((s) => `margin-${s}`).join('/'),
      'root margins have no parent auto-layout to wrap — a COMPONENT_SET child is the component itself, so residual root margin is not canvas-drawable (FC-EMIT-ROOT-MARGIN-SILENT)',
      sides.map((s) => `${m[s]}px`).join('/'),
    );
    delete spec.margins;
    delete spec.marginVars;
  };
  for (const v of variants) refuseRootMargins(v.spec);
  for (const v of stateVariants) refuseRootMargins(v.spec);
  // Gradient / shadow misses: collected off the compiled specs into the
  // receipt and STRIPPED from the emitted JSON — never a silent drop, never
  // emitted noise.
  // SILENT-LOSS ROUND (task #33, fix 3): channel misses ride the SAME
  // collection path as the gradient/shadow misses this file already had —
  // one "I had a value and could not draw it" mechanism, not three.
  // `variant` is the compiled variant's name; the root spec is NAMED after
  // its variant, so the part is re-spelled `root` there and every other node
  // keeps its part name — the same spelling the declared facts use.
  const stripMisses = (spec: NodeSpec, variant: string, part = spec.name) => {
    if (spec.gradientMiss !== undefined) {
      facts.push({
        part,
        variant,
        kind: 'gradient',
        channel: 'background-image',
        value: spec.gradientMiss,
        reason: 'did not parse as a linear gradient (radial / conic / foreign grammar) — Figma lowers linear-gradient stacks only',
      });
      delete spec.gradientMiss;
    }
    if (spec.shadowMiss !== undefined) {
      facts.push({
        part,
        variant,
        kind: 'shadow',
        channel: 'box-shadow',
        value: spec.shadowMiss,
        reason: 'parsed neither as a single drop shadow nor as an effect stack — inexpressible / foreign shadow grammar',
      });
      delete spec.shadowMiss;
    }
    if (spec.channelMiss !== undefined) {
      for (const seed of spec.channelMiss) facts.push({ part, variant, kind: 'channel', ...seed });
      delete spec.channelMiss;
    }
    // D5: compile-side flag only — the bounding already happened on the box.
    delete spec.scrimBounded;
    (spec.children ?? []).forEach((child) => stripMisses(child, variant));
  };
  for (const v of variants) stripMisses(v.spec, v.name, 'root');
  for (const v of stateVariants) stripMisses(v.spec, v.name, 'root');
  // Round 5d: sibling-margin → itemSpacing lowering (then marginVars strip —
  // compile-side only, never serialized).
  const overlap = input.conventions?.has('negative-sibling-margin-as-gap') ?? false;
  for (const v of variants) lowerMarginGaps(v.spec, overlap);
  for (const v of stateVariants) lowerMarginGaps(v.spec, overlap);
  if (input.conventions?.has('hugging-space-between-packs')) for (const v of [...variants, ...stateVariants]) packHuggingSpaceBetween(v.spec);
  const stripMarginVars = (s: NodeSpec) => {
    delete s.marginVars;
    (s.children ?? []).forEach(stripMarginVars);
  };
  for (const v of variants) stripMarginVars(v.spec);
  for (const v of stateVariants) stripMarginVars(v.spec);
  // Resolve only explicit OUTSIDE border boxes after the actual variant and
  // state overrides. Missing CSS sides are uniform-width or zero, never a
  // fresh/stale native stroke weight. Expand the uniform binding per side so
  // its later write cannot erase an explicit side, and keep bound sides free
  // of literal tail writes. Existing outline/inside paths are untouched.
  const completeOutsideStrokeSides = (spec: NodeSpec): void => {
    spec.children?.forEach(completeOutsideStrokeSides);
    if (!outsideBorderSpecs.has(spec)) return;
    const uniformBinding = spec.bindings?.strokeWeight;
    const uniformLiteral = spec.lits?.strokeWeight;
    const li = spec.lits ??= {};
    const widths = li.strokeSides ??= {};
    for (const side of ['top', 'right', 'bottom', 'left'] as const) {
      const field = `stroke${side[0].toUpperCase()}${side.slice(1)}Weight`;
      if (spec.bindings?.[field] !== undefined) {
        delete widths[side];
      } else if (widths[side] === undefined) {
        if (uniformBinding !== undefined) {
          (spec.bindings ??= {})[field] = uniformBinding;
        } else widths[side] = uniformLiteral ?? 0;
      }
    }
    delete li.strokeWeight;
    if (spec.bindings) delete spec.bindings.strokeWeight;
  };
  for (const v of [...variants, ...stateVariants]) completeOutsideStrokeSides(v.spec);
  // A zero-blur inset ring is paint, not layout. Native frame inner shadows
  // can disappear with transparent fills / visible overflow. An inside stroke
  // is equivalent when every existing border side is explicitly zero. Keep
  // other shadow stacks and competing strokes on their existing path.
  const lowerInsetRing = (spec: NodeSpec): void => {
    spec.children?.forEach(lowerInsetRing);
    const effect = spec.effectStack?.length === 1 ? spec.effectStack[0] : undefined;
    if (!['root', 'frame'].includes(spec.type) || !effect?.inner || effect.x !== 0 || effect.y !== 0 ||
        effect.radius !== 0 || !Number.isFinite(effect.spread) || effect.spread! <= 0 ||
        spec.strokeOutside || spec.dashPattern?.length) return;
    const zero = (value: unknown) => value === 0 || typeof value === 'string' && /^0(?:\.0+)?(?:px|rem|em)?$/.test(value.trim());
    const zeroBinding = (field: string) => {
      const name = spec.bindings?.[field];
      return name !== undefined && zero(resolveLiteral(name.split('/').join('.')));
    };
    // Convention inset-ring-absent-border-zero: a part with no border fact at all (its 0 px widths dropped as the browser's
    // default) has no border for the ring to compete with, so it counts as zero on every side.
    const noBorder = input.conventions?.has('inset-ring-absent-border-zero') === true && !spec.stroke && spec.lits?.strokeColor === undefined &&
      spec.lits?.strokeWeight === undefined && spec.lits?.strokeSides === undefined &&
      !['strokeWeight', 'strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight'].some(field => spec.bindings?.[field] !== undefined);
    const zeroSides = noBorder || ['top', 'right', 'bottom', 'left'].every(side => {
      const field = `stroke${side[0].toUpperCase()}${side.slice(1)}Weight`;
      const literal = spec.lits?.strokeSides?.[side as 'top' | 'right' | 'bottom' | 'left'];
      if (literal !== undefined) return literal === 0;
      if (spec.bindings?.[field]) return zeroBinding(field);
      if (spec.lits?.strokeWeight !== undefined) return spec.lits.strokeWeight === 0;
      return zeroBinding('strokeWeight');
    });
    if (['root', 'frame'].includes(spec.type) && effect?.inner && effect.x === 0 && effect.y === 0 &&
        effect.radius === 0 && Number.isFinite(effect.spread) && effect.spread! > 0 &&
        !spec.strokeOutside && !spec.dashPattern?.length && zeroSides) {
      delete spec.stroke;
      for (const field of ['strokeWeight', 'strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight'])
        if (spec.bindings) delete spec.bindings[field];
      spec.lits = { ...spec.lits, strokeWeight: effect.spread!, strokeColor: { ...effect.color } };
      delete spec.lits.strokeSides;
      spec.strokesIncludedInLayout = false;
      spec.insetRingStroke = true;
      spec.effectStack = [];
    }
  };
  for (const v of [...variants, ...stateVariants]) lowerInsetRing(v.spec);
  // FILL is a compile-time decision (see annotateFillW) — runs LAST so it
  // sees the final spec shape (after margin lowering / miss stripping).
  for (const v of [...variants, ...stateVariants]) boxCrossCenter(v.spec);
  // @lower emit.svg-box-snapped-as-painted
  if (input.conventions?.has('svg-box-snapped-as-painted')) { const mark = (s: NodeSpec): void => { if (s.type === 'svg') s.paintSnap = true; (s.children ?? []).forEach(mark); };
    for (const v of [...variants, ...stateVariants]) mark(v.spec); }
  if (input.conventions?.has('line-break-alone-draws-empty-line')) for (const v of [...variants, ...stateVariants]) lowerLineBreaks(v.spec);
  for (const v of variants) annotateFillW(v.spec, `${contract.id}, ${v.name}`, byId);
  for (const v of stateVariants) annotateFillW(v.spec, `${contract.id}, ${v.name}`, byId);
  // ANTD EXAM (S6, 2026-08-23) — THE MARGIN BOX HAS A SILENT EXIT. The
  // runtime's applyMarginBox returns without a word when the child is
  // FILL-sized, grows, or is out of flow (overlay / inset / absolute): a
  // wrapper around a FILL child would break the fill, so the residual margin
  // is simply not drawn. Measured on the conformance case
  // `antd-empty-margin-only-parts` (antd Switch's inner-checked/unchecked
  // spans): `margin-left: 24px` on a display:block child of a vertical stack
  // compiled to fillW, the margin box was skipped, and the canvas round trip
  // reported SILENT — the contract carried the token, the dump carried no
  // trace, and none of the three code-only facts was this one. FILL is
  // decided just above (annotateFillW runs last), so this is the first point
  // the compile can know the runtime will skip; name every residual side as
  // a channel miss and strip the dead field, exactly as refuseRootMargins
  // does for the root.
  const refuseSkippedMargins = (spec: NodeSpec, variant: string) => {
    for (const child of spec.children ?? []) {
      const m = child.margins;
      if (m) {
        const sides = (['top', 'right', 'bottom', 'left'] as const).filter((s) => m[s]);
        // The fourth exit is the one the exam found: an EMPTY in-flow frame
        // takes the parent's height (layoutSizingVertical FILL — the #60
        // runtime default, so a ProgressBar indicator never inherits Figma's
        // 100×100 createFrame box), and applyMarginBox tests EITHER axis.
        const emptyRuntimeSized =
          child.type === 'frame' && (child.children?.length ?? 0) === 0 &&
          !child.fixedHeight && child.lits?.height === undefined && !child.shape;
        const why = child.overlay || child.insetOverlay || child.absolute
          ? 'an out-of-flow child (overlay / inset / absolute) keeps its own placement lowering'
          : child.grow || child.widthFill
            ? 'a growing child (flex-grow → layoutGrow) cannot be wrapped without breaking the grow'
            : child.fillW
              ? 'a FILL-sized child cannot be wrapped in a margin box without breaking the fill'
              : emptyRuntimeSized
                ? 'an EMPTY in-flow box takes the parent height (layoutSizingVertical FILL, the #60 runtime default) and a FILL-sized child cannot be wrapped'
                : null;
        // Convention filled-child-keeps-margin-box: an in-flow child that grows or fills, with no negative margin, keeps
        // its margin box; the box takes the child's FILL and the child fills it (applyMarginBox, marginBoxFills).
        const keepsBox = input.conventions?.has('filled-child-keeps-margin-box') && !!why && !(child.overlay || child.insetOverlay || child.absolute) &&
          !emptyRuntimeSized && sides.every((s) => m[s]! > 0);
        if (keepsBox) child.marginBoxFills = true;
        // @lower emit.margin-box-skipped-refused
        if (sides.length > 0 && why && !keepsBox) {
          facts.push({
            part: child.name,
            variant,
            kind: 'channel',
            channel: sides.map((s) => `margin-${s}`).join('/'),
            value: sides.map((s) => `${m[s]}px`).join('/'),
            reason: `the margin-box wrapper is skipped — ${why}; the residual margin is not canvas-drawable (FC-EMIT-MARGIN-BOX-SKIPPED)`,
          });
          delete child.margins;
        }
      }
      refuseSkippedMargins(child, variant);
    }
  };
  for (const v of variants) refuseSkippedMargins(v.spec, v.name);
  for (const v of stateVariants) refuseSkippedMargins(v.spec, v.name);
  // Meter parts are runtime-sized (the canvas shows the defaults' fraction;
  // height follows the track) — a code-only fact like the rest.
  for (const { name: partName, part } of walkAnatomy(contract)) {
    if (!part.meter) continue;
    facts.push({
      part: partName,
      variant: '',
      kind: 'meter',
      channel: 'meter',
      value: '',
      reason: "runtime-sized — the canvas shows the defaults' fraction and the height follows the track",
    });
  }
  // ANTD EXAM (W4): capture-side receipts the CONTRACT carries (Part.codeOnly)
  // — state-plane facts the computed capture observed and the grammar refused
  // (a nested part's focus-visible outline-width; a state delta outside every
  // mintable kind). Repeated here verbatim so the bundle, the plugin report
  // and the set's plugin data name them; nothing draws them.
  for (const { name: partName, part } of walkAnatomy(contract)) {
    for (const c of part.codeOnly ?? []) {
      facts.push({
        part: partName,
        variant: '',
        kind: 'capture',
        channel: c.state ? `${c.channel} [${c.state}]` : c.channel,
        value: c.value,
        reason: `observed by the computed capture and refused by the contract grammar — ${c.reason}`,
      });
    }
  }
  // ANTD EXAM (S1 third half, 2026-08-23) — THE UNDRAWN STATE PLANE. A
  // contract whose parts carry STATE token bindings (root.states.focus-visible
  // .outline-width …) draws them on the canvas only as State preview cells,
  // and those exist only when bindings.figma.statePreviews is on (promote's
  // referee probe turns it on where it can; an explicit reviewed `false` or a
  // refusal leaves it off). With previews off the whole state plane is
  // simply not built — measured on the conformance fixture (which never
  // promotes): the focus ring's three carried channels vanished from the
  // dump and the round trip reported SILENT, because the only receipts on
  // the set were about the REST plane. Name every state-bound channel the
  // undrawn plane holds.
  // ANTD EXAM (Badge / Tag, 2026-08-23) — THE UNSET PLANE. A DEFAULTLESS enum
  // axis (antd's Tag `color`, Badge `color`, Input `status`; Carbon's `size`,
  // Altitude's `variant`, Polaris's `tone`) renders the library's OWN default
  // when the prop is absent — antd's red count badge, its neutral grey tag —
  // and the capture measured that plane as the set's BASE (its tokens ride
  // `tokens`; the enum values ride tokensByProp). The canvas enumerates
  // VARIANT cells from the enum values only, so the unset rendering — usually
  // the most recognisable one — has no cell, and the round trip proposes the
  // first enum value as the default. Measured on the scratch-file dump:
  // Badge came back `Color: Blue|Green|Purple, default Blue` with the red
  // badge nowhere and nothing naming it. One fact per defaultless axis.
  for (const p of contract.props) {
    // @lower emit.state-unset-plane-undrawn
    if (!isEnum(p) || p.default !== undefined || p.bindings.figma.kind !== 'VARIANT' || p.bindings.figma.unsetValue !== undefined) continue;
    facts.push({
      part: 'root',
      variant: '',
      kind: 'channel',
      channel: `${p.name} [unset]`,
      value: p.type.enum.join('|'),
      reason: `defaultless axis — the library's own rendering when "${p.name}" is absent (the capture's base plane, whose tokens ride the parts' base bindings) has no VARIANT cell: the set enumerates the ${p.type.enum.length} declared values only, and a proposal read back from the canvas will call "${p.type.enum[0]}" the default (FC-UNSET-PLANE-UNDRAWN)`,
    });
  }
  // @lower emit.state-plane-undrawn
  if (!contract.bindings?.figma?.statePreviews && contract.states.length > 0) {
    for (const { name: partName, part } of walkAnatomy(contract)) {
      for (const [state, m] of Object.entries(part.states ?? {})) {
        for (const [ch, ref] of Object.entries(m)) {
          facts.push({
            part: partName,
            variant: '',
            kind: 'channel',
            channel: `${ch} [${state}]`,
            value: ref,
            reason: `the ${state} plane is not drawn — bindings.figma.statePreviews is off (a reviewed decision or the referee's refusal), so no State preview cell exists to carry this state binding (FC-STATE-PLANE-UNDRAWN)`,
          });
        }
      }
    }
  }
  // Round 5: compiled facts the SYNC RUNTIME cannot apply natively — the
  // image-placeholder wash (raster content is runtime data), the block-root
  // width fact (no intrinsic width) — join the receipt, never a silent drop.
  // (Round 5d: margin channels left this list — they now apply on canvas as
  // itemSpacing or the margin-box wrapper.)
  const collectPreviewOnly = (s: NodeSpec, variant: string, part = s.name) => {
    if (s.imgPlaceholder === true) {
      facts.push({
        part,
        variant,
        kind: 'preview',
        channel: 'img',
        value: '',
        reason: 'raster content is runtime data — the canvas draws the standard image-placeholder wash unless the contract carries a fill',
      });
    }
    if (s.blockRoot === true) {
      facts.push({
        part,
        variant,
        kind: 'preview',
        channel: 'display',
        value: 'block',
        reason: 'a block root has no intrinsic width — the canvas draws a preview width, the code surface fills its container',
      });
    }
    (s.children ?? []).forEach((child) => collectPreviewOnly(child, variant));
  };
  for (const v of variants) collectPreviewOnly(v.spec, v.name, 'root');
  for (const v of stateVariants) collectPreviewOnly(v.spec, v.name, 'root');
  // Events: the canvas cannot run behaviour — the interaction surface is
  // code-only by construction (the schema's own words).
  for (const ev of contract.events ?? []) {
    facts.push({
      part: ev.trigger,
      variant: '',
      kind: 'event',
      channel: ev.name,
      value: ev.bindings.code.prop,
      reason: `fires when the ${ev.trigger} part is activated — the canvas cannot run behaviour, so the event stays a code-side callback${ev.toggles ? ` (toggles ${ev.toggles.prop} between ${ev.toggles.between.join(' / ')})` : ''}`,
    });
  }
  facts.push(...scrimNotes);
  const codeOnlyFacts = foldCodeOnlyFacts(facts, variants.length + stateVariants.length);
  // Part D (owner directive): the canvas CAPTION carries one trailing † —
  // with the count beside it now, pointing at where the names live.
  const hasCodeOnlyFacts = codeOnlyFacts.length > 0;

  if (nativeSource) {
    const identities = new Map<Part, NativeSourcePartIdentity>();
    for (const { path, part } of walkAnatomy(contract)) {
      const identity = nativeSource.parts.get(canonicalJson(path));
      if (!identity || identities.has(part)) throw new Error('NATIVE_SOURCE_CANDIDATE_PART_PAIRING_INVALID');
      identities.set(part, identity);
    }
    if (stateVariants.length || boolPropsData.length || textOnlyProps.length) {
      throw new Error('NATIVE_SOURCE_CANDIDATE_API_EXPANSION_REFUSED');
    }
    for (const variant of variants) {
      const seen = new Set<Part>();
      const pair = (spec: NodeSpec) => {
        const part = nativePartOrigins.get(spec);
        const identity = part && identities.get(part);
        const expectedType = identity?.kind === 'wrapper' ? 'frame' : identity?.kind;
        if (!part || !identity || seen.has(part) || spec.type !== expectedType ||
            spec.visibleProp || spec.slotOptional || spec.slotDefault?.length) {
          throw new Error('NATIVE_SOURCE_CANDIDATE_PART_PAIRING_INVALID');
        }
        seen.add(part);
        spec.nativeSourcePart = structuredClone(identity);
        if (identity.emptyMainVisible === false) spec.nativeSourceVisible = false;
        for (const child of spec.children ?? []) pair(child);
      };
      pair(variant.spec);
      if (seen.size !== identities.size) throw new Error('NATIVE_SOURCE_CANDIDATE_PART_COVERAGE_INVALID');
    }
  }

  // Contract offsets are CSS padding-edge coordinates. Synthetic paint and
  // SVG viewport planes already carry native coordinates and are excluded.
  const lowerAbsolute = (parent: NodeSpec) => {
    for (const child of parent.children ?? []) {
      const part = nativePartOrigins.get(child);
      const positioned = Boolean(part?.absolutePlacement || part?.absolutePlacementByCombination) || part?.declared?.position === 'absolute' ||
        part?.stylesWhen?.some(sw => sw.styles.position === 'absolute');
      if (!child.capturedAbsoluteGeometry && (child.absolute || child.insetOverlay) && positioned && child.shape?.kind !== 'stroked-path') {
        const insets = compiledBorderInsets(parent, name => {
          try { return pxOrNull(resolveLiteral(name.replaceAll('/', '.'))) ?? undefined; } catch { return undefined; }
        });
        lowerAbsoluteInsets(child, insets);
      }
      lowerAbsolute(child);
    }
  };
  [...variants, ...stateVariants].forEach(v => lowerAbsolute(v.spec));

  const fillRootSlot = [...variants, ...stateVariants].some(v => v.spec.rootFillWidth);
  if (fillRootSlot && ![...variants, ...stateVariants].every(v => v.spec.rootFillWidth))
    throw Error('FIGMA_ROOT_SLOT_FILL_WIDTH_VARIANCE_UNQUALIFIED');
  const data: ComponentData = {
    ...([...variants, ...stateVariants].some(v => specSome(v.spec, n => n.type === 'instance'))
      ? { nestedPropertyControls: 1 as const } : {}),
    ...(nativeSource ? {
      nativeSourceCandidate: {
        revision: nativeSource.revision,
        purpose: 'source-candidate-inspection' as const,
        acceptedContract: null,
      },
    } : {}),
    setName: contract.name,
    contractId: contract.id,
    version: contract.version,
    anchorKey: contract.bindings.figma.anchors.componentSetKey ?? null,
    // Part D (owner directive, 2026-07-19): the component description is ONE
    // short caption line — a name and a provenance pointer, nothing else.
    // The old paragraphs of capability-matrix copy (events, declared facts,
    // gradient misses, meter sizing) were meaningless to designers on the
    // canvas; the detailed facts ride `codeOnlyFacts` (stamped as plugin
    // data and listed in the plugin report). The single trailing dagger
    // marks that code-only facts exist, and says how many. Plugin-data
    // identity markers (ds_contracts/*) are machine identity and remain
    // untouched.
    description: `${contract.name} — generated from contract ${contract.id} v${contract.version}${hasCodeOnlyFacts ? ` † (${codeOnlyFacts.length} code-only facts — see plugin report)` : ''}`,
    ...(contract.documentationLinks && contract.documentationLinks.length > 0
      ? { documentationLinks: contract.documentationLinks.map((l) => ({ uri: l.uri })) }
      : {}),
    isSet: variants.length + stateVariants.length > 1 || contract.props.some(p => p.bindings.code.values !== undefined),
    ...(contract.selection ? {selectionApi: figmaSelectionApi(contract)} : {}),
    ...(contract.anatomy.root?.slot ? { rootSlot: contract.anatomy.root.declared?.display === 'block' && !contract.anatomy.root.layout
      ? { version: 4 as const, property: slotFigmaProperty(contract.anatomy.root.slot), display: 'block' as const, width: 'fill' as const }
      : fillRootSlot
      ? { version: 3 as const, property: slotFigmaProperty(contract.anatomy.root.slot), width: 'fill' as const, display: contract.anatomy.root.layout?.display ?? 'flex' }
      : contract.anatomy.root.layout?.display === 'grid'
      ? { version: 2 as const, property: slotFigmaProperty(contract.anatomy.root.slot), display: 'grid' as const }
      : { version: 1 as const, property: slotFigmaProperty(contract.anatomy.root.slot), ...(contract.anatomy.root.layout?.display === 'inline-flex' ? { display: 'inline-flex' as const } : {}) } } : {}),
    ...(codeValueAxes(contract) && !(input.conventions?.has("native-checkable-behavior") && checkableStamp(contract, byId)) ? { codeValueAxes: codeValueAxes(contract) } : {}),
    boolProps: boolPropsData,
    textProps: textOnlyProps,
    fontStyles: [...fontStyles],
    variants,
    ...(() => {
      const map: Record<string, string> = {};
      for (const p of contract.props ?? []) {
        const prop = p.bindings?.figma?.property;
        if (typeof prop === 'string' && prop && p.name) map[prop] = p.name;
      }
      return Object.keys(map).length > 0 ? { propNames: map } : {};
    })(),
    ...(() => {
      const axes = absentVariantAxes(contract).map(axis => axis.prop).filter(p => p.bindings.figma.unsetValue !== undefined)
        .map(p => ({
          property: p.bindings.figma.property!, propName: p.name, codeProp: p.bindings.code.prop,
          unsetValue: p.bindings.figma.unsetValue!,
          ...(p.type === 'boolean' ? { valueType: 'boolean' as const } : {}),
          values: (p.type === 'boolean' ? ['false', 'true'] : (p.type as { enum: string[] }).enum).map(value => ({ value, label: p.bindings.figma.values?.[value] ?? value })),
        }));
      const typed = axes.some(a => a.valueType === 'boolean');
      return axes.length ? { unsetVariantAxes: { version: typed ? 2 as const : 1 as const,
        axes: typed ? axes.map(a => ({ ...a, valueType: a.valueType ?? 'enum' as const })) : axes } } : {};
    })(),
    ...(contract.semantics && (contract.semantics.element || contract.semantics.role)
      ? {
          semantics: {
            ...buttonStamp(contract),
            ...(retainedNativeButton?{nativeButton:retainedNativeButton}:{}),
            ...(retainedNativeTextInput?{nativeTextInput:retainedNativeTextInput}:{}),
            ...(retainedDisclosure?{nativeDisclosure:retainedDisclosure}:{}),
            ...(input.conventions?.has("native-checkable-behavior") && checkableStamp(contract, byId) ? {checkable:checkableStamp(contract, byId)} : {}),
            ...(contract.semantics.element ? { element: contract.semantics.element } : {}),
            ...(contract.semantics.role && !retainedNativeButton ? { role: contract.semantics.role } : {}),
          },
        }
      : {}),
    ...(stateVariants.length > 0 ? { stateVariants } : {}),
    ...(stateVariants.length > 0 && statePreviewAxis ? { statePreviewAxis } : {}),
    ...(absentVariantNames.length > 0 ? { absentVariants: absentVariantNames } : {}),
    ...(drawn !== undefined ? { drawnVariants: structuredClone(drawn) } : {}),
    ...(stateReactions.length > 0 ? { stateReactions } : {}),
    ...(hasCodeOnlyFacts ? { codeOnlyFacts } : {}),
    colW: Math.max(
      380,
      ...[...variants, ...stateVariants].map((v) => (v.spec.fixedWidth?.px ?? 0) + 60),
    ),
  };
  if (contract.anatomy.root?.slot?.bindings?.figma?.textTemplate && data.rootSlot) data.rootSlot.textTemplate = 1;
  if(permit===boundPaintPermit && dataSome(data,spec=>!!spec.solidFillCompositionToken))boundPaintData.add(data);
  // Stable compiler-owned pairing markers are stamped on owned instances,
  // inherited by later callers, and never written into private descendants.
  const markAuthoredInstances=(spec:NodeSpec,path:Array<number|string>)=>{
    if(spec.instanceAuthoredTextAppearance)spec.authoredTextInstanceTarget=contract.id+':authored-instance:'+JSON.stringify(path);
    for(const [index,item] of (spec.slotDefault??[]).entries())if(item.instanceAuthoredTextAppearance)
      item.authoredTextInstanceTarget=contract.id+':authored-instance:'+JSON.stringify([...path,'slotDefault',index]);
    spec.children?.forEach((child,index)=>markAuthoredInstances(child,[...path,index]));
  };
  for(const variant of [...data.variants,...data.stateVariants??[]])markAuthoredInstances(variant.spec,[]);
  compiledData.set(data, canonicalJson(data));
  if (nativeSource) nativeCandidateData.add(data);
  return data;
}

/** The conditional minted-variable preamble (see FigmaScriptCtx.mintedTokens).
 *  Returns '' when the tree is absent/empty, so contracts without a minted
 *  layer emit byte-identical scripts — the golden guard's invariant. */
function mintedPreamble(
  mintedTokens?: Record<string, unknown>,
  resolveLiteral?: (dotPath: string) => unknown,
): string {
  const minted = mintedTokens ? flatten(mintedTokens) : null;
  if (!minted || minted.size === 0) return '';
  // Shadow-typed leaves (box-shadow values, dump v1.2) and gradient-typed
  // leaves (background-image stacks, v15) have no Figma variable projection —
  // skipped here; the limit is NAMED at proposal.
  // GAP-CLOSING ROUND 6: nor does a SIZING KEYWORD. A minted `size` leaf may
  // hold `fit-content` (a HUG plane of a mixed fixed/hug axis). Figma
  // variables are COLOR / FLOAT / STRING, and no STRING variable can bind
  // `width` — so there is nothing to upsert, and `figmaValue` would have run
  // px('fit-content'), which THROWS ("Not a numeric token value") and takes
  // the whole component script down. The fact is not lost by skipping: the
  // sizing MODE it states is applied structurally (applyTokens leaves
  // primary/counterAxisSizingMode at AUTO = HUG), and the value never needed
  // a variable to say so.
  const vars = [...minted]
    .filter(([, entry]) => entry.type !== 'shadow' && entry.type !== 'gradient' && !isHugKeyword(entry.value))
    .map(([p, entry]) => {
      // task #26: a SOURCE-ALIASED minted leaf carries `{p.font-weight-medium}`,
      // not a literal — px() on the raw ref was the crash class this round
      // exposed (MUI's aliases never reached this path: the CLI `figma` verb
      // emits no provisional preamble; only the generate.ts provisional path
      // does). The provisional upsert becomes a NATIVE VARIABLE ALIAS to the
      // real token variable when the origin file carries it (polaris's
      // 00-tokens script upserts the full base set), and falls back to the
      // resolved literal otherwise (the headless compile receipt runs each
      // script in an EMPTY file, where the target does not exist).
      const target = aliasTarget(entry.value);
      if (target) {
        const resolved = resolveLiteral?.(target);
        if (resolved === undefined) {
          throw new Error(
            `minted alias {${target}} does not resolve in the token corpus — the provisional preamble has no literal fallback to embed`,
          );
        }
        const rEntry = { ...entry, value: String(resolved) };
        return {
          name: figmaName(p),
          type: figmaType(rEntry),
          value: figmaValue(rEntry),
          alias: target.split('.').join('/'),
        };
      }
      return { name: figmaName(p), type: figmaType(entry), value: figmaValue(entry) };
    });
  if (vars.length === 0) return '';
  const hasAlias = vars.some((v) => 'alias' in v);
  return `// ---------------------------------------------------------------------------
// PROVISIONAL VARIABLES — minted from resolved values by a degraded import.
// This contract binds ${vars.length} provisional token(s) whose real variable names were
// unrecoverable, so this section upserts each one as a Figma variable in a
// collection named 'Imported (provisional)' — idempotent by name, within that
// collection only — before the bindings below look anything up. The values
// are literal-fidelity stand-ins, not your design vocabulary: rename them
// against your real tokens when you adopt the contract.
// ---------------------------------------------------------------------------
const MINTED_VARIABLES = ${JSON.stringify(vars)};
{
  // Imported paints may be functional rgb/rgba as well as hex. Validate all
  // color values before creating variables, preserving fractional channels.
  const colorValue = (value) => {
    const v = String(value).trim(), fn = v.match(/^rgba?\\(([^)]+)\\)$/);
    if (fn) {
      const parts = fn[1].split(/[\\s,/]+/).filter(Boolean).map(Number);
      if ((parts.length === 3 || parts.length === 4) && parts.every(Number.isFinite) &&
          parts.slice(0,3).every(x=>x>=0&&x<=255) && (parts.length===3 || parts[3]>=0&&parts[3]<=1))
        return {r:parts[0]/255,g:parts[1]/255,b:parts[2]/255,...(parts.length===4?{a:parts[3]}:{})};
    } else if (/^#[0-9a-fA-F]{3}$|^#[0-9a-fA-F]{6}$|^#[0-9a-fA-F]{8}$/.test(v)) {
      let h=v.slice(1);if(h.length===3)h=h.split('').map(x=>x+x).join('');
      return {r:parseInt(h.slice(0,2),16)/255,g:parseInt(h.slice(2,4),16)/255,b:parseInt(h.slice(4,6),16)/255,...(h.length===8?{a:parseInt(h.slice(6,8),16)/255}:{})};
    }
    throw new Error('minted-color-value-unqualified: '+v);
  };
  const colorValues = new Map(MINTED_VARIABLES.filter(t=>t.type==='COLOR').map(t=>[t.name,colorValue(t.value)]));
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  let col = cols.find((c) => c.name === 'Imported (provisional)');
  if (!col) col = figma.variables.createVariableCollection('Imported (provisional)');
  const modeId = col.modes[0].modeId;
  const byName = {};${hasAlias ? `
  // Source-aliased leaves (task #26): when the origin file already carries the
  // REAL token variable (p/font-weight-medium — polaris's 00-tokens script
  // upserts the full set), the provisional variable aliases it natively, so it
  // inherits mode values instead of freezing a literal. In a file without the
  // target (the headless compile receipt runs in an empty file) the embedded
  // resolved literal is the named fallback.
  const allByName = {};` : ''}
  for (const v of await figma.variables.getLocalVariablesAsync()) {
    if (v.variableCollectionId === col.id) byName[v.name] = v;${hasAlias ? `
    allByName[v.name] = v;` : ''}
  }
  for (const t of MINTED_VARIABLES) {
    let v = byName[t.name];
    if (!v) { v = figma.variables.createVariable(t.name, col, t.type); byName[t.name] = v; }${hasAlias ? `
    const aliasTarget = t.alias ? allByName[t.alias] : null;
    if (aliasTarget && aliasTarget.id !== v.id) {
      v.setValueForMode(modeId, { type: 'VARIABLE_ALIAS', id: aliasTarget.id });
      continue;
    }` : ''}
    v.setValueForMode(modeId, t.type === 'COLOR' ? colorValues.get(t.name) : t.value);
  }
}

`;
}

/** True when any compiled spec in the tree carries node opacity — the
 *  runtime opacity line is emitted ONLY then, so contracts without the
 *  channel emit byte-identical scripts (the golden guard's invariant, same
 *  discipline as mintedPreamble). */
const specHasOpacity = (s: NodeSpec): boolean =>
  typeof s.opacity === 'number' || (s.children ?? []).some(specHasOpacity);
const dataHasOpacity = (d: ComponentData): boolean =>
  [...d.variants, ...(d.stateVariants ?? [])].some((v) => specHasOpacity(v.spec));
const opacityRuntime = (has: boolean): string =>
  has
    ? `
  // Node opacity (dump v1.2 channel): applies to every node kind.
  // Unbind first: a stale OPACITY variable (repo 0-1 token bound into
  // Figma's percent-scaled field) wins over the literal and paints 0.5
  // as 0.5% — the Disabled wash (visual-parity Button, 93.91% masked).
  if (typeof spec.opacity === 'number') {
    try { if (node.boundVariables && node.boundVariables.opacity) node.setBoundVariable('opacity', null); } catch (e) { degrade('FC-RT-OPACITY-UNBIND-REFUSED', node, 'a stale opacity variable could not be unbound before the literal opacity was set; the variable may still win over spec.opacity', e); }
    node.opacity = spec.opacity;
  }`
    : '';

// Conditional runtimes (same golden discipline as opacityRuntime: contracts
// without the channel emit byte-identical scripts).
/** Round 5d (owner finding: the Checkbox/Radio control↔label gap was
 *  missing on canvas): a UNIFORM positive main-axis margin between in-flow
 *  siblings is the CSS spelling of the parent's itemSpacing — lower it
 *  there. When every gap comes from exactly ONE token-carried margin
 *  channel resolving to one variable, the itemSpacing BINDS that variable
 *  (the gap fact stays inspectable as a token); mixed sources lower as a
 *  literal. Non-uniform gaps, edge margins (leading margin of the first
 *  child / trailing margin of the last), cross-axis and negative margins
 *  (an equal negative gap only under negative-sibling-margin-as-gap)
 *  stay on the child spec — the runtime renders those as the CSS margin
 *  box (wrapper frame), the preview as CSS margins. */
function lowerMarginGaps(spec: NodeSpec, overlap = false): void {
  for (const child of spec.children ?? []) lowerMarginGaps(child, overlap);
  if (!spec.layout) return;
  if (spec.bindings?.itemSpacing !== undefined || spec.lits?.itemSpacing !== undefined) return;
  const kids = (spec.children ?? []).filter(
    (c) => !c.overlay && !c.insetOverlay && !c.absolute,
  );
  if (kids.length < 2) return;
  const horiz = (spec.layout.mode ?? 'HORIZONTAL') === 'HORIZONTAL';
  const lead = horiz ? ('left' as const) : ('top' as const);
  const trail = horiz ? ('right' as const) : ('bottom' as const);
  const gaps: Array<{ px: number; vars: Array<string | null> }> = [];
  for (let i = 0; i < kids.length - 1; i++) {
    const t = kids[i].margins?.[trail] ?? 0;
    const l = kids[i + 1].margins?.[lead] ?? 0;
    const vars: Array<string | null> = [];
    if (t !== 0) vars.push(kids[i].marginVars?.[trail] ?? null);
    if (l !== 0) vars.push(kids[i + 1].marginVars?.[lead] ?? null);
    gaps.push({ px: t + l, vars });
  }
  const px = gaps[0].px;
  // Convention negative-sibling-margin-as-gap: siblings pulled up by one equal negative margin overlap by it, which
  // is a negative itemSpacing (later siblings drawn over earlier ones, as in CSS).
  // @lower emit.margin-uniform-sibling-to-gap
  if (px === 0 || (px < 0 && !overlap) || !gaps.every((g) => g.px === px)) return;
  const sources = new Set(gaps.flatMap((g) => g.vars));
  if (sources.size === 1 && gaps.every((g) => g.vars.length === 1) && !sources.has(null)) {
    spec.bindings = { ...spec.bindings, itemSpacing: [...sources][0] as string };
  } else {
    // @lower emit.margin-gap-token-identity
    (spec.lits ??= {}).itemSpacing = px;
  }
  for (let i = 0; i < kids.length; i++) {
    const m = kids[i].margins;
    if (!m) continue;
    if (i < kids.length - 1) {
      delete m[trail];
      if (kids[i].marginVars) delete kids[i].marginVars![trail];
    }
    if (i > 0) {
      delete m[lead];
      if (kids[i].marginVars) delete kids[i].marginVars![lead];
    }
    if (Object.values(m).every((v) => v === undefined)) delete kids[i].margins;
  }
}

const specSome = (s: NodeSpec, pred: (x: NodeSpec) => boolean): boolean =>
  pred(s) || (s.children ?? []).some((c) => specSome(c, pred));
const dataSome = (d: ComponentData, pred: (x: NodeSpec) => boolean): boolean =>
  [...d.variants, ...(d.stateVariants ?? [])].some((v) => specSome(v.spec, pred));

/** v9 shape: node-creation branch — a REAL RegularPolygon/Ellipse/Rectangle
 *  with native rotation (contract CSS-clockwise degrees → plugin CCW).
 *  B-3 finding 3: `effects` receives the SAME compiled shadow application as
 *  the frame branch (the shape branch silently dropped the Checkbox
 *  backdrop's inset ring) — the caller passes the shadow/effect-stack
 *  runtime snippets so conditional emission stays aligned with the frame
 *  path. */
/** Round 5d: stroke alignment expression — outline-lowered strokes align
 *  OUTSIDE (CSS outlines sit outside the border box and are never painted
 *  over by children; the Banner focus ring's top arc was covered by the
 *  opaque tone ribbon under the old INSIDE constant). Feature-gated: the
 *  constant is emitted verbatim when no spec carries strokeOutside. */
const strokeAlignJs = (hasOutside: boolean): string =>
  hasOutside ? `spec.outlineStrokeAlign || (spec.strokeOutside ? 'OUTSIDE' : 'INSIDE')` : `'INSIDE'`;

/** Convention hugging-space-between-packs: a frame that hugs its content on its main axis has no free space, so CSS
 *  `space-between` packs its items from the start with their gaps and margins; Figma's SPACE_BETWEEN ignores the item
 *  spacing, so such a frame with two or more in-flow items and a spacing packs at MIN. A frame sized on that axis (fixed,
 *  filling, growing, stretched, or with a minimum) keeps SPACE_BETWEEN. */
const boundMinWidth = new WeakMap<NodeSpec, number>(); // compile-only: a token-bound min-width's resolved px
function packHuggingSpaceBetween(spec: NodeSpec): void {
  for (const child of spec.children ?? []) packHuggingSpaceBetween(child);
  if (spec.layout?.primary !== 'SPACE_BETWEEN' || spec.grow || spec.crossStretch) return;
  const across = (spec.layout.mode ?? 'HORIZONTAL') === 'HORIZONTAL';
  const sized = across ? spec.fixedWidth || spec.widthFill || spec.fillW || spec.lits?.width || spec.lits?.minWidth ||
      (spec.bindings?.minWidth !== undefined && (boundMinWidth.get(spec) ?? 1) > 0)
    : spec.fixedHeight || spec.fillH || spec.resolvedMinHeight || spec.lits?.height || spec.lits?.minHeight || (spec.bindings?.minHeight !== undefined && spec.resolvedMinHeight === undefined);
  const flow = (spec.children ?? []).filter((c) => !c.overlay && !c.insetOverlay && !c.absolute);
  if (!sized && flow.length > 1 && (spec.lits?.itemSpacing || spec.bindings?.itemSpacing !== undefined)) spec.layout = { ...spec.layout, primary: 'MIN' };
}

/** Round 5d: the CSS margin box as a wrapper frame (see
 *  NodeSpec.margins). Emitted only when a spec carries residual margins. */
const marginBoxRuntime = (has: boolean, fills = false, relative = false): string =>
  has
    ? `
// Round 5d: auto-layout has no per-child margin — a child carrying residual
// margins gets its CSS MARGIN BOX as a wrapper frame (clipsContent false).
// Margins of zero or more are the box's auto-layout padding, the box hugging
// the child, so the set stays in auto layout. A negative margin shrinks the
// flow box and lets the glyph overhang (the Badge pip's -2/-2/-8 keeps the
// real pill 20px tall): only a fixed box with the child placed at (left, top)
// draws that. Out-of-flow and FILL-sized children keep their own lowering.
function applyMarginBox(parent, childNode, childSpec, registry) {
  const m = childSpec.margins;
  if (${relative ? '(!m && !childSpec.relativeOffset)' : '!m'} || childSpec.overlay || childSpec.insetOverlay || childSpec.absolute || ${fills ? '(!childSpec.marginBoxFills && (childSpec.grow || childSpec.widthFill))' : 'childSpec.grow || childSpec.widthFill'}) return;${fills ? `
  const fill = { Horizontal: false, Vertical: false };` : ''}
  try {
    ${fills ? `fill.Horizontal = childNode.layoutSizingHorizontal === 'FILL'; fill.Vertical = childNode.layoutSizingVertical === 'FILL';
    if (!childSpec.marginBoxFills && (fill.Horizontal || fill.Vertical)) return;` : `if (childNode.layoutSizingHorizontal === 'FILL' || childNode.layoutSizingVertical === 'FILL') return;`}
  } catch (e) { degrade('FC-RT-MARGIN-BOX-SIZING-UNREADABLE', childNode, 'layout sizing could not be read before the margin box was applied; applied as if the child were not FILL-sized', e); }
${relative ? `  const o = childSpec.relativeOffset, mm = m || {}, t = mm.top || 0, r = mm.right || 0, b = mm.bottom || 0, l = mm.left || 0;
  if (!t && !r && !b && !l && !o) return;
  const placed = t < 0 || r < 0 || b < 0 || l < 0;` : `  const t = m.top || 0, r = m.right || 0, b = m.bottom || 0, l = m.left || 0;
  if (!t && !r && !b && !l) return;
  const placed = t < 0 || r < 0 || b < 0 || l < 0;`}
  const box = figma.createFrame();
  box.name = childSpec.name + ' (margin box)';
  box.fills = [];
  box.clipsContent = false;
  parent.insertChild(parent.children.indexOf(childNode), box);
  if (placed) box.resize(Math.max(childNode.width + l + r, 0.01), Math.max(childNode.height + t + b, 0.01));${relative ? `
  // Convention relative-offset-drawn: the box keeps the flow size and stays in auto layout; the offset is its padding, on
  // the start side (the box aligned to its start) or, when negative, on the end side (aligned to its end), and the child
  // is drawn there in flow, overflowing the box as CSS draws it.
  else if (o) {
    Object.assign(box, { layoutMode: 'HORIZONTAL', primaryAxisSizingMode: 'FIXED', counterAxisSizingMode: 'FIXED',
      primaryAxisAlignItems: o.x < 0 ? 'MAX' : 'MIN', counterAxisAlignItems: o.y < 0 ? 'MAX' : 'MIN',
      paddingLeft: l + Math.max(o.x, 0), paddingRight: r + Math.max(-o.x, 0), paddingTop: t + Math.max(o.y, 0), paddingBottom: b + Math.max(-o.y, 0) });
    box.resize(Math.max(childNode.width + l + r, 0.01), Math.max(childNode.height + t + b, 0.01));
  }` : ''}
  else Object.assign(box, { layoutMode: 'HORIZONTAL', primaryAxisSizingMode: 'AUTO', counterAxisSizingMode: 'AUTO', paddingTop: t, paddingRight: r, paddingBottom: b, paddingLeft: l });
  box.appendChild(childNode);
  if (placed) { childNode.x = l${relative ? ' + (o ? o.x : 0)' : ''}; childNode.y = t${relative ? ' + (o ? o.y : 0)' : ''}; }${fills ? `
  // Convention filled-child-keeps-margin-box: the box takes the child's FILL axes, and the child fills the box.
  if (childSpec.marginBoxFills) for (const axis of ['Horizontal', 'Vertical']) if (fill[axis]) {
    try { box['layoutSizing' + axis] = 'FILL'; childNode['layoutSizing' + axis] = 'FILL'; }
    catch (e) { degrade('FC-RT-FILL-SIZING-REFUSED', childNode, 'the margin box could not take the FILL of its child (layoutSizing' + axis + ')', e); }
  }` : ''}
  // Wave B.4 / Polaris Button: a Show-bound child wrapped in a margin box
  // must transfer the visible binding to the WRAPPER — hiding only the
  // inner icon leaves the ~20px margin box in auto-layout (blank left gap).
  if (childSpec.visibleProp && registry && registry.visibles) {
    for (const vis of registry.visibles) {
      if (vis.node === childNode) vis.node = box;
    }
    childNode.visible = true;
  }
}
`
    : '';
const marginBoxCall = (has: boolean, args: string): string =>
  has
    ? `
    applyMarginBox(${args});`
    : '';

/** Round 5d: single-paint glyphs ride their contract variable — svg import
 *  bakes literal paints (SVG paint is not bindable at import), so the
 *  imported vectors re-bind to the SAME variable the contract carries and
 *  the inspector shows the token, not a bare hex (the Badge pip). */
const svgPaintRuntime = (has: boolean): string =>
  has
    ? `
    if (spec.svgPaintVar) {
      const glyphPaint = boundPaint(spec.svgPaintVar, node);
      const rebind = (n) => {
        if (Array.isArray(n.fills) && n.fills.length > 0) n.fills = [glyphPaint];
        if (Array.isArray(n.strokes) && n.strokes.length > 0) n.strokes = [glyphPaint];
        if (n.children) for (const c of n.children) rebind(c);
      };
      for (const c of node.children) rebind(c);
    }`
    : '';

const shapeRuntime = (has: boolean, effects: string, alignExpr: string, shapeLits = false, hasArc = false, nativeSource = false, hasFilledPath = false, hasStrokedPath = false, hasNativePath = false, hasNativeLine = false): string =>
  has
    ? ` else if (spec.type === 'shape') {
    // FC-PSEUDO-STROKE-GLYPH: adjacent two-side border L collapsed to a
    // ROUND-cap polyline SVG (see collapseTwoSideStrokeGlyph). Keep type
    // 'shape' so absolute/rotation placement still uses shape.width/height.
    if (spec.svg) {
      node = figma.createNodeFromSvg(spec.svg);
      node.fills = [];
      node.clipsContent = false;
      try { node.resize(spec.shape.width, spec.shape.height); } catch (e) { degrade('FC-RT-SVG-RESIZE-REFUSED', node, 'the glyph kept its intrinsic size (resize to ' + spec.shape.width + 'x' + spec.shape.height + ' refused)', e); }
    if (typeof spec.shape.rotation === 'number' && spec.shape.rotation !== 0) node.rotation = -spec.shape.rotation;${effects}
    } else {
    // v9 shape (#42): a REAL parametric node with native rotation.
    node = ${hasNativeLine ? "spec.shape.kind === 'line' ? figma.createLine() : " : ''}${hasFilledPath || hasStrokedPath ? `${[hasFilledPath ? "spec.shape.kind === 'path'" : "", hasStrokedPath ? "spec.shape.kind === 'stroked-path'" : ""].filter(Boolean).join(" || ")} ? figma.createVector() : ` : ''}spec.shape.kind === 'ellipse' ? figma.createEllipse()
      : spec.shape.kind === 'rect' ? figma.createRectangle()
      : figma.createPolygon();${nativeSource ? '\n    nativeInit(node, spec);' : ''}
    if (spec.shape.kind === 'polygon' && spec.shape.sides) node.pointCount = spec.shape.sides;
${hasStrokedPath ? `    if (spec.shape.kind === 'stroked-path') {
      const p = spec.shape.strokePath;
      node.vectorPaths = [{ data: p.data, windingRule: 'NONE' }];
      node.strokeCap = p.cap;
      node.strokeJoin = p.join;
      node.strokeMiterLimit = p.miterLimit;
      node.dashPattern = [];
      if (node.width !== spec.shape.width && node.width !== Math.fround(spec.shape.width) ||
          node.height !== spec.shape.height && node.height !== Math.fround(spec.shape.height))
        throw new Error('stroked-path-native-size-mismatch:' + node.id);
    } else ` : ''}${hasFilledPath ? `    if (spec.shape.kind === 'path') {
      node.vectorPaths = spec.shape.paths;
      node.strokes = [];
${hasNativePath ? `      if (spec.nativePathScale) node.constraints = { horizontal: 'SCALE', vertical: 'SCALE' };
` : ''}
      if (${hasNativePath ? '!spec.nativePathInk && (' : ''}node.width !== spec.shape.width && node.width !== Math.fround(spec.shape.width) ||
          node.height !== spec.shape.height && node.height !== Math.fround(spec.shape.height)${hasNativePath ? ')' : ''})
        throw new Error('filled-path-native-size-mismatch:' + node.id);
    } else ` : '    '}node.resize(spec.shape.width, spec.shape.height);
${hasArc ? `    // Constant ellipse arc sweep (round 2 iteration 4): native arcData, the
    // exact radians the dump captured (Figma ArcData semantics both ways).
    if (spec.shape.kind === 'ellipse' && spec.shape.arc) {
      node.arcData = { startingAngle: spec.shape.arc.start, endingAngle: spec.shape.arc.end, innerRadius: spec.shape.arc.innerRadius };
      if(spec.shape.arc.cap)node.strokeCap=spec.shape.arc.cap;
    }
` : ''}    // Shape nodes ship a default gray paint — a spec with NO fill channel
    // clears it (a canvas artifact is not contract data; Phase B deviation 3).
    // Round 5f (B5E finding 2): a shape's LITERAL fill (lits.fillColor — the
    // RadioButton checked dot's white, compiled from the decor's
    // background-color literal) was DROPPED here (the shape branch never runs
    // applyFrameSpec's litsRuntime), so the dot landed with no fill and had to
    // be hand-corrected on canvas each re-amend. Apply it at the SOURCE:
    // bound fill wins; else a literal fill; else clear.
    node.fills = spec.fill
      ? [boundPaint(spec.fill, node)]
      : (spec.lits && spec.lits.fillColor)
        ? [{ type: 'SOLID', color: { r: spec.lits.fillColor.r, g: spec.lits.fillColor.g, b: spec.lits.fillColor.b }, opacity: spec.lits.fillColor.a === undefined ? 1 : spec.lits.fillColor.a }]
        : [];
    // spec.stroke + spec.bindings apply exactly as on frames (Phase B
    // deviation 2: the emitted shape branch silently dropped the checkbox /
    // radio backdrop strokes and radii — the shim now lives at the source).
    if (spec.stroke) {
      node.strokes = [boundPaint(spec.stroke, node)];
      node.strokeAlign = ${hasNativeLine ? "spec.shape.kind === 'line' ? spec.shape.line.align : " : ''}${hasStrokedPath ? "spec.shape.kind === 'stroked-path' ? 'CENTER' : " : ''}${alignExpr};
    }${shapeLits ? `
    // CARBON LIVE-DEFECT ROUND (D2): a shape's LITERAL RING. An unchecked
    // Carbon checkbox box is a transparent square with a 1px border — a ring
    // with no paint, no weight and no radius is not a box.
    else if (spec.lits && spec.lits.strokeColor) {
      node.strokes = [{ type: 'SOLID', color: { r: spec.lits.strokeColor.r, g: spec.lits.strokeColor.g, b: spec.lits.strokeColor.b }, opacity: spec.lits.strokeColor.a === undefined ? 1 : spec.lits.strokeColor.a }];
      node.strokeAlign = ${hasNativeLine ? "spec.shape.kind === 'line' ? spec.shape.line.align : " : ''}${hasStrokedPath ? "spec.shape.kind === 'stroked-path' ? 'CENTER' : " : ''}${alignExpr};
    }
    if (spec.lits && spec.lits.strokeWeight !== undefined) node.strokeWeight = spec.lits.strokeWeight;
    if (spec.lits && spec.lits.strokeSides) {
      const sw = spec.lits.strokeSides;
      // ELLIPSE/LINE/etc. expose strokeWeight only — per-side props throw
      // "Cannot add property strokeTopWeight, object is not extensible".
      if ('strokeTopWeight' in node) {
        if (sw.top !== undefined) node.strokeTopWeight = sw.top;
        if (sw.right !== undefined) node.strokeRightWeight = sw.right;
        if (sw.bottom !== undefined) node.strokeBottomWeight = sw.bottom;
        if (sw.left !== undefined) node.strokeLeftWeight = sw.left;
      } else {
        const w = sw.top !== undefined ? sw.top : (sw.right !== undefined ? sw.right : (sw.bottom !== undefined ? sw.bottom : sw.left));
        if (w !== undefined) node.strokeWeight = w;
      }
    }
    if (spec.lits && spec.lits.radius !== undefined) node.cornerRadius = spec.lits.radius;` : ''}
    for (const [field, varName] of Object.entries(spec.bindings || {})) {
      node.setBoundVariable(field, need(varName));
    }
    if (typeof spec.shape.rotation === 'number' && spec.shape.rotation !== 0) node.rotation = -spec.shape.rotation;${effects}
    }
  }`
    : '';

/** Line height on text nodes — PIXELS (dump v1.3) or PERCENT (CSS ratios). */
const lineHeightRuntime = (has: boolean): string =>
  has
    ? `
    if (typeof spec.lineHeight === 'number') node.lineHeight = { unit: 'PIXELS', value: spec.lineHeight };
    else if (spec.lineHeight && typeof spec.lineHeight === 'object' && typeof spec.lineHeight.value === 'number') {
      node.lineHeight = { unit: spec.lineHeight.unit === 'PERCENT' ? 'PERCENT' : 'PIXELS', value: spec.lineHeight.value };
    }`
    : '';

/** dump v1.2 single DROP_SHADOW as a native effect (applyFrameSpec tail). */
const shadowRuntime = (has: boolean): string =>
  has
    ? `
  if (spec.dropShadow) {
    // Single DROP_SHADOW (dump v1.2 box-shadow grammar) as a native effect.
    const s8 = spec.dropShadow.color.replace('#', '');
    node.effects = [{
      type: 'DROP_SHADOW',
      color: {
        r: parseInt(s8.slice(0, 2), 16) / 255,
        g: parseInt(s8.slice(2, 4), 16) / 255,
        b: parseInt(s8.slice(4, 6), 16) / 255,
        a: s8.length === 8 ? parseInt(s8.slice(6, 8), 16) / 255 : 1,
      },
      offset: { x: spec.dropShadow.x, y: spec.dropShadow.y },
      radius: spec.dropShadow.radius,
      spread: spec.dropShadow.spread || 0,
      visible: true,
      blendMode: 'NORMAL',
    }];
  }`
    : '';

/** v15 (S4/matrix a.1): full shadow stack — DROP_SHADOW + INNER_SHADOW list
 *  (applyFrameSpec tail, conditional emission — the golden discipline). */
const effectStackRuntime = (has: boolean): string =>
  has
    ? `
  if (spec.effectStack) {
    // v15: full box-shadow stack — multi-layer + inset as native effects.
    node.effects = spec.effectStack.map((e) => ({
      type: e.inner ? 'INNER_SHADOW' : 'DROP_SHADOW',
      color: { r: e.color.r, g: e.color.g, b: e.color.b, a: e.color.a === undefined ? 1 : e.color.a },
      offset: { x: e.x, y: e.y },
      radius: e.radius,
      spread: e.spread || 0,
      visible: true,
      blendMode: 'NORMAL',
    }));
  }`
    : '';

/** v15 (S4/matrix a.3): linear-gradient background layer as a native
 *  GRADIENT_LINEAR paint appended over the fill (CSS top layer = Figma last
 *  paint — the documented order inversion). Runs AFTER lits so a literal
 *  fill/clear never tramples the gradient layer. */
const gradientRuntime = (has: boolean): string =>
  has
    ? `
  if (spec.gradient) {
    // CSS angle: 0deg = to top, clockwise. Unit-square gradientTransform.
    const ga = ((spec.gradient.angle - 90) * Math.PI) / 180;
    const gc = Math.cos(ga), gs = Math.sin(ga);
    const paint = {
      type: 'GRADIENT_LINEAR',
      gradientTransform: [[gc, gs, (1 - gc - gs) / 2], [-gs, gc, (1 + gs - gc) / 2]],
      gradientStops: spec.gradient.stops.map((st) => ({ position: st.position, color: { r: st.color.r, g: st.color.g, b: st.color.b, a: st.color.a === undefined ? 1 : st.color.a } })),
    };
    const base = node.fills === figma.mixed ? [] : (node.fills || []);
    node.fills = base.concat([paint]);
  }`
    : '';

/** v15 (S4/matrix a.8): flex-wrap → native layoutWrap (auto-layout only).
 *
 *  HORIZONTAL-ONLY, AND FIGMA THROWS OTHERWISE. The Plugin API states it
 *  plainly: layoutWrap "can only be set on layers with layoutMode ===
 *  'HORIZONTAL'. Setting it on layers without this property will throw an
 *  Error." This line had no guard from v15 until an adversarial probe replayed
 *  a compiled script and got exactly that throw. `layout: { direction:
 *  'column', wrap: true }` is legal CSS AND schema-valid (both are independent
 *  optional fields, and a `layoutByProp` column override merged over a base
 *  `wrap: true` reaches the same spec), so a contract nobody would call
 *  malformed KILLED the whole generate run. CSS wraps a column happily; Figma
 *  has no such thing, so the honest projection is to skip the unsettable field
 *  and SAY SO rather than crash or pretend it applied. */
const wrapRuntime = (has: boolean, columnWrap: boolean): string =>
  has
    ? `${
        columnWrap
          ? `
  // † layout.wrap on a COLUMN stack is NOT applied — Figma's layoutWrap is
  // HORIZONTAL-only and setting it on a column THROWS, so the guard below skips
  // it and the column renders as a single unwrapped stack. CSS wraps a column
  // happily; the canvas has no such thing.`
          : ''
      }
  if (l.wrap && node.layoutMode === 'HORIZONTAL') node.layoutWrap = 'WRAP';`
    : '';

/** NATIVE SLOTS — the whole slot runtime, feature-gated like every other
 *  optional runtime so a slot-less contract emits a byte-identical script.
 *
 *  Pinned by docs/research/native-slots-proposal.md against the receipts in
 *  docs/research/slots-recon-probes.md. Three facts drive every line below:
 *
 *   1. `createSlot()` lives on ComponentNode ONLY (probe 2a) — never on the
 *      SET node, never on a plain frame. The emission unit is the variant
 *      component, so the owner is always at hand.
 *   2. Per-variant `createSlot()` with the same layer name mints a DUPLICATE
 *      property per variant (probe 2c). Unification is mandatory: rebind
 *      every later slot node to the first variant's property id and delete
 *      the duplicate, leaving ONE set-level SLOT property.
 *   3. Instance slot content is stored against the PROPERTY ID, not the slot
 *      node (probe 2d). The emitter's interior rebuild replaces the node —
 *      harmless — but a rebuilt slot bound to a FRESH id orphans every
 *      designer fill. Rebinding to the preserved id RESURRECTS the content
 *      verbatim. `bindSlot` is that rule, and it is the same discipline that
 *      already keeps TEXT/BOOLEAN overrides alive across amends (property
 *      ids are preserved identity).
 *
 *  The dashed "Slot" utility component this replaces is never minted again;
 *  `retireSlotUtility` deletes it only once nothing in the file still points
 *  at it (proposal §6.4). */
const slotRuntime = (has: boolean): string =>
  has
    ? `
// The SLOT property id a slot node is bound to (the \`slotContentId\` key of
// componentPropertyReferences — a native reference kind, not \`mainComponent\`).
function slotKeyOf(slotNode) {
  const refs = slotNode.componentPropertyReferences || {};
  return refs.slotContentId || null;
}

// \`accepts\` → preferredValues, resolved through the SAME identity path the
// nested-instance emission uses. Soft by construction: Figma sorts these to
// the top of the picker and refuses nothing (probe 2b).
function slotPreferredValues(spec) {
  const out = [];
  for (const depRef of spec.slotAccepts || []) {
    // G10 (2026-08-08) — \`accepts\` IS a HARD EMISSION-ORDER DEPENDENCY, and
    // this is where that was discovered: resolving a preferred value needs the
    // accepted component to ALREADY EXIST IN THE FILE, so an accepts list
    // silently defines a build order. The order itself is handled (contracts
    // emit in topological order of the accepts graph, sortByDependencies), but
    // a PARTIAL emission legitimately cannot see outside its own subset — and
    // throwing there made the whole component unshippable over a picker hint.
    // The accepted component is not required for the slot to work: preferredValues
    // is a sort order and Figma refuses nothing (probe 2b). So an unresolvable
    // entry is a NAMED DEFERRAL, never a throw — the slot ships without that one
    // preferred value and says which one and why.
    const target = resolveComponentIdentity(
      { contractId: depRef.contractId, anchorKey: depRef.anchorKey, name: depRef.dep },
      'Slot "' + spec.slotProperty + '" preferred value',
      true,
    );
    if (!target) {
      console.log(
        'slot-accepts-deferred: Slot "' + spec.slotProperty + '" accepts "' + depRef.contractId +
        '", which is not in this file (a partial emission cannot carry a slot constraint pointing ' +
        'outside the emitted subset) — the slot ships WITHOUT that preferred value; emit "' +
        depRef.contractId + '" first to carry it (G10)'
      );
      continue;
    }
    out.push({ type: target.type === 'COMPONENT_SET' ? 'COMPONENT_SET' : 'COMPONENT', key: target.key });
  }
  return out;
}

// THE LOAD-BEARING RULE (probe 2d): one slot property per contract slot,
// shared by every variant's slot node. \`existingKey\` is the PRESERVED
// identity — the id an earlier variant minted (create path) or the id the set
// already carried under this display name (amend path). When the freshly
// minted id differs, the rebuilt node is rebound to the preserved one and the
// duplicate is deleted in the same pass; instance fills keyed to the
// preserved id come back verbatim.
function bindSlot(owner, sl, existingKey) {
  const minted = slotKeyOf(sl.slot);
  if (!minted && !existingKey) {
    throw new Error(
      'Slot "' + sl.spec.slotProperty + '": createSlot() minted no linked SLOT property ' +
      '(componentPropertyReferences.slotContentId absent) — refusing to ship an unbound slot',
    );
  }
  const key = existingKey || minted;
  let rebound = false;
  if (existingKey && minted && minted !== existingKey) {
    sl.slot.componentPropertyReferences = { slotContentId: existingKey };
    owner.deleteComponentProperty(minted);
    rebound = true;
  }
  // Non-destructive on every pass (proposal §3.6): accepts/description edits
  // never touch the id, so they cost no content.
  const preferred = slotPreferredValues(sl.spec);
  const patch = {};
  if (preferred.length > 0) patch.preferredValues = preferred;
  if (sl.spec.slotDescription) patch.description = sl.spec.slotDescription;
  if (Object.keys(patch).length > 0) owner.editComponentProperty(key, patch);
  return { key: key, rebound: rebound };
}

// MIGRATION (proposal §6): a set emitted under the old convention carries an
// INSTANCE_SWAP property (defaulting to the dashed "Slot" utility) where the
// contract now wants a native SLOT. The two property types cannot share an
// id, so the legacy property is retired — and every instance that OVERRODE
// it is named, because a swap override is an instance and a slot fill is a
// child subtree: the transfer is not automatic, and a silent drop would take
// a designer's choice with it.
async function strandedSwapOverrides(legacyKey, legacyDefault) {
  const out = [];
  for (const page of figma.root.children) {
    for (const inst of page.findAll((n) => n.type === 'INSTANCE')) {
      let props = {};
      try { props = inst.componentProperties || {}; } catch (e) { degrade('FC-RT-INSTANCE-PROPS-UNREADABLE', inst, 'componentProperties unreadable; this instance was not checked for stranded swap overrides', e); continue; }
      const def = props[legacyKey];
      if (!def || def.value === undefined || def.value === null) continue;
      if (String(def.value) === String(legacyDefault)) continue;
      let chosen = String(def.value);
      try {
        const node = await figma.getNodeByIdAsync(String(def.value));
        if (node && node.name) chosen = node.name;
      } catch (e) { degrade('FC-RT-SWAP-MAIN-MISSING', inst, 'the swapped main component could not be resolved by id; reported by id, not by name', e); }
      out.push(inst.name + ' (' + inst.id + ') → ' + chosen);
    }
  }
  return out;
}

async function migrateLegacySlotProperty(owner, legacyKey, legacyDef, name, report) {
  const stranded = await strandedSwapOverrides(legacyKey, legacyDef.defaultValue);
  owner.deleteComponentProperty(legacyKey);
  report.migratedSlots = (report.migratedSlots || []).concat([name]);
  if (stranded.length > 0) {
    report.strandedSwapOverrides = (report.strandedSwapOverrides || []).concat(stranded);
  }
}

function findSlotUtility() {
  for (const page of figma.root.children) {
    const hit = page.findOne((n) => n.type === 'COMPONENT' && n.name === 'Slot');
    if (hit) return hit;
  }
  return null;
}

// Proposal §6.4: the utility component goes LAST, and only when nothing in
// the file still points at it. Refusing to delete is reported with its
// reason — a stranded utility is a fact, not a failure.
function retireSlotUtility() {
  const util = findSlotUtility();
  if (!util) return null;
  for (const t of allSyncTargets()) {
    let defs = {};
    try { defs = t.componentPropertyDefinitions || {}; } catch (e) { defs = {}; degrade('FC-RT-PROP-DEFS-UNREADABLE', t, 'componentPropertyDefinitions unreadable; slot-utility references on this target were not checked', e); }
    for (const k of Object.keys(defs)) {
      const d = defs[k];
      if (d && d.type === 'INSTANCE_SWAP' && String(d.defaultValue) === util.id) {
        return { retired: false, reason: 'INSTANCE_SWAP property "' + k.replace(/#[0-9]+:[0-9]+(?::[0-9]+)?$/, '') + '" on "' + t.name + '" still defaults to the Slot utility' };
      }
    }
  }
  for (const page of figma.root.children) {
    const live = page.findOne((n) => n.type === 'INSTANCE' && n.name === 'Slot');
    if (live) return { retired: false, reason: 'a "Slot" utility instance is still placed on page "' + page.name + '"' };
  }
  util.remove();
  return { retired: true };
}
`
    : '';

/** v15 (S4/matrix a.2/a.6/a.9): declared text facts with native fields —
 *  letterSpacing, textCase, textDecoration, textAlignHorizontal, fontName
 *  family (first stack entry; Inter stands when unavailable — named limit),
 *  textTruncation. Conditional emission keeps unchanged contracts
 *  byte-identical. */
const textExtrasRuntime = (has: boolean): string =>
  has
    ? `
    if (spec.fontFamily) {
      // PER-FAMILY STYLE SPELLING. The compiled style name comes from
      // FONT_STYLE_BY_WEIGHT, which is spelled Inter's way ("Semi Bold",
      // "Extra Light"). Other families spell the same face WITHOUT the space
      // — IBM Plex Sans ships "SemiBold", "ExtraLight" — so the Inter-spelled
      // load THROWS and the node silently keeps the Inter fallback assigned
      // above. That is a SUBSTITUTION, not a failure: nothing was logged,
      // nothing was refused, and the canvas rendered a different typeface at
      // different advance widths (altitude heading 194px of Inter Semi Bold
      // where IBM Plex Sans SemiBold is 185px).
      //
      // A space-free retry was tried on 2026-08-08 and REVERTED because the
      // then-pinned references were CONTRACT renders made by a harness that
      // loaded no @font-face, so the truer canvas font scored WORSE. That
      // premise is dead: the references are now the real library renders
      // (extract/computed/out/<lane>/<comp>/orig-shots/, committed by
      // run.ts --keep-originals) and the capture harness loads the library's
      // own faces (cfg.fonts). Truer is now also closer.
      //
      // The fallback is kept — a family Figma does not have at all must still
      // draw something — but it is no longer SILENT: an unresolved style is
      // named on the console with a stable code.
      const wantStyle = spec.fontStyle || 'Medium';
      const styleCandidates = [wantStyle];
      const tightStyle = wantStyle.split(' ').join('');
      if (tightStyle !== wantStyle) styleCandidates.push(tightStyle);
      let fontResolved = false;
      for (let i = 0; i < styleCandidates.length; i++) {
        try {
          await figma.loadFontAsync({ family: spec.fontFamily, style: styleCandidates[i] });
          node.fontName = { family: spec.fontFamily, style: styleCandidates[i] };
          fontResolved = true;
          break;
        } catch (e) { /* a RETRY, not a swallow: the next candidate is this family's own spelling of the same face; the final outcome is named below */ }
      }
      if (!fontResolved) {
        console.warn(
          'FC-FONT-STYLE-UNRESOLVED: ' + spec.fontFamily + ' / ' + wantStyle +
          ' is not available in this file (tried ' + styleCandidates.join(', ') +
          ') — Inter ' + wantStyle + ' stands in, so the glyph metrics are NOT the library ones',
        );
        degrade('FC-FONT-STYLE-UNRESOLVED', node, spec.fontFamily + ' / ' + wantStyle + ' is not available in this file (tried ' + styleCandidates.join(', ') + '); Inter ' + wantStyle + ' stands in, so the glyph metrics are NOT the library ones');
      }
    }
    if (typeof spec.letterSpacing === 'number') node.letterSpacing = { unit: 'PIXELS', value: spec.letterSpacing };
    if (spec.textCase) node.textCase = spec.textCase;
    if (spec.textDecoration) node.textDecoration = spec.textDecoration;
    if (spec.textAlignH) node.textAlignHorizontal = spec.textAlignH;
    if (spec.textTruncation) { try { node.textTruncation = 'ENDING'; } catch (e) { degrade('FC-RT-TRUNCATION-REFUSED', node, 'textTruncation ENDING refused (older Plugin API); the declared ellipsis does not draw', e); } }`
    : '';

/** A2 grid — the GRID runtime, feature-gated so grid-less corpora emit
 *  byte-identical scripts (the golden discipline). Two halves: applyGridFrame
 *  runs inside applyFrameSpec (the probe-pinned DECLARATION order) and
 *  applyGridChildren runs after append (the probe-pinned PLACEMENT order). */
const gridRuntime = (has: boolean): string =>
  has
    ? `
// A2 grid: declaration order is API-pinned (P2: sizes must match the CURRENT
// count — "Grid track sizes must be the same length as the grid column
// count"), so counts are written FIRST, then sizes, then gaps, then flow.
// P10 hazard guard (mode-switch destroys tracks): entering GRID resets the
// canvas to a default 2×2 — safe ONLY because the full declaration is
// rewritten here every time, and applyGridChildren re-verifies the canvas
// holds EXACTLY the declared lists before any placement. Nothing ever relies
// on tracks surviving a mode switch.
function applyGridFrame(node, l) {
  const g = l.grid;
  node.layoutMode = 'GRID';
  node.gridRowCount = g.rows.length;
  node.gridColumnCount = g.columns.length;
  // FC-GRID-HUG-VALUE. READ and WRITE are not symmetric here. P2b observed a
  // HUG track reading back as {type:'HUG', value:1} and this emitter mirrored
  // that shape into the WRITE — but writing {type:'HUG', value:1} makes the
  // API reinterpret the entry as FIXED at that value, so every "fit" track
  // silently became a 1px fixed track (live probe: {type:'HUG'} round-trips
  // as HUG; {type:'HUG', value:1} reads back FIXED, and re-setting it with a
  // value can never recover). HUG is written as the bare type, never valued.
  const trackWrite = (t) => (t.type === 'HUG' ? { type: 'HUG' } : { type: t.type, value: t.value });
  node.gridRowSizes = g.rows.map(trackWrite);
  node.setSharedPluginData('ds_contracts', 'gridFlowRows', g.flowRows ? JSON.stringify(g.flowRows) : '');
  node.gridColumnSizes = g.columns.map(trackWrite);
  node.gridRowGap = g.rowGap;
  node.gridColumnGap = g.columnGap;
  if (g.flow) node.gridItemsPositioning = g.flow;
  // FC-GRID-ROOT-VSIZE — CLOSED by G8 (2026-08-08). NOT here: see applyGridHug,
  // which runs LAST. primaryAxisSizingMode/counterAxisSizingMode = 'AUTO' (the
  // flex spelling of hug, applied by the caller) are INERT on a GRID frame
  // (GP1b/GP8: they read back HUG while the frame keeps its FIXED size), so a
  // grid frame kept createFrame's FIXED 100 on any unpinned axis. The contract
  // now states the fact — literals width/height "fit-content" — and the ONLY
  // faithful lowering is layoutSizing{Horizontal,Vertical}='HUG', written after
  // resize() and after every child (GP4b: a later resize of a hugged axis
  // silently reverts BOTH the sizing mode and the track list).
}

// G8 — the LAST write on a grid frame. Deliberately separate from
// applyGridFrame: hug must follow resize() and every child append (GP4b), so
// applyGridChildren calls it at its own tail. Hugging an axis that carries an
// {fr} track destroys the ratio silently (GP1/GP5/GP12), so the schema refuses
// that combination BY NAME (grid-hug-flex-axis) and this function asserts it
// rather than trusting the compile step.
function applyGridHug(node, l) {
  const g = l.grid;
  if (!g) return;
  if (g.hugWidth) {
    if (g.columns.some(function (t) { return t.type === 'FLEX'; }))
      throw new Error('grid-hug-flex-axis: refusing to hug the width of a grid whose column tracks contain FLEX — the ratio would be silently normalized to HUG (GP1/GP12)');
    node.layoutSizingHorizontal = 'HUG';
  }
  if (g.hugHeight) {
    if (g.rows.some(function (t) { return t.type === 'FLEX'; }))
      throw new Error('grid-hug-flex-axis: refusing to hug the height of a grid whose row tracks contain FLEX — the ratio would be silently normalized to HUG (GP1/GP5)');
    node.layoutSizingVertical = 'HUG';
  }
}

// A2 grid: children were appended by the caller — now the probe-pinned tail:
// place ALL children (child.setGridChildPosition, the child-side setter, P3)
// BEFORE any span (the occupancy throw) — but placement is a PERMUTATION,
// not a loop, because appendChild already auto-placed every child row-major
// (FC-GRID-APPEND-AUTOPLACE, see below) — then FILL (G3: a placed part fills
// both axes of its cell; fixed channels keep their box; TEXT hugs — the flex
// fence re-proved under grid, P4), then per-child aligns (P3's four-value
// fence). Out-of-flow children are skipped throughout (P13).
function applyGridChildren(parent, spec, built) {
  const l = spec.layout;
  if (!l || l.mode !== 'GRID' || !l.grid) return;
  // P9/P10 declaration guard: Figma absorbs placement overflow by REWRITING
  // gridRowCount (P9) and destroys tracks on mode switch (P10). A mismatch
  // here means the canvas holds a declaration the contract did not make —
  // refuse loudly, never carry the rewrite.
  if (parent.gridRowSizes.length !== l.grid.rows.length || parent.gridColumnSizes.length !== l.grid.columns.length) {
    throw new Error(
      'grid-declaration-rewritten: canvas holds ' + parent.gridRowSizes.length + 'x' + parent.gridColumnSizes.length +
      ' tracks but the contract declared ' + l.grid.rows.length + 'x' + l.grid.columns.length +
      ' (P9 overflow absorption / P10 mode-switch loss) — refusing to carry a write the contract did not make'
    );
  }
  // REJECTED-SETS ROUND (fluent.dialog): a grid child with margins is built
  // INSIDE its "(margin box)" wrapper — the WRAPPER is the node the grid
  // actually parents, and the child-side placement setter throws 'Node is
  // not a grid child' on the inner node. Every placement/sizing/align write
  // below therefore targets the outermost ancestor whose parent IS the grid
  // frame (the wrapper when one exists, the node itself otherwise).
  const gridChildOf = (n) => { let m = n; while (m.parent && m.parent !== parent) m = m.parent; return m; };
  const inFlow = built
    .filter((p) => !p[0].overlay && !p[0].insetOverlay && !p[0].absolute && p[1].layoutPositioning !== 'ABSOLUTE')
    .map((p) => [p[0], gridChildOf(p[1])]);
  const placed = inFlow.filter((p) => p[0].cell);
  if (!l.grid.flow) {
    // FC-GRID-APPEND-AUTOPLACE. appendChild does not park a grid child
    // nowhere — the canvas AUTO-PLACES it row-major into the next free cell
    // (live probe: five appends land (0,0)(0,1)(0,2)(0,3)(1,0)). So by the
    // time this runs every child already OCCUPIES a cell, and a naive
    // one-pass "place them all in contract order" throws P3's occupancy
    // error the moment a target cell is still held by a sibling that has not
    // been moved yet — which the canonical bento hits on its SECOND child.
    // Placement is therefore a PERMUTATION problem, not a loop: repeatedly
    // place every child whose target is free, and when only cycles remain,
    // park one child in a spare cell to break the cycle. Spans stay in the
    // second pass (all children at span 1 while the permutation resolves —
    // the probe-pinned place-before-span rule is what makes that sound).
    const rowCount = l.grid.rows.length;
    const colCount = l.grid.columns.length;
    const cellKey = (r, c) => r + ',' + c;
    const liveOccupancy = () => {
      const m = {};
      for (const p of placed) m[cellKey(p[1].gridRowAnchorIndex, p[1].gridColumnAnchorIndex)] = p;
      return m;
    };
    const moveTo = (p, r, c) => { p[1].setGridChildPosition(r, c); };
    const remaining = placed.slice();
    let guard = remaining.length * remaining.length + remaining.length + 8;
    while (remaining.length > 0) {
      if (guard-- <= 0) {
        throw new Error(
          'grid-placement-unresolvable: could not sequence ' + remaining.length +
          ' grid placement(s) without an occupancy collision (FC-GRID-APPEND-AUTOPLACE guard)'
        );
      }
      const occ = liveOccupancy();
      let moved = false;
      for (let i = remaining.length - 1; i >= 0; i--) {
        const p = remaining[i];
        const t = cellKey(p[0].cell.row, p[0].cell.column);
        const holder = occ[t];
        if (holder && holder !== p) continue; // still blocked by a sibling
        moveTo(p, p[0].cell.row, p[0].cell.column);
        remaining.splice(i, 1);
        moved = true;
      }
      if (moved || remaining.length === 0) continue;
      // Every remaining target is blocked by another remaining child — a
      // permutation CYCLE. Park one of them in a cell nobody wants and that
      // nobody currently holds; the next pass then has a free target.
      const occ2 = liveOccupancy();
      const wanted = {};
      for (const p of remaining) wanted[cellKey(p[0].cell.row, p[0].cell.column)] = true;
      let spare = null;
      for (let r = 0; r < rowCount && !spare; r++) {
        for (let c = 0; c < colCount && !spare; c++) {
          const k = cellKey(r, c);
          if (!occ2[k] && !wanted[k]) spare = { r: r, c: c };
        }
      }
      if (!spare) {
        throw new Error(
          'grid-placement-cycle-no-spare: the declared ' + rowCount + 'x' + colCount +
          ' grid has no free cell to break a placement cycle through — refusing rather than throwing P3 mid-script'
        );
      }
      moveTo(remaining[0], spare.r, spare.c);
    }
    for (const p of placed) {
      if (p[0].cell.rowSpan) p[1].gridRowSpan = p[0].cell.rowSpan;
      if (p[0].cell.columnSpan) p[1].gridColumnSpan = p[0].cell.columnSpan;
    }
  }
  for (const p of inFlow) {
    const cs = p[0], cn = p[1];
    if (cs.type === 'text') continue; // text hugs its glyphs (P4's fence)
    // G8: a child that declares its OWN intrinsic axis keeps it — FILL would
    // silently overwrite the hug applied by that child's own applyGridHug.
    const childGrid = cs.layout && cs.layout.grid ? cs.layout.grid : null;
    // G3′ (2026-08-08, probe GP14) — FILL AND HUG ON THE SAME AXIS IS CIRCULAR.
    // G3's default is that a placed part fills both axes of its cell. On an axis
    // the PARENT hugs, that makes the track's size a function of the child and
    // the child's size a function of the track: Figma resolves the loop by
    // FREEZING whatever box the node already had. Measured live: a hugging
    // two-column root with two FILL slots reported layoutSizingVertical 'HUG'
    // and stayed 640x100; the instant its children stopped filling, the root
    // collapsed to the real content height, and restoring FILL did not undo it.
    // A frozen box is worse than a wrong one — it is a stale box that reads as
    // a measurement. So on a hugged axis the child HUGS (its own content is what
    // the track must measure) and never fills. CSS agrees: against a
    // fit-content track, align-self:stretch resolves to the content size — the
    // track is sized first and the child stretches into the RESULT.
    // A non-auto-layout frame refuses HUG (P4) and keeps its drawn box, which is
    // exactly the right contribution.
    const hugW = !!(l.grid.hugWidth || (childGrid && childGrid.hugWidth));
    const hugH = !!(l.grid.hugHeight || (childGrid && childGrid.hugHeight));
    // REJECTED-SETS ROUND (fluent.dialog actions): G3's FILL is stretch-by-
    // ABSENCE — a child that CARRIES an alignment on an axis resolves to its
    // content size there (CSS: justify-self/align-self beat the stretch
    // default), so an aligned axis HUGS and never fills. Filling it drew the
    // dialog's Close button 267px wide (modal) and collapsed it to 0 inside
    // the hugging non-modal grid (the FILL-in-HUG degenerate cycle).
    const alignedW = !!(cs.cell && cs.cell.hAlign);
    const alignedH = !!(cs.cell && cs.cell.vAlign);
    if (!cs.fixedWidth && !(cs.lits && cs.lits.width !== undefined) && !hugW && !alignedW) {
      try { cn.layoutSizingHorizontal = 'FILL'; } catch (e) { degrade('FC-RT-GRID-SIZING-REFUSED', cn, 'layoutSizingHorizontal FILL refused; the grid child keeps its drawn width', e); }
    } else if ((l.grid.hugWidth || alignedW) && !cs.fixedWidth && !(cs.lits && cs.lits.width !== undefined)) {
      try { cn.layoutSizingHorizontal = 'HUG'; } catch (e) { degrade('FC-RT-GRID-SIZING-REFUSED', cn, 'layoutSizingHorizontal HUG refused; the grid child keeps its drawn width', e); }
    }
    if (!cs.fixedHeight && !(cs.lits && cs.lits.height !== undefined) && !hugH && !alignedH) {
      try { cn.layoutSizingVertical = 'FILL'; } catch (e) { degrade('FC-RT-GRID-SIZING-REFUSED', cn, 'layoutSizingVertical FILL refused; the grid child keeps its drawn height', e); }
    } else if ((l.grid.hugHeight || alignedH) && !cs.fixedHeight && !(cs.lits && cs.lits.height !== undefined)) {
      try { cn.layoutSizingVertical = 'HUG'; } catch (e) { degrade('FC-RT-GRID-SIZING-REFUSED', cn, 'layoutSizingVertical HUG refused; the grid child keeps its drawn height', e); }
    }
  }
  for (const p of placed) {
    if (p[0].cell.hAlign) p[1].gridChildHorizontalAlign = p[0].cell.hAlign;
    if (p[0].cell.vAlign) p[1].gridChildVerticalAlign = p[0].cell.vAlign;
  }
  // G8 — LAST, after resize and after every child (GP4b).
  applyGridHug(parent, spec.layout);
}
`
    : '';
const gridChildrenCall = (has: boolean, args: string): string =>
  has ? `
  applyGridChildren(${args});` : '';

/** v9 shape placement: layoutPositioning ABSOLUTE + constraints + exact
 *  offsets vs the parent box, AFTER append (mirrors applyOverlay). */
const absoluteRuntime = (has: boolean, hasStrokedPath = false, hasNativePath = false, hasNativeLine = false, hasCapturedGeometry = false, hasInstanceAffine = false): string =>
  has
    ? `
${hasCapturedGeometry ? `
const resolveCapturedNativeGeometry = ${resolveNativeAbsoluteGeometry.toString()};
function applyCapturedAbsolute(parent, childNode, childSpec) {
  const box = resolveCapturedNativeGeometry(childSpec.capturedAbsoluteGeometry,{width:parent.width,height:parent.height},childSpec.shape?.rotation ?? 0);
  if (box.width<=0 || box.height<=0) throw Error('absolute-placement-native-zero-extent-unqualified');
  if (parent.layoutMode !== 'NONE') childNode.layoutPositioning = 'ABSOLUTE';
  childNode.resize(box.width,box.height);
  childNode.x=box.x;childNode.y=box.y;childNode.constraints=box.constraints;
}
` : ''}// v9 shape placement: exact offsets vs the parent box, after append.
function applyShapeAbsolute(parent, childNode, childSpec) {
  if (!childSpec.absolute) return;${hasInstanceAffine ? `
  if (childSpec.instanceAffineAllocation) {
    const a=childSpec.instanceAffineAllocation;
    if(childSpec.instanceAffineFill){
      const fill=childSpec.instanceAffineFill,m=a.normalizedTransform;
      for(const [axis,index] of [['width',0],['height',1]])if((Math.abs(m[0][index])>0.5&&fill.width)||(Math.abs(m[1][index])>0.5&&fill.height))childNode.setBoundVariable(axis,null);
      childNode.resize(a.localSize.width,a.localSize.height);
    }
    if (parent.layoutMode !== 'NONE' || Math.abs(childNode.width-a.localSize.width)>0.0001 || Math.abs(childNode.height-a.localSize.height)>0.0001)
      throw Error('instance-affine-native-local-size-mismatch:'+childNode.id);
    childNode.relativeTransform=a.normalizedTransform.map(row=>row.slice());
    if(childSpec.instanceAffineFill)childNode.constraints={horizontal:childSpec.instanceAffineFill.width?'STRETCH':'MIN',vertical:childSpec.instanceAffineFill.height?'STRETCH':'MIN'};
    return;
  }
` : ''}${hasCapturedGeometry ? `
  if (childSpec.capturedAbsoluteGeometry) { applyCapturedAbsolute(parent,childNode,childSpec); return; }
` : ''}${hasNativeLine ? `
  if (childSpec.shape && childSpec.shape.kind === 'line') return; // dedicated zero-height placement below
` : ''}${hasNativePath ? `
  if (childSpec.pathParentViewport) {
    const v = childSpec.pathParentViewport;
    if (parent.layoutMode !== 'NONE' ||
        parent.width !== v.width && parent.width !== Math.fround(v.width) ||
        parent.height !== v.height && parent.height !== Math.fround(v.height))
      throw new Error('filled-path-native-parent-basis-mismatch:' + parent.id);
    childNode.constraints = { horizontal: 'SCALE', vertical: 'SCALE' };
    childNode.x = v.x; childNode.y = v.y;
    return;
  }` : ''}${hasStrokedPath ? `
  if (childSpec.shape && childSpec.shape.kind === 'stroked-path') {
    const v = childSpec.shape.strokePath.viewport;
    if (parent.layoutMode !== 'NONE' ||
        parent.width !== v.width && parent.width !== Math.fround(v.width) ||
        parent.height !== v.height && parent.height !== Math.fround(v.height))
      throw new Error('stroked-path-native-parent-basis-mismatch:' + parent.id);
    childNode.constraints = childSpec.shape.strokePath.constraints || { horizontal: 'SCALE', vertical: 'SCALE' };
    childNode.x = v.x; childNode.y = v.y;
    return;
  }` : ''}
  try {
    // CSS overflow:visible — unclip parent AND FRAME/COMPONENT ancestors so
    // overhanging absolute thumbs (Slider left:-10) aren't half-cut by a
    // grandparent track that still defaults to clipsContent:true.
    for (let n = parent; n && 'clipsContent' in n; n = n.parent) {
      if (n.type === 'COMPONENT_SET' || n.type === 'PAGE' || n.type === 'SECTION') break;
      if (dsDeclaredClipStops(n)) break;
      n.clipsContent = false;
      dsOverhangUnclip.add(n.id);
    }
    childNode.layoutPositioning = 'ABSOLUTE';
    const a = childSpec.absolute;
    // absolute-position round: STRETCH pins BOTH sides — size derives from
    // the parent box minus the offsets (rail: left 0 + right 0, fixed height).
    if (a.h === 'STRETCH' || a.v === 'STRETCH') {
      const w2 = a.h === 'STRETCH' ? Math.max(parent.width - (a.left || 0) - (a.right || 0), 0.01) : childNode.width;
      const h2 = a.v === 'STRETCH' ? Math.max(parent.height - (a.top || 0) - (a.bottom || 0), 0.01) : childNode.height;
      childNode.resize(w2, h2);
    }
    childNode.constraints = {
      horizontal: a.h === 'STRETCH' ? 'STRETCH' : a.h === 'MAX' ? 'MAX' : a.h === 'CENTER' ? 'CENTER' : 'MIN',
      vertical: a.v === 'STRETCH' ? 'STRETCH' : a.v === 'MAX' ? 'MAX' : a.v === 'CENTER' ? 'CENTER' : 'MIN',
    };
    if (a.h === 'STRETCH' || a.v === 'STRETCH') {
      childNode.x = a.h === 'STRETCH' ? (a.left || 0) : childNode.x;
      childNode.y = a.v === 'STRETCH' ? (a.top || 0) : childNode.y;
      if (a.h !== 'STRETCH' && a.left !== undefined) childNode.x = a.left;
      if (a.h !== 'STRETCH' && a.right !== undefined) childNode.x = parent.width - a.right - childNode.width;
      if (a.v !== 'STRETCH' && a.top !== undefined) childNode.y = a.top;
      if (a.v !== 'STRETCH' && a.bottom !== undefined) childNode.y = parent.height - a.bottom - childNode.height;
      return;
    }
    const w = childSpec.shape ? childSpec.shape.width : childNode.width;
    const h = childSpec.shape ? childSpec.shape.height : childNode.height;
    // Center of the intrinsic box in parent coordinates (MIN pins left/top,
    // MAX pins right/bottom, CENTER centers):
    const cx = a.left !== undefined ? a.left + w / 2 : a.right !== undefined ? parent.width - a.right - w / 2 : parent.width / 2;
    const cy = a.top !== undefined ? a.top + h / 2 : a.bottom !== undefined ? parent.height - a.bottom - h / 2 : parent.height / 2;
    // Unrotated nodes already expose local coordinates. Going through world
    // bounding boxes introduces cancellation and loses fractional positions.
    if (!childSpec.rotation && !(childSpec.shape && childSpec.shape.rotation)) {
      childNode.x = a.left !== undefined ? a.left : a.right !== undefined ? parent.width - a.right - childNode.width : (parent.width - childNode.width) / 2;
      childNode.y = a.top !== undefined ? a.top : a.bottom !== undefined ? parent.height - a.bottom - childNode.height : (parent.height - childNode.height) / 2;
      return;
    }
    // Rotation moves the measured box — correct against the actual bounds.
    const bb = childNode.absoluteBoundingBox;
    const pb = parent.absoluteBoundingBox;
    if (bb && pb) {
      childNode.x += cx - bb.width / 2 - (bb.x - pb.x);
      childNode.y += cy - bb.height / 2 - (bb.y - pb.y);
    } else {
      childNode.x = cx - w / 2;
      childNode.y = cy - h / 2;
    }
  } catch (e) { degrade('FC-RT-OUT-OF-FLOW-PLACEMENT-REFUSED', childNode, 'the out-of-flow placement was refused (parent not auto-layout); the child stayed in flow', e); }
}
`
    : '';
const absoluteCall = (has: boolean, args: string): string =>
  has ? `
    applyShapeAbsolute(${args});` : '';

/** B-3 finding 5: inset-0 overlay lowering — layoutPositioning ABSOLUTE,
 *  x/y 0, STRETCH/STRETCH constraints, sized to the parent, inserted BEHIND
 *  the in-flow siblings (index 0). Runs at the END of the per-child block so
 *  the empty-frame FILL default (which an out-of-flow node must not keep)
 *  is overridden, and only after appendChild (ABSOLUTE requires an
 *  auto-layout parent). Conditional emission — the golden discipline. */
const insetOverlayRuntime = (has: boolean): string =>
  has
    ? `
// B-3 finding 5: an inset-0 overlay part (top/right/bottom/left all 0) is
// lowered out of flow — ABSOLUTE, stretched to the parent, BEHIND the
// in-flow siblings — matching the declared anatomy and the HTML render.
function applyInsetOverlay(parent, childNode, childSpec) {
  if (!childSpec.insetOverlay) return;
  try {
    // CSS overflow:visible — unclip parent AND FRAME/COMPONENT ancestors so
    // overhanging thumbs/rails aren't clipped by a grandparent track
    // (Astryx Slider semi-circle residual under default clipsContent:true).
    for (let n = parent; n && 'clipsContent' in n; n = n.parent) {
      if (n.type === 'COMPONENT_SET' || n.type === 'PAGE' || n.type === 'SECTION') break;
      if (dsDeclaredClipStops(n)) break;
      n.clipsContent = false;
      dsOverhangUnclip.add(n.id);
    }
    // Round 5f (B5E finding 3): only a childless BACKDROP overlay (an
    // inset:0 fill layer — TextField's backdrop) lowers BEHIND the in-flow
    // siblings (index 0). A CONTENT overlay that carries glyphs (the Checkbox
    // check, the RadioButton dot, a remove button) must stay ON TOP at its
    // natural post-backdrop index — else the opaque backdrop sibling paints
    // over the glyph (the checkbox backdrop-over-glyph z-order the owner saw,
    // previously hand-corrected on canvas each re-amend).
    // Absolute-position round: the backdrop shove applies ONLY to true
    // inset-0 backdrops (no offsets). An OFFSET overlay (Slider's rail/track
    // at their y positions) keeps its compile-time paint order — the shove
    // was inverting rail/track stacking.
    if ((!childNode.children || childNode.children.length === 0) && !childSpec.insetOffsets) {
      parent.insertChild(0, childNode);
    }
    childNode.layoutPositioning = 'ABSOLUTE';
    // Inset allocation owns both axes; HUG would collapse a frame back to
    // its content after a later layout pass, despite STRETCH constraints.
    if (childNode.layoutMode && childNode.layoutMode !== 'NONE') {
      childNode.primaryAxisSizingMode = 'FIXED';
      childNode.counterAxisSizingMode = 'FIXED';
    }
    const o = childSpec.insetOffsets || { top: 0, right: 0, bottom: 0, left: 0 };
    // Astryx Slider thumb finding: inset overlays with fixedWidth/fixedHeight
    // (20×20 disk) must NOT STRETCH into a hug-zero display:contents parent —
    // that collapsed thumbs into 1px lines / semi-circles. Keep intrinsic size.
    const fw = childSpec.fixedWidth && typeof childSpec.fixedWidth.px === 'number' ? childSpec.fixedWidth.px : childSpec.lits && typeof childSpec.lits.width === 'number' ? childSpec.lits.width : null;
    const fh = childSpec.fixedHeight && typeof childSpec.fixedHeight.px === 'number' ? childSpec.fixedHeight.px : childSpec.lits && typeof childSpec.lits.height === 'number' ? childSpec.lits.height : null;
    if (fw != null || fh != null) {
      childNode.constraints = {
        horizontal: fw != null ? 'MIN' : 'STRETCH',
        vertical: fh != null ? 'MIN' : 'STRETCH',
      };
      childNode.x = o.left;
      childNode.y = o.top;
      childNode.resize(
        Math.max(1, fw != null ? fw : (parent.width - o.left - o.right)),
        Math.max(1, fh != null ? fh : (parent.height - o.top - o.bottom)),
      );
    } else {
      childNode.constraints = { horizontal: 'STRETCH', vertical: 'STRETCH' };
      childNode.x = o.left;
      childNode.y = o.top;
      childNode.resize(
        Math.max(1, parent.width - o.left - o.right),
        Math.max(1, parent.height - o.top - o.bottom),
      );
    }
  } catch (e) { degrade('FC-RT-OUT-OF-FLOW-PLACEMENT-REFUSED', childNode, 'the out-of-flow placement was refused (parent not auto-layout); the child stayed in flow', e); }
}
`
    : '';
const insetOverlayCall = (has: boolean, args: string): string =>
  has ? `
    applyInsetOverlay(${args});` : '';

/** ROUND 6 (Dialog live finding) — OUT-OF-FLOW RESIZE POST-PASS.
 *
 *  An out-of-flow child was sized against the parent box AS IT STOOD WHEN
 *  THAT CHILD WAS APPENDED. For a hug-height auto-layout parent the first
 *  child is appended into a parent that is still ~0 tall, so Dialog's
 *  `inset: 0` backdrop — the modal scrim, always child #0 so it paints
 *  behind — was resized to a few pixels and stayed there while the rest of
 *  the content grew the parent around it. That is the SQUAT GREY BAND the
 *  live paste showed: full width, wrong height, paper overlapping it.
 *  STRETCH constraints do not rescue it — Figma applies those when a frame
 *  is RESIZED, not when auto-layout content grows it.
 *
 *  Re-sizing every inset-0 / STRETCH-absolute child against the parent's
 *  FINAL box after the whole subtree is appended is idempotent: for a parent
 *  whose box was already established the numbers are identical, so every
 *  prior contract's canvas is unchanged. */
const outOfFlowResizeRuntime = (has: boolean, hasCapturedGeometry = false, hasIntrinsicAbsolute = false): string =>
  has
    ? `
const outOfFlowBuiltChildren = new WeakMap();
function resizeOutOfFlow(parent, built) {
  outOfFlowBuiltChildren.set(parent, built);
  for (const pair of built) {
    const childSpec = pair[0], childNode = pair[1];
    try {
      ${hasIntrinsicAbsolute ? `if (childSpec.intrinsicAbsolute) { applyShapeAbsolute(parent,childNode,childSpec); } else ` : ''}${hasCapturedGeometry ? `if (childSpec.capturedAbsoluteGeometry) {
        applyCapturedAbsolute(parent,childNode,childSpec);
      } else ` : ''}if (childSpec.insetOverlay) {
        const o = childSpec.insetOffsets || { top: 0, right: 0, bottom: 0, left: 0 };
        childNode.x = o.left || 0;
        childNode.y = o.top || 0;
        const fw = childSpec.fixedWidth && typeof childSpec.fixedWidth.px === 'number' ? childSpec.fixedWidth.px : childSpec.lits && typeof childSpec.lits.width === 'number' ? childSpec.lits.width : null;
        const fh = childSpec.fixedHeight && typeof childSpec.fixedHeight.px === 'number' ? childSpec.fixedHeight.px : childSpec.lits && typeof childSpec.lits.height === 'number' ? childSpec.lits.height : null;
        if (fw != null || fh != null) {
          childNode.resize(
            Math.max(1, fw != null ? fw : (parent.width - (o.left || 0) - (o.right || 0))),
            Math.max(1, fh != null ? fh : (parent.height - (o.top || 0) - (o.bottom || 0))),
          );
        } else {
          childNode.resize(
            Math.max(1, parent.width - (o.left || 0) - (o.right || 0)),
            Math.max(1, parent.height - (o.top || 0) - (o.bottom || 0)),
          );
        }
      } else if (childSpec.absolute && (childSpec.absolute.h === 'STRETCH' || childSpec.absolute.v === 'STRETCH')) {
        const a = childSpec.absolute;
        childNode.resize(
          a.h === 'STRETCH' ? Math.max(parent.width - (a.left || 0) - (a.right || 0), 0.01) : childNode.width,
          a.v === 'STRETCH' ? Math.max(parent.height - (a.top || 0) - (a.bottom || 0), 0.01) : childNode.height,
        );
        if (a.h === 'STRETCH') childNode.x = a.left || 0;
        if (a.v === 'STRETCH') childNode.y = a.top || 0;
      }
    } catch (e) { degrade('FC-RT-ABSOLUTE-PLACEMENT-REFUSED', childNode, 'absolute placement was refused (parent not auto-layout); the child stayed in flow', e); }
  }
  // An ancestor can allocate FILL only after its subtree was constructed.
  // Re-evaluate descendants against that final allocation, using the actual
  // built-node correspondence rather than assuming a child-index mapping.
  for (const pair of built) {
    const nested = outOfFlowBuiltChildren.get(pair[1]);
    if (nested) resizeOutOfFlow(pair[1], nested);
  }
}
`
    : '';
const outOfFlowResizeCall = (has: boolean, args: string): string =>
  has ? `
  resizeOutOfFlow(${args});` : '';

/** Nested absolute/inset unclip runs inside buildNode BEFORE the parent
 *  frame is appended to ITS parent — so a grandparent track (Slider) would
 *  still clip. After append, propagate clipsContent:false upward.
 *
 *  ONLY for a child an OVERHANG actually unclipped. The trigger used to be
 *  `childNode.clipsContent === false`, which is true of very nearly every
 *  frame — CSS overflow defaults to visible, so applyFrameSpec writes
 *  clipsContent=false on all of them — meaning this walked to the root and
 *  unclipped every ancestor for any ordinary child, in any contract that
 *  carried a single absolute or inset overlay anywhere. That is far wider than
 *  the comment above claims, and it is why the first FC-OVERFLOW-CLIP-LOST
 *  build refused on MUI Checkbox: nothing overhung the clip-declaring node,
 *  an ordinary unclipped child simply walked past it. dsOverhangUnclip records
 *  the ancestors applyShapeAbsolute/applyInsetOverlay actually unclipped, so
 *  the propagation carries the overhang fact instead of re-deriving it from a
 *  default. */
const overflowPropagateRuntime = (has: boolean): string =>
  has
    ? `
function propagateOverflowVisible(childNode, parent) {
  if (!childNode || !('clipsContent' in childNode) || childNode.clipsContent !== false) return;
  if (!dsOverhangUnclip.has(childNode.id)) return;
  for (let n = parent; n && 'clipsContent' in n; n = n.parent) {
    if (n.type === 'COMPONENT_SET' || n.type === 'PAGE' || n.type === 'SECTION') break;
    if (dsDeclaredClipStops(n)) break;
    n.clipsContent = false;
    dsOverhangUnclip.add(n.id);
  }
}
`
    : '';
const overflowPropagateCall = (has: boolean, child: string, parent: string): string =>
  has ? `
    propagateOverflowVisible(${child}, ${parent});` : '';

/** v14 literals: literal-fidelity channel application (applyFrameSpec tail).
 *  Emitted ONLY when a compiled spec carries lits — contracts without
 *  literals emit byte-identical scripts (the golden discipline, same as
 *  shapeRuntime/opacityRuntime). */
/** R7 LITERAL INK: the TEXT node's literal fill — a plain SOLID paint, the
 *  text twin of lits.fillColor. Emitted only when a spec carries it. */
const textFillLitRuntime = (has: boolean): string =>
  has
    ? `
    else if (spec.textFillLit) node.fills = [{ type: 'SOLID', color: { r: spec.textFillLit.r, g: spec.textFillLit.g, b: spec.textFillLit.b }, opacity: spec.textFillLit.a === undefined ? 1 : spec.textFillLit.a }];`
    : '';

const litsRuntime = (has: boolean, hasStrokeColor = false): string =>
  has
    ? `
  if (spec.lits) {
    // v14 literals: no variable to bind — plain values, compile-parsed.
    const li = spec.lits;
    if (li.paddingTop !== undefined) node.paddingTop = li.paddingTop;
    if (li.paddingBottom !== undefined) node.paddingBottom = li.paddingBottom;
    if (li.paddingLeft !== undefined) node.paddingLeft = li.paddingLeft;
    if (li.paddingRight !== undefined) node.paddingRight = li.paddingRight;
    if (li.itemSpacing !== undefined) node.itemSpacing = li.itemSpacing;
    if (li.radius !== undefined) node.cornerRadius = li.radius;
    if (li.strokeWeight !== undefined) node.strokeWeight = li.strokeWeight;
    if (li.minWidth !== undefined) { try { node.minWidth = li.minWidth; } catch (e) { degrade('FC-RT-MIN-SIZE-REFUSED', node, 'minWidth ' + li.minWidth + ' refused (needs auto-layout); the literal min-width does not draw', e); } }
    if (li.minHeight !== undefined) { try { node.minHeight = li.minHeight; } catch (e) { degrade('FC-RT-MIN-SIZE-REFUSED', node, 'minHeight ' + li.minHeight + ' refused (needs auto-layout); the literal min-height does not draw', e); } }
    // #60 fix 1 (fillClear precedence): a spec-carried fill is NEVER
    // trampled — fillClear only clears when no fill was spec'd. The compile
    // side already drops fillClear when a fill binding exists (applyLiterals);
    // this runtime guard makes the emitted script safe even for hand-fed
    // specs carrying both.
    if (li.fillClear && !spec.fill) node.fills = [];
    else if (li.fillColor) node.fills = [{ type: 'SOLID', color: { r: li.fillColor.r, g: li.fillColor.g, b: li.fillColor.b }, opacity: li.fillColor.a === undefined ? 1 : li.fillColor.a }];
    if (li.radiusCorners) {
      const rc = li.radiusCorners;
      if (rc.tl !== undefined) node.topLeftRadius = rc.tl;
      if (rc.tr !== undefined) node.topRightRadius = rc.tr;
      if (rc.bl !== undefined) node.bottomLeftRadius = rc.bl;
      if (rc.br !== undefined) node.bottomRightRadius = rc.br;
    }
${hasStrokeColor ? `    if (li.strokeColor) node.strokes = [{ type: 'SOLID', color: { r: li.strokeColor.r, g: li.strokeColor.g, b: li.strokeColor.b }, opacity: li.strokeColor.a === undefined ? 1 : li.strokeColor.a }];\n` : ''}    if (li.strokeSides) {
      const sw = li.strokeSides;
      // ELLIPSE/LINE expose strokeWeight only — per-side props throw
      // "Cannot add property strokeTopWeight, object is not extensible"
      // (Tailwind ToggleSwitch thumb live finding, Wave B.1).
      if ('strokeTopWeight' in node) {
        if (sw.top !== undefined) node.strokeTopWeight = sw.top;
        if (sw.right !== undefined) node.strokeRightWeight = sw.right;
        if (sw.bottom !== undefined) node.strokeBottomWeight = sw.bottom;
        if (sw.left !== undefined) node.strokeLeftWeight = sw.left;
      } else {
        const w = sw.top !== undefined ? sw.top : (sw.right !== undefined ? sw.right : (sw.bottom !== undefined ? sw.bottom : sw.left));
        if (w !== undefined) node.strokeWeight = w;
      }
    }
    if (li.width !== undefined || li.height !== undefined) {
      node.resize(li.width !== undefined ? li.width : node.width, li.height !== undefined ? li.height : node.height);
      // GRID's primary axis is HORIZONTAL (GP1b: primaryAxisSizingMode='AUTO'
      // reads back as layoutSizingHorizontal 'HUG'), like a HORIZONTAL frame.
      const gm = (spec.layout || { mode: 'HORIZONTAL' }).mode;
      const horizontalIsPrimary = gm === 'HORIZONTAL' || gm === 'GRID';
      if (li.width !== undefined) {
        if (horizontalIsPrimary) node.primaryAxisSizingMode = 'FIXED'; else node.counterAxisSizingMode = 'FIXED';
      }
      if (li.height !== undefined) {
        if (horizontalIsPrimary) node.counterAxisSizingMode = 'FIXED'; else node.primaryAxisSizingMode = 'FIXED';
      }
    }
  }`
    : '';

/** Contract → the single-component sync script text. #60 fix 2: the emitted
 *  runtime is AMEND-CAPABLE — it shares the batch sync runtime (syncOne →
 *  amendSet / amendComponent), so re-running a committed per-component
 *  script reconciles an existing component (set) IN PLACE via the identity
 *  markers instead of returning create-only `{ skipped }` (Phase B-2 named
 *  finding 1). The minted-variable preamble and the referee validation are
 *  unchanged from the create-only emitter. */
function buildComponentScript(
  contract: Contract,
  byId: Map<string, Contract>,
  fileKeyOverride?: string,
  mintedTokens?: Record<string, unknown>,
  draftPaint=false,
): string {
  // The referee, same wording as emitReact: an invalid contract refuses BY
  // NAME on the canvas surface too. The gauntlet census found this was the
  // one emitter that never called validateContract — every referee-violating
  // set still emitted a sync script while react/html/react-inline refused.
  const refereeErrors: string[] = [];
  const validationContract=draftPaint?structuredClone(contract):contract;
  if(draftPaint)for(const {part} of walkAnatomy(validationContract)){delete part.solidFillComposition;delete part.solidFillCompositionByCombination;delete part.solidFillCompositionSourceBinding;delete part.solidFillCompositionToken;}
  validateContract(validationContract, byId, refereeErrors, input.icons, { drawnVariants: 'figma-domain' },input.tokens);
  refereeErrors.push(...instanceAffineTokenErrors(contract,byId,input.tokens));
  refereeErrors.push(...instanceInsideStrokeTokenErrors(contract,byId,input.tokens));
  if (refereeErrors.length > 0) {
    throw new Error(
      `Refused — ${refereeErrors.length} contract violation(s):\n${refereeErrors.map((e) => `  - ${e}`).join('\n')}`,
    );
  }
  const data = compileComponentData(contract, byId, draftPaint?boundPaintPermit:undefined);
  if (nativeCandidateData.has(data)) throw new Error('NATIVE_SOURCE_CANDIDATE_WRITE_CONTEXT_REQUIRED');
  if (data.rootSlot?.textTemplate === 1) throw new Error('FIGMA_SLOT_TEXT_TEMPLATE_REQUIRES_SCOPED_MODES');
  return buildSyncScript([data], fileKeyOverride ?? contract.bindings.figma.anchors.fileKey, {
    header: `// GENERATED by scripts/generate-figma.ts — DO NOT EDIT.
// Source of truth: contracts/${contract.id.replace(/^[^.]+\./, '')}.contract.json (${contract.id} v${contract.version})
// Amend-capable (#60): an existing component (set) carrying our identity
// marker is reconciled IN PLACE (same node id + key); unchanged specs skip.`,
    preamble: mintedPreamble(mintedTokens, resolveLiteral),
    variableCollection,
  });
}


/** Internal full-writer comparison route; public writing supports literal paint. */
function buildComponentScriptDraftPaintQualification(contract:Contract,byId:Map<string,Contract>,fileKeyOverride?:string,mintedTokens?:Record<string,unknown>):string {
  solidFillCompositionRules(contract,undefined,undefined,byId);
  return buildComponentScript(contract,byId,fileKeyOverride,mintedTokens,true);
}


// ---------------------------------------------------------------------------
// Batch script emission — several components per script (minified specs),
// same runtime as the per-component scripts but parameterized and looped.
// Existing components are skipped, so batches are safe to re-run.
// ---------------------------------------------------------------------------

/** Batch inputs must be unchanged objects returned by this engine's guarded
 * compileComponentData. Serialized copies and caller-built descriptors are
 * not a supported writer boundary; callers must compile their Contracts. */
function buildBatchScript(datas: ComponentData[], fileKey: string | null, previousDatas?: ComponentData[]): string {
  for (const data of [...datas,...previousDatas??[]]) {
    if(boundPaintData.has(data))throw Error('BOUND_PAINT_COMPARISON_ONLY');
    if (nativeCandidateData.has(data) || Object.hasOwn(data, 'nativeSourceCandidate') || Object.hasOwn(data, 'nativeContractDraft') ||
        dataSome(data, (spec) => Object.hasOwn(spec, 'nativeContractSample') || Object.hasOwn(spec, 'nativeContractPart') || Object.hasOwn(spec, 'nativeSourcePart') || Object.hasOwn(spec, 'nativeSourceVisible') || Object.hasOwn(spec, 'nativeSourceSample'))) {
      throw new Error('NATIVE_SOURCE_CANDIDATE_WRITE_CONTEXT_REQUIRED');
    }
    // Raw or mutated ComponentData cannot provide a route around guarded
    // Contract compilation. The production batch shell passes these exact
    // compiler outputs, so its generated bytes remain unchanged.
    if (compiledData.get(data) !== canonicalJson(data)) throw new Error('FIGMA_COMPONENT_DATA_UNVERIFIED');
    if (data.rootSlot?.textTemplate === 1) throw new Error('FIGMA_SLOT_TEXT_TEMPLATE_REQUIRES_SCOPED_MODES');
  }
  let propertyAmends: InstancePropertyAmend[] | undefined;
  if(previousDatas){
    if(previousDatas.length!==datas.length || new Set(previousDatas.map(d=>d.contractId)).size!==previousDatas.length)throw Error('INSTANCE_PROPERTY_AMEND_PREVIOUS_DOMAIN_MISMATCH');
    propertyAmends=datas.map(next=>{const before=previousDatas.find(d=>d.contractId===next.contractId);if(!before)throw Error('INSTANCE_PROPERTY_AMEND_PREVIOUS_MISSING');return planInstancePropertyAmend(before,next);});
  }
  return buildSyncScript(datas, fileKey, {
    header: `// GENERATED by scripts/generate-figma.ts — DO NOT EDIT.
// Batch sync: ${datas.map((d) => d.setName).join(', ')} (unchanged components skip; changed ones amend in place).`,
    propertyAmends,
    preamble: '',
  });
}

/** Host-only create door. Recompiles the Contract through the authenticated
 * source registry; never accepts serialized ComponentData as write authority.
 * Mains stay empty; supplied source samples fill separate comparison instances.
 * Independent native readback remains a separate phase. No Contract is accepted. */
function buildNativeSourceComponentScript(
  contract: Contract,
  byId: Map<string, Contract>,
  context: NativeSourceWriteContext,
): string {
  const data = compileComponentData(contract, byId);
  if (!nativeCandidateData.has(data) || !input.nativeSourceCandidate ||
      compiledData.get(data) !== canonicalJson(data)) {
    throw new Error('NATIVE_SOURCE_CANDIDATE_TRUSTED_CONTEXT_MISSING');
  }
  const source = resolveNativeSourceProjection(contract, {
    tokens: input.tokens, mode: input.mode ?? 'light', brand: input.brand ?? 'default',
  }, input.nativeSourceCandidate);
  const boundNames = new Set<string>();
  dataSome(data, spec => {
    if (!spec.nativeSourcePart || !['root', 'frame', 'slot'].includes(spec.type) ||
        spec.slotDefault?.length || spec.visibleProp || spec.slotOptional || spec.margins || spec.insetOverlay) {
      throw new Error('NATIVE_SOURCE_CANDIDATE_PART_PAIRING_INVALID');
    }
    for (const value of Object.values(spec.bindings ?? {})) boundNames.add(value);
    for (const value of [spec.fill, spec.stroke, spec.fixedWidth?.varName, spec.fixedHeight?.varName]) {
      if (value) boundNames.add(value);
    }
    return false;
  });
  const comparisons = context.comparisons ? prepareNativeSourceComparisons(contract, data, source.projection, context.comparisons) : undefined;
  const prepared = prepareNativeSourceWrite(source.projection, context, [...boundNames], comparisons);
  // Distinct operation machine identity prevents this unaccepted projection
  // becoming an ordinary Contract sync target later. Source identity lives in
  // separate provenance metadata, never in an adopted canonical anchor.
  const scoped = { ...data, contractId: prepared.descriptor.machineId, anchorKey: null };
  return wrapNativeSourceWrite(prepared, buildSyncScript([scoped], context.operation.fileKey, {
    header: '// Shared renderer: operation-scoped empty native source mains.',
    preamble: '', nativeSource: true, nativeComparisons: !!comparisons, nativeSampleSpecs: prepared.sampleSpecs,
  }));
}

/** Host inspection path for a normal Contract draft. This deliberately does not
 * synthesize the paused retained-runtime candidate's template/binding identity.
 * Recompile on every call; annotations and serialized data are not authority. */
function compileNativeContractDraft(
  contract: Contract,
  byId: Map<string, Contract>,
  source: NativeContractDraftSource,
) {
  const errors: string[] = [];
  validateContract(contract, byId, errors, input.icons,undefined,input.tokens);
  errors.push(...instanceAffineTokenErrors(contract,byId,input.tokens));
  errors.push(...instanceInsideStrokeTokenErrors(contract,byId,input.tokens));
  if (errors.length) throw Error('NATIVE_CONTRACT_DRAFT_INVALID: ' + errors.join('; '));
  const data = compileComponentData(contract, byId);
  if (compiledData.get(data) !== canonicalJson(data)) throw Error('FIGMA_COMPONENT_DATA_UNVERIFIED');
  // Current observed React drafts carry one exact token tree. Do not silently
  // claim a theme/brand overlay belongs to the independently observed variables.
  if (Object.keys(input.tokens.semantic).length || Object.keys(input.tokens.light).length ||
      Object.keys(input.tokens.dark).length || Object.values(input.tokens.brands).some(tree => Object.keys(tree).length))
    throw Error('NATIVE_CONTRACT_DRAFT_TOKEN_OVERLAY_UNQUALIFIED');
  return prepareNativeContractDraft(contract, data, source, revisionOf(input.tokens.primitives), {
    mode: input.mode ?? 'light', brand: input.brand ?? 'default',
  });
}

function buildNativeContractDraftScript(
  contract: Contract,
  byId: Map<string, Contract>,
  source: NativeContractDraftSource,
  context: NativeSourceWriteContext,
): string {
  if (context.comparisons) throw Error('NATIVE_CONTRACT_DRAFT_COMPARISON_MAPPING_REQUIRED');
  const draft = compileNativeContractDraft(contract, byId, source);
  const graphInput = context.templateGraph ? compileNativeContractTemplateGraph(contract, byId, source, context.tokens.input).input : undefined;
  const prepared = prepareNativeSourceWrite(draft.projection, context, draft.boundNames, undefined, undefined, graphInput);
  const scoped = { ...draft.component, contractId: prepared.descriptor.machineId, anchorKey: null };
  return wrapNativeSourceWrite(prepared, buildSyncScript([scoped], context.operation.fileKey, {
    header: '// Shared renderer: operation-scoped unaccepted Contract draft.',
    preamble: '', nativeSource: true,
  }), draft.fonts);
}

/** Recompile from the Contract and engine token inputs. Caller-supplied specs
 * or a graph hash never authorize allocation or component writes. */
function compileNativeContractTemplateGraph(contract: Contract, byId: Map<string, Contract>,
  source: NativeContractDraftSource, tokens: NativeRootTextTemplateGraphInput['tokens']) {
  const draft = compileNativeContractDraft(contract, byId, source);
  if (!draft.projection.rootTextTemplate) throw Error('NATIVE_ROOT_TEXT_TEMPLATE_GRAPH_TEMPLATE_REQUIRED');
  if (tokens.source.revision !== source.revision || tokens.source.sourceProgramSha256 !== source.programSha256 ||
      tokens.modes[0]?.sourceMode !== draft.projection.context.mode || tokens.modes[0]?.brand !== draft.projection.context.brand)
    throw Error('NATIVE_ROOT_TEXT_TEMPLATE_GRAPH_SOURCE_CONTEXT');
  const component = compileComponentData(contract, byId);
  if (compiledData.get(component) !== canonicalJson(component)) throw Error('FIGMA_COMPONENT_DATA_UNVERIFIED');
  const graphInput: NativeRootTextTemplateGraphInput = { component,
    source: { contractRevision: draft.projection.contractRevision, tokenRevision: draft.projection.tokenRevision },
    tokens: structuredClone(tokens), renderScope: 'component' };
  return { input: graphInput, graph: planNativeRootTextTemplateGraph(graphInput) };
}

function scopeNativeGraphComponent(data: ComponentData, ids: Map<string, string>) {
  const scoped = structuredClone(data);
  scoped.contractId = ids.get(data.contractId)!;
  const scopedRecipes=new WeakSet<NativeAuthoredTextRecipes>();
  const remapRecipes=(recipes:NativeAuthoredTextRecipes)=>{
    if(scopedRecipes.has(recipes))return;scopedRecipes.add(recipes);
    const id=ids.get(recipes.contractId);if(!id)throw Error('NATIVE_CONTRACT_GRAPH_AUTHORED_DEPENDENCY_UNQUALIFIED');
    recipes.contractId=id;
    for(const variant of recipes.variants)for(const child of variant.instances??[]){
      const dep=ids.get(child.spec.depContractId);if(!dep)throw Error('NATIVE_CONTRACT_GRAPH_AUTHORED_DEPENDENCY_UNQUALIFIED');
      child.spec.depContractId=dep;remapRecipes(child.spec.instanceAuthoredTextRecipes);
    }
  };
  const visit = (spec: NodeSpec) => {
    if(spec.instanceAuthoredTextRecipes)remapRecipes(spec.instanceAuthoredTextRecipes);
    if (spec.depContractId) {
      const id = ids.get(spec.depContractId);
      if (!id) throw Error('NATIVE_CONTRACT_GRAPH_DEPENDENCY_UNQUALIFIED');
      spec.depContractId = id;
      delete spec.depAnchorKey;
    }
    for (const item of spec.slotDefault ?? []) {
      const id = ids.get(item.contractId);
      if (!id) throw Error('NATIVE_CONTRACT_GRAPH_DEPENDENCY_UNQUALIFIED');
      item.contractId = id;
      if(item.depContractId)item.depContractId=id;
      if(item.instanceAuthoredTextRecipes)remapRecipes(item.instanceAuthoredTextRecipes);
      delete item.anchorKey;
    }
    for (const item of spec.slotAccepts ?? []) {
      const id = ids.get(item.contractId);
      if (!id) throw Error('NATIVE_CONTRACT_GRAPH_DEPENDENCY_UNQUALIFIED');
      item.contractId = id;
      delete item.anchorKey;
    }
    spec.children?.forEach(visit);
  };
  [...scoped.variants, ...(scoped.stateVariants ?? [])].forEach(variant => visit(variant.spec));
  return scoped;
}

/** Compile a closed React component graph into one operation-owned native
 * draft. Dependencies are emitted first; every semantic identity is scoped to
 * this operation, while nativeContractPart keeps the original contract
 * revision. The parent remains the readback target. */
function compileNativeContractGraphDraft(
  parent: Contract,
  byId: Map<string, Contract>,
  source: NativeContractDraftSource,
  operationId: string,
  observedLayout?: NativeObservedLayoutContext,
) {
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(operationId) || byId.get(parent.id) !== parent)
    throw Error('NATIVE_CONTRACT_GRAPH_IDENTITY_REQUIRED');
  const ordered = sortByDependencies([...byId.values()]);
  if (ordered.at(-1)?.id !== parent.id)
    throw Error('NATIVE_CONTRACT_GRAPH_PARENT_ORDER_UNQUALIFIED');
  const compiled = ordered.map(contract => compileNativeContractDraft(contract, byId, source));
  if (compiled.some(row => row.projection.rootTextTemplate)) throw Error('NATIVE_CONTRACT_GRAPH_TEXT_TEMPLATE_UNQUALIFIED');
  const ids = new Map(ordered.map(contract => [contract.id, `source-native:${operationId}:${contract.id}`]));
  const components = compiled.map(row => scopeNativeGraphComponent(row.component, ids));
  const parentIndex = ordered.findIndex(contract => contract.id === parent.id);
  if (observedLayout) {
    checkNativeObservedLayout(observedLayout,parent.id);
    components[parentIndex] = applyNativeObservedLayout(components[parentIndex],observedLayout);
  }
  return {
    projection: compiled[parentIndex].projection,
    component: components[parentIndex],
    components,
    componentRevisions: components.map(component => ({ contractId: component.contractId, revision: revisionOf(component) })),
    boundNames: [...new Set(compiled.flatMap(row => row.boundNames))].sort(),
    fonts: [...new Map(compiled.flatMap(row => row.fonts).map(font => [JSON.stringify(font), font])).values()],
  };
}

function buildNativeContractGraphDraftScript(
  parent: Contract,
  byId: Map<string, Contract>,
  source: NativeContractDraftSource,
  context: NativeSourceWriteContext,
  graphVerification?: 1,
) {
  if (graphVerification !== undefined && graphVerification !== 1) throw Error('NATIVE_CONTRACT_GRAPH_VERIFICATION_VERSION');
  if (context.comparisons) throw Error('NATIVE_CONTRACT_GRAPH_COMPARISON_MAPPING_REQUIRED');
  const graph = compileNativeContractGraphDraft(parent, byId, source, context.operation.id, context.observedLayout);
  if (context.observedLayout && graphVerification !== 1) throw Error('NATIVE_OBSERVED_LAYOUT_GRAPH_VERSION_REQUIRED');
  const prepared = prepareNativeSourceWrite(graph.projection, context, graph.boundNames, undefined, undefined, undefined, true);
  return wrapNativeSourceWrite(prepared, buildSyncScript(graph.components, context.operation.fileKey, {
    header: '// Shared renderer: operation-scoped unaccepted Contract graph.',
    preamble: '', nativeSource: true, nativeGraphVerification: graphVerification,
  }), graph.fonts, graphVerification === 1 && graph.components.length > 1);
}

/** Retained-library path. Original anchors and source status remain in the
 * projection; only fresh compiler output receives the operation scope. */
function compileNativePreparedLibrary(parent: Contract, byId: Map<string, Contract>,
  source: NativePreparedLibrarySource, operationId: string, permit?:typeof boundPaintPermit) {
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(operationId) || byId.get(parent.id) !== parent || byId.size < 1 || byId.size > 30)
    throw Error('NATIVE_PREPARED_LIBRARY_IDENTITY_REQUIRED');
  if (source.tokensSha256 !== revisionOf(input.tokens).slice(7)) throw Error('NATIVE_PREPARED_LIBRARY_TOKENS_CHANGED');
  const reached = new Set<string>();
  const reach = (contract:Contract) => {
    if (reached.has(contract.id)) return;
    reached.add(contract.id);
    for (const edge of contractDependencyEdges(contract)) {
      const child = byId.get(edge.id);
      if (!child) throw Error('NATIVE_PREPARED_LIBRARY_DEPENDENCY_MISSING');
      reach(child);
    }
  };
  reach(parent);
  if (reached.size !== byId.size) throw Error('NATIVE_PREPARED_LIBRARY_UNRELATED_COMPONENT');
  const ordered = sortByDependencies([...byId.values()]);
  if (ordered.at(-1)?.id !== parent.id) throw Error('NATIVE_PREPARED_LIBRARY_PARENT_ORDER');
  const context = {mode:input.mode ?? 'light', brand:input.brand ?? 'default'};
  const routed = layeredNativeTokenModes(input.tokens, [{sourceMode:input.mode ?? 'light',brand:context.brand,nativeModeName:'Selected'}]);
  const compiled = ordered.map(contract => {
    const validation=permit===boundPaintPermit?structuredClone(contract):contract;
    if(permit===boundPaintPermit)for(const {part}of walkAnatomy(validation)){delete part.solidFillCompositionSourceBinding;delete part.solidFillCompositionToken;}
    const errors:string[]=[]; validateContract(validation, byId, errors, input.icons, { drawnVariants: 'figma-domain' },input.tokens);
  errors.push(...instanceAffineTokenErrors(contract,byId,input.tokens));
  errors.push(...instanceInsideStrokeTokenErrors(contract,byId,input.tokens));
    if (errors.length) throw Error('NATIVE_PREPARED_LIBRARY_INVALID: ' + errors.join('; '));
    const previous = preferNativeTextVariables; let data: ComponentData;
    preferNativeTextVariables = input.conventions?.has('native-inferred-text-style-as-variables') === true;
    try { data = compileComponentData(contract, byId,permit); } finally { preferNativeTextVariables = previous; }
    if (compiledData.get(data) !== canonicalJson(data)) throw Error('FIGMA_COMPONENT_DATA_UNVERIFIED');
    return prepareNativePreparedLibraryComponent(contract,data,source,routed.modes[0].tokenTreeRevision,context);
  });
  const ids = new Map(ordered.map(contract => [contract.id, `source-native:${operationId}:${contract.id}`]));
  const components = compiled.map(row => ({...scopeNativeGraphComponent(row.component, ids),anchorKey:null}));
  return {projection:compiled.at(-1)!.projection, component:components.at(-1)!, components,
    componentRevisions:components.map(component=>({contractId:component.contractId,revision:revisionOf(component)})),
    boundNames:[...new Set(compiled.flatMap(row=>row.boundNames))].sort(),
    fonts:[...new Map(compiled.flatMap(row=>row.fonts).map(font=>[JSON.stringify(font),font])).values()]};
}
function buildNativePreparedLibraryScript(parent: Contract, byId: Map<string, Contract>,
  source: NativePreparedLibrarySource, context: NativeSourceWriteContext,permit?:typeof boundPaintPermit) {
  if (context.comparisons || context.comparisonRecovery || context.templateGraph)
    throw Error('NATIVE_PREPARED_LIBRARY_CONTEXT_UNQUALIFIED');
  const graph = compileNativePreparedLibrary(parent,byId,source,context.operation.id,permit);
  const prepared = prepareNativeSourceWrite(graph.projection,context,graph.boundNames);
  return wrapNativeSourceWrite(prepared,buildSyncScript(graph.components,context.operation.fileKey,{
    header:'// Shared renderer: operation-scoped retained contract library.',
    preamble:'',nativeSource:true,nativePreparedLibrary:true,nativeGraphVerification:2,
  }),graph.fonts,false,graph.components.map(component=>component.contractId));
}

/** Create comparison instances referencing existing observed mains. The content
 * contract is recompiled here; serialized specs are never executable input. */
function buildNativeContractComparisonScript(contract: Contract, byId: Map<string, Contract>,
  source: NativeContractDraftSource, context: NativeSourceWriteContext, comparison: NativeContractComparisonInput): string {
  const errors: string[] = [];
  validateContract(contract, byId, errors, input.icons,undefined,input.tokens);
  errors.push(...instanceAffineTokenErrors(contract,byId,input.tokens));
  errors.push(...instanceInsideStrokeTokenErrors(contract,byId,input.tokens));
  if (errors.length) throw Error('NATIVE_CONTRACT_COMPARISON_INVALID: ' + errors.join('; '));
  if (context.comparisons || context.operation.fileKey !== comparison.parent.operation.fileKey ||
      (context.operation.id === comparison.parent.operation.id || comparison.instances?.some(ref => ref.parent.operation.id === context.operation.id))) throw Error('NATIVE_CONTRACT_COMPARISON_SCOPE_INVALID');
  if (Object.keys(input.tokens.semantic).length || Object.keys(input.tokens.light).length ||
      Object.keys(input.tokens.dark).length || Object.values(input.tokens.brands).some(tree => Object.keys(tree).length))
    throw Error('NATIVE_CONTRACT_DRAFT_TOKEN_OVERLAY_UNQUALIFIED');
  const data = compileComponentData(contract, byId);
  const compiled = prepareNativeContractComparison(contract, data, source, revisionOf(input.tokens.primitives), {
    mode: input.mode ?? 'light', brand: input.brand ?? 'default',
  }, comparison, input.tokens.primitives);
  const prepared = prepareNativeSourceWrite(compiled.projection, context, compiled.boundNames, undefined, compiled);
  return wrapNativeSourceWrite(prepared, buildSyncScript([data], context.operation.fileKey, {
    header: '// Shared renderer: caller content in an instance of an existing observed main.',
    preamble: '', nativeSource: true, nativeContractComparison: true, nativeNestedComparison: !!compiled.instances?.length, nativeSourceOwnedComparison: !!compiled.instances?.some(ref => ref.contentMode === 'source-owned'), nativeInstanceWidthComparison: compiled.instanceWidth !== undefined, nativeContainerWidthComparison: compiled.containerWidth !== undefined, nativeTextTemplateComparison: !!compiled.textTemplate, nativeComparisonRecovery: !!context.comparisonRecovery, nativeFullWidthComparison: !!compiled.instances?.some(ref => ref.fillWidth), nativeGridComparison: !!compiled.contentSpecPath || !!compiled.instances?.some(ref => ref.contentSpecPath), nativeSampleSpecs: compiled.specs,
  }));
}

/** The ONE sync runtime (create + in-place amend), shared by the batch
 *  script and (#60 fix 2) every per-component script. `preamble` carries the
 *  minted-variable upsert for playground per-component emissions. */
/** Convention svg-box-snapped-as-painted: Chromium paints an svg at its box snapped to the whole pixel (rounded half up);
 *  Figma draws it where its own layout puts it. Once a component is laid out, each svg's drawing (its children) moves by
 *  the difference, relative to its variant; under 0.05 px is left alone, and so is a rotated svg. */
const PAINT_SNAP_RUNTIME = `const paintSnapNodes = [];
function snapPaintedSvgs() {
  for (const node of paintSnapNodes.splice(0)) {
    if (node.removed || node.rotation) continue;
    let variant = node.parent; while (variant && variant.type !== 'COMPONENT') variant = variant.parent;
    if (!variant) continue;
    const at = node.absoluteBoundingBox, origin = variant.absoluteBoundingBox, x = at.x - origin.x, y = at.y - origin.y;
    const dx = Math.floor(x + 0.5) - x, dy = Math.floor(y + 0.5) - y, mx = Math.abs(dx) >= 0.05 ? dx : 0, my = Math.abs(dy) >= 0.05 ? dy : 0;
    if (mx || my) for (const child of node.children) { child.x += mx; child.y += my; }
  }
}
`;

/** Convention text-box-snapped-as-painted: Figma draws a text whose box sits off the whole pixel half a row off its carried
 *  baseline; a box on the whole pixel lands it. Once laid out, a baseline box centered in a horizontal row moves onto the
 *  whole pixel (round half up, relative to its variant): its height changes by -2d so its top moves by d, and its glyph line
 *  by -2d so the baseline stays put. A move under 0.05 px is left alone, and the move is undone if the row's size changes. */
const textBoxSnapRuntime = (placed: boolean): string => `const textSnapNodes = [];
function snapTextBoxes() {
  for (const [node, box${placed ? ', place' : ''}] of textSnapNodes.splice(0)) {
    const row = node.parent;
    if (node.removed || !row || ${placed ? "!row.layoutMode || row.layoutMode === 'NONE'" : "row.layoutMode !== 'HORIZONTAL' || row.counterAxisAlignItems !== 'CENTER'"} || node.layoutPositioning === 'ABSOLUTE') continue;
    let variant = row; while (variant && variant.type !== 'COMPONENT') variant = variant.parent;
    if (!variant) continue;
    const y = node.absoluteBoundingBox.y - variant.absoluteBoundingBox.y, d = Math.floor(y + 0.5) - y, w = row.width, h = row.height;
    if (Math.abs(d) < 0.05) continue;${placed ? `
    // Convention text-box-snapped-in-placed-box: a box its row does not center (aligned to its top, say, by a padding) is
    // held in an auto-layout box of its own size at its place in the flow, d its padding (top, aligned to the top; or
    // bottom, aligned to the bottom, when d is negative), so the text is drawn in flow d lower, its glyph line 2d less.
    if (row.layoutMode !== 'HORIZONTAL' || row.counterAxisAlignItems !== 'CENTER') {
      const refs = node.componentPropertyReferences;
      if (!place || node.visible === false || node.layoutGrow > 0 || node.layoutAlign === 'STRETCH' || node.layoutSizingHorizontal === 'FILL' ||
        node.layoutSizingVertical === 'FILL' || (refs && refs.visible)) continue;
      const holder = figma.createFrame(); holder.name = node.name + ' (pixel box)'; holder.fills = []; holder.clipsContent = false;
      Object.assign(holder, { layoutMode: 'HORIZONTAL', primaryAxisSizingMode: 'FIXED', counterAxisSizingMode: 'FIXED', primaryAxisAlignItems: 'MIN',
        counterAxisAlignItems: d < 0 ? 'MAX' : 'MIN', paddingTop: Math.max(d, 0), paddingBottom: Math.max(-d, 0) });
      holder.resize(node.width, node.height); row.insertChild(row.children.indexOf(node), holder); holder.appendChild(node);
      node.lineHeight = { unit: 'PIXELS', value: box.line - 2 * d };
      if (row.width !== w || row.height !== h) { row.insertChild(row.children.indexOf(holder), node); holder.remove(); node.lineHeight = { unit: 'PIXELS', value: box.line }; }
      continue;
    }` : ''}
    node.lineHeight = { unit: 'PIXELS', value: box.line - 2 * d }; node.resize(node.width, box.height - 2 * d);
    if (row.width !== w || row.height !== h) { node.lineHeight = { unit: 'PIXELS', value: box.line }; node.resize(node.width, box.height); }
  }
}
`;

/** Convention shrunk-text-wraps-at-drawn-width: once its final font is set, a wrapping TEXT takes the width the browser's
 *  lines broke at and grows to its lines; a line count other than the browser's is named, not drawn in silence. */
/** Convention wrapped-text-truncates-at-its-box: once its final font is set, a truncating TEXT held in its styled box
 *  takes the box's width when it is two pixels or more wider than the box (the browser cut it there with its ellipsis),
 *  its height fixed. A box that hugs it, or a text that fits, is left alone: Figma's own text box is a whole number of
 *  pixels wide, up to a pixel past the browser's text, and its font can differ by a fraction more. */
/** Convention truncation-set-after-auto-resize: each truncating text takes its truncation again after every pass that sets
 *  its auto-resize (a NONE write clears truncation in Figma); one the API refuses is named. */
const TRUNCATE_LAST_RUNTIME = `const truncLastNodes = [];
function truncateLast() {
  for (const node of truncLastNodes.splice(0)) { if (node.removed) continue;
    try { node.textTruncation = 'ENDING'; } catch (e) { degrade('FC-RT-TRUNCATION-REFUSED', node, 'textTruncation ENDING refused after layout; the declared ellipsis does not draw', e); } }
}
`;
const TRUNCATED_TEXT_FILL_RUNTIME = `const truncFillNodes = [];
function fillTruncatedTexts() {
  for (const node of truncFillNodes.splice(0)) {
    const box = node.parent;
    if (node.removed || !box || box.type !== 'FRAME' || box.layoutMode !== 'HORIZONTAL') continue;
    if (box.primaryAxisSizingMode === 'AUTO' && box.layoutSizingHorizontal !== 'FILL') continue; // the box hugs its text
    if (node.width - (box.width - box.paddingLeft - box.paddingRight) < 2) continue;
    if (node.textAutoResize !== 'NONE') { const h = node.height; node.textAutoResize = 'NONE'; node.resize(node.width, h); }
    node.layoutSizingHorizontal = 'FILL';
  }
}
`;

/** Convention wrapped-text-baseline-as-drawn: once laid out, a wrapped text is held in an auto-layout box of its own size at
 *  its place in the flow, the shift its padding (top, aligned to the top; or bottom, aligned to the bottom, when negative), so
 *  it is drawn that much lower or higher with its line height kept. A text that fills or grows, is out of flow, or whose box
 *  would change its row's size is left where it is, named. */
const BASELINE_SHIFT_RUNTIME = `const baselineShiftNodes = [];
function shiftTextBaselines() {
  for (const [node, d] of baselineShiftNodes.splice(0)) {
    const row = node.parent;
    if (node.removed || !row) continue;
    if (!row.layoutMode || row.layoutMode === 'NONE' || node.layoutPositioning === 'ABSOLUTE' || node.layoutGrow > 0 || node.layoutAlign === 'STRETCH' ||
      node.layoutSizingHorizontal === 'FILL' || node.layoutSizingVertical === 'FILL') { degrade('FC-RT-TEXT-BASELINE-SHIFT-SKIPPED', node, 'the wrapped text is not a hugging child of an auto-layout row; it stays on the baseline Figma draws'); continue; }
    const w = row.width, h = row.height, box = figma.createFrame(); box.name = node.name + ' (baseline box)'; box.fills = []; box.clipsContent = false;
    Object.assign(box, { layoutMode: 'HORIZONTAL', primaryAxisSizingMode: 'FIXED', counterAxisSizingMode: 'FIXED', primaryAxisAlignItems: 'MIN',
      counterAxisAlignItems: d < 0 ? 'MAX' : 'MIN', paddingTop: Math.max(d, 0), paddingBottom: Math.max(-d, 0) });
    box.resize(node.width, node.height); row.insertChild(row.children.indexOf(node), box); box.appendChild(node);
    // The box keeps within its row's cross size: Figma paints an empty frame's whole box, a text only its ink, so a box past
    // its row would move the painted image's edge where the text alone did not.
    const across = row.layoutMode === 'HORIZONTAL', cross = across ? row.height - row.paddingTop - row.paddingBottom : row.width - row.paddingLeft - row.paddingRight;
    if ((across ? box.height : box.width) > cross) box.resize(across ? box.width : cross, across ? cross : box.height);
    if (row.width !== w || row.height !== h) { row.insertChild(row.children.indexOf(box), node); box.remove(); degrade('FC-RT-TEXT-BASELINE-SHIFT-SKIPPED', node, 'the box would change the size of its row; the text stays on the baseline Figma draws'); }
  }
}
`;

const WRAP_TEXT_RUNTIME = `const wrapNodes = [];
function wrapTexts() {
  for (const [node, wrap] of wrapNodes.splice(0)) {
    if (node.removed) continue;
    node.resize(wrap.px, node.height); node.textAutoResize = 'HEIGHT';
    const lh = node.lineHeight && node.lineHeight.unit === 'PIXELS' ? node.lineHeight.value : 0, lines = lh > 0 ? Math.round(node.height / lh) : 0;
    if (lines !== wrap.lines) degrade('FC-RT-TEXT-WRAP-LINES', node, 'the text breaks into ' + (lines || 'an unread number of') + ' lines at ' + wrap.px + ' px where the browser drew ' + wrap.lines);
  }
}
`;

function buildSyncScript(
  datas: ComponentData[],
  fileKey: string | null,
  opts: { propertyAmends?: InstancePropertyAmend[]; header: string; preamble: string; variableCollection?: string; nativeSource?: boolean; nativePreparedLibrary?: boolean; nativeGraphVerification?: 1 | 2; nativeComparisons?: boolean; nativeContractComparison?: boolean; nativeNestedComparison?: boolean; nativeSourceOwnedComparison?: boolean; nativeFullWidthComparison?: boolean; nativeInstanceWidthComparison?: boolean; nativeContainerWidthComparison?: boolean; nativeTextTemplateComparison?: boolean; nativeComparisonRecovery?: boolean; nativeGridComparison?: boolean; nativeSampleSpecs?: NodeSpec[] },
): string {
  // Comparison content is not a main default or another component, but its
  // text/SVG/literal features must participate in the shared runtime scan.
  const featureDatas = opts.nativeSampleSpecs?.length ? [...datas, {
    ...datas[0], stateVariants: undefined,
    variants: opts.nativeSampleSpecs.map((spec, index) => ({ name: '', row: index, col: 0, spec })),
  }] : datas;
  const hasPreparedTargetRegistry = opts.nativeSource === true && opts.nativePreparedLibrary === true && opts.nativeGraphVerification === 2;
  const callerPropertyBlockers = featureDatas.flatMap(data => nativeCallerPropertyBlockers(data)
    .map(blocker => `${data.contractId}:${blocker.property}:${blocker.nodeName}`));
  if (callerPropertyBlockers.length)
    throw Error('FIGMA_CALLER_SLOT_PROPERTY_BINDING_UNSUPPORTED: ' + callerPropertyBlockers.join(', '));
  const authoredTextScalars:NativeScalarTextRecipe[]=[];
  const collectAuthoredScalars=(recipes:NativeAuthoredTextRecipes)=>{for(const v of recipes.variants){
    for(const plan of v.plans)authoredTextScalars.push(plan.scalar);
    for(const child of v.instances??[])collectAuthoredScalars(child.spec.instanceAuthoredTextRecipes);
  }};
  for(const data of featureDatas)dataSome(data,s=>{
    if(s.instanceAuthoredTextRecipes)collectAuthoredScalars(s.instanceAuthoredTextRecipes);
    for(const item of s.slotDefault??[])if(item.instanceAuthoredTextRecipes)collectAuthoredScalars(item.instanceAuthoredTextRecipes);
    return false;
  });
  const hasFillStack=featureDatas.some(d=>dataSome(d,s=>s.fillStack!==undefined));
  const fillStackImages:string[]=[];
  if(hasFillStack)for(const d of featureDatas)dataSome(d,s=>{for(const p of s.fillStack?.paints??[])if(p.type==='IMAGE'&&!fillStackImages.includes(p.base64))fillStackImages.push(p.base64);return false;});
  let componentSource=JSON.stringify(datas,null,2);
  if(hasFillStack)for(const [i,bytes]of fillStackImages.entries())componentSource=componentSource.split(JSON.stringify(bytes)).join(`FILL_STACK_IMAGES[${i}]`);
  const fillStackAssetSource=hasFillStack?`const FILL_STACK_IMAGES = ${JSON.stringify(fillStackImages)};\n`:'';
  const hasSolidFillComposition = featureDatas.some(d=>dataSome(d,s=>s.solidFillComposition!==undefined));
  const hasBoundSolidFill=featureDatas.some(d=>dataSome(d,s=>s.solidFillCompositionToken!==undefined));
  const hasInstanceRootFill = featureDatas.some(d=>dataSome(d,s=>!!s.instanceRootFill));
  const hasOpacity = featureDatas.some(dataHasOpacity);
  const hasNestedPropertyControls = featureDatas.some(d => d.nestedPropertyControls === 1);
  // A visibility assignment replaces the complete Figma reference map. Text
  // and native slots can already carry another live property on that node.
  // Keep unrelated emitted programs and their runtime hashes unchanged.
  const hasJointPropertyReferences = featureDatas.some(componentHasJointPropertyReferences);
  const hasFilledPath = featureDatas.some((d) => dataSome(d, (x) => x.shape !== undefined && (x.shape as { kind?: string }).kind === 'path'));
  if(featureDatas.some(d=>dataSome(d,s=>!!s.mask?.paintedStroke && !s.nativePaintedStrokeMask)))
    throw Error('NATIVE_PAINTED_MASK_REQUIRES_QUALIFIED_LOWERING');
  const hasNativePath = featureDatas.some(d => dataSome(d, s => s.nativePathViewport === true));
  const hasStrokedPath = featureDatas.some((d) => dataSome(d, (x) => x.shape !== undefined && (x.shape as { kind?: string }).kind === 'stroked-path'));
  const hasNativeLine = featureDatas.some(d => dataSome(d,x => x.shape?.kind === 'line'));
  const hasShape = featureDatas.some((d) => dataSome(d, (x) => x.shape !== undefined));
  const hasMask = featureDatas.some(d => dataSome(d, x => x.mask !== undefined));
  // Golden-guard conditional (round 2 iteration 4): the arc runtime lines are
  // emitted ONLY when some spec carries shape.arc — arc-less corpora (all
  // seven committed libraries) emit byte-identical scripts.
  const hasArc = featureDatas.some((d) => dataSome(d, (x) => x.shape !== undefined && (x.shape as { arc?: unknown }).arc !== undefined));
  const hasShadow = featureDatas.some((d) => dataSome(d, (x) => x.dropShadow !== undefined));
  const hasLineHeight = featureDatas.some((d) => dataSome(d, (x) => x.lineHeight !== undefined)) || authoredTextScalars.some(s=>s.lineHeight!==undefined);
  const hasSlotTextTemplate = featureDatas.some((d) => dataSome(d, (x) => x.slotTextTemplate === true));
  const hasCollapsingSlot = featureDatas.some(d => dataSome(d, x => x.slotCollapseWhenEmpty === true));
  const hasAbsolute = featureDatas.some((d) => dataSome(d, (x) => x.absolute !== undefined));
  const hasNativeAspectRatio = featureDatas.some(d=>dataSome(d,x=>x.nativeAspectRatio!==undefined));
  const hasInstanceAffine = featureDatas.some(d=>dataSome(d,x=>x.affineViewport===true));
  const hasCapturedGeometry = featureDatas.some(d => dataSome(d,x=>x.capturedAbsoluteGeometry !== undefined));
  const hasLits = featureDatas.some((d) => dataSome(d, (x) => x.lits !== undefined));
  // D2: literal stroke COLOUR — feature-gated like every other lits field so
  // a contract that never carries one emits a byte-identical script.
  const hasLitStrokeColor = featureDatas.some((d) => dataSome(d, (x) => x.lits?.strokeColor !== undefined));
  // R7 LITERAL INK: the runtime line is emitted only when a spec carries it,
  // so every existing emission stays byte-identical.
  const hasTextFillLit = featureDatas.some((d) => dataSome(d, (x) => x.textFillLit !== undefined)) || authoredTextScalars.some(s=>s.textFillLit!==undefined);
  // …and the SHAPE branch's literal ring/weight/radius application.
  const hasShapeLits = featureDatas.some((d) =>
    dataSome(d, (x) => x.shape !== undefined && (x.lits?.strokeColor !== undefined || x.lits?.strokeWeight !== undefined || x.lits?.strokeSides !== undefined || x.lits?.radius !== undefined)),
  );
  // A2 grid: the whole GRID runtime (declaration + placement passes) is
  // feature-gated — grid-less corpora emit byte-identical scripts.
  const hasGrid = featureDatas.some((d) => dataSome(d, (x) => x.layout?.mode === 'GRID'));
  // NATIVE SLOTS: the slot runtime (createSlot + unification + the amend
  // rebind + the legacy-INSTANCE_SWAP migration) is feature-gated like the
  // grid runtime — a slot-less contract emits a byte-identical script and
  // never carries a line about slots.
  const hasSlot = featureDatas.some((d) => dataSome(d, (x) => x.type === 'slot'));
  const hasCallerSlots = featureDatas.some(d => dataSome(d, x => x.callerSlotProperty !== undefined ||
    x.type === 'slot' && (x.children ?? []).some(child => child.instanceInk !== undefined || child.instanceStrokeWeight !== undefined)));
  const hasVisibilityOverrides = featureDatas.some(d=>dataSome(d,x=>!!x.visibilityTarget || !!x.instanceVisibility || !!x.textColorTarget || !!x.instanceTextColors || !!x.shapeFillTarget || !!x.instanceShapeFills));
  const hasInstanceInk = featureDatas.some(d => dataSome(d, x => x.instanceInk !== undefined || x.instanceStrokeWeight !== undefined));
  // bindings.figma.absentVariants: the "still holds a declared-absent variant"
  // receipt on the skip path is emitted only for a script that carries such a
  // contract — every other script keeps its bytes.
  const hasAbsentVariants = featureDatas.some((d) => (d.absentVariants?.length ?? 0) > 0);
  const hasDrawnVariants = featureDatas.some(d => d.drawnVariants !== undefined);
  // Convention variant-grid-whole-pixel: each grid column and row steps by its cell's size rounded up, so a variant
  // whose own size is fractional (a measured text width) still starts on a whole pixel, as its export does.
  const cell = (e: string): string => (input.conventions?.has('variant-grid-whole-pixel') ? `Math.ceil(${e})` : e);
  // Convention set-cell-pads-variant-overhang: a component set clips its variants, and Figma's render bounds (the check's
  // image) stop at its edge, so each edge and gap of the variant grid holds the variants' own overhang (the boxes of what
  // they draw outside themselves), at least PAD. With no overhang the placement is the grid above, exactly.
  // @lower emit.placement-cells-hold-overhang
  const overhangCells = input.conventions?.has('set-cell-pads-variant-overhang') === true;
  const placeCellsRuntime = overhangCells ? `
function overhangOf(node) {
  const o = { l: 0, t: 0, r: 0, b: 0 };
  if (node.clipsContent) return o;
  const b = node.absoluteBoundingBox;
  const shown = (paints) => Array.isArray(paints) && paints.some((p) => p.visible !== false && (p.opacity === undefined || p.opacity > 0));
  // what a node draws itself: its text, its shape, or its own visible fill, stroke or effect (a box that draws nothing,
  // such as a floating popover's viewport-sized container, reaches nowhere)
  // strokeWeight is figma.mixed on a node with per-side weights; a comparison on the Symbol throws, so read the sides
  const weighs = (n) => typeof n.strokeWeight === 'number' ? n.strokeWeight > 0
    : ['strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight'].some((k) => typeof n[k] === 'number' && n[k] > 0);
  const draws = (n) => n.type === 'TEXT' ? n.characters !== '' : ['VECTOR', 'RECTANGLE', 'ELLIPSE', 'LINE', 'POLYGON', 'STAR', 'BOOLEAN_OPERATION'].includes(n.type) ||
    shown(n.fills) || (shown(n.strokes) && weighs(n)) || (Array.isArray(n.effects) && n.effects.some((e) => e.visible !== false));
  const walk = (n) => { if (n.visible === false || n.opacity === 0) return;
    if (n !== node && draws(n)) { const a = n.absoluteBoundingBox; if (a) { o.l = Math.max(o.l, b.x - a.x); o.t = Math.max(o.t, b.y - a.y);
      o.r = Math.max(o.r, a.x + a.width - b.x - b.width); o.b = Math.max(o.b, a.y + a.height - b.y - b.height); } }
    if ('children' in n && (n === node || !n.clipsContent)) for (const c of n.children) walk(c); };
  walk(node);
  for (const k of ['l', 't', 'r', 'b']) o[k] = Math.ceil(o[k] - 1e-6);
  return o;
}
function placeCells(target, specByName, rowsN, colsN, keepExtra) {
  const colWs = new Array(colsN).fill(0), rowHs = new Array(rowsN).fill(0);
  const colL = new Array(colsN).fill(0), colR = new Array(colsN).fill(0), rowT = new Array(rowsN).fill(0), rowB = new Array(rowsN).fill(0);
  for (const child of target.children) {
    const sp = specByName.get(child.name);
    if (!sp) continue;
    colWs[sp.col] = Math.max(colWs[sp.col], child.width);
    rowHs[sp.row] = Math.max(rowHs[sp.row], child.height);
    const o = overhangOf(child);
    colL[sp.col] = Math.max(colL[sp.col], o.l); colR[sp.col] = Math.max(colR[sp.col], o.r);
    rowT[sp.row] = Math.max(rowT[sp.row], o.t); rowB[sp.row] = Math.max(rowB[sp.row], o.b);
  }
  // gap before track i: PAD, or what the tracks on either side of it draw outside themselves
  const gaps = (n, before, after) => Array.from({ length: n + 1 }, (_, i) => Math.max(PAD, (i > 0 ? after[i - 1] : 0) + (i < n ? before[i] : 0)));
  const gx = gaps(colsN, colL, colR), gy = gaps(rowsN, rowT, rowB);
  for (const child of target.children) {
    const sp = specByName.get(child.name);
    if (!sp) continue;
    let x = gx[0], y = gy[0];
    for (let i = 0; i < sp.col; i++) x += ${cell('colWs[i]')} + gx[i + 1];
    for (let i = 0; i < sp.row; i++) y += ${cell('rowHs[i]')} + gy[i + 1];
    child.x = x; child.y = y;
  }
  let totalW = colWs.reduce((a, b) => a + ${cell('b')}, 0) + gx.reduce((a, b) => a + b, 0);
  let totalH = rowHs.reduce((a, b) => a + ${cell('b')}, 0) + gy.reduce((a, b) => a + b, 0);
  if (keepExtra) for (const child of target.children) {
    totalW = Math.max(totalW, child.x + child.width + PAD);
    totalH = Math.max(totalH, child.y + child.height + PAD);
  }
  target.resizeWithoutConstraints(totalW, totalH);
}
` : '';
  const hasCallerContent = featureDatas.some(d => dataSome(d, x => x.callerContentProp !== undefined));
  const hasTextBoxPack = featureDatas.some(d => dataSome(d, x => x.textBoxPack !== undefined));
  const hasSelection = featureDatas.some(d => d.selectionApi !== undefined);
  const hasRootSlot = featureDatas.some((d) => dataSome(d, (x) => x.rootSlotContent === true));
  const hasRootSlotFlow = featureDatas.some((d) => dataSome(d, (x) => !!x.rootSlotFlow));
  const hasRootGridSlot = featureDatas.some((d) => dataSome(d, (x) => x.rootSlotGridContent === true));
  const hasGridGapBindings = featureDatas.some((d) => dataSome(d, (x) => x.bindings?.gridRowGap !== undefined || x.bindings?.gridColumnGap !== undefined));
  // FC-SLOT-BIRTH-BOX generalized: the 100x100 birth box is NOT a slot fact.
  // It survives on ANY childless auto-layout node that reports HUG, because a
  // node with no children never triggers the relayout that would dissolve it.
  // Measured live on MUI Divider 83:1610 (a plain COMPONENT, not a slot): 0
  // children, 0 padding, layoutSizingVertical 'HUG' — and 288x100, where the
  // library divider is 288x1. GRID is excluded: a resize on a GRID frame
  // silently reverts HUG tracks to FLEX (G8/GP4b), so the repair would cost
  // more than the defect.
  const hasChildlessBox = featureDatas.some((d) =>
    dataSome(
      d,
      (x) =>
        (x.children ?? []).length === 0 &&
        (x.type === 'slot' || x.type === 'frame' || x.type === 'root') &&
        x.layout?.mode !== 'GRID',
    ),
  );
  const hasFillH = featureDatas.some(d => dataSome(d, x => x.fillH === true));
  const hasWrap = featureDatas.some((d) => dataSome(d, (x) => x.layout?.wrap === true));
  // A COLUMN stack carrying `wrap` is schema-valid and legal CSS, and Figma
  // THROWS on it (layoutWrap is HORIZONTAL-only). Detected statically so the
  // dropped fact is a `†` receipt in the emitted script — the channel the
  // dagger census already counts — rather than a silent skip at runtime.
  const hasColumnWrap = featureDatas.some((d) => dataSome(d, (x) => x.layout?.wrap === true && x.layout?.mode !== 'HORIZONTAL'));
  const hasEffectStack = featureDatas.some((d) => dataSome(d, (x) => x.effectStack !== undefined));
  const hasImagePaint = featureDatas.some(d=>dataSome(d,x=>x.imagePaint!==undefined));
  const hasGradient = featureDatas.some((d) => dataSome(d, (x) => x.gradient !== undefined));
  const hasShapeGradient = featureDatas.some((d) => dataSome(d, (x) => x.type === 'shape' && x.gradient !== undefined));
  const hasInsetOverlay = featureDatas.some((d) => dataSome(d, (x) => x.insetOverlay === true));
  // Round 5d: margin-box wrapper / outline-lowered OUTSIDE strokes /
  // single-paint glyph variable re-binding — all feature-gated so contracts
  // without these facts emit byte-identical scripts (the golden discipline).
  const hasRelativeOffset = featureDatas.some((d) => dataSome(d, (x) => x.relativeOffset !== undefined));
  const hasMargins = featureDatas.some((d) => dataSome(d, (x) => x.margins !== undefined)) || hasRelativeOffset;
  const hasMarginBoxFills = featureDatas.some((d) => dataSome(d, (x) => x.marginBoxFills === true));
  const hasStrokeOutside = featureDatas.some((d) => dataSome(d, (x) => x.strokeOutside === true));
  // Include layout writes only for an explicit outside-layout part or a
  // state width replacing literal or bound sides. Other scripts retain their bytes.
  const hasStrokeOutsideLayout = featureDatas.some((d) => dataSome(d, (x) => x.strokesIncludedInLayout !== undefined));
  // dump v1.36: same discipline — a contract with no whole-pixel text box
  // emits the runtime it always did (createText is born WIDTH_AND_HEIGHT).
  const hasLiteralTextBox=featureDatas.some(d=>dataSome(d,s=>!!s.literalTextBox));
  const hasTextBox = featureDatas.some((d) => dataSome(d, (x) => x.textAutoResize === 'WIDTH_AND_HEIGHT'));
  const hasBaselineBox = featureDatas.some((d) => dataSome(d, (x) => x.baselineBox !== undefined));
  // Convention text-baseline-as-drawn: the glyph line, top-aligned in a box held at the carried line height and measured width.
  const baselineBoxRuntime = hasBaselineBox ? `
    if (spec.baselineBox) { node.lineHeight = { unit: 'PIXELS', value: spec.baselineBox.line }; const w = node.width;
      node.textAutoResize = 'NONE'; node.resize(w, spec.baselineBox.height); node.textAlignVertical = 'TOP'; }` : '';
  const hasSvgPaint = featureDatas.some((d) => dataSome(d, (x) => x.svgPaintVar !== undefined));
  const hasTextExtras = featureDatas.some((d) =>
    dataSome(
      d,
      (x) =>
        x.letterSpacing !== undefined || x.textCase !== undefined || x.textDecoration !== undefined ||
        x.textAlignH !== undefined || x.fontFamily !== undefined || x.textTruncation === true,
    ),
  ) || authoredTextScalars.some(s=>s.fontFamily!==undefined||s.letterSpacing!==undefined||s.textCase!==undefined||s.textDecoration!==undefined);

  const hasAuthoredTextAppearance=featureDatas.some(d=>dataSome(d,s=>!!s.authoredTextAppearance||!!s.instanceAuthoredTextAppearance||!!s.slotDefault?.some(item=>item.instanceAuthoredTextAppearance)));
  const hasSlotDefaultTextSizes=featureDatas.some(d=>dataSome(d,s=>!!s.slotDefault?.some(item=>item.instanceTextSizes)));
  const hasIntrinsicAbsolute=featureDatas.some(d=>dataSome(d,s=>!!s.intrinsicAbsolute));
  const hasIntrinsicPlacement=featureDatas.some(d=>dataSome(d,s=>!!s.intrinsicPlacementTarget||!!s.instanceIntrinsicPlacements||!!s.slotDefault?.some(item=>item.instanceIntrinsicPlacements)));
  const hasScalarTextSize=hasSlotDefaultTextSizes||featureDatas.some(d=>dataSome(d,s=>!!s.textSizeTarget||!!s.instanceTextSizes));
  const hasTextAppearanceWriter=hasScalarTextSize||featureDatas.some(d=>dataSome(d,s=>!!s.textAppearanceTarget||!!s.instanceTextAppearances||!!s.slotDefault?.some(item=>item.instanceTextAppearances)));
  const hasFinalTextAppearances=hasAuthoredTextAppearance||hasTextAppearanceWriter||hasIntrinsicPlacement;
  const hasPaintSnap = featureDatas.some((d) => dataSome(d, (s) => s.paintSnap === true));
  const hasWrapWidth = featureDatas.some((d) => dataSome(d, (s) => s.wrapWidth !== undefined));
  const hasBaselineShift = featureDatas.some((d) => dataSome(d, (s) => s.baselineShift !== undefined));
  const hasTruncFill = featureDatas.some((d) => dataSome(d, (s) => s.truncFill === true));
  const hasTruncLast = featureDatas.some((d) => dataSome(d, (s) => s.truncLast === true));
  const hasTextBoxSnap = featureDatas.some((d) => dataSome(d, (s) => s.textBoxSnap === true));
  const hasTextBoxPlace = featureDatas.some((d) => dataSome(d, (s) => s.textBoxPlace === true));
  if(hasAuthoredTextAppearance&&opts.nativeSource){
    const mark=(s:NodeSpec)=>{if(s.authoredTextScalar)s.authoredTextScalar.nativeWeightBinding=!!(opts.nativeSource&&s.nativeContractPart&&!s.slotTextTemplate&&s.authoredTextScalar.fontWeightVar);
      const markRecipes=(recipes:NativeAuthoredTextRecipes)=>{for(const v of recipes.variants){
        for(const plan of v.plans)plan.scalar.nativeWeightBinding=!!(opts.nativeSource&&plan.scalar.fontWeightVar);
        for(const child of v.instances??[])markRecipes(child.spec.instanceAuthoredTextRecipes);
      }};
      if(s.instanceAuthoredTextRecipes)markRecipes(s.instanceAuthoredTextRecipes);
      for(const item of s.slotDefault??[])if(item.instanceAuthoredTextRecipes)markRecipes(item.instanceAuthoredTextRecipes);
      for(const child of s.children??[])mark(child);
    };for(const C of featureDatas)for(const v of [...C.variants,...(C.stateVariants??[])])mark(v.spec);
  }
  const nativePixelLineHeightBinding = opts.nativeSource ? `
    if (spec.nativeContractPart && !spec.slotTextTemplate && spec.lineHeightVar && spec.lineHeight && spec.lineHeight.unit === 'PIXELS') {
      const variable = need(spec.lineHeightVar), resolved = variable.resolveForConsumer(node);
      if (variable.resolvedType !== 'FLOAT' || typeof resolved?.value !== 'number' || !Number.isFinite(resolved.value) ||
          Math.fround(resolved.value) !== Math.fround(spec.lineHeight.value)) throw new Error('native-line-height-value-mismatch');
      node.setBoundVariable('lineHeight', variable);
    }` : '';
  const scalarTextInitialization=`    node.fontName = { family: 'Inter', style: spec.fontStyle || 'Medium' };
    node.fontSize = spec.fontSize || 16;
    node.characters = spec.characters || '';${lineHeightRuntime(hasLineHeight)}${textExtrasRuntime(hasTextExtras)}${hasTextBox ? `
    // dump v1.36 — THE TEXT BOX SIZES ITSELF TO ITS TEXT where the contract
    // says so (Part.textAutoResize: WIDTH_AND_HEIGHT): a whole-pixel box, the
    // advance rounded up. It is the value createText is born with, so a
    // script with no such spec never names the field (the golden discipline)
    // and reads the same value back; it is written explicitly here so an
    // AMENDED node that had been filled or fixed is put back.
    if (spec.textAutoResize === 'WIDTH_AND_HEIGHT') node.textAutoResize = 'WIDTH_AND_HEIGHT';` : ''}${baselineBoxRuntime}
    if (spec.textStyle) {
      // Exact-definition match compiled in: ride the named style. Text
      // styles own typography only — the bound fill paint below coexists.
      // Fail closed: a compiled textStyle that cannot bind is identity loss.
      const st = await ourTextStyle(spec.textStyle);
      if (!st) {
        throw new Error(
          'text-style-identity-refused: missing local text style "' + spec.textStyle +
          '" (run the tokens sync so ds_contracts/textStyleToken styles exist)',
        );
      }
      try {
        await node.setTextStyleIdAsync(st.id);
      } catch (e) {
        throw new Error(
          'text-style-identity-refused: setTextStyleIdAsync failed for "' + spec.textStyle +
          '": ' + (e && e.message ? e.message : String(e)),
        );
      }
    } else if (spec.fontSizeVar) {
      // FC-WEIGHT-IDENTITY: no style could carry this node's size token (it
      // overrides its group's weight, and Figma clears textStyleId on any
      // fontName write), so the SIZE VARIABLE carries the identity instead.
      // Bound AFTER fontName/fontSize so the literal stays the fallback.
      node.setBoundVariable('fontSize', need(spec.fontSizeVar));
    }
    // Retain the historical identity stamp for round-trip readers. Native
    // contract drafts also bind the actual weight below, so nonstandard
    // variable weights are not reduced to a static face-name fallback.
    node.setSharedPluginData('ds_contracts', 'fontWeightVar', spec.fontWeightVar || '');
${opts.nativeSource ? `    if (spec.nativeContractPart && !spec.slotTextTemplate && spec.fontWeightVar) node.setBoundVariable('fontWeight', need(spec.fontWeightVar));\n` : ''}
    node.setSharedPluginData('ds_contracts', 'lineHeightVar', spec.lineHeightVar || '');${nativePixelLineHeightBinding}${hasSlotTextTemplate ? `
    if (spec.slotTextTemplate) {
      if (spec.fontWeightVar) node.setBoundVariable('fontWeight', need(spec.fontWeightVar));
      if (spec.lineHeightVar) node.setBoundVariable('lineHeight', need(spec.lineHeightVar));
      node.visible = false;
    }` : ''}
    if (spec.textFill) node.fills = [boundPaint(spec.textFill, node)];${textFillLitRuntime(hasTextFillLit)}`;
  const authoredScalarTextRuntime=hasAuthoredTextAppearance?`
async function applyScalarText(node,spec,initialCharacters,reset) {
  if(reset)qualifyScalarTextPaint(spec,node);
  let wantedFont={family:'Inter',style:spec.fontStyle||'Medium'};
  if(reset){
    try{await figma.loadFontAsync(wantedFont);}
    catch(error){throw Error('authored-text-appearance-scalar-font-unavailable');}
    if(spec.fontFamily){
      let loaded=false;
      for(const style of [...new Set([spec.fontStyle||'Medium',(spec.fontStyle||'Medium').split(' ').join('')])]){
        try{wantedFont={family:spec.fontFamily,style};await figma.loadFontAsync(wantedFont);loaded=true;break;}catch(error){}
      }
      if(!loaded)throw Error('authored-text-appearance-scalar-font-unavailable');
    }
    if(spec.fontVariationSettings)wantedFont={...wantedFont,variationSettings:spec.fontVariationSettings};
    await prepareAuthoredFont(wantedFont);
    if(spec.fontVariationSettings&&spec.nativeWeightBinding&&spec.fontWeightVar&&Object.hasOwn(spec.fontVariationSettings,'wght')){
      const weight=need(spec.fontWeightVar).resolveForConsumer(node)?.value;
      if(typeof weight!=='number'||!Number.isFinite(weight)||weight!==spec.fontVariationSettings.wght)throw Error('authored-text-appearance-scalar-axis-weight-conflict');
    }
    for(const field of ['fontSize','fontWeight','lineHeight'])if(node.boundVariables?.[field])node.setBoundVariable(field,null);
    node.lineHeight={unit:'AUTO'};node.letterSpacing={unit:'PIXELS',value:0};
    node.textCase='ORIGINAL';node.textDecoration='NONE';
    node.fills=[{type:'SOLID',color:{r:0,g:0,b:0},opacity:1}];
  }
      node.fontName = { family: 'Inter', style: spec.fontStyle || 'Medium' };
    node.fontSize = spec.fontSize || 16;
    if(initialCharacters!==undefined)node.characters=initialCharacters;${lineHeightRuntime(hasLineHeight)}${textExtrasRuntime(hasTextExtras)}
    if(spec.fontVariationSettings)node.fontName=reset?wantedFont:{family:spec.fontFamily||'Inter',style:spec.fontStyle||'Medium',variationSettings:spec.fontVariationSettings};${hasTextBox ? `
    // dump v1.36 — THE TEXT BOX SIZES ITSELF TO ITS TEXT where the contract
    // says so (Part.textAutoResize: WIDTH_AND_HEIGHT): a whole-pixel box, the
    // advance rounded up. It is the value createText is born with, so a
    // script with no such spec never names the field (the golden discipline)
    // and reads the same value back; it is written explicitly here so an
    // AMENDED node that had been filled or fixed is put back.
    if (spec.textAutoResize === 'WIDTH_AND_HEIGHT') node.textAutoResize = 'WIDTH_AND_HEIGHT';` : ''}${baselineBoxRuntime}
    if (spec.textStyle) {
      // Exact-definition match compiled in: ride the named style. Text
      // styles own typography only — the bound fill paint below coexists.
      // Fail closed: a compiled textStyle that cannot bind is identity loss.
      const st = await ourTextStyle(spec.textStyle);
      if (!st) {
        throw new Error(
          'text-style-identity-refused: missing local text style "' + spec.textStyle +
          '" (run the tokens sync so ds_contracts/textStyleToken styles exist)',
        );
      }
      try {
        await node.setTextStyleIdAsync(st.id);
      } catch (e) {
        throw new Error(
          'text-style-identity-refused: setTextStyleIdAsync failed for "' + spec.textStyle +
          '": ' + (e && e.message ? e.message : String(e)),
        );
      }
    } else if (spec.fontSizeVar) {
      // FC-WEIGHT-IDENTITY: no style could carry this node's size token (it
      // overrides its group's weight, and Figma clears textStyleId on any
      // fontName write), so the SIZE VARIABLE carries the identity instead.
      // Bound AFTER fontName/fontSize so the literal stays the fallback.
      node.setBoundVariable('fontSize', need(spec.fontSizeVar));
    }
    // Retain the historical identity stamp for round-trip readers. Native
    // contract drafts also bind the actual weight below, so nonstandard
    // variable weights are not reduced to a static face-name fallback.
    node.setSharedPluginData('ds_contracts', 'fontWeightVar', spec.fontWeightVar || '');
${opts.nativeSource ? `    if ((spec.nativeContractPart || spec.nativeWeightBinding) && !spec.slotTextTemplate && spec.fontWeightVar) node.setBoundVariable('fontWeight', need(spec.fontWeightVar));\n` : ''}
    node.setSharedPluginData('ds_contracts', 'lineHeightVar', spec.lineHeightVar || '');${nativePixelLineHeightBinding}${hasSlotTextTemplate ? `
    if (spec.slotTextTemplate) {
      if (spec.fontWeightVar) node.setBoundVariable('fontWeight', need(spec.fontWeightVar));
      if (spec.lineHeightVar) node.setBoundVariable('lineHeight', need(spec.lineHeightVar));
      node.visible = false;
    }` : ''}
    if (spec.textFill) node.fills = [boundPaint(spec.textFill, node)];${textFillLitRuntime(hasTextFillLit)}
  if(!reset)return;
  const style=spec.textStyle?await ourTextStyle(spec.textStyle):undefined;
  if(spec.textStyle&&(!style||node.textStyleId!==style.id))throw Error('authored-text-appearance-scalar-style-unqualified');
  const resolveNumber=name=>{const value=need(name).resolveForConsumer(node)?.value;if(typeof value!=='number'||!Number.isFinite(value))throw Error('authored-text-appearance-scalar-variable-unqualified');return value;};
  const styleWeight=font=>nativeScalarFaceWeight(font.style);
  const font=style?style.fontName:authoredExpectedFontName(wantedFont);
  const size=!style&&spec.fontSizeVar?resolveNumber(spec.fontSizeVar):style?style.fontSize:spec.fontSize||16;
  const weight=spec.nativeWeightBinding&&spec.fontWeightVar?resolveNumber(spec.fontWeightVar):style&&typeof style.fontWeight==='number'?style.fontWeight:authoredFontProfiles.get(authoredFontKey(wantedFont))?.fontWeight??styleWeight(font);
  if(!Number.isFinite(weight))throw Error('authored-text-appearance-scalar-weight-unqualified');
  const line=style?style.lineHeight:typeof spec.lineHeight==='number'?{unit:'PIXELS',value:spec.lineHeight}:spec.lineHeight||{unit:'AUTO'};
  const expected={fontName:authoredScalarFontName(font,weight,!!(spec.nativeWeightBinding&&spec.fontWeightVar)),fontSize:size,fontWeight:weight,lineHeight:line,
    letterSpacing:style?style.letterSpacing:{unit:'PIXELS',value:spec.letterSpacing||0},
    textCase:style?style.textCase:spec.textCase||'ORIGINAL',textDecoration:style?style.textDecoration:spec.textDecoration||'NONE'};
  const wantedPaint=spec.textFill?boundPaint(spec.textFill,node):spec.textFillLit?{type:'SOLID',color:{r:spec.textFillLit.r,g:spec.textFillLit.g,b:spec.textFillLit.b},opacity:spec.textFillLit.a===undefined?1:spec.textFillLit.a}:{type:'SOLID',color:{r:0,g:0,b:0},opacity:1};
  const verify=(actual)=>{
    if(!authoredTextStyleSame(actual,expected))throw Error('authored-text-appearance-scalar-readback-mismatch');
    const paint=Array.isArray(actual.fills)&&actual.fills.length===1?actual.fills[0]:undefined;
    if(!paint||paint.type!=='SOLID'||paint.visible===false||(paint.blendMode||'NORMAL')!=='NORMAL'||!authoredTextSame(paint.opacity===undefined?1:paint.opacity,wantedPaint.opacity===undefined?1:wantedPaint.opacity)||!['r','g','b'].every(c=>authoredTextSame(paint.color[c],wantedPaint.color[c])))throw Error('authored-text-appearance-scalar-paint-mismatch');
    const binding=paint.boundVariables?.color;
    if(spec.textFill?binding?.id!==need(spec.textFill).id:binding!==undefined)throw Error('authored-text-appearance-scalar-paint-binding-mismatch');
  };
  if(node.characters.length){let end=0;for(const segment of node.getStyledTextSegments(['fontName','fontSize','fontWeight','lineHeight','letterSpacing','textCase','textDecoration','fills'])){
    if(segment.start!==end||segment.end<=end||segment.end>node.characters.length||segment.characters!==node.characters.slice(segment.start,segment.end))throw Error('authored-text-appearance-scalar-readback-incomplete');verify(segment);end=segment.end;
  }if(end!==node.characters.length)throw Error('authored-text-appearance-scalar-readback-incomplete');}
  else verify({...authoredTextFields(node),fills:node.fills});
  for(const field of ['fontSize','fontWeight','lineHeight']){
    const name=field==='fontSize'&&!style?spec.fontSizeVar:field==='fontWeight'&&spec.nativeWeightBinding?spec.fontWeightVar:undefined;
    if(name?node.boundVariables?.[field]?.id!==need(name).id:node.boundVariables?.[field]!==undefined)throw Error('authored-text-appearance-scalar-binding-mismatch');
  }
}
${NATIVE_AUTHORED_TEXT_APPEARANCE_FUNCTIONS}`:'';
  const finalTextAppearanceRuntime=hasFinalTextAppearances?`
${hasIntrinsicPlacement?NATIVE_INTRINSIC_PLACEMENT_RUNTIME:''}
${hasScalarTextSize?NATIVE_SCALAR_TEXT_SIZE_FUNCTION:''}
${!hasAuthoredTextAppearance?`async function replayExplicitFinalTextAppearance(node,spec) {
${NATIVE_EXPLICIT_TEXT_AXIS_RUNTIME.slice(NATIVE_EXPLICIT_TEXT_AXIS_RUNTIME.indexOf('  if(spec.instanceTextAppearances)'))}
}`:''}
async function replayFinalTextAppearances(registry) {
 const records=registry.finalTextAppearances||[];
 ${hasAuthoredTextAppearance?`await preflightAuthoredText(records.filter(record=>record.node.type==='TEXT').map(({node,spec})=>({target:node,appearance:spec.authoredTextAppearance,scalar:spec.authoredTextScalar})));`:''}
 for(const {node,spec} of records){
  ${hasScalarTextSize?'await applyInstanceTextSizes(node,spec);':''}
  if(node.removed)throw Error('text-appearance-final-target-removed');
  ${hasAuthoredTextAppearance?`if(node.type==='TEXT')await applyAuthoredTextPlan(node,spec.authoredTextAppearance,spec.authoredTextScalar,spec.authoredTextAppearanceTarget);
  else {await applyInstanceAuthoredText(node,spec);await replayExplicitAuthoredTextAppearance(node,spec);}`:`await replayExplicitFinalTextAppearance(node,spec);`}
  ${hasIntrinsicPlacement?'if(spec.instanceIntrinsicPlacements)reflowInstanceIntrinsicPlacements(node,spec);':''}
 }
}
` : '';
  return `${opts.header}
${fillStackAssetSource}const COMPONENTS = ${componentSource};${opts.propertyAmends ? '\nconst INSTANCE_PROPERTY_AMENDS = '+JSON.stringify(opts.propertyAmends)+';\n'+INSTANCE_PROPERTY_AMEND_RUNTIME : ''}
const ROW_H = 240, PAD = 40;${placeCellsRuntime}${hasFillStack ? '\n'+NATIVE_FILL_STACK_RUNTIME : ''}${hasSolidFillComposition ? '\n'+SOLID_FILL_COMPOSITION_NATIVE_RUNTIME : ''}${hasBoundSolidFill ? '\n'+BOUND_SOLID_FILL_LAYER_NATIVE_RUNTIME : ''}

const EXPECTED_FILE_KEY = ${JSON.stringify(fileKey)};
if (EXPECTED_FILE_KEY && figma.fileKey !== EXPECTED_FILE_KEY) {
  throw new Error('WRONG FILE: expected ' + EXPECTED_FILE_KEY + ', got ' + (figma.fileKey || 'no file key from Figma'));
}

await figma.loadAllPagesAsync();

${hasRootSlot ? `function sizeRootContent(parent, child, spec) {
  if (!spec.rootSlotContent${hasRootSlotFlow ? ' && !spec.rootSlotFlow' : ''}) return;${hasRootGridSlot ? `
  // The grid must wait until its enclosing slot has its final parent sizing.
  if (spec.rootSlotGridContent) return;` : ''}
  // FILL under HUG can retain a stale extent (live probe 2026-09-16).
  // Select from the current root after its size and bindings are applied.
  const horizontal = parent.layoutMode === 'HORIZONTAL';
  child.layoutSizingHorizontal = (horizontal ? parent.primaryAxisSizingMode : parent.counterAxisSizingMode) === 'AUTO' ? 'HUG' : 'FILL';
  child.layoutSizingVertical = (horizontal ? parent.counterAxisSizingMode : parent.primaryAxisSizingMode) === 'AUTO' ? 'HUG' : 'FILL';
  // A FILL assigned after the exact-zero birth-box reset keeps that zero
  // extent (live 2026-09-26: an empty caller slot stayed 0 wide inside a
  // 100 px root, so caller content grew from its centre). Re-seat a
  // counter-axis FILL at the parent's exact inner extent through the same
  // FIXED round-trip the birth-box repair uses.
  const reseat = (axis, extent) => {
    const current = axis === 'Horizontal' ? child.width : child.height;
    if (!(extent > 0) || current === extent) return;
    child['layoutSizing' + axis] = 'FIXED';
    child.resizeWithoutConstraints(axis === 'Horizontal' ? extent : child.width, axis === 'Vertical' ? extent : child.height);
    child['layoutSizing' + axis] = 'FILL';
  };
  ${hasRootSlotFlow ? 'const inset = spec.rootSlotFlow ? spec.rootSlotFlow.inset : 0;\n  ' : ''}if (!horizontal && child.layoutSizingHorizontal === 'FILL') reseat('Horizontal', parent.width - parent.paddingLeft - parent.paddingRight${hasRootSlotFlow ? ' - 2 * inset' : ''});
  if (horizontal && child.layoutSizingVertical === 'FILL') reseat('Vertical', parent.height - parent.paddingTop - parent.paddingBottom${hasRootSlotFlow ? ' - 2 * inset' : ''});
  // An exact-zero width here is inherited by every instance, and no instance
  // override changes it: a caller that widens the instance leaves the slot at
  // 0 px, its content centred (live Scratch probe 2026-09-27; the composed
  // shadcn Card and its row CardFooter). Figma keeps a 0.01 px seed, which
  // draws nothing and lets every instance fill or hug (docs/23 D.175).
  if (child.width === 0) {
    const sizing = child.layoutSizingHorizontal;
    child.layoutSizingHorizontal = 'FIXED';
    child.resizeWithoutConstraints(${ROOT_CONTENT_EMPTY_WIDTH_SEED}, child.height);
    child.layoutSizingHorizontal = sizing;
  }${hasRootSlotFlow ? `
  // The frame receives its outer sizing after its subtree is built. Reseat
  // its native SLOT against this final immediate parent, not the outer root.
  if (spec.rootSlotFlow) sizeRootContent(child, child.children[0], spec.children[0]);` : ''}${hasRootGridSlot ? `
  if (spec.children && spec.children[0] && spec.children[0].rootSlotGridContent) {
    const grid = child.children[0];
    grid.layoutSizingHorizontal = child.layoutSizingHorizontal;
    grid.layoutSizingVertical = child.layoutSizingVertical;
    // An empty carrier keeps its 1 px seed on a HUG axis: Figma does not
    // re-measure a childless frame, and CSS draws an empty grid at 0 (the
    // shadcn Alert root drew 27 px against React's 26). The FIXED round-trip
    // through resizeWithoutConstraints reaches exact zero and keeps HUG tracks
    // (live Scratch probe 2026-09-27; GP4b's revert to FLEX is resize() on a
    // hugged axis). A FILL axis is never zeroed: it would keep the zero.
    // Horizontally, callers widen instances, so the seed stays 0.01 px (D.175).
    if (!grid.children.length) for (const axis of ['Vertical', 'Horizontal']) {
      if (grid['layoutSizing' + axis] !== 'HUG') continue;
      grid['layoutSizing' + axis] = 'FIXED';
      grid.resizeWithoutConstraints(axis === 'Horizontal' ? ${ROOT_CONTENT_EMPTY_WIDTH_SEED} : grid.width, axis === 'Vertical' ? 0 : grid.height);
      grid['layoutSizing' + axis] = 'HUG';
    }
  }` : ''}
}
` : ''}${hasCallerSlots && hasRootSlot ? `const callerSlotsByInstance = new WeakMap();
function sizeCallerSlots(node) {
  for (const entry of callerSlotsByInstance.get(node) || []) sizeRootContent(${hasRootSlotFlow ? 'entry.slot.parent' : 'node'}, entry.slot, entry.spec);
  for (const child of node.children || []) sizeCallerSlots(child);
}
` : ''}${opts.preamble}const allVars = ${opts.nativeSource ? 'NATIVE_VARIABLES' : 'await figma.variables.getLocalVariablesAsync()'};
const varByName = ${opts.nativeSource ? 'Object.create(null)' : '{}'};
for (const v of allVars) varByName[v.name] = v;
// FC-THEME-ISO: a multi-library file carries colliding variable names across
// collections (four \`imported/badge/root/background-color/info\`s on the
// Testing file). The last-created-collection-wins map above silently rebound
// fills across libraries (altitude Badge rendered a Polaris provisional
// light-blue). Prefer the single collection covering the MOST of THIS
// script's referenced names; names unique to one collection still resolve
// globally, and an explicit preferred collection (below) still wins.
{
  const _names = new Set(allVars.map((v) => v.name));
  const _wanted = new Set();
  const _walk = (x) => {
    if (typeof x === 'string') { if (_names.has(x)) _wanted.add(x); return; }
    if (Array.isArray(x)) { for (const y of x) _walk(y); return; }
    if (x && typeof x === 'object') { for (const k in x) _walk(x[k]); }
  };
  _walk(COMPONENTS);
  let _dupe = false;
  const _seen = new Set();
  for (const v of allVars) {
    if (!_wanted.has(v.name)) continue;
    if (_seen.has(v.name)) { _dupe = true; break; }
    _seen.add(v.name);
  }
  if (_dupe) {
    const _cov = new Map();
    for (const v of allVars) {
      if (!_wanted.has(v.name)) continue;
      if (!_cov.has(v.variableCollectionId)) _cov.set(v.variableCollectionId, new Set());
      _cov.get(v.variableCollectionId).add(v.name);
    }
    let _best = null, _bestN = 0;
    for (const [_colId, _covered] of _cov) {
      if (_covered.size > _bestN) { _best = _colId; _bestN = _covered.size; }
    }
    if (_best !== null) {
      for (const v of allVars) {
        if (v.variableCollectionId === _best && _wanted.has(v.name)) varByName[v.name] = v;
      }
    }
  }
}${opts.variableCollection ? `
{
  const _cols = await figma.variables.getLocalVariableCollectionsAsync();
  const _prefCol = _cols.find((c) => c.name === ${JSON.stringify(opts.variableCollection)});
  if (_prefCol) {
    for (const v of allVars) {
      if (v.variableCollectionId === _prefCol.id) varByName[v.name] = v;
    }
  }
}` : ''}
// NAMED RUNTIME DEGRADATIONS (R7, 2026-08-22). The emitted script used to
// carry ~30 bare try/catch swallows (a comment where the handler should be) — every one a
// canvas fact the spec asked for and the API refused (FILL sizing, out-of-
// flow placement, min sizes, truncation, a paint base) with NO trace in the
// result. Each now pushes ONE named entry here; syncOne's report carries
// the entries raised while it ran as report.degradations (the same code /
// nodePath / message shape the dump script's _degradations uses), and the
// plugin UI lists them under the set beside the code-only facts. A
// degradation is never a failure: the sync still completes, it just says so.
const DEGRADATIONS = [];
function nodePathOf(node) {
  const parts = [];
  let n = node;
  let guard = 0;
  while (n && n.type !== 'PAGE' && n.type !== 'DOCUMENT' && guard++ < 64) { parts.unshift(n.name || n.type); n = n.parent; }
  return parts.join('/');
}
function degrade(code, node, message, e) {
  DEGRADATIONS.push({ code: code, nodePath: node ? nodePathOf(node) : '', message: message + (e && e.message ? ' (' + e.message + ')' : '') });
}
const need = (name) => {
  const v = varByName[name];
  if (!v) throw new Error('Missing variable: ' + name);
  return v;
};
const boundPaint = (varName, consumer) => {
  // Seed the base with the resolved value when a consumer node is known:
  // Figma keeps rendering a reassigned bound paint's BASE color on
  // pre-existing nodes (fresh nodes normalize at assignment) — without the
  // seed, amended variants render black. The binding itself is unchanged.
  // B-3 finding 2: the resolved ALPHA rides the seed too (paint opacity) —
  // discarding it rendered Badge's rgba(0,0,0,.06) pill as opaque black on
  // amended nodes.
  const v = need(varName);
  let base = { r: 0, g: 0, b: 0 };
  let alpha = 1;
  if (consumer) {
    try {
      const r = v.resolveForConsumer(consumer);
      if (r && r.value && r.value.r !== undefined) {
        base = { r: r.value.r, g: r.value.g, b: r.value.b };
        if (typeof r.value.a === 'number') alpha = r.value.a;
      }
    } catch (e) { degrade('FC-RT-PAINT-BASE-UNRESOLVED', consumer, 'variable ' + varName + ' could not be resolved for this consumer; the bound paint keeps its binding over a black literal base', e); }
  }
  return figma.variables.setBoundVariableForPaint({ type: 'SOLID', color: base, opacity: alpha }, 'color', v);
};

// Named text styles (synced by 01-tokens.js): consumers look up OUR styles
// only — the ds_contracts/textStyleToken marker is identity, a foreign style
// sharing a name is never used. When a compiled spec carries textStyle, the
// named style MUST bind — missing or failed setTextStyleIdAsync refuses by
// the stable code text-style-identity-refused (never silently keep raw props).
let _textStyleMap = null;
async function ourTextStyle(name) {
  if (!_textStyleMap) {
    _textStyleMap = {};
    for (const s of await figma.getLocalTextStylesAsync()) {
      if (s.getSharedPluginData('ds_contracts', 'textStyleToken')) _textStyleMap[s.name] = s;
    }
  }
  return _textStyleMap[name] || null;
}

const fontStyles = new Set(['Medium']);
for (const C of COMPONENTS) for (const s of C.fontStyles) fontStyles.add(s);
for (const style of fontStyles) {
  await figma.loadFontAsync({ family: 'Inter', style });
}

// State previews (bindings.figma.statePreviews): merge the enum-API cartesian with the
// canvas-only preview overlay; base variants gain an explicit State=Default
// segment so every variant in the set carries the axis (Figma derives
// variant properties from names). Contracts without previews pass through
// untouched — names, hashes, and amend reconciliation are unchanged.
function withStateAxis(C) {
  if (!C.stateVariants || C.stateVariants.length === 0) return C.variants;
  return C.variants.map((v) => {
    const name = v.name.indexOf('=') >= 0 ? v.name + ', State=${STATE_PREVIEW_DEFAULT}' : 'State=${STATE_PREVIEW_DEFAULT}';
    return Object.assign({}, v, { name: name, spec: Object.assign({}, v.spec, { name: name }) });
  }).concat(C.stateVariants);
}

// PROTOTYPE WIRING: turn the State preview axis into LIVE behavior. Each
// State=Default variant that has a hover/active twin gets a Figma prototype
// reaction CHANGE_TO that twin, so presentation mode swaps on hover/press
// instead of showing a static grid of previews.
//
// Shapes are pinned by figma-sync/plugin/typings/reactions.d.ts (vendored
// from @figma/plugin-typings@1.131.0): trigger {type:'ON_HOVER'|'ON_PRESS'},
// action {type:'NODE', destinationId, navigation:'CHANGE_TO', transition}.
// transition is ALWAYS null — durations/easings are not contract facts, and
// the capability matrix keeps animation code-only.
//
// The write goes through setReactionsAsync, never \`node.reactions = […]\`:
// the property is read-only whenever a manifest declares
// documentAccess: dynamic-page, and the async setter is correct in BOTH
// modes. The headless mock enforces this (assignment THROWS there).
//
// OWNERSHIP: within a set the contract opts in for, variant reactions are
// contract-owned — every variant is normalized (sources get their pair,
// everything else is cleared). Sets whose contract carries no stateReactions
// are NEVER touched, so hand-authored prototyping elsewhere survives.
async function wireStateReactions(setNode, byName, C) {
  const wires = C.stateReactions || [];
  if (wires.length === 0) return 0;
  if (!C.isSet) {
    throw new Error('State reactions on a non-set component (' + C.setName + ') — variant swaps need siblings');
  }
  const grouped = {};
  for (const w of wires) {
    const src = byName.get(w.from);
    const dst = byName.get(w.to);
    // REFUSE BY NAME rather than silently skipping: the emitter guarantees
    // both variants exist in every path that reaches here.
    if (!src) throw new Error('State reaction source variant not found in "' + C.setName + '": ' + w.from);
    if (!dst) throw new Error('State reaction destination variant not found in "' + C.setName + '": ' + w.to);
    (grouped[w.from] = grouped[w.from] || []).push({
      trigger: { type: w.trigger },
      actions: [{ type: 'NODE', destinationId: dst.id, navigation: 'CHANGE_TO', transition: null }],
    });
  }
  let wired = 0;
  for (const child of setNode.children) {
    const want = grouped[child.name] || [];
    const have = child.reactions || [];
    if (want.length === 0 && have.length === 0) continue;
    await child.setReactionsAsync(want);
    if (want.length > 0) wired++;
  }
  return wired;
}

function isSyncTarget(n) {
  return n.type === 'COMPONENT_SET' ||
    (n.type === 'COMPONENT' && (!n.parent || n.parent.type !== 'COMPONENT_SET'));
}

function allSyncTargets() {
  const out = [];
  for (const page of figma.root.children) {
    for (const node of page.findAllWithCriteria({ types: ['COMPONENT_SET', 'COMPONENT'] })) {
      if (isSyncTarget(node)) out.push(node);
    }
  }
  return out;
}

// One resolver for nested instances, slot defaults/preferred values, and
// top-level amend targets. Semantic identity wins; names are admitted only
// for explicit pre-contractId generated nodes.
function resolveComponentIdentity(ref, purpose, allowMissing) {${hasPreparedTargetRegistry ? '\n  if (!NATIVE.recovery && nativePreparedExpectedIds.has(ref.contractId)) return nativePreparedResolve(ref);' : ''}
  const targets = allSyncTargets();
  const exact = targets.filter(
    (n) => n.getSharedPluginData('ds_contracts', 'contractId') === ref.contractId,
  );
  if (exact.length > 1) {
    throw new Error(
      purpose + ': duplicate ds_contracts/contractId "' + ref.contractId +
      '" on ' + exact.length + ' component targets — refusing ambiguous identity',
    );
  }
  if (exact.length === 1) return exact[0];

  if (ref.anchorKey) {
    const anchored = targets.filter((n) => n.key === ref.anchorKey);
    if (anchored.length > 1) {
      throw new Error(
        purpose + ': duplicate Figma anchor key "' + ref.anchorKey +
        '" — refusing ambiguous identity',
      );
    }
    if (anchored.length === 1) {
      const marker = anchored[0].getSharedPluginData('ds_contracts', 'contractId');
      if (marker && marker !== ref.contractId) {
        throw new Error(
          purpose + ': anchor key "' + ref.anchorKey + '" belongs to contractId "' +
          marker + '", not "' + ref.contractId + '" — refusing contradictory identity',
        );
      }
      return anchored[0];
    }
  }

  const legacy = targets.filter(
    (n) => n.name === ref.name &&
      n.getSharedPluginData('ds_contracts', 'contractId') === '' &&
      n.getSharedPluginData('ds_contracts', 'specHash') !== '',
  );
  if (legacy.length > 1) {
    throw new Error(
      purpose + ': duplicate explicit legacy-generated name "' + ref.name +
      '" on ' + legacy.length + ' unmarked component targets — refusing ambiguous identity',
    );
  }
  if (legacy.length === 1) return legacy[0];
  if (allowMissing) return null;
  throw new Error(
    purpose + ': component not found for contractId "' + ref.contractId + '"' +
    (ref.anchorKey ? ', anchor key "' + ref.anchorKey + '"' : '') +
    ', or unique explicit legacy-generated name "' + ref.name + '" (sync it first)',
  );
}

function setInstanceProps(inst, props, owner) {
  // REAL-FIGMA QUIRK (live finding 2026-07-22, pinned by the named refusal +
  // Desktop Bridge probes; supersedes the 07-21 "mixed VARIANT+TEXT call"
  // inference, which was wrong): a freshly created instance's
  // componentProperties can LAG behind its component set within a session,
  // listing only the VARIANT axes — the live composite refused with
  // "available: Variant, Size, State" on a Button set that demonstrably
  // carried Label/Disabled/Loading. The set's componentPropertyDefinitions
  // are always complete, and setProperties with the FULL set-level key
  // applies correctly even while the instance's view lags (probe-verified).
  // So: resolve against the instance first, fall back to the OWNER's
  // definitions, and refuse by name only when neither knows the property.
  const instProps = inst.componentProperties;
  const instKeys = Object.keys(instProps);
  let ownerDefs = {};
  try { ownerDefs = (owner && owner.componentPropertyDefinitions) || {}; } catch (e) { ownerDefs = {}; degrade('FC-RT-PROP-DEFS-UNREADABLE', owner, 'componentPropertyDefinitions unreadable on the owner; property references were resolved without them', e); }
  const ownerKeys = Object.keys(ownerDefs);
  const variantProps = {};
  const otherProps = {};
  const missing = [];
  for (const [wanted, value] of Object.entries(props)) {
    const match = (k) => k === wanted || k.startsWith(wanted + '#');
    const key = instKeys.find(match) || ownerKeys.find(match);
    if (!key) { missing.push(wanted); continue; }
    const def = instProps[key] || ownerDefs[key] || {};
    if (def.type === 'VARIANT') variantProps[key] = value; else otherProps[key] = value;
  }
  // 2026-07-21 (live-canvas finding, handoff 08#1): the old silent no-op is
  // exactly how the repeated Badge instances kept their default text live —
  // the contract said Label="Shipping", nothing matched, nothing was
  // reported, the build claimed success. A contract binding the runtime
  // cannot honor is a refusal, BY NAME, like every other refusal here.
  if (missing.length > 0) {
    const seen = instKeys.concat(ownerKeys.filter((k) => instKeys.indexOf(k) < 0));
    throw new Error(
      'Instance "' + inst.name + '": component propert' + (missing.length === 1 ? 'y "' : 'ies "') + missing.join('", "') +
      '" not found (instance + set expose: ' + (seen.map((k) => k.replace(/#[0-9]+:[0-9]+(?::[0-9]+)?$/, '')).join(', ') || 'none') +
      ') — the dependency does not expose the properties this contract binds; sync the dependency component first',
    );
  }
  // Defensive two-phase apply (cheap): variant swap first, then non-variant
  // values on the settled instance — set-level property ids are stable
  // across the swap, so the resolved keys stay valid either way.
  if (Object.keys(variantProps).length > 0) inst.setProperties(variantProps);
  if (Object.keys(otherProps).length > 0) inst.setProperties(otherProps);
}

// Owner request (2026-07-21, roadmap P1): generated components land ON a
// named SECTION with a light background — not floating on the canvas. The
// section is identity-marked (ds_contracts/hostFor) so create and amend both
// re-fit the SAME section instead of stacking new ones; a component already
// hosted keeps its section.
//
// FC-HOST-SECTION-COLLISION (measured live 2026-08-26 on the scratch file,
// page "Census / altitude"). This function used to end with a hardcoded
// "section.x = 100; section.y = 100;" — UNCONDITIONALLY, on create AND on
// amend. Two separate defects rode on that one pair of lines:
//
//   1. NO SIBLING AWARENESS. Every set minted into one page landed on the
//      SAME coordinate. Eight altitude sets sat at 100,100 stacked on top of
//      each other; the owner opened the file, saw three set titles
//      superimposed and a jumble of dots and slivers, and concluded the
//      output was garbage. Most of those sets rendered CORRECTLY — they were
//      simply buried. One coordinate did more damage to the project's
//      credibility than any real conversion defect.
//   2. AMEND SNAPPED THE DESIGNER BACK. A section a person had dragged
//      somewhere was teleported to 100,100 by the next re-mint. That is what
//      the live evidence showed: five of the eight altitude sections were at
//      100,100 while Divider/Heading/Link still sat in the column a previous
//      pass had laid out — the five were the ones the last run re-amended.
//
// THE RULE NOW, and why it is exactly this rule:
//
//   · An EXISTING host section is never repositioned. Its x/y are the
//     designer's, not ours. A re-mint refits the section's SIZE around the
//     rebuilt target and leaves the origin alone, so a manual reposition
//     survives every subsequent amend.
//   · A NEW host section is appended BELOW everything already on the page:
//     x = 0, y = (max bottom edge of the page's existing children) + gutter.
//     Collision-free by construction, regardless of how wide or tall the
//     neighbours are.
//
// DETERMINISM, stated precisely, because the census screenshots depend on it:
// minting a corpus into an EMPTY page twice produces byte-identical
// coordinates — placement is a pure function of (mint order, sibling extents)
// and mint order is the plan's contract order. Re-minting into a page that
// already holds the sets moves NOTHING, because every section is found by
// hostFor. What is NOT guaranteed: a section that GROWS on amend can grow
// into the gutter below it and touch its neighbour. Reflowing the neighbours
// would be the only way to prevent that, and reflowing is precisely the
// behaviour that destroys a designer's manual position — so growth-overlap is
// a NAMED residual (FC-HOST-SECTION-GROWTH), not a silent one.
//
// A single column, not a wrapped grid: host sections on the real corpus range
// from 144px to 12,500px wide (polaris.text, polaris.button). Any row-packing
// rule has to reflow a shelf when one member grows, and reflow is the thing
// that cannot coexist with "the designer's position survives". The column is
// the layout that keeps both promises at once.
function ensureHostSection(page, target, displayName) {
  const HOST_PAD = 60;
  // The gutter between stacked host sections. Wide enough that a section can
  // grow on amend without immediately touching its neighbour (see
  // FC-HOST-SECTION-GROWTH above), and it matches the spacing the census
  // pages were already hand-laid to.
  const HOST_GUTTER = 200;
  const contractId = target.getSharedPluginData('ds_contracts', 'contractId');
  let section = null;
  for (const child of page.children) {
    if (child.type === 'SECTION' && child.getSharedPluginData('ds_contracts', 'hostFor') === contractId) {
      section = child;
      break;
    }
  }
  const isNewSection = !section;
  // Measured BEFORE the new section joins the page, so it can never measure
  // itself, and skipping "target" — a freshly built set is parked on the page
  // until the line below adopts it, and counting it would push the section
  // below its own contents.
  let nextY = 0;
  if (isNewSection) {
    for (const child of page.children) {
      if (child === target) continue;
      let bottom;
      try { bottom = child.y + child.height; } catch (e) { continue; }
      if (typeof bottom !== 'number' || !isFinite(bottom)) continue;
      if (bottom + HOST_GUTTER > nextY) nextY = bottom + HOST_GUTTER;
    }
    section = figma.createSection();
    page.appendChild(section);
    section.setSharedPluginData('ds_contracts', 'hostFor', contractId);
  }
  section.name = displayName;
  section.fills = [{ type: 'SOLID', color: { r: 0.969, g: 0.973, b: 0.98 } }];
  section.appendChild(target);
  target.x = HOST_PAD;
  target.y = HOST_PAD;
  section.resizeWithoutConstraints(target.width + HOST_PAD * 2, target.height + HOST_PAD * 2);
  // ONLY a section this call created gets a position. An existing one keeps
  // wherever the designer left it — that is the whole of defect (2).
  if (isNewSection) {
    section.x = 0;
    section.y = nextY;
  }
  return section;
}

${slotRuntime(hasSlot)}${birthBoxRuntime(hasChildlessBox)}${hasNativeAspectRatio ? `
function applyNativeAspectRatio(node, spec) {
  if (spec.nativeAspectRatio === undefined) return;
  if (typeof node.lockAspectRatio !== 'function' || !(node.width > 0)) throw Error('NATIVE_ASPECT_RATIO_UNAVAILABLE:' + spec.name);
  node.resizeWithoutConstraints(node.width, node.width / spec.nativeAspectRatio);
  node.lockAspectRatio();
  const ratio = node.targetAspectRatio;
  if (!ratio || !Number.isFinite(ratio.x) || !Number.isFinite(ratio.y) || ratio.x <= 0 || ratio.y <= 0 || Math.abs(ratio.x / ratio.y - spec.nativeAspectRatio) > 0.00001) throw Error('NATIVE_ASPECT_RATIO_READBACK_MISMATCH:' + spec.name);
}
` : ''}
// FC-OVERFLOW-CLIP-LOST: node ids whose clip the CONTRACT declared
// (overflow-x/y hidden|clip). The unclip walks consult this so a declared clip
// can never be reverted silently by an overhanging descendant.
const dsDeclaredClip = new Set();
// Ancestors an OVERHANG (absolute / inset overlay) actually unclipped — see
// propagateOverflowVisible. Distinguishes "unclipped because something hangs
// out of it" from "unclipped because CSS overflow defaults to visible".
const dsOverhangUnclip = new Set();
/** Does a DECLARED clip stop the unclip walk at this node? See the body — the
 *  contract's captured overflow outranks the emitter's out-of-flow heuristic,
 *  and the walk ends rather than reverting a fact the contract stated. */
function dsDeclaredClipStops(n) {
  // A DECLARED clip beats the unclip heuristic, and the walk STOPS here.
  //
  // The heuristic is broader than CSS: it unclips every ancestor of any
  // out-of-flow child, but position:absolute does not ask its ancestors to
  // stop clipping — an absolutely positioned child inside overflow:hidden is
  // clipped, normally and correctly. The rule exists for one real case (a
  // Slider thumb at left:-10 genuinely hanging outside its track), and it was
  // reading "is out of flow" as if it meant "hangs outside the box".
  //
  // Fluent Spinner is the counter-example that made this visible: its root
  // declares overflow hidden (captured from the real component) and its
  // spinnerTail declares position:absolute INSIDE that root. Nothing overhangs.
  // The heuristic would have silently thrown the captured clip away.
  //
  // A captured fact outranks an inference about one. Stopping is also
  // sufficient: content clipped at this boundary cannot be revealed by
  // unclipping anything above it.
  return dsDeclaredClip.has(n.id);
}
function applyFrameSpec(node, spec) {${hasRootGridSlot ? `
  // Seed an empty synthetic carrier below Figma's 100px birth box. The
  // declared track and parent sizing writes below determine its final size.
  if (spec.rootSlotGridContent) node.resize(1, 1);` : ''}${hasIntrinsicPlacement ? "\n  if(spec.intrinsicPlacementTarget)node.setSharedPluginData('ds_contracts','intrinsicPlacement',spec.intrinsicPlacementTarget);" : ''}
  const fillPreviewWidth = spec.rootFillWidth ? Math.max(1, node.width) : undefined;
  const l = spec.layout || { mode: 'HORIZONTAL', primary: 'MIN', counter: 'MIN' };${hasGrid ? `
  // A2 grid: GRID frames take the declaration path — the flex fields below
  // (axis aligns, layoutWrap) are not grid facts and are never written.
  if (l.mode === 'GRID') { applyGridFrame(node, l); } else {` : ''}
  node.layoutMode = l.mode;
  if(spec.itemReverseZIndex!==undefined)node.itemReverseZIndex=spec.itemReverseZIndex;
  node.primaryAxisAlignItems = l.primary;
  node.counterAxisAlignItems = l.counter;${wrapRuntime(hasWrap, hasColumnWrap)}${hasGrid ? `
  }` : ''}
  node.primaryAxisSizingMode = 'AUTO';
  node.counterAxisSizingMode = 'AUTO';${hasStrokeOutsideLayout ? `
  // dump v1.35 — THE STROKE TAKES NO LAYOUT SPACE where the contract says so
  // (Part.strokesIncludedInLayout: false, a designer's frame at Figma's
  // default): the stroke paints over the padding and the box stays content +
  // padding. The field is on AutoLayoutMixin, which every node type reaching
  // this function has (FRAME, COMPONENT, SLOT — @figma/plugin-typings 1.135),
  // so the write is not gated on the node; nothing here is wrapped in a
  // silent try/catch either — a canvas that refuses it must say so.
  //
  // WHAT THIS CAN AND CANNOT PUT BACK. Inside a script that carries the fact,
  // an unflagged flex frame is written true, so ONE contract mixing flagged
  // and unflagged parts amends both ways. A contract that drops the flag
  // ENTIRELY emits a script that never names the field (the golden
  // discipline: every existing contract's script stays byte-identical), and
  // amend reuses the variant nodes — so a canvas that once held false KEEPS
  // it, and the next read proposes the flag back. The contract cannot turn
  // the flag off on an existing set; that divergence is named in docs/23
  // §D.39, not closed. An unflagged GRID frame is left alone: the Plugin API
  // documents the field as applicable to HORIZONTAL / VERTICAL layout, and an
  // unnecessary write is not worth a throw (a FLAGGED grid is still written —
  // exercised live 2026-09-18 on COMPONENT, SLOT and GRID nodes, REST readback
  // as predicted; docs/23 §D.39).
  if (spec.strokesIncludedInLayout === false) node.strokesIncludedInLayout = false;
  else if (node.layoutMode !== 'GRID') node.strokesIncludedInLayout = true;` : ''}
  if (spec.rootFillWidth) {
    node.resize(fillPreviewWidth, Math.max(1, node.height));
    node.primaryAxisSizingMode = l.mode === 'HORIZONTAL' ? 'FIXED' : 'AUTO';
    node.counterAxisSizingMode = l.mode === 'HORIZONTAL' ? 'AUTO' : 'FIXED';
    node.layoutSizingHorizontal = 'FIXED';
  }
  // FC-FIGMA-CLIP-DEFAULT: createFrame/createComponent default clipsContent=true,
  // but CSS overflow defaults to visible. Clipping HUG text (Inter vs capture
  // font) truncates trailing glyphs (Carbon Tabs "Settings" → "Setting").
  // Unclip unless the contract explicitly asks for canvas clip.
  node.clipsContent = spec.clipsContent === true;
  // FC-OVERFLOW-CLIP-LOST: remember WHO asked for the clip. Three runtime
  // loops (applyShapeAbsolute / applyInsetOverlay / propagateOverflowVisible)
  // walk every ancestor setting clipsContent=false for an overhanging child,
  // and they would silently revert a clip the contract declared — last write
  // wins and nothing reports it. Measured across the whole corpus: NO
  // clip-declaring part has an absolute/insetOverlay/overlay descendant, so
  // this never fires today. It is recorded rather than trusted, because the
  // collision is one contract away and a silent revert is indistinguishable
  // from the fact never having been carried.
  if (spec.clipsContent === true) dsDeclaredClip.add(node.id);
  if (node.type === 'FRAME') node.fills = [];${opts.nativeSource ? `
  // Fresh native draft roots must not inherit Figma's invisible white birth
  // fill when their paint lives on a separate padding-box layer.
  if (spec.nativeContractPart && spec.type === 'root' && !spec.fill && !spec.lits?.fillColor && !spec.gradient) node.fills = [];` : ''}
  // FC-AMEND-CANNOT-CLEAR (astryx/banner live-canvas round, 2026-08-11).
  //
  // This function only ever SET what the spec declares, so on the AMEND path
  // a spacing fact the contract has since DROPPED survived on the node
  // forever. The create path never showed it — a fresh createComponent starts
  // at 0 — so the two paths silently disagreed, and \`specHash\` matching made
  // it invisible: the script reports "skipped: unchanged" while the canvas
  // carries a value the contract does not claim.
  //
  // Measured: astryx/banner's root carried a bound 12/16 padding + gap 8 that
  // its committed spec does not declare, applying the header's padding TWICE
  // (header 299x64 → root 331x88) against a reference and a contract render
  // that both measure 64 tall. Across all 77 scored cells on the two
  // connected files it is the ONLY root in that state — every other root with
  // padding declares it — so this reset changes exactly one scored cell.
  //
  // Only the ROOT needs it: amend removes and rebuilds every child, so no
  // descendant can carry stale state. Reset to Figma's own defaults FIRST,
  // then apply what the spec declares below.
  for (const field of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'itemSpacing']) {
    if (spec.bindings && spec.bindings[field] !== undefined) continue;
    if (spec.lits && spec.lits[field] !== undefined) continue;
    try {
      if (node.boundVariables && node.boundVariables[field]) node.setBoundVariable(field, null);
    } catch (e) { degrade('FC-RT-FIELD-UNBIND-REFUSED', node, 'a stale ' + field + ' variable could not be unbound before the reset', e); }
    try { node[field] = 0; } catch (e) { degrade('FC-RT-FIELD-RESET-REFUSED', node, field + ' could not be reset to 0 (not an auto-layout frame)', e); }
  }
  for (const [field, varName] of Object.entries(spec.bindings || {})) {
    node.setBoundVariable(field, need(varName));
  }
  if (spec.fill) node.fills = [boundPaint(spec.fill, node)];${hasSolidFillComposition ? '\n  applySolidFillComposition(node,spec);' : ''}
  if (spec.stroke) {
    node.strokes = [boundPaint(spec.stroke, node)];
    node.strokeAlign = ${strokeAlignJs(hasStrokeOutside)};
    // ANTD EXAM (heal loop): a per-value border style (stylesWhen dashed/dotted) → dashPattern
    if (spec.dashPattern) { try { node.dashPattern = spec.dashPattern; } catch (e) { degrade('FC-RT-DASH-PATTERN-REFUSED', node, 'dashPattern refused on this node; the stroke stays solid', e); } }
  }${hasStrokeOutside ? `
  if (spec.strokeOutside && spec.lits && spec.lits.strokeColor) node.strokeAlign = ${strokeAlignJs(true)};` : ''}${shadowRuntime(hasShadow)}${effectStackRuntime(hasEffectStack)}
  if (spec.fixedWidth || spec.fixedHeight) {
    const w = spec.fixedWidth ? spec.fixedWidth.px : node.width;
    const h = spec.fixedHeight ? spec.fixedHeight.px : node.height;
    node.resize(w, h);
    // GRID's primary axis is HORIZONTAL (GP1b), like a HORIZONTAL frame.
    const horizontalIsPrimary = l.mode === 'HORIZONTAL' || l.mode === 'GRID';
    if (spec.fixedWidth) {
      if (horizontalIsPrimary) node.primaryAxisSizingMode = 'FIXED';
      else node.counterAxisSizingMode = 'FIXED';
      node.setBoundVariable('width', need(spec.fixedWidth.varName));
    }
    if (spec.fixedHeight) {
      if (horizontalIsPrimary) node.counterAxisSizingMode = 'FIXED';
      else node.primaryAxisSizingMode = 'FIXED';
      if (spec.fixedHeight.varName) node.setBoundVariable('height', need(spec.fixedHeight.varName));
    }
  }${litsRuntime(hasLits, hasLitStrokeColor)}${gradientRuntime(hasGradient)}${hasImagePaint ? NATIVE_IMAGE_FILL_RUNTIME : ''}${hasGrid ? `
  // Resizing can replace HUG tracks with FLEX. Restore the declaration after
  // all bound/literal size writes, before appending or placing any children.
  if (l.mode === 'GRID') applyGridFrame(node, l);` : ''}${hasGridGapBindings ? `
  // Rebind after the last literal grid write so variable identity survives.
  if (l.mode === 'GRID') for (const field of ['gridRowGap', 'gridColumnGap']) {
    node.setBoundVariable(field, spec.bindings && spec.bindings[field] ? need(spec.bindings[field]) : null);
  }` : ''}${hasInstanceAffine ? `
  if (spec.affineViewport) node.layoutMode = 'NONE';` : ''}${hasStrokedPath ? `
  // A path viewport owns coordinates, not child flow. Apply after size and
  // variable bindings, before appending paths; resize preserves SCALE.
  if (spec.strokeViewport) node.layoutMode = 'NONE';` : ''}${hasNativePath ? `
  // A filled-path mask has a fixed drawing viewport, independent of ink bounds.
  if (spec.nativePathViewport || spec.scalablePathParent) node.layoutMode = 'NONE';` : ''}${hasAbsolute ? `
  // Edge-pinned auto-layout wrappers own the parent's allocated extent.
  // HUG would shrink them back to a nested component's main/default size.
  if (spec.absolute && node.layoutMode !== 'NONE') {
    const horizontalIsPrimary = node.layoutMode !== 'VERTICAL';
    if (spec.absolute.h === 'STRETCH') node[horizontalIsPrimary ? 'primaryAxisSizingMode' : 'counterAxisSizingMode'] = 'FIXED';
    if (spec.absolute.v === 'STRETCH') node[horizontalIsPrimary ? 'counterAxisSizingMode' : 'primaryAxisSizingMode'] = 'FIXED';
  }` : ''}
}

// v7 overlay: out-of-flow edge attachment. Must run AFTER appendChild —
// layoutPositioning ABSOLUTE requires an auto-layout parent.
function applyOverlay(parent, childNode, childSpec) {
  if (!childSpec.overlay) return;
  try {
    childNode.layoutPositioning = 'ABSOLUTE';
    const p = childSpec.overlay.placement;
    childNode.constraints =
      p === 'bottom' ? { horizontal: 'MIN', vertical: 'MAX' } :
      p === 'end' ? { horizontal: 'MAX', vertical: 'MIN' } :
      { horizontal: 'MIN', vertical: 'MIN' };
    if (p === 'top') { childNode.x = 0; childNode.y = -childNode.height; }
    else if (p === 'bottom') { childNode.x = 0; childNode.y = parent.height; }
    else if (p === 'start') { childNode.x = -childNode.width; childNode.y = 0; }
    else { childNode.x = parent.width; childNode.y = 0; }
  } catch (e) { degrade('FC-RT-OUT-OF-FLOW-PLACEMENT-REFUSED', childNode, 'the out-of-flow placement was refused (parent not auto-layout); the child stayed in flow', e); }
}
${hasNativeLine ? `
function applyNativeLine(parent, node, spec) {
  if (!spec.shape || spec.shape.kind !== 'line') return;
  if (parent.type === 'GROUP' || parent.type === 'BOOLEAN_OPERATION') throw new Error('native-line-parent-basis-unresolved');
  const line = spec.shape.line, matrix = line.transform.map(row => row.slice());
  const a = spec.absolute;
  let length = spec.shape.width;
  if (a && (a.h === 'STRETCH' || a.v === 'STRETCH')) {
    const dx = Math.abs(matrix[0][0]), dy = Math.abs(matrix[1][0]);
    if (a.h === 'STRETCH' && dx > 1e-6 && dy < 1e-6) length = (parent.width - (a.left || 0) - (a.right || 0)) / dx;
    else if (a.v === 'STRETCH' && dy > 1e-6 && dx < 1e-6) length = (parent.height - (a.top || 0) - (a.bottom || 0)) / dy;
    else throw new Error('native-line-stretch-basis-unqualified');
    if (!Number.isFinite(length) || length <= 0) throw new Error('native-line-stretch-length-invalid');
  }
  if (line.cap !== 'NONE' && typeof node.strokeWeight === 'number' && node.strokeWeight > length) throw new Error('native-line-short-cap-unqualified');
  node.resize(length, 0);
  if (node.height !== 0 || node.width !== length && node.width !== Math.fround(length)) throw new Error('native-line-native-size-mismatch');
  if (a) {
    node.layoutPositioning = 'ABSOLUTE';
    const x = matrix[0][0] * length, y = matrix[1][0] * length;
    const w = Math.abs(x), h = Math.abs(y);
    matrix[0][2] = (a.left !== undefined ? a.left : a.right !== undefined ? parent.width - a.right - w : (parent.width - w) / 2) - Math.min(0,x);
    matrix[1][2] = (a.top !== undefined ? a.top : a.bottom !== undefined ? parent.height - a.bottom - h : (parent.height - h) / 2) - Math.min(0,y);
    node.constraints = {horizontal:a.h || 'MIN',vertical:a.v || 'MIN'};
  }
  if (parent.layoutMode && parent.layoutMode !== 'NONE') node.layoutPositioning = 'ABSOLUTE';
  node.relativeTransform = matrix;
  node.strokeCap = line.cap;
  node.strokeAlign = line.align;
}
` : ''}${absoluteRuntime(hasAbsolute, hasStrokedPath, hasNativePath, hasNativeLine, hasCapturedGeometry, hasInstanceAffine)}${insetOverlayRuntime(hasInsetOverlay)}${outOfFlowResizeRuntime(hasInsetOverlay || hasAbsolute, hasCapturedGeometry, hasIntrinsicAbsolute)}${overflowPropagateRuntime(hasAbsolute || hasInsetOverlay)}${marginBoxRuntime(hasMargins, hasMarginBoxFills, hasRelativeOffset)}${gridRuntime(hasGrid)}
${hasNestedPropertyControls ? `function nestedCanExpose(instance) {
  let owned = false;
  for (let parent = instance.parent; parent; parent = parent.parent) {
    if (parent.type === 'INSTANCE' || parent.type === 'SLOT') return false;
    if (parent.type === 'COMPONENT' || parent.type === 'COMPONENT_SET') { owned = true; break; }
  }
  if (!owned) return false;
  if (instance.exposedInstances.length > 0) return true;
  // A variant axis or an unused property definition is not an exposable
  // control. Figma requires references in this main's own subtree, or an
  // already exposed nested instance. Do not cross an unexposed instance.
  function hasReference(node) {
    if (Object.values(node.componentPropertyReferences || {}).some(value => typeof value === 'string' && value.length > 0)) return true;
    return node.type !== 'INSTANCE' && (node.children || []).some(hasReference);
  }
  return instance.children.some(hasReference);
}
` : ''}${authoredScalarTextRuntime}${!hasAuthoredTextAppearance&&hasTextAppearanceWriter?NATIVE_FONT_NAME_EXACT_RUNTIME:''}${finalTextAppearanceRuntime}${hasPaintSnap ? PAINT_SNAP_RUNTIME : ''}${hasTruncFill ? TRUNCATED_TEXT_FILL_RUNTIME : ''}${hasTruncLast ? TRUNCATE_LAST_RUNTIME : ''}${hasWrapWidth ? WRAP_TEXT_RUNTIME : ''}${hasBaselineShift ? BASELINE_SHIFT_RUNTIME : ''}${hasTextBoxSnap ? textBoxSnapRuntime(hasTextBoxPlace) : ''}async function buildNode(spec, registry${hasCallerSlots ? ', caller, parent' : ''}) {
  let node;${opts.nativeSource === true && opts.nativePreparedLibrary === true ? '\n  const nativePause = nativeBeforeBuild();\n  if (nativePause) await nativePause;' : ''}${opts.nativeSource ? '\n  nativeFileGuard();' : ''}${opts.nativeNestedComparison ? '\n  if (spec.nativeContractSample?.instance !== undefined) return await nativeBuildNestedContractComparison(spec);' : ''}
  ${hasCallerSlots ? `if (spec.callerSlotProperty) {
    if (!caller || caller.type !== 'INSTANCE') throw Error('CALLER_SLOT_INSTANCE_REQUIRED');
    const main = await caller.getMainComponentAsync();
    if (!main) throw Error('CALLER_SLOT_MAIN_UNAVAILABLE');
    const owner = main.parent?.type === 'COMPONENT_SET' ? main.parent : main;
    const keys = Object.entries(owner.componentPropertyDefinitions).filter(([key, def]) =>
      def.type === 'SLOT' && (key === spec.callerSlotProperty || key.startsWith(spec.callerSlotProperty + '#'))).map(([key]) => key);
    if (keys.length !== 1) throw Error('CALLER_SLOT_PROPERTY_AMBIGUOUS');
    const slots = caller.findAll(n => n.type === 'SLOT' && n.componentPropertyReferences?.slotContentId === keys[0]);
    if (slots.length !== 1) throw Error('CALLER_SLOT_NODE_AMBIGUOUS');
    node = slots[0];
    if (spec.callerSlotVisibleProp) {
      const visibleKey = node.componentPropertyReferences?.visible;
      if (!visibleKey || owner.componentPropertyDefinitions[visibleKey]?.type !== 'BOOLEAN' ||
          !(visibleKey === spec.callerSlotVisibleProp || visibleKey.startsWith(spec.callerSlotVisibleProp + '#')))
        throw Error('CALLER_SLOT_VISIBILITY_BINDING_MISMATCH');
    }
    for (const child of [...node.children]) child.remove();
  } else ` : ''}if (spec.type === 'svg') {
    node = figma.createNodeFromSvg(spec.svg);${opts.nativeSource ? '\n    nativeInit(node, spec);' : ''}${hasPaintSnap ? '\n    if (spec.paintSnap) paintSnapNodes.push(node);' : ''}
    node.fills = [];
    node.clipsContent = false;
    if (spec.iconSize) node.resize(spec.iconSize, spec.iconSize);${svgPaintRuntime(hasSvgPaint)}
    // FC-SVG-ROTATION: CSS-clockwise → Plugin API counterclockwise
    if (typeof spec.rotation === 'number' && spec.rotation !== 0) node.rotation = -spec.rotation;
  } else if (spec.type === 'text') {
    node = figma.createText();${opts.nativeSource ? '\n    nativeInit(node, spec);' : ''}${hasTruncLast ? '\n    if (spec.truncLast) truncLastNodes.push(node);' : ''}${hasWrapWidth ? '\n    if (spec.wrapWidth) wrapNodes.push([node, spec.wrapWidth]);' : ''}${hasBaselineShift ? '\n    if (spec.baselineShift) baselineShiftNodes.push([node, spec.baselineShift]);' : ''}${hasTextBoxSnap ? `\n    if (spec.textBoxSnap) textSnapNodes.push([node, spec.baselineBox${hasTextBoxPlace ? ', spec.textBoxPlace === true' : ''}]);` : ''}${hasScalarTextSize ? `\n    if(spec.textSizeTarget)node.setSharedPluginData('ds_contracts','textSizeOverride',spec.textSizeTarget);` : ''}
${hasAuthoredTextAppearance ? `    await applyScalarText(node,spec,spec.characters || '',false);
    if(spec.authoredTextAppearance){
      node.setSharedPluginData('ds_contracts','authoredTextAppearance',spec.authoredTextAppearanceTarget);
      if(spec.textAppearanceTarget)node.setSharedPluginData('ds_contracts','textAppearanceOverride',spec.textAppearanceTarget);
      await preflightAuthoredText([{appearance:spec.authoredTextAppearance}]);
      await applyAuthoredTextPlan(node,spec.authoredTextAppearance,spec.authoredTextScalar,spec.authoredTextAppearanceTarget);
      (registry.finalTextAppearances||=[]).push({node,spec});
    }
` : scalarTextInitialization+'\n'}${hasLiteralTextBox ? NATIVE_LITERAL_TEXT_BOX_RUNTIME : ''}    if (spec.contentProp) {
      registry.texts.push({ prop: spec.contentProp, node, default: spec.characters || '' });
    }${hasCallerContent ? `
    if (spec.callerContentProp) {
      node.setSharedPluginData('ds_contracts', 'callerContentProperty', spec.callerContentProp);
    }` : ''}
    if (spec.fill || spec.fixedWidth || spec.fixedHeight || spec.bindings) {
      // Styled static text (page chips, dots, thumbs): wrap in a frame so
      // fills/dimensions/radius apply to a container, not the glyphs.
      //
      // TASK #37, second live-canvas finding: "Modal's Label renders CENTERED
      // at the top rather than top-left". The wrapper's CENTER/CENTER was
      // hard-coded for the chip/dot/thumb case — a DRAWN box, where centering
      // the glyph is right. But 46 of the corpus's 62 wrapped texts have no
      // fill and no fixed size at all: they are wrapped only to carry
      // min-width/min-height bindings the floor promoted (Carbon's own reset
      // declares \`min-width: 0\`), and then the wrapper re-centered text that
      // CSS lays out at the start of its line box. Carbon's Modal "Label" is
      // exactly that: a bare h2 with \`min-width: 0\`, FILLing the header, so
      // the wrapper centered it in a 430px row.
      //
      // A wrapper with no drawn box inherits the CSS truth (start/start); a
      // wrapper that DOES draw a box keeps the centering it was built for.
      const boxed = Boolean(spec.fill || spec.fixedWidth || spec.fixedHeight);
      const wrap = figma.createFrame();
      wrap.layoutMode = 'HORIZONTAL';
      wrap.primaryAxisAlignItems = ${hasTextBoxPack ? "spec.textBoxPack || (boxed ? 'CENTER' : 'MIN')" : "boxed ? 'CENTER' : 'MIN'"};
      wrap.counterAxisAlignItems = boxed ? 'CENTER' : 'MIN';
      wrap.primaryAxisSizingMode = 'AUTO';
      wrap.counterAxisSizingMode = 'AUTO';
      // FC-FIGMA-CLIP-DEFAULT — text hosts must not clip Semi Bold overhang.
      wrap.clipsContent = false;
      wrap.fills = [];
      for (const [field, varName] of Object.entries(spec.bindings || {})) {
        wrap.setBoundVariable(field, need(varName));
      }
      if (spec.fill) wrap.fills = [boundPaint(spec.fill, wrap)];
      if (spec.stroke) { wrap.strokes = [boundPaint(spec.stroke, wrap)]; wrap.strokeAlign = ${strokeAlignJs(hasStrokeOutside)}; }
${hasStrokeOutsideLayout ? `      // dump v1.35: the wrapper IS this part's auto-layout box — see applyFrameSpec.
      wrap.strokesIncludedInLayout = spec.strokesIncludedInLayout !== false;
` : ''}      if (spec.characters) wrap.appendChild(node); else node.remove();${hasTruncFill ? "\n      if (spec.truncFill && spec.characters) truncFillNodes.push(node);" : ''}
      if (spec.fixedWidth || spec.fixedHeight) {
        wrap.resize(spec.fixedWidth ? spec.fixedWidth.px : wrap.width, spec.fixedHeight ? spec.fixedHeight.px : wrap.height);
        if (spec.fixedWidth) { wrap.primaryAxisSizingMode = 'FIXED'; wrap.setBoundVariable('width', need(spec.fixedWidth.varName)); }
        if (spec.fixedHeight) { wrap.counterAxisSizingMode = 'FIXED'; if (spec.fixedHeight.varName) wrap.setBoundVariable('height', need(spec.fixedHeight.varName)); else wrap.resize(wrap.width, spec.fixedHeight.px); }
      }
      wrap.name = spec.name;
      node = wrap;
    }
  } else if (spec.type === 'instance') {
    const target = resolveComponentIdentity(
      { contractId: spec.depContractId, anchorKey: spec.depAnchorKey, name: spec.dep },
      'Instance "' + spec.name + '"',
      false,
    );
    const main = target.type === 'COMPONENT_SET' ? target.defaultVariant : target;
    node = main.createInstance();${opts.nativeSource ? '\n    nativeInit(node, spec);' : ''}${hasAuthoredTextAppearance ? "\n    if(spec.authoredTextInstanceTarget)node.setSharedPluginData('ds_contracts','authoredTextInstance',spec.authoredTextInstanceTarget);" : ''}
    if (spec.depProps) setInstanceProps(node, spec.depProps, target);${hasAuthoredTextAppearance ? '\n    await applyInstanceAuthoredText(node,spec);' : ''}${featureDatas.some(d => dataSome(d, s => !!s.instanceSize)) ? `
    if (spec.instanceSize) {
      node.resize(spec.instanceSize.px, spec.instanceSize.px);
      node.setBoundVariable('width', need(spec.instanceSize.varName));
      node.setBoundVariable('height', need(spec.instanceSize.varName));
    }` : ''}${featureDatas.some(d=>dataSome(d,s=>!!s.instanceRootOverrides)) ? `
    if(spec.instanceRootOverrides) {
      const usage=spec.instanceRootOverrides;
      if(usage.width || usage.height) node.resize(usage.width ? usage.width.px : node.width, usage.height ? usage.height.px : node.height);
      for(const [channel,value] of Object.entries(usage)) {
        const field=channel.replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase());
        if(channel !== 'width' && channel !== 'height') node[field]=value.px;
        node.setBoundVariable(field,need(value.varName));
      }
    }` : ''}${hasNestedPropertyControls ? `
    (registry.nestedControls || (registry.nestedControls = [])).push(node);` : ''}
  } else if (spec.type === 'slot') {
    // NATIVE SLOT. createSlot() exists on ComponentNode only (probe 2a), so
    // the slot is minted by the variant component that owns it and moved into
    // place by the ordinary child append below — a slot in a nested frame
    // keeps its property binding (probe 2f).
    if (!registry.owner) {
      throw new Error(
        'Slot "' + spec.slotProperty + '": no owning COMPONENT in scope — figma.createSlot is a ComponentNode method ' +
        '(never on a frame or a component SET); a slot outside a component build is refused',
      );
    }
    node = registry.owner.createSlot();${opts.nativeSource ? '\n    nativeInit(node, spec);' : ''}
    applyFrameSpec(node, spec);
    // An empty native slot renders as Figma's own thing: no dashed chrome, no
    // "Slot" text, no placeholder instance (proposal §2). createSlot's default
    // solid-white fill is Figma's, not the contract's — the part's own styling
    // (usually nothing) is the truth.
    if (!spec.fill) node.fills = [];
    for (const item of spec.slotDefault || []) {${opts.nativeSource === true && opts.nativePreparedLibrary === true ? '\n      const nativePause = nativeBeforeBuild();\n      if (nativePause) await nativePause;\n      nativeFileGuard();' : ''}
      const target = resolveComponentIdentity(
        { contractId: item.contractId, anchorKey: item.anchorKey, name: item.dep },
        'Slot "' + spec.name + '" default',
        false,
      );
      const main = target.type === 'COMPONENT_SET' ? target.defaultVariant : target;
      const inst = main.createInstance();${opts.nativeGraphVerification === 2 ? '\n      nativeInit(inst, {type: \'instance\', nativeContractPart:item.nativeContractPart});' : ''}
      if (item.props) setInstanceProps(inst, item.props, target);${hasAuthoredTextAppearance ? "\n      if(item.authoredTextInstanceTarget)inst.setSharedPluginData('ds_contracts','authoredTextInstance',item.authoredTextInstanceTarget);\n      await applyInstanceAuthoredText(inst,item);\n      if(item.instanceAuthoredTextAppearance)await replayExplicitAuthoredTextAppearance(inst,item);" : ''}${hasFinalTextAppearances ? '\n      if(item.instanceAuthoredTextAppearance||item.instanceTextAppearances'+(hasSlotDefaultTextSizes?'||item.instanceTextSizes':'')+(hasIntrinsicPlacement?'||item.instanceIntrinsicPlacements':'')+')(registry.finalTextAppearances||=[]).push({node:inst,spec:item});' : ''}
${hasSlotDefaultTextSizes?'      await applyInstanceTextSizes(inst,item);\n':''}      node.appendChild(inst);
      if (spec.layout && spec.layout.stretchChildren) {
        try { inst.layoutSizingHorizontal = 'FILL'; } catch (e) { degrade('FC-RT-FILL-SIZING-REFUSED', inst, 'slot default content could not stretch (layoutSizingHorizontal FILL refused); it keeps its own width', e); }
      }
    }
    registry.slots.push({ spec, slot: node });
  }${shapeRuntime(hasShape, `${gradientRuntime(hasShapeGradient)}${hasImagePaint ? NATIVE_IMAGE_FILL_RUNTIME : ''}${shadowRuntime(hasShadow)}${effectStackRuntime(hasEffectStack)}`, (hasArc ? '(spec.shape.arc && spec.shape.arc.align) || ' : '') + strokeAlignJs(hasStrokeOutside), hasShapeLits, hasArc, opts.nativeSource, hasFilledPath, hasStrokedPath, hasNativePath, hasNativeLine)} else {
    node = spec.type === 'root' ? figma.createComponent() : figma.createFrame();${opts.nativeSource ? '\n    nativeInit(node, spec);' : ''}
    applyFrameSpec(node, spec);${hasSlot ? `
    // The variant COMPONENT is the slot owner for everything built below it
    // (figma.createSlot is a ComponentNode method).
    if (spec.type === 'root') registry.owner = node;` : ''}
  }
${hasSlot ? `  // A native slot's LAYER NAME is its property's display name: renaming the
  // layer renames the linked SLOT property (probe 2b), so the contract's
  // slot.bindings.figma.property is spelled here and nowhere else.
  ${hasCallerSlots ? 'if (!spec.callerSlotProperty) ' : ''}node.name = spec.type === 'slot' ? spec.slotProperty : spec.name;` : `  node.name = spec.name;`}${opacityRuntime(hasOpacity)}
${hasSelection ? `  if (spec.selectionIdentity) node.setSharedPluginData('ds_contracts', 'selectionIdentity', JSON.stringify(spec.selectionIdentity));\n` : ''}${hasMask ? `  if (spec.mask) {
    node.isMask = true;
    node.maskType = spec.mask.type;
    if(spec.mask.stroke){
      const s=spec.mask.stroke;
      if(spec.mask.type!=='ALPHA' || spec.shape?.kind!=='path')throw Error('native-mask-stroke-outline-refused:'+spec.name);
      node.fills=[];
      node.strokes=[{type:'SOLID',color:s.color,opacity:1}];
      node.strokeAlign=s.align;node.strokeWeight=s.weight;node.strokeCap=s.cap;node.strokeJoin=s.join;node.strokeMiterLimit=s.miterLimit;node.dashPattern=[];
      if(node.strokeAlign!==s.align || node.strokeWeight!==s.weight || node.strokeMiterLimit!==s.miterLimit)throw Error('native-mask-stroke-write-refused:'+spec.name);
    }
    if (node.isMask !== true || node.maskType !== spec.mask.type) throw Error('native-mask-write-refused:' + spec.name);
  }
` : ''}  if (spec.visibleProp) {
    registry.visibles.push({ node, prop: spec.visibleProp, default: spec.visibleDefault === true });
  }
${hasCallerSlots ? `  // Attach before populating caller slots. Moving an already-populated
  // instance into another instance's slot invalidates its private sublayers
  // in native Figma. Frames carrying such instances must also be built in place.
  if (parent && !spec.callerSlotProperty) parent.appendChild(node);
` : ''}${featureDatas.some(d=>dataSome(d,s=>!!s.instanceRootStroke)) ? `  if(spec.instanceRootStroke) {
    if(spec.instanceRootStroke.align==='INSIDE') {
      const paint=spec.instanceRootStroke.paint;if(!paint)throw new Error('instance-inside-stroke-color-unqualified');
      node.strokes=[{type:'SOLID',blendMode:'NORMAL',color:{r:paint.r,g:paint.g,b:paint.b},opacity:paint.a===undefined?1:paint.a}];
      node.strokeAlign='INSIDE';node.strokeWeight=spec.instanceRootStroke.px;node.strokesIncludedInLayout=false;node.dashPattern=[];
      for(const field of ['strokeWeight','strokeTopWeight','strokeRightWeight','strokeBottomWeight','strokeLeftWeight'])node.setBoundVariable(field,null);
    } else {
      node.strokes=[boundPaint(spec.instanceRootStroke.color,node)];
      node.strokeAlign='OUTSIDE';node.strokeWeight=spec.instanceRootStroke.px;
      node.setBoundVariable('strokeWeight',need(spec.instanceRootStroke.width));
    }
  }
` : ''}${hasInstanceRootFill ? `  if(spec.instanceRootFill)node.fills=[boundPaint(spec.instanceRootFill.varName,node)];
` : ''}${hasScalarTextSize ? `  await applyInstanceTextSizes(node,spec);
` : ''}${hasTextAppearanceWriter ? (hasAuthoredTextAppearance?NATIVE_AUTHORED_TEXT_OVERRIDE_RUNTIME.replace('if(spec.textAppearanceTarget)','if(spec.textAppearanceTarget&&(!spec.authoredTextAppearance||node.type===\'TEXT\'))'):NATIVE_EXPLICIT_TEXT_AXIS_RUNTIME) : ''}${hasFinalTextAppearances ? "  if(node.type==='INSTANCE'&&(spec.instanceAuthoredTextAppearance||spec.instanceTextAppearances||spec.instanceTextSizes||spec.instanceIntrinsicPlacements))(registry.finalTextAppearances||=[]).push({node,spec});\n" : ''}${featureDatas.some(d=>dataSome(d,s=>!!s.imageTarget||!!s.instanceImages)) ? NATIVE_IMAGE_CONTROL_RUNTIME : ''}${hasVisibilityOverrides ? `  if(spec.textColorTarget)node.setSharedPluginData('ds_contracts','textColorOverride',spec.textColorTarget);
  if(spec.shapeFillTarget)node.setSharedPluginData('ds_contracts','shapeFillOverride',spec.shapeFillTarget);
  if(spec.instanceShapeFills){
    const previousSkip=figma.skipInvisibleInstanceChildren;figma.skipInvisibleInstanceChildren=false;
    try{for(const [key,paint] of Object.entries(spec.instanceShapeFills)){
      const found=[];const visit=n=>{if(n.getSharedPluginData('ds_contracts','shapeFillOverride')===key)found.push(n);if(n.type!=='INSTANCE')for(const child of n.children||[])visit(child);};
      for(const child of node.children||[])visit(child);
      if(found.length!==1||!['FRAME','RECTANGLE','ELLIPSE'].includes(found[0].type))throw Error('shape-fill-override-target-unqualified:'+key);
      found[0].fills=[{type:'SOLID',color:{r:paint.r,g:paint.g,b:paint.b},opacity:paint.a===undefined?1:paint.a}];
    }}finally{figma.skipInvisibleInstanceChildren=previousSkip;}
  }
  if(spec.instanceTextColors){
    const previousSkip=figma.skipInvisibleInstanceChildren;figma.skipInvisibleInstanceChildren=false;
    try{for(const [key,color] of Object.entries(spec.instanceTextColors)){
      const found=[];const visit=n=>{if(n.getSharedPluginData('ds_contracts','textColorOverride')===key)found.push(n);if(n.type!=='INSTANCE')for(const child of n.children||[])visit(child);};
      for(const child of node.children||[])visit(child);
      if(found.length!==1||found[0].type!=='TEXT')throw Error('text-color-override-target-unqualified:'+key);
      const hex=color.slice(1);found[0].fills=[{type:'SOLID',color:{r:parseInt(hex.slice(0,2),16)/255,g:parseInt(hex.slice(2,4),16)/255,b:parseInt(hex.slice(4,6),16)/255},opacity:hex.length===8?parseInt(hex.slice(6,8),16)/255:1}];
    }}finally{figma.skipInvisibleInstanceChildren=previousSkip;}
  }
  if (spec.visibilityTarget) {
    node.setSharedPluginData('ds_contracts','visibilityOverride',spec.visibilityTarget.key);
    node.visible = spec.visibilityTarget.visible;
  }
  if (spec.instanceVisibility) {
    const previousSkip = figma.skipInvisibleInstanceChildren;
    figma.skipInvisibleInstanceChildren = false;
    try {
    for (const [key,value] of Object.entries(spec.instanceVisibility)) {
      const found = [];
      const visit = n => { if(n.getSharedPluginData('ds_contracts','visibilityOverride')===key)found.push(n); if(n.type!=='INSTANCE')for(const child of n.children||[])visit(child); };
      for(const child of node.children||[])visit(child);
      if(found.length!==1)throw Error('visibility-override-target-unqualified:'+key+':'+found.length);
      found[0].visible = value;
    }
    } finally { figma.skipInvisibleInstanceChildren = previousSkip; }
  }
` : ''}${hasInstanceInk ? `  // Paint overrides also create private sublayers. Apply after attachment
  // to a caller slot, so moving the instance cannot invalidate those handles.
  if (spec.instanceInk || spec.instanceStrokeWeight) {
    let ink = node;
    const previousSkip = figma.skipInvisibleInstanceChildren;
    try {
      figma.skipInvisibleInstanceChildren = false;
      if(!spec.instanceStrokeGroup) for (let depth = 0; ink.type !== 'VECTOR'; depth++) {
        if (depth >= 16 || ink !== node && ink.type !== 'FRAME' || !ink.children || ink.children.length !== 1)
          throw new Error('filled-path-instance-ink-tree-mismatch:' + node.id);
        ink = ink.children[0];
      }
    const inks=spec.instanceStrokeGroup?node.children:[ink];
    if(!inks||spec.instanceStrokeGroup&&inks.length!==spec.instanceStrokeGroup||inks.some(n=>n.type!=='VECTOR'))throw Error('stroke-group-instance-tree-mismatch');
    for(ink of inks) {
    if (spec.instanceInk) {
      if (spec.instanceInk.paintKind === 'stroke') ink.strokes = [boundPaint(spec.instanceInk.varName,ink)];
      else ink.fills = [boundPaint(spec.instanceInk.varName,ink)];
    }
    if (spec.instanceInsideStroke) {
      if(!spec.instanceInk || spec.instanceInk.paintKind)throw Error('inside-stroke-ink-unqualified');
      const stroke=spec.instanceInsideStroke;ink.strokes=[boundPaint(spec.instanceInk.varName,ink)];
      ink.setBoundVariable('strokeWeight',null);ink.strokeAlign='INSIDE';ink.strokeWeight=stroke.weight;
      ink.strokeCap=stroke.cap;ink.strokeJoin=stroke.join;ink.strokeMiterLimit=stroke.miterLimit;ink.dashPattern=[];
    }
    if (spec.instanceStrokeWeight) { ink.strokeWeight = spec.instanceStrokeWeight.px; ink.setBoundVariable('strokeWeight',need(spec.instanceStrokeWeight.varName)); }
    }
    } finally { figma.skipInvisibleInstanceChildren = previousSkip; }
  }
` : ''}${hasCallerSlots ? `
  if (spec.type === 'instance' && spec.children) {
    for (const child of spec.children) {
      if (!child.callerSlotProperty) throw Error('CALLER_SLOT_SPEC_REQUIRED');
      const slot = await buildNode(child, registry, node);
      ${hasRootSlot ? `sizeRootContent(node, slot, child);
      const entries = callerSlotsByInstance.get(node) || [];
      entries.push({ slot, spec: child }); callerSlotsByInstance.set(node, entries);` : ''}
    }
    ${opts.nativeSource ? `// Inherited instance sublayers are private Figma nodes. Writing plugin
    // data to one can invalidate every sibling handle. The independent readback
    // authenticates them through this owned instance and its owned main.` : ''}
    // The dependency already owns its layout and private descendants. Do not
    // position the inherited slot as a new direct child of this instance.
${hasFillStack ? `    applyFillStack(node,spec,token=>need(token.split('.').join('/')));\n` : ''}    return node;
  }
` : ''}  const built = [];
  for (const child of spec.children || []) {
    const childNode = await buildNode(child, registry${hasCallerSlots ? ', undefined, node' : ''});
    ${hasCallerSlots ? 'if (childNode.parent !== node) ' : ''}node.appendChild(childNode);${hasNativeLine ? '\n    applyNativeLine(node, childNode, child);' : ''}${overflowPropagateCall(hasAbsolute || hasInsetOverlay, 'childNode', 'node')}
    built.push([child, childNode]);
    applyOverlay(node, childNode, child);${absoluteCall(hasAbsolute, 'node, childNode, child')}
    if (child.pct != null) {
      try {
        childNode.resize(Math.max(1, Math.round(node.width * child.pct)), childNode.height);
        childNode.primaryAxisSizingMode = 'FIXED';
        // ANTD EXAM (heal loop): the track may itself FILL a parent that is
        // not sized yet (antd's Progress: inner FILLs outer FILLs the root),
        // so the fraction above was taken of a hugging 2px track. Stamp the
        // fraction; the ROOT re-applies it once the whole tree has laid out.
        childNode.setPluginData('ds_meter', String(child.pct));
      } catch (e) { degrade('FC-RT-METER-RESIZE-REFUSED', childNode, 'the meter fraction could not be applied (resize / FIXED refused); the track is not fixed-width', e); }
    }
    if (
      child.type === 'frame' && (!child.children || child.children.length === 0) &&${opts.nativeSourceOwnedComparison ? '\n      child.nativeContractSample?.instance === undefined &&' : ''}
      !child.fixedHeight && !(child.lits && child.lits.height !== undefined) && !child.shape &&
      // ROUND 6: an OUT-OF-FLOW child is not in the auto-layout flow — FILL
      // sizing is meaningless there (real Figma drops it the moment
      // layoutPositioning becomes ABSOLUTE) and the instruction only made
      // the Dialog backdrop LOOK healthy in the headless mock while the
      // canvas drew a squat band. Out-of-flow boxes are sized by
      // resizeOutOfFlow against the parent's final box.
      !child.overlay && !child.insetOverlay && !child.absolute
    ) {
      // #60 fix 4: empty runtime-sized geometry gets DECLARED defaults —
      // height follows the auto-layout parent (FILL), never Figma's 100×100
      // createFrame artifact (Phase B-2 finding 4: ProgressBar indicators
      // overflowed their fixed-height tracks). Width stays the spec'd
      // fraction (meter pct) or the placeholder box, named in the component
      // description.
      try { childNode.layoutSizingVertical = 'FILL'; } catch (e) { degrade('FC-RT-FILL-SIZING-REFUSED', childNode, 'the empty box could not take the parent height (layoutSizingVertical FILL refused)', e); }
    }
    // FILL is compiled (annotateFillW): candidates only fill when the parent
    // width is established — the hug↔fill collapse class stays impossible.
${hasFillH ? `\n    if (child.fillH && 'layoutSizingVertical' in childNode) {\n      try { childNode.layoutSizingVertical = 'FILL'; } catch (e) { degrade('FC-RT-FILL-SIZING-REFUSED', childNode, 'the compiled FILL height was refused (layoutSizingVertical FILL); the child keeps its drawn height', e); }\n    }\n` : ''}    if (child.fillW && !(child.type === 'text' && !child.textTruncation && child.fillText !== true) && 'layoutSizingHorizontal' in childNode) {${featureDatas.some(d=>dataSome(d,s=>s.instanceCallerFillWidth===true)) ? `
      if (child.instanceCallerFillWidth) {
        // Native FILL clears a width binding. Make that ownership explicit;
        // readback requires FILL, no width binding, and the same allocation.
        childNode.setBoundVariable('width', null);
      }` : ''}
      try { childNode.layoutSizingHorizontal = 'FILL'; } catch (e) { degrade('FC-RT-FILL-SIZING-REFUSED', childNode, 'the compiled FILL width was refused (layoutSizingHorizontal FILL); the child keeps its drawn width', e); }
    }${hasRootSlot ? '\n    sizeRootContent(node, childNode, child);' : ''}${insetOverlayCall(hasInsetOverlay, 'node, childNode, child')}${marginBoxCall(hasMargins, 'node, childNode, child, registry')}
  }${gridChildrenCall(hasGrid, 'node, spec, built')}${outOfFlowResizeCall(hasInsetOverlay || hasAbsolute, 'node, built')}${birthBoxCall(hasChildlessBox, 'node', 'spec')}${featureDatas.some(d=>dataSome(d,s=>s.instanceCallerFillWidth===true)) ? `
  if (spec.type === 'slot') {
    const caller = (spec.children || []).find(child => child.instanceCallerFillWidth);
    // A zero-born SLOT retains zero even after native FILL. Initialize only
    // the proved allocation, after the HUG birth-box pass can zero its width.
    if (caller) node.resizeWithoutConstraints(caller.instanceRootOverrides.width.px, node.height);
  }` : ''}${hasNativeAspectRatio ? '\n  applyNativeAspectRatio(node, spec);' : ''}${hasCallerSlots && hasRootSlot ? "\n  if (spec.type === 'root') sizeCallerSlots(node);" : ''}
  if (spec.type === 'root') {
    // meters: re-apply each stamped fraction against its track's LAID-OUT width
    for (const m of node.findAll((x) => x.getPluginData && x.getPluginData('ds_meter') !== '')) {
      const pct = Number(m.getPluginData('ds_meter'));
      m.setPluginData('ds_meter', '');
      try { if (m.parent && m.parent.width > 0) m.resize(Math.max(1, Math.round(m.parent.width * pct)), m.height); } catch (e) { degrade('FC-RT-METER-RESIZE-REFUSED', m, 'the meter fraction could not be re-applied after layout', e); }
    }
  }
${hasSlotTextTemplate ? `  if (spec.type === 'slot' && spec.children?.some(child => child.slotTextTemplate)) {
    // Hidden empty TEXT can leave a cached line height on an intrinsic SLOT.
    // Reset that empty extent before parent-relative sizing is applied.
    node.layoutSizingHorizontal = 'FIXED';
    node.layoutSizingVertical = 'FIXED';
    node.resizeWithoutConstraints(0, 0);
    node.layoutSizingHorizontal = 'HUG';
    node.layoutSizingVertical = 'HUG';
  }
` : ''}${hasCollapsingSlot ? `  // Resolve the current default/caller snapshot after all content is built.
  // The slot stays addressable for subsequent caller replacement.
  if (spec.slotCollapseWhenEmpty) {
    const populated = node.children.some(child => child.visible !== false);
    // Recheck resolved native content before binding the live host control.
    // A missing/hidden dependency must not make BOOLEAN=true expose an empty box.
    if ((spec.visibleProp || spec.callerSlotVisibleProp) && !populated) throw Error('SLOT_COLLAPSE_LIVE_CONTENT_EMPTY:' + spec.name);
    if (!spec.callerSlotVisibleProp) node.visible = populated;
  }
` : ''}${hasBoundSolidFill ? `  if(spec.solidFillCompositionToken)applyBoundSolidFillLayer(node,spec,need(spec.solidFillCompositionToken.split('.').join('/'))${opts.nativeSource?',nativeOwn':''});\n` : ''}${hasFillStack ? `  applyFillStack(node,spec,token=>need(token.split('.').join('/')));\n` : ''}  return node;
}


// djb2 over the compiled spec — stored on the set so unchanged components
// skip cheaply and CHANGED ones amend in place.
${FINGERPRINT_SRC}
${SNAPSHOT_STORAGE_SRC}
// v6: bindings are fingerprinted by variable NAME, and every Figma variable
// API that survives dynamic-page loading is async — so the id→name map is
// filled ONCE here, from the emitted script's top-level await, and the sync
// walk reads it. This runs AFTER the source above on purpose: the
// dsVarNames initializer would clobber an earlier fill.
await dsLoadVarNames();

// DRIFT ROUND: stamp the node — and, for a SET, each VARIANT child — so
// Check Drift can LOCALIZE an edit to the exact variant (live finding:
// "canvas edited" over 63 Button variants is not actionable).
function dsStampFingerprints(node) {${hasBoundSolidFill ? '\n  settleBoundSolidFillLayers(node);' : ''}
  node.setSharedPluginData('ds_contracts', 'canvasFingerprint', dsCanvasFingerprint(node));
  // v3: variants also store the SNAPSHOT the hash derives from, so Check
  // Drift can say WHAT changed, not just that something did. Each variant
  // node owns its own pluginData quota — the set never carries the bulk.
  if (node.type === 'COMPONENT_SET') {
    dsWriteCanvasSnapshot(node, 'canvasSetSnapshot', dsCanvasSetSnapshot(node));
    for (const child of node.children) {
      child.setSharedPluginData('ds_contracts', 'canvasFingerprint', dsCanvasFingerprint(child));
      dsWriteCanvasSnapshot(child, 'canvasSnapshot', dsCanvasSnapshot(child));
    }
  } else {
    dsWriteCanvasSnapshot(node, 'canvasSetSnapshot', dsCanvasSetSnapshot(node));
    dsWriteCanvasSnapshot(node, 'canvasSnapshot', dsCanvasSnapshot(node));
  }
}

// Bump when the emitted RUNTIME template changes without a COMPONENTS JSON
// delta (e.g. FC-FIGMA-CLIP-DEFAULT clipsContent default). Otherwise amend
// skips as "unchanged" and canvas keeps the old runtime behavior.
const RUNTIME_EMIT_REV = '${RUNTIME_EMIT_REV}';
${hasJointPropertyReferences ? `function hasJointPropertyReferences(spec) {
  return Boolean(spec.visibleProp && (spec.contentProp || spec.type === 'slot')) ||
    (spec.children || []).some(hasJointPropertyReferences);
}
` : ''}${hasFinalTextAppearances ? `function hasTextAppearanceFinalization(spec) {
  return Boolean(spec.authoredTextAppearance||spec.instanceAuthoredTextAppearance||spec.textAppearanceTarget||spec.instanceTextAppearances||spec.textSizeTarget||spec.instanceTextSizes||spec.instanceIntrinsicPlacements)||
    (spec.slotDefault||[]).some(item=>item.instanceAuthoredTextAppearance||item.instanceTextAppearances${hasSlotDefaultTextSizes?'||item.instanceTextSizes':''}${hasIntrinsicPlacement?'||item.instanceIntrinsicPlacements':''})||(spec.children||[]).some(hasTextAppearanceFinalization);
}
` : ''}function specHash(C) {
  let h = 5381; const s = JSON.stringify(C) + '|' + RUNTIME_EMIT_REV${hasJointPropertyReferences ? ` +
    (C.variants.concat(C.stateVariants || []).some(v => hasJointPropertyReferences(v.spec)) ? '|joint-property-references-v1' : '')` : ''}${hasFinalTextAppearances ? ` +
    (C.variants.concat(C.stateVariants || []).some(v => hasTextAppearanceFinalization(v.spec)) ? '|text-appearance-property-finalization-v1' : '')` : ''};
  for (let i = 0; i < s.length; i++) h = (((h << 5) + h) + s.charCodeAt(i)) >>> 0;
  return String(h);
}

// THE NAMED RECEIPT ON THE CANVAS (2026-08-22): ds_contracts/codeOnlyFacts.
// C.codeOnlyFacts is the sorted list of facts the contract carries and the
// canvas cannot (see CodeOnlyFact in core/emit-figma-script.ts). Shared
// plugin data has a per-entry size limit, so the stamp keeps as many FULL
// facts as fit under CODE_ONLY_FACTS_STAMP_BYTES, then names the rest by
// part.channel ("+N more"), then counts whatever still does not fit. The
// count is always exact; the full list rides the bundle JSON and the
// per-set result the plugin report lists. Written as '' (deletes the key)
// when there is nothing to name, so a set that lost its last fact does not
// keep a stale receipt.
const CODE_ONLY_FACTS_STAMP_BYTES = 24000;
function codeOnlyFactsStamp(C) {
  const facts = C.codeOnlyFacts || [];
  if (facts.length === 0) return '';
  const kept = [];
  const moreNames = [];
  const body = () => JSON.stringify({ count: facts.length, facts: kept, more: facts.length - kept.length, moreNames: moreNames });
  for (const f of facts) {
    kept.push(f);
    if (body().length > CODE_ONLY_FACTS_STAMP_BYTES) { kept.pop(); break; }
  }
  for (let i = kept.length; i < facts.length; i++) {
    moreNames.push(facts[i].part + '.' + facts[i].channel);
    if (body().length > CODE_ONLY_FACTS_STAMP_BYTES) { moreNames.pop(); break; }
  }
  const stamp = { count: facts.length, facts: kept, more: facts.length - kept.length };
  if (stamp.more > 0) stamp.moreNames = moreNames;
  return JSON.stringify(stamp);
}
function withCodeOnlyFacts(report, C, degradedFrom) {
  if (C.codeOnlyFacts && C.codeOnlyFacts.length > 0) report.codeOnlyFacts = C.codeOnlyFacts;
  // R7: the runtime degradations raised while this set synced ride the same
  // per-set result — named beside the facts, never only in a console.
  if (typeof degradedFrom === 'number' && DEGRADATIONS.length > degradedFrom) report.degradations = DEGRADATIONS.slice(degradedFrom);
  return report;
}

// IN-PLACE AMEND (2026-07-08, closes the create-only gap): reconcile an
// existing COMPONENT_SET against the compiled spec while preserving what
// instances bind to — the set node + key, each variant COMPONENT node, and
// existing componentProperty IDs. Variant interiors are contract-owned and
// rebuilt from spec (manual interior edits are drift by definition);
// instance-level property overrides survive because property IDs do.
// Destructive changes (extra variants from removed enum values) are
// REPORTED, never deleted — except State preview leftovers when
// bindings.figma.statePreviews is off (FC-STATE-PREVIEW-NOISE), which amend removes.
async function amendSet(set, C) {
${hasDrawnVariants ? `  if (C.drawnVariants) {
    const expected = C.variants.map(variant => variant.name);
    const actual = set.children.map(child => child.name);
    if (actual.some((name, index) => expected.indexOf(name) < 0 || actual.indexOf(name) !== index))
      throw new Error('FIGMA_DRAWN_DOMAIN_EXTRA_OR_DUPLICATE_VARIANT: ' + C.contractId);
    if (set.getSharedPluginData('ds_contracts', 'specHash') === specHash(C) &&
        expected.some(name => actual.indexOf(name) < 0))
      throw new Error('FIGMA_DRAWN_DOMAIN_MISSING_VARIANT: ' + C.contractId);
  }
  set.setSharedPluginData('ds_contracts', 'drawnVariants', C.drawnVariants ? JSON.stringify(C.drawnVariants) : '');
` : ''}  set.setSharedPluginData('ds_contracts', 'contractId', C.contractId);
  set.setSharedPluginData('ds_contracts', 'version', C.version || '');
  // The DECLARED sparse-matrix shape, refreshed BEFORE the specHash early
  // return so a set that skips as unchanged still carries a current marker.
  // Written as '' (which deletes the key) when the contract no longer opts
  // into previews — a stale descriptor would describe a matrix nobody drew.
  set.setSharedPluginData('ds_contracts', 'statePreviewAxis',
    C.statePreviewAxis ? JSON.stringify(C.statePreviewAxis) : '');
  set.setSharedPluginData('ds_contracts', 'semantics',
    C.semantics ? JSON.stringify(C.semantics) : '');
  set.setSharedPluginData('ds_contracts', 'propNames',
    C.propNames ? JSON.stringify(C.propNames) : '');
  set.setSharedPluginData('ds_contracts', 'unsetVariantAxes',
    C.unsetVariantAxes ? JSON.stringify(C.unsetVariantAxes) : '');
${hasSelection ? `  set.setSharedPluginData('ds_contracts', 'selectionApi', C.selectionApi ? JSON.stringify(C.selectionApi) : '');\n` : ''}  set.setSharedPluginData('ds_contracts', 'codeValueAxes', C.codeValueAxes ? JSON.stringify(C.codeValueAxes) : '');${hasRootSlot ? "\n  set.setSharedPluginData('ds_contracts', 'rootSlot', C.rootSlot ? JSON.stringify(C.rootSlot) : '');" : ''}
  // The named receipt — refreshed BEFORE the specHash early return, like the
  // markers above, so an unchanged set still carries a current one.
  set.setSharedPluginData('ds_contracts', 'codeOnlyFacts', codeOnlyFactsStamp(C));
  // FIXED POINT — the host section is adopted and re-fitted BEFORE the
  // specHash early return, exactly like the identity markers above.
  // Without this, a NODE whose content is unchanged keeps whatever coordinate
  // it already carries forever: re-running the sync could never repair a page,
  // only a human dragging things could. The altitude collision was in that
  // state. Placement has to be a FIXED POINT — run the sync twice and get the
  // same page — so the skip path is not allowed to be a dead end for it.
  // The call AFTER the rebuild still exists and is still the one that re-fits
  // the section to the FINAL size; this one only guarantees convergence.
  {
    const hostPage = set.parent && set.parent.type === 'SECTION' ? set.parent.parent : set.parent;
    if (hostPage && hostPage.type === 'PAGE') ensureHostSection(hostPage, set, set.name);
  }
  const hash = specHash(C);
  if (set.getSharedPluginData('ds_contracts', 'specHash') === hash) {
    // DRIFT ROUND migration: no stamp OR a pre-v2 stamp (geometry-bearing —
    // unstable under real Figma's deferred layout) re-baselines NOW. A
    // current-version stamp is never overwritten on skip: canvas edits stay
    // detectable.
    var fpSkip = set.getSharedPluginData('ds_contracts', 'canvasFingerprint');
    if (!fpSkip || fpSkip.indexOf('${FINGERPRINT_VERSION}') !== 0) {
      dsStampFingerprints(set);
    }${hasAbsentVariants ? `
    // The contract has not changed, but the CANVAS may still hold a variant
    // the contract declares undrawn (a set written before the declaration:
    // the writer never deletes a designer-visible variant). That is not
    // "unchanged" — it is a standing disagreement, and it is named on EVERY
    // sync until someone removes the variant or the declaration. The design
    // → contract read-back refuses the same state (EXACT_MATRIX_RAGGED).
    if (C.absentVariants && C.absentVariants.length) {
      const held = set.children.map((ch) => ch.name).filter((n) => C.absentVariants.indexOf(n) >= 0);
      if (held.length) {
        return { name: C.setName, contractId: C.contractId, skipped: true,
          reason: 'unchanged-with-extra-variants:[' + held.join(' | ') + ']', extraVariants: held, nodeId: set.id, key: set.key };
      }
    }` : ''}
    return { name: C.setName, contractId: C.contractId, skipped: true, reason: 'unchanged', nodeId: set.id, key: set.key };
  }
  const report = { name: C.setName, contractId: C.contractId, amended: true, nodeId: set.id, key: set.key,
    addedVariants: [], rebuiltVariants: 0, extraVariants: [], addedProps: [], editedDefaults: [] };
  const defs = set.componentPropertyDefinitions;
  const newKeys = {};
  const defKey = (name) => newKeys[name] ||
    Object.keys(defs).find((k) => k.replace(/#[0-9]+:[0-9]+(?::[0-9]+)?$/, '') === name) || null;

  for (const w of [
    ...C.boolProps.map((bp) => ({ name: bp.property, type: 'BOOLEAN', def: bp.default })),
    ...(C.textProps || []).map((tp) => ({ name: tp.property, type: 'TEXT', def: tp.default })),
  ]) {
    const k = defKey(w.name);
    if (!k) { newKeys[w.name] = set.addComponentProperty(w.name, w.type, w.def); report.addedProps.push(w.name); }
    else if (defs[k].type === w.type && defs[k].defaultValue !== w.def) {
      set.editComponentProperty(k, { defaultValue: w.def });
      report.editedDefaults.push(w.name);
    }
  }

  // Sets gaining/losing the State preview axis reconcile by RENAME, not
  // duplication: an existing variant whose name matches an expected name
  // minus the ', State=Default' segment IS that variant (instances point at
  // it), so it is renamed in place — every variant node ID is preserved.
  // Main-file finding, 2026-07-08: name-only matching built 12 duplicates
  // and stranded the 12 originals as off-axis extras.
  const EV = withStateAxis(C);
  const expected = new Map(EV.map((v) => [v.name, v]));
  for (const ch of set.children) {
    if (expected.has(ch.name)) continue;
    const gained = ch.name + ', State=Default';
    const lost = ch.name.replace(', State=Default', '');
    if (expected.has(gained) && !set.children.some((o) => o.name === gained)) {
      ch.name = gained;
      report.renamedVariants = report.renamedVariants || [];
      report.renamedVariants.push(gained);
    } else if (lost !== ch.name && expected.has(lost) && !set.children.some((o) => o.name === lost)) {
      ch.name = lost;
      report.renamedVariants = report.renamedVariants || [];
      report.renamedVariants.push(lost);
    } else {
      report.extraVariants.push(ch.name);
    }
  }
  // FC-STATE-PREVIEW-NOISE: when the State preview axis is off, leftover
  // State=Focus Visible (etc.) variants from a prior statePreviews:true
  // sync must be removed — otherwise amend leaves a doubled showcase grid.
  const expectedHasState = EV.some((v) => /, State=/.test(v.name));
  if (!expectedHasState && report.extraVariants.length) {
    const removed = [];
    for (const name of [...report.extraVariants]) {
      if (!/, State=/.test(name)) continue;
      const ch = set.children.find((c) => c.name === name);
      if (ch) {
        ch.remove();
        removed.push(name);
      }
    }
    if (removed.length) {
      report.extraVariants = report.extraVariants.filter((n) => !removed.includes(n));
      report.removedVariants = removed;
    }
  }
  const existingByName = new Map(set.children.map((ch) => [ch.name, ch]));
${hasFinalTextAppearances ? '  const finalTextRegistries=[];\n' : ''}
  for (const v of EV) {
    let comp = existingByName.get(v.name);
    const registry = { texts: [], slots: [], visibles: [] };
    if (!comp) {
      comp = await buildNode(v.spec, registry${hasCallerSlots ? ', undefined, set' : ''});
      set.appendChild(comp);
      report.addedVariants.push(v.name);
    } else {
      for (const child of [...comp.children]) child.remove();
      applyFrameSpec(comp, v.spec);${hasSlot ? `
      registry.owner = comp;` : ''}
      const built = [];
      for (const childSpec of v.spec.children || []) {
        const childNode = await buildNode(childSpec, registry${hasCallerSlots ? ', undefined, comp' : ''});
        ${hasCallerSlots ? 'if (childNode.parent !== comp) ' : ''}comp.appendChild(childNode);${hasNativeLine ? '\n    applyNativeLine(comp, childNode, childSpec);' : ''}${overflowPropagateCall(hasAbsolute || hasInsetOverlay, 'childNode', 'comp')}
        built.push([childSpec, childNode]);
        applyOverlay(comp, childNode, childSpec);${absoluteCall(hasAbsolute, 'comp, childNode, childSpec')}
        if (childSpec.pct != null) {
          try { childNode.resize(Math.max(1, Math.round(comp.width * childSpec.pct)), childNode.height); childNode.primaryAxisSizingMode = 'FIXED'; } catch (e) { degrade('FC-RT-METER-RESIZE-REFUSED', childNode, 'the meter fraction could not be applied (resize / FIXED refused); the track is not fixed-width', e); }
        }
        if (
          childSpec.type === 'frame' && (!childSpec.children || childSpec.children.length === 0) &&${opts.nativeSourceOwnedComparison ? '\n      childSpec.nativeContractSample?.instance === undefined &&' : ''}
          !childSpec.fixedHeight && !(childSpec.lits && childSpec.lits.height !== undefined) && !childSpec.shape &&
          !childSpec.overlay && !childSpec.insetOverlay && !childSpec.absolute
        ) {
          // #60 fix 4 (amend path): same empty-child declared default.
          try { childNode.layoutSizingVertical = 'FILL'; } catch (e) { degrade('FC-RT-FILL-SIZING-REFUSED', childNode, 'the empty box could not take the parent height (layoutSizingVertical FILL refused)', e); }
        }
${hasFillH ? `\n        if (childSpec.fillH && 'layoutSizingVertical' in childNode) {\n          try { childNode.layoutSizingVertical = 'FILL'; } catch (e) { degrade('FC-RT-FILL-SIZING-REFUSED', childNode, 'the compiled FILL height was refused (layoutSizingVertical FILL); the child keeps its drawn height', e); }\n        }\n` : ''}        if (childSpec.fillW && !(childSpec.type === 'text' && !childSpec.textTruncation && childSpec.fillText !== true) && 'layoutSizingHorizontal' in childNode) {
          try { childNode.layoutSizingHorizontal = 'FILL'; } catch (e) { degrade('FC-RT-FILL-SIZING-REFUSED', childNode, 'the compiled FILL width was refused (layoutSizingHorizontal FILL); the child keeps its drawn width', e); }
        }${hasRootSlot ? '\n    sizeRootContent(comp, childNode, childSpec);' : ''}${insetOverlayCall(hasInsetOverlay, 'comp, childNode, childSpec')}${marginBoxCall(hasMargins, 'comp, childNode, childSpec, registry')}
      }${gridChildrenCall(hasGrid, 'comp, v.spec, built')}${outOfFlowResizeCall(hasInsetOverlay || hasAbsolute, 'comp, built')}${birthBoxCall(hasChildlessBox, 'comp', 'v.spec')}${hasNativeAspectRatio ? '\n  applyNativeAspectRatio(comp, v.spec);' : ''}${hasCallerSlots && hasRootSlot ? '\n      sizeCallerSlots(comp);' : ''}
      report.rebuiltVariants++;
    }${hasNestedPropertyControls ? `
    for (const instance of registry.nestedControls || []) if (nestedCanExpose(instance)) instance.isExposedInstance = true;` : ''}
    for (const t of registry.texts) {
      let k = defKey(t.prop);
      if (!k) { k = set.addComponentProperty(t.prop, 'TEXT', t.default); newKeys[t.prop] = k; report.addedProps.push(t.prop); }
      else if (defs[k] && defs[k].defaultValue !== t.default && !report.editedDefaults.includes(t.prop)) {
        set.editComponentProperty(k, { defaultValue: t.default });
        report.editedDefaults.push(t.prop);
      }
      t.node.componentPropertyReferences = { characters: k };
    }
    for (const sl of registry.slots) {
      let k = defKey(sl.spec.slotProperty);
      // MIGRATION (proposal §6.2): the same display name carried by the OLD
      // INSTANCE_SWAP convention is the same slot — but the two property
      // types cannot share an id, so the legacy one retires here (reported)
      // and the natively minted SLOT property takes over. ANY OTHER type
      // sharing the name is not a slot in disguise: deleting a TEXT/BOOLEAN
      // property to make room would destroy every instance override bound to
      // it, so that refuses by name instead.
      if (k && defs[k] && defs[k].type !== 'SLOT') {
        if (defs[k].type !== 'INSTANCE_SWAP') {
          throw new Error(
            'Slot "' + sl.spec.slotProperty + '": the set already carries a ' + defs[k].type +
            ' property with that name — a slot cannot adopt it, and deleting it would strip every instance override bound to it; rename the contract slot (slot.bindings.figma.property) or retire the property in Figma',
          );
        }
        await migrateLegacySlotProperty(set, k, defs[k], sl.spec.slotProperty, report);
        k = null;
      }
      const bound = bindSlot(set, sl, k);
      if (!k) {
        newKeys[sl.spec.slotProperty] = bound.key;
        report.addedProps.push(sl.spec.slotProperty);
      } else if (bound.rebound) {
        // The headline invariant: the rebuilt slot went back onto the
        // PRESERVED property id, so every instance fill keyed to it survives
        // this amend (probe 2d.3).
        report.preservedSlots = (report.preservedSlots || []).concat([sl.spec.slotProperty]);
      }
      if (sl.spec.slotOptional) {
        let vk = defKey('Show ' + sl.spec.slotProperty);
        // Optional slots default hidden — an empty slot still occupies its box
        // (Toast/ChatMessage live finding). Designers opt in.
        if (!vk) { vk = set.addComponentProperty('Show ' + sl.spec.slotProperty, 'BOOLEAN', false); newKeys['Show ' + sl.spec.slotProperty] = vk; }
        // BOTH references in one write: componentPropertyReferences is
        // replaced wholesale, and dropping slotContentId here would unbind
        // the slot (and strand its content) to gain a visibility toggle.
        sl.slot.componentPropertyReferences = { slotContentId: bound.key, visible: vk };
        sl.slot.visible = false;
      }
    }
    for (const vis of registry.visibles) {
      const k = defKey(vis.prop);
      if (!k) continue;
      vis.node.componentPropertyReferences = { ${hasJointPropertyReferences ? '...vis.node.componentPropertyReferences, ' : ''}visible: k };
      vis.node.visible = vis.default;
    }
${hasFinalTextAppearances ? '    finalTextRegistries.push(registry);\n' : ''}  }

${hasFinalTextAppearances ? '  for(const registry of finalTextRegistries)await replayFinalTextAppearances(registry);\n' : ''}${hasTruncFill ? '  fillTruncatedTexts();\n' : ''}${hasWrapWidth ? '  wrapTexts();\n' : ''}${hasBaselineShift ? '  shiftTextBaselines();\n' : ''}${hasTextBoxSnap ? '  snapTextBoxes();\n' : ''}${hasPaintSnap ? '  snapPaintedSvgs();\n' : ''}${hasTruncLast ? '  truncateLast();\n' : ''}  // Contract default combo must be the FIRST variant (Figma default = first).
  const first = set.children.find((ch) => ch.name === EV[0].name);
  if (first && set.children[0] !== first) set.insertChild(0, first);

  // Grid re-layout with the create path's math.
  const specByName = new Map(EV.map((sv) => [sv.name, sv]));
  const rowsN = Math.max(...EV.map((vv) => vv.row)) + 1;
  const colsN = Math.max(...EV.map((vv) => vv.col)) + 1;
${overhangCells ? `  placeCells(set, specByName, rowsN, colsN, true);
` : `  const colWs = new Array(colsN).fill(0);
  const rowHs = new Array(rowsN).fill(0);
  for (const child of set.children) {
    const sp = specByName.get(child.name);
    if (!sp) continue;
    colWs[sp.col] = Math.max(colWs[sp.col], child.width);
    rowHs[sp.row] = Math.max(rowHs[sp.row], child.height);
  }
  for (const child of set.children) {
    const sp = specByName.get(child.name);
    if (!sp) continue;
    let x = PAD, y = PAD;
    for (let i = 0; i < sp.col; i++) x += ${cell('colWs[i]')} + PAD;
    for (let i = 0; i < sp.row; i++) y += ${cell('rowHs[i]')} + PAD;
    child.x = x; child.y = y;
  }
  // B-3 finding 4: after re-gridding, the SET CONTAINER refits to the
  // children's extent + grid padding (the create path's exact math) —
  // without this, added variants/columns stayed clipped by stale bounds
  // (Banner's Focus column, Button's 220-cell grid, ProgressBar's height).
  // Extra (human-owned) variants may sit beyond the grid; never shrink
  // below their extent.
  {
    let totalW = colWs.reduce((a, b) => a + ${cell('b')}, 0) + PAD * (colsN + 1);
    let totalH = rowHs.reduce((a, b) => a + ${cell('b')}, 0) + PAD * (rowsN + 1);
    for (const child of set.children) {
      totalW = Math.max(totalW, child.x + child.width + PAD);
      totalH = Math.max(totalH, child.y + child.height + PAD);
    }
    set.resizeWithoutConstraints(totalW, totalH);
  }`}
  set.description = C.description;
  if (C.documentationLinks && C.documentationLinks.length > 0) set.documentationLinks = C.documentationLinks;
  set.setSharedPluginData('ds_contracts', 'specHash', hash);
  // PROTOTYPE WIRING — BEFORE the fingerprint stamp, so the v5 reaction facts
  // are part of what gets stamped (a stripped reaction is drift).
  report.wiredReactions = await wireStateReactions(set, new Map(set.children.map((ch) => [ch.name, ch])), C);
  // DRIFT ROUND: the canvas fingerprint — recomputed by Check Drift; a
  // mismatch means the canvas was edited after generation.
  dsStampFingerprints(set);
  // Re-fit (or adopt into) the host section — legacy un-hosted sets gain one.
  const setPage = set.parent && set.parent.type === 'SECTION' ? set.parent.parent : set.parent;
  if (setPage && setPage.type === 'PAGE') ensureHostSection(setPage, set, set.name);
  return report;
}

// #60 fix 3: IN-PLACE AMEND for standalone COMPONENTs (non-set: Badge/Tag
// class) — the same identity-marker update semantics as amendSet: the
// component node (and key) instances bind to is preserved; the interior is
// contract-owned and rebuilt from spec; existing componentProperty IDs
// survive via defKey. Unchanged specs skip on the stored specHash.
async function amendComponent(comp, C) {
  comp.setSharedPluginData('ds_contracts', 'contractId', C.contractId);
  comp.setSharedPluginData('ds_contracts', 'version', C.version || '');
  // A STANDALONE component gets the identity stamps too. amendSet and the
  // create path carried these from the start; this path did not, so Card and
  // Kbd — the two Flowbite stems that are plain COMPONENTs rather than variant
  // sets — re-synced with no semantics and no propNames, and the inverter fell
  // back to guessing their host element and prop names. Same '' -> delete rule
  // as everywhere else. (No backticks in this region: it is inside the emitted
  // runtime's template literal, and one would terminate it.)
  comp.setSharedPluginData('ds_contracts', 'statePreviewAxis',
    C.statePreviewAxis ? JSON.stringify(C.statePreviewAxis) : '');
  comp.setSharedPluginData('ds_contracts', 'semantics',
    C.semantics ? JSON.stringify(C.semantics) : '');
  comp.setSharedPluginData('ds_contracts', 'propNames',
    C.propNames ? JSON.stringify(C.propNames) : '');
  comp.setSharedPluginData('ds_contracts', 'unsetVariantAxes',
    C.unsetVariantAxes ? JSON.stringify(C.unsetVariantAxes) : '');
${hasSelection ? `  comp.setSharedPluginData('ds_contracts', 'selectionApi', C.selectionApi ? JSON.stringify(C.selectionApi) : '');\n` : ''}  comp.setSharedPluginData('ds_contracts', 'codeValueAxes', C.codeValueAxes ? JSON.stringify(C.codeValueAxes) : '');${hasRootSlot ? "\n  comp.setSharedPluginData('ds_contracts', 'rootSlot', C.rootSlot ? JSON.stringify(C.rootSlot) : '');" : ''}
  comp.setSharedPluginData('ds_contracts', 'codeOnlyFacts', codeOnlyFactsStamp(C));
  // FIXED POINT — the host section is adopted and re-fitted BEFORE the
  // specHash early return, exactly like the identity markers above.
  // Without this, a NODE whose content is unchanged keeps whatever coordinate
  // it already carries forever: re-running the sync could never repair a page,
  // only a human dragging things could. The altitude collision was in that
  // state. Placement has to be a FIXED POINT — run the sync twice and get the
  // same page — so the skip path is not allowed to be a dead end for it.
  // The call AFTER the rebuild still exists and is still the one that re-fits
  // the section to the FINAL size; this one only guarantees convergence.
  {
    const hostPageC = comp.parent && comp.parent.type === 'SECTION' ? comp.parent.parent : comp.parent;
    if (hostPageC && hostPageC.type === 'PAGE') ensureHostSection(hostPageC, comp, comp.name);
  }
  const hash = specHash(C);
  if (comp.getSharedPluginData('ds_contracts', 'specHash') === hash) {
    var fpSkipC = comp.getSharedPluginData('ds_contracts', 'canvasFingerprint');
    if (!fpSkipC || fpSkipC.indexOf('${FINGERPRINT_VERSION}') !== 0) {
      dsStampFingerprints(comp);
    }
    return { name: C.setName, contractId: C.contractId, skipped: true, reason: 'unchanged', nodeId: comp.id, key: comp.key };
  }
  const report = { name: C.setName, contractId: C.contractId, amended: true, standalone: true, nodeId: comp.id, key: comp.key, addedProps: [], editedDefaults: [] };
  const defs = comp.componentPropertyDefinitions;
  const newKeys = {};
  const defKey = (name) => newKeys[name] ||
    Object.keys(defs).find((k) => k.replace(/#[0-9]+:[0-9]+(?::[0-9]+)?$/, '') === name) || null;
  for (const w of [
    ...C.boolProps.map((bp) => ({ name: bp.property, type: 'BOOLEAN', def: bp.default })),
    ...(C.textProps || []).map((tp) => ({ name: tp.property, type: 'TEXT', def: tp.default })),
  ]) {
    const k = defKey(w.name);
    if (!k) { newKeys[w.name] = comp.addComponentProperty(w.name, w.type, w.def); report.addedProps.push(w.name); }
    else if (defs[k].type === w.type && defs[k].defaultValue !== w.def) {
      comp.editComponentProperty(k, { defaultValue: w.def });
      report.editedDefaults.push(w.name);
    }
  }
  const v = C.variants[0];
  const registry = { texts: [], slots: [], visibles: [] };
  for (const child of [...comp.children]) child.remove();
  applyFrameSpec(comp, v.spec);${hasSlot ? `
  registry.owner = comp;` : ''}
  const built = [];
  for (const childSpec of v.spec.children || []) {
    const childNode = await buildNode(childSpec, registry${hasCallerSlots ? ', undefined, comp' : ''});
    ${hasCallerSlots ? 'if (childNode.parent !== comp) ' : ''}comp.appendChild(childNode);${hasNativeLine ? '\n    applyNativeLine(comp, childNode, childSpec);' : ''}${overflowPropagateCall(hasAbsolute || hasInsetOverlay, 'childNode', 'comp')}
    built.push([childSpec, childNode]);
    applyOverlay(comp, childNode, childSpec);${absoluteCall(hasAbsolute, 'comp, childNode, childSpec')}
    if (childSpec.pct != null) {
      try { childNode.resize(Math.max(1, Math.round(comp.width * childSpec.pct)), childNode.height); childNode.primaryAxisSizingMode = 'FIXED'; } catch (e) { degrade('FC-RT-METER-RESIZE-REFUSED', childNode, 'the meter fraction could not be applied (resize / FIXED refused); the track is not fixed-width', e); }
    }
    if (
      childSpec.type === 'frame' && (!childSpec.children || childSpec.children.length === 0) &&${opts.nativeSourceOwnedComparison ? '\n      childSpec.nativeContractSample?.instance === undefined &&' : ''}
      !childSpec.fixedHeight && !(childSpec.lits && childSpec.lits.height !== undefined) && !childSpec.shape &&
      !childSpec.overlay && !childSpec.insetOverlay && !childSpec.absolute
    ) {
      // #60 fix 4 (standalone amend path): same empty-child declared default.
      try { childNode.layoutSizingVertical = 'FILL'; } catch (e) { degrade('FC-RT-FILL-SIZING-REFUSED', childNode, 'the empty box could not take the parent height (layoutSizingVertical FILL refused)', e); }
    }
${hasFillH ? `\n    if (childSpec.fillH && 'layoutSizingVertical' in childNode) {\n      try { childNode.layoutSizingVertical = 'FILL'; } catch (e) { degrade('FC-RT-FILL-SIZING-REFUSED', childNode, 'the compiled FILL height was refused (layoutSizingVertical FILL); the child keeps its drawn height', e); }\n    }\n` : ''}    if (childSpec.fillW && !(childSpec.type === 'text' && !childSpec.textTruncation && childSpec.fillText !== true) && 'layoutSizingHorizontal' in childNode) {
      try { childNode.layoutSizingHorizontal = 'FILL'; } catch (e) { degrade('FC-RT-FILL-SIZING-REFUSED', childNode, 'the compiled FILL width was refused (layoutSizingHorizontal FILL); the child keeps its drawn width', e); }
    }${hasRootSlot ? '\n    sizeRootContent(comp, childNode, childSpec);' : ''}${insetOverlayCall(hasInsetOverlay, 'comp, childNode, childSpec')}
  }${gridChildrenCall(hasGrid, 'comp, v.spec, built')}${outOfFlowResizeCall(hasInsetOverlay || hasAbsolute, 'comp, built')}${birthBoxCall(hasChildlessBox, 'comp', 'v.spec')}${hasNativeAspectRatio ? '\n  applyNativeAspectRatio(comp, v.spec);' : ''}${hasCallerSlots && hasRootSlot ? '\n  sizeCallerSlots(comp);' : ''}
  ${hasNestedPropertyControls ? `for (const instance of registry.nestedControls || []) if (nestedCanExpose(instance)) instance.isExposedInstance = true;
  ` : ''}for (const t of registry.texts) {
    let k = defKey(t.prop);
    if (!k) { k = comp.addComponentProperty(t.prop, 'TEXT', t.default); newKeys[t.prop] = k; report.addedProps.push(t.prop); }
    else if (defs[k] && defs[k].defaultValue !== t.default && !report.editedDefaults.includes(t.prop)) {
      comp.editComponentProperty(k, { defaultValue: t.default });
      report.editedDefaults.push(t.prop);
    }
    t.node.componentPropertyReferences = { characters: k };
  }
  for (const sl of registry.slots) {
    let k = defKey(sl.spec.slotProperty);
    if (k && defs[k] && defs[k].type !== 'SLOT') {
      if (defs[k].type !== 'INSTANCE_SWAP') {
        throw new Error(
          'Slot "' + sl.spec.slotProperty + '": the component already carries a ' + defs[k].type +
          ' property with that name — a slot cannot adopt it, and deleting it would strip every instance override bound to it; rename the contract slot (slot.bindings.figma.property) or retire the property in Figma',
        );
      }
      await migrateLegacySlotProperty(comp, k, defs[k], sl.spec.slotProperty, report);
      k = null;
    }
    const bound = bindSlot(comp, sl, k);
    if (!k) {
      newKeys[sl.spec.slotProperty] = bound.key;
      report.addedProps.push(sl.spec.slotProperty);
    } else if (bound.rebound) {
      report.preservedSlots = (report.preservedSlots || []).concat([sl.spec.slotProperty]);
    }
    if (sl.spec.slotOptional) {
      let vk = defKey('Show ' + sl.spec.slotProperty);
      if (!vk) { vk = comp.addComponentProperty('Show ' + sl.spec.slotProperty, 'BOOLEAN', false); newKeys['Show ' + sl.spec.slotProperty] = vk; }
      sl.slot.componentPropertyReferences = { slotContentId: bound.key, visible: vk };
      sl.slot.visible = false;
    }
  }
  for (const vis of registry.visibles) {
    const k = defKey(vis.prop);
    if (!k) continue;
    vis.node.componentPropertyReferences = { ${hasJointPropertyReferences ? '...vis.node.componentPropertyReferences, ' : ''}visible: k };
    vis.node.visible = vis.default;
  }
${hasFinalTextAppearances ? '  await replayFinalTextAppearances(registry);\n' : ''}${hasTruncFill ? '  fillTruncatedTexts();\n' : ''}${hasWrapWidth ? '  wrapTexts();\n' : ''}${hasBaselineShift ? '  shiftTextBaselines();\n' : ''}${hasTextBoxSnap ? '  snapTextBoxes();\n' : ''}${hasPaintSnap ? '  snapPaintedSvgs();\n' : ''}${hasTruncLast ? '  truncateLast();\n' : ''}  comp.description = C.description;
  if (C.documentationLinks && C.documentationLinks.length > 0) comp.documentationLinks = C.documentationLinks;
  comp.setSharedPluginData('ds_contracts', 'specHash', hash);
  dsStampFingerprints(comp);
  // Re-fit (or adopt into) the host section — mirrors amendSet.
  const compPage2 = comp.parent && comp.parent.type === 'SECTION' ? comp.parent.parent : comp.parent;
  if (compPage2 && compPage2.type === 'PAGE') ensureHostSection(compPage2, comp, comp.name);
  return report;
}

${opts.nativeComparisons ? NATIVE_COMPARISONS_RUNTIME : ''}async function syncOne(C) {
  // Semantic marker → stable anchor → unique explicit legacy-generated name.
  // A same-name foreign node has neither marker and is never adopted.
  let existing = ${opts.nativeSource ? 'null' : `resolveComponentIdentity(
    { contractId: C.contractId, anchorKey: C.anchorKey, name: C.setName },
    'Sync target "' + C.setName + '"',
    true,
  )`};
  // CREATE-ONLY APPLY DOOR. Amend-in-place is the product — it is how a
  // designer's file stays in sync without losing node ids or keys — but it
  // means "apply this bundle" on a file that already carries these stems
  // REWRITES them. A first look, a spare file, or any run that must not touch
  // shipped pages needs a door that cannot write over existing work.
  //
  // Set globalThis.DS_CREATE_ONLY = true before running this script and an
  // already-identified set is REFUSED BY NAME instead of amended: nothing is
  // written to it, not even the identity re-stamp below. Fresh stems on the
  // same file still create normally, so a partially-populated file fills in
  // its gaps without disturbing what is already there.
  //
  // This deliberately adds NO second identity scheme: the same
  // resolveComponentIdentity decides what "already exists" means, so the door
  // can never adopt a node the amend path would have refused.
  const DS_CREATE_ONLY =
    typeof globalThis !== 'undefined' && globalThis.DS_CREATE_ONLY === true;
  if (existing && DS_CREATE_ONLY) {
    return {
      name: C.setName,
      contractId: C.contractId,
      skipped: true,
      createOnly: true,
      reason: 'create-only apply: "' + C.setName + '" already exists on this file (' +
        existing.type + ' ' + existing.id + ') — refusing to amend it. Re-run without ' +
        'DS_CREATE_ONLY to sync it in place, or apply to a file that does not carry it.',
      nodeId: existing.id,
      key: existing.key,
    };
  }
${buttonRetirementGuard(datas.some(d => !!d.semantics?.button))}${checkableRetirementGuard()}${nativeButtonRetirementGuard()}${nativeTextInputRetirementGuard()}${nativeDisclosureRetirementGuard()}${opts.propertyAmends ? '  return await amendInstanceProperties(existing,C,INSTANCE_PROPERTY_AMENDS.find(p=>p.before.contractId===C.contractId));\n' : ''}  // Retiring/renaming an internal omission option must not leave its retained
  // history eligible to become a public enum option. Refuse before ANY writes
  // to this target. A new lineage is required; owner history is never deleted.
  if (existing) {
    const previousSelection = existing.getSharedPluginData('ds_contracts', 'selectionApi');
    if (previousSelection && previousSelection !== JSON.stringify(C.selectionApi))
      throw new Error('FIGMA_SELECTION_RETIREMENT_REFUSED: changing or removing retained selection inputs needs a verified migration or fresh lineage');
    const previousRootSlot = existing.getSharedPluginData('ds_contracts', 'rootSlot');
    if (previousRootSlot && previousRootSlot !== JSON.stringify(C.rootSlot))
      throw new Error('FIGMA_ROOT_SLOT_RETIREMENT_REFUSED: changing or removing a native root content mapping needs a verified migration');
    const previousCodeValues = existing.getSharedPluginData('ds_contracts', 'codeValueAxes');
    if (previousCodeValues) {
      let previous;
      try { previous = JSON.parse(previousCodeValues); } catch (_) { throw new Error('FIGMA_CODE_VALUES_RETIREMENT_REFUSED: malformed prior metadata'); }
      const signature = axis => JSON.stringify([axis.property, axis.propName, axis.codeProp,
        axis.values && axis.values.map(v => [v.value, v.code]).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)]);
${datas.some(d => d.codeValueAxes?.version === 2) ? `      if (previous.version === 2) {
        const canonical = value => value && typeof value === 'object'
          ? Array.isArray(value) ? value.map(canonical) : Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])])) : value;
        if (!C.codeValueAxes || C.codeValueAxes.version !== 2 || JSON.stringify(canonical(previous)) !== JSON.stringify(canonical(C.codeValueAxes)))
          throw new Error('FIGMA_STATE_API_RETIREMENT_REFUSED: changing or removing retained state inputs needs a verified migration or fresh lineage');
      }
` : ''}      if (${datas.some(d => d.codeValueAxes?.version === 2) ? '(previous.version !== 1 && previous.version !== 2)' : 'previous.version !== 1'} || !Array.isArray(previous.axes) || !previous.axes.length ||
          new Set(previous.axes.map(a => a && a.property)).size !== previous.axes.length ||
          previous.axes.some(old => !old || !Array.isArray(old.values) || !(C.codeValueAxes && C.codeValueAxes.axes.some(next => signature(next) === signature(old)))))
        throw new Error('FIGMA_CODE_VALUES_RETIREMENT_REFUSED: changing or removing a typed API mapping requires a fresh lineage');
    }
    const previousRaw = existing.getSharedPluginData('ds_contracts', 'unsetVariantAxes');
    if (previousRaw) {
      let previous;
      try { previous = JSON.parse(previousRaw); } catch (_) { previous = null; }
      const nextAxes = C.unsetVariantAxes && C.unsetVariantAxes.axes;
      if (!nextAxes || (previous && Array.isArray(previous.axes) && previous.axes.some(old =>
        !nextAxes.some(next => next.property === old.property && next.unsetValue === old.unsetValue${datas.some(d => d.unsetVariantAxes) ? " && (next.valueType || 'enum') === (old.valueType || 'enum')" : ''})))) {
        throw new Error('FIGMA_UNSET_RETIREMENT_REFUSED: cannot retire an omitted plane in place; retained canvas history would become public API. Use an explicitly new lineage.');
      }
    }
  }
  if (existing && existing.getSharedPluginData('ds_contracts', 'contractId') === '') {
    existing.setSharedPluginData('ds_contracts', 'contractId', C.contractId);
  }
  if (existing && existing.type === 'COMPONENT_SET' && C.isSet) {
    return await amendSet(existing, C);
  }
  // #60 fix 3: standalone COMPONENTs (Badge/Tag class) amend in place too —
  // the "amend supports variant sets in v1" skip forced delete+recreate and
  // re-minted node ids/keys (Phase B-2 named finding 2).
  if (existing && existing.type === 'COMPONENT' && !C.isSet) {
    return await amendComponent(existing, C);
  }
  if (existing) {
    existing.setSharedPluginData('ds_contracts', 'contractId', C.contractId);
    return { name: C.setName, contractId: C.contractId, skipped: true, reason: 'set/standalone shape mismatch (' + existing.type + ' vs isSet=' + C.isSet + ') — a human retires the old node', nodeId: existing.id, key: existing.key };
  }

  // A same-named unmarked set is foreign: leave it alone, disambiguate ours.
  let displayName = C.setName;
  for (const page of figma.root.children) {
    const foreign = page.findOne(
      (n) => (n.type === 'COMPONENT_SET' || n.type === 'COMPONENT') && n.name === C.setName,
    );
    if (foreign) { displayName = C.setName + ' (' + C.contractId + ')'; break; }
  }

  // One page per component (see figma-sync/arrange.js for the file layout).
  ${opts.nativeSource ? 'const compPage = NATIVE_PAGE;' : `let compPage = figma.root.children.find((p) => p.name === displayName);
  if (!compPage) { compPage = figma.createPage(); compPage.name = displayName; }`}

  const EV = withStateAxis(C);
  const built = [];
  for (const v of EV) {
    const registry = { texts: [], slots: [], visibles: [] };
    const comp = await buildNode(v.spec, registry${hasCallerSlots ? ', undefined, compPage' : ''});${hasNestedPropertyControls ? `
    for (const instance of registry.nestedControls || []) if (nestedCanExpose(instance)) instance.isExposedInstance = true;` : ''}
    built.push({ v, comp, registry });
  }

  let target;
  if (C.isSet) {
    // combineAsVariants requires the nodes to already be ON the parent page.
    for (const b of built) compPage.appendChild(b.comp);
    target = figma.combineAsVariants(built.map((b) => b.comp), compPage);
  } else {
    target = built[0].comp;
    compPage.appendChild(target);
  }${opts.nativeSource ? `
  NATIVE_RESULT.target = { id: target.id, type: target.type };
  if (C.isSet) nativeOwn(target);
  NATIVE_RESULT.target.key = target.key;
  target.setExplicitVariableModeForCollection(NATIVE_COLLECTION, NATIVE.identity.modes[0].modeId);` : ''}

  // Component properties are minted on the PROPERTY OWNER — the SET for a
  // variant component, the component itself for a standalone — AFTER
  // combineAsVariants, one key per property name, wired into every variant.
  // (2026-07-21, live-canvas finding, handoff 08#1: the old per-variant
  // pre-combine minting produced id-suffixed keys that real set-instances
  // never surface, so an instance's TEXT property silently failed to apply —
  // repeated Badge instances kept the default "Badge" live. The amend path
  // (amendSet) always minted set-level; the create path now matches it.)
  const keys = {};
  const mintOnce = (name, type, def, opts) => {
    if (!keys[name]) keys[name] = target.addComponentProperty(name, type, def, opts);
    return keys[name];
  };
  for (const bp of C.boolProps) mintOnce(bp.property, 'BOOLEAN', bp.default);
  for (const tp of C.textProps || []) mintOnce(tp.property, 'TEXT', tp.default);
  for (const b of built) {
    for (const t of b.registry.texts) {
      t.node.componentPropertyReferences = { characters: mintOnce(t.prop, 'TEXT', t.default) };
    }
    for (const s of b.registry.slots) {
      // UNIFICATION (probe 2c): each variant's createSlot() minted its OWN
      // property; after combineAsVariants they all sit on the set under the
      // same display name. The first variant's id is canonical — every other
      // slot node rebinds to it and its duplicate is deleted, so the set ends
      // with ONE SLOT property that instance fills can ride across a variant
      // switch.
      const bound = bindSlot(target, s, keys[s.spec.slotProperty] || null);
      keys[s.spec.slotProperty] = bound.key;
      if (s.spec.slotOptional) {
        s.slot.componentPropertyReferences = {
          slotContentId: bound.key,
          visible: mintOnce('Show ' + s.spec.slotProperty, 'BOOLEAN', false),
        };
        s.slot.visible = false;
      }
    }
    for (const vis of b.registry.visibles) {
      const key = keys[vis.prop];
      if (!key) continue;
      vis.node.componentPropertyReferences = { ${hasJointPropertyReferences ? '...vis.node.componentPropertyReferences, ' : ''}visible: key };
      vis.node.visible = vis.default;
    }
  }

${hasFinalTextAppearances ? '  for(const b of built)await replayFinalTextAppearances(b.registry);\n' : ''}${hasTruncFill ? '  fillTruncatedTexts();\n' : ''}${hasWrapWidth ? '  wrapTexts();\n' : ''}${hasBaselineShift ? '  shiftTextBaselines();\n' : ''}${hasTextBoxSnap ? '  snapTextBoxes();\n' : ''}${hasPaintSnap ? '  snapPaintedSvgs();\n' : ''}${hasTruncLast ? '  truncateLast();\n' : ''}  if (C.isSet) {
    // Tight grid: rows = first axis, columns = second; per-track max sizing.
    const specByName = new Map(EV.map((s) => [s.name, s]));
    const rowsN = Math.max(...EV.map((v) => v.row)) + 1;
    const colsN = Math.max(...EV.map((v) => v.col)) + 1;
${overhangCells ? `    placeCells(target, specByName, rowsN, colsN, false);` : `    const colWs = new Array(colsN).fill(0);
    const rowHs = new Array(rowsN).fill(0);
    for (const child of target.children) {
      const spec = specByName.get(child.name);
      if (!spec) continue;
      colWs[spec.col] = Math.max(colWs[spec.col], child.width);
      rowHs[spec.row] = Math.max(rowHs[spec.row], child.height);
    }
    for (const child of target.children) {
      const spec = specByName.get(child.name);
      if (!spec) continue;
      let x = PAD, y = PAD;
      for (let i = 0; i < spec.col; i++) x += ${cell('colWs[i]')} + PAD;
      for (let i = 0; i < spec.row; i++) y += ${cell('rowHs[i]')} + PAD;
      child.x = x;
      child.y = y;
    }
    const totalW = colWs.reduce((a, b) => a + ${cell('b')}, 0) + PAD * (colsN + 1);
    const totalH = rowHs.reduce((a, b) => a + ${cell('b')}, 0) + PAD * (rowsN + 1);
    target.resizeWithoutConstraints(totalW, totalH);`}
  }
  target.name = displayName;
  target.description = C.description;
  if (C.documentationLinks && C.documentationLinks.length > 0) target.documentationLinks = C.documentationLinks;
  target.setSharedPluginData('ds_contracts', 'specHash', specHash(C));
${hasDrawnVariants ? `  target.setSharedPluginData('ds_contracts', 'drawnVariants', C.drawnVariants ? JSON.stringify(C.drawnVariants) : '');\n` : ''}  target.setSharedPluginData('ds_contracts', 'contractId', C.contractId);
  target.setSharedPluginData('ds_contracts', 'version', C.version || '');
  target.setSharedPluginData('ds_contracts', 'statePreviewAxis',
    C.statePreviewAxis ? JSON.stringify(C.statePreviewAxis) : '');
  target.setSharedPluginData('ds_contracts', 'semantics',
    C.semantics ? JSON.stringify(C.semantics) : '');
  target.setSharedPluginData('ds_contracts', 'propNames',
    C.propNames ? JSON.stringify(C.propNames) : '');
  target.setSharedPluginData('ds_contracts', 'unsetVariantAxes',
    C.unsetVariantAxes ? JSON.stringify(C.unsetVariantAxes) : '');
${hasSelection ? `  target.setSharedPluginData('ds_contracts', 'selectionApi', C.selectionApi ? JSON.stringify(C.selectionApi) : '');\n` : ''}  target.setSharedPluginData('ds_contracts', 'codeValueAxes', C.codeValueAxes ? JSON.stringify(C.codeValueAxes) : '');${hasRootSlot ? "\n  target.setSharedPluginData('ds_contracts', 'rootSlot', C.rootSlot ? JSON.stringify(C.rootSlot) : '');" : ''}
  target.setSharedPluginData('ds_contracts', 'codeOnlyFacts', codeOnlyFactsStamp(C));
  // PROTOTYPE WIRING — BEFORE the fingerprint stamp (see amendSet).
  const wiredReactions = await wireStateReactions(target, new Map(built.map((b) => [b.v.name, b.comp])), C);
  dsStampFingerprints(target);
  ${hasPreparedTargetRegistry ? 'if (!NATIVE.recovery) nativePreparedRegister(C, target);\n  ' : ''}${opts.nativeSource ? `NATIVE_RESULT.propertyDefinitions = JSON.parse(JSON.stringify(target.componentPropertyDefinitions));
  NATIVE_RESULT.variants = built.map(b => ({ id: b.comp.id, key: b.comp.key, name: b.v.name }));` : 'ensureHostSection(compPage, target, displayName);'}
${opts.nativeComparisons ? '  await nativeBuildComparisons(target, built);\n' : ''}
  return {
    name: C.setName,
    contractId: C.contractId,
    nodeId: target.id,
    key: target.key,
    variants: C.isSet ? target.children.length : 1,
    properties: Object.keys(target.componentPropertyDefinitions || {}),
    ...(wiredReactions > 0 ? { wiredReactions: wiredReactions } : {}),${opts.nativeGraphVerification ? `
    nativeGraphIdentity: { type: target.type, variants: NATIVE_RESULT.variants, propertyDefinitions: NATIVE_RESULT.propertyDefinitions },` : ''}
  };
}

${opts.nativeContractComparison ? nativeContractComparisonRuntime(!!opts.nativeNestedComparison, !!opts.nativeGridComparison, !!opts.nativeFullWidthComparison, !!opts.nativeSourceOwnedComparison, !!opts.nativeInstanceWidthComparison, !!opts.nativeComparisonRecovery, !!opts.nativeContainerWidthComparison, !!opts.nativeTextTemplateComparison) + '\nreturn await nativeBuildContractComparison();\n' : ''}const results = [];
for (const C of COMPONENTS) {
  // Every per-set result — created, amended, skipped as unchanged, refused
  // by the create-only door — carries the named receipt, so the plugin's run
  // report can list the facts under the set whatever the sync did.
  const degradedFrom = DEGRADATIONS.length;
  results.push(withCodeOnlyFacts(await syncOne(C), C, degradedFrom));
}${opts.nativeSource && (datas.length > 1 || opts.nativeGraphVerification !== undefined) ? `
${opts.nativeGraphVerification ? `NATIVE_RESULT.graphVerification = ${opts.nativeGraphVerification};\n` : ''}NATIVE_RESULT.graphTargets = results.map(result => ({ contractId: result.contractId, id: result.nodeId, key: result.key${opts.nativeGraphVerification ? ', ...result.nativeGraphIdentity' : ''} }));
` : ''}${hasSlot && !opts.nativeSource ? `
// Proposal §6.4 — the dashed "Slot" utility goes LAST, and only once no
// INSTANCE_SWAP slot reference remains anywhere in the file.
const slotUtility = retireSlotUtility();` : ''}
return { createdNodeIds: results.filter((r) => !r.skipped).map((r) => r.nodeId), results${hasAuthoredTextAppearance ? ', authoredFontCalibrations' : ''}${hasSlot && !opts.nativeSource ? `, ...(slotUtility ? { slotUtility: slotUtility } : {})` : ''} };
`;
}

  return {
    buildTokensScript,
    compileComponentData,
    buildComponentScript,
    buildComponentScriptDraftPaintQualification,
    buildBatchScript,
    buildNativeSourceComponentScript,
    compileNativeContractDraft,
    compileNativeContractTemplateGraph,
    buildNativeContractDraftScript,
    compileNativeContractGraphDraft,
    compileNativePreparedLibrary,
    buildNativePreparedLibraryScript,
    /** Internal bound-paint qualification; public acceptance remains fenced. */
    compileNativePreparedLibraryDraftPaintQualification:(parent:Contract,byId:Map<string,Contract>,source:NativePreparedLibrarySource,operationId:string)=>compileNativePreparedLibrary(parent,byId,source,operationId,boundPaintPermit),
    buildNativePreparedLibraryDraftPaintQualification:(parent:Contract,byId:Map<string,Contract>,source:NativePreparedLibrarySource,context:NativeSourceWriteContext)=>buildNativePreparedLibraryScript(parent,byId,source,context,boundPaintPermit),
    buildNativeContractGraphDraftScript,
    buildNativeContractComparisonScript,
    /** One token ref → its resolved literal, or a throw when the ref does not
     *  resolve. Exposed so a SHELL can grade a contract against this engine's
     *  own inventory instead of building a second, drifting resolver. */
    resolveTokenLiteral: resolveLiteral,
    /** The engine's own box-shadow reader, exposed so a source repair reads a
     *  React render exactly as this engine compiled it (§D.177). */
    parseShadowStack,
  };
}

/** The compiled engine type — the CLI shell and the barrel share it. */
export type FigmaEngine = ReturnType<typeof createFigmaEngine>;
