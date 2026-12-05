import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {chromium} from 'playwright-core';
import {capture,observe} from '../src/roundtrip/capture.mjs';
import {inspectProfile} from '../src/roundtrip/profile.mjs';
import {fixture} from './roundtrip-fixture.mjs';

test('declared measured text preserves a minimum-width frame and a normal-whitespace intrinsic label',async t=>{
 const f=fixture(t);f.save('source.tsx',`export function Cell({children,compact}){return <div style={{display:'flex',boxSizing:'border-box',minWidth:120,padding:compact?'4px 12px':'12px',fontFamily:'Figtree',fontSize:14,fontWeight:500,alignItems:'center'}}>{children}</div>}`);
 f.save('story.tsx','export default {}');f.save('style.css','');fs.copyFileSync(new URL('../../../extract/computed/fonts/figtree/figtree-latin-500-normal.woff2',import.meta.url),path.join(f.dir,'font.woff2'));
 const P={version:1,system:{id:'fixture'},component:{id:'cell',export:'Cell'},source:'source.tsx',story:'story.tsx',stylesheet:'style.css',tokens:{},dependencies:{},instances:{},figma:{fileKey:'test',page:'Test',prefix:'Test'},capture:{props:{children:'Cell'},font:{file:'font.woff2',family:'Figtree',styles:{500:'Medium'}},contextCSS:'#subject {display:flex;align-items:flex-start}',width:360},appearance:{component:'Cell',axes:[],props:[],variants:[{key:'default',axes:{},props:{children:'Cell'}}],parts:{root:{kind:'frame',parent:null,order:0,selector:'#subject > div',sizing:['fixed','hug']},label:{kind:'text',parent:'root',order:0,selector:'#subject > div',sizing:['hug','hug'],textNode:true,textMeasurement:'single-line'}}}};
 const reader={PAGE:{clock:'2026-01-01',randomSeed:1},pinnedBrowser:async()=>({environment:{test:true},browser:await chromium.launch(),stop(){}})};
 for(const variant of [false,true]){P.appearance.variants[0].props.compact=variant;await capture(P,f.dir,path.join(f.dir,'capture'),reader);await capture(P,f.dir,path.join(f.dir,'repeat'),reader);
  for(const name of ['capture.json','bundle.json','preview.html','source-inputs.json'])assert.equal(f.read('capture/'+name),f.read('repeat/'+name));
  const parts=JSON.parse(f.read('capture/capture.json')).variants[0].parts;assert.equal(parts.root.styles.width,120);assert(parts.label.styles.width>0&&parts.label.styles.width<96);assert.equal(parts.label.styles.height,parts.label.styles['line-height']);assert.equal(parts.root.styles.height,parts.label.styles.height+(variant?8:24));
 }
 const invalid=[{textMeasurement:true},{textNode:false},{kind:'frame'},{sizing:['hug','fixed']},{parent:null},{textMeasurement:'wrapped'}];
 for(const change of invalid){const Q=structuredClone(P);Object.assign(Q.appearance.parts.label,change);assert.throws(()=>inspectProfile(Q,f.dir),/invalid measured text declaration/);}
 delete P.appearance.parts.label.textMeasurement;await assert.rejects(capture(P,f.dir,path.join(f.dir,'legacy'),reader),/unsupported text-node ownership/);
});

test('measured text refuses wrapping, ambiguous ownership, clipping and unrepresented typography without DOM writes',async t=>{
 const browser=await chromium.launch();t.after(()=>browser.close());const page=await browser.newPage();
 const html='<style>#subject{display:flex;align-items:start}#label{display:flex;box-sizing:border-box;min-width:120px;padding:12px;font:14px Arial;align-items:center}</style><div id="subject"><div id="label">Cell</div></div>';
 const P={capture:{font:{family:'Arial',styles:{400:'Regular'}}},dependencies:{},instances:{},appearance:{parts:{root:{kind:'frame',parent:null,selector:'#label',sizing:['fixed','hug']},label:{kind:'text',parent:'root',selector:'#label',sizing:['hug','hug'],textNode:true,textMeasurement:'single-line'}}}},read=()=>page.evaluate(observe,{P,variant:{key:'default',axes:{}}});
 P.appearance.parts=Object.fromEntries(Object.entries(P.appearance.parts).reverse());
 await page.setContent(html);const before=await page.content(),first=await read();assert.deepEqual(await read(),first);assert.equal(await page.content(),before);
 for(const css of ['width:40px;min-width:0px','height:100px','direction:rtl','writing-mode:vertical-rl','text-indent:1px','word-spacing:1px','font-feature-settings:"liga" 0','-webkit-text-fill-color:red','justify-content:flex-end','overflow:hidden','scale:2','unicode-bidi:bidi-override','visibility:hidden','position:relative;left:20px','order:1','margin-left:4px','opacity:.4']){await page.setContent(html);await page.locator('#label').evaluate((n,css)=>{n.style.cssText=css;if(css.startsWith('width:'))n.textContent='Several words wrap here'},css);await assert.rejects(read,/measured-text-/);}
 for(const text of [' Cell','Cell ','Cell  label','Cell\nlabel','']){await page.setContent(html);await page.locator('#label').evaluate((n,text)=>n.textContent=text,text);await assert.rejects(read,/measured-text-/);}
 for(const mutation of [n=>n.innerHTML='<span>Cell</span>',n=>n.append(document.createTextNode(' label')),n=>n.parentElement.style.overflow='hidden',n=>n.parentElement.style.transform='translateX(2px)',n=>n.parentElement.style.opacity='.4',n=>n.parentElement.style.cssText='position:absolute;clip:rect(0px,50px,50px,0px)',n=>n.parentElement.style.textDecoration='underline']){await page.setContent(html);await page.locator('#label').evaluate(mutation);await assert.rejects(read,/measured-text-/);}
 await page.setContent(html);await page.addStyleTag({content:'#label::after{content:"!"}'});await assert.rejects(read,/measured-text-pseudo/);
 // An independently styled inline label uses the same capability, with no frame-width substitution.
 await page.setContent(html);await page.locator('#label').evaluate(n=>n.style.cssText='display:inline-flex;min-width:0;justify-content:center;padding:4px 12px;font-size:12px');const badge=(await read()).parts;assert.equal(badge.root.styles.width,badge.label.styles.width+24);assert.equal(badge.root.styles.height,badge.label.styles.height+8);
});
