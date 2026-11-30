import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { request } from 'node:http';
import { resolve } from 'node:path';
import { createServer } from 'vite';
import { sourcePreviewPlugin } from './source-preview.js';

function cache() { mkdirSync('private', {recursive:true}); return mkdtempSync(resolve('private/source-preview-test-')); }
test('development shutdown waits for renderer removal', async () => {
  const dir=cache(); let release=()=>{}, observed=()=>{}, completed=false;
  const hold=new Promise<void>(resolve=>{release=resolve;}), started=new Promise<void>(resolve=>{observed=resolve;});
  const plugin=sourcePreviewPlugin(process.cwd(),()=>({handle:async()=>{},close:async()=>{observed();await hold;}}));
  const server=await createServer({configFile:false,cacheDir:dir,plugins:[plugin],server:{host:'127.0.0.1',port:0,strictPort:false}});
  try {
    await server.listen();const closing=server.close().then(()=>{completed=true;});
    await started;await new Promise(resolve=>setTimeout(resolve,50));assert.equal(completed,false);
    release();await closing;assert.equal(completed,true);
  } finally { release();await server.close();rmSync(dir,{recursive:true,force:true}); }
});
test('development localhost works without executing source and refuses foreign hosts', async () => {
  const dir=cache(), server=await createServer({configFile:false,cacheDir:dir,plugins:[sourcePreviewPlugin(process.cwd())],server:{host:'localhost',port:0,strictPort:false}});
  try {
    await server.listen();const address=server.httpServer!.address();assert(address&&typeof address==='object');const url=`http://localhost:${address.port}/api/authored-preview`;
    assert.equal((await fetch(url)).status,200);
    for(const headers of [{Host:'invalid.example'},{Origin:'http://invalid.example'},{'Sec-Fetch-Site':'cross-site'}]) {
      const status=await new Promise<number|undefined>((resolve,reject)=>{const req=request(url,{headers},res=>{res.resume();resolve(res.statusCode);});req.on('error',reject);req.end();});
      assert.equal(status,403);
    }
  } finally { await server.close();rmSync(dir,{recursive:true,force:true}); }
});
