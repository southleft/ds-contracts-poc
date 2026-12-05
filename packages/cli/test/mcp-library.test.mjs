import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { authoredFixture } from './roundtrip-fixture.mjs';
import { createLibraryRegistry } from '../src/mcp/library.mjs';
function fixture(t) {
  const f = authoredFixture(t); f.save('story.tsx', 'reviewed story'); f.save('style.css', '.root{}'); f.save('other.tsx', 'dependency');
  f.save('tokens.json', { primitive: { $type: 'color', $value: '#123456' }, semantic: { $type: 'color', $value: '{primitive}' } });
  const profile = { ...f.P, story: 'story.tsx', stylesheet: 'style.css' };
  const shared = { system: profile.system, font: profile.capture.font, tokens: { primitive: { file: 'tokens.json', tier: 'primitive' }, semantic: { file: 'tokens.json', tier: 'semantic' } }, figma: { fileKey: 'authorized', page: 'Review' } };
  delete profile.system; delete profile.tokens; delete profile.figma; profile.capture = {};
  const member = (id, source, x) => ({ id, tokenIds: [], profile: { ...structuredClone(profile), source, component: { ...profile.component, id } }, x, y: 0, requires: [] });
  const library = { version: 1, id: 'test-library', name: 'Test library', shared, components: [member('parent', 'source.tsx', 0), member('child', 'other.tsx', 1000)] };
  library.components[0].tokenIds = ['primitive', 'semantic']; library.components[1].tokenIds = ['primitive'];
  library.components[0].requires = ['child'];
  library.components[0].profile.dependencies = { child: { source: 'other.tsx', name: 'Child', selector: '#subject svg' } };
  const config = { root: f.dir, session: path.join(f.dir, 'library-session'), cli: new URL('../dist/cli.js', import.meta.url).pathname };
  let calls = 0; const fallback = { call: async () => { calls++; return 'component'; }, cancel: async () => {}, close: async () => {} };
  return { ...f, library, config, fallback, calls: () => calls, registry: createLibraryRegistry(config, fallback) };
}
test('a story-only library pins its runtime before first execution',async t=>{
 const f=fixture(t);f.library.components[1].profile.capture.storyExport='Populated';
 const reviewed=await f.registry.call('review_library_registration',{library:f.library});assert.equal(reviewed.members[0].inspection.capture.nativeReady,false);
 await f.registry.call('register_library',{digest:reviewed.digest});f.save('old-runtime.js','old runtime');
 const old=createLibraryRegistry({...f.config,runtime:[path.join(f.dir,'old-runtime.js')]},f.fallback);
 await assert.rejects(old.call('prepare_library'),/execution-context-changed/);assert.equal(f.calls(),0);
 assert.equal((await f.registry.call('library_execution_status')).members.parent.status,'dependency-blocked');
});
test('component references inherit child input readers and inspect as blocked without native execution',async t=>{
  const f=fixture(t),parent=f.library.components[0],child=f.library.components[1];parent.profile.dependencies={};parent.references={box:{id:'child',props:{checkedState:'off'}}};f.save('child.css','child styles');child.profile.stylesheet='child.css';
  const reviewed=await f.registry.call('review_library_registration',{library:f.library});assert.deepEqual(reviewed.inputReaders[path.join(f.dir,'child.css')],['child','parent']);
  await f.registry.call('register_library',{digest:reviewed.digest});const result=await f.registry.call('library_component',{member:'parent',tool:'inspect_component',arguments:{}});
  assert.equal(result.composition.status,'dependency-blocked');assert.equal(f.calls(),0);
  const reopened=createLibraryRegistry(f.config,f.fallback);assert.equal((await reopened.call('library_execution_status')).members.parent.status,'dependency-blocked');
  f.save('older-runtime.js','older runtime');const older=createLibraryRegistry({...f.config,runtime:[path.join(f.dir,'older-runtime.js')]},f.fallback);await assert.rejects(older.call('prepare_library'),/execution-context-changed/);await assert.rejects(older.call('library_component',{member:'parent',tool:'inspect_component',arguments:{}}),/execution-context-changed/);
  await assert.rejects(f.registry.call('library_component',{member:'parent',tool:'apply_component_changes',arguments:{digest:'unapproved'}}),/library-member-review-required/);assert.equal(f.calls(),0);
  await assert.rejects(f.registry.call('library_component',{member:'parent',tool:'generate_component_from_figma',arguments:{operation:'return',fileKey:'authorized',nodeId:'1:2',name:'@test/parent',profile:{},fonts:{}}}),/library-generation-member-not-ready/);assert.equal(f.calls(),0);
  for(const tool of ['sync_component_from_code','review_source_changes','apply_source_changes']){
    const argumentsByTool={apply_source_changes:{digest:'unapproved'},generate_component_from_figma:{operation:'return',fileKey:'authorized',nodeId:'1:2',name:'@test/parent',profile:{},fonts:{}}};
    await assert.rejects(f.registry.call('library_component',{member:'parent',tool,arguments:argumentsByTool[tool]??{}}),/reference-update-not-supported/);
  }
});
test('interrupted reference runtime seeding exposes no partial registered library and can retry',async t=>{
  const f=fixture(t);f.library.components[0].references={box:{id:'child',props:{checkedState:'off'}}};const review=await f.registry.call('review_library_registration',{library:f.library}),write=fs.writeFileSync;
  try{fs.writeFileSync=(file,...args)=>{if(path.basename(file)==='.execution-started')throw Error('seed interrupted');return write(file,...args);};await assert.rejects(f.registry.call('register_library',{digest:review.digest}),/seed interrupted/);}finally{fs.writeFileSync=write;}
  assert(!fs.existsSync(f.config.session+'.library'));assert(!fs.readdirSync(f.dir).some(n=>n.startsWith('library-session.library-')));
  await f.registry.call('register_library',{digest:review.digest});assert.equal((await f.registry.call('library_execution_status')).members.child.status,'pending');assert.equal(f.calls(),0);
});
test('library review orders explicit prerequisites and registers without executing source', async t => {
  const f = fixture(t), w = f.registry;
  const first = await w.call('review_library_registration', { library: f.library });
  assert.deepEqual(first.order, ['child', 'parent']); assert.deepEqual(first.members[1].requires, ['child']);
  f.library.components.reverse(); const reordered = await w.call('review_library_registration', { library: f.library });
  assert.equal(reordered.digest, first.digest); assert.equal(f.calls(), 0);
  await assert.rejects(w.call('register_library', { digest: '0'.repeat(64) }), /review-required/);
  const result = await w.call('register_library', { digest: first.digest }); assert.equal(result.execution, 'not-run');
  const reopened = createLibraryRegistry(f.config, f.fallback), status = await reopened.call('library_status');
  assert.equal(status.status, 'registered-not-captured'); assert.deepEqual(status.changedSinceRegistration, []); assert.deepEqual(status.tokenConsumers.semantic, ['parent']); assert.deepEqual(status.inputReaders[path.join(f.dir, 'tokens.json')], ['child', 'parent']); assert.deepEqual(status.inputReaders[path.join(f.dir, 'style.css')], ['child', 'parent']);
  const execution = await reopened.call('library_execution_status'); assert.equal(execution.members.child.status, 'pending'); assert.equal(execution.members.parent.status, 'dependency-blocked'); assert.equal(f.calls(), 0);
  await assert.rejects(reopened.call('prepare_library', { unexpected: true }), /invalid-library-arguments/);
  f.save('style.css', '.root{border-radius:8px}');
  assert.equal((await reopened.call('library_status')).changedSinceRegistration.length, 2);
  assert.equal(await w.call('component_status'), 'component'); assert.equal(f.calls(), 1);
});
test('changed inputs and failed reviews invalidate approval; persisted member tampering refuses', async t => {
  const f = fixture(t), w = f.registry, review = await w.call('review_library_registration', { library: f.library });
  f.save('source.tsx', 'changed'); await assert.rejects(w.call('register_library', { digest: review.digest }), /inputs-changed/);
  const invalid = structuredClone(f.library); invalid.components[0].profile.source = 'absent';
  await assert.rejects(w.call('review_library_registration', { library: invalid }));
  await assert.rejects(w.call('register_library', { digest: review.digest }), /review-required/);
  const fresh = await w.call('review_library_registration', { library: f.library });
  const result = await w.call('register_library', { digest: fresh.digest });
  fs.appendFileSync(path.join(result.directory, 'parent.json'), ' ');
  await assert.rejects(w.call('library_status'), /member-profile-changed/);
  assert.throws(() => createLibraryRegistry(f.config, f.fallback), /member-profile-changed/);
});
test('cycles, unknown prerequisites, conflicting shared overrides, duplicate placement and path escapes refuse', async t => {
  const f = fixture(t), check = async (modify, pattern) => {
    const library = structuredClone(f.library); modify(library);
    await assert.rejects(f.registry.call('review_library_registration', { library }), pattern);
  };
  await assert.rejects(f.registry.call('prepare_library'), /registration-required/);
  await check(l => { l.components[1].requires = ['parent']; }, /dependency-cycle/);
  await check(l => { l.components[1].requires = ['absent']; }, /unknown-library-prerequisite/);
  await check(l => { l.components[0].profile.tokens = {}; }, /shared-input-override/);
  await check(l => { l.components[1].x = 0; }, /duplicate-library-placement/);
  await check(l => { l.components[0].tokenIds = ['unknown']; }, /library-token/);
  await check(l => { l.components[0].id = 'library'; l.components[0].profile.component.id = 'library'; }, /reserved-library-component/);
  await check(l => { l.components[0].profile.source = '../../escape.tsx'; }, /outside-root/);
  await check(l => { l.components.push(l.components[0]); }, /duplicate-or-invalid/);
  assert.equal(f.calls(), 0); assert(!fs.existsSync(f.config.session + '.library'));
});
test('cancellation clears in-memory approval and a symlinked saved library refuses', async t => {
  const f = fixture(t), review = await f.registry.call('review_library_registration', { library: f.library });
  await f.registry.cancel(); await assert.rejects(f.registry.call('register_library', { digest: review.digest }), /review-required/);
  fs.mkdirSync(path.join(f.dir, 'elsewhere')); fs.symlinkSync(path.join(f.dir, 'elsewhere'), f.config.session + '.library');
  assert.throws(() => createLibraryRegistry(f.config, f.fallback), /directory-changed/);
});
test('shared source filenames do not invent prerequisites, and physical input readers deduplicate aliases', async t => {
  const f = fixture(t); f.library.components[0].requires = [];
  fs.unlinkSync(path.join(f.dir, 'other.tsx')); fs.symlinkSync(path.join(f.dir, 'source.tsx'), path.join(f.dir, 'other.tsx'));
  const review = await f.registry.call('review_library_registration', { library: f.library });
  assert(review.members.every(m => m.requires.length === 0)); assert.deepEqual(review.inputReaders[path.join(f.dir, 'source.tsx')], ['child', 'parent']);
  const pending = f.registry.call('review_library_registration', { library: f.library }); await f.registry.cancel();
  await assert.rejects(pending, /review-cancelled/);
  const fresh = await f.registry.call('review_library_registration', { library: f.library }); await f.registry.call('register_library', { digest: fresh.digest });
  const reopened = createLibraryRegistry(f.config, f.fallback); assert.deepEqual((await reopened.call('library_status')).changedSinceRegistration, []);
  f.save('same-bytes.tsx', f.read('source.tsx')); fs.unlinkSync(path.join(f.dir, 'other.tsx')); fs.symlinkSync(path.join(f.dir, 'same-bytes.tsx'), path.join(f.dir, 'other.tsx'));
  assert.equal((await reopened.call('library_status')).changedSinceRegistration.length, 2);
});
test('a session beneath a symlinked parent registers and reopens the same canonical library', async t => {
  const f = fixture(t); fs.mkdirSync(path.join(f.dir, 'real')); fs.symlinkSync(path.join(f.dir, 'real'), path.join(f.dir, 'alias'));
  const config = { ...f.config, session: path.join(f.dir, 'alias', 'session') }, registry = createLibraryRegistry(config, f.fallback);
  const review = await registry.call('review_library_registration', { library: f.library }); await registry.call('register_library', { digest: review.digest });
  assert.equal((await registry.call('library_status')).status, 'registered-not-captured');
  assert.equal((await createLibraryRegistry(config, f.fallback).call('library_status')).digest, review.digest);
});
test('a registered host refuses missing library state instead of approving a replacement', async t => {
  const f = fixture(t), review = await f.registry.call('review_library_registration', { library: f.library });
  await f.registry.call('register_library', { digest: review.digest });
  fs.renameSync(f.config.session + '.library', f.config.session + '.preserved');
  for (const [name, args] of [['library_status', {}], ['review_library_registration', { library: f.library }], ['register_library', { digest: review.digest }]]) await assert.rejects(f.registry.call(name, args), /registered-library-missing/);
});
test('execution metadata cannot collide with valid member names', async t => {
  const f = fixture(t); f.library.components.forEach((m, i) => { m.id = i ? 'execution-started' : 'execution'; m.profile.component.id = m.id; m.requires = []; });
  const review = await f.registry.call('review_library_registration', { library: f.library }); await f.registry.call('register_library', { digest: review.digest }); f.save('source.tsx', 'changed'); f.save('other.tsx', 'changed');
  const w = createLibraryRegistry(f.config, f.fallback); assert.equal((await w.call('prepare_library')).members.execution.status, 'failed'); assert.equal((await w.call('prepare_library')).members['execution-started'].status, 'failed'); await w.close();
  assert.equal((await createLibraryRegistry(f.config, f.fallback).call('library_execution_status')).members.execution.status, 'failed'); assert.equal(JSON.parse(fs.readFileSync(f.config.session + '.library/execution.json')).component.id, 'execution');
});

for(const phase of ['member','preparation'])test('cleanup refusal spans routes and reopen: '+phase,async t=>{
 const f=fixture(t),review=await f.registry.call('review_library_registration',{library:f.library});await f.registry.call('register_library',{digest:review.digest});
 const directory=f.config.session+'.library';await f.registry.call('library_execution_status',{});
 if(phase==='member')fs.writeFileSync(path.join(directory,'.member-cleanup-required.json'),'{}');
 else{const {createHash}=await import('node:crypto'),files=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.join(dir,e.name)]),runtime=Object.fromEntries(files(path.dirname(f.config.cli)).map(p=>[p,createHash('sha256').update(fs.readFileSync(p)).digest('hex')]));fs.writeFileSync(path.join(directory,'.execution-started'),review.digest);fs.writeFileSync(path.join(directory,'.execution.json'),JSON.stringify({version:1,binding:review.digest,runtime,members:Object.fromEntries(review.order.map(id=>[id,{status:id==='child'?'cleanup-required':'pending',attempts:[]}]))}));}
 for(const registry of [f.registry,createLibraryRegistry(f.config,f.fallback)]){assert.equal((await registry.call('library_execution_status',{})).status,'cleanup-required');await assert.rejects(registry.call('prepare_library',{}),/cleanup-required/);await assert.rejects(registry.call('review_library_sync',{operation:'change'}),/cleanup-required/);await assert.rejects(registry.call('sync_library',{operation:'change',digest:'a'.repeat(64)}),/cleanup-required/);await assert.rejects(registry.call('library_component',{member:'child',tool:'inspect_component',arguments:{}}),/cleanup-required/);}
 assert.equal(f.calls(),0);
});
test('public library router inspects the exact member through the real component workflow',async t=>{
 const f=fixture(t),review=await f.registry.call('review_library_registration',{library:f.library});await f.registry.call('register_library',{digest:review.digest});const result=await f.registry.call('library_component',{member:'child',tool:'inspect_component',arguments:{}});assert.equal(result.member,'child');assert(result.result);assert(!fs.existsSync(path.join(f.config.session+'.library','child.mcp-lock')));assert.equal(f.calls(),0);await f.registry.close();
});
