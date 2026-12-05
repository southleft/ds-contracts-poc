import {checkReferencePaintTransition} from '../src/roundtrip/reference-capture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {emitSystem} from '../src/roundtrip/figma.mjs';
import {seal} from '../src/roundtrip/model.mjs';
import {inspectProfile} from '../src/roundtrip/profile.mjs';
import {authoredFixture} from './roundtrip-fixture.mjs';
import {createFigmaMock} from '../../../scripts/plugin-engine-mock-figma.mjs';

for(const fixedKey of ['default','constructor','toString'])for(const standalone of [false,true])test('fixed references preserve ownership and refuse drift; standalone child='+standalone+' key='+fixedKey, async t => {
  const f=authoredFixture(t); delete f.P.component.behaviorContract;
  if(standalone){f.P.appearance.axes=[];f.P.appearance.variants=[{key:'default',axes:{},props:{label:'Caption'}}];}
  const child=inspectProfile(f.P,f.dir);child.components[child.root].appearance=f.P.appearance;delete f.P.appearance.parts.box;child.system.tokens=f.B.system.tokens;f.P.appearance.parts.root.styles.fill={base:{value:'#123456',token:'component'}};seal(child);
  const {figma,root,collections}=createFigmaMock({fileKey:'fixture',consumerVariableModes:true});figma.currentPage.loadAsync=async()=>{};
  const collectionCreate=figma.variables.createVariableCollection,variableCreate=figma.variables.createVariable;
  figma.variables.createVariableCollection=name=>{const c=collectionCreate(name);c.defaultModeId=c.modes[0].modeId;c.variableIds=[];c.remove=()=>collections.splice(collections.indexOf(c),1);return c;};
  figma.variables.createVariable=(name,c,type)=>{const v=variableCreate(name,c,type);c.variableIds.push(v.id);return v;};
  figma.listAvailableFontsAsync=async()=>[{fontName:{family:'Inter',style:'Regular'}}];
  const bindPaint=figma.variables.setBoundVariableForPaint;figma.variables.setBoundVariableForPaint=(paint,field,variable)=>{const bound=bindPaint(paint,field,variable);Object.defineProperty(bound,field,{enumerable:true,get:()=>variable.resolveForConsumer().value});return bound;};
  const context=vm.createContext({figma}),run=code=>vm.runInContext('(async()=>{'+code+'})()',context);
  const target={fileKey:'fixture',page:'Page 1',prefix:'Child',x:0,y:0},native=(await run(emitSystem(child,target))).snapshot;
  const original=JSON.stringify(await run(emitSystem(child,{...target,action:'read'}))),selected=native.variants[0],main=root.findOne(n=>n.id===selected.id);
  // Live instances inherit root plugin data and expose variantProperties; this older mock only models sublayer inheritance.
  const nativeCreate=main.createInstance;main.createInstance=function(){const n=nativeCreate.call(this);n._shared=new Map(this._shared);const a=[this,...this.findAll()],b=[n,...n.findAll()];for(let i=0;i<a.length;i++){b[i].strokesIncludedInLayout=a[i].strokesIncludedInLayout;b[i].layoutSizingHorizontal=a[i].layoutSizingHorizontal;b[i].layoutSizingVertical=a[i].layoutSizingVertical;}Object.defineProperty(n,'variantProperties',{get:()=>this.variantProperties});return n;};
  const parent=structuredClone(child),contract=parent.components[child.root];delete parent.components[child.root];parent.root='parent';parent.components.parent=contract;contract.id='parent';contract.name='Parent';
  contract.appearance.axes=[];contract.appearance.props=[];contract.appearance.variants=[{key:fixedKey,axes:{}}];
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
  assert.equal(result.snapshot.references[fixedKey].first.main,result.snapshot.references[fixedKey].second.main);
  assert.equal((await run(program)).status,'unchanged');assert.equal(JSON.stringify(await run(emitSystem(child,{...target,action:'read'}))),original);
  const read=()=>run(emitSystem(parent,{...options,action:'read'}));
  // A composed main remains one borrowed instance, with its own child ownership.
  const composedCreate=set.createInstance;set.createInstance=function(){const n=composedCreate.call(this),a=[this,...this.findAll()],b=[n,...n.findAll()];n._shared=new Map(this._shared);for(let i=0;i<a.length;i++){for(const key of ['strokesIncludedInLayout','layoutSizingHorizontal','layoutSizingVertical'])b[i][key]=a[i][key];if(b[i].type==='INSTANCE')Object.defineProperty(b[i],'variantProperties',{get:()=>b[i]._mainComponent.variantProperties});}return n;};
  const grand=structuredClone(parent);delete grand.references;grand.root='grand';grand.components.grand=grand.components.parent;delete grand.components.parent;grand.components.grand.id='grand';grand.components.grand.name='Grand';grand.components.grand.requires=[{id:'parent',revision:parent.components.parent.revision}];seal(grand);
  const nestedBinding={member:'parent',mainId:set.id,setId:set.id,key:fixedKey,inputs:{}};grand.references={parent:'grand',bindings:{first:nestedBinding,second:nestedBinding}};
  const grandEpoch={resolution:grand.references,nativeChildren:{parent:{bundle:parent,profile:{figma:{...target,prefix:'Parent'},appearance:parent.components.parent.appearance},native:result.snapshot,referenceEpoch}},verify:()=>referenceEpoch.verify()};
  const grandOptions={...target,prefix:'Grand',x:500,referenceEpoch:grandEpoch},grandProgram=emitSystem(grand,grandOptions);
  assert.equal(grandProgram,emitSystem(grand,grandOptions));const grandResult=await run(grandProgram),grandNode=root.findOne(n=>n.id===grandResult.snapshot.parent.id),nestedInstances=grandNode.findAll(n=>n.type==='INSTANCE');assert.equal(nestedInstances.length,6);assert.equal(nestedInstances.filter(n=>n._mainComponent===set).length,2);assert.equal(nestedInstances.filter(n=>n._mainComponent===main).length,4);
  const grandRead=()=>run(emitSystem(grand,{...grandOptions,action:'read'}));assert.equal(JSON.stringify(await grandRead()),JSON.stringify(grandResult.snapshot));assert.equal((await run(grandProgram)).status,'unchanged');
  const nestedLeaf=nestedInstances.find(n=>n._mainComponent===main);nestedLeaf._mainComponent=set;await assert.rejects(grandRead(),/main-changed/);nestedLeaf._mainComponent=main;
  const nestedText=nestedLeaf.findOne(n=>n.type==='TEXT'),nestedCaption=nestedText.characters;nestedText.characters='changed';await assert.rejects(grandRead(),/props-changed|subtree-changed/);nestedText.characters=nestedCaption;
  const outer=nestedInstances.find(n=>n._mainComponent===set),nestedCollection=Object.values(native.tokens)[0];outer.explicitVariableModes[nestedCollection.collection]=nestedCollection.mode;await assert.rejects(grandRead(),/explicit-mode/);delete outer.explicitVariableModes[nestedCollection.collection];
  // The owner root needs the complete alias closure; a borrowed leaf does not need unused owner modes.
  for(const token of Object.values(result.snapshot.tokens)){
    const descriptor=Object.getOwnPropertyDescriptor(outer,'resolvedVariableModes'),modes={...outer.resolvedVariableModes};delete modes[token.collection];
    Object.defineProperty(outer,'resolvedVariableModes',{configurable:true,get:()=>modes});await assert.rejects(grandRead(),/resolved-mode/);Object.defineProperty(outer,'resolvedVariableModes',descriptor);
  }
  const leafModes=Object.getOwnPropertyDescriptor(nestedLeaf,'resolvedVariableModes'),withoutOwner={...nestedLeaf.resolvedVariableModes};for(const token of Object.values(result.snapshot.tokens))delete withoutOwner[token.collection];
  Object.defineProperty(nestedLeaf,'resolvedVariableModes',{configurable:true,get:()=>withoutOwner});assert.equal(JSON.stringify(await grandRead()),JSON.stringify(grandResult.snapshot));Object.defineProperty(nestedLeaf,'resolvedVariableModes',leafModes);
  const beforeNested=JSON.stringify(await grandRead()),beforeParent=JSON.stringify(await read()),nestedCreate=set.createInstance;let attempts=0;set.createInstance=function(){if(++attempts===2)throw Error('nested allocation fault');return nestedCreate.call(this);};
  await assert.rejects(run(emitSystem(grand,{...grandOptions,prefix:'Failed grand'})),/nested allocation fault/);set.createInstance=nestedCreate;assert(!figma.currentPage.children.some(n=>n.name==='Failed grand'));assert.equal(JSON.stringify(await read()),beforeParent);assert.equal(JSON.stringify(await grandRead()),beforeNested);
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
  await assert.rejects(run(emitSystem(parent,{...options,referenceRefresh:true,action:'patch',expected:result.snapshot})),/update-not-supported/);
  const baseline=JSON.stringify(await run(emitSystem(child,{...target,action:'read'})));
  const create=main.createInstance;main.createInstance=()=>{throw Error('injected instance failure');};
  await assert.rejects(run(emitSystem(parent,{...options,prefix:'Failed parent'})),/injected instance failure/);main.createInstance=create;
  assert(!figma.currentPage.children.some(n=>n.name==='Failed parent'));
  assert.equal(JSON.stringify(await run(emitSystem(child,{...target,action:'read'}))),baseline);
  assert.equal((await run(emitSystem(parent,{...options,prefix:'Failed parent'}))).status,'created');
  const changed=structuredClone(parent);changed.system.tokens.primitive.value='#abcdef';changed.components.parent.appearance.parts.root.styles.fill.base.value='#abcdef';seal(changed);
  const transitionOptions={...options,referenceEpoch:{...referenceEpoch,previous:{state:{native:result.snapshot}}}};
  const patch=()=>run(emitSystem(changed,{...transitionOptions,action:'patch',expected:result.snapshot}));
  const updated=await patch();assert.equal(updated.status,'patched');assert.equal(updated.after.variants[0].parts.root.styles.fill,'#abcdef');assert.equal(updated.after.variants[0].parts.first.styles.fill,'#123456');assert.equal((await patch()).status,'unchanged');
  const inverse={...options,referenceEpoch:{...referenceEpoch,previous:{state:{native:updated.after}}},action:'patch',expected:updated.after};assert.equal((await run(emitSystem(parent,inverse))).status,'patched');assert.equal(JSON.stringify(await read()),JSON.stringify(result.snapshot));
  const variablesById=new Map((await figma.variables.getLocalVariablesAsync()).map(v=>[v.id,v])),fault=variablesById.get(Object.values(result.snapshot.tokens)[1].id),setValue=fault.setValueForMode;let fail=true;
  fault.setValueForMode=function(...args){if(fail){fail=false;throw Error('injected parent write fault');}return setValue.apply(this,args);};await assert.rejects(patch(),/injected parent write fault/);fault.setValueForMode=setValue;
  assert.equal(JSON.stringify(await read()),JSON.stringify(result.snapshot));assert.equal(JSON.stringify(await run(emitSystem(child,{...target,action:'read'}))),original);assert.equal((await patch()).status,'patched');await run(emitSystem(parent,inverse));
  // Model live variable inheritance: the fixture's instance paint copy is otherwise static.
  for(const instance of instances)for(const n of [instance,...instance.findAll()]){let raw=n.fills;Object.defineProperty(n,'fills',{configurable:true,get(){return raw.map(p=>({...p,color:variablesById.get(p.boundVariables?.color?.id)?.resolveForConsumer().value??p.color}));},set(p){raw=p;}});}
  for(const n of [grandNode,...grandNode.findAll()])if(Array.isArray(n.fills)){let raw=n.fills;Object.defineProperty(n,'fills',{configurable:true,get(){return raw.map(p=>({...p,color:variablesById.get(p.boundVariables?.color?.id)?.resolveForConsumer().value??p.color}));},set(p){raw=p;}});}
  const nextChild=structuredClone(child);nextChild.system.tokens.primitive.value='#abcdef';nextChild.components[nextChild.root].appearance.parts.root.styles.fill.base.value='#abcdef';seal(nextChild);
  const childPatch=await run(emitSystem(nextChild,{...target,action:'patch',expected:native}));assert.equal(childPatch.status,'patched');
  const oldReference={bindings:parent.references.bindings,children:{[child.root]:{variants:native.variants}}},newReference={...oldReference,children:{[child.root]:{variants:childPatch.after.variants}}};checkReferencePaintTransition(oldReference,newReference);
  const typography=structuredClone(newReference),nested=Object.values(typography.children[child.root].variants[0].parts).find(p=>p.styles['font-size']);nested.styles['font-size']+=1;assert.throws(()=>checkReferencePaintTransition(oldReference,typography),/child-nonpaint-changed/);
  const nextParent=structuredClone(parent);nextParent.components.parent.requires=[{id:nextChild.root,revision:nextChild.components[nextChild.root].revision}];for(const key of ['first','second'])nextParent.components.parent.appearance.parts[key].styles.fill.base.value='#abcdef';seal(nextParent);
  const nextEpoch={...referenceEpoch,previous:{state:{native:result.snapshot}},nativeChildren:{[nextChild.root]:{bundle:nextChild,profile:{figma:target},native:childPatch.after}}},nextOptions={...options,referenceEpoch:nextEpoch,action:'patch',expected:result.snapshot};
  const bad=structuredClone(result.snapshot);bad.variants[0].parts.first.styles.width+=1;await assert.rejects(run(emitSystem(nextParent,{...nextOptions,expected:bad,referenceEpoch:{...nextEpoch,previous:{state:{native:bad}}}})),/reference-refresh-nonpaint/);
  const opacity=set.opacity;set.opacity=.5;const currentRead=()=>run(emitSystem(nextParent,{...nextOptions,action:'read'})),drifted=JSON.stringify(await currentRead());assert.deepEqual(JSON.parse(JSON.stringify(await run(emitSystem(nextParent,nextOptions)))),{status:'refused-before-write',reason:'native-revision-conflict',created:0});assert.equal(JSON.stringify(await currentRead()),drifted);set.opacity=opacity;
  const reconciled=await run(emitSystem(nextParent,nextOptions));assert.equal(reconciled.status,'patched');assert.equal(reconciled.after.variants[0].parts.first.styles.fill,'#abcdef');assert.equal(reconciled.after.variants[0].parts.root.styles.fill,'#123456');assert.equal(JSON.stringify(reconciled.after.references),JSON.stringify(result.snapshot.references));
  const nextGrand=structuredClone(grand);nextGrand.components.grand.requires=[{id:'parent',revision:nextParent.components.parent.revision}];seal(nextGrand);
  const nextGrandEpoch={...grandEpoch,previous:{state:{native:grandResult.snapshot}},nativeChildren:{parent:{bundle:nextParent,profile:{figma:{...target,prefix:'Parent'},appearance:nextParent.components.parent.appearance},native:reconciled.after,referenceEpoch:nextEpoch}}},nextGrandOptions={...grandOptions,action:'patch',referenceEpoch:nextGrandEpoch,expected:grandResult.snapshot};
  for(const child of [nextGrandEpoch.nativeChildren.parent,nextEpoch.nativeChildren[nextChild.root]])for(const target of [child.bundle,child.profile,child.native])for(const key of ['__proto__','constructor','prototype']){assert(!Object.hasOwn(target,key));Object.defineProperty(target,key,{value:'forbidden',enumerable:true,configurable:true});assert.throws(()=>emitSystem(nextGrand,nextGrandOptions),/native-key-not-supported/);delete target[key];}
  const acceptedChild=JSON.stringify(await run(emitSystem(nextChild,{...target,action:'read'}))),acceptedParent=JSON.stringify(await currentRead());
  const recursive=await run(emitSystem(nextGrand,nextGrandOptions));assert.equal(recursive.status,'patched');assert.equal(JSON.stringify(recursive.after.references),JSON.stringify(grandResult.snapshot.references));assert.equal((await run(emitSystem(nextGrand,nextGrandOptions))).status,'unchanged');
  assert.equal(JSON.stringify(await run(emitSystem(nextChild,{...target,action:'read'}))),acceptedChild);assert.equal(JSON.stringify(await currentRead()),acceptedParent);assert.equal(grandNode.findAll(n=>n.type==='INSTANCE').length,6);
  assert.equal((await run(emitSystem(nextParent,nextOptions))).status,'unchanged');assert.equal(JSON.stringify(await run(emitSystem(nextChild,{...target,action:'read'}))),JSON.stringify(childPatch.after));

});
