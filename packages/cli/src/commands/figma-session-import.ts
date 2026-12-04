/** Bind a supplied capture to an existing session without changing its source. */
import {capturedCallerInputs} from '../../../../scripts/design-consumer-caller.js';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {assertCapturedClosure} from '../../../../core/captured-closure.js';
import {canonicalJson} from '../../../../core/contract-provenance.js';
import {profileConventions, type FigmaToReactRun} from '../../../../scripts/figma-to-react-lib.js';
const fail=(reason:string):never=>{throw Error('figma-session-import-'+reason);};
const sha=(bytes:Buffer|string)=>createHash('sha256').update(bytes).digest('hex');
function read(file:string,limit=128*1024*1024) {
 const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
 try{const stat=fs.fstatSync(fd);if(!stat.isFile()||stat.size>limit)fail('input-size-or-type');return fs.readFileSync(fd);}
 finally{fs.closeSync(fd);}
}
export async function bindSessionImport(run:FigmaToReactRun,session:string,validateProfile=profileConventions):Promise<FigmaToReactRun> {
 if(!run.dump||!run.capture||!run.profile)fail('dump-capture-profile-required');
 const root=path.resolve(session),manifest=path.join(root,'session.json'),sessionBytes=read(manifest),state=JSON.parse(sessionBytes.toString());
 const dumpBytes=read(run.dump!),dump=JSON.parse(dumpBytes.toString()),captureBytes=read(run.capture!),capture=JSON.parse(captureBytes.toString());
 const profileBytes=read(run.profile!,1024*1024),profile=JSON.parse(profileBytes.toString());
 assertCapturedClosure(dump);
 const closure=dump._provenance?.closure;
 if(!closure||closure.requested.length!==1||closure.unresolved.length)fail('complete-single-root-required');
 const source=state?.version===1&&typeof state.stage==='string';
 const moduleUrl=new URL(import.meta.url.endsWith('.ts')?(source?'../roundtrip/index.mjs':'./react-to-figma.js'):(source?'./roundtrip.js':'./react-to-figma.js'),import.meta.url).href;
 const reader=await import(moduleUrl);
 if(run.capturedCallerInputs&&!source)fail('caller-inputs-require-original-source');
 const inspected=source?reader.readSourceImportTarget(root,run.capturedCallerInputs===true):await reader.readPreparedImportTarget(root,state?.selection);
 const {preview,...target}=inspected;
 if(!read(manifest).equals(sessionBytes))fail('session-changed');
 if(dump._provenance.fileKey!==target.fileKey||closure.requested[0].nodeId!==target.nodeId||closure.requested[0].type!==target.type||capture.fileKey!==target.fileKey||capture.nodeId!==target.nodeId)fail('target-mismatch');
 const set=Object.values(dump).find((v:any)=>v?.nodeId===target.nodeId) as any;
 const keys=(rows:any[])=>canonicalJson(rows.map(v=>[v.nodeId,v.name]).sort());
 if(!Array.isArray(capture.variants)||!set||keys(set.variants)!==keys(capture.variants))fail('variant-inventory-mismatch');
 if(profile?.figmaButton)profile.figmaButton={...profile.figmaButton,fileKey:target.fileKey,nodeId:target.nodeId};
 const callerInputs=run.capturedCallerInputs?capturedCallerInputs(target,preview,{sourceSessionSha256:sha(sessionBytes),dumpSha256:sha(dumpBytes),captureSha256:sha(captureBytes)},capture.variants):undefined;
 const resolved=JSON.stringify(profile,null,2)+'\n',out=path.resolve(run.out);
 await validateProfile(run.profile!,Buffer.from(resolved));
 const current=source?reader.readSourceImportTarget(root,run.capturedCallerInputs===true):await reader.readPreparedImportTarget(root,state?.selection);
 if(canonicalJson(current)!==canonicalJson(inspected)||!read(manifest).equals(sessionBytes))fail('session-changed');
 fs.mkdirSync(path.dirname(out),{recursive:true});const disk=fs.statfsSync(path.dirname(out));
 if(disk.bavail*disk.bsize<50*1024**3)fail('disk-space-below-50gb');
 fs.mkdirSync(out);
 const save=(name:string,bytes:Buffer|string)=>{const file=path.join(out,name);fs.writeFileSync(file,bytes,{flag:'wx'});return file;};
 const dumpFile=save('session-dump.json',dumpBytes),captureFile=save('session-capture.json',captureBytes),profileFile=save('import-profile.json',resolved);
 save('original-profile.json',profileBytes);
 save('session-import.json',JSON.stringify({version:1,kind:source?'source-roundtrip':'prepared-native',target,sessionSha256:sha(sessionBytes),dumpSha256:sha(dumpBytes),captureSha256:sha(captureBytes),originalProfileSha256:sha(profileBytes),resolvedProfileSha256:sha(resolved),freshness:'supplied-capture-not-live-attested'},null,2)+'\n');
 if(callerInputs)save('captured-caller-inputs.json',JSON.stringify(callerInputs,null,2)+'\n');
 return {...run,dump:dumpFile,capture:captureFile,profile:profileFile,...(callerInputs?{callerInputs}:{})};
}
