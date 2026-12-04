import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createLibraryExecution } from '../src/mcp/library-execution.mjs';
import { sessionFixture } from './roundtrip-fixture.mjs';
import { createLibrarySession } from '../src/mcp/library-session.mjs';
import { acquireSession } from '../src/mcp/lease.mjs';
const hash = b => createHash('sha256').update(b).digest('hex');
function fixture(t) {
  const base = path.resolve(process.cwd().endsWith('/packages/cli') ? '../../private' : 'private', 'library-execution-tests'); fs.mkdirSync(base, { recursive: true });
  const root = fs.mkdtempSync(path.join(base, 'case-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const session = path.join(root, 'session'), directory = session + '.library'; fs.mkdirSync(directory);
  const write = (f, v) => fs.writeFileSync(f, typeof v === 'string' ? v : JSON.stringify(v));
  const runtime = path.join(root, 'runtime'); write(runtime, 'runtime');
  const members = ['a', 'b', 'c'].map(id => {
    const file = path.join(root, id + '.tsx'); write(file, id);
    const profile = { component: { id }, figma: { fileKey: 'authorized' } }; write(path.join(directory, id + '.json'), profile);
    return { id, profile, requires: id === 'b' ? ['a'] : [], inspection: { registrationFiles: [{ file, resolvedFile: file, sha256: hash(id) }] } };
  });
  const registration = () => ({ digest: 'approved', plan: { order: ['a', 'b', 'c'], members } });
  const config = { root, session, runtime: [runtime] }, calls = [], leases = new Set();
  let fail, waiting, resume, cancelled = false, failure = 'missing-owned-glyph', closeFailure = false, closeWait, closeResume, onCall = () => {};
  const acquire = s => { assert(!leases.has(s)); const release = acquireSession(s); leases.add(s); return () => { release(); leases.delete(s); }; };
  const createChild = c => ({
    async call() {
      const id = path.basename(c.session); calls.push(id); onCall(c);
      if (waiting === id) { await new Promise(r => { resume = r; }); if (cancelled) throw Error('cancelled'); }
      if (fail === id) throw Error(failure);
      fs.mkdirSync(c.session, { recursive: true });
      const m = members.find(m => m.id === id), native = { board: id + '-native' }, code = 'accepted native operation';
      const before = { root, profile: m.profile, stage: 'awaiting-figma', inputs: m.inspection.registrationFiles };
      write(path.join(c.session, 'session.json'), { ...before, stage: 'ready', native });
      write(path.join(c.session, 'mcp-operation.json'), { operationId: id, phase: 'complete', action: 'accept', fileKey: 'authorized', native, code, before, profileHash: hash(fs.readFileSync(c.profile)), codeSha256: hash(code) });
      write(path.join(c.session, 'mcp-dispatch.json'), { operationId: id, phase: 'result-saved', codeSha256: hash(code), result: { fileKey: 'authorized', value: native } });
    },
    async cancel() { cancelled = true; resume?.(); }, async close() { if (closeWait) await new Promise(r => { closeResume = r; }); if (closeFailure) throw Error('child-cleanup-failed'); },
  });
  const make = () => createLibraryExecution(config, registration, createChild, acquire);
  return { root, session, directory, members, config, calls, leases, write, make, onCall: fn => { onCall = fn; }, fail: (id, error) => { fail = id; failure = error ?? failure; }, wait: id => { waiting = id; }, failClose: () => { closeFailure = true; }, holdClose: () => { closeWait = true; }, releaseClose: () => { closeWait = false; closeResume?.(); } };
}
test('failed member blocks its dependents, independent member finishes, reopened host retries only failure', async t => {
  const f = fixture(t); let w = f.make(); f.fail('a');
  let r = await w.advance(); assert.equal(r.members.a.status, 'failed'); assert.equal(r.members.b.status, 'dependency-blocked');
  r = await w.advance(); assert.equal(r.advanced, 'c'); assert.equal(r.members.c.status, 'succeeded');
  assert.equal((await w.advance()).status, 'partial'); await w.close();
  w = f.make(); f.fail(undefined); r = await w.advance({ retry: 'a' }); assert.equal(r.members.a.attempts, 2);
  r = await w.advance(); assert.equal(r.status, 'prepared'); assert.deepEqual(f.calls, ['a', 'c', 'a', 'b']); assert.equal(f.leases.size, 0);
  assert.equal((await w.advance()).status, 'prepared'); assert.equal(f.calls.length, 4); assert(!JSON.stringify(r).includes('resolvedFile'));
  await assert.rejects(w.advance({ retry: 'c' }), /retry-requires/);
});
test('completed child recovers after interrupted outer journal without another native write', async t => {
  const f = fixture(t), w = f.make(); await w.advance();
  const journal = path.join(f.directory, '.execution.json'), state = JSON.parse(fs.readFileSync(journal));
  state.members.a.status = 'running'; delete state.members.a.receipt; f.write(journal, state); await w.close();
  const reopened = f.make(); assert.equal(reopened.status().members.a.status, 'interrupted');
  await reopened.advance({ retry: 'a' }); assert.deepEqual(f.calls, ['a']); assert.equal(reopened.status().members.a.status, 'succeeded');
});
test('source and saved receipt changes remain stale, never become zero-work success', async t => {
  const f = fixture(t), w = f.make(); await w.advance();
  f.write(path.join(f.root, 'a.tsx'), 'changed'); let r = w.status(); assert.equal(r.members.a.status, 'stale'); assert.equal(r.members.b.status, 'dependency-blocked');
  f.write(path.join(f.root, 'a.tsx'), 'a'); f.write(path.join(f.directory, 'a/session.json'), '{}');
  assert.equal(w.status().members.a.status, 'stale'); await w.advance(); assert.deepEqual(f.calls, ['a', 'c']);
});
test('cancellation drains active work and does not advance another member', async t => {
  const f = fixture(t), w = f.make(); f.wait('a'); const pending = w.advance();
  await new Promise(r => setImmediate(r)); await assert.rejects(w.advance(), /in-progress/); await w.cancel();
  const r = await pending; assert.equal(r.members.a.status, 'failed'); assert.deepEqual(f.calls, ['a']); assert.equal(f.leases.size, 0);
});
test('runtime replacement and changed input before execution refuse', async t => {
  const f = fixture(t), w = f.make(); f.write(path.join(f.root, 'a.tsx'), 'changed');
  const r = await w.advance(); assert.match(r.error, /inputs-changed/); assert.deepEqual(f.calls, []);
  f.write(f.config.runtime[0], 'other runtime'); assert.throws(() => w.status(), /runtime-changed/);
  assert.throws(() => f.make().status(), /context-changed/);
});
test('unknown native write is visible and never automatically retried', async t => {
  const f = fixture(t), w = f.make(); f.fail('a', 'figma-write-outcome-unknown');
  assert.equal((await w.advance()).members.a.status, 'uncertain');
  await assert.rejects(w.advance({ retry: 'a' }), /retry-requires-failed/);
  assert.equal((await w.advance()).advanced, 'c'); assert.deepEqual(f.calls, ['a', 'c']);
});
test('ordinary transport timeout after a durable dispatch is uncertain', async t => {
  const f = fixture(t), w = f.make(); fs.mkdirSync(path.join(f.directory, 'a')); f.write(path.join(f.directory, 'a/mcp-dispatch.json'), { phase: 'dispatching', operationId: 'a' }); f.fail('a', 'Request timed out');
  assert.equal((await w.advance()).members.a.status, 'uncertain'); await assert.rejects(w.advance({ retry: 'a' }), /retry-requires/); assert.deepEqual(f.calls, ['a']);
});
test('lost known journal refuses rather than losing failed attempts', async t => {
  const f = fixture(t), w = f.make(); f.fail('a'); await w.advance();
  fs.unlinkSync(path.join(f.directory, '.execution.json')); assert.throws(() => w.status(), /execution-missing/); assert.throws(() => f.make().status(), /execution-missing/);
  await assert.rejects(w.advance(), /execution-missing/); assert.deepEqual(f.calls, ['a']);
});
test('missing success receipt refuses and incomplete dispatch cannot be adopted', async t => {
  const f = fixture(t), w = f.make(); await w.advance();
  const journal = path.join(f.directory, '.execution.json'), state = JSON.parse(fs.readFileSync(journal)); delete state.members.a.receipt; f.write(journal, state);
  assert.throws(() => w.status(), /receipt-missing/);
  state.members.a.status = 'running'; f.write(journal, state);
  const file = path.join(f.directory, 'a/mcp-dispatch.json'), dispatch = JSON.parse(fs.readFileSync(file)); dispatch.result.value = { board: 'different' }; f.write(file, dispatch);
  assert.match((await w.advance({ retry: 'a' })).error, /acceptance-incomplete/); assert.deepEqual(f.calls, ['a']);
});
test('failed cleanup retains the child lease and blocks every following member across reopen', async t => {
  const f = fixture(t), w = f.make(); f.failClose(); await assert.rejects(w.advance(), /cleanup-failed/);
  assert.equal(w.status().members.a.status, 'cleanup-required'); assert.equal(f.leases.size, 1);
  await assert.rejects(w.advance(), /cleanup-required/); await assert.rejects(f.make().advance(), /cleanup-required/); assert.deepEqual(f.calls, ['a']);
});
test('cancel resolves only after child close and lease release', async t => {
  const f = fixture(t), w = f.make(); f.wait('a'); f.holdClose(); const pending = w.advance();
  await new Promise(r => setImmediate(r)); let finished = false; const cancel = w.cancel().then(() => { finished = true; });
  await new Promise(r => setImmediate(r)); assert.equal(finished, false); assert.equal(f.leases.size, 1);
  f.releaseClose(); await cancel; assert.equal(f.leases.size, 0); assert.equal((await pending).members.a.status, 'failed');
});
test('interrupted outer journal refuses altered accepted source bundle', async t => {
  const f = fixture(t), w = f.make(); await w.advance();
  const journal = path.join(f.directory, '.execution.json'), state = JSON.parse(fs.readFileSync(journal)); state.members.a.status = 'running'; delete state.members.a.receipt; f.write(journal, state);
  const file = path.join(f.directory, 'a/session.json'), session = JSON.parse(fs.readFileSync(file)); session.bundle = { changed: true }; f.write(file, session);
  const r = await f.make().advance({ retry: 'a' }); assert.equal(r.members.a.status, 'failed'); assert.match(r.error, /session-continuity/); assert.deepEqual(f.calls, ['a']);
});

test('rebound library cannot receive failure journals or release another directory lock', async t => {
  const f = fixture(t), w = f.make(), foreign = path.join(f.root, 'foreign'); fs.mkdirSync(foreign); fs.mkdirSync(path.join(foreign, 'a.mcp-lock'));
  f.onCall(() => { fs.renameSync(f.directory, f.directory + '-preserved'); fs.symlinkSync(foreign, f.directory); throw Error('child refused'); });
  await assert.rejects(w.advance(), /directory-changed|lock-changed/); assert.deepEqual(fs.readdirSync(foreign), ['a.mcp-lock']); assert(fs.existsSync(f.directory + '-preserved/a.mcp-lock')); assert.equal(JSON.parse(fs.readFileSync(f.directory + '-preserved/.execution.json')).members.a.status, 'running');
});
for (const memberId of ['execution', 'execution-started', 'runtime', 'input']) test('existing child workflow guards ' + memberId + ' with owned backend and lease', async t => {
  const f = sessionFixture(t), root = f.dir, session = path.join(root, 'library'), directory = session + '.library'; fs.mkdirSync(directory);
  const profile = f.state.profile; f.save('input.txt', 'input'); f.save('control.json', {}); f.save('runtime-input', 'runtime');
  const inputs = [{ file: path.join(root, 'input.txt'), resolvedFile: path.join(root, 'input.txt'), sha256: hash('input') }];
  f.save('template.json', { version: 1, root, profile, bundle: f.B, inputs, stage: 'starting' });
  f.save('library.library/' + memberId + '.json', profile);
  const cli = new URL('./mcp-child-fixture.mjs', import.meta.url).pathname;
  const config = { root, session, cli, runtime: [cli, path.join(root, 'runtime-input')] }, registration = () => ({ digest: 'reviewed', plan: { order: [memberId], members: [{ id: memberId, profile, requires: [], inspection: { registrationFiles: inputs } }] } });
  let connections = 0, writes = 0, closes = 0;
  const connect = async () => { connections++; return { ready: async () => { if (memberId === 'runtime') f.save('runtime-input', 'changed'); if (memberId === 'input') { f.save('same-bytes', 'input'); fs.unlinkSync(inputs[0].file); fs.symlinkSync(path.join(root, 'same-bytes'), inputs[0].file); } }, execute: async () => { writes++; return { fileKey: profile.figma.fileKey, value: { board: '1:1', parent: { id: '1:2' }, tokens: {}, variants: [] } }; }, close: async () => { closes++; } }; };
  const w = createLibrarySession(config, registration, connect);
  const result = await w.call('prepare_library', {});
  if (['runtime', 'input'].includes(memberId)) { assert.match(result.error, /runtime-changed|inputs-changed/); assert.equal(writes, 0); await w.close(); assert.equal(closes, 1); return; }
  assert.equal(result.status, 'prepared'); assert.equal(writes, 1); assert.equal(connections, 1); assert.equal(closes, 0); assert(!fs.existsSync(path.join(directory, memberId + '.mcp-lock')));
  await w.close(); assert.equal(closes, 1);
  const reopened = createLibrarySession(config, registration, connect); assert.equal((await reopened.call('prepare_library', {})).status, 'prepared'); assert.equal(writes, 1); assert.equal(connections, 1); await reopened.close(); assert.equal(closes, 1);
});
