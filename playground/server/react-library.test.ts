import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer, request as httpRequest } from 'node:http';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildReactLibrary, createReactLibraryService, parseLibraryRequest } from './react-library.js';
import { readPreparedReactLibrary, retainPreparedReactLibrary } from './react-library-artifact.js';
import { reactLibraryFamily } from '../src/engine/react-library.js';
import {REACT_LIBRARY_COMPONENT_LIMIT} from '../react-library-limits.js';
import { ContractSchema } from '../../scripts/contract-schema.js';
import { capturedProps, parseComponentReview, serializeReviewDraft } from '../src/pages/component-review-input.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const child = { id: 'test.leaf', name: 'Leaf', version: '1.0.0', status: 'draft', description: 'Library packaging fixture', bindings: { figma: { anchors: { fileKey: null, componentSetKey: null } }, code: { anchors: { importPath: './Leaf', export: 'Leaf' } } }, semantics: { element: 'span' }, props: [], states: [], anatomy: { root: { text: 'Packaged child', tokens: { color: '{color.ink}' } } }, a11y: {} };
const parent = { ...child, id: 'test.panel', name: 'Panel', semantics: { element: 'section' }, anatomy: { root: { parts: { content: { component: { id: child.id } } } } } };
const request = () => ({ rootId: parent.id, contracts: [parent, child], tokens: { primitives: {}, semantic: { color: { ink: { $type: 'color', $value: '#123456' } } }, light: {}, dark: {}, brands: {} }, icons: [] });

test('comparison captures require matching roots, complete axes and supplied font styles', () => {
  const input = request();
  const root = ContractSchema.parse({ ...parent, props: [{ name: 'state', type: { enum: ['off', 'on'] }, default: 'off', bindings: {
    figma: { kind: 'VARIANT', property: 'State' }, code: { prop: 'checked', values: { off: false, on: true } } } }],
    bindings: { ...parent.bindings, figma: { anchors: { fileKey: 'example', nodeId: '1:2', componentSetKey: null } } } });
  const review = { request: { ...input, contracts: [root, child] }, fonts: [{ family: 'Test', weight: '100 900', style: 'normal', dataBase64: 'AA==' }],
    capture: { kind: 'ds-contracts-plugin-capture', version: 2, fileKey: 'example', nodeId: '1:2',
      variants: [{ nodeId: '1:3', name: 'State=on', box: { png: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jV1sAAAAASUVORK5CYII=', bounds: { width: 1, height: 1 } } }],
      fonts: [{ family: 'Test', weight: 500, style: 'Medium', available: true }] } };
  parseComponentReview(review); assert.deepEqual(capturedProps(root, 'State=on'), { state: 'on' });
  const draft = structuredClone(review.request); draft.tokens.semantic.color.ink.$value = '#654321';
  const saved = serializeReviewDraft(review, JSON.stringify(draft)), loaded = JSON.parse(saved);
  assert.deepEqual(loaded.request, review.request); assert.deepEqual(loaded.capture, review.capture); assert.deepEqual(loaded.fonts, review.fonts);
  assert.deepEqual(loaded.draft, draft); assert.equal(loaded.draft.contracts[1].anatomy.root.tokens.color, '{color.ink}');
  assert.equal(serializeReviewDraft(loaded, JSON.stringify(loaded.draft)), saved, 'save/reopen is byte-stable');
  assert.throws(() => serializeReviewDraft(review, JSON.stringify({ ...draft, contracts: [root] })), /dependency-missing/);
  const prop = root.props[0];
  const reduced = { ...draft, contracts: [{ ...root, props: [{ ...prop, type: { enum: ['on'] }, default: 'on',
    bindings: { ...prop.bindings, code: { prop: 'checked', values: { on: true } } } }] }, child] };
  assert.throws(() => serializeReviewDraft(review, JSON.stringify(reduced)), /variant mappings/);
  assert.throws(() => serializeReviewDraft({ ...review, extra: 'x'.repeat(5 * 1024 * 1024) } as typeof review, JSON.stringify(draft)), /exceeds 5 MB/);
  for (const name of ['Unknown=on', 'State=missing', 'State=on, State=off', 'State=on, Unknown=x'])
    assert.throws(() => capturedProps(root, name));
  assert.throws(() => parseComponentReview({ ...review, capture: { ...review.capture, nodeId: 'wrong' } }), /Figma root/);
  assert.throws(() => parseComponentReview({ ...review, fonts: [] }), /Supply the captured font/);
  assert.throws(() => parseComponentReview({ ...review, fonts: [{ ...review.fonts[0], style: 'italic' }] }), /Supply the captured font/);
  review.capture.variants[0].box.png = 'AA=='; assert.throws(() => parseComponentReview(review), /not a PNG/);
  review.capture.variants[0].nodeId = ''; assert.throws(() => parseComponentReview(review), /no valid image/);
});

test('the download family uses dependency identity and refuses unsafe or incomplete inputs before writing', () => {
  const input = parseLibraryRequest(request());
  assert.equal(input.root.id, parent.id);
  assert.deepEqual(reactLibraryFamily(input.root, new Map(input.contracts.map(c => [c.id, c]))).map(c => c.id), [parent.id, child.id]);
  assert.throws(() => reactLibraryFamily(input.root, new Map()), /dependency-missing/);
  assert.throws(() => parseLibraryRequest({ ...request(), contracts: [parent] }), /dependency-missing/);
  assert.throws(() => parseLibraryRequest({ ...request(), contracts: [parent, child, { ...child, id: 'test.duplicate' }] }), /duplicate-component/);
  assert.throws(() => parseLibraryRequest({ ...request(), contracts: [{ ...parent, name: '../Outside' }, child] }), /invalid-component-name/);
  assert.throws(() => parseLibraryRequest({ ...request(), outDir: '/tmp/escape' }), /invalid-request/);
  assert.throws(() => parseLibraryRequest({ ...request(), icons: [['../../escape', '<svg/>']] }), /invalid-icon/);
  assert.throws(() => parseLibraryRequest({ ...request(), tokens: JSON.parse('{"__proto__":{"polluted":true}}') }), /unsafe-data-key/);
  assert.throws(() => parseLibraryRequest({ ...request(), contracts: [parent, child, { ...child, id: 'test.extra', name: 'Unrelated' }] }), /unrelated-components/);
  assert.throws(() => parseLibraryRequest({ ...request(), contracts: Array.from({ length: REACT_LIBRARY_COMPONENT_LIMIT + 1 }, () => child) }), /family-limit/);
  assert.equal(({} as any).polluted, undefined);
});

test('the local download route refuses cross-origin, hostile Host, non-JSON and concurrent requests without running the builder', async () => {
  let calls = 0, release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const work = mkdtempSync(path.join(tmpdir(), 'react-library-route-'));
  let service = createReactLibraryService(work, async () => {
    calls++; await gate;
    return { name: '@test/lib', tarball: '/unused', tarballSha256: createHash('sha256').update('test').digest('hex'), dist: '/unused', bytes: Buffer.from('test'), filename: 'library.tgz' };
  });
  const server = createServer((req, res) => { void service(req, res); });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${(server.address() as any).port}`;
  const url = origin + '/api/react-library';
  const options = { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify(request()) };
  try {
    assert.equal((await fetch(url, { ...options, headers: { ...options.headers, Origin: 'https://foreign.invalid' } })).status, 403);
    assert.equal(await new Promise<number>(resolve => { const req = httpRequest(url, { method: 'POST', headers: { Host: 'foreign.invalid', 'Content-Type': 'application/json' } }, response => { response.resume(); resolve(response.statusCode!); }); req.end(JSON.stringify(request())); }), 403);
    assert.equal((await fetch(url, { ...options, headers: { 'Content-Type': 'text/plain' } })).status, 415);
    assert.equal((await fetch(url, { ...options, body: '{}' })).status, 400);
    assert.equal((await fetch(url, { ...options, body: ' '.repeat(5 * 1024 * 1024 + 1) })).status, 413);
    assert.equal(calls, 0);
    const first = fetch(url, options);
    for (let i = 0; i < 100 && !calls; i++) await new Promise(resolve => setTimeout(resolve, 5));
    assert.equal(calls, 1, 'the validated request reached the builder');
    assert.equal((await fetch(url, options)).status, 409);
    release();
    const response = await first;
    assert.equal(response.status, 200);
    const artifact = await response.json();
    assert.match(artifact.downloadUrl, /^\/api\/react-library\/download\/[a-f0-9-]+$/);
    // A new service has no old in-memory state. The exact retained URL must
    // still download its original bytes without rebuilding the library.
    service = createReactLibraryService(work, async () => { throw Error('unexpected rebuild'); });
    const archive = await fetch(origin + artifact.downloadUrl);
    assert.equal(archive.headers.get('Content-Disposition'), 'attachment; filename="library.tgz"');
    assert.equal(await archive.text(), 'test'); assert.equal(calls, 1);
    const stored = readPreparedReactLibrary(work, artifact.artifactId);
    assert.deepEqual(stored.input, parseLibraryRequest(request()));
    writeFileSync(path.join(work, 'private/react-library-artifacts', artifact.artifactId, 'library.tgz'), 'changed');
    const corrupted = await fetch(origin + artifact.downloadUrl);
    assert.equal(corrupted.status, 409);
    assert.equal((await corrupted.json()).error, 'react-library-artifact-archive-changed');
    assert.equal((await fetch(origin + artifact.downloadUrl, { headers: { Origin: 'https://foreign.invalid' } })).status, 403);
    assert.equal((await fetch(origin + '/api/react-library/download/ffffffff-ffff-ffff-ffff-ffffffffffff')).status, 404);
  } finally { release(); server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); rmSync(work, { recursive: true, force: true }); }
});

test('a downloaded composed library installs and bundles in a clean consumer with its child, CSS, tokens and prop declarations', async () => {
  const work = mkdtempSync(path.join(tmpdir(), 'react-library-consumer-'));
  try {
    // Only the packaging tools resolve host dependencies; the consumer installs
    // the tarball and React into its own node_modules, with no source aliases.
    const host = path.join(work, 'host'); mkdirSync(host); symlinkSync(path.join(ROOT, 'node_modules'), path.join(host, 'node_modules'));
    const result = await buildReactLibrary(host, parseLibraryRequest(request()));
    const retained = retainPreparedReactLibrary(host, parseLibraryRequest(request()), result);
    assert.ok(readPreparedReactLibrary(host, retained.id).bytes.equals(result.bytes));
    const entries = execFileSync('tar', ['-tzf', result.tarball], { encoding: 'utf8' });
    assert.match(entries, /dist\/Leaf\/Leaf\.js/); assert.match(entries, /dist\/Panel\/Panel\.d\.ts/); assert.match(entries, /dist\/tokens\.css/);
    assert.doesNotMatch(entries, /\.tsx|tsconfig|node_modules/); assert.match(entries, /package\/README.md/);
    const consumer = path.join(work, 'consumer'); mkdirSync(consumer);
    const version = JSON.parse(readFileSync(path.join(ROOT, 'node_modules/react/package.json'), 'utf8')).version;
    writeFileSync(path.join(consumer, 'package.json'), JSON.stringify({ private: true, dependencies: { react: version, 'react-dom': version, [result.name]: `file:${result.tarball}` } }));
    execFileSync('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: consumer, stdio: 'pipe', timeout: 120_000 });
    writeFileSync(path.join(consumer, 'main.jsx'), `import { Panel } from ${JSON.stringify(result.name)}; import { renderToStaticMarkup } from 'react-dom/server'; console.log(renderToStaticMarkup(<Panel/>));`);
    execFileSync(path.join(ROOT, 'node_modules/.bin/esbuild'), ['main.jsx', '--bundle', '--platform=node', '--format=cjs', '--jsx=automatic', '--outfile=app.cjs'], { cwd: consumer, stdio: 'pipe' });
    const html = execFileSync(process.execPath, ['app.cjs'], { cwd: consumer, encoding: 'utf8' });
    assert.match(html, /<section/); assert.match(html, /Packaged child/);
    const css = readFileSync(path.join(consumer, 'app.css'), 'utf8');
    assert.match(css, /--color-ink:\s*#123456/); assert.match(css, /var\(--color-ink\)/);
    const installed = path.join(consumer, 'node_modules', result.name, 'dist/Panel/Panel.d.ts');
    assert.match(readFileSync(installed, 'utf8'), /PanelProps/);
    assert.ok(!readFileSync(path.join(consumer, 'app.cjs'), 'utf8').includes(ROOT), 'consumer bundle contains no host source path');
    assert.deepEqual(ContractSchema.parse(parent).name, 'Panel');
  } finally { rmSync(work, { recursive: true, force: true }); }
});

test('a package ships only the tokens its components reach: no unrelated tokens, no mode block they do not use', async () => {
  // The cold-start test (2026-09-28): 394 of a package's 415 custom properties
  // were the repository's demo tokens, with a [data-brand="aurora"] block.
  const work = mkdtempSync(path.join(tmpdir(), 'react-library-tokens-'));
  try {
    const host = path.join(work, 'host'); mkdirSync(host); symlinkSync(path.join(ROOT, 'node_modules'), path.join(host, 'node_modules'));
    const color = (value: string) => ({ $type: 'color', $value: value });
    const tokens = {
      primitives: { palette: { navy: color('#123456'), 'blue-500': color('#3B82F6') } },
      semantic: { color: { ink: color('{palette.navy}'), unrelated: color('{palette.blue-500}') } },
      light: {}, dark: { color: { ink: color('#abcdef'), unrelated: color('#111111') } },
      brands: { default: {}, aurora: { color: { unrelated: color('#222222') } }, ocean: { color: { ink: color('{palette.navy}') } } },
    };
    const result = await buildReactLibrary(host, parseLibraryRequest({ ...request(), tokens }));
    const css = readFileSync(path.join(path.dirname(result.tarball), 'generated', 'tokens.css'), 'utf8');
    const blocks = Object.fromEntries([...css.matchAll(/^(\S[^{\n]*) \{\n([^}]*)\}/gm)].map(m => [m[1], m[2].trim().split('\n').map(l => l.trim())]));
    assert.deepEqual(blocks, {
      ':root': ['--color-ink: var(--palette-navy);', '--palette-navy: #123456;'],
      '[data-theme="dark"]': ['--color-ink: #abcdef;'],
      '[data-brand="ocean"]': ['--color-ink: var(--palette-navy);'],
    });
    assert.match(css, /Scope: only the custom properties these components use/);
    const entries = execFileSync('tar', ['-xzOf', result.tarball, 'package/dist/tokens.css'], { encoding: 'utf8' });
    assert.equal(entries, css, 'the packaged sheet is the scoped sheet');
  } finally { rmSync(work, { recursive: true, force: true }); }
});

const hash = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
const storedOutput = (text = 'synthetic archive') => ({bytes:Buffer.from(text),tarballSha256:hash(text),filename:'library.tgz',name:'@test/library'});

test('retained libraries preserve original source facts, reuse exact bytes and survive more than ten later artifacts', () => {
  const work = mkdtempSync(path.join(tmpdir(), 'react-library-retained-'));
  try {
    const data = structuredClone(request());
    data.contracts[0].bindings.figma.anchors = {fileKey:'source-file',componentSetKey:'original-source-key'} as any;
    const input = parseLibraryRequest(data), output = storedOutput();
    const a = retainPreparedReactLibrary(work,input,output);
    const dir = path.join(work,'private/react-library-artifacts',a.id);
    const before = Object.fromEntries(readdirSync(dir).map(name=>[name,{bytes:hash(readFileSync(path.join(dir,name))),mtime:statSync(path.join(dir,name)).mtimeMs,ino:statSync(path.join(dir,name)).ino}]));
    const repeat = retainPreparedReactLibrary(work,input,output);
    assert.equal(a.id,repeat.id);
    assert.deepEqual(Object.fromEntries(readdirSync(dir).map(name=>[name,{bytes:hash(readFileSync(path.join(dir,name))),mtime:statSync(path.join(dir,name)).mtimeMs,ino:statSync(path.join(dir,name)).ino}])),before);
    assert.deepEqual(repeat.input,input);
    assert.equal(repeat.receipt.kind,'prepared-contract-library');
    for(let i=0;i<11;i++)retainPreparedReactLibrary(work,input,storedOutput('later-'+i));
    assert.ok(readPreparedReactLibrary(work,a.id).bytes.equals(output.bytes));
    assert.equal(readPreparedReactLibrary(work,a.id).input.contracts[0].bindings.figma.anchors.componentSetKey,'original-source-key');
  } finally {rmSync(work,{recursive:true,force:true});}
});

test('receipt, input and archive tampering refuse without replacing the evidence', () => {
  for(const [member,code] of [['receipt.json','receipt-changed'],['input.json','input-changed'],['library.tgz','archive-changed']]) {
    const work=mkdtempSync(path.join(tmpdir(),'react-library-tamper-'));
    try {
      const input=parseLibraryRequest(request()),out=storedOutput(),saved=retainPreparedReactLibrary(work,input,out);
      const file=path.join(work,'private/react-library-artifacts',saved.id,member);
      const changed=Buffer.concat([readFileSync(file),Buffer.from('\nchanged')]);writeFileSync(file,changed);
      assert.throws(()=>readPreparedReactLibrary(work,saved.id),new RegExp(code));
      assert.throws(()=>retainPreparedReactLibrary(work,input,out),/existing-member-changed/);
      assert.ok(readFileSync(file).equals(changed));
    } finally {rmSync(work,{recursive:true,force:true});}
  }
});

test('an interrupted publication resumes only matching members and never replaces a changed partial artifact', () => {
  const work=mkdtempSync(path.join(tmpdir(),'react-library-interrupt-'));
  try {
    const input=parseLibraryRequest(request()),out=storedOutput(),saved=retainPreparedReactLibrary(work,input,out);
    const dir=path.join(work,'private/react-library-artifacts',saved.id),file=path.join(dir,'input.json');
    const original=readFileSync(file),inode=statSync(file).ino;
    // Only this test's temporary files are removed to model interruption.
    rmSync(path.join(dir,'receipt.json'));rmSync(path.join(dir,'library.tgz'));
    assert.throws(()=>readPreparedReactLibrary(work,saved.id),/not-found/);
    assert.equal(retainPreparedReactLibrary(work,input,out).id,saved.id);
    assert.equal(statSync(file).ino,inode);assert.ok(readFileSync(file).equals(original));
    rmSync(path.join(dir,'receipt.json'));rmSync(path.join(dir,'library.tgz'));writeFileSync(file,'changed');
    assert.throws(()=>retainPreparedReactLibrary(work,input,out),/existing-member-changed/);
    assert.equal(existsSync(path.join(dir,'receipt.json')),false);assert.equal(existsSync(path.join(dir,'library.tgz')),false);
    assert.equal(readFileSync(file,'utf8'),'changed');
  } finally {rmSync(work,{recursive:true,force:true});}
});

test('artifact paths and members refuse symlinks, traversal and mismatched output before publication', () => {
  for(const target of ['store','artifact','input.json','library.tgz','receipt.json','dangling']) {
    const work=mkdtempSync(path.join(tmpdir(),'react-library-path-'));
    const outside=mkdtempSync(path.join(tmpdir(),'react-library-outside-'));
    try {
      const input=parseLibraryRequest(request()),out=storedOutput(),saved=retainPreparedReactLibrary(work,input,out);
      const store=path.join(work,'private/react-library-artifacts'),dir=path.join(store,saved.id);
      const victim=target==='store'?store:target==='artifact'?dir:path.join(dir,target==='dangling'?'library.tgz':target);
      rmSync(victim,{recursive:true,force:true});
      const link=target==='store'||target==='artifact'?outside:path.join(outside,'foreign');
      if(target!=='dangling'&&target!=='store'&&target!=='artifact')writeFileSync(link,'foreign');
      symlinkSync(link,victim);
      assert.throws(()=>readPreparedReactLibrary(work,saved.id),/unsafe-path/);
      assert.throws(()=>retainPreparedReactLibrary(work,input,out),/unsafe-path/);
      assert.deepEqual(readdirSync(outside),target==='store'||target==='artifact'||target==='dangling'?[]:['foreign']);
      assert.throws(()=>readPreparedReactLibrary(work,'../../outside'),/not-found/);
    } finally {rmSync(work,{recursive:true,force:true});rmSync(outside,{recursive:true,force:true});}
  }
  const work=mkdtempSync(path.join(tmpdir(),'react-library-unpublished-'));
  try {
    assert.throws(()=>retainPreparedReactLibrary(work,parseLibraryRequest(request()),{...storedOutput(),tarballSha256:'a'.repeat(64)}),/archive-changed/);
    assert.equal(existsSync(path.join(work,'private')),false);
  } finally {rmSync(work,{recursive:true,force:true});}
});

test('non-regular artifact members refuse without blocking the local service', () => {
  const work = mkdtempSync(path.join(tmpdir(), 'react-library-fifo-'));
  try {
    for (const member of ['receipt.json', 'library.tgz']) {
      const saved = retainPreparedReactLibrary(work, parseLibraryRequest(request()), storedOutput(member));
      const file = path.join(work, 'private/react-library-artifacts', saved.id, member);
      rmSync(file);
      execFileSync('mkfifo', [file]);
      // Run in a bounded child: a regression must fail rather than hang the
      // entire test process before the regular-file check is reached.
      const script = `import assert from 'node:assert/strict';
        import {readPreparedReactLibrary} from ${JSON.stringify(new URL('./react-library-artifact.ts', import.meta.url).href)};
        assert.throws(() => readPreparedReactLibrary(${JSON.stringify(work)}, ${JSON.stringify(saved.id)}), /invalid-file/);`;
      execFileSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', script], { cwd: ROOT, timeout: 5000, stdio: 'pipe' });
      assert.equal(statSync(file).isFIFO(), true, 'the refused member remains intact');
    }
  } finally { rmSync(work, { recursive: true, force: true }); }
});

type OccurrenceResolver = NonNullable<Parameters<typeof createReactLibraryService>[2]>;
const occurrenceKey = { fileKey: 'caller-file', nodeId: '20:30', canonicalJsonSha256: 'a'.repeat(64) };
function retainedEnvelope(): ReturnType<OccurrenceResolver> {
  const parsed = parseLibraryRequest(request());
  return {
    kind: 'host-retained-occurrence', key: occurrenceKey,
    request: { rootId: parsed.root.id, contracts: parsed.contracts, tokens: { ...parsed.tokens, brands: { default: {}, ...parsed.tokens.brands } }, icons: parsed.icons },
    selection: { kind: 'occurrence', nodeId: occurrenceKey.nodeId, contractId: parsed.root.id, index: 0 },
    degradations: [{ code: 'observation-incomplete', nodePath: 'caller', message: 'Still a technical preview.' }],
    qualification: 'unqualified', acceptedContract: null,
  };
}
async function serveOccurrenceRoute(work: string, build: Parameters<typeof createReactLibraryService>[1], resolve?: OccurrenceResolver) {
  const service = createReactLibraryService(work, build, resolve);
  const server = createServer((req, res) => { void service(req, res); });
  await new Promise<void>(done => server.listen(0, '127.0.0.1', done));
  const origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  return {
    post: (body: unknown) => fetch(origin + '/api/react-library', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify(body) }),
    close: async () => { server.closeAllConnections(); await new Promise<void>(done => server.close(() => done())); },
  };
}

test('retained occurrence inspect accepts only a selector and cannot publish or accept browser authority', async () => {
  const work = mkdtempSync(path.join(tmpdir(), 'occurrence-inspect-route-'));
  let resolverCalls = 0, builderCalls = 0;
  const resolve: OccurrenceResolver = key => { resolverCalls++; assert.deepEqual(key, occurrenceKey); return retainedEnvelope(); };
  const route = await serveOccurrenceRoute(work, async () => { builderCalls++; throw Error('inspection must not build'); }, resolve);
  try {
    const inspected = await route.post({ kind: 'resolve-caller-occurrence', occurrence: occurrenceKey });
    assert.equal(inspected.status, 200);
    assert.deepEqual(await inspected.json(), retainedEnvelope(), 'the technical-preview envelope remains explicit');
    assert.equal(resolverCalls, 1); assert.equal(builderCalls, 0);
    assert.equal(existsSync(path.join(work, 'private')), false, 'inspection cannot publish an artifact');
    for (const forged of [
      { kind: 'resolve-caller-occurrence', occurrence: occurrenceKey, proof: { authenticated: true } },
      { occurrence: occurrenceKey, ...request() },
      { occurrence: occurrenceKey, tokens: request().tokens },
      { occurrence: occurrenceKey, registration: { canonical: '/private/capture.json', event: '/private/event.json' } },
      { kind: 'register-caller-occurrence', occurrence: occurrenceKey },
      { kind: 'resolve-caller-occurrence', occurrence: { ...occurrenceKey, proof: true } },
      { kind: 'resolve-caller-occurrence', occurrence: { ...occurrenceKey, nodeId: '' } },
      { kind: 'resolve-caller-occurrence', occurrence: { ...occurrenceKey, canonicalJsonSha256: 'not-a-sha' } },
    ]) {
      const response = await route.post(forged);
      assert.equal(response.status, 400);
      assert.match((await response.json()).error, /^retained-occurrence-(invalid-request|invalid-selection)$/);
    }
    assert.equal(resolverCalls, 1, 'malformed or mixed-authority bodies stop before the host resolver');
    assert.equal(builderCalls, 0);
  } finally { await route.close(); rmSync(work, { recursive: true, force: true }); }
});

test('retained occurrence prepare reacquires the host selection and uses its current request', async () => {
  const work = mkdtempSync(path.join(tmpdir(), 'occurrence-prepare-route-'));
  let resolverCalls = 0, builderCalls = 0, stale = false;
  const resolve: OccurrenceResolver = key => {
    resolverCalls++; assert.deepEqual(key, occurrenceKey);
    if (stale) throw Error('retained-occurrence-capture-selection-changed');
    const envelope = retainedEnvelope();
    if (resolverCalls > 1) envelope.request.tokens.semantic = { color: { ink: { $type: 'color', $value: '#654321' } } };
    return envelope;
  };
  const route = await serveOccurrenceRoute(work, async (_repo, input) => {
    builderCalls++;
    assert.deepEqual(input.tokens.semantic, { color: { ink: { $type: 'color', $value: '#654321' } } }, 'preparation must not reuse the earlier inspection request');
    assert.equal(input.root.id, parent.id);
    return { ...storedOutput(), tarball: '/unused', dist: '/unused' };
  }, resolve);
  try {
    assert.equal((await route.post({ kind: 'resolve-caller-occurrence', occurrence: occurrenceKey })).status, 200);
    const prepared = await route.post({ occurrence: occurrenceKey });
    assert.equal(prepared.status, 200);
    const artifact = await prepared.json();
    assert.equal(resolverCalls, 2); assert.equal(builderCalls, 1);
    assert.deepEqual(readPreparedReactLibrary(work, artifact.artifactId).input.tokens.semantic, { color: { ink: { $type: 'color', $value: '#654321' } } });
    stale = true;
    const rejected = await route.post({ occurrence: occurrenceKey });
    assert.equal(rejected.status, 400);
    assert.equal((await rejected.json()).error, 'retained-occurrence-capture-selection-changed');
    assert.equal(resolverCalls, 3); assert.equal(builderCalls, 1, 'stale host capture cannot reuse an earlier preparation');
    assert.ok(readPreparedReactLibrary(work, artifact.artifactId).bytes.equals(storedOutput().bytes), 'the earlier artifact remains untouched');
  } finally { await route.close(); rmSync(work, { recursive: true, force: true }); }
});

test('retained occurrence selectors without a host registration refuse before building', async () => {
  const work = mkdtempSync(path.join(tmpdir(), 'occurrence-unregistered-route-'));
  let builderCalls = 0;
  const route = await serveOccurrenceRoute(work, async () => { builderCalls++; throw Error('unregistered selection must not build'); });
  try {
    for (const body of [{ kind: 'resolve-caller-occurrence', occurrence: occurrenceKey }, { occurrence: occurrenceKey }]) {
      const response = await route.post(body);
      assert.equal(response.status, 400);
      assert.equal((await response.json()).error, 'retained-occurrence-not-registered');
    }
    assert.equal(builderCalls, 0);
    assert.equal(existsSync(path.join(work, 'private')), false, 'an HTTP selection cannot create a registration or artifact');
  } finally { await route.close(); rmSync(work, { recursive: true, force: true }); }
});


test('font uploads reach preparation as authenticated bytes with a supplied notice for ordinary and retained requests', async () => {
  const work = mkdtempSync(path.join(tmpdir(), 'font-upload-route-'));
  const font = readFileSync(new URL('../../extract/computed/fonts/public-sans/PublicSans-VariableFont_wght.ttf', import.meta.url));
  const notice = readFileSync(new URL('../../extract/computed/fonts/public-sans/OFL.txt', import.meta.url));
  const face = { family: 'Public Sans', weight: '100 900', style: 'normal', dataBase64: font.toString('base64'), license: { dataBase64: notice.toString('base64') } };
  let calls = 0, resolutions = 0;
  const route = await serveOccurrenceRoute(work, async (_repo, input, _parent, options) => {
    calls++;
    assert.equal(input.root.id, parent.id);
    assert.equal(options?.fonts?.length, 1);
    const saved = options!.fonts![0]!;
    assert.equal(saved.family, face.family);
    assert.equal(saved.sha256, createHash('sha256').update(font).digest('hex'));
    assert.equal(saved.file, saved.sha256 + '.ttf');
    assert.ok(saved.bytes.equals(font));
    assert.ok(saved.license?.bytes.equals(notice));
    assert.equal(saved.license?.file, createHash('sha256').update(notice).digest('hex') + '.txt');
    return { ...storedOutput(), tarball: '/unused', dist: '/unused' };
  }, key => { resolutions++; assert.deepEqual(key, occurrenceKey); return retainedEnvelope(); });
  try {
    assert.equal((await route.post({ ...request(), fonts: [face] })).status, 200);
    assert.equal((await route.post({ occurrence: occurrenceKey, fonts: [face] })).status, 200);
    assert.equal(calls, 2); assert.equal(resolutions, 1);
    const inspection = await route.post({ kind: 'resolve-caller-occurrence', occurrence: occurrenceKey, fonts: [face] });
    assert.equal(inspection.status, 400, 'font uploads cannot expand inspection authority');
    assert.equal(resolutions, 1); assert.equal(calls, 2);
  } finally { await route.close(); rmSync(work, { recursive: true, force: true }); }
});

test('font upload errors, paths, URLs, notices and oversized transport stop before preparation', async () => {
  const work = mkdtempSync(path.join(tmpdir(), 'font-upload-refusals-'));
  const font = readFileSync(new URL('../../extract/computed/fonts/ibm-plex-sans/IBMPlexSans-Regular.woff2', import.meta.url));
  const face = { family: 'IBM Plex Sans', weight: '400', style: 'normal', dataBase64: font.toString('base64') };
  // A tiny WOFF header may declare enormous expanded tables. HTTP uploads must
  // refuse that before decompression, while the explicit CLI path is unchanged.
  const oversizedDecodedFont = Buffer.alloc(65);
  oversizedDecodedFont.write('wOFF'); oversizedDecodedFont.writeUInt16BE(1, 12);
  oversizedDecodedFont.write('name', 44); oversizedDecodedFont.writeUInt32BE(64, 48);
  oversizedDecodedFont.writeUInt32BE(1, 52); oversizedDecodedFont.writeUInt32BE(33 * 1024 * 1024, 56);
  let calls = 0;
  const route = await serveOccurrenceRoute(work, async () => { calls++; throw Error('invalid upload must not build'); });
  try {
    const expanded = await route.post({ ...request(), fonts: [{ ...face, dataBase64: oversizedDecodedFont.toString('base64') }] });
    assert.equal(expanded.status, 400);
    assert.match((await expanded.json()).error, /decoded-font-too-large/);
    for (const invalid of [
      { ...face, family: 'Inter' },
      { ...face, file: '/private/font.woff2' },
      { ...face, url: 'https://example.com/font.woff2' },
      { ...face, sha256: 'a'.repeat(64) },
      { ...face, dataBase64: 'https://example.com/font.woff2' },
      { ...face, dataBase64: 'YQ' },
      { ...face, license: { file: '/private/notice.txt', dataBase64: 'YQ==' } },
      { ...face, license: { dataBase64: Buffer.alloc(256 * 1024 + 1).toString('base64') } },
    ]) {
      const response = await route.post({ ...request(), fonts: [invalid] });
      assert.equal(response.status, 400);
    }
    const oversized = await route.post({ ...request(), fonts: [{ ...face, dataBase64: Buffer.alloc(4 * 1024 * 1024).toString('base64') }] });
    assert.equal(oversized.status, 413);
    assert.equal(calls, 0);
    assert.equal(existsSync(path.join(work, 'private')), false, 'bad fonts do not write artifacts');
  } finally { await route.close(); rmSync(work, { recursive: true, force: true }); }
});

test('the session font encoder preserves ordinary inputs, transports only bytes and counts encoded request size', async () => {
  const { encodeLibraryRequest } = await import('../src/engine/library-fonts.js');
  const font = readFileSync(new URL('../../extract/computed/fonts/ibm-plex-sans/IBMPlexSans-Regular.woff2', import.meta.url));
  const face = { id: 1, family: 'IBM Plex Sans', weight: '400', style: 'normal' as const,
    file: new File([font], 'untrusted-name.woff2'), license: new File(['Notice\n'], 'OFL.txt') };
  assert.deepEqual(JSON.parse(await encodeLibraryRequest(request(), [])), request());
  const body = JSON.parse(await encodeLibraryRequest({ occurrence: occurrenceKey }, [face]));
  assert.deepEqual(body.occurrence, occurrenceKey);
  assert.deepEqual(Object.keys(body.fonts[0]).sort(), ['dataBase64', 'family', 'license', 'style', 'weight']);
  assert.equal(body.fonts[0].dataBase64, font.toString('base64'));
  assert.equal(body.fonts[0].license.dataBase64, Buffer.from('Notice\n').toString('base64'));
  await assert.rejects(encodeLibraryRequest(request(), [{ ...face, file: null }]), /Choose a font file/);
  await assert.rejects(encodeLibraryRequest(request(), [{ ...face, file: new File([Buffer.alloc(4 * 1024 * 1024)], 'big.ttf') }]), /exceeds 5 MB/);
  await assert.rejects(encodeLibraryRequest({ metadata: 'x'.repeat(5 * 1024 * 1024) }, [face]), /exceeds 5 MB/);
  await assert.rejects(encodeLibraryRequest(request(), [{ ...face, license: new File([Buffer.alloc(256 * 1024 + 1)], 'notice.txt') }]), /size limit/);
});


test('font upload filenames remain visible on remount and match the held files sent for preparation', async () => {
  const { createElement } = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { LibraryFontUploads } = await import('../src/components/LibraryFontUploads.js');
  const { encodeLibraryRequest } = await import('../src/engine/library-fonts.js');
  const empty = { id: 4, family: 'Example Sans', weight: '400', style: 'normal' as const, file: null, license: null };
  const view = (fonts: Parameters<typeof LibraryFontUploads>[0]['fonts']) => renderToStaticMarkup(createElement(LibraryFontUploads, { fonts, onChange: () => {}, disabled: false }));
  assert.match(view([empty]), /Choose font file/);
  assert.match(view([empty]), /Choose license notice \(optional\)/);
  const selected = { ...empty, file: new File(['held-font'], 'ExampleSans-Regular.ttf'), license: new File(['held-notice'], 'ExampleSans-LICENSE.txt') };
  const beforeUnmount = view([selected]);
  // A new render has no native file-input selection. Its labels must describe
  // the parent-held Files, which survive leaving and returning to the React tab.
  const remounted = view([selected]);
  assert.equal(remounted, beforeUnmount);
  assert.match(remounted, /Selected font: <strong>ExampleSans-Regular.ttf<\/strong>/);
  assert.match(remounted, /Selected license notice: <strong>ExampleSans-LICENSE.txt<\/strong>/);
  assert.match(remounted, /Replace font file/);
  assert.match(remounted, /Replace license notice/);
  const sent = JSON.parse(await encodeLibraryRequest({ occurrence: occurrenceKey }, [selected]));
  assert.equal(sent.fonts[0].dataBase64, Buffer.from('held-font').toString('base64'));
  assert.equal(sent.fonts[0].license.dataBase64, Buffer.from('held-notice').toString('base64'));
  const replacement = { ...selected, file: new File(['replacement-font'], 'ExampleSans-Updated.ttf'), license: null };
  const replaced = view([replacement]);
  assert.match(replaced, /Selected font: <strong>ExampleSans-Updated.ttf<\/strong>/);
  assert.doesNotMatch(replaced, /ExampleSans-Regular|ExampleSans-LICENSE/);
  assert.match(replaced, /Selected license notice: <strong>None selected<\/strong>/);
  const replacementSent = JSON.parse(await encodeLibraryRequest({ occurrence: occurrenceKey }, [replacement]));
  assert.equal(replacementSent.fonts[0].dataBase64, Buffer.from('replacement-font').toString('base64'));
  assert.equal(replacementSent.fonts[0].license, undefined);
});


/** Small sfnt with overlapping name-string ranges, exercising expansion in the
 * name-record parser independently of compressed-table expansion. */
function overlappingNameFont(count: number, familyLength: number, step = 1): Buffer {
  const stringSize = familyLength + count * step;
  const tableSize = 6 + count * 12 + stringSize;
  const font = Buffer.alloc(28 + tableSize);
  font.writeUInt32BE(0x00010000, 0); font.writeUInt16BE(1, 4);
  font.write('name', 12); font.writeUInt32BE(28, 20); font.writeUInt32BE(tableSize, 24);
  font.writeUInt16BE(count, 30); font.writeUInt16BE(6 + count * 12, 32);
  for (let index = 0; index < count; index++) {
    const at = 34 + index * 12;
    font.writeUInt16BE(1, at); font.writeUInt16BE(1, at + 6);
    font.writeUInt16BE(familyLength, at + 8); font.writeUInt16BE(index * step, at + 10);
  }
  for (let index = 0; index < stringSize; index++) font[34 + count * 12 + index] = 33 + index % 94;
  return font;
}

test('uploaded font name records have individual and aggregate budgets and bounded mismatch diagnostics', async () => {
  const { parseLibraryFonts } = await import('./react-library-fonts.js');
  const { fontFamilyNames } = await import('../../scripts/design-consumer-fonts.js');
  const face = (font: Buffer) => [{ family: 'Missing Family', weight: '400', style: 'normal', dataBase64: font.toString('base64') }];
  const overlapping = overlappingNameFont(90, 1024);
  const cliNames = fontFamilyNames(overlapping);
  assert.equal(overlapping.length, 2228);
  assert.equal(cliNames.length, 90);
  assert.equal(cliNames.reduce((total, name) => total + Buffer.byteLength(name), 0), 92160, 'explicit CLI decoding retains its existing behavior');
  assert.throws(() => parseLibraryFonts(face(overlapping)), /font-name-total-budget-exceeded/);
  assert.throws(() => parseLibraryFonts(face(overlappingNameFont(4097, 1, 0))), /font-name-record-budget-exceeded/);
  assert.throws(() => parseLibraryFonts(face(overlappingNameFont(1, 1025))), /font-name-family-budget-exceeded/);
  let diagnostic = '';
  try { parseLibraryFonts(face(overlappingNameFont(16, 1024))); }
  catch (error) { diagnostic = (error as Error).message; }
  assert.match(diagnostic, /family-not-declared-by-font/);
  assert.ok(diagnostic.length < 1500, `mismatch output must be bounded, got ${diagnostic.length}`);
});
