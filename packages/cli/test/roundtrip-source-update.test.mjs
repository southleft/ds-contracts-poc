import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
import {authoredFixture} from './roundtrip-fixture.mjs';import {inspectProfile} from '../src/roundtrip/profile.mjs';
import {canonical,hash,values,contractFromCapture,makePlan} from '../src/roundtrip/surface.mjs';import {seal} from '../src/roundtrip/model.mjs';
import {reviewSource,applySourceReview,appearanceDelta,captureDirectory} from '../src/roundtrip/source-update.mjs';
import {readSourceImportTarget} from '../src/roundtrip/source-session.mjs';
import {radiusPatch} from '../src/roundtrip/source-radius-patch.mjs';import {runRoundtrip} from '../src/roundtrip/index.mjs';
async function fixture(t){
 const f=authoredFixture(t);f.P.stylesheet='style.css';f.P.figma={fileKey:'fixture',page:'Page 1',prefix:'Control'};f.save('style.css','6');
 const capture=async(P,root,out)=>{fs.mkdirSync(out,{recursive:true});const captured={variants:P.appearance.variants.map(v=>({key:v.key,axes:v.axes,parts:Object.fromEntries(Object.entries(P.appearance.parts).map(([id,p])=>[id,{styles:{...Object.fromEntries(Object.entries(values(p,v.axes)).map(([k,c])=>[k,c.value])),...(p.kind==='frame'?{radius:Number(f.read('style.css'))}:{})},tokens:{}}]))})),assets:{},gaps:[]};
  const B=inspectProfile(P,root),html='captured radius '+f.read('style.css');B.components[B.root].appearance=contractFromCapture(P.appearance,captured,{kind:'code-capture',sha256:hash(captured),previewSha256:hash(html),pairing:{sha256:hash(P)}});seal(B);
  const inputs=['style.css','source.tsx'].map(n=>({file:path.join(root,n),sha256:hash(f.read(n))}));
  for(const [n,v]of Object.entries({'bundle.json':B,'capture.json':captured,'source-inputs.json':inputs}))fs.writeFileSync(path.join(out,n),canonical(v));fs.writeFileSync(path.join(out,'preview.html'),html);return B;
 };
 const nativeRows=B=>makePlan(B.components[B.root].appearance).variants.map(v=>({...v,id:'v-'+v.key,instances:{},parts:Object.fromEntries(Object.entries(v.parts).map(([id,p])=>[id,{...p,id:v.key+'-'+id}]))}));
 const B=await capture(f.P,f.dir,path.join(f.dir,'capture')),native={parent:{component:B.root,id:'set'},components:{[B.root]:{id:'set',revision:B.components[B.root].revision}},tokens:{},variants:nativeRows(B)};
 const state={version:1,stage:'ready',root:f.dir,profile:f.P,bundle:B,native,inputs:JSON.parse(f.read('capture/source-inputs.json'))};f.save('session.json',state);f.save('bundle.json',B);return {...f,state,capture,nativeRows};
}
test('review keeps accepted capture intact; exact approval prepares a resumable same-link update',async t=>{
 const f=await fixture(t),before=f.read('session.json'),preview=f.read('capture/preview.html');f.save('style.css','10');
 const review=await reviewSource(f.dir,f.state,f.capture,{});assert.equal(review.edits.length,4);assert.equal(f.read('session.json'),before);assert.equal(f.read('capture/preview.html'),preview);
 assert.throws(()=>applySourceReview(f.dir,f.state,'0'.repeat(64),()=>''),/digest mismatch/);
 const applied=applySourceReview(f.dir,f.state,review.digest,(_b,o)=>{assert.deepEqual(o.expected,f.state.native);return 'guarded native program';});
 assert.equal(applied.next.stage,'awaiting-figma');assert.deepEqual(applied.next.native,f.state.native);assert.equal(applied.next.sourceUpdate.length,4);
 assert.equal(fs.readFileSync(path.join(captureDirectory(f.dir,applied.next),'preview.html'),'utf8'),'captured radius 10');
 const rows=f.nativeRows(applied.next.bundle);f.save('accepted.json',{...f.state.native,variants:rows});
 await runRoundtrip(['accept','--session',f.dir,'--snapshot',path.join(f.dir,'accepted.json')],{log(){}});
 const ready=JSON.parse(f.read('session.json'));assert.equal(ready.stage,'ready');assert.equal(ready.sourceUpdate,undefined);assert.equal(ready.captureDirectory,applied.next.captureDirectory);assert.equal(readSourceImportTarget(f.dir,true).preview.html,'captured radius 10');
});
test('stale source, dependencies, measurements and baseline refuse without replacing accepted evidence',async t=>{
 const f=await fixture(t);f.save('style.css','10');const r=await reviewSource(f.dir,f.state,f.capture,{}),before=f.read('session.json'),candidate=JSON.parse(f.read('source-review.json')).captureDirectory;
 for(const [file,value]of [['style.css','12'],['source.tsx','changed behavior'],[candidate+'/capture.json','{}'],['session.json',before+' ']]){
  const original=f.read(file);f.save(file,value);assert.throws(()=>applySourceReview(f.dir,f.state,r.digest,()=>''));f.save(file,original);assert.equal(f.read('session.json'),before);
 }
 const changed=structuredClone(f.state.bundle);changed.components[changed.root].appearance.parts.caption.styles.color.base.value='#fff';assert.throws(()=>appearanceDelta(f.state.bundle,changed),/unsupported source appearance/);
 assert.throws(()=>captureDirectory(f.dir,{captureDirectory:'../outside'}),/invalid capture directory/);
 await runRoundtrip(['discard','--session',f.dir],{log(){}});assert.throws(()=>applySourceReview(f.dir,f.state,r.digest,()=>''),/ENOENT/);
 const fresh=await reviewSource(f.dir,f.state,f.capture,{});assert.notEqual(fresh.digest,r.digest);applySourceReview(f.dir,f.state,fresh.digest,()=> 'new approval');
});
function native(){
 const nodes={a:{id:'a',type:'COMPONENT',cornerRadius:6},b:{id:'b',type:'FRAME',cornerRadius:2}},revisions={root:{revision:'old'}};
 const shot=async()=>({components:structuredClone(revisions),variants:[{key:'default',parts:{root:{id:'a',styles:{radius:nodes.a.cornerRadius},tokens:{}},box:{id:'b',styles:{radius:nodes.b.cornerRadius},tokens:{}}}}]});
 return {nodes,revisions,shot,async context(){return {R:{expected:await shot(),appearance:{variants:[{key:'default',parts:{root:{kind:'frame',styles:{radius:10}},box:{kind:'frame',styles:{radius:4}}}}]},sourceDelta:[{variant:'default',part:'root',field:'radius',before:6,after:10},{variant:'default',part:'box',field:'radius',before:2,after:4}]},B:{components:{root:{revision:'new'}}},components:{root:{getSharedPluginData:()=>revisions.root.revision,setSharedPluginData:(_a,_b,v)=>{revisions.root.revision=v;}}},shot,stable:canonical,figma:{getNodeByIdAsync:async id=>nodes[id]}}},async base(){revisions.root.revision='new';return {status:'patched',after:await shot()};}};
}
test('generic frame patch preserves IDs, replays exactly, and refuses conflicting or unreviewed values',async()=>{
 const f=native(),c=await f.context(),r=await radiusPatch(c,()=>f.base());assert.equal(r.after.variants[0].parts.box.id,'b');assert.equal(f.nodes.b.cornerRadius,4);
 assert.equal((await radiusPatch(c,()=>{throw Error('must not replay');})).status,'unchanged');f.nodes.b.cornerRadius=9;await assert.rejects(radiusPatch(c,()=>f.base()),/native revision conflict/);
 const g=native(),d=await g.context();d.R.appearance.variants[0].parts.root.styles.radius=12;await assert.rejects(radiusPatch(d,()=>g.base()),/delta differs/);assert.equal(g.nodes.a.cornerRadius,6);
});
test('partial mutation rolls back; a failed setter and concurrent edit are distinguished',async()=>{
 for(const contested of [false,true]){const f=native(),c=await f.context(),before=await f.shot();await assert.rejects(radiusPatch(c,()=>{if(contested)f.nodes.a.cornerRadius=17;throw Error('injected failure');}),contested?/rollback incomplete/:/injected failure/);if(contested){assert.equal(f.nodes.a.cornerRadius,17);assert.equal(f.nodes.b.cornerRadius,2);}else assert.deepEqual(await f.shot(),before);}
 const f=native(),c=await f.context();Object.defineProperty(f.nodes.b,'cornerRadius',{get:()=>2,set:()=>{throw Error('setter refused');}});await assert.rejects(radiusPatch(c,()=>f.base()),e=>e.message==='setter refused');assert.equal(f.nodes.a.cornerRadius,6);
});

test('sync refuses a stale approved source before serving and again after waiting for its driver',async t=>{
 const f=await fixture(t);f.save('style.css','10');const r=await reviewSource(f.dir,f.state,f.capture,{});applySourceReview(f.dir,f.state,r.digest,()=> 'unused');
 f.save('style.css','12');await assert.rejects(runRoundtrip(['sync','--session',f.dir,'--port','9233'],{driver:'fixture driver',log(){}}),/source changed before dispatch/);f.save('style.css','10');
 const running=runRoundtrip(['sync','--session',f.dir,'--port','9233'],{driver:'fixture driver',log(){}}),refused=assert.rejects(running,/source changed before dispatch/),base='http://127.0.0.1:9233';
 let claim;for(let i=0;i<100&&!claim;i++){try{claim=await (await fetch(base+'/claim')).json();}catch{await new Promise(resolve=>setTimeout(resolve,20));}}
 assert(claim?.session);const get=async p=>(await fetch(base+p)).json(),query='?session='+claim.session,token=await get('/next'+query);assert(token.id.startsWith('tokens:'));
 await fetch(base+'/result'+query,{method:'POST',body:JSON.stringify({id:token.id,value:{value:null}})});f.save('style.css','12');
 const result=await get('/next'+query);assert.match(result.refused,/source changed before dispatch/);assert.equal(result.program,undefined);await refused;
 assert.equal(JSON.parse(f.read('session.json')).stage,'awaiting-figma');
});
