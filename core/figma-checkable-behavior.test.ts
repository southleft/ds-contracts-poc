import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {createFigmaEngine} from './emit-figma-script.js';
import {proposeFromDump,proposeBatchFromDump,settleInteractiveContent} from './propose-figma.js';
import {ContractSchema} from '../scripts/contract-schema.js';
import {createFigmaMock} from '../scripts/plugin-engine-mock-figma.mjs';
import {tokenCorpusFromJson} from './token-corpus.js';
import {chromium} from 'playwright-core';
import {emitReact} from './emit-react.js';
import {emitReactInline} from './emit-react-inline.js';
import {mountGenerated,generatedTypeErrors} from './react-test-runtime.js';
import {checkableStamp,restoreCheckableStamp} from './figma-checkable-behavior.js';
const tokens={primitives:{},semantic:{},light:{},dark:{},brands:{default:{}}};
const engine=createFigmaEngine({tokens,icons:new Map(),conventions:new Set(['native-checkable-behavior'])});
function fixture(mapped=false,type='checkbox') {
 return ContractSchema.parse({id:'probe.choice',name:'Choice',version:'1.0.0',status:'draft',description:'Retained native behavior.',semantics:{element:'label'},props:[
  {name:'state',type:{enum:['off','on','mixed']},default:'mixed',bindings:{code:{prop:'value',...(mapped?{values:{off:false,on:true,mixed:null},initial:{prop:'defaultValue',default:'mixed'}}:{})},figma:{kind:'VARIANT',property:'Choice',values:{off:'No',on:'Yes',mixed:'Partial'}}}},
  {name:'size',type:{enum:['s','l']},default:'l',bindings:{code:{prop:'size'},figma:{kind:'VARIANT',property:'Size',values:{s:'Small',l:'Large'}}}},
  {name:'caption',type:'text',required:true,default:'Choose',bindings:{code:{prop:'label'},figma:{kind:'TEXT',property:'Caption'}}},
 ],states:[],anatomy:{root:{parts:{box:{parts:{control:{element:'input',attrs:{type}},caption:{element:'span',content:{prop:'label'}}}}}}},
 events:[{name:'change',trigger:'control',toggles:{prop:'state',between:['off','on'],aria:'checked'},bindings:{code:{prop:'onChange',...(mapped?{argument:'next-value'}:{})}}}],bindings:{code:{anchors:{importPath:'./Choice',export:'Choice'}},figma:{anchors:{fileKey:null,componentSetKey:null}}}});
}
function switchFixture(mapped=false) {
 const c=fixture(mapped),p=c.props[0];
 p.type={enum:['off','on']};p.default='off';delete p.bindings.figma.values!.mixed;
 if(mapped){delete p.bindings.code.values!.mixed;p.bindings.code.initial!.default='off';}
 c.anatomy.root.parts!.box.parts!.control.attrs!.role='switch';
 return c;
}
async function native(c=fixture()) {
 const {figma,root}=createFigmaMock(),context=vm.createContext({figma,console:{log(){},warn(){},error(){}}});
 const run=(s:string)=>vm.runInContext(`(async()=>{${s}\n})()`,context,{timeout:20000});
 const script=(c:any)=>engine.buildComponentScript(c,new Map([[c.id,c]]));await run(script(c));
 const node=root.findOne((n:any)=>n.type==='COMPONENT_SET'&&n.getSharedPluginData('ds_contracts','contractId')===c.id);
 assert(node);
 const dump=async()=>JSON.parse(JSON.stringify((await run(fs.readFileSync('extract/figma/dump.plugin.js','utf8').replace(/^const TARGET_SETS = \[[^\n]*\];$/m,`const TARGET_SETS = ${JSON.stringify([node.name])};`)))[node.name]));
 return {run,node,script,dump};
}
const propose=(set:any)=>ContractSchema.parse(proposeFromDump(set,{corpus:tokenCorpusFromJson({...tokens,brandDefault:{}}),contractIdByName:new Map(),fileKey:null,projectionMode:'exact',mintUnbound:false,conventions:['native-checkable-behavior']}).contract);
test('checkable metadata requires an explicit profile and cannot fall through to another batch component',async()=>{
 const c=fixture(),set=await(await native(c)).dump(),before=JSON.stringify(set);
 const plain=createFigmaEngine({tokens,icons:new Map()}).compileComponentData(c,new Map([[c.id,c]]));
 assert.equal((plain.semantics as any)?.checkable,undefined);
 const child={setName:'Passive',type:'COMPONENT',variants:[{name:'Passive',type:'COMPONENT',fixedSize:{width:8,height:8}}]};
 const batch=(parent:any,enabled=true)=>proposeBatchFromDump({[parent.setName]:parent,Passive:child},{corpus:tokenCorpusFromJson({...tokens,brandDefault:{}}),contractIdByName:new Map(),projectionMode:'exact',mintUnbound:true,conventions:enabled?['native-checkable-behavior']:[]});
 const good=batch(set);assert.equal(good.proposals.length,2);assert.equal(good.skipped.length,0);
 assert.throws(()=>batch(set,false),/FIGMA_CHECKABLE_METADATA_INVALID:profile convention required/);
 for(const mutate of [(s:any)=>s.semantics.checkable=null,(s:any)=>s.propertyDefinitions.Choice.variantOptions.pop(),(s:any)=>s.semantics.checkable.events[0].trigger='wrong']){
  const bad=structuredClone(set);mutate(bad);assert.throws(()=>batch(bad),/FIGMA_CHECKABLE_METADATA_INVALID:/);
 }
 for(const field of ['selectionApi','rootSlot','drawnVariants','statePreviewAxis','templateVariableGraph']){const bad=structuredClone(set);bad[field]={bad:true};assert.throws(()=>batch(bad),/FIGMA_CHECKABLE_METADATA_INVALID:/);}
 for(const mutate of [(p:any)=>p[1]=structuredClone(p[2]),(p:any)=>p[2].name=p[0].name,(p:any)=>p[2].bindings.figma.property='Size',...['value','onChange','handleChange','valueUncontrolled'].map(alias=>(p:any)=>p[2].bindings.code.prop=alias)]){
  const bad=structuredClone(set);mutate(bad.semantics.checkable.props);assert.throws(()=>batch(bad),/FIGMA_CHECKABLE_METADATA_INVALID:/);
 }
 assert.equal(JSON.stringify(set),before);assert.deepEqual(batch(set),good);
 const ordinary=structuredClone(set);delete ordinary.semantics;ordinary.variants=[];
 assert.deepEqual(batch(ordinary,false).proposals.map((p:any)=>p.setName),['Passive']);
});
test('native checkables retain enum aliases, text requirements, callbacks, mapped null and initial values',async()=>{
 for(const mapped of [false,true])for(const type of ['checkbox']){
  const c=fixture(mapped,type),live=await native(c),set=await live.dump(),back=propose(set);
  assert.deepEqual(back.props,c.props);assert.deepEqual(back.events,c.events);assert.deepEqual(back.semantics,c.semantics);
  assert.deepEqual(back.anatomy.root.parts!.box.parts!.control,{element:'input',attrs:{type}});
  const again=propose(await(await native(back)).dump());assert.deepEqual(again.props,c.props);assert.deepEqual(again.events,c.events);
 }
 const base=fixture(),c=structuredClone(base);c.events=[];delete c.anatomy.root.parts!.box.parts!.control;
 const text=base.props.at(-1)!;base.props.push({...structuredClone(text),name:'second',bindings:{figma:{kind:'TEXT',property:'Second'},code:{prop:'label'}}});
 text.bindings.code.prop='second';c.props.push({...structuredClone(base.props.at(-1)!),bindings:{figma:{kind:'TEXT',property:'Second'},code:{prop:'second'}}});
 c.anatomy.root.parts!.box.parts!.second={element:'span',content:{prop:'second'}};
 restoreCheckableStamp(c,{stamp:{version:1,path:['root','box','control'],type:'checkbox',props:base.props,events:base.events!},axes:[]});
 assert.equal(c.anatomy.root.parts!.box.parts!.caption.content!.prop,'second');assert.equal(c.anatomy.root.parts!.box.parts!.second.content!.prop,'label');
});
test('damaged native declarations, state domains and visible hosts refuse',async()=>{
 const set=await(await native()).dump();
 for(const change of [
  (s:any)=>{s.semantics.checkable=null;},(s:any)=>{s.semantics.checkable.version=2;},
  (s:any)=>{s.semantics.checkable.type='radio';},
  (s:any)=>{s.semantics.checkable.path=['root','missing','control'];},
  (s:any)=>{s.semantics.checkable.events[0].trigger='wrong';},
  (s:any)=>{s.semantics.checkable.props[0].default='off';},
  (s:any)=>{s.propertyDefinitions.Size.variantOptions.pop();},
  (s:any)=>{s.propNames.Size='other';},
  (s:any)=>{s.semantics.checkable.props[2].default='Different';},
  (s:any)=>{s.variants[0].children[0].children.push({name:'control',type:'FRAME'});},
 ]){const bad=structuredClone(set);change(bad);assert.throws(()=>propose(bad),/FIGMA_(CHECKABLE|CODE_VALUES)/);}
 assert.equal(checkableStamp(fixture(false,'radio')),undefined);
 const child={...fixture(),id:'probe.child',semantics:{element:'button'},events:[],anatomy:{root:{}}};
 for(const part of [{element:'button'},{attrs:{tabIndex:'0'}},{attrs:{contentEditable:'true'}},{component:{id:child.id}}]){
  const c=fixture();c.anatomy.root.parts!.other=part as any;assert.throws(()=>checkableStamp(c,new Map([[child.id,child]])),/competing interactive content/);
 }
});
test('native switch role survives both legs and rejects malformed or three-state roles',async()=>{
 const c=switchFixture(),live=await native(c),set=await live.dump(),back=propose(set);
 assert.deepEqual(back.anatomy.root.parts!.box.parts!.control.attrs,{type:'checkbox',role:'switch'});
 assert.deepEqual(propose(await(await native(back)).dump()).events,c.events);
 for(const role of [null,'checkbox','button',false]){const bad=structuredClone(set);bad.semantics.checkable.role=role;assert.throws(()=>propose(bad),/unsupported envelope/);}
 const mixed=fixture();mixed.anatomy.root.parts!.box.parts!.control.attrs!.role='switch';assert.throws(()=>checkableStamp(mixed),/switch requires two states/);
 const retired=structuredClone(c);delete retired.anatomy.root.parts!.box.parts!.control.attrs!.role;
 await assert.rejects(()=>live.run(live.script(retired)),/FIGMA_CHECKABLE_RETIREMENT_REFUSED/);
 assert.deepEqual(await live.dump(),set);
});
test('native updates cannot silently remove or reinterpret retained behavior',async()=>{
 const c=fixture(),live=await native(c),baseline=await live.dump();
 for(const change of [(c:any)=>{c.events=[];},(c:any)=>{c.events[0].bindings.code.prop='onOther';},(c:any)=>{c.props[2].required=false;}]){
  const next=structuredClone(c);change(next);await assert.rejects(async()=>live.run(live.script(next)),new RegExp(next.events?.length?'FIGMA_CHECKABLE_RETIREMENT_REFUSED':'FIGMA_CHECKABLE_METADATA_INVALID'));assert.deepEqual(await live.dump(),baseline);
 }
});

test('retention refuses conflicting root ownership and missing dependency closure',()=>{
 for(const change of [(c:any)=>c.anatomy.root.parts.box.parts.control.attrs.disabled='true',(c:any)=>c.events.push({...c.events[0],name:'second'}),(c:any)=>c.anatomy.root.parts.box.optional=true]){
  const c=fixture();change(c);assert.throws(()=>engine.compileComponentData(c,new Map([[c.id,c]])),/FIGMA_CHECKABLE_METADATA_INVALID:/);
 }
 for(const patch of [{element:'button'},{component:{id:'missing'}},{slot:{name:'content'}},{repeat:{items:'rows'}}]){
  const c=fixture();Object.assign(c.anatomy.root,patch);assert.throws(()=>checkableStamp(c),/unsupported root ownership/);
 }
 const multi=fixture();multi.anatomy.other={element:'button'};assert.throws(()=>checkableStamp(multi),/unsupported root ownership/);
 const c=fixture();c.anatomy.root.parts!.extra={component:{id:'missing'}};
 assert.throws(()=>checkableStamp(c),/DEPENDENCY_UNRESOLVED:missing/);
 c.anatomy.root.parts!.extra={component:{id:'wrapper'}};
 const wrapper={id:'wrapper',semantics:{element:'span'},anatomy:{root:{component:{id:'missing'}}}};
 assert.throws(()=>checkableStamp(c,new Map([['wrapper',wrapper]])),/DEPENDENCY_UNRESOLVED:missing/);
});

test('batch validation refuses direct and transitive provisional children of restored checkables',async()=>{
 const set=await(await native()).dump();
 const c:any=proposeFromDump(set,{corpus:tokenCorpusFromJson({...tokens,brandDefault:{}}),contractIdByName:new Map(),fileKey:null,projectionMode:'exact',mintUnbound:false,conventions:['native-checkable-behavior']}).contract;
 const child={id:'child',semantics:{element:'span'},anatomy:{root:{}}},wrapper={id:'wrapper',semantics:{element:'span'},anatomy:{root:{component:{id:'child'}}}};
 const map=new Map([['child',child],['wrapper',wrapper]]);
 for(const id of ['child','wrapper']){
  c.anatomy.root.parts.extra={component:{id}};
  assert.doesNotThrow(()=>settleInteractiveContent([{setName:set.setName,contract:c,notes:[]}],map));
  const before=structuredClone(c);
  assert.throws(()=>settleInteractiveContent([{setName:set.setName,contract:c,notes:[],childStubs:[child]}],map),/DEPENDENCY_UNRESOLVED:child/);
  assert.deepEqual(c,before);
  assert.throws(()=>settleInteractiveContent([{setName:set.setName,contract:c,notes:[]}],new Map([['wrapper',wrapper]])),/DEPENDENCY_UNRESOLVED:child/);
  assert.doesNotThrow(()=>settleInteractiveContent([{setName:set.setName,contract:structuredClone(c),notes:[],childStubs:[child]}],map));
 }
});

test('reimported declarations drive both React emitters with unchanged native behavior',async t=>{
 const browser=await chromium.launch();t.after(()=>browser.close());
 for(const mapped of [false,true])for(const inline of [false,true])for(const role of [undefined,'switch']){
  const c=propose(await(await native(role?switchFixture(mapped):fixture(mapped))).dump()),ctx={contracts:new Map([[c.id,c]]),icons:new Map<string,string>()};
  const out=inline?{...emitReactInline(c,{...ctx,tokens}),css:''}:emitReact(c,{...ctx,tokens:new Set<string>()});
  assert.deepEqual(generatedTypeErrors(c.name,out.tsx),[]);
  const page=await browser.newPage();page.setDefaultTimeout(3000);await mountGenerated(page,c.name,out.tsx,out.css);
  const on=mapped?true:'on',off=mapped?false:'off',mixed=role?off:mapped?null:'mixed';
  const state=()=>page.locator('input').evaluate((n:HTMLInputElement)=>({checked:n.checked,mixed:n.indeterminate}));
  await page.evaluate(`window.calls=[];window.renderSubject({value:${JSON.stringify(mixed)},label:'Choose',onChange:(...args)=>window.calls.push(args)});`);
  assert.equal(await page.locator('input').getAttribute('role'),role??null);
  for(const action of ['click','Space','click']){if(action==='click')await page.locator('label').click();else await page.locator('input').press(action);assert.deepEqual(await state(),{checked:false,mixed:!role});}
  assert.deepEqual(await page.evaluate('window.calls'),mapped?[[on],[on],[on]]:[[],[],[]]);
  await page.evaluate(`window.calls=[];const update=value=>window.renderSubject({value,label:'Choose',onChange:(...args)=>{window.calls.push(args);update(${mapped?'args[0]':`value===${JSON.stringify(on)}?${JSON.stringify(off)}:${JSON.stringify(on)}`});}});update(${JSON.stringify(mixed)});`);
  await page.locator('label').click();assert.deepEqual(await state(),{checked:true,mixed:false});await page.locator('input').press('Space');assert.deepEqual(await state(),{checked:false,mixed:false});
  await page.evaluate(`window.renderSubject({key:'uncontrolled',label:'Choose',${mapped?`defaultValue:${JSON.stringify(mixed)},`:''}});`);assert.deepEqual(await state(),{checked:false,mixed:!role});
  await page.locator('label').click();assert.deepEqual(await state(),{checked:true,mixed:false});await page.locator('input').press('Space');assert.deepEqual(await state(),{checked:false,mixed:false});await page.close();
 }
});

test('parent-first retained checkable keeps a present passive dependency',async()=>{
 const base={version:'1.0.0',status:'draft',description:'Dependency order fixture',states:[],bindings:{code:{anchors:{importPath:'./Example',export:'Example'}},figma:{anchors:{fileKey:null,componentSetKey:null}}}};
 const child=ContractSchema.parse({...base,id:'probe.passive',name:'PassiveDependency',props:[],semantics:{element:'span'},anatomy:{root:{parts:{mark:{text:'Passive'}}}}});
 const parent=ContractSchema.parse({...base,id:'probe.parent',name:'ChoiceDependencies',semantics:{element:'label'},props:[{name:'state',type:{enum:['off','on']},default:'off',bindings:{code:{prop:'state'},figma:{kind:'VARIANT',property:'State',values:{off:'Off',on:'On'}}}}],events:[{name:'change',trigger:'input',toggles:{prop:'state',between:['off','on'],aria:'checked'},bindings:{code:{prop:'onChange'}}}],anatomy:{root:{parts:{input:{element:'input',attrs:{type:'checkbox'}},label:{text:'Choose'},dependency:{component:{id:child.id}}}}}});
 const tokens={primitives:{},semantic:{},light:{},dark:{},brands:{default:{}}},engine=createFigmaEngine({tokens,icons:new Map(),conventions:new Set(['native-checkable-behavior'])}),map=new Map([[parent.id,parent],[child.id,child]]);
 const {figma,root}=createFigmaMock(),context=vm.createContext({figma,console:{log(){},warn(){},error(){}}}),run=(s:string)=>vm.runInContext(`(async()=>{${s}\n})()`,context,{timeout:20000});
 await run(engine.buildComponentScript(child,map));await run(engine.buildComponentScript(parent,map));
 const nodes=[parent,child].map(c=>{const n=root.findOne((n:any)=>n.getSharedPluginData?.('ds_contracts','contractId')===c.id&&['COMPONENT_SET','COMPONENT'].includes(n.type));assert(n);return n;});
 const capture=fs.readFileSync('extract/figma/dump.plugin.js','utf8').replace(/^const TARGET_SETS = \[[^\n]*\];$/m,`const TARGET_SETS = ${JSON.stringify(nodes.map(n=>n.name))};`);
 const dump=JSON.parse(JSON.stringify(await run(capture)));
 const ordered=Object.fromEntries([nodes[0].name,nodes[1].name].map(name=>[name,dump[name]]));
 const options={corpus:tokenCorpusFromJson({...tokens,brandDefault:{}}),contractIdByName:new Map([[parent.name,parent.id],[child.name,child.id]]),projectionMode:'exact' as const,mintUnbound:true,conventions:['native-checkable-behavior']};
 assert.throws(()=>proposeFromDump(ordered[nodes[0].name],options),/DEPENDENCY_UNRESOLVED/);
 assert.doesNotThrow(()=>proposeFromDump(ordered[nodes[0].name],{...options,contractsById:new Map([[child.id,child]])}));
 options.contractIdByName.clear();
 const result=proposeBatchFromDump(ordered,options);assert.deepEqual(result.proposals.map(p=>p.setName),nodes.map(n=>n.name));assert.equal(result.skipped.length,0);
 assert.deepEqual((result.proposals[0].contract as any).anatomy.root.parts.dependency.component,{id:child.id});assert.equal(result.proposals[0].childStubs?.length??0,0);
 const reversed=proposeBatchFromDump(Object.fromEntries(Object.entries(ordered).reverse()),options);
 assert.deepEqual(reversed.proposals.map(p=>p.setName),nodes.map(n=>n.name).reverse());const contracts=(batch:any)=>batch.proposals.map((p:any)=>p.contract).sort((a:any,b:any)=>a.id.localeCompare(b.id));
 assert.deepEqual(contracts(result),contracts(reversed));
 const missing={...ordered};delete missing[nodes[1].name];assert.throws(()=>proposeBatchFromDump(missing,options),/DEPENDENCY_UNRESOLVED/);
 const malformed=structuredClone(ordered);malformed[nodes[1].name].variants=[];assert.throws(()=>proposeBatchFromDump(malformed,options),/DEPENDENCY_UNRESOLVED/);
 const interactive=structuredClone(ordered);interactive[nodes[1].name].semantics={element:'button'};assert.throws(()=>proposeBatchFromDump(interactive,options),/competing interactive content/);
});
