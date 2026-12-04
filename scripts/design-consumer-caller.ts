/** Checking-only caller text from an authenticated original source session. */
import {createHash} from 'node:crypto';
import {canonicalJson} from '../core/contract-provenance.js';
export type CapturedCallerInputs = {version:1; fileKey:string; nodeId:string; contractSha256:string; nativeSha256:string;
 sourceSessionSha256:string; dumpSha256:string; captureSha256:string; profileSha256:string; previewSha256:string;
 rows:{nodeId:string; key:string; axes:Record<string,string>; children:string}[]; sha256:string};
const fail=():never=>{throw Error('consumer-captured-caller-inputs-mismatch');};
const digest=(v:unknown)=>createHash('sha256').update(canonicalJson(v)).digest('hex');
const names=(axes:Record<string,string>)=>Object.entries(axes).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>`${k}=${v}`).join(', ') || 'Default';
export function capturedCallerInputs(target:any, preview:any, hashes:{sourceSessionSha256:string;dumpSha256:string;captureSha256:string}, variants:{nodeId:string;name:string}[]):CapturedCallerInputs {
 const rows=preview.variants.map((v:any)=>({nodeId:v.nodeId,key:v.key,axes:v.axes,children:Object.hasOwn(v.props??{},'children')?v.props.children:undefined})).sort((a:any,b:any)=>a.nodeId.localeCompare(b.nodeId));
 const body={version:1 as const,fileKey:target.fileKey,nodeId:target.nodeId,contractSha256:target.contractSha256,nativeSha256:target.nativeSha256,...hashes,profileSha256:preview.profileSha256,previewSha256:preview.sha256,rows};
 const input={...body,sha256:digest(body)};validate(input,variants);return input;
}
function validate(input:CapturedCallerInputs, variants:{nodeId:string;name:string}[]) {
 const {sha256,...body}=input;
 if(input.version!==1||digest(body)!==sha256||Object.keys(body).sort().join()!=='captureSha256,contractSha256,dumpSha256,fileKey,nativeSha256,nodeId,previewSha256,profileSha256,rows,sourceSessionSha256,version')fail();
 if(!input.fileKey||!input.nodeId||!Object.entries(body).filter(([k])=>k.endsWith('Sha256')).every(([,v])=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)))fail();
 if(!Array.isArray(input.rows)||!input.rows.length||input.rows.length!==variants.length||new Set(variants.map(v=>v.nodeId)).size!==variants.length)fail();
 const ids=new Set(),keys=new Set();
 for(const r of input.rows){
  if(Object.keys(r).sort().join()!=='axes,children,key,nodeId'||typeof r.nodeId!=='string'||!r.nodeId||ids.has(r.nodeId)||typeof r.key!=='string'||!r.key||keys.has(r.key)||typeof r.children!=='string'||!r.axes||typeof r.axes!=='object'||Array.isArray(r.axes)||!Object.values(r.axes).every(v=>typeof v==='string'))fail();
  ids.add(r.nodeId);keys.add(r.key);if(variants.find(v=>v.nodeId===r.nodeId)?.name!==names(r.axes))fail();
 }
}
export function applyCapturedCallerInputs<T extends {nodeId:string;figmaName:string;props:Record<string,unknown>}>(cases:T[],contract:any,input:CapturedCallerInputs|undefined,dumpSha256:string,captureSha256?:string):T[] {
 if(!input)return cases;
 validate(input,cases.map(c=>({nodeId:c.nodeId,name:c.figmaName})));
 const anchor=contract.bindings?.figma?.anchors;
 if(anchor?.fileKey!==input.fileKey||anchor?.nodeId!==input.nodeId||input.dumpSha256!==dumpSha256||input.captureSha256!==captureSha256)fail();
 const prop=contract.props?.find((p:any)=>p.name==='children'&&p.type==='text'&&p.bindings?.code?.prop==='children'&&p.bindings?.figma?.kind==='TEXT');
 if(!prop||typeof prop.default!=='string'||contract.props.filter((p:any)=>p.type==='text'&&p.bindings?.figma?.kind==='TEXT').length!==1)fail();
 return cases.map(c=>{const row=input.rows.find(r=>r.nodeId===c.nodeId)!;
  // Keep the existing fixed text-control oracle; varying caller labels are not supported by this slice.
  if(row.children!==prop.default)fail();return {...c,props:{...c.props,children:row.children}};
 });
}
