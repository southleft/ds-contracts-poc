import test from 'node:test';import assert from 'node:assert/strict';import {ownBridge} from '../src/mcp/shared-backend.mjs';
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
test('root/library/root loans share one transport and only the host closes it',async()=>{
 let starts=0,closes=0;const calls=[],owner=ownBridge(async()=>{starts++;return {ready:async key=>calls.push(key),close:async()=>{closes++;}};});
 for(const key of ['root','library','root']){const b=await owner.borrow('server');await b.ready(key);await b.close();assert.equal(closes,0);}
 assert.deepEqual(calls,['root','library','root']);assert.equal(starts,1);await owner.close();await owner.close();assert.equal(closes,1);await assert.rejects(owner.borrow('server'),/closed/);
});
test('concurrent startup shares one promise; server replacement refuses',async()=>{
 const wait=deferred();let starts=0,closes=0;const owner=ownBridge(async()=>{starts++;await wait.promise;return {close:async()=>{closes++;}};});
 const a=owner.borrow('server'),b=owner.borrow('server');await Promise.resolve();assert.equal(starts,1);await assert.rejects(owner.borrow('different'),/server-changed/);wait.resolve();await Promise.all([a,b]);await owner.close();assert.equal(closes,1);
});
test('failed startup can retry without a stale rejected owner',async()=>{
 let starts=0,closes=0;const owner=ownBridge(async()=>{if(++starts===1)throw Error('startup failed');return {close:async()=>{closes++;}};});
 await assert.rejects(owner.borrow('server'),/startup failed/);await owner.borrow('server');assert.equal(starts,2);await owner.close();assert.equal(closes,1);
});
test('shutdown during startup aborts and waits for eventual transport cleanup',async()=>{
 const wait=deferred();let signal,closes=0;const owner=ownBridge(async(_file,options)=>{signal=options.signal;await wait.promise;return {close:async()=>{closes++;}};});
 const a=owner.borrow('server');await Promise.resolve();const rejected=assert.rejects(a,/owner-closed/);const stopped=owner.close();assert(signal.aborted);wait.resolve();await rejected;await stopped;assert.equal(closes,1);
});
test('cancelled startup refuses both waiters and permits a later new connection',async()=>{
 let starts=0;const owner=ownBridge(async(_file,{signal})=>{if(++starts===1)await new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true}));return {close:async()=>{}};});
 const c=new AbortController(),a=owner.borrow('server',{signal:c.signal}),b=owner.borrow('server');const errors=[assert.rejects(a,/aborted/),assert.rejects(b,/aborted/)];await Promise.resolve();c.abort();await Promise.all(errors);await owner.borrow('server');assert.equal(starts,2);await owner.close();
});
test('transport cleanup failure remains visible',async()=>{
 const owner=ownBridge(async()=>({close:async()=>{throw Error('cleanup failed');}}));await owner.borrow('server');await assert.rejects(owner.close(),/cleanup failed/);await assert.rejects(owner.close(),/cleanup failed/);
});
