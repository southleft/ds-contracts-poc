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
import {nativeTextInputStamp,readNativeTextInput,restoreNativeTextInput} from './figma-native-text-input.js';
import {emitReact} from './emit-react.js';
import {emitReactInline} from './emit-react-inline.js';
import {generatedTypeErrors,mountGenerated} from './react-test-runtime.js';
import {mintedTokenCss} from './mint-tokens.js';
import {flattenTokens} from './tokens.js';
const read=(p:string)=>JSON.parse(fs.readFileSync(p,'utf8'));
const tokens={primitives:read('tokens/primitives.tokens.json'),semantic:read('tokens/semantic.tokens.json'),light:read('tokens/modes/semantic.light.tokens.json'),dark:read('tokens/modes/semantic.dark.tokens.json'),brands:{default:read('tokens/modes/brand.default.tokens.json')}},corpus=tokenCorpusFromJson({...tokens,brandDefault:tokens.brands.default}),icons=new Map<string,string>();
const engine=createFigmaEngine({tokens,icons,conventions:new Set(['native-text-input'])});
function fixture(){const c=ContractSchema.parse(read('contracts/text-field.contract.json'));c.id='probe.field';c.name='EntryField';c.bindings.figma.anchors={fileKey:null,componentSetKey:null};c.anatomy.root.parts!.labelRow.parts!.requiredMark={shape:{kind:'ellipse',width:10,height:10},visibleWhen:{prop:'isRequired'}};return c;}
const options={corpus,contractIdByName:new Map<string,string>(),fileKey:null,projectionMode:'exact' as const,mintUnbound:true,conventions:['native-text-input']};
async function native(){const c=fixture(),{figma,root}=createFigmaMock(),ctx=vm.createContext({figma,console:{log(){},warn(){},error(){}}}),run=(s:string)=>vm.runInContext(`(async()=>{${s}\n})()`,ctx,{timeout:20000});await run(engine.buildTokensScript(null));await run(engine.buildComponentScript(c,new Map([[c.id,c]])));const node=root.findOne((n:any)=>n.type==='COMPONENT_SET');assert(node);for(const row of node.children??[]){const p=row.children?.find((n:any)=>n.name==='input')?.children?.[0];assert(p);p.textAutoResize='WIDTH_AND_HEIGHT';}const dump=JSON.parse(JSON.stringify((await run(fs.readFileSync('extract/figma/dump.plugin.js','utf8').replace(/^const TARGET_SETS = \[[^\n]*\];$/m,`const TARGET_SETS = ${JSON.stringify([node.name])};`)))[node.name]));return {c,dump,run};}
const input=(c:any)=>c.anatomy.root.parts.input;

test('native field returns all original input aliases and both React emitters retain real keyboard behavior',async t=>{
 const {c,dump}=await native(),before=JSON.stringify(dump),result=proposeFromDump(dump,options),back=ContractSchema.parse(result.contract);assert.equal(JSON.stringify(dump),before);assert.equal(dump.variants.length,12);assert.deepEqual(back.props,nativeTextInputStamp(c)!.bindings.props);assert.deepEqual(input(back).attrs,input(c).attrs);assert.equal(back.semantics.element,'label');assert.equal(input(back).tokens.color,input(c).tokens.color);assert(result.notes.some(n=>n.includes('not observed on the empty Figma field')));
 const all={...tokens,primitives:{...tokens.primitives,...result.mintedTokens?.tree}},browser=await chromium.launch();t.after(()=>browser.close());
 for(const inline of [false,true]){const context={contracts:new Map([[back.id,back]]),icons},out=inline?{...emitReactInline(back,{...context,tokens:all}),css:''}:emitReact(back,{...context,tokens:new Set([...Object.values(tokens).flatMap(t=>[...flattenTokens(t).keys()]),...flattenTokens(result.mintedTokens?.tree??{}).keys()])});assert.deepEqual(generatedTypeErrors(back.name,out.tsx),[]);
  const page=await browser.newPage();await mountGenerated(page,back.name,out.tsx,out.css);await page.addStyleTag({content:[tokens.primitives,tokens.semantic,tokens.light,tokens.brands.default,result.mintedTokens?.tree??{}].map(mintedTokenCss).join('\n')});await page.evaluate(()=>{document.body.insertAdjacentHTML('afterbegin','<button id="before">Before</button>');document.body.insertAdjacentHTML('beforeend','<button id="after">After</button>');});
  for(const size of ['sm','md','lg'])for(const isRequired of [false,true])for(const isDisabled of [false,true]){const props={size,isRequired,isDisabled,label:'Name',placeholder:'Your name',description:'Visible help'};
   await page.evaluate(`window.calls=0;window.renderSubject({...${JSON.stringify(props)},key:${JSON.stringify(JSON.stringify(props))},onChange:e=>{window.calls++;window.last=e.target.value}});`);const field=page.locator('input');assert.equal(await field.count(),1);assert.equal(await field.getAttribute('type'),'text');assert.equal(await field.getAttribute('placeholder'),'Your name');assert.equal(await field.isDisabled(),isDisabled);assert.equal(await field.evaluate(n=>(n as HTMLInputElement).required),isRequired);assert.equal(await field.evaluate(n=>(n as HTMLInputElement).labels?.length),1);assert.equal(await field.evaluate(n=>getComputedStyle(n).color),'rgb(17, 24, 39)');
   await page.locator('#before').focus();await page.keyboard.press('Tab');assert.equal(await page.evaluate('document.activeElement.tagName'),isDisabled?'BUTTON':'INPUT');assert.equal(await field.evaluate(n=>(n as HTMLInputElement).validity.valueMissing),isRequired&&!isDisabled);
   if(!isDisabled){await page.keyboard.type('Ada');assert.equal(await field.inputValue(),'Ada');assert.equal(await page.evaluate('window.calls'),3);assert.equal(await page.evaluate('window.last'),'Ada');assert(await field.evaluate(n=>(n as HTMLInputElement).validity.valid));await page.keyboard.press('Tab');assert.equal(await page.evaluate('document.activeElement.id'),'after');}else assert.equal(await page.evaluate('window.calls'),0);
  }await page.close();
 }
});

test('field declarations and captured ownership fail closed and native metadata cannot retire in place',async()=>{
 const {c,dump,run}=await native();for(const change of [(c:any)=>c.semantics.element='div',(c:any)=>input(c).attrs.value='{label}',(c:any)=>input(c).attrs.required='{label}',(c:any)=>input(c).attrs.placeholder='Literal',(c:any)=>input(c).visibleWhen={prop:'isDisabled'},(c:any)=>c.anatomy.root.parts.extra={element:'button'},(c:any)=>input(c).tokens.color='{color.{size}}',(c:any)=>input(c).literals={color:'#000000'},(c:any)=>input(c).statesByProp={isDisabled:{true:{color:'#000000'}}}]){const bad=structuredClone(c);change(bad);assert.throws(()=>nativeTextInputStamp(bad));}
 for(const file of ['checkbox','switch','button'])assert.equal(nativeTextInputStamp(ContractSchema.parse(read(`contracts/${file}.contract.json`))),undefined);assert.equal(readNativeTextInput({semantics:{element:'label'}}),undefined);assert.throws(()=>readNativeTextInput(dump),/profile convention/);
 for(const change of [(s:any)=>s.semantics.nativeTextInput.attrs.type='password',(s:any)=>s.semantics.nativeTextInput.path=['root','__proto__'],(s:any)=>s.semantics.extra=true,(s:any)=>s.variants.pop(),(s:any)=>s.variants.push(s.variants[0]),(s:any)=>s.variants[0].children.find((n:any)=>n.name==='input').type='GROUP',(s:any)=>s.variants[0].children.find((n:any)=>n.name==='input').children[0].text.characters='Changed']){const bad=structuredClone(dump);change(bad);const before=JSON.stringify(bad);assert.throws(()=>proposeFromDump(bad,options));assert.equal(JSON.stringify(bad),before);}
 const plain=createFigmaEngine({tokens,icons});await assert.rejects(run(plain.buildComponentScript(c,new Map([[c.id,c]]))),/TEXT_INPUT_RETIREMENT_REFUSED/);const changed=structuredClone(c);changed.props[0].default='sm';await assert.rejects(run(engine.buildComponentScript(changed,new Map([[c.id,changed]]))),/TEXT_INPUT_RETIREMENT_REFUSED/);
});

test('field restoration is atomic, preserves hidden geometry and validates dependencies on the final object',async()=>{
 const {dump}=await native(),retained=readNativeTextInput(dump,true)!,plain=structuredClone(dump);delete plain.semantics.nativeTextInput;const projected=ContractSchema.parse(proposeFromDump(plain,{...options,conventions:[]}).contract);
 for(const change of [(c:any)=>input(c).parts.placeholder.textAutoResize='HEIGHT',(c:any)=>input(c).parts.extra={text:'Extra'},(c:any)=>input(c).parts.placeholder.literals={'text-shadow':'1px 1px red'},(c:any)=>delete input(c).parts.placeholder.content,(c:any)=>input(c).tokens['font-size']='{missing.font}']){const bad=structuredClone(projected);change(bad);const before=JSON.stringify(bad);assert.throws(()=>restoreNativeTextInput(bad,retained,corpus));assert.equal(JSON.stringify(bad),before);}
 assert.throws(()=>restoreNativeTextInput(structuredClone(projected),retained),/value ink token unavailable/);
 const hidden=structuredClone(dump);for(const row of hidden.variants)row.children.find((n:any)=>n.name==='input').hidden=true;const hiddenBack=ContractSchema.parse(proposeFromDump(hidden,options).contract);assert.equal(input(hiddenBack).declared?.display??input(hiddenBack).literals?.display,'none');
 const field=restoreNativeTextInput(structuredClone(projected),retained,corpus,new Map(),true),child:any={id:'child',semantics:{element:'span'},anatomy:{root:{}}};field.anatomy.root.parts!.dependency={component:{id:'child'}};
 const proposals=[{setName:dump.setName,contract:field,notes:[]}],map=new Map([['child',child]]);assert.doesNotThrow(()=>settleInteractiveContent(proposals,map));assert.throws(()=>settleInteractiveContent(proposals,new Map()),/DEPENDENCY_UNRESOLVED/);assert.throws(()=>settleInteractiveContent([{...proposals[0],childStubs:[child]}],map),/DEPENDENCY_UNRESOLVED/);child.semantics.element='button';assert.throws(()=>settleInteractiveContent(proposals,map),/interactive child/);
});
