import {epochFixture} from './reference-fixture.mjs';
import {createLibrarySession} from '../src/mcp/library-session.mjs';
import {createLibrarySync,planEpoch,readSyncRegistration,syncRegistration} from '../src/mcp/library-sync.mjs';
import {createAdapter} from '../src/mcp/adapter.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {observeOccurrences} from '../src/roundtrip/reference-occurrence.mjs';
import {referenceWitness} from '../src/roundtrip/reference-selection.mjs';
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {hash,canonical} from '../src/roundtrip/surface.mjs';
import {canonical as planJSON} from '../src/mcp/library-plan.mjs';
import {createLibraryExecution,runtimePins} from '../src/mcp/library-execution.mjs';
import {resolveReferences,saveReferences} from '../src/mcp/component-references.mjs';
import {readReferenceEpoch,verifyNativeReferences} from '../src/roundtrip/reference-capture.mjs';
import {runRoundtrip} from '../src/roundtrip/index.mjs';
import {resolveBundle} from '../src/roundtrip/model.mjs';
import {emitSystem} from '../src/roundtrip/figma.mjs';
const occurrenceFixture = () => {
  const Component = () => {}, Lookalike = () => {}, element = {};
  const fiber = {type:Component,memoizedProps:{size:'sm',children:'AB'},child:{type:'span',stateNode:element}};
  const container = {contains:n=>n===element,__reactContainer$test:{stateNode:{current:{child:fiber}}}};
  const declarations = {avatar:{member:'avatar',selector:'span',inputs:{size:'sm',children:'AB'}}};
  const run = () => observeOccurrences(container,declarations,new Map([['avatar',Component]]),()=>[element]);
  return {Component,Lookalike,element,fiber,container,declarations,run};
};
test('matches actual export identity and exact captured caller inputs',()=>{const f=occurrenceFixture();assert.deepEqual({...f.run()},{avatar:{member:'avatar',inputs:{size:'sm',children:'AB'}}});});
test('same DOM and props from another function is refused',()=>{const f=occurrenceFixture();f.fiber.type=f.Lookalike;assert.throws(f.run,/identity-ambiguous/);});
test('generated fixed and mapped witnesses retain prototype-shaped occurrence keys',()=>{for(const mapped of [false,true]){
 const f=occurrenceFixture(),borrowed=[['__proto__',f.declarations.avatar]],group=Object.fromEntries(borrowed),context={window:{},Reference0:f.Component,document:{getElementById:()=>f.container,querySelectorAll:()=>[f.element]},__name:x=>x};
 vm.runInNewContext(referenceWitness(borrowed,mapped?{default:group}:undefined,observeOccurrences),context);const run=()=>context.window.__dsInspectReferences('default');assert.deepEqual(Object.keys(run()),['__proto__']);f.fiber.type=f.Lookalike;assert.throws(run,/identity-ambiguous/);f.fiber.type=f.Component;f.fiber.memoizedProps.children='wrong';assert.throws(run,/props-differ/);
}});
test('does not borrow a descendant root from a multi-root child',()=>{const f=occurrenceFixture();f.fiber.child.sibling={type:'span',stateNode:{}};assert.throws(f.run,/root-not-single-element/);});
test('false and empty text remain exact; omitted and null differ',()=>{const f=occurrenceFixture();f.fiber.memoizedProps={selected:false,children:''};f.declarations.avatar.inputs={selected:false,children:''};assert.equal(f.run().avatar.inputs.selected,false);delete f.fiber.memoizedProps.selected;assert.throws(f.run,/props-differ/);f.fiber.memoizedProps.selected=null;assert.throws(f.run,/props-differ/);});
test('duplicate declared ownership refuses and cycles are bounded',()=>{const f=occurrenceFixture();f.declarations.other=f.declarations.avatar;assert.throws(f.run,/identity-ambiguous/);delete f.declarations.other;f.fiber.sibling=f.fiber;assert.throws(f.run,/tree-unbounded/);});

test('forwardRef and memo use the exact exported wrapper, not function names',()=>{for(const kind of ['react.forward_ref','react.memo']){const f=occurrenceFixture();const wrapper={$$typeof:Symbol.for(kind),render:f.Component};f.fiber.type=f.Component;f.fiber.elementType=wrapper;const run=()=>observeOccurrences(f.container,f.declarations,new Map([['avatar',wrapper]]),()=>[f.element]);assert.equal(run().avatar.inputs.children,'AB');const clone={...wrapper};f.fiber.elementType=clone;assert.throws(run,/identity-ambiguous/);}});

test('stray host text and nested portals cannot masquerade as one root',()=>{const f=occurrenceFixture();f.fiber.child.sibling={tag:6,type:null,stateNode:{nodeType:3}};assert.throws(f.run,/root-not-single-element/);delete f.fiber.child.sibling;f.fiber.child.child={tag:4,child:{type:'span',stateNode:{}}};assert.throws(f.run,/portal-unsupported/);});
test('different exported wrappers cannot both own the same DOM root',()=>{const f=occurrenceFixture(),Wrapper=()=>{};f.container.__reactContainer$test.stateNode.current.child={type:Wrapper,memoizedProps:{},child:f.fiber};f.declarations.wrapper={member:'wrapper',selector:'span',inputs:{}};assert.throws(()=>observeOccurrences(f.container,f.declarations,new Map([['avatar',f.Component],['wrapper',Wrapper]]),()=>[f.element]),/overlapping-dom-ownership/);});


test('capture admission reconstructs accepted child evidence; forged envelopes and late source edits refuse',async t=>{
 const f=epochFixture(t);t.after(()=>f.execution.close());const e=await readReferenceEpoch(f.file,f.P,f.root,f.cli);assert.equal(e.children.occurrence.expected.parts.root.styles.width,24);
 fs.mkdirSync(f.root+'/bin');fs.symlinkSync(f.cli,f.root+'/bin/ds-contracts');assert.equal((await readReferenceEpoch(f.file,f.P,f.root,f.root+'/bin/ds-contracts')).resolution.digest,f.R.digest);
 const changed=structuredClone(f.R);changed.bindings.occurrence.mainId='lookalike';const{digest,scope,...body}=changed;changed.digest=hash(body);const forged=saveReferences(f.directory,changed);
 await assert.rejects(readReferenceEpoch(forged,f.P,f.root,f.cli),/resolution-changed/);fs.appendFileSync(f.root+'/parent.js',' changed');assert.throws(e.verify,/input-changed/);fs.writeFileSync(f.root+'/parent.js','original parent');fs.appendFileSync(f.root+'/child.js',' changed');assert.throws(e.verify,/input-changed/);await assert.rejects(readReferenceEpoch(f.file,f.P,f.root,f.cli),/child-inputs-changed/);
});
test('a saved approved parent-input epoch retains its unchanged child and rejects old or forged context',async t=>{
 const f=epochFixture(t);t.after(()=>f.execution.close());const config={root:f.root,session:f.directory.slice(0,-8),cli:f.cli,runtime:Object.keys(runtimePins({cli:f.cli}))},initial=JSON.parse(fs.readFileSync(f.directory+'/library.json'));
 const original=fs.readFileSync(f.file),pins=initial.plan.members.find(m=>m.id==='parent').inspection.registrationFiles;
 fs.writeFileSync(f.root+'/parent.js','reviewed parent change');const current=pins.map(p=>({...p,sha256:createHash('sha256').update(fs.readFileSync(p.file)).digest('hex')}));
 const review={...planEpoch(initial,pins,current),operation:'parent-token',baseline:initial.digest,runtime:runtimePins(config),dependencyPins:f.execution.accepted('child').files,extraPins:[]};
 const epoch={operation:review.operation,digest:hash(planJSON(review)),review,complete:false},journal={version:1,binding:initial.digest,runtime:review.runtime,epochs:[epoch]};
 f.write(f.directory+'/.sync.json',journal);fs.writeFileSync(f.directory+'/.sync-started',initial.digest);fs.writeFileSync(f.directory+'/.sync-review-'+epoch.operation+'.json',planJSON(review));
 const registration=()=>readSyncRegistration(config,initial,epoch.operation,epoch.digest),execution=createLibraryExecution(config,registration,()=>{throw Error('must not dispatch');},undefined,{key:'sync-'+epoch.operation,sync:true});t.after(()=>execution.close());
 assert.deepEqual(registration().plan.members.find(m=>m.id==='parent').requires,[]);
 assert.equal((await execution.advance()).reason,'library-component-reference-refresh-not-supported');assert(!fs.existsSync(f.directory+'/.sync-parent-token.json'));
 const resolution=resolveReferences({root:f.root,directory:f.directory,registration:registration(),memberId:'parent',runtime:review.runtime,accepted:id=>execution.accepted(id)}),file=saveReferences(f.directory,resolution);
 const admitted=await readReferenceEpoch(file,f.P,f.root,f.cli);assert.equal(admitted.children.occurrence.inputs.children,'AB');assert.equal(admitted.resolution.bindings.occurrence.mainId,'main');assert.notEqual(admitted.resolution.digest,f.R.digest);assert(fs.readFileSync(f.file).equals(original));
 await assert.rejects(readReferenceEpoch(f.file,f.P,f.root,f.cli),/input-changed/);
 const history=structuredClone(journal);history.epochs[0].complete=true;
 for(const [operation,next]of [['restore',pins],['repeat',current]]){const prior=history.epochs.at(-1),r={...review,...planEpoch(initial,prior.review.current,next),operation,baseline:prior.digest};history.epochs.push({operation,review:r,digest:hash(planJSON(r)),complete:operation==='restore'});}
 f.write(f.directory+'/.sync.json',history);assert.throws(admitted.verify,/epoch-superseded/);await assert.rejects(readReferenceEpoch(file,f.P,f.root,f.cli),/epoch-superseded/);f.write(f.directory+'/.sync.json',journal);
 const changed=structuredClone(journal);changed.epochs[0].review.plan.members[0].profile.source='forged.js';changed.epochs[0].digest=hash(planJSON(changed.epochs[0].review));f.write(f.directory+'/.sync.json',changed);assert.throws(admitted.verify,/plan-changed/);await assert.rejects(readReferenceEpoch(file,f.P,f.root,f.cli),/plan-changed/);
 f.write(f.directory+'/.sync.json',journal);fs.appendFileSync(f.root+'/child.js',' changed');assert.throws(admitted.verify,/approved-input-changed/);await assert.rejects(readReferenceEpoch(file,f.P,f.root,f.cli),/approved-input-changed/);
});
test('prototype-shaped part keys retain complete immutable source witnesses',async t=>{for(const part of ['__proto__','constructor']){const f=epochFixture(t,part);t.after(()=>f.execution.close());const e=await readReferenceEpoch(f.file,f.P,f.root,f.cli);assert.deepEqual(Object.keys(e.children),[part]);assert(Object.isFrozen(e.children[part].expected));assert.throws(()=>{e.children[part].inputs.children='different';},TypeError);}});

test('approved parent refresh preserves old capture, commits before program output and resumes without recapture',async t=>{
 const f=epochFixture(t,'occurrence',true);t.after(()=>f.execution.close());const config={root:f.root,session:f.directory.slice(0,-8),cli:f.cli,runtime:Object.keys(runtimePins({cli:f.cli}))},registration=()=>JSON.parse(fs.readFileSync(f.directory+'/library.json'));
 let captures=0,fail=false,drift=false,late=false;const captureSource=async(P,root,out,reader,{referenceEpoch:e})=>{
  captures++;if(fail)throw Error('capture interrupted');fs.mkdirSync(out,{recursive:true});
  const captured={variants:[{key:'default',references:{epoch:e.resolution.digest}}]},preview='<html>parent</html>',bundle={contract:'system-aware/0.1',root:'parent',references:e.resolution,system:{id:'system',tokens:{},revision:'parent-system'},components:{parent:{id:'parent',systemRef:{id:'system',revision:'parent-system'},requires:[{id:'child',revision:'child-revision'}],instances:{},appearance:{contract:'0.3',component:{name:'Parent',slug:'parent'},axes:[],props:[],variants:[{key:'default',axes:{}}],parts:{root:{kind:'frame',parent:null,styles:{layout:{base:{value:'row'}}}},occurrence:{kind:'frame',parent:'root',styles:{layout:{base:{value:drift?'column':'row'}}}}},sources:{code:{sha256:hash(captured),previewSha256:hash(preview)}}}}}};
  f.write(out+'/capture.json',captured);f.write(out+'/bundle.json',bundle);fs.writeFileSync(out+'/preview.html',preview);f.write(out+'/source-inputs.json',registration().plan.members.find(m=>m.id==='parent').inspection.registrationFiles.map(p=>({...p,sha256:hash(fs.readFileSync(p.file,'utf8'))})));if(late)fs.appendFileSync(root+'/child.js',' late');return bundle;
 };
 const options={cli:f.cli,reader:{},captureSource,log:()=>{}};await runRoundtrip(f.args,options);const awaiting=JSON.parse(fs.readFileSync(f.out+'/session.json'));
 const native={board:'parent-board',parent:{component:'parent',id:'parent-main'},components:{parent:{id:'parent-main',revision:'parent-revision'}},tokens:{},variants:[{key:'default',axes:{},id:'parent-main',instances:{},parts:{root:{id:'parent-main',styles:{layout:'row'},tokens:{}},occurrence:{id:'instance',styles:{layout:'row'},tokens:{}}}}],references:{default:{occurrence:{id:'instance',main:'main',member:'child',key:'default',inputs:{children:'AB'}}}}};f.write(f.out+'/native-probe.json',native);
 await runRoundtrip(['accept','--session',f.out,'--snapshot',f.out+'/native-probe.json'],options);
 const code='saved parent acceptance',codeSha256=hash(code);f.write(f.out+'/mcp-operation.json',{phase:'complete',action:'accept',operationId:'parent',fileKey:'file',code,codeSha256,profileHash:hash(fs.readFileSync(f.directory+'/parent.json','utf8')),before:awaiting,native});f.write(f.out+'/mcp-dispatch.json',{phase:'result-saved',operationId:'parent',codeSha256,result:{fileKey:'file',value:native}});
 const noChild=()=>({call:async()=>{throw Error('unexpected dispatch');},close:async()=>{},cancel:async()=>{}}),prepared=createLibraryExecution(config,registration,noChild,()=>()=>{});await prepared.advance();await prepared.advance();assert.equal(prepared.status().status,'prepared');await prepared.close();
 const oldState=fs.readFileSync(f.out+'/session.json'),oldFiles=Object.fromEntries(['capture.json','bundle.json','preview.html','source-inputs.json'].map(n=>[n,fs.readFileSync(f.out+'/capture/'+n)]));
 fs.writeFileSync(f.root+'/parent.js','approved input update');const sync=createLibrarySync(config,registration,()=>({advance:async()=>({status:'blocked'}),close:async()=>{},accepted:id=>f.execution.accepted(id)})),review=sync.review('paint');await sync.advance(review);await sync.close();
 const state=JSON.parse(fs.readFileSync(f.directory+'/.sync.json')),epoch=state.epochs[0],reg=()=>readSyncRegistration(config,registration(),'paint',epoch.digest),execution=createLibraryExecution(config,reg,noChild,undefined,{key:'sync-paint',sync:true});t.after(()=>execution.close());
 const resolution=resolveReferences({root:f.root,directory:f.directory,registration:reg(),memberId:'parent',runtime:runtimePins(config),accepted:id=>execution.accepted(id)}),file=saveReferences(f.directory,resolution),args=['refresh','--session',f.out,'--references',file];
 const duplicate=path.join(f.root,'duplicate');fs.mkdirSync(duplicate);fs.writeFileSync(duplicate+'/session.json',oldState);await assert.rejects(runRoundtrip(['refresh','--session',duplicate,'--references',file],options),/session-changed/);assert.equal(captures,1);
 const alias=path.join(f.root,'alias');fs.symlinkSync(f.out,alias);await assert.rejects(runRoundtrip(['refresh','--session',alias,'--references',file],options),/session-changed/);
 const foreign=createAdapter({profile:f.directory+'/parent.json',root:f.root,session:duplicate,cli:f.cli,references:file});await assert.rejects(foreign.call('sync_component_from_code'),/session-changed/);await foreign.cancel();assert(fs.readFileSync(f.out+'/session.json').equals(oldState));assert(fs.readFileSync(duplicate+'/session.json').equals(oldState));assert.equal(captures,1);
 fail=true;await assert.rejects(runRoundtrip(args,options),/capture interrupted/);assert(fs.readFileSync(f.out+'/session.json').equals(oldState));fail=false;drift=true;await assert.rejects(runRoundtrip(args,options),/reference-refresh-nonpaint/);drift=false;assert(fs.readFileSync(f.out+'/session.json').equals(oldState));
 late=true;await assert.rejects(runRoundtrip(args,options),/approved-input-changed|input-changed/);late=false;fs.writeFileSync(f.root+'/child.js','original child');assert(fs.readFileSync(f.out+'/session.json').equals(oldState));
 fs.writeFileSync(f.out+'/session.json.next','foreign pending file');await assert.rejects(runRoundtrip(args,options),/EEXIST/);assert.equal(fs.readFileSync(f.out+'/session.json.next','utf8'),'foreign pending file');fs.unlinkSync(f.out+'/session.json.next');assert(fs.readFileSync(f.out+'/session.json').equals(oldState));
 fs.renameSync(f.out+'/figma.js',f.out+'/figma.previous');fs.mkdirSync(f.out+'/figma.js');try{await assert.rejects(runRoundtrip(args,options),/EISDIR/);}finally{fs.rmdirSync(f.out+'/figma.js');fs.renameSync(f.out+'/figma.previous',f.out+'/figma.js');}
 const committed=JSON.parse(fs.readFileSync(f.out+'/session.json'));assert.equal(committed.stage,'awaiting-figma');assert(committed.captureDirectory.startsWith('source-review-'));assert.equal(committed.reference.digest,resolution.digest);for(const [n,b]of Object.entries(oldFiles))assert(fs.readFileSync(f.out+'/capture/'+n).equals(b));
 const adapter=createAdapter({profile:f.directory+'/parent.json',root:f.root,session:f.out,cli:f.cli,references:file}),pending=await adapter.call('sync_component_from_code');assert.equal(pending.operation.action,'accept');assert.equal(captures,6);adapter.assertDispatch(pending.operation);
 fs.appendFileSync(f.root+'/parent.js',' late');assert.throws(()=>adapter.assertDispatch(pending.operation),/approved-input-changed/);fs.writeFileSync(f.root+'/parent.js','approved input update');await adapter.cancel();
 const reopened=createAdapter({profile:f.directory+'/parent.json',root:f.root,session:f.out,cli:f.cli,references:file});assert.equal((await reopened.call('sync_component_from_code')).operation.operationId,pending.operation.operationId);assert.equal(captures,6);await reopened.cancel();
 const committedBytes=fs.readFileSync(f.out+'/session.json');await runRoundtrip(['accept','--session',f.out,'--snapshot',f.out+'/native-probe.json'],options);assert.equal(JSON.parse(fs.readFileSync(f.out+'/session.json')).stage,'ready');fs.writeFileSync(f.out+'/session.json',committedBytes);
 f.write(f.root+'/control.json',{});let writes=0;const host=createLibrarySession(config,registration,async()=>({ready:async()=>{},execute:async()=>{writes++;fs.appendFileSync(f.root+'/parent.js',' late');return {fileKey:'file',value:native};},close:async()=>{}}));
 await assert.rejects(host.call('sync_library',{operation:'paint',digest:review.digest}),/inputs-changed/);await host.close();assert.equal(JSON.parse(fs.readFileSync(f.out+'/mcp-dispatch.json')).phase,'result-saved');fs.writeFileSync(f.root+'/parent.js','approved input update');
 const recovery=createLibrarySession(config,registration,async()=>{throw Error('must not reconnect');});assert.equal((await recovery.call('sync_library',{operation:'paint',digest:review.digest,retry:'parent'})).status,'synchronized');await recovery.close();assert.equal(writes,1);assert.equal(captures,6);
 const changed=JSON.parse(oldState);changed.native.parent.id='wrong';f.write(f.out+'/session.json',changed);await assert.rejects(runRoundtrip(args,options),/predecessor-changed/);assert.equal(captures,6);
});
test('public start persists one epoch, resumes a source failure and prepares authenticated native work',async t=>{
 const f=epochFixture(t);t.after(()=>f.execution.close());let fail=true,captures=0;const log=[],options={cli:f.cli,reader:{},log:v=>log.push(v),captureSource:async(P,root,out,reader,{referenceEpoch:e})=>{
  captures++;if(fail)throw Error('context differs');fs.mkdirSync(out,{recursive:true});const capture={variants:[{key:'default',references:{epoch:e.resolution.digest}}]},bundle={root:'parent',references:e.resolution,system:{tokens:{},revision:'parent-system'},components:{parent:{systemRef:{revision:'parent-system'},requires:[{id:'child',revision:'child-revision'}],appearance:{parts:{},variants:[],sources:{code:{sha256:hash(capture),previewSha256:hash('<html>parent</html>')}}}}}};
  bundle.contract='system-aware/0.1';bundle.system.id='system';const c=bundle.components.parent;c.instances={};c.systemRef.id='system';Object.assign(c.appearance,{contract:'0.3',component:{name:'Fixture',slug:'fixture'},axes:[],props:[],variants:[{key:'default',axes:{}}],parts:{root:{kind:'frame',parent:null,styles:{layout:{base:{value:'row'}}}},occurrence:{kind:'frame',parent:'root',styles:{layout:{base:{value:'row'}}}}}});
  f.write(out+'/capture.json',capture);f.write(out+'/bundle.json',bundle);f.write(out+'/source-inputs.json',[]);fs.writeFileSync(out+'/preview.html','<html>parent</html>');return bundle;
 }};
 await assert.rejects(runRoundtrip(f.args,options),/context differs/);const first=fs.readFileSync(f.out+'/session.json','utf8');assert.equal(JSON.parse(first).stage,'reference-starting');
 const corrupt=JSON.parse(first);delete corrupt.reference;f.write(f.out+'/session.json',corrupt);const corrupted=fs.readFileSync(f.out+'/session.json','utf8');await assert.rejects(runRoundtrip(f.args.slice(0,-2),options),/marker-changed/);assert.equal(captures,1);assert.equal(fs.readFileSync(f.out+'/session.json','utf8'),corrupted);fs.writeFileSync(f.out+'/session.json',first);
 await assert.rejects(runRoundtrip(f.args.slice(0,-2),options),/option-changed/);assert.equal(fs.readFileSync(f.out+'/session.json','utf8'),first);fail=false;await runRoundtrip(f.args,options);assert.equal(log.at(-1).status,'awaiting-figma');assert(fs.existsSync(f.out+'/figma.js'));assert.equal(captures,2);
 const adapter=createAdapter({profile:f.root+'/profile.json',root:f.root,session:f.out,cli:f.cli,references:f.file}),pending=await adapter.call('prepare_component');assert.equal(pending.operation.action,'accept');adapter.assertDispatch(pending.operation);
 const childPreview=f.childDir+'/capture/preview.html',originalPreview=fs.readFileSync(childPreview);fs.appendFileSync(childPreview,'changed');assert.throws(()=>adapter.assertDispatch(pending.operation),/input-changed/);fs.writeFileSync(childPreview,originalPreview);adapter.assertDispatch(pending.operation);await adapter.cancel();
 const beforeAccept=fs.readFileSync(f.out+'/session.json'),native={variants:[{key:'default',parts:{occurrence:{id:'instance'}}}],references:{default:{occurrence:{id:'instance',main:'main',member:'child',key:'default',inputs:{children:'AB'}}}}};
 verifyNativeReferences(JSON.parse(beforeAccept).bundle,native,await readReferenceEpoch(f.file,f.P,f.root,f.cli));
 for(const change of [n=>delete n.references,n=>n.references.default.extra={},n=>n.references.default.occurrence.main='wrong',n=>n.references.default.occurrence.id='main',n=>n.references.default.occurrence.inputs.children='changed']){const bad=structuredClone(native);change(bad);f.write(f.out+'/native-probe.json',bad);await assert.rejects(runRoundtrip(['accept','--session',f.out,'--snapshot',f.out+'/native-probe.json'],options),/reference-native/);assert(fs.readFileSync(f.out+'/session.json').equals(beforeAccept));}
 const state=JSON.parse(fs.readFileSync(f.out+'/session.json'));assert.throws(()=>emitSystem(state.bundle,f.P.figma),/native-epoch-required/);assert(resolveBundle(state.bundle).gaps.some(g=>g.code==='missing-component-contract'));
 const lost=structuredClone(state);delete lost.reference;f.write(f.out+'/session.json',lost);await assert.rejects(runRoundtrip(['status','--session',f.out],options),/marker-changed/);f.write(f.out+'/session.json',state);
 await runRoundtrip(['status','--session',f.out],options);assert.equal(log.at(-1).referenceEpoch,f.R.digest);for(const action of ['refresh','apply-source'])await assert.rejects(runRoundtrip([action,'--session',f.out],options),/update-not-supported/);await assert.rejects(runRoundtrip(['read','--session',f.out],options),/accept the pending projection/);
 fs.appendFileSync(f.out+'/capture/preview.html','changed');await assert.rejects(runRoundtrip(['status','--session',f.out],options),/preview-changed/);fs.writeFileSync(f.out+'/capture/preview.html','<html>parent</html>');
 fs.appendFileSync(f.out+'/capture/capture.json',' ');await runRoundtrip(['status','--session',f.out],options);const changed=JSON.parse(fs.readFileSync(f.out+'/capture/capture.json'));changed.variants[0].references.epoch='wrong';f.write(f.out+'/capture/capture.json',changed);await assert.rejects(runRoundtrip(['status','--session',f.out],options),/capture-changed/);
 changed.variants[0].references.epoch=f.R.digest;f.write(f.out+'/capture/capture.json',changed);
 Object.assign(native,{parent:{component:'parent',id:'parent-main'},components:{},tokens:{}});Object.assign(native.variants[0],{id:'parent-main',axes:{},instances:{},parts:{root:{id:'parent-main',styles:{layout:'row'},tokens:{}},occurrence:{id:'instance',styles:{layout:'row'},tokens:{}}}});f.write(f.out+'/native-probe.json',native);
 await runRoundtrip(['accept','--session',f.out,'--snapshot',f.out+'/native-probe.json'],options);assert.equal(JSON.parse(fs.readFileSync(f.out+'/session.json')).stage,'ready');
 // The earlier adapter operation only tested admission; start this router fixture at its completed acceptance.
 f.write(f.out+'/mcp-operation.json',{...pending.operation,profileHash:createHash('sha256').update(fs.readFileSync(f.directory+'/parent.json')).digest('hex'),phase:'complete',native,result:{status:'synchronized'}});f.write(f.root+'/control.json',{unchangedReview:true});fs.writeFileSync(f.root+'/input.txt','before');
 let unavailable=true,reads=0;const host=createLibrarySession({root:f.root,session:f.directory.slice(0,-8),cli:f.cli},()=>JSON.parse(fs.readFileSync(f.directory+'/library.json')),async()=>({ready:async()=>{if(unavailable)throw Error('readiness failed');},execute:async()=>{reads++;return {fileKey:'file',value:native};},close:async()=>{}}));
 const request={member:'parent',tool:'read_component_changes',arguments:{}};await assert.rejects(host.call('library_component',request),/readiness failed/);await assert.rejects(host.call('library_component',request),/complete-pending/);
 await host.call('library_component',{...request,tool:'discard_component_changes'});unavailable=false;assert.equal((await host.call('library_component',request)).result.status,'unchanged');assert.equal(reads,1);await host.close();

});

test('real browser context changes and selectors outside the owned subtree refuse',async t=>{
 const {chromium}=await import('playwright-core'),{observe}=await import('../src/roundtrip/capture.mjs'),{sampleReferenceContext}=await import('../src/roundtrip/reference-capture.mjs');
 const browser=await chromium.launch();t.after(()=>browser.close());const page=await browser.newPage();await page.setContent('<div id="subject"><span id="child" style="display:flex;align-items:center;justify-content:center;width:24px;height:24px;background:rgb(1,2,3)"></span></div><span id="outside"></span>');await page.evaluate(()=>{window.__dsInspectReferences=()=>({child:{member:'child',inputs:{children:'AB'}}});});
 const profile={appearance:{parts:{root:{kind:'frame',selector:'#child',sizing:['fixed','fixed']}}},dependencies:{},instances:{}},variant={key:'default',axes:{}},expected=await page.evaluate(observe,{P:profile,variant});
 const epoch={resolution:{digest:'saved-epoch'},verify(){},children:{child:{selector:'#child',profile,variant,expected,assets:{}}}};
 assert.equal((await sampleReferenceContext(page,epoch,observe)).epoch,'saved-epoch');await page.locator('#child').evaluate(n=>{n.style.width='25px';});await assert.rejects(sampleReferenceContext(page,epoch,observe),/context-changed/);
 await page.locator('#child').evaluate(n=>{n.style.width='24px';n.style.background='rgb(4,5,6)';});await assert.rejects(sampleReferenceContext(page,epoch,observe),/context-changed/);
 profile.appearance.parts.root.selector='#outside';await assert.rejects(sampleReferenceContext(page,epoch,observe),/selector-escaped/);
});

for(const part of ['occurrence','__proto__'])test('mapped capture prepares or retains a named refusal without recapture: '+part,async t=>{
 const f=epochFixture(t,part,false,true,true);t.after(()=>f.execution.close());let captures=0;
 const options={cli:f.cli,reader:{},log(){},captureSource:async(P,root,out,reader,{referenceEpoch:e})=>{
  captures++;fs.mkdirSync(out,{recursive:true});const capture={variants:[{key:'default',references:{epoch:e.resolution.digest,contexts:{[part]:{inputs:{children:'Name'}}}}}]};
  const B={contract:'system-aware/0.1',root:'parent',references:e.resolution,system:{id:'system',tokens:{},revision:'parent-system'},components:{parent:{id:'parent',systemRef:{id:'system',revision:'parent-system'},requires:[{id:'child',revision:'child-revision'}],instances:{},appearance:{contract:'0.3',component:{name:'Fixture',slug:'fixture'},axes:[],props:[],variants:[{key:'default',axes:{}}],parts:{root:{kind:'frame',parent:null,styles:{layout:{base:{value:'row'}}}},[part]:{kind:'frame',parent:'root',styles:{layout:{base:{value:'row'}}}}},sources:{code:{sha256:hash(capture),previewSha256:hash('preview')}}}}}};
  for(const [file,value]of Object.entries({'capture.json':capture,'bundle.json':B,'source-inputs.json':[]}))f.write(out+'/'+file,value);fs.writeFileSync(out+'/preview.html','preview');return B;
 }};
 if(part==='__proto__'){
  await assert.rejects(runRoundtrip(f.args,options),/native-key-not-supported/);const before=fs.readFileSync(f.out+'/session.json');assert.equal(JSON.parse(before).stage,'reference-captured');
  await assert.rejects(runRoundtrip(['prepare','--session',f.out],options),/native-key-not-supported/);assert(fs.readFileSync(f.out+'/session.json').equals(before));assert.equal(captures,1);assert(!fs.existsSync(f.out+'/figma.js'));assert(!fs.existsSync(f.out+'/mcp-operation.json'));return;
 }
 await runRoundtrip(f.args,options);assert.equal(captures,1);const saved=JSON.parse(fs.readFileSync(f.out+'/session.json'));assert.equal(saved.stage,'awaiting-figma');
 const pins=()=>Object.fromEntries(fs.readdirSync(f.out+'/capture').map(name=>[name,hash(fs.readFileSync(f.out+'/capture/'+name))]));const beforePins=pins();
 saved.stage='reference-captured';f.write(f.out+'/session.json',saved);fs.rmSync(f.out+'/figma.js');
 const resumed=createAdapter({profile:f.root+'/profile.json',root:f.root,session:f.out,cli:f.cli,references:f.file});
 const prepared=await resumed.call('prepare_component');assert.equal(prepared.operation.action,'accept');resumed.assertDispatch(prepared.operation);assert.equal(JSON.parse(fs.readFileSync(f.out+'/session.json')).stage,'awaiting-figma');assert.deepEqual(pins(),beforePins);assert.equal(captures,1);assert.equal((await resumed.call('prepare_component')).operation.operationId,prepared.operation.operationId);await resumed.cancel();fs.rmSync(f.out+'/mcp-operation.json');
 saved.stage='reference-captured';f.write(f.out+'/session.json',saved);fs.rmSync(f.out+'/figma.js');fs.mkdirSync(f.out+'/figma.js');
 await assert.rejects(runRoundtrip(['prepare','--session',f.out],options),/EISDIR/);assert.equal(JSON.parse(fs.readFileSync(f.out+'/session.json')).stage,'awaiting-figma');assert.equal(captures,1);fs.rmdirSync(f.out+'/figma.js');
 await assert.rejects(runRoundtrip(['prepare','--session',f.out],options),/no captured reference to prepare/);assert.deepEqual(pins(),beforePins);
 const a=createAdapter({profile:f.root+'/profile.json',root:f.root,session:f.out,cli:f.cli,references:f.file});const pending=await a.call('prepare_component');assert.equal(pending.operation.action,'accept');a.assertDispatch(pending.operation);assert.equal((await a.call('prepare_component')).operation.operationId,pending.operation.operationId);await a.cancel();
 const before=fs.readFileSync(f.out+'/session.json');await runRoundtrip(['status','--session',f.out],options);assert(fs.readFileSync(f.out+'/session.json').equals(before));assert.equal(captures,1);
 const c=JSON.parse(fs.readFileSync(f.out+'/capture/capture.json'));c.variants[0].references.contexts[part].inputs.children='forged';f.write(f.out+'/capture/capture.json',c);await assert.rejects(runRoundtrip(['status','--session',f.out],options),/capture-changed/);
});

for(const textProp of ['children','label'])test(textProp+' reference context comes from pinned child runtime and rejects other-field changes',async t=>{
 const {chromium}=await import('playwright-core'),{observe}=await import('../src/roundtrip/capture.mjs'),{sampleReferenceContext}=await import('../src/roundtrip/reference-capture.mjs');const browser=await chromium.launch();t.after(()=>browser.close());const page=await(await browser.newContext()).newPage();
 const html='<!doctype html><style>span{display:flex;width:120px;font:14px/20px Arial;white-space:nowrap}</style><div id="subject"><span>AB</span></div><script>window.render=p=>document.querySelector("span").textContent=p.children</script>'.replaceAll('p.children','p.'+textProp);
 const originalProfile={capture:{font:{family:'Arial',styles:{400:'Regular'}}},dependencies:{},instances:{},appearance:{props:[{name:'Label',prop:textProp,type:'text'}],parts:{root:{kind:'frame',selector:'#subject > span',sizing:['fixed','hug']},label:{kind:'text',parent:'root',selector:'#subject > span',textNode:true,binds:{text:'Label'},sizing:['hug','hug']}}}},variant={key:'base',axes:{}};
 await page.setContent(html);const expected=await page.evaluate(observe,{P:originalProfile,variant});await page.evaluate(prop=>{window.render({[prop]:'Name'});window.__dsInspectReferences=key=>({label:{member:'child',inputs:{[prop]:'Name'},key}});},textProp);
 const child={member:'child',selector:'#subject > span',inputs:{[textProp]:'Name'},profile:originalProfile,originalProfile,expected,assets:{},variant,textOverride:'label',html},epoch={resolution:{digest:'mapped-epoch'},variantChildren:{second:{label:child}},verify(){}},sample=()=>sampleReferenceContext(page,epoch,observe,'second','2026-11-01T12:00:00Z');
 const good=await sample();assert.equal(good.contexts.label.parts.label.styles.text,'Name');assert.equal(good.occurrences.label.key,'second');assert.equal(canonical(await sample()),canonical(good));
 epoch.variantChildren.second=Object.fromEntries([['__proto__',child]]);assert.deepEqual(Object.keys((await sample()).contexts),['__proto__']);epoch.variantChildren.second={label:child};
 await assert.rejects(sampleReferenceContext(page,epoch,observe,'missing'),/parent-variant-missing/);
 await page.locator('span').evaluate(n=>n.style.color='red');await assert.rejects(sample(),/context-changed/);await page.locator('span').evaluate(n=>n.style.color='');
 child.html=html.replace('p.'+textProp,'"AB"');await assert.rejects(sample(),/text-not-observed/);child.html=html.replace('p.'+textProp,'p.'+textProp+';document.querySelector("span").style.padding="4px"');await assert.rejects(sample(),/text-changed-other-fields/);
 child.html=html.replace('width:120px','width:140px');await assert.rejects(sample(),/text-changed-other-fields/);assert.equal(page.context().pages().length,1);
});

test('bare element text joins baseline, overridden and actual parent geometry',async t=>{
 const {chromium}=await import('playwright-core'),{observe}=await import('../src/roundtrip/capture.mjs'),{sampleReferenceContext}=await import('../src/roundtrip/reference-capture.mjs'),{compareBareSamples}=await import('../src/roundtrip/reference-bare-text.mjs');const browser=await chromium.launch();t.after(()=>browser.close());const page=await(await browser.newContext()).newPage();
 const html='<!doctype html><style>#subject>div{display:inline-flex;padding:8px 12px;font:14px Arial;white-space:nowrap}</style><div id="subject"><div><span>AB</span></div></div><script>window.render=p=>document.querySelector("span").textContent=p.caption</script>';
 const P={capture:{props:{caption:'AB'},font:{family:'Arial',styles:{400:'Regular'}}},dependencies:{},instances:{},appearance:{props:[{name:'Caption',prop:'caption',type:'text'}],parts:{root:{kind:'frame',selector:'#subject>div',sizing:['hug','hug']},value:{kind:'text',parent:'root',selector:'#subject>div>span',binds:{text:'Caption'},sizing:['hug','hug']}}}},variant={key:'base',axes:{},props:{}};
 await page.setContent(html);const expected=await page.evaluate(observe,{P,variant});await page.evaluate(()=>{window.render({caption:'Longer label'});window.__dsInspectReferences=()=>({item:{member:'child',inputs:{caption:'Longer label'}}});});
 const child={member:'child',selector:'#subject>div',inputs:{caption:'Longer label'},profile:P,originalProfile:P,expected,assets:{},variant,textOverride:'value',html},epoch={resolution:{digest:'bare-epoch'},children:{item:child},verify(){}},sample=()=>sampleReferenceContext(page,epoch,observe,'base','2026-11-01T12:00:00Z');
 for(const value of ['A  B',' A B ','A\tB','A\u00a0B']){await page.locator('span').evaluate((n,v)=>n.textContent=v,value);await assert.rejects(sample(),/bare-text-ownership/);}await page.evaluate(()=>window.render({caption:'Longer label'}));
 const good=await sample(),s=good.contexts.item;assert.equal(s.parts.root.styles.width,s.parts.value.styles.width+24);assert(s.parts.root.styles.width>expected.parts.root.styles.width);assert.deepEqual(await sample(),good);
 for(const mutate of [v=>v.witness.root.width++,v=>v.parts.value.styles.height++,v=>v.parts.root.styles.opacity=.5]){const before={parts:expected.parts,witness:s.sizing.baseline},after={parts:structuredClone(s.parts),witness:structuredClone(s.sizing.override)};mutate(after);assert.throws(()=>compareBareSamples(before,after,'value',canonical),/bare-source-/);}
 for(const css of ['translate:12px','rotate:1deg','scale:1.1','zoom:1.1','font-style:italic','font-variant-caps:small-caps','font-feature-settings:"liga" 0','font-variation-settings:"wght" 600','word-spacing:3px','text-emphasis-style:circle','-webkit-text-stroke-width:1px','-webkit-text-fill-color:red','direction:rtl','font-size-adjust:.6','padding-left:1px','transform:translateX(1px)']){
   await page.locator('span').evaluate((n,css)=>n.style.cssText=css,css);await assert.rejects(sample(),/bare-text-/);await page.locator('span').evaluate(n=>n.removeAttribute('style'));
 }
 for(const [selector,markup]of [['#subject>div','<span>Longer label</span>unowned'],['span','<b>Longer label</b>']]){await page.locator(selector).evaluate((n,s)=>n.innerHTML=s,markup);await assert.rejects(sample(),/bare-text-/);await page.setContent(html);await page.evaluate(()=>{window.render({caption:'Longer label'});window.__dsInspectReferences=()=>({});});}
 child.html=html.replace('padding:8px 12px','padding:8px 13px');await assert.rejects(sample(),/baseline-changed/);child.html=html.replace('p.caption','p.caption;document.querySelector("span").style.fontStyle="italic"');await assert.rejects(sample(),/bare-text-/);child.html=html;
 await page.locator('#subject>div').evaluate(n=>n.style.width='999px');await assert.rejects(sample(),/bare-text-hug-consequence/);assert.equal(page.context().pages().length,1);
});
