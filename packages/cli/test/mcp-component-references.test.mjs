import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {hash,canonical} from '../src/roundtrip/surface.mjs';
import {selectReference,validateReferences,resolveReferences,verifyReferences,saveReferences} from '../src/mcp/component-references.mjs';
import {referenceSelections,referenceGroups} from '../src/roundtrip/reference-selection.mjs';
import {createLibraryExecution} from '../src/mcp/library-execution.mjs';
import {createLibrarySession} from '../src/mcp/library-session.mjs';
const profile={component:{id:'child'},system:{id:'system'},figma:{fileKey:'authorized',page:'Review'},instances:{},capture:{props:{size:'sm',children:'AB'}},appearance:{
  axes:[{name:'Size',prop:'size',default:'sm',values:[{figma:'Small',code:'sm'},{figma:'Medium',code:'md'}]}],props:[{prop:'children',type:'text',default:'AB'}],
  parts:{root:{kind:'frame'}},variants:[{key:'sm',axes:{Size:'Small'},props:{size:'sm',children:'AB'}},{key:'md',axes:{Size:'Medium'},props:{size:'md',children:'AB'}}]}};
const ref={id:'child',props:{size:'sm'},text:'AB'};
function fixture(t){
  const base=fileURLToPath(new URL('../../../private/reference-tests/',import.meta.url));fs.mkdirSync(base,{recursive:true});
  const root=fs.mkdtempSync(path.join(base,'run-')),directory=path.join(root,'session.library'),dir=path.join(directory,'child');fs.mkdirSync(path.join(dir,'capture'),{recursive:true});t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const child={id:'child',profile:structuredClone(profile),requires:[]},parent={id:'parent',profile:{...structuredClone(profile),component:{id:'parent'}},requires:['child'],references:{occurrence:ref}};
  parent.profile.appearance.parts.occurrence={kind:'frame',parent:'root'};
  const capture={variants:profile.appearance.variants},html='<html>captured source</html>',font=path.join(root,'font.woff2');fs.writeFileSync(font,Buffer.from([0xff,0x00,0xfe]));
  const state={stage:'ready',root,profile:child.profile,native:{board:'test-board',parent:{id:'test-set'},variants:profile.appearance.variants.map((v,i)=>({key:v.key,axes:v.axes,id:'test-main-'+i}))},
    bundle:{root:'child',system:{revision:'independent-child-system'},components:{child:{revision:'child-contract',appearance:{sources:{code:{pairing:{sha256:hash(child.profile)},sha256:hash(capture),previewSha256:hash(html)}}}}}}};
  const save=(file,value)=>fs.writeFileSync(path.join(dir,file),typeof value==='string'?value:canonical(value));save('session.json',state);save('capture/capture.json',capture);save('capture/preview.html',html);
  const files=[font,path.join(dir,'session.json')],accepted=()=>({native:state.native,files:files.map(file=>({file,sha256:createHash('sha256').update(fs.readFileSync(file)).digest('hex')}))});
  const args={root,directory,registration:{digest:'reviewed-registration',plan:{members:[parent,child]}},memberId:'parent',runtime:{},accepted};
  return {args,dir,state,save,parent,child};
}
test('literal references preserve explicit text and finite child variant identity',()=>{
  assert.equal(selectReference(ref,profile).key,'sm');assert.equal(selectReference({...ref,props:{size:'md'}},profile).key,'md');
  for(const r of [{id:'child'},{id:'child',props:{size:'sm'}},{...ref,nativeId:'arbitrary'}])assert.throws(()=>selectReference(r,profile));
  const p=structuredClone(profile);p.appearance.variants.push(p.appearance.variants[0]);assert.throws(()=>selectReference(ref,p),/variant-ambiguous/);
});
test('omission, null, false and empty text cannot silently substitute a captured caller fixture',()=>{
  const p=structuredClone(profile);p.appearance.props.push({prop:'disabled',type:'boolean',default:false});p.capture.props.disabled=false;
  const r={...ref,props:{size:'sm',disabled:false}};assert.equal(selectReference(r,p).inputs.disabled,false);
  for(const props of [{size:null},{size:'other'},{size:'{parent}'},{unknown:false},{disabled:null},{disabled:'false'}])assert.throws(()=>selectReference({...ref,props},p));
  assert.throws(()=>selectReference({...r,text:''},p),/uncaptured-input/);assert.throws(()=>selectReference({...ref,props:{children:'AB'}},p),/conflicting-text/);
  p.appearance.variants.forEach(v=>v.props.children='');assert.equal(selectReference({...r,text:''},p).inputs.children,'');
});
test('references require explicit prerequisite and disjoint child ownership',t=>{
  const f=fixture(t);assert.deepEqual(validateReferences(f.parent,[f.parent,f.child]),f.parent.references);
  assert.throws(()=>validateReferences({...f.parent,requires:[]},[f.parent,f.child]),/prerequisite-required/);
  f.parent.profile.appearance.parts.bad={kind:'text',parent:'occurrence'};assert.throws(()=>validateReferences(f.parent,[f.parent,f.child]),/owned-descendants/);
});
test('deterministic resolution pins binary inputs, captures, runtime and independent child system revision',t=>{
  const f=fixture(t),file=path.join(f.args.directory,'runtime.bin'),bytes=Buffer.alloc(9_000_000,255);fs.writeFileSync(file,bytes);
  const args={...f.args,runtime:{[file]:createHash('sha256').update(bytes).digest('hex')}},r=resolveReferences(args);assert.deepEqual(resolveReferences(args),r);
  assert.equal(r.bindings.occurrence.mainId,'test-main-0');assert.equal(r.children.child.systemRevision,'independent-child-system');assert(r.pins.some(p=>p.file.endsWith('font.woff2')));
  const receipt=saveReferences(args.directory,r);assert.equal(saveReferences(args.directory,r),receipt);fs.appendFileSync(receipt,' ');assert.throws(()=>saveReferences(args.directory,r),/receipt-changed/);
  fs.appendFileSync(file,'changed');assert.throws(()=>verifyReferences(r,args),/artifact-changed/);
});
test('same-name replacement main and mutated saved binding cannot reuse an accepted resolution',t=>{
  const f=fixture(t),before=resolveReferences(f.args),changed=structuredClone(before);changed.bindings.occurrence.mainId='forged';assert.throws(()=>verifyReferences(changed,f.args),/resolution-changed/);
  f.state.native.variants[0].id='replacement-same-name';f.save('session.json',f.state);assert.notEqual(resolveReferences(f.args).digest,before.digest);assert.throws(()=>verifyReferences(before,f.args),/resolution-changed/);
  f.state.native.variants[0].axes={Size:'Medium'};f.save('session.json',f.state);assert.throws(()=>resolveReferences(f.args),/native-selection/);
});
test('preview mutation, unpinned legacy preview and physical retarget refuse',t=>{
  const f=fixture(t),file=path.join(f.dir,'capture','preview.html');f.save('capture/preview.html','changed');assert.throws(()=>resolveReferences(f.args),/artifact-changed/);
  fs.renameSync(file,file+'.original');fs.symlinkSync(file+'.original',file);assert.throws(()=>resolveReferences(f.args),/path-changed/);
  delete f.state.bundle.components.child.appearance.sources.code.previewSha256;f.save('session.json',f.state);assert.throws(()=>resolveReferences(f.args),/preview-unpinned/);
});
test('repeated occurrences resolve one shared main; unready or stale child refuses',t=>{
  const f=fixture(t);f.parent.references.other=ref;f.parent.profile.appearance.parts.other={kind:'frame',parent:'root'};let calls=0;
  const r=resolveReferences({...f.args,accepted:id=>{calls++;return f.args.accepted(id);}});assert.equal(calls,1);assert.equal(r.bindings.occurrence.mainId,r.bindings.other.mainId);
  f.state.stage='awaiting-figma';f.save('session.json',f.state);assert.throws(()=>resolveReferences(f.args),/child-not-ready/);
  assert.throws(()=>resolveReferences({...f.args,accepted:()=>{throw Error('library-child-inputs-changed');}}),/library-child-inputs-changed/);
});
test('legal constructor member/part names cannot bypass the accepted receipt boundary',t=>{
  const f=fixture(t);f.child.id='constructor';f.child.profile.component.id='constructor';f.parent.requires=['constructor'];f.parent.references={constructor:{...ref,id:'constructor'}};f.parent.profile.appearance.parts.constructor={kind:'frame',parent:'root'};
  let calls=0;assert.throws(()=>resolveReferences({...f.args,accepted:()=>{calls++;throw Error('accepted-boundary');}}),/accepted-boundary/);assert.equal(calls,1);
});
test('an interrupted receipt write leaves no immutable partial artifact and retries safely',t=>{
  const f=fixture(t),r=resolveReferences(f.args),write=fs.writeFileSync;
  try{fs.writeFileSync=(file,bytes,options)=>{write(file,String(bytes).slice(0,12),options);throw Object.assign(Error('partial write'),{code:'EIO'});};assert.throws(()=>saveReferences(f.args.directory,r),/partial write/);}finally{fs.writeFileSync=write;}
  assert(!fs.readdirSync(f.args.directory).some(n=>n.startsWith('.references-')));assert(fs.existsSync(saveReferences(f.args.directory,r)));
});
test('public inspection uses the real accepted receipt chain, reopens identically, and blocks stale children',async t=>{
  const f=fixture(t),cli=fileURLToPath(new URL('./mcp-child-fixture.mjs',import.meta.url)),config={root:f.args.root,session:f.args.directory.slice(0,-8),cli,runtime:[cli]},pin=file=>({file,resolvedFile:file,sha256:createHash('sha256').update(fs.readFileSync(file)).digest('hex')});
  const inputs=[pin(path.join(f.args.root,'font.woff2'))];f.state.inputs=inputs;f.child.inspection={registrationFiles:inputs};f.parent.inspection={registrationFiles:inputs};f.args.registration.plan.order=['child','parent'];
  const write=(file,value)=>fs.writeFileSync(file,canonical(value));write(path.join(f.args.directory,'child.json'),f.child.profile);write(path.join(f.args.directory,'parent.json'),f.parent.profile);f.save('session.json',f.state);
  const code='accepted native operation',operationId='child-accept',codeSha256=hash(code),before={...f.state,stage:'awaiting-figma'};
  f.save('mcp-operation.json',{phase:'complete',action:'accept',operationId,fileKey:'authorized',native:f.state.native,before,code,codeSha256,profileHash:pin(path.join(f.args.directory,'child.json')).sha256});
  f.save('mcp-dispatch.json',{phase:'result-saved',operationId,codeSha256,result:{fileKey:'authorized',value:f.state.native}});
  const registration=()=>f.args.registration,execution=createLibraryExecution(config,registration,()=>{throw Error('unexpected child dispatch');},()=>{throw Error('unexpected lease');});assert.equal(execution.accepted('child').files.length,4);await execution.close();
  write(path.join(f.args.root,'control.json'),{});write(path.join(f.args.root,'template.json'),f.state);let connects=0;const backend=async()=>{connects++;throw Error('unexpected native connection');},args={member:'parent',tool:'inspect_component',arguments:{}};
  let host=createLibrarySession(config,registration,backend);const first=await host.call('library_component',args);assert.equal(first.composition.status,'bound-fixed-native-reference');assert(!JSON.stringify(first.composition).includes('independent-child-system'));await host.close();
  host=createLibrarySession(config,registration,backend);assert.deepEqual((await host.call('library_component',args)).composition,first.composition);
  f.state.stage='awaiting-figma';f.save('session.json',f.state);const stale=await host.call('library_component',args);assert.equal(stale.composition.status,'dependency-blocked');assert(!stale.composition.bindings);assert.equal(connects,0);await host.close();
});

test('preparation keeps a failed parent on its saved child epoch across reopen and refuses changed pins',async t=>{
  const f=fixture(t),cli=fileURLToPath(new URL('./mcp-child-fixture.mjs',import.meta.url)),config={root:f.args.root,session:f.args.directory.slice(0,-8),cli,runtime:[cli]};
  const write=(file,value)=>fs.writeFileSync(file,canonical(value)),pin=file=>({file,resolvedFile:file,sha256:createHash('sha256').update(fs.readFileSync(file)).digest('hex')});
  const inputs=[pin(path.join(f.args.root,'font.woff2'))];f.state.inputs=inputs;f.child.inspection={registrationFiles:inputs};f.parent.inspection={registrationFiles:inputs};f.args.registration.plan.order=['child','parent'];
  for(const m of [f.child,f.parent])write(path.join(f.args.directory,m.id+'.json'),m.profile);f.save('session.json',f.state);
  const accept=(dir,profile,state)=>{const code='accepted native result',codeSha256=hash(code),operationId=path.basename(dir);fs.mkdirSync(dir,{recursive:true});write(dir+'/session.json',state);
    write(dir+'/mcp-operation.json',{phase:'complete',action:'accept',operationId,fileKey:'authorized',code,codeSha256,profileHash:pin(profile).sha256,before:{...state,stage:'awaiting-figma'},native:state.native});
    write(dir+'/mcp-dispatch.json',{phase:'result-saved',operationId,codeSha256,result:{fileKey:'authorized',value:state.native}});};
  accept(f.dir,path.join(f.args.directory,'child.json'),f.state);
  let fail=true;const calls=[],files=[];
  const make=()=>createLibraryExecution(config,()=>f.args.registration,c=>({close:async()=>{},call:async()=>{
    calls.push(path.basename(c.session));files.push(c.references);assert(c.references&&fs.existsSync(c.references));if(fail)throw Error('injected parent failure');
    const resolution=JSON.parse(fs.readFileSync(c.references));accept(c.session,c.profile,{...f.state,profile:f.parent.profile,reference:{file:c.references,digest:resolution.digest},bundle:{...f.state.bundle,references:resolution},native:{...f.state.native,board:'parent-board'}});
  }}),()=>()=>{});
  let w=make();assert.equal(w.status().members.parent.referenceStatus,'declared-component-reference');assert.equal(w.status().members.parent.status,'dependency-blocked');assert.equal((await w.advance()).members.child.status,'succeeded');const childBytes=fs.readFileSync(f.dir+'/session.json');
  assert.equal((await w.advance()).members.parent.status,'failed');const saved=JSON.parse(fs.readFileSync(f.args.directory+'/.execution.json')).members.parent.reference;await w.close();
  w=make();f.save('capture/preview.html','changed');assert.equal((await w.advance({retry:'parent'})).members.parent.status,'failed');assert.deepEqual(calls,['parent']);
  f.save('capture/preview.html','<html>captured source</html>');fail=false;const final=await w.advance({retry:'parent'});assert.equal(final.status,'prepared',JSON.stringify(final));
  assert.deepEqual(calls,['parent','parent']);assert.deepEqual(files,[saved.file,saved.file]);assert(fs.readFileSync(f.dir+'/session.json').equals(childBytes));
  f.save('mcp-operation.json',{phase:'complete',action:'review'});f.save('mcp-dispatch.json',{phase:'result-saved',result:{status:'unchanged'}});assert.equal(w.status().status,'prepared');assert(w.accepted('parent').files.some(p=>p.file===saved.file));
  f.save('capture/preview.html','changed');assert.equal(w.status().members.parent.status,'stale');await w.close();
});

test('mapped selections follow parent keys and typed aliases; literal text is a separate declared input',()=>{
  const child=structuredClone(profile);child.appearance.props[0].name='Caption';child.appearance.parts.label={kind:'text',textNode:true,sizing:['hug','hug'],binds:{text:'Caption'}};
  const parent={capture:{props:{}},appearance:{axes:[{name:'Density',prop:'density',values:[{code:'sm',figma:'Airy'},{code:'md',figma:'Dense'}]}],variants:[{key:'second',axes:{Density:'Dense'},props:{density:'md'}},{key:'first',axes:{Density:'Airy'},props:{density:'sm'}}]}};
  const r={id:'child',props:{size:'{density}'},text:'Name'},choose=()=>referenceSelections(r,child,parent,selectReference);
  const selected=choose();assert.deepEqual(Object.keys(selected.variants),['second','first']);assert.equal(selected.variants.second.key,'md');assert.equal(selected.variants.first.key,'sm');assert.equal(selected.variants.first.textOverride,'label');assert.equal(selected.variants.first.inputs.children,'Name');assert.equal(child.capture.props.children,'AB');
  parent.appearance.variants.reverse();assert.equal(canonical(choose()),canonical(selected));
  assert.deepEqual(referenceSelections(ref,child,parent,selectReference),{fixed:selectReference(ref,child)});
  for(const alter of [p=>p.appearance.variants[0].props.density=null,p=>delete p.appearance.variants[0].props.density,p=>p.appearance.variants[0].axes.Density='Dense',p=>p.appearance.axes[0].values.push(p.appearance.axes[0].values[0]),p=>p.appearance.variants.push(p.appearance.variants[0])]){const p=structuredClone(parent);alter(p);assert.throws(()=>referenceSelections(r,child,p,selectReference),/parent-/);}
  assert.throws(()=>referenceSelections({...r,props:{size:'{missing}'}},child,parent,selectReference),/parent-enum/);
  assert.throws(()=>referenceSelections({...r,text:null},child,parent,selectReference),/component-reference-text/);
  assert.throws(()=>referenceSelections({id:'child',props:{size:'sm',children:'Name'}},child,parent,selectReference),/uncaptured-input/);
  const groups={variantBindings:{first:{a:{}},second:{a:{}}}};assert.equal(referenceGroups(groups,parent.appearance.variants),groups.variantBindings);
  for(const bad of [{...groups,bindings:{}},{variantBindings:{first:{a:{}}}},{variantBindings:{...groups.variantBindings,extra:{a:{}}}},{variantBindings:{first:{a:{}},second:{b:{}}}}])assert.throws(()=>referenceGroups(bad,parent.appearance.variants),/component-reference-/);
  for(const alter of [p=>delete p.appearance.parts.label.binds,p=>p.appearance.parts.label.sizing=['fixed','hug'],p=>p.appearance.parts.other=p.appearance.parts.label]){const p=structuredClone(child);alter(p);assert.throws(()=>referenceSelections(r,p,parent,selectReference),/text-shape/);}
});

test('named text uses one declared prop and preserves omission, literals and legacy receipt shapes',()=>{
  const child=structuredClone(profile);child.appearance.props=[{name:'Caption',prop:'label',type:'text',default:'AB'}];child.appearance.parts.label={kind:'text',textNode:true,sizing:['hug','hug'],binds:{text:'Caption'}};
  child.capture.props={label:'AB'};for(const v of child.appearance.variants)v.props={label:'AB',...(v.key==='md'?{size:'md'}:{})};
  const choose=(props,p=child)=>selectReference({id:'child',props},p,true),before=canonical(child);
  assert.deepEqual(choose({label:'Name'}),{key:'sm',axes:{Size:'Small'},inputs:{label:'Name'},reference:{id:'child',props:{label:'Name'}},textOverride:'label'});
  const parent={capture:{props:{}},appearance:{variants:[{key:'parent',axes:{},props:{}}]}};
  for(const label of ['Name','{density}','{not an expression}']){const r={id:'child',props:{label}},s=referenceSelections(r,child,parent,selectReference);assert.equal(s.variants.parent.inputs.label,label);assert.equal(s.variants.parent.textOverride,'label');}
  assert.equal(canonical(child),before);assert(!Object.hasOwn(choose({label:'Name'}).inputs,'size'));
  const bare=structuredClone(child);delete bare.appearance.parts.label.textNode;bare.appearance.parts.label.parent='root';bare.appearance.parts.root={kind:'frame',sizing:['hug','hug']};assert.equal(choose({label:'Name'},bare).textOverride,'label');
  for(const mutate of [p=>p.appearance.parts.root.sizing=['fixed','hug'],p=>p.appearance.parts.extra={kind:'frame'},p=>p.appearance.parts.label.parent='extra',p=>p.appearance.parts.root.presentWhen=[{State:'Selected'}]]){const p=structuredClone(bare);mutate(p);assert.throws(()=>choose({label:'Name'},p),/text-shape/);}
  for(const props of [{label:'Name',size:'sm'},{label:null},{label:false},{label:0},{},{label:'Name',children:'Name'}])assert.throws(()=>choose(props),/component-reference-/);
  assert.throws(()=>selectReference({id:'child',text:'Name'},child,true),/unknown-prop/);
  for(const mutate of [p=>p.appearance.props.push({name:'Other',prop:'other',type:'text'}),p=>p.appearance.props.push({name:'Caption',prop:'other',type:'boolean'}),p=>p.appearance.parts.other=p.appearance.parts.label,p=>p.appearance.parts.label.presentWhen={selected:true},p=>delete p.appearance.parts.label.binds]){const p=structuredClone(child);mutate(p);assert.throws(()=>choose({label:'Name'},p),/text-property|text-shape/);}
  assert.equal(canonical(selectReference(ref,profile)),canonical({key:'sm',axes:{Size:'Small'},inputs:{size:'sm',children:'AB'},reference:ref}));
});
