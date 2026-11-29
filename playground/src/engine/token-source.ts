/**
 * Bring-your-own tokens — the ACTIVE token source, swappable at runtime.
 *
 * By default every consumer (contract validation, preview stylesheet, code-
 * import token matching, Figma-import nearest-token suggestions, the inline
 * emitter's literal resolution) runs against the repo's bundled trees. Paste
 * DTCG token JSON and they ALL rebind to the user's tree instead — via the
 * same core functions (tokenInventoryFromJson / tokenCorpusFromJson /
 * tokenIndexFromJson), so a contract referencing repo tokens that the user
 * tree does not define now REFUSES BY NAME. That honesty is the feature.
 *
 * Adapter note: tokenCorpusFromJson expects the repo's four-way split
 * (primitives / semantic / light / brandDefault). A pasted set has no such
 * split, so the documents are deep-merged into ONE combined tree and handed
 * to the corpus as the semantic layer — the layer contracts bind and
 * suggestions prefer — with the other slots empty. Same for the emitters'
 * TokenTreeInput: one modeless tree, so light and dark resolve identically.
 *
 * Session-only by design: the pasted text lives in sessionStorage (this tab,
 * gone on close), never anywhere else.
 */
import { treeFromEntries } from '../../../core/captured-tokens.js';
import { applyCapturedAliasTrees } from '../../../core/captured-aliases.js';
import { useSyncExternalStore } from 'react';
import {
  flattenTokens,
  mintedTokenCss,
  tokenCorpusFromJson,
  tokenInventoryFromJson,
  wrapPlainTokensAsDtcg,
  type CapturedTokenLayer,
  type MintedEntry,
  type PlainWrapSkip,
  type TokenCorpus,
  type TokenTreeInput,
} from '../../../core/index.js';
import {
  corpus as repoCorpus,
  tokenInventory as repoInventory,
  tokenStylesheets as repoStylesheets,
  tokenTree as repoTree,
  tokenTreesForCode as repoTreesForCode,
} from './data.js';
import { tokenTreeToCss } from './token-css.js';
import { emitTokensCss, tokensCssLayers } from '../../../core/emit-tokens-css.js';

export interface TokenSource {
  kind: 'repo' | 'user' | 'retained';
  /** Provenance line, shown wherever the source matters. */
  label: string;
  /** EmitterCtx.tokens for every registered emitter. */
  tree: TokenTreeInput;
  /** Token-path inventory — the referee for contract {token.ref}s. */
  inventory: Set<string>;
  /** Corpus for design→contract proposals (nearest-token suggestions). */
  corpus: TokenCorpus;
  /** Trees for the code→contract token index (proposeFromCode ctx.tokens). */
  treesForCode: unknown[];
  /** Preview iframe stylesheets (user sets regenerate base; dark/brands ''). */
  stylesheets: { base: string; dark: string; brands: string };
  /** How many documents the source was built from. */
  docCount: number;
}

export const repoTokenSource: TokenSource = {
  kind: 'repo',
  label: 'repo tokens (bundled tokens/*.tokens.json)',
  tree: repoTree,
  inventory: repoInventory,
  corpus: repoCorpus,
  treesForCode: repoTreesForCode,
  stylesheets: repoStylesheets,
  docCount: 4,
};

export type ApplyTokensResult =
  | { ok: true; source: TokenSource }
  | {
      ok: false;
      errors: string[];
      /** Present when the paste is not DTCG but IS a plain token map (flat
       *  string/number leaves, `{ value: … }` maps, nested groups) — the
       *  mechanical `$value` wrap (core/wrap-plain-tokens.ts), offered to
       *  the user, never applied silently. `text` is the converted DTCG
       *  JSON ready to re-apply; `skipped` names every entry the wrap
       *  refused. */
      plainWrap?: { text: string; count: number; skipped: PlainWrapSkip[] };
    };

/** Deep-merge DTCG documents, later documents winning on conflicts. */
function mergeTrees(docs: Record<string, unknown>[]): Record<string, unknown> {
  const merge = (a: Record<string, unknown>, b: Record<string, unknown>): Record<string, unknown> => {
    const out: Record<string, unknown> = { ...a };
    for (const [k, v] of Object.entries(b)) {
      const prev = out[k];
      out[k] =
        prev && v && typeof prev === 'object' && typeof v === 'object' && !Array.isArray(prev) && !Array.isArray(v)
          ? merge(prev as Record<string, unknown>, v as Record<string, unknown>)
          : v;
    }
    return out;
  };
  return docs.reduce(merge, {});
}

/** Parse + validate a paste into a full TokenSource. Errors are NAMED, and
 *  nothing is applied unless the whole set holds together. */
export function buildUserTokenSource(text: string): ApplyTokensResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    return { ok: false, errors: [`Not JSON — ${e instanceof Error ? e.message : String(e)}`] };
  }
  const docs = Array.isArray(parsed) ? parsed : [parsed];
  const errors: string[] = [];
  for (const [i, doc] of docs.entries()) {
    if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
      errors.push(`Document ${i + 1} is not an object — a DTCG token document is a JSON object of groups and $value leaves`);
    }
  }
  if (errors.length > 0) return { ok: false, errors };

  const trees = docs as Record<string, unknown>[];
  const inventory = tokenInventoryFromJson(trees);
  if (inventory.size === 0) {
    const notDtcg =
      'Not DTCG-shaped: no $value leaves found — tokens must be objects like { "$value": "#dbeafe", "$type": "color" }';
    // Plain token map? (flat name→value leaves, Style-Dictionary `{ value }`
    // maps, nested groups — what Carbon/Fluent/Polaris/Spectrum actually
    // publish.) Offer the mechanical wrap; the user applies it, we never do.
    const wraps = trees.map((t) => wrapPlainTokensAsDtcg(t));
    if (wraps.length > 0 && wraps.every((w) => w !== null)) {
      const wrapped = wraps.map((w) => w!.tree);
      return {
        ok: false,
        errors: [notDtcg],
        plainWrap: {
          text: JSON.stringify(wrapped.length === 1 ? wrapped[0] : wrapped, null, 2) + '\n',
          count: wraps.reduce((n, w) => n + w!.count, 0),
          skipped: wraps.flatMap((w) => w!.skipped),
        },
      };
    }
    return { ok: false, errors: [notDtcg] };
  }

  const merged = mergeTrees(trees);
  const { css, errors: cssErrors } = tokenTreeToCss(merged);
  if (cssErrors.length > 0) return { ok: false, errors: cssErrors };

  const empty: Record<string, unknown> = {};
  return {
    ok: true,
    source: {
      kind: 'user',
      label: `your tokens (pasted, session-only — ${docs.length} document${docs.length === 1 ? '' : 's'})`,
      // One combined, modeless tree in the semantic slot (see adapter note).
      tree: { primitives: empty, semantic: merged, light: empty, dark: empty, brands: {} },
      inventory,
      corpus: tokenCorpusFromJson({ primitives: empty, semantic: merged, light: empty, brandDefault: empty }),
      treesForCode: [merged],
      stylesheets: { base: css, dark: '', brands: '' },
      docCount: docs.length,
    },
  };
}

// ---------------------------------------------------------------------------
// Minted provisional tokens — an ADDITIONAL layer over the base source.
//
// A degraded Figma import (variables endpoint 403) mints `imported.*` leaves
// (core/mint-tokens.ts) and the proposal binds to them. Registering that tree
// here rebinds EVERY consumer — validation inventory, preview stylesheet,
// emitter trees, the code-import token index — so the degraded import renders
// styled at literal fidelity instead of naked. The layer is per-loaded-
// contract: loading anything else clears or replaces it (Playground calls
// setMintedTokens on every load path), and a workspace entry restores its own.
// ---------------------------------------------------------------------------

export interface MintedTokenLayer {
  tree: Record<string, unknown>;
  count: number;
  entries: MintedEntry[];
}

export type { CapturedTokenLayer };

/** A captured native graph owns its selected context; legacy literals retain
 * the existing fallback rule. Explicit user token sources require adjudication. */
function composeCaptured(
  base: TokenSource,
  captured: CapturedTokenLayer | null,
): { source: TokenSource; shadowed: string[] } {
  if (!captured || captured.count === 0) return { source: base, shadowed: [] };
  if (base.kind !== 'repo' && captured.entries.some(e => e.source && base.inventory.has(e.path)))
    throw Error('captured-alias-explicit-source-conflict: reconcile the supplied token source before importing');
  const shadowed = captured.entries.filter((e) => !e.source && base.inventory.has(e.path)).map((e) => e.name);
  const registered = captured.entries.filter((e) => e.source || !base.inventory.has(e.path));
  if (registered.length === 0) return { source: base, shadowed };
  const paths = new Set(registered.map((e) => e.path));
  const tree = treeFromEntries(registered);
  const owned = applyCapturedAliasTrees(base.tree, [tree], base.kind === 'repo');
  const semantic = mergeTrees([owned.semantic as Record<string, unknown>, tree]);
  const composed = { ...owned, semantic };
  const graph = registered.some(e => e.source);
  const trees = [composed.primitives, composed.semantic, composed.light, composed.dark, ...Object.values(composed.brands)];
  return {
    shadowed,
    source: {
      ...base,
      label: `${base.label} + ${registered.length} captured Figma variable${registered.length === 1 ? '' : 's'}`,
      tree: composed,
      inventory: new Set([...base.inventory, ...paths]),
      corpus: graph ? tokenCorpusFromJson({ ...composed, brandDefault: composed.brands.default ?? {} }) : base.corpus,
      treesForCode: graph ? trees : [...base.treesForCode, tree],
      stylesheets: graph ? { base: emitTokensCss(tokensCssLayers(composed)).css, dark: '', brands: '' } : {
        ...base.stylesheets,
        base: `${base.stylesheets.base}\n/* Captured tokens (from your Figma variables) — ${registered.length} registered; repo tokens win on name collision. */\n${mintedTokenCss(tree)}`,
      },
    },
  };
}

/** Compose base + minted into the TokenSource every consumer reads. The
 *  minted tree deep-merges into the semantic slot (its root is `imported` —
 *  no semantic group ever collides by the MINT_NAMESPACE invariant). */
function composeSource(base: TokenSource, minted: MintedTokenLayer | null): TokenSource {
  if (!minted || minted.count === 0) return base;
  // Provisional tokens cannot replace or shadow a captured native identity.
  applyCapturedAliasTrees({ ...base.tree, semantic: minted.tree }, [base.tree.semantic]);
  const semantic = mergeTrees([base.tree.semantic as Record<string, unknown>, minted.tree]);
  return {
    ...base,
    label: `${base.label} + ${minted.count} minted provisional token${minted.count === 1 ? '' : 's'} (imported.*)`,
    tree: { ...base.tree, semantic },
    inventory: new Set([...base.inventory, ...tokenInventoryFromJson([minted.tree])]),
    treesForCode: [...base.treesForCode, minted.tree],
    stylesheets: {
      ...base.stylesheets,
      base: `${base.stylesheets.base}\n/* Minted provisional tokens (imported.*) — literal fidelity, rename against your real tokens. */\n${mintedTokenCss(minted.tree)}`,
    },
  };
}

/** A capture's token layers without retaining another import's active layers. */
export function capturedImportTokens(captured: CapturedTokenLayer | null, minted: MintedTokenLayer | null): TokenSource {
  return composeSource(composeCaptured(repoTokenSource, captured).source, minted);
}

// ---------------------------------------------------------------------------
// The store — module-level, subscribable (useSyncExternalStore-friendly).
// ---------------------------------------------------------------------------

const STORAGE_KEY = 'ds-playground.user-tokens';

let baseSource: TokenSource = repoTokenSource;
let retainedSource: TokenSource | null = null;
let mintedLayer: MintedTokenLayer | null = null;
let capturedLayer: CapturedTokenLayer | null = null;
let capturedShadowed: string[] = [];
let active: TokenSource = repoTokenSource;
const listeners = new Set<() => void>();
const recompose = () => {
  // Layer order: base (repo or user paste) → captured (the designer's real
  // variables; verified graphs own their selected context) → minted (imported.* — its namespace
  // never collides by the MINT_NAMESPACE invariant).
  const withCaptured = composeCaptured(retainedSource ?? baseSource, capturedLayer);
  capturedShadowed = withCaptured.shadowed;
  active = composeSource(withCaptured.source, mintedLayer);
};
const notify = () => listeners.forEach((fn) => fn());

export const activeTokens = (): TokenSource => active;

/** Preserve the host-retained tree's real layer boundaries. This is session
 * display data; selecting it grants no host capture or package authority. */
export function setRetainedTokenTree(input: TokenTreeInput): void {
  const tree = structuredClone(input);
  const trees = [tree.primitives, tree.semantic, tree.light, tree.dark, ...Object.values(tree.brands)] as Record<string, unknown>[];
  // Use the generator's exact layer order, type checks and selectors. A
  // retained tree is not a pasted flat document, and every mode must remain.
  const sheet = emitTokensCss(tokensCssLayers(tree));
  const unavailable = [...sheet.danglingAliases, ...sheet.skippedComposite.map(name => `${name}: unsupported composite token`)];
  if (unavailable.length) throw Error('retained-occurrence-token-css: ' + unavailable.join('; '));
  const source: TokenSource = {
    kind: 'retained', label: 'host-retained occurrence tokens (technical preview, session-only)', tree,
    inventory: tokenInventoryFromJson(trees),
    corpus: tokenCorpusFromJson({ primitives: tree.primitives, semantic: tree.semantic, light: tree.light, brandDefault: tree.brands.default ?? {} }),
    treesForCode: trees, docCount: trees.length,
    stylesheets: { base: sheet.css, dark: '', brands: '' },
  };
  retainedSource = source; mintedLayer = null; capturedLayer = null; recompose(); notify();
}

/** The registered captured-token layer, if any. */
export const activeCapturedTokens = (): CapturedTokenLayer | null => capturedLayer;

/** Captured variable names the BASE source shadows (repo/user value wins) —
 *  recomputed on every recompose; the receipts rail names them. */
export const capturedShadowedNames = (): string[] => capturedShadowed;

/** Register (or clear) the captured-token layer (dump v1.4 `_variables`).
 *  Playground calls this on every load path, exactly like setMintedTokens,
 *  so the layer always belongs to the import on screen. */
export function setCapturedTokens(layer: CapturedTokenLayer | null): void {
  const next = layer && layer.count > 0 ? layer : null;
  if (next === capturedLayer && !retainedSource) return;
  composeSource(composeCaptured(baseSource, next).source, mintedLayer); // Refuse before changing the active session.
  retainedSource = null;
  capturedLayer = next;
  recompose();
  notify();
}

/** The base (repo or user-pasted) source, minted layer excluded — the path
 *  list assist rename suggestions should follow. */
export const baseTokens = (): TokenSource => baseSource;

/** The registered minted layer, if any. */
export const activeMintedTokens = (): MintedTokenLayer | null => mintedLayer;

/** Register (or clear) the minted provisional layer. Playground calls this on
 *  every load path so the layer always belongs to the contract on screen. */
export function setMintedTokens(layer: MintedTokenLayer | null): void {
  const next = layer && layer.count > 0 ? layer : null;
  if (next === mintedLayer && !retainedSource) return;
  composeSource(composeCaptured(baseSource, capturedLayer).source, next);
  retainedSource = null;
  mintedLayer = next;
  recompose();
  notify();
}

/**
 * Move one minted leaf to a semantic path (the per-row Apply of an assist
 * rename). The value travels: the leaf leaves the minted tree and — unless
 * the base source already defines `toPath` (deduplication) — lands in the
 * layer's tree at the new path, so the composed inventory/stylesheet resolve
 * the renamed ref immediately. Returns a NAMED error instead of guessing.
 */
export function applyMintedRename(
  fromPath: string,
  toPath: string,
): { ok: true; deduped: boolean } | { ok: false; error: string } {
  if (!mintedLayer) return { ok: false, error: 'no minted token layer is active' };
  const flat = flattenTokens(mintedLayer.tree);
  const entry = flat.get(fromPath);
  if (!entry) return { ok: false, error: `"${fromPath}" is not a minted leaf in the active layer` };
  if (!/^[a-zA-Z0-9][a-zA-Z0-9.-]*$/.test(toPath) || toPath.endsWith('.')) {
    return { ok: false, error: `"${toPath}" is not a valid dot-separated token path` };
  }
  flat.delete(fromPath);
  const deduped = baseSource.inventory.has(toPath);
  if (!deduped) {
    if (flat.has(toPath)) return { ok: false, error: `"${toPath}" already exists in the minted layer with a different origin` };
    flat.set(toPath, entry);
  }
  // Rebuild the layer's tree from the flat map.
  const tree: Record<string, unknown> = {};
  for (const [path, e] of flat) {
    const segs = path.split('.');
    let node = tree;
    for (const seg of segs.slice(0, -1)) node = (node[seg] ??= {}) as Record<string, unknown>;
    node[segs[segs.length - 1]] = { $value: e.value, $type: e.type };
  }
  const renamed = {
    tree,
    count: flat.size,
    entries: mintedLayer.entries.map((e) =>
      e.ref === `{${fromPath}}` ? { ...e, ref: `{${toPath}}` } : e,
    ),
  };
  try { setMintedTokens(renamed); }
  catch (error) { return { ok: false, error: String(error) }; }
  return { ok: true, deduped };
}

export function subscribeTokens(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** React binding — any component using this re-renders on source changes. */
export function useTokenSource(): TokenSource {
  return useSyncExternalStore(subscribeTokens, activeTokens);
}

export function applyUserTokens(text: string): ApplyTokensResult {
  const result = buildUserTokenSource(text);
  if (result.ok) {
    try { composeSource(composeCaptured(result.source, capturedLayer).source, mintedLayer); }
    catch (error) { return { ok: false, errors: [String(error)] }; }
    retainedSource = null;
    baseSource = result.source;
    recompose();
    try {
      sessionStorage.setItem(STORAGE_KEY, text);
    } catch {
      /* storage full/unavailable — the source still applies, just won't survive reload */
    }
    notify();
  }
  return result;
}

export function resetToRepoTokens(): void {
  composeSource(composeCaptured(repoTokenSource, capturedLayer).source, mintedLayer);
  retainedSource = null;
  baseSource = repoTokenSource;
  recompose();
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
  notify();
}

/** The raw paste, for rehydrating the editor textarea. */
export function storedUserTokensText(): string {
  try {
    return sessionStorage.getItem(STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

/**
 * A starter tree for the Tokens rail — deliberately PARTIAL: it covers every
 * token ds.badge references (with values the repo never shipped, so the swap
 * is visible), and nothing else. Load any other contract against it and the
 * generator refuses by name — the honest-degradation demo in one paste.
 */
export const STARTER_USER_TOKENS = `{
  "color": {
    "$type": "color",
    "feedback": {
      "info": { "background": { "$value": "#fce7f3" }, "foreground": { "$value": "#9d174d" } },
      "success": { "background": { "$value": "#dcfce7" }, "foreground": { "$value": "#166534" } },
      "warning": { "background": { "$value": "#fef3c7" }, "foreground": { "$value": "#92400e" } },
      "danger": { "background": { "$value": "#fee2e2" }, "foreground": { "$value": "#991b1b" } },
      "error": { "background": { "$value": "#fee2e2" }, "foreground": { "$value": "#7f1d1d" } }
    }
  },
  "font": {
    "badge": { "size": { "$type": "dimension", "$value": "11px" } },
    "control": {
      "family": { "$type": "fontFamily", "$value": "Georgia, 'Times New Roman', serif" },
      "weight": { "$type": "fontWeight", "$value": 700 }
    }
  },
  "radius": {
    "pill": { "$type": "dimension", "$value": "999px" },
    "badge": { "$type": "dimension", "$value": "{radius.pill}" }
  },
  "space": {
    "$type": "dimension",
    "inset-x": { "sm": { "$value": "12px" } },
    "inset-y": { "sm": { "$value": "4px" } }
  }
}
`;

// Rehydrate a same-session reload (sessionStorage is per-tab). A paste that
// no longer parses is dropped silently — repo tokens are the fallback.
const stored = storedUserTokensText();
if (stored) {
  const result = buildUserTokenSource(stored);
  if (result.ok) {
    retainedSource = null;
    baseSource = result.source;
    recompose();
  }
}
