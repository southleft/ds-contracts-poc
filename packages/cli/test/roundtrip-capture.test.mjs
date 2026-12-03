import test from "node:test";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { observe, randomScript } from "../src/roundtrip/capture.mjs";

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
