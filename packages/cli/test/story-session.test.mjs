import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
import {fixture} from './roundtrip-fixture.mjs';import {runRoundtrip} from '../src/roundtrip/index.mjs';import {hash} from '../src/roundtrip/surface.mjs';
import {resolveBundle,seal} from '../src/roundtrip/model.mjs';import {emitSystem} from '../src/roundtrip/figma.mjs';
import {createWorkflow} from '../src/mcp/workflow.mjs';import {readSourceImportTarget} from '../src/roundtrip/source-session.mjs';
test('failed story start cannot shed its opt-in or change source root on retry',async t=>{
 const f=fixture(t),P={capture:{storyExport:'Case'},figma:{}},dir=path.join(f.dir,'failed');f.save('profile.json',P);let calls=0;
 const args=['start','--profile',path.join(f.dir,'profile.json'),'--root',f.dir,'--out',dir],options={reader:{},captureSource:()=>{calls++;throw Error('render refused');},log(){}};
 await assert.rejects(runRoundtrip(args,options),/render refused/);const state=fs.readFileSync(path.join(dir,'session.json'),'utf8');assert.equal(JSON.parse(state).stage,'story-starting');
 for(const next of [{capture:{storyExport:'Case',storyOwnership:'declared-parts'},figma:{}},{capture:{},figma:{}},{...P,story:'different'},{capture:{storyExport:'Other'},figma:{}}]){f.save('profile.json',next);await assert.rejects(runRoundtrip(args,options),/story-start-profile-changed/);}
 f.save('profile.json',P);await assert.rejects(runRoundtrip(args.map(a=>a===f.dir?path.dirname(f.dir):a),options),/story-start-root-changed/);assert.equal(calls,1);assert.equal(fs.readFileSync(path.join(dir,'session.json'),'utf8'),state);
 let status;await runRoundtrip(['status','--session',dir],{log:v=>status=v});assert.equal(status.reason,'story-capture-incomplete');
 fs.writeFileSync(path.join(dir,'session.json'),JSON.stringify({...JSON.parse(state),stage:'starting'}));await assert.rejects(runRoundtrip(args,options),/story-start-marker-changed/);fs.writeFileSync(path.join(dir,'session.json'),state);
 await assert.rejects(runRoundtrip(args,options),/render refused/);assert.equal(calls,2);
});
test('source-only start persists, reopens and refuses every native action without recapture',async t=>{
 const f=fixture(t),P={system:{id:'test'},component:{id:'parent'},story:'source.tsx',capture:{storyExport:'Populated'},figma:{}},dir=path.join(f.dir,'session');f.save('profile.json',P);let captures=0,view;
 const captureSource=async(p,r,out)=>{
  captures++;fs.mkdirSync(out,{recursive:true});const B=structuredClone(f.B),capture={observations:'source only'},preview='actual source preview',inputs=[{file:path.join(f.dir,'source.tsx'),sha256:hash(f.read('source.tsx'))}];
  B.components.parent.appearance={parts:{},variants:[],sources:{code:{sha256:hash(capture),previewSha256:hash(preview),pairing:{sha256:hash(p)},storybook:{export:p.capture.storyExport,indexSha256:inputs[0].sha256}}}};seal(B);
  for(const [name,value]of Object.entries({'profile.json':p,'bundle.json':B,'capture.json':capture,'preview.html':preview,'source-inputs.json':inputs}))f.save(path.relative(f.dir,path.join(out,name)),value);return B;
 };
 const run=(args)=>runRoundtrip(args,{reader:{},captureSource,log:v=>{view=v;}});
 await run(['start','--profile',path.join(f.dir,'profile.json'),'--root',f.dir,'--out',dir]);assert.equal(view.nativeReady,false);assert.equal(view.reason,'story-native-ownership-required');
 const stateFile=path.join(dir,'session.json'),original=fs.readFileSync(stateFile,'utf8'),state=JSON.parse(original);
 await run(['status','--session',dir]);assert.equal(view.stage,'source-captured');
 for(const action of ['prepare','accept','sync','read','review','apply','refresh','review-source','apply-source','discard'])await assert.rejects(run([action,'--session',dir]),/story-native-ownership-required/);
 assert.equal(captures,1);assert.equal(fs.readFileSync(stateFile,'utf8'),original);assert(!fs.existsSync(path.join(dir,'figma.js')));assert(!fs.existsSync(path.join(dir,'mcp-operation.json')));
 assert.throws(()=>emitSystem(state.bundle,{fileKey:'test',page:'Test',prefix:'Test'}),/story-native-ownership-required/);assert(resolveBundle(state.bundle).gaps.some(g=>g.code==='story-native-ownership-required'));
 assert.throws(()=>readSourceImportTarget(dir),/story-native-ownership-required/);
 let nativeCalls=0;const workflow=createWorkflow({profile:path.join(f.dir,'profile.json'),root:f.dir,session:dir,cli:new URL('../dist/cli.js',import.meta.url).pathname},{ready(){nativeCalls++;},execute(){nativeCalls++;},close(){}});t.after(()=>workflow.close());
 const status=await workflow.call('component_status');assert.equal(status.nativeReady,false);assert.equal(status.reason,'story-native-ownership-required');
 await assert.rejects(workflow.call('prepare_component'),/story-native-ownership-required/);assert.equal(nativeCalls,0);
 fs.writeFileSync(path.join(dir,'mcp-operation.json'),'{}');await assert.rejects(workflow.call('component_status'),/story-session-has-native-operation/);fs.unlinkSync(path.join(dir,'mcp-operation.json'));
 for(const mutate of [s=>{s.profile.capture.storyOwnership='declared-parts';s.reference={};},s=>delete s.profile.capture.storyExport,s=>delete s.bundle.components.parent.appearance.sources.code.storybook.export,s=>{s.stage='ready';s.native={};}]){
  const next=JSON.parse(original);mutate(next);fs.writeFileSync(stateFile,JSON.stringify(next));await assert.rejects(run(['status','--session',dir]),/story-session-marker-changed/);
 }fs.writeFileSync(stateFile,original);
 for(const name of ['profile.json','capture.json','preview.html','bundle.json','source-inputs.json']){
  const file=path.join(dir,'capture',name),before=fs.readFileSync(file);fs.writeFileSync(file,name.endsWith('.json')?'{}':'changed');await assert.rejects(run(['status','--session',dir]),/story-.*changed/);fs.writeFileSync(file,before);
 }
 f.save('source.tsx','changed story');await assert.rejects(run(['status','--session',dir]),/story-source-changed/);assert.equal(captures,1);
});
