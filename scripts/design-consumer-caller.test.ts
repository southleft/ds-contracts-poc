import test from 'node:test';import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';import {canonicalJson} from '../core/contract-provenance.js';
import {capturedCallerInputs,applyCapturedCallerInputs} from './design-consumer-caller.js';
const hash='a'.repeat(64),target={fileKey:'file',nodeId:'root',contractSha256:hash,nativeSha256:hash};
const variants=[{nodeId:'n1',name:'Size=Small'},{nodeId:'n2',name:'Size=Large'}];
const preview={sha256:hash,profileSha256:hash,variants:variants.map((v,i)=>({nodeId:v.nodeId,key:String(i),axes:{Size:i?'Large':'Small'},props:{children:'Label',disabled:true}}))};
const hashes={sourceSessionSha256:hash,dumpSha256:hash,captureSha256:hash};
const contract={bindings:{figma:{anchors:target}},props:[{name:'children',type:'text',default:'Label',bindings:{code:{prop:'children'},figma:{kind:'TEXT'}}}]};
const cases=variants.map(v=>({nodeId:v.nodeId,figmaName:v.name,props:{disabled:false}}));
const apply=(input:any,c=contract)=>applyCapturedCallerInputs(cases,c,input,hash,hash);
const resign=(input:any)=>{const{sha256,...body}=input;input.sha256=createHash('sha256').update(canonicalJson(body)).digest('hex');return input;};
test('captured caller text joins exact IDs and axes without changing other props or legacy cases',()=>{
 const input=capturedCallerInputs(target,preview,hashes,variants),mapped=apply(input);
 assert.strictEqual(apply(undefined),cases);assert.deepEqual(mapped,cases.map(c=>({...c,props:{disabled:false,children:'Label'}})));
 assert.deepEqual(capturedCallerInputs(target,{...preview,variants:[...preview.variants].reverse()},hashes,variants),input);
 assert.deepEqual(apply(resign({...input,rows:[...input.rows].reverse()})),mapped);assert(cases.every(c=>!Object.hasOwn(c.props,'children')));
});
test('captured caller inputs refuse incomplete, foreign, changed or unsupported inputs',()=>{
 const input=capturedCallerInputs(target,preview,hashes,variants);
 const changes=[(v:any)=>v.rows.pop(),(v:any)=>v.rows[0]=v.rows[1],(v:any)=>v.rows[0].key=v.rows[1].key,(v:any)=>v.rows[0].nodeId='foreign',
  (v:any)=>v.rows[0].axes.Size='Other',(v:any)=>delete v.rows[0].children,(v:any)=>v.rows[0].children=false,(v:any)=>v.rows[0].children='Other',
  (v:any)=>v.rows[0].props={style:{color:'red'}},(v:any)=>v.nodeId='returned-root',(v:any)=>v.fileKey='another-file',
  (v:any)=>v.dumpSha256='b'.repeat(64),(v:any)=>v.captureSha256='b'.repeat(64),(v:any)=>v.previewSha256='',(v:any)=>v.rows=[]];
 for(const change of changes){const v=structuredClone(input);change(v);assert.throws(()=>apply(resign(v)),/caller-inputs-mismatch/);}
 const altered=structuredClone(input);altered.rows[0].children='changed';assert.throws(()=>apply(altered),/caller-inputs-mismatch/);
 assert.throws(()=>apply(input,{...contract,props:[]}),/caller-inputs-mismatch/);
 const other={...contract.props[0],name:'label'};
 for(const props of [[other,...contract.props],[...contract.props,other]])assert.throws(()=>apply(input,{...contract,props}),/caller-inputs-mismatch/);
 assert.throws(()=>capturedCallerInputs(target,{...preview,variants:[preview.variants[0]]},hashes,variants),/caller-inputs-mismatch/);
 assert.throws(()=>capturedCallerInputs(target,preview,hashes,[variants[0],variants[0]]),/caller-inputs-mismatch/);
});
