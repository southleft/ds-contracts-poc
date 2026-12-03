import test from 'node:test';import assert from 'node:assert/strict';import {diagnoseComponent} from '../src/mcp/diagnostics.mjs';
const config={root:'/component',session:'/session',figmaServer:'/backend/local.js'},profile={figma:{fileKey:'authorized',page:'Review'},capture:{font:{family:'Geist',styles:{500:'Medium'}}}},inspection={inputs:{files:[{},{}]}};
const value={pageMatches:[{id:'1:2',name:'Review'}],fontFamily:'Geist',fontAvailable:true,missingStyles:[]};
test('unsupported Bridge port names the configuration repair instead of a plugin retry',async()=>{
 const message='Use FIGMA_WS_PORT from 9223–9232; leave other services running.';
 const r=await diagnoseComponent(config,profile,inspection,async()=>{throw Object.assign(Error(message),{code:'unsupported-bridge-port'});},()=>({status:0,stdout:'28'}));
 assert.equal(r.status,'prerequisites-blocked');assert.equal(r.checks.at(-1).next,message);assert.equal(r.checks.at(-1).name,'Owned Bridge host');
});
test('diagnostics qualify only observed prerequisites and return actionable failures',async()=>{
 let calls=0;const backend=async()=>({ready:async key=>assert.equal(key,'authorized'),execute:async op=>{calls++;assert(!op.code.includes('createFrame'));return {fileKey:'authorized',value};}});
 const healthy=await diagnoseComponent(config,profile,inspection,backend,()=>({status:0,stdout:'28.0\n'}));assert.equal(healthy.status,'prerequisites-checked');assert.equal(calls,1);assert(healthy.unchecked.includes('Chromium launch and rendered source'));
 const stopped=await diagnoseComponent(config,profile,inspection,async()=>{throw Error('port unavailable');},()=>({status:1}));assert.equal(stopped.status,'prerequisites-blocked');assert.match(stopped.checks.find(c=>c.name==='Docker engine').next,/Start Docker/);assert.match(stopped.checks.at(-1).next,/preserve any pending session/);
 const missing=await diagnoseComponent(config,profile,inspection,async()=>({ready:async()=>{},execute:async()=>({fileKey:'authorized',value:{...value,pageMatches:[],missingStyles:['Medium']}})}),()=>({status:0,stdout:'28'}));assert.equal(missing.status,'prerequisites-blocked');assert.deepEqual(missing.checks.find(c=>c.name==='Figma font').missingStyles,['Medium']);
});
test('port conflicts identify owned and other hosts without suggesting a broad stop',async()=>{
 const bridge={pid:123,serverRunning:false,port:null,preferredPort:'9230',fallback:false,startupError:'EADDRINUSE',connectedFiles:[],otherInstances:[{pid:456,port:'9230'}]};
 const r=await diagnoseComponent(config,profile,inspection,async()=>({status:async()=>bridge,ready:async()=>{throw Error('not connected');}}),()=>({status:0,stdout:'28'}));
 assert.equal(r.status,'prerequisites-blocked');const c=r.checks.find(x=>x.name==='Owned Bridge host');assert.equal(c.pid,123);assert.deepEqual(c.otherInstances,bridge.otherInstances);assert.match(c.next,/Leave other services running/);assert.match(c.next,/FIGMA_WS_PORT/);
});
test('closed owned transport directs host restart without touching Figma or other services',async()=>{
 const r=await diagnoseComponent(config,profile,inspection,async()=>({status:async()=>{throw Error('Connection closed');},ready:async()=>assert.fail('must not contact Figma')}),()=>({status:0,stdout:'28'}));const c=r.checks.at(-1);assert.equal(c.name,'Owned Bridge host');assert.match(c.next,/Restart only this MCP connection with the same root and session/);assert.match(c.next,/preserve any pending session/);assert.match(c.next,/Leave other services running/);
});
