import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

test('authored execution requires current review consent, preserves props and blocks tested frame requests', async () => {
  const requests: string[] = [];
  const server = createServer((req, res) => { requests.push(req.url!); res.setHeader('Access-Control-Allow-Origin', '*'); res.end('ok'); });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${(server.address() as {port: number}).port}`;
  const browser = await chromium.launch({ headless: true });
  try {
    const output = await build({ stdin: { contents: `import React from 'react';import{createRoot}from'react-dom/client';import{AuthoredReact}from'./AuthoredReact';const root=createRoot(document.querySelector('#app'));window.show=props=>root.render(React.createElement(AuthoredReact,props));`,
      resolveDir: fileURLToPath(new URL('.', import.meta.url)), loader: 'tsx' }, bundle: true, write: false, format: 'iife', jsx: 'automatic' });
    const page = await browser.newPage();
    await page.setContent('<style>iframe{width:100%;height:268px;border:0}body{max-width:450px}pre{max-width:100%;overflow:auto}</style><div id="app"></div>');
    await page.evaluate(url => fetch(url + '/control'), url); assert.deepEqual(requests, ['/control']); requests.length = 0;
    await page.addScriptTag({ content: output.outputFiles[0].text });
    const props = { label: 'First', disabled: false, count: 23, value: null, text: '</script><script>window.injected=true</script>' };
    const source = { bindingSha256: 'a'.repeat(64), variants: [{nodeId: 'a', props}, {nodeId: 'b', props: {label: 'Second'}}],
      html: `<button></button><script>window.render=p=>{window.received=p;let n=0;const b=document.querySelector('button');b.textContent=p.label;b.onclick=()=>b.textContent=p.label+':'+(++n);fetch('${url}/fetch').catch(()=>{});new Image().src='${url}/image';};window.navigate=()=>location.href='${url}/self';</script>` };
    const show = (variant: string, reviewEpoch = 1, attachment = source) => page.evaluate(({source, variant, reviewEpoch}) => {
      (window as any).show({source, variant, reviewEpoch});
    }, {source: attachment, variant, reviewEpoch});
    const run = () => page.getByRole('button', {name: 'Run authored component', exact: true});
    const inner = page.frameLocator('iframe').frameLocator('iframe');
    await show('a'); await run().waitFor(); assert.equal(page.frames().length, 1); assert.deepEqual(requests, []);
    await run().focus(); await page.keyboard.press('Enter'); await inner.getByRole('button', {name: 'First', exact: true}).waitFor();
    assert.deepEqual(await inner.locator('body').evaluate(() => (window as any).received), props);
    assert.equal(await inner.locator('body').evaluate(() => (window as any).injected), undefined);
    assert.equal(await inner.locator('body').evaluate(() => { try { return parent.document.body.textContent; } catch (error) { return (error as Error).name; } }), 'SecurityError');
    await inner.getByRole('button').focus(); await page.keyboard.press('Enter'); await inner.getByRole('button', {name: 'First:1', exact: true}).waitFor();
    await show('a'); await inner.getByRole('button', {name: 'First:1', exact: true}).waitFor();
    await page.getByRole('button', {name: 'Restart authored component', exact: true}).click();
    await inner.getByRole('button', {name: 'First', exact: true}).waitFor();
    await show('b'); await inner.getByRole('button', {name: 'Second', exact: true}).waitFor();
    await page.getByRole('button', {name: 'Stop authored component', exact: true}).click(); assert.equal(page.frames().length, 1);
    await run().click(); await inner.getByRole('button', {name: 'Second', exact: true}).waitFor();
    const replacement = {...source, bindingSha256: 'b'.repeat(64)};
    await show('a', 1, replacement); await run().waitFor(); assert.equal(page.frames().length, 1);
    await run().click(); await inner.getByRole('button', {name: 'First', exact: true}).waitFor();
    await show('a', 2, replacement); await run().waitFor(); assert.equal(page.frames().length, 1);
    await page.setViewportSize({width: 320, height: 700}); await run().focus(); await page.keyboard.press('Enter');
    await inner.getByRole('button', {name: 'First', exact: true}).waitFor();
    await inner.getByRole('button').focus(); await page.keyboard.press('Enter'); await inner.getByRole('button', {name: 'First:1', exact: true}).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
    await show('missing', 2); await page.getByRole('alert').waitFor(); assert.equal(page.frames().length, 1);
    await show('a', 2); await run().waitFor(); assert.equal(page.frames().length, 1);
    await run().click(); await inner.getByRole('button', {name: 'First', exact: true}).waitFor();
    await inner.locator('body').evaluate(() => (window as any).navigate());
    await page.waitForTimeout(100); // A blocked self-navigation may replace the source with a browser error document.
    assert.deepEqual(requests, []); // This proves the tested channels, not total network isolation (WebRTC remains possible).
  } finally { await browser.close(); await new Promise<void>(resolve => server.close(() => resolve())); }
});
