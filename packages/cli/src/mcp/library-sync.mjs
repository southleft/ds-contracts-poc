import fs from 'node:fs';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {canonical} from './library-plan.mjs';
const assert=(v,m)=>{if(!v)throw Error(m);},hash=b=>createHash('sha256').update(b).digest('hex');
const read=file=>{const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);try{const s=fs.fstatSync(fd);assert(s.isFile()&&s.size<=64e6,'library-sync-input-size-or-type');return fs.readFileSync(fd);}finally{fs.closeSync(fd);}};
const json=file=>JSON.parse(read(file));
const save=(file,value)=>{const tmp=file+'.'+randomUUID();try{fs.writeFileSync(tmp,canonical(value),{flag:'wx',mode:0o600});fs.renameSync(tmp,file);}finally{fs.rmSync(tmp,{force:true});}};
export function planEpoch(registration,baseline,current){
 const {plan,digest:registrationDigest}=registration,unique=new Map();
 for(const member of plan.members)for(const input of member.inspection.registrationFiles){const existing=unique.get(input.file);assert(!existing||existing.resolvedFile===input.resolvedFile,'conflicting-library-input-path');unique.set(input.file,input);}
 const ordered=[...unique.values()].sort((a,b)=>a.file.localeCompare(b.file));
 assert(canonical(baseline.map(p=>p.file).sort())===canonical(ordered.map(p=>p.file).sort()),'epoch-baseline-coverage');
 assert(canonical(current.map(p=>p.file).sort())===canonical(ordered.map(p=>p.file).sort()),'epoch-current-coverage');
 for(const pins of [ordered,baseline,current]){const physical=new Map();for(const p of pins){assert(!physical.has(p.resolvedFile)||physical.get(p.resolvedFile)===p.sha256,'conflicting-library-physical-input');physical.set(p.resolvedFile,p.sha256);}}
 const before=new Map(baseline.map(p=>[p.file,p])),now=new Map(current.map(p=>[p.file,p]));
 for(const input of ordered)assert(before.get(input.file).resolvedFile===input.resolvedFile&&now.get(input.file).resolvedFile===input.resolvedFile,'epoch-input-path-changed');
 const changes=ordered.filter(p=>before.get(p.file).sha256!==now.get(p.file).sha256).map(p=>({file:p.file,beforeSha256:before.get(p.file).sha256,afterSha256:now.get(p.file).sha256,readers:plan.inputReaders[p.resolvedFile]}));
 assert(changes.length,'library-sync-no-changed-inputs');
 const affected=new Set(changes.flatMap(p=>p.readers)),order=plan.order.filter(id=>affected.has(id));
 assert(order.length,'library-sync-no-affected-members');
 const members=plan.members.map(member=>{return {...member,requires:member.requires.filter(dep=>affected.has(dep)),inspection:{...member.inspection,registrationFiles:member.inspection.registrationFiles.map(p=>now.get(p.file))}};});
 const externalDependencies=Object.fromEntries(order.map(id=>[id,plan.members.find(m=>m.id===id).requires.filter(dep=>!affected.has(dep))]));
 const body={registrationDigest,changes,order,current,externalDependencies,plan:{...plan,order,members}};
 return {digest:hash(canonical(body)),...body};
}
export function createLibrarySync(config,registration,createExecutor){
 const directory=config.session+'.library',file=path.join(directory,'.sync.json'),marker=path.join(directory,'.sync-started');
 const initial=registration(),runtime=Object.fromEntries(config.runtime.map(f=>[f,hash(read(f))])),original=[...new Map(initial.plan.members.flatMap(m=>m.inspection.registrationFiles).map(p=>[p.file,p])).values()];
 let draft,executor,closed=false,epoch=0,busy=false,known=fs.existsSync(file)||fs.existsSync(marker);
 const guard=()=>{assert(!closed&&fs.realpathSync(directory)===directory&&registration().digest===initial.digest,'library-sync-context-changed');for(const [f,h] of Object.entries(runtime))assert(hash(read(f))===h,'library-runtime-changed');};
 const current=()=>{const physical=new Map();return original.map(p=>{assert(fs.realpathSync(p.file)===p.resolvedFile,'library-sync-input-path-changed');if(!physical.has(p.resolvedFile))physical.set(p.resolvedFile,hash(read(p.resolvedFile)));return {...p,sha256:physical.get(p.resolvedFile)};});};
 const load=()=>{guard();assert(!(known||fs.existsSync(marker))||fs.existsSync(file),'library-sync-journal-missing');if(!fs.existsSync(file))return {version:1,binding:initial.digest,runtime,epochs:[]};const s=json(file);assert(read(marker).toString()===initial.digest&&s.version===1&&s.binding===initial.digest&&canonical(s.runtime)===canonical(runtime)&&Array.isArray(s.epochs),'library-sync-journal-changed');const seen=new Set();for(const e of s.epochs){assert(/^[a-z0-9][a-z0-9-]{0,63}$/.test(e.operation)&&!seen.has(e.operation)&&typeof e.complete==='boolean'&&e.review.operation===e.operation&&e.digest===hash(canonical(e.review)),'library-sync-epoch-changed');seen.add(e.operation);}return s;};
 const persist=s=>{guard();if(!fs.existsSync(marker))fs.writeFileSync(marker,initial.digest,{flag:'wx',mode:0o600});save(file,s);known=true;};
 const pinned=e=>{guard();assert(canonical(current())===canonical(e.review.current),'library-sync-inputs-changed: restore the reviewed inputs before retry');for(const p of [...e.review.dependencyPins,...e.review.extraPins])assert(fs.realpathSync(p.file)===(p.resolvedFile??p.file)&&hash(read(p.file))===p.sha256,'library-sync-external-prerequisite-changed');};
 const ready=()=>{
  const prepared=json(path.join(directory,'.execution.json')),extra=new Map();
  for(const m of initial.plan.members){const pending=path.join(directory,m.id,'mcp-operation.json');assert(!fs.existsSync(pending)||json(pending).phase==='complete','library-sync-pending-operation: discard or recover the member operation before reviewing library sync');const s=json(path.join(directory,m.id,'session.json')),native=prepared.members[m.id]?.receipt?.native;assert(s.stage==='ready'&&s.root===config.root&&canonical(s.profile)===canonical(m.profile)&&native&&s.native?.board===native.board&&s.native?.parent?.id===native.parent?.id,'library-sync-ready-members-required');for(const p of s.inputs??[]){if(m.inspection.registrationFiles.some(i=>i.file===p.file)){if(hash(read(p.file))!==p.sha256)assert(Object.values(m.profile.tokens??{}).some(t=>path.resolve(config.root,t.file)===p.file),'library-sync-unsupported-source-edit: use the existing source-review workflow before library sync');continue;}const resolvedFile=fs.realpathSync(p.file);assert(resolvedFile===p.file&&resolvedFile.startsWith(config.root+path.sep)&&hash(read(p.file))===p.sha256,'library-sync-undeclared-input-changed: '+p.file);extra.set(p.file,{...p,resolvedFile});}}return [...extra.values()];
 };
 return {
  async cancel(){epoch++;draft=undefined;await executor?.cancel();},
  async close(){closed=true;epoch++;await executor?.close();},
  incomplete(){return load().epochs.some(e=>!e.complete);},
  cleanupRequired(){return load().epochs.filter(e=>!e.complete).some(e=>Object.values(createExecutor(e,()=>pinned(e)).status().members).some(m=>m.status==='cleanup-required'));},
  status(operation){const s=load(),e=s.epochs.find(e=>e.operation===operation);assert(e,'library-sync-not-started');let changed;try{pinned(e);}catch(error){changed=error.message;}const view=createExecutor(e,()=>pinned(e)).status();return {operation,digest:e.digest,completedAtSavedInputs:e.complete,...view,status:changed?'stale':view.status==='prepared'?'synchronized':view.status,...(changed?{reason:changed}:{}),snapshot:'Saved synchronization receipts. Later canvas edits require a fresh component read.'};},
  review(operation){
   assert(!busy&&typeof operation==='string'&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(operation),'invalid-library-sync-operation');draft=undefined;const s=load(),existing=s.epochs.find(e=>e.operation===operation);
   if(existing)return {status:'library-sync-saved-review',operation,digest:existing.digest,review:existing.review};
   assert(s.epochs.every(e=>e.complete),'library-sync-incomplete: finish the accepted epoch first');const extraPins=ready();
   const baseline=s.epochs.at(-1),planned=planEpoch(initial,baseline?.review.current??original,current()),dependencyPins=[...new Set(Object.values(planned.externalDependencies).flat())].flatMap(id=>createExecutor({operation,digest:planned.digest,review:planned},()=>{}).accepted(id).files),review={...planned,operation,baseline:baseline?.digest??initial.digest,runtime,dependencyPins,extraPins};
   draft={operation,review,digest:hash(canonical(review)),complete:false};return {status:'library-sync-review',operation,digest:draft.digest,changes:review.changes,order:review.order,externalDependencies:review.externalDependencies,next:'Review affected readers, then sync_library with this exact operation and digest.'};
  },
  async advance({operation,digest,retry}){
   assert(!busy,'library-operation-in-progress');busy=true;const started=epoch;
   try{let s=load(),e=s.epochs.find(e=>e.operation===operation);if(!e){assert(draft?.operation===operation&&draft.digest===digest&&s.epochs.every(e=>e.complete),'library-sync-review-required');pinned(draft);ready();e=draft;s.epochs.push(e);persist(s);draft=undefined;}
    assert(e.digest===digest,'library-sync-review-digest-mismatch');pinned(e);executor=createExecutor(e,()=>pinned(e));const result=await executor.advance({retry});pinned(e);assert(epoch===started,'library-sync-cancelled');
    if(result.status==='prepared'&&!e.complete){e.complete=true;persist(s);}return {...result,status:result.status==='prepared'?'synchronized':result.status,operation,digest,completedAtSavedInputs:e.complete};
   }finally{try{await executor?.close();}finally{executor=undefined;busy=false;}}
  },
 };
}
