import {sourceTransitionNative} from './source-transition.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import path from 'node:path';
import {read,json,save,saveState} from './session.mjs';
import {hash,values} from './surface.mjs';
import {same} from './projection.mjs';
import {checkReferenceCapture,checkReferenceSession} from './reference-capture.mjs';
import {emitSystem} from './figma.mjs';

// Old accepted evidence is bound by the new sealed review; it is never admitted
// as current source evidence. Capture separately, then publish one durable state.
export async function refreshReference(dir,state,epoch,captureSource,reader){
  checkReferenceSession(dir,epoch);
  assert(epoch.previous&&state.stage==='ready'&&state.reference.digest!==epoch.resolution.digest,'reference-refresh-approved-transition-required');
  assert.equal(hash(read(path.join(dir,'session.json'))),epoch.previous.sha256,'reference-refresh-predecessor-changed');
  assert(!state.profile.capture.generated?.length,'reference-refresh-generated-files-not-supported');epoch.verify();
  const name='source-review-'+randomUUID(),out=path.join(dir,name);mkdirSync(out);
  const B=await captureSource(state.profile,state.root,out,reader,{referenceEpoch:epoch});
  if(epoch.callerEpoch){
    const stable=c=>{const {environmentSha256,...witness}=c.callerTree;return {witness,variants:c.variants.map(v=>{const {renderSha256,...tree}=v.callerTree,{epoch,comparisons,...context}=v.callerContext;return {key:v.key,tree,context,comparisons:comparisons.map(({baselineSha256,baselineSubtreeSha256,observedSha256,subtreeSha256,...stable})=>stable)};})};};
    const old=json(path.join(dir,state.captureDirectory??'capture','capture.json')),next=json(path.join(out,'capture.json'));
    same(stable(old),stable(next),'caller-context-refresh-data-changed');
  }
  const before=state.bundle.components[state.bundle.root].appearance,after=B.components[B.root].appearance;
  same(state.bundle.root,B.root,'reference-refresh-root');same(before.axes,after.axes,'reference-refresh-axes');same(before.props,after.props,'reference-refresh-props');
  same(Object.keys(before.parts).sort(),Object.keys(after.parts).sort(),'reference-refresh-parts');same(before.variants,after.variants,'reference-refresh-variants');
  same(Object.keys(state.bundle.system.tokens).sort(),Object.keys(B.system.tokens).sort(),'reference-refresh-token-inventory');
  const structure=({styles,...p})=>p;
  for(const v of before.variants)for(const [id,p]of Object.entries(before.parts)){
    same(structure(p),structure(after.parts[id]),'reference-refresh-structure');const a=values(p,v.axes),b=values(after.parts[id],v.axes);same(Object.keys(a).sort(),Object.keys(b).sort(),'reference-refresh-fields');
    for(const [field,c]of Object.entries(a)){same(c.token,b[field].token,'reference-refresh-binding');if(!['fill','stroke','color'].includes(field)||!(epoch.variantChildren?.[v.key]??epoch.children)?.[id]&&!c.token)same(c.value,b[field].value,'reference-refresh-nonpaint: '+id+'.'+field);}
  }
  const native=sourceTransitionNative(epoch.previous);
  const next={...state,native,reference:{file:epoch.file,digest:epoch.resolution.digest},captureDirectory:name,bundle:B,inputs:json(path.join(out,'source-inputs.json')),stage:'awaiting-figma'};
  same(state.inputs.map(p=>p.file).sort(),next.inputs.map(p=>p.file).sort(),'reference-refresh-input-inventory');checkReferenceCapture(next,dir,epoch);
  const program=path.join(dir,'figma.js'),options={...state.profile.figma,referenceEpoch:epoch,action:'patch',expected:native};
  const code=epoch.storyOwnership?null:emitSystem(B,options);
  epoch.verify();assert.equal(hash(read(path.join(dir,'session.json'))),epoch.previous.sha256,'reference-refresh-predecessor-changed');saveState(path.join(dir,'session.json'),next);
  // A failure here leaves awaiting-Figma state; MCP regenerates the same program
  // and resumes its saved dispatch instead of recapturing or creating components.
  const readyCode=code??emitSystem(B,options);
  save(path.join(dir,'bundle.json'),B);writeFileSync(program,readyCode);
  return {status:'awaiting-figma',program,session:dir,referenceEpoch:epoch.resolution.digest};
}
