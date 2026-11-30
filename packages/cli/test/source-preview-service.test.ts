import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { request } from 'node:http';
import { createReviewServer } from '../src/review-server.js';
import { createSourcePreviewService } from '../src/source-preview-service.js';
import { createPreviewSession } from '../src/source-preview-session.js';
import { createPreviewRegistry } from '../src/source-preview-registry.js';
import { canonicalJson } from '../../../core/contract-provenance.js';
const hash = (text: string) => createHash('sha256').update(text).digest('hex');
function review() {
  const root = { id: 'test.control', name: 'Control', version: '1.0.0', status: 'draft', description: 'Preview fixture', semantics: { element: 'span' }, props: [], states: [], anatomy: { root: { text: 'Review' } }, a11y: {}, bindings: { figma: { anchors: { fileKey: 'fixture', nodeId: '1:2', componentSetKey: null } }, code: { anchors: { importPath: './Control', export: 'Control' } } } };
  const html = '<button>Original</button>', authored = { kind: 'source-session-preview', html, sha256: hash(html), profileSha256: hash('profile'), contractSha256: hash('contract'), nativeSha256: hash('native'), fileKey: 'fixture', nodeId: '1:2', variants: [{ nodeId: '1:3', key: 'default', axes: {}, props: { checked: false, count: 0, label: null } }] };
  return { request: { rootId: root.id, contracts: [root], tokens: { primitives: {}, semantic: {}, light: {}, dark: {}, brands: {} }, icons: [] }, fonts: [], authored: { ...authored, bindingSha256: hash(canonicalJson(authored)) }, capture: { kind: 'ds-contracts-plugin-capture', version: 2, fileKey: 'fixture', nodeId: '1:2', fonts: [], variants: [{ nodeId: '1:3', name: 'Default', box: { png: Buffer.from('\x89PNG\r\n\x1a\n', 'latin1').toString('base64'), bounds: { width: 1, height: 1 } } }] } };
}
async function fixture(t: TestContext, close = async () => {}) {
  let launches = 0; const commands: any[] = [];
  const app = createReviewServer('.', { js: Buffer.from('script'), css: Buffer.from('style') }, undefined, async () => createSourcePreviewService(() => createPreviewSession(async () => {
    launches++; return { request: async command => { commands.push(command); return {}; }, close };
  })));
  await new Promise<void>(resolve => app.server.listen(0, '127.0.0.1', resolve));
  const address = app.server.address(); assert(address && typeof address === 'object'); const url = `http://127.0.0.1:${address.port}`;
  t.after(async () => { app.server.closeAllConnections(); await new Promise<void>(resolve => app.server.close(() => resolve())); await app.settled().catch(() => {}); });
  const call = (body: string | Buffer, headers: Record<string, string> = {}) => new Promise<{ status: number; body: any }>((resolve, reject) => {
    const req = request(url + '/api/authored-preview', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: url, 'Content-Length': String(Buffer.byteLength(body)), ...headers } }, res => {
      let text = ''; res.on('error', reject); res.on('data', chunk => text += chunk); res.on('end', () => { let value; try { value = JSON.parse(text); } catch { value = text; } resolve({ status: res.statusCode!, body: value }); });
    }); req.on('socket', socket => socket.on('error', reject)); req.on('error', reject); req.end(body);
  });
  const { token } = await (await fetch(url + '/api/authored-preview')).json() as { token: string };
  return { app, url, commands, launches: () => launches, call, post: (body: unknown) => call(JSON.stringify(body), { 'X-Preview-Token': token }), token };
}
test('source API rejects cross-origin, invalid and unpinned input before execution', async t => {
  const f = await fixture(t), input = review(); assert.equal(f.launches(), 0);
  for (const headers of [{ Origin: 'http://example.invalid' }, { Host: 'example.invalid' }, { 'Sec-Fetch-Site': 'cross-site' }, { Origin: '' }] as Array<Record<string,string>>) assert.equal((await f.call('{}', { 'X-Preview-Token': f.token, ...headers })).status, 403);
  assert.equal((await f.call('{}')).status, 403);
  assert.equal((await f.call('{}', { 'X-Preview-Token': f.token, 'Content-Type': 'text/plain' })).status, 415);
  for (const bytes of ['{', Buffer.from([0xff])]) assert.equal((await f.call(bytes, { 'X-Preview-Token': f.token })).status, 400);
  assert.equal((await f.call('x'.repeat(5 * 1024 ** 2 + 1), { 'X-Preview-Token': f.token })).status, 413);
  input.authored.html += 'changed'; assert.match((await f.post({ action: 'open', review: input })).body.error, /bytes-changed/);
  assert.equal(f.launches(), 0); assert.equal(await (await fetch(f.url + '/review.js')).text(), 'script');
});
test('explicit run preserves props; release revokes execution and old reviews stay usable', async t => {
  const f = await fixture(t), input = review(), opened = (await f.post({ action: 'open', review: input })).body;
  assert.equal(f.launches(), 0); const running = await f.post({ action: 'run', id: opened.id, epoch: opened.epoch, variant: '1:3' });
  assert.equal(running.status, 200); assert.equal(f.launches(), 1); assert.deepEqual(f.commands[0].source.variants, input.authored.variants);
  assert.equal((await f.post({ action: 'frame', id: opened.id, epoch: opened.epoch })).status, 400);
  await f.post({ action: 'release', id: opened.id }); assert.equal((await f.post({ action: 'run', id: opened.id, epoch: running.body.epoch, variant: '1:3' })).status, 400);
  const { authored, ...legacy } = input, old = (await f.post({ action: 'open', review: legacy })).body;
  assert.equal(old.attached, false); assert.match((await f.post({ action: 'run', id: old.id, epoch: old.epoch, variant: '1:3' })).body.error, /No original/);
  const reopened = (await f.post({ action: 'open', review: input })).body; assert.notEqual(reopened.id, opened.id); assert.equal(f.launches(), 1);
});
test('cleanup failure is returned through HTTP and blocks a different workspace', async t => {
  const f = await fixture(t, async () => { throw Error('remove failed'); });
  const a = (await f.post({ action: 'open', review: review() })).body, b = (await f.post({ action: 'open', review: review() })).body;
  await f.post({ action: 'run', id: a.id, epoch: a.epoch, variant: '1:3' });
  assert.match((await f.post({ action: 'release', id: a.id })).body.error, /remove failed/);
  assert.match((await f.post({ action: 'run', id: b.id, epoch: b.epoch, variant: '1:3' })).body.error, /cleanup failed/);
  assert.equal(f.launches(), 1); await assert.rejects(f.app.settled(), /remove failed/);
});
for (const bodyFirst of [true, false]) test(`failed shutdown drains all removals and requests (body first: ${bodyFirst})`, async t => {
  let remove!: () => void, closed = false, calls = 0; const tick = () => new Promise(resolve => setImmediate(resolve));
  const hold = new Promise<void>(resolve => { remove = resolve; }); t.after(() => remove());
  const f = await fixture(t, () => ++calls === 1 ? Promise.reject(Error('remove failed')) : hold);
  const a = (await f.post({ action: 'open', review: review() })).body, b = (await f.post({ action: 'open', review: review() })).body;
  for (const item of [a, b]) await f.post({ action: 'run', id: item.id, epoch: item.epoch, variant: '1:3' });
  const started = new Promise<void>(resolve => f.app.server.once('request', () => setImmediate(resolve)));
  const req = request(f.url + '/api/authored-preview', { method: 'POST', headers: {
    'Content-Type': 'application/json', Origin: f.url, 'X-Preview-Token': f.token,
  } }, res => res.resume()); req.on('error', () => {}); t.after(() => req.destroy());
  req.write('{'); await started;
  const closing = f.app.settled().finally(() => { closed = true; }), rejected = assert.rejects(closing, /remove failed/);
  await tick(); assert.equal(closed, false);
  if (bodyFirst) req.end('}'); else remove(); await tick(); assert.equal(closed, false);
  if (bodyFirst) remove(); else req.end('}'); await rejected; assert.equal(closed, true);
  assert.match((await f.post({ action: 'open', review: review() })).body.error, /cleanup failed/);
});
test('startup cleanup failure latches even when no driver was returned', async () => {
  let launches = 0;
  const s = createPreviewSession(async () => { launches++; throw Object.assign(Error('cleanup failed'), { code: 'source-preview-cleanup-failed' }); });
  const a = await s.open(JSON.stringify(review()));
  await assert.rejects(s.run(a.epoch, '1:3'), /cleanup failed/);
  await assert.rejects(s.settled(), /cleanup failed/);
  await assert.rejects(s.run(s.status().epoch, '1:3'), /cleanup failed/);
  assert.equal(launches, 1);
});
for (let delay = -2; delay < 14; delay++) test(`launch admission waits or refuses if removal began first (delay ${delay})`, async t => {
  let remove!: () => void, launches = 0; const events: string[] = [], hold = new Promise<void>(resolve => { remove = resolve; });
  const registry = createPreviewRegistry(() => createPreviewSession(async () => {
    events.push('launch ' + ++launches); return { request: async () => ({}), close: () => hold };
  }));
  t.after(async () => { remove(); await registry.close(); });
  const bytes = JSON.stringify(review()), a = await registry.open(bytes), b = await registry.open(bytes);
  await registry.run(a.id, a.epoch, '1:3');
  const release = () => { events.push('release'); return registry.release(a.id); }, early = delay === -1 ? release() : undefined;
  const running = registry.run(b.id, b.epoch, '1:3').catch(error => error);
  let task = Promise.resolve(); for (let i = 0; i < delay; i++) task = task.then(() => {});
  const releasing = early ?? (delay === -2 ? release() : task.then(release));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(launches === 2 && events.indexOf('release') < events.indexOf('launch 2'), false);
  remove(); await releasing; const outcome = await running;
  if (outcome instanceof Error) assert.match(outcome.message, /changed during preparation; run again/); else assert.equal(launches, 2);
});
