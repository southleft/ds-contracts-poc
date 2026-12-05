import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {chromium} from 'playwright-core';
import {fixture} from './roundtrip-fixture.mjs';import {capture} from '../src/roundtrip/capture.mjs';import {runRoundtrip} from '../src/roundtrip/index.mjs';
test('real story capture pins imported children, repeats bytes, and remounts original state',async t=>{
 const f=fixture(t);f.save('source.tsx',`import {useState} from 'react';export function Control(props){const {children,disabled}=props;const [n,set]=useState(0);return <div data-own-proto={Object.hasOwn(props,'__proto__')?'present':'absent'} style={{display:'flex',gap:4}}><button disabled={disabled} onClick={()=>set(n+1)}>{n}</button>{children}</div>}`);
 f.save('child.tsx',`export function Child(){return <span>Original child</span>}`);
 f.save('story.tsx',`import {Control} from './source';import {Child} from './child';export default {component:Control,args:{disabled:true},render:a=><Control {...a}><Child/></Control>};export const Populated={args:{disabled:false}};`);
 f.save('style.css','');fs.copyFileSync(new URL('../../../extract/computed/fonts/figtree/figtree-latin-500-normal.woff2',import.meta.url),path.join(f.dir,'font.woff2'));
 const P={version:1,system:{id:'fixture'},component:{id:'control',export:'Control'},source:'source.tsx',story:'story.tsx',stylesheet:'style.css',tokens:{},dependencies:{},instances:{},figma:{fileKey:'test',page:'Test',prefix:'Test'},
  appearance:{component:{name:'Control',slug:'control'},axes:[],props:[],variants:[{key:'default',axes:{},props:{disabled:false}}],parts:{root:{kind:'frame',parent:null,order:0,selector:'#subject>div',sizing:['fixed','hug']}}},capture:{storyExport:'Populated',font:{file:'font.woff2',family:'Figtree'},width:200}};
 const reader={PAGE:{clock:'2026-01-01',randomSeed:1},pinnedBrowser:async()=>({environment:{test:true},browser:await chromium.launch(),stop(){}})};
 f.save('profile.json',P);const session=path.join(f.dir,'session');await runRoundtrip(['start','--profile',path.join(f.dir,'profile.json'),'--root',f.dir,'--out',session],{reader,log(){}});
 await capture(P,f.dir,path.join(f.dir,'repeat'),reader);
 for(const file of ['preview.html','capture.json','bundle.json','source-inputs.json'])assert.equal(f.read('session/capture/'+file),f.read('repeat/'+file));
 const pins=JSON.parse(f.read('repeat/source-inputs.json'));assert(pins.some(p=>p.file===path.join(f.dir,'child.tsx')));assert(pins.some(p=>p.file===path.join(f.dir,'story.tsx')));
 const browser=await chromium.launch();t.after(()=>browser.close());const page=await browser.newPage();await page.setContent(f.read('repeat/preview.html'));await page.getByText('Original child').waitFor();await page.getByRole('button',{name:'0',exact:true}).click();await page.getByRole('button',{name:'1',exact:true}).waitFor();
 await page.evaluate(()=>window.render({disabled:true}));await page.getByRole('button',{name:'0',exact:true}).waitFor();assert(await page.getByRole('button').isDisabled());
 await page.evaluate(()=>window.render({disabled:false}));await page.waitForFunction(()=>!document.querySelector('button').disabled);assert.equal(await page.getByRole('button').textContent(),'0');
 // Declared theme order is explicit; stale imported story tokens never win silently.
 f.save('theme.css',':root{--surface:#112233}');f.save('imported.css',':root{--surface:#ffffff}div{background:var(--surface)}');
 f.save('source.tsx',`import './imported.css';import {useState} from 'react';export function Control({children,disabled}){const [n,set]=useState(0);return <div style={{display:'flex',gap:4}}><button disabled={disabled} onClick={()=>set(n+1)}>{n}</button>{children}</div>}`);
 for(const story of [true,false]){const Q=structuredClone(P);if(!story)delete Q.capture.storyExport;Q.capture.styles=['theme.css'];Q.capture.inputs=['theme.css'];
  const original=await capture(Q,f.dir,path.join(f.dir,'order-default-'+story),reader);assert.equal(original.components.control.appearance.parts.root.styles.fill.base.value,'#ffffff');
  Q.capture.stylesOrder='after-bundle';f.save('theme.tokens.json',{surface:{$type:'color',$value:'#112233'}});Q.tokens={surface:{file:'theme.tokens.json',tier:'semantic'}};Q.appearance.parts.root.bindings={fill:'surface'};const changed=await capture(Q,f.dir,path.join(f.dir,'order-explicit-'+story),reader);assert.equal(changed.components.control.appearance.parts.root.styles.fill.base.value,'#112233');
  await capture(Q,f.dir,path.join(f.dir,'order-repeat-'+story),reader);for(const file of ['preview.html','capture.json','bundle.json','source-inputs.json'])assert.equal(f.read('order-explicit-'+story+'/'+file),f.read('order-repeat-'+story+'/'+file));
  f.save('theme.css',':root{--surface:#ffffff}');await assert.rejects(capture(Q,f.dir,path.join(f.dir,'order-stale-'+story),reader),/binding does not resolve to rendered value/);f.save('theme.css',':root{--surface:#112233}');
  const pins=JSON.parse(f.read('order-explicit-'+story+'/source-inputs.json'));for(const file of ['theme.css','imported.css'])assert(pins.some(p=>p.file===path.join(f.dir,file)));
  for(const invalid of [null,'before-bundle',false])await assert.rejects(capture({...Q,capture:{...Q.capture,stylesOrder:invalid}},f.dir,path.join(f.dir,'invalid-order'),reader),/invalid capture styles order/);
  for(const styles of [[],[null],[''],[{}]])await assert.rejects(capture({...Q,capture:{...Q.capture,styles}},f.dir,path.join(f.dir,'empty-order'),reader),/invalid capture styles order/);
 }
 P.capture.props=JSON.parse('{"__proto__":null}');await assert.rejects(capture(P,f.dir,path.join(f.dir,'reserved'),reader),/story-reserved-input/);
 f.save('child.tsx','export function Child(){return <span>Changed child</span>}');await assert.rejects(runRoundtrip(['status','--session',session],{log(){}}),/story-source-changed/);
});
