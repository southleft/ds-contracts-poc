/**
 * `ds-contracts figma-to-react` — its flags, its refusals by name, and one run
 * of the command through the shared library (scripts/figma-to-react-lib.ts).
 * The run loads the engine through Vite here, because under tsx the engine's
 * import.meta.glob is not resolved; the built CLI's bundled engine is proven
 * by `npm run cli:figma-to-react:smoke:check` (packed, installed, compared
 * with the benchmark pin) and by vite-glob-plugin.test.ts.
 */
import { test } from 'node:test';
import { request as httpRequest } from 'node:http';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import { CliUsageError } from '../src/lib.js';
import { createReviewServer, serveReview } from '../src/review-server.js';
import { reviewCommand } from '../src/commands/review.js';
import { verifyReviewCommand } from '../src/commands/review-verify.js';
import { canonicalJson } from '../../../core/contract-provenance.js';
import { parseComponentReview } from '../../../playground/src/pages/component-review-input.js';
import { figmaToReactCommand, nodeSupported, parseFigmaToReactArgs } from '../src/commands/figma-to-react.js';
import { viteEngine } from '../../../scripts/figma-to-react.js';
import { writeInto } from '../../../scripts/figma-to-react-lib.js';
import { faceOf, fontPreflight } from '../../../scripts/font-preflight.js';
import type { DumpSet } from '../../../extract/figma/types.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const dump = path.join(repoRoot, 'benchmark', 'inputs', 'altitude-badge', 'dump.json');
const supported = { platform: 'linux', node: 'v20.19.4' };

test('portable review server restricts access and rejects host occurrence lookups', async t => {
  const root = mkdtempSync(path.join(tmpdir(), 'review-server-'));
  const { server } = createReviewServer(root, { js: Buffer.from('review script'), css: Buffer.from('review style') });
  t.after(async () => { await new Promise<void>(resolve => server.close(() => resolve())); rmSync(root, { recursive: true, force: true }); });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address(); assert.ok(address && typeof address === 'object');
  const url = `http://127.0.0.1:${address.port}`;
  assert.match(await (await fetch(url)).text(), /Component comparison/);
  assert.equal(await (await fetch(url + '/review.js')).text(), 'review script');
  assert.match((await fetch(url + '/review.css')).headers.get('content-type')!, /text\/css/);
  for (const route of ['/package.json', '/api/run', '/review.js?file=secret', '/api/react-library/download/not-a-digest'])
    assert.equal((await fetch(url + route)).status, 404);
  for (const headers of [{ host: 'evil.example' }, { origin: 'https://evil.example' }, { 'sec-fetch-site': 'cross-site' }])
    assert.equal(await new Promise<number | undefined>((resolve, reject) => {
      const request = httpRequest(url, { headers }, response => { response.resume(); resolve(response.statusCode); });
      request.on('error', reject); request.end();
    }), 403, JSON.stringify(headers));
  const post = (body: string, type = 'application/json') => fetch(url + '/api/react-library', { method: 'POST', headers: { 'content-type': type }, body });
  assert.equal((await post('{}', 'text/plain')).status, 415);
  assert.equal((await post('x'.repeat(5 * 1024 * 1024 + 1))).status, 413);
  assert.equal((await post('{')).status, 400);
  const occurrence = await post(JSON.stringify({ kind: 'resolve-caller-occurrence', occurrence: { fileKey: 'fixture', nodeId: '1:2', canonicalJsonSha256: 'a'.repeat(64) } }));
  assert.equal(occurrence.status, 400); assert.match(await occurrence.text(), /review-retained-occurrence-unsupported/);
  assert.deepEqual(readdirSync(root), []);
  for (const port of ['-1', '65536', 'not-a-port']) await assert.rejects(serveReview(['--port', port]), /review serve/);
});

test('portable review shutdown drains a build whose browser disconnected', { timeout: 10_000 }, async t => {
  const work = mkdtempSync(path.join(tmpdir(), 'review-drain-'));
  let release!: () => void, started!: () => void;
  const hold = new Promise<void>(resolve => { release = resolve; }), began = new Promise<void>(resolve => { started = resolve; });
  const { server, settled } = createReviewServer(work, { js: Buffer.alloc(0), css: Buffer.alloc(0) }, async () => {
    started(); await hold; throw Error('controlled build completion');
  });
  t.after(() => { release(); server.closeAllConnections(); server.close(); rmSync(work, { recursive: true, force: true }); });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address(); assert.ok(address && typeof address === 'object');
  const root = { id: 'test.control', name: 'Control', version: '1.0.0', status: 'draft', description: 'Drain fixture',
    semantics: { element: 'span' }, props: [], states: [], anatomy: { root: { text: 'Review' } }, a11y: {}, bindings: { figma: { anchors: { fileKey: 'fixture', nodeId: '1:2', componentSetKey: null } }, code: { anchors: { importPath: './Control', export: 'Control' } } } };
  const request = httpRequest(`http://127.0.0.1:${address.port}/api/react-library`, { method: 'POST', headers: { 'content-type': 'application/json' } });
  request.on('error', () => {});
  request.end(JSON.stringify({ rootId: root.id, contracts: [root], tokens: { primitives: {}, semantic: {}, light: {}, dark: {}, brands: {} }, icons: [] }));
  await began; request.destroy();
  await new Promise<void>(resolve => server.close(() => resolve()));
  let drained = false; const draining = settled().then(() => { drained = true; });
  await new Promise<void>(resolve => setImmediate(resolve)); assert.equal(drained, false);
  release(); await draining; assert.equal(drained, true);
});

test('portable review exports deterministic inputs and notices; refuses tampering without changing prior files', async t => {
  const work = mkdtempSync(path.join(tmpdir(), 'cli-review-'));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const fontFile = fontManifest(t, 'Public Sans', 'public-sans/PublicSans-VariableFont_wght.ttf');
  const manifest = JSON.parse(readFileSync(fontFile, 'utf8'));
  const notice = Buffer.from('Supplied font notice\n'), hash = (v: Buffer | string) => createHash('sha256').update(v).digest('hex');
  writeFileSync(path.join(path.dirname(fontFile), 'notice.txt'), notice);
  manifest.fonts[0].license = { file: 'notice.txt', sha256: hash(notice) };
  writeFileSync(fontFile, JSON.stringify(manifest));
  const root = { id: 'test.control', name: 'Control', version: '1.0.0', status: 'draft', description: 'Review fixture',
    semantics: { element: 'span' }, props: [], states: [], anatomy: { root: { text: 'Review' } }, a11y: {},
    bindings: { figma: { anchors: { fileKey: 'fixture', nodeId: '1:2', componentSetKey: null } }, code: { anchors: { importPath: './Control', export: 'Control' } } } };
  const request = { rootId: root.id, contracts: [root], tokens: { primitives: {}, semantic: {}, light: {}, dark: {}, brands: {} }, icons: [] };
  const capture = { kind: 'ds-contracts-plugin-capture', version: 2, fileKey: 'fixture', nodeId: '1:2',
    variants: [{ nodeId: '1:3', name: 'Default', box: { png: PNG.sync.write(new PNG({ width: 1, height: 1 })).toString('base64'), bounds: { width: 1, height: 1 } } }],
    fonts: [{ family: 'Public Sans', weight: 400, style: 'Regular', available: true }] };
  const archive = Buffer.from('opaque archive bytes; the exporter authenticates but never executes them');
  const face = manifest.fonts[0];
  const result = { rootId: root.id, component: root.name, tarball: 'control.tgz', requestSha256: hash(canonicalJson(request)),
    tarballSha256: hash(archive), check: { status: 'fail', fonts: [{ family: face.family, weight: face.weight, style: face.style, sha256: face.sha256 }] } };
  const write = (name: string, value: unknown) => writeFileSync(path.join(work, name), JSON.stringify(value));
  write('request.json', request); write('result.json', result); write('capture.json', capture); writeFileSync(path.join(work, 'control.tgz'), archive);
  const args = (name: string) => ['--prepared', work, '--capture', path.join(work, 'capture.json'), '--fonts', fontFile, '--out', path.join(work, name)];
  assert.equal(reviewCommand(args('first.json')), 0); reviewCommand(args('second.json'));
  const bytes = readFileSync(path.join(work, 'first.json'));
  assert.deepEqual(bytes, readFileSync(path.join(work, 'second.json')));
  const review = JSON.parse(bytes.toString()); parseComponentReview(review);
  assert.equal(review.source.checkStatus, 'fail'); assert.equal(review.source.captureSha256, hash(JSON.stringify(capture)));
  assert.equal(review.source.fontLinkage, 'matches-prepared-result');
  assert.equal(review.source.profile, null);
  const recordedNotice = { ...result.check.fonts[0], license: { file: hash(notice) + '.txt', sha256: hash(notice) } };
  write('result.json', { ...result, check: { ...result.check, fonts: [recordedNotice] } });
  reviewCommand(args('recorded-notice.json'));
  assert.deepEqual(Buffer.from(JSON.parse(readFileSync(path.join(work,'recorded-notice.json'),'utf8')).fonts[0].license.dataBase64,'base64'),notice);
  writeFileSync(fontFile,JSON.stringify({...manifest,fonts:manifest.fonts.map(({license,...font}:any)=>font)}));
  assert.throws(() => reviewCommand(args('bad.json')), /prepared-font-license-mismatch/);
  writeFileSync(fontFile,JSON.stringify(manifest));
  write('result.json', { ...result, check: { ...result.check, fonts: [{ ...recordedNotice, license: { ...recordedNotice.license, sha256:'0'.repeat(64) } }] } });
  assert.throws(() => reviewCommand(args('bad.json')), /prepared-font-license-mismatch/);
  write('result.json',result);
  const profile = { sha256: 'a'.repeat(64), conventions: ['native-token-lineage'] };
  write('result.json', { ...result, profile }); reviewCommand(args('profile.json'));
  assert.deepEqual(JSON.parse(readFileSync(path.join(work, 'profile.json'), 'utf8')).source.profile, profile);
  write('result.json', { ...result, profile: { ...profile, conventions: ['unknown-convention'] } });
  assert.throws(() => reviewCommand(args('bad.json')), /convention/);
  write('result.json', result);
  assert.deepEqual(Buffer.from(review.fonts[0].license.dataBase64, 'base64'), notice);
  assert.ok(!bytes.includes(Buffer.from(work)) && !bytes.includes(Buffer.from(fontFile)));
  assert.throws(() => reviewCommand(args('first.json')), /EEXIST/); assert.deepEqual(readFileSync(path.join(work, 'first.json')), bytes);
  for (const status of ['pass', 'unverified', 'not-checked', 'font-blocked']) {
    write('result.json', { ...result, check: { ...result.check, status } }); reviewCommand(args(status + '.json'));
    assert.equal(JSON.parse(readFileSync(path.join(work, status + '.json'), 'utf8')).source.checkStatus, status);
  }
  write('result.json', result);
  write('request.json', { ...request, rootId: 'changed' }); assert.throws(() => reviewCommand(args('bad.json')), /request-digest/); write('request.json', request);
  writeFileSync(path.join(work, 'control.tgz'), 'changed'); assert.throws(() => reviewCommand(args('bad.json')), /archive-digest/); writeFileSync(path.join(work, 'control.tgz'), archive);
  write('capture.json', { ...capture, nodeId: 'wrong' }); assert.throws(() => reviewCommand(args('bad.json')), /Figma root/);
  write('capture.json', { ...capture, unused: 'x'.repeat(5 * 1024 * 1024) }); assert.throws(() => reviewCommand(args('bad.json')), /input-size/);
  write('capture.json', { ...capture, unused: 'x'.repeat(5 * 1024 * 1024 - 8192) }); assert.throws(() => reviewCommand(args('bad.json')), /exceeds-5mb/);
  write('capture.json', { ...capture, variants: [{ ...capture.variants[0], box: { ...capture.variants[0].box, png: 'AA==' } }] });
  assert.throws(() => reviewCommand(args('bad.json')), /not a PNG/);
  write('capture.json', { ...capture, variants: [{ ...capture.variants[0], box: { ...capture.variants[0].box, bounds: { width: 2, height: 1 } } }] });
  assert.throws(() => reviewCommand(args('bad.json')), /image-dimensions/);
  write('capture.json', { ...capture, variants: [{ ...capture.variants[0], box: { ...capture.variants[0].box, png: Buffer.from('\x89PNG\r\n\x1a\n', 'latin1').toString('base64') } }] });
  assert.throws(() => reviewCommand(args('bad.json')), /image-invalid/);
  write('capture.json', capture); write('result.json', { ...result, tarball: '../control.tgz' }); assert.throws(() => reviewCommand(args('bad.json')), /archive-name/);
  write('result.json', { ...result, check: { ...result.check, fonts: [] } }); assert.throws(() => reviewCommand(args('bad.json')), /prepared-fonts/);
  write('result.json', result); manifest.fonts[0].sha256 = '0'.repeat(64); writeFileSync(fontFile, JSON.stringify(manifest));
  assert.throws(() => reviewCommand(args('bad.json')), /sha256-mismatch/);
  assert.equal(existsSync(path.join(work, 'bad.json')), false);
  assert.throws(() => reviewCommand(['--prepared', work]), /review --prepared/);
  write('capture.json', { ...capture, fonts: [] }); write('result.json', { ...result, check: undefined });
  reviewCommand(['--prepared', work, '--capture', path.join(work, 'capture.json'), '--out', path.join(work, 'fontless.json')]);
  const fontless = JSON.parse(readFileSync(path.join(work, 'fontless.json'), 'utf8'));
  assert.deepEqual(fontless.fonts, []); assert.equal(fontless.source.checkStatus, 'not-recorded'); parseComponentReview(fontless);
  const checkOut = path.join(work, 'verified'), checkArgs = ['--review', path.join(work, 'fontless.json'), '--dump', path.join(work, 'dump.json'), '--out', checkOut];
  await assert.rejects(verifyReviewCommand([]), /review verify/);
  write('dump.json', { _provenance: { fileKey: 'wrong' } });
  await assert.rejects(verifyReviewCommand(checkArgs), /dump-capture-mismatch/); assert.equal(existsSync(checkOut), false);
  write('dump.json', { _provenance: { fileKey: 'fixture' }, Control: { setName: 'Control', nodeId: '1:2', variants: [{ nodeId: '1:3', name: 'Wrong' }] } });
  await assert.rejects(verifyReviewCommand(checkArgs), /dump-capture-mismatch/); assert.equal(existsSync(checkOut), false);
  write('dump.json', { _provenance: { fileKey: 'fixture' }, Control: { setName: 'Control', nodeId: '1:2', variants: [{ nodeId: '1:3', name: 'Default' }] } });
  const legacy = structuredClone(fontless); delete legacy.source.profile; write('fontless.json', legacy);
  await assert.rejects(verifyReviewCommand(checkArgs), /profile-not-recorded/); assert.equal(existsSync(checkOut), false);
  delete legacy.source; write('fontless.json', legacy);
  await assert.rejects(verifyReviewCommand(checkArgs), /profile-not-recorded/); assert.equal(existsSync(checkOut), false);
  write('fontless.json', fontless);
  const matchingDump = JSON.parse(readFileSync(path.join(work, 'dump.json'), 'utf8'));
  write('dump.json', { ...matchingDump, _provenance: { fileKey: 'fixture', closure: { rule: 'follow-instances', cap: 64,
    requested: [], pulled: [{ nodeId: '2:1', name: 'AbsentChild', type: 'COMPONENT' }], unresolved: [], cycles: [] } } });
  await assert.rejects(verifyReviewCommand(checkArgs), /FIGMA_CAPTURE_CLOSURE_INCOMPLETE/); assert.equal(existsSync(checkOut), false);
  write('dump.json', matchingDump);
  write('fontless.json', fontless); mkdirSync(checkOut); writeFileSync(path.join(checkOut, 'keep'), 'existing output');
  await assert.rejects(verifyReviewCommand(checkArgs), /EEXIST/); assert.equal(readFileSync(path.join(checkOut, 'keep'), 'utf8'), 'existing output');
  const fontOut = path.join(work, 'font-blocked');
  write('dump.json', { _provenance: { fileKey: 'fixture' }, Control: { setName: 'Control', nodeId: '1:2',
    variants: [{ nodeId: '1:3', name: 'Default', text: { fontFamily: 'Absent Face', fontStyle: 'Regular' } }] } });
  assert.equal(await verifyReviewCommand([...checkArgs.slice(0, -1), fontOut]), 3);
  assert.deepEqual(readdirSync(fontOut), ['font-preflight.json']);
  assert.equal(JSON.parse(readFileSync(path.join(fontOut, 'font-preflight.json'), 'utf8')).missing[0].family, 'Absent Face');
});

function nativeScopeSet(name: string, nodeId: string): DumpSet {
  const marker = `source-native:12345678-1234-4234-8234-123456789abc:scope.${name.toLowerCase()}`;
  return { setName: `${name} (${marker})`, contractId: marker, type: 'COMPONENT_SET', nodeId, key: `key-${nodeId}`,
    semantics: { element: 'div' }, propertyDefinitions: { Color: { type: 'VARIANT', defaultValue: 'Info', variantOptions: ['Info'] } },
    variants: [{ name: 'Color=Info', type: 'COMPONENT', nodeId: `${nodeId}:1`, componentKey: `variant-${nodeId}`,
      variantProperties: { Color: 'Info' }, fixedSize: { width: 24, height: 24 } }] };
}

test('captured family scope separates demo and prior contracts without relaxing native name collisions', async () => {
  const loaded = await viteEngine();
  try {
    const run = loaded.engine.figmaDumpToLibraryRequest;
    const isolated = { conventions: ['native-operation-public-names', 'captured-family-contract-scope'] };
    const legacy = { conventions: ['native-operation-public-names'] };
    const dump = (...sets: DumpSet[]) => Object.fromEntries(sets.map(s => [s.setName, s]));
    const checkbox = nativeScopeSet('Checkbox', '10:1');
    assert.throws(() => run(dump(checkbox), 'json', legacy), /NATIVE_PUBLIC_NAME_COLLISION/);
    const first = run(dump(checkbox), 'json', isolated);
    assert.equal((first.request.contracts[0] as { name: string }).name, 'Checkbox');
    assert.notEqual(first.request.rootId, 'ds.checkbox');
    const duplicate = { ...nativeScopeSet('Checkbox', '20:1'), setName: 'Checkbox', contractId: undefined };
    for (const sets of [[checkbox, duplicate], [duplicate, checkbox]]) {
      assert.throws(() => run(dump(...sets), 'json', isolated), /NATIVE_PUBLIC_NAME_COLLISION/);
    }
    run(dump(nativeScopeSet('Prior', '30:1')), 'json', legacy);
    const prior = nativeScopeSet('Prior', '40:1');
    assert.throws(() => run(dump(prior), 'json', legacy), /NATIVE_PUBLIC_NAME_COLLISION/);
    assert.equal((run(dump(prior), 'json', isolated).request.contracts[0] as { name: string }).name, 'Prior');
    assert.deepEqual(run(dump(checkbox), 'json', isolated).request, first.request);
    // Isolated imports do not claim names in the existing workspace.
    run(dump(nativeScopeSet('Transient', '50:1')), 'json', isolated);
    assert.doesNotThrow(() => run(dump(nativeScopeSet('Transient', '60:1')), 'json', legacy));
  } finally { await loaded.close(); }
});

test('captured family scope retains the selected root, actual dependencies and their own token layers', async () => {
  const loaded = await viteEngine();
  try {
    const run = loaded.engine.figmaDumpToLibraryRequest;
    const options = { conventions: ['native-operation-public-names', 'captured-family-contract-scope'] };
    const child = nativeScopeSet('Mark', '70:1'), parent = nativeScopeSet('Control', '80:1');
    child.variants[0].fill = { hex: '#123457' };
    parent.variants[0].fill = { var: 'scope/canvas/color', hex: '#234568' };
    parent.variants[0].children = [{ name: 'mark', type: 'INSTANCE', instanceOf: child.setName,
      instanceSetKey: child.key, instanceKey: child.variants[0].componentKey }];
    const claim = (s: DumpSet) => ({ nodeId: s.nodeId, name: s.setName, type: s.type });
    const dump = { [child.setName]: child, [parent.setName]: parent,
      _variables: { 'scope/canvas/color': { type: 'COLOR', value: '#234568' } }, _provenance: {
      fileKey: 'scope-file', closure: { rule: 'follow-instances', cap: 64, requested: [claim(parent)],
        pulled: [claim(child)], unresolved: [], cycles: [] } } };
    const first = run(dump, 'json', options);
    assert.equal(first.setName, parent.setName);
    assert.deepEqual(first.request.contracts.map(c => (c as { name: string }).name), ['Control', 'Mark']);
    const mark = first.request.contracts[1] as { id: string; anatomy: { root: { tokens: Record<string, string> } } };
    const ref = mark.anatomy.root.tokens['background-color'];
    assert.equal(ref, `{imported.${mark.id.slice(3)}.root.background-color}`);
    const token = ref.slice(1, -1).split('.').reduce((node: any, key) => node[key], (first.request.tokens as any).semantic);
    assert.equal(token.$value, '#123457');
    assert.equal((first.request.tokens as any).semantic.scope.canvas.color.$value, '#234568');
    assert.equal((first.request.contracts[0] as any).anatomy.root.parts.mark.component.id, mark.id);
    const unrelated = nativeScopeSet('Unrelated', '90:1');
    run({ [unrelated.setName]: unrelated, _variables: { 'scope/canvas/color': { type: 'COLOR', value: '#ABCDEF' } } }, 'json', { conventions: ['native-operation-public-names'] });
    const missing = structuredClone(dump); delete missing[child.setName];
    assert.throws(() => run(missing, 'json', options), /FIGMA_CAPTURE_CLOSURE_INCOMPLETE/);
    assert.deepEqual(run(dump, 'json', options).request, first.request);
    run({ [child.setName]: child }, 'json', { conventions: ['native-operation-public-names'] });
    const partial = run({ [parent.setName]: parent, _variables: dump._variables }, 'json', options);
    const stub = partial.request.contracts[1] as { description: string; anatomy: unknown };
    assert.match(stub.description, /^STUB contract auto-proposed/);
    assert.notDeepEqual(stub.anatomy, mark.anatomy, 'a prior child must not complete this capture');
    assert.deepEqual(run(dump, 'json', options).request, first.request);
    const { _provenance, ...withoutClosure } = dump;
    assert.equal(run(withoutClosure, 'json', options).setName, child.setName);
  } finally { await loaded.close(); }
});

test('importing the CLI command leaves optional Playwright uninitialized until browser configuration', () => {
  const command = new URL('../src/commands/figma-to-react.ts', import.meta.url).href;
  const probe = `import assert from 'node:assert/strict';
    import { createRequire } from 'node:module';
    import path from 'node:path';
    await import(${JSON.stringify(command)});
    const require = createRequire(import.meta.url);
    assert.equal(Object.keys(require.cache).some(file => file.includes(path.sep + 'playwright-core' + path.sep)), false,
      'ordinary CLI packaging must not initialize the host-only browser dependency');`;
  const run = spawnSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', probe],
    { cwd: repoRoot, encoding: 'utf8', timeout: 15000 });
  assert.equal(run.status, 0, run.stderr || run.stdout);
});

test('flags: exactly one of --url and --dump, and --out', () => {
  assert.throws(()=>parseFigmaToReactArgs(['--dump','d','--out','o','--require-pass','--allow-failures']),/conflicts/);
  assert.throws(()=>parseFigmaToReactArgs(['--dump','d','--out','o','--from-session','s']),/needs --dump, --capture and --profile/);
  assert.equal(parseFigmaToReactArgs(['--dump','d','--out','o','--capture','c','--profile','p','--from-session','s','--require-pass']).fromSession,'s');
  assert.deepEqual(parseFigmaToReactArgs(['--dump', 'd.json', '--out', 'o']), { dump: 'd.json', out: 'o', name: undefined, allowFailures: false });
  assert.deepEqual(parseFigmaToReactArgs(['--url', 'https://www.figma.com/design/x', '--out', 'o', '--name', '@acme/badge', '--allow-failures']),
    { url: 'https://www.figma.com/design/x', out: 'o', name: '@acme/badge', allowFailures: true });
  assert.throws(() => parseFigmaToReactArgs(['--out', 'o']), (e: unknown) => e instanceof CliUsageError && /exactly one of --url or --dump/.test(e.message));
  assert.throws(() => parseFigmaToReactArgs(['--dump', 'd', '--url', 'u', '--out', 'o']), /exactly one of --url or --dump/);
  assert.throws(() => parseFigmaToReactArgs(['--dump', 'd']), /needs --out <dir>/);
  assert.throws(() => parseFigmaToReactArgs(['d.json', '--out', 'o']), /no positional arguments/);
  assert.throws(() => parseFigmaToReactArgs(['--dump', 'd', '--out', 'o', '--expect-request', 'r.json']), /Unknown flag "--expect-request"/);
  assert.equal(parseFigmaToReactArgs(['--dump', 'd', '--out', 'o', '--fonts', 'fonts.json']).fonts, 'fonts.json');
  assert.throws(() => parseFigmaToReactArgs(['--dump', 'd', '--out', 'o', '--fonts']), /--fonts/);
  assert.deepEqual(parseFigmaToReactArgs(['--dump', 'd', '--out', 'o', '--profile', 'p.json', '--into', 'src/components']),
    { dump: 'd', out: 'o', name: undefined, profile: 'p.json', into: 'src/components', allowFailures: false });
  assert.throws(() => parseFigmaToReactArgs(['--dump', 'd', '--out', 'o', '--profile']), /--profile needs a value/);
  assert.throws(() => parseFigmaToReactArgs(['--dump', 'd', '--out', 'o', '--into']), /--into needs a value/);
  assert.deepEqual(parseFigmaToReactArgs(['--dump', 'd', '--out', 'o', '--pinned']),
    { dump: 'd', out: 'o', name: undefined, pinned: true, allowFailures: false });
});

test('--profile is read and an unknown convention refused by name before the engine loads or anything is written', async t => {
  const { out, restore } = sandbox(t);
  const profile = path.join(out, 'profile.json'), target = path.join(out, 'run');
  writeFileSync(profile, JSON.stringify({ conventions: ['no-such-convention'] }));
  let engineLoads = 0;
  const loadEngine = async () => { engineLoads++; throw new Error('an unknown convention reached the engine'); };
  await assert.rejects(figmaToReactCommand(['--dump', dump, '--out', target, '--profile', profile], supported, loadEngine), /profile-convention-unknown:no-such-convention/);
  await assert.rejects(figmaToReactCommand(['--dump', dump, '--out', target, '--profile', path.join(out, 'none.json')], supported, loadEngine), /profile-missing: /);
  await assert.rejects(figmaToReactCommand(['--dump', dump, '--out', target, '--into', profile], supported, loadEngine), /figma-to-react-into-not-a-directory: /);
  restore();
  assert.equal(engineLoads, 0);
  assert.equal(existsSync(target), false);
});

test('--into copies every generated file, leaves identical ones, and refuses a path holding other content by name, writing nothing', t => {
  const root = mkdtempSync(path.join(tmpdir(), 'cli-into-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const generated = path.join(root, 'generated'), into = path.join(root, 'lib', 'src', 'components');
  for (const [rel, text] of [['index.ts', "export * from './Badge';\n"], ['tokens.css', ':root {}\n'], ['Badge/Badge.tsx', 'export {};\n'], ['Badge/index.ts', "export * from './Badge';\n"]]) {
    mkdirSync(path.dirname(path.join(generated, rel)), { recursive: true });
    writeFileSync(path.join(generated, rel), text);
  }
  assert.deepEqual(writeInto(generated, into), { dir: into, written: ['Badge/Badge.tsx', 'Badge/index.ts', 'index.ts', 'tokens.css'], unchanged: [] });
  assert.deepEqual(writeInto(generated, into).unchanged, ['Badge/Badge.tsx', 'Badge/index.ts', 'index.ts', 'tokens.css']);
  writeFileSync(path.join(into, 'index.ts'), "export * from './Other';\n");
  rmSync(path.join(into, 'Badge', 'index.ts'));
  rmSync(path.join(into, 'tokens.css')); mkdirSync(path.join(into, 'tokens.css'));
  assert.throws(() => writeInto(generated, into), /^Error: figma-to-react-into-conflict: 2 path\(s\) in .* hold other content and were not overwritten: index\.ts, tokens\.css; nothing was written$/);
  assert.equal(existsSync(path.join(into, 'Badge', 'index.ts')), false, 'a refusal writes nothing, not even a missing file');
  assert.equal(readFileSync(path.join(into, 'index.ts'), 'utf8'), "export * from './Other';\n");
});

test('Windows and Node versions outside the consumer Vite engine range are refused before loading the engine', async () => {
  await assert.rejects(figmaToReactCommand(['--dump', dump, '--out', 'o'], { platform: 'win32', node: 'v22.12.0' }), /figma-to-react-platform-unsupported: .*macOS and Linux \(this is win32\)/);
  let engineLoads = 0;
  const loadEngine = async () => { engineLoads++; throw new Error('unsupported runtime reached the engine'); };
  for (const node of ['v18.20.0', 'v20.18.9', 'v21.7.3', 'v22.0.0', 'v22.11.0']) {
    assert.equal(nodeSupported(node), false, node);
    await assert.rejects(figmaToReactCommand(['--dump', dump, '--out', 'o'], { platform: 'darwin', node }, loadEngine),
      /figma-to-react-node-unsupported: needs Node 20\.19\+ \(20\.x\) or 22\.12\+/);
  }
  assert.equal(engineLoads, 0);
  for (const node of ['v20.19.0', 'v20.20.0', 'v22.12.0', 'v24.0.0']) assert.equal(nodeSupported(node), true, node);
});

/** A run's sandbox: a temp --out, no Chromium, the given FIGMA_TOKEN, console captured. */
function sandbox(t: test.TestContext, token?: string) {
  const out = mkdtempSync(path.join(tmpdir(), 'cli-figma-to-react-'));
  const browsers = mkdtempSync(path.join(tmpdir(), 'cli-no-browsers-'));
  const saved = { browsers: process.env.PLAYWRIGHT_BROWSERS_PATH, token: process.env.FIGMA_TOKEN, fetch: globalThis.fetch };
  process.env.PLAYWRIGHT_BROWSERS_PATH = browsers;
  if (token === undefined) delete process.env.FIGMA_TOKEN; else process.env.FIGMA_TOKEN = token;
  const log: string[] = [], errors: string[] = [], original = { log: console.log, error: console.error };
  console.log = (line: string) => { log.push(line); };
  console.error = (line: string) => { errors.push(line); };
  const restore = () => { console.log = original.log; console.error = original.error; };
  t.after(() => {
    restore();
    globalThis.fetch = saved.fetch;
    for (const [key, value] of [['PLAYWRIGHT_BROWSERS_PATH', saved.browsers], ['FIGMA_TOKEN', saved.token]] as const)
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    rmSync(out, { recursive: true, force: true }); rmSync(browsers, { recursive: true, force: true });
  });
  return { out, log, errors, restore };
}

/** A sha256-pinned manifest for one variable font file from extract/computed/fonts. */
function fontManifest(t: test.TestContext, family: string, file: string): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'cli-fonts-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const source = path.join(repoRoot, 'extract', 'computed', 'fonts', file);
  copyFileSync(source, path.join(dir, path.basename(file)));
  const sha256 = createHash('sha256').update(readFileSync(source)).digest('hex');
  writeFileSync(path.join(dir, 'fonts.json'), JSON.stringify({ version: 1, fonts: [{ family, weight: '100 900', style: 'normal', file: path.basename(file), sha256 }] }));
  return path.join(dir, 'fonts.json');
}

test('the font preflight reads each drawn face and names the ones no supplied face covers', () => {
  assert.deepEqual(faceOf({ fontFamily: 'Public Sans', fontStyle: 'Semi Bold' }), { family: 'Public Sans', weight: 600, style: 'normal' });
  assert.deepEqual(faceOf({ fontFamily: 'Circular20', fontStyle: 'Book', fontWeight: 450 }), { family: 'Circular20', weight: 450, style: 'normal' });
  assert.deepEqual(faceOf({ fontFamily: 'Inter', fontStyle: 'Extra Light Italic' }), { family: 'Inter', weight: 200, style: 'italic' });
  const text = (fontFamily: string | undefined, fontStyle: string) => ({ name: 't', type: 'TEXT', text: { characters: 'x', fontSize: 12, fontStyle, ...(fontFamily ? { fontFamily } : {}) } });
  const file = { Tag: { setName: 'Tag', type: 'COMPONENT_SET', variants: [
    { name: 'Size=sm', type: 'COMPONENT', children: [text('Inter', 'Regular'), text('Inter', 'Italic')] },
    { name: 'Size=md', type: 'COMPONENT', children: [text('inter', 'Bold'), text(undefined, 'Regular')] }] }, _degradations: [] };
  const { required, missing } = fontPreflight(file as never, [{ family: 'Inter', weight: '100 900', style: 'normal' }]);
  assert.equal(required.length, 4);
  assert.deepEqual(missing.map(f => [f.family, f.weight, f.style, f.variants]), [
    ['(family not recorded)', 400, 'normal', ['Tag / Size=md']], ['Inter', 400, 'italic', ['Tag / Size=sm']]]);
});

test('without the design\'s fonts the run refuses each missing face by name, packages nothing and exits 3', async t => {
  const { out, errors, restore } = sandbox(t);
  const code = await figmaToReactCommand(['--dump', dump, '--out', out], supported, viteEngine);
  restore();
  assert.equal(code, 3);
  assert.ok(errors.some(l => /^✖ font-preflight: Public Sans 600 normal is not supplied \(\d+ variant\(s\)/.test(l)), errors.join('\n'));
  const receipt = JSON.parse(readFileSync(path.join(out, 'font-preflight.json'), 'utf8'));
  assert.deepEqual(receipt.missing.map((f: { family: string }) => f.family), ['Public Sans']);
  assert.equal(existsSync(path.join(out, 'result.json')), false);
});

test('an invalid --fonts manifest refuses before a URL fetch, engine load or output write', async t => {
  const { out, restore } = sandbox(t, 'test-token-not-a-secret');
  const manifest = path.join(out, 'fonts.json'), target = path.join(out, 'run');
  writeFileSync(manifest, JSON.stringify({ version: 1, fonts: [] }));
  let fetches = 0, engineLoads = 0;
  globalThis.fetch = async () => { fetches++; throw new Error('invalid fonts reached a URL fetch'); };
  const loadEngine = async () => { engineLoads++; throw new Error('invalid fonts reached the engine'); };
  await assert.rejects(figmaToReactCommand(['--url', 'https://www.figma.com/design/example/file?node-id=1-2', '--out', target, '--fonts', manifest], supported, loadEngine),
    /consumer-fonts:invalid-manifest/);
  restore();
  assert.equal(fetches, 0);
  assert.equal(engineLoads, 0);
  assert.equal(existsSync(target), false);
});

test('--url imports through the app\'s own URL import with the token from the environment, keeps the dump and packages it', async t => {
  const { out, log, errors, restore } = sandbox(t, 'test-token-not-a-secret');
  const nodes = readFileSync(path.join(repoRoot, 'extract', 'figma', 'rest', 'fixtures', 'badge.rest.json'), 'utf8');
  const requests: Array<{ url: string; token: string | null }> = [];
  // The committed REST fixture stands in for api.figma.com; the variables
  // endpoint answers the 403 a non-Enterprise plan returns.
  globalThis.fetch = (async (input: string | URL | Request, init?: { headers?: Record<string, string> }) => {
    const url = String(input);
    requests.push({ url, token: init?.headers?.['X-Figma-Token'] ?? null });
    if (url.includes('/variables/local')) return new Response(JSON.stringify({ status: 403, err: 'Incompatible plan for this endpoint' }), { status: 403 });
    if (url.includes('/nodes?ids=')) return new Response(nodes, { status: 200 });
    return new Response(JSON.stringify({ err: 'not served by the test fixture' }), { status: 404 });
  }) as typeof fetch;
  const fonts = fontManifest(t, 'Inter', path.join('inter', 'inter-latin-wght-normal.woff2'));
  const code = await figmaToReactCommand(['--url', 'https://www.figma.com/design/8nim1d0IPnehMxA7B7SYxC/DS-Contracts-POC?node-id=101-1', '--out', out, '--fonts', fonts], supported, viteEngine);
  restore();
  assert.equal(code, 0);
  assert.ok(requests.length > 0 && requests.every(r => r.url.startsWith('https://api.figma.com/') && r.token === 'test-token-not-a-secret'), JSON.stringify(requests));
  assert.ok(JSON.parse(readFileSync(path.join(out, 'dump.json'), 'utf8'))._provenance, 'the mapped dump is kept beside the output');
  assert.equal(JSON.parse(readFileSync(path.join(out, 'result.json'), 'utf8')).rootId, 'ds.badge');
  assert.ok(errors.some(l => l.startsWith('variables: ')), 'the degraded variables read is named');
  assert.ok(log.some(l => /^◌ figma-to-react Badge: NOT CHECKED/.test(l)), log.join('\n'));
});

test('a run packages the dump, and without a Chromium says NOT CHECKED and exits 0', async t => {
  const { out, log, restore } = sandbox(t);
  const fonts = fontManifest(t, 'Public Sans', path.join('public-sans', 'PublicSans-VariableFont_wght.ttf'));
  const profile = path.join(out, 'profile.json'), into = path.join(out, 'library', 'src', 'components');
  writeFileSync(profile, JSON.stringify({ conventions: ['imperceptible-solid-paint-blend-not-carried'] }));
  const code = await figmaToReactCommand(['--dump', dump, '--out', path.join(out, 'run'), '--fonts', fonts, '--profile', profile, '--into', into], supported, viteEngine);
  restore();
  assert.equal(code, 0);
  const result = JSON.parse(readFileSync(path.join(out, 'run', 'result.json'), 'utf8'));
  assert.equal(result.rootId, 'ds.badge');
  assert.deepEqual(result.profile, { sha256: createHash('sha256').update(readFileSync(profile)).digest('hex'), conventions: ['imperceptible-solid-paint-blend-not-carried'] });
  assert.ok(readdirSync(into).includes('Badge') && existsSync(path.join(into, 'index.ts')) && existsSync(path.join(into, 'tokens.css')), readdirSync(into).join(', '));
  assert.ok(log.some(l => new RegExp(`^  into ${into.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}: \\d+ file\\(s\\) written, 0 unchanged$`).test(l)), log.join('\n'));
  assert.equal(result.check.status, 'not-checked');
  assert.ok(log.some(l => /^◌ figma-to-react Badge: NOT CHECKED — no Chromium for the consumer check .*npx playwright-core@\d+\.\d+\.\d+ install chromium/.test(l)), log.join('\n'));
  assert.equal(log.some(l => l.startsWith('✔')), false);
});

test('native stroke receipt flag is explicit and requires a filename',()=>{
 assert.equal(parseFigmaToReactArgs(['--dump','d','--out','o','--native-strokes','receipt.json']).nativeStrokes,'receipt.json');
 assert.throws(()=>parseFigmaToReactArgs(['--dump','d','--out','o','--native-strokes']),/--native-strokes/);
});

test('--require-pass retains unchecked evidence without copying into a library', async t => {
  const {out,restore}=sandbox(t),fonts=fontManifest(t,'Public Sans','public-sans/PublicSans-VariableFont_wght.ttf');
  const into=path.join(out,'library');mkdirSync(into);writeFileSync(path.join(into,'keep.txt'),'original');
  let code;
  try { code=await figmaToReactCommand(['--dump',dump,'--out',path.join(out,'run'),'--fonts',fonts,'--into',into,'--require-pass'],supported,viteEngine); }
  finally { restore(); }
  assert.equal(code,1);assert.equal(JSON.parse(readFileSync(path.join(out,'run/result.json'),'utf8')).check.status,'not-checked');
  assert.deepEqual(readdirSync(into),['keep.txt']);assert.equal(readFileSync(path.join(into,'keep.txt'),'utf8'),'original');
});

test('captured caller inputs require an explicit source-session import',()=>{
 assert.throws(()=>parseFigmaToReactArgs(['--dump','d','--out','o','--captured-caller-inputs']),/needs --from-session/);
 assert.equal(parseFigmaToReactArgs(['--dump','d','--out','o','--capture','c','--profile','p','--from-session','s','--captured-caller-inputs']).capturedCallerInputs,true);
 assert.equal(parseFigmaToReactArgs(['--dump','d','--out','o']).capturedCallerInputs,undefined);
});
