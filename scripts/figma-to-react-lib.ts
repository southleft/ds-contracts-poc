/**
 * Figma → React, the shared half: `npm run figma:to-react` (this repository,
 * scripts/figma-to-react.ts) and `ds-contracts figma-to-react` (the installed
 * CLI, packages/cli/src/commands/figma-to-react.ts) both run this module. Only
 * HOW the playground's import engine is loaded differs, so it is injected:
 * the repository loads it under Vite's SSR module loader; the CLI bundle has
 * it built in (packages/cli/vite-glob-plugin.mjs resolves its import.meta.glob
 * and ?raw imports at build time). Nothing here imports Vite.
 *
 * figmaToReact runs the engine on a fresh session and packages the request
 * with the app server's buildReactLibrary: the same engine functions, in the
 * same order, with the same packager as the local app's "Prepare React
 * library". It writes <out>/request.json (the library request the app would
 * POST), <out>/<name>.tgz and <out>/result.json.
 *
 * checkGenerated then CHECKS what it generated (design:consumer:check,
 * receipt and images in <out>/check): each Figma variant is mounted from the
 * installed package, compared with Figma's own image (the unchanged 5% limit,
 * white and black) and content-checked (every text and icon it draws).
 * reportCheck prints one line per variant: PASS, FAIL with the named reasons,
 * or UNVERIFIED when something could not be measured (no FIGMA_TOKEN for
 * Figma's images). Any FAIL exits 1 unless --allow-failures (the package is
 * written either way; the report still says FAIL). Without a Chromium it says
 * NOT CHECKED. A green check is printed only when every variant passed.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import path from 'node:path';
import { buildReactLibrary } from '../playground/server/react-library-build.js';
import { parseLibraryRequest } from '../playground/server/react-library-input.js';
import { applyNativeStrokeCapture } from './native-stroke-capture.js';
import { assertNativeVectorInputPaths, prepareNativeVectorStrokeInput } from './native-vector-stroke-capture.js';
import type { NativeVectorStrokeCapture } from '../core/source-vector-stroke.js';
import { canonicalJson } from '../core/contract-provenance.js';
import { formatVerdictTable, type Verdict, type Verdicts } from './design-consumer-verdict.js';
import { consumerFontManifest, readConsumerFonts, type ConsumerFont } from './design-consumer-fonts.js';
import { fontPreflight } from './font-preflight.js';
import type { Toolchain } from './package-react-library.js';
import type { FontVerticalMetrics } from '../core/profile-conventions.js';
import type { ButtonProfile } from '../core/figma-button-profile.js';

/** A system profile's conventions for one run: sorted, with the sha256 of the profile's bytes. A missing file, non-JSON, a
 *  `conventions` that is not an array of strings, a duplicate and a name the converter does not know are each refused by
 *  a named code. Source-owning roundtrip profiles are refused here. The conventions list is loaded here, not at the top of this file: a check
 *  loads this file (checkGenerated), and a PR that adds a convention then does not change the files a check loads. */
export type ProfileConventions = { conventions: string[]; sha256: string; fontMetrics?: FontVerticalMetrics; figmaButton?: ButtonProfile };
export async function profileConventions(file: string, supplied?: Buffer): Promise<ProfileConventions> {
  if (!supplied && !existsSync(file)) throw Error(`profile-missing: ${file}`);
  const bytes = supplied ?? readFileSync(file); let profile: Record<string, unknown>;
  try { profile = JSON.parse(bytes.toString('utf8')); } catch { throw Error(`profile-not-json: ${file}`); }
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) throw Error(`profile-not-object: ${file}`);
  if ('behavior' in profile || 'codeOnly' in profile || ['source', 'component', 'capture'].every(k => k in profile))
    throw Error('profile-source-ownership-requires-roundtrip: figma-to-react generates new code; use roundtrip for an existing React source');
  const list = profile?.conventions ?? [];
  if (!Array.isArray(list) || list.some((n) => typeof n !== 'string')) throw Error(`profile-conventions-not-array: ${file}`);
  const twice = list.find((n, i) => list.indexOf(n) !== i);
  if (twice !== undefined) throw Error(`profile-convention-duplicate:${twice}`);
  const metrics = (profile as { fontMetrics?: unknown }).fontMetrics;
  if (metrics !== undefined && (typeof metrics !== 'object' || metrics === null || Object.values(metrics).some((m: any) => !(m?.unitsPerEm > 0) || !Number.isFinite(m.ascender) || !(m.descender <= 0))))
    throw Error(`profile-font-metrics-invalid: ${file}`);
  const { conventionSet } = await import('../core/profile-conventions.js');
  const { readButtonProfile } = await import('../core/figma-button-profile.js');
  return { conventions: [...conventionSet(list)].sort(), sha256: createHash('sha256').update(bytes).digest('hex'), ...(metrics ? { fontMetrics: metrics as FontVerticalMetrics } : {}),
    ...('figmaButton' in profile ? { figmaButton: readButtonProfile(profile.figmaButton) } : {}) };
}

export type HeadlessEngine = Pick<typeof import('../playground/src/engine/headless-figma-to-react.js'), 'figmaDumpToLibraryRequest'>;
/** Loads the playground's headless import engine for one run; `close`
 *  releases whatever loaded it. Called after the fresh session is installed. */
export type EngineLoader = () => Promise<{ engine: HeadlessEngine; close?: () => Promise<void> }>;

/** A fresh tab: the playground's session stores persist to sessionStorage. */
export function installSessionStorage() {
  const store = new Map<string, string>();
  (globalThis as { sessionStorage?: unknown }).sessionStorage = {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => { store.set(k, String(v)); },
    removeItem: (k: string) => { store.delete(k); },
    clear: () => store.clear(),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() { return store.size; },
  };
}

/** A Figma URL through the app's own URL import (closure on), token from the
 *  environment only. The mapped dump is kept beside the output. */
export async function dumpFromFigmaUrl(url: string, outDirArg: string) {
  const outDir = path.resolve(outDirArg);
  const token = process.env.FIGMA_TOKEN;
  if (!token) throw Error('figma-to-react-token-missing: set FIGMA_TOKEN (a Figma personal access token with file read access); it is read from the environment only');
  const { importFigmaUrl } = await import('../playground/src/engine/figma-url-import.js');
  const refusals: string[] = [];
  const { dump } = await importFigmaUrl(url, token, { onVariablesUnavailable: (info: { message: string }) => { refusals.push(info.message); } });
  mkdirSync(outDir, { recursive: true });
  writeFileSync(path.join(outDir, 'dump.json'), JSON.stringify(dump, null, 2) + '\n');
  return { dump, refusals };
}

export async function figmaToReact(loadEngine: EngineLoader, dumpPath: string, outDirArg: string, expectRequest?: string, source: 'json' | 'figma' = 'json',
  options: { packageName?: string; toolchain?: Toolchain; fonts?: readonly ConsumerFont[]; nativeVectorStrokeCapture?: NativeVectorStrokeCapture; profile?: ProfileConventions } = {}) {
  // The packager runs npm from inside the package directory, so a relative
  // --out (as the preview page shows: ./out) must be anchored here first.
  const outDir = path.resolve(outDirArg);
  if (options.nativeVectorStrokeCapture) assertNativeVectorInputPaths(outDir, dumpPath, undefined, source);
  const rawDumpText = readFileSync(dumpPath, 'utf8');
  const dump = options.nativeVectorStrokeCapture
    ? prepareNativeVectorStrokeInput(rawDumpText, options.nativeVectorStrokeCapture)
    : JSON.parse(rawDumpText);
  installSessionStorage();
  const { engine, close } = await loadEngine();
  let imported;
  try {
    imported = engine.figmaDumpToLibraryRequest(dump, source, options.profile);
  } finally {
    await close?.();
  }
  mkdirSync(outDir, { recursive: true });
  writeFileSync(path.join(outDir, 'request.json'), JSON.stringify(imported.request, null, 2) + '\n');
  if (expectRequest) {
    const recorded = JSON.parse(readFileSync(expectRequest, 'utf8'));
    if (canonicalJson(recorded) !== canonicalJson(imported.request)) {
      const differ = (['rootId', 'contracts', 'tokens', 'icons'] as const)
        .filter(k => canonicalJson(recorded[k]) !== canonicalJson((imported.request as unknown as Record<string, unknown>)[k]));
      throw Error(`figma-to-react-request-differs: ${differ.join(', ') || 'shape'} (recorded ${expectRequest})`);
    }
  }
  const input = parseLibraryRequest(imported.request);
  // The first argument only names buildReactLibrary's default parent; the
  // parent is given here, so no repository path is involved.
  const library = await buildReactLibrary(outDir, input, path.join(outDir, 'work'),
    {...(options.packageName ? {packageName: options.packageName} : {}), ...(options.toolchain ? {toolchain: options.toolchain} : {}),
      ...(options.fonts?.length ? {fonts: options.fonts} : {})});
  const generatedDir = path.join(path.dirname(library.tarball), 'generated');
  if (!existsSync(generatedDir)) throw Error('figma-to-react-generated-missing: ' + generatedDir);
  const tarball = path.join(outDir, path.basename(library.tarball));
  copyFileSync(library.tarball, tarball);
  const request = imported.request as { rootId: string; contracts: Array<{ id?: unknown; name?: unknown }> };
  const rootIndex = request.contracts.findIndex(c => c.id === request.rootId);
  const component = String(request.contracts[rootIndex]?.name ?? '');
  const result = { setName: imported.setName, rootId: imported.request.rootId, component, proposed: imported.proposed,
    behavior: { owner: imported.buttonDeclaration ?? 'not-supplied', status: 'not-established', equivalence: 'not-asserted' },
    skipped: imported.skipped, packageName: library.name, tarball: path.basename(tarball), tarballSha256: library.tarballSha256,
    requestSha256: createHash('sha256').update(canonicalJson(imported.request)).digest('hex'), notes: imported.notes,
    ...(options.profile ? { profile: { sha256: options.profile.sha256, conventions: options.profile.conventions } } : {}) };
  writeFileSync(path.join(outDir, 'result.json'), JSON.stringify(result, null, 2) + '\n');
  // buildReactLibrary writes contract i of the request to inputs/<i>.contract.json.
  const contractFile = path.join(path.dirname(library.tarball), 'inputs', `${rootIndex}.contract.json`);
  return { ...result, generatedDir, contractFile, outDir };
}
export type FigmaToReactResult = Awaited<ReturnType<typeof figmaToReact>>;

export type CheckOutcome =
  | { status: 'not-checked'; reason: string }
  | { status: Verdict; receipt: string; verdicts: Verdicts };

/** playwright-core as installed beside this module (the repository's, or the
 *  CLI's optional dependency), or why there is none. */
async function playwright(): Promise<{ chromium: typeof import('playwright-core').chromium; version: string } | { missing: string }> {
  try {
    const version = String(createRequire(import.meta.url)('playwright-core/package.json').version);
    const { chromium } = await import('playwright-core');
    return { chromium, version };
  } catch (error) {
    return { missing: `playwright-core is not installed (${(error instanceof Error ? error.message : String(error)).split('\n')[0]}); it is an optional dependency, so install without --omit=optional` };
  }
}

/** THE CHECK ON WHAT WAS JUST GENERATED: design:consumer:check (install in a
 *  clean Vite consumer, mount every Figma variant, compare with Figma's own
 *  images, and the content check) on the package figmaToReact wrote. Needs a
 *  Chromium; without one it says it did not check. The verdict is written into
 *  <out>/result.json under `check`, the receipt and images into <out>/check. */
export async function checkGenerated(r: FigmaToReactResult, dumpPath: string,
  options: { token?: string; chromiumPath?: string; fonts?: string; capture?: string; pinned?: boolean;
    callerInputs?: import('./design-consumer-caller.js').CapturedCallerInputs;
    /** The check itself; injected only by tests. */
    runCheck?: (args: import('./design-consumer-check.js').ConsumerCheckArgs) => Promise<any> } = {}): Promise<CheckOutcome> {
  const fonts = options.fonts ? consumerFontManifest(readConsumerFonts(path.resolve(options.fonts))).fonts.map(({ file: _file, ...face }) => face) : null;
  const pw = await playwright();
  const browser = 'missing' in pw ? null : options.chromiumPath ?? pw.chromium.executablePath();
  let outcome: CheckOutcome;
  if ('missing' in pw) {
    outcome = { status: 'not-checked', reason: `no Chromium for the consumer check: ${pw.missing}` };
  } else if (!browser || !existsSync(browser)) {
    outcome = { status: 'not-checked', reason: `no Chromium for the consumer check (${browser || 'none found'}); install one with: npx playwright-core@${pw.version} install chromium` };
  } else {
    const out = path.join(r.outDir, 'check');
    rmSync(out, { recursive: true, force: true }); // this command's own subdirectory, rewritten each run
    const runCheck = options.runCheck ?? (await import('./design-consumer-check.js')).runConsumerCheck;
    const receipt = await runCheck({ dump: dumpPath, contract: r.contractFile, generated: r.generatedDir, component: r.component, out, token: options.token,
      ...(options.callerInputs?{callerInputs:options.callerInputs}:{}),
      package: { name: r.packageName, tarball: path.join(r.outDir, r.tarball), tarballSha256: r.tarballSha256 },
      ...(options.chromiumPath ? { chromiumPath: options.chromiumPath } : {}),
      ...(options.fonts ? { fonts: path.resolve(options.fonts) } : {}),
      ...(options.capture ? { capture: path.resolve(options.capture) } : {}), ...(options.pinned ? { pinned: true } : {}) });
    outcome = { status: receipt.verdict.verdict, receipt: path.relative(r.outDir, path.join(out, 'receipt.json')), verdicts: receipt.verdict };
  }
  const resultFile = path.join(r.outDir, 'result.json');
  const result = JSON.parse(readFileSync(resultFile, 'utf8'));
  result.check = outcome.status === 'not-checked' ? { ...outcome, fonts } : { status: outcome.status, receipt: outcome.receipt, counts: outcome.verdicts.counts, fonts,
    variants: outcome.verdicts.variants.map(v => ({ key: v.key, figmaName: v.figmaName, verdict: v.verdict, reasons: v.reasons })), setProblems: outcome.verdicts.setProblems };
  writeFileSync(resultFile, JSON.stringify(result, null, 2) + '\n');
  return outcome;
}

/** What the command prints after it packaged: never a green check unless every
 *  variant passed. Returns the lines and the exit code. `label` is how the
 *  command names itself (figma:to-react here, figma-to-react in the CLI). */
export function reportCheck(r: { component: string; setName: string; tarball: string; notes: unknown[] }, out: string, outcome: CheckOutcome,
  allowFailures = false, label = 'figma:to-react'): { lines: string[]; exitCode: number } {
  const tgz = path.join(out, r.tarball), name = r.component || r.setName;
  const notes = `${r.notes.length} proposal note(s) in ${path.join(out, 'result.json')}`;
  const behavior = '  behavior: NOT ESTABLISHED — generated output does not prove authored interactions or accessibility.';
  if (outcome.status === 'not-checked')
    return { exitCode: 0, lines: [`◌ ${label} ${name}: NOT CHECKED — ${outcome.reason}`, `  package: ${tgz} (written, not verified against the design)`, behavior, `  ${notes}`] };
  const { counts, setProblems } = outcome.verdicts, total = outcome.verdicts.variants.length;
  const lines = [behavior, `consumer check (receipt: ${path.join(out, outcome.receipt)}):`, ...formatVerdictTable(outcome.verdicts)];
  if (outcome.status === 'pass') {
    lines.push(`✔ ${label} ${name}: all ${total} variant(s) pass the consumer check → ${tgz}`);
    return { exitCode: 0, lines: [...lines, `  ${notes}`] };
  }
  if (outcome.status === 'unverified') {
    lines.push(`◌ ${label} ${name}: NOT VERIFIED — ${counts.pass} of ${total} variant(s) pass, ${counts.unverified} could not be measured${setProblems.length ? `, ${setProblems.length} set problem(s)` : ''}; nothing failed → ${tgz}`);
    return { exitCode: 0, lines: [...lines, `  ${notes}`] };
  }
  if (outcome.status === 'font-blocked') {
    lines.push(`✖ ${label} ${name}: FONT-BLOCKED — ${counts['font-blocked']} of ${total} variant(s) drew text in a face that was not supplied; fonts are inputs, so this is neither a pass nor a conversion failure → ${tgz}`);
    return { exitCode: 3, lines: [...lines, `  ${notes}`] };
  }
  lines.push(`✖ ${label} ${name}: FAIL — ${counts.fail} of ${total} variant(s) fail${setProblems.length ? `, ${setProblems.length} set problem(s)` : ''}; the package was written but does not match the design → ${tgz}`);
  lines.push(`  ${notes}`);
  if (allowFailures) lines.push('  --allow-failures: exiting 0; the result is still FAIL');
  return { exitCode: allowFailures ? 0 : 1, lines };
}

export interface FigmaToReactRun {
  capturedCallerInputs?: boolean;
  callerInputs?: import('./design-consumer-caller.js').CapturedCallerInputs;
  dump?: string; url?: string; out: string; name?: string; expectRequest?: string; fonts?: string; nativeStrokes?: string; allowFailures?: boolean;
  /** The Sync Runner's <set>.capture.json: reference images for the check instead of Figma's REST exports. */
  capture?: string;
  /** Paint the check in the Storybook reader's pinned image (design:consumer:check --pinned). */
  pinned?: boolean;
  /** A system profile: its `conventions` switch on the engine rules it names (core/profile-conventions.ts). */
  profile?: string;
  /** A directory of the user's own library that receives the generated sources once the run exits 0 (writeInto). */
  into?: string;
  /** Require a measured pass before success or copying into a library. */
  requirePass?: boolean;
}

/** --into: the generated sources (each <Name>/ folder, the root index.ts and tokens.css) copied into a directory of the
 *  user's library. Every file is compared before any is written: a path that holds other bytes, or is not a file, is
 *  refused by name and nothing is written; a file with the same bytes is left as it is. */
export function writeInto(generatedDir: string, into: string): { dir: string; written: string[]; unchanged: string[] } {
  const dir = path.resolve(into), files: string[] = [];
  const walk = (rel: string): void => {
    for (const entry of readdirSync(path.join(generatedDir, rel), { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) {
      const child = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(child); else files.push(child);
    }
  };
  walk('');
  const written: string[] = [], unchanged: string[] = [], conflicts: string[] = [];
  for (const rel of files) {
    const target = path.join(dir, rel);
    if (!existsSync(target)) written.push(rel);
    else if (statSync(target).isFile() && readFileSync(target).equals(readFileSync(path.join(generatedDir, rel)))) unchanged.push(rel);
    else conflicts.push(rel);
  }
  if (conflicts.length) throw Error(`figma-to-react-into-conflict: ${conflicts.length} path(s) in ${dir} hold other content and were not overwritten: `
    + `${conflicts.join(', ')}; nothing was written`);
  for (const rel of written) {
    mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    copyFileSync(path.join(generatedDir, rel), path.join(dir, rel));
  }
  return { dir, written, unchanged };
}

/** The whole command after its flags are read, for both shells: fetch (with
 *  --url), package, check, report. Returns the exit code. */
export async function runFigmaToReact(run: FigmaToReactRun, deps: { loadEngine: EngineLoader; toolchain?: Toolchain; label: string;
  log?: (line: string) => void; error?: (line: string) => void }): Promise<number> {
  const log = deps.log ?? ((line: string) => console.log(line)), error = deps.error ?? ((line: string) => console.error(line));
  if(run.capturedCallerInputs&&!run.callerInputs)throw Error('figma-session-import-caller-inputs-not-bound');
  const profile = run.profile ? await profileConventions(run.profile) : undefined;   // read and refused before any fetch
  if (run.into && existsSync(run.into) && !statSync(run.into).isDirectory()) throw Error(`figma-to-react-into-not-a-directory: ${run.into}`);
  // Both command entrypoints authenticate the manifest before fetching or writing.
  const faces = run.fonts ? readConsumerFonts(path.resolve(run.fonts)) : [];
  if (run.capture && !existsSync(run.capture)) throw Error(`capture-file-missing: ${run.capture}`);
  if (run.fonts) {
    log(`fonts: ${faces.length} face(s) from ${run.fonts} (${[...new Set(faces.map(f => f.family))].join(', ')})`);
  }
  let dumpPath = run.dump!, source: 'json' | 'figma' = 'json';
  // Read only the new kind before a URL fetch can write <out>/dump.json.
  const suppliedReceipt = run.nativeStrokes ? JSON.parse(readFileSync(run.nativeStrokes, 'utf8')) : undefined;
  if (suppliedReceipt?.kind === 'native-vector-stroke-capture')
    assertNativeVectorInputPaths(run.out, run.dump, run.nativeStrokes);
  if (run.url) {
    const fetched = await dumpFromFigmaUrl(run.url, run.out);
    for (const r of fetched.refusals) error('variables: ' + r);
    dumpPath = path.join(run.out, 'dump.json'); source = 'figma';
  }
  // Fonts are inputs (AGENTS.md rule 9): a face the design draws and no manifest
  // supplies is refused by name before anything is packaged or checked.
  const preflight = fontPreflight(JSON.parse(readFileSync(dumpPath, 'utf8')), faces);
  if (preflight.missing.length) {
    mkdirSync(run.out, { recursive: true });
    writeFileSync(path.join(run.out, 'font-preflight.json'), JSON.stringify({ version: 1, ...preflight,
      supplied: faces.map(({ family, weight, style }) => ({ family, weight, style })) }, null, 2) + '\n');
    for (const f of preflight.missing)
      error(`✖ font-preflight: ${f.family} ${f.weight} ${f.style} is not supplied (${f.variants.length} variant(s), first ${f.variants[0]})`);
    error(`  Fonts are inputs: supply every face the design draws with --fonts <manifest.json>. Nothing was packaged or checked; see ${path.join(run.out, 'font-preflight.json')}.`);
    return 3;
  }
  if (preflight.required.length) log(`font preflight: ${preflight.required.length} face(s) drawn, all supplied`);
  let nativeVectorStrokeCapture: NativeVectorStrokeCapture | undefined;
  if (run.nativeStrokes) {
    const receipt=suppliedReceipt?.kind === 'native-vector-stroke-capture'
      ? suppliedReceipt : JSON.parse(readFileSync(run.nativeStrokes,'utf8'));
    if (receipt?.kind === 'native-vector-stroke-capture') {
      prepareNativeVectorStrokeInput(readFileSync(dumpPath, 'utf8'), receipt);
      const target = path.join(run.out, 'native-vector-stroke-receipt.json');
      if ([dumpPath, run.nativeStrokes].some(source => path.resolve(source) === path.resolve(target)))
        throw Error('native-vector-stroke-supplement-output-conflicts-with-input');
      nativeVectorStrokeCapture = receipt;
      mkdirSync(run.out, {recursive: true});
      writeFileSync(target, JSON.stringify(receipt, null, 2) + '\n');
      log(`native vector stroke observation: ${receipt.occurrences.length} source-matched occurrence(s); original checker source retained`);
    } else if (receipt?.kind === 'native-stroke-capture') {
    const enriched=applyNativeStrokeCapture(JSON.parse(readFileSync(dumpPath,'utf8')),receipt);
    const target=path.join(run.out,'native-stroke-dump.json');
    if(path.resolve(target)===path.resolve(dumpPath))throw Error('native-stroke-supplement-output-conflicts-with-source');
    mkdirSync(run.out,{recursive:true});
    writeFileSync(target,JSON.stringify(enriched,null,2)+'\n');
    writeFileSync(path.join(run.out,'native-stroke-receipt.json'),JSON.stringify(receipt,null,2)+'\n');
    dumpPath=target;
    log(`native stroke supplement: ${receipt.records.length} source-matched observation(s); provenance retained`);
    } else if (!receipt || typeof receipt !== 'object' || Array.isArray(receipt) || typeof receipt.kind !== 'string')
      throw Error('native-stroke-supplement-receipt-invalid');
    else throw Error('native-stroke-supplement-receipt-kind-unsupported');
  }
  const r = await figmaToReact(deps.loadEngine, dumpPath, run.out, run.expectRequest, source,
    { ...(run.name ? { packageName: run.name } : {}), ...(profile ? { profile } : {}), ...(deps.toolchain ? { toolchain: deps.toolchain } : {}),
      ...(faces.length ? { fonts: faces } : {}),
      ...(nativeVectorStrokeCapture ? {nativeVectorStrokeCapture} : {}) });
  log(`packaged ${r.component || r.setName} → ${path.join(run.out, r.tarball)} (sha256 ${r.tarballSha256.slice(0, 12)})`);
  if (r.skipped.length) log(`  not proposed: ${r.skipped.map((s: { setName: string; reason: string }) => `${s.setName} (${s.reason})`).join('; ')}`);
  log(`checking ${r.component} in a clean consumer (npm install, vite build, Chromium, Figma images; duration depends on variant count)…`);
  const outcome = await checkGenerated(r, dumpPath, { ...(run.callerInputs?{callerInputs:run.callerInputs}:{}), token: process.env.FIGMA_TOKEN || undefined, ...(run.fonts ? { fonts: run.fonts } : {}),
    ...(run.capture ? { capture: run.capture } : {}), ...(run.pinned ? { pinned: true } : {}) });
  const report = reportCheck(r, run.out, outcome, run.allowFailures === true, deps.label);
  for (const line of report.lines) log(line);
  const exitCode = run.requirePass && outcome.status !== 'pass' ? outcome.status === 'font-blocked' ? 3 : 1 : report.exitCode;
  if (run.requirePass && exitCode !== 0) error('Verification required: no library files were copied.');
  if (exitCode === 0) log(`  install: npm install ${path.resolve(run.out, r.tarball)}`);
  if (exitCode === 0 && run.into) {
    const into = writeInto(r.generatedDir, run.into);
    log(`  into ${into.dir}: ${into.written.length} file(s) written, ${into.unchanged.length} unchanged`);
  }
  return exitCode;
}
