import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {canonicalJson} from '../../../core/contract-provenance.js';
import {nativeFixtureHost} from '../../../source-reference/native-operation-test-fixture.js';
import {isPreparedLibraryNativeRequest,preparedLibraryNativeReservation} from '../../../source-reference/prepared-library-native-request.js';
import {prepareNativeSession} from '../src/commands/prepared-native-session.js';
import {servePreparedNative} from '../src/commands/prepared-native-serve.js';
import {preparedNativeCommand} from '../src/commands/prepared-native.js';
const sha=(v:Buffer|string)=>createHash('sha256').update(v).digest('hex');
function fixture(t:test.TestContext) {
 const root=fs.mkdtempSync(path.join(tmpdir(),'prepared-cli-')),source=path.join(root,'input'),out=path.join(root,'session');
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));fs.mkdirSync(source);
 const request={rootId:'test.pairing',contracts:[{id:'test.pairing',name:'Pairing',version:'0.1.0',status:'draft',description:'Native pairing journal fixture',props:[],states:[],semantics:{element:'div'},anatomy:{root:{layout:{display:'flex'},parts:{label:{text:'Retained source',declared:{'font-family':'Inter'},tokens:{color:'{ink}'}}}}},bindings:{code:{anchors:{importPath:'test/Pairing',export:'Pairing'}},figma:{anchors:{fileKey:null,componentSetKey:null}}}}],icons:[],tokens:{primitives:{ink:{$type:'color',$value:'#123456'}},semantic:{},light:{},dark:{},brands:{default:{},other:{}}}};
 const bytes=gzipSync(Buffer.alloc(1024)),result={rootId:request.rootId,component:'Pairing',packageName:'test-pairing',tarball:'pairing.tgz',tarballSha256:sha(bytes),requestSha256:sha(canonicalJson(request)),check:{status:'pass'}};
 fs.writeFileSync(path.join(source,'request.json'),JSON.stringify(request));fs.writeFileSync(path.join(source,'result.json'),JSON.stringify(result));fs.writeFileSync(path.join(source,result.tarball),bytes);
 const selection={fileKey:'ssdGtOxIX7GB7h0ra23aIj',mode:'light' as const,brand:'default'};
 return {root,source,out,selection,request,result,prepare:()=>prepareNativeSession(source,out,selection)};
}
test('prepared CLI pins declared lineage and stamps only opted-in new allocations',async t=>{
 const lineage={systemId:'source',tokenId:'ink',tier:'primitive',source:{file:'tokens.json',path:['ink','$value'],sha256:'a'.repeat(64)}};
 for(const enabled of [false,true]) {
  const f=fixture(t),tokens:any=f.request.tokens;
  tokens.primitives.ink.$extensions={'ds-contracts-lineage':lineage};
  tokens.primitives.unused={$type:'color',$value:'#ffffff',$extensions:{'ds-contracts-lineage':null}};
  const profile={sha256:'b'.repeat(64),conventions:['native-token-lineage']};
  fs.writeFileSync(path.join(f.source,'request.json'),JSON.stringify(f.request));
  fs.writeFileSync(path.join(f.source,'result.json'),JSON.stringify({...f.result,requestSha256:sha(canonicalJson(f.request)),...(enabled?{profile}:{})}));
  const ready=f.prepare(),host=nativeFixtureHost();host.figma.fileKey=f.selection.fileKey;
  const command=ready.jobs.dispatch(ready.id,'token-create'),result=await host.run(command);ready.jobs.accept(ready.id,result);
  assert.equal(ready.jobs.get(ready.id).phase,'tokens-created');
  const variables=host.variables.filter(v=>v.getSharedPluginData('ds_contracts','tokenLineageV1'));
  assert.equal(variables.length,enabled?1:0);
  if(enabled){const v=variables[0];assert.deepEqual(JSON.parse(v.getSharedPluginData('ds_contracts','tokenLineageV1')),{version:1,fileKey:f.selection.fileKey,variableId:v.id,lineage});}
  assert.equal(f.prepare().id,ready.id);
 }
 const f=fixture(t);(f.request.tokens.primitives.ink as any).$extensions={'ds-contracts-lineage':null};
 fs.writeFileSync(path.join(f.source,'request.json'),JSON.stringify(f.request));
 fs.writeFileSync(path.join(f.source,'result.json'),JSON.stringify({...f.result,requestSha256:sha(canonicalJson(f.request)),profile:{sha256:'b'.repeat(64),conventions:['native-token-lineage']}}));
 assert.throws(f.prepare,/token-lineage-invalid/);
 assert.deepEqual(fs.readdirSync(path.join(f.out,'private/source-native-app/operations')),[]);
});
test('prepared CLI session pins exact source bytes and refuses corrupt or unchecked inputs before reservation',t=>{
 const f=fixture(t);
 for(const [field,value,reason] of [['check',{status:'not-checked'},'checked-output-required'],['requestSha256','0'.repeat(64),'request-digest-mismatch'],['tarballSha256','0'.repeat(64),'archive-digest-mismatch'],['tarball','../pairing.tgz','archive-name-invalid'],['rootId','test.other','root-mismatch']] as const) {
  fs.writeFileSync(path.join(f.source,'result.json'),JSON.stringify({...f.result,[field]:value}));
  assert.throws(f.prepare,new RegExp(reason));assert.equal(fs.existsSync(f.out),false);
 }
 fs.writeFileSync(path.join(f.source,'result.json'),JSON.stringify(f.result));
 const first=f.prepare(),second=f.prepare();assert.equal(first.id,second.id);
 for(const name of ['request.json','result.json','pairing.tgz']) {
  const file=path.join(f.source,name),before=fs.readFileSync(file);fs.appendFileSync(file,' ');
  assert.throws(f.prepare,/session-input-changed/);fs.writeFileSync(file,before);
 }
 assert.throws(()=>prepareNativeSession(f.source,f.out,{...f.selection,fileKey:'AnotherFile123'}),/session-selection-changed/);
 assert.throws(()=>prepareNativeSession(f.source,f.out,{...f.selection,brand:'other'}),/session-selection-changed/);
 assert.deepEqual(fs.readdirSync(path.join(f.out,'private/source-native-app/operations')),[first.id]);
});
test('prepared CLI resumes delayed acknowledgements despite retained-source drift and never repeats a delivered write',async t=>{
 const f=fixture(t),run=f.prepare(),connection=run.transport.pair(run.id),secret=connection.split('.')[1];run.transport.start(run.id);
 const delivery=run.transport.claim(run.id,secret,f.selection.fileKey,undefined,undefined,2);assert.equal(delivery.status,'command');
 if(delivery.status!=='command')throw Error('command missing');
 run.transport.begin(run.id,secret,delivery.command.attemptId);
 const host=nativeFixtureHost();host.figma.fileKey=f.selection.fileKey;const result=await host.run(delivery.command);
 const session=JSON.parse(fs.readFileSync(path.join(f.out,'session.json'),'utf8'));
 fs.appendFileSync(path.join(f.out,'private/react-library-artifacts',session.request.artifactId,'input.json'),'\n');
 const reopened=f.prepare();assert.equal(reopened.id,run.id);assert.equal(reopened.transport.pair(run.id),connection);
 fs.rmSync(f.source,{recursive:true});
 assert.equal(prepareNativeSession(undefined,f.out,f.selection).id,run.id,'explicit resume needs no external source directory');
 assert.equal(reopened.jobs.get(run.id).sourceCurrent,false);
 assert.throws(()=>reopened.transport.claim(run.id,secret,f.selection.fileKey,undefined,undefined,2),/input-changed/);
 reopened.transport.acceptDelivery(run.id,secret,result);reopened.transport.acceptDelivery(run.id,secret,result);
 assert.equal(reopened.jobs.get(run.id).phase,'tokens-created');
 const next=reopened.transport.claim(run.id,secret,f.selection.fileKey,undefined,undefined,2);assert.equal(next.status,'command');
 if(next.status==='command')assert.equal(next.command.readOnly,true);
 assert.equal(reopened.transport.claim(run.id,secret,'AnotherFile123',undefined,undefined,2).status,'wrong-file');
 assert.deepEqual(fs.readdirSync(path.join(f.out,'private/source-native-app/operations')),[run.id]);
});
test('prepared CLI rejects missing or unsafe history without creating a replacement',t=>{
 const f=fixture(t),run=f.prepare(),manifest=JSON.parse(fs.readFileSync(path.join(f.out,'session.json'),'utf8'));
 const pointer=path.join(f.out,'private/source-native-app/baselines',preparedLibraryNativeReservation(manifest.request)+'.json');
 const before=fs.readFileSync(pointer);fs.unlinkSync(pointer);assert.throws(f.prepare,/session-journal-mismatch/);fs.writeFileSync(pointer,before);
 const file=path.join(f.source,'request.json'),bytes=fs.readFileSync(file);fs.unlinkSync(file);fs.symlinkSync(path.join(f.source,'result.json'),file);assert.throws(f.prepare,/ELOOP/);fs.unlinkSync(file);fs.writeFileSync(file,bytes);
 fs.unlinkSync(path.join(f.out,'session.json'));assert.throws(f.prepare,/session-unrecognized/);
 assert.deepEqual(fs.readdirSync(path.join(f.out,'private/source-native-app/operations')),[run.id]);
});
test('CLI host serves only its authenticated operation and waits for the companion to observe completion',async t=>{
 const f=fixture(t),run=f.prepare();let connected!:(value:string)=>void;
 t.after(()=>{process.emit('SIGINT');});
 const connection=new Promise<string>(resolve=>{connected=resolve;});
 const log=(line:string)=>{const match=/dscn_[a-f0-9-]+\.[a-f0-9]{64}/.exec(line);if(match)connected(match[0]);};
 let serving=servePreparedNative(run,log,26181);
 const pair=await connection,secret=pair.split('.')[1],base='http://127.0.0.1:26181/api/source-reference/native/';
 const post=async(route:string,payload:unknown,auth=secret)=>fetch(base+route,{method:'POST',headers:{origin:'null',connection:'close','content-type':'application/json',authorization:'Bearer '+auth},body:JSON.stringify(payload)});
 assert.equal((await post('00000000-0000-0000-0000-000000000000/claim',{})).status,404);
 assert.equal((await post(run.id+'/claim',{},'0'.repeat(64))).status,403);
 assert.equal((await (await post(run.id+'/claim',{fileKey:'AnotherFile123',protocol:2})).json()).status,'wrong-file');
 const host=nativeFixtureHost();host.figma.fileKey=f.selection.fileKey;
 Object.getPrototypeOf(host.figma.currentPage).setExplicitVariableModeForCollection=function(c:any,mode:string){this.explicitVariableModes={...this.explicitVariableModes,[c.id]:mode};};
 const blocked=await (await post(run.id+'/claim',{fileKey:f.selection.fileKey,protocol:2})).json();
 assert.throws(()=>run.jobs.retryCreation(run.id),/creation-retry-refused/);
 assert.equal((await post(run.id+'/begin',{attemptId:blocked.command.attemptId})).status,200);
 const loader=host.figma.loadFontAsync;host.figma.loadFontAsync=async()=>{throw Error('missing');};
 assert.equal((await post(run.id+'/result',await host.run(blocked.command))).status,200);
 assert.equal(run.jobs.get(run.id).phase,'creation-refused');assert.equal(host.collections.length,0);
 await assert.rejects(servePreparedNative(run,()=>{},26181,true),/port-unavailable/);
 assert.equal(run.jobs.get(run.id).phase,'creation-refused','occupied port cannot retry');
 assert.equal((await (await post(run.id+'/claim',{fileKey:f.selection.fileKey,protocol:2})).json()).status,'finished');await serving;
 host.figma.loadFontAsync=loader;
 const retryConnected=new Promise<string>(resolve=>{connected=resolve;});serving=servePreparedNative(run,log,26181,true);
 assert.equal(await retryConnected,pair);
 let lastResult;
 for(const phase of ['token-create','token-readback','component-create','component-readback']) {
  let claimed=await (await post(run.id+'/claim',{fileKey:f.selection.fileKey,protocol:2})).json();assert.equal(claimed.status,'command');assert.equal(claimed.command.phase,phase);
  if(phase==='token-readback') {
   const previous=claimed.command.attemptId;claimed=await (await post(run.id+'/claim',{fileKey:f.selection.fileKey,protocol:2,replaceReadbackAttemptId:previous})).json();
   assert.equal(claimed.command.readOnly,true);assert.notEqual(claimed.command.attemptId,previous);
  }
  if(!claimed.command.readOnly)assert.equal((await post(run.id+'/begin',{attemptId:claimed.command.attemptId})).status,200);
  lastResult=await host.run(claimed.command);assert.equal((await post(run.id+'/result',lastResult)).status,200);
 }
 assert.equal(run.jobs.get(run.id).phase,'component-structure-observed');
 assert.equal((await (await post(run.id+'/claim',{fileKey:f.selection.fileKey,protocol:2})).json()).status,'finished');
 assert.deepEqual(await serving,{interrupted:false});
 const resumed=f.prepare();assert.equal(resumed.id,run.id);assert.equal(resumed.jobs.get(run.id).phase,'component-structure-observed');
 const reconnected=new Promise<string>(resolve=>{connected=resolve;});
 const again=servePreparedNative(resumed,line=>{const match=/dscn_[a-f0-9-]+\.[a-f0-9]{64}/.exec(line);if(match)connected(match[0]);},26181);
 assert.equal(await reconnected,pair);assert.equal((await post(run.id+'/result',lastResult)).status,200);
 assert.deepEqual(await (await post(run.id+'/claim',{fileKey:f.selection.fileKey,protocol:2})).json(),{status:'finished',stopPolling:true});await again;
});
test('a recognized preparing stage finishes the same reservation after interrupted setup',t=>{
 const f=fixture(t),run=f.prepare(),file=path.join(f.out,'session.json'),ready=JSON.parse(fs.readFileSync(file,'utf8'));
 fs.writeFileSync(file,JSON.stringify({...ready,id:null,request:null}));
 assert.throws(()=>prepareNativeSession(undefined,f.out,f.selection),/resume-ready-session-required/);
 assert.equal(f.prepare().id,run.id);
 assert.deepEqual(fs.readdirSync(path.join(f.out,'private/source-native-app/operations')),[run.id]);
});
test('prepared command requires explicit selection and rewrites derived reports despite an abandoned temporary file',async t=>{
 const f=fixture(t),args=['--out',f.out,'--file-key',f.selection.fileKey];
 await assert.rejects(preparedNativeCommand([...args,'--prepared',f.source,'--resume']),/requires --prepared/);
 await assert.rejects(preparedNativeCommand([...args,'--resume','--retry-creation']),/requires --resume --write/);
 assert.equal(await preparedNativeCommand([...args,'--prepared',f.source],()=>{}),0);
 fs.writeFileSync(path.join(f.out,'result.json.tmp'),'interrupted derived report');
 assert.equal(await preparedNativeCommand([...args,'--resume'],()=>{}),0);
 assert.equal(JSON.parse(fs.readFileSync(path.join(f.out,'result.json'),'utf8')).operation.phase,'prepared');
});

import {createReactLibraryNativePlanPreparer} from '../../../playground/server/react-library-native.js';
import {nativeProfileFromImport} from '../../../source-reference/prepared-library-native-profile.js';
import {emitNativeTokenContextReadbackScript} from '../../../core/token-set.js';
import {verifyNativeTokenContextReceipt} from '../../../core/native-token-context.js';
import vm from 'node:vm';

test('captured mode labels preserve selected aliases and explicit resolution through the prepared CLI',async t=>{
 for(const name of ['Dark','light / default brand']){
  const f=fixture(t),tokens:any=f.request.tokens,option='native-captured-mode-name';
  const source=(variableId:string)=>({variableId,collectionId:'source-col',modeId:'source-mode',modeName:name,scope:'selected-mode',tier:'unspecified'});
  tokens.primitives.ink.$extensions={'ds-contracts-source':source('ink')};
  tokens.semantic.labelInk={$type:'color',$value:'{ink}',$extensions:{'ds-contracts-source':source('label')}};
  tokens.primitives.unused={$type:'color',$value:'#ffffff',$extensions:{'ds-contracts-source':null}};
  f.request.contracts[0].anatomy.root.parts.label.tokens.color='{labelInk}';
  const child=structuredClone(f.request.contracts[0]);child.id='test.child';child.name='Child';child.anatomy.root.parts.label.tokens.color='{ink}';
  f.request.contracts.push(child);(f.request.contracts[0].anatomy.root.parts as any).child={component:{id:child.id}};
  const write=(profile?:unknown)=>{fs.writeFileSync(path.join(f.source,'request.json'),JSON.stringify(f.request));fs.writeFileSync(path.join(f.source,'result.json'),JSON.stringify({...f.result,requestSha256:sha(canonicalJson(f.request)),...(profile?{profile}:{})}));};
  write();const baseline=f.prepare(),oldPlan=JSON.parse(fs.readFileSync(path.join(f.out,'private/source-native-app/operations',baseline.id,'plan.json'),'utf8')).plan;
  assert.equal(oldPlan.tokenInput.modes[0].nativeModeName,'Selected');
  const profile={sha256:'b'.repeat(64),conventions:[option]};write(profile);
  assert.throws(f.prepare,/session-input-changed/);
  const out=path.join(f.root,'captured-mode'),ready=prepareNativeSession(f.source,out,f.selection);
  const saved=JSON.parse(fs.readFileSync(path.join(out,'session.json'),'utf8'));
  assert.deepEqual(saved.request.nativeProfile,profile);
  const plan=JSON.parse(fs.readFileSync(path.join(out,'private/source-native-app/operations',ready.id,'plan.json'),'utf8')).plan;
  assert.deepEqual(plan.tokenPreparation.variables,oldPlan.tokenPreparation.variables);
  assert.equal(plan.tokenInput.modes[0].tokenTreeRevision,oldPlan.tokenInput.modes[0].tokenTreeRevision);
  assert.deepEqual([plan.tokenInput.modes[0].sourceMode,plan.tokenInput.modes[0].brand,plan.tokenInput.modes[0].nativeModeName],['light','default',name]);
  assert.equal(prepareNativeSession(f.source,out,f.selection).id,ready.id);
  const host=nativeFixtureHost();host.figma.fileKey=f.selection.fileKey;
  Object.getPrototypeOf(host.figma.currentPage).setExplicitVariableModeForCollection=function(c:any,mode:string){this.explicitVariableModes={...this.explicitVariableModes,[c.id]:mode};};
  let identity:any;
  for(const phase of ['token-create','token-readback','component-create','component-readback'] as const){
   const result=await host.run(ready.jobs.dispatch(ready.id,phase));
   if(phase==='token-create')identity=(result.result as any).creationIdentity;
   ready.jobs.accept(ready.id,result);
  }
  assert.equal(ready.jobs.get(ready.id).phase,'component-structure-observed');
  host.collections[0].renameMode(identity.modes[0].modeId,'Wrong');
  const read=JSON.parse(JSON.stringify(await vm.runInNewContext(`(async()=>{${emitNativeTokenContextReadbackScript(plan.tokenInput,identity)}})()`,{figma:host.figma})));
  assert.equal(verifyNativeTokenContextReceipt({input:plan.tokenInput,expectedIdentity:identity,receipt:read.receipt}).status,'refused');
  fs.rmSync(f.source,{recursive:true});assert.equal(prepareNativeSession(undefined,out,f.selection).id,ready.id);
 }
});

test('captured mode selection refuses missing, malformed and conflicting used provenance before reservation',t=>{
 const f=fixture(t),tokens:any=f.request.tokens;
 let index=0;
 const refuses=(pattern:RegExp)=>{const out=path.join(f.root,'refused-'+index++);assert.throws(()=>prepareNativeSession(f.source,out,f.selection),pattern);
  const operations=path.join(out,'private/source-native-app/operations');assert.deepEqual(fs.existsSync(operations)?fs.readdirSync(operations):[],[]);};
 const source={variableId:'ink',collectionId:'source-col',modeId:'mode',modeName:'Dark',scope:'selected-mode',tier:'unspecified'};
 for(const value of [undefined,null,[],{}, {...source,modeName:' '},{...source,scope:'all-modes'}, {...source,modeId:''}]){
  tokens.primitives.ink.$extensions=value===undefined?{}:{'ds-contracts-source':value};
  fs.writeFileSync(path.join(f.source,'request.json'),JSON.stringify(f.request));
  fs.writeFileSync(path.join(f.source,'result.json'),JSON.stringify({...f.result,requestSha256:sha(canonicalJson(f.request)),profile:{sha256:'b'.repeat(64),conventions:['native-captured-mode-name']}}));
  refuses(/prepared-native-captured-mode-(invalid|missing)/);
 }
 for(const change of [{modeName:'Light'},{modeId:'other'},{variableId:'ink',collectionId:'other-col',modeId:'other'}]){
  tokens.primitives.ink.$extensions={'ds-contracts-source':source};
  tokens.semantic.labelInk={$type:'color',$value:'{ink}',$extensions:{'ds-contracts-source':{...source,variableId:'label',...change}}};
  f.request.contracts[0].anatomy.root.parts.label.tokens.color='{labelInk}';
  fs.writeFileSync(path.join(f.source,'request.json'),JSON.stringify(f.request));
  fs.writeFileSync(path.join(f.source,'result.json'),JSON.stringify({...f.result,requestSha256:sha(canonicalJson(f.request)),profile:{sha256:'b'.repeat(64),conventions:['native-captured-mode-name']}}));
  refuses(/prepared-native-captured-mode-conflict/);
 }
});

test('native profile selection is strict, pinned through resume, and isolated in cached plans',t=>{
 const f=fixture(t),option='native-inferred-text-style-as-variables';
 const tokens:any=f.request.tokens;
 tokens.primitives.size={$type:'dimension',$value:'14px'};tokens.primitives.weight={$type:'number',$value:'500'};
 tokens.semantic={font:{control:{size:{sm:{$type:'dimension',$value:'{size}'}},weight:{$type:'number',$value:'{weight}'}}}};
 Object.assign(f.request.contracts[0].anatomy.root.parts.label.tokens,{'font-size':'{font.control.size.sm}','font-weight':'{font.control.weight}'});
 f.result.requestSha256=sha(canonicalJson(f.request));fs.writeFileSync(path.join(f.source,'request.json'),JSON.stringify(f.request));
 const profile={sha256:'a'.repeat(64),conventions:['fixed-stroke-layout-wrapper',option]};
 const write=(value:unknown)=>fs.writeFileSync(path.join(f.source,'result.json'),JSON.stringify({...f.result,profile:value}));
 for(const invalid of [{...profile,sha256:'bad'},{...profile,conventions:[option,option]},{...profile,conventions:['unknown']},{...profile,extra:true}]){
  write(invalid);assert.throws(f.prepare);assert.equal(fs.existsSync(f.out),false);
 }
 write(profile);const ready=f.prepare(),saved=JSON.parse(fs.readFileSync(path.join(f.out,'session.json'),'utf8'));
 assert.deepEqual(saved.request.nativeProfile,{sha256:profile.sha256,conventions:[option]});assert.equal(isPreparedLibraryNativeRequest(saved.request),true);
 const legacy={...saved.request};delete legacy.nativeProfile;
 const digest=sha(JSON.stringify([legacy.kind,legacy.artifactId,legacy.mode,legacy.brand])).slice(0,32);
 assert.equal(preparedLibraryNativeReservation(legacy),`${digest.slice(0,8)}-${digest.slice(8,12)}-${digest.slice(12,16)}-${digest.slice(16,20)}-${digest.slice(20)}`);
 assert.notEqual(preparedLibraryNativeReservation(saved.request),preparedLibraryNativeReservation(legacy));
 write({...profile,sha256:'b'.repeat(64)});assert.throws(f.prepare,/session-input-changed/);write(profile);
 fs.rmSync(f.source,{recursive:true});assert.equal(prepareNativeSession(undefined,f.out,f.selection).id,ready.id);
 const prepare=createReactLibraryNativePlanPreparer(f.out),request={...saved.request,operation:{id:ready.id,fileKey:f.selection.fileKey}},plan=prepare(request);
 assert.deepEqual(plan.plan.nativeProfile,saved.request.nativeProfile);assert.deepEqual(prepare(request),plan);
 const plain={...request};delete plain.nativeProfile;assert.throws(()=>prepare(plain),/TEXT_OWNERSHIP_UNQUALIFIED/);assert.deepEqual(prepare(request),plan);
 for(const nativeProfile of [null,{}, {...saved.request.nativeProfile,extra:true},{...saved.request.nativeProfile,conventions:[option,option]}])
  assert.equal(isPreparedLibraryNativeRequest({...saved.request,nativeProfile}),false);
});
test('a profile with only import conventions leaves native selection and reservations unchanged',t=>{
 const f=fixture(t),profile={sha256:'c'.repeat(64),conventions:['fixed-stroke-layout-wrapper']};
 assert.equal(nativeProfileFromImport(profile),undefined);assert.equal(nativeProfileFromImport(undefined),undefined);
 fs.writeFileSync(path.join(f.source,'result.json'),JSON.stringify({...f.result,profile}));
 f.prepare();const saved=JSON.parse(fs.readFileSync(path.join(f.out,'session.json'),'utf8'));
 assert.equal('nativeProfile' in saved.request,false);
 const legacy=fixture(t);legacy.prepare();const prior=JSON.parse(fs.readFileSync(path.join(legacy.out,'session.json'),'utf8'));
 assert.deepEqual(saved.request,prior.request);assert.equal(preparedLibraryNativeReservation(saved.request),preparedLibraryNativeReservation(prior.request));
});

test('native behavior selection is canonical and retained with its prepared session',t=>{
 const f=fixture(t),behavior='native-checkable-behavior',text='native-inferred-text-style-as-variables',c:any=f.request.contracts[0];
 c.semantics={element:'label'};c.props=[{name:'value',type:{enum:['off','on']},default:'off',bindings:{code:{prop:'value'},figma:{kind:'VARIANT',property:'Value',values:{off:'Off',on:'On'}}}}];
 c.events=[{name:'toggle',trigger:'input',toggles:{prop:'value',between:['off','on'],aria:'checked'},bindings:{code:{prop:'onToggle'}}}];c.anatomy.root.parts.input={element:'input',attrs:{type:'checkbox'}};
 const profile={sha256:'a'.repeat(64),conventions:[behavior,'fixed-stroke-layout-wrapper',text]},selected={sha256:profile.sha256,conventions:[text,behavior]};
 assert.deepEqual(nativeProfileFromImport(profile),selected);assert.deepEqual(nativeProfileFromImport({...profile,conventions:[behavior]}),{sha256:profile.sha256,conventions:[behavior]});
 fs.writeFileSync(path.join(f.source,'request.json'),JSON.stringify(f.request));fs.writeFileSync(path.join(f.source,'result.json'),JSON.stringify({...f.result,requestSha256:sha(canonicalJson(f.request)),profile}));
 const ready=f.prepare(),saved=JSON.parse(fs.readFileSync(path.join(f.out,'session.json'),'utf8'));assert.deepEqual(saved.request.nativeProfile,selected);
 const prepare=createReactLibraryNativePlanPreparer(f.out),request={...saved.request,operation:{id:ready.id,fileKey:f.selection.fileKey}},plan=prepare(request);
 assert.deepEqual((plan.plan.component.semantics as any).checkable.props,c.props);assert.deepEqual(prepare(request),plan);
 const disabled=prepare({...request,nativeProfile:{...selected,conventions:[text]}});assert.equal((disabled.plan.component.semantics as any).checkable,undefined);assert.notEqual(disabled.revision,plan.revision);assert.deepEqual(prepare(request),plan);
 for(const conventions of [[],[behavior,text],[behavior,behavior],['unknown']])assert.equal(isPreparedLibraryNativeRequest({...saved.request,nativeProfile:{...selected,conventions}}),false);
 const plain={...saved.request,nativeProfile:{...selected,conventions:[text]}};assert.notEqual(preparedLibraryNativeReservation(plain),preparedLibraryNativeReservation(saved.request));
 fs.rmSync(f.source,{recursive:true});assert.equal(prepareNativeSession(undefined,f.out,f.selection).id,ready.id);
});

test('prepared import target authenticates the journal, ignores derived reports and refuses pending work',async t=>{
 const f=fixture(t),run=f.prepare(),host=nativeFixtureHost();host.figma.fileKey=f.selection.fileKey;
 Object.getPrototypeOf(host.figma.currentPage).setExplicitVariableModeForCollection=function(c:any,mode:string){this.explicitVariableModes={...this.explicitVariableModes,[c.id]:mode};};
 assert.throws(()=>run.jobs.preparedLibraryTarget(run.id),/observed-target-required/);
 let target;
 for(const phase of ['token-create','token-readback','component-create','component-readback'] as const){
  const response=await host.run(run.jobs.dispatch(run.id,phase));
  if(phase==='component-create')target=(response.result as any).target.id;
  run.jobs.accept(run.id,response);
 }
 fs.writeFileSync(path.join(f.out,'result.json'),JSON.stringify({operation:{id:'wrong',phase:'prepared'}}));
 const first=run.jobs.preparedLibraryTarget(run.id);assert.equal(first.nodeId,target);assert.equal(first.fileKey,f.selection.fileKey);
 assert.deepEqual(f.prepare().jobs.preparedLibraryTarget(run.id),first);
 const {bindSessionImport}=await import('../src/commands/figma-session-import.js');
 const {profileConventions}=await import('../../../scripts/figma-to-react-lib.js');
 const variants=[{nodeId:'1:3',name:'Default'}],dump={_provenance:{fileKey:first.fileKey,closure:{rule:'follow-instances',cap:64,
  requested:[{nodeId:first.nodeId,name:'Control',type:first.type}],pulled:[],unresolved:[],cycles:[]}},Control:{nodeId:first.nodeId,setName:'Control',type:first.type,variants}};
 const write=(name:string,value:unknown)=>{const file=path.join(f.root,name);fs.writeFileSync(file,JSON.stringify(value));return file;};
 const args={dump:write('dump.json',dump),capture:write('capture.json',{fileKey:first.fileKey,nodeId:first.nodeId,variants}),profile:write('profile.json',{conventions:[]}),out:path.join(f.root,'bound')};
 await assert.rejects(bindSessionImport({...args,capturedCallerInputs:true},f.out),/caller-inputs-require-original-source/);
 await assert.rejects(bindSessionImport(args,f.out,async(file,bytes)=>{
  const result=await profileConventions(file,bytes);run.jobs.dispatch(run.id,'component-readback');return result;
 }),/observed-target-required/);
 assert.equal(fs.existsSync(args.out),false);
});
