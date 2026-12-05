import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {emitSystem} from '../src/roundtrip/figma.mjs';
import {seal} from '../src/roundtrip/model.mjs';
import {inspectProfile} from '../src/roundtrip/profile.mjs';
import {authoredFixture} from './roundtrip-fixture.mjs';
import {createFigmaMock} from '../../../scripts/plugin-engine-mock-figma.mjs';

for(const standalone of [false,true])test('fixed references preserve ownership and refuse drift; standalone child='+standalone, async t => {
  const f=authoredFixture(t); delete f.P.component.behaviorContract;
  if(standalone){f.P.appearance.axes=[];f.P.appearance.variants=[{key:'default',axes:{},props:{label:'Caption'}}];}
  const child=inspectProfile(f.P,f.dir);child.components[child.root].appearance=f.P.appearance;delete f.P.appearance.parts.box;child.system.tokens=f.B.system.tokens;f.P.appearance.parts.root.styles.fill={base:{value:'#123456',token:'component'}};seal(child);
  const {figma,root,collections}=createFigmaMock({fileKey:'fixture',consumerVariableModes:true});figma.currentPage.loadAsync=async()=>{};
  const collectionCreate=figma.variables.createVariableCollection,variableCreate=figma.variables.createVariable;
  figma.variables.createVariableCollection=name=>{const c=collectionCreate(name);c.defaultModeId=c.modes[0].modeId;c.variableIds=[];c.remove=()=>collections.splice(collections.indexOf(c),1);return c;};
  figma.variables.createVariable=(name,c,type)=>{const v=variableCreate(name,c,type);c.variableIds.push(v.id);return v;};
  figma.listAvailableFontsAsync=async()=>[{fontName:{family:'Inter',style:'Regular'}}];
  const context=vm.createContext({figma}),run=code=>vm.runInContext('(async()=>{'+code+'})()',context);
  const target={fileKey:'fixture',page:'Page 1',prefix:'Child',x:0,y:0},native=(await run(emitSystem(child,target))).snapshot;
  const original=JSON.stringify(await run(emitSystem(child,{...target,action:'read'}))),selected=native.variants[0],main=root.findOne(n=>n.id===selected.id);
  // Live instances inherit root plugin data and expose variantProperties; this older mock only models sublayer inheritance.
  const nativeCreate=main.createInstance;main.createInstance=function(){const n=nativeCreate.call(this);n._shared=new Map(this._shared);const a=[this,...this.findAll()],b=[n,...n.findAll()];for(let i=0;i<a.length;i++){b[i].strokesIncludedInLayout=a[i].strokesIncludedInLayout;b[i].layoutSizingHorizontal=a[i].layoutSizingHorizontal;b[i].layoutSizingVertical=a[i].layoutSizingVertical;}Object.defineProperty(n,'variantProperties',{get:()=>this.variantProperties});return n;};
  const parent=structuredClone(child),contract=parent.components[child.root];delete parent.components[child.root];parent.root='parent';parent.components.parent=contract;contract.id='parent';contract.name='Parent';
  contract.appearance.axes=[];contract.appearance.props=[];contract.appearance.variants=[{key:'default',axes:{}}];
  const part=structuredClone(contract.appearance.parts.root);contract.appearance.parts={root:part,first:{...structuredClone(part),parent:'root',order:0},second:{...structuredClone(part),parent:'root',order:1}};
  for(const id of ['first','second'])for(const cell of Object.values(contract.appearance.parts[id].styles))delete cell.base.token;
  contract.requires=[{id:child.root,revision:child.components[child.root].revision}];seal(parent);
  const binding={member:child.root,mainId:main.id,setId:native.parent.id,key:selected.key,inputs:standalone?{label:'Caption'}:{checkedState:'off',label:'Caption'}};
  parent.references={parent:'parent',bindings:{first:binding,second:binding}};
  let checks=0;const referenceEpoch={resolution:parent.references,nativeChildren:{[child.root]:{bundle:child,profile:{figma:target},native}},verify(){checks++;}};
  const options={...target,prefix:'Parent',x:200,referenceEpoch};
  assert.throws(()=>emitSystem(parent,target),/epoch-required/);
  for(const key of ['__proto__','constructor','prototype']){const bad=structuredClone(parent);Object.defineProperty(bad.components.parent.appearance.parts,key,{value:part,enumerable:true});assert.throws(()=>emitSystem(bad,options),/native-key-not-supported/);}
  const program=emitSystem(parent,options);assert.equal(program,emitSystem(parent,options));
  const result=await run(program),set=root.findOne(n=>n.id===result.snapshot.parent.id),instances=set.findAll(n=>n.type==='INSTANCE');
  assert.equal(instances.length,2);assert(instances.every(n=>n._mainComponent.id===main.id));
  assert.equal(result.snapshot.references.default.first.main,result.snapshot.references.default.second.main);
  assert.equal((await run(program)).status,'unchanged');assert.equal(JSON.stringify(await run(emitSystem(child,{...target,action:'read'}))),original);
  const read=()=>run(emitSystem(parent,{...options,action:'read'}));
  const first=instances[0],width=first.width;Object.defineProperty(first,'width',{configurable:true,get:()=>width+1});await assert.rejects(read(),/subtree-changed/);delete first.width;
  const paint=first.fills;first.fills=[{type:'SOLID',color:{r:1,g:0,b:0}}];await assert.rejects(read(),/subtree-changed|resolved-mode/);first.fills=paint;
  const selectedMain=first._mainComponent;first._mainComponent=set;await assert.rejects(read(),/main-changed/);first._mainComponent=selectedMain;
  const caption=first.findOne(n=>n.type==='TEXT'),text=caption.characters;caption.characters='Override';await assert.rejects(read(),/props-changed|subtree-changed/);caption.characters=text;
  const collection=Object.values(native.tokens)[0];
  assert(collection);{main.explicitVariableModes[collection.collection]=collection.mode;await assert.rejects(read(),/explicit-mode/);delete main.explicitVariableModes[collection.collection];}
  for(const node of [main,first])for(const [field,bad] of [['blendMode','MULTIPLY'],['isMask',true],['cornerSmoothing',1]]){const saved=node[field];node[field]=bad;await assert.rejects(read(),/unsupported-compositing/);node[field]=saved;}
  const captionPart=caption.getSharedPluginData('ds_contracts_roundtrip_v1','part');caption.setSharedPluginData('ds_contracts_roundtrip_v1','part','extra');await assert.rejects(read(),/ordered-subtree-changed/);caption.setSharedPluginData('ds_contracts_roundtrip_v1','part',captionPart);
  const childSet=root.findOne(n=>n.id===native.parent.id),extra=childSet.addComponentProperty('Unexpected','TEXT','extra');await assert.rejects(run(emitSystem(parent,{...options,prefix:'Changed child'})),/child-properties-changed/);assert(!figma.currentPage.children.some(n=>n.name==='Changed child'));childSet.deleteComponentProperty(extra);
  set.appendChild(first);await assert.rejects(read(),/ordered-subtree-changed/);set.insertChild(0,first);
  await read();assert(checks>0);
  await assert.rejects(run(emitSystem(parent,{...options,action:'patch',expected:result.snapshot})),/update-not-supported/);
  const baseline=JSON.stringify(await run(emitSystem(child,{...target,action:'read'})));
  const create=main.createInstance;main.createInstance=()=>{throw Error('injected instance failure');};
  await assert.rejects(run(emitSystem(parent,{...options,prefix:'Failed parent'})),/injected instance failure/);main.createInstance=create;
  assert(!figma.currentPage.children.some(n=>n.name==='Failed parent'));
  assert.equal(JSON.stringify(await run(emitSystem(child,{...target,action:'read'}))),baseline);
  assert.equal((await run(emitSystem(parent,{...options,prefix:'Failed parent'}))).status,'created');
});
