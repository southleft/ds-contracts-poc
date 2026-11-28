import assert from 'node:assert/strict';
import test from 'node:test';
import { chromium } from 'playwright-core';
import { ContractSchema } from '../scripts/contract-schema.js';
import { emitReact } from './emit-react.js';
import { emitReactInline } from './emit-react-inline.js';
import { generatedTypeErrors, mountGenerated } from './react-test-runtime.js';

function fixture(mapped: boolean | 'null', initial: boolean) {
  return ContractSchema.parse({
    id: 'probe.checkable', name: 'Selection', version: '1.0.0', status: 'draft',
    description: 'Native checkable controlled state regression.', semantics: { element: 'label' },
    props: [{ name: 'state', type: { enum: ['off', 'on', 'mixed'] }, default: 'mixed',
      bindings: { code: { prop: 'value',
        ...(mapped ? { values: { off: false, on: true, mixed: mapped === 'null' ? null : 'indeterminate' } } : {}),
        ...(initial ? { initial: { prop: 'defaultValue', default: 'mixed' } } : {}) },
      figma: { kind: 'VARIANT', property: 'State' } } }],
    states: [], anatomy: { root: { parts: {
      control: { element: 'input', attrs: { type: 'checkbox' } },
      caption: { element: 'span', text: 'Choose' },
    } } },
    events: [{ name: 'change', trigger: 'control', toggles: { prop: 'state', between: ['off', 'on'], aria: 'checked' },
      bindings: { code: { prop: 'onValueChange', ...(mapped ? { argument: 'next-value' } : {}) } } }],
    bindings: { code: { anchors: { importPath: './Selection', export: 'Selection' } },
      figma: { anchors: { fileKey: null, componentSetKey: null } } },
  });
}
function emit(c: ReturnType<typeof fixture>, inline: boolean) {
  const ctx = { contracts: new Map([[c.id, c]]), icons: new Map<string, string>() };
  return inline ? { ...emitReactInline(c, { ...ctx, tokens: { primitives: {}, semantic: {}, light: {}, dark: {}, brands: { default: {} } } }), css: '' }
    : emitReact(c, { ...ctx, tokens: new Set<string>() });
}
for (const inline of [false, true]) for (const mapped of [false, true, 'null'] as const) for (const initial of [false, true])
  test(`native mixed control preserves rejected updates and accepts synchronous parent updates (${inline ? 'inline' : 'module'}, mapped=${mapped}, initial=${initial})`, async t => {
    const browser = await chromium.launch(); t.after(() => browser.close());
    const c = fixture(mapped, initial), out = emit(c, inline);
    assert.deepEqual(generatedTypeErrors(c.name, out.tsx), []);
    assert.deepEqual(emit(c, inline), out);
    const page = await browser.newPage(); page.setDefaultTimeout(3000);
    await mountGenerated(page, c.name, out.tsx, out.css);
    const input = page.locator('input'), label = page.locator('label');
    const state = () => input.evaluate((n: HTMLInputElement) => ({ checked: n.checked, mixed: n.indeterminate }));
    const mixed = mapped === 'null' ? null : mapped ? 'indeterminate' : 'mixed', on = mapped ? true : 'on', off = mapped ? false : 'off';
    await page.evaluate(`window.calls=[];window.renderSubject({value:${JSON.stringify(mixed)},onValueChange:(...args)=>window.calls.push(args)});`);
    assert.deepEqual(await state(), { checked: false, mixed: true });
    for (const action of ['click', 'Space', 'click']) {
      if (action === 'click') await label.click(); else await input.press(action);
      assert.deepEqual(await state(), { checked: false, mixed: true });
    }
    assert.deepEqual(await page.evaluate('window.calls'), mapped ? [[on], [on], [on]] : [[], [], []]);
    // renderSubject uses flushSync: a parent changing value inside the callback wins.
    await page.evaluate(`window.calls=[];const update=(value)=>window.renderSubject({value,onValueChange:(...args)=>{
      window.calls.push(args);update(${mapped ? 'args[0]' : `value === ${JSON.stringify(on)} ? ${JSON.stringify(off)} : ${JSON.stringify(on)}`});
    }});update(${JSON.stringify(mixed)});`);
    await label.click(); assert.deepEqual(await state(), { checked: true, mixed: false });
    await input.press('Space'); assert.deepEqual(await state(), { checked: false, mixed: false });
    assert.deepEqual(await page.evaluate('window.calls'), mapped ? [[on], [off]] : [[], []]);
    await page.evaluate(`window.calls=[];window.renderSubject({key:'uncontrolled',${initial ? `defaultValue:${JSON.stringify(mixed)},` : ''}onValueChange:(...args)=>window.calls.push(args)});`);
    assert.deepEqual(await state(), { checked: false, mixed: true });
    await label.click(); assert.deepEqual(await state(), { checked: true, mixed: false });
    await input.press('Space'); assert.deepEqual(await state(), { checked: false, mixed: false });
    assert.deepEqual(await page.evaluate('window.calls'), mapped ? [[on], [off]] : [[], []]);
  });

test('native event parameter cannot shadow the declared value or callback', async t => {
  const browser = await chromium.launch(); t.after(() => browser.close());
  for (const inline of [false, true]) {
    const c = fixture(true, false); c.props[0].bindings.code.prop = 'nativeEvent';
    c.events![0].bindings.code.prop = 'nativeEventEvent';
    const out = emit(c, inline); assert.deepEqual(generatedTypeErrors(c.name, out.tsx), []);
    const page = await browser.newPage(); await mountGenerated(page, c.name, out.tsx, out.css);
    await page.evaluate("window.calls=[];window.renderSubject({nativeEvent:'indeterminate',nativeEventEvent:(v)=>window.calls.push(v)});");
    for (let i = 0; i < 3; i++) await page.locator('input').press('Space');
    assert.equal(await page.locator('input').evaluate((n: HTMLInputElement) => n.indeterminate), true);
    assert.deepEqual(await page.evaluate('window.calls'), [true, true, true]); await page.close();
  }
});
