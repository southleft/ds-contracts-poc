import assert from 'node:assert/strict';
import path from 'node:path';
import {existsSync} from 'node:fs';
import {json,read} from './session.mjs';
import {hash,canonical} from './surface.mjs';
import {fileHash} from './files.mjs';
export const storyBlocker='story-native-ownership-required';
export const storySource=B=>B?.components?.[B.root]?.appearance?.sources?.code?.storybook?.export;
export function storyStatus(state,dir){
 const P=state.profile,B=state.bundle,source=B?.components?.[B.root]?.appearance?.sources?.code,out=path.join(dir,'capture');
 assert(state.stage==='source-captured'&&P.capture?.storyExport&&storySource(B)===P.capture.storyExport&&!state.reference&&!state.native,'story-session-marker-changed');
 assert(!existsSync(path.join(dir,'figma.js'))&&!existsSync(path.join(dir,'mcp-operation.json')),'story-session-has-native-operation');
 assert(source.pairing?.sha256===hash(P)&&canonical(json(path.join(out,'profile.json')))===canonical(P),'story-profile-changed');
 assert(source.sha256===hash(json(path.join(out,'capture.json')))&&source.previewSha256===hash(read(path.join(out,'preview.html'))),'story-capture-changed');
 assert(canonical(B)===canonical(json(path.join(out,'bundle.json')))&&canonical(state.inputs)===canonical(json(path.join(out,'source-inputs.json'))),'story-artifacts-changed');
 assert(state.inputs?.length&&state.inputs.some(p=>p.file===path.resolve(state.root,P.story)&&p.sha256===source.storybook.indexSha256),'story-input-pin-required');
 for(const p of state.inputs)assert.equal(fileHash(p.file),p.sha256,'story-source-changed: '+p.file);
 return {stage:'source-captured',nativeReady:false,reason:storyBlocker,session:dir,note:'Saved plain CSF source capture only; child ownership is not represented in Figma. Preview: '+path.join(out,'preview.html')};
}
