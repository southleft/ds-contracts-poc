import {createLibrarySession} from '../src/mcp/library-session.mjs';
import {planEpoch,readSyncRegistration} from '../src/mcp/library-sync.mjs';
import {createAdapter} from '../src/mcp/adapter.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {observeOccurrences} from '../src/roundtrip/reference-occurrence.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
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
test('does not borrow a descendant root from a multi-root child',()=>{const f=occurrenceFixture();f.fiber.child.sibling={type:'span',stateNode:{}};assert.throws(f.run,/root-not-single-element/);});
test('false and empty text remain exact; omitted and null differ',()=>{const f=occurrenceFixture();f.fiber.memoizedProps={selected:false,children:''};f.declarations.avatar.inputs={selected:false,children:''};assert.equal(f.run().avatar.inputs.selected,false);delete f.fiber.memoizedProps.selected;assert.throws(f.run,/props-differ/);f.fiber.memoizedProps.selected=null;assert.throws(f.run,/props-differ/);});
test('duplicate declared ownership refuses and cycles are bounded',()=>{const f=occurrenceFixture();f.declarations.other=f.declarations.avatar;assert.throws(f.run,/identity-ambiguous/);delete f.declarations.other;f.fiber.sibling=f.fiber;assert.throws(f.run,/tree-unbounded/);});

test('forwardRef and memo use the exact exported wrapper, not function names',()=>{for(const kind of ['react.forward_ref','react.memo']){const f=occurrenceFixture();const wrapper={$$typeof:Symbol.for(kind),render:f.Component};f.fiber.type=f.Component;f.fiber.elementType=wrapper;const run=()=>observeOccurrences(f.container,f.declarations,new Map([['avatar',wrapper]]),()=>[f.element]);assert.equal(run().avatar.inputs.children,'AB');const clone={...wrapper};f.fiber.elementType=clone;assert.throws(run,/identity-ambiguous/);}});

test('stray host text and nested portals cannot masquerade as one root',()=>{const f=occurrenceFixture();f.fiber.child.sibling={tag:6,type:null,stateNode:{nodeType:3}};assert.throws(f.run,/root-not-single-element/);delete f.fiber.child.sibling;f.fiber.child.child={tag:4,child:{type:'span',stateNode:{}}};assert.throws(f.run,/portal-unsupported/);});
test('different exported wrappers cannot both own the same DOM root',()=>{const f=occurrenceFixture(),Wrapper=()=>{};f.container.__reactContainer$test.stateNode.current.child={type:Wrapper,memoizedProps:{},child:f.fiber};f.declarations.wrapper={member:'wrapper',selector:'span',inputs:{}};assert.throws(()=>observeOccurrences(f.container,f.declarations,new Map([['avatar',f.Component],['wrapper',Wrapper]]),()=>[f.element]),/overlapping-dom-ownership/);});

function epochFixture(t,part='occurrence'){
 const base=fileURLToPath(new URL('../../../private/reference-capture-tests/',import.meta.url));fs.mkdirSync(base,{recursive:true});const root=fs.mkdtempSync(path.join(base,'run-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const directory=path.join(root,'saved.library'),childDir=path.join(directory,'child'),cli=path.join(root,'runtime/cli.js'),out=path.join(directory,'parent');fs.mkdirSync(path.dirname(cli),{recursive:true});fs.mkdirSync(childDir+'/capture',{recursive:true});fs.writeFileSync(cli,'import('+JSON.stringify(new URL('./mcp-child-fixture.mjs',import.meta.url).href)+');');fs.writeFileSync(root+'/child.js','original child');
 const pin=file=>({file,resolvedFile:file,sha256:createHash('sha256').update(fs.readFileSync(file)).digest('hex')}),write=(file,v)=>fs.writeFileSync(file,canonical(v));
 const profile={component:{id:'child',export:'Child'},source:'child.js',system:{id:'system'},figma:{fileKey:'file',page:'Page',prefix:'child'},dependencies:{},instances:{},tokens:{},capture:{props:{children:'AB'}},appearance:{axes:[],props:[{prop:'children',type:'text'}],parts:{root:{kind:'frame',selector:'#subject > span'}},variants:[{key:'default',axes:{},props:{children:'AB'}}]}};
 const child={id:'child',profile,requires:[],inspection:{registrationFiles:[pin(root+'/child.js')]}},P=structuredClone(profile);P.component.id='parent';P.source='parent.js';fs.writeFileSync(root+'/parent.js','original parent');Object.defineProperty(P.appearance.parts,part,{value:{kind:'frame',parent:'root',selector:'#subject > article > span'},enumerable:true});
 const parent={id:'parent',profile:P,requires:['child'],references:{[part]:{id:'child',text:'AB'}},inspection:{registrationFiles:[...child.inspection.registrationFiles,pin(root+'/parent.js')]}},plan={root,session:root+'/saved',order:['child','parent'],members:[child,parent]};
 plan.inputReaders=Object.fromEntries(parent.inspection.registrationFiles.map(p=>[p.file,p.file.endsWith('/child.js')?['child','parent']:['parent']]));
 const registration={digest:hash(planJSON(plan)),plan};fs.writeFileSync(directory+'/library.json',planJSON(registration));for(const m of plan.members)fs.writeFileSync(directory+'/'+m.id+'.json',planJSON(m.profile));
 const capture={variants:[{key:'default',axes:{},parts:{root:{styles:{width:24},tokens:{}}}}],assets:{}},html='<html>original child</html>';
 const state={version:1,stage:'ready',root,profile,inputs:[pin(root+'/child.js')],native:{board:'board',parent:{id:'set'},variants:[{key:'default',axes:{},id:'main'}]},bundle:{root:'child',system:{revision:'child-system'},components:{child:{revision:'child-revision',appearance:{sources:{code:{pairing:{sha256:hash(profile)},sha256:hash(capture),previewSha256:hash(html)}}}}}}};
 state.bundle.system={id:'system',tokens:{},revision:'child-system'};Object.assign(state.bundle.components.child,{id:'child',requires:[],instances:{},systemRef:{id:'system',revision:'child-system'}});Object.assign(state.bundle.components.child.appearance,{contract:'0.3',component:{name:'Fixture',slug:'fixture'},axes:[],props:[],variants:[{key:'default',axes:{}}],parts:{root:{kind:'frame',parent:null,styles:{layout:{base:{value:'row'}}}}}});
 write(childDir+'/session.json',state);write(childDir+'/capture/capture.json',capture);fs.writeFileSync(childDir+'/capture/preview.html',html);
 const code='native acceptance',codeSha256=hash(code),operationId='accepted';write(childDir+'/mcp-operation.json',{phase:'complete',action:'accept',operationId,code,codeSha256,fileKey:'file',profileHash:pin(directory+'/child.json').sha256,before:{...state,stage:'awaiting-figma'},native:state.native});write(childDir+'/mcp-dispatch.json',{phase:'result-saved',operationId,codeSha256,result:{fileKey:'file',value:state.native}});
 const config={root,session:root+'/saved',cli},execution=createLibraryExecution(config,()=>registration,()=>{throw Error('dispatch forbidden');});
 const R=resolveReferences({root,directory,registration,memberId:'parent',runtime:runtimePins(config),accepted:id=>execution.accepted(id)}),file=saveReferences(directory,R);write(root+'/profile.json',P);
 return {root,directory,childDir,cli,out,P,R,file,write,execution,args:['start','--root',root,'--profile',root+'/profile.json','--out',out,'--references',file]};
}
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
