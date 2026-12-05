import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {build} from 'esbuild';import {chromium} from 'playwright-core';
import {fixture} from './roundtrip-fixture.mjs';import {callerPolicy,zeroEdgePseudo} from '../src/roundtrip/caller-pseudo.mjs';import {callerDOM} from '../src/roundtrip/caller-context-capture.mjs';
import {observePaint} from '../src/roundtrip/instance-paint.mjs';import {resolveBundle} from '../src/roundtrip/model.mjs';import {emitSystem} from '../src/roundtrip/figma.mjs';
test('accepted-root policy calibrates separate geometries without mutating source; matching DOM never grants ownership',async t=>{
 const f=fixture(t),witness=new URL('../src/roundtrip/caller-tree.mjs',import.meta.url).pathname;
 const entry=`import React from 'react';import{createRoot}from'react-dom/client';import{flushSync}from'react-dom';import{callerWitness,callerCodec}from${JSON.stringify(witness)};
 const container=document.getElementById('subject'),root=createRoot(container);let policy={};
 function Control(){return <button className="control"><span>Action</span></button>}function Lookalike(){return <button className="control"><span>Action</span></button>}
 function Parent({foreign=false,markup='<svg><circle r="2"/></svg>'}){return <div>{foreign?<Lookalike/>:<Control/>}<span dangerouslySetInnerHTML={{__html:markup}}/></div>}
 window.render=(props={})=>flushSync(()=>root.render(React.cloneElement(React.createElement(window.baseline?Control:Parent,props),{key:0})));
 window.__dsSetCallerPolicy=p=>policy=p;window.__dsCallerTree=()=>callerWitness(container,new Map([['parent',Parent],['control',Control],['foreign',Lookalike]]),Parent,0,callerCodec,policy);window.render();`;
 const built=await build({stdin:{contents:entry,loader:'jsx',resolveDir:f.dir},bundle:true,write:false,format:'iife',jsx:'automatic'}),js=built.outputFiles[0].text;
 const html=(width,baseline)=>`<!doctype html><style>.control{width:${width}px;height:32px;border:0;padding:0;position:relative}.control::before{content:"";position:absolute;left:50%;top:50%;width:max(100%,44px);height:max(100%,44px);transform:translate(-50%,-50%)}</style><div id="subject"></div><script>window.baseline=${baseline};${js}</script>`;
 const browser=await chromium.launch();t.after(()=>browser.close());const context=await browser.newContext(),page=await context.newPage(),clock='2026-01-01';await page.clock.setFixedTime(new Date(clock));
 const profile={capture:{props:{}},appearance:{parts:{root:{selector:'#subject>button'}},variants:[{key:'default',props:{}}]}},child={profile,preview:f.dir+'/baseline.html',hitArea:{minimum:44,declarationSha256:'a'.repeat(64)}};
 const epoch={verify(){},read:file=>fs.readFileSync(file,'utf8'),resolution:{declarations:{default:[{path:[0,0,0],member:'control',variant:'default'}]},children:{control:child}}},P={capture:{},dependencies:{glyph:{selector:'#subject>div>span>svg'}}};
 const policies=[];
 for(const width of [48,96]){
  f.save('baseline.html',html(width,true));await page.setContent(html(width,false));await page.addScriptTag({content:'window.__name=f=>f;'});
  await page.evaluate(()=>{window.mutations=[];new MutationObserver(r=>window.mutations.push(...r.map(x=>x.type))).observe(document.body,{subtree:true,childList:true,attributes:true});});
  const policy=await callerPolicy(page,epoch,P,{key:'default'},clock);assert.deepEqual(await page.evaluate(()=>window.mutations),[]);assert.equal(policy.pseudo[0].calibration.root.width,width);policies.push(policy);
  await page.evaluate(p=>window.__dsSetCallerPolicy(p),policy);const original=await page.evaluate(()=>window.__dsCallerTree());assert.equal(original.occurrences[1].tree.member,'control');
  for(const invalid of [{...policy,pseudo:[]},{...policy,pseudo:policy.pseudo.map(p=>({...p,path:[0,0,1]}))}]){await page.evaluate(p=>window.__dsSetCallerPolicy(p),invalid);await assert.rejects(page.evaluate(()=>window.__dsCallerTree()),/pseudo-owner/);}await page.evaluate(p=>window.__dsSetCallerPolicy(p),policy);
  const dom=await page.evaluate(callerDOM,{selector:'#subject button',pseudo:true});await page.evaluate(()=>window.render({foreign:true}));assert.deepEqual(await page.evaluate(callerDOM,{selector:'#subject button',pseudo:true}),dom);await assert.rejects(page.evaluate(()=>window.__dsCallerTree()),/pseudo-owner/);
  await page.evaluate(()=>window.render());assert.deepEqual(await page.evaluate(()=>window.__dsCallerTree()),original);
  const paired=await context.newPage();await paired.setContent(html(width,true));await paired.addScriptTag({content:'window.__name=f=>f;'});
  for(const css of ['background:red','pointer-events:none']){const a=await page.addStyleTag({content:'.control::before{'+css+'!important}'}),b=await paired.addStyleTag({content:'.control::before{'+css+'!important}'});assert.deepEqual(zeroEdgePseudo(await page.evaluate(callerDOM,{selector:'#subject button',pseudo:true})),zeroEdgePseudo(await paired.evaluate(callerDOM,{selector:'#subject button',pseudo:true})));await assert.rejects(page.evaluate(()=>window.__dsCallerTree()),/hit-/);await a.evaluate(n=>n.remove());await b.evaluate(n=>n.remove());}await paired.close();
  for(const css of ['background:red','pointer-events:none','padding-left:1px','border:1px solid transparent','transform:none','content:"paint"']){const style=await page.addStyleTag({content:'.control::before{'+css+'!important}'});await assert.rejects(page.evaluate(()=>window.__dsCallerTree()),/hit-/);await style.evaluate(n=>n.remove());}
  for(const markup of ['text<svg/>','<svg/>text',' <svg/>','<!--x--><svg/>','<svg/><i/>','<svg onclick="void 0"/>','<svg><text>x</text></svg>']){await page.evaluate(markup=>window.render({markup}),markup);await assert.rejects(page.evaluate(()=>window.__dsCallerTree()),/asset-/);}
  await page.evaluate(()=>window.render());assert.deepEqual(await page.evaluate(()=>window.__dsCallerTree()),original);
  const changed=structuredClone(dom);changed[0].pseudo[0].css.find(([k])=>k==='box-sizing')[1]='border-box';assert.deepEqual(zeroEdgePseudo(dom),zeroEdgePseudo(changed));
  for(const value of [dom,changed])value[0].pseudo[0].css.find(([k])=>k==='padding-left')[1]='1px';assert.notDeepEqual(zeroEdgePseudo(dom),zeroEdgePseudo(changed));
 }
 assert.notDeepEqual(policies[0].pseudo[0].calibration,policies[1].pseudo[0].calibration);child.profile.appearance.variants[0].captureState='hover';await assert.rejects(callerPolicy(page,epoch,P,{key:'default'},clock),/behavior-state-not-supported/);
});
test('source monochrome retains one active channel per shape and refuses effect and native routes',async t=>{
 const f=fixture(t),browser=await chromium.launch();t.after(()=>browser.close());const page=await browser.newPage();
 await page.setContent('<svg><circle r="2" fill="#123456"/><path d="M0 0L4 4" fill="none" stroke="#123456"/></svg>');
 const args={selector:'svg',paint:'monochrome',expected:'#123456'},original=await page.evaluate(observePaint,args);assert.deepEqual(original.mask,[{tag:'circle',fill:true,stroke:false},{tag:'path',fill:false,stroke:true}]);
 for(const css of ['path{stroke-width:0}','path{fill:#123456}','path{stroke:#654321}','path{vector-effect:non-scaling-stroke}','svg{filter:opacity(.5)}','path{marker-start:url(#mark)}','path{animation:a 1s infinite}@keyframes a{to{opacity:.5}}']){const tag=await page.addStyleTag({content:css});await assert.rejects(page.evaluate(observePaint,args),/monochrome|painted SVG/);await tag.evaluate(n=>n.remove());}
 assert.deepEqual(await page.evaluate(observePaint,args),original);f.B.components.parent.instances.icon.paint='monochrome';assert(resolveBundle(f.B).gaps.some(g=>g.code==='monochrome-source-only'));
 for(const action of ['create','read','patch'])assert.throws(()=>emitSystem(f.B,{fileKey:'test',page:'Test',prefix:'Test',action}),/monochrome-source-only/);
});
