// Private execution prototype. Callers must hold the existing session lease.
// This seals local evidence; it is not a signature or independent Figma attestation.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {canonical,hash} from './surface.mjs';
const sum=b=>createHash('sha256').update(b).digest('hex');
const read=file=>{assert.equal(fs.realpathSync(file),file,'source-transition-path-changed');const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);try{const s=fs.fstatSync(fd);assert(s.isFile()&&s.size<=64e6,'source-transition-file-type');return fs.readFileSync(fd);}finally{fs.closeSync(fd);}};
const syncDir=dir=>{const fd=fs.openSync(dir,'r');try{fs.fsyncSync(fd);}finally{fs.closeSync(fd);}};
const name=(dir,digest)=>path.join(dir,'.source-write-'+digest+'.json');
const metadata=s=>({mode:s.mode,uid:s.uid,gid:s.gid});
const ordinary=s=>assert(s.isFile()&&s.nlink===1,'source-transition-file-sharing');
function validate(body,context){
 assert.equal(body.version,1);assert.equal(canonical(body.context),canonical(context),'source-transition-context-changed');
 assert.equal(body.state.stage,'ready','source-transition-baseline-not-ready');
 assert.equal(body.directory,path.join(body.state.bundle.references.directory,body.state.bundle.references.parent),'source-transition-parent-directory');
 if(body.lock)assert(body.lock.file===path.join(body.directory,'.lock')&&Number.isSafeInteger(body.lock.pid)&&body.lock.pid>0&&Number.isSafeInteger(body.lock.ino)&&body.lock.ino>0&&Number.isSafeInteger(body.lock.dev),'source-transition-lock-identity');
 assert.equal(body.state.root,body.root);assert.equal(canonical(body.baseline.state),canonical(body.state),'source-transition-baseline-changed');
 assert.equal(hash(body.native),body.plan.nativeAfterSha256,'source-transition-native-changed');
 assert.equal(hash(body.state.native),body.plan.nativeBeforeSha256,'source-transition-baseline-changed');
 assert.equal(hash(body.state.policy),body.plan.policySha256,'source-transition-policy-changed');assert.equal(hash(body.state.bundle),body.plan.contractSha256,'source-transition-contract-changed');
 const {digest,...plan}=body.plan;assert.equal(digest,hash(plan),'source-transition-plan-changed');
 const op=body.preapply;
 assert(op.action==='preapply'&&op.phase==='completing'&&op.digest===digest&&op.stateSha256===body.baseline.sha256&&sum(Buffer.from(op.code))===op.codeSha256,'source-transition-read-proof');
 assert.equal(canonical(op.native),canonical(body.native),'source-transition-preapply-conflict');
 assert.equal(canonical(op.before),canonical(body.state),'source-transition-state-proof');
 assert.equal(body.plan.files.length,1,'source-transition-single-file-required');assert(body.plan.edits.length,'source-transition-empty');
 for(const edit of body.plan.edits)assert.equal(body.state.bundle.system.tokens[edit.id]?.type,'color','source-transition-paint-only');
 assert.equal(body.file,path.resolve(body.root,body.plan.files[0].file),'source-transition-write-path');
 assert(body.file.startsWith(body.root+path.sep),'source-transition-write-outside-root');
 assert.equal(sum(Buffer.from(body.after)),body.plan.files[0].afterSha256,'source-transition-after-changed');
 const paths=new Set();for(const pin of body.pins){assert(!paths.has(pin.file),'source-transition-duplicate-pin');paths.add(pin.file);assert(pin.file.startsWith(body.root+path.sep),'source-transition-pin-outside-root');}
 assert(body.pins.some(p=>p.file===body.file&&p.sha256===body.plan.files[0].beforeSha256),'source-transition-write-unpinned');
}
export function sealPreparedSourceTransition({directory,context,state,baseline,epoch,plan,native,preapply,after,lock}){
 assert.equal(fs.realpathSync(directory),directory);epoch.verify();assert.equal(directory,path.join(epoch.resolution.directory,epoch.resolution.parent),'source-transition-parent-directory');
 assert.equal(plan.files.length,1,'source-transition-single-file-required');
 const file=path.resolve(state.root,plan.files[0].file),before=read(file);assert.equal(sum(before),plan.files[0].beforeSha256,'source-transition-source-changed');
 assert(Buffer.from(before.toString('utf8')).equals(before),'source-transition-utf8');
 const all=[...epoch.resolution.pins,...baseline.artifacts,...state.inputs,...context.runtime,{file:epoch.file,sha256:sum(read(epoch.file))},{file:path.join(directory,'session.json'),sha256:baseline.sha256}];
 const pins=new Map();for(const p of all){assert(!pins.has(p.file)||pins.get(p.file)===p.sha256,'source-transition-pin-conflict');pins.set(p.file,p.sha256);}
 const stat=fs.statSync(file);ordinary(stat);
 const body={version:1,root:state.root,directory,context,state,baseline,plan,native,preapply,file,fileMetadata:metadata(stat),after,...(lock?{lock}:{}),pins:[...pins].sort(([a],[b])=>a.localeCompare(b)).map(([file,sha256])=>({file,sha256}))};
 validate(body,context);for(const pin of body.pins)assert.equal(sum(read(pin.file)),pin.sha256,'source-transition-evidence-changed');epoch.verify();
 const digest=hash(body),target=name(directory,digest),bytes=canonical(body);
 if(fs.existsSync(target)){assert.equal(read(target).toString(),bytes,'source-transition-seal-changed');return digest;}
 const temporary=target+'.'+randomUUID();let fd;
 try{fd=fs.openSync(temporary,'wx',0o600);fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;assert.equal(fs.realpathSync(directory),directory);fs.linkSync(temporary,target);syncDir(directory);}finally{if(fd!==undefined)fs.closeSync(fd);fs.rmSync(temporary,{force:true});}
 return digest;
}
export function readSourceTransition(directory,digest,context){
 assert(/^[a-f0-9]{64}$/.test(digest),'source-transition-digest');const body=JSON.parse(read(name(directory,digest)));assert.equal(hash(body),digest,'source-transition-seal-changed');assert.equal(body.directory,directory,'source-transition-parent-directory');validate(body,context);
 let status;for(const pin of body.pins){const actual=sum(read(pin.file));if(pin.file===body.file){status=actual===pin.sha256?'before':actual===body.plan.files[0].afterSha256?'source-written-sync-required':undefined;assert(status,'source-transition-source-conflict');}else assert.equal(actual,pin.sha256,'source-transition-evidence-changed: '+pin.file);}
 const stat=fs.statSync(body.file);ordinary(stat);assert.equal(canonical(metadata(stat)),canonical(body.fileMetadata),'source-transition-metadata-changed');
 return {digest,status,body};
}
export function sourceTransitionContext(root,session,profileHash,cli){return {root,session,profileHash,cli:fs.realpathSync(cli),runtime:[]};}
export function operationSourceTransition(directory,op,context){
 const proof=readSourceTransition(directory,op.sourceTransition,context),identity=o=>Object.fromEntries(Object.entries(o).filter(([k])=>!['phase','result','sourceTransition'].includes(k)));
 assert(['completing','complete'].includes(op.phase),'source-transition-operation-phase');assert.equal(canonical(identity(op)),canonical(identity(proof.body.preapply)),'source-transition-operation-changed');return proof;
}
export function saveSourceOperation(directory,op,sourceTransition,context){
 const next={...op,sourceTransition};operationSourceTransition(directory,next,context);const file=path.join(directory,'mcp-operation.json'),tmp=file+'.'+randomUUID(),fd=fs.openSync(tmp,'wx',0o600);
 try{fs.writeFileSync(fd,canonical(next));fs.fsyncSync(fd);}finally{fs.closeSync(fd);}fs.renameSync(tmp,file);syncDir(directory);return next;
}
// Only explicit recovery may clear this exact lock owned by the now-dead CLI.
export function releaseSourceLock(proof){
 const lock=proof.body.lock;if(!lock)return;let stat;try{stat=fs.lstatSync(lock.file);}catch(e){if(e.code==='ENOENT')return;throw e;}
 try{process.kill(lock.pid,0);throw Error('source-transition-owner-alive');}catch(e){if(e.code!=='ESRCH')throw e;}
 ordinary(stat);assert.equal(fs.realpathSync(lock.file),lock.file,'source-transition-lock-changed');assert(stat.dev===lock.dev&&stat.ino===lock.ino&&stat.size===0,'source-transition-lock-changed');const now=fs.lstatSync(lock.file);assert(now.dev===stat.dev&&now.ino===stat.ino&&now.nlink===1&&now.size===0&&now.isFile(),'source-transition-lock-changed');fs.unlinkSync(lock.file);syncDir(path.dirname(lock.file));
}
export function commitSourceTransition(directory,digest,context,checkpoint=()=>{}){
 let proof=readSourceTransition(directory,digest,context);if(proof.status!=='before')return {...proof,replayed:true,writes:0};
 const {body}=proof,temporary=body.file+'.ds-source-'+randomUUID(),fd=fs.openSync(temporary,'wx',0o600);let staged;
 try{checkpoint('staging-created');fs.fchmodSync(fd,body.fileMetadata.mode&0o7777);fs.writeFileSync(fd,body.after);fs.fsyncSync(fd);staged=fs.fstatSync(fd);ordinary(staged);assert.equal(canonical(metadata(staged)),canonical(body.fileMetadata),'source-transition-staging-metadata');}finally{fs.closeSync(fd);}
 checkpoint('before-rename');proof=readSourceTransition(directory,digest,context);assert.equal(proof.status,'before','source-transition-concurrent-write');
 const current=fs.statSync(temporary);ordinary(current);assert.equal(current.ino,staged.ino,'source-transition-staging-changed');assert.equal(current.dev,staged.dev,'source-transition-staging-changed');assert.equal(canonical(metadata(current)),canonical(body.fileMetadata),'source-transition-staging-metadata');
 assert.equal(read(temporary).toString(),body.after,'source-transition-staging-changed');fs.renameSync(temporary,body.file);syncDir(path.dirname(body.file));checkpoint('after-rename');
 proof=readSourceTransition(directory,digest,context);return {...proof,replayed:false,writes:1};
}
// Called only while reviewing a new library epoch, before any child advances.
export function sourceTransitionBaseline(directory,digest,context){
 const {body,status}=readSourceTransition(directory,digest,context);assert.equal(status,'source-written-sync-required','source-transition-not-written');
 const file=name(directory,digest),artifact={file,sha256:sum(read(file))};
 return {...body.baseline,artifacts:[...body.baseline.artifacts,artifact],sourceWrite:{file,digest,native:body.native}};
}
// The new, separately sealed sync review authenticates this historical baseline.
// Old source/child pins are intentionally not represented as current observations.
export function sourceTransitionNative(previous){
 if(!previous.sourceWrite)return previous.state.native;
 const {file,digest,native}=previous.sourceWrite,pin=previous.artifacts.find(p=>p.file===file);assert(pin,'source-transition-history-unpinned');
 const bytes=read(file);assert.equal(sum(bytes),pin.sha256,'source-transition-history-changed');const body=JSON.parse(bytes);assert.equal(hash(body),digest,'source-transition-history-changed');validate(body,body.context);
 assert.equal(file,name(body.directory,digest),'source-transition-parent-directory');
 const {sourceWrite,artifacts,...baseline}=previous;assert.equal(canonical({...baseline,artifacts:artifacts.filter(p=>p.file!==file)}),canonical(body.baseline),'source-transition-baseline-changed');
 assert.equal(canonical(native),canonical(body.native),'source-transition-native-changed');return native;
}
