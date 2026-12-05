import test from 'node:test';import assert from 'node:assert/strict';import {PassThrough} from 'node:stream';
import {serve} from '../src/mcp/server.mjs';import {ownBridge} from '../src/mcp/shared-backend.mjs';
const deferred=()=>{let resolve;const promise=new Promise(r=>{resolve=r;});return {promise,resolve};};
for(const ending of ['eof','cancel'])test('shared in-flight '+ending+' drains before host-owned close',async()=>{
 const entered=deferred(),cancelled=deferred(),drain=deferred(),events=[];let starts=0,closes=0;
 const owner=ownBridge(async()=>{starts++;return {execute:async()=>{entered.resolve();await drain.promise;events.push('drained');throw Error('request-cancelled');},cancel:()=>{events.push('cancel');cancelled.resolve();},close:async()=>{events.push('closed');closes++;}};});
 const library=await owner.borrow('server');await library.close();const root=await owner.borrow('server');assert.equal(starts,1);assert.equal(closes,0);
 const input=new PassThrough(),output=new PassThrough();let stdout='';output.on('data',b=>{stdout+=b;});let work,stopped=false;
 const adapter={call:()=>work=root.execute(),cancel:async()=>{root.cancel();await work.catch(()=>{});},close:()=>root.close()};
 const done=(async()=>{try{await serve(adapter,input,output);}finally{await owner.close();stopped=true;}})();
 const send=value=>input.write(JSON.stringify({jsonrpc:'2.0',...value})+'\n');
 send({id:1,method:'initialize',params:{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'test',version:'1'}}});send({method:'notifications/initialized'});send({id:2,method:'tools/call',params:{name:'read_component_changes',arguments:{}}});await entered.promise;
 if(ending==='eof')input.end();else send({method:'notifications/cancelled',params:{requestId:2}});await cancelled.promise;
 assert.equal(stopped,false);assert.equal(closes,0);assert(!stdout.includes('request-cancelled'));drain.resolve();
 if(ending==='cancel'){await work.catch(()=>{});input.end();}
 await done;assert.equal(starts,1);assert.equal(closes,1);assert(events.indexOf('closed')>events.indexOf('drained'));
});
