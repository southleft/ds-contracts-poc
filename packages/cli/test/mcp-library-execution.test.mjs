import {createLibrarySync,planEpoch,readSyncRegistration,syncRegistration} from '../src/mcp/library-sync.mjs';
import {canonical} from '../src/mcp/library-plan.mjs';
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
    const profile = { component: { id }, figma: { fileKey: 'authorized' },tokens:{own:{file,tier:'semantic'}} }; write(path.join(directory, id + '.json'), profile);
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
      const before = { root, profile: m.profile, stage: 'awaiting-figma', inputs: m.inspection.registrationFiles.map(p=>({...p,sha256:hash(fs.readFileSync(p.file))})) };
      write(path.join(c.session, 'session.json'), { ...before, stage: 'ready', native });
      write(path.join(c.session, 'mcp-operation.json'), { operationId: id, phase: 'complete', action: 'accept', fileKey: 'authorized', native, code, before, profileHash: hash(fs.readFileSync(c.profile)), codeSha256: hash(code) });
      write(path.join(c.session, 'mcp-dispatch.json'), { operationId: id, phase: 'result-saved', codeSha256: hash(code), result: { fileKey: 'authorized', value: native } });
    },
    async cancel() { cancelled = true; resume?.(); }, async close() { if (closeWait) await new Promise(r => { closeResume = r; }); if (closeFailure) throw Error('child-cleanup-failed'); },
  });
  const make = () => createLibraryExecution(config, registration, createChild, acquire);
  return { root, session, directory, members, config, calls, leases, write, make, createChild, acquire, registration, onCall: fn => { onCall = fn; }, fail: (id, error) => { fail = id; failure = error ?? failure; }, wait: id => { waiting = id; }, failClose: () => { closeFailure = true; }, holdClose: () => { closeWait = true; }, releaseClose: () => { closeWait = false; closeResume?.(); } };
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
test('an incomplete component reference refuses before child dispatch while independent work continues',async t=>{
  const f=fixture(t);f.members[1].references={occurrence:{id:'a'}};const w=f.make();await w.advance();
  const result=await w.advance();assert.equal(result.advanced,'b');assert.equal(result.members.b.status,'failed');assert.deepEqual(f.calls,['a']);assert.equal(w.status().members.b.attempts,1);assert.equal((await w.advance()).advanced,'c');assert.deepEqual(f.calls,['a','c']);await w.close();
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
  const file = path.join(f.directory,'a',fs.readdirSync(path.join(f.directory,'a')).find(n=>n.startsWith('.acceptance-'))), proof=JSON.parse(fs.readFileSync(file)); proof.dispatch.result.value={board:'different'};f.write(file,proof);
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

function shared(f){const file=path.join(f.root,'shared.json');f.write(file,'old');for(const m of f.members){m.profile.tokens.shared={file,tier:'semantic'};f.write(path.join(f.directory,m.id+'.json'),m.profile);m.inspection.registrationFiles.push({file,resolvedFile:file,sha256:hash('old')});}const registration=()=>{const r=f.registration();r.plan.inputReaders=Object.fromEntries([...new Set(f.members.flatMap(m=>m.inspection.registrationFiles.map(p=>p.file)))].map(file=>[file,f.members.filter(m=>m.inspection.registrationFiles.some(p=>p.file===file)).map(m=>m.id)]));return r;};const make=()=>createLibrarySync(f.config,registration,(e,check)=>createLibraryExecution(f.config,()=>({digest:e.digest,plan:e.review.plan}),f.createChild,f.acquire,{key:'sync-'+e.operation,sync:true,check}));return {file,registration,make};}
async function prepareAll(f){const w=f.make();for(let i=0;i<3;i++)await w.advance();await w.close();}
test('shared epoch adopts only current initiating member, preserves successes through failure/reopen, and restores in a second epoch',async t=>{
 const f=fixture(t),s=shared(f);await prepareAll(f);f.write(s.file,'new');await f.createChild({...f.config,session:path.join(f.directory,'a'),profile:path.join(f.directory,'a.json')}).call();
 let w=s.make(),review=w.review('accent-change');assert.deepEqual(review.order,['a','b','c']);let r=await w.advance(review);assert.equal(r.advanced,'a');assert.deepEqual(f.calls,['a','b','c','a']);
 f.fail('b');r=await w.advance(review);assert.equal(r.members.b.status,'failed');assert.throws(()=>w.review('supersede'),/incomplete/);r=await w.advance(review);assert.equal(r.members.c.status,'succeeded');const c=fs.readFileSync(path.join(f.directory,'c/session.json'));await w.close();
 w=s.make();f.fail(undefined);r=await w.advance({...review,retry:'b'});assert.equal(r.status,'synchronized');assert.equal(r.members.b.attempts,2);assert.deepEqual(fs.readFileSync(path.join(f.directory,'c/session.json')),c);assert.deepEqual(f.calls,['a','b','c','a','b','c','b']);
 assert.equal((await w.advance(review)).status,'synchronized');assert.equal(f.calls.length,7);f.write(s.file,'old');const restore=w.review('restore-accent');assert.equal(restore.changes[0].beforeSha256,hash('new'));for(let i=0;i<3;i++)r=await w.advance(restore);assert.equal(r.status,'synchronized');assert.equal(f.calls.length,10);assert.equal(w.status('accent-change').status,'stale');
});
test('sync review pins names, all current inputs, paths, runtime and undeclared captured dependencies',async t=>{
 const f=fixture(t),s=shared(f);await prepareAll(f);f.write(s.file,'new');let w=s.make(),r=w.review('one'),other=w.review('two');assert.notEqual(r.digest,other.digest);await assert.rejects(w.advance(r),/review-required/);
 f.write(path.join(f.root,'c.tsx'),'changed');await assert.rejects(w.advance(other),/inputs-changed/);assert.equal(f.calls.length,3);f.write(path.join(f.root,'c.tsx'),'c');r=w.review('one');
 const original=s.file+'-preserved';fs.renameSync(s.file,original);fs.symlinkSync(original,s.file);await assert.rejects(w.advance(r),/path-changed/);fs.unlinkSync(s.file);fs.renameSync(original,s.file);
 const input=path.join(f.root,'dependency.js');f.write(input,'original');const state=JSON.parse(fs.readFileSync(path.join(f.directory,'a/session.json')));state.inputs.push({file:input,sha256:hash('original')});f.write(path.join(f.directory,'a/session.json'),state);r=w.review('runtime-input');f.write(input,'changed');await assert.rejects(w.advance(r),/prerequisite-changed/);assert.throws(()=>w.review('changed-dependency'),/undeclared-input-changed/);f.write(input,'original');
 f.write(f.config.runtime[0],'other');assert.throws(()=>w.review('new-runtime'),/runtime-changed/);
});
test('partial epoch source drift refuses, missing journal refuses, and cleanup blocks after reopen',async t=>{
 const f=fixture(t),s=shared(f);await prepareAll(f);f.write(s.file,'new');let w=s.make(),r=w.review('change');await w.advance(r);f.write(s.file,'late');assert.equal(w.status('change').status,'stale');await assert.rejects(w.advance(r),/inputs-changed/);f.write(s.file,'new');f.failClose();await assert.rejects(w.advance(r),/cleanup-failed/);assert.equal(w.cleanupRequired(),true);await w.close();w=s.make();assert.equal(w.cleanupRequired(),true);await assert.rejects(w.advance(r),/cleanup-required/);fs.unlinkSync(path.join(f.directory,'.sync.json'));assert.throws(()=>w.incomplete(),/journal-missing/);
});
test('epoch planner rejects conflicting aliases and retains external prerequisites',t=>{
 const f=fixture(t),s=shared(f),reg=s.registration(),pins=[...new Map(f.members.flatMap(m=>m.inspection.registrationFiles).map(p=>[p.file,p])).values()];const current=pins.map(p=>({...p,sha256:p.file.endsWith('b.tsx')?hash('new'):p.sha256}));const plan=planEpoch(reg,pins,current);assert.deepEqual(plan.order,['b']);assert.deepEqual(plan.externalDependencies.b,['a']);assert.deepEqual(plan.plan.members.find(m=>m.id==='b').requires,[]);
 const alias={...pins[0],file:pins[0].file+'-alias'};f.members[0].inspection.registrationFiles.push(alias);assert.throws(()=>planEpoch(reg,[...pins,alias],[...current,{...alias,sha256:hash('other')}]),/physical-input/);
});
test('approved sync reconstruction retains original reference prerequisites and refuses a rehashed replacement plan',async t=>{
 const f=fixture(t),s=shared(f);await prepareAll(f);f.write(s.file,'new');const w=s.make(),review=w.review('change');await w.advance(review);await w.close();
 const file=path.join(f.directory,'.sync.json'),bytes=fs.readFileSync(file),state=JSON.parse(bytes),initial=s.registration();
 const reconstructed=readSyncRegistration(f.config,initial,'change',review.digest);
 assert.deepEqual(reconstructed.sourceEpoch,{registrationDigest:initial.digest,operation:'change'});assert.deepEqual(reconstructed.referencePlan.members.find(m=>m.id==='b').requires,['a']);
 const pins=[...new Map(initial.plan.members.flatMap(m=>m.inspection.registrationFiles).map(p=>[p.file,p])).values()],partial=planEpoch(initial,pins,pins.map(p=>({...p,sha256:p.file.endsWith('b.tsx')?hash('next'):p.sha256})));
 const partialRegistration=syncRegistration(initial,{digest:'next',operation:'partial',review:partial});assert.deepEqual(partialRegistration.plan.members.find(m=>m.id==='b').requires,[]);assert.deepEqual(partialRegistration.referencePlan.members.find(m=>m.id==='b').requires,['a']);
 for(const mutate of [e=>{e.review.plan.members[0].profile.component={id:'replacement'};},e=>{e.review.plan.order.reverse();},e=>{e.review.externalDependencies.b=['c'];},e=>{e.review.baseline='replacement';},e=>{e.review.current.pop();}]){
  const changed=structuredClone(state);mutate(changed.epochs[0]);changed.epochs[0].digest=hash(canonical(changed.epochs[0].review));f.write(file,changed);
  assert.throws(()=>readSyncRegistration(f.config,initial,'change',changed.epochs[0].digest),/sync-plan-changed|epoch-changed|coverage/);
  const reopened=s.make();assert.throws(()=>reopened.status('change'),/sync-plan-changed|epoch-changed|coverage/);await reopened.close();
 }fs.writeFileSync(file,bytes);
 f.write(s.file,'late');assert.throws(()=>readSyncRegistration(f.config,initial,'change',review.digest),/approved-input-changed/);f.write(s.file,'new');
 assert.throws(()=>readSyncRegistration(f.config,initial,'change','0'.repeat(64)),/approved-epoch-required/);assert.throws(()=>readSyncRegistration(f.config,initial,'../change',review.digest),/sync-operation/);
});
test('sync reconstruction verifies the complete history and current physical paths without dispatch',async t=>{
 const f=fixture(t),s=shared(f);await prepareAll(f);let w=s.make();f.write(s.file,'new');const first=w.review('first');for(let i=0;i<3;i++)await w.advance(first);f.write(s.file,'old');const second=w.review('second');for(let i=0;i<3;i++)await w.advance(second);f.write(s.file,'new');const third=w.review('third');await w.advance(third);await w.close();
 const file=path.join(f.directory,'.sync.json'),bytes=fs.readFileSync(file),saved=JSON.parse(bytes),calls=f.calls.length;
 assert.equal(readSyncRegistration(f.config,s.registration(),'third',third.digest).digest,third.digest);assert.equal(f.calls.length,calls);
 assert.throws(()=>readSyncRegistration(f.config,s.registration(),'first',first.digest),/epoch-superseded/);
 for(const mutate of [s=>{s.epochs.reverse();},s=>{s.epochs[0].complete=false;},s=>{s.epochs.push(s.epochs[0]);},s=>{s.epochs[1].review.runtime={};s.epochs[1].digest=hash(canonical(s.epochs[1].review));}]){const next=structuredClone(saved);mutate(next);f.write(file,next);assert.throws(()=>readSyncRegistration(f.config,s.registration(),'third',third.digest),/epoch-order|epoch-changed/);}fs.writeFileSync(file,bytes);
 const alternate=s.file+'-alternate';fs.renameSync(s.file,alternate);fs.symlinkSync(alternate,s.file);assert.throws(()=>readSyncRegistration(f.config,s.registration(),'third',third.digest),/approved-input-changed/);fs.unlinkSync(s.file);fs.renameSync(alternate,s.file);
 f.write(f.config.runtime[0],'changed');assert.throws(()=>readSyncRegistration(f.config,s.registration(),'third',third.digest),/context-changed/);assert.equal(f.calls.length,calls);
});
test('blocked execution seals all approved evidence before an executor journal exists',async t=>{
 const f=fixture(t),s=shared(f);await prepareAll(f);
 const extra=path.join(f.root,'parent-import.js');f.write(extra,'original imported input');
 for(const name of ['session.json','mcp-operation.json']){const file=path.join(f.directory,'b',name),v=JSON.parse(fs.readFileSync(file));(name==='session.json'?v:v.before).inputs.push({file:extra,sha256:hash('original imported input')});f.write(file,v);}
 f.write(path.join(f.root,'b.tsx'),'updated');const w=createLibrarySync(f.config,s.registration,()=>({advance:async()=>({status:'blocked'}),status:()=>({status:'partial',members:{}}),close:async()=>{},accepted:id=>f.make().accepted(id)})),review=w.review('parent-change'),result=await w.advance(review);assert.equal(result.status,'blocked');
 assert(!fs.existsSync(path.join(f.directory,'.sync-parent-change.json')));const approved=path.join(f.directory,'.sync-review-parent-change.json'),sealed=fs.readFileSync(approved);
 assert(JSON.parse(sealed).extraPins.some(p=>p.file===extra));assert.equal(readSyncRegistration(f.config,s.registration(),review.operation,review.digest).digest,review.digest);
 const file=path.join(f.directory,'.sync.json'),original=fs.readFileSync(file),state=JSON.parse(original);state.epochs[0].review.extraPins=[];state.epochs[0].digest=hash(canonical(state.epochs[0].review));f.write(file,state);f.write(extra,'changed imported input');
 assert.throws(()=>readSyncRegistration(f.config,s.registration(),review.operation,state.epochs[0].digest),/approved-review-changed/);assert.throws(()=>w.status(review.operation),/approved-review-changed/);assert(fs.readFileSync(approved).equals(sealed));
 fs.writeFileSync(file,original);f.write(extra,'original imported input');fs.unlinkSync(approved);assert.throws(()=>readSyncRegistration(f.config,s.registration(),review.operation,review.digest),/review-unpinned/);assert.equal(w.status(review.operation).status,'partial');await w.close();
});
test('partial approval writes leave no final seal and retry without native dispatch',async t=>{
 const f=fixture(t),s=shared(f);await prepareAll(f);f.write(s.file,'new');const w=s.make(),review=w.review('recover'),original=fs.writeFileSync;
 fs.writeFileSync=(file,bytes,...args)=>{if(String(file).includes('.sync-review-recover.json.')){original(file,String(bytes).slice(0,10),...args);throw Object.assign(Error('partial seal write'),{code:'EIO'});}return original(file,bytes,...args);};
 try{await assert.rejects(w.advance(review),/partial seal write/);}finally{fs.writeFileSync=original;}
 assert.equal(f.calls.length,3);assert(!fs.existsSync(path.join(f.directory,'.sync.json')));assert(!fs.readdirSync(f.directory).some(name=>name.startsWith('.sync-review-recover.json')));
 assert.equal((await w.advance(review)).advanced,'a');const file=path.join(f.directory,'.sync-review-recover.json'),sealed=fs.readFileSync(file);assert.equal(hash(sealed),review.digest);await w.close();
 const reopened=s.make();await reopened.advance(review);assert(fs.readFileSync(file).equals(sealed));await reopened.close();
});
for(const interruption of ['cancel','late-input'])test('actual child sync saves native success before '+interruption+' and resumes without reconnect or replay',async t=>{
 const f=sessionFixture(t),root=f.dir,session=path.join(root,'library'),directory=session+'.library';fs.mkdirSync(directory);const member=path.join(directory,'member'),profile={...f.state.profile,tokens:{...f.state.profile.tokens,epoch:{file:'input.txt',tier:'semantic'}}},file=path.join(root,'input.txt'),pins=[{file,resolvedFile:file,sha256:hash('before')}];f.save('input.txt','before');f.save('control.json',{});f.save('library.library/member.json',profile);f.save('template.json',{...f.state,root,profile,stage:'starting',inputs:pins});
 const cli=new URL('./mcp-child-fixture.mjs',import.meta.url).pathname,config={root,session,cli,runtime:[cli]},registration=()=>({digest:'binding',plan:{order:['member'],inputReaders:{[file]:['member']},members:[{id:'member',profile,requires:[],inspection:{registrationFiles:pins}}]}});let writes=0,hold=false,release,startedResolve;const started=new Promise(r=>startedResolve=r),native={...f.after,board:'1:1',parent:{id:'1:2'}};
 const w=createLibrarySession(config,registration,async()=>({ready:async()=>{},execute:async()=>{writes++;if(hold){startedResolve();await new Promise(r=>release=r);if(interruption==='late-input')f.save('input.txt','late');}return {fileKey:profile.figma.fileKey,value:native};},cancel:()=>{},close:async()=>{}}));assert.equal((await w.call('prepare_library',{})).status,'prepared');f.save('input.txt','after');const review=await w.call('review_library_sync',{operation:'change'}),args={operation:'change',digest:review.digest};hold=true;
 const pending=w.call('sync_library',args),refused=assert.rejects(pending,/cancelled|inputs-changed/);await started;const cancelled=interruption==='cancel'?w.cancel():Promise.resolve();await Promise.resolve();release();await refused;await cancelled;f.save('input.txt','after');await w.close();assert.equal(JSON.parse(fs.readFileSync(path.join(member,'mcp-dispatch.json'))).phase,'result-saved');assert(!fs.existsSync(member+'.mcp-lock'));
 const reopened=createLibrarySession(config,registration,async()=>{throw Error('must recover saved result without connecting');});await assert.rejects(reopened.call('library_component',{member:'member',tool:'read_component_changes',arguments:{}}),/sync-incomplete/);assert.equal((await reopened.call('library_component',{member:'member',tool:'component_status',arguments:{}})).result.stage,'awaiting-figma');const result=await reopened.call('sync_library',{...args,retry:'member'});assert.equal(result.status,'synchronized');assert.equal(writes,2);await reopened.close();
});
test('external prerequisite receipt changes refuse before advancing its dependent',async t=>{
 const f=fixture(t),s=shared(f);await prepareAll(f);f.write(path.join(f.root,'b.tsx'),'changed');const w=s.make();assert.throws(()=>w.review(123),/invalid-library-sync/);const r=w.review('child-change');assert.deepEqual(r.order,['b']);assert.deepEqual(r.externalDependencies.b,['a']);f.write(path.join(f.directory,'a',fs.readdirSync(path.join(f.directory,'a')).find(n=>n.startsWith('.acceptance-'))),{});await assert.rejects(w.advance(r),/prerequisite-changed/);assert.equal(f.calls.length,3);
});
test('a byte-stable but stale outside prerequisite cannot qualify a dependent-only epoch',async t=>{
 const f=fixture(t),s=shared(f);await prepareAll(f);const a=path.join(f.root,'a.tsx');f.write(a,'edited');await f.createChild({...f.config,session:path.join(f.directory,'a'),profile:path.join(f.directory,'a.json')}).call();f.write(a,'a');f.write(path.join(f.root,'b.tsx'),'edited');const w=s.make();assert.throws(()=>w.review('dependent-only'),/child-inputs-changed/);assert.equal(f.calls.length,4);
});
test('pending member read refuses epoch admission and stays recoverable through discard',async t=>{
 const f=sessionFixture(t),root=f.dir,session=path.join(root,'library'),directory=session+'.library';fs.mkdirSync(directory);const profile={...f.state.profile,tokens:{...f.state.profile.tokens,epoch:{file:'input.txt',tier:'semantic'}}},file=path.join(root,'input.txt'),pins=[{file,resolvedFile:file,sha256:hash('before')}];f.save('input.txt','before');f.save('control.json',{});f.save('library.library/member.json',profile);f.save('template.json',{...f.state,root,profile,stage:'starting',inputs:pins});const cli=new URL('./mcp-child-fixture.mjs',import.meta.url).pathname,config={root,session,cli,runtime:[cli]},registration=()=>({digest:'binding',plan:{order:['member'],inputReaders:{[file]:['member']},members:[{id:'member',profile,requires:[],inspection:{registrationFiles:pins}}]}});let unavailable=false,writes=0;const native={...f.after,board:'1:1',parent:{id:'1:2'}},w=createLibrarySession(config,registration,async()=>({ready:async()=>{if(unavailable)throw Error('bridge-unavailable');},execute:async()=>{writes++;return {fileKey:profile.figma.fileKey,value:native};},close:async()=>{}}));await w.call('prepare_library',{});unavailable=true;
 await assert.rejects(w.call('library_component',{member:'member',tool:'read_component_changes',arguments:{}}),/bridge-unavailable/);f.save('input.txt','after');await assert.rejects(w.call('review_library_sync',{operation:'change'}),/pending-operation/);assert(!fs.existsSync(path.join(directory,'.sync.json')));unavailable=false;await w.call('library_component',{member:'member',tool:'discard_component_changes',arguments:{}});const review=await w.call('review_library_sync',{operation:'change'});assert.equal((await w.call('sync_library',{operation:'change',digest:review.digest})).status,'synchronized');assert.equal(writes,2);await w.close();
});
test('known unsupported source edits refuse before accepting an immutable epoch',async t=>{
 const f=fixture(t),s=shared(f);delete f.members[0].profile.tokens.own;f.write(path.join(f.directory,'a.json'),f.members[0].profile);await prepareAll(f);f.write(path.join(f.root,'a.tsx'),'unsupported code edit');const w=s.make();assert.throws(()=>w.review('code-edit'),/unsupported-source-edit/);assert(!fs.existsSync(path.join(f.directory,'.sync.json')));assert.equal(w.incomplete(),false);assert.equal(f.calls.length,3);
});

test('unchanged reads preserve immutable acceptance across reopen; changed evidence still blocks dependents',async t=>{
 const f=fixture(t),w=f.make();await w.advance();const before=w.accepted('a'),proof=before.files.find(p=>path.basename(p.file).startsWith('.acceptance-')).file;
 for(const file of ['mcp-operation.json','mcp-dispatch.json'])f.write(path.join(f.directory,'a',file),{action:'review',phase:'complete'});
 await w.close();const reopened=f.make();assert.equal(reopened.status().members.a.status,'succeeded');assert.deepEqual(reopened.accepted('a'),before);assert.equal((await reopened.advance()).advanced,'b');assert.deepEqual(f.calls,['a','b']);
 const bytes=fs.readFileSync(proof);f.write(proof,'{}');assert.equal(reopened.status().members.a.status,'stale');fs.writeFileSync(proof,bytes);assert.equal(reopened.status().members.a.status,'succeeded');
 const file=path.join(f.directory,'a/session.json'),state=JSON.parse(fs.readFileSync(file));state.native.board='changed';f.write(file,state);assert.equal(reopened.status().members.a.status,'stale');await reopened.close();
});
