import assert from 'node:assert/strict';
import path from 'node:path';
import {existsSync,realpathSync} from 'node:fs';
import {json,read} from './session.mjs';
import {hash,canonical} from './surface.mjs';
import {fileHash} from './files.mjs';
import {callerCodec,callerWitness,validateCallerWitness} from './caller-tree.mjs';
export const storyBlocker='story-native-ownership-required';
export const storySource=B=>B?.components?.[B.root]?.appearance?.sources?.code?.storybook?.export;
export function storyStatus(state,dir){
 const P=state.profile,B=state.bundle,source=B?.components?.[B.root]?.appearance?.sources?.code,out=path.join(dir,'capture');
 assert(state.stage==='source-captured'&&P.capture?.storyExport&&storySource(B)===P.capture.storyExport&&!state.reference&&!state.native,'story-session-marker-changed');
 assert(!existsSync(path.join(dir,'figma.js'))&&!existsSync(path.join(dir,'mcp-operation.json')),'story-session-has-native-operation');
 assert(source.pairing?.sha256===hash(P)&&canonical(json(path.join(out,'profile.json')))===canonical(P),'story-profile-changed');
 assert(source.sha256===hash(json(path.join(out,'capture.json')))&&source.previewSha256===hash(read(path.join(out,'preview.html'))),'story-capture-changed');
 const capture=json(path.join(out,'capture.json'));assert(Boolean(state.callerContext)===Boolean(capture.callerContext),'caller-context-marker-changed');if(state.callerContext){assert(capture.callerContext===state.callerContext.digest&&capture.variants.every(v=>v.callerContext?.epoch===state.callerContext.digest&&v.callerContext.comparisons?.length),'caller-context-capture-changed');}
 const hasCaller=P.capture.callerTree!==undefined;
 if(hasCaller)for(const source of [P.source,...Object.values(P.capture.callerTree.exports).map(d=>d.source)]){const file=path.resolve(state.root,source);assert(file.startsWith(path.resolve(state.root)+path.sep)&&realpathSync(file)===file,'caller-tree-export-path-changed');}
 assert((source.storybook.callerTree!==undefined)===hasCaller&&!P.capture.storyOwnership,'caller-tree-marker-changed');
 if(hasCaller){assert(source.storybook.callerTree===1&&P.capture.callerTree.version===1&&capture.callerTree?.version===1,'caller-tree-version');assert(capture.callerTree.witnessSha256===hash(callerCodec.toString()+callerWitness.toString())&&capture.callerTree.environmentSha256===hash(json(path.join(out,'environment.json'))),'caller-tree-runtime-changed');assert(canonical(capture.variants.map(v=>v.key))===canonical(P.appearance.variants.map(v=>v.key)),'caller-tree-variant-domain');for(const v of capture.variants){validateCallerWitness(v.callerTree,new Map([[P.component.id,true],...Object.keys(P.capture.callerTree.exports).map(id=>[id,true])]));assert(v.callerTree.occurrences[0].tree.member===P.component.id,'caller-tree-root');}}
 else assert(capture.callerTree===undefined&&!(capture.variants??[]).some(v=>v.callerTree!==undefined),'caller-tree-marker-changed');
 assert(canonical(B)===canonical(json(path.join(out,'bundle.json')))&&canonical(state.inputs)===canonical(json(path.join(out,'source-inputs.json'))),'story-artifacts-changed');
 assert(state.inputs?.length&&state.inputs.some(p=>p.file===path.resolve(state.root,P.story)&&p.sha256===source.storybook.indexSha256),'story-input-pin-required');
 for(const p of state.inputs)assert.equal(fileHash(p.file),p.sha256,'story-source-changed: '+p.file);
 return {stage:'source-captured',nativeReady:false,reason:storyBlocker,session:dir,note:'Saved plain CSF source capture only; child ownership is not represented in Figma. Preview: '+path.join(out,'preview.html')+(state.callerContext?'; declared source contexts were compared against accepted child baselines; native parent ownership remains unverified.':'')};
}
