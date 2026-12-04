import test from "node:test";
import assert from "node:assert/strict";
import { tokenValue } from "../src/roundtrip/token-value.mjs";
import { runtime } from "../src/roundtrip/figma.mjs";
import { emitSystem } from "../src/roundtrip/figma.mjs";
import { seal } from "../src/roundtrip/model.mjs";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { createFigmaMock } from "../../../scripts/plugin-engine-mock-figma.mjs";
import { authoredFixture } from './roundtrip-fixture.mjs';
import { inspectProfile } from '../src/roundtrip/profile.mjs';

function fixture() {
  const metadata = { "contract-id": "root", "contract-revision": "r1" };
  const set = {
    id: "set",
    type: "COMPONENT_SET",
    children: [],
    getSharedPluginData: (_, key) => metadata[key] ?? "",
    setSharedPluginData: (_, key, value) => {
      metadata[key] = value;
    },
  };
  const board = { id: "board", name: "Projection", findAll: (predicate) => [set].filter(predicate) };
  const page = { name: "Page", children: [board], loadAsync: async () => {} };
  const collection = { id: "c", name: "Projection / primitive", variableIds: ["v1", "v2"], defaultModeId: "m" };
  const variables = ["first", "second"].map((name, i) => ({
    id: "v" + (i + 1),
    name,
    resolvedType: "COLOR",
    valuesByMode: { m: { r: 0, g: 0, b: 0 } },
    scopes: [],
    codeSyntax: {},
    setValueForMode(mode, value) {
      this.valuesByMode[mode] = value;
    },
  }));
  const figma = {
    fileKey: "f",
    root: { children: [page] },
    variables: {
      getLocalVariableCollectionsAsync: async () => [collection],
      getVariableByIdAsync: async (id) => variables.find((v) => v.id === id),
    },
  };
  const request = {
    fileKey: "f",
    page: "Page",
    prefix: "Projection",
    bundle: {
      root: "root",
      components: { root: { revision: "r2", instances: {} } },
      system: {
        tokens: { first: { type: "color", tier: "primitive", value: "#ff0000" }, second: { type: "color", tier: "primitive", value: "#00ff00" } },
      },
    },
    plan: { status: "ready", tokenOrder: ["first", "second"] },
  };
  const run = (options) => runtime({ ...request, ...options }, figma);
  return { figma, request, variables, set, page, run };
}

test('authored source behavior survives writer and capture and refuses native retirement', async t => {
  const f = authoredFixture(t);
  f.declaration.props[0].bindings.code.values = { off: 0.0000001, on: 0.0000002 };
  f.declaration.props[1].bindings.figma.property = 'Caption#note'; f.save('behavior.json', f.declaration);
  f.P.appearance.axes[0].default = 0.0000001;
  f.P.appearance.axes[0].values.forEach((v, i) => v.code = (i + 1) / 1e7);
  f.P.appearance.variants.forEach((v, i) => v.props.checkedState = (i + 1) / 1e7);
  Object.assign(f.P.appearance.props[0], { name: 'Caption#note', figma: 'Caption#note' }); f.P.appearance.parts.caption.binds.text = 'Caption#note';
  f.P.appearance.parts.caption.styles['text-align'].when = [{ axes: { State: 'Off' }, value: 'center' }];
  const B = inspectProfile(f.P, f.dir);
  B.components[B.root].appearance = f.P.appearance; seal(B);
  const { figma, root } = createFigmaMock({ fileKey: 'fixture', consumerVariableModes: true });
  figma.currentPage.loadAsync = async () => {};
  figma.listAvailableFontsAsync = async () => [{ fontName: { family: 'Inter', style: 'Regular' } }];
  const context = vm.createContext({ figma, console: { log() {} } });
  const run = code => vm.runInContext('(async()=>{' + code + '\n})()', context);
  const options = { fileKey: 'fixture', page: 'Page 1', prefix: 'Authored fixture', x: 0, y: 0 };
  const program = emitSystem(B, options), native = await run(program);
  assert.equal(program, emitSystem(B, options));
  assert.deepEqual(Array.from(native.snapshot.variants, v => v.parts.caption.styles['text-align']), ['center', 'left']);
  const set = root.findOne(n => n.id === native.snapshot.parent.id);
  const dumpCode = readFileSync(new URL('../../../extract/figma/dump.plugin.js', import.meta.url), 'utf8')
    .replace('const TARGET_SET_IDS = [];', 'const TARGET_SET_IDS = ' + JSON.stringify([set.id]) + ';');
  const dump = JSON.parse(JSON.stringify(await run(dumpCode)));
  const { readCheckableStamp } = await import('../../../core/figma-checkable-behavior.ts');
  const retained = readCheckableStamp(dump.DifferentDisplayName, true);
  const { proposeBatchFromDump } = await import('../../../core/propose-figma.ts');
  const { tokenCorpusFromJson } = await import('../../../core/token-corpus.ts');
  const proposed = proposeBatchFromDump(dump, { fileKey: 'fixture', hiddenCaptured: true, stampsObservable: true, mintUnbound: true,
    conventions: ['native-checkable-behavior'], contractIdByName: new Map(), corpus: tokenCorpusFromJson({ primitives: {}, semantic: {}, light: {}, brandDefault: {} }) });
  assert.deepEqual(proposed.skipped, []);
  assert.equal(proposed.proposals[0].contract.anatomy.root.parts.box.parts.input.attrs.type, 'checkbox');
  assert.equal(proposed.proposals[0].contract.props[0].bindings.code.prop, 'checkedState');
  assert.equal(retained.stamp.props[0].bindings.code.prop, 'checkedState');
  assert.equal(retained.stamp.events[0].bindings.code.prop, 'onFlip');
  assert.equal((await run(program)).status, 'unchanged');
  assert.equal((await run(emitSystem(B, { ...options, authored: false }))).status, 'unchanged');
  const semantics = set.getSharedPluginData('ds_contracts', 'semantics');
  const rounded = JSON.parse(semantics); rounded.checkable.props[0].bindings.code.values.off = 0.0000002;
  set.setSharedPluginData('ds_contracts', 'semantics', JSON.stringify(rounded));
  await assert.rejects(run(program), /authored behavior metadata changed/); set.setSharedPluginData('ds_contracts', 'semantics', semantics);
  const text = set.children[0].findOne(n => n.type === 'TEXT'), reference = text.componentPropertyReferences;
  text.componentPropertyReferences = {};
  await assert.rejects(run(program), /authored text binding changed/); text.componentPropertyReferences = reference;
  set.setSharedPluginData('ds_contracts', 'semantics', '{}');
  await assert.rejects(run(program), /authored behavior metadata changed/);
  set.setSharedPluginData('ds_contracts', 'semantics', semantics);
  const without = structuredClone(B); delete without.components[B.root].authoredBehavior; seal(without);
  await assert.rejects(run(emitSystem(without, options)), /authored behavior metadata changed/);
  set.setSharedPluginData('ds_contracts', 'semantics', '{"checkable":null}');
  await assert.rejects(run(emitSystem(without, options)), /authored behavior metadata changed/);
  set.setSharedPluginData('ds_contracts', 'semantics', semantics);
  const box = set.children[0].findOne(n => n.name === 'box'); box.name = 'renamed';
  await assert.rejects(run(program), /authored behavior host changed/); box.name = 'box';
  const extra = set.addComponentProperty('Extra', 'TEXT', '');
  await assert.rejects(run(program), /authored behavior properties changed/); set.deleteComponentProperty(extra);
  assert.equal((await run(program)).status, 'unchanged');
});

test("a failed native patch rolls back and the same request can resume", async () => {
  const f = fixture(),
    expected = await f.run({ action: "read" });
  const setter = f.variables[1].setValueForMode;
  let fail = true;
  f.variables[1].setValueForMode = function (...args) {
    setter.apply(this, args);
    if (fail) {
      fail = false;
      throw Error("setter failed");
    }
  };
  await assert.rejects(f.run({ action: "patch", expected }), /setter failed/);
  assert.deepEqual(await f.run({ action: "read" }), expected);
  assert.equal((await f.run({ action: "patch", expected })).status, "patched");
});
test("a completed native patch replays exactly and refuses subsequent designer drift", async () => {
  const f = fixture(),
    expected = await f.run({ action: "read" });
  const result = await f.run({ action: "patch", expected });
  assert.deepEqual((await f.run({ action: "patch", expected })).snapshot, result.after);
  f.variables[0].setValueForMode("m", { r: 1, g: 1, b: 1 });
  await assert.rejects(f.run({ action: "patch", expected }), /native revision conflict/);
});
test("failed collection initialization is cleaned up before a retry", async () => {
  const f = fixture(),
    collections = [];
  f.page.children = [];
  f.figma.variables.getLocalVariableCollectionsAsync = async () => collections;
  f.figma.variables.createVariableCollection = (name) => {
    const c = {
      name,
      id: "new",
      renameMode() {
        throw Error("rename failed");
      },
      remove() {
        collections.splice(collections.indexOf(this), 1);
      },
    };
    collections.push(c);
    return c;
  };
  f.figma.listAvailableFontsAsync = async () => [];
  f.figma.setCurrentPageAsync = async () => {};
  f.request.appearance = { variants: [] };
  for (let i = 0; i < 2; i++) {
    await assert.rejects(f.run({ action: "create" }), /rename failed/);
    assert.equal(collections.length, 0);
  }
});
test("native variant renames are refused even when shared metadata is unchanged", async () => {
  const f = fixture();
  f.set.children = [
    {
      variantProperties: { State: "Disabled" },
      getSharedPluginData: (_, key) => (key === "axes" ? '{"State":"Checked"}' : ""),
    },
  ];
  await assert.rejects(f.run({ action: "read" }), /native variant properties changed/);
});
test("every dependency vector must keep its declared binding, even with equal colors", async () => {
  const f = fixture(),
    data = (part, key) => (key === "part" ? part : key === "axes" ? '{"State":"Checked"}' : "");
  const frame = (part) => ({
    id: part,
    type: "FRAME",
    fills: [],
    strokes: [],
    effects: [],
    layoutMode: "HORIZONTAL",
    primaryAxisAlignItems: "MIN",
    counterAxisAlignItems: "MIN",
    layoutSizingHorizontal: "FIXED",
    layoutSizingVertical: "FIXED",
    width: 20,
    height: 20,
    getSharedPluginData: (_, key) => data(part, key),
  });
  const root = frame("root"),
    slot = frame("glyph");
  root.variantProperties = { State: "Checked" };
  const main = { id: "main", getSharedPluginData: (_, key) => (key === "contract-id" ? "glyph" : "r1") };
  const instance = {
    id: "instance",
    type: "INSTANCE",
    parent: slot,
    getSharedPluginData: () => "",
    getMainComponentAsync: async () => main,
  };
  const vectors = [0, 1].map((i) => ({
    id: "vector" + i,
    type: "VECTOR",
    parent: instance,
    getSharedPluginData: () => "",
    fills: [{ type: "SOLID", color: { r: 0, g: 0, b: 0 }, boundVariables: { color: { id: "v1" } } }],
  }));
  instance.findAll = (predicate) => vectors.filter(predicate);
  slot.children = [instance];
  slot.parent = root;
  root.findAll = (predicate) => [slot, instance, ...vectors].filter(predicate ?? (() => true));
  f.set.children = [root];
  f.request.bundle.components.root.instances.glyph = { component: "glyph", colorToken: "first" };
  assert.equal((await f.run({ action: "read" })).variants[0].instances.glyph.colorToken, "first");
  Object.assign(instance, { opacity: 1, visible: true, effects: [], fills: [{ type: 'SOLID', visible: false }], strokes: [] });
  for (const v of vectors) Object.assign(v, { opacity: 1, visible: true, effects: [], strokes: [] });
  f.request.bundle.components.root.instances.glyph.colorByAxis = { axis: 'State', values: { Checked: 'second' } };
  await assert.rejects(f.run({ action: 'read' }), /native dependency binding changed/);
  for (const v of vectors) v.fills[0].boundVariables.color.id = 'v2';
  assert.equal((await f.run({ action: 'read' })).variants[0].instances.glyph.colorToken, 'second');
  for (const [change, restore] of [
    [() => vectors[0].fills[0].opacity = .5, () => delete vectors[0].fills[0].opacity],
    [() => vectors[0].fills[0].visible = false, () => delete vectors[0].fills[0].visible],
    [() => vectors[0].strokes = [{ type: 'SOLID' }], () => vectors[0].strokes = []],
    [() => instance.opacity = .5, () => instance.opacity = 1],
    [() => instance.fills[0].visible = true, () => instance.fills[0].visible = false],
    [() => vectors[0].opacity = .5, () => vectors[0].opacity = 1],
    [() => vectors[0].blendMode = 'MULTIPLY', () => delete vectors[0].blendMode],
    [() => vectors[0].fills[0].blendMode = 'MULTIPLY', () => delete vectors[0].fills[0].blendMode],
    [() => vectors[0].visible = false, () => vectors[0].visible = true],
    [() => vectors[0].effects = [{ type: 'LAYER_BLUR' }], () => vectors[0].effects = []],
    [() => slot.blendMode = 'MULTIPLY', () => delete slot.blendMode],
  ]) { change(); await assert.rejects(f.run({ action: 'read' }), /unsupported conditional SVG/); restore(); }
  delete f.request.bundle.components.root.instances.glyph.colorByAxis;
  for (const v of vectors) v.fills[0].boundVariables.color.id = 'v1';
  f.request.bundle.components.root.instances.glyph.replaceable = false;
  instance.componentPropertyReferences = { mainComponent: 'Glyph#1' };
  await assert.rejects(f.run({ action: "read" }), /fixed dependency exposed as instance swap: glyph/);
  delete instance.componentPropertyReferences;
  assert.equal((await f.run({ action: "read" })).variants[0].instances.glyph.main, 'main');
  vectors[1].fills[0].boundVariables.color.id = "v2";
  await assert.rejects(f.run({ action: "read" }), /native dependency binding changed: glyph/);
  delete vectors[1].fills[0].boundVariables.color;
  await assert.rejects(f.run({ action: "read" }), /native dependency binding changed: glyph/);
});

test("fixed dependencies retain native references through canonical closure and import", async () => {
  const { proposeBatchFromDump } = await import('../../../core/propose-figma.ts');
  const { tokenCorpusFromJson } = await import('../../../core/token-corpus.ts');
  const { walkAnatomy } = await import('../../../scripts/contract-schema.ts');
  const styles = Object.fromEntries(Object.entries({ layout: 'row', gap: 0, padding: [0, 0, 0, 0],
    radius: 0, clip: false, 'stroke-in-layout': false, width: 16, height: 16, opacity: 1,
    visible: true, 'width-sizing': 'fixed', 'height-sizing': 'fixed', fill: null,
    'align-main': 'start', 'align-cross': 'start' }).map(([k, value]) => [k, { base: { value } }]));
  const B = seal({ root: 'host', system: { id: 'test', mode: 'Light', tokens: {
    ink: { type: 'color', tier: 'primitive', value: '#123456', scopes: [], css: '--ink',
      source: { file: 'tokens.json', path: ['ink'] } },
  } }, components: {
    glyph: { id: 'glyph', name: 'Glyph', kind: 'svg', requires: [],
      svg: '<svg width="16" height="16"><path d="M0 0L16 0L16 16L0 16Z"/></svg>' },
    alternate: { id: 'alternate', name: 'Alternate', kind: 'svg', requires: [], svg: '<svg width="16" height="16"><path d="M0 0L16 0L0 16Z"/></svg>' },
    host: { id: 'host', name: 'Host', kind: 'component', requires: [],
      instances: { fixed: { component: 'glyph', colorToken: 'ink', replaceable: false },
        changing: { component: 'glyph', colorToken: 'ink', replaceable: false, componentByAxis: {axis:'State',values:{hidden:'glyph',shown:'alternate'}} },
        optional: { component: 'glyph', colorToken: 'ink' } },
      appearance: { contract: '0.3', component: { name: 'Host' }, props: [], axes: [{name:'State',values:[{figma:'hidden'},{figma:'shown'}]}],
        variants: ['hidden', 'shown'].map(key => ({ key, axes: { State: key } })),
        parts: {
          root: { kind: 'frame', parent: null, order: 0, styles },
          fixed: { kind: 'frame', parent: 'root', order: 0, styles: { ...styles,
            visible: { base: { value: false }, when: [{ axes: { State: 'shown' }, value: true }] } } },
          changing: { kind: 'frame', parent: 'root', order: 2, styles },
          optional: { kind: 'frame', parent: 'root', order: 1, styles },
        } },
    },
  } });
  B.components.host.requires = ['glyph','alternate'].map(id => ({id,revision:B.components[id].revision}));
  seal(B);
  const original = JSON.stringify(B), { figma, root } = createFigmaMock({ fileKey: 'fixture', consumerVariableModes: true });
  figma.currentPage.loadAsync = async () => {};
  figma.listAvailableFontsAsync = async () => [];
  figma.createComponentFromNode = n => { n.type = 'COMPONENT'; return n; };
  const svg = figma.createNodeFromSvg;
  // The mock has no SVG parser: supply only this fixture's literal rectangle.
  figma.createNodeFromSvg = text => {
    const frame = svg(text), vector = figma.createRectangle();
    vector.type = 'VECTOR'; vector.resize(16, 16);
    vector.vectorPaths = [{ windingRule: 'NONZERO', data: text.includes('L16 16') ? 'M0 0L16 0L16 16L0 16Z' : 'M0 0L16 0L0 16Z' }];
    frame.appendChild(vector); return frame;
  };
  const context = vm.createContext({ figma, console: { log() {} } });
  const run = code => vm.runInContext('(async()=>{' + code + '\n})()', context);
  const options = { fileKey: 'fixture', page: 'Page 1', prefix: 'Fixed fixture', x: 0, y: 0 };
  const program = emitSystem(B, options);
  assert.equal(program, emitSystem(B, options));
  const native = await run(program), set = root.findOne(n => n.type === 'COMPONENT_SET');
  const definitions = set.componentPropertyDefinitions;
  assert.equal(Object.values(definitions).filter(p => p.type === 'INSTANCE_SWAP').length, 1);
  for (const [index, variant] of set.children.entries()) {
    const fixed = variant.findOne(n => n.name === 'fixed');
    const changing=variant.findOne(n=>n.name==='changing').children[0];
    assert.equal((await changing.getMainComponentAsync()).getSharedPluginData('ds_contracts_roundtrip_v1','contract-id'),index===0?'glyph':'alternate');
    assert.equal(changing.componentPropertyReferences?.mainComponent,undefined);
    assert.equal(fixed.visible, index === 1);
    assert.equal(fixed.children[0].componentPropertyReferences?.mainComponent, undefined);
    assert.equal(fixed.children[0].width, 16);
    assert.equal(native.snapshot.variants[index].instances.fixed.colorToken, 'ink');
  }
  const dumpCode = readFileSync(new URL('../../../extract/figma/dump.plugin.js', import.meta.url), 'utf8')
    .replace('const TARGET_SET_IDS = [];', 'const TARGET_SET_IDS = ' + JSON.stringify([set.id]) + ';')
    .replace('const INCLUDE_DEPENDENCIES = false;', 'const INCLUDE_DEPENDENCIES = true;');
  const dump = JSON.parse(JSON.stringify(await run(dumpCode)));
  assert.equal(dump._provenance.closure.requested.length, 1);
  assert.equal(dump._provenance.closure.pulled.length, 2);
  const settings = { fileKey: 'fixture', hiddenCaptured: true, stampsObservable: true, mintUnbound: true,
    contractIdByName: new Map(), corpus: tokenCorpusFromJson({ primitives: {}, semantic: {}, light: {}, brandDefault: {} }) };
  const result = proposeBatchFromDump(dump, settings);
  assert.deepEqual(result.skipped, []);
  assert.equal(result.proposals.length, 3);
  const host = result.proposals.find(p => p.setName === 'Host').contract;
  const child = result.proposals.find(p => p.setName === 'Glyph').contract;
  const parts = walkAnatomy(host);
  assert.equal(parts.filter(p => p.part.component?.id === child.id).length, 2);
  const alternative=result.proposals.find(p=>p.setName==='Alternate').contract;
  assert.equal(parts.filter(p=>p.part.component?.id===alternative.id).length,1);
  const selected=parts.filter(p=>p.path.includes('changing')&&p.part.component);
  assert.deepEqual(selected.map(p=>p.part.visibleWhen?.equals).sort(),['hidden','shown']);
  assert.equal(parts.filter(p => p.part.slot).length, 1);
  assert.deepEqual(host.anatomy.root.parts.fixed.visibleWhen, { prop: 'state', equals: 'shown' });
  assert.deepEqual(result, proposeBatchFromDump(dump, settings));
  assert.equal(JSON.stringify(B), original);
  const variables=await figma.variables.getLocalVariablesAsync();
  for(const collection of await figma.variables.getLocalVariableCollectionsAsync())collection.variableIds=variables.filter(v=>v.variableCollectionId===collection.id).map(v=>v.id);
  const changed=set.children[1].findOne(n=>n.name==='changing').children[0], main=changed._mainComponent;
  changed._mainComponent=set.children[0].findOne(n=>n.name==='changing').children[0]._mainComponent;
  await assert.rejects(run(emitSystem(B,{...options,action:'read'})),/native dependency selection changed/);changed._mainComponent=main;
  // Resolve the mock's paints after variable writes, as live Figma does.
  const byId=new Map(variables.map(v=>[v.id,v]));
  for(const vector of set.findAll(n=>n.type==='VECTOR')){let paints=vector.fills;Object.defineProperty(vector,'fills',{get(){return paints.map(p=>({...p,color:Object.values(byId.get(p.boundVariables?.color?.id)?.valuesByMode??{})[0]??p.color}));},set(p){paints=p;}});}
  const baseline=await run(emitSystem(B,{...options,action:'read'}));
  const update=structuredClone(B);update.components.alternate.source={sha256:'new-source-identity'};seal(update);update.components.host.requires=update.components.host.requires.map(d=>({...d,revision:update.components[d.id].revision}));seal(update);
  const patched=await run(emitSystem(update,{...options,action:'patch',expected:baseline}));assert.equal(patched.status,'patched');
  assert.equal(patched.after.variants[1].instances.changing.component,'alternate');
  assert.equal((await run(emitSystem(update,{...options,action:'patch',expected:baseline}))).status,'unchanged');
  const restored=await run(emitSystem(B,{...options,action:'patch',expected:patched.after}));assert.deepEqual(JSON.parse(JSON.stringify(restored.after)),JSON.parse(JSON.stringify(baseline)));
  B.components.host.instances.optional.replaceable = true;
  seal(B);
  // Explicit true leaves native property exposure unchanged.
  const explicit = await run(emitSystem(B, { ...options, prefix: 'Explicit true' }));
  const explicitSet = root.findOne(n => n.id === explicit.snapshot.parent.id);
  const types = s => Object.entries(s.componentPropertyDefinitions).map(([k, v]) => [k.split('#')[0], v.type]);
  assert.deepEqual(types(explicitSet), types(set));
});

for (const fault of ["setter", "readback"]) {
  test(`decimal native ${fault} failure restores values and revision`, async () => {
    const f = fixture(), v = f.variables[0], token = f.request.bundle.system.tokens.first;
    token.type = "dimension";
    token.value = "14.10px";
    v.resolvedType = "FLOAT";
    v.valuesByMode.m = Math.fround(14.1);
    const expected = await f.run({ action: "read" });
    assert.equal(expected.tokens.first.value, "14.10px");
    token.value = "40.1px";
    let fail = true;
    v.setValueForMode = function (mode, value) {
      this.valuesByMode[mode] = Math.fround(value);
      if (fail) {
        fail = false;
        if (fault === "setter") throw Error("setter failed after mutation");
        f.variables[1].codeSyntax = { WEB: "changed" };
      }
    };
    await assert.rejects(f.run({ action: "patch", expected }),
      fault === "setter" ? /setter failed/ : /native patch result differs/);
    assert.equal(v.valuesByMode.m, Math.fround(14.1));
    assert.equal(f.set.getSharedPluginData("", "contract-revision"), "r1");
  });
}
test("explicit px values must survive native FLOAT storage", () => {
  for (const value of ["14PX", "1rem", "calc(14px)", "0px", "-1px", "1e2px",
    "0." + "0".repeat(50) + "1px", "1" + "0".repeat(40) + "px"])
    assert.throws(() => tokenValue("dimension", value), /unsupported-token-value/);
  assert.equal(tokenValue("dimension", "14.10px"), 14.1);
  assert.equal(tokenValue("dimension", "14.10px", "native"), Math.fround(14.1));
});

test("decimal and spelling-only source patches replay and protect adjacent native edits", async () => {
  const f = fixture(), v = f.variables[0], token = f.request.bundle.system.tokens.first;
  token.type = "dimension";
  token.value = "14.10px";
  v.resolvedType = "FLOAT";
  v.valuesByMode.m = Math.fround(14.1);
  v.setValueForMode = function (mode, value) { this.valuesByMode[mode] = Math.fround(value); };
  for (const next of ["14.1px", "40.1px"]) {
    const expected = await f.run({ action: "read" });
    token.value = next;
    const result = await f.run({ action: "patch", expected });
    assert.equal(result.after.tokens.first.value, next);
    assert.equal((await f.run({ action: "patch", expected })).status, "unchanged");
  }
  const expected = await f.run({ action: "read" }), concurrent = Math.fround(14.0000105);
  token.value = "14.00001px";
  v.setValueForMode = function (mode) {
    this.valuesByMode[mode] = concurrent;
    throw Error("concurrent edit after setter");
  };
  await assert.rejects(f.run({ action: "patch", expected }), /concurrent edit/);
  assert.equal(v.valuesByMode.m, concurrent);
});

for(const standalone of [false,true])test('gap binding retains identity through patch recovery; standalone='+standalone, async t => {
  const f=authoredFixture(t);
  if(standalone){delete f.P.component.behaviorContract;f.P.appearance.axes=[];f.P.appearance.variants=[{key:'default',axes:{}}];}
  f.save('gap.json',{$type:'dimension',small:{$value:'8px'},large:{$value:'12px'},semantic:{$value:'{small}'},gap:{$value:'{semantic}'}});
  f.P.tokens=Object.fromEntries(['small','large','semantic','gap'].map(id=>[id,{file:'gap.json',tier:id==='gap'?'component':id==='semantic'?'semantic':'primitive',scopes:['GAP']}]));
  f.P.appearance.parts.root.bindings={gap:'gap'};
  f.P.appearance.parts.root.styles=structuredClone(f.P.appearance.parts.root.styles);
  f.P.appearance.parts.root.styles.gap.base={value:8,token:'gap'};
  f.P.appearance.parts.root.styles['width-sizing'].base.value='hug';
  const B=inspectProfile(f.P,f.dir);B.components[B.root].appearance=f.P.appearance;seal(B);
  const {figma,root}=createFigmaMock({fileKey:'fixture',consumerVariableModes:true});
  const createCollection=figma.variables.createVariableCollection;
  figma.variables.createVariableCollection=name=>{const c=createCollection(name);c.defaultModeId=c.modes[0].modeId;return c;};
  figma.currentPage.loadAsync=async()=>{};figma.listAvailableFontsAsync=async()=>[{fontName:{family:'Inter',style:'Regular'}}];
  const run=code=>vm.runInNewContext('(async()=>{'+code+'\n})()',{figma,console:{log(){}}});
  const options={fileKey:'fixture',page:'Page 1',prefix:'Gap fixture',x:0,y:0};
  const program=emitSystem(B,options), created=await run(program);assert.equal(program,emitSystem(B,options));
  const set=root.findOne(n=>n.id===created.snapshot.parent.id), variables=await figma.variables.getLocalVariablesAsync();
  for(const collection of await figma.variables.getLocalVariableCollectionsAsync())collection.variableIds=variables.filter(v=>v.variableCollectionId===collection.id).map(v=>v.id);
  const byId=new Map(variables.map(v=>[v.id,v]));
  // The mock reflects bound numbers on bind only; live Figma resolves them after variable edits too.
  const roots=set.type==='COMPONENT'?[set]:set.children;
  for(const node of roots){let raw=node.itemSpacing;Object.defineProperty(node,'itemSpacing',{get(){return byId.get(this.boundVariables.itemSpacing?.id)?.resolveForConsumer(this).value??raw;},set(value){raw=value;}});}
  const read=()=>run(emitSystem(B,{...options,action:'read',expected:created.snapshot}));
  const initial=await read();
  for(const variant of initial.variants){assert.equal(variant.parts.root.tokens.gap,'gap');assert.equal(variant.parts.root.styles.gap,8);}
  assert.equal(initial.tokens.gap.alias,'semantic');assert.equal(initial.tokens.semantic.alias,'small');
  const next=structuredClone(B);next.system.tokens.semantic.alias='large';next.components[next.root].appearance.parts.root.styles.gap.base.value=12;seal(next);
  const patch=emitSystem(next,{...options,action:'patch',expected:initial});
  const variable=variables.find(v=>v.name==='semantic'),setter=variable.setValueForMode;let fail=true;
  variable.setValueForMode=function(...args){setter.apply(this,args);if(fail){fail=false;throw Error('injected gap setter failure');}};
  await assert.rejects(run(patch),/injected gap setter failure/);assert.equal(JSON.stringify(await read()),JSON.stringify(initial));
  const result=await run(patch);assert.equal(result.status,'patched');assert.equal(result.after.tokens.semantic.alias,'large');
  for(const [i,variant] of result.after.variants.entries()){assert.equal(variant.parts.root.styles.gap,12);assert.equal(variant.parts.root.id,initial.variants[i].parts.root.id);assert.equal(variant.parts.root.tokens.gap,'gap');}
  assert.equal((await run(patch)).status,'unchanged');
  const binding=roots[0].boundVariables.itemSpacing;roots[0].boundVariables.itemSpacing={type:'VARIABLE_ALIAS',id:'outside'};
  await assert.rejects(run(patch),/unsupported native gap binding/);roots[0].boundVariables.itemSpacing=binding;
  roots[0].paddingLeft+=1;await assert.rejects(run(patch),/native revision conflict/);
});

test('zero-size measured frames keep exact dimensions in the native snapshot', async t => {
  const f=authoredFixture(t);f.P.appearance.parts.box.styles=structuredClone(f.P.appearance.parts.box.styles);
  f.P.appearance.parts.box.styles.height.base.value=0;
  const B=inspectProfile(f.P,f.dir);B.components[B.root].appearance=f.P.appearance;seal(B);
  const {figma}=createFigmaMock({fileKey:'fixture',consumerVariableModes:true});figma.currentPage.loadAsync=async()=>{};
  figma.listAvailableFontsAsync=async()=>[{fontName:{family:'Inter',style:'Regular'}}];
  const context=vm.createContext({figma,console:{log(){}}});
  const result=await vm.runInContext('(async()=>{'+emitSystem(B,{fileKey:'fixture',page:'Page 1',prefix:'Zero-size fixture',x:0,y:0})+'\n})()',context);
  assert.equal(result.snapshot.variants[0].parts.box.styles.height,0);
});

test('hidden native fill children are read from their retained grow and stretch properties', async t => {
  const f=authoredFixture(t),B=inspectProfile(f.P,f.dir);B.components[B.root].appearance=f.P.appearance;seal(B);
  const {figma,root}=createFigmaMock({fileKey:'fixture',consumerVariableModes:true});figma.currentPage.loadAsync=async()=>{};
  figma.listAvailableFontsAsync=async()=>[{fontName:{family:'Inter',style:'Regular'}}];
  const context=vm.createContext({figma,console:{log(){}}}),run=code=>vm.runInContext('(async()=>{'+code+'\n})()',context);
  const options={fileKey:'fixture',page:'Page 1',prefix:'Hidden fill',x:0,y:0};const first=await run(emitSystem(B,options));
  const set=root.findOne(n=>n.id===first.snapshot.parent.id),caption=set.children[0].findOne(n=>n.name==='caption');
  Object.defineProperty(caption,'layoutSizingHorizontal',{get:()=> 'FIXED'});Object.defineProperty(caption,'layoutSizingVertical',{get:()=> 'FIXED'});
  for(const mode of ['HORIZONTAL','VERTICAL'])for(const [grow,stretch] of [[1,false],[0,true],[0,false]])for(const visible of [false,true]){
    caption.parent.layoutMode=mode;caption.visible=visible;caption.layoutGrow=grow;caption.layoutAlign=stretch?'STRETCH':'INHERIT';
    const read=await run(emitSystem(B,{...options,action:'read'})),styles=read.variants[0].parts.caption.styles;
    assert.equal(styles['width-sizing'],!visible&&(mode==='HORIZONTAL'?grow:stretch)?'fill':'fixed');
    assert.equal(styles['height-sizing'],!visible&&(mode==='VERTICAL'?grow:stretch)?'fill':'fixed');
  }
});

test('standalone native source component preserves root identity and radius update recovery',async t=>{
 const f=authoredFixture(t);delete f.P.component.behaviorContract;f.P.appearance.axes=[];f.P.appearance.variants=[{key:'default',axes:{},props:{label:'Caption'}}];
 f.P.appearance.parts.root.styles=structuredClone(f.P.appearance.parts.root.styles);f.P.appearance.parts.root.styles.padding.base.value=[2,4,6,8];
 const B=inspectProfile(f.P,f.dir);B.components[B.root].appearance=f.P.appearance;seal(B);
 const {figma,root}=createFigmaMock({fileKey:'fixture',consumerVariableModes:true});figma.currentPage.loadAsync=async()=>{};figma.listAvailableFontsAsync=async()=>[{fontName:{family:'Inter',style:'Regular'}}];
 const run=code=>vm.runInNewContext('(async()=>{'+code+'})()',{figma,console:{log(){}}}),options={fileKey:'fixture',page:'Page 1',prefix:'Plain native',x:0,y:0};
 const created=await run(emitSystem(B,options)),node=root.findOne(n=>n.id===created.snapshot.parent.id);
 assert.equal(node.type,'COMPONENT');assert.equal(created.snapshot.variants.length,1);assert.equal(created.snapshot.variants[0].id,node.id);assert.equal(created.snapshot.variants[0].parts.root.id,node.id);assert.equal(JSON.stringify(created.snapshot.variants[0].axes),'{}');assert.deepEqual(Array.from(created.snapshot.variants[0].parts.root.styles.padding),[2,4,6,8]);
 assert.equal(Object.values(node.componentPropertyDefinitions).some(p=>p.type==='VARIANT'),false);
 node.type='COMPONENT_SET';await assert.rejects(run(emitSystem(B,{...options,action:'read'})),/native component shape changed/);node.type='COMPONENT';
 assert.equal((await run(emitSystem(B,options))).status,'unchanged');
 const next=structuredClone(B);next.components[next.root].appearance.parts.root.styles.radius.base.value=8;seal(next);
 const patch=emitSystem(next,{...options,action:'patch',expected:created.snapshot,sourceDelta:[{variant:'default',part:'root',field:'radius',before:0,after:8}]});
 let radius=node.cornerRadius,fail=true;Object.defineProperty(node,'cornerRadius',{get:()=>radius,set:v=>{radius=v;if(fail&&v===8){fail=false;throw Error('injected standalone radius failure');}}});
 await assert.rejects(run(patch),/injected standalone radius failure/);assert.equal(node.cornerRadius,0);
 const read=()=>run(emitSystem(B,{...options,action:'read'}));assert.equal(JSON.stringify(await read()),JSON.stringify(created.snapshot));
 const fixed=await run(patch);assert.equal(fixed.status,'patched');assert.equal(node.cornerRadius,8);assert.equal(fixed.after.parent.id,node.id);assert.equal((await run(patch)).status,'unchanged');
 node.paddingLeft+=1;await assert.rejects(run(patch),/native revision conflict/);
});

for(const omitted of [false,true])test('one declared axis value remains a component set; axes omitted='+omitted,async t=>{
  const f=authoredFixture(t);delete f.P.component.behaviorContract;f.P.appearance.axes[0].values=f.P.appearance.axes[0].values.slice(0,1);f.P.appearance.variants=f.P.appearance.variants.slice(0,1);
  if(omitted)delete f.P.appearance.axes;
  const B=inspectProfile(f.P,f.dir);B.components[B.root].appearance=f.P.appearance;seal(B);
  const {figma,root}=createFigmaMock({fileKey:'fixture',consumerVariableModes:true});figma.currentPage.loadAsync=async()=>{};figma.listAvailableFontsAsync=async()=>[{fontName:{family:'Inter',style:'Regular'}}];
  const result=await vm.runInNewContext('(async()=>{'+emitSystem(B,{fileKey:'fixture',page:'Page 1',prefix:'One axis',x:0,y:0})+'})()',{figma,console:{log(){}}});
  assert.equal(root.findOne(n=>n.id===result.snapshot.parent.id).type,'COMPONENT_SET');assert.notEqual(result.snapshot.parent.id,result.snapshot.variants[0].id);
 });
