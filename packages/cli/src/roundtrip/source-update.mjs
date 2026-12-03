import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,openSync,closeSync,fstatSync,constants} from 'node:fs';
import {randomUUID} from 'node:crypto';
import path from 'node:path';
import {canonical,hash,values,contractFromCapture} from './surface.mjs';
import {fileHash} from './files.mjs';
import {save,saveState} from './session.mjs';
import {verifyProjection} from './projection.mjs';
const read=file=>{const fd=openSync(file,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);try{const s=fstatSync(fd);assert(s.isFile()&&s.size<=8e6,'invalid source proposal artifact');const bytes=readFileSync(fd),text=bytes.toString('utf8');assert(Buffer.from(text).equals(bytes),'source artifact must be UTF-8');return text;}finally{closeSync(fd);}};
const json=file=>JSON.parse(read(file));
export const captureDirectory=(dir,state)=>{const name=state.captureDirectory??'capture';assert(/^(capture|source-review-[a-f0-9-]+)$/.test(name),'invalid capture directory');return path.join(dir,name);};
export function appearanceDelta(before,after) {
  assert.equal(before.root,after.root,'component changed');
  assert.equal(canonical(before.system),canonical(after.system),'token or system change is outside this proposal');
  const clean=B=>{const c=structuredClone(B);delete c.revision;const p=c.components[c.root];delete p.revision;delete p.appearance.sources;for(const part of Object.values(p.appearance.parts))delete part.styles;return c;};
  assert.equal(canonical(clean(before)),canonical(clean(after)),'component API, structure, source or dependency changed');
  const a=before.components[before.root].appearance,b=after.components[after.root].appearance,edits=[];
  for(const variant of a.variants)for(const [part,p] of Object.entries(a.parts)){
    const x=values(p,variant.axes),y=values(b.parts[part],variant.axes);
    assert.deepEqual(Object.keys(x).sort(),Object.keys(y).sort(),'field inventory changed');
    for(const [field,c] of Object.entries(x)){
      const next=y[field];assert.equal(c.token,next.token,'binding changed');
      if(canonical(c.value)===canonical(next.value))continue;
      assert(p.kind==='frame'&&field==='radius'&&!c.token&&!c.from?.projection&&!next.from?.projection&&Number.isFinite(next.value)&&next.value>=0,'unsupported source appearance change: '+part+'.'+field);
      edits.push({variant:variant.key,part,field,before:c.value,after:next.value});
    }
  }
  assert(edits.length,'no supported appearance change');return edits;
}

function checkedCandidate(dir,state,proposal){
  const {digest,...payload}=proposal;assert.equal(hash(payload),digest,'source review changed');
  const current=read(path.join(dir,'session.json'));assert.equal(hash(current),proposal.baselineSha256,'source review baseline changed');assert(canonical(JSON.parse(current))===canonical(state),'source review state changed');
  const out=captureDirectory(dir,{captureDirectory:proposal.captureDirectory});
  assert.deepEqual(Object.keys(proposal.artifacts).sort(),['bundle.json','capture.json','preview.html','source-inputs.json']);
  const artifacts=Object.fromEntries(Object.entries(proposal.artifacts).map(([file,sha])=>{const bytes=read(path.join(out,file));assert.equal(hash(bytes),sha,'source review artifact changed');return [file,bytes];}));
  const bundle=JSON.parse(artifacts['bundle.json']),captured=JSON.parse(artifacts['capture.json']),inputs=JSON.parse(artifacts['source-inputs.json']);
  const appearance=bundle.components[bundle.root].appearance,source=appearance.sources.code;
  assert.equal(source.previewSha256,hash(artifacts['preview.html']),'source review preview changed');
  assert.equal(source.sha256,hash(captured),'source review measurements changed');
  assert(canonical(contractFromCapture(state.profile.appearance,captured,source))===canonical(appearance),'source review bundle differs from measurements');
  const prior=new Map(state.inputs.map(i=>[i.file,i.sha256])),writable=path.resolve(state.root,state.profile.stylesheet);
  assert.deepEqual(inputs.map(i=>i.file).sort(),[...prior.keys()].sort(),'source input inventory changed');
  for(const i of inputs){assert.equal(fileHash(i.file),i.sha256,'source changed after review: '+i.file);if(prior.get(i.file)!==i.sha256)assert.equal(i.file,writable,'only the declared stylesheet can change');}
  assert(canonical(appearanceDelta(state.bundle,bundle))===canonical(proposal.edits),'source review delta changed');
  return {bundle,inputs};
}
export async function reviewSource(dir,state,captureSource,reader){
  assert.equal(state.stage,'ready','accept or discard the pending operation first');
  assert(!state.profile.capture.build?.length,'source style review requires prebuilt styles');
  const writable=path.resolve(state.root,state.profile.stylesheet);
  for(const i of state.inputs)if(i.file!==writable)assert.equal(fileHash(i.file),i.sha256,'unreviewed source input changed: '+i.file);
  verifyProjection(state.bundle,state.native);
  const baselineSha256=fileHash(path.join(dir,'session.json')),name='source-review-'+randomUUID(),out=path.join(dir,name);mkdirSync(out);
  const bundle=await captureSource(state.profile,state.root,out,reader);
  const payload={version:1,baselineSha256,captureDirectory:name,edits:appearanceDelta(state.bundle,bundle),artifacts:Object.fromEntries(['bundle.json','capture.json','preview.html','source-inputs.json'].map(f=>[f,fileHash(path.join(out,f))]))};
  const proposal={...payload,digest:hash(payload)};checkedCandidate(dir,state,proposal);saveState(path.join(dir,'source-review.json'),proposal);
  return {status:'source-review',edits:proposal.edits,digest:proposal.digest,note:'Only literal radius on declared frame parts is supported. Source behavior remains React-owned.'};
}
export function applySourceReview(dir,state,digest,emit){
  assert.equal(state.stage,'ready','accept or discard the pending operation first');
  const proposal=json(path.join(dir,'source-review.json'));assert.equal(digest,proposal.digest,'source review digest mismatch');
  const {bundle,inputs}=checkedCandidate(dir,state,proposal);
  const next={...state,bundle,inputs,captureDirectory:proposal.captureDirectory,sourceUpdate:proposal.edits,stage:'awaiting-figma'};
  const program=emit(bundle,{...state.profile.figma,action:'patch',expected:state.native,sourceDelta:proposal.edits});
  saveState(path.join(dir,'session.json'),next);
  try { save(path.join(dir,'bundle.json'),bundle); } catch(error) { throw Error('source update committed; retry sync: '+error.message); } return {next,program};
}
