// Keep parser/planner imports in the lazy roundtrip entry, outside MCP recovery.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
import {canonical,hash} from './surface.mjs';
import {planWriteback} from './plan.mjs';
import {patchJSON} from './model.mjs';
import {sealPreparedSourceTransition,sourceTransitionContext,commitSourceTransition,saveSourceOperation} from './source-transition.mjs';
export function sealSourceTransition(args){
 const {directory,state,epoch,plan,native}=args;epoch.verify();assert.equal(directory,path.join(epoch.resolution.directory,epoch.resolution.parent),'source-transition-parent-directory');
 assert.equal(canonical(planWriteback(state.bundle,state.native,native,state.policy,epoch)),canonical(plan),'source-transition-review-changed');
 assert.equal(plan.files.length,1,'source-transition-single-file-required');let after=fs.readFileSync(path.resolve(state.root,plan.files[0].file),'utf8');
 for(const edit of plan.edits)after=patchJSON(after,edit.path,edit.before,edit.after);
 return sealPreparedSourceTransition({...args,after});
}
export async function applyReferenceSource(directory,state,epoch,cli,digest,lock){
 const json=file=>JSON.parse(fs.readFileSync(file)),operationFile=directory+'/mcp-operation.json',op=json(operationFile),review=json(directory+'/mcp-reviewed.json'),plan=json(directory+'/plan.json');
 const profileHash=hash(fs.readFileSync(path.join(epoch.resolution.directory,epoch.resolution.parent+'.json'),'utf8'));
 assert(op.phase==='completing'&&op.action==='preapply'&&op.digest===digest&&plan.digest===digest&&review.action==='review','source-transition-reviewed-apply-required');
 assert(op.fileKey===state.profile.figma.fileKey&&review.fileKey===op.fileKey&&op.profileHash===profileHash&&review.profileHash===profileHash&&op.code===review.code&&op.codeSha256===hash(op.code),'source-transition-reviewed-context');
 assert.equal(op.stateSha256,hash(fs.readFileSync(directory+'/session.json','utf8')),'source-transition-reviewed-state');assert.equal(review.stateSha256,op.stateSha256,'source-transition-reviewed-state');assert.equal(canonical(op.native),canonical(review.native),'source-transition-preapply-conflict');
 const dispatch=json(directory+'/mcp-dispatch.json'),value=dispatch.result?.value,native=value?.result?.snapshot??value?.result?.after??value?.result??value?.snapshot??value?.after??value;
 assert(dispatch.phase==='result-saved'&&!dispatch.cancelled&&!dispatch.cancelledIntent&&dispatch.operationId===op.operationId&&dispatch.codeSha256===op.codeSha256&&dispatch.result?.fileKey===op.fileKey&&canonical(native)===canonical(op.native),'source-transition-preapply-receipt');
 const {readLibraryRegistration}=await import('../mcp/library.mjs'),{readSyncRegistration}=await import('../mcp/library-sync.mjs'),{createLibraryExecution,runtimePins}=await import('../mcp/library-execution.mjs');
 const R=epoch.resolution,config={root:state.root,session:R.directory.slice(0,-8),cli};config.runtime=Object.keys(runtimePins(config));
 const original=readLibraryRegistration(config,R.sourceEpoch?.registrationDigest??R.registrationDigest),registration=()=>R.sourceEpoch?readSyncRegistration(config,original,R.sourceEpoch.operation,R.registrationDigest):original;
 const execution=createLibraryExecution(config,registration,()=>{throw Error('source-transition-must-not-dispatch');},undefined,R.sourceEpoch?{key:'sync-'+R.sourceEpoch.operation,sync:true}:{});
 let baseline;try{baseline=execution.baseline(R.parent);}finally{await execution.close();}
 assert(lock&&lock.pid===process.pid&&lock.file===path.join(directory,'.lock'),'source-transition-owned-lock-required');const held=fs.lstatSync(lock.file);assert(held.isFile()&&held.nlink===1&&held.size===0&&held.dev===lock.dev&&held.ino===lock.ino&&fs.realpathSync(lock.file)===lock.file,'source-transition-lock-changed');
 const context=sourceTransitionContext(state.root,directory,profileHash,cli),sourceTransition=sealSourceTransition({directory,context,state,baseline,epoch,plan,native:op.native,preapply:op,lock});
 saveSourceOperation(directory,op,sourceTransition,context);
 const result=commitSourceTransition(directory,sourceTransition,context);return {status:result.status,digest:plan.digest,note:'Source written. Review and finish library synchronization before further component edits.'};
}
