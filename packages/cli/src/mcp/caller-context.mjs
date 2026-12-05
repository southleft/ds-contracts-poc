import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {randomUUID,createHash} from 'node:crypto';
import {authoredBehavior} from '../roundtrip/authored-behavior.mjs';
import {hash,canonical} from '../roundtrip/surface.mjs';
const record=v=>v&&typeof v==='object'&&!Array.isArray(v);
const fields=(v,keys)=>assert(record(v)&&canonical(Object.keys(v).sort())===canonical(keys.toSorted()),'caller-context-fields');
export function validateCallerContexts(member,members){
 const groups=member.callerContexts;
 if(groups===undefined)return;
 const P=member.profile;
 const owned=P.capture.storyOwnership==='declared-parts';
 assert(P.capture.callerTree&&(owned||!P.capture.storyOwnership&&!Object.keys(member.references??{}).length),'caller-context-source-only');
 fields(groups,P.appearance.variants.map(v=>v.key));
 let coverage;
 for(const entries of Object.values(groups)){
  assert(Array.isArray(entries)&&entries.length>0&&entries.length<=128,'caller-context-count');
 const paths=[];
  const parts=[];
  for(const d of entries){fields(d,['path','member','variant','layout',...(owned?['part']:[])]);
 if(owned){const p=Object.hasOwn(P.appearance.parts,d.part)&&P.appearance.parts[d.part];assert(typeof d.part==='string'&&d.part!=='root'&&p?.kind==='frame'&&!p.assetContainer&&!p.fieldBox&&!p.presentWhen&&!Object.hasOwn(member.references??{},d.part)&&!Object.hasOwn(P.instances,d.part)&&!Object.values(P.appearance.parts).some(p=>p.parent===d.part)&&!parts.includes(d.part),'caller-context-owned-part');parts.push(d.part);}
 assert(Array.isArray(d.path)&&d.path.length>1&&d.path.length<=32&&d.path[0]===0&&d.path.every(n=>Number.isSafeInteger(n)&&n>=0),'caller-context-path');
 assert(!paths.some(p=>p.every((n,i)=>d.path[i]===n)||d.path.every((n,i)=>p[i]===n)),'caller-context-overlapping-path');paths.push(d.path);
   const child=members.find(m=>m.id===d.member),exp=P.capture.callerTree.exports[d.member];
 assert(child&&member.requires.includes(d.member)&&exp?.source===child.profile.source&&exp.export===child.profile.component.export&&(!child.profile.component.behaviorContract||!owned),'caller-context-child');
 if(owned)assert(child.profile.figma.fileKey===P.figma.fileKey&&child.profile.figma.page===P.figma.page&&child.profile.system.id===P.system.id,'caller-context-native-domain');
 assert(child.profile.appearance.variants.filter(v=>v.key===d.variant).length===1,'caller-context-variant');
   assert(Array.isArray(d.layout)&&d.layout.length>0&&new Set(d.layout).size===d.layout.length&&d.layout.every(k=>['display','flexDirection','alignItems','width'].includes(k)),'caller-context-layout');
  }
 if(owned){const next=canonical(parts.sort());if(coverage)assert.equal(next,coverage,'caller-context-part-coverage');coverage=next;}
 }
}
const read=file=>{assert.equal(fs.realpathSync(file),file,'caller-context-path-changed');
 const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);try{const s=fs.fstatSync(fd);
 assert(s.isFile()&&s.size<=64e6,'caller-context-file');
 return fs.readFileSync(fd);}
 finally{fs.closeSync(fd);}};
const rawHash=b=>createHash('sha256').update(b).digest('hex');
const text=b=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b),json=file=>JSON.parse(text(read(file)));
export function resolveCallerContexts({config,registration,memberId,runtime,accepted}){
 const directory=config.session+'.library',members=(registration.referencePlan??registration.plan).members,member=members.find(m=>m.id===memberId);
 assert(member?.callerContexts,'caller-context-required');validateCallerContexts(member,members);
 const pins=new Map(),children=Object.create(null),resolving=new Set();
 const pin=(file,sha256)=>{const b=read(file),digest=rawHash(b);
 if(sha256)assert.equal(digest,sha256,'caller-context-input-changed');
 assert(!pins.has(file)||pins.get(file)===digest,'caller-context-pin-conflict');pins.set(file,digest);
 return b;};
 const child=id=>{if(children[id])return;
 assert(!resolving.has(id),'caller-context-cycle');resolving.add(id);
 const m=members.find(m=>m.id===id),declaration=member.profile.capture.callerTree.exports[id];
 assert(m&&declaration?.source===m.profile.source&&declaration.export===m.profile.component.export&&(!m.profile.component.behaviorContract||!member.profile.capture.storyOwnership),'caller-context-export');
  const receipt=accepted(id);
 for(const p of receipt.files)pin(p.file,p.sha256);
 const session=path.join(directory,id),state=JSON.parse(text(pin(path.join(session,'session.json')))),source=state.bundle.components[id].appearance.sources.code;
  assert(state.stage==='ready'&&state.root===config.root&&canonical(state.profile)===canonical(m.profile)&&canonical(state.native)===canonical(receipt.native),'caller-context-acceptance');
 assert.equal(source.pairing.sha256,hash(m.profile),'caller-context-profile');
  const captureDirectory=state.captureDirectory??'capture';
 assert(/^(capture|source-review-[a-f0-9-]+)$/.test(captureDirectory),'caller-context-capture-directory');
 const captureFile=path.join(session,captureDirectory,'capture.json'),capture=JSON.parse(text(pin(captureFile))),preview=path.join(session,captureDirectory,'preview.html');
 assert.equal(hash(capture),source.sha256,'caller-context-capture');pin(preview,source.previewSha256);
  const closure=[...new Set([...Object.values(m.references??{}).map(r=>r.id),...Object.values(m.callerContexts??{}).flat().map(d=>d.member)])].sort();
 for(const id2 of closure)child(id2);
  let hitArea;const component=state.bundle.components[id];
 if(m.profile.component.behaviorContract){
  assert(authoredBehavior(component)?.semantics.element==='button','caller-context-behavior-not-supported');
  const capsule=component.authoredBehavior,declaration=path.resolve(config.root,m.profile.component.behaviorContract),sourceFile=path.resolve(config.root,m.profile.source);
  assert(capsule.source.path===m.profile.component.behaviorContract&&pins.get(declaration)===capsule.source.sha256&&text(pin(declaration))===capsule.declaration,'caller-context-behavior-source-changed');
  assert(component.behavior.source.path===m.profile.source&&pins.get(sourceFile)===component.behavior.source.sha256,'caller-context-behavior-owner-changed');
  hitArea={minimum:JSON.parse(capsule.declaration).a11y?.minHitArea,declarationSha256:capsule.source.sha256};assert(Number.isFinite(hitArea.minimum)&&hitArea.minimum>0,'caller-context-hit-minimum');
 }
  children[id]={profile:m.profile,native:state.native,captureFile,preview,closure,...(hitArea?{hitArea}:{})};resolving.delete(id);
 };
 for(const d of Object.values(member.callerContexts).flat())child(d.member);
 for(const p of member.inspection.registrationFiles){assert.equal(p.file,p.resolvedFile,'caller-context-parent-path');pin(p.file,p.sha256);}for(const [file,digest]of Object.entries(runtime))pin(file,digest);
 pin(path.join(directory,'library.json'));
 for(const m of members)pin(path.join(directory,m.id+'.json'));
 const body={version:1,root:config.root,directory,parent:memberId,registrationDigest:registration.digest,...(registration.sourceEpoch?{sourceEpoch:registration.sourceEpoch}:{}),parentProfileSha256:hash(member.profile),declarations:member.callerContexts,children,pins:[...pins].sort(([a],[b])=>a.localeCompare(b)).map(([file,sha256])=>({file,sha256}))};
 for(const p of body.pins)assert.equal(rawHash(read(p.file)),p.sha256,'caller-context-concurrent-change');
 return {digest:hash(body),...body};
}
export function saveCallerContexts(directory,value){const file=path.join(directory,`.caller-context-${value.parent}-${value.digest}.json`),bytes=canonical(value);
 if(fs.existsSync(file)){assert.equal(text(read(file)),bytes,'caller-context-saved-change');
 return file;}const tmp=file+'.'+randomUUID();try{fs.writeFileSync(tmp,bytes,{flag:'wx',mode:0o600});fs.linkSync(tmp,file);}
 finally{fs.rmSync(tmp,{force:true});}return file;}
export async function readCallerContext(file,P,root,cli,session,inherited){
 file=path.resolve(file);
 const bytes=read(file),R=JSON.parse(text(bytes));
 if(inherited){inherited.verify();assert.equal(R.parent,inherited.member,'caller-context-inherited-member');assert(inherited.read(file).equals(bytes),'caller-context-inherited-receipt');}
 assert(R.version===1&&R.root===root&&R.parent===P.component.id&&R.parentProfileSha256===hash(P)&&typeof R.directory==='string'&&R.directory.startsWith(root+path.sep)&&R.directory.endsWith('.library'),'caller-context-parent');
 assert.equal(file,path.join(R.directory,`.caller-context-${R.parent}-${R.digest}.json`),'caller-context-file-name');
 assert.equal(session,path.join(R.directory,R.parent),'caller-context-session');
 const checkSession=()=>assert(fs.existsSync(session)&&fs.realpathSync(session)===session,'caller-context-session-path');checkSession();
 const {readLibraryRegistration}=await import('./library.mjs'),{readSyncRegistration}=await import('./library-sync.mjs'),{createLibraryExecution,runtimePins}=await import('./library-execution.mjs'),config={root,session:R.directory.slice(0,-8),cli:fs.realpathSync(cli)};config.runtime=Object.keys(runtimePins(config));
 if(R.sourceEpoch)fields(R.sourceEpoch,['operation','registrationDigest']);
 const original=()=>readLibraryRegistration(config,R.sourceEpoch?.registrationDigest??R.registrationDigest),registration=()=>R.sourceEpoch?readSyncRegistration(config,original(),R.sourceEpoch.operation,R.registrationDigest,inherited):original();
 const execution=createLibraryExecution(config,registration,()=>{throw Error('caller-context-must-not-dispatch');},undefined,R.sourceEpoch?{key:'sync-'+R.sourceEpoch.operation,sync:true}:{});
 try{execution.status();
 assert.equal(canonical(resolveCallerContexts({config,registration:registration(),memberId:R.parent,runtime:runtimePins(config),accepted:id=>execution.accepted(id)})),canonical(R),'caller-context-epoch-changed');}
 finally{await execution.close();}
 const sealed=canonical(R);
 const verify=()=>{inherited?.verify();if(inherited)assert(inherited.read(file).equals(bytes),'caller-context-inherited-receipt');checkSession();if(R.sourceEpoch)registration();assert.equal(canonical(R),sealed,'caller-context-epoch-mutated');assert(read(file).equals(bytes),'caller-context-file-changed');
 for(const p of R.pins)assert.equal(rawHash(read(p.file)),p.sha256,'caller-context-pin-changed');};verify();
 return {resolution:R,verify,read:file=>{assert(R.pins.some(p=>p.file===file),'caller-context-unpinned');verify();
 return text(read(file));}};
}
