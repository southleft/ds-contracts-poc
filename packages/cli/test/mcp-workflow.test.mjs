import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { PassThrough } from 'node:stream';
import { serve } from '../src/mcp/server.mjs';
import { acquireSession } from '../src/mcp/index.mjs';
import { createAdapter } from '../src/mcp/adapter.mjs';
import { createWorkflow, figmaBackend, validateBridgePort, bridgeStatus } from '../src/mcp/workflow.mjs';
import { sessionFixture } from './roundtrip-fixture.mjs';
const sha = value => createHash('sha256').update(value).digest('hex');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
test('actual Bridge fallback must remain discoverable even when the preferred port is valid',()=>{
  const result=(port,serverRunning=true)=>({content:[{type:'text',text:JSON.stringify({transport:{websocket:{serverRunning,preferredPort:9232,port,portFallbackUsed:true}}})}]});
  assert.equal(bridgeStatus(result(9231)).port,9231);
  for(const port of [9233,null,undefined]) assert.throws(()=>bridgeStatus(result(port)),{code:'unsupported-bridge-port'});
  assert.equal(bridgeStatus(result(null,false)).serverRunning,false);
});
test('pinned Bridge refuses unreachable port overrides before starting a backend', async () => {
  for (const port of [undefined, ...Array.from({length:10},(_,i)=>String(9223+i))]) assert.doesNotThrow(()=>validateBridgePort(port));
  for (const port of ['', '9222', '9233', '65536', '9223.5', '9223junk']) assert.throws(()=>validateBridgePort(port), {code:'unsupported-bridge-port'});
  const previous=process.env.FIGMA_WS_PORT;process.env.FIGMA_WS_PORT='9233';
  try { await assert.rejects(figmaBackend('/backend-that-must-not-start'), /unsupported-bridge-port.*9223–9232/); }
  finally { if(previous===undefined)delete process.env.FIGMA_WS_PORT;else process.env.FIGMA_WS_PORT=previous; }
});
async function until(check) {
  const deadline = Date.now() + 8000;
  while (!check()) { if (Date.now() > deadline) throw Error('fixture timed out'); await new Promise(resolve => setTimeout(resolve, 20)); }
}
const native = { parent: { component: 'fixture' }, tokens: {}, variants: [], tag: 'current' }, changed = { ...native, tag: 'changed' };
function setup(t, control = {}, stage = 'awaiting-figma') {
  const f = sessionFixture(t), root = f.dir, session = path.join(root, 'session'), profile = path.join(root, 'profile.json');
  fs.mkdirSync(session); f.save('input.txt', 'before'); f.save('control.json', control); f.save('profile.json', f.state.profile);
  const state = { version: 1, root, profile: f.state.profile, bundle: f.B, inputs: [{ file: path.join(root, 'input.txt'), sha256: sha('before') }], stage };
  if (stage === 'ready') { state.native = native; state.policy = { fixture: true }; }
  f.save('template.json', state); f.save('session/session.json', state);
  const config = { root, session, profile, cli: new URL('./mcp-child-fixture.mjs', import.meta.url).pathname };
  return { ...f, state, config, adapter: createAdapter(config), returned: value => ({ fileKey: state.profile.figma.fileKey, value }) };
}
const complete = (f, op, value) => f.adapter.call('complete_figma_operation', { operationId: op.operationId, result: f.returned(value) });

test('a persisted explicit pre-write refusal retries only the same acceptance after reconnect',async t=>{
 const refusal={status:'refused-before-write',reason:'native-revision-conflict',created:0};
 for(const mutation of [null,'input','stateSha256','operationId','fileKey','codeSha256','extra','reason','created','transport']){
  const f=setup(t),before=f.read('session/session.json');let calls=0;
  const backend={execute:async()=>{calls++;if(mutation==='transport')throw Error('transport failed');return f.returned(calls===1?refusal:native);},close:async()=>{}};
  await assert.rejects(createWorkflow(f.config,backend).call('prepare_component'),mutation==='transport'?/transport failed/:/native-revision-conflict-before-write/);
  assert.equal(calls,1);assert.equal(f.read('session/session.json'),before);assert.equal(read(path.join(f.config.session,'mcp-operation.json')).phase,'pending');
  const saved=read(path.join(f.config.session,'mcp-dispatch.json'));
  if(['stateSha256','operationId','fileKey','codeSha256'].includes(mutation))saved[mutation]='changed';
  if(['extra','reason','created'].includes(mutation))saved.result.value[mutation]='changed';
  f.save('session/mcp-dispatch.json',saved);if(mutation==='input')f.save('input.txt','changed');
  const retry=createWorkflow(f.config,backend).call('prepare_component');
  if(mutation){await assert.rejects(retry,/changed|invalid-or-uncertain|outcome-unknown/);assert.equal(calls,1);}
  else{assert.equal((await retry).status,'synchronized');assert.equal(calls,2);assert.equal(read(path.join(f.config.session,'session.json')).stage,'ready');}
 }
});
test('retry readiness rechecks inputs and a later ambiguous dispatch loses prior no-write authority',async t=>{
 for(const changeInput of [true,false]){
  const f=setup(t);let calls=0,connections=0;
  const backend={ready:async()=>{if(++connections===2&&changeInput)f.save('input.txt','late edit');},execute:async()=>{if(++calls===1)return f.returned({status:'refused-before-write',reason:'native-revision-conflict',created:0});throw Error('transport failed');},close:async()=>{}};
  await assert.rejects(createWorkflow(f.config,backend).call('prepare_component'),/conflict-before-write/);
  await assert.rejects(createWorkflow(f.config,backend).call('prepare_component'),changeInput?/source-changed-before-dispatch/:/transport failed/);
  assert.equal(calls,changeInput?1:2);
  if(!changeInput){const saved=read(path.join(f.config.session,'mcp-dispatch.json'));assert.equal(saved.phase,'dispatching');assert.equal(saved.result,undefined);await assert.rejects(createWorkflow(f.config,backend).call('prepare_component'),/outcome-unknown/);assert.equal(calls,2);}
 }
});

test('refused read can be discarded after reconnect without replay or source writes', async t => {
 const f=setup(t,{reviewBeforeFail:true},'ready');let reads=0;
 const backend={execute:async()=>{reads++;return f.returned(changed);},close:async()=>{}};
 await assert.rejects(createWorkflow(f.config,backend).call('read_component_changes'),/unsupported-native-edit/);
 const before=f.read('session/session.json'),w=createWorkflow(f.config,backend);
 await assert.rejects(w.call('prepare_component'),/unsupported-native-edit/);
 assert.equal((await w.call('discard_component_changes')).discarded,'pending review');
 assert.equal(reads,1);assert.equal(f.read('session/session.json'),before);assert.equal(f.read('input.txt'),'before');
 f.save('control.json',{});assert.equal((await w.call('read_component_changes')).status,'review');assert.equal(reads,2);
});
test('discarding an interrupted review refuses changed source or unrelated session state',async t=>{
 for(const changedInput of [true,false]){
  const f=setup(t,{reviewBeforeFail:true},'ready'),op=(await f.adapter.call('read_component_changes')).operation;
  await assert.rejects(complete(f,op,changed),/unsupported-native-edit/);
  if(changedInput)f.save('input.txt','external edit');else f.save('session/session.json',{...f.state,policy:{changed:true}});
  const pending=f.read('session/mcp-operation.json');
  await assert.rejects(f.adapter.call('discard_component_changes'),/captured-source-changed|interrupted-operation-state-mismatch/);
  assert.equal(f.read('session/mcp-operation.json'),pending);
 }
});
test('discard recovers a committed review but cannot discard uncertain writes',async t=>{
 const f=setup(t,{failAfterOnce:'review'},'ready');
 await assert.rejects(complete(f,(await f.adapter.call('read_component_changes')).operation,changed),/after-commit-failed/);
 assert.equal((await createAdapter(f.config).call('discard_component_changes')).status,'ready');assert.equal(f.read('input.txt'),'before');
 assert.equal(f.read('calls.jsonl').trim().split('\n').map(JSON.parse).filter(c=>c.action==='review').length,1);
 for(const action of ['accept','apply']){
  const g=setup(t,{failAfterOnce:action},action==='accept'?'awaiting-figma':'ready');let op;
  if(action==='accept')op=(await g.adapter.call('prepare_component')).operation;
  else{await complete(g,(await g.adapter.call('read_component_changes')).operation,changed);op=(await g.adapter.call('apply_component_changes',{digest:'a'.repeat(64)})).operation;}
  await assert.rejects(complete(g,op,action==='accept'?native:changed),/after-commit-failed/);
  const pending=g.read('session/mcp-operation.json');await assert.rejects(g.adapter.call('discard_component_changes'),/complete-pending-figma-operation-first/);assert.equal(g.read('session/mcp-operation.json'),pending);
 }
});
test('cancelled CLI review can be discarded after reconnect before a fresh read',async t=>{
 const f=setup(t,{holdAction:'review'},'ready');let reads=0;
 const backend={execute:async()=>{reads++;return f.returned(changed);},close:async()=>{}};
 const w=createWorkflow(f.config,backend),call=w.call('read_component_changes'),refused=assert.rejects(call);
 await until(()=>fs.existsSync(path.join(f.dir,'child.pid')));await w.cancel();await refused;
 assert.equal(read(path.join(f.config.session,'mcp-dispatch.json')).cancelledIntent,true);
 f.save('control.json',{});const restarted=createWorkflow(f.config,backend);
 assert.equal((await restarted.call('discard_component_changes')).discarded,'pending review');assert.equal(reads,1);assert.equal(f.read('input.txt'),'before');
 assert.equal(read(path.join(f.config.session,'mcp-dispatch.json')).cancelledIntent,false);
 assert.equal((await restarted.call('read_component_changes')).status,'review');assert.equal(reads,2);
});

test('capture retry, fixed arguments and binary input guards', async t => {
  const f = setup(t, { startFailOnce: true }, 'starting');
  await assert.rejects(f.adapter.call('prepare_component'), /first-capture-failed/);
  const op = (await f.adapter.call('prepare_component')).operation; assert(op.code.includes('figma.fileKey'));
  await assert.rejects(f.adapter.call('inspect_component', { root: '/elsewhere' }), /invalid-tool-arguments/);
  await complete(f, op, native);
  fs.writeFileSync(path.join(f.dir, 'binary'), Buffer.from([0xff, 0, 0xfd]));
  const state = read(path.join(f.config.session, 'session.json')); state.inputs.push({ file: path.join(f.dir, 'binary'), sha256: sha(Buffer.from([0xff, 0, 0xfd])) }); f.save('session/session.json', state);
  assert.equal((await f.adapter.call('read_component_changes')).operation.action, 'review');
  await f.adapter.call('discard_component_changes'); fs.writeFileSync(path.join(f.dir, 'binary'), Buffer.from([0xff, 1, 0xfd]));
  await assert.rejects(f.adapter.call('read_component_changes'), /captured-source-changed/);
});

test('committed accept and apply recover without replay; partial source edits refuse', async t => {
  for (const action of ['accept', 'apply', 'partial']) {
    const f = setup(t, action === 'partial' ? { applyPartialFail: true } : { failAfterOnce: action }, action === 'accept' ? 'awaiting-figma' : 'ready');
    let op;
    if (action === 'accept') op = (await f.adapter.call('prepare_component')).operation;
    else { await complete(f, (await f.adapter.call('read_component_changes')).operation, changed); op = (await f.adapter.call('apply_component_changes', { digest: 'a'.repeat(64) })).operation; }
    await assert.rejects(complete(f, op, action === 'accept' ? native : changed), /failed/);
    const restarted = createAdapter(f.config);
    if (action === 'partial') await assert.rejects(restarted.call('prepare_component'), /interrupted-source-write/);
    else { const result = await restarted.call('prepare_component'); assert.equal(action === 'accept' ? result.status : result.operation.action, action === 'accept' ? 'recovered-session-ready' : 'accept'); }
    const calls = fs.readFileSync(path.join(f.dir, 'calls.jsonl'), 'utf8').trim().split('\n').map(JSON.parse); assert.equal(calls.filter(c => c.action === (action === 'partial' ? 'apply' : action)).length, 1);
  }
});

test('compact workflow retains uncertain writes and resumes saved responses', async t => {
  const f = setup(t), backend = { execute: async () => { throw Error('lost response'); }, close: async () => {} };
  await assert.rejects(createWorkflow(f.config, backend).call('prepare_component', {}), /lost response/);
  await assert.rejects(createWorkflow(f.config, backend).call('prepare_component', {}), /outcome-unknown/);
  const file = path.join(f.config.session, 'mcp-dispatch.json'), dispatch = read(file); f.save('session/mcp-dispatch.json', { ...dispatch, result: f.returned(native) });
  const w = createWorkflow(f.config, backend); assert.equal((await w.call('prepare_component', {})).status, 'synchronized'); assert(JSON.stringify(await w.call('component_status', {})).length < 1000);
  await assert.rejects(w.call('complete_figma_operation', {}), /unknown-workflow-tool/);
});

test('late preapply response cannot apply after cancellation; discard permits fresh review', async t => {
  const f = setup(t, {}, 'ready'); let started, release, calls = 0;
  const waiting = new Promise(resolve => { started = resolve; }), held = new Promise(resolve => { release = resolve; });
  const w = createWorkflow(f.config, { execute: async () => { if (++calls === 2) { started(); await held; } return f.returned(changed); }, close: async () => {} });
  await w.call('read_component_changes', {}); const applied = w.call('apply_component_changes', { digest: 'a'.repeat(64) }); await waiting; await w.cancel(); release();
  await assert.rejects(applied, /operation-cancelled/); assert.equal(f.read('input.txt'), 'before'); assert.equal(calls, 2);
  await assert.rejects(w.call('prepare_component', {}), /cancelled-apply/); await w.call('discard_component_changes', {}); assert.equal((await w.call('read_component_changes', {})).status, 'review');
});

test('cancelled CLI apply stays cancelled across reconnect until an explicit new review', async t => {
  const f = setup(t, { holdAction: 'apply' }, 'ready'), backend = { execute: async () => f.returned(changed), close: async () => {} };
  const w = createWorkflow(f.config, backend); await w.call('read_component_changes', {});
  const result = w.call('apply_component_changes', { digest: 'a'.repeat(64) }); result.catch(() => {});
  await until(() => fs.existsSync(path.join(f.dir, 'child.pid'))); await w.cancel(); await assert.rejects(result);
  f.save('control.json', {}); await assert.rejects(createWorkflow(f.config, backend).call('prepare_component', {}), /cancelled-apply/);
  assert.equal(f.read('input.txt'), 'before'); await w.call('discard_component_changes', {});
  await w.call('read_component_changes', {}); await w.call('apply_component_changes', { digest: 'a'.repeat(64) }); assert.equal(f.read('input.txt'), 'after');
});

test('MCP wire validates requests and drains the owned CLI on EOF, SIGTERM and broken output', async t => {
  for (const ending of ['eof', 'sigterm', 'output']) await t.test(ending, async t => {
    const f = setup(t, { holdAction: 'start' }, 'starting');
    const child = spawn(process.execPath, ['--import', 'tsx', new URL('./mcp-server-fixture.mjs', import.meta.url).pathname, JSON.stringify(f.config)], { stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '', stderr = '', closed = false, code;
    child.stdout.on('data', x => { stdout += x; }); child.stderr.on('data', x => { stderr += x; }); child.stdin.on('error', () => {});
    child.once('close', value => { closed = true; code = value; });
    t.after(async () => { if (!closed) { child.kill('SIGTERM'); await until(() => closed); } });
    const send = x => child.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...x }) + '\n');
    const responses = () => stdout.trim().split('\n').filter(Boolean).map(JSON.parse);
    send({ id: 1, method: 'tools/list' }); await until(() => responses().some(x => x.id === 1)); assert.equal(responses()[0].error.code, -32000);
    send({ id: 2, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'fixture', version: '1' } } });
    await until(() => responses().some(x => x.id === 2)); assert.equal(responses().find(x => x.id === 2).result.protocolVersion, '2025-06-18');
    send({ method: 'notifications/initialized' }); send({ id: 3, method: 'tools/call', params: { name: 'prepare_component', arguments: {} } });
    await until(() => fs.existsSync(path.join(f.dir, 'child.pid')));
    send({ id: 4, method: 'tools/call', params: { name: 'inspect_component', arguments: {} } }); await until(() => responses().some(x => x.id === 4));
    assert.equal(responses().find(x => x.id === 4).error.code, -32000);
    if (ending === 'eof') child.stdin.end(); else if (ending === 'sigterm') child.kill('SIGTERM'); else { child.stdout.destroy(); send({ id: 5, method: 'ping' }); }
    await until(() => closed); assert.equal(stderr, ''); assert.equal(code, ending === 'sigterm' ? 143 : 0);
    assert(fs.existsSync(path.join(f.dir, 'drained'))); assert(!fs.existsSync(path.join(f.config.session, '.lock')));
    assert.throws(() => process.kill(Number(f.read('child.pid')), 0), { code: 'ESRCH' });
  });
});

test('shutdown failures still close the backend and settle the server', async () => {
  const input = new PassThrough(), output = new PassThrough(); let closed = false;
  const result = serve({ cancel: async () => { throw Error('cancel failed'); }, close: async () => { closed = true; } }, input, output);
  input.end(); await assert.rejects(result, /cancel failed/); assert(closed); assert(input.destroyed);
});

test('one MCP host owns a session until cleanup finishes; journals survive lease refusal', t => {
  const f = setup(t), release = acquireSession(f.config.session);
  f.save('session/mcp-dispatch.json', { phase: 'dispatching' });
  assert.throws(() => acquireSession(f.config.session), /mcp-session-in-use/);
  assert.deepEqual(read(path.join(f.config.session, 'mcp-dispatch.json')), { phase: 'dispatching' });
  release(); release(); acquireSession(f.config.session)();
});

test('committed source-update acceptance recovers without repeating its native patch', async t => {
  const f = setup(t, { failAfterOnce: 'accept' });
  const state = read(path.join(f.config.session, 'session.json')); state.native = native; state.sourceUpdate = [{ variant: 'default', part: 'root', field: 'radius', before: 6, after: 10 }]; state.captureDirectory = 'source-review-a'; f.save('session/session.json', state);
  const op = (await f.adapter.call('prepare_component')).operation; assert(op.code.includes('sourceDelta'));
  await assert.rejects(complete(f, op, native), /failed/);
  const committed = read(path.join(f.config.session, 'session.json')); delete committed.sourceUpdate; f.save('session/session.json', committed);
  const recovered = await createAdapter(f.config).call('prepare_component'); assert.equal(recovered.status, 'recovered-session-ready');
  assert.equal(read(path.join(f.config.session, 'session.json')).captureDirectory, 'source-review-a');
});


test('ordinary token apply can follow a source update and recover its recaptured preview path', async t => {
  for (const fail of [false,true]) {
    const f=setup(t,fail?{failAfterOnce:'apply'}:{},'ready'),state=read(path.join(f.config.session,'session.json'));state.captureDirectory='source-review-a';f.save('session/session.json',state);
    await complete(f,(await f.adapter.call('read_component_changes')).operation,changed);
    const op=(await f.adapter.call('apply_component_changes',{digest:'a'.repeat(64)})).operation;
    let next;if(fail){await assert.rejects(complete(f,op,changed),/failed/);next=await createAdapter(f.config).call('prepare_component');}else next=await complete(f,op,changed);
    assert.equal(next.operation.action,'accept');assert.equal(read(path.join(f.config.session,'session.json')).captureDirectory,undefined);
  }
});

test('MCP source review routes exact approval and checks source again after connection readiness',async t=>{
 for(const mutate of [false,true]){
  const f=setup(t,{},'ready');let writes=0;
  const w=createWorkflow(f.config,{ready:async()=>{if(mutate)f.save('input.txt','changed while connecting');},execute:async op=>{writes++;assert(op.code.includes('sourceDelta'));return f.returned(native);},close:async()=>{}});
  let review=await w.call('review_source_changes',{});assert.equal(review.status,'source-review');assert.equal(writes,0);
  assert.equal((await w.call('discard_component_changes',{})).discarded,'source proposal');await assert.rejects(w.call('apply_source_changes',{digest:review.digest}),/ENOENT/);review=await w.call('review_source_changes',{});
  await assert.rejects(w.call('apply_source_changes',{digest:'a'.repeat(64)}),/digest mismatch/);
  const applied=w.call('apply_source_changes',{digest:review.digest});
  if(mutate){await assert.rejects(applied,/source-changed-before-dispatch/);assert.equal(writes,0);assert(!fs.existsSync(path.join(f.config.session,'mcp-dispatch.json')));}
  else{assert.equal((await applied).status,'synchronized');assert.equal(writes,1);assert.equal(read(path.join(f.config.session,'session.json')).captureDirectory,'source-review-a');}
 }
});

test('source approval committed before a child failure resumes without recapturing or reapplying',async t=>{
 const f=setup(t,{failAfterOnce:'apply-source'},'ready');await f.adapter.call('review_source_changes');
 await assert.rejects(f.adapter.call('apply_source_changes',{digest:'b'.repeat(64)}),/after-commit-failed/);
 const op=(await createAdapter(f.config).call('prepare_component')).operation;assert.equal(op.action,'accept');assert(op.code.includes('sourceDelta'));
 assert.equal(fs.readFileSync(path.join(f.dir,'calls.jsonl'),'utf8').trim().split('\n').map(JSON.parse).filter(c=>c.action==='apply-source').length,1);
});
