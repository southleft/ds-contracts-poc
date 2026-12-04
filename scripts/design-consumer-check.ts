import {applyCapturedCallerInputs} from './design-consumer-caller.js';
import { CONSUMER_VITE_CONFIG } from './design-consumer-vite-config.js';
import {consumerSlotNames,probeConsumerSlot,visibleSlotCases} from './design-consumer-slots.js';
import {probeConsumerChildren,consumerChildrenProblems} from './design-consumer-children.js';
import {partialSourceTextControlPlan,probeSourceTextControls} from './design-consumer-text-controls.js';
import {domainTransitionGroups} from './design-consumer-domain.js';
/**
 * DESIGN-LED CLEAN CONSUMER CHECK — `npm run design:consumer:check -- …`
 *
 * Proves, for one designer-authored Figma component set that has already been
 * read (REST dump), proposed (contract) and generated (React), that the
 * generated output works as an INSTALLED LIBRARY in a consumer that has no
 * path back to this repository:
 *
 *   1. package  — copy the generated component sources into a temp package,
 *                 transpile TSX → ESM JS with esbuild (no bundling; CSS Modules
 *                 and tokens.css ship as files), emit .d.ts with tsc, write a
 *                 package.json with `exports`, `npm pack` → tarball.
 *   2. consume  — mkdtemp a Vite app whose only dependencies are react,
 *                 react-dom, vite and the tarball (file:). `npm install`,
 *                 `vite build`. Nothing resolves into this repo.
 *   3. mount    — open the built app in Chromium (file://). One cell per Figma
 *                 variant, props derived from the contract's VARIANT mappings.
 *                 A designer's INTERACTION-STATE axis (docs/23 §D.41) is not a
 *                 prop: its values are read by the same closed table the
 *                 proposer projects by (core/interaction-state-axis.ts) and a
 *                 state cell is mounted the way a user reaches that state — a
 *                 real pointer hover, a held mouse button, real keyboard-
 *                 modality focus, or the `disabled` prop — before it is
 *                 screenshotted. Nothing is forced that a user could not do: a
 *                 state that cannot be reached, or that changes nothing the
 *                 contract says it changes, is a NAMED problem.
 *   4. behave   — exercise text and visibility from each original source
 *                 leaf's captured property references; bound leaves respond,
 *                 unbound literals remain unchanged in every original cell;
 *                 switch every
 *                 variant-bearing cell to another variant and assert its
 *                 rendered subtree paint, text or relative geometry changes. A prop the component accepts
 *                 but discards fails here.
 *   5. compare  — fetch Figma's own PNG of each variant node (REST
 *                 /v1/images, read-only) and score it against the consumer's
 *                 screenshot with the repository's existing pixel scorer.
 *                 The 5% antialias-tolerant limit is the existing one; it is
 *                 not tuned here.
 *   6. content  — every TEXT the Figma variant draws must be in the rendered
 *                 text, drawn in its Figma fill color and font family/weight
 *                 (`text-color-mismatch:<case>:"Confirm":figma #ffffff vs
 *                 rendered #172b4d`, `text-font-mismatch:<case>:…`), and every
 *                 icon or vector it draws must have a rendered graphic of about
 *                 its size (scripts/design-consumer-content.ts).
 *                 A miss fails that variant by name (`content-missing:<case>:
 *                 text:"Dialog heading"`, `content-missing:<case>:part:<layers>`)
 *                 at any pixel score: the 5% limit passed a Dialog whose
 *                 heading and close icon were missing (cold-start, 2026-09-28).
 *   7. receipt  — write receipt.json + images into --out. Every problem is
 *                 named; the receipt never reports more than was measured.
 *                 receipt.verdict gives each variant pass / fail / unverified
 *                 with the problems that name it (design-consumer-verdict.ts).
 *
 * Two Figma variants that would mount under the same case key (an axis the
 * contract does not map) are refused by name before anything is mounted.
 *
 * Inputs: --dump <rest-dump.json> --contract <proposed contract> --generated
 * <dir from `ds-contracts generate`> --component <Name> --out <dir>
 * [--token <figma token>] (else FIGMA_TOKEN; without a token the image
 * comparison is recorded as `figma-images-unavailable`, never as a pass).
 * --keep-built-consumer retains the isolated production build in out/review-site
 * for visible browser inspection; it does not change the comparison or score.
 * --fonts <manifest.json> provisions explicitly hashed local font files in the
 * consumer; the receipt retains them. It never changes generated component CSS.
 */
import { packageReactLibrary, PACKAGE_NAME } from './package-react-library.js';
import { MARK_TEXT, consumerFontManifest, loadConsumerFonts, readConsumerFonts, unsuppliedText, watchWebFonts, writeConsumerFonts, type ConsumerFont } from './design-consumer-fonts.js';
import { sourceEquivalentTransitions, sourceEquivalentStateTransitions } from './design-consumer-variants.js';
import { alignRecordedFrames, recordedLayoutSize, enclosingFrame, figmaBoundsInLayoutUnits, figmaFramesFromSnapshots, imageSha256, FIGMA_BOUNDS_UNIT_PX, FIGMA_REST_FULL_BOUNDS, type ConsumerFrame, type FigmaFrame } from './design-consumer-framing-v2.js';
import {captureObservedSubject} from './design-consumer-observed-capture.js';
import {qualifySourceRenderBoundsExport, type SourceRenderRequests} from './design-consumer-render-anchor.js';
import { figmaImagesFromCapture } from './design-consumer-capture.js';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { PNG } from 'pngjs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { alignPair, diffPair, readPng, writeTriptych, type Aligned } from '../extract/figma/visual-parity/img.js';
import pixelmatch from 'pixelmatch';
import { readStateAxes, type InteractionState } from '../core/interaction-state-axis.js';
import { contractDependencyEdges } from './contract-schema.js';
import { caseContent, domContentOf, fetchFigmaContent, type Box, type CaseContent, type DomContent } from './design-consumer-content.js';
import { CONTENT_RULE, TEXT_STYLE_RULE, checkFailureProblem, variantVerdicts } from './design-consumer-verdict.js';
import { fetchFigmaForCheck, retryConsumerRead } from './design-consumer-network.js';
import { retryCapture } from './capture-retry.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** No animation or transition on a measured page: a Figma design is one still frame. Shared with the Storybook reader. */
export const NO_MOTION = '*,*::before,*::after{animation:none!important;transition:none!important}';
export const IMAGE_LIMIT_PERCENT = 5; // the existing antialias-tolerant limit (docs/CURRENT.md)
const SIZE_SLACK_PX = 2; // unchanged size limit; unqualified paint cannot supply size
type SizePair = { consumer: { width: number; height: number }; figma: { width: number; height: number } };
/** Keep the existing painted-size guard for a qualified pixel pair. Refused
 * native origins cannot make independently trimmed paint comparable: check
 * stable source/DOM root dimensions instead, without qualifying that image. */
export function consumerSizeCheck(key: string, pixelQualified: boolean, historical: SizePair,
  source: { consumerBytes: Buffer; figmaBytes: Buffer; consumer: ConsumerFrame | undefined;
    figma: FigmaFrame | undefined; refusal?: string }) {
  const pair = pixelQualified ? historical : recordedLayoutSize(source.consumerBytes,
    source.figmaBytes, source.consumer, source.figma, source.refusal);
  if ('refused' in pair) return { measurement: { status: 'unmeasured' as const,
    reason: pair.refused, limitPx: SIZE_SLACK_PX },
    problems: [`content-size-unmeasured:${key}:${pair.refused}`] };
  const delta = { width: Math.abs(pair.consumer.width - pair.figma.width),
    height: Math.abs(pair.consumer.height - pair.figma.height) };
  const withinLimit = delta.width <= SIZE_SLACK_PX && delta.height <= SIZE_SLACK_PX;
  return { measurement: { status: 'measured' as const,
    basis: pixelQualified ? 'qualified-alpha-content' : 'recorded-layout', ...pair,
    delta, limitPx: SIZE_SLACK_PX, withinLimit },
    problems: withinLimit ? [] : [`content-size-mismatch:${key}:${pair.consumer.width}x${pair.consumer.height} vs ${pair.figma.width}x${pair.figma.height}`] };
}
/** B (reviewer ruling, 2026-11-14). `render-export-origin-unobservable`: Figma's layout export matched its render export
 * exactly at the recorded offset, but the overlap is one flat color, so other whole offsets match too. Every offset at
 * which each painted layout pixel lands inside the render PNG and the whole overlap matches exactly is tried (at most
 * AMBIGUOUS_ORIGIN_LIMIT, and the recorded one must be among them). The pair is measured at the recorded offset only
 * when every origin tried gives the same verdict and the same reason set; the origins tried are recorded. The size
 * check does not depend on the origin (it trims each image on its own), so it is run once, by the caller. */
export const AMBIGUOUS_ORIGIN_LIMIT = 16;
type OriginTried = { x: number; y: number; whiteMismatchPercent: number; blackMismatchPercent: number; reasons: string[] };
export function ambiguousOriginMeasure(nodeId: string, version: string, consumerBytes: Buffer, layoutBytes: Buffer, renderBytes: Buffer,
  consumer: ConsumerFrame | undefined, frame: FigmaFrame): { frame: FigmaFrame; originsTried: OriginTried[] } | { refused: string } {
  const L = PNG.sync.read(layoutBytes), R = PNG.sync.read(renderBytes), recorded = { x: frame.layout.x - frame.render.x, y: frame.layout.y - frame.render.y };
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (let y = 0; y < L.height; y++) for (let x = 0; x < L.width; x++) if (L.data[(y * L.width + x) * 4 + 3]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const xs = R.width - 1 - x1 + x0 + 1, ys = R.height - 1 - y1 + y0 + 1;
  if (x1 < 0 || xs < 1 || ys < 1 || !Number.isInteger(recorded.x) || !Number.isInteger(recorded.y)) return { refused: 'render-export-origin-unobservable' };
  if (xs * ys > AMBIGUOUS_ORIGIN_LIMIT) return { refused: 'render-export-origin-ambiguous-too-many' };
  const overlap = (o: { x: number; y: number }) => { let compared = 0, painted = 0;
    for (let y = 0; y < L.height; y++) for (let x = 0; x < L.width; x++) { const rx = x + o.x, ry = y + o.y; if (rx < 0 || ry < 0 || rx >= R.width || ry >= R.height) continue;
      const a = (y * L.width + x) * 4, b = (ry * R.width + rx) * 4;
      if (L.data[a + 3] !== R.data[b + 3] || (L.data[a + 3] > 0 && [0, 1, 2].some(c => L.data[a + c] !== R.data[b + c]))) return null;
      compared++; if (L.data[a + 3]) painted++; }
    return { compared, painted }; };
  const origins: Array<{ x: number; y: number; compared: number; painted: number }> = [];
  for (let oy = 0 - y0; oy < ys - y0; oy++) for (let ox = 0 - x0; ox < xs - x0; ox++) { const seen = overlap({ x: ox, y: oy }); if (seen) origins.push({ x: ox, y: oy, ...seen }); }
  if (!origins.some(o => o.x === recorded.x && o.y === recorded.y)) return { refused: 'render-export-origin-unobservable' };
  const { refused: _refused, ...base } = frame, tried: OriginTried[] = [];
  const frameAt = (o: typeof origins[number]): FigmaFrame => { const render = { ...frame.render, x: frame.layout.x - o.x, y: frame.layout.y - o.y };
    return { ...base, render, pngSha256: imageSha256(renderBytes), raster: { kind: 'figma-rest-paired-render-v1', scale: 1, proof: { nodeId, version, layout: frame.layout, render,
      layoutInRender: { x: o.x, y: o.y }, layoutSha256: imageSha256(layoutBytes), renderSha256: imageSha256(renderBytes), overlapPixels: o.compared, paintedOverlapPixels: o.painted,
      ambiguousOrigin: { rule: 'same-verdict-at-every-pixel-origin-v1', origins: origins.map(({ x, y }) => ({ x, y })) } } } } as FigmaFrame; };
  for (const o of origins) {
    const w = alignRecordedFrames(consumerBytes, renderBytes, consumer, frameAt(o), 255), b = alignRecordedFrames(consumerBytes, renderBytes, consumer, frameAt(o), 0);
    if ('refused' in w || 'refused' in b) return { refused: 'render-export-origin-ambiguous-unmeasurable' };
    const white = diffPair(w.aligned, []).unmaskedPct, black = diffPair(b.aligned, []).unmaskedPct;
    tried.push({ x: o.x, y: o.y, whiteMismatchPercent: white, blackMismatchPercent: black, reasons: [
      ...(white > IMAGE_LIMIT_PERCENT ? ['layout-image-difference-above-limit'] : []), ...(black > IMAGE_LIMIT_PERCENT ? ['layout-image-difference-on-black-above-limit'] : [])] });
  }
  if (new Set(tried.map(t => t.reasons.join(','))).size !== 1) return { refused: 'render-export-origin-ambiguous-verdict' };
  return { frame: frameAt(origins.find(o => o.x === recorded.x && o.y === recorded.y)!), originsTried: tried };
}
/** D (reviewer ruling, 2026-11-14). Our side draws nothing (no subject paint, and a screenshot of its box is fully
 * transparent) while Figma's export of the variant draws: a measured failure, named. Both sides empty returns null
 * and stays unverified. */
export function consumerDrawsNothing(key: string, figmaPngs: Buffer[]): { problem: string; figmaPaintedPixels: number } | null {
  const painted = Math.max(0, ...figmaPngs.map(bytes => { const p = PNG.sync.read(bytes); let n = 0; for (let i = 3; i < p.data.length; i += 4) if (p.data[i]) n++; return n; }));
  return painted ? { problem: `consumer-draws-nothing:${key}:${painted}`, figmaPaintedPixels: painted } : null;
}
export const transparent = (bytes: Buffer) => { const p = PNG.sync.read(bytes); for (let i = 3; i < p.data.length; i += 4) if (p.data[i]) return false; return true; };
/** THE GLYPH CHECK (content, after the size match). matchParts accepts any graphic of about a part's size: in F→R run 5,
 *  24 variants drew a "+" where Figma draws a chevron and passed under the 5% image limit. Each matched part is compared
 *  with the graphic it matched, each in its own box, in the layout-aligned pair the image score measured, on white and
 *  on black: Figma's part box rounded out to whole pixels, and that box moved by the pair's offset (the matched
 *  graphic's center minus the center of the part's largest box, rounded; the best of the nine moves within one pixel).
 *  Pixels outside the pair's canvas are its background. Shape, not color, is compared: a side's drawn pixels are those
 *  pixelmatch (the image score's threshold 0.1, antialiasing counted) finds different from the most frequent color on
 *  its own box's outer ring, and `differing` counts the pixels drawn on one side only. The part is the wrong glyph
 *  when, on both backgrounds, they reach `share` of the larger side's drawn pixels, and at least `minPixels`. A part box
 *  under one pixel wide or tall (a line) is not compared. */
export const PART_GLYPH_RULE = { name: 'part-glyph-shape-own-box-v1', share: 0.5, minPixels: 8 } as const;
type GlyphSide = { differing: number; drawn: number };
export function partGlyph(white: Aligned, black: Aligned, shift: { x: number; y: number }, part: Box, pair: { box: Box; graphic: Box }):
  { verdict: 'same' | 'wrong-glyph'; offset: { x: number; y: number }; white: GlyphSide; black: GlyphSide } | { verdict: 'unmeasured' } {
  const x0 = Math.floor(part.x + shift.x), y0 = Math.floor(part.y + shift.y), w = Math.ceil(part.x + part.width + shift.x) - x0, h = Math.ceil(part.y + part.height + shift.y) - y0;
  if (!(part.width >= 1 && part.height >= 1)) return { verdict: 'unmeasured' }; // a line: its stroke, not its box, is what it draws
  const t = { x: Math.round(pair.graphic.x + pair.graphic.width / 2 - pair.box.x - pair.box.width / 2), y: Math.round(pair.graphic.y + pair.graphic.height / 2 - pair.box.y - pair.box.height / 2) };
  const drawn = (png: PNG, ax: number, ay: number, bg: number) => { const img = Buffer.alloc(w * h * 4), seen = new Map<number, number>();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const sx = ax + x, sy = ay + y, i = (y * w + x) * 4;
      if (sx >= 0 && sy >= 0 && sx < png.width && sy < png.height) png.data.copy(img, i, (sy * png.width + sx) * 4, (sy * png.width + sx) * 4 + 4); else img.fill(bg, i, i + 3).fill(255, i + 3, i + 4);
      if (!x || !y || x === w - 1 || y === h - 1) seen.set(img.readUInt32BE(i), (seen.get(img.readUInt32BE(i)) ?? 0) + 1); }
    const ring = [...seen].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0], flat = Buffer.alloc(w * h * 4), mask = Buffer.alloc(w * h * 4);
    for (let i = 0; i < w * h; i++) flat.writeUInt32BE(ring, i * 4);
    pixelmatch(img, flat, mask, w, h, { threshold: 0.1, includeAA: true, diffMask: true });
    return Array.from({ length: w * h }, (_, i) => mask[i * 4 + 3] > 0); };
  const figma = [drawn(white.b, x0, y0, 255), drawn(black.b, x0, y0, 0)];
  let best: { sum: number; offset: { x: number; y: number }; white: GlyphSide; black: GlyphSide } | undefined;
  for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) {
    const [onWhite, onBlack] = ([[white, 255], [black, 0]] as const).map(([pair, bg], k) => { const ours = drawn(pair.a, x0 + t.x + dx, y0 + t.y + dy, bg), f = figma[k];
      return { differing: f.filter((v, i) => v !== ours[i]).length, drawn: Math.max(f.filter(Boolean).length, ours.filter(Boolean).length) }; });
    if (!best || onWhite.differing + onBlack.differing < best.sum) best = { sum: onWhite.differing + onBlack.differing, offset: { x: t.x + dx, y: t.y + dy }, white: onWhite, black: onBlack };
  }
  const wrong = [best!.white, best!.black].every(s => s.differing >= Math.max(PART_GLYPH_RULE.minPixels, PART_GLYPH_RULE.share * s.drawn));
  return { verdict: wrong ? 'wrong-glyph' : 'same', offset: best!.offset, white: best!.white, black: best!.black };
}
/** Figma exports node alpha, excluding the editor page. Match that substrate
 *  without changing the component or the page retained for visible review. */
export const NODE_SCREENSHOT_OPTIONS = {
  omitBackground: true,
  style: 'html, body { background: transparent !important; }',
};
/** What an OVER-LIMIT row's second number says. It names, it never excuses: the
 *  verdict stays `withinLimit: false` and the check stays red. `text-only` = with
 *  the render's text boxes painted out on both sides the rest is within the same
 *  limit, so what is wrong is inside the glyph boxes (rasteriser, metrics, or the
 *  text itself). `beyond-text` = something outside the glyphs is wrong too.
 *  `text-covers-canvas` = the mask left nothing to measure; no claim is made. */
export type ResidualClass = 'text-only' | 'beyond-text' | 'text-covers-canvas' | 'no-text';
/** Rewrite the operator's work directory to `.` in a proposer report — WHOLE path
 *  occurrences only: each spelling (the absolute directory, and its relative form,
 *  longest first — the absolute directory is itself a substring of the relative one)
 *  is replaced only where a path STARTS (line start, whitespace, a bracket, a quote,
 *  a list comma or `=`) and only when `/` follows. A bare substring ("out" inside
 *  "layout") is never touched. */
export function rewriteWorkPaths(text: string, absoluteDir: string, relativeDir: string): string {
  const escape = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const spelling of [relativeDir, absoluteDir].filter((x) => x && x !== '.').sort((a, b) => b.length - a.length)) {
    text = text.replace(new RegExp(`(^|[\\s(\\[\`'",=])${escape(spelling)}/`, 'gm'), '$1./');
  }
  return text;
}

export function residualClass(maskedPct: number | null, maskCoveragePct: number): ResidualClass {
  if (maskedPct === null) return 'text-covers-canvas';
  if (!(maskCoveragePct > 0)) return 'no-text';
  return maskedPct <= IMAGE_LIMIT_PERCENT ? 'text-only' : 'beyond-text';
}

type Args = { callerInputs?: import('./design-consumer-caller.js').CapturedCallerInputs; dump: string; contract: string; generated: string; component: string; out: string; token?: string; keepBuiltConsumer?: boolean; fonts?: string;
  /** A plugin capture (<set>.capture.json): its PNGs are the reference images instead of Figma's REST exports. */
  capture?: string;
  /** The just-generated archive. When present, check these bytes without repackaging. */
  package?: { name: string; tarball: string; tarballSha256: string };
  /** the Chromium to launch; playwright-core's own when absent */ chromiumPath?: string;
  /** Paint in the Storybook reader's pinned image (its pinnedBrowser), so both directions render in one
   *  Chromium with one font set (parent session, 2026-11-05). Needs Docker. */ pinned?: boolean };

/** The instant the clean consumer's dependencies resolve as of (npm --before), so one input installs the
 *  same bytes on any day (parent session, 2026-11-05). Frozen with the checker. */
export const CONSUMER_RESOLVED_AS_OF = '2026-11-01T00:00:00.000Z';

declare const __DS_CONTRACTS_REACT_RANGE__: string | undefined;
/** The React range the clean consumer installs: this repository's own React.
 *  A bundled @ds-contracts/cli has no repository to read, so its build bakes
 *  the same range in (packages/cli/build.mjs). */
export function consumerReactRange(): string {
  return typeof __DS_CONTRACTS_REACT_RANGE__ === 'string' ? __DS_CONTRACTS_REACT_RANGE__
    : '^' + JSON.parse(readFileSync(path.join(ROOT, 'node_modules', 'react', 'package.json'), 'utf8')).version;
}
function parseArgs(argv: string[]): Args {
  const read = (flag: string) => { const i = argv.indexOf(flag); return i >= 0 ? argv[i + 1] : undefined; };
  const required = (flag: string) => { const v = read(flag); if (!v) throw new Error(`design:consumer:check — ${flag} is required`); return v; };
  return { dump: required('--dump'), contract: required('--contract'), generated: required('--generated'), component: required('--component'),
    out: required('--out'), keepBuiltConsumer: argv.includes('--keep-built-consumer'), fonts: argv.includes('--fonts') ? required('--fonts') : undefined,
    capture: argv.includes('--capture') ? required('--capture') : undefined, pinned: argv.includes('--pinned'),
    token: read('--token') ?? (process.env.FIGMA_TOKEN || undefined) };
}

const sha256 = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex');
// The consumer builds as a plain production `vite build` whoever calls the check: an inherited NODE_ENV
// (figma:to-react's in-process Vite sets "development") built React's dev JSX, which embeds each run's
// temp path, and NODE_ENV=production would make npm skip vite, a devDependency.
const run = (cmd: string, args: string[], cwd: string) => {
  try { return execFileSync(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', env: { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => k !== 'FIGMA_TOKEN' && k !== 'NODE_ENV')), npm_config_update_notifier: 'false' } }); }
  catch (error: any) { throw new Error(`${path.basename(cmd)} ${args.slice(0, 2).join(' ')} failed: ${String(error.stdout ?? '').trim().split('\n').slice(0, 3).join(' | ')} ${String(error.stderr ?? '').trim().split('\n').slice(0, 3).join(' | ')}`); }
};

/** How a state cell is reached before its screenshot. `none` = the rest state
 *  (and `disabled`, which is a prop, not an interaction). */
export type Interaction = 'none' | Exclude<InteractionState, 'default' | 'disabled'>;
interface Case { key: string; nodeId: string; figmaName: string; props: Record<string, unknown>; mount?: Record<string, unknown>; previewWidth?: number; hasText: boolean; textProp?: string;
  interaction: Interaction; /** the contract state this cell draws, when it draws one */ state?: Exclude<InteractionState, 'default'> }

/** Array props (`arrayOf`) take the design's own repeat sample from the
 * contract anatomy; the consumer supplies no content of its own. */
function arraySamples(contract: any): Record<string, unknown[]> {
  const out: Record<string, unknown[]> = {};
  const walk = (node: any) => {
    if (!node || typeof node !== 'object') return;
    if (node.repeat?.itemsProp && Array.isArray(node.repeat.sample)) out[node.repeat.itemsProp] = node.repeat.sample;
    for (const value of Object.values(node)) if (value && typeof value === 'object') walk(value);
  };
  walk(contract.anatomy);
  return out;
}

/** A VARIANT axis may back a BOOLEAN prop (`rounded=false`). Its mapping keys
 *  are strings; passing "false" to a boolean prop is truthy and mounts the
 *  wrong variant, so the key is typed by the prop it feeds. */
export function variantPropValue(prop: { type?: unknown }, key: string): unknown {
  return prop.type === 'boolean' && (key === 'true' || key === 'false') ? key === 'true' : key;
}
/** A case as the component's own API receives it: contract prop names become
 *  their code props and canonical values their declared code values
 *  (bindings.code.values, e.g. canonical "null" → null). Case keys and the
 *  receipt keep the canonical spelling. */
/** Whether a combination of variant props has a row in every presence table the contract's anatomy carries, compared
 *  as the generated component compares it (an omitted prop at its declared default, each value as a string, or null). */
export function withinPresenceTables(contract: { props: any[]; anatomy?: unknown }, props: Record<string, unknown>): boolean {
  const tables: Array<{ props: string[]; rows: Array<{ values: Array<string | null> }> }> = [];
  const walk = (node: unknown) => { if (!node || typeof node !== 'object') return; const t = (node as any).presenceByCombination; if (t) tables.push(t); for (const v of Object.values(node)) walk(v); };
  walk(contract.anatomy);
  const valueOf = (name: string) => { const v = props[name] !== undefined ? props[name] : contract.props.find(p => p.name === name)?.default; return v == null ? null : String(v); };
  return tables.every(t => { const values = t.props.map(valueOf); return t.rows.some(r => r.values.every((v, i) => v === values[i])); });
}
export function mountProps(contract: { props: any[] }, props: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(props)) {
    const code = contract.props.find(p => p.name === name)?.bindings?.code;
    const values = code?.values as Record<string, unknown> | undefined;
    out[code?.prop ?? name] = values && typeof value === 'string' && Object.hasOwn(values, value) ? values[value] : value;
  }
  return out;
}
const variantValues = (prop: any): unknown[] =>
  prop.type === 'boolean' ? Object.keys(prop.bindings?.figma?.values ?? {}).map(key => variantPropValue(prop, key)) : prop.type?.enum ?? [];

/** The dump set this run mounts: the key or set name `--component` names, else
 *  the set whose `nodeId` is the contract's own Figma anchor — so a set whose
 *  name has a space (`Checkbox Group` → generated `CheckboxGroup`) needs no
 *  alias key, and a closure dump holding several sets is never guessed from.
 *  When the contract carries an anchor node id and the set found by key or
 *  name has a DIFFERENT node id, it refuses by name (review M2: a closure dump
 *  holds `Checkbox` beside `Checkbox Group`, and `--component Checkbox` with
 *  the group's contract must not mount the child's variants). */
export function findDumpSet(dump: any, contract: any, component: string): any {
  const isSet = (v: any) => v && typeof v === 'object' && Array.isArray(v.variants);
  const anchors = contract?.bindings?.figma?.anchors;
  const anchor = anchors?.nodeId;
  const file = dump?._provenance?.fileKey;
  if (typeof file === 'string' && file && typeof anchors?.fileKey === 'string' && anchors.fileKey && file !== anchors.fileKey)
    throw new Error(`design:consumer:check — dump-set-file-mismatch:${component}: the dump and contract identify different Figma files`);
  const sets = [...new Set(Object.values(dump).filter(isSet))] as any[];
  const anchored = typeof anchor === 'string' ? sets.filter(v => v.nodeId === anchor) : [];
  if (anchored.length > 1)
    throw new Error(`design:consumer:check — dump-set-anchor-ambiguous:${anchor}`);
  const named = sets.filter(v => v === dump[component] || v.setName === component);
  if (named.length > 1)
    throw new Error(`design:consumer:check — dump-set-name-ambiguous:${component}`);
  const byName = named[0];
  if (byName) {
    if (typeof anchor === 'string' && byName.nodeId !== anchor) {
      throw new Error(`design:consumer:check — dump-set-anchor-mismatch:${component}: the dump set "${byName.setName ?? component}" is node ${byName.nodeId} but the contract is anchored to ${anchor}; refusing to mount one set's variants against another's contract`);
    }
    return byName;
  }
  return anchored[0];
}

/** Every contract id the mounted contract depends on, transitively through
 *  the contracts beside it, by the generator's own edges
 *  (`contractDependencyEdges`: component refs, slot `accepts`, slot
 *  `defaultContent`), with the generated folder each resolves to (`null` = no
 *  contract in the folder claims the id). */
export function contractGraph(root: any, siblings: any[]): Array<{ id: string; name: string | null; stub: boolean }> {
  const byId = new Map(siblings.filter(c => typeof c?.id === 'string').map(c => [c.id, c]));
  const refs = (c: any): string[] => { try { return contractDependencyEdges(c).map(e => e.id); } catch { return []; } };
  const seen = new Map<string, { id: string; name: string | null; stub: boolean }>();
  const queue = refs(root);
  while (queue.length) {
    const id = queue.shift()!;
    if (seen.has(id) || id === root?.id) continue;
    const c = byId.get(id);
    seen.set(id, { id, name: typeof c?.name === 'string' ? c.name : null, stub: c?.__stub === true });
    if (c) queue.push(...refs(c));
  }
  return [...seen.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** Interactive content nested inside interactive content (HTML's content
 *  model forbids it: a <button> inside a <button> is invalid, and the inner
 *  control is a spurious tab stop / swallowed click). Runs in the page; one
 *  entry per cell and parent>child pair. Review H1 (docs/23 §D.43): the real
 *  Tab Panel rendered as a <button> around Button's <button>. */
/** HTML's rule: an `a` or `button` (and a widget role that stands in for one)
 *  may contain no interactive content and no element with a `tabindex`. A
 *  `label` around its own control, `details`/`summary` are NOT flagged. */
export const INTERACTIVE_OUTER = 'a[href], button, [role="button"], [role="link"], [role="tab"], [role="menuitem"], [role="checkbox"], [role="switch"], [role="radio"]';
export const INTERACTIVE_INNER = 'a[href], button, input:not([type="hidden"]), select, textarea, iframe, embed, [tabindex], [role="button"], [role="link"], [role="tab"], [role="menuitem"], [role="checkbox"], [role="switch"], [role="radio"], [contenteditable=""], [contenteditable="true"]';
export const nestedInteractiveScript = `(() => {
  const OUTER = ${JSON.stringify(INTERACTIVE_OUTER)}, INNER = ${JSON.stringify(INTERACTIVE_INNER)};
  const spell = (el) => el.tagName.toLowerCase() + (el.getAttribute('role') ? '[role=' + el.getAttribute('role') + ']' : '');
  const out = [];
  for (const cell of document.querySelectorAll('[data-cell]')) {
    const pairs = new Set();
    for (const el of cell.querySelectorAll(INNER)) {
      const outer = el.parentElement && el.parentElement.closest(OUTER);
      if (outer && cell.contains(outer)) pairs.add(spell(outer) + '>' + spell(el));
    }
    for (const p of [...pairs].sort()) out.push(cell.getAttribute('data-cell') + ':' + p);
  }
  return out;
})()`;

export function deriveCases(dump: any, contract: any, component: string): Case[] {
  unmapped.clear();
  const set = findDumpSet(dump, contract, component);
  if (!set || !Array.isArray(set.variants)) throw new Error(`design:consumer:check — dump has no component set "${component}" (by key, set name or the contract's anchor node id)`);
  const variantProps = (contract.props as any[]).filter(p => p.bindings?.figma?.kind === 'VARIANT');
  const textProp = (contract.props as any[]).find(p => p.bindings?.figma?.kind === 'TEXT' && p.type === 'text');
  const samples = arraySamples(contract);
  // Required text defaults are authored design-time samples, not runtime fallbacks.
  const requiredText = Object.fromEntries((contract.props as any[])
    .filter(p => p.required === true && p.type === 'text' && p.bindings?.figma?.kind === 'TEXT' && typeof p.default === 'string')
    .map(p => [p.name, p.default]));
  const baselineSamples = { ...samples, ...requiredText };
  // The set's variant axes the contract does NOT bind as VARIANT props, read
  // by the proposer's own closed table: at most one may be the interaction-
  // state axis (two refuse there, and are unmapped here).
  const segmentsOf = (name: unknown) => String(name).split(',').map((s: string) => s.trim()).flatMap((segment: string) => { const eq = segment.indexOf('='); return eq <= 0 ? [] : [[segment.slice(0, eq), segment.slice(eq + 1)] as const]; });
  const unbound = new Map<string, string[]>();
  for (const variant of set.variants) for (const [property, value] of segmentsOf(variant.name)) {
    if (variantProps.some(p => p.bindings.figma.property === property)) continue;
    const values = unbound.get(property) ?? []; if (!values.includes(value)) values.push(value); unbound.set(property, values);
  }
  const reading = readStateAxes([...unbound].map(([property, values]) => ({ property, values })));
  const stateAxis = reading.kind === 'projected' ? reading.projection : null;
  const disabledProp = (contract.props as any[]).find(p => p.name === 'disabled' && p.type === 'boolean');
  const cases: Case[] = set.variants.map((variant: any) => {
    const props: Record<string, unknown> = { ...baselineSamples };
    let interaction: Interaction = 'none', state: Case['state'];
    for (const [property, value] of segmentsOf(variant.name)) {
      const prop = variantProps.find(p => p.bindings.figma.property === property);
      if (!prop && stateAxis?.property === property) {
        const projected = stateAxis.values.find(v => v.value === value)!.state;
        if (projected === 'default') continue;
        state = projected;
        if (projected === 'disabled') { if (disabledProp) props[disabledProp.name] = true; else unmapped.add(`${property}=${value} (state axis: the contract has no \`disabled\` boolean)`); }
        else interaction = projected;
        continue;
      }
      if (!prop) { unmapped.add(`${property} (no VARIANT prop${reading.kind === 'refused' ? `; ${reading.reason}` : ''})`); continue; }
      // An explicitly declared omission plane mounts without the prop. The
      // canvas label is not a public enum value or an implicit boolean false.
      if (prop.bindings.figma.unsetValue === value) continue;
      const entry = Object.entries(prop.bindings.figma.values ?? {}).find(([, figmaValue]) => figmaValue === value);
      if (entry) props[prop.name] = variantPropValue(prop, entry[0]); else unmapped.add(`${property}=${value}`);
    }
    const key = [...Object.entries(props).filter(([k]) => !(k in baselineSamples)).map(([k, v]) => `${k}-${v}`), ...(interaction === 'none' ? [] : [`state-${interaction}`])].join('_') || 'default';
    return { key, nodeId: variant.nodeId ?? '', figmaName: variant.name, props, hasText: !!textProp, textProp: textProp?.name, interaction, ...(state ? { state } : {}),
      ...(typeof variant.bbox?.width === 'number' && variant.bbox.width > 0 ? { previewWidth: variant.bbox.width } : {}) };
  });
  return cases;
}

/** Cases that would mount under the same key: two Figma variants the contract
 *  cannot tell apart (an axis it does not map). A cell cannot be attributed to
 *  either variant, so the check refuses by name before mounting anything (the
 *  cold-start test met this as a Playwright strict-mode crash). */
export function duplicateCaseKeys(cases: ReadonlyArray<{ key: string; figmaName: string }>): Array<{ key: string; figmaNames: string[] }> {
  const byKey = new Map<string, string[]>();
  for (const c of cases) byKey.set(c.key, [...(byKey.get(c.key) ?? []), c.figmaName]);
  return [...byKey].filter(([, names]) => names.length > 1).map(([key, figmaNames]) => ({ key, figmaNames }));
}
// ---------------------------------------------------------------------------
// INTERACTION STATES (docs/23 §D.41) — reached the way a user reaches them.
// ---------------------------------------------------------------------------
/** What a cell PAINTS, as one string: taken at rest and again in the state, so
 *  a state the contract declares but the generated CSS never reaches is caught
 *  by name, not by pixels. Every channel a state plane may carry rides it —
 *  all four borders, the radii, text decoration, transform, weight, filter and
 *  the box itself (review, PR 131 M4: the first cut read one border and no
 *  decoration, so an underline-on-hover link read `state-inert`).
 *  Serialized as text: tsx would otherwise inject its __name helper into the page. */
export const paintOf = new Function('el', `
  const K = ['backgroundColor', 'backgroundImage', 'color', 'opacity', 'boxShadow', 'filter', 'transform', 'visibility', 'cursor',
    'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
    'borderTopStyle', 'borderRightStyle', 'borderBottomStyle', 'borderLeftStyle',
    'borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius',
    'outlineStyle', 'outlineWidth', 'outlineColor', 'outlineOffset', 'textDecorationLine', 'textDecorationColor', 'textDecorationStyle',
    'fontFamily', 'fontSize', 'lineHeight', 'fontWeight', 'fontStyle', 'letterSpacing', 'fill', 'stroke', 'strokeWidth', 'maskImage', 'maskSize', 'maskPosition', 'maskRepeat', 'clipPath'];
  return [el, ...el.querySelectorAll('*')].map(n => { const s = getComputedStyle(n), r = n.getBoundingClientRect(); const pseudos=['::before','::after'].map(p=>{const ps=getComputedStyle(n,p);if(ps.content==='none'||ps.content==='normal'||ps.display==='none')return null;return [p,ps.content,...K.map(k=>ps[k]),...['display','position','top','right','bottom','left','width','height','marginTop','marginRight','marginBottom','marginLeft','paddingTop','paddingRight','paddingBottom','paddingLeft','zIndex','mixBlendMode','backgroundSize','backgroundPosition','backgroundRepeat'].map(k=>ps[k])];}); return K.map(k => s[k]).join('|') + '|' + Math.round(r.width * 100) / 100 + 'x' + Math.round(r.height * 100) / 100 + '|' + JSON.stringify(pseudos); }).join('/');
`) as (el: Element) => string;
/** Observe actual variant effects across the rendered subtree. Class names
 * alone prove nothing; relative positions catch a rearrangement whose root
 * dimensions stay fixed. Text also matters when glyph advances are equal. */
export const variantPaintOf = new Function('el', `
  const paint = ${paintOf.toString()};
  const root = el.getBoundingClientRect();
  const boxes = [el, ...el.querySelectorAll('*')].map(node => {
    const r = node.getBoundingClientRect();
    return [node.tagName, r.x - root.x, r.y - root.y, r.width, r.height];
  });
  return JSON.stringify([paint(el), el.innerText ?? el.textContent, boxes]);
`) as (el: Element) => string;
/** SVG geometry can change visible pixels without changing CSS, text or boxes.
 * Observe decoded pixels, not path attributes (hidden/covered paths prove nothing).
 * Callers serialize captures because locator screenshots scroll the shared page. */
export async function observeVariantPaint(cell: import('playwright-core').Locator): Promise<string> {
  const fingerprint = await cell.evaluate(variantPaintOf);
  const hasSvg = await cell.evaluate(el => el.matches('svg') || !!el.querySelector('svg'));
  const box = hasSvg ? await cell.boundingBox() : null;
  let pixels: string | null = null;
  if (box && box.width > 0 && box.height > 0) {
    const png = PNG.sync.read(await retryCapture(() => cell.screenshot({ animations: 'disabled', caret: 'hide', scale: 'css' })));
    pixels = `${png.width}x${png.height}:${sha256(png.data)}`;
  }
  return JSON.stringify([fingerprint, pixels]);
}
export async function observeVariantCells(page: import('playwright-core').Page, keys: string[]): Promise<Record<string, string>> {
  const observations: Record<string, string> = {};
  // A cell that renders no element is observed as such at once: a locator would wait its whole timeout for one.
  for (const key of keys) { const cell = page.locator(`[data-cell="${key}"] > *`).first();
    observations[key] = await cell.count() ? await observeVariantPaint(cell) : 'no-element'; }
  return observations;
}
/** Keyboard-modality focus on the component's own focus target: the root when
 *  it is focusable, else its first focusable descendant. Returns whether
 *  :focus-visible really matches — nothing is forced. */
const focusVisibly = new Function('el', `
  const root = el.firstElementChild; if (!root) return false;
  const focusable = n => n.tabIndex >= 0 && !n.disabled;
  const target = focusable(root) ? root : [...root.querySelectorAll('*')].find(focusable);
  if (!target) return false;
  target.focus();
  return target.matches(':focus-visible');
`) as (el: Element) => boolean;
/** Whether the cell's root REALLY matches the pseudo-class the pointer was
 *  meant to produce. A box is not reach: a root under an overlay, or with
 *  pointer-events:none, has a box and never matches :hover — that is
 *  `state-unreachable`, not `state-inert` (review, PR 131 M4). */
const matchesPseudo = new Function('el', 'pseudo', `const root = el.firstElementChild; return !!root && root.matches(pseudo);`) as (el: Element, pseudo: string) => boolean;
export const REACHED_BY = { hover: 'pointer hover', active: 'pointer down', 'focus-visible': 'keyboard-modality focus', none: 'nothing' } as const;
type PageLike = import('playwright-core').Page; type LocatorLike = import('playwright-core').Locator;

/** Put ONE cell into its state. `cell` is the `[data-cell]` wrapper; its first
 *  element child is the component root. Returns the rest-state paint (read
 *  before anything moved) and whether the state was really reached. */
export async function enterState(page: PageLike, cell: LocatorLike, interaction: Interaction): Promise<{ restPaint: string | null; reached: boolean }> {
  if (interaction === 'none') return { restPaint: null, reached: true };
  const restPaint = await cell.evaluate(paintOf);
  const root = cell.locator(':scope > *').first();
  if (interaction === 'focus-visible') { await page.keyboard.press('Tab'); return { restPaint, reached: await cell.evaluate(focusVisibly) }; }
  // A real pointer, as extract/figma/visual-parity/render.ts does it.
  await root.evaluate(el => el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }));
  await root.scrollIntoViewIfNeeded();
  const box = await root.boundingBox();
  if (!box) return { restPaint, reached: false };
  await page.mouse.move(box.x + (box.width > 0 ? box.width / 2 : 2), box.y + (box.height > 0 ? box.height / 2 : 2));
  if (interaction === 'active') await page.mouse.down();
  return { restPaint, reached: await cell.evaluate(matchesPseudo, interaction === 'hover' ? ':hover' : ':active') };
}

/** Leave no residue for the next cell — and synthesise NO CLICK: the pointer is
 *  parked off every component BEFORE the button is released, so mouseup lands
 *  on the page, never on the component (the first cut released over the root:
 *  a real click on every pressed cell, a navigation on an \`a[href]\`). */
export async function leaveState(page: PageLike, interaction: Interaction): Promise<void> {
  if (interaction === 'none') return;
  await page.mouse.move(0, 0);
  if (interaction === 'active') await page.mouse.up();
  await page.evaluate('document.activeElement && document.activeElement.blur && document.activeElement.blur()');
}

/** The three NAMED state problems for one exercised cell (the pixels judge the rest). */
export function stateProblems(c: { key: string; interaction: Interaction; state?: string }, declaredStates: readonly string[], reached: boolean, paintChanged: boolean): string[] {
  const out: string[] = [];
  if (c.state && !declaredStates.includes(c.state)) out.push(`state-not-carried:${c.state}`);
  if (c.interaction !== 'none' && !reached) out.push(`state-unreachable:${c.interaction}:${c.key}`);
  if (c.interaction !== 'none' && reached && !paintChanged && declaredStates.includes(c.interaction)) out.push(`state-inert:${c.interaction}:${c.key}`);
  return out;
}

/** Figma axes or values the contract does not map; reported, never skipped. */
const unmapped = new Set<string>();


function writeConsumer(work: string, lib: { name: string; tarball: string }, component: string, cases: Case[], reactVersion: string, fonts: readonly ConsumerFont[] = []) {
  const consumer = path.join(work, 'consumer'); mkdirSync(consumer, { recursive: true });
  writeFileSync(path.join(consumer, 'package.json'), JSON.stringify({ name: 'clean-consumer', private: true, type: 'module', version: '0.0.0',
    // Relative, so the lockfile never names this run's temp folder.
    dependencies: { react: reactVersion, 'react-dom': reactVersion, [lib.name]: `file:${path.relative(consumer, lib.tarball)}` }, devDependencies: { vite: '^7' } }, null, 2));
  writeFileSync(path.join(consumer, 'vite.config.js'), CONSUMER_VITE_CONFIG);
  writeFileSync(path.join(consumer, 'index.html'), '<!doctype html><html><head><meta charset="utf-8"><link rel="icon" href="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2216%22%20height%3D%2216%22%2F%3E"><style>html{color-scheme:light}body{margin:0;background:transparent}' + NO_MOTION + '</style></head><body><div id="root"></div><script type="module" src="./main.jsx"></script></body></html>\n');
  writeFileSync(path.join(consumer, 'cases.json'), JSON.stringify(cases.map(c => ({ key: c.key, props: c.props, mount: c.mount ?? c.props, textProp: c.textProp ?? null }))));
  if (fonts.length) writeConsumerFonts(path.join(consumer, 'fonts'), fonts);
  // One cell's throw stays in its cell (2026-11-18): the variant probe sets an axis value on every cell, a combination a
  // presence table has no row for throws, and with no boundary React unmounted every cell, so each later read waited
  // 30 s for an element that never came back. The boundary adds no DOM; the error is still reported, by cell, through
  // the console (consumer-runtime-error), and the cell renders again once its props change.
  writeFileSync(path.join(consumer, 'main.jsx'), `import { Component, useState } from 'react';
class CellBoundary extends Component {
  constructor(props) { super(props); this.state = { error: null, reset: props.reset }; }
  static getDerivedStateFromError(error) { return { error }; }
  static getDerivedStateFromProps(props, state) { return props.reset === state.reset ? null : { error: null, reset: props.reset }; }
  componentDidCatch(error) { console.error('consumer-cell-error ' + this.props.cell + ': ' + (error && error.message)); }
  render() { return this.state.error ? <span data-consumer-cell-error="" /> : this.props.children; }
}
import { createRoot } from 'react-dom/client';
import { ${component} } from ${JSON.stringify(lib.name)};
${fonts.length ? "import './fonts/fonts.css';" : ''}
import CASES from './cases.json';
function App() {
  const [text, setText] = useState(null);
  const [variantOverride, setVariantOverride] = useState(null);
  const [scopedVariantOverride, setScopedVariantOverride] = useState(null);
  const [probeEpoch, setProbeEpoch] = useState(0);
  window.__consumer = { setText, setVariantOverride, setScopedVariantOverride, remount: () => setProbeEpoch(n => n + 1) };
  return <div>
    {CASES.map(cell => {
      const props = { ...cell.mount };
      if (text !== null && cell.textProp) props[cell.textProp] = text;
      if (variantOverride) Object.assign(props, variantOverride);
      if (scopedVariantOverride?.keys.includes(cell.key)) Object.assign(props, scopedVariantOverride.props);
      return <div data-cell={cell.key} key={cell.key + ':' + probeEpoch} style={{ display: 'block', width: 'fit-content', margin: 8, padding: 4, minWidth: 1, minHeight: 1 }}><CellBoundary cell={cell.key} reset={JSON.stringify(props)}><${component} {...props} /></CellBoundary></div>;
    })}
  </div>;
}
createRoot(document.getElementById('root')).render(<App />);
`);
  return consumer;
}

/** Dump v1 variants carry no node IDs; resolve them by variant name from the
 * set's children (read-only nodes endpoint). Names are the only join key
 * Figma offers here, so a duplicate name refuses instead of guessing. */
/** Pinned Figma reads (reviewer, 2026-11-10): with the file version the dump records, every node and image read asks
 *  for that version, and a response at another version refuses the cell by name; with none, reads are unchanged. */
export const pinnedFigmaUrl = (url: string, version: string | undefined) => (version ? `${url}&version=${encodeURIComponent(version)}` : url);
export function pinnedVersionHeld(got: string | undefined, pinned: string | undefined): void {
  if (pinned && got !== pinned) throw new Error(`design:consumer:check — figma-version-mismatch: asked ${pinned}, Figma answered ${got ?? 'no version'}`);
}

async function resolveVariantNodeIds(fileKey: string, setNodeId: string, token: string, cases: Case[], version?: string) {
  const response = await fetchFigmaForCheck(pinnedFigmaUrl(`https://api.figma.com/v1/files/${encodeURIComponent(fileKey)}/nodes?ids=${setNodeId}&depth=1`, version), token);
  if (!response.ok) return `HTTP ${response.status}`;
  const body = await response.json() as any;
  pinnedVersionHeld(body.version, version);
  const children: Array<{ id: string; name: string; type: string }> = body.nodes?.[setNodeId]?.document?.children ?? [];
  const byName = new Map<string, string[]>();
  for (const child of children) byName.set(child.name, [...(byName.get(child.name) ?? []), child.id]);
  for (const c of cases) {
    const ids = byName.get(c.figmaName) ?? [];
    if (ids.length !== 1) return `variant "${c.figmaName}" resolves to ${ids.length} nodes`;
    c.nodeId = ids[0];
  }
  return null;
}

/** Bound independent CDN downloads; REST API requests remain serialized.
 * Results retain input order, and a failed worker stops new work before the
 * whole queue rejects. Await every active worker so none outlives the caller. */
export async function mapExportDownloads<T, R>(items: readonly T[], download: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0, failed = false, failure: unknown;
  await Promise.all(Array.from({ length: Math.min(4, items.length) }, async () => {
    while (!failed && next < items.length) {
      const index = next++;
      try { results[index] = await download(items[index]); }
      catch (error) { if (!failed) { failed = true; failure = error; } }
    }
  }));
  if (failed) throw failure;
  return results;
}

async function fetchFigmaImages(fileKey: string, ids: string[], token: string | undefined, out: string, version?: string) {
  const frames: Record<string,FigmaFrame> = {};
  if (!token) return { status: 'figma-images-unavailable' as const, reason: 'no token', files: {} as Record<string, string>, frames, framingRefusal: 'no token' };
  // Figma recomputes render bounds from the returned subtree. A depth limit
  // can omit overflowing descendants and falsely report only layout bounds.
  const boundsUrl = pinnedFigmaUrl(`https://api.figma.com/v1/files/${encodeURIComponent(fileKey)}/nodes?ids=${ids.join(',')}`, version);
  const readBounds = async (phase: string) => {
    const response = await retryConsumerRead(`figma-bounds:${phase}`,()=>fetchFigmaForCheck(boundsUrl, token));
    if (!response.ok) throw new Error(`figma-bounds-unavailable:${phase}:HTTP ${response.status}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    writeFileSync(path.join(out, `figma-bounds-${phase}.json`), bytes, {flag:'wx'});
    return JSON.parse(bytes.toString('utf8'));
  };
  const before = await readBounds('before');
  pinnedVersionHeld(before.version, version);
  const exportRequests:SourceRenderRequests={
    layout:{fileKey,version:before.version,nodeIds:[...ids],format:'png',scale:1,contentsOnly:true,useAbsoluteBounds:true},
    render:{fileKey,version:before.version,nodeIds:[],format:'png',scale:1,contentsOnly:true,useAbsoluteBounds:false},
  };
  const url = `https://api.figma.com/v1/images/${encodeURIComponent(fileKey)}?ids=${ids.join(',')}&format=png&scale=1&contents_only=true&use_absolute_bounds=true&version=${encodeURIComponent(before.version)}`;
  const response = await retryConsumerRead('figma-layout-export',()=>fetchFigmaForCheck(url, token));
  if (!response.ok) return { status: 'figma-images-unavailable' as const, reason: `HTTP ${response.status}`, files: {} as Record<string, string>, frames, framingRefusal: 'figma-export-unavailable' };
  const body = await response.json() as { images: Record<string, string | null> };
  const files: Record<string, string> = {}, images: Record<string,Buffer> = {};
  const downloadedImages = await mapExportDownloads(ids, async id => {
    const imageUrl = body.images?.[id];
    if (!imageUrl) return null;
    return retryConsumerRead(`figma-image-download:${id}`,async()=>{
      const imageResponse = await fetch(imageUrl);
      if (!imageResponse.ok) throw new Error(`HTTP ${imageResponse.status}`);
      return Buffer.from(await imageResponse.arrayBuffer());
    });
  });
  for (const [index, id] of ids.entries()) {
    const png = downloadedImages[index];
    if (!png) continue;
    const file = path.join(out, `figma-${id.replace(/[^a-z0-9]/gi, '_')}.png`); writeFileSync(file, png); files[id] = file; images[id] = png;
  }
  const overflow=ids.filter(id=>{const n=before.nodes?.[id]?.document;if(!n?.absoluteBoundingBox||!n?.absoluteRenderBounds)return false;
    const l=figmaBoundsInLayoutUnits(n.absoluteBoundingBox),r=figmaBoundsInLayoutUnits(n.absoluteRenderBounds);
    return r.x<l.x||r.y<l.y||r.x+r.width>l.x+l.width||r.y+r.height>l.y+l.height;});
  const renderImages:Record<string,Buffer>={}, renderErrors:Record<string,string>={};
  if(overflow.length){
    exportRequests.render.nodeIds=[...overflow];
    await new Promise(resolve=>setTimeout(resolve,15000));
    const renderResponse=await retryConsumerRead('figma-render-export',()=>fetchFigmaForCheck(`https://api.figma.com/v1/images/${encodeURIComponent(fileKey)}?ids=${overflow.join(',')}&format=png&scale=1&contents_only=true&use_absolute_bounds=false&version=${encodeURIComponent(before.version)}`,token));
    if(!renderResponse.ok)for(const id of overflow)renderErrors[id]=`figma-render-export-unavailable:HTTP ${renderResponse.status}`;
    else {const renderBody=await renderResponse.json() as {images:Record<string,string|null>};
      const downloads=await mapExportDownloads(overflow,async id=>{const location=renderBody.images?.[id];if(!location)return {error:'figma-render-export-missing'};
        return retryConsumerRead(`figma-render-download:${id}`,async()=>{
          const downloaded=await fetch(location);if(!downloaded.ok)return {error:`figma-render-download-failed:HTTP ${downloaded.status}`};
          return {png:Buffer.from(await downloaded.arrayBuffer())};
        });
      });
      for(const [index,id] of overflow.entries()){const result=downloads[index];if(result.png)renderImages[id]=result.png;else renderErrors[id]=result.error!;}
    }
  }
  const after = await readBounds('after');
  pinnedVersionHeld(after.version, version);
  const verified = figmaFramesFromSnapshots(before, after, images, FIGMA_REST_FULL_BOUNDS);
  const renderProofs:Record<string,unknown>={};
  if(!verified.refused)for(const id of overflow){const frame=verified.frames[id];if(!frame)continue;
    if(renderErrors[id]||!renderImages[id]||!images[id]){frame.refused=renderErrors[id]??'figma-render-pair-missing';continue;}
    // Retain both source exports even when their framing proof refuses.
    // Diagnostic readback must not require another network export.
    const layoutFile=`figma-layout-${id.replace(/[^a-z0-9]/gi,'_')}.png`;
    const rawRenderFile=`figma-render-${id.replace(/[^a-z0-9]/gi,'_')}.png`;
    writeFileSync(path.join(out,layoutFile),images[id],{flag:'wx'});
    writeFileSync(path.join(out,rawRenderFile),renderImages[id],{flag:'wx'});
    const result=qualifySourceRenderBoundsExport(before,after,id,images[id],renderImages[id],exportRequests);
    if('refused'in result){frame.refused=result.refused;renderProofs[id]={...result,layoutFile,renderFile:rawRenderFile};continue;}
    writeFileSync(files[id],renderImages[id]);
    frame.pngSha256=imageSha256(renderImages[id]);
    frame.raster='kind'in result.proof
      ?{kind:result.proof.kind,scale:1,proof:result.proof}
      :{kind:'figma-rest-paired-render-v1',scale:1,proof:result.proof};
    renderProofs[id]={...result,layoutFile,renderFile:path.basename(files[id])};
  }
  writeFileSync(path.join(out,'figma-render-export-proofs.json'),JSON.stringify({overflow,proofs:renderProofs,errors:renderErrors},null,2)+'\n',{flag:'wx'});
  return { status: 'figma-images-collected' as const, reason: null, files, frames: verified.frames, framingRefusal: verified.refused,
    frameEvidence: { before: 'figma-bounds-before.json', after: 'figma-bounds-after.json', version: before.version, export: { format:'png', scale:1, contentsOnly:true, useAbsoluteBounds:true }, raster: FIGMA_REST_FULL_BOUNDS, overflowExport:{format:'png',scale:1,contentsOnly:true,useAbsoluteBounds:false,proofs:'figma-render-export-proofs.json'}, exportRequests,
      beforeSha256: imageSha256(readFileSync(path.join(out,'figma-bounds-before.json'))), afterSha256: imageSha256(readFileSync(path.join(out,'figma-bounds-after.json'))) } };
}

/** Installed archives may only refer to their own normalized, regular font files.
 * Operator manifests intentionally accept local paths; authenticate package paths
 * before passing any asset to that reader. A package without fonts remains valid. */
export function readPackagedConsumerFonts(installedDir: string): ConsumerFont[] {
  const fail = (reason: string): never => { throw Error(`consumer-package-fonts:${reason}`); };
  const directory = (file: string, optional = false) => {
    const stat = lstatSync(file, { throwIfNoEntry: false });
    if (!stat && optional) return false;
    if (!stat || !stat.isDirectory() || stat.isSymbolicLink()) fail('directory-not-regular');
    return true;
  };
  directory(installedDir);
  const dist = path.join(installedDir, 'dist');
  directory(dist);
  const fontsDir = path.join(dist, 'fonts');
  if (!directory(fontsDir, true)) return [];
  // Include CSS and notices: no file in this flat directory may follow a link.
  for (const name of readdirSync(fontsDir)) {
    const stat = lstatSync(path.join(fontsDir, name));
    if (!stat.isFile() || stat.isSymbolicLink()) fail('file-not-regular');
  }
  const manifestPath = path.join(fontsDir, 'manifest.json');
  const manifestStat = lstatSync(manifestPath, { throwIfNoEntry: false });
  if (!manifestStat?.isFile() || manifestStat.isSymbolicLink()) return fail('manifest-not-regular');
  if (manifestStat.size > 64 * 1024) fail('manifest-too-large');
  const manifest: unknown = JSON.parse(readFileSync(manifestPath, 'utf8'));
  if (!manifest || typeof manifest !== 'object' || !Array.isArray((manifest as any).fonts)) fail('invalid-manifest');
  const faces = (manifest as { fonts: unknown[] }).fonts;
  const regularAsset = (value: unknown, extension: string, kind: string) => {
    if (!value || typeof value !== 'object') fail(`invalid-${kind}`);
    const { file, sha256: hash } = value as { file?: unknown; sha256?: unknown };
    if (typeof hash !== 'string' || !/^[a-f0-9]{64}$/.test(hash) ||
        typeof file !== 'string' || new RegExp(`^${hash}\\.${extension}$`).exec(file)?.[0] !== file) fail(`noncanonical-${kind}-file`);
    const asset = path.join(fontsDir, file as string);
    const stat = lstatSync(asset, { throwIfNoEntry: false });
    if (!stat?.isFile() || stat.isSymbolicLink()) fail(`${kind}-not-regular`);
  };
  // Check ALL references before readConsumerFonts can read even the first face.
  for (const face of faces) {
    regularAsset(face, '(?:ttf|otf|woff|woff2)', 'font');
    if (Object.hasOwn(face as object, 'license')) regularAsset((face as any).license, 'txt', 'license');
  }
  const fonts = readConsumerFonts(manifestPath);
  for (const [index, font] of fonts.entries()) {
    const face = faces[index] as { file: string; license?: { file: string } };
    if (font.file !== face.file) fail('font-format-mismatch');
    if (font.license?.file !== face.license?.file) fail('noncanonical-license-file');
  }
  return fonts;
}

export type ConsumerCheckArgs = Args;
/** The whole check, as a function: figma:to-react runs it on what it just
 *  generated. Writes <out>/receipt.json and returns the receipt; never exits. */
export async function runConsumerCheck(args: ConsumerCheckArgs): Promise<any> {
  let fonts = args.fonts ? readConsumerFonts(args.fonts) : [];
  const packageBytes = args.package ? readFileSync(args.package.tarball) : undefined;
  if (args.package && (!PACKAGE_NAME.test(args.package.name) || args.package.name.length > 214))
    throw Error('consumer-package-name-invalid');
  if (args.package && sha256(packageBytes!) !== args.package.tarballSha256)
    throw Error('consumer-package-sha256-mismatch');
  const dump = JSON.parse(readFileSync(args.dump, 'utf8')), contract = JSON.parse(readFileSync(args.contract, 'utf8'));
  const cases = applyCapturedCallerInputs(deriveCases(dump, contract, args.component),contract,args.callerInputs,sha256(readFileSync(args.dump)),args.capture?sha256(readFileSync(args.capture)):undefined);
  for (const c of cases) c.mount = mountProps(contract, c.props);
  const problems: string[] = [...[...unmapped].map(entry => `variant-mapping-missing:${entry}`)];
  const domContent: Record<string, DomContent> = {};
  const textRects: Record<string, Array<{ x: number; y: number; width: number; height: number }>> = {};
  const consumerFrames: Record<string, ConsumerFrame> = {};
  const fileKey: string | undefined = dump._provenance?.fileKey ?? contract.bindings?.figma?.anchors?.fileKey ?? undefined;
  mkdirSync(args.out, { recursive: true });
  const inputs = path.join(args.out, 'inputs'); mkdirSync(inputs, { recursive: true });
  if (fonts.length) writeConsumerFonts(path.join(inputs, 'fonts'), fonts);
  cpSync(args.dump, path.join(inputs, 'rest-dump.json')); cpSync(args.contract, path.join(inputs, path.basename(args.contract)));
  // Low (review): every contract beside it — the followed children and stubs —
  // and the minted tree ride the committed inputs, so the run reproduces from them. The
  // proposer's report (figma-proposals.md) rides too: it is where every semantics decision
  // is said in words (an inferred or WITHHELD element, docs/23 §D.44), which a contract
  // cannot carry.
  for (const f of readdirSync(path.dirname(args.contract))) if (/\.contract(\.proposed)?\.json$|^minted\.dtcg\.json$|^captured\.dtcg\.json$/.test(f) && f !== path.basename(args.contract)) cpSync(path.join(path.dirname(args.contract), f), path.join(inputs, f));
  // The report names the operator's work directory; rewritten to `.` (the report sits beside
  // the contracts it names) so no machine path reaches committed evidence.
  const report = path.join(path.dirname(args.contract), 'figma-proposals.md');
  if (existsSync(report)) {
    const dir = path.resolve(path.dirname(args.contract));
    const text = rewriteWorkPaths(readFileSync(report, 'utf8'), dir, path.relative(process.cwd(), dir));
    writeFileSync(path.join(inputs, 'figma-proposals.md'), text);
  } cpSync(args.generated, path.join(inputs, 'generated'), { recursive: true });
  const work = mkdtempSync(path.join(tmpdir(), 'ds-contracts-consumer-'));
  const receipt: any = { version: 1, kind: 'design-led-clean-consumer-check', acceptedContract: null, qualification: 'unqualified',
    ...(args.callerInputs?{callerInputs:args.callerInputs}:{}),
    component: args.component, fileKey: fileKey ?? null, capture: { background: 'transparent', comparisonBackgrounds: ['white', 'black'], framing: 'observed-paint-extents-paired-render-origins-v4', figmaBoundsUnitPx: FIGMA_BOUNDS_UNIT_PX, deviceScaleFactor: 1, nativeRaster: FIGMA_REST_FULL_BOUNDS }, generatedSha256: {}, cases: [], behavior: {}, images: {}, problems, limitations: [
      'one component set is mounted and scored; the child components it composes are packaged and render inside it (inputs.contractGraph names each, and whether it is a real contract or a stub), but are not mounted or scored on their own; instance swaps are not exercised',
      'declared behavior beyond text props, variant props and the interaction states a designer drew as a state axis (hover, pressed, keyboard focus, disabled — docs/23 §D.41) is not exercised',
      'accessibility is not measured beyond the rendered element',
    ] };
  const walk = (dir: string, base = dir): void => { for (const entry of readdirSync(dir)) { const p = path.join(dir, entry); statSync(p).isDirectory() ? walk(p, base) : (receipt.generatedSha256[path.relative(base, p)] = sha256(readFileSync(p))); } };
  walk(args.generated);
  // What the reader already gave up on, and which dependencies are placeholders.
  const degradations: Array<{ code?: string }> = Array.isArray(dump._degradations) ? dump._degradations : [];
  receipt.inputs = {
    degradations: Object.fromEntries([...new Set(degradations.map(d => d.code ?? 'unknown'))].map(code => [code, degradations.filter(d => (d.code ?? 'unknown') === code).length])),
    stubContracts: readdirSync(path.dirname(args.contract)).filter(f => /\.stub\.contract(\.proposed)?\.json$/.test(f)),
    componentFolders: readdirSync(args.generated).filter(f => statSync(path.join(args.generated, f)).isDirectory()),
  };
  // docs/23 §D.43 — the REST import's dependency closure, when one ran, and the
  // contract graph the mounted component needs: every referenced component is
  // packaged (the whole generated folder ships), and a reference no generated
  // folder holds is a named problem, never a silent blank.
  const closure = dump._provenance?.closure;
  if (closure) receipt.inputs.closure = { requested: closure.requested.map((r: any) => r.name), followed: closure.pulled.map((p: any) => p.name),
    notFollowed: closure.unresolved.map((u: any) => `${u.reason}:${u.name ?? u.targetId}`) };
  const contractDir = path.dirname(args.contract);
  const siblings = readdirSync(contractDir).filter(f => /\.contract(\.proposed)?\.json$/.test(f)).map(f => {
    try { const c = JSON.parse(readFileSync(path.join(contractDir, f), 'utf8')); return { ...c, __stub: /\.stub\.contract/.test(f) }; } catch { return null; }
  }).filter(Boolean);
  receipt.inputs.contractGraph = contractGraph(contract, siblings).map(ref => ({ ...ref, packaged: ref.name !== null && receipt.inputs.componentFolders.includes(ref.name) }));
  for (const ref of receipt.inputs.contractGraph) if (!ref.packaged) problems.push(`dependency-not-packaged:${ref.id}`);
  const duplicates = duplicateCaseKeys(cases);
  for (const d of duplicates)
    problems.push(`case-key-duplicate:${d.key}: Figma variants ${d.figmaNames.map(n => JSON.stringify(n)).join(', ')} mount the same props (the contract maps no axis that tells them apart); refused before mounting`);
  if (duplicates.length) { receipt.refused = 'case-key-duplicate'; rmSync(work, { recursive: true, force: true }); }
  else try {
    const lib = args.package
      ? { ...args.package, tarball: path.join(work, 'generated.tgz') }
      : await packageReactLibrary(args.generated, args.component, work);
    if (packageBytes) writeFileSync(lib.tarball, packageBytes, { flag: 'wx' });
    receipt.package = { name: lib.name, tarballSha256: lib.tarballSha256, distFiles: [] };
    // A delivered archive must supply its own fonts. Standalone generated-dir
    // checks keep their explicit consumer inputs for backwards compatibility.
    const consumer = writeConsumer(work, lib, args.component, cases, consumerReactRange(), args.package ? [] : fonts);
    run('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error', '--before', CONSUMER_RESOLVED_AS_OF], consumer);
    // The consumer must not resolve anything from this repository.
    const lockfile = readFileSync(path.join(consumer, 'package-lock.json'), 'utf8');
    const installedDir = path.join(consumer, 'node_modules', ...lib.name.split('/'));
    const installed = JSON.parse(readFileSync(path.join(installedDir, 'package.json'), 'utf8'));
    if (installed.name !== lib.name) throw Error('consumer-package-name-mismatch');
    receipt.package.distFiles = readdirSync(path.join(installedDir, 'dist'), { recursive: true }).map(String).sort();
    if (args.package) {
      const bundled = readPackagedConsumerFonts(installedDir);
      if (fonts.length && JSON.stringify(consumerFontManifest(fonts)) !== JSON.stringify(consumerFontManifest(bundled)))
        throw Error('consumer-package-fonts-mismatch');
      fonts = bundled;
    }
    const installedFiles: string[] = readdirSync(path.join(installedDir, 'dist'), { recursive: true }).map(String).filter(f => !statSync(path.join(installedDir, 'dist', f)).isDirectory());
    const repoPathInInstalled = installedFiles.filter(f => readFileSync(path.join(installedDir, 'dist', f), 'utf8').includes(ROOT));
    receipt.consumer = { react: installed.peerDependencies?.react ?? null, installedVersion: installed.version, lockfileSha256: sha256(lockfile),
      repoPathInLockfile: lockfile.includes(ROOT), repoPathInInstalledFiles: repoPathInInstalled };
    receipt.consumer.fontProvision = { kind: fonts.length ? (args.package ? 'package-assets' : 'explicit-local-assets') : 'environment-fonts',
      manifest: fonts.length ? consumerFontManifest(fonts) : null,
      sourceFontByteIdentity: 'unverified',
      note: 'These are consumer font inputs. Neither family names nor successful loading authenticate the font bytes used by Figma. Glyph fallback remains possible.' };
    if (receipt.consumer.repoPathInLockfile) throw new Error('consumer lockfile references the repository');
    if (repoPathInInstalled.length) throw new Error(`installed files reference the repository: ${repoPathInInstalled.join(', ')}`);
    run(path.join(consumer, 'node_modules', '.bin', 'vite'), ['build', '--logLevel', 'error'], consumer);
    const built = path.join(consumer, 'dist', 'index.html');
    if (!existsSync(built)) throw new Error('vite build produced no index.html');
    if (args.keepBuiltConsumer) {
      const review = path.join(args.out, 'review-site');
      if (existsSync(review)) throw new Error('consumer review-site already exists; use a new evidence directory');
      cpSync(path.join(consumer, 'dist'), review, { recursive: true, errorOnExist: true, force: false });
      receipt.consumer.reviewSite = 'review-site';
    }
    const builtCss = readdirSync(path.join(consumer, 'dist', 'assets')).filter(f => f.endsWith('.css')).map(f => readFileSync(path.join(consumer, 'dist', 'assets', f), 'utf8')).join('\n');
    writeFileSync(path.join(args.out, 'consumer-built.css'), builtCss);
    const tokenNames = [...readFileSync(path.join(args.generated, 'tokens.css'), 'utf8').matchAll(/^\s*(--[a-z0-9-]+):/gim)].map(m => m[1]);
    receipt.consumer.builtCss = { bytes: builtCss.length, tokenDefinitions: tokenNames.filter(n => builtCss.includes(n + ':')).length, tokenDefinitionsExpected: tokenNames.length };
    if (receipt.consumer.builtCss.tokenDefinitions !== tokenNames.length) problems.push(`tokens-css-not-delivered:${receipt.consumer.builtCss.tokenDefinitions}/${tokenNames.length}`);
    // ES module scripts are refused over file://; serve the built app on loopback.
    const dist = path.join(consumer, 'dist');
    const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
    // Every file the browser receives, by its SHA-256: the bytes it painted (parent session, 2026-11-05).
    const served = new Map<string, string>();
    const server = createServer((req, res) => {
      const file = path.join(dist, decodeURIComponent((req.url ?? '/').split('?')[0]).replace(/\/$/, '/index.html'));
      if (!file.startsWith(dist) || !existsSync(file) || statSync(file).isDirectory()) { res.statusCode = 404; res.end(); return; }
      const bytes = readFileSync(file); served.set(path.relative(dist, file), sha256(bytes));
      res.setHeader('content-type', types[path.extname(file)] ?? 'application/octet-stream'); res.end(bytes);
    });
    // The pinned browser runs in Docker and reaches this server as host.docker.internal: Docker Desktop
    // forwards that to loopback; on Linux it is the bridge gateway, so the server listens there.
    const host = args.pinned && process.platform === 'linux'
      ? execFileSync('docker', ['network', 'inspect', 'bridge', '-f', '{{(index .IPAM.Config 0).Gateway}}'], { encoding: 'utf8' }).trim() : '127.0.0.1';
    await new Promise<void>(resolve => server.listen(0, host, resolve));
    const port = (server.address() as AddressInfo).port;
    const origin = `http://${args.pinned ? 'host.docker.internal' : '127.0.0.1'}:${port}`;
    // Loaded here, not at the top: an installed CLI carries playwright-core as
    // an optional dependency, and a missing one must not break the other verbs.
    const { chromium } = await import('playwright-core');
    const pinned = args.pinned ? await (await import('./storybook-reader.js')).pinnedBrowser() : null;
    const browser = pinned?.browser ?? await chromium.launch(args.chromiumPath ? { executablePath: args.chromiumPath } : undefined);
    receipt.consumer.render = { ...(pinned?.environment ?? { os: `${process.platform} ${process.arch}`, chromium: browser.version() }),
      node: process.version, npm: run('npm', ['--version'], consumer).trim(), resolvedAsOf: CONSUMER_RESOLVED_AS_OF };
    const blocked = new Set<string>();
    try {
      const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1 });
      // The page reaches only the consumer server: anything else is refused and named in the receipt.
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === origin) return route.continue();
        blocked.add(url.origin + url.pathname); return route.abort('blockedbyclient');
      });
      // Which supplied file each web font the page loads is, by its bytes (served from dist or a data: URL).
      const cdp = await page.context().newCDPSession(page);
      const webFonts = await watchWebFonts(cdp, src => {
        if (src.startsWith('data:')) return Buffer.from(src.slice(src.indexOf(',') + 1), 'base64');
        const url = new URL(src), file = path.join(dist, decodeURIComponent(url.pathname));
        return url.origin === origin && file.startsWith(dist) && existsSync(file) ? readFileSync(file) : null;
      });
      const errors: string[] = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      // Diagnostics only: retain the original runtime errors and verdicts.
      // Strip query/hash/userinfo so failure logs cannot expose request secrets.
      page.on('response', response => { if (response.status() >= 400) {
        const url = new URL(response.url());
        console.error('[consumer-resource-failure]', response.status(), url.origin + url.pathname);
      } });
      await page.goto(origin + '/index.html');
      try { await page.waitForSelector('[data-cell]', { timeout: 15000 }); }
      catch { throw new Error('consumer did not mount: ' + (errors[0] ?? 'no page error captured')); }
      receipt.consumer.fontProvision.loaded = await loadConsumerFonts(page, fonts);
      const cells = await page.$$('[data-cell]');
      // FULL-WIDTH ROOTS (owner decision, 2026-09-27): a root whose width
      // depends on its container collapses at fit-content, while Figma draws
      // it at its preview width. Each cell tries the variant's Figma width and
      // keeps it only where the root then fills exactly that width and did not
      // before; every other root is left at fit-content, unchanged.
      const previewWidths = Object.fromEntries(cases.filter(c => c.previewWidth).map(c => [c.key, c.previewWidth]));
      const containerFramed = await page.evaluate(`((widths) => {
        const kept = [];
        for (const cell of document.querySelectorAll('[data-cell]')) {
          const root = cell.firstElementChild, width = widths[cell.getAttribute('data-cell')];
          if (!root || !width) continue;
          const before = root.getBoundingClientRect().width;
          cell.style.width = width + 'px';
          const after = root.getBoundingClientRect().width;
          if (Math.abs(after - width) < 0.01 && Math.abs(before - width) > 0.5) kept.push(cell.getAttribute('data-cell'));
          else cell.style.width = 'fit-content';
        }
        return kept;
      })(${JSON.stringify(previewWidths)})`) as string[];
      receipt.consumer.containerFraming = { rule: 'figma-preview-width-v1', cases: containerFramed };
      // THE INSTRUMENT, not the product: cells used to flow inline, so a root 47.4 px
      // wide pushed every later root onto a fractional x and 33 of 72 CBDS Badge
      // shots came out one pixel wider with a shifted antialiased edge — while
      // Figma exports every node from its own integer origin. Each cell is now its
      // own block (same shrink-to-fit width), and a fractional HEIGHT above is
      // absorbed in the wrapper's margin so every root starts on a whole pixel.
      const misaligned = await page.evaluate(`(() => {
        const off = [];
        for (const cell of document.querySelectorAll('[data-cell]')) {
          const root = cell.firstElementChild; if (!root) continue;
          const top = root.getBoundingClientRect().top, frac = top - Math.floor(top);
          if (frac > 0) cell.style.marginTop = (8 + 1 - frac) + 'px';
          const r = root.getBoundingClientRect();
          if (Math.abs(r.top - Math.round(r.top)) > 0.001 || Math.abs(r.left - Math.round(r.left)) > 0.001) off.push(cell.getAttribute('data-cell'));
        }
        return off;
      })()`) as string[];
      // A root its own CSS places off the pixel grid (a fractional margin or transform) is named, never hidden.
      for (const key of misaligned) problems.push(`root-origin-off-pixel-grid:${key}`);
      // Interactive content inside interactive content is invalid HTML a clean
      // consumer would ship (docs/23 §D.43, review H1) — a named problem.
      const nested = await page.evaluate(nestedInteractiveScript) as string[];
      receipt.consumer.interactiveNesting = nested;
      for (const entry of nested) problems.push(`interactive-content-nested:${entry}`);
      if (cells.length !== cases.length) problems.push(`mounted ${cells.length} cells for ${cases.length} cases`);
      const textDefault = String((contract.props as any[]).find(p => p.name === cases[0]?.textProp)?.default ?? '');
      const declaredStates: string[] = Array.isArray(contract.states) ? contract.states : [];
      const paints: Record<string, string> = {};
      const notCarried = new Set<string>();
      receipt.behavior.states = [];
      for (const c of cases) {
        const cell = page.locator(`[data-cell="${c.key}"]`);
        const root = cell.locator(':scope > *').first();
        const entered = await enterState(page, cell, c.interaction);
        const style = await root.evaluate(el => { const s = getComputedStyle(el); return { backgroundColor: s.backgroundColor, color: s.color, width: el.getBoundingClientRect().width, height: el.getBoundingClientRect().height, tag: el.tagName.toLowerCase(), role: el.getAttribute('role') }; });
        // Fonts: the family the generated CSS asks for on text, and whether every text was PAINTED with a
        // supplied face (unsuppliedText). An installed font of the same name no longer counts: an
        // unavailable face is font-blocked (rule 9), never a pass and never a conversion failure.
        // Serialized as text: tsx would otherwise inject its __name helper into the page.
        const font = await cell.evaluate(new Function('el', MARK_TEXT) as (el: Element) => unknown) as
          { family: string; weight: string; size: string; available?: boolean; unsupplied?: unknown[] } | null;
        if (font) {
          const unsupplied = await unsuppliedText(cdp, fonts, webFonts, `[data-cell="${c.key}"] [data-ds-text]`);
          await cell.evaluate(new Function('el', "for (const t of el.querySelectorAll('[data-ds-text]')) t.removeAttribute('data-ds-text');") as (el: Element) => unknown);
          font.available = !unsupplied.length;
          if (unsupplied.length) font.unsupplied = unsupplied;
          for (const family of new Set(unsupplied.map(u => u.family))) problems.push(`font-unavailable-in-consumer:${c.key}:${family}`);
        }
        const text = (await cell.innerText()).trim();
        if (!(style.width > 0 && style.height > 0)) problems.push(`zero-size-render:${c.key}`);
        // The instrument page has a transparent substrate. The scorer applies
        // white and black backgrounds after mapping the recorded origins.
        await root.scrollIntoViewIfNeeded();
        const shot = path.join(args.out, `consumer-${c.key}.png`);
        // A root of zero size has no pixels to capture: the screenshot would wait
        // for a visible box and time out, ending the check for every later cell
        // (cold-start Progress, 0 px tall). zero-size-render already fails it by name.
        if (style.width > 0 && style.height > 0) {
          const captured=await captureObservedSubject(page,`[data-cell="${c.key}"] > :first-child`,`[data-cell="${c.key}"]`);
          if('refused'in captured){problems.push(`image-framing-unqualified:${c.key}:${captured.refused}`);
            // D: a subject with no paint is proved empty by a transparent screenshot of its own box (scored below).
            // A page clip, not an element screenshot: that would wait for a hidden subject to show. A failed proof leaves the variant unverified.
            if(captured.refused==='paint-extent-no-subject-paint')try{const b=await root.boundingBox();if(b){const clip=enclosingFrame(b),empty=await page.screenshot({...NODE_SCREENSHOT_OPTIONS,animations:'disabled',clip});
              if(transparent(empty))(receipt.consumer.drawsNothing??={})[c.key]={box:clip,sha256:imageSha256(empty)};}}catch{/* no proof: stays unverified */}}
          else {writeFileSync(shot,captured.bytes);consumerFrames[c.key]={...captured.frame,raster:{kind:'browser-paint-extent-v1',paint:captured.paint}};
            writeFileSync(path.join(args.out,`consumer-capture-${c.key}.json`),JSON.stringify({frame:consumerFrames[c.key],translation:captured.translation??null},null,2)+'\n',{flag:'wx'});
          }
        }
        // Collect text boxes relative to layout, then map into capture pixels.
        // These masks are diagnostic only; acceptance uses unmasked pixels.
        // Serialized as text for the same reason as the font probe above.
        textRects[c.key] = await root.evaluate(new Function('el', `
          const origin = el.getBoundingClientRect(), rects = [], walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            if (!n.textContent || !n.textContent.trim()) continue;
            const range = document.createRange(); range.selectNodeContents(n);
            for (const r of range.getClientRects()) if (r.width && r.height) rects.push({ x: r.left - origin.left, y: r.top - origin.top, width: r.width, height: r.height });
          }
          return rects;
        `) as (el: Element) => unknown) as Array<{ x: number; y: number; width: number; height: number }>;
        const frame = consumerFrames[c.key];
        if (frame) textRects[c.key] = textRects[c.key].map(rect => ({...rect, x:rect.x+frame.layout.x-frame.capture.x, y:rect.y+frame.layout.y-frame.capture.y}));
        paints[c.key] = await cell.evaluate(paintOf);
        // What the cell renders, for the content check (judged once Figma's side is read).
        domContent[c.key] = await cell.evaluate(domContentOf);
        if (c.interaction !== 'none') {
          const changed = paints[c.key] !== entered.restPaint;
          receipt.behavior.states.push({ key: c.key, state: c.state, reachedBy: REACHED_BY[c.interaction], reached: entered.reached, paintChanged: changed });
          await leaveState(page, c.interaction);
        }
        // state-not-carried is one line per STATE (the contract declares no such state — its cells render the rest state and the pixels judge).
        for (const p of stateProblems(c, declaredStates, entered.reached, paints[c.key] !== entered.restPaint)) p.startsWith('state-not-carried:') ? notCarried.add(`${p} (the contract declares no "${c.state}" state — its cells render the rest state and the pixels judge)`) : problems.push(p);
        receipt.cases.push({ key: c.key, figmaName: c.figmaName, nodeId: c.nodeId, props: c.props, ...(c.state ? { state: c.state, interaction: c.interaction } : {}), rendered: { text, ...style, font }, screenshot: existsSync(shot) ? path.basename(shot) : null, frame: consumerFrames[c.key] ?? null });
      }
      // `disabled` is a prop, not an interaction: its cell is compared with the
      // rest cell that has the same other props.
      for (const c of cases.filter(x => x.state === 'disabled')) {
        const { disabled: _omit, ...others } = c.props as Record<string, unknown>;
        const sorted = (o: Record<string, unknown>) => JSON.stringify(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
        const rest = cases.find(x => !x.state && sorted(x.props) === sorted(others));
        if (!rest) continue;
        const changed = paints[c.key] !== paints[rest.key];
        receipt.behavior.states.push({ key: c.key, state: 'disabled', reachedBy: 'the disabled prop', reached: true, paintChanged: changed, comparedWith: rest.key });
        if (!changed && declaredStates.includes('disabled')) problems.push(`state-inert:disabled:${c.key}`);
      }
      problems.push(...notCarried);
      // Mixed source text-control ownership has an exact source-derived
      // oracle: bound leaves respond; unbound literals remain unchanged. All
      // original cells remain checked. Other instruments retain their checks.
      try {
        const sourcePlan = partialSourceTextControlPlan(findDumpSet(dump, contract, args.component), dump);
        if (sourcePlan) {
          const textProbe = await probeSourceTextControls(page, sourcePlan, cases, contract.props);
          receipt.behavior.text = {...textProbe, sourceSha256: sha256(readFileSync(args.dump))};
          if (!textProbe.passed) {
            problems.push('text-prop-discarded');
            for (const scenario of textProbe.scenarios) for (const row of scenario.rows)
              if (!row.passed) problems.push(`source-text-control-mismatch:${row.key}:${scenario.name}`);
          }
        } else {
          if (cases[0]?.textProp) {
            const before = Object.fromEntries(await Promise.all(cases.map(async c => [c.key, (await page.locator(`[data-cell="${c.key}"]`).innerText()).trim()])));
            await page.evaluate(() => (window as any).__consumer.setText('Replaced by consumer'));
            const after = Object.fromEntries(await Promise.all(cases.map(async c => [c.key, (await page.locator(`[data-cell="${c.key}"]`).innerText()).trim()])));
            const textBearing = cases.filter(c => before[c.key].includes(textDefault) && textDefault);
            const changed = textBearing.filter(c => after[c.key].includes('Replaced by consumer') && !after[c.key].includes(textDefault));
            receipt.behavior.text = { prop: cases[0].textProp, textBearingCells: textBearing.map(c => c.key), changedCells: changed.map(c => c.key) };
            if (!textBearing.length) problems.push('text-prop-never-rendered');
            else if (changed.length !== textBearing.length) problems.push('text-prop-discarded');
            await page.evaluate(() => (window as any).__consumer.setText(null));
          } else receipt.behavior.text = { prop: null, note: 'contract declares no TEXT-bound prop' };
        }
      } catch (error) {
        // Missing/ambiguous source evidence or public inputs never passes.
        problems.push(error instanceof Error ? error.message : String(error));
        receipt.behavior.text = {rule:'source-owned-text-controls-v1', qualified:false};
      }
      // Behavior: array props with text fields must render replaced item text.
      receipt.behavior.arrays = [];
      for (const [prop, sample] of Object.entries(arraySamples(contract))) {
        const textField = sample.length && typeof sample[0] === 'object' ? Object.keys(sample[0] as object).find(k => typeof (sample[0] as any)[k] === 'string') : undefined;
        if (!textField) { receipt.behavior.arrays.push({ prop, note: 'no text field in sample' }); continue; }
        const replaced = sample.map((item, i) => ({ ...(item as object), [textField]: `Replaced item ${i + 1}` }));
        await page.evaluate(([name, value]) => (window as any).__consumer.setVariantOverride({ [name]: value }), [prop, replaced] as const);
        const texts = await Promise.all(cases.map(async c => (await page.locator(`[data-cell="${c.key}"]`).innerText())));
        await page.evaluate(() => (window as any).__consumer.setVariantOverride(null));
        const rendered = cases.filter((c, i) => replaced.every((item: any) => texts[i].includes(item[textField]))).map(c => c.key);
        receipt.behavior.arrays.push({ prop, textField, items: sample.length, cellsRenderingAllItems: rendered });
        if (rendered.length !== cases.length) problems.push(`array-prop-items-not-rendered:${prop}`);
      }
      // Behavior: React children. If the contract declares no slot, the component
      // must not silently discard them. Declared disclosures must render them when open,
      // hide them when closed, and preserve their native keyboard/state contract.
      {
        const slotNames = consumerSlotNames(contract.anatomy);
        receipt.behavior.children = await probeConsumerChildren(page,contract,consumer,lib.name,args.component,cases.map(c=>c.key),cases);
        problems.push(...consumerChildrenProblems(receipt.behavior.children));
        receipt.behavior.namedSlots = [];
        for (const name of slotNames.filter(name => name !== 'children')) {
          const coverage = visibleSlotCases(contract, cases, name);
          const probe = await probeConsumerSlot(page, coverage.keys, name);
          receipt.behavior.namedSlots.push({...probe,coverage});
          if (coverage.unsupported.length) problems.push(`named-slot-visibility-unqualified:${name}`);
          if (!coverage.keys.length) problems.push(`named-slot-not-exercised:${name}`);
          else if (!probe.passed) problems.push(`named-slot-content-discarded:${name}`);
        }
      }
      // Observe every differing variant value. An unchanged render needs exact
      // source equivalence, adjudicated after authenticated Figma export below.
      const variantProps = (contract.props as any[]).filter(p => p.bindings?.figma?.kind === 'VARIANT' && variantValues(p).length > 1);
      receipt.behavior.variants = [];
      if (contract.bindings?.figma?.drawnVariants) {
        const groups=domainTransitionGroups(contract.bindings.figma.drawnVariants,cases,variantProps.map(prop=>({name:prop.name,values:variantValues(prop)})));
        receipt.behavior.declaredDomainTransitions={groups:groups.map(g=>({prop:g.prop,target:g.target,legal:g.legal,outsideDeclaredDomain:g.outside,pairs:g.pairs})),illegalTupleEvidence:'separate exhaustive runtime refusal qualification required'};
        for(const group of groups){
          if(!group.legal.length)continue;
          const prop=variantProps.find(p=>p.name===group.prop)!;
          const baseline=await observeVariantCells(page,group.legal);
          await page.evaluate(({keys,props})=>(window as any).__consumer.setScopedVariantOverride({keys,props}),{keys:group.legal,props:mountProps(contract,{[group.prop]:group.target})});
          const switched=await observeVariantCells(page,group.legal);
          await page.evaluate(()=>(window as any).__consumer.setScopedVariantOverride(null));
          const changed=group.legal.filter(key=>baseline[key]!==switched[key]);
          const inert=new RegExp(`axis-inert \\(ledgered, not a throw\\): ${prop.bindings.code?.prop??prop.name}\\b`).test(readFileSync(path.join(args.generated,args.component,`${args.component}.tsx`),'utf8'));
          receipt.behavior.variants.push({prop:group.prop,switchedTo:group.target,cellsSwitched:group.legal,cellsExpectedToChange:group.legal,cellsChanged:changed,axisInertLedgered:inert});
        }
        for(const prop of variantProps)if(!groups.some(g=>g.prop===prop.name&&g.legal.length))problems.push(`variant-axis-unexercised:${prop.name}`);
      } else {
      for (const prop of variantProps) {
        const values = variantValues(prop);
        const baseline = await observeVariantCells(page, cases.map(c => c.key));
        const target = values.find(v => cases.some(c => c.props[prop.name] !== v)) ?? values[0];
        // Inside the contract's presence tables (reviewer, 2026-11-18), as the declared-domain path stays inside its drawn
        // variants: a combination a table has no row for is no variant the design has, and its refusal measures the probe.
        const outside = cases.filter(c => !withinPresenceTables(contract, { ...c.props, [prop.name]: target })).map(c => c.key);
        const override = mountProps(contract, { [prop.name]: target }), inside = cases.filter(c => !outside.includes(c.key)).map(c => c.key);
        if (outside.length) await page.evaluate(scoped => (window as any).__consumer.setScopedVariantOverride(scoped), { keys: inside, props: override });
        else await page.evaluate(next => (window as any).__consumer.setVariantOverride(next), override);
        const switched = await observeVariantCells(page, cases.map(c => c.key));
        await page.evaluate(scoped => scoped ? (window as any).__consumer.setScopedVariantOverride(null) : (window as any).__consumer.setVariantOverride(null), outside.length > 0);
        const shouldChange = cases.filter(c => !outside.includes(c.key) && c.props[prop.name] !== undefined && c.props[prop.name] !== target);
        const didChange = shouldChange.filter(c => baseline[c.key] !== switched[c.key]);
        const inert = new RegExp(`axis-inert \\(ledgered, not a throw\\): ${prop.bindings.code?.prop ?? prop.name}\\b`).test(readFileSync(path.join(args.generated, args.component, `${args.component}.tsx`), 'utf8'));
        receipt.behavior.variants.push({ prop: prop.name, switchedTo: target, cellsSwitched: shouldChange.map(c => c.key), cellsExpectedToChange: shouldChange.map(c => c.key), cellsChanged: didChange.map(c => c.key), axisInertLedgered: inert, ...(outside.length ? { outsidePresenceTables: outside } : {}) });
        if (!shouldChange.length) { problems.push(`variant-axis-unexercised:${prop.name}`); continue; }
      }
      }
      if (errors.length) problems.push(...errors.map(e => 'consumer-runtime-error: ' + e.slice(0, 200)));
    } finally {
      await browser.close(); pinned?.stop(); server.close();
      receipt.consumer.served = Object.fromEntries([...served].sort(([a], [b]) => a.localeCompare(b)));
      receipt.consumer.blocked = [...blocked].sort();
    }
    // Compare with Figma's own renders.
    const setNodeId: string | undefined = (findDumpSet(dump, contract, args.component) ?? {}).nodeId;
    const unresolved = fileKey && args.token && setNodeId && cases.some(c => !c.nodeId) ? await resolveVariantNodeIds(fileKey, setNodeId, args.token, cases, dump._provenance?.version) : (cases.some(c => !c.nodeId) ? 'variant node ids unavailable' : null);
    const figma = args.capture ? figmaImagesFromCapture(JSON.parse(readFileSync(args.capture, 'utf8')), { fileKey, setNodeId }, cases.map(c => c.nodeId), args.out)
      : unresolved ? { status: 'figma-images-unavailable' as const, reason: unresolved, files: {}, frames: {} as Record<string,FigmaFrame>, framingRefusal: unresolved }
      : fileKey ? await fetchFigmaImages(fileKey, cases.map(c => c.nodeId), args.token, args.out, dump._provenance?.version) : { status: 'figma-images-unavailable' as const, reason: 'no fileKey in dump', files: {}, frames: {} as Record<string,FigmaFrame>, framingRefusal: 'no fileKey in dump' };
    for (const row of receipt.cases) row.nodeId = cases.find(c => c.key === row.key)?.nodeId ?? null;
    const sourceImages: Record<string, Buffer> = Object.fromEntries(Object.entries(figma.files).map(([id, file]) => [id, readFileSync(file)]));
    for (const row of receipt.behavior.states ?? []) {
      if (!row.reached || row.paintChanged) continue;
      const inert = problems.indexOf(`state-inert:${row.state}:${row.key}`);
      if (inert < 0) continue; // Never dismiss not-carried or unreachable states.
      const [equivalent] = sourceEquivalentStateTransitions(cases, [row.key], sourceImages, figma.frames);
      if (!equivalent) continue;
      row.sourceEquivalentToRest = equivalent;
      row.paintExpectation = 'same as rest: exact source PNG bytes and relative geometry';
      problems.splice(inert, 1);
    }
    for (const row of receipt.behavior.variants ?? []) {
      const unchanged = row.cellsSwitched.filter((key: string) => !row.cellsChanged.includes(key));
      const equivalent = sourceEquivalentTransitions(cases, row.prop, row.switchedTo, unchanged, sourceImages, figma.frames);
      row.sourceEquivalentTransitions = equivalent;
      const keys = new Set(equivalent.map(e => e.from));
      row.cellsExpectedToChange = row.cellsSwitched.filter((key: string) => !keys.has(key));
      row.cellsUnchangedWithoutEquivalentSource = unchanged.filter((key: string) => !keys.has(key));
      if (row.cellsUnchangedWithoutEquivalentSource.length)
        problems.push(row.axisInertLedgered ? `variant-axis-inert-ledgered:${row.prop}` : `variant-prop-discarded:${row.prop}`);
    }
    receipt.images = { status: figma.status, reason: figma.reason, frameEvidence: 'frameEvidence' in figma ? figma.frameEvidence : null, scorer: 'Recorded layout origins (Figma REST bounds read in 1/64 px layout units), integer translation only, common nonzero-alpha union crop. Both unmasked white and black scores must meet the unchanged 5% limit (pixelmatch threshold 0.1). Historical independent alpha-trim scores and text masks remain diagnostic; they do not determine this verdict.', limitPercent: IMAGE_LIMIT_PERCENT, cases: [] as any[] };
    const measured: Record<string, { file: string; frame: FigmaFrame }> = {}; // the pair each measured image score read, for the glyph check
    if (figma.status === 'figma-images-collected') for (const c of cases) {
      let file = figma.files[c.nodeId], frame = figma.frames[c.nodeId], originsTried: unknown;
      if (!file) { receipt.images.cases.push({ key: c.key, status: 'figma-image-missing' }); problems.push(`figma-image-missing:${c.key}`); continue; }
      const stem = c.nodeId.replace(/[^a-z0-9]/gi, '_'), layoutFile = path.join(args.out, `figma-layout-${stem}.png`), renderFile = path.join(args.out, `figma-render-${stem}.png`);
      // No consumer image: the root rendered at zero size (named above as zero-size-render), or drew nothing (D).
      if (!existsSync(path.join(args.out, `consumer-${c.key}.png`))) {
        const empty = receipt.consumer.drawsNothing?.[c.key], drawn = empty ? consumerDrawsNothing(c.key, [file, ...(existsSync(renderFile) ? [renderFile] : [])].map(f => readFileSync(f))) : null;
        if (drawn) { const at = problems.indexOf(`image-framing-unqualified:${c.key}:paint-extent-no-subject-paint`); if (at >= 0) problems[at] = drawn.problem; else problems.push(drawn.problem);
          receipt.images.cases.push({ key: c.key, status: 'consumer-draws-nothing', consumer: empty, figmaPaintedPixels: drawn.figmaPaintedPixels }); continue; }
        receipt.images.cases.push({ key: c.key, status: 'consumer-image-missing' }); continue; }
      // B: a flat overlap that cannot pin the render export's origin (ambiguousOriginMeasure).
      if (frame?.refused === 'render-export-origin-unobservable' && existsSync(layoutFile) && existsSync(renderFile) && 'frameEvidence' in figma) {
        const tried = ambiguousOriginMeasure(c.nodeId, String((figma.frameEvidence as any).version), readFileSync(path.join(args.out, `consumer-${c.key}.png`)),
          readFileSync(layoutFile), readFileSync(renderFile), consumerFrames[c.key], frame);
        if ('frame' in tried) { file = renderFile; frame = tried.frame; originsTried = tried.originsTried; } else frame = { ...frame, refused: tried.refused };
      }
      const ours = readPng(path.join(args.out, `consumer-${c.key}.png`)), theirs = readPng(file);
      const aligned = alignPair(ours, theirs), diff = diffPair(aligned, textRects[c.key] ?? []);
      writeTriptych(path.join(args.out, `triptych-${c.key}.png`), aligned, diff.diff);
      const blackAligned = alignPair(ours, theirs, 0), blackDiff = diffPair(blackAligned, []);
      writeTriptych(path.join(args.out, `triptych-black-${c.key}.png`), blackAligned, blackDiff.diff);
      const percent = diff.unmaskedPct;
      const blackPercent = blackDiff.unmaskedPct;
      if (!Number.isFinite(percent) || !Number.isFinite(blackPercent)) { problems.push(`image-score-unavailable:${c.key}`); receipt.images.cases.push({ key: c.key, status: 'image-score-unavailable' }); continue; }
      // Share of non-white, non-transparent pixels on each side: a mostly
      // white surface can score under the limit while drawing far less ink.
      const ink = (png: import('pngjs').PNG) => { let n = 0; for (let i = 0; i < png.data.length; i += 4) if (png.data[i + 3] > 8 && (png.data[i] < 247 || png.data[i + 1] < 247 || png.data[i + 2] < 247)) n++; return Math.round(10000 * n / (png.width * png.height)) / 100; };
      // A SECOND number, never the verdict: the same diff with this render's text
      // boxes painted out on both sides. It answers one question about a row that
      // is over the limit — is anything wrong OUTSIDE the glyphs? `null` = the
      // mask covers the whole canvas, so the number would be vacuous.
      const residual = percent > IMAGE_LIMIT_PERCENT ? residualClass(diff.maskedPct, diff.maskCoveragePct) : undefined;
      const ourBytes=readFileSync(path.join(args.out,`consumer-${c.key}.png`)),figmaBytes=readFileSync(file);
      const onWhite=alignRecordedFrames(ourBytes,figmaBytes,consumerFrames[c.key],frame,255);
      const onBlack=alignRecordedFrames(ourBytes,figmaBytes,consumerFrames[c.key],frame,0);
      let layoutAligned: any;
      if (figma.framingRefusal || 'refused' in onWhite || 'refused' in onBlack) {
        const reason=figma.framingRefusal || ('refused' in onWhite ? onWhite.refused : 'refused' in onBlack ? onBlack.refused : 'unknown');
        layoutAligned={status:'refused',reason,withinLimit:false}; problems.push(`image-framing-unqualified:${c.key}:${reason}`);
      } else {
        const white=diffPair(onWhite.aligned,[]),black=diffPair(onBlack.aligned,[]);
        measured[c.key]={file,frame:frame!};
        layoutAligned={status:'measured',whiteMismatchPercent:white.unmaskedPct,blackMismatchPercent:black.unmaskedPct,
          withinLimit:white.unmaskedPct<=IMAGE_LIMIT_PERCENT&&black.unmaskedPct<=IMAGE_LIMIT_PERCENT,placement:onWhite.placement,
          pixelsCompared:onWhite.aligned.width*onWhite.aligned.height,...(originsTried?{originsTried}:{})};
        writeTriptych(path.join(args.out,`triptych-layout-white-${c.key}.png`),onWhite.aligned,white.diff);
        writeTriptych(path.join(args.out,`triptych-layout-black-${c.key}.png`),onBlack.aligned,black.diff);
        if (white.unmaskedPct>IMAGE_LIMIT_PERCENT) problems.push(`layout-image-difference-above-limit:${c.key}:${white.unmaskedPct.toFixed(2)}%`);
        if (black.unmaskedPct>IMAGE_LIMIT_PERCENT) problems.push(`layout-image-difference-on-black-above-limit:${c.key}:${black.unmaskedPct.toFixed(2)}%`);
      }
      const size = consumerSizeCheck(c.key, layoutAligned.status === 'measured',
        { consumer: aligned.aContent, figma: aligned.bContent },
        { consumerBytes: ourBytes, figmaBytes, consumer: consumerFrames[c.key],
          figma: frame, refusal: figma.framingRefusal });
      problems.push(...size.problems);
      receipt.images.cases.push({ key: c.key, figmaImage: path.basename(file), mismatchPercent: percent, blackMismatchPercent: blackPercent, historicalWithinLimit: percent <= IMAGE_LIMIT_PERCENT && blackPercent <= IMAGE_LIMIT_PERCENT,
        layoutAligned, figmaFrame:frame??null, withinLimit:layoutAligned.withinLimit,
        textMaskedPercent: diff.maskedPct, textMaskCoveragePercent: diff.maskCoveragePct, ...(residual ? { residual } : {}), inkCoveragePercent: { consumer: ink(ours), figma: ink(theirs) },
        size: size.measurement, contentSize: { consumer: aligned.aContent, figma: aligned.bContent }, screenshotSize: { consumer: { width: ours.width, height: ours.height }, figma: { width: theirs.width, height: theirs.height } } });
    } else problems.push('figma-images-unavailable');
    // THE CONTENT CHECK (design-consumer-content.ts): every text and icon the
    // Figma variant draws must render, whatever the pixel score says.
    const content = unresolved ? { status: 'unavailable' as const, reason: unresolved }
      : fileKey ? await fetchFigmaContent(fileKey, cases.map(c => c.nodeId), args.token, args.out) : { status: 'unavailable' as const, reason: 'no fileKey in dump' };
    receipt.content = { status: content.status, rule: CONTENT_RULE, textStyleRule: TEXT_STYLE_RULE, glyphRule: PART_GLYPH_RULE, ...(content.status === 'collected'
      ? { figmaVersion: content.version, responseSha256: content.responseSha256, evidence: 'figma-content.json' } : { reason: content.reason }), cases: [] as CaseContent[] };
    if (content.status === 'collected') for (const c of cases) {
      const dom = domContent[c.key];
      if (!dom) { problems.push(`content-unmeasured:${c.key}`); continue; }
      const judged = caseContent(c.key, content.byNodeId[c.nodeId], dom), pair = measured[c.key], at = consumerFrames[c.key];
      if (pair && at && judged.pairs.length) { // PART_GLYPH_RULE, in the pair the image score measured
        const ours = readFileSync(path.join(args.out, `consumer-${c.key}.png`)), theirs = readFileSync(pair.file);
        const white = alignRecordedFrames(ours, theirs, at, pair.frame, 255), black = alignRecordedFrames(ours, theirs, at, pair.frame, 0);
        if (!('refused' in white) && !('refused' in black)) {
          const p = white.placement, shift = { x: at.layout.x - at.capture.x + p.consumer.x - p.commonCrop.x, y: at.layout.y - at.capture.y + p.consumer.y - p.commonCrop.y };
          const glyphs = judged.pairs.map(q => ({ name: q.part.name, box: q.box, graphic: q.graphic, ...partGlyph(white.aligned, black.aligned, shift, q.part.box, q) }));
          judged.content.parts.glyphs = glyphs;
          for (const g of glyphs) if (g.verdict === 'wrong-glyph') judged.problems.push(`content-wrong-glyph:${c.key}:part:${g.name}:${g.white.differing} of ${g.white.drawn} px`);
        }
      }
      receipt.content.cases.push(judged.content);
      problems.push(...judged.problems);
      const row = receipt.cases.find((r: { key: string }) => r.key === c.key);
      if (row) row.content = judged.content;
    } else problems.push(`content-check-unavailable:${content.reason}`);
  } catch (error) {
    problems.push(checkFailureProblem((error instanceof Error ? error.message : String(error)).split('\n')[0]));
  } finally { rmSync(work, { recursive: true, force: true }); }
  receipt.outcome = problems.length ? 'refused-or-failed' : 'consumer-mounted-behaved-and-compared';
  receipt.verdict = variantVerdicts(receipt, cases);
  writeFileSync(path.join(args.out, 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
  return receipt;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const receipt = await runConsumerCheck(args);
  const problems: string[] = receipt.problems;
  console.log(`${problems.length ? '✘' : '✔'} design:consumer:check ${args.component}: ${receipt.outcome}${problems.length ? '\n  - ' + problems.join('\n  - ') : ''}\n  receipt → ${path.join(args.out, 'receipt.json')}`);
  process.exit(problems.length ? 1 : 0);
}
// Filename-matched (not import.meta.url-compared): bundled into the
// ds-contracts CLI, import.meta.url is dist/cli.js, which is argv[1] there.
if (process.argv[1] && /(^|[\\/])design-consumer-check\.(m?[tj]s)$/.test(path.resolve(process.argv[1]))) main();
