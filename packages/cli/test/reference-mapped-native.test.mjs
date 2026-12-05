import {verifyNativeReferences} from '../src/roundtrip/reference-capture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {emitSystem} from '../src/roundtrip/figma.mjs';
import {seal} from '../src/roundtrip/model.mjs';
import {inspectProfile} from '../src/roundtrip/profile.mjs';
import {authoredFixture} from './roundtrip-fixture.mjs';
import {createFigmaMock} from '../../../scripts/plugin-engine-mock-figma.mjs';

test('emitted mapped literal text runs the serialized guard and refuses a changed value',async t=>{
  const standalone=false;
  const f=authoredFixture(t); delete f.P.component.behaviorContract;
  if(standalone){f.P.appearance.axes=[];f.P.appearance.variants=[{key:'default',axes:{},props:{label:'Caption'}}];}
  f.P.appearance.parts.caption.textNode=true;f.P.appearance.parts.caption.styles['width-sizing']={base:{value:'hug'}};f.P.appearance.parts.caption.styles['height-sizing']={base:{value:'hug'}};f.P.appearance.parts.root.styles.width={base:{value:120}};f.P.appearance.parts.root.styles.height={base:{value:40}};f.P.appearance.parts.caption.styles.width={base:{value:40}};f.P.appearance.parts.caption.styles.height={base:{value:20}};
  const child=inspectProfile(f.P,f.dir);child.components[child.root].appearance=f.P.appearance;delete f.P.appearance.parts.box;child.system.tokens=f.B.system.tokens;f.P.appearance.parts.root.styles.fill={base:{value:'#123456',token:'component'}};seal(child);
  const {figma,root,collections}=createFigmaMock({fileKey:'fixture',consumerVariableModes:true});figma.currentPage.loadAsync=async()=>{};
  const collectionCreate=figma.variables.createVariableCollection,variableCreate=figma.variables.createVariable;
  figma.variables.createVariableCollection=name=>{const c=collectionCreate(name);c.defaultModeId=c.modes[0].modeId;c.variableIds=[];c.remove=()=>collections.splice(collections.indexOf(c),1);return c;};
  figma.variables.createVariable=(name,c,type)=>{const v=variableCreate(name,c,type);c.variableIds.push(v.id);return v;};
  figma.listAvailableFontsAsync=async()=>[{fontName:{family:'Inter',style:'Regular'}}];
  const bindPaint=figma.variables.setBoundVariableForPaint;figma.variables.setBoundVariableForPaint=(paint,field,variable)=>{const bound=bindPaint(paint,field,variable);Object.defineProperty(bound,field,{enumerable:true,get:()=>variable.resolveForConsumer().value});return bound;};
  // These raw native properties are not modeled by the shared lightweight mock.
  const defaults=n=>{n.getSharedPluginDataKeys=namespace=>[...n._shared.keys()].filter(k=>k.startsWith(namespace+'/')).map(k=>k.slice(namespace.length+1));Object.assign(n,{relativeTransform:[[1,0,n.x],[0,1,n.y]],minWidth:null,maxWidth:null,minHeight:null,maxHeight:null});if(n.type==='TEXT')Object.assign(n,{textTruncation:'DISABLED',maxLines:null,textAlignVertical:'TOP',paragraphIndent:0,paragraphSpacing:0,listSpacing:0,textStyleId:'',fillStyleId:'',hyperlink:null,fontWeight:400,openTypeFeatures:{},listOptions:{type:'NONE'},indentation:0});return n;};
  const textCreate=figma.createText;figma.createText=()=>defaults(textCreate());
  const context=vm.createContext({figma}),run=code=>vm.runInContext('(async()=>{'+code+'})()',context);
  const target={fileKey:'fixture',page:'Page 1',prefix:'Child',x:0,y:0},native=(await run(emitSystem(child,target))).snapshot;
  const original=JSON.stringify(await run(emitSystem(child,{...target,action:'read'}))),selected=native.variants[0],main=root.findOne(n=>n.id===selected.id);
  // Live instances inherit root plugin data and expose variantProperties; this older mock only models sublayer inheritance.
  for(const variant of native.variants){const main=root.findOne(n=>n.id===variant.id);for(const n of [main,...main.findAll()])defaults(n);const nativeCreate=main.createInstance;main.createInstance=function(){const n=nativeCreate.call(this);n._shared=new Map(this._shared);const a=[this,...this.findAll()],b=[n,...n.findAll()];for(let i=0;i<a.length;i++){defaults(b[i]);b[i].strokesIncludedInLayout=a[i].strokesIncludedInLayout;b[i].layoutSizingHorizontal=a[i].layoutSizingHorizontal;b[i].layoutSizingVertical=a[i].layoutSizingVertical;}n.scaleFactor=1;n.overrides=[];Object.defineProperty(n,'variantProperties',{get:()=>this.variantProperties});return n;};}

  const parent=structuredClone(child),contract=parent.components[child.root];delete parent.components[child.root];parent.root='parent';parent.components.parent=contract;contract.id='parent';contract.name='Parent';contract.appearance.props=[];
  const part=structuredClone(contract.appearance.parts.root);contract.appearance.parts={root:part,first:{...structuredClone(part),parent:'root',order:0},second:{...structuredClone(part),parent:'root',order:1}};
  for(const id of ['first','second'])for(const cell of Object.values(contract.appearance.parts[id].styles))delete cell.base.token;
  contract.requires=[{id:child.root,revision:child.components[child.root].revision}];seal(parent);
  const binding=v=>({member:child.root,mainId:v.id,setId:native.parent.id,key:v.key,textOverride:'caption',inputs:{checkedState:v.key,label:'Caption',children:'Name'}});
  parent.references={parent:'parent',variantBindings:Object.fromEntries(native.variants.map((v,i)=>[v.key,{first:binding(v),second:binding(native.variants[1-i])}]))};
  let checks=0;const referenceEpoch={resolution:parent.references,nativeChildren:{[child.root]:{bundle:child,profile:{...f.P,figma:target},native}},verify(){checks++;}},options={...target,prefix:'Mapped parent',referenceEpoch};
  const program=emitSystem(parent,options);assert.equal(program,emitSystem(parent,options));const created=await run(program),set=root.findOne(n=>n.id===created.snapshot.parent.id);
  for(const v of created.snapshot.variants)for(const part of ['first','second'])assert.equal(created.snapshot.references[v.key][part].main,parent.references.variantBindings[v.key][part].mainId);
  verifyNativeReferences(parent,created.snapshot,referenceEpoch);const reordered=structuredClone(created.snapshot);reordered.variants.reverse();verifyNativeReferences(parent,reordered,referenceEpoch);
  for(const mutate of [n=>delete n.references.off,n=>n.references.off.first.main='wrong',n=>n.references.off.first.inputs.checkedState='wrong',n=>n.references.off.extra=n.references.off.first]){const bad=structuredClone(created.snapshot);mutate(bad);assert.throws(()=>verifyNativeReferences(parent,bad,referenceEpoch),/reference-native-binding/);}
  const read=()=>run(emitSystem(parent,{...options,action:'read'}));assert.deepEqual(JSON.parse(JSON.stringify(await read())),JSON.parse(JSON.stringify(created.snapshot)));assert.equal((await run(program)).status,'unchanged');
  const literal=set.children[0].findOne(n=>n.type==='TEXT');assert.equal(literal.characters,'Name');literal.characters='Wrong';await assert.rejects(read(),/reference-text-characters/);literal.characters='Name';assert.equal(JSON.stringify(await read()),JSON.stringify(created.snapshot));
  const first=set.children[0].findOne(n=>n.getSharedPluginData('ds_contracts_roundtrip_v1','part')==='first'),saved=first._mainComponent;first._mainComponent=root.findOne(n=>n.id===native.variants[1].id);await assert.rejects(read(),/main-changed/);first._mainComponent=saved;
  const key=set.children[0].getSharedPluginData('ds_contracts_roundtrip_v1','variant');set.children[0].setSharedPluginData('ds_contracts_roundtrip_v1','variant','unknown');await assert.rejects(read(),/parent-variant/);set.children[0].setSharedPluginData('ds_contracts_roundtrip_v1','variant',key);
  for(const mutate of [r=>delete r.variantBindings.off,r=>r.variantBindings.off.extra=r.variantBindings.off.first]){const bad=structuredClone(parent);mutate(bad.references);assert.throws(()=>emitSystem(bad,{...options,referenceEpoch:{...referenceEpoch,resolution:bad.references}}),/variant-domain|variant-parts/);}
  assert.throws(()=>emitSystem(parent,{...options,action:'patch',expected:created.snapshot}),/mapped-update-not-supported/);
  const last=root.findOne(n=>n.id===native.variants[1].id),create=last.createInstance;let calls=0;last.createInstance=function(){if(++calls===2)throw Error('late mapped create failure');return create.call(this);};const count=figma.currentPage.children.length;
  await assert.rejects(run(emitSystem(parent,{...options,prefix:'Failed mapped'})),/late mapped create failure/);last.createInstance=create;assert.equal(figma.currentPage.children.length,count);
  assert.equal(JSON.stringify(await run(emitSystem(child,{...target,action:'read'}))),original);assert.equal(JSON.stringify(await read()),JSON.stringify(created.snapshot));assert(checks>0);
});
