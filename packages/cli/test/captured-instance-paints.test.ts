import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createFigmaMock} from '../../../scripts/plugin-engine-mock-figma.mjs';
import {scalarIdentityView,originalScalarNames} from '../../../core/captured-scalar-identity.js';
import {capturedTokensFromDump} from '../../../core/captured-tokens.js';
const code=readFileSync(new URL('../../../extract/figma/dump.plugin.js',import.meta.url),'utf8').replace('const TARGET_SETS = [];','const TARGET_SETS = ["PaintProbe"];');
const conventions=['captured-color-identity-paths'],rgba={r:Math.fround(.2),g:Math.fround(.4),b:Math.fround(.6),a:1};
async function fixture(channel='fill',root=false,change=false){
  const {figma:mock}=createFigmaMock({consumerVariableModes:true}),figma:any=mock,instances:any[]=[];
  const parent=figma.createComponent();parent.name='PaintProbe';figma.currentPage.appendChild(parent);
  for(let i=0;i<2;i++){
    const collection=figma.variables.createVariableCollection('Collection '+i),mode=collection.modes[0].modeId;
    const primitive=figma.variables.createVariable('ink/base',collection,'COLOR'),alias=figma.variables.createVariable('ink/foreground',collection,'COLOR');
    primitive.setValueForMode(mode,rgba);alias.setValueForMode(mode,{type:'VARIABLE_ALIAS',id:primitive.id});
    const main=figma.createComponent();main.name='Child '+i;main.fills=[];main.strokes=[];
    const child=figma.createRectangle();child.name='Paint';child.fills=[];child.strokes=[];main.appendChild(child);
    const instance=main.createInstance();instance.relativeTransform=[[1,0,0],[0,1,0]];instance.resize(20,20);instance.fills=[];instance.strokes=[];parent.appendChild(instance);instances.push(instance);
    const owner=root?instance:instance.children[0];
    owner[channel==='fill'?'fills':'strokes']=[{type:'SOLID',visible:false,color:{r:0,g:0,b:0}},figma.variables.setBoundVariableForPaint({type:'SOLID',color:{r:rgba.r,g:rgba.g,b:rgba.b},opacity:1},'color',alias)];
    if(change){const get=instance.getMainComponentAsync.bind(instance);instance.getMainComponentAsync=async()=>{owner[channel==='fill'?'fills':'strokes']=[];return get();};}
  }
  const capture=()=>vm.runInNewContext('(async()=>{'+code+'})()',{figma,console:{log(){}}}).then((v:any)=>JSON.parse(JSON.stringify(v)));
  return {capture,instances};
}
const nodes=(d:any)=>d.PaintProbe.variants[0].children;
test('shallow instance capture preserves exact descendant/root selected paint identity and immutable token graphs',async()=>{
  for(const channel of ['fill','stroke'])for(const root of [false,true]){
    const f=await fixture(channel,root),d=await f.capture(),before=JSON.stringify(d),ns=nodes(d);
    for(const [i,n]of ns.entries()){
      const w=n.instancePrimaryFillBinding;assert(w);assert.equal(w.instanceId,f.instances[i].id);
      assert.equal(w.ownerId,root?w.instanceId:f.instances[i].children[0].id);assert.equal(w.path.length,root?0:1);
      assert.equal(w.paintIndex,1);assert.equal(w.channel,channel);assert.equal(w.consumer.aliasChain.length,1);
      if(!root)assert(!n.variableConsumers,'descendant evidence never becomes a direct root binding');
      assert.equal(n.instancePrimaryFill.var,'ink/foreground');
    }
    assert.equal(scalarIdentityView(d).dump,d);if(root)assert.throws(()=>scalarIdentityView(d,['captured-scalar-identity-paths']),/numeric-alias-context/);
    else assert.equal(scalarIdentityView(d,['captured-scalar-identity-paths']).names.length,0);
    const view=scalarIdentityView(d,conventions),layer=originalScalarNames(capturedTokensFromDump(view.dump),view.names)!;
    assert.equal(view.names.length,4);assert.equal(layer.entries.length,4);assert.equal(layer.entries.filter(e=>e.reference).length,2);
    assert.equal(new Set(nodes(view.dump).map((n:any)=>n.instancePrimaryFill.var)).size,2);
    assert(layer.entries.every(e=>e.source?.originalName));assert.equal(JSON.stringify(d),before);
    assert.deepEqual(scalarIdentityView(d,conventions),view);
  }
});
test('ambiguous hints refuse absent, foreign, inconsistent or unsupported paint witnesses',async()=>{
  const d=await(await fixture()).capture();
  const mutations=[(n:any)=>delete n.instancePrimaryFillBinding,(n:any)=>n.instancePrimaryFillBinding.instanceId='other',
    (n:any)=>n.instancePrimaryFillBinding.componentId='other',(n:any)=>n.instancePrimaryFillBinding.ownerId='other',
    (n:any)=>n.instancePrimaryFillBinding.path[0].index=-1,(n:any)=>n.instancePrimaryFillBinding.paintIndex=0,
    (n:any)=>{n.instancePrimaryFillBinding.paints[0]=null;n.instancePrimaryFillBinding.paintIndex=0;},
    (n:any)=>n.instancePrimaryFillBinding.variableId='other',(n:any)=>n.instancePrimaryFillBinding.channel='stroke',
    (n:any)=>n.instancePrimaryFillBinding.consumer.name='other',(n:any)=>n.instancePrimaryFillBinding.consumer.modeId='other',
    (n:any)=>n.instancePrimaryFillBinding.paints[1].color.r=0,(n:any)=>n.instancePrimaryFillBinding.paints[1].opacity=.5,
    (n:any)=>n.instancePrimaryFillBinding.paints.push(n.instancePrimaryFillBinding.paints[1]),
    (n:any)=>n.instancePrimaryFillBinding.consumer.aliasChain=[],(n:any)=>n.instancePrimaryFillBinding.consumer.resolvedType='FLOAT',
    (n:any)=>n.children=[{gradient:{stops:[{var:'ink/foreground'}]}}]];
  for(const mutate of mutations){const input=structuredClone(d);mutate(nodes(input)[0]);assert.throws(()=>capturedTokensFromDump(scalarIdentityView(input,conventions).dump));}
  const legacy=structuredClone(d);for(const n of nodes(legacy))delete n.instancePrimaryFillBinding;
  assert.throws(()=>scalarIdentityView(legacy,conventions),/instance-paint-witness/);
});
test('a paint changed across async reads cannot mint a descendant witness or erase its legacy hint',async()=>{
  const d=await(await fixture('fill',false,true)).capture();
  for(const n of nodes(d)){assert.equal(n.instancePrimaryFill.var,'ink/foreground');assert.equal(n.instancePrimaryFillBinding,undefined);}
});

test('color allocation refuses cross-type selected-mode conflicts and unobserved or non-color paint consumers',async()=>{
  const d=await(await fixture('fill',true)).capture();
  for(const kind of ['mode','single-mode','float-paint','gradient','table','same-id']){
    const input=structuredClone(d),n=nodes(input)[0],w=n.instancePrimaryFillBinding,c=w.consumer;
    if(kind==='single-mode')input.PaintProbe.variants[0].children.pop();
    if(kind==='mode'||kind==='single-mode')n.variableConsumers.numeric={...c,name:'dimension',resolvedType:'FLOAT',value:20,selectedValue:20,modeName:'Other',aliasChain:[]};
    if(kind==='float-paint'){n.fill={var:c.name};n.variableConsumers={[w.variableId]:{...c,resolvedType:'FLOAT',value:20,selectedValue:20,aliasChain:[]}};}
    if(kind==='gradient')n.gradient={stops:[{var:c.name}]};
    if(kind==='table')input._variables[c.name].value='#ffffff';
    if(kind==='same-id')nodes(input)[1].variableConsumers={[w.variableId]:{...c,modeId:'changed'}};
    assert.throws(()=>capturedTokensFromDump(scalarIdentityView(input,conventions).dump),undefined,kind);
  }
});

test('one native color ID cannot select two modes even without duplicate names or aliases',async()=>{
  const d=await(await fixture()).capture(),[a,b]=nodes(d),one=a.instancePrimaryFillBinding,two=b.instancePrimaryFillBinding;
  one.consumer.selectedValue=rgba;delete one.consumer.aliasChain;
  two.consumer=structuredClone(one.consumer);two.consumer.modeId='other';two.variableId=one.variableId;
  two.paints[1].boundVariables.color.id=one.variableId;
  assert.throws(()=>scalarIdentityView(d,conventions),/same-id-context/);
});
