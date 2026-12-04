import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {ContractSchema} from '../scripts/contract-schema.js';
import {createFigmaEngine} from './emit-figma-script.js';
import {createFigmaMock} from '../scripts/plugin-engine-mock-figma.mjs';
import {proposeFromDump,proposeBatchFromDump,settleInteractiveContent} from './propose-figma.js';
import {tokenCorpusFromJson} from './token-corpus.js';
import {nativeButtonStamp,readNativeButton,restoreNativeButton} from './figma-native-button.js';
import {emitReact} from './emit-react.js';
import {emitReactInline} from './emit-react-inline.js';
import {generatedTypeErrors,mountGenerated} from './react-test-runtime.js';
import {chromium} from 'playwright-core';
import {mintedTokenCss} from './mint-tokens.js';
import {flattenTokens} from './tokens.js';
import {nativeDisabledDrawing} from './figma-native-button-drawing.js';
import {deriveCases,duplicateCaseKeys} from '../scripts/design-consumer-check.js';
import {nativeOutline} from './figma-native-outline.js';
const tokens={primitives:{surface:{$type:'color',$value:'#000000'}},semantic:{},light:{},dark:{},brands:{default:{}}},icons=new Map([['spinner',fs.readFileSync('assets/icons/spinner.svg','utf8')]]);
const engine=createFigmaEngine({tokens,icons,conventions:new Set(['native-button-inputs'])});
function fixture(){const c=ContractSchema.parse(JSON.parse(fs.readFileSync('contracts/button.contract.json','utf8')));c.props=c.props.filter(p=>['disabled','loading','children'].includes(p.name));c.props.push({name:'tone',type:{enum:['quiet','strong']},default:'quiet',bindings:{code:{prop:'appearance'},figma:{kind:'VARIANT',property:'Tone',values:{quiet:'Subtle',strong:'Bold'}}}});c.states=[];c.bindings.figma={anchors:{fileKey:null,componentSetKey:null}};c.anatomy.root={layout:{display:'inline-flex',direction:'row',align:'center'},parts:c.anatomy.root.parts};c.anatomy.root.layoutByProp={prop:'tone',map:{strong:{direction:'column'}}};c.anatomy.root.parts!.loadingSpinner={shape:{kind:'ellipse',width:14,height:14},tokens:{'background-color':'{surface}'},visibleWhen:{prop:'loading'},animation:'spin'};return c;}
async function native(c=fixture(),renderer=engine){const stamp=nativeButtonStamp(c)!;const {figma,root}=createFigmaMock(),context=vm.createContext({figma,console:{log(){},warn(){},error(){}}});const run=(s:string)=>vm.runInContext(`(async()=>{${s}\n})()`,context,{timeout:20000});await run(renderer.buildTokensScript(null));await run(renderer.buildComponentScript(c,new Map([[c.id,c]])));const node=root.findOne((n:any)=>n.type==='COMPONENT_SET');assert(node);const dump=JSON.parse(JSON.stringify((await run(fs.readFileSync('extract/figma/dump.plugin.js','utf8').replace(/^const TARGET_SETS = \[[^\n]*\];$/m,`const TARGET_SETS = ${JSON.stringify([node.name])};`)))[node.name]));return {c,stamp,dump,run,node,read:async()=>JSON.parse(JSON.stringify((await run(fs.readFileSync('extract/figma/dump.plugin.js','utf8').replace(/^const TARGET_SETS = \[[^\n]*\];$/m,`const TARGET_SETS = ${JSON.stringify([node.name])};`)))[node.name]))};}
const propose=(set:any)=>ContractSchema.parse(proposeFromDump(set,{corpus:tokenCorpusFromJson({...tokens,brandDefault:{}}),contractIdByName:new Map(),fileKey:null,projectionMode:'exact',mintUnbound:false,conventions:['native-button-inputs']}).contract);

test('owned pinned outlines preserve observed gaps and refuse malformed geometry or retirement',async()=>{
 const {dump,convert,renderer,c,run,node}=await stateful(),set=structuredClone(dump);set.semantics.nativeOutline={version:1};
 for(const root of set.variants.filter((v:any)=>v.variantProperties.State==='Focus Visible')){
  const w=root.bbox.width,h=root.bbox.height,offset=3,id=root.nodeId+'-outline';root.clipsContent=false;root.nativeOutlineGeometry={nodeId:root.nodeId,blendMode:'NORMAL',cornerSmoothing:0};root.cornerRadius=4;delete root.cornerRadii;
  root.children.push({name:'__ds_outline__',type:'FRAME',nodeId:id,nativeOutlineGeometry:{nodeId:id,blendMode:'NORMAL',cornerSmoothing:0},cornerRadius:7,stroke:{hex:'0044ff'},strokeWeight:2,strokeAlign:'OUTSIDE',sourceEmptyFill:true,
   sourceFillStack:{version:1,order:'bottom-to-top',complete:true,paints:[]},sourceStrokeStack:{complete:true,paints:[{paint:{type:'SOLID',color:{r:0,g:68/255,b:1}}}]},sourceStrokePattern:{complete:true,dashes:[]},
   abs:{x:-offset,y:-offset,right:-offset,bottom:-offset,width:w+6,height:h+6,constraints:{horizontal:'STRETCH',vertical:'STRETCH'}},
   localGeometry:{nodeId:id,parentId:root.nodeId,transform:[[1,0,-offset],[0,1,-offset]],localSize:{width:w+6,height:h+6},parentSize:{width:w,height:h}}});
  delete root.stroke;delete root.strokeWeight;root.sourceStrokeStack={version:1,order:'bottom-to-top',complete:true,paints:[]};delete root.sourceStrokePattern;delete root.bound;
 }
 const before=JSON.stringify(set),result=convert(set),back=ContractSchema.parse(result.contract);assert.equal(JSON.stringify(set),before);
 const orphan=structuredClone(set);delete orphan.semantics.nativeButton;assert.throws(()=>readNativeButton(orphan,true),/outline without button owner/);
 assert.equal(nativeOutline(set,['focus-visible'])!.offset,3);assert.equal(nativeOutline(dump,['focus-visible']),undefined);
 const ref=back.anatomy.root.states!['focus-visible']['outline-offset'];assert(result.mintedTokens!.entries.some((e:any)=>e.ref===ref&&e.value==='3px'));
 assert.match(emitReact(back,{tokens:new Set(result.mintedTokens!.entries.map((e:any)=>e.ref.slice(1,-1)).concat([...flattenTokens(tokens.primitives).keys()],['focus','edge','fade','palette.quiet.hover','palette.strong.hover'])),icons,contracts:new Map([[back.id,back]])}).css,/outline-offset: var\(--imported-/);
 const focus=(s:any)=>s.variants.find((v:any)=>v.variantProperties.State==='Focus Visible'),ring=(s:any)=>focus(s).children.find((n:any)=>n.name==='__ds_outline__');
 for(const change of [(s:any)=>focus(s).clipsContent=true,(s:any)=>focus(s).cornerRadii=[1,2,3,4],(s:any)=>ring(s).hidden=true,(s:any)=>ring(s).opacity=.5,
  (s:any)=>ring(s).children=[{}],(s:any)=>ring(s).sourceFillStack.paints=[{}],(s:any)=>ring(s).sourceStrokePattern.dashes=[2],(s:any)=>ring(s).strokeAlign='INSIDE',
  (s:any)=>ring(s).abs.right=0,(s:any)=>ring(s).abs.width+=1,(s:any)=>ring(s).cornerRadius=8,(s:any)=>ring(s).localGeometry.transform[0][0]=2,
  (s:any)=>ring(s).stroke.hex='ffffff',(s:any)=>ring(s).stroke.alpha=.2,(s:any)=>ring(s).nativeOutlineGeometry.cornerSmoothing=.5,(s:any)=>delete ring(s).nativeOutlineGeometry,
  (s:any)=>focus(s).nativeOutlineGeometry.blendMode='MULTIPLY',(s:any)=>delete focus(s).sourceStrokeStack,(s:any)=>ring(s).fill={hex:'ffffff'},
  (s:any)=>ring(s).strokeWeights={top:1,right:2,bottom:2,left:2},(s:any)=>ring(s).bound={strokeTopWeight:'edge'},(s:any)=>focus(s).children.push(structuredClone(ring(s))),
  (s:any)=>focus(s).children=focus(s).children.filter((n:any)=>n.name!=='__ds_outline__')]){const bad=structuredClone(set);change(bad);assert.throws(()=>convert(bad),/FIGMA_NATIVE_OUTLINE_INVALID/);}
 const semantics=node.getSharedPluginData('ds_contracts','semantics');node.setSharedPluginData('ds_contracts','semantics',JSON.stringify({...JSON.parse(semantics),nativeOutline:{version:1}}));
 await assert.rejects(run(renderer.buildComponentScript(c,new Map([[c.id,c]]))),/RETIREMENT_REFUSED/);node.setSharedPluginData('ds_contracts','semantics',semantics);
});

test('one conditional carrier can contain decorative geometry without admitting nested gates',async()=>{
 const c=fixture(),carrier=c.anatomy.root.parts!.loadingSpinner!;delete carrier.shape;carrier.parts={drawing:{shape:{kind:'ellipse',width:14,height:14}}};
 assert.doesNotThrow(()=>nativeButtonStamp(c));const {dump}=await native(c);assert.doesNotThrow(()=>readNativeButton(dump,true));
 carrier.parts.drawing.visibleWhen={prop:'loading'};assert.throws(()=>nativeButtonStamp(c),/nested conditional host/);
 delete carrier.parts.drawing.visibleWhen;carrier.parts.drawing.element='button';assert.throws(()=>nativeButtonStamp(c),/unsupported part semantics/);
});

test('capture positively records tagged outline blend and smoothing on both owners',async()=>{
 const {node,read}=await native(),root=node.children![0],child=root.children![0];child.setSharedPluginData('ds_contracts_roundtrip_v1','outline','v1');
 root.cornerSmoothing=0;root.blendMode='NORMAL';child.cornerSmoothing=.4;child.blendMode='MULTIPLY';
 const dump=await read(),r=dump.variants.find((v:any)=>v.nodeId===root.id),n=r.children.find((v:any)=>v.nodeId===child.id);
 assert.deepEqual(r.nativeOutlineGeometry,{nodeId:root.id,blendMode:'NORMAL',cornerSmoothing:0});assert.deepEqual(n.nativeOutlineGeometry,{nodeId:child.id,blendMode:'MULTIPLY',cornerSmoothing:.4});
});

async function stateful(){
 const c=fixture();c.states=['hover','focus-visible','disabled'];c.bindings.figma.statePreviews=true;
 c.anatomy.root.tokens={'background-color':'{surface}'};
 c.anatomy.root.states={hover:{'background-color':'{palette.{tone}.hover}'},'focus-visible':{'outline-color':'{focus}','outline-width':'{edge}'},disabled:{opacity:'{fade}'}};
 const values={...tokens,primitives:{...tokens.primitives,palette:{quiet:{hover:{$type:'color',$value:'#225588'}},strong:{hover:{$type:'color',$value:'#882255'}}},focus:{$type:'color',$value:'#0044ff'},edge:{$type:'dimension',$value:'2px'},fade:{$type:'number',$value:.4}}};
 const renderer=createFigmaEngine({tokens:values,icons,conventions:new Set(['native-button-inputs'])}),n=await native(c,renderer);
 const convert=(set:any)=>proposeFromDump(set,{corpus:tokenCorpusFromJson({...values,brandDefault:{}}),contractIdByName:new Map(),fileKey:null,projectionMode:'exact',mintUnbound:true,conventions:['native-button-inputs']});
 const result=convert(n.dump),back=ContractSchema.parse(result.contract);
 return {...n,back,result,convert,values,renderer};
}
test('disabled drawing preserves source, nested token substitutions and replay identity',async()=>{
 const c=fixture();c.states=['disabled'];c.bindings.figma.statePreviews=true;
 c.anatomy.root.parts!.label.states={disabled:{color:'{palette.{tone}.foreground}'}};
 const input=c.props.find(p=>p.name==='disabled')!;input.bindings.figma.property='Unavailable';
 const before=JSON.stringify(c),drawn=nativeDisabledDrawing(c);
 assert.equal(JSON.stringify(c),before);assert.deepEqual(drawn.states,[]);assert.equal(drawn.bindings.figma.statePreviews,undefined);
 assert.deepEqual(drawn.anatomy.root.parts!.label.tokensByProp,[{prop:'disabled',map:{true:{color:'{palette.{tone}.foreground}'}}}]);
 assert.equal(drawn.props.find(p=>p.name==='disabled')!.bindings.figma.property,'Unavailable');assert.deepEqual(nativeDisabledDrawing(drawn),drawn);ContractSchema.parse(drawn);
 const plain=fixture();assert.equal(nativeDisabledDrawing(plain),plain);
 const {c:source,back,renderer,values}=await stateful(),bytes=JSON.stringify(source);
 renderer.compileComponentData(source,new Map([[source.id,source]]));assert.equal(JSON.stringify(source),bytes);assert.equal(nativeDisabledDrawing(back),back);
 const passive=structuredClone(source);passive.semantics={element:'div'};assert.equal(nativeDisabledDrawing(passive),passive);
 const plainEngine=createFigmaEngine({tokens:values,icons}),scope=new Map([[passive.id,passive]]);
 assert.deepEqual(renderer.compileComponentData(passive,scope),plainEngine.compileComponentData(passive,scope));
});
test('disabled drawing refuses competing paint and input mappings before mutating a contract',()=>{
 for(const change of [(c:any)=>c.anatomy.root.statesByProp=[{prop:'tone',state:'disabled',map:{quiet:{opacity:'{fade}'}}}],
  (c:any)=>c.anatomy.root.declaredStates={disabled:{opacity:'.5'}},(c:any)=>c.anatomy.root.stylesWhen=[{prop:'disabled',styles:{opacity:'.7'}}],
  (c:any)=>c.anatomy.root.tokensByProp={prop:'disabled',map:{true:{opacity:'{other}'}}},(c:any)=>c.anatomy.root.literalsByProp=[{prop:'disabled',map:{true:{opacity:'.7'}}}],
  (c:any)=>c.anatomy.root.tokensByCombination=[{props:['disabled','tone'],rows:[]}],(c:any)=>c.anatomy.root.literalsByCombination=[{props:['disabled','tone'],rows:[]}],
  (c:any)=>c.bindings.figma.statePreviewRows=[{state:'disabled',props:{}}],(c:any)=>c.props.find((p:any)=>p.name==='disabled').default=true,
  (c:any)=>c.props.find((p:any)=>p.name==='disabled').bindings.figma.values={false:'Ready',true:'Blocked'},
  (c:any)=>c.props.find((p:any)=>p.name==='disabled').bindings.code.values={true:false,false:true},
  (c:any)=>c.props.find((p:any)=>p.name==='disabled').name='blocked',
  (c:any)=>c.props.find((p:any)=>p.name==='disabled').bindings.code.prop='isDisabled']){
  const c=fixture();c.states=['disabled'];c.bindings.figma.statePreviews=true;c.anatomy.root.states={disabled:{opacity:'{fade}'}};change(c);const before=JSON.stringify(c);
  assert.throws(()=>engine.compileComponentData(c,new Map([[c.id,c]])),/NATIVE_DISABLED_DRAWING_UNSUPPORTED/);assert.equal(JSON.stringify(c),before);
 }
 for(const patch of [{literals:{opacity:'1'}},{declared:{opacity:'1'}},{literalsByProp:[{prop:'tone',map:{strong:{opacity:'1'}}}]},
  {stylesWhen:[{prop:'loading',styles:{opacity:'1'}}]},
  {tokensByCombination:[{props:['tone','other'],rows:[{values:['strong','a'],tokens:{opacity:'{other}'}}]}]},
  {literalsByCombination:[{props:['tone','other'],rows:[{values:['strong','a'],literals:{opacity:'1'}}]}]}]){
  const c=fixture();c.states=['disabled'];c.anatomy.root.states={disabled:{opacity:'{fade}'}};Object.assign(c.anatomy.root,patch);const before=JSON.stringify(c);
  assert.throws(()=>nativeDisabledDrawing(c),/disabled paint precedence/);assert.equal(JSON.stringify(c),before);
 }
 const shorthand=fixture();shorthand.states=['disabled'];shorthand.anatomy.root.states={disabled:{'border-color':'{surface}'}};shorthand.anatomy.root.tokens={'border-top-color':'{surface}'};
 assert.throws(()=>nativeDisabledDrawing(shorthand),/disabled paint precedence/);
});
test('state previews retain their measured styles and declared hit target through the production importer',async t=>{
 const {c,dump,back,result,values}=await stateful();
 const drawn=nativeDisabledDrawing(c);
 assert.equal(dump.variants.length,12);assert.deepEqual(back.states,['hover','focus-visible']);assert.deepEqual(back.props,nativeButtonStamp(drawn)!.props);
 assert.deepEqual(duplicateCaseKeys(deriveCases({[dump.setName]:dump},back,back.name)),[]);
 assert(dump.variants.filter((v:any)=>v.variantProperties.Disabled==='True').every((v:any)=>v.opacity===.4));
 assert.deepEqual(back.anatomy.root.stylesWhen,[{prop:'disabled',styles:{opacity:'0.4'}}]);
 assert.equal(back.a11y?.minHitArea,44);assert.equal(back.a11y?.focusVisible,true);
 assert.deepEqual(back.anatomy.root.statesByProp,[{prop:'tone',state:'hover',map:{quiet:{'background-color':'{palette.quiet.hover}'},strong:{'background-color':'{palette.strong.hover}'}}}]);
 assert.equal(back.anatomy.root.states?.['focus-visible']?.['outline-color'],'{focus}');
 assert.deepEqual(nativeButtonStamp(back),nativeButtonStamp(drawn));
 const {figma,root}=createFigmaMock(),context=vm.createContext({figma,console:{log(){},warn(){},error(){}}});
 const replayTokens={...values,primitives:{...values.primitives,...result.mintedTokens?.tree}},replay=createFigmaEngine({tokens:replayTokens,icons,conventions:new Set(['native-button-inputs'])});
 for(const script of [replay.buildTokensScript(null),replay.buildComponentScript(back,new Map([[back.id,back]]))])await vm.runInContext(`(async()=>{${script}\n})()`,context);
 const repeated=root.findOne((n:any)=>n.type==='COMPONENT_SET')!;
 assert.deepEqual(JSON.parse(repeated.getSharedPluginData('ds_contracts','semantics')).nativeButton,dump.semantics.nativeButton);
 const redump=JSON.parse(JSON.stringify((await vm.runInContext(`(async()=>{${fs.readFileSync('extract/figma/dump.plugin.js','utf8').replace(/^const TARGET_SETS = \[[^\n]*\];$/m,`const TARGET_SETS = ${JSON.stringify([repeated.name])};`)}\n})()`,context))[repeated.name]));
 assert.doesNotThrow(()=>readNativeButton(redump,true));
 const inventory=new Set([values.primitives,result.mintedTokens?.tree??{}].flatMap(tree=>[...flattenTokens(tree).keys()]));
 const out=emitReact(back,{tokens:inventory,icons,contracts:new Map([[back.id,back]])});assert.deepEqual(generatedTypeErrors(back.name,out.tsx),[]);
 const browser=await chromium.launch();t.after(()=>browser.close());const page=await browser.newPage();page.setDefaultTimeout(3000);
 await mountGenerated(page,back.name,out.tsx,out.css);await page.addStyleTag({content:mintedTokenCss(values.primitives)+mintedTokenCss(result.mintedTokens?.tree??{})+'body{padding:60px}'});
 await page.evaluate(()=>{document.body.insertAdjacentHTML('afterbegin','<button id="before">Before</button>');document.body.insertAdjacentHTML('beforeend','<button id="after">After</button>');});
 for(const appearance of ['quiet','strong']){
  await page.mouse.move(0,0);await page.evaluate(`window.calls=0;window.renderSubject({appearance:${JSON.stringify(appearance)},loading:true,children:'Run action',onClick:()=>window.calls++});`);
  const button=page.locator('#root > button');await button.hover();assert.equal(await button.evaluate(n=>getComputedStyle(n).backgroundColor),appearance==='quiet'?'rgb(34, 85, 136)':'rgb(136, 34, 85)');
  await page.mouse.move(0,0);await page.locator('#before').focus();await page.keyboard.press('Tab');assert(await button.evaluate(n=>n===document.activeElement));
  assert.deepEqual(await button.evaluate(n=>{const s=getComputedStyle(n);return [s.outlineStyle,s.outlineWidth,s.outlineOffset,s.outlineColor];}),['solid','2px','2px','rgb(0, 68, 255)']);
  await page.keyboard.press('Space');assert.equal(await page.evaluate('window.calls'),1);
  const box=(await button.boundingBox())!;assert(parseFloat(await button.evaluate(n=>getComputedStyle(n,'::before').height))>=44);
  if(box.height<44){await page.mouse.click(box.x+box.width/2,box.y-2);assert.equal(await page.evaluate('window.calls'),2);}
  await page.evaluate(appearance=>(window as any).renderSubject({appearance,loading:true,disabled:true,children:'Run action'}),appearance);await button.hover();
  assert(await button.isDisabled());assert.equal(await button.evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(0, 0, 0)');assert.equal(await button.evaluate(n=>getComputedStyle(n).opacity),'0.4');
  await page.locator('#before').focus();await page.keyboard.press('Tab');assert.equal(await page.evaluate('document.activeElement?.id'),'after');
 }
});
test('preview domain, code-only declarations and missing recovered states refuse atomically',async()=>{
 const {c:source,dump,back,convert}=await stateful();
 for(const base of [source,back]){const bad=structuredClone(base);bad.bindings.figma.statePreviewRows=bad.states.flatMap(state=>[false,true].map(disabled=>({state,props:{disabled,loading:false,tone:'quiet'}})));assert.throws(()=>nativeButtonStamp(bad),/state dependency outside preview axis/);}
 for(const change of [(s:any)=>s.variants.pop(),(s:any)=>s.variants.push(s.variants[0]),(s:any)=>s.statePreviewAxis.primary='Disabled',
  (s:any)=>s.statePreviewAxis.pinned.Loading='True',(s:any)=>s.statePreviewAxis.rows=[],(s:any)=>delete s.statePreviewAxis,
  (s:any)=>s.semantics.nativeButton.preview.states.push('active'),(s:any)=>s.semantics.nativeButton.minHitArea=-1,
  (s:any)=>s.semantics.nativeButton.focusVisible='yes',(s:any)=>s.drawnVariants=[]]){const bad=structuredClone(dump);change(bad);assert.throws(()=>convert(bad));}
 const c=structuredClone(back);c.states=c.states.filter(s=>s!=='hover');const before=JSON.stringify(c);
 assert.throws(()=>restoreNativeButton(c,readNativeButton(dump,true)),/projected states/);assert.equal(JSON.stringify(c),before);
 const legacy=structuredClone((await native()).dump);delete (legacy.semantics as any).nativeButton.minHitArea;delete (legacy.semantics as any).nativeButton.focusVisible;
 assert.doesNotThrow(()=>propose(legacy));
});
test('native boolean axis transport preserves independent inputs and source behavior bindings',async()=>{const {c,dump}=await native();const back=propose(dump);assert.deepEqual(back.props,nativeButtonStamp(c)!.props);assert.equal(back.semantics.element,'button');assert.deepEqual(back.anatomy.root.parts!.label.content,{prop:'children'});assert.deepEqual(back.anatomy.root.parts!.loadingSpinner.visibleWhen,{prop:'loading'});assert.equal(back.anatomy.root.parts!.loadingSpinner.animation,'spin');assert.deepEqual(back.anatomy.root.parts!.loadingSpinner.shape,{kind:'ellipse',width:14,height:14});assert.deepEqual(back.anatomy.root.parts!.loadingSpinner.tokens,{'background-color':'{surface}'});});
test('native transport refuses unknown, changed, moved and competing semantics',async()=>{const {dump}=await native();assert.throws(()=>readNativeButton(dump),/profile convention/);for(const change of [
 (s:any)=>s.semantics.nativeButton.version=2,(s:any)=>s.semantics.nativeButton.parts[0].extra='execute',
 (s:any)=>s.semantics.nativeButton.props[0].default=true,(s:any)=>s.propertyDefinitions.Disabled.variantOptions.pop(),
 (s:any)=>s.semantics.nativeButton.parts[0].path=['root','missing'],(s:any)=>s.semantics.nativeButton.parts.push(s.semantics.nativeButton.parts[0]),
 (s:any)=>s.semantics.nativeButton.props[1].bindings.code.prop='disabled',
 (s:any)=>s.semantics.nativeButton.parts[0].animation='pulse',
 (s:any)=>s.semantics.nativeButton.props[0].bindings.figma.values={false:'Ready',true:'Blocked'},
 (s:any)=>s.templateVariableGraph={},(s:any)=>s.variants=[],
 (s:any)=>s.variants[0].children.find((n:any)=>n.name==='label').text.characters='Changed',
 (s:any)=>{const n=s.variants.find((v:any)=>v.variantProperties.Loading==='True').children.find((n:any)=>n.name==='loadingSpinner');n.type='FRAME';n.children=[];},
 ]){const bad=structuredClone(dump);change(bad);assert.throws(()=>propose(bad));}
 const c=fixture();c.anatomy.root.parts!.nested={element:'button'};assert.throws(()=>nativeButtonStamp(c),/unsupported part semantics/);
});
test('returned native button works in both real React emitters',async t=>{const {dump}=await native(),c=propose(dump),browser=await chromium.launch();t.after(()=>browser.close());for(const inline of [false,true]){const ctx={contracts:new Map([[c.id,c]]),icons};const out=inline?{...emitReactInline(c,{...ctx,tokens}),css:''}:emitReact(c,{...ctx,tokens:new Set<string>(['surface'])});assert.deepEqual(generatedTypeErrors(c.name,out.tsx),[]);const page=await browser.newPage();page.setDefaultTimeout(3000);await mountGenerated(page,c.name,out.tsx,out.css);await page.evaluate(`window.calls=0;window.renderSubject({children:'Run action',type:'button',onClick:()=>window.calls++});`);const button=page.getByRole('button',{name:'Run action'});await button.click();await button.press('Enter');await button.press('Space');assert.equal(await page.evaluate('window.calls'),3);for(const appearance of ['quiet','strong']){await page.evaluate(`window.renderSubject({children:'Run action',appearance:'${appearance}'});`);assert.equal(await button.evaluate(n=>getComputedStyle(n).flexDirection),appearance==='strong'?'column':'row');}
 for(const disabled of [false,true])for(const loading of [false,true]){await page.evaluate(`window.calls=0;window.renderSubject({children:'Run action',disabled:${disabled},loading:${loading},onClick:()=>window.calls++});`);assert.equal(await button.isDisabled(),disabled);assert.equal(await page.locator('button > :not(style)').count(),loading?2:1,JSON.stringify({inline,disabled,loading,markup:await button.innerHTML()}));if(loading)assert.match(await page.locator('button > :not(style)').first().evaluate(n=>getComputedStyle(n).animationName),/spin/);await button.press('Space');assert.equal(await page.evaluate('window.calls'),disabled?0:1);assert.equal(await button.getAttribute('aria-busy'),null);}
 await page.evaluate(`window.renderSubject({children:'Caller text',type:'submit',title:'Caller title',disabled:false});`);
 assert.equal(await button.count(),0);const caller=page.getByRole('button',{name:'Caller text'});assert.equal(await caller.getAttribute('type'),'submit');assert.equal(await caller.getAttribute('title'),'Caller title');
 await page.evaluate(`document.body.insertAdjacentHTML('beforeend','<button id="after">After</button>');window.renderSubject({children:'Disabled',disabled:true});document.activeElement?.blur();`);
 await page.keyboard.press('Tab');assert.equal(await page.evaluate('document.activeElement.id'),'after');
 await page.close();}});

test('opt-in metadata and updates fail closed without mutating the native set',async()=>{
 const {c,dump,run,read}=await native(),map=new Map([[c.id,c]]),before=JSON.stringify(dump);
 const plain=createFigmaEngine({tokens,icons});assert.equal(plain.compileComponentData(c,map).semantics?.nativeButton,undefined);
 await assert.rejects(()=>run(plain.buildComponentScript(c,map)),/FIGMA_NATIVE_BUTTON_RETIREMENT_REFUSED/);
 const changed=structuredClone(c);changed.props[0].required=true;
 await assert.rejects(()=>run(engine.buildComponentScript(changed,new Map([[c.id,changed]]))),/FIGMA_NATIVE_BUTTON_RETIREMENT_REFUSED/);
 const batch=(set:any,enabled=true)=>proposeBatchFromDump({[set.setName]:set,Passive:{setName:'Passive',type:'COMPONENT',variants:[{name:'Passive',type:'COMPONENT',fixedSize:{width:8,height:8}}]}},{corpus:tokenCorpusFromJson({...tokens,brandDefault:{}}),contractIdByName:new Map(),projectionMode:'exact',mintUnbound:true,conventions:enabled?['native-button-inputs']:[]});
 assert.equal(batch(dump).proposals.length,2);assert.throws(()=>batch(dump,false),/profile convention required/);
 const bad=structuredClone(dump);bad.semantics.nativeButton.parts[0].extra=true;assert.throws(()=>batch(bad));assert.equal(JSON.stringify(dump),before);assert.deepEqual(await read(),dump);
 const back=propose(dump),again=await (async()=>{const {figma,root}=createFigmaMock(),ctx=vm.createContext({figma,console:{log(){},warn(){},error(){}}});const run=(s:string)=>vm.runInContext(`(async()=>{${s}\n})()`,ctx);await run(engine.buildTokensScript(null));await run(engine.buildComponentScript(back,new Map([[back.id,back]])));const n=root.findOne((n:any)=>n.type==='COMPONENT_SET');assert(n);return JSON.parse(n.getSharedPluginData('ds_contracts','semantics'));})();
 assert.deepEqual(again.nativeButton,dump.semantics.nativeButton);
});
test('restored button dependency validation rejects missing, provisional and interactive children',async()=>{
 const {dump}=await native();const c:any=proposeFromDump(dump,{corpus:tokenCorpusFromJson({...tokens,brandDefault:{}}),contractIdByName:new Map(),fileKey:null,projectionMode:'exact',mintUnbound:false,conventions:['native-button-inputs']}).contract;
 const child={id:'child',semantics:{element:'span'},anatomy:{root:{}}},wrapper={id:'wrapper',semantics:{element:'span'},anatomy:{root:{component:{id:'child'}}}},map=new Map([['child',child],['wrapper',wrapper]]);
 for(const id of ['child','wrapper']){c.anatomy.root.parts.extra={component:{id}};assert.doesNotThrow(()=>settleInteractiveContent([{setName:dump.setName,contract:c,notes:[]}],map));assert.throws(()=>settleInteractiveContent([{setName:dump.setName,contract:c,notes:[],childStubs:[child]}],map),/DEPENDENCY_UNRESOLVED/);}
 child.semantics.element='button';assert.throws(()=>settleInteractiveContent([{setName:dump.setName,contract:c,notes:[]}],map),/interactive child/);
 for(const change of [(c:any)=>c.anatomy.root.component={id:'other'},(c:any)=>c.anatomy.root.parts.loadingSpinner.parts={child:{visibleWhen:{prop:'loading'}}},(c:any)=>c.bindings.figma.statePreviews=true]){const c=fixture();change(c);assert.throws(()=>nativeButtonStamp(c));}
});

test('parent-first native button imports only with complete passive dependency closure',async()=>{
 const parent=fixture(),child=ContractSchema.parse({...parent,id:'probe.passive',name:'PassiveDependency',props:[],semantics:{element:'span'},anatomy:{root:{parts:{mark:{text:'Passive'}}}}});
 parent.anatomy.root.parts!.dependency={component:{id:child.id}};const map=new Map([[parent.id,parent],[child.id,child]]);
 const {figma,root}=createFigmaMock(),ctx=vm.createContext({figma,console:{log(){},warn(){},error(){}}}),run=(s:string)=>vm.runInContext(`(async()=>{${s}\n})()`,ctx,{timeout:20000});
 await run(engine.buildTokensScript(null));await run(engine.buildComponentScript(child,map));await run(engine.buildComponentScript(parent,map));
 const nodes=[parent,child].map(c=>{const n=root.findOne((n:any)=>n.getSharedPluginData?.('ds_contracts','contractId')===c.id&&['COMPONENT_SET','COMPONENT'].includes(n.type));assert(n);return n;});
 const dump=JSON.parse(JSON.stringify(await run(fs.readFileSync('extract/figma/dump.plugin.js','utf8').replace(/^const TARGET_SETS = \[[^\n]*\];$/m,`const TARGET_SETS = ${JSON.stringify(nodes.map(n=>n.name))};`))));
 const ordered=Object.fromEntries(nodes.map(n=>[n.name,dump[n.name]])),opts={corpus:tokenCorpusFromJson({...tokens,brandDefault:{}}),contractIdByName:new Map([[parent.name,parent.id],[child.name,child.id]]),projectionMode:'exact' as const,mintUnbound:true,conventions:['native-button-inputs']};
 assert.throws(()=>proposeFromDump(ordered[nodes[0].name],opts),/DEPENDENCY_UNRESOLVED/);
 assert.doesNotThrow(()=>proposeFromDump(ordered[nodes[0].name],{...opts,contractsById:new Map([[child.id,child]])}));opts.contractIdByName.clear();
 const batch=proposeBatchFromDump(ordered,opts),reverse=proposeBatchFromDump(Object.fromEntries(Object.entries(ordered).reverse()),opts);
 assert.equal(batch.skipped.length,0);assert.equal(batch.proposals.length,2);assert.deepEqual(batch.proposals.map(p=>p.setName),nodes.map(n=>n.name));
 const contracts=(b:any)=>b.proposals.map((p:any)=>p.contract).sort((a:any,b:any)=>a.id.localeCompare(b.id));assert.deepEqual(contracts(batch),contracts(reverse));assert.equal(batch.proposals[0].childStubs?.length??0,0);
});
