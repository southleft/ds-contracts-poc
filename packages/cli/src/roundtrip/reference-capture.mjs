import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {canonical,hash,contractFromCapture} from './surface.mjs';
import {referenceGroups} from './reference-selection.mjs';
import {referenceTextValue} from './reference-text.mjs';
import {inspectBareText,compareBareSamples} from './reference-bare-text.mjs';
import {readCallerContext} from '../mcp/caller-context.mjs';
import {callerCodec,callerWitness,validateCallerWitness} from './caller-tree.mjs';
const sum=bytes=>createHash('sha256').update(bytes).digest('hex');
const read=file=>{assert.equal(fs.realpathSync(file),file,'reference-path-changed');const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
  try{const s=fs.fstatSync(fd);assert(s.isFile()&&s.size<=64e6,'reference-file-size-or-type');return fs.readFileSync(fd);}finally{fs.closeSync(fd);}};
const parse=bytes=>{const text=bytes.toString('utf8');assert(Buffer.from(text).equals(bytes),'reference-utf8');return JSON.parse(text);};
const freeze=value=>{if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}return value;};

export function checkReferenceSession(dir,epoch){assert.equal(path.resolve(dir),path.join(epoch.resolution.directory,epoch.resolution.parent),'reference-refresh-session-changed');assert.equal(fs.realpathSync(dir),path.resolve(dir),'reference-refresh-session-changed');}

export function checkReferencePaintTransition(before,after){
  const oldGroups=before.variantBindings??{'*':before.bindings},groups=after.variantBindings??{'*':after.bindings};
  assert.equal(Boolean(before.variantBindings),Boolean(after.variantBindings),'reference-selection-kind-changed');
  assert.equal(canonical(oldGroups),canonical(groups),'reference-selection-changed');
  assert.equal(canonical(Object.keys(before.children).sort()),canonical(Object.keys(after.children).sort()),'reference-closure-changed');
  for(const [id,old]of Object.entries(before.children))for(const field of ['profile','closure','fileKey','page','setId','board'])assert.equal(canonical(old[field]),canonical(after.children[id][field]),'reference-closure-identity: '+id+'.'+field);
  const nonpaint=v=>{const copy=structuredClone(v);for(const p of Object.values(copy.parts??{}))for(const field of ['fill','stroke','color'])delete p.styles[field];return copy;};
  for(const [id,old]of Object.entries(before.children))assert.equal(canonical(old.variants.map(nonpaint)),canonical(after.children[id].variants.map(nonpaint)),'reference-child-nonpaint-changed: '+id);
  for(const b of Object.values(groups).flatMap(g=>Object.values(g))){const old=before.children[b.member].variants.find(v=>v.key===b.key),next=after.children[b.member].variants.find(v=>v.key===b.key);assert(old&&next,'reference-selected-variant-missing');assert.equal(canonical(nonpaint(old)),canonical(nonpaint(next)),'reference-child-nonpaint-changed');}
}

// Reconstruct through the actual coordinator. A caller-supplied digest is not authentication.
export const readReferenceEpoch=(file,P,root,cli=process.argv[1])=>readEpoch(file,P,root,cli);
async function readEpoch(file,P,root,cli,inherited){
  cli=fs.realpathSync(cli); // npm's public .bin entry is a symlink to the installed runtime.
  file=path.resolve(file);const bytes=read(file),R=parse(bytes);
  if(inherited){inherited.verify();assert.equal(R.parent,inherited.member,'reference-inherited-member');assert(inherited.read(file).equals(bytes),'reference-inherited-receipt');}
  assert.equal(R.root,root,'reference-root');assert.equal(R.parent,P.component.id,'reference-parent');assert.equal(R.parentProfileSha256,hash(P),'reference-parent-profile');
  assert(typeof R.directory==='string'&&R.directory.startsWith(root+path.sep)&&R.directory.endsWith('.library'),'reference-library-directory');
  assert.equal(file,path.join(R.directory,`.references-${R.parent}-${R.digest}.json`),'reference-receipt-path');
  const {readLibraryRegistration}=await import('../mcp/library.mjs'),{createLibraryExecution,runtimePins}=await import('../mcp/library-execution.mjs'),{verifyReferences}=await import('../mcp/component-references.mjs');
  const config={root,session:R.directory.slice(0,-8),cli};config.runtime=Object.keys(runtimePins(config));
  const original=()=>readLibraryRegistration(config,R.sourceEpoch?.registrationDigest??R.registrationDigest);
  const {readSyncRegistration}=await import('../mcp/library-sync.mjs');
  if(R.sourceEpoch)assert.deepEqual(Object.keys(R.sourceEpoch).sort(),['operation','registrationDigest'],'reference-source-epoch-fields');
  const registration=()=>R.sourceEpoch?readSyncRegistration(config,original(),R.sourceEpoch.operation,R.registrationDigest,inherited):original();
  const execution=createLibraryExecution(config,registration,()=>{throw Error('reference-capture-must-not-dispatch');},undefined,R.sourceEpoch?{key:'sync-'+R.sourceEpoch.operation,sync:true}:{});
  try{execution.status();verifyReferences(R,{root,directory:R.directory,registration:registration(),memberId:R.parent,runtime:runtimePins(config),accepted:id=>execution.accepted(id)});}
  finally{await execution.close();}
  assert(read(file).equals(bytes),'reference-receipt-changed');
  const pins=new Map(R.pins.map(p=>[p.file,p.sha256]));pins.set(file,sum(bytes));
  const registrationFile=path.join(R.directory,'library.json'),registrationBytes=read(registrationFile),saved=parse(registrationBytes);
  assert.equal(canonical(saved),canonical(original()),'reference-registration-changed');pins.set(registrationFile,sum(registrationBytes));
  for(const member of saved.plan.members){const f=path.join(R.directory,member.id+'.json'),b=read(f);assert.equal(canonical(parse(b)),canonical(member.profile),'reference-member-profile-changed');pins.set(f,sum(b));}
  for(const p of registration().plan.members.find(m=>m.id===R.parent).inspection.registrationFiles){assert.equal(p.file,p.resolvedFile,'reference-parent-input-path');assert(!pins.has(p.file)||pins.get(p.file)===p.sha256,'reference-parent-input-conflict');pins.set(p.file,p.sha256);}
  const readOnly=Boolean(inherited),previous=readOnly?undefined:registration().baselines?.[R.parent];
  if(previous){const prior=previous.state.bundle.references;assert.equal(prior.sourceEpoch?.registrationDigest??prior.registrationDigest,R.sourceEpoch?.registrationDigest??R.registrationDigest,'reference-predecessor-registration');assert.equal(previous.state.reference.digest,prior.digest,'reference-predecessor-binding');assert.equal(hash(previous),R.predecessor,'reference-predecessor-changed');assert.equal(canonical(previous.state.profile),canonical(P),'reference-predecessor-profile');assert.equal(previous.state.root,root,'reference-predecessor-root');checkReferencePaintTransition(previous.state.bundle.references,R);for(const p of previous.artifacts){assert(!pins.has(p.file)||pins.get(p.file)===p.sha256,'reference-predecessor-pin-conflict');pins.set(p.file,p.sha256);}}
  const pinned=file=>{assert(pins.has(file),'reference-input-unpinned');const b=read(file);assert.equal(sum(b),pins.get(file),'reference-input-changed: '+file);return b;};
  let callerEpoch;
  if(R.callerContext){
    assert(P.capture.storyOwnership==='declared-parts'&&P.capture.callerTree,'caller-context-native-ownership');
    callerEpoch=await readCallerContext(path.join(R.directory,`.caller-context-${R.parent}-${R.callerContext.digest}.json`),P,root,cli,path.join(R.directory,R.parent),inherited);assert.equal(canonical(callerEpoch.resolution),canonical(R.callerContext),'caller-context-reference-epoch');
  }
  assert(Boolean(P.capture.callerTree&&P.capture.storyOwnership)===Boolean(callerEpoch),'caller-context-native-marker');
  const sealed=canonical(R),verify=()=>{inherited?.verify();if(inherited)assert(inherited.read(file).equals(bytes),'reference-inherited-receipt');assert.equal(canonical(R),sealed,'reference-epoch-mutated');callerEpoch?.verify();if(R.sourceEpoch)registration();for(const f of pins.keys())pinned(f);};verify();
  const groups=referenceGroups(R,P.appearance.variants),variantChildren=Object.create(null),nativeChildren=Object.create(null);
  for(const [key,bindings]of Object.entries(groups)){const children=variantChildren[key]=Object.create(null);
  for(const [part,binding]of Object.entries(bindings)){
    const child=R.children[binding.member];assert((!child.closure.length||binding.callerContext&&callerEpoch)&&!child.profile.component.behaviorContract,'reference-child-context-not-supported');
    const state=parse(pinned(path.join(R.directory,binding.member,'session.json')));
    if(!nativeChildren[binding.member]){
      const authority={...(inherited??{consumer:R.parent,root:binding.member,currentDigest:R.registrationDigest}),member:binding.member,verify,read:pinned};
      const nested=state.reference?await readEpoch(state.reference.file,state.profile,root,cli,authority):undefined;
      if(nested)checkReferenceCapture(state,path.join(R.directory,binding.member),nested);
      nativeChildren[binding.member]={bundle:state.bundle,profile:state.profile,native:state.native,...(nested?{referenceEpoch:nested}:{})};
    }
    const captured=parse(pinned(path.join(R.directory,binding.member,state.captureDirectory??'capture','capture.json')));
    assert.equal(hash(captured),child.captureSha256,'reference-capture-changed');
    const matches=captured.variants.filter(v=>v.key===binding.key);assert.equal(matches.length,1,'reference-capture-variant');
    const profile=structuredClone(child.profile),selector=profile.appearance.parts.root.selector,occurrence=P.appearance.parts[part].selector;
    for(const p of Object.values(profile.appearance.parts)){
      assert(p.selector===selector||p.selector.startsWith(selector+' ')||p.selector.startsWith(selector+'>'),'reference-selector-not-rooted');
      p.selector=occurrence+p.selector.slice(selector.length);
    }
    const source=path.resolve(root,child.profile.source);pinned(source);
    children[part]={member:binding.member,selector:occurrence,...(binding.callerContext?{callerContext:binding.callerContext}:{inputs:binding.inputs}),profile,expected:matches[0],assets:captured.assets,variant:child.profile.appearance.variants.find(v=>v.key===binding.key),source,export:child.profile.component.export,...(binding.textOverride?{textOverride:binding.textOverride,originalProfile:child.profile,html:pinned(path.join(R.directory,binding.member,state.captureDirectory??'capture','preview.html')).toString('utf8')}:{})};
  }assert(Object.keys(children).length,'reference-empty-epoch');}
  verify();return {file,callerEpoch,readOnly,...(P.capture?.storyOwnership?{storyOwnership:P.capture.storyOwnership}:{}),previous:freeze(previous),resolution:freeze(R),...(groups['*']?{children:freeze(variantChildren['*'])}:{variantChildren:freeze(variantChildren)}),nativeChildren:freeze(nativeChildren),verify};
}

export async function sampleReferenceContext(page,epoch,observe,key,clock){
  epoch.verify();const children=epoch.variantChildren?epoch.variantChildren[key]:epoch.children;assert(children,'reference-parent-variant-missing');
  const occurrences=await page.evaluate(k=>window.__dsInspectReferences(k),key),contexts=Object.create(null);
  for(const [part,child] of Object.entries(children)){
    if(child.callerContext){assert(epoch.callerEpoch,'caller-context-proof-required');continue;}
    await page.evaluate(({selector,profile})=>{
      const roots=document.querySelectorAll(selector);if(roots.length!==1)throw Error('reference-occurrence-root');
      for(const p of Object.values(profile.appearance.parts))for(const n of document.querySelectorAll(p.selector))if(!roots[0].contains(n))throw Error('reference-selector-escaped');
    },child);
    let expected=child.expected,bare;
    const isBare=child.textOverride&&child.originalProfile.appearance.parts[child.textOverride].textNode!==true;
    const sample=(p,P)=>p.evaluate(`(()=>{const args=JSON.parse(${JSON.stringify(JSON.stringify({P,variant:child.variant}))});const witness=(${inspectBareText.toString()})(args.P.appearance.parts.root.selector,args.P.appearance.parts[${JSON.stringify(child.textOverride)}].selector);return {...(${observe.toString()})(args),witness};})()`);
    if(child.textOverride){
      const independent=await page.context().newPage();try{
        await independent.clock.setFixedTime(new Date(clock));await independent.setContent(child.html);await independent.addScriptTag({content:'window.__name=(f)=>f;'});
        if(isBare){await independent.evaluate(async p=>{await document.fonts.ready;window.render(p);},{...child.originalProfile.capture.props,...child.variant.props});await independent.waitForTimeout(100);bare=await sample(independent,child.originalProfile);assert.equal(canonical(bare.parts),canonical(child.expected.parts),'reference-text-baseline-changed');}
        await independent.evaluate(async p=>{await document.fonts.load('600 14px '+JSON.stringify(p.family));window.render(p.inputs);},{family:child.originalProfile.capture.font.family,inputs:child.inputs});await independent.waitForTimeout(100);
        expected=isBare?await sample(independent,child.originalProfile):await independent.evaluate(observe,{P:child.originalProfile,variant:child.variant});
        for(const [id,asset]of Object.entries(expected.assets))assert.equal(canonical(asset),canonical(child.assets[id]),'reference-source-asset-changed');
        const normalize=v=>{const copy=structuredClone(v);delete copy[child.textOverride].styles.text;delete copy[child.textOverride].styles.width;return copy;};
        assert.equal(expected.parts[child.textOverride].styles.text,referenceTextValue(child.originalProfile,child),'reference-text-not-observed');
        if(isBare)compareBareSamples(bare,expected,child.textOverride,canonical);else assert.equal(canonical(normalize(expected.parts)),canonical(normalize(child.expected.parts)),'reference-text-changed-other-fields');contexts[part]={inputs:child.inputs,parts:expected.parts,previewSha256:sum(Buffer.from(child.html))};
      }finally{await independent.close();}
    }
    const actual=isBare?await sample(page,child.profile):await page.evaluate(observe,{P:child.profile,variant:child.variant});
    if(isBare){compareBareSamples(expected,actual,child.textOverride,canonical);contexts[part].sizing={baseline:bare.witness,override:expected.witness,occurrence:actual.witness};}
    assert.equal(canonical(actual.parts),canonical(expected.parts),'reference-source-context-changed');
    for(const [id,asset]of Object.entries(actual.assets))assert.equal(canonical(asset),canonical(child.assets[id]),'reference-source-asset-changed');
  }
  epoch.verify();return {epoch:epoch.resolution.digest,occurrences,...(Object.keys(contexts).length?{contexts}:{})};
}

export function checkReferenceCapture(state,dir,epoch){
  if(epoch.previous)checkReferenceSession(dir,epoch);epoch.verify();assert.equal(state.reference.digest,epoch.resolution.digest,'reference-session-epoch');
  if(state.stage==='reference-starting'){assert(!state.bundle&&!state.inputs&&!state.native&&!state.captureDirectory,'reference-starting-has-capture');return;}
  assert(['reference-captured','awaiting-figma','ready'].includes(state.stage),'reference-session-stage');
  assert.equal(canonical(state.bundle.references),canonical(epoch.resolution),'reference-bundle-epoch');
  if(state.native)verifyNativeReferences(state.bundle,state.native,epoch);
  const name=state.captureDirectory??'capture';assert(/^(capture|source-review-[a-f0-9-]+)$/.test(name),'reference-capture-directory');const out=path.join(dir,name);
  const capture=parse(read(path.join(out,'capture.json'))),bundle=parse(read(path.join(out,'bundle.json')));
  assert.equal(canonical(bundle),canonical(state.bundle),'reference-bundle-changed');
  assert.equal(hash(capture),bundle.components[bundle.root].appearance.sources.code.sha256,'reference-capture-changed');
  assert.equal(sum(read(path.join(out,'preview.html'))),bundle.components[bundle.root].appearance.sources.code.previewSha256,'reference-preview-changed');
  assert.equal(canonical(state.inputs),canonical(parse(read(path.join(out,'source-inputs.json')))),'reference-capture-inputs-changed');
  assert(capture.variants.length&&capture.variants.every(v=>v.references?.epoch===state.reference.digest),'reference-capture-epoch');
  assert(Boolean(capture.callerContext)===Boolean(epoch.callerEpoch),'caller-context-capture-marker');
  if(epoch.callerEpoch){const R=epoch.callerEpoch.resolution;assert(bundle.components[bundle.root].appearance.sources.code.storybook?.callerTree===1&&capture.callerContext===R.digest&&capture.callerTree?.version===1&&capture.callerTree.witnessSha256===hash(callerCodec.toString()+callerWitness.toString())&&capture.callerTree.environmentSha256===hash(parse(read(path.join(out,'environment.json')))),'caller-context-capture-binding');
    for(const v of capture.variants){
      validateCallerWitness(v.callerTree,new Map([[state.profile.component.id,true],...Object.keys(state.profile.capture.callerTree.exports).map(id=>[id,true])]));
      assert(v.callerTree.occurrences[0].tree.member===state.profile.component.id,'caller-tree-root');
      assert(v.callerContext?.epoch===R.digest&&v.callerContext.comparisons.length===R.declarations[v.key].length,'caller-context-comparison-coverage');
      for(const [i,d]of R.declarations[v.key].entries()){
        const c=v.callerContext.comparisons[i];
        assert(c.member===d.member&&c.variant===d.variant&&canonical(c.path)===canonical(d.path)&&c.mainId===R.children[d.member].native.variants.find(v=>v.key===d.variant).id,'caller-context-comparison-target');
      }
    }
  }
  const P=state.profile,source=bundle.components[bundle.root].appearance.sources.code;
  if(P.capture?.storyExport!==undefined||source.storybook?.export!==undefined||epoch.storyOwnership){
    assert(P.capture.storyOwnership==='declared-parts'&&source.storybook?.ownership===P.capture.storyOwnership&&source.storybook.export===P.capture.storyExport&&epoch.storyOwnership===P.capture.storyOwnership,'story-ownership-marker-changed');
    assert(state.inputs.some(p=>p.file===path.resolve(state.root,P.story)&&p.sha256===source.storybook.indexSha256),'story-input-pin-required');assert.equal(source.pairing?.sha256,hash(P),'story-profile-changed');assert.equal(canonical(parse(read(path.join(out,'profile.json')))),canonical(P),'story-profile-changed');
    assert.equal(canonical(bundle.components[bundle.root].appearance),canonical(contractFromCapture(P.appearance,capture,source)),'story-appearance-changed');
    const groups=referenceGroups(epoch.resolution,P.appearance.variants),keys=Object.keys(P.appearance.parts).sort();
    assert.equal(canonical(capture.variants.map(v=>v.key)),canonical(P.appearance.variants.map(v=>v.key)),'story-variant-coverage');
    for(const v of capture.variants){assert.equal(canonical(v.ownership?.parts?.slice().sort()),canonical(keys),'story-part-coverage');assert.equal(canonical(v.ownership?.borrowed?.slice().sort()),canonical(Object.keys(groups[v.key]??groups['*']).sort()),'story-reference-coverage');}
  }
  for(const p of state.inputs)assert.equal(sum(read(p.file)),p.sha256,'reference-source-changed');
}

export function verifyNativeReferences(bundle,native,epoch){
  const groups=referenceGroups(epoch.resolution,bundle.components[bundle.root].appearance.variants);
  epoch.verify();
  const expected=Object.fromEntries(bundle.components[bundle.root].appearance.variants.map(v=>{
    const found=native.variants.find(n=>n.key===v.key);assert(found,'reference-native-variant-missing');
    return [v.key,Object.fromEntries(Object.entries(epoch.resolution.variantBindings?groups[v.key]:groups['*']).map(([part,b])=>{
      const id=found.parts[part]?.id;assert(typeof id==='string'&&id&&id!==b.mainId,'reference-native-instance-id');
      return [part,{id,main:b.mainId,member:b.member,key:b.key,...(b.callerContext?{callerContext:b.callerContext}:{inputs:b.inputs})}];
    }))];
  }));
  assert.equal(canonical(native.references),canonical(expected),'reference-native-binding-changed');epoch.verify();
}

// Native admission consumes the persisted, pinned reference capture, never a caller's marker alone.
export function verifyStoryBundle(bundle,epoch){
  assert(epoch?.storyOwnership==='declared-parts','story-native-ownership-required');
  const dir=path.join(epoch.resolution.directory,epoch.resolution.parent),state=parse(read(path.join(dir,'session.json')));
  assert(['reference-captured','awaiting-figma','ready'].includes(state.stage),'story-native-capture-required');checkReferenceCapture(state,dir,epoch);assert.equal(canonical(bundle),canonical(state.bundle),'story-native-bundle-changed');
  assert(Object.entries(bundle.components).every(([id,c])=>c.appearance?.sources?.code?.storybook?.export===undefined||id===bundle.root),'story-native-child-ownership-required');
}
