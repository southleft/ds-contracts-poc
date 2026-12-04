import test from 'node:test';
import assert from 'node:assert/strict';
import { instanceComponent, instanceComponents, validateInstanceComponent } from '../src/roundtrip/instance-component.mjs';
import { observe } from '../src/roundtrip/capture.mjs';
import { verifyProjection } from '../src/roundtrip/projection.mjs';
const instance = () => ({component:'right',replaceable:false,colorToken:'ink',componentByAxis:{axis:'State',values:{Closed:'right',Open:'down'}}});
const appearance = () => ({axes:[{name:'State',values:[{figma:'Closed'},{figma:'Open'}]}],variants:[{key:'closed',axes:{State:'Closed'}},{key:'open',axes:{State:'Open'}}],parts:{}});
const components = {right:{kind:'svg',revision:'r1'},down:{kind:'svg',revision:'r2'}};
test('conditional dependencies require complete finite input coverage and fixed declared SVG identities',()=>{
 const i=instance(),a=appearance();validateInstanceComponent(i,a,components);
 assert.deepEqual(instanceComponents(i),['right','down']);assert.equal(instanceComponent(i,{State:'Open'}),'down');assert.equal(instanceComponent({component:'right'},{}),'right');
 assert.throws(()=>instanceComponent(i,{}),/unmapped/);assert.throws(()=>instanceComponent(i,{State:'Unknown'}),/unmapped/);
 for(const mutate of [i=>delete i.replaceable,i=>i.component='down',i=>i.componentByAxis.axis='Unknown',i=>delete i.componentByAxis.values.Open,i=>i.componentByAxis.values.Other='down',i=>i.componentByAxis.values.Open='missing',i=>i.componentByAxis.extra=true,i=>i.componentByAxis.values=[]]){const bad=instance();mutate(bad);assert.throws(()=>validateInstanceComponent(bad,a,components));}
 assert.throws(()=>validateInstanceComponent(i,a,{...components,down:{kind:'component'}}));
 for(const mutate of [a=>a.axes.push(a.axes[0]),a=>a.axes[0].values.push({figma:'Open'}),a=>a.variants.pop(),a=>a.variants[1].axes.State='Unknown']){const bad=appearance();mutate(bad);assert.throws(()=>validateInstanceComponent(i,bad,components));}
});
test('projection checks selected identity and revision on every variant, not just the default',()=>{
 const a=appearance(),B={root:'host',system:{tokens:{}},components:{...components,host:{appearance:a,instances:{glyph:instance()}}}};
 const native={parent:{component:'host'},tokens:{},variants:a.variants.map(v=>({...v,parts:{},instances:{glyph:{component:v.key==='closed'?'right':'down',revision:v.key==='closed'?'r1':'r2',colorToken:'ink'}}}))};
 assert.deepEqual(verifyProjection(B,native),[]);
 for(const [field,value]of [['component','right'],['revision','r1']]){const bad=structuredClone(native);bad.variants[1].instances.glyph[field]=value;assert.throws(()=>verifyProjection(B,bad),/dependency/);}
});
test('real DOM captures each selected SVG separately and rejects ambiguous or undeclared drawings',async t=>{
 const {chromium}=await import('playwright-core'),browser=await chromium.launch();t.after(()=>browser.close());const page=await browser.newPage();
 const P={appearance:{parts:{glyph:{kind:'frame',selector:'#glyph',sizing:['fixed','fixed'],assetContainer:true}}},dependencies:{right:{selector:'#glyph > svg'},down:{selector:'#glyph > svg'}},instances:{glyph:instance()}};
 const read=state=>page.evaluate(observe,{P,variant:{key:state,axes:{State:state}}});
 const svg=points=>`<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor"><polyline points="${points}"/></svg>`;
 await page.setContent('<span id="glyph" style="display:inline-flex;width:14px;height:14px">'+svg('7.8,5.5 12.3,10 7.8,14.5')+'</span>');
 const closed=await read('Closed');assert.deepEqual(Object.keys(closed.assets),['right']);
 await page.locator('#glyph').evaluate((n,s)=>n.innerHTML=s,svg('5.5,7.8 10,12.3 14.5,7.8'));
 const open=await read('Open');assert.deepEqual(Object.keys(open.assets),['down']);assert.notEqual(open.assets.down.svg,closed.assets.right.svg);
 assert.deepEqual(await read('Open'),open);await assert.rejects(read('Unknown'),/unmapped/);
 P.dependencies.down.selector='#missing';await assert.rejects(read('Open'),/unexpected rendered dependency|missing rendered dependency/);P.dependencies.down.selector='#glyph > svg';
 await page.locator('#glyph').evaluate((n,s)=>n.insertAdjacentHTML('beforeend',s),svg('0,0 20,20'));await assert.rejects(read('Open'),/unexpected rendered dependency|ambiguous rendered dependency|unsupported asset container/);
});
