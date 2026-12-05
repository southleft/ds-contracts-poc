// Preserve capture ordering for the existing importer; canonicalization is only for identity comparison.
import {reconcileResources} from './generation-resources.mjs';
import fs from 'node:fs';import path from 'node:path';import {spawn} from 'node:child_process';import {createHash,randomUUID} from 'node:crypto';
const assert=(v,m)=>{if(!v)throw Error(m);},digest=b=>createHash('sha256').update(b).digest('hex');
const canonical=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a.localeCompare(b))):x);
const bytes=file=>{const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);try{const s=fs.fstatSync(fd);assert(s.isFile()&&s.size<=64e6,'generation-input-size-or-type');return fs.readFileSync(fd);}finally{fs.closeSync(fd);}};
const json=file=>JSON.parse(bytes(file)),sha=file=>digest(bytes(file));
const save=(file,value)=>{const tmp=file+'.'+randomUUID();try{fs.writeFileSync(tmp,JSON.stringify(value),{flag:'wx',mode:0o600});fs.renameSync(tmp,file);}finally{fs.rmSync(tmp,{force:true});}};
const alive=pid=>{if(!pid)return false;try{process.kill(pid,0);return true;}catch(e){if(e.code==='ESRCH')return false;throw e;}};
export function createGeneration(config,backend){
 const root=fs.realpathSync(config.root),out=path.resolve(config.out),journal=path.join(out,'operation.json');
 assert(out.startsWith(path.resolve(config.session)+path.sep),'generation-output-outside-session');
 const local=file=>{const full=fs.realpathSync(path.resolve(root,file));assert(full.startsWith(root+path.sep),'generation-input-outside-root');return full;};
 const profileFile=fs.realpathSync(path.resolve(root,config.profile)),fontsFile=fs.realpathSync(path.resolve(root,config.fonts)),manifest=json(fontsFile);assert(Array.isArray(manifest.fonts)&&manifest.fonts.length,'generation-fonts-required');
 const declarations=manifest.fonts.flatMap(f=>[f.file,f.license.file]),resolved=declarations.map(local);
 const sourceInputs=config.sourceBinding?.inputs??[];
 const inputFiles=[...sourceInputs.map(p=>p.file),profileFile,fontsFile,...resolved,config.cli,config.dumpScript,config.captureScript,...(config.resourceOwner?[config.resourceOwner]:[])];
 const inputs=Object.fromEntries([...new Set(inputFiles)].map(f=>[f,sha(f)]));
 const identity={...(config.sourceBinding?{sourceBinding:config.sourceBinding}:{}),version:1,root,out,fileKey:config.fileKey,nodeId:config.nodeId,name:config.name,inputs};const binding=digest(canonical(identity));
 let epoch=0,child,drain=Promise.resolve(),busy=false,ownedAttempt;
 const pinned=()=>{for(const p of sourceInputs)assert(fs.realpathSync(p.file)===p.resolvedFile&&sha(p.file)===p.sha256,'generation-source-binding-changed');assert(canonical(declarations.map(local))===canonical(resolved),'generation-input-path-changed');if(fs.existsSync(out))assert(fs.realpathSync(out)===out,'generation-output-path-changed');for(const [file,hash]of Object.entries(inputs))assert(sha(file)===hash,'generation-input-changed: '+file);};
 const artifacts=directory=>{const result=[];for(const entry of fs.readdirSync(directory,{withFileTypes:true})){const f=path.join(directory,entry.name);assert(!entry.isSymbolicLink(),'generation-output-symlink');if(entry.isDirectory())result.push(...artifacts(f));else{assert(entry.isFile(),'generation-output-type');result.push(f);}}return result;};
 const attemptDirectory=state=>{assert(/^attempt-[a-f0-9-]{36}$/.test(state.attempt),'generation-attempt-identity');const dir=path.join(out,state.attempt);assert(fs.realpathSync(dir)===dir,'generation-attempt-path');return dir;};
 const resources=state=>{if(config.resourceOwner&&state.attempt){const r=json(path.join(out,state.attempt,'docker-resources.json'));assert(r.phase==='cleaned'&&!r.creating&&r.ids.length===0,'generation-resource-cleanup-required');}};
 const complete=state=>{resources(state);
  assert(sha(path.join(out,'capture-inputs.json'))===state.captureSha256,'generation-saved-capture-changed');
  const dir=attemptDirectory(state);const generated=path.join(dir,'generated'),r=json(path.join(generated,'result.json'));
  assert(r.check?.status==='pass'&&r.check.counts.pass>0&&['fail','unverified','font-blocked'].every(k=>r.check.counts[k]===0),'generation-check-not-passed');
  assert(typeof r.tarball==='string'&&path.basename(r.tarball)===r.tarball,'generation-package-path');const pkg=path.join(generated,r.tarball);assert(sha(pkg)===r.tarballSha256,'generation-package-changed');
  const source=path.join(dir,'component'),files=artifacts(source);assert(files.length>0,'generation-source-missing');
  const receipt=path.resolve(generated,r.check.receipt);assert(receipt.startsWith(generated+path.sep),'generation-receipt-path');const checked=json(receipt);
  assert(checked.kind==='design-led-clean-consumer-check'&&checked.component===r.component&&checked.fileKey===config.fileKey&&checked.package?.name===config.name&&checked.package.tarballSha256===r.tarballSha256&&checked.verdict?.verdict==='pass'&&canonical(checked.verdict.counts)===canonical(r.check.counts),'generation-receipt-binding');
  const sourceHashes=Object.fromEntries(files.map(f=>[path.relative(source,f).split(path.sep).join('/'),sha(f)]));assert(canonical(sourceHashes)===canonical(checked.generatedSha256),'generation-source-incomplete-or-changed');
  const outputs=Object.fromEntries([...files,pkg,path.join(generated,'result.json'),receipt].map(f=>[path.relative(out,f),sha(f)]));
  if(state.outputs)assert(canonical(outputs)===canonical(state.outputs),'generation-output-changed');
  return {...state,phase:'complete',pid:null,outputs,result:{status:'generated-and-checked',component:r.component,sourceDirectory:source,package:pkg,packageSha256:r.tarballSha256,behavior:r.behavior,receipt:path.join(generated,r.check.receipt),snapshot:'Saved capture for this operation; later canvas edits require a new operation.'}};
 };
 return {
  async cancel(){epoch++;backend.cancel?.();if(child){child.kill('SIGINT');await drain;}if(ownedAttempt&&fs.existsSync(path.join(out,ownedAttempt.attempt,'docker-resources.json')))resources(ownedAttempt);},
  async call({retry=false}={},externalGuard=()=>{}){
   assert(!busy,'generation-in-progress');busy=true;const started=epoch,guard=()=>{externalGuard();assert(epoch===started,'generation-cancelled');pinned();};
   try{
    guard();let state;
    if(fs.existsSync(out)){assert(fs.existsSync(journal),'generation-output-collision');state=json(journal);assert(state.binding===binding&&canonical(state.identity)===canonical(identity),'generation-operation-inputs-changed');}
    else{fs.mkdirSync(out,{recursive:false});state={binding,identity,phase:'capturing',attempt:null,pid:null};save(journal,state);}
    assert(['capturing','captured','generating','complete','refused','interrupted'].includes(state.phase),'generation-state-phase');if(state.attempt!==null)attemptDirectory(state);
    if(state.phase==='complete'){const done=complete(state);guard();return done.result;}
    assert(!alive(state.pid),'generation-prior-child-still-running');if(retry&&config.resourceOwner&&state.attempt)reconcileResources(path.join(out,state.attempt,'docker-resources.json'));resources(state);
    if(['generating','interrupted','refused'].includes(state.phase)){
     if(state.phase==='generating')try{const done=complete(state);guard();save(journal,done);return done.result;}catch(error){if(!retry)throw Error('generation-interrupted; verify the prior child stopped, then retry saved inputs: '+error.message);}
     assert(retry,'generation-retry-required; saved inputs and failed attempt are preserved');
    }
    assert(process.env.FIGMA_TOKEN,'generation-figma-token-required-for-content-checks');
    const execute=async code=>{guard();const r=await backend.execute({fileKey:config.fileKey,code:`if(figma.fileKey!==${JSON.stringify(config.fileKey)})throw Error('wrong-figma-file');const value=await(async()=>{${code}\n})();return {fileKey:figma.fileKey,value};`});guard();assert(r.fileKey===config.fileKey,'generation-wrong-figma-file');return r.value;};
    if(state.phase==='capturing'){
     await backend.ready(config.fileKey);guard();const target=await execute(`const n=await figma.getNodeByIdAsync(${JSON.stringify(config.nodeId)});return n?{id:n.id,name:n.name,type:n.type,remote:n.remote===true,parentType:n.parent?.type}:{missing:true};`);assert(target.id===config.nodeId,'generation-wrong-node');assert(!target.remote&&['COMPONENT_SET','COMPONENT'].includes(target.type)&&!(target.type==='COMPONENT'&&target.parentType==='COMPONENT_SET'),'generation-component-root-required');
     const replace=(s,pattern,value)=>{assert(s.match(pattern)?.length===1,'capture-script-scope-changed');return s.replace(pattern,()=>value);};
     let dump=bytes(config.dumpScript).toString('utf8');dump=replace(dump,/^const TARGET_SET_IDS = \[\];$/gm,'const TARGET_SET_IDS = '+JSON.stringify([config.nodeId])+';');dump=replace(dump,/^const INCLUDE_DEPENDENCIES = false;$/gm,'const INCLUDE_DEPENDENCIES = true;');
     let capture=bytes(config.captureScript).toString('utf8');capture=replace(capture,/^const CAPTURE_SET = '';$/gm,'const CAPTURE_SET = '+JSON.stringify(target.name)+';');capture=replace(capture,/^const CAPTURE_NODE_ID = '';$/gm,'const CAPTURE_NODE_ID = '+JSON.stringify(config.nodeId)+';');
     const family=await execute(dump),reference=await execute(capture);
     assert(family._provenance?.fileKey===config.fileKey&&family._provenance.closure.requested.length===1&&family._provenance.closure.requested[0].nodeId===config.nodeId&&family[target.name]?.nodeId===config.nodeId&&family[target.name]?.type===target.type&&family._provenance.closure.requested[0].type===target.type,'generation-family-identity');
     assert(reference.fileKey===config.fileKey&&reference.nodeId===config.nodeId&&reference.set===target.name,'generation-reference-identity');
     if(target.type==='COMPONENT')assert(family[target.name].variants?.length===1&&family[target.name].variants[0].nodeId===target.id&&reference.variants?.length===1&&reference.variants[0].nodeId===target.id,'generation-standalone-variant-identity');
     save(path.join(out,'capture-inputs.json'),{family,reference});state={...state,phase:'captured',captureSha256:sha(path.join(out,'capture-inputs.json'))};guard();save(journal,state);
    }
    assert(sha(path.join(out,'capture-inputs.json'))===state.captureSha256,'generation-saved-capture-changed');
    const captured=json(path.join(out,'capture-inputs.json'));
    const attempt='attempt-'+randomUUID(),dir=path.join(out,attempt);fs.mkdirSync(dir);for(const [name,value]of [['family.json',captured.family],['capture.json',captured.reference]])save(path.join(dir,name),value);
    const args=[config.cli,'figma-to-react','--dump',path.join(dir,'family.json'),'--capture',path.join(dir,'capture.json'),'--profile',profileFile,'--fonts',fontsFile,'--name',config.name,'--pinned','--require-pass','--out',path.join(dir,'generated'),'--into',path.join(dir,'component')];
    if(config.sourceBinding)args.push('--from-session',config.sourceBinding.session,...(config.sourceBinding.capturedCallerInputs?['--captured-caller-inputs']:[]));
    const fd=fs.openSync(path.join(dir,'generation.log'),'wx');guard();state={...state,phase:'generating',attempt,pid:null};save(journal,state);ownedAttempt=state;
    try{
     child=spawn(process.execPath,config.resourceOwner?['--import',config.resourceOwner,...args]:args,{cwd:root,env:{...process.env,...(config.resourceOwner?{DS_GENERATION_RESOURCE_JOURNAL:path.join(dir,'docker-resources.json')}:{})},stdio:['ignore',fd,fd]});const owned=child,done=new Promise((resolve,reject)=>{let failure;owned.once('error',e=>{failure=e;});owned.once('close',code=>{child=undefined;if(failure)reject(failure);else resolve(code);});});drain=done.catch(()=>{});try{state.pid=owned.pid;save(journal,state);}catch(error){owned.kill('SIGINT');await drain;throw error;}const code=await done;guard();assert(code===0,'generation-or-verification-refused; see '+path.join(dir,'generation.log'));
     state=complete(state);guard();save(journal,state);return state.result;
    }catch(error){state={...state,phase:epoch===started?'refused':'interrupted',pid:null};save(journal,state);throw error;}finally{fs.closeSync(fd);}
   }finally{busy=false;}
  },
 };
}
