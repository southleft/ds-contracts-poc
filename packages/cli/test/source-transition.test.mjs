import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {fixture} from './roundtrip-fixture.mjs';
import {hash,canonical} from '../src/roundtrip/surface.mjs';
import {planWriteback} from '../src/roundtrip/plan.mjs';
import {sealSourceTransition} from '../src/roundtrip/source-write-prepare.mjs';
import {readSourceTransition,commitSourceTransition,sourceTransitionBaseline,sourceTransitionNative,releaseSourceLock} from '../src/roundtrip/source-transition.mjs';
const here=path.dirname(fileURLToPath(import.meta.url));
function prepared(t){
 const f=fixture(t),pin=file=>({file,sha256:hash(fs.readFileSync(file,'utf8'))});
 const directory=f.dir+'/saved.library/parent';fs.mkdirSync(directory,{recursive:true});const resolution={directory:f.dir+'/saved.library',parent:'parent',digest:'fixture',pins:[pin(f.dir+'/source.tsx'),pin(f.dir+'/tokens.json')]};f.B.references=resolution;f.policy.contractSha256=hash(f.B);
 f.save('reference.json',resolution);f.save('runtime.js','pinned runtime');
 const epoch={file:f.dir+'/reference.json',resolution,nativeChildren:{},verify(){for(const p of resolution.pins)assert.equal(pin(p.file).sha256,p.sha256,'fixture-epoch-changed');}};
 const state={stage:'ready',root:f.dir,profile:{component:{id:'parent'}},reference:{file:epoch.file,digest:resolution.digest},bundle:f.B,native:f.before,policy:f.policy,inputs:resolution.pins};fs.writeFileSync(directory+'/session.json',canonical(state));
 const baseline={state,sha256:pin(directory+'/session.json').sha256,artifacts:[]},plan=planWriteback(f.B,f.before,f.after,f.policy,epoch),context={registrationDigest:'registered',runtime:[pin(f.dir+'/runtime.js')]};
 const preapply={operationId:'fresh-read',action:'preapply',phase:'completing',digest:plan.digest,stateSha256:baseline.sha256,code:'read-only native program',codeSha256:hash('read-only native program'),native:f.after,before:state};
 const args={directory,context,state,baseline,epoch,plan,native:f.after,preapply},seal=()=>sealSourceTransition(args);
 return {...f,args,seal,context,commit:d=>commitSourceTransition(directory,d,context),status:d=>readSourceTransition(directory,d,context),sessionRead:()=>fs.readFileSync(directory+'/session.json','utf8')};
}
test('sealed intent changes only the owned color file and retains the original acceptance',t=>{
 const f=prepared(t),before=f.sessionRead(),original=f.read('source.tsx'),digest=f.seal();assert.equal(f.seal(),digest);assert.equal(f.status(digest).status,'before');
 assert.equal(f.commit(digest).writes,1);assert.equal(f.read('source.tsx'),original);assert.equal(f.sessionRead(),before);assert.equal(JSON.parse(f.read('tokens.json')).primitive,'#abcdef');
 const stat=fs.statSync(f.dir+'/tokens.json');assert.equal(f.commit(digest).writes,0);assert.equal(fs.statSync(f.dir+'/tokens.json').ino,stat.ino);assert.equal(f.status(digest).status,'source-written-sync-required');
});
for(const at of ['staging-created','before-rename','after-rename'])test('actual process kill '+at+' reopens without repeating committed source writes',t=>{
 const f=prepared(t),digest=f.seal(),request={directory:f.args.directory,digest,context:f.context};f.save('request.json',request);
 const worker=path.join(here,'source-transition-worker.mjs'),args=['--import','tsx',worker,f.dir+'/request.json'];
 const killed=spawnSync(process.execPath,[...args,at],{cwd:process.cwd(),encoding:'utf8'});assert.equal(killed.signal,'SIGKILL',killed.stderr);
 assert.equal(f.status(digest).status,at==='after-rename'?'source-written-sync-required':'before');const stat=fs.statSync(f.dir+'/tokens.json');
 const reopened=spawnSync(process.execPath,args,{cwd:process.cwd(),encoding:'utf8'});assert.equal(reopened.status,0,reopened.stderr);const result=JSON.parse(reopened.stdout);assert.equal(result.writes,at==='after-rename'?0:1);
 if(at==='after-rename')assert.equal(fs.statSync(f.dir+'/tokens.json').ino,stat.ino);assert.equal(f.status(digest).status,'source-written-sync-required');assert.equal(f.read('source.tsx'),'authored behavior');
});
for(const [label,mutate]of [
 ['late unrelated source',f=>f.save('source.tsx','changed')],
 ['runtime',f=>f.save('runtime.js','changed')],
 ['parent acceptance',f=>fs.writeFileSync(f.args.directory+'/session.json',canonical({...f.args.state,stage:'ready',unexpected:true}))],
 ['unknown output',f=>f.save('tokens.json','{"primitive":"#ffffff"}')],
 ['source symlink',f=>{f.save('other.json',f.read('tokens.json'));fs.unlinkSync(f.dir+'/tokens.json');fs.symlinkSync(f.dir+'/other.json',f.dir+'/tokens.json');}],
])test('recovery refuses '+label,t=>{const f=prepared(t),d=f.seal();mutate(f);assert.throws(()=>f.commit(d),/source-transition-(evidence-changed|source-conflict|path-changed)/);});
test('sealed intent, caller context and fresh native read cannot be substituted',t=>{
 const f=prepared(t);f.args.preapply.native={...f.after,unexpected:true};assert.throws(f.seal,/preapply-conflict/);f.args.preapply.native=f.after;const d=f.seal();
 assert.throws(()=>readSourceTransition(f.args.directory,d,{...f.context,registrationDigest:'other'}),/context-changed/);
 const name=path.join(f.args.directory,'.source-write-'+d+'.json'),proof=JSON.parse(fs.readFileSync(name));proof.native={};fs.writeFileSync(name,canonical(proof));assert.throws(()=>f.commit(d),/seal-changed/);
});
test('valid generic dimension plan is refused before sealing or source commit',t=>{
 const f=prepared(t);f.save('size.json','{"size":"14px"}');f.B.system.tokens.size={id:'size',type:'dimension',tier:'primitive',value:'14px',source:{file:'size.json',path:['size'],sha256:hash(f.read('size.json'))}};
 f.before.tokens.size={id:'size',value:'14px'};f.before.variants[0].parts.root.tokens.width='size';f.before.variants[0].parts.root.styles.width=14;f.policy.tokens.push({id:'size',file:'size.json',path:['size'],type:'dimension'});f.policy.guards.push('size.json');f.policy.contractSha256=hash(f.B);f.policy.nativeBaselineSha256=hash(f.before);
 f.args.native=structuredClone(f.before);f.args.native.tokens.size.value='16px';f.args.native.variants[0].parts.root.styles.width=16;f.args.plan=planWriteback(f.B,f.before,f.args.native,f.policy,f.args.epoch);f.args.preapply.digest=f.args.plan.digest;f.args.preapply.native=f.args.native;
 assert.throws(f.seal,/paint-only/);assert.equal(JSON.parse(f.read('tokens.json')).primitive,'#123456');assert(!fs.readdirSync(f.args.directory).some(n=>n.startsWith('.source-write-')));
});
test('foreign same-byte hardlink at an old stable path is never consumed',t=>{const f=prepared(t),d=f.seal(),foreign=f.dir+'/foreign.json',stable=f.dir+'/tokens.json.ds-source-'+d;fs.writeFileSync(foreign,f.status(d).body.after,{mode:0o600});fs.linkSync(foreign,stable);const ino=fs.statSync(foreign).ino;f.commit(d);assert.notEqual(fs.statSync(f.dir+'/tokens.json').ino,ino);assert.equal(fs.statSync(f.dir+'/tokens.json').mode,f.status(d).body.fileMetadata.mode);assert.equal(fs.statSync(stable).ino,ino);});
test('partial staging write failure leaves original source recoverable',t=>{const f=prepared(t),d=f.seal(),write=fs.writeFileSync;let injected=false;fs.writeFileSync=(file,bytes,...args)=>{if(typeof file==='number'&&!injected){injected=true;write(file,bytes.slice(0,8));throw Error('injected-EIO');}return write(file,bytes,...args);};try{assert.throws(()=>f.commit(d),/injected-EIO/);}finally{fs.writeFileSync=write;}assert.equal(f.status(d).status,'before');assert.equal(f.commit(d).writes,1);});
test('source mode drift and source hardlink refuse before source write',t=>{const f=prepared(t),d=f.seal(),mode=fs.statSync(f.dir+'/tokens.json').mode;fs.chmodSync(f.dir+'/tokens.json',0o600);assert.throws(()=>f.commit(d),/metadata-changed/);fs.chmodSync(f.dir+'/tokens.json',mode);fs.linkSync(f.dir+'/tokens.json',f.dir+'/alias.json');assert.throws(()=>f.commit(d),/file-sharing/);});
test('copied session cannot seal, read or commit against the real source lease',t=>{const f=prepared(t),other=f.dir+'/other';fs.mkdirSync(other);fs.writeFileSync(other+'/session.json',f.sessionRead());assert.throws(()=>sealSourceTransition({...f.args,directory:other}),/parent-directory/);const d=f.seal(),name='.source-write-'+d+'.json';fs.copyFileSync(f.args.directory+'/'+name,other+'/'+name);assert.throws(()=>readSourceTransition(other,d,f.context),/parent-directory/);assert.throws(()=>commitSourceTransition(other,d,f.context),/parent-directory/);assert.equal(JSON.parse(f.read('tokens.json')).primitive,'#123456');});
test('sync consumes reviewed native-after without rewriting original acceptance',t=>{const f=prepared(t),d=f.seal();assert.throws(()=>sourceTransitionBaseline(f.args.directory,d,f.context),/not-written/);f.commit(d);const baseline=sourceTransitionBaseline(f.args.directory,d,f.context);assert.deepEqual(baseline.state.native,f.before);assert.deepEqual(sourceTransitionNative(baseline),f.after);assert.equal(f.sessionRead(),canonical(f.args.state));const changed=structuredClone(baseline);changed.sourceWrite.native={};assert.throws(()=>sourceTransitionNative(changed),/native-changed/);delete baseline.artifacts[0];assert.throws(()=>sourceTransitionNative(baseline));});
test('owned dead lock cleanup refuses every uncertain owner or changed path',t=>{
 const dead=spawnSync(process.execPath,['-e',''],{encoding:'utf8'});assert.equal(dead.status,0);
 for(const kind of ['dead','live','eperm','replacement','symlink','dangling','hardlink','nonempty','missing']){
  const f=prepared(t),file=f.args.directory+'/.lock';fs.writeFileSync(file,'');const stat=fs.statSync(file),proof={body:{lock:{file,pid:kind==='live'?process.pid:dead.pid,dev:stat.dev,ino:stat.ino}}};
  if(kind==='replacement'){fs.writeFileSync(file+'.other','');fs.renameSync(file+'.other',file);}
  if(['symlink','dangling'].includes(kind)){fs.unlinkSync(file);if(kind==='symlink')fs.writeFileSync(file+'.target','');fs.symlinkSync(file+'.target',file);}
  if(kind==='hardlink')fs.linkSync(file,file+'.alias');if(kind==='nonempty')fs.writeFileSync(file,'unknown');if(kind==='missing')fs.unlinkSync(file);
  const kill=process.kill;if(kind==='eperm')process.kill=()=>{throw Object.assign(Error('denied'),{code:'EPERM'});};
  try{if(['dead','missing'].includes(kind)){releaseSourceLock(proof);assert(!fs.existsSync(file));}else{const before=fs.lstatSync(file);assert.throws(()=>releaseSourceLock(proof));assert.equal(fs.lstatSync(file).ino,before.ino);}}finally{process.kill=kill;}
 }
});
