import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
import {sessionFixture} from './roundtrip-fixture.mjs';
import {createLibraryRegistry} from '../src/mcp/library.mjs';
import {createRegisteredWorkflow} from '../src/mcp/registration.mjs';
import {canonical} from '../src/mcp/library-plan.mjs';
import {ownBridge} from '../src/mcp/shared-backend.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
test('actual root workflow and library child share transport across native prepare and read',async t=>{
 const f=sessionFixture(t),root=f.dir,session=path.join(root,'library'),directory=session+'.library';fs.mkdirSync(directory);const profile=f.state.profile;
 f.save('input.txt','input');f.save('control.json',{unchangedReview:true});f.save('profile.json',profile);f.save('library.library/member.json',canonical(profile));
 const inputs=[{file:path.join(root,'input.txt'),resolvedFile:path.join(root,'input.txt'),sha256:hash('input')}];f.save('template.json',{version:1,root,profile,bundle:f.B,inputs,stage:'starting'});
 const child=new URL('./mcp-child-fixture.mjs',import.meta.url).href;f.save('cli.mjs',`import ${JSON.stringify(child)};`);for(const file of ['figma-dump.plugin.js','figma-capture.plugin.js','generation-resources.mjs'])f.save(file,'// not executed: generation probe stops at target lookup');f.save('font.woff2','font');f.save('OFL.txt','license');const cli=path.join(root,'cli.mjs'),config={root,session,cli,runtime:[cli],profile:path.join(root,'profile.json'),figmaServer:'same-server'},plan={root,session,order:['member'],members:[{id:'member',profile,requires:[],inspection:{registrationFiles:inputs}}]};f.save('library.library/library.json',canonical({digest:hash(canonical(plan)),plan}));
 let connections=0,executions=0,closes=0;const owner=ownBridge(async()=>{connections++;return {ready:async()=>{},execute:async op=>{executions++;if(executions===4){assert.match(op.code,/getNodeByIdAsync/);throw Error('shared-generation-target-reached');}return {fileKey:profile.figma.fileKey,value:{board:'1:1',parent:{id:'1:2'},tokens:{},variants:[]}};},close:async()=>{closes++;}};});
 const registry=createLibraryRegistry(config,createRegisteredWorkflow(config,owner.borrow),owner.borrow);t.after(async()=>{await registry.close();await owner.close();});
 assert.equal((await registry.call('prepare_component',{})).status,'synchronized');assert.equal(connections,1);
 assert.equal((await registry.call('prepare_library',{})).status,'prepared');assert.equal(connections,1);assert.equal(closes,0);
 assert.equal((await registry.call('read_component_changes',{})).status,'unchanged');assert.equal(connections,1);assert.equal(executions,3);
 const previous=process.env.FIGMA_TOKEN;process.env.FIGMA_TOKEN='test-only-not-a-credential';try{await assert.rejects(registry.call('generate_component_from_figma',{operation:'shared',fileKey:'authorized',nodeId:'1:2',name:'@test/component',profile:{},fonts:{fonts:[{file:'font.woff2',license:{file:'OFL.txt'}}]}}),/shared-generation-target-reached/);}finally{if(previous===undefined)delete process.env.FIGMA_TOKEN;else process.env.FIGMA_TOKEN=previous;}
 assert.equal(connections,1);assert.equal(executions,4);assert.equal(closes,0);
 assert.equal((await registry.call('read_component_changes',{})).status,'unchanged');assert.equal(connections,1);assert.equal(executions,5);
 await registry.close();assert.equal(closes,0);await owner.close();assert.equal(closes,1);
});
