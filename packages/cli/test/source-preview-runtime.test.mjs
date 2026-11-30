import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PassThrough} from 'node:stream';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {readMessages,snapshot,MAX_CONTROLS,dockerLauncher} from '../src/source-preview-runtime.mjs';

function decode(parts,maxBytes=64){
  const stream=new PassThrough(),values=[],errors=[];
  readMessages(stream,v=>values.push(v),e=>errors.push(e.message),{maxBytes});
  for(const part of parts)if(!stream.destroyed)stream.write(part);
  return {stream,values,errors};
}
test('UTF-8 and multiple messages survive every byte split',()=>{
  const bytes=Buffer.from('{"label":"✓"}\n{"id":2}\n');
  for(let i=1;i<bytes.length;i++){
    const r=decode([bytes.subarray(0,i),bytes.subarray(i)]);
    assert.deepEqual(r.values,[{label:'✓'},{id:2}]);assert.deepEqual(r.errors,[]);r.stream.destroy();
  }
});
test('byte limits apply before a newline or JSON parse',()=>{
  for(const parts of [[Buffer.alloc(65,32)],['"',Buffer.alloc(63,32),'"\n']]){
    const r=decode(parts);assert.equal(r.stream.destroyed,true);assert.equal(r.values.length,0);assert.deepEqual(r.errors,['Renderer message exceeds byte limit']);
  }
  const r=decode(['"'+ 'x'.repeat(62)+'"\n']);assert.equal(r.values[0].length,62);r.stream.destroy();
});
test('invalid JSON, UTF-8 and trailing fragments fail once',async()=>{
  for(const bytes of [Buffer.from('not-json\n'),Buffer.from([34,255,34,10])]){
    const r=decode([bytes]);assert.deepEqual(r.errors,['Invalid renderer message']);assert.equal(r.values.length,0);
  }
  const r=decode(['{"id":']);r.stream.end();await new Promise(resolve=>setImmediate(resolve));assert.deepEqual(r.errors,['Incomplete renderer message']);
});
test('wrong ids, duplicate controls, focus and excessive fields are refused',()=>{
  const valid={id:7,html:'<button>✓</button>',ids:['1:1'],focusedId:'1:1'};
  assert.deepEqual(snapshot({...valid,unexpected:'not forwarded'},7),valid);
  for(const edit of [{id:8},{ids:['1:1','1:1']},{ids:['[onclick]']},{focusedId:'2:1'},{html:null},{ids:Array(MAX_CONTROLS+1).fill('1:1')},{error:'x'.repeat(513)}])assert.throws(()=>snapshot({...valid,...edit},7));
  assert.deepEqual(snapshot({id:7,error:'Source refused'},7),{id:7,error:'Source refused'});
});
test('a rejected response closes the stream and cannot be followed by success',()=>{
  const stream=new PassThrough(),errors=[],values=[];
  readMessages(stream,v=>{values.push(snapshot(v,1));},e=>errors.push(e.message));
  stream.write('{"id":2}\n{"id":1,"html":"","ids":[],"focusedId":null}\n');
  assert.equal(stream.destroyed,true);assert.deepEqual(values,[]);assert.deepEqual(errors,['Invalid renderer message']);
});
test('unchanged acknowledgements remain bound to the current request',()=>{
  assert.deepEqual(snapshot({id:9,unchanged:true,html:'discarded'},9),{id:9,unchanged:true});
  assert.throws(()=>snapshot({id:8,unchanged:true},9));
  assert.throws(()=>snapshot({id:9,unchanged:'true'},9));
});

test('launcher requires an image digest and rejects already cancelled work before Docker',async()=>{
  assert.throws(()=>dockerLauncher({image:'mutable-tag'}),/exact local image digest/);
  const signal=AbortSignal.abort();
  await assert.rejects(dockerLauncher({image:'sha256:'+'0'.repeat(64)})(signal),/stopped before launch/);
});

test('failed startup preserves a removal failure and distinguishes successful cleanup',async()=>{
  const parent=new URL('../../../private/',import.meta.url);mkdirSync(parent,{recursive:true});
  const root=mkdtempSync(fileURLToPath(new URL('preview-',parent))),path=process.env.PATH;
  try{
    writeFileSync(root+'/docker',`#!${process.execPath}
const fs=require('node:fs'),root=${JSON.stringify(root)},command=process.argv[2];
fs.appendFileSync(root+'/calls',command+'\\n');
process.exit(command==='rm'&&!fs.existsSync(root+'/reject-removal')?0:1);
`,{mode:0o755});
    writeFileSync(root+'/package.json','{"type":"commonjs"}');process.env.PATH=root;
    for(const failRemoval of [false,true]){
      if(failRemoval)writeFileSync(root+'/reject-removal','yes');
      await assert.rejects(dockerLauncher({image:'sha256:'+'0'.repeat(64),rendererPath:root,playwrightDir:root})(new AbortController().signal),error=>{
        if(failRemoval){
          assert.equal(error.code,'source-preview-cleanup-failed');assert(error.cause instanceof AggregateError);
          assert.equal(error.cause.errors.length,2);
        }else assert.equal(error.code,1);
        return true;
      });
    }
    assert.equal(readFileSync(root+'/calls','utf8'),'create\nrm\ncreate\nrm\n');
  }finally{if(path===undefined)delete process.env.PATH;else process.env.PATH=path;rmSync(root,{recursive:true,force:true});}
});
