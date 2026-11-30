import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { createReviewServer } from '../../../packages/cli/src/review-server.js';
import { createSourcePreviewService } from '../../../packages/cli/src/source-preview-service.js';
import { createPreviewSession } from '../../../packages/cli/src/source-preview-session.js';
import { canonicalJson } from '../../../core/contract-provenance.js';

const hash = (value: string) => createHash('sha256').update(value).digest('hex');
function fixture(html: string) {
  const root = { id: 'test.control', name: 'Control', version: '1.0.0', status: 'draft', description: 'Preview fixture', semantics: { element: 'span' }, props: [], states: [], anatomy: { root: { text: 'Control' } }, a11y: {}, bindings: { figma: { anchors: { fileKey: 'fixture', nodeId: '1:2', componentSetKey: null } }, code: { anchors: { importPath: './Control', export: 'Control' } } } };
  const variants = [{ nodeId: '1:3', key: 'first', axes: {}, props: { label: 'First', disabled: false, count: 0, value: null } }, { nodeId: '1:4', key: 'second', axes: {}, props: { label: 'Second', disabled: true, count: 0, value: null } }];
  const content = { kind: 'source-session-preview', html, sha256: hash(html), profileSha256: hash('profile'), contractSha256: hash('contract'), nativeSha256: hash('native'), fileKey: 'fixture', nodeId: '1:2', variants };
  return { request: { rootId: root.id, contracts: [root], tokens: { primitives: {}, semantic: {}, light: {}, dark: {}, brands: {} }, icons: [] }, fonts: [], authored: { ...content, bindingSha256: hash(canonicalJson(content)) }, capture: { kind: 'ds-contracts-plugin-capture', version: 2, fileKey: 'fixture', nodeId: '1:2', fonts: [], variants: variants.map(v => ({ nodeId: v.nodeId, name: v.key, box: { png: Buffer.from('\x89PNG\r\n\x1a\n', 'latin1').toString('base64'), bounds: { width: 1, height: 1 } } })) } };
}

test('isolated authored view requires fresh consent, forwards input and waits for cleanup', {timeout:60_000}, async () => {
  const directory = fileURLToPath(new URL('.', import.meta.url));
  const output = await build({ stdin: { contents: `import React from 'react';import{createRoot}from'react-dom/client';import{AuthoredReact}from'./AuthoredReact';document.querySelector('#root').className='component-review';const root=createRoot(document.querySelector('#root'));window.show=props=>root.render(React.createElement(AuthoredReact,props));`, resolveDir: directory, loader: 'tsx' }, outfile: 'app.js', bundle: true, write: false, format: 'iife', jsx: 'automatic' });
  const purify = await build({ stdin: { contents: "import purify from 'dompurify';globalThis.DOMPurify=purify;", resolveDir: directory }, bundle: true, write: false, format: 'iife' });
  let launches = 0, release = () => {}, held: Promise<void> | undefined;
  let launchHold: Promise<void> | undefined, launchResume = () => {}, launched = () => {};
  const commands: any[] = [];
  const service = createSourcePreviewService(() => createPreviewSession(async () => {
    launches++; launched(); if(launchHold) await launchHold; let source: any, props: any, clicks = 0;
    return { request: async (command: any) => {
      commands.push(command);
      if (command.action === 'start') source = command.source;
      if (['start', 'variant'].includes(command.action)) { props = source.variants.find((v: any) => v.nodeId === command.variant).props; clicks = 0; }
      if (['activate', 'key'].includes(command.action) && !props.disabled) clicks++;
      return { html: `<html><body><button data-remote-id="1:1" ${props.disabled ? 'disabled' : ''}>${props.label}${clicks ? ':' + clicks : ''}</button></body></html>`, focusedId: '1:1' };
    }, close: async () => { if (held) await held; } };
  }), { bridge: readFileSync(new URL('../../../packages/cli/src/source-preview-frame.js', import.meta.url), 'utf8'), purify: purify.outputFiles[0].text });
  const app = createReviewServer('.', { js: Buffer.from(output.outputFiles.find(f => f.path.endsWith('.js'))!.contents), css: Buffer.from('body{margin:0}article{max-width:450px}pre{overflow:auto}' + output.outputFiles.find(f => f.path.endsWith('.css'))!.text) }, undefined, async () => service);
  await new Promise<void>(resolve => app.server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${(app.server.address() as {port: number}).port}`, requests: string[] = [];
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage(); page.on('request', req => { if (req.url().includes('/canary')) requests.push(req.url()); });
    await page.goto(url);
    const review = fixture(`<script>fetch('${url}/canary');location.href='${url}/canary-navigation'</script>`);
    const show = (variant = '1:3', reviewEpoch = 1, value = review) => page.evaluate(({variant, reviewEpoch, review}) => (window as any).show({variant, reviewEpoch, review, source: review.authored}), {variant, reviewEpoch, review:value});
    const run = () => page.getByRole('button', {name:'Run authored component',exact:true}), inner = page.frameLocator('iframe');
    await show(); await run().waitFor(); assert.equal(await page.locator('iframe').count(),0); assert.equal(launches,0);
    await run().focus(); await page.keyboard.press('Enter'); await inner.getByRole('button',{name:'First',exact:true}).waitFor();
    assert.deepEqual(commands[0].source.variants,review.authored.variants);
    assert.deepEqual(await inner.locator('body').evaluate(()=>({width:innerWidth,height:innerHeight})),{width:400,height:160});
    await inner.getByRole('button').focus(); await page.keyboard.press('Enter'); await inner.getByRole('button',{name:'First:1',exact:true}).waitFor();
    await show(); await inner.getByRole('button',{name:'First:1',exact:true}).waitFor();
    await page.getByRole('button',{name:'Restart authored component',exact:true}).click(); await inner.getByRole('button',{name:'First',exact:true}).waitFor();
    await show('1:4'); await inner.getByRole('button',{name:'Second',exact:true}).waitFor(); assert.equal(await inner.getByRole('button').isEnabled(),false);
    await page.getByRole('button',{name:'Stop authored component',exact:true}).click(); assert.equal(await page.locator('iframe').count(),0);
    await run().click(); await inner.getByRole('button',{name:'Second',exact:true}).waitFor();
    const replacement = fixture(review.authored.html+'<!--new attachment-->');
    await show('1:3',1,replacement); await run().waitFor(); assert.equal(await page.locator('iframe').count(),0);
    await run().click(); await inner.getByRole('button',{name:'First',exact:true}).waitFor();
    await show('1:3',2,replacement); await run().waitFor(); assert.equal(await page.locator('iframe').count(),0);
    await page.setViewportSize({width:320,height:700}); await run().focus(); await page.keyboard.press('Enter');
    await inner.getByRole('button',{name:'First',exact:true}).waitFor(); await inner.getByRole('button').focus(); await page.keyboard.press('Space');
    await inner.getByRole('button',{name:'First:1',exact:true}).waitFor(); await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.textContent),'Stop authored component');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),320);
    held = new Promise<void>(resolve => { release = resolve; }); const previous = launches;
    await show('1:3',3,replacement); await run().click(); await page.waitForTimeout(50); assert.equal(launches,previous);
    release(); held=undefined; await inner.getByRole('button',{name:'First',exact:true}).waitFor();
    launchHold=new Promise<void>(resolve=>{launchResume=resolve;}); let waiting=new Promise<void>(resolve=>{launched=resolve;});
    await show('1:3',4,replacement); await run().click(); await waiting;
    await show('1:4',4,replacement); launchResume(); launchHold=undefined;
    await inner.getByRole('button',{name:'Second',exact:true}).waitFor(); assert.equal(await inner.getByRole('button').isEnabled(),false);
    launchHold=new Promise<void>(resolve=>{launchResume=resolve;}); waiting=new Promise<void>(resolve=>{launched=resolve;});
    await show('1:3',5,replacement); await run().click(); await waiting;
    await page.getByRole('button',{name:'Stop authored component',exact:true}).click(); assert.equal(await page.locator('iframe').count(),0);
    launchResume(); launchHold=undefined; await run().click(); await inner.getByRole('button',{name:'First',exact:true}).waitFor();
    await show('missing',3,replacement); await page.getByRole('alert').waitFor(); assert.equal(await page.locator('iframe').count(),0);
    assert.deepEqual(requests,[]); // Attached scripts never enter this browser. Docker network isolation is checked separately.
  } finally { release(); launchResume(); await browser.close(); app.server.closeAllConnections(); await new Promise<void>(resolve => app.server.close(() => resolve())); await app.settled(); }
});

test('passive frame sanitizes native and fallback output and rejects other channels', async () => {
  const purify = await build({ stdin: { contents: "import purify from 'dompurify';globalThis.DOMPurify=purify;", resolveDir: process.cwd() }, bundle: true, write: false, format: 'iife' });
  const service = createSourcePreviewService(undefined, { bridge: readFileSync(new URL('../../../packages/cli/src/source-preview-frame.js', import.meta.url), 'utf8'), purify: purify.outputFiles[0].text });
  const app = createReviewServer('.', { js: Buffer.from(''), css: Buffer.from('') }, undefined, async () => service);
  const requests: string[] = []; app.server.on('request', req => { if (req.url?.includes('/canary')) requests.push(req.url); });
  await new Promise<void>(resolve => app.server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${(app.server.address() as {port: number}).port}`, browser = await chromium.launch({headless:true});
  try {
    for (const fallback of [false, true]) {
      const context = await browser.newContext(); if (fallback) await context.addInitScript(() => { delete (Document as any).parseHTML; });
      const page = await context.newPage(); await page.goto(url); await page.evaluate(() => fetch('/canary-control'));
      const route = '/api/authored-preview/frame' + (fallback ? '?fallback=1' : ''), response = await fetch(url + route);
      assert.equal(response.headers.get('x-frame-options'), 'SAMEORIGIN'); assert.match(response.headers.get('content-security-policy')!, /require-trusted-types-for 'script'/);
      assert.notEqual(response.headers.get('content-security-policy'), (await fetch(url + route)).headers.get('content-security-policy'));
      await page.evaluate(route => { (window as any).messages=[]; addEventListener('message', e => (window as any).messages.push(e.data)); const f=document.createElement('iframe'); f.sandbox.add('allow-scripts'); f.src=route+'#test-channel'; document.body.append(f); }, route);
      await page.waitForFunction(() => (window as any).messages.some((m: any) => m.type==='ready'));
      const html = `<html><head><style>button{color:rgb(12,34,56);background-image:url('${url}/canary-css')}</style></head><body><button data-remote-id="1:1" onclick="fetch('${url}/canary-handler')">Safe</button><button data-remote-id="1:2">Second</button><input type="checkbox" data-remote-indeterminate="true"><script>fetch('${url}/canary-script')</script><img src="${url}/canary-image"><a href="${url}/canary-link">Link</a><iframe src="${url}/canary-frame"></iframe><x-unsafe>Custom</x-unsafe></body></html>`;
      await page.evaluate(html => document.querySelector('iframe')!.contentWindow!.postMessage({type:'snapshot',channel:'test-channel',serial:1,html},'*'), html);
      await page.waitForFunction(() => (window as any).messages.some((m: any) => m.type==='painted'));
      const inner=page.frameLocator('iframe'); assert.equal(await inner.getByRole('button',{name:'Safe',exact:true}).count(),1);
      assert.equal(await inner.locator('script').count(),fallback ? 2 : 1); // Only trusted nonce scripts remain.
      assert.equal(await inner.locator('body script,body iframe,body x-unsafe,body [onclick],body [href]').count(),0);
      assert.equal(await inner.locator('input').evaluate((e: any)=>e.indeterminate),true);
      assert.equal(await inner.getByRole('button',{name:'Safe',exact:true}).evaluate(e=>getComputedStyle(e).color),'rgb(12, 34, 56)');
      await inner.getByRole('button',{name:'Safe',exact:true}).focus();
      await page.evaluate(html => document.querySelector('iframe')!.contentWindow!.postMessage({type:'snapshot',channel:'test-channel',serial:2,html,focusedId:'1:2'},'*'),html);
      await page.frames().find(f=>f.url().includes(route))!.waitForFunction(()=>document.activeElement?.textContent==='Second');
      await page.locator('body').evaluate(e=>{e.tabIndex=0;e.focus();});
      const parked=await inner.locator('body').evaluate(()=>document.activeElement?.outerHTML);
      await page.evaluate(html => document.querySelector('iframe')!.contentWindow!.postMessage({type:'snapshot',channel:'test-channel',serial:3,html,focusedId:'1:1'},'*'),html);
      await page.waitForTimeout(50); assert.equal(await page.evaluate(()=>document.activeElement===document.body),true); assert.equal(await inner.locator('body').evaluate(()=>document.activeElement?.outerHTML),parked);
      await page.evaluate(() => document.querySelector('iframe')!.contentWindow!.postMessage({type:'snapshot',channel:'wrong',serial:4,html:'<body>Wrong</body>'},'*'));
      await inner.locator('body').evaluate((body, origin) => window.dispatchEvent(new MessageEvent('message',{origin,source:window,data:{type:'snapshot',channel:'test-channel',serial:5,html:'<body>Wrong</body>'}})),url);
      await page.waitForTimeout(50); assert.equal(await inner.getByRole('button',{name:'Safe',exact:true}).count(),1);
      assert.equal(await page.evaluate(() => (window as any).messages.find((m:any)=>m.type==='painted').sanitizer),fallback?'DOMPurify':'native');
      await context.close();
    }
    assert.deepEqual(requests,['/canary-control','/canary-control']);
  } finally { await browser.close(); app.server.closeAllConnections(); await new Promise<void>(resolve=>app.server.close(()=>resolve())); await app.settled(); }
});
