// Saved bindings for explicit registered component references; native dispatch remains separately guarded.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {hash,canonical} from '../roundtrip/surface.mjs';
import {referenceSelections,textReferencePart} from '../roundtrip/reference-selection.mjs';
import {resolveCallerContexts,saveCallerContexts} from './caller-context.mjs';
const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
const fields=(v,keys)=>assert(object(v)&&Object.keys(v).every(k=>keys.includes(k)),'component-reference-fields');
const read=file=>{
  assert.equal(fs.realpathSync(file),file,'component-reference-path-changed');
  const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
  try {const s=fs.fstatSync(fd);assert(s.isFile()&&s.size<=64e6,'component-reference-file-size-or-type');
    return fs.readFileSync(fd);
  } finally {fs.closeSync(fd);}
};
const rawHash=bytes=>createHash('sha256').update(bytes).digest('hex');
const text=bytes=>{const value=bytes.toString('utf8');assert(Buffer.from(value).equals(bytes),'component-reference-utf8');return value;};

// This first slice is the literal subset of ComponentRef: id, props, text.
// It never treats null as omission, false as missing, or an unknown prop as a default.
export function selectReference(reference,profile,allowText=false){
  fields(reference,['id','props','text']);
  assert.equal(reference.id,profile.component.id,'component-reference-member-mismatch');
  if(Object.hasOwn(reference,'props'))fields(reference.props,Object.keys(reference.props??{}));
  if(Object.hasOwn(reference,'text'))assert.equal(typeof reference.text,'string','component-reference-text');
  const axes=profile.appearance.axes??[],properties=profile.appearance.props??[],declarations=new Map();
  for(const d of [...axes,...properties]){
    assert(typeof d.prop==='string'&&!declarations.has(d.prop),'component-reference-ambiguous-prop');declarations.set(d.prop,d);
  }
  const inputs={...reference.props};
  if(Object.hasOwn(reference,'text')){
    assert(!Object.hasOwn(inputs,'children'),'component-reference-conflicting-text');inputs.children=reference.text;
  }
  for(const [name,value] of Object.entries(inputs)){
    const declaration=declarations.get(name);assert(declaration,'component-reference-unknown-prop: '+name);
    assert(['string','boolean'].includes(typeof value),'component-reference-literal-required');
    assert(!(typeof value==='string'&&/^\{.+\}$/.test(value)&&name!=='children'&&declaration.type!=='text'),'component-reference-mapping-not-supported');
    if(axes.includes(declaration))assert(declaration.values.some(v=>v.code===value),'component-reference-enum-value');
    else assert(typeof value===(declaration.type==='text'?'string':declaration.type==='boolean'?'boolean':'unsupported'),'component-reference-prop-type');
  }
  const selection=Object.create(null);
  for(const a of axes){
    assert(a.values.length&&new Set(a.values.map(v=>v.code)).size===a.values.length&&new Set(a.values.map(v=>v.figma)).size===a.values.length,'component-reference-ambiguous-axis');
    const code=Object.hasOwn(inputs,a.prop)?inputs[a.prop]:Object.hasOwn(profile.capture.props??{},a.prop)?profile.capture.props[a.prop]:a.default;
    const v=a.values.find(v=>v.code===code);assert(v,'component-reference-default-unmapped');selection[a.name]=v.figma;
  }
  const variants=profile.appearance.variants.filter(v=>canonical(v.axes)===canonical(selection));
  assert.equal(variants.length,1,'component-reference-variant-ambiguous');const variant=variants[0];
  const effective={...profile.capture.props,...variant.props};
  assert(Object.keys(effective).every(name=>Object.hasOwn(inputs,name)),'component-reference-captured-input-must-be-explicit');
  let textOverride;
  for(const [name,value] of Object.entries(inputs)){
    if(allowText&&(name==='children'?Object.hasOwn(reference,'text'):declarations.get(name)?.type==='text')&&Object.hasOwn(effective,name)&&effective[name]!==value){assert(!textOverride,'component-reference-multiple-text-overrides');textOverride=textReferencePart(profile,name);effective[name]=value;}
    assert(Object.hasOwn(effective,name)&&effective[name]===value,'component-reference-uncaptured-input: '+name);
  }
  return {key:variant.key,axes:variant.axes,inputs:effective,reference,...(textOverride?{textOverride}:{})};
}

export function validateReferences(member,members){
  const references=member.references===undefined?{}:member.references;fields(references,object(references)?Object.keys(references):[]);
  for(const [part,reference] of Object.entries(references)){
    const declaration=member.profile.appearance.parts[part];
    assert(part!=='root'&&declaration?.kind==='frame'&&!declaration.assetContainer&&!declaration.fieldBox&&!declaration.presentWhen,'component-reference-part');
    assert(!Object.hasOwn(member.profile.instances,part),'component-reference-svg-overlap');
    assert(!Object.values(member.profile.appearance.parts).some(p=>p.parent===part),'component-reference-owned-descendants');
    const child=members.find(m=>m.id===reference.id);
    assert(child&&member.requires.includes(child.id),'component-reference-prerequisite-required');
    assert.equal(child.profile.figma.fileKey,member.profile.figma.fileKey,'component-reference-file-mismatch');
    assert.equal(child.profile.figma.page,member.profile.figma.page,'component-reference-page-mismatch');
    assert.equal(child.profile.system.id,member.profile.system.id,'component-reference-system-mismatch');
    referenceSelections(reference,child.profile,member.profile,selectReference);
  }
  return references;
}

// accepted() is supplied only by the coordinator's existing receipt validator.
// Callers supply member IDs, never arbitrary session paths or native node IDs.
export function resolveReferences({root,directory,registration,memberId,runtime,accepted}){
  assert.equal(fs.realpathSync(directory),directory,'component-reference-library-path');
  assert(directory.startsWith(root+path.sep),'component-reference-library-outside-root');
  const members=(registration.referencePlan??registration.plan).members,parent=members.find(m=>m.id===memberId);assert(parent,'component-reference-parent');
  const references=validateReferences(parent,members),pins=new Map(),children=Object.create(null),resolving=new Set();
  const pin=(file,expected)=>{const bytes=read(file),sha256=rawHash(bytes);if(expected)assert.equal(sha256,expected,'component-reference-artifact-changed');
    assert(!pins.has(file)||pins.get(file).sha256===sha256,'component-reference-conflicting-pin');pins.set(file,{file,sha256});return bytes;};
  const child=id=>{
    if(children[id])return children[id];assert(!resolving.has(id),'component-reference-cycle');resolving.add(id);
    const m=members.find(m=>m.id===id);assert(m,'component-reference-unknown-member');
    const receipt=accepted(id),session=path.join(directory,id);
    assert.equal(fs.realpathSync(session),session,'component-reference-session-path');
    for(const p of receipt.files)pin(p.file,p.sha256);
    const state=JSON.parse(text(pin(path.join(session,'session.json'))));
    assert(state.stage==='ready'&&state.root===root&&canonical(state.profile)===canonical(m.profile),'component-reference-child-not-ready');
    assert.equal(canonical(state.native),canonical(receipt.native),'component-reference-native-receipt');
    const contract=state.bundle.components[state.bundle.root],source=contract.appearance.sources.code;
    assert.equal(state.bundle.root,id,'component-reference-child-root');
    assert(/^[a-f0-9]{64}$/.test(source.previewSha256??''),'component-reference-preview-unpinned');
    assert.equal(source.pairing.sha256,hash(state.profile),'component-reference-profile-changed');
    const name=state.captureDirectory??'capture';assert(/^(capture|source-review-[a-f0-9-]+)$/.test(name),'component-reference-capture-directory');
    const capture=JSON.parse(text(pin(path.join(session,name,'capture.json'))));
    assert.equal(hash(capture),source.sha256,'component-reference-capture-changed');text(pin(path.join(session,name,'preview.html'),source.previewSha256));
    assert.equal(new Set(state.native.variants.map(v=>v.key)).size,state.native.variants.length,'component-reference-duplicate-native-key');
    assert.equal(new Set(state.native.variants.map(v=>v.id)).size,state.native.variants.length,'component-reference-duplicate-native-id');
    assert.deepEqual(state.native.variants.map(v=>v.key).sort(),m.profile.appearance.variants.map(v=>v.key).sort(),'component-reference-native-domain');
    const closure=[...Object.values(validateReferences(m,members)).map(r=>r.id),...Object.values(m.callerContexts??{}).flat().map(d=>d.member)];for(const dep of new Set(closure))child(dep);
    const result={profile:m.profile,contractRevision:contract.revision,systemRevision:state.bundle.system.revision,fileKey:m.profile.figma.fileKey,page:m.profile.figma.page,
      setId:state.native.parent.id,board:state.native.board,variants:state.native.variants,captureSha256:source.sha256,closure:[...new Set(closure)].sort()};
    children[id]=result;resolving.delete(id);return result;
  };
  const choices=Object.fromEntries(Object.entries(references).map(([part,r])=>[part,{member:r.id,...referenceSelections(r,child(r.id).profile,parent.profile,selectReference)}]));
  const bind=(c,s)=>{const native=c.variants.find(v=>v.key===s.key);assert(native&&canonical(native.axes)===canonical(s.axes),'component-reference-native-selection');return {member:c.profile.component.id,mainId:native.id,setId:c.setId,...s};};
  const callerContext=parent.profile.capture.storyOwnership&&parent.callerContexts?resolveCallerContexts({config:{root,session:directory.slice(0,-8)},registration,memberId,runtime,accepted}):undefined;
  if(callerContext){assert(!registration.sourceEpoch,'caller-context-refresh-not-supported');for(const d of Object.values(parent.callerContexts).flat())child(d.member);}
  const group=key=>({
    ...Object.fromEntries(Object.entries(choices).map(([part,c])=>[part,bind(children[c.member],c.variants?c.variants[key]:c.fixed)])),
    ...Object.fromEntries((callerContext?parent.callerContexts[key]:[]).map(d=>{
      const c=children[d.member],v=c.variants.find(v=>v.key===d.variant);
      assert(v,'caller-context-native-variant');
      // A committed path and explicit accepted target replace scalar inputs, not the caller AST.
      return [d.part,{member:d.member,mainId:v.id,setId:c.setId,key:v.key,axes:v.axes,callerContext:{path:d.path}}];
    })),
  });
  const bindings=callerContext||Object.values(choices).some(c=>c.variants)?{variantBindings:Object.fromEntries(parent.profile.appearance.variants.map(v=>[v.key,group(v.key)]))}:{bindings:group()};
  if(callerContext)for(const p of callerContext.pins)pin(p.file,p.sha256);
  for(const [file,sha256] of Object.entries(runtime))pin(file,sha256);
  // Re-read all physical pins after collecting the closure; reject concurrent edits.
  for(const p of pins.values())assert.equal(rawHash(read(p.file)),p.sha256,'component-reference-changed-during-resolution');
  const body={version:1,root,directory,...(registration.baselines?.[memberId]?{predecessor:hash(registration.baselines[memberId])}:{}),registrationDigest:registration.digest,...(registration.sourceEpoch?{sourceEpoch:registration.sourceEpoch}:{}),parent:memberId,parentProfileSha256:hash(parent.profile),...bindings,children,pins:[...pins.values()].sort((a,b)=>a.file.localeCompare(b.file))};
  if(callerContext)body.callerContext=callerContext;
  return {digest:hash(body),...body,scope:'Saved accepted dependency bindings; live native ownership and source occurrence still require validation before dispatch.'};
}

export function verifyReferences(saved,args){
  const current=resolveReferences(args);
  assert.equal(canonical(saved),canonical(current),'component-reference-resolution-changed');
  return current;
}

export function saveReferences(directory,resolution){
  assert.equal(fs.realpathSync(directory),directory,'component-reference-library-path');
  if(resolution.callerContext)saveCallerContexts(directory,resolution.callerContext);
  const file=path.join(directory,'.references-'+resolution.parent+'-'+resolution.digest+'.json'),bytes=canonical(resolution);
  if(fs.existsSync(file))assert.equal(text(read(file)),bytes,'component-reference-receipt-changed');
  else {const temporary=file+'.'+randomUUID()+'.tmp';try{
    fs.writeFileSync(temporary,bytes,{flag:'wx',mode:0o600});assert.equal(fs.realpathSync(directory),directory,'component-reference-library-path');
    try{fs.linkSync(temporary,file);}catch(error){if(error.code!=='EEXIST')throw error;assert.equal(text(read(file)),bytes,'component-reference-receipt-changed');}
  }finally{fs.rmSync(temporary,{force:true});}}
  return file;
}
