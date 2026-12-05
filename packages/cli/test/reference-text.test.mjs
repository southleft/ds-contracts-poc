import test from 'node:test';import assert from 'node:assert/strict';
import {textInvariants} from '../src/roundtrip/reference-text.mjs';
const stable=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
function fixture(){
 const ns='ds_contracts_roundtrip_v1',key='Label#1:2',metadata=(node,part)=>Object.assign(node,{data:{[ns]:{part,variant:'default',axes:'{}'},ds_contracts:{}},getSharedPluginData(namespace,k){return this.data[namespace]?.[k]??'';},getSharedPluginDataKeys(namespace){return Object.keys(this.data[namespace]??{});}});
 const root=()=>metadata({type:'COMPONENT',id:'main',width:100,height:32,paddingLeft:12,paddingRight:12,paddingTop:4,paddingBottom:4},'root');
 const makeText=parent=>metadata({id:'text',type:'TEXT',parent,visible:true,characters:'Header',x:12,y:4,width:40,height:17,relativeTransform:[[1,0,12],[0,1,4]],
   textAutoResize:'WIDTH_AND_HEIGHT',textTruncation:'DISABLED',maxLines:null,layoutSizingHorizontal:'HUG',layoutSizingVertical:'HUG',minWidth:null,maxWidth:null,minHeight:null,maxHeight:null,
   layoutAlign:'INHERIT',layoutGrow:0,constraints:{horizontal:'MIN',vertical:'MIN'},textAlignHorizontal:'LEFT',textAlignVertical:'TOP',paragraphIndent:0,paragraphSpacing:0,listSpacing:0,textStyleId:'',fillStyleId:'',hyperlink:null,
   fontName:{family:'Supplied font',style:'Regular'},fontSize:14,fontWeight:400,lineHeight:{unit:'PIXELS',value:17},letterSpacing:{unit:'PIXELS',value:0},textCase:'ORIGINAL',textDecoration:'NONE',openTypeFeatures:{},fills:[],boundVariables:{},componentPropertyReferences:{characters:key},
   getStyledTextSegments(fields){return [{characters:this.characters,start:0,end:this.characters.length,...Object.fromEntries(fields.map(k=>[k,k==='listOptions'?{type:'NONE'}:k==='indentation'?0:this[k]]))}];}},'label');
 const main=root(),original=makeText(main);main.findAll=()=>[original];main.parent={type:'FRAME'};
 const instance=metadata({...root(),id:'instance',type:'INSTANCE',name:'reference',scaleFactor:1,relativeTransform:[[1,0,300],[0,1,200]],overrides:[{id:'instance',overriddenFields:['name','pluginData']}]},'reference'),text=makeText(instance);text.characters='Name';instance.findAll=()=>[text];
 const owner={type:'COMPONENT_SET',componentPropertyDefinitions:{[key]:{type:'TEXT',defaultValue:'Header'}}},profile={appearance:{props:[{name:'Label',prop:'children',type:'text'}],parts:{label:{kind:'text',textNode:true,binds:{text:'Label'}}}}},binding={part:'reference',textOverride:'label',inputs:{children:'Name'}};
 return {main,original,instance,text,owner,binding,profile,run:()=>textInvariants(instance,main,binding,profile,stable,owner)};
}
test('exact literal retains font/geometry with independent root placement and validated property owner',()=>{
 const f=fixture();assert.deepEqual(f.run(),{part:'label',property:'Label#1:2',text:'Name',width:40,height:17});f.owner.type='COMPONENT';assert.equal(f.main.parent.type,'FRAME');assert.equal(f.run().text,'Name');
});
test('native text comes from its unique declared prop, with no children fallback',()=>{
 const f=fixture();f.profile.appearance.props[0].prop='caption';f.binding.inputs={caption:'Name',children:'Wrong'};assert.equal(f.run().text,'Name');
 for(const value of [undefined,null,false,0]){f.binding.inputs.caption=value;assert.throws(f.run,/input-property/);}delete f.binding.inputs.caption;assert.throws(f.run,/input-property/);f.binding.inputs.caption='Name';
 f.profile.appearance.props.push({name:'Label',prop:'other',type:'text'});assert.throws(f.run,/input-property/);f.profile.appearance.props.pop();f.profile.appearance.axes=[{prop:'caption'}];assert.throws(f.run,/input-property/);
});
for(const [name,change,reason]of [
 ['invisible target',f=>f.text.visible=false,/unsupported-format/],
 ['wrong text',f=>f.text.characters='Other',/characters/],
 ['line break',f=>{f.binding.inputs.children='A\nB';f.text.characters='A\nB';},/single-line/],
 ['overflow',f=>f.text.width=120,/overflow/],
 ['changed target position',f=>f.text.relativeTransform[0][2]++,/descendant-transform/],
 ['root scale',f=>f.instance.scaleFactor=2,/scale/],
 ['root skew',f=>f.instance.relativeTransform[0][1]=.2,/root-transform/],
 ['font variation',f=>{f.text.fontName.variationSettings={wdth:80};f.original.fontName.variationSettings={wdth:80};},/variation-settings/],
 ['mixed range',f=>f.text.getStyledTextSegments=()=>[{start:0,end:1},{start:1,end:4}],/mixed-range/],
 ['truncation',f=>f.text.textTruncation='ENDING',/constraint-textTruncation/],
 ['wrong property binding',f=>f.text.componentPropertyReferences={characters:'Other#1:3'},/property-binding/],
 ['duplicate property owners',f=>f.owner.componentPropertyDefinitions['Label#1:3']={type:'TEXT'},/property/],
 ['descendant override',f=>f.instance.overrides.push({id:'text',overriddenFields:['fontSize']}),/direct-override/],
 ['duplicate override',f=>f.instance.overrides.push(f.instance.overrides[0]),/direct-override/],
 ['unknown root override',f=>f.instance.overrides[0].overriddenFields.push('width'),/direct-override/],
 ['root metadata',f=>f.instance.data.ds_contracts_roundtrip_v1.unexpected='1',/instance-metadata/],
 ['behavior metadata',f=>f.instance.data.ds_contracts.semantics='changed',/instance-semantics/],
 ['missing target',f=>f.instance.findAll=()=>[],/target-count/],
 ['duplicate target',f=>f.instance.findAll=()=>[f.text,f.text],/target-count/],
 ['unsupported typography',f=>f.text.openTypeFeatures={ss01:true},/open-type-features/],
 ['other-node geometry',f=>{const other={...f.text,data:{...f.text.data,ds_contracts_roundtrip_v1:{part:'other'}}};f.instance.findAll=()=>[f.text,other];},/part-owner/],
])test('literal guard refuses '+name,()=>{const f=fixture();change(f);assert.throws(f.run,reason);});

function bareFixture(){
 const f=fixture();f.profile.appearance.parts.root={kind:'frame',sizing:['hug','hug']};Object.assign(f.profile.appearance.parts.label,{textNode:false,parent:'root',sizing:['hug','hug']});
 for(const [r,t]of [[f.main,f.original],[f.instance,f.text]])Object.assign(r,{children:[t],strokes:[],width:64,height:25,layoutMode:'HORIZONTAL',layoutWrap:'NO_WRAP',primaryAxisSizingMode:'AUTO',counterAxisSizingMode:'AUTO',layoutSizingHorizontal:'HUG',layoutSizingVertical:'HUG',minWidth:null,maxWidth:null,minHeight:null,maxHeight:null,relativeTransform:[[1,0,0],[0,1,0]]});
 // These are native widths, deliberately unrelated to Chromium's fractional measurements.
 f.text.width=67.5;f.instance.width=91.5;f.instance.overrides[0].overriddenFields.push('width','height');return f;
}
test('bare text derives the root from its own native text width',()=>{const f=bareFixture();assert.equal(f.run().width,67.5);assert.equal(f.main.width,64);});
for(const [name,change]of [
 ['fixed width',f=>f.instance.layoutSizingHorizontal='FIXED'],['manual width',f=>f.instance.width++],['wrong height',f=>f.instance.height++],
 ['root limits',f=>f.instance.maxWidth=120],['wrong padding',f=>f.instance.paddingLeft++],['wrong child offset',f=>f.text.x++],
 ['extra child',f=>f.instance.children.push({...f.text})],['stroke',f=>f.main.strokes=[{}]],['wrap',f=>f.main.layoutWrap='WRAP'],
 ['nonfinite root',f=>f.instance.width=NaN],['invalid main sizing',f=>f.main.width++],['extra profile part',f=>f.profile.appearance.parts.extra={}],
])test('bare native refuses '+name,()=>{const f=bareFixture();change(f);assert.throws(f.run,/reference-text-bare-/);});

for(const value of ['A  B',' A B ','A\tB','A\u00a0B'])test('bare native refuses ambiguous whitespace '+JSON.stringify(value),()=>{const f=bareFixture();f.binding.inputs.children=f.text.characters=value;assert.throws(f.run,/bare-whitespace/);f.binding.inputs.children=f.text.characters='Name';f.original.characters=value;assert.throws(f.run,/bare-whitespace/);});

for(const change of [f=>f.instance.overrides[0].overriddenFields.push('opacity'),f=>f.instance.overrides.push({id:f.text.id,overriddenFields:['width']})])test('bare sizing never admits unrelated or descendant markers',()=>{const f=bareFixture();change(f);assert.throws(f.run,/direct-override/);});
