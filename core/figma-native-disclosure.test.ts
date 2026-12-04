import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {chromium} from 'playwright-core';
import {ContractSchema} from '../scripts/contract-schema.js';
import {createFigmaEngine} from './emit-figma-script.js';
import {createFigmaMock} from '../scripts/plugin-engine-mock-figma.mjs';
import {proposeFromDump,settleInteractiveContent} from './propose-figma.js';
import {tokenCorpusFromJson} from './token-corpus.js';
import {nativeDisclosureStamp,readNativeDisclosure,restoreNativeDisclosure} from './figma-native-disclosure.js';
import {emitReact} from './emit-react.js';
import {emitReactInline} from './emit-react-inline.js';
import {generatedTypeErrors,mountGenerated} from './react-test-runtime.js';
import {mintedTokenCss} from './mint-tokens.js';
import {flattenTokens} from './tokens.js';
const read=(p:string)=>JSON.parse(fs.readFileSync(p,'utf8'));
const tokens={primitives:read('tokens/primitives.tokens.json'),semantic:read('tokens/semantic.tokens.json'),light:read('tokens/modes/semantic.light.tokens.json'),dark:read('tokens/modes/semantic.dark.tokens.json'),brands:{default:read('tokens/modes/brand.default.tokens.json')}},corpus=tokenCorpusFromJson({...tokens,brandDefault:tokens.brands.default}),icons=new Map(['closed','open'].map((k,i)=>[k,fs.readFileSync(`assets/icons/chevron-${i?'down':'right'}.svg`,'utf8')]));
const engine=createFigmaEngine({tokens,icons,conventions:new Set(['native-disclosure'])});
function fixture(){const c=ContractSchema.parse(read('contracts/accordion-item.contract.json'));c.id='probe.disclosure';c.name='Details';c.bindings.figma.anchors={fileKey:null,componentSetKey:null};return c;}
const options={corpus,contractIdByName:new Map<string,string>(),fileKey:null,projectionMode:'exact' as const,mintUnbound:true,conventions:['native-disclosure']};
async function native(){const c=fixture(),{figma,root}=createFigmaMock(),ctx=vm.createContext({figma,console:{log(){},warn(){},error(){}}}),run=(s:string)=>vm.runInContext(`(async()=>{${s}\n})()`,ctx,{timeout:20000});await run(engine.buildTokensScript(null));await run(engine.buildComponentScript(c,new Map([[c.id,c]])));const node=root.findOne((n:any)=>n.type==='COMPONENT_SET');assert(node);const dump=JSON.parse(JSON.stringify((await run(fs.readFileSync('extract/figma/dump.plugin.js','utf8').replace(/^const TARGET_SETS = \[[^\n]*\];$/m,`const TARGET_SETS = ${JSON.stringify([node.name])};`)))[node.name]));return {c,dump,run};}
const body=(c:any)=>c.anatomy.root.parts.contentArea;

test('declared disclosure returns original controls and runtime children through measured native hosts',async t=>{
 const {c,dump}=await native(),before=JSON.stringify(dump),result=proposeFromDump(dump,options),back=ContractSchema.parse(result.contract);assert.equal(JSON.stringify(dump),before);assert.equal(dump.variants.length,2);assert.deepEqual(back.props,nativeDisclosureStamp(c)!.bindings.props);assert.deepEqual(back.events,c.events);assert.deepEqual(body(back).slot,body(c).slot);assert.equal(body(back).tokens.color,body(c).tokens.color);assert(result.notes.some(n=>n.includes('no text was observed in the empty Figma content frame')));
 const all={...tokens,primitives:{...tokens.primitives,...result.mintedTokens?.tree}},browser=await chromium.launch();t.after(()=>browser.close());
 for(const inline of [false,true]){const context={contracts:new Map([[back.id,back]]),icons},out=inline?{...emitReactInline(back,{...context,tokens:all}),css:''}:emitReact(back,{...context,tokens:new Set([...Object.values(tokens).flatMap(t=>[...flattenTokens(t).keys()]),...flattenTokens(result.mintedTokens?.tree??{}).keys()])});assert.deepEqual(generatedTypeErrors(back.name,out.tsx),[]);
  const page=await browser.newPage();await mountGenerated(page,back.name,out.tsx+'\nimport {createElement as testElement} from "react";window.child=testElement("a",{href:"#content"},"Read more");',out.css);await page.addStyleTag({content:[tokens.primitives,tokens.semantic,tokens.light,tokens.brands.default,result.mintedTokens?.tree??{}].map(mintedTokenCss).join('\n')});
  await page.evaluate(`window.calls=[];window.renderSubject({key:'uncontrolled',title:'Useful details',children:window.child,onToggle:(...a)=>window.calls.push(a)});`);const trigger=page.getByRole('button',{name:'Useful details'});assert.equal(await trigger.getAttribute('type'),'button');assert.equal(await trigger.getAttribute('aria-expanded'),'false');assert.equal(await page.getByRole('link').count(),0);
  await trigger.focus();await page.keyboard.press('Enter');assert.equal(await trigger.getAttribute('aria-expanded'),'true');assert.equal(await page.getByRole('link').count(),1);assert.deepEqual(await page.evaluate('window.calls'),[[]]);const contextStyle=await page.getByRole('link').evaluate(n=>({color:getComputedStyle(n.parentElement!).color,size:getComputedStyle(n.parentElement!).fontSize,family:getComputedStyle(n.parentElement!).fontFamily}));assert.deepEqual(contextStyle,{color:'rgb(75, 85, 99)',size:'14px',family:'Inter'});
  await page.keyboard.press('Tab');assert.equal(await page.evaluate('document.activeElement.textContent'),'Read more');await trigger.focus();await page.keyboard.press('Space');assert.equal(await trigger.getAttribute('aria-expanded'),'false');assert.deepEqual(await page.evaluate('window.calls'),[[],[]]);assert.equal(await page.getByRole('link').count(),0);
  for(const state of ['closed','open']){await page.evaluate(`window.calls=[];window.renderSubject({key:${JSON.stringify(state)},state:${JSON.stringify(state)},title:'Controlled',children:'Body',onToggle:(...a)=>window.calls.push(a)});`);const button=page.getByRole('button',{name:'Controlled'});await button.focus();await page.keyboard.press('Space');assert.equal(await button.getAttribute('aria-expanded'),String(state==='open'));assert.deepEqual(await page.evaluate('window.calls'),[[]]);assert.equal(await page.getByText('Body',{exact:true}).count(),state==='open'?1:0);}
  await page.close();
 }
});

test('disclosure refuses unsupported ownership, changed native metadata and incomplete captures',async()=>{
 const {c,dump,run}=await native();for(const change of [(c:any)=>c.events[0].toggles.between.reverse(),(c:any)=>c.events[0].bindings.code.prop='title',(c:any)=>body(c).slot.name='content',(c:any)=>body(c).tokens.color='{color.{state}}',(c:any)=>body(c).literals={'font-size':'15px'},(c:any)=>body(c).parts={nested:{text:'Occupied'}},(c:any)=>c.anatomy.root.parts.extra={element:'button'},(c:any)=>c.anatomy.root.parts.trigger.parts.titleText.tokens['font-family']='{different.font}',(c:any)=>c.anatomy.root.tokensByProp={prop:'state',map:{open:{'font-family':'{other.font}'}}},(c:any)=>c.anatomy.root.tokens['font-weight']='{font.control.weight}',(c:any)=>c.anatomy.root.declared={'text-align':'center'},(c:any)=>c.anatomy.root.tokensByProp={prop:'state',map:{open:{'font-weight':'{font.control.weight}'}}},(c:any)=>c.a11y.focusVisible=true,(c:any)=>c.props[0].bindings.code.prop='children',(c:any)=>c.anatomy.root.parts.trigger.component={id:'passive'}]){const bad=structuredClone(c);change(bad);assert.throws(()=>nativeDisclosureStamp(bad));}
 assert.equal(readNativeDisclosure({semantics:{element:'div'}}),undefined);assert.throws(()=>readNativeDisclosure(dump),/profile convention/);
 for(const change of [(s:any)=>s.semantics.nativeDisclosure.extra=true,(s:any)=>s.semantics.nativeDisclosure.trigger='__proto__',(s:any)=>delete s.variants[1].children.find((n:any)=>n.name==='contentArea').children,(s:any)=>s.variants.pop(),(s:any)=>s.variants.push(s.variants[0]),(s:any)=>s.variants[0].children.find((n:any)=>n.name==='trigger').type='GROUP',(s:any)=>s.variants[1].children.find((n:any)=>n.name==='contentArea').hidden=true,(s:any)=>s.variants[1].children.find((n:any)=>n.name==='contentArea').children=[{name:'New content'}]]){const bad=structuredClone(dump);change(bad);const before=JSON.stringify(bad);assert.throws(()=>proposeFromDump(bad,options));assert.equal(JSON.stringify(bad),before);}
 const plain=createFigmaEngine({tokens,icons});await assert.rejects(run(plain.buildComponentScript(c,new Map([[c.id,c]]))),/DISCLOSURE_RETIREMENT_REFUSED/);const changed=structuredClone(c);changed.events![0].bindings.code.prop='onChange';await assert.rejects(run(engine.buildComponentScript(changed,new Map([[c.id,changed]]))),/DISCLOSURE_RETIREMENT_REFUSED/);
 const retained=readNativeDisclosure(dump,true)!,raw=structuredClone(dump);delete raw.semantics.nativeDisclosure;const projected=ContractSchema.parse(proposeFromDump(raw,{...options,conventions:[]}).contract);
 for(const change of [(c:any)=>body(c).content={prop:'title'},(c:any)=>delete body(c).visibleWhen,(c:any)=>c.props.pop()]){const bad=structuredClone(projected);change(bad);const before=JSON.stringify(bad);assert.throws(()=>restoreNativeDisclosure(bad,retained,corpus));assert.equal(JSON.stringify(bad),before);}
 assert.throws(()=>restoreNativeDisclosure(structuredClone(projected),retained),/token unavailable/);const restored=structuredClone(projected);restoreNativeDisclosure(restored,retained,corpus,new Map(),true);const child:any={id:'child',semantics:{element:'span'},anatomy:{root:{}}};restored.anatomy.root.parts!.trigger.parts!.extra={component:{id:'child'}};const proposals=[{setName:dump.setName,contract:restored,notes:[]}],map=new Map([['child',child]]);assert.doesNotThrow(()=>settleInteractiveContent(proposals,map));assert.throws(()=>settleInteractiveContent(proposals,new Map()),/DEPENDENCY_UNRESOLVED/);assert.throws(()=>settleInteractiveContent([{...proposals[0],childStubs:[child]}],map),/DEPENDENCY_UNRESOLVED/);child.semantics.element='button';assert.throws(()=>settleInteractiveContent(proposals,map),/interactive child/);
});


test('observed disclosure text family is retained without a global fallback',async()=>{
 const {dump}=await native(),before=JSON.stringify(dump),result=proposeFromDump(dump,options),back=ContractSchema.parse(result.contract);
 assert.equal(back.anatomy.root.parts!.trigger.parts!.titleText.declared?.['font-family'],'Inter');
 assert.deepEqual(proposeFromDump(dump,options),result);assert.equal(JSON.stringify(dump),before);
 const retained=readNativeDisclosure(dump,true)!,projected=structuredClone(back);delete projected.events;delete body(projected).slot;
 const title=(c:any)=>c.anatomy.root.parts.trigger.parts.titleText;
 for(const mutate of [(c:any)=>title(c).declared['font-family']='Roboto',(c:any)=>title(c).declared['font-family']='',(c:any)=>title(c).tokens['font-family']='{font.other}',(c:any)=>title(c).literals={'font-family':'inherit'},(c:any)=>title(c).declaredStates={hover:{'font-family':'Roboto'}},(c:any)=>{delete title(c).declared['font-family'];c.anatomy.root.declared={'font-family':'Roboto'};}]){
  const bad=structuredClone(projected);mutate(bad);const original=JSON.stringify(bad);assert.throws(()=>restoreNativeDisclosure(bad,retained,corpus),/projected text font|Declared value must/);assert.equal(JSON.stringify(bad),original);
 }
 const consistent=structuredClone(projected);restoreNativeDisclosure(consistent,retained,corpus);assert.equal(title(consistent).declared['font-family'],'Inter');
 const inherited=structuredClone(projected);delete title(inherited).declared['font-family'];inherited.anatomy.root.declared={'font-family':'Inter'};restoreNativeDisclosure(inherited,retained,corpus);assert.equal(title(inherited).declared['font-family'],undefined);assert.equal(inherited.anatomy.root.declared['font-family'],'Inter');
 for(const family of ['',undefined,'Roboto']){const bad=structuredClone(dump);let changed=false;function change(n:any){if(n.text&&!changed){if(family===undefined)delete n.text.fontFamily;else n.text.fontFamily=family;changed=true;}for(const child of n.children??[])change(child);}change(bad.variants[0]);assert(changed);assert.throws(()=>readNativeDisclosure(bad,true),/captured content font unavailable|content font ambiguity/);}
});
