import {test} from 'node:test';import assert from 'node:assert/strict';
import {ContractSchema,walkAnatomy,type Contract} from '../scripts/contract-schema.js';
import {createFigmaEngine} from './emit-figma-script.js';
import {emitReact,validateContract} from './emit-react.js';import {emitReactInline} from './emit-react-inline.js';
import {containStrokeFlow} from './fixed-stroke-layout.js';
const tokens={primitives:{width:{$type:'dimension',$value:'20px'},height:{$type:'dimension',$value:'16px'},shrink:{$type:'number',$value:'0'},ink:{$type:'color',$value:'#334455'}},semantic:{},light:{},dark:{},brands:{default:{}}};
function fixture():Contract{return ContractSchema.parse({id:'probe.stroke-flow',name:'StrokeFlow',version:'1.0.0',description:'Fixed glyph in a row',props:[{name:'shown',type:{enum:['off','on']},default:'on',bindings:{code:{prop:'shown'},figma:{kind:'VARIANT',property:'Shown',values:{off:'Off',on:'On'}}}}],states:[],semantics:{element:'div'},anatomy:{root:{layout:{display:'flex'},literals:{width:'10px'},parts:{glyph:{tokens:{width:'{width}',height:'{height}','flex-shrink':'{shrink}'},declared:{position:'relative'},visibleWhen:{prop:'shown',equals:'on'},parts:{stroke:{shape:{kind:'stroked-path',width:10,height:8,strokePath:{data:'M 0 0 L 5 8 L 10 2',cap:'ROUND',join:'BEVEL',miterLimit:4,viewport:{width:20,height:16,x:2.375,y:3.125}}},tokens:{'border-color':'{ink}'},literals:{'border-width':'1.25px'}}}}}}},bindings:{code:{anchors:{importPath:'./StrokeFlow',export:'StrokeFlow'}},figma:{anchors:{fileKey:null,componentSetKey:null}}}});}
const glyph=(c:Contract)=>c.anatomy.root.parts!.glyph!;
const errors=(c:Contract)=>{const out:string[]=[];validateContract(c,new Map([[c.id,c]]),out,new Map());return out;};
test('zero-shrink wrapper preserves every geometry and alias field in both emitters and native compilation',()=>{
 const c=fixture(),before=structuredClone(glyph(c)),child=glyph(c).parts!.stroke;assert(errors(c).some(e=>e.includes('stroked-path-parent-channel-unsupported')));
 assert.equal(containStrokeFlow(c,()=>0),1);const g=glyph(c);assert.deepEqual({...g,parts:before.parts},before);assert.equal(g.parts!.glyphDrawing.parts!.stroke,child);assert.deepEqual(errors(c),[]);
 const stable=JSON.stringify(c);assert.equal(containStrokeFlow(c,()=>0),0);assert.equal(JSON.stringify(c),stable);
 const ctx={contracts:new Map([[c.id,c]]),icons:new Map<string,string>()};assert.match(emitReact(c,{...ctx,tokens:new Set(['width','height','shrink','ink'])}).css,/flex-shrink: var\(--shrink\)/);assert.match(emitReactInline(c,{...ctx,tokens}).tsx,/flexShrink/);
 const data=createFigmaEngine({tokens,icons:ctx.icons}).compileComponentData(c,ctx.contracts);const shapes:any[]=[];const visit=(n:any)=>{if(n.shape?.kind==='stroked-path')shapes.push(n.shape);for(const k of n.children??[])visit(k);};data.variants.forEach(v=>visit(v.spec));assert(shapes.length);for(const s of shapes)assert.deepEqual(s,child.shape);
});
test('nonzero, absent or unresolved shrink and unsupported parent ownership remain untouched',()=>{
 for(const value of [undefined,1,-1,'auto']){const c=fixture(),before=JSON.stringify(c);assert.equal(containStrokeFlow(c,()=>value),0);assert.equal(JSON.stringify(c),before);assert(errors(c).length);}
 for(const patch of [{layout:{display:'flex'}},{literals:{opacity:'0.5'}},{component:'other.ref'},{text:'Other'},{tokensByProp:[]},{declared:{position:'relative',overflow:'hidden'}}]){const c=fixture();Object.assign(glyph(c),patch);const before=JSON.stringify(c);assert.equal(containStrokeFlow(c,()=>0),0);assert.equal(JSON.stringify(c),before);}
});
test('names are collision safe and malformed geometry keeps its existing refusal',()=>{
 const c=fixture();c.anatomy.root.parts!.glyphDrawing={text:'Existing'};assert.equal(containStrokeFlow(c,()=>0),1);assert(glyph(c).parts!.glyphDrawingDrawing);assert.equal(new Set(walkAnatomy(c).map(x=>x.name)).size,walkAnatomy(c).length);
 const broken=fixture();(glyph(broken).parts!.stroke.shape as any).strokePath.data='M0 0L50 8';containStrokeFlow(broken,()=>0);assert(errors(broken).some(e=>e.includes('bounds-mismatch')));
});
function returnedFixture():Contract {
 const c=fixture(),g=glyph(c);
 c.anatomy.root.parts!.glyph={layout:{direction:'row',align:'start'},tokens:{width:g.tokens!.width,height:g.tokens!.height},visibleWhen:g.visibleWhen,parts:{viewport:g}};
 return c;
}
test('native return reuses a neutral same-size parent and preserves the shrink alias without growing layers',()=>{
 for(const direction of ['row','column'] as const){
  const c=returnedFixture(),parent=glyph(c),inner=parent.parts!.viewport,child=inner.parts!.stroke;
  parent.layout!.direction=direction;const before=walkAnatomy(c).map(p=>p.path);
  assert.equal(containStrokeFlow(c,()=>0),1);assert.deepEqual(walkAnatomy(c).map(p=>p.path),before);
  assert.equal(parent.tokens!['flex-shrink'],'{shrink}');assert.equal(inner.tokens!['flex-shrink'],undefined);assert.equal(inner.parts!.stroke,child);assert.deepEqual(errors(c),[]);
  // The native reader observes nonshrinking fixed viewports again on each capture.
  for(let n=0;n<3;n++){delete parent.tokens!['flex-shrink'];inner.tokens!['flex-shrink']='{shrink}';assert.equal(containStrokeFlow(c,()=>0),1);assert.deepEqual(walkAnatomy(c).map(p=>p.path),before);}
  const stable=JSON.stringify(c);assert.equal(containStrokeFlow(c,()=>0),0);assert.equal(JSON.stringify(c),stable);
 }
});
test('reuse never moves ownership through a differing size, visibility, layout, paint or sibling',()=>{
 const edits:Array<(p:Contract['anatomy'][string])=>void>=[
  p=>{p.tokens!.width='{other-same-value}';},p=>{p.visibleWhen={prop:'shown',equals:'off'};},
  p=>{p.layout!.gap={row:'{width}',column:'{width}'};},p=>{p.layout!.align='center';},p=>{p.literals={opacity:'0.5'};},
  p=>{p.parts!.sibling={text:'Sibling'};},p=>{p.tokens!['flex-shrink']='{shrink}';},
 ];
 for(const edit of edits){const c=returnedFixture(),p=glyph(c),inner=p.parts!.viewport;edit(p);const original=structuredClone(p);assert.equal(containStrokeFlow(c,()=>0),1);assert.equal(inner.tokens!['flex-shrink'],'{shrink}');assert(inner.parts!.viewportDrawing);assert.deepEqual({...p,parts:original.parts},original);}
});

import { proposeFromDump } from './propose-figma.js';
import { tokenCorpusFromJson } from './token-corpus.js';
test('profile convention preserves default refusal and enables deterministic native proposals', () => {
const layout={mode:'HORIZONTAL',primary:'MIN',counter:'MIN',spacing:0,padding:[0,0,0,0],primarySizing:'AUTO',counterSizing:'AUTO'};
const set:any={setName:'FixedDrawing',type:'COMPONENT_SET',variants:[{name:'Default',type:'COMPONENT',layout,children:[{name:'glyph',type:'FRAME',fixedSize:{width:20,height:16},sourceEmptyFill:true,children:[{name:'stroke',type:'VECTOR',stroke:{hex:'334455'},strokeWeight:1.25,strokeAlign:'CENTER',shape:{kind:'stroked-path',width:10,height:8,strokePath:{data:'M 0 0 L 5 8 L 10 2',cap:'ROUND',join:'BEVEL',miterLimit:4,viewport:{width:20,height:16,x:2.375,y:3.125}}}}]}]}]};
const opts={corpus:tokenCorpusFromJson({primitives:{},semantic:{},light:{},brandDefault:{}}),contractIdByName:new Map(),mintUnbound:true,projectionMode:'reviewable-inversion' as const};
const before=JSON.stringify(set);
const errors=(raw:any)=>{const c=ContractSchema.parse(raw),issues:string[]=[];validateContract(c,new Map([[c.id,c]]),issues,new Map());return issues;};
const original=proposeFromDump(set,opts);
assert(errors(original.contract).some(e=>e.includes('stroked-path-parent-channel-unsupported')));
const result=proposeFromDump(set,{...opts,conventions:['fixed-stroke-layout-wrapper']});
assert.deepEqual(errors(result.contract),[]);
assert.deepEqual(result.mintedTokens,original.mintedTokens);
const generated=ContractSchema.parse(result.contract),prior=ContractSchema.parse(original.contract);
assert.deepEqual(generated.anatomy.root.parts!.glyph.parts!.glyphDrawing.parts,prior.anatomy.root.parts!.glyph.parts);
assert.equal(JSON.stringify(set),before);
assert.deepEqual(result,proposeFromDump(set,{...opts,conventions:['fixed-stroke-layout-wrapper']}));

});
