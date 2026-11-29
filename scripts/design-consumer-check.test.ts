/** The clean-consumer check is an instrument: a case it mounts wrongly is a
 *  false fidelity failure. These cover case derivation only (no browser). */
import assert from 'node:assert/strict';
import test from 'node:test';
import { chromium } from 'playwright-core';
import { PNG } from 'pngjs';
import { sourceEquivalentTransitions, sourceEquivalentStateTransitions } from './design-consumer-variants.js';
import { contentBox, alignPair, diffPair } from '../extract/figma/visual-parity/img.js';
import { pinnedFigmaUrl, pinnedVersionHeld, readPackagedConsumerFonts, consumerSizeCheck, mapExportDownloads, NODE_SCREENSHOT_OPTIONS, contractGraph, deriveCases, rewriteWorkPaths, enterState, findDumpSet, nestedInteractiveScript, leaveState, paintOf, variantPaintOf, observeVariantPaint, residualClass, stateProblems, variantPropValue, mountProps, runConsumerCheck, type Interaction } from './design-consumer-check.js';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { consumerFontManifest, readConsumerFonts, writeConsumerFonts } from './design-consumer-fonts.js';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { qualifyRenderBoundsExport } from './design-consumer-render-export.js';
import { variantVerdicts } from './design-consumer-verdict.js';
import { captureObservedSubject } from './design-consumer-observed-capture.js';

const variantProp = (name: string, type: unknown, values: string[]) =>
  ({ name, type, bindings: { figma: { kind: 'VARIANT', property: name, values: Object.fromEntries(values.map(v => [v, v])) }, code: { prop: name } } });
const contract = { props: [variantProp('size', { enum: ['large', 'small'] }, ['large', 'small']), variantProp('rounded', 'boolean', ['false', 'true'])], anatomy: {} };
const dump = { Badge: { setName: 'Badge', variants: [{ name: 'size=large, rounded=false', nodeId: '1:1' }, { name: 'size=small, rounded=true', nodeId: '1:2' }] } };

test('the consumer rejects a replaced generated archive before reading inputs or writing output', async t => {
  const root = mkdtempSync(path.join(tmpdir(), 'consumer-package-integrity-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const tarball = path.join(root, 'replaced.tgz'), out = path.join(root, 'out');
  writeFileSync(tarball, 'replaced bytes');
  await assert.rejects(runConsumerCheck({ dump: 'not-read', contract: 'not-read', generated: 'not-read', component: 'Badge', out,
    package: { name: '@acme/badge', tarball, tarballSha256: '0'.repeat(64) } }), /consumer-package-sha256-mismatch/);
  assert.equal(existsSync(out), false);
});

test('a boolean prop backed by a VARIANT axis is mounted with a boolean, never the truthy string "false"', () => {
  const cases = deriveCases(dump, contract, 'Badge');
  assert.deepEqual(cases.map(c => c.props), [{ size: 'large', rounded: false }, { size: 'small', rounded: true }]);
  assert.deepEqual(cases.map(c => c.key), ['size-large_rounded-false', 'size-small_rounded-true']);
});

test('only a boolean-typed prop is coerced; an enum value spelled "true" stays a string', () => {
  assert.equal(variantPropValue({ type: 'boolean' }, 'false'), false);
  assert.equal(variantPropValue({ type: { enum: ['true', 'false'] } }, 'true'), 'true');
  assert.equal(variantPropValue({ type: 'boolean' }, 'on'), 'on');
});

test('declared omitted planes mount absent props and retain all nine boolean combinations', () => {
  const props = ['checked', 'disabled'].map(name => ({ ...variantProp(name, 'boolean', ['false', 'true']),
    bindings: { ...variantProp(name, 'boolean', ['false', 'true']).bindings,
      figma: { kind: 'VARIANT', property: name, unsetValue: '(unset)', values: { false: 'Off', true: 'On' } } } }));
  const variants = ['(unset)', 'Off', 'On'].flatMap((checked, i) => ['(unset)', 'Off', 'On'].map((disabled, j) => ({
    name: `checked=${checked}, disabled=${disabled}`, nodeId: `${i}:${j}`,
  })));
  const cases = deriveCases({ Specimen: { setName: 'Specimen', variants } }, { props, anatomy: {} }, 'Specimen');
  assert.equal(new Set(cases.map(c => c.key)).size, 9);
  assert.deepEqual(cases.map(c => c.props), [{}, { disabled: false }, { disabled: true },
    { checked: false }, { checked: false, disabled: false }, { checked: false, disabled: true },
    { checked: true }, { checked: true, disabled: false }, { checked: true, disabled: true }]);
  const literal = variantProp('label', { enum: ['(unset)', 'Other'] }, ['(unset)', 'Other']);
  assert.deepEqual(deriveCases({ Specimen: { variants: [{ name: 'label=(unset)', nodeId: '1:1' }] } },
    { props: [literal], anatomy: {} }, 'Specimen')[0].props, { label: '(unset)' }, 'a label alone never declares omission');
});

// docs/23 §D.41 — a designer's INTERACTION-STATE axis is not a prop. The check
// reads it by the proposer's own table and mounts each state the way a user
// reaches it; it used to report every such variant as "State (no VARIANT prop)".
const stateContract = { props: [variantProp('Tone', { enum: ['a', 'b'] }, ['a', 'b']), { name: 'disabled', type: 'boolean', bindings: { figma: { kind: 'BOOLEAN', property: 'Disabled' }, code: { prop: 'disabled' } } }],
  states: ['hover', 'active', 'focus-visible', 'disabled'], anatomy: {} };
const stateDump = (states: string[], axis = 'State') => ({ Pill: { setName: 'Pill', variants: states.flatMap(s => ['a', 'b'].map((t, i) => ({ name: `${axis}=${s}, Tone=${t}`, nodeId: `2:${s}${i}` }))) } });

test('a state-axis variant is MOUNTED: hover / pressed / focus as the real interaction, disabled as the prop, the rest value as nothing', () => {
  const cases = deriveCases(stateDump(['Default', 'Hover', 'Pressed', 'Focus', 'Disabled']), stateContract, 'Pill');
  assert.equal(cases.length, 10);
  assert.deepEqual(cases.filter(c => c.props.Tone === 'a').map(c => [c.key, c.interaction, c.state ?? null, c.props]), [
    ['Tone-a', 'none', null, { Tone: 'a' }],
    ['Tone-a_state-hover', 'hover', 'hover', { Tone: 'a' }],
    ['Tone-a_state-active', 'active', 'active', { Tone: 'a' }],
    ['Tone-a_state-focus-visible', 'focus-visible', 'focus-visible', { Tone: 'a' }],
    ['disabled-true_Tone-a', 'none', 'disabled', { disabled: true, Tone: 'a' }],
  ]);
  assert.equal(new Set(cases.map(c => c.key)).size, 10, 'every Figma variant has its own cell');
});

test('a plain variant set derives exactly what it always did (no state, no interaction)', () => {
  assert.deepEqual(deriveCases(dump, contract, 'Badge').map(c => [c.interaction, c.state]), [['none', undefined], ['none', undefined]]);
});

// ---------------------------------------------------------------------------
// The three NAMED state problems, on a local page (no Figma token, no build).
// Review, PR 131 M4: hover/active used to count as reached whenever the root had
// a box; the paint string read one border and no decoration; releasing the mouse
// over the root synthesised a real click on every pressed cell.
// ---------------------------------------------------------------------------
const FIXTURE = `<!doctype html><html><head><style>
  body{margin:0} [data-cell]{display:inline-block;margin:24px;position:relative}
  button,a,div.c{display:inline-block;padding:4px 8px;background:#ddd;color:#111;border:0;text-decoration:none}
  .paints:hover{background:#900} .paints:active{background:#600} .paints:focus-visible{outline:2px solid #00f}
  .underline:hover{text-decoration:underline} .bottom:hover{border-bottom:2px solid #00f} .moves:active{transform:scale(.98)}
  .veil{position:absolute;inset:0;z-index:2} .ghost{pointer-events:none}
</style></head><body>
  <div data-cell="paints"><button class="paints">x</button></div>
  <div data-cell="covered"><button class="paints">x</button><span class="veil"></span></div>
  <div data-cell="ghost"><button class="paints ghost">x</button></div>
  <div data-cell="inert"><button>x</button></div>
  <div data-cell="underline"><a class="underline" href="#navigated-underline">x</a></div>
  <div data-cell="bottom"><button class="bottom">x</button></div>
  <div data-cell="moves"><a class="moves" href="#navigated">x</a></div>
  <div data-cell="unfocusable"><div class="c">x</div></div>
  <div data-cell="focusable"><button class="paints">x</button></div>
</body></html>`;

test('state cells on a local page: reach is the REAL pseudo-class, paint is every channel a state may carry, and no click is ever synthesised', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 400 } });
    await page.setContent(FIXTURE);
    const clicks: string[] = [];
    await page.exposeFunction('__clicked', (what: string) => { clicks.push(what); });
    await page.evaluate("document.addEventListener('click', e => window.__clicked(e.target.closest('[data-cell]')?.dataset.cell ?? e.target.tagName), true)");
    const ALL = ['hover', 'active', 'focus-visible', 'disabled'];
    const exercise = async (key: string, interaction: Interaction, declared: string[] = ALL) => {
      const cell = page.locator(`[data-cell="${key}"]`);
      const entered = await enterState(page, cell, interaction);
      const changed = (await cell.evaluate(paintOf)) !== entered.restPaint;
      await leaveState(page, interaction);
      return { reached: entered.reached, changed, problems: stateProblems({ key, interaction, state: interaction === 'none' ? undefined : interaction }, declared, entered.reached, changed) };
    };
    // Reached and painted: no problem.
    assert.deepEqual(await exercise('paints', 'hover'), { reached: true, changed: true, problems: [] });
    assert.deepEqual(await exercise('paints', 'active'), { reached: true, changed: true, problems: [] });
    assert.deepEqual(await exercise('focusable', 'focus-visible'), { reached: true, changed: true, problems: [] });
    // state-unreachable: a box is not reach — a covered root and a pointer-events:none root never match :hover / :active.
    assert.deepEqual((await exercise('covered', 'hover')).problems, ['state-unreachable:hover:covered']);
    assert.deepEqual((await exercise('ghost', 'active')).problems, ['state-unreachable:active:ghost']);
    assert.deepEqual((await exercise('unfocusable', 'focus-visible')).problems, ['state-unreachable:focus-visible:unfocusable'], 'nothing in the cell can take keyboard focus');
    // state-inert: reached, the contract declares the state, and nothing the cell paints changed.
    assert.deepEqual(await exercise('inert', 'hover'), { reached: true, changed: false, problems: ['state-inert:hover:inert'] });
    // …but a state that changes ONLY text-decoration, ONLY the bottom border, or ONLY transform is not inert.
    assert.deepEqual((await exercise('underline', 'hover')).problems, []);
    assert.deepEqual((await exercise('bottom', 'hover')).problems, []);
    assert.deepEqual((await exercise('moves', 'active')).problems, []);
    // state-not-carried: the contract declares no such state (the cell renders rest; the pixels judge) — and then inert is NOT claimed.
    assert.deepEqual((await exercise('inert', 'hover', ['focus-visible'])).problems, ['state-not-carried:hover']);
    // The pressed cells were released with the pointer parked off the component: no click on any cell, no navigation.
    assert.deepEqual(clicks.filter((c) => c !== 'HTML' && c !== 'BODY'), [], `clicks landed on: ${clicks.join(', ')}`);
    assert.equal(await page.evaluate('location.hash'), '');
    // No residue: nothing is hovered or focused after the last cell.
    assert.equal(await page.evaluate("document.querySelectorAll('[data-cell]:hover, [data-cell] :hover').length + (document.activeElement === document.body ? 0 : 1)"), 0);
  } finally { await browser.close(); }
});

test('a fixed-size control with a typography-only hover is reached and visibly changes', async () => {
  const browser = await chromium.launch();
  try {
    for (const [property, value] of [['font-size', '24px'], ['font-family', 'serif'], ['line-height', '30px']]) {
      const page = await browser.newPage({ viewport: { width: 900, height: 400 } });
      await page.setContent(`<!doctype html><style>
        body { margin: 24px } [data-cell] { display: inline-block }
        button { display: block; width: 140px; height: 80px; border: 0; font: 12px/14px monospace }
        button:hover { ${property}: ${value} }
      </style><div data-cell><button>One<br>two</button></div>`);
      const cell = page.locator('[data-cell]');
      const beforeBox = await cell.locator('button').boundingBox();
      const before = await cell.screenshot();
      const entered = await enterState(page, cell, 'hover');
      const after = await cell.screenshot();
      const changed = (await cell.evaluate(paintOf)) !== entered.restPaint;
      assert.deepEqual(await cell.locator('button').boundingBox(), beforeBox, `${property}: the control kept its bounds`);
      assert.notDeepEqual(after, before, `${property}: the browser really painted different text`);
      assert.equal(await cell.locator('button').evaluate((el, name) => getComputedStyle(el).getPropertyValue(name), property), value);
      assert.deepEqual(stateProblems({ key: property, interaction: 'hover', state: 'hover' }, ['hover'], entered.reached, changed), []);
      await leaveState(page, 'hover');
      await page.close();
    }
  } finally { await browser.close(); }
});

test('the text-masked number only NAMES an over-limit row: at the limit is text-only, a hair over is beyond-text, a full mask claims nothing', () => {
  assert.equal(residualClass(0, 40), 'text-only');
  assert.equal(residualClass(5, 40), 'text-only');
  assert.equal(residualClass(5.0001, 40), 'beyond-text');
  // The mask covered every pixel: there is no remainder to measure, so no font claim is made.
  assert.equal(residualClass(null, 100), 'text-covers-canvas');
  // No text was drawn: an over-limit row cannot be a text residual.
  assert.equal(residualClass(12, 0), 'no-text');
});

// docs/23 §D.43 — a closure dump holds several sets; the mounted one is found by
// key, set name, or the contract's own anchor node id (`Checkbox Group` generates
// `CheckboxGroup`, so the name alone never matched and needed an alias key).
test('the mounted set is resolved by the contract anchor, and a name hit that contradicts the anchor REFUSES (review M2)', () => {
  const multi = { _provenance: {}, Checkbox: { setName: 'Checkbox', nodeId: '1:1', variants: [] }, 'Checkbox Group': { setName: 'Checkbox Group', nodeId: '2:2', variants: [{ name: 'size=large, rounded=false' }] } };
  const anchored = { ...contract, bindings: { figma: { anchors: { nodeId: '2:2' } } } };
  assert.equal(findDumpSet(multi, anchored, 'CheckboxGroup')?.setName, 'Checkbox Group');
  assert.equal(findDumpSet(multi, anchored, 'Checkbox Group')?.setName, 'Checkbox Group');
  // The child's set name with the GROUP's contract: one set's variants would be
  // mounted against another's contract — refused by name, never returned.
  assert.throws(() => findDumpSet(multi, anchored, 'Checkbox'), /dump-set-anchor-mismatch:Checkbox: .*node 1:1 .*anchored to 2:2/);
  // No anchor on the contract: the name lookup stands; no anchor match → none.
  assert.equal(findDumpSet(multi, contract, 'Checkbox')?.setName, 'Checkbox');
  assert.equal(findDumpSet(multi, contract, 'CheckboxGroup'), undefined);
  assert.equal(deriveCases(multi, anchored, 'CheckboxGroup').length, 1);
});

test('source pairing refuses conflicting files, duplicate identities and an unverified named anchor', () => {
  const root = { setName: 'Control', nodeId: '1:2', variants: [{ name: 'size=small' }] };
  const anchored = { ...contract, bindings: { figma: { anchors: { fileKey: 'file-A', nodeId: '1:2' } } } };
  const source = { _provenance: { fileKey: 'file-A' }, Control: root };
  assert.equal(findDumpSet(source, anchored, 'Control'), root);
  assert.equal(findDumpSet(source, anchored, 'GeneratedControl'), root);
  assert.throws(() => deriveCases({ ...source, _provenance: { fileKey: 'file-B' } }, anchored, 'Control'), /dump-set-file-mismatch/);
  assert.throws(() => findDumpSet({ ...source, Other: { ...root, setName: 'Other' } }, anchored, 'GeneratedControl'), /dump-set-anchor-ambiguous/);
  assert.throws(() => findDumpSet({ ...source, Other: { ...root, setName: 'Other' } }, anchored, 'Control'), /dump-set-anchor-ambiguous/);
  assert.throws(() => findDumpSet({ A: { ...root, nodeId: '1:3' }, B: root }, contract, 'Control'), /dump-set-name-ambiguous/);
  assert.throws(() => findDumpSet({ Control: { ...root, nodeId: undefined } }, anchored, 'Control'), /dump-set-anchor-mismatch/);
  assert.equal(findDumpSet({ Control: root }, contract, 'Control'), root, 'unanchored legacy inputs retain their unique name lookup');
});

test('the contract graph follows the generator\'s own edges — component refs, slot accepts AND slot defaultContent (review M3) — and names an unclaimed id', () => {
  const ref = (id: string) => ({ component: { id } });
  const root = { id: 'ds.tabs', anatomy: { root: { parts: { tab: ref('ds.tab'), panel: ref('ds.tab-panel') } } } };
  const siblings = [
    { id: 'ds.tab', name: 'Tab', anatomy: {}, __stub: true },
    { id: 'ds.tab-panel', name: 'TabPanel', anatomy: { root: { parts: { b: ref('ds.button'), gone: ref('ds.missing') } } } },
    { id: 'ds.button', name: 'Button', anatomy: { root: { parts: { i: ref('ds.icon') } } } },
    // Altitude's Icon: its glyph is slot DEFAULT CONTENT, not a component ref.
    { id: 'ds.icon', name: 'Icon', anatomy: { root: { parts: { box: { slot: { name: 'icon', accepts: ['ds.star'], defaultContent: [{ id: 'ds.arrow-arc-left' }] } } } } } },
    { id: 'ds.arrow-arc-left', name: 'ArrowArcLeft', anatomy: {}, __stub: true },
  ];
  assert.deepEqual(contractGraph(root, siblings), [
    { id: 'ds.arrow-arc-left', name: 'ArrowArcLeft', stub: true },
    { id: 'ds.button', name: 'Button', stub: false },
    { id: 'ds.icon', name: 'Icon', stub: false },
    { id: 'ds.missing', name: null, stub: false },
    { id: 'ds.star', name: null, stub: false },
    { id: 'ds.tab', name: 'Tab', stub: true },
    { id: 'ds.tab-panel', name: 'TabPanel', stub: false },
  ]);
});

test('interactive content nested in interactive content is found in the page; a label around its control is not (review H1)', async (t) => {
  let browser;
  try { browser = await chromium.launch(); } catch { t.skip('chromium unavailable'); return; }
  try {
    const page = await browser.newPage();
    await page.setContent(`
            <div data-cell="link"><a href="#">x <input type="checkbox"></a></div>
      <div data-cell="focus"><div role="tab"><span tabindex="0">t</span></div></div>
      <div data-cell="ok"><fieldset><label><input type="checkbox"> a</label><button>b</button></fieldset></div>`);
    // The HTML PARSER closes an open <button> at a nested one; React builds the
    // DOM with createElement, which does not — so build the panel the same way.
    await page.evaluate(`(() => { const cell = document.createElement('div'); cell.setAttribute('data-cell', 'panel');
      const outer = document.createElement('button'); const inner = document.createElement('button'); inner.textContent = 'Button';
      outer.append(document.createElement('span'), inner); cell.append(outer); document.body.prepend(cell); })()`);
    assert.deepEqual(await page.evaluate(nestedInteractiveScript), ['panel:button>button', 'link:a>input', 'focus:div[role=tab]>span']);
  } finally { await browser.close(); }
});

test('rewriteWorkPaths: whole path occurrences only — absolute and relative spellings, list commas, never a bare substring', () => {
  const abs = '/private/tmp/work/out';
  const rel = '../../../../private/tmp/work/out';
  const text = [
    `- contract: ${rel}/a.contract.proposed.json`,
    `npx ds-contracts generate ${rel}/a.json --tokens tokens/x.json,${rel}/minted.dtcg.json --out ${abs}/generated`,
    'layout: out/ stays, "without/" stays, checkout/x stays',
    `quoted "${abs}/b.json" and (${abs}/c.json)`,
  ].join('\n');
  assert.equal(
    rewriteWorkPaths(text, abs, rel),
    [
      '- contract: ./a.contract.proposed.json',
      'npx ds-contracts generate ./a.json --tokens tokens/x.json,./minted.dtcg.json --out ./generated',
      'layout: out/ stays, "without/" stays, checkout/x stays',
      'quoted "./b.json" and (./c.json)',
    ].join('\n'),
  );
  // A relative spelling that is a bare word is only replaced at a path boundary.
  assert.equal(rewriteWorkPaths('out/x layout/y "out/z"', '/abs/out', 'out'), './x layout/y "./z"');
});


test('variant observation catches descendant paint, arrangement and text without counting a class-name-only change', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(`<!doctype html><style>
      .root { width: 120px; height: 40px; display: flex; color: black; background: white; font: 16px monospace }
      .root span { width: 30px; height: 20px }
      .tone span { color: red }
      .reorder { flex-direction: row-reverse }
    </style><div class="root"><span>AA</span><span>BB</span></div>`);
    const root = page.locator('.root');
    const baseline = await root.evaluate(variantPaintOf);
    const before = await root.screenshot();
    const box = await root.boundingBox();
    await root.evaluate(el => el.classList.add('unreferenced-class'));
    assert.equal(await root.evaluate(variantPaintOf), baseline, 'a different class is not an observed visual effect');
    for (const cls of ['tone', 'reorder']) {
      await root.evaluate((el, name) => el.classList.add(name), cls);
      assert.deepEqual(await root.boundingBox(), box, 'root bounds did not explain the change');
      assert.notEqual(await root.evaluate(variantPaintOf), baseline, cls + ' changes descendant paint or relative placement');
      assert.notDeepEqual(await root.screenshot(), before, cls + ' actually changes browser pixels');
      await root.evaluate((el, name) => el.classList.remove(name), cls);
      assert.equal(await root.evaluate(variantPaintOf), baseline, 'restoring the variant restores the observation');
    }
    await root.locator('span').first().evaluate(el => { el.textContent = 'CC'; });
    assert.deepEqual(await root.boundingBox(), box);
    assert.notEqual(await root.evaluate(variantPaintOf), baseline, 'equal-width replacement text is still a rendered difference');
    assert.notDeepEqual(await root.screenshot(), before);
  } finally { await browser.close(); }
});


test('node capture preserves transparent margins and actual geometry while restoring the review page background', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<style>body{background:#fff}#sample{padding:10px;width:40px;height:20px}#ink{width:40px;height:20px;background:#f1f0ea}</style><div id="sample"><div id="ink"></div></div>');
    const root = page.locator('#sample');
    const shot = PNG.sync.read(await root.screenshot(NODE_SCREENSHOT_OPTIONS));
    assert.equal(shot.data[3], 0, 'the opaque review page is not part of the node export');
    assert.deepEqual(contentBox(shot), { x: 10, y: 10, width: 40, height: 20 });
    assert.equal(await page.locator('body').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(255, 255, 255)', 'screenshot-only style is restored');
    await page.locator('#ink').evaluate(el => (el as HTMLElement).style.width = '44px');
    const changed = PNG.sync.read(await root.screenshot(NODE_SCREENSHOT_OPTIONS));
    assert.equal(contentBox(changed).width, 44, 'a real geometry error remains measurable; capture does not normalize it');
  } finally { await browser.close(); }
});


test('a second background exposes missing pale ink while the original white comparison stays unchanged', () => {
  const source = new PNG({ width: 20, height: 20 });
  const missing = new PNG({ width: 20, height: 20 });
  for (const png of [source, missing]) {
    for (const [x, y] of [[0, 0], [19, 19]]) { const i = (y * 20 + x) * 4; png.data[i + 3] = 255; }
  }
  for (let y = 5; y < 15; y++) for (let x = 5; x < 15; x++) {
    const i = (y * 20 + x) * 4; source.data[i] = 241; source.data[i + 1] = 240; source.data[i + 2] = 234; source.data[i + 3] = 255;
  }
  const white = alignPair(missing, source);
  const explicitWhite = alignPair(missing, source, 255);
  assert.deepEqual(white.a.data, explicitWhite.a.data, 'default consumer pixels remain the explicit white compositor');
  assert.deepEqual(white.b.data, explicitWhite.b.data, 'default source pixels remain the explicit white compositor');
  assert.ok(diffPair(white, []).unmaskedPct <= 5, 'the planted pale block is missed on white');
  assert.ok(diffPair(alignPair(missing, source, 0), []).unmaskedPct > 5, 'the same unchanged pixel metric sees the missing block on black');
  assert.equal(diffPair(alignPair(source, source, 0), []).unmaskedPct, 0);
  assert.equal(diffPair(alignPair(source, source), []).unmaskedPct, 0);
});

// Authenticated layout origins must not let an independent ink crop move geometry.
import { alignRecordedFrames, enclosingFrame, figmaBoundsInLayoutUnits, figmaFramesFromSnapshots, imageSha256, FIGMA_BOUNDS_UNIT_PX, type FrameBox, type FigmaFrame } from './design-consumer-framing-v2.js';
const frameBytes=(width:number,height:number,paint:(p:PNG)=>void)=>{const p=new PNG({width,height});paint(p);return PNG.sync.write(p);};
const rect=(p:PNG,x:number,y:number,w:number,h:number,rgba=[10,80,150,255])=>{
  for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)for(let c=0;c<4;c++)p.data[(yy*p.width+xx)*4+c]=rgba[c];
};
const framed=(a:Buffer,b:Buffer,layout:FrameBox={x:10,y:20,width:40,height:40},native:FrameBox=layout,background:0|255=0)=>alignRecordedFrames(a,b,
 {layout,capture:enclosingFrame(layout),deviceScaleFactor:1,pngSha256:imageSha256(a)},
 {layout:native,render:native,pngSha256:imageSha256(b)},background);

test('recorded-origin comparison preserves matching geometry when the first ink differs',()=>{
 const a=frameBytes(40,40,p=>{rect(p,2,12,20,20);rect(p,2,3,1,1);});
 const b=frameBytes(40,40,p=>{rect(p,2,12,20,20);rect(p,2,4,1,1);});
 const pair=framed(a,b);assert.ok('aligned' in pair);
 assert.equal(diffPair(pair.aligned,[]).diffCount,2);
 assert.deepEqual(pair.placement.commonCrop,{x:2,y:3,width:20,height:29});
 assert.ok(diffPair(alignPair(readPngForTest(a),readPngForTest(b),0),[]).diffCount>2,'historical independent crop shifts the matching large rectangle');
});
function readPngForTest(bytes:Buffer){return PNG.sync.read(bytes);}

function chipsSizeFixture() {
  const read = (name: string) => readFileSync(new URL('./fixtures/render-export-chips-unqualified/' + name, import.meta.url));
  const before = JSON.parse(read('bounds-before.json').toString()), after = JSON.parse(read('bounds-after.json').toString());
  const consumerBytes = read('consumer.png'), figmaBytes = read('layout.png');
  const consumer = JSON.parse(read('consumer-frame.json').toString());
  const recorded = figmaFramesFromSnapshots(before, after, { '53923:28144': figmaBytes });
  assert.equal(recorded.refused, undefined);
  const figma = { ...recorded.frames['53923:28144'], refused: 'render-export-overlap-mismatch' };
  return { read, before, after, consumerBytes, figmaBytes, consumer, figma };
}
function sizeVerdict(sizeProblems: string[], qualified = false, white = 0, black = 0, extra: string[] = []) {
  return variantVerdicts({ problems: [...(qualified ? [] : ['image-framing-unqualified:k:render-export-overlap-mismatch']), ...sizeProblems, ...extra],
    images: { cases: [{ key: 'k', layoutAligned: qualified ? { status: 'measured', whiteMismatchPercent: white,
      blackMismatchPercent: black, withinLimit: white <= 5 && black <= 5 } : { status: 'refused', reason: 'render-export-overlap-mismatch' } }] },
    content: { cases: [{ key: 'k', texts: { figma: 0, missing: [], styles: [] }, parts: { figma: 0, missing: [] } }] } },
    [{ key: 'k', figmaName: 'Original size control' }]);
}
const shadowHistorical = { consumer: { width: 71, height: 37 }, figma: { width: 67, height: 32 } };

test('real Chips exports retain origin refusal while matching source/DOM size stays unverified', () => {
  const source = chipsSizeFixture(), provenance = JSON.parse(source.read('provenance.json').toString());
  assert.equal(provenance.nodeId, '53923:28144');
  for (const file of provenance.files) assert.equal(imageSha256(source.read(file.name)), file.sha256);
  assert.deepEqual(qualifyRenderBoundsExport(source.before, source.after, '53923:28144', source.figmaBytes, source.read('render.png')),
    { refused: 'render-export-overlap-mismatch' });
  const result = consumerSizeCheck('k', false, shadowHistorical, source);
  assert.equal(result.measurement.status, 'measured');
  assert.equal('basis' in result.measurement && result.measurement.basis, 'recorded-layout');
  assert.deepEqual(result.problems, []);
  assert.equal(sizeVerdict(result.problems).verdict, 'unverified');
  assert.equal(sizeVerdict(result.problems).variants[0].image, null);
});

test('independent logical size retains the exact 2px boundary with a refused pixel origin', () => {
  const source = chipsSizeFixture();
  for (const axis of ['width', 'height'] as const) for (const delta of [2, 2 + 1 / 64, 3]) {
    const changed = { ...source, consumer: { ...source.consumer, layout: { ...source.consumer.layout,
      [axis]: source.consumer.layout[axis] + delta } } };
    const result = consumerSizeCheck('k', false, shadowHistorical, changed);
    assert.equal(result.measurement.status, 'measured');
    assert.equal(sizeVerdict(result.problems).verdict, delta <= 2 ? 'unverified' : 'fail');
    if (delta > 2) assert.match(result.problems[0], /^content-size-mismatch:k:/);
  }
});

test('missing, stale or invalid source/capture evidence cannot supply logical size authority', () => {
  const source = chipsSizeFixture();
  const invalidSources = [
    { ...source, consumer: undefined }, { ...source, figma: undefined },
    { ...source, consumer: { ...source.consumer, pngSha256: 'stale' } },
    { ...source, figma: { ...source.figma, pngSha256: 'stale' } },
    { ...source, consumer: { ...source.consumer, deviceScaleFactor: 2 } },
    { ...source, consumer: { ...source.consumer, layout: { ...source.consumer.layout, width: NaN } } },
    { ...source, consumer: { ...source.consumer, capture: { ...source.consumer.capture, width: 88 } } },
  ];
  const wrongNode = structuredClone(source.before); wrongNode.nodes['53923:28144'].document.id = 'wrong';
  for (const before of [{ ...source.before, version: undefined }, wrongNode]) {
    const recorded = figmaFramesFromSnapshots(before, source.after, { '53923:28144': source.figmaBytes });
    assert.ok(recorded.refused);
    invalidSources.push({ ...source, figma: recorded.frames['53923:28144'], refusal: recorded.refused } as any);
  }
  const changed = figmaFramesFromSnapshots(source.before, { ...source.after, version: 'changed' }, { '53923:28144': source.figmaBytes });
  invalidSources.push({ ...source, refusal: changed.refused } as any);
  for (const invalid of invalidSources) {
    const result = consumerSizeCheck('k', false, shadowHistorical, invalid);
    assert.equal(result.measurement.status, 'unmeasured');
    assert.match(result.problems[0], /^content-size-unmeasured:k:/);
    assert.equal(sizeVerdict(result.problems).verdict, 'unverified');
    assert.equal(sizeVerdict(result.problems, false, 0, 0, ['zero-size-render:k']).verdict, 'fail');
  }
});

test('qualified alpha-content size defects and unrelated product failures remain failures', () => {
  const source = chipsSizeFixture();
  const result = consumerSizeCheck('k', true, shadowHistorical, source);
  assert.equal('basis' in result.measurement && result.measurement.basis, 'qualified-alpha-content');
  assert.match(result.problems[0], /^content-size-mismatch:k:71x37 vs 67x32$/);
  assert.equal(sizeVerdict(result.problems, true).verdict, 'fail');
  for (const problem of ['text-missing:k:Label', 'icon-missing:k:brand', 'text-color-mismatch:k:Label',
    'text-font-mismatch:k:Label', 'state-unreachable:hover:k'])
    assert.equal(sizeVerdict([], false, 0, 0, [problem]).verdict, 'fail');
  // A face nobody supplied is font-blocked (rule 9), even beside another failure it may have caused.
  assert.equal(sizeVerdict([], false, 0, 0, ['font-unavailable-in-consumer:k:Roboto', 'text-font-mismatch:k:Label']).verdict, 'font-blocked');
});

test('unchanged pixel operators keep either-background paint losses red and a measured control green', () => {
  for (const color of [0, 255]) {
    const a = frameBytes(40, 40, p => rect(p, 2, 2, 20, 20, [color, color, color, 255]));
    const b = frameBytes(40, 40, p => { rect(p, 2, 2, 20, 20, [color, color, color, 255]); rect(p, 4, 4, 16, 16, [0, 0, 0, 0]); });
    const white = framed(a, b, undefined, undefined, 255), black = framed(a, b, undefined, undefined, 0);
    assert('aligned' in white && 'aligned' in black);
    const wp = diffPair(white.aligned, []).unmaskedPct, bp = diffPair(black.aligned, []).unmaskedPct;
    assert(color === 0 ? wp > 5 && bp === 0 : wp === 0 && bp > 5);
    const size = consumerSizeCheck('k', true, { consumer: white.aligned.aContent, figma: white.aligned.bContent }, chipsSizeFixture());
    assert.deepEqual(size.problems, []);
    assert.equal(sizeVerdict(size.problems, true, wp, bp).verdict, 'fail');
    const positive = framed(a, a); assert('aligned' in positive);
    assert.equal(sizeVerdict([], true, diffPair(positive.aligned, []).unmaskedPct, 0).verdict, 'pass');
  }
});

test('observed browser roots still fail actual width and height defects despite native origin refusal', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 240 } });
    const source = chipsSizeFixture();
    for (const [width, height, expected] of [[67, 32, 'unverified'], [70, 32, 'fail'], [67, 35, 'fail']] as const) {
      await page.setContent(`<style>body{margin:0;background:transparent}#cell{position:absolute;left:40px;top:40px}#subject{width:${width}px;height:${height}px;border-radius:8px;background:#f7f2fa;box-shadow:0 2px 6px 2px #00000026,0 1px 2px #0000004d}</style><div id="cell"><div id="subject"></div></div>`);
      const captured = await captureObservedSubject(page, '#subject', '#cell');
      assert('bytes' in captured, JSON.stringify(captured));
      assert.equal(captured.frame.layout.width, width); assert.equal(captured.frame.layout.height, height);
      const result = consumerSizeCheck('k', false, shadowHistorical,
        { ...source, consumerBytes: captured.bytes,
          consumer: { ...captured.frame, raster: { kind: 'browser-paint-extent-v1', paint: captured.paint } } });
      assert.equal(sizeVerdict(result.problems).verdict, expected);
    }
  } finally { await browser.close(); }
});

test('a real geometry shift remains a mismatch; transparent padding cannot dilute it',()=>{
 const a=frameBytes(40,40,p=>rect(p,2,3,20,20));
 const b=frameBytes(40,40,p=>rect(p,3,3,20,20));
 const pair=framed(a,b);assert.ok('aligned' in pair);const first=diffPair(pair.aligned,[]);
 assert.ok(first.unmaskedPct>5);
 const ap=frameBytes(140,140,p=>rect(p,2,3,20,20)),bp=frameBytes(140,140,p=>rect(p,3,3,20,20));
 const padded=framed(ap,bp,{x:10,y:20,width:140,height:140});assert.ok('aligned' in padded);
 assert.equal(diffPair(padded.aligned,[]).unmaskedPct,first.unmaskedPct);
 assert.deepEqual(padded.placement.commonCrop,pair.placement.commonCrop);
});

test('pale and low-alpha paint survives common cropping and contrasting backgrounds',()=>{
 const a=frameBytes(40,40,p=>rect(p,0,0,30,30,[255,255,255,255]));
 const b=frameBytes(40,40,p=>{rect(p,0,0,30,30,[255,255,255,255]);rect(p,30,0,10,40,[255,255,255,16]);});
 const pale=framed(a,b);assert.ok('aligned' in pale);
 assert.equal(pale.aligned.width,40);assert.equal(pale.aligned.height,40);
 const empty=frameBytes(40,40,()=>{}),black=framed(empty,a),white=framed(empty,a,undefined,undefined,255);
 assert.ok('aligned' in black&&'aligned' in white);
 assert.ok(diffPair(black.aligned,[]).unmaskedPct>5);
 assert.equal(diffPair(white.aligned,[]).unmaskedPct,0);
 assert.deepEqual(framed(empty,empty),{refused:'comparison-has-no-paint'});
});

test('missing, stale, fractional and impossible layout records refuse without resampling',()=>{
 const a=frameBytes(40,40,p=>rect(p,0,0,40,40));
 const layout={x:10,y:20,width:40,height:40};
 const c={layout,capture:enclosingFrame(layout),deviceScaleFactor:1,pngSha256:imageSha256(a)};
 const f={layout,render:layout,pngSha256:imageSha256(a)};
 assert.deepEqual(alignRecordedFrames(a,a,undefined,f,0),{refused:'layout-origin-not-recorded'});
 assert.deepEqual(alignRecordedFrames(a,a,{...c,pngSha256:'stale'},f,0),{refused:'image-frame-hash-mismatch'});
 assert.deepEqual(alignRecordedFrames(a,a,{...c,deviceScaleFactor:2},f,0),{refused:'consumer-scale-not-one'});
 assert.deepEqual(alignRecordedFrames(a,a,{...c,capture:{...c.capture,x:9}},f,0),{refused:'consumer-capture-span-mismatch'});
 assert.deepEqual(alignRecordedFrames(a,a,c,{...f,render:{...layout,width:39}},0),{refused:'figma-image-span-mismatch'});
 const frac={x:10.5,y:20,width:39.5,height:40};
 assert.deepEqual(framed(a,a,layout,frac),{refused:'fractional-layout-translation'});
 assert.deepEqual(alignRecordedFrames(a,a,c,{...f,render:{...layout,x:9.5,width:40.5}},0),{refused:'figma-image-span-mismatch'});
 const larger=frameBytes(41,40,p=>rect(p,0,0,41,40));
 assert.deepEqual(alignRecordedFrames(a,larger,c,{...f,render:{...layout,x:9,width:41},pngSha256:imageSha256(larger)},0),{refused:'render-outside-layout-capture-unqualified'});
});


test('export bounds require a stable file version and the same returned node around image retrieval',()=>{
 const image=frameBytes(40,40,p=>rect(p,0,0,40,40)),layout={x:10,y:20,width:40,height:40};
 const before={version:'v1',lastModified:'2026-09-19',nodes:{'1:2':{document:{id:'1:2',name:'Drawn',absoluteBoundingBox:layout,absoluteRenderBounds:layout}}}};
 const images={'1:2':image};
 const result=figmaFramesFromSnapshots(before,structuredClone(before),images);
 assert.equal(result.refused,undefined);assert.deepEqual(result.frames['1:2'],{layout,render:layout,pngSha256:imageSha256(image)});
 assert.equal(figmaFramesFromSnapshots({...before,version:undefined},before,images).refused,'figma-file-version-not-recorded');
 assert.equal(figmaFramesFromSnapshots(before,{...before,version:'v2'},images).refused,'figma-file-changed-during-export');
 const changed=structuredClone(before);changed.nodes['1:2'].document.absoluteBoundingBox={...layout,width:39};
 assert.equal(figmaFramesFromSnapshots(before,changed,images).refused,'figma-bounds-changed-during-export:1:2');
 const renamed=structuredClone(before);renamed.nodes['1:2'].document.name='Changed';
 assert.equal(figmaFramesFromSnapshots(before,renamed,images).refused,'figma-node-changed-during-export:1:2');
 assert.equal(figmaFramesFromSnapshots(before,{...before,nodes:{}},images).refused,'figma-export-bounds-not-recorded:1:2');
});

function equivalentVariantFixture() {
  const image = frameBytes(20, 20, p => rect(p, 2, 2, 16, 16));
  const cases = [
    { key: 'rest', nodeId: '1:1', interaction: 'none', props: { state: 'default', checked: false } },
    { key: 'hover', nodeId: '1:2', interaction: 'none', props: { state: 'hover', checked: false } },
  ];
  const images: Record<'1:1' | '1:2', Buffer> = { '1:1': image, '1:2': Buffer.from(image) };
  const frame = (x: number): FigmaFrame => ({ layout: { x, y: 10, width: 20, height: 20 }, render: { x, y: 10, width: 20, height: 20 }, pngSha256: imageSha256(image) });
  const frames = { '1:1': frame(100), '1:2': frame(200) };
  const inspect = () => sourceEquivalentTransitions(cases, 'state', 'default', ['hover'], images, frames);
  return { image, cases, images, frames, inspect };
}

test('an unchanged variant needs exact source paint and relative geometry, with both identities receipted', () => {
  const f = equivalentVariantFixture();
  assert.deepEqual(f.inspect(), [{ from: 'hover', to: 'rest', fromNodeId: '1:2', toNodeId: '1:1', pngSha256: imageSha256(f.image), layoutSize: { width: 20, height: 20 } }]);
  // Absolute placement on the design canvas is not the variant's own layout.
  f.frames['1:2'].layout.y += 100; f.frames['1:2'].render.y += 100;
  assert.equal(f.inspect().length, 1);
});

test('source paint differences, even a single faint pixel below the image tolerance, never excuse a discarded prop', () => {
  const f = equivalentVariantFixture();
  const changed = PNG.sync.read(f.image); changed.data[3] = 1;
  f.images['1:2'] = PNG.sync.write(changed); f.frames['1:2'].pngSha256 = imageSha256(f.images['1:2']);
  assert.deepEqual(f.inspect(), []);
});

test('identical raster bytes cannot excuse a different fractional layout size or render offset', () => {
  for (const mutate of [
    (f: ReturnType<typeof equivalentVariantFixture>) => { f.frames['1:2'].layout.width += 0.125; },
    (f: ReturnType<typeof equivalentVariantFixture>) => { f.frames['1:2'].render.x += 0.25; },
    (f: ReturnType<typeof equivalentVariantFixture>) => { f.frames['1:2'].render.height += 0.125; },
    (f: ReturnType<typeof equivalentVariantFixture>) => { f.frames['1:2'].layout.height = NaN; },
  ]) { const f = equivalentVariantFixture(); mutate(f); assert.deepEqual(f.inspect(), []); }
});

test('missing, stale, invalid and reused source evidence cannot establish variant equivalence', () => {
  for (const mutate of [
    (f: ReturnType<typeof equivalentVariantFixture>) => { delete (f.frames as Partial<typeof f.frames>)['1:1']; },
    (f: ReturnType<typeof equivalentVariantFixture>) => { delete (f.images as Partial<typeof f.images>)['1:2']; },
    (f: ReturnType<typeof equivalentVariantFixture>) => { f.frames['1:2'].pngSha256 = '0'.repeat(64); },
    (f: ReturnType<typeof equivalentVariantFixture>) => { f.cases[1].nodeId = f.cases[0].nodeId; },
    (f: ReturnType<typeof equivalentVariantFixture>) => { const bytes = Buffer.from('not a PNG'); f.images['1:1'] = bytes; f.images['1:2'] = bytes; f.frames['1:1'].pngSha256 = f.frames['1:2'].pngSha256 = imageSha256(bytes); },
  ]) { const f = equivalentVariantFixture(); mutate(f); assert.deepEqual(f.inspect(), []); }
});

test('the counterpart is unique, type-exact, and holds every other axis and interaction fixed', () => {
  for (const mutate of [
    (f: ReturnType<typeof equivalentVariantFixture>) => { f.cases[0].props.checked = true; },
    (f: ReturnType<typeof equivalentVariantFixture>) => { f.cases[0].interaction = 'hover'; },
    (f: ReturnType<typeof equivalentVariantFixture>) => { f.cases.push({ ...f.cases[0], key: 'duplicate' }); },
    (f: ReturnType<typeof equivalentVariantFixture>) => { f.cases.push({ ...f.cases[1] }); },
    (f: ReturnType<typeof equivalentVariantFixture>) => { f.cases.splice(0, 1); },
  ]) { const f = equivalentVariantFixture(); mutate(f); assert.deepEqual(f.inspect(), []); }
  const f = equivalentVariantFixture();
  assert.deepEqual(sourceEquivalentTransitions(f.cases, 'checked', 'false', ['hover'], f.images, f.frames), []);
});

test('explicit full-bounds Figma exports use their local origin at every canvas phase; legacy receipts keep their refusal', () => {
  const bytes = frameBytes(32, 19, p => rect(p, 0, 0, 32, 18));
  const layout = { x: 10, y: 20, width: 32, height: 18.390625 };
  const consumer = { layout, capture: enclosingFrame(layout), deviceScaleFactor: 1, pngSha256: imageSha256(bytes) };
  for (const phase of [0, .25, .5, .75]) {
    const native = { x: 132 + phase, y: 140 + phase, width: 32, height: 18.390625 };
    const frame: FigmaFrame = { layout: native, render: native, pngSha256: imageSha256(bytes), raster: { kind: 'figma-rest-full-bounds-v1', scale: 1 } };
    const compared = alignRecordedFrames(bytes, bytes, consumer, frame, 0);
    assert.ok('aligned' in compared); assert.equal(diffPair(compared.aligned, []).unmaskedPct, 0);
    if (phase) { const legacy = { ...frame }; delete legacy.raster; assert.ok('refused' in alignRecordedFrames(bytes, bytes, consumer, legacy, 0)); }
  }
});

test('full bounds keep empty layout space as the origin instead of independently aligning visible paint', () => {
  const a = frameBytes(40, 40, p => rect(p, 10, 4, 20, 20));
  const b = frameBytes(40, 40, p => rect(p, 11, 4, 20, 20));
  const layout = { x: 10, y: 20, width: 40, height: 40 };
  const consumer = { layout, capture: enclosingFrame(layout), deviceScaleFactor: 1, pngSha256: imageSha256(a) };
  const native = { x: 100.5, y: 200.25, width: 40, height: 40 };
  const frame: FigmaFrame = { layout: native, render: { x:111.5,y:204.25,width:20,height:20 }, pngSha256: imageSha256(b), raster: { kind:'figma-rest-full-bounds-v1',scale:1 } };
  const compared = alignRecordedFrames(a, b, consumer, frame, 0);
  assert.ok('aligned' in compared); assert.ok(diffPair(compared.aligned, []).unmaskedPct > 5);
  assert.deepEqual(compared.placement.commonCrop, {x:10,y:4,width:21,height:20});
});

test('Figma REST bounds are compared in 1/64 px units: float32 noise no longer leaves a frame unqualified (HeroUI scoreboard)', () => {
  // The REST numbers of the four HeroUI icons the first real-kit scoreboard left
  // `image-framing-unqualified` (2026-09-28): a 16 px icon, a 16 px PNG from
  // Figma and a 16 px consumer box, with float32 noise on Figma's side only.
  const png = frameBytes(16, 16, p => rect(p, 2, 2, 12, 12));
  const layout = { x: 12, y: 17, width: 16, height: 16 };
  const consumer = { layout, capture: enclosingFrame(layout), deviceScaleFactor: 1, pngSha256: imageSha256(png) };
  const raster = { kind: 'figma-rest-full-bounds-v1', scale: 1 } as const;
  const figma = (layoutBox: FrameBox, render: FrameBox = layoutBox): FigmaFrame => ({ layout: layoutBox, render, pngSha256: imageSha256(png), raster });
  // lock 2217:920: 16 + 2^-18 wide asked for a 17 px export (figma-image-span-mismatch).
  const lock = { x: 1959, y: 1522, width: 16.000003814697266, height: 16.000003814697266 };
  // paper-plane 2217:5233: a 16 - 2^-20 layout around an exact 16 px render (render-outside-layout).
  const plane = { x: 17, y: 698, width: 15.999999046325684, height: 15.999999046325684 };
  for (const frame of [figma(lock), figma(plane, { x: 17, y: 698, width: 16, height: 16 })]) {
    const compared = alignRecordedFrames(png, png, consumer, frame, 0);
    assert.ok('aligned' in compared, JSON.stringify(compared));
    assert.equal(diffPair(compared.aligned, []).unmaskedPct, 0);
  }
  // Figma's exporter counts 0.001 here (Carbon text input 15784:271032): a
  // 399.0010070800781 px layout exported in 400 px stays qualified.
  const wide = frameBytes(400, 48, p => rect(p, 0, 0, 399, 48)), wideLayout = { x: 12, y: 17, width: 400, height: 48 };
  const carbon = alignRecordedFrames(wide, wide, { layout: wideLayout, capture: enclosingFrame(wideLayout), deviceScaleFactor: 1, pngSha256: imageSha256(wide) },
    { layout: { x: 116, y: 1772, width: 399.0010070800781, height: 48 }, render: { x: 116, y: 1772, width: 399.0010070800781, height: 48 }, pngSha256: imageSha256(wide), raster }, 0);
  assert.ok('aligned' in carbon, JSON.stringify(carbon));
  assert.deepEqual(figmaBoundsInLayoutUnits(lock), { x: 1959, y: 1522, width: 16, height: 16 });
  assert.deepEqual(figmaBoundsInLayoutUnits({ x: 0.3, y: 0, width: 16, height: 18.390600204467773 }), { x: 0.296875, y: 0, width: 16, height: 18.390625 });
  assert.equal(FIGMA_BOUNDS_UNIT_PX, 1 / 64);
});

test('a frame that is genuinely wrong by one 1/64 px unit or more is still refused after rounding', () => {
  const png = frameBytes(16, 16, p => rect(p, 0, 0, 16, 16));
  const layout = { x: 12, y: 17, width: 16, height: 16 };
  const consumer = { layout, capture: enclosingFrame(layout), deviceScaleFactor: 1, pngSha256: imageSha256(png) };
  const raster = { kind: 'figma-rest-full-bounds-v1', scale: 1 } as const;
  const native = { x: 100, y: 200, width: 16, height: 16 };
  const frame = (render: FrameBox, layoutBox: FrameBox = native): FigmaFrame => ({ layout: layoutBox, render, pngSha256: imageSha256(png), raster });
  // A render (a shadow, an outside stroke) that reaches past its layout by one unit, or by a pixel.
  for (const render of [{ ...native, width: 16 + 1 / 64 }, { ...native, x: 100 - 1 / 64, width: 16 + 1 / 64 }, { ...native, height: 17 }, { ...native, y: 199, height: 17 }])
    assert.deepEqual(alignRecordedFrames(png, png, consumer, frame(render), 0), { refused: 'render-outside-layout-capture-unqualified' }, JSON.stringify(render));
  // A layout that genuinely needs another export pixel beside Figma's 16 px PNG.
  for (const wider of [{ ...native, width: 16.02 }, { ...native, width: 16 + 1 / 64 }, { ...native, height: 17 }, { ...native, width: 15 }, { ...native, width: 14.99 }])
    assert.deepEqual(alignRecordedFrames(png, png, consumer, frame(wider, wider), 0), { refused: 'figma-image-span-mismatch' }, JSON.stringify(wider));
  // Either reading fits only its own ceiling: a 399.001 px layout is 399 or 400 px, never 401 or 398.
  for (const width of [401, 398]) {
    const bytes = frameBytes(width, 48, p => rect(p, 0, 0, width, 48)), box = { x: 12, y: 17, width, height: 48 };
    const wrong = { layout: { x: 116, y: 1772, width: 399.0010070800781, height: 48 }, render: { x: 116, y: 1772, width: 399.0010070800781, height: 48 }, pngSha256: imageSha256(bytes), raster };
    assert.deepEqual(alignRecordedFrames(bytes, bytes, { layout: box, capture: enclosingFrame(box), deviceScaleFactor: 1, pngSha256: imageSha256(bytes) }, wrong, 0), { refused: 'figma-image-span-mismatch' }, String(width));
  }
  // Legacy receipts (no raster model) keep their fractional-translation refusal.
  const legacy = { layout: { ...native, x: 100.5 }, render: { ...native, x: 100.5 }, pngSha256: imageSha256(png) };
  assert.ok('refused' in alignRecordedFrames(png, png, consumer, legacy, 0));
});

test('explicit raster metadata cannot permit fractional browser shifts, clipped overflow, unknown models or unexpected pixel spans', () => {
  const bytes = frameBytes(40, 40, p => rect(p, 0, 0, 40, 40));
  const layout = {x:10,y:20,width:40,height:40};
  const consumer = {layout,capture:enclosingFrame(layout),deviceScaleFactor:1,pngSha256:imageSha256(bytes)};
  const frame: FigmaFrame = {layout:{...layout,x:100.5},render:{...layout,x:100.5},pngSha256:imageSha256(bytes),raster:{kind:'figma-rest-full-bounds-v1',scale:1}};
  const shifted = {...consumer, layout:{...layout,x:10.25}}; shifted.capture = enclosingFrame(shifted.layout);
  const wider = frameBytes(41,40,p=>rect(p,0,0,40,40)); shifted.pngSha256 = imageSha256(wider);
  assert.deepEqual(alignRecordedFrames(wider,bytes,shifted,frame,0),{refused:'fractional-layout-translation'});
  assert.deepEqual(alignRecordedFrames(bytes,bytes,consumer,{...frame,render:{...frame.render,x:99.5,width:42}},0),{refused:'render-outside-layout-capture-unqualified'});
  assert.deepEqual(alignRecordedFrames(bytes,bytes,consumer,{...frame,raster:{kind:'unknown',scale:1}} as unknown as FigmaFrame,0),{refused:'figma-raster-model-unsupported'});
  const big = frameBytes(80,80,()=>{});
  assert.deepEqual(alignRecordedFrames(bytes,big,consumer,{...frame,pngSha256:imageSha256(big)},0),{refused:'figma-image-span-mismatch'});
});


test('same-size mask-only geometry changes are visible to state and variant observers', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><style>#shape{width:20px;height:20px;background:black;mask:linear-gradient(90deg,black 50%,transparent 50%)}#shape.changed{mask:linear-gradient(0deg,black 50%,transparent 50%)}</style><div id="shape"></div>');
    const shape = page.locator('#shape');
    const before = { paint: await shape.evaluate(paintOf), variant: await shape.evaluate(variantPaintOf), bounds: await shape.boundingBox(), png: await shape.screenshot() };
    await shape.evaluate(el => el.classList.add('changed'));
    assert.deepEqual(await shape.boundingBox(), before.bounds);
    assert.notDeepEqual(await shape.screenshot(), before.png);
    assert.notEqual(await shape.evaluate(paintOf), before.paint);
    assert.notEqual(await shape.evaluate(variantPaintOf), before.variant);
  } finally { await browser.close(); }
});


function equivalentStateFixture() {
  const f = equivalentVariantFixture();
  const cases: Array<{key:string;nodeId:string;interaction:string;state?:string;props:Record<string,unknown>}> = [
    {key:'rest',nodeId:'1:1',interaction:'none',props:{selected:false}},
    {key:'pressed',nodeId:'1:2',interaction:'active',state:'active',props:{selected:false}},
  ];
  for (const frame of Object.values(f.frames)) frame.raster = {kind:'figma-rest-full-bounds-v1',scale:1};
  const inspect = () => sourceEquivalentStateTransitions(cases, ['pressed'], f.images, f.frames);
  return {...f,cases,inspect};
}

test('a drawn state identical to rest retains exact source identities, while missing-state and reachability problems remain', () => {
  const f = equivalentStateFixture();
  assert.deepEqual(f.inspect(), [{from:'pressed',to:'rest',fromNodeId:'1:2',toNodeId:'1:1',pngSha256:imageSha256(f.image),layoutSize:{width:20,height:20}}]);
  assert.deepEqual(stateProblems({key:'pressed',interaction:'active',state:'active'}, ['active'], false, false), ['state-unreachable:active:pressed']);
  assert.deepEqual(stateProblems({key:'pressed',interaction:'active',state:'active'}, [], true, false), ['state-not-carried:active']);
  assert.deepEqual(stateProblems({key:'pressed',interaction:'active',state:'active'}, ['active'], true, false), ['state-inert:active:pressed'], 'without independent source evidence the existing refusal remains');
});

test('state equivalence refuses changed paint, geometry, props, identities, ambiguous pairs and unauthenticated capture', () => {
  for (const mutate of [
    (f: ReturnType<typeof equivalentStateFixture>) => { const p=PNG.sync.read(f.image); p.data[3]=1; f.images['1:2']=PNG.sync.write(p); f.frames['1:2'].pngSha256=imageSha256(f.images['1:2']); },
    (f: ReturnType<typeof equivalentStateFixture>) => { f.frames['1:2'].layout.width += 0.125; },
    (f: ReturnType<typeof equivalentStateFixture>) => { f.frames['1:2'].render.x += 0.125; },
    (f: ReturnType<typeof equivalentStateFixture>) => { f.frames['1:2'].pngSha256='stale'; },
    (f: ReturnType<typeof equivalentStateFixture>) => { delete f.frames['1:2'].raster; },
    (f: ReturnType<typeof equivalentStateFixture>) => { f.cases[1].nodeId=f.cases[0].nodeId; },
    (f: ReturnType<typeof equivalentStateFixture>) => { f.cases[0].props.selected=true; },
    (f: ReturnType<typeof equivalentStateFixture>) => { f.cases[0].state='hover'; },
    (f: ReturnType<typeof equivalentStateFixture>) => { f.cases[1].state='hover'; },
    (f: ReturnType<typeof equivalentStateFixture>) => { f.cases[1].interaction='none'; },
    (f: ReturnType<typeof equivalentStateFixture>) => { f.cases.push({...f.cases[0],key:'duplicate-rest'}); },
    (f: ReturnType<typeof equivalentStateFixture>) => { f.cases.push({...f.cases[1]}); },
    (f: ReturnType<typeof equivalentStateFixture>) => { f.cases.splice(0,1); },
  ]) { const f=equivalentStateFixture(); mutate(f); assert.deepEqual(f.inspect(),[]); }
});

test('cases mount through the component API: code props and declared code values, canonical keys kept', () => {
  const contract = { props: [
    { name: 'variant', bindings: { code: { prop: 'variant', values: { null: null, default: 'default', destructive: 'destructive' } } } },
    { name: 'size', bindings: { code: { prop: 'scale' } } },
    { name: 'disabled', type: 'boolean', bindings: { code: { prop: 'disabled' } } },
  ] };
  assert.deepEqual(mountProps(contract, { variant: 'null', size: 'sm', disabled: true }), { variant: null, scale: 'sm', disabled: true });
  assert.deepEqual(mountProps(contract, { variant: 'destructive' }), { variant: 'destructive' });
  // A value the mapping does not declare passes through, so the component refuses it by name.
  assert.deepEqual(mountProps(contract, { variant: 'ghost' }), { variant: 'ghost' });
});


test('variant paint detects generated pseudo strokes while ignoring unpainted pseudo rules', async t => {
  const browser = await chromium.launch(); t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent(`<style>
    #subject { position:relative; width:100px; height:40px }
    #subject::after { content:''; position:absolute; inset:0; box-shadow:inset 0 1px #333; pointer-events:none }
    #subject.focus::after { box-shadow:inset 0 2px #999 }
    #subject.absent::after { content:none }
    #subject.hidden::after { display:none }
  </style><div id="subject"></div>`);
  const root = page.locator('#subject'), observe = () => root.evaluate(variantPaintOf);
  const before = await observe(), pixelsBefore = PNG.sync.read(await root.screenshot()).data;
  await root.evaluate(n => n.setAttribute('class', 'focus'));
  const after = await observe(), pixelsAfter = PNG.sync.read(await root.screenshot()).data;
  assert.notEqual(after, before); assert(!pixelsBefore.equals(pixelsAfter));
  await root.evaluate(n => (n as HTMLElement).style.setProperty('--unused', 'changed'));
  assert.equal(await observe(), after);
  for (const mode of ['absent', 'hidden']) {
    await root.evaluate((n, mode) => n.setAttribute('class', mode), mode);
    const unpainted = await observe();
    await root.evaluate((n, mode) => n.setAttribute('class', mode + ' focus'), mode);
    assert.equal(await observe(), unpainted);
  }
  await root.evaluate(n => n.setAttribute('class', '')); assert.equal(await observe(), before);
});


test('export downloads overlap at most four jobs and retain exact ordered bytes',async()=>{
 let active=0,peak=0;const finished:number[]=[];
 const ids=Array.from({length:13},(_,i)=>i);
 const result=await mapExportDownloads(ids,async id=>{
  active++;peak=Math.max(peak,active);
  await new Promise(resolve=>setTimeout(resolve,13-id));
  active--;finished.push(id);return Buffer.from([id,255-id]);
 });
 assert.equal(peak,4);assert.equal(active,0);assert.equal(finished.length,13);
 assert.deepEqual(result,ids.map(id=>Buffer.from([id,255-id])));
 assert.deepEqual(await mapExportDownloads([],async()=>{throw Error('empty queue started');}),[]);
});

test('failed export download drains active workers and starts no more downloads',async()=>{
 let started=0,active=0;const sentinel=Error('download failed');
 await assert.rejects(mapExportDownloads(Array.from({length:12},(_,i)=>i),async id=>{
  started++;active++;try{if(id===0)throw sentinel;await new Promise(resolve=>setTimeout(resolve,10));return id;}finally{active--;}
 }),error=>error===sentinel);
 assert.equal(started,4);assert.equal(active,0);
});


test('SVG variant observation sees visible path changes, never hidden or covered geometry, and restores exactly', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport:{width:100,height:100},deviceScaleFactor:1});
    const square = 'M2 2H22V22H2Z M4 4V20H20V4Z';
    const check = 'M2 2H22V22H2Z M6 12L10 16L18 7L16 5L10 12L8 10Z';
    for (const background of ['white','black']) for (const mode of ['visible','hidden','transparent','occluded']) {
      await page.setContent(`<body style="margin:0;background:${background}"><div id="cell" style="position:relative;width:24px;height:24px"><svg width="24" height="24" style="display:block;${mode==='hidden'?'visibility:hidden;':''}${mode==='transparent'?'opacity:0;':''}"><path fill="#d22" fill-rule="evenodd" d="${square}"/></svg>${mode==='occluded'?'<div style="position:absolute;inset:0;background:#666"></div>':''}</div></body>`);
      const cell = page.locator('#cell');
      const cssBefore = await cell.evaluate(variantPaintOf);
      const before = await observeVariantPaint(cell);
      await page.locator('path').evaluate((n,d)=>n.setAttribute('d',d),check);
      assert.equal(await cell.evaluate(variantPaintOf),cssBefore,'CSS and boxes alone miss this geometry change');
      const after = await observeVariantPaint(cell);
      assert.equal(before!==after,mode==='visible',`${mode} SVG on ${background}`);
      await page.locator('path').evaluate((n,d)=>n.setAttribute('d',d),square);
      assert.equal(await observeVariantPaint(cell),before,'restoring geometry restores the observation');
    }
  } finally { await browser.close(); }
});


function packagedFontFixture(t: { after(fn: () => void): void }) {
  const root = mkdtempSync(path.join(tmpdir(), 'packaged-font-reader-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const bytes = readFileSync(new URL('../extract/computed/fonts/ibm-plex-sans/IBMPlexSans-Regular.woff2', import.meta.url));
  const notice = Buffer.from('Font distribution notice retained byte for byte.\n');
  const hash = (value: Buffer) => createHash('sha256').update(value).digest('hex');
  writeFileSync(path.join(root, 'input.woff2'), bytes);
  writeFileSync(path.join(root, 'notice.txt'), notice);
  writeFileSync(path.join(root, 'input.json'), JSON.stringify({ version: 1, fonts: [{
    family: 'IBM Plex Sans', weight: '400', style: 'normal', file: 'input.woff2', sha256: hash(bytes),
    license: { file: 'notice.txt', sha256: hash(notice) },
  }] }));
  const expected = readConsumerFonts(path.join(root, 'input.json'));
  const installed = path.join(root, 'installed'), dir = path.join(installed, 'dist', 'fonts');
  writeConsumerFonts(dir, expected);
  const manifestPath = path.join(dir, 'manifest.json');
  const manifest = consumerFontManifest(expected);
  const save = () => writeFileSync(manifestPath, JSON.stringify(manifest));
  return { root, installed, dir, expected, manifest, manifestPath, save };
}

test('packaged fonts accept normalized assets and notices while an absent font directory remains optional', t => {
  const fixture = packagedFontFixture(t);
  assert.deepEqual(readPackagedConsumerFonts(fixture.installed), fixture.expected);
  rmSync(fixture.dir, { recursive: true });
  assert.deepEqual(readPackagedConsumerFonts(fixture.installed), []);
  mkdirSync(fixture.dir);
  assert.throws(() => readPackagedConsumerFonts(fixture.installed), /consumer-package-fonts:manifest-not-regular/);
});

test('packaged fonts refuse every escaping or noncanonical font and notice reference before reading assets', async t => {
  for (const field of ['font', 'license'] as const) {
    for (const [name, file] of [
      ['parent', '../missing.woff2'], ['absolute', '/missing.woff2'], ['backslash', '..\\missing.woff2'],
      ['relative prefix', './missing.woff2'], ['wrong digest', '0'.repeat(64) + (field === 'font' ? '.woff2' : '.txt')],
    ]) await t.test(`${field}: ${name}`, tt => {
      const fixture = packagedFontFixture(tt);
      const face = fixture.manifest.fonts[0]!;
      (field === 'font' ? face : face.license!).file = file!;
      fixture.save();
      assert.throws(() => readPackagedConsumerFonts(fixture.installed), new RegExp(`consumer-package-fonts:noncanonical-${field}-file`));
    });
  }
});

test('packaged fonts reject linked directories and files including CSS and dangling font directories', async t => {
  for (const name of ['installed', 'dist', 'fonts', 'manifest', 'font', 'license', 'css', 'dangling fonts']) {
    await t.test(name, tt => {
      const fixture = packagedFontFixture(tt), face = fixture.manifest.fonts[0]!;
      const source = name === 'installed' ? fixture.installed : name === 'dist' ? path.dirname(fixture.dir) :
        name === 'fonts' || name === 'dangling fonts' ? fixture.dir : name === 'manifest' ? fixture.manifestPath :
          path.join(fixture.dir, name === 'font' ? face.file : name === 'license' ? face.license!.file : 'fonts.css');
      const moved = path.join(fixture.root, 'moved');
      const directory = lstatSync(source).isDirectory();
      renameSync(source, moved);
      symlinkSync(name === 'dangling fonts' ? path.join(fixture.root, 'absent') : moved, source, directory ? 'dir' : 'file');
      assert.throws(() => readPackagedConsumerFonts(fixture.installed), /consumer-package-fonts:(directory-not-regular|file-not-regular)/);
    });
  }
});

test('packaged fonts reject a hash-correct font whose declared extension disagrees with its bytes', t => {
  const fixture = packagedFontFixture(t), face = fixture.manifest.fonts[0]!;
  const wrong = face.sha256 + '.ttf';
  renameSync(path.join(fixture.dir, face.file), path.join(fixture.dir, wrong));
  face.file = wrong; fixture.save();
  assert.throws(() => readPackagedConsumerFonts(fixture.installed), /consumer-package-fonts:font-format-mismatch/);
});

test('packaged fonts preflight all paths before delegating any font reads', t => {
  const fixture = packagedFontFixture(t), face = fixture.manifest.fonts[0]!;
  writeFileSync(path.join(fixture.dir, face.file), 'changed bytes');
  fixture.manifest.fonts.push({ ...face, file: '../outside.woff2' }); fixture.save();
  assert.throws(() => readPackagedConsumerFonts(fixture.installed), /consumer-package-fonts:noncanonical-font-file/,
    'an unsafe later reference is refused before the first corrupted font is read');
});

test('packaged fonts retain underlying byte and manifest authentication', t => {
  const fixture = packagedFontFixture(t), face = fixture.manifest.fonts[0]!;
  writeFileSync(path.join(fixture.dir, face.license!.file), 'changed notice');
  assert.throws(() => readPackagedConsumerFonts(fixture.installed), /consumer-fonts:0:license-sha256-mismatch/);
  writeFileSync(fixture.manifestPath, ' '.repeat(64 * 1024 + 1));
  assert.throws(() => readPackagedConsumerFonts(fixture.installed), /consumer-package-fonts:manifest-too-large/);
});


test('packaged fonts refuse trailing newline basenames instead of normalizing them', async t => {
  for (const field of ['font', 'license'] as const) await t.test(field, tt => {
    const fixture = packagedFontFixture(tt), face = fixture.manifest.fonts[0]!;
    const target = field === 'font' ? face : face.license!;
    const original = target.file;
    target.file += '\n';
    renameSync(path.join(fixture.dir, original), path.join(fixture.dir, target.file));
    fixture.save();
    assert.throws(() => readPackagedConsumerFonts(fixture.installed), new RegExp(`consumer-package-fonts:noncanonical-${field}-file`));
  });
});

// Expected names were recorded from postcss-modules 6.0.1's default generator
// shipped in Vite 7.3.7, including its prefix-match and CRLF line-count quirks.
test('cached consumer CSS modules preserve default names for raw identifiers and line endings', async () => {
  const { CONSUMER_VITE_CONFIG } = await import('./design-consumer-vite-config.js');
  const { default: config } = await import('data:text/javascript;base64,' + Buffer.from(CONSUMER_VITE_CONFIG).toString('base64'));
  const generate = config.css.modules.generateScopedName as (name: string, file: string, css: string) => string;
  const css = '.foobar {color:red}\r\n.foo {color:blue}\r.onlyCR{display:block}\n.icon\\:small {color:green}\n.__proto__ {}\n.constructor {}\n.α {content:"💡"}\n';
  const names = ['foo', 'foobar', 'onlyCR', 'icon\\:small', '__proto__', 'constructor', 'α', 'missing'];
  const expected = ['_foo_x9j1k_1', '_foobar_x9j1k_1', '_onlyCR_x9j1k_4', '_icon\\:small_x9j1k_5', '___proto___x9j1k_6', '_constructor_x9j1k_7', '_α_x9j1k_8', '_missing_x9j1k_1'];
  for (let repeat = 0; repeat < 3; repeat++) assert.deepEqual(names.map(name => generate(name, '/a/Button.module.css', css)), expected);
  assert.deepEqual({ base: config.base, esbuild: config.esbuild, build: config.build },
    { base: './', esbuild: { jsx: 'automatic' }, build: { minify: false } }, 'consumer options are unchanged');
});

test('cached consumer CSS modules invalidate changed content and isolate file caches', async () => {
  const { CONSUMER_VITE_CONFIG } = await import('./design-consumer-vite-config.js');
  const { default: config } = await import('data:text/javascript;base64,' + Buffer.from(CONSUMER_VITE_CONFIG).toString('base64'));
  const generate = config.css.modules.generateScopedName as (name: string, file: string, css: string) => string;
  const css = '.foobar {color:red}\r\n.foo {color:blue}\r.onlyCR{display:block}\n.icon\\:small {color:green}\n.__proto__ {}\n.constructor {}\n.α {content:"💡"}\n';
  const changed = '/* before\nline */\n' + css;
  assert.equal(generate('foo', '/a/Button.module.css', css), '_foo_x9j1k_1');
  assert.equal(generate('foo', '/a/Button.module.css', changed), '_foo_1147x_3');
  assert.equal(generate('foo', '/b/Button.module.css', css), '_foo_x9j1k_1', 'filename is a cache boundary, not new naming input');
  assert.equal(generate('missing', '/a/Button.module.css', changed), '_missing_1147x_1');
  assert.equal(generate('foo', '/a/Button.module.css', css), '_foo_x9j1k_1', 'returning to earlier bytes cannot retain a stale content name');
  assert.equal(generate('foo', '/b/Button.module.css', changed), '_foo_1147x_3');
});

test('pinned Figma reads: the dump\'s version is asked for and held; with none, a read is unchanged', () => {
  const url = 'https://api.figma.com/v1/files/K/nodes?ids=1:2';
  assert.equal(pinnedFigmaUrl(url, '240968'), `${url}&version=240968`, 'a recorded version is asked for');
  assert.doesNotThrow(() => pinnedVersionHeld('240968', '240968'), 'matching version');
  assert.throws(() => pinnedVersionHeld('999', '240968'), /figma-version-mismatch: asked 240968, Figma answered 999/, 'a mismatched version refuses the cell by name');
  assert.equal(pinnedFigmaUrl(url, undefined), url, 'no version: the read is unchanged');
  assert.doesNotThrow(() => pinnedVersionHeld('any', undefined), 'no version: nothing is held');
});

import { ambiguousOriginMeasure, consumerDrawsNothing, AMBIGUOUS_ORIGIN_LIMIT } from './design-consumer-check.js';
import { imageSha256 as sha, FIGMA_REST_FULL_BOUNDS as FULL } from './design-consumer-framing-v2.js';
test('a flat overlap is measured only when every whole origin the pixels allow gives the same verdict and reasons', () => {
  const flat = (w: number, h: number, on = (_x: number, _y: number) => true) => { const p = new PNG({ width: w, height: h });
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) p.data.set([232, 232, 232, 255], (y * w + x) * 4); return PNG.sync.write(p); };
  // Layout one pixel narrower than the render, as recorded on a skeleton: origins x 0 and 1 both match exactly.
  const run = (w: number) => { const layout = flat(w - 1, 4), render = flat(w, 4), ours = flat(w, 4);
    const consumer = { layout: { x: 0, y: 0, width: w, height: 4 }, capture: { x: 0, y: 0, width: w, height: 4 }, deviceScaleFactor: 1, pngSha256: sha(ours), raster: { kind: 'browser-paint-extent-v1', paint: { x: 0, y: 0, width: w, height: 4 } } } as any;
    const frame = { layout: { x: 10, y: 10, width: w - 1, height: 4 }, render: { x: 10, y: 10, width: w, height: 4 }, pngSha256: sha(layout), raster: FULL, refused: 'render-export-origin-unobservable' } as any;
    return ambiguousOriginMeasure('1:2', 'v1', ours, layout, render, consumer, frame); };
  const wide = run(60); assert('frame' in wide, JSON.stringify(wide));
  assert.deepEqual(wide.originsTried.map(o => [o.x, o.y, o.reasons]), [[0, 0, []], [1, 0, []]]);
  assert.equal(wide.originsTried[0].whiteMismatchPercent, 0); assert(wide.originsTried[1].blackMismatchPercent > 0 && wide.originsTried[1].blackMismatchPercent <= 5);
  assert.deepEqual([wide.frame.refused, wide.frame.render, (wide.frame.raster as any).proof.layoutInRender, (wide.frame.raster as any).proof.ambiguousOrigin.origins],
    [undefined, { x: 10, y: 10, width: 60, height: 4 }, { x: 0, y: 0 }, [{ x: 0, y: 0 }, { x: 1, y: 0 }]]);
  // Seven pixels wide, the second origin is over the limit: the verdict differs, so it stays refused, by name.
  assert.deepEqual(run(7), { refused: 'render-export-origin-ambiguous-verdict' });
  const consumer = { layout: { x: 0, y: 0, width: 20, height: 20 }, capture: { x: 0, y: 0, width: 20, height: 20 }, deviceScaleFactor: 1, pngSha256: sha(flat(20, 20)) } as any;
  const frame = { layout: { x: 9, y: 9, width: 2, height: 2 }, render: { x: 0, y: 0, width: 20, height: 20 }, pngSha256: '', raster: FULL, refused: 'render-export-origin-unobservable' } as any;
  assert(AMBIGUOUS_ORIGIN_LIMIT < 19 * 19);
  assert.deepEqual(ambiguousOriginMeasure('1:2', 'v1', flat(20, 20), flat(2, 2), flat(20, 20), consumer, frame), { refused: 'render-export-origin-ambiguous-too-many' });
  assert.deepEqual(ambiguousOriginMeasure('1:2', 'v1', flat(20, 20), flat(2, 2, () => false), flat(20, 20), consumer, frame), { refused: 'render-export-origin-unobservable' });
});
test('our side drawing nothing where Figma draws is a measured failure; both empty stays unmeasured', () => {
  const img = (n: number) => { const p = new PNG({ width: 8, height: 8 }); for (let i = 0; i < n; i++) p.data.set([1, 2, 3, 200], i * 4); return PNG.sync.write(p); };
  assert.deepEqual(consumerDrawsNothing('state-enabled', [img(50)]), { problem: 'consumer-draws-nothing:state-enabled:50', figmaPaintedPixels: 50 });
  assert.deepEqual(consumerDrawsNothing('k', [img(0), img(3)]), { problem: 'consumer-draws-nothing:k:3', figmaPaintedPixels: 3 });
  assert.equal(consumerDrawsNothing('state-invisible', [img(0)]), null);
  const verdict = (problems: string[]) => variantVerdicts({ problems, images: { cases: [] }, content: { cases: [{ key: 'state-enabled', texts: { figma: 0, missing: [] }, parts: { figma: 1, missing: [] } }] } }, [{ key: 'state-enabled', figmaName: 'State=Enabled' }]).variants[0].verdict;
  assert.equal(verdict(['consumer-draws-nothing:state-enabled:50']), 'fail');
  assert.equal(verdict(['image-framing-unqualified:state-enabled:paint-extent-no-subject-paint']), 'unverified');
});

import { partGlyph, PART_GLYPH_RULE } from './design-consumer-check.js';
test('a matched part is compared with the graphic it matched, each in its own box: a "+" where Figma draws a chevron is the wrong glyph, the right glyph drawn elsewhere is not', () => {
  const canvas = (ink: number[][], level = 22) => { const p = new PNG({ width: 60, height: 30 }); for (let i = 0; i < p.data.length; i += 4) p.data.set([244, 244, 244, 255], i);
    for (const [x, y] of ink) p.data.set([level, level, level, 255], (y * 60 + x) * 4); return p; };
  const chevron = (x: number, y: number) => [0, 1, 2, 3, 4].flatMap(i => [[x + i, y + i], [x + 8 - i, y + i]]), plus = (x: number, y: number) => [0, 1, 2, 3, 4, 5, 6, 7, 8].flatMap(i => [[x + i, y + 4], [x + 4, y + i]]);
  const figma = canvas(chevron(44, 13)), part = { x: 40, y: 8, width: 16, height: 16 }, member = { x: 44, y: 13, width: 9, height: 5 };
  const judge = (ours: PNG, graphic: { x: number; y: number; width: number; height: number }) => { const pair = { a: ours, b: figma, width: 60, height: 30 } as any;
    return partGlyph(pair, pair, { x: 0, y: 0 }, part, { box: member, graphic }); };
  const wrong = judge(canvas(plus(44, 11)), { x: 44, y: 11, width: 9, height: 9 });
  assert.equal(wrong.verdict, 'wrong-glyph');
  assert.ok('white' in wrong && wrong.white.differing >= PART_GLYPH_RULE.minPixels && wrong.white.differing >= PART_GLYPH_RULE.share * wrong.white.drawn);
  assert.equal(judge(canvas([]), member).verdict, 'wrong-glyph', 'a matched graphic that draws nothing in its box');
  assert.deepEqual(judge(canvas(chevron(4, 13)), { x: 4, y: 13, width: 9, height: 5 }), { verdict: 'same', offset: { x: -40, y: 0 }, white: { differing: 0, drawn: 9 }, black: { differing: 0, drawn: 9 } }, 'the right glyph, misplaced, is the pixel score\'s finding');
  assert.equal(judge(canvas(chevron(45, 14)), member).verdict, 'same', 'within one pixel of the pair\'s offset');
  assert.equal(judge(canvas([...chevron(44, 13), [50, 20]]), member).verdict, 'same', 'one stray pixel');
  assert.equal(judge(canvas(chevron(44, 13), 160), member).verdict, 'same', 'shape, not color: the same glyph drawn lighter');
  assert.equal(partGlyph({ a: figma, b: figma } as any, { a: figma, b: figma } as any, { x: 0, y: 0 }, { ...part, width: 0.000003 }, { box: member, graphic: member }).verdict, 'unmeasured', 'a line is not compared by its box');
  assert.equal(variantVerdicts({ problems: ['content-wrong-glyph:k:part:Chevron:24 of 28 px'], images: { cases: [] }, content: { cases: [] } }, [{ key: 'k', figmaName: 'K' }]).variants[0].verdict, 'fail');
});

import { observeVariantCells } from './design-consumer-check.js';
test('a variant cell that renders no element is observed as such at once, never waited on for a locator timeout', async () => {
  const browser = await chromium.launch(); try { const page = await browser.newPage();
    page.setDefaultTimeout(30000);
    await page.setContent('<div data-cell="drawn"><b style="color:red">x</b></div><div data-cell="empty"></div>');
    const started = Date.now(), seen = await observeVariantCells(page, ['drawn', 'empty']);
    assert.equal(seen.empty, 'no-element');
    assert.notEqual(seen.drawn, 'no-element');
    assert.ok(Date.now() - started < 10000, 'answered without waiting out a timeout');
  } finally { await browser.close(); }
});

import { withinPresenceTables } from './design-consumer-check.js';
test('the variant probe asks only for combinations every presence table has a row for, an omitted prop at its default', () => {
  const contract = { props: [{ name: 'state', default: 'enabled' }, { name: 'textFilled', default: false }, { name: 'size', default: 'md' }],
    anatomy: { root: { parts: {
      label: { presenceByCombination: { props: ['state', 'textFilled'], rows: [{ values: ['enabled', 'false'], present: true }, { values: ['enabled', 'true'], present: true }, { values: ['skeleton', 'false'], present: false }] } },
      hint: { parts: { inner: { presenceByCombination: { props: ['state'], rows: [{ values: ['enabled'], present: true }, { values: ['skeleton'], present: true }] } } } } } } } };
  assert.equal(withinPresenceTables(contract, { state: 'enabled', textFilled: true }), true);
  assert.equal(withinPresenceTables(contract, { state: 'skeleton', textFilled: true }), false, 'skeleton is drawn only unfilled');
  assert.equal(withinPresenceTables(contract, { state: 'skeleton' }), true, 'textFilled omitted: its default, false');
  assert.equal(withinPresenceTables(contract, { state: 'focus', textFilled: false }), false, 'the nested table has no focus row');
  assert.equal(withinPresenceTables({ props: [], anatomy: { root: {} } }, { anything: 1 }), true, 'no table: every combination');
});

const requiredTextFixture=()=>({
  dump:{Specimen:{variants:[{name:'Size=Small',nodeId:'1:1'},{name:'Size=Large',nodeId:'1:2'}]}},
  contract:{anatomy:{},props:[{name:'size',type:{enum:['sm','lg']},bindings:{figma:{kind:'VARIANT',property:'Size',values:{sm:'Small',lg:'Large'}},code:{prop:'size'}}}] as any[]},
});
const requiredTextProp=(name:string,value:unknown,required=true,publicName=name)=>({name,type:'text',required,default:value,bindings:{figma:{kind:'TEXT',property:name},code:{prop:publicName}}});

test('required text samples preserve authored values and public aliases',()=>{
  const f=requiredTextFixture();f.contract.props.push(requiredTextProp('label','  Authored label  ',true,'caption'),requiredTextProp('description',''));
  const before=JSON.stringify(f),rows=deriveCases(f.dump,f.contract,'Specimen');
  for(const row of rows){assert.equal(row.props.label,'  Authored label  ');assert.equal(row.props.description,'');assert.equal(mountProps(f.contract,row.props).caption,'  Authored label  ');}
  assert.equal(JSON.stringify(f),before);assert.deepEqual(deriveCases(f.dump,f.contract,'Specimen'),rows);
});

test('required samples preserve case identities, order, axes, and omission',()=>{
  const f=requiredTextFixture();f.contract.props[0].bindings.figma.unsetValue='(unset)';f.dump.Specimen.variants.unshift({name:'Size=(unset)',nodeId:'1:0'});
  f.contract.props.push(requiredTextProp('label','Authored label',false));
  const before=deriveCases(f.dump,f.contract,'Specimen');f.contract.props[1].required=true;
  const after=deriveCases(f.dump,f.contract,'Specimen').map(row=>({...row,props:Object.fromEntries(Object.entries(row.props).filter(([key])=>key!=='label'))}));
  assert.deepEqual(after,before);assert.equal(after.length,3);assert.equal(after[0].key,'default');assert.equal(Object.hasOwn(after[0].props,'size'),false);
});

test('missing, invalid, optional, and non-TEXT defaults do not fabricate samples',()=>{
  const f=requiredTextFixture();f.contract.props.push(requiredTextProp('missing',undefined),requiredTextProp('invalid',17),requiredTextProp('optional','Do not inject',false),{...requiredTextProp('unbound','Do not inject'),bindings:{figma:{kind:'BOOLEAN',property:'unbound'},code:{prop:'unbound'}}});
  assert.deepEqual(deriveCases(f.dump,f.contract,'Specimen').map(row=>row.props),[{size:'sm'},{size:'lg'}]);
});

test('required text samples preserve interaction and repeat-sample identities',()=>{
  const input={...stateContract,props:[...stateContract.props,requiredTextProp('label','Authored label',false)],anatomy:{root:{repeat:{itemsProp:'items',sample:[{text:'Authored item'}]}}}};
  const source=stateDump(['Default','Hover','Pressed','Focus','Disabled']);
  const before=deriveCases(source,input,'Pill');(input.props.at(-1) as any).required=true;
  const after=deriveCases(source,input,'Pill');
  for(const row of after){assert.equal(row.props.label,'Authored label');assert.deepEqual(row.props.items,[{text:'Authored item'}]);}
  assert.deepEqual(after.map(row=>({...row,props:Object.fromEntries(Object.entries(row.props).filter(([key])=>key!=='label'))})),before);
});
