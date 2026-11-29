import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {authoredFixture} from './roundtrip-fixture.mjs';
import {inspectProfile} from '../src/roundtrip/profile.mjs';
import {emitSystem} from '../src/roundtrip/figma.mjs';
import {seal} from '../src/roundtrip/model.mjs';
import {capturedTokensFromDump,capturedTokensDocument} from '../../../core/captured-tokens.js';
import {flattenTokens} from '../../../core/tokens.js';
import {revisionOf} from '../../../core/contract-provenance.js';
import {nativeFixturePreparation,nativeFixtureHost} from '../../../source-reference/native-operation-test-fixture.js';
import {emitNativeTokenContextScript} from '../../../core/token-set.js';

const captureCode=fs.readFileSync(new URL('../../../extract/figma/dump.plugin.js',import.meta.url),'utf8');
const execute=(figma:any,code:string)=>vm.runInNewContext('(async()=>{'+code+'\n})()',{figma,console:{log(){}}});
const plain=(v:any)=>JSON.parse(JSON.stringify(v));
const capture=(figma:any,id:string)=>execute(figma,captureCode.replace('const TARGET_SET_IDS = [];','const TARGET_SET_IDS = '+JSON.stringify([id])+';')).then(plain);
test('declared lineage crosses source write, native capture, DTCG, fresh allocation and recapture',async t=>{
  const f=authoredFixture(t),B=inspectProfile(f.P,f.dir);
  B.system.tokens=f.B.system.tokens;Object.values(B.system.tokens).forEach((v:any)=>{v.scopes=[];});
  B.system.tokens.primitive.value='#000000';
  for(const [i,tier] of ['primitive','semantic','component'].entries())B.system.tokens['size.'+tier]={
    ...B.system.tokens[tier],id:'size.'+tier,type:'dimension',css:'--size-'+tier,
    ...(i?{alias:'size.'+(i===1?'primitive':'semantic')}:{value:'20px'}),source:{...B.system.tokens[tier].source,path:['size',tier,'$value']}};
  const appearance=structuredClone(f.P.appearance);appearance.parts.root.styles=structuredClone(appearance.parts.root.styles);
  appearance.parts.root.styles.fill.base={value:'#000000',token:'component'};
  appearance.parts.caption.styles.color.base={value:'#000000'};
  appearance.parts.caption.styles['font-size'].base={value:20,token:'size.component'};
  B.components[B.root].appearance=appearance;seal(B);
  const create=async(enabled:boolean)=>{
    const {figma}=nativeFixtureHost({consumerVariableModes:true});figma.fileKey='fixture';
    figma.currentPage.loadAsync=async()=>{};figma.listAvailableFontsAsync=async()=>[{fontName:{family:'Inter',style:'Regular'}}];
    // Native text bindings read back as per-range arrays; the general mock is scalar.
    const createText=figma.createText;figma.createText=()=>{const n=createText(),bind=n.setBoundVariable.bind(n);n.fontWeight=400;
      n.setBoundVariable=(field:string,v:any)=>{bind(field,v);if(field==='fontSize')n.boundVariables[field]=[n.boundVariables[field]];};return n;};
    const program=emitSystem(B,{fileKey:'fixture',page:'Page 1',prefix:'Lineage',x:0,y:0,tokenLineage:enabled});
    assert.equal(program,emitSystem(B,{fileKey:'fixture',page:'Page 1',prefix:'Lineage',x:0,y:0,tokenLineage:enabled}));
    const result=await execute(figma,program);assert.equal(result.status,'created',JSON.stringify(result));return {figma,id:result.snapshot.parent.id,dump:await capture(figma,result.snapshot.parent.id)};
  };
  const legacy=await create(false),source=await create(true);
  assert.equal(legacy.dump._tokenLineage,undefined);
  const layer=capturedTokensFromDump(source.dump)!;
  const values=(entries:any[])=>entries.map(({source,lineage,...rest})=>rest);
  assert.deepEqual(values(layer.entries),values(capturedTokensFromDump(legacy.dump)!.entries));
  assert.equal(layer.entries.filter(e=>e.lineage).length,6);
  for(const e of layer.entries){assert.equal(e.lineage?.tier,e.path.split('.').at(-1));assert.deepEqual(e.lineage?.source,B.system.tokens[e.path].source);assert.equal(e.source?.tier,'unspecified');}
  assert.match(capturedTokensDocument(source.dump)!.receipt,/6 joined, 0 observed but unjoined, 0 entries unknown/);
  const input=(nativeFixturePreparation({id:'lineage',fileKey:'fixture'}).plan as any).plan.tokenInput;
  input.tokenPaths=['component','size.component'];input.modes[0].tokens=layer.tree;input.modes[0].tokenTreeRevision=revisionOf(layer.tree);
  const host=nativeFixtureHost({consumerVariableModes:true});host.figma.fileKey='fixture';
  const unused=host.figma.variables.createVariableCollection('Unrelated');
  for(let i=0;i<10;i++)host.figma.variables.createVariable('unused'+i,unused,'COLOR');
  const written=plain(await execute(host.figma,emitNativeTokenContextScript(input,true).script));assert.equal(written.status,'created-candidate');
  const all=await host.figma.variables.getLocalVariablesAsync(),vars=all.filter((v:any)=>v.getSharedPluginData('ds_contracts','tokenLineageV1'));
  assert.equal(vars.length,6);
  for(const v of vars){const envelope=JSON.parse(v.getSharedPluginData('ds_contracts','tokenLineageV1'));assert.equal(envelope.variableId,v.id);assert.equal(envelope.fileKey,'fixture');assert.deepEqual(envelope.lineage,layer.entries.find(e=>e.path===envelope.lineage.tokenId)!.lineage);assert(!Object.hasOwn(source.dump._tokenLineage,v.id));}
  const component=host.figma.createComponent();component.name='Returned';host.figma.currentPage.appendChild(component);
  const root=vars.find((v:any)=>JSON.parse(v.getSharedPluginData('ds_contracts','tokenLineageV1')).lineage.tokenId==='component');
  component.fills=[host.figma.variables.setBoundVariableForPaint({type:'SOLID',color:{r:0,g:0,b:0}},'color',root)];
  component.resize(20,20);component.setBoundVariable('width',vars.find((v:any)=>JSON.parse(v.getSharedPluginData('ds_contracts','tokenLineageV1')).lineage.tokenId==='size.component'));
  const returned=capturedTokensFromDump(await capture(host.figma,component.id))!;
  assert.deepEqual(returned.entries.map(e=>e.lineage),layer.entries.map(e=>e.lineage));
  for(const [path,leaf] of flattenTokens(layer.tree))assert.equal(flattenTokens(returned.tree).get(path)!.value,leaf.value);
  component.name='_tokenLineage';await assert.rejects(capture(host.figma,component.id),/SET_NAME/);
  const noMetadata=await create(false),varsWithout=await noMetadata.figma.variables.getLocalVariablesAsync();
  assert(varsWithout.every((v:any)=>!v.getSharedPluginData('ds_contracts','tokenLineageV1')));
  const variable=(await source.figma.variables.getLocalVariablesAsync())[0],original=variable.getSharedPluginData.bind(variable);let reads=0;
  variable.getSharedPluginData=(ns:string,key:string)=>key==='tokenLineageV1'&&++reads===2?'changed':original(ns,key);
  const conflict=await capture(source.figma,source.id);assert.equal(conflict._tokenLineage[variable.id],null);
  assert.throws(()=>capturedTokensFromDump(conflict),/captured-token-lineage-invalid/);
  const bad=structuredClone(B);bad.system.tokens.primitive.source.sha256='bad';
  await assert.rejects(execute(source.figma,emitSystem(bad,{fileKey:'fixture',page:'Page 1',prefix:'Bad',tokenLineage:true})),/token-lineage-invalid/);
  f.P.figma.tokenLineage='true';assert.throws(()=>inspectProfile(f.P,f.dir),/invalid figma.tokenLineage/);
});

test('lineage intake rejects wrong attachments and malformed data without inferring direct token identity',()=>{
  const value={r:0,g:0,b:0,a:1},lineage={systemId:'declared',tokenId:'primitive',tier:'primitive',source:{file:'tokens.json',path:['primitive','$value'],sha256:'a'.repeat(64)}};
  const p={id:'p',name:'primitive',collectionId:'c',modeId:'m',modeName:'Light',resolvedType:'COLOR',value,selectedValue:value};
  const dump:any={_provenance:{fileKey:'file'},_variables:{primitive:{type:'COLOR',value:'#000000'},component:{type:'COLOR',value:'#000000'}},
    Subject:{setName:'Subject',variants:[{variableConsumers:{c:{...p,id:undefined,name:'component',selectedValue:{type:'VARIABLE_ALIAS',id:'p'},aliasChain:[p]}}}]},
    _tokenLineage:{p:JSON.stringify({version:1,fileKey:'file',variableId:'p',lineage})}};
  delete dump.Subject.variants[0].variableConsumers.c.id;
  assert.equal(capturedTokensFromDump(dump)!.entries.filter(e=>e.lineage).length,1);
  for(const bad of [null,[],42,'{',JSON.stringify({version:2}),JSON.stringify({version:1,fileKey:'other',variableId:'p',lineage}),JSON.stringify({version:1,fileKey:'file',variableId:'other',lineage}),JSON.stringify({version:1,fileKey:'file',variableId:'p',lineage:{...lineage,tier:'guessed'}})]){
    const d=structuredClone(dump);d._tokenLineage.p=bad;assert.throws(()=>capturedTokensFromDump(d),/token-lineage/);
  }
  const malformed=structuredClone(dump);malformed._tokenLineage=[];assert.throws(()=>capturedTokensFromDump(malformed),/token-lineage/);
  for(const _tokenLineage of [[],null,{p:'broken'}])assert.throws(()=>capturedTokensFromDump({_provenance:{fileKey:'file'},_tokenLineage}),/token-lineage/);
  const direct=structuredClone(dump);direct.Subject.variants[0].variableConsumers={p:{...p}};delete direct.Subject.variants[0].variableConsumers.p.id;
  assert(capturedTokensFromDump(direct)!.entries.every(e=>!e.lineage));assert.match(capturedTokensDocument(direct)!.receipt,/0 joined, 1 observed but unjoined/);
});
