import test from "node:test";
import assert from "node:assert/strict";
import { inspectProfile } from "../src/roundtrip/profile.mjs";
import { fixture, authoredFixture } from "./roundtrip-fixture.mjs";
import { resolveBundle, seal } from '../src/roundtrip/model.mjs';
import { policy } from '../src/roundtrip/session.mjs';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { runRoundtrip } from '../src/roundtrip/index.mjs';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { authoredButton } from '../src/roundtrip/authored-button.mjs';

function profile(t) {
  const f = fixture(t);
  f.save("font.woff2", "font preflight input");
  f.save("tokens.json", {
    $type: "color",
    primitive: { value: "#123456" },
    semantic: { value: "{primitive}" },
    component: { value: "{semantic}" },
  });
  const P = {
    version: 1,
    system: { id: "test", mode: "light" },
    architecture: ["primitive", "semantic", "component"],
    component: { id: "parent", export: "Control", name: "Control" },
    source: "source.tsx",
    appearance: { variants: [{ key: "default" }] },
    tokens: Object.fromEntries(
      ["primitive", "semantic", "component"].map((tier) => [tier, { tier, file: "tokens.json", field: "value" }]),
    ),
    dependencies: { glyph: { name: "Glyph", source: "source.tsx", selector: "svg", export: "Glyph" } },
    instances: { icon: { component: "glyph", colorToken: "component" } },
    capture: { font: { family: "Test Font", file: "font.woff2" } },
    figma: {},
  };
  return { ...f, P };
}

test('native source inputs require the original export, complete domain and explicit state sampling',()=>{
 const c=JSON.parse(readFileSync(new URL('../../../contracts/button.contract.json',import.meta.url))),component={behavior:{source:{export:'Button'}},authoredBehavior:{captureProps:{children:'Button'}},instances:{spinner:{replaceable:false}}};
 const descriptor=authoredButton(component,c).statePreviewAxis,inputs=c.props.filter(p=>p.type!=='text'),values=p=>p.type==='boolean'?[false,true]:p.type.enum,label=(p,v)=>p.type==='boolean'?(v?'True':'False'):p.bindings.figma.values?.[String(v)]??String(v);
 const a={axes:inputs.map(p=>({name:p.bindings.figma.property,prop:p.bindings.code.prop,default:p.default,values:values(p).map(v=>({figma:label(p,v),code:v}))})),props:[{name:'Label',figma:'Label',prop:'children',type:'text',default:'Button'}],preview:descriptor,
  parts:{root:{kind:'frame',element:'button'},label:{kind:'text',parent:'root',binds:{text:'Label'}},loadingSpinner:{kind:'frame',parent:'root',sampleSpin:true,presentWhen:[{Loading:'True'}]}},variants:[]};
 let rows=[{axes:{State:'Default'},props:{}}];for(const p of inputs)rows=rows.flatMap(row=>values(p).map(v=>({axes:{...row.axes,[p.bindings.figma.property]:label(p,v)},props:{...row.props,[p.bindings.code.prop]:v}})));
 rows.sort((a,b)=>Number(inputs.every(p=>b.props[p.name]===p.default))-Number(inputs.every(p=>a.props[p.name]===p.default)));
 for(const state of descriptor.states)for(const option of a.axes.find(x=>x.name===descriptor.primary).values){const axes={...descriptor.pinned,[descriptor.primary]:option.figma,State:state};rows.push({axes,props:Object.fromEntries(a.axes.map(x=>[x.prop,x.values.find(v=>v.figma===axes[x.name]).code])),captureState:state==='Hover'?'hover':'focus-visible'});}
 a.variants=rows;assert.equal(rows.length,56);assert.equal(authoredButton(component,c,a).semantics.nativeOutline.version,1);
 for(const change of [p=>p.variants.pop(),p=>p.variants.push(p.variants[0]),p=>p.variants.reverse(),p=>p.variants[0].props.disabled=null,p=>p.variants[0].props.loading=0,
  p=>p.variants[0].props.children='Changed',p=>p.variants[0].captureState='hover',p=>p.variants.at(-1).captureState=undefined,p=>p.axes[0].values.pop(),p=>p.parts.loadingSpinner.sampleSpin=false,
  p=>{delete p.parts.loadingSpinner.sampleSpin;p.parts.loadingSpinner.styles={};},p=>p.parts.loadingSpinner.presentWhen=[{Loading:'False'}],p=>p.parts.label.parent='loadingSpinner']){
  const bad=structuredClone(a);change(bad);assert.throws(()=>authoredButton(component,c,bad));
 }
 for(const value of [undefined,'Other']){const bad=structuredClone(component);bad.behavior.source.export=value;assert.throws(()=>authoredButton(bad,c,a),/public export/);}
 const two=structuredClone(c),view=structuredClone(a),caption=structuredClone(c.props.find(p=>p.type==='text'));caption.name='caption';caption.bindings.code.prop='caption';caption.bindings.figma.property='Caption';two.props.push(caption);two.anatomy.root.parts.caption={content:{prop:'caption'}};
 view.parts.caption={kind:'text',parent:'root',binds:{text:'Caption'}};view.props.push({name:'Caption',figma:'Caption',prop:'caption',type:'text',default:'Button'});assert.doesNotThrow(()=>authoredButton(component,two,view));
 view.parts.caption.binds.text='Label';view.parts.label.binds.text='Caption';assert.throws(()=>authoredButton(component,two,view),/text owner/);
});

test('built CLI drains a large inspection report before exiting its pipe', async t => {
  const f = profile(t); f.P.story = 'story.tsx'; f.P.stylesheet = 'style.css';
  f.P.architecture = { declaration: 'Reviewed source declaration. '.repeat(6000) };
  f.save('story.tsx', 'story'); f.save('style.css', ''); f.save('profile.json', f.P);
  const args = ['inspect', '--profile', join(f.dir, 'profile.json'), '--root', f.dir]; let expected, stdout = '', stderr = '';
  await runRoundtrip(args, { log: value => { expected = value; } });
  const child = spawn(process.execPath, [new URL('../dist/cli.js', import.meta.url).pathname, 'roundtrip', ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.on('data', value => { stdout += value; }); child.stderr.on('data', value => { stderr += value; });
  const code = await new Promise((resolve, reject) => { child.on('close', resolve); child.on('error', reject); });
  assert.equal(code, 0); assert.equal(stderr, ''); assert(stdout.length > 131072); assert.deepEqual(JSON.parse(stdout), JSON.parse(JSON.stringify(expected)));
});

test('profile inspection checks references without executing builds or creating a session', async t => {
  const f = profile(t), P = f.P;
  P.story = 'story.tsx'; P.stylesheet = 'style.css';
  f.save(P.story, 'story input'); f.save(P.stylesheet, 'style input');
  P.appearance.parts = { root: { kind: 'frame', selector: '#subject > button', parent: null, order: 0, binds: {} } };
  P.capture.build = [{ command: process.execPath, args: ['-e', "require('node:fs').writeFileSync('built','executed')"] }];
  P.capture.styles = ['$OUT/built.css', 'extra.css'];
  P.capture.status = 'passed'; P.figma.status = 'connected';
  f.save('profile.json', P);
  const before = Object.fromEntries(readdirSync(f.dir).map(file => [file, f.read(file)])), reports = [];
  const options = { captureSource() { assert.fail('capture must not run'); },
    reader: new Proxy({}, { get() { assert.fail('reader must not run'); } }), log: value => reports.push(value) };
  const args = ['inspect', '--profile', join(f.dir, 'profile.json'), '--root', f.dir];
  assert.equal(await runRoundtrip(args, options), 0);
  assert.equal(await runRoundtrip(args, options), 0);
  assert.deepEqual(reports[0], reports[1]);
  const report = reports[0], token = report.tokens.find(token => token.id === 'component');
  assert.equal(report.status, 'declarations-valid');
  assert.deepEqual(token.chain, ['component', 'semantic', 'primitive']);
  assert.equal(token.terminalValue, '#123456');
  assert.deepEqual(token.source.path, ['component', 'value']);
  assert.equal(report.dependencies.find(c => c.id === 'parent').requires[0].id, 'glyph');
  assert.equal(report.inputs.scope, 'declared-only'); assert.equal(report.inputs.files.length, 5);
  assert.equal(report.capture.status, 'not-run'); assert.equal(report.figma.status, 'not-contacted');
  assert(report.unchecked.some(value => value.includes('transitive imports')));
  assert(report.unchecked.some(value => value.includes('font availability')));
  assert(report.unchecked.some(value => value.includes('injected styles')));
  assert(report.unchecked.some(value => value.includes('behavior')));
  assert.deepEqual(Object.fromEntries(readdirSync(f.dir).map(file => [file, f.read(file)])), before);
  await assert.rejects(runRoundtrip([...args, '--out', join(f.dir, 'session')], options), /inspect accepts only/);
  for (const [change, error] of [
    [p => { p.source = 'missing-source.tsx'; }, /missing-source\.tsx/],
    [p => { p.story = 'missing-story.tsx'; }, /missing-story\.tsx/],
    [p => { p.capture.inputs = ['extra.css']; }, /extra\.css/],
    [p => { delete p.story; }, /missing profile field: story/],
    [p => { p.capture.font.file = 'missing.woff2'; }, /missing font: Test Font/],
    [p => { delete p.tokens.primitive; }, /missing-token.*primitive/],
    [p => { delete p.dependencies.glyph; }, /missing-component-contract: glyph/],
  ]) {
    const changed = structuredClone(P); change(changed); f.save('profile.json', changed);
    await assert.rejects(runRoundtrip(args, options), error);
    assert.deepEqual(readdirSync(f.dir).sort(), Object.keys(before).sort());
  }
  assert.equal(reports.length, 2);
});

test('authored behavior pins declarations and refuses misleading public inputs', t => {
  const f = authoredFixture(t), B = inspectProfile(f.P, f.dir);
  const root = B.components[B.root]; root.appearance = f.P.appearance; seal(B);
  assert.equal(root.name, 'DifferentDisplayName');
  assert.equal(resolveBundle(B).status, 'ready');
  assert(policy(f.P, B, {}, f.dir).inputs.some(i => i.file === 'behavior.json'));
  for (const change of [
    p => p.appearance.variants[1].props.checkedState = 'off',
    p => p.appearance.variants[0].props.checkedState = null,
    p => p.appearance.axes[0].prop = 'other',
    p => p.appearance.axes[0].values[1].code = true,
    p => p.appearance.props[0].prop = 'other',
    p => p.appearance.variants.reverse(),
    p => p.appearance.parts.box.presentWhen = [{ State: 'Off' }],
    p => p.appearance.parts.input = { ...p.appearance.parts.box },
    p => p.instances.icon = { replaceable: true },
    p => p.component.export = 'Other',
    p => p.capture.props = { onFlip: 'not a handler' },
    p => p.appearance.parts.root.element = 'button',
    p => p.appearance.parts.caption.styles.text.base.value = 'Wrong text',
    p => p.dependencies.extra = { name: 'Extra', source: 'source.tsx', selector: 'svg', export: 'Extra', props: ['label'] },
  ]) {
    const P = structuredClone(f.P); change(P);
    assert.throws(() => inspectProfile(P, f.dir), /authored-behavior-invalid/);
  }
  root.authoredBehavior.declaration += ' ';
  assert.equal(resolveBundle(seal(B)).gaps[0].code, 'authored-behavior-invalid');
  const declaration = structuredClone(f.declaration);
  declaration.anatomy.root.parts.extra = { component: { id: 'missing.control' } };
  f.save('behavior.json', declaration);
  assert.throws(() => inspectProfile(f.P, f.dir), /CHECKABLE_METADATA_INVALID/);
});

test('an explicitly mapped null remains a value', t => {
  const f = authoredFixture(t);
  f.declaration.props[0].bindings.code.values = { off: null, on: true }; f.save('behavior.json', f.declaration);
  f.P.appearance.axes[0].default = null;
  f.P.appearance.axes[0].values.forEach((v, i) => v.code = i ? true : null);
  f.P.appearance.variants.forEach((v, i) => v.props.checkedState = i ? true : null);
  assert.doesNotThrow(() => inspectProfile(f.P, f.dir));
  f.P.appearance.variants[0].props.checkedState = 'off';
  assert.throws(() => inspectProfile(f.P, f.dir), /variant input/);
});
test("a declared profile preserves inherited token types, aliases and dependency revisions", (t) => {
  const { P, policy } = profile(t),
    B = inspectProfile(P, policy.root);
  assert.deepEqual(B, inspectProfile(P, policy.root));
  assert.equal(B.system.tokens.component.alias, "semantic");
  assert.equal(B.system.tokens.semantic.alias, "primitive");
  assert.deepEqual(B.system.tokens.component.source.path, ["component", "value"]);
  assert.deepEqual(B.components.parent.requires, [{ id: "glyph", revision: B.components.glyph.revision }]);
  assert.deepEqual(B.components.parent.behavior, {
    owner: "react-source",
    source: { ...B.components.parent.source, export: "Control" },
    equivalence: "not-asserted",
    tests: "not-recorded",
  });
  P.component.export = "OtherControl";
  assert.notEqual(inspectProfile(P, policy.root).components.parent.revision, B.components.parent.revision);
  P.behavior = { equivalence: "verified" };
  assert.throws(() => inspectProfile(P, policy.root), /profile.behavior is unsupported/);
  delete P.behavior;
  P.codeOnly = "all interactions";
  assert.throws(() => inspectProfile(P, policy.root), /invalid codeOnly declarations/);
});
test("missing fonts, dependencies and token aliases are named before capture", (t) => {
  const { P, policy } = profile(t),
    missingFont = structuredClone(P),
    missingDependency = structuredClone(P),
    missingToken = structuredClone(P);
  missingFont.capture.font.file = "absent.woff2";
  assert.throws(() => inspectProfile(missingFont, policy.root), /missing font: Test Font/);
  delete missingDependency.dependencies.glyph;
  assert.throws(() => inspectProfile(missingDependency, policy.root), /missing-component-contract: glyph/);
  delete missingToken.tokens.primitive;
  assert.throws(() => inspectProfile(missingToken, policy.root), /missing-token.*primitive/);
});
test("instance replaceability is explicit, typed and never defaulted into legacy profiles", (t) => {
  const { P, policy } = profile(t);
  assert(!Object.hasOwn(inspectProfile(P, policy.root).components.parent.instances.icon, 'replaceable'));
  for (const replaceable of [true, false]) {
    P.instances.icon.replaceable = replaceable;
    assert.equal(inspectProfile(P, policy.root).components.parent.instances.icon.replaceable, replaceable);
  }
  for (const value of [null, 'false', 0, {}, []]) {
    P.instances.icon.replaceable = value;
    assert.throws(() => inspectProfile(P, policy.root), /invalid-instance-replaceability/);
  }
});
test("duplicate variant keys or axis assignments are refused before capture", (t) => {
  const { P, policy } = profile(t);
  for (const [variants, field] of [
    [[{ key: "default" }, { key: "second" }], "axes"],
    [
      [
        { key: "a", axes: { state: "on", size: "sm" } },
        { key: "b", axes: { size: "sm", state: "on" } },
      ],
      "axes",
    ],
    [
      [
        { key: "a", axes: { state: "on" } },
        { key: "a", axes: { state: "off" } },
      ],
      "key",
    ],
  ]) {
    P.appearance.variants = variants;
    assert.throws(() => inspectProfile(P, policy.root), new RegExp("duplicate variant " + field));
  }
  P.appearance.variants = [
    { key: "a", axes: { size: "sm", state: "on" } },
    { key: "b", axes: { size: "sm" } },
  ];
  assert.throws(() => inspectProfile(P, policy.root), /inconsistent variant axes/);
});
test("typed axes retain their values but cannot collide after Figma string conversion", (t) => {
  const { P, policy } = profile(t);
  for (const value of [false, 1]) {
    P.appearance.variants = [
      { key: "a", axes: { state: value } },
      { key: "b", axes: { state: String(value) } },
    ];
    assert.throws(() => inspectProfile(P, policy.root), /duplicate variant axes/);
  }
  P.appearance.variants = [
    { key: "a", axes: { state: false } },
    { key: "b", axes: { state: "true" } },
  ];
  assert.doesNotThrow(() => inspectProfile(P, policy.root));
  assert.equal(P.appearance.variants[0].axes.state, false);
});

test("declared dimensions preserve spelling and cannot enter paint channels", (t) => {
  const { P, policy, save } = profile(t);
  save("size.json", { size: { $type: "dimension", $value: "14.10px" },
    label: { $type: "dimension", $value: "{size}" } });
  P.tokens.size = { tier: "primitive", file: "size.json" };
  P.tokens.label = { tier: "semantic", file: "size.json" };
  P.appearance.parts = { label: { kind: "text", bindings: { "font-size": "label" } } };
  const B = inspectProfile(P, policy.root);
  assert.equal(B.system.tokens.size.value, "14.10px");
  assert.equal(B.system.tokens.label.alias, "size");
  P.appearance.parts.label.bindings = { color: "label" };
  assert.throws(() => inspectProfile(P, policy.root), /unsupported token binding/);
  P.appearance.parts.label.bindings = { "font-size": "label" };
  P.instances.icon.colorToken = "label";
  assert.throws(() => inspectProfile(P, policy.root), /token-binding-type-mismatch/);
});

test('frame gaps accept only explicit positive-px dimension chains', t => {
  const {P,policy,save} = profile(t);
  save('gap.json', {$type:'dimension', small:{$value:'8px'}, gap:{$value:'{small}'}});
  P.tokens.small={tier:'primitive',file:'gap.json'}; P.tokens.gap={tier:'semantic',file:'gap.json'};
  P.appearance.parts={root:{kind:'frame',parent:null,bindings:{gap:'gap'}}};
  assert.equal(inspectProfile(P,policy.root).system.tokens.gap.alias,'small');
  P.appearance.parts.root.kind='text'; assert.throws(()=>inspectProfile(P,policy.root),/unsupported token binding/);
  P.appearance.parts.root.kind='frame'; P.appearance.parts.root.bindings.gap='component';
  assert.throws(()=>inspectProfile(P,policy.root),/unsupported token binding/);
  P.appearance.parts.root.bindings.gap='gap';
  for(const value of ['0px','-1px','1rem']) {save('gap.json',{$type:'dimension',small:{$value:value},gap:{$value:'{small}'}});assert.throws(()=>inspectProfile(P,policy.root),/unsupported-token-value/);}
});
