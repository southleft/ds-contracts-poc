import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {fileURLToPath} from 'node:url';
import {createGeneration} from '../src/mcp/generation-job.mjs';
const base=fileURLToPath(new URL('../../../private/generation-tests',import.meta.url)),priorToken=process.env.FIGMA_TOKEN;process.env.FIGMA_TOKEN='test-only-not-a-credential';test.after(()=>{if(priorToken===undefined)delete process.env.FIGMA_TOKEN;else process.env.FIGMA_TOKEN=priorToken;});
fs.mkdirSync(base,{recursive:true});
for(const [label,node,allowed] of [
 ['set',{id:'1:2',name:'Subject',type:'COMPONENT_SET'},true],
 ['standalone',{id:'1:2',name:'Subject',type:'COMPONENT',parent:{type:'FRAME'}},true],
 ['variant',{id:'1:2',name:'Subject',type:'COMPONENT',parent:{type:'COMPONENT_SET'}},false],
 ['instance',{id:'1:2',name:'Subject',type:'INSTANCE'},false],
 ['frame',{id:'1:2',name:'Subject',type:'FRAME'},false],
 ['remote',{id:'1:2',name:'Subject',type:'COMPONENT',remote:true},false],
 ['missing',null,false],['different-id',{id:'1:3',name:'Subject',type:'COMPONENT'},false]
])test('real lookup '+label,async t=>{
 const root=fs.mkdtempSync(path.join(base,'lookup-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));const session=path.join(root,'session');fs.mkdirSync(session);
 for(const [name,bytes]of Object.entries({'font.woff2':'font','OFL.txt':'license','profile.json':'{}','fonts.json':JSON.stringify({fonts:[{file:'font.woff2',license:{file:'OFL.txt'}}]}),'cli.mjs':'throw Error("must not spawn");','dump.js':'const TARGET_SET_IDS = [];\nconst INCLUDE_DEPENDENCIES = false;','capture.js':"const CAPTURE_SET = '';\nconst CAPTURE_NODE_ID = '';"}))fs.writeFileSync(path.join(root,name),bytes);
 let captures=0;const backend={ready:async()=>{},execute:async op=>{if(!op.code.includes('getNodeByIdAsync')){captures++;throw Error('capture-reached');}return vm.runInNewContext('(async()=>{'+op.code+'})()',{figma:{fileKey:'authorized',getNodeByIdAsync:async id=>{assert.equal(id,'1:2');return node;}}});}};
 const job=createGeneration({root,session,out:path.join(session,'run'),fileKey:'authorized',nodeId:'1:2',name:'@test/subject',profile:'profile.json',fonts:'fonts.json',cli:path.join(root,'cli.mjs'),dumpScript:path.join(root,'dump.js'),captureScript:path.join(root,'capture.js')},backend);
 await assert.rejects(job.call(),allowed?/capture-reached/:/generation-(component-root-required|wrong-node)/);assert.equal(captures,allowed?1:0);
});
