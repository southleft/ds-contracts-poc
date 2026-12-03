import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
import {createRegisteredWorkflow} from '../src/mcp/registration.mjs';import {authoredFixture,sessionFixture} from './roundtrip-fixture.mjs';
function setup(t){const f=authoredFixture(t);f.save('Component.stories.tsx','declared variants');f.save('Component.module.css','.root{}');Object.assign(f.P,{story:'Component.stories.tsx',stylesheet:'Component.module.css',figma:{fileKey:'authorized-file',page:'Review',prefix:'Control'}});const config={root:f.dir,session:path.join(f.dir,'new-session'),cli:new URL('../dist/cli.js',import.meta.url).pathname,figmaServer:'not-launched'};let connections=0;const connect=()=>{connections++;throw Error('must not connect during registration');};return {...f,config,connect,count:()=>connections,workflow:createRegisteredWorkflow(config,connect)};}
test('assistant registers actual declared inputs without file editing, source execution or Figma, then resumes',async t=>{
 const f=setup(t),w=f.workflow;assert.equal((await w.call('component_status')).stage,'registration-required');await assert.rejects(w.call('prepare_component'),/registration-required/);
 const r=await w.call('review_component_registration',{profile:f.P});assert.equal(r.status,'registration-review');assert.equal(r.inspection.capture.status,'not-run');assert(r.inspection.inputs.files.some(x=>x.file.endsWith('Component.stories.tsx')));assert.equal(f.count(),0);assert(!fs.existsSync(f.config.session));
 await assert.rejects(w.call('register_component',{digest:'0'.repeat(64)}),/review-required/);const result=await w.call('register_component',{digest:r.digest});assert.equal(result.status,'registered');assert.deepEqual(JSON.parse(fs.readFileSync(result.profile)),f.P);assert(!fs.existsSync(f.config.session));
 const reopened=createRegisteredWorkflow(f.config,f.connect);assert.equal((await reopened.call('registration_requirements')).status,'registered');await assert.rejects(reopened.call('review_component_registration',{profile:f.P}),/registration-locked/);assert.equal(f.count(),0);
});
test('changed declarations need a new review, failed reviews clear approval, and saved registration tampering refuses',async t=>{
 const f=setup(t),w=f.workflow,r=await w.call('review_component_registration',{profile:f.P});f.save('Component.module.css','.root{border-radius:10px}');await assert.rejects(w.call('register_component',{digest:r.digest}),/registration-inputs-changed/);
 await assert.rejects(w.call('review_component_registration',{profile:{...f.P,story:'absent.tsx'}}));await assert.rejects(w.call('register_component',{digest:r.digest}),/review-required/);
 const fresh=await w.call('review_component_registration',{profile:f.P});assert.notEqual(fresh.digest,r.digest);const saved=await w.call('register_component',{digest:fresh.digest});fs.appendFileSync(saved.profile,' ');assert.throws(()=>createRegisteredWorkflow(f.config,f.connect),/saved-registration-mismatch/);assert.equal(f.count(),0);
});
test('missing destination and existing session refuse before capture or writes',async t=>{
 const f=setup(t);await assert.rejects(f.workflow.call('review_component_registration',{profile:{...f.P,figma:{fileKey:'authorized-file'}}}),/missing Figma destination/);fs.mkdirSync(f.config.session);fs.writeFileSync(path.join(f.config.session,'untouched'),'keep');await assert.rejects(f.workflow.call('review_component_registration',{profile:f.P}),/registration-locked/);assert.equal(fs.readFileSync(path.join(f.config.session,'untouched'),'utf8'),'keep');assert.equal(f.count(),0);
});

test('registration paths stay inside the real source root and saved identity cannot move sessions',async t=>{
 const f=setup(t);for(const source of [path.resolve('package.json'),'../../package.json'])await assert.rejects(f.workflow.call('review_component_registration',{profile:{...f.P,source}}),/registration-path/);
 fs.symlinkSync(path.resolve('package.json'),path.join(f.dir,'escaped.json'));await assert.rejects(f.workflow.call('review_component_registration',{profile:{...f.P,tokens:{x:{file:'escaped.json'}}}}),/registration-path-outside-root/);
 const r=await f.workflow.call('review_component_registration',{profile:f.P});await f.workflow.call('register_component',{digest:r.digest});const other=path.join(f.dir,'other-session');fs.cpSync(f.config.session+'.registration',other+'.registration',{recursive:true});assert.throws(()=>createRegisteredWorkflow({...f.config,session:other},f.connect),/saved-registration-mismatch/);
});
test('cancelling a held connection drains before any Figma operation',async t=>{
 const f=setup(t),r=await f.workflow.call('review_component_registration',{profile:f.P});await f.workflow.call('register_component',{digest:r.digest});let started,aborted=false;
 const waiting=new Promise(resolve=>{started=resolve;}),connect=(_file,{signal})=>new Promise((_resolve,reject)=>{started();signal.addEventListener('abort',()=>{aborted=true;reject(Error('startup aborted'));},{once:true});});
 const w=createRegisteredWorkflow(f.config,connect),call=w.call('diagnose_component');await waiting;const refused=assert.rejects(call,/operation-cancelled/);await w.cancel();await w.close();assert(aborted);await refused;
});

test('same-host saved-profile changes cannot retarget lazy status or diagnostics',async t=>{
 const f=setup(t),r=await f.workflow.call('review_component_registration',{profile:f.P}),saved=await f.workflow.call('register_component',{digest:r.digest});const p=JSON.parse(fs.readFileSync(saved.profile));p.figma.fileKey='unapproved';fs.writeFileSync(saved.profile,JSON.stringify(p));
 await assert.rejects(f.workflow.call('component_status'),/registered-profile-changed/);await assert.rejects(f.workflow.call('diagnose_component'),/registered-profile-changed/);assert.equal(f.count(),0);
});
test('cancellation while readiness waits prevents the next diagnostic operation',async t=>{
 const f=setup(t),r=await f.workflow.call('review_component_registration',{profile:f.P});await f.workflow.call('register_component',{digest:r.digest});let entered,release,writes=0;const waiting=new Promise(r=>{entered=r;}),held=new Promise(r=>{release=r;});
 const w=createRegisteredWorkflow(f.config,async()=>({ready:async()=>{entered();await held;},execute:async()=>{writes++;},cancel(){},close:async()=>{}})),pending=w.call('diagnose_component'),refused=assert.rejects(pending,/operation-cancelled/);await waiting;await w.cancel();release();await refused;await w.close();assert.equal(writes,0);
});
test('review declares future build styles without running the build or requiring its output',async t=>{
 const f=setup(t);f.P.capture.styles=['$OUT/styles.css'];f.P.capture.build=[{command:process.execPath,args:['-e',"throw Error('must not execute')"]}];const r=await f.workflow.call('review_component_registration',{profile:f.P});assert.deepEqual(r.inspection.futureStyles,[{file:'$OUT/styles.css',status:'not-built'}]);await f.workflow.call('register_component',{digest:r.digest});assert(!fs.existsSync(f.config.session));
 const other=setup(t);other.P.capture.styles=['$OUT/../../escape.css'];await assert.rejects(other.workflow.call('review_component_registration',{profile:other.P}),/generated-style-outside-capture/);
});
test('profile byte pinning distinguishes malformed UTF8 from a literal replacement character',async t=>{
 const f=setup(t);f.P.component.name='Replacement \ufffd';const r=await f.workflow.call('review_component_registration',{profile:f.P}),saved=await f.workflow.call('register_component',{digest:r.digest});
 const before=fs.readFileSync(saved.profile),index=before.indexOf(Buffer.from('\ufffd'));assert(index>=0);const changed=Buffer.concat([before.subarray(0,index),Buffer.from([0xff]),before.subarray(index+3)]);assert.equal(changed.toString('utf8'),before.toString('utf8'));fs.writeFileSync(saved.profile,changed);
 await assert.rejects(f.workflow.call('component_status'),/registered-profile-changed/);assert.throws(()=>createRegisteredWorkflow(f.config,f.connect),/saved-registration-mismatch/);assert.equal(f.count(),0);
});

test('profile bytes are rechecked after backend readiness before native dispatch',async t=>{
 const f=sessionFixture(t),session=path.join(f.dir,'session'),profile=path.join(f.dir,'profile.json');fs.mkdirSync(session);const P={...f.state.profile,note:'\ufffd'};f.save('profile.json',P);f.save('session/session.json',{...f.state,profile:P,bundle:f.B,inputs:[],stage:'awaiting-figma'});
 let writes=0;const w=createRegisteredWorkflow({root:f.dir,session,profile,cli:new URL('./mcp-child-fixture.mjs',import.meta.url).pathname,figmaServer:'fixture'},async()=>({ready:async()=>{const b=fs.readFileSync(profile),i=b.indexOf(Buffer.from('\ufffd'));assert(i>=0);fs.writeFileSync(profile,Buffer.concat([b.subarray(0,i),Buffer.from([0xff]),b.subarray(i+3)]));},execute:async()=>{writes++;},close:async()=>{}}));
 await assert.rejects(w.call('prepare_component'),/registered-profile-changed/);assert.equal(writes,0);await w.close();
});

test('absolute declared files inside the source root remain valid without permitting an escape',async t=>{const f=setup(t);f.P.capture.font.file=path.join(f.dir,'font.woff2');const r=await f.workflow.call('review_component_registration',{profile:f.P});assert.equal(r.inspection.capture.font.file,f.P.capture.font.file);await f.workflow.call('register_component',{digest:r.digest});assert.equal(f.count(),0);});
