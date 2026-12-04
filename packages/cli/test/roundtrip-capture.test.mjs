import test from "node:test";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { observe, randomScript, sampleDeclaredSpin } from "../src/roundtrip/capture.mjs";

test('state observation captures real focus geometry and clears inactive outline values',async t=>{
 const {chromium}=await import('playwright-core'),browser=await chromium.launch();t.after(()=>browser.close());const page=await browser.newPage();
 await page.setContent('<style>button{display:inline-flex;border-radius:4px;outline:none;outline-offset:3px}button:hover{background:rgb(1,2,3)}button:focus-visible{outline:2px solid rgb(4,5,6)}</style><button>Action</button>');
 const P={appearance:{preview:{},parts:{root:{kind:'frame',selector:'button',sizing:['hug','hug']}}},dependencies:{},instances:{}},read=()=>page.evaluate(observe,{P,variant:{key:'probe',axes:{}}});
 const initial=await read();assert.equal(initial.parts.root.styles['outline-offset'],null);await page.keyboard.press('Tab');const focus=(await read()).parts.root.styles;
 assert.deepEqual(['outline-style','outline-color','outline-width','outline-offset'].map(k=>focus[k]),['solid','#040506',2,3]);
 for(const css of ['outline-offset:-1px','outline-style:dotted','overflow:hidden','border-top-left-radius:2px','mix-blend-mode:multiply']){await page.locator('button').evaluate((n,s)=>n.style.cssText=s,css);await assert.rejects(read,/unsupported.*outline/);}
 await page.locator('button').evaluate(n=>{n.style.cssText='';n.blur()});await page.mouse.move(0,0);assert.deepEqual((await read()).parts.root.styles,initial.parts.root.styles);
});

test("the pinned seed gives repeated app executions identical random content", () => {
  const run = (seed) => runInNewContext(randomScript(seed) + "[Math.random(),Math.random()].join(',')");
  assert.equal(run(1), run(1));
  assert.notEqual(run(1), run(2));
});
test("unsupported computed colors are refused instead of becoming invented RGB values", (t) => {
  const styles = {
    display: "flex",
    transform: "none",
    filter: "none",
    backgroundImage: "none",
    textShadow: "none",
    flexDirection: "row",
    justifyContent: "start",
    alignItems: "start",
    flexWrap: "nowrap",
    position: "static",
    boxShadow: "none",
    backgroundColor: "oklch(0.5 0.2 180)",
  };
  const previous = { document: globalThis.document, getComputedStyle: globalThis.getComputedStyle };
  t.after(() => Object.assign(globalThis, previous));
  globalThis.document = { querySelectorAll: () => [{ getBoundingClientRect: () => ({ width: 10, height: 10 }) }] };
  globalThis.getComputedStyle = () => styles;
  const P = {
    appearance: { parts: { root: { kind: "frame", selector: "button", sizing: ["fixed", "fixed"] } } },
    dependencies: {},
    instances: {},
  };
  assert.throws(() => observe({ P, variant: { key: "default", axes: {} } }), /unsupported computed color: oklch/);
  styles.backgroundColor = "rgb(1, 2, 3)";
  assert.equal(observe({ P, variant: { key: "default", axes: {} } }).parts.root.styles.fill, "#010203");
});

test("declared fixed empty block leaves capture without assuming a child layout", async t => {
  const { chromium } = await import('playwright-core');
  const browser = await chromium.launch();t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent('<div style="display:flex"><span id="leaf" style="width:20px;height:20px;background:rgb(1,2,3);border-radius:999px"></span></div>');
  const P={appearance:{parts:{leaf:{kind:'frame',selector:'#leaf',sizing:['fixed','fixed'],leafBox:true}}},dependencies:{},instances:{}};
  const capture=()=>page.evaluate(observe,{P,variant:{key:'default',axes:{}}});
  const result=await capture();assert.equal(result.parts.leaf.styles.width,20);assert.equal(result.parts.leaf.styles.fill,'#010203');
  delete P.appearance.parts.leaf.leafBox;await assert.rejects(capture,/unsupported layout/);P.appearance.parts.leaf.leafBox=true;
  for(const style of ['position:relative;left:4px','margin-left:4px']){await page.locator('#leaf').evaluate((n,s)=>{n.style.cssText+=';'+s;},style);await assert.rejects(capture,/unsupported leaf box/);await page.locator('#leaf').evaluate(n=>{n.style.cssText='width:20px;height:20px;background:rgb(1,2,3);border-radius:999px';});}
  for(const content of ['Visible','<span></span>']){await page.locator('#leaf').evaluate((n,s)=>{n.innerHTML=s;},content);await assert.rejects(capture,/unsupported leaf box/);}
  await page.locator('#leaf').evaluate(n=>{n.innerHTML='';});
  await page.addStyleTag({content:'#leaf::before{content:"decoration"}'});await assert.rejects(capture,/unsupported leaf box/);
});

test('declared spin sampling is repeatable, retains SVG bytes and does not stop a remounted runtime', async t => {
  const { chromium } = await import('playwright-core');
  const browser = await chromium.launch(); t.after(() => browser.close());
  const page = await browser.newPage();
  const html = '<style>@keyframes turn{to{transform:rotate(360deg)}}#spin{display:inline-flex;width:14px;height:14px;animation:turn .8s linear infinite}</style><span id="spin"><svg viewBox="0 0 20 20"><path d="M0 0L20 20" stroke="currentColor"/></svg></span>';
  const images = [];
  for (let i = 0; i < 2; i++) {
    await page.setContent(html);
    const svg = await page.locator('svg').evaluate(n => n.outerHTML);
    assert.equal(await page.evaluate(sampleDeclaredSpin, ['#spin']), 1);
    assert.equal(await page.locator('#spin').evaluate(n => getComputedStyle(n).transform), 'none');
    assert.equal(await page.locator('svg').evaluate(n => n.outerHTML), svg);
    images.push(await page.locator('#spin').screenshot());
  }
  assert.deepEqual(images[0], images[1]);
  await page.setContent(html);
  const time = await page.locator('#spin').evaluate(n => n.getAnimations()[0].currentTime);
  await page.waitForTimeout(80);
  assert(await page.locator('#spin').evaluate(n => n.getAnimations()[0].currentTime) > time);
  for (const [css, error] of [
    ['#spin{animation-duration:2s}', /spin timing/],
    ['@keyframes turn{to{transform:rotate(360deg);opacity:.5}}', /spin timing/],
    ['body{animation:turn .8s linear infinite}', /undeclared animation/],
    ['#spin{animation:none}#spin::before{content:"";animation:turn .8s linear infinite}', /declared spin not observed|animation owner/],
    ['#spin{animation-play-state:paused}', /animation owner/],
    ['#spin{animation-composition:add}', /animation owner/],
    ['#spin{rotate:15deg}', /independent transform/],
  ]) {
    await page.setContent(html + '<style>' + css + '</style>');
    const count = await page.evaluate(() => document.getAnimations().length);
    await assert.rejects(page.evaluate(sampleDeclaredSpin, ['#spin']), error);
    assert.equal(await page.evaluate(() => document.getAnimations().length), count, 'refusal must leave animations intact');
  }
  await page.setContent(html);
  await page.locator('#spin').evaluate(n => { n.getAnimations()[0].timeline = new DocumentTimeline(); });
  await assert.rejects(page.evaluate(sampleDeclaredSpin, ['#spin']), /animation owner/);
  await page.setContent(html);
  await page.locator('#spin').evaluate(n => n.getAnimations()[0].addEventListener('cancel', () => document.body.animate({ opacity: [1, .5] }, { duration: 500, iterations: Infinity }), { once: true }));
  await assert.rejects(page.evaluate(sampleDeclaredSpin, ['#spin']), /animation restarted/);
  await page.setContent('<div/>');
  assert.equal(await page.evaluate(sampleDeclaredSpin, ['#absent']), 0);
});

test('centered text retains its measured alignment without accepting unsupported typography', async t => {
  const { chromium } = await import('playwright-core');
  const browser = await chromium.launch(); t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent('<span style="display:block;width:180px;font:16px Arial;text-align:center">Centered label</span>');
  const P = { capture: { font: { family: 'Arial', styles: { 400: 'Regular' } } }, appearance: { parts: { label: { kind: 'text', selector: 'span', sizing: ['fixed', 'hug'] } } }, dependencies: {}, instances: {} };
  const result = await page.evaluate(observe, { P, variant: { key: 'default', axes: {} } });
  assert.equal(result.parts.label.styles['text-align'], 'center');
  assert.equal(result.parts.label.styles['line-height'], await page.locator('span').evaluate(n => n.getBoundingClientRect().height));
  await page.locator('span').evaluate(n => { n.style.textAlign = 'justify'; });
  await assert.rejects(page.evaluate(observe, { P, variant: { key: 'default', axes: {} } }), /unsupported typography/);
});

test('conditional SVG paint is observed and refuses CSS overrides and mixed channels',async t=>{
  const {observePaint}=await import('../src/roundtrip/instance-paint.mjs'),{chromium}=await import('playwright-core');
  const browser=await chromium.launch();t.after(()=>browser.close());const page=await browser.newPage();
  await page.setContent('<svg id="glyph" fill="none" stroke="#123456"><path d="M0 0L10 10"/></svg>');
  const observe=()=>page.evaluate(observePaint,{selector:'#glyph',paint:'strokes',expected:'#123456'});
  assert.deepEqual(await observe(),{value:'#123456',channel:'stroke',shapes:1});
  for(const css of ['stroke:#ffffff','fill:#123456','stroke-opacity:.5','opacity:.5','filter:blur(1px)','visibility:hidden','mix-blend-mode:multiply']){await page.locator('path').evaluate((n,s)=>n.setAttribute('style',s),css);await assert.rejects(observe);await page.locator('path').evaluate(n=>n.removeAttribute('style'));}
  await page.locator('svg').evaluate(n=>n.innerHTML='<use href="#elsewhere"/>');await assert.rejects(observe,/unsupported painted SVG structure/);
});

test('native fields observe actual UA placeholder geometry and refuse ambiguous, clipped or typed content',async t=>{
 const {readFieldPlaceholders}=await import('../src/roundtrip/capture-fields.mjs'),{chromium}=await import('playwright-core'),browser=await chromium.launch();t.after(()=>browser.close());const page=await browser.newPage();
 const html='<style>input{appearance:none;display:block;margin:0;width:200px;padding:8px 12px;border:1px solid #ddd;font:16px Arial;color:#111827}input::placeholder{color:#6b7280;opacity:1}</style><input type="text" placeholder="Your name" required>';
 const P={capture:{font:{family:'Arial',styles:{400:'Regular'}}},appearance:{parts:{input:{kind:'frame',element:'input',selector:'input',sizing:['fixed','hug'],fieldBox:true},placeholder:{kind:'text',element:'input::placeholder',parent:'input',selector:'input',sizing:['hug','hug'],fieldPlaceholder:true}}},dependencies:{},instances:{}},read=()=>readFieldPlaceholders(page,P),capture=async()=>page.evaluate(observe,{P,variant:{key:'default',axes:{}},fields:await read()});
 await page.setContent(html);const before=await page.content(),first=await read();assert.equal(await page.content(),before);assert.deepEqual(await read(),first);assert.equal(first.placeholder.required,true);assert.equal(first.placeholder.valueColor,'rgb(17, 24, 39)');assert.equal(first.placeholder.styles.color,await page.locator('input').evaluate(n=>getComputedStyle(n,'::placeholder').color));const result=await capture();assert.equal(result.parts.placeholder.styles.width,first.placeholder.range.width);assert.equal(result.parts.placeholder.styles['font-weight'],400);assert.equal(result.parts.input.styles.width,await page.locator('input').evaluate(n=>n.getBoundingClientRect().width));
 for(const code of ['document.querySelector("input").value="Typed"','document.querySelector("input").type="password"','document.querySelector("input").placeholder=""','document.querySelector("input").style.width="5px"','document.querySelector("input").style.display="none"','document.body.append(document.querySelector("input").cloneNode())']){await page.setContent(html);await page.evaluate(code);const state=await page.content();await assert.rejects(read);assert.equal(await page.content(),state);}
 for(const css of ['font-weight:700','font-size:20px','font-family:serif','font-style:italic','letter-spacing:1px','text-transform:uppercase','text-decoration:underline']){await page.setContent(html+'<style>input::placeholder{'+css+'}</style>');await assert.rejects(read,/typography-differs/,css);}
 for(const css of ['text-align:center','text-align:right','direction:rtl','writing-mode:vertical-rl','text-indent:3px']){await page.setContent(html+'<style>input{'+css+'}</style>');await assert.rejects(read,/alignment-unsupported/,css);}
 for(const attribute of ['readonly','pattern','minlength','maxlength','list','multiple','autofocus','name','form','value','aria-label']){await page.setContent(html);await page.locator('input').evaluate((n,key)=>n.setAttribute(key,''),attribute);await assert.rejects(read,/undeclared-input-attributes/,attribute);}
 await page.setContent(html+'<style>input{line-height:24px}</style>');await assert.rejects(read,/typography-differs/);
 for(const css of ['top:4px','right:2px','bottom:3px','left:5px']){await page.setContent(html+'<style>input{position:relative;'+css+'}</style>');await assert.rejects(capture,/unsupported native field box/);}
 await page.setContent(html);const fields=await read();await page.locator('input').evaluate(n=>n.required=false);await assert.rejects(page.evaluate(observe,{P,variant:{key:'default',axes:{}},fields}),/field changed/);await page.setContent(html);assert.deepEqual(await read(),first);
});

test('disclosure source capture observes native hosts, open state and source-owned text context',async t=>{
 const {observeDisclosure}=await import('../src/roundtrip/authored-disclosure.mjs'),{nativeDisclosureStamp}=await import('../../../core/figma-native-disclosure.ts'),{ContractSchema}=await import('../../../scripts/contract-schema.ts'),{readFileSync}=await import('node:fs'),{chromium}=await import('playwright-core');
 const stamp=nativeDisclosureStamp(ContractSchema.parse(JSON.parse(readFileSync(new URL('../../../contracts/accordion-item.contract.json',import.meta.url),'utf8')))),browser=await chromium.launch();t.after(()=>browser.close());const page=await browser.newPage(),P={appearance:{parts:{root:{selector:'#root'},trigger:{selector:'#trigger'},contentArea:{selector:'#content'},titleText:{selector:'#trigger'}}}},open={axes:{State:'Open'}},closed={axes:{State:'Closed'}},resolve=id=>id==='color.text.secondary'?'#4b5563':14;
 const reset=()=>page.setContent('<div id="root"><button id="trigger" type="button" aria-expanded="true" style="font-family:inherit">Details</button><div id="content" style="color:#4b5563;font-size:14px"></div></div>'),observe=()=>observeDisclosure(page,P,open,stamp,resolve);await reset();assert.equal((await observe()).size,'14px');
 for(const mutation of [()=>document.querySelector('#trigger').disabled=true,()=>document.querySelector('#trigger').type='submit',()=>document.querySelector('#trigger').setAttribute('aria-expanded','false'),()=>document.querySelector('#content').textContent='Occupied',()=>document.querySelector('#content').style.fontWeight='500',()=>document.querySelector('#content').style.color='black',()=>document.querySelector('#content').style.fontSize='16px',()=>document.querySelector('#content').style.lineHeight='20px',()=>document.querySelector('#content').style.fontFamily='monospace',()=>document.querySelector('#content').style.fontVariant='small-caps',()=>document.querySelector('#content').style.fontFeatureSettings='"kern" 0',()=>document.querySelector('#content').style.fontVariationSettings='"wght" 500',()=>document.querySelector('#content').style.textAlign='center',()=>document.querySelector('#content').style.textTransform='uppercase',()=>document.querySelector('#content').style.whiteSpace='pre',()=>document.querySelector('#content').style.direction='rtl',()=>document.querySelector('#content').style.textIndent='4px',()=>document.querySelector('#content').style.textDecoration='underline',()=>document.querySelector('#content').style.wordSpacing='2px',()=>document.querySelector('#content').style.writingMode='vertical-rl']){await reset();await page.evaluate(mutation);await assert.rejects(observe);}
 await page.setContent('<div id="root"><button id="trigger" type="button" aria-expanded="false">Details</button></div>');assert.equal(await observeDisclosure(page,P,closed,stamp,resolve),null);await assert.rejects(observe);
});
