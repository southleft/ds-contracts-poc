import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { ContractSchema, strokedPathIssue, strokedPathGeometryIssue, strokedPathSvg, lowerStrokedPathPaint, walkAnatomy, type Contract } from '../scripts/contract-schema.js';
import { validateContract, emitReact } from './emit-react.js';
import { emitReactInline } from './emit-react-inline.js';
import { emitHtml } from './emit-html.js';
import { emitWebComponent } from '../packages/emitter-web-components/src/emit-wc.js';
import { mountGenerated } from './react-test-runtime.js';
import { createFigmaEngine } from './emit-figma-script.js';
import { proposeFromDump } from './propose-figma.js';
import { tokenCorpusFromJson } from './token-corpus.js';

const data = 'M0 0L5 8L10 2';
const shape = () => ({ kind: 'stroked-path' as const, width: 10, height: 8, strokePath: {
  data, cap: 'ROUND' as const, join: 'BEVEL' as const, miterLimit: 4,
  viewport: { width: 20, height: 16, x: 2.375, y: 3.125 },
} });
const tokens = { primitives: {}, semantic: {}, light: {}, dark: {}, brands: { default: {} } };
function contract(): Contract {
  return ContractSchema.parse({ id: 'probe.strokes', name: 'StrokeProbe', version: '1.0.0', archetype: 'none', description: 'Open path geometry.', semantics: { element: 'div' },
    props: [{ name: 'tone', type: { enum: ['cool', 'warm'] }, default: 'cool', bindings: { code: { prop: 'tone' }, figma: { kind: 'VARIANT', property: 'Tone', values: { cool: 'Cool', warm: 'Warm' } } } }], states: [],
    anatomy: { root: { layout: { display: 'flex' }, parts: { viewport: { declared: { position: 'relative' }, literals: { width: '20px', height: '16px' }, parts: {
      stroke: { shape: shape(), literals: { 'border-color': '#334455', 'border-width': '1.25px' }, literalsByProp: [{ prop: 'tone', map: { warm: { 'border-color': '#aa2200', 'border-width': '2px' } } }] },
    } } } } }, bindings: { code: { anchors: { importPath: './StrokeProbe', export: 'StrokeProbe' } }, figma: { anchors: { fileKey: null, componentSetKey: null } } },
  });
}
const leaf = (c: Contract) => c.anatomy.root!.parts!.viewport!.parts!.stroke!;
const parent = (c: Contract) => c.anatomy.root!.parts!.viewport!;
const errorsOf = (c: Contract) => { const errors: string[] = []; validateContract(c, new Map([[c.id, c]]), errors, new Map()); return errors; };
const plugin = readFileSync(new URL('../extract/figma/dump.plugin.js', import.meta.url), 'utf8');
const start = plugin.indexOf('function strokedPathIssue('), end = plugin.indexOf('function dumpShape(', start);
const reader = vm.runInNewContext(`${plugin.slice(start, end)}; ({ issue: strokedPathIssue, shape: dumpStrokedPath })`);

test('centerline path parser agrees with canonical capture and rejects malformed or unsafe geometry', () => {
  for (const path of [data, 'M0\t0L5\r\n8L10 2', 'M0,0 3,4 8,2', 'M0 0C1 -2 3 9 10 2Q12 1 9 4', 'M0 0L1e-3 2', 'M0 0L1 1M2 3L4 5', 'M0 0H1V2', 'M0 0H10V8H0Z', 'M0 0L1 1ZM2 2L3 3']) {
    assert.equal(strokedPathIssue(path), undefined); assert.equal(reader.issue(path), undefined);
  }
  for (const path of ['M0\u00a00L5\u00a08L10\u00a02', 'M0\u000b0L5\u000b8L10\u000b2', 'M0\u000c0L5\u000c8L10\u000c2', 'M0\u20280L5\u20288L10\u20282', '', 'M0 0', 'M0 0Z', 'M0 0L1', 'L0 0L1 2', 'M0 0A1 2 0 0 0 3 4', 'm0 0l1 1', 'M0 0L1 1M2 2', 'M0 0M1 1L2 2', 'M0 0L1 1ZZ', 'M0 0L1e999 2', 'M0 0L1000001 2', 'M0,,0L1 2', 'M0 0L1,2,', 'M0 0L1 2<script>', 'M0 0L1 2" onload="x']) {
    assert.ok(strokedPathIssue(path), path); assert.equal(reader.issue(path), strokedPathIssue(path));
    assert.throws(() => strokedPathSvg({ ...shape(), strokePath: { ...shape().strokePath, data: path } }));
  }
  assert.ok(strokedPathGeometryIssue({ ...shape(), strokePath: { ...shape().strokePath, viewport: { width: 0, height: 16, x: 0, y: 0 } } }));
  for (const path of ['M1 1L6 9L11 3', 'M0 0C0 80 10 0 10 8', 'M0 0L10 9'])
    assert.equal(strokedPathGeometryIssue({ ...shape(), strokePath: { ...shape().strokePath, data: path } }), 'stroked-path-bounds-mismatch');
  for (const path of ['M0 0C0 8 10 0 10 8L5 4', 'M0 0Q0 8 10 8', 'M0 0H10V8H0Z', 'M0 0H10M0 8H10'])
    assert.equal(strokedPathGeometryIssue({ ...shape(), strokePath: { ...shape().strokePath, data: path } }), undefined);
});

const nativeParent = () => ({ type: 'FRAME', layoutMode: 'NONE', relativeTransform: [[1, 0, 40], [0, 1, 50]], width: 20, height: 16, paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0, strokes: [], clipsContent: false });
const nativeNode = () => ({ type: 'VECTOR', width: 10, height: 8, relativeTransform: [[1, 0, 2.375], [0, 1, 3.125]], isMask: false, fills: [], effects: [],
  strokes: [{ type: 'SOLID', blendMode: 'NORMAL' }], blendMode: 'PASS_THROUGH', strokeAlign: 'CENTER', strokeWeight: 1.25,
  strokeCap: 'ROUND', strokeJoin: 'BEVEL', strokeMiterLimit: 4, dashPattern: [], cornerRadius: 0,
  variableWidthStrokeProperties: { widthProfile: 'UNIFORM', variableWidthPoints: [] }, complexStrokeProperties: { type: 'BASIC' }, constraints: { horizontal: 'SCALE', vertical: 'SCALE' },
  vectorPaths: [{ data, windingRule: 'NONE' }], vectorNetwork: { vertices: [{ x: 0, y: 0 }, { x: 5, y: 8 }, { x: 10, y: 2 }], regions: [] },
});
test('capture refuses altered origin, flow, paint, network decoration and outlined paths', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(reader.shape(nativeNode(), nativeParent()))), shape());
  const patches = [{ isMask: true }, { fills: [{ type: 'SOLID' }] }, { dashPattern: [2, 2] }, { strokeAlign: 'INSIDE' }, { strokeCap: 'ARROW_LINES' },
    { effects: [{ type: 'DROP_SHADOW' }] }, { strokeJoin: Symbol('mixed') }, { cornerRadius: 1 }, { variableWidthStrokeProperties: { widthProfile: 'CUSTOM' } },
    { complexStrokeProperties: { type: 'BRUSH' } }, { vectorNetwork: { vertices: [{ strokeCap: 'SQUARE' }] } }, { boundVariables: { strokeMiterLimit: {} } },
    { constraints: { horizontal: 'MIN', vertical: 'SCALE' } }, { relativeTransform: [[1, 0.01, 0], [0, 1, 0]] }, { vectorPaths: [{ data: 'M0 0L10 8Z', windingRule: 'UNKNOWN' }] }];
  for (const patch of patches) assert.equal(reader.shape({ ...nativeNode(), ...patch }, nativeParent()), null, String(Object.keys(patch)));
  for (const patch of [{ layoutMode: 'HORIZONTAL' }, { paddingLeft: 1 }, { width: 0 }, { clipsContent: undefined }, { relativeTransform: [[0, 1, 0], [-1, 0, 0]] }])
    assert.equal(reader.shape(nativeNode(), { ...nativeParent(), ...patch }), null);
});

test('unfilled native regions retain their centerline under either viewport clipping policy', () => {
  for (const windingRule of ['NONE','NONZERO','EVENODD']) for (const clipsContent of [false,true]) {
    const n=nativeNode(), p={...nativeParent(),clipsContent};
    n.vectorPaths[0].windingRule=windingRule;
    const region={windingRule,loops:[[0,1]],fills:[],fillStyleId:''};
    (n.vectorNetwork.regions as unknown[]).push(region);
    assert.deepEqual(JSON.parse(JSON.stringify(reader.shape(n,p))),shape());
    // A region with paint, style authority or missing evidence is not an empty region.
    for (const patch of [{fills:undefined},{fills:[{type:'SOLID'}]},{fills:[{type:'SOLID',visible:false}]},{fillStyleId:'style'},{fillStyleId:undefined}]) {
      const changed=structuredClone(n); Object.assign(changed.vectorNetwork.regions[0],patch);
      assert.equal(reader.shape(changed,p),null);
    }
  }
});

test('all style maps and viewport geometry obey the bounded paint-only grammar', () => {
  assert.deepEqual(errorsOf(contract()), []);
  for (const patch of [{ literals: { 'background-color': '#111111' } }, { tokensByProp: { prop: 'tone', map: { warm: { 'box-shadow': '{shadow}' } } } },
    { states: { hover: { 'border-top-color': '{ink}' } } }, { declaredStates: { hover: { transform: 'rotate(1deg)' } } },
    { stylesWhen: [{ prop: 'tone', equals: 'warm', styles: { left: '1px' } }] }, { animation: 'spin' }, { element: 'button' }]) {
    const c = contract(); Object.assign(leaf(c), patch); assert.ok(errorsOf(c).some(e => /stroked-path/.test(e)), JSON.stringify(patch));
  }
  for (const patch of [{ literals: { width: '20px', height: '16px', padding: '1px' } }, { layout: { display: 'flex' } },
    { stylesWhen: [{ prop: 'tone', equals: 'warm', styles: { height: '32px' } }] }, { declared: { position: 'absolute' } },
    { text: 'unrepresented content' }, { repeat: { prop: 'items' } }, { slot: { name: 'children' } }, { content: { prop: 'label' } }]) {
    const c = contract(); Object.assign(parent(c), patch); assert.ok(errorsOf(c).some(e => /stroked-path-parent/.test(e)));
  }
  const c = contract(), before = JSON.stringify(c), lowered = lowerStrokedPathPaint(c);
  assert.equal(JSON.stringify(c), before); assert.equal(leaf(lowered).literals!['stroke-width'], '1.25px');
  assert.equal(leaf(lowered).literalsByProp![0]!.map.warm!['stroke'], '#aa2200');
});

test('native compilation refuses a mismatched resolved parent basis before producing a write script', () => {
  const engine = createFigmaEngine({ tokens, icons: new Map() });
  const c = contract(); parent(c).literals!.width = '21px';
  assert.throws(() => engine.buildComponentScript(c, new Map([[c.id, c]])), /stroked-path-parent-basis-mismatch/);
  const d = contract(); parent(d).literals!.width = '100%';
  assert.throws(() => engine.buildComponentScript(d, new Map([[d.id, d]])), /stroked-path-parent-dimension-unsupported/);
});

test('stroke widths and viewport dimensions refuse invalid or context-relative measures, including resolved tokens', () => {
  for (const value of ['50%', '-1px', '0px', '2em', '1rem', 'inherit', '1000001px']) {
    const c = contract(); leaf(c).literals!['border-width'] = value;
    assert.ok(errorsOf(c).some(e => e.includes('stroked-path-width-unsupported')), value);
    const d = contract(); parent(d).literals!.width = value;
    assert.ok(errorsOf(d).some(e => e.includes('stroked-path-parent-dimension-unsupported')), value);
    const e = contract(); delete leaf(e).literals!['border-width']; leaf(e).tokens = { 'border-width': '{probe.width}' };
    const engine = createFigmaEngine({ tokens: { ...tokens, primitives: { probe: { width: { $type: 'dimension', $value: value } } } }, icons: new Map() });
    assert.throws(() => engine.buildComponentScript(e, new Map([[e.id, e]])), /stroked-path-width-unsupported/);
  }
  for (const value of ['inherit', 'currentColor']) {
    const c = contract(); leaf(c).literals!['border-color'] = value;
    assert.ok(errorsOf(c).some(e => e.includes('stroked-path-inherited-paint-unsupported')));
  }
});

test('inversion preserves complete strokes and refuses partial or changing centerline geometry', () => {
  const stroke = () => ({ name: 'Curve', type: 'VECTOR', shape: shape(), stroke: { hex: '334455' }, strokeWeight: 1.25, strokeAlign: 'CENTER' });
  const make = () => ({ setName: 'IndependentPath', type: 'COMPONENT_SET', variants: ['Tone=Cool', 'Tone=Warm'].map(name => ({ name, type: 'COMPONENT', variantProperties: { Tone: name.slice(5) }, layout: { mode: 'HORIZONTAL', primary: 'MIN', counter: 'MIN', spacing: 0, padding: [0, 0, 0, 0], primarySizing: 'AUTO', counterSizing: 'AUTO' }, children: [{ name: 'Viewport', type: 'FRAME', fixedSize: { width: 20, height: 16 }, children: [stroke()] }] })) });
  const propose = (dump: ReturnType<typeof make>) => proposeFromDump(dump as never, { corpus: tokenCorpusFromJson({ primitives: {}, semantic: {}, light: {}, brandDefault: {} }), contractIdByName: new Map(), fileKey: null, projectionMode: 'reviewable-inversion', mintUnbound: true });
  const complete = propose(make());
  assert.deepEqual(walkAnatomy(ContractSchema.parse(complete.contract)).find(w => w.part.shape)?.part.shape, shape());
  for (const mode of ['missing', 'different'] as const) {
    const dump = make(); const target = dump.variants[1]!.children[0]!.children[0]!;
    if (mode === 'missing') delete (target as Partial<typeof target>).shape;
    else target.shape.strokePath.data = 'M0 0L10 8L0 8';
    const proposed = propose(dump);
    assert.ok(proposed.notes.some(n => n.includes(mode === 'missing' ? 'stroked-path-incomplete-capture' : 'stroked-path-inconsistent-or-unsupported-geometry')), proposed.notes.join('\n'));
    assert.equal(walkAnatomy(ContractSchema.parse(proposed.contract)).some(w => w.part.shape?.kind === 'stroked-path'), false);
  }
});

test('all code surfaces emit the same safe path and paint; native vectors retain exact geometry and SCALE placement', () => {
  const c = contract(), contracts = new Map([[c.id, c]]), icons = new Map<string, string>();
  const module = emitReact(c, { contracts, icons, tokens: new Set() });
  const inline = emitReactInline(c, { contracts, icons, tokens });
  const html = emitHtml(c, { contracts, icons, tokens: new Set() });
  const wc = emitWebComponent(c, { contracts, icons, tokens: new Set() });
  for (const text of [module.tsx, inline.tsx, html.html, wc.element]) {
    assert.ok(text.includes(data)); assert.match(text, /non-scaling-stroke/); assert.match(text, /stroke-linejoin/);
  }
  for (const css of [module.css, html.css, wc.stylesheet]) {
    assert.match(css, /stroke-width: 1.25px/); assert.match(css, /stroke: #aa2200/);
  }
  const engine = createFigmaEngine({ tokens, icons });
  const script = engine.buildComponentScript(c, contracts);
  assert.match(script, /figma.createVector\(\)/); assert.match(script, /stroked-path-native-size-mismatch/);
  assert.match(script, /horizontal: 'SCALE', vertical: 'SCALE'/); assert.match(script, /if \(spec.strokeViewport\) node.layoutMode = 'NONE'/);
  const branchStart = script.indexOf("    if (spec.shape.kind === 'stroked-path') {"), branchEnd = script.indexOf('node.resize(spec.shape.width, spec.shape.height);', branchStart) + 'node.resize(spec.shape.width, spec.shape.height);'.length;
  const branch = script.slice(branchStart, branchEnd);
  for (const observed of [10, 10.01]) {
    let resized = false;
    const node = { id: 'probe:vector', width: observed, height: 8, resize: () => { resized = true; } };
    const run = () => vm.runInNewContext(branch, { node, spec: { shape: shape() }, Math });
    if (observed === 10) run(); else assert.throws(run, /stroked-path-native-size-mismatch/);
    assert.equal(resized, false);
  }
});

test('both React consumers render the original geometry and keep stroke weight through nonuniform resizing', async () => {
  const browser = await chromium.launch();
  try {
    // Only SVG's four ASCII whitespace separators are admitted. JavaScript's
    // broader \s also accepted NBSP/vertical tab, which render an empty path.
    const grammarPage = await browser.newPage();
    try {
      for (const separator of [' ', '\t', '\r', '\n']) {
        const geometry = shape(); geometry.strokePath.data = `M0${separator}0L5${separator}8L10${separator}2`;
        await grammarPage.setContent(strokedPathSvg(geometry));
        const box = await grammarPage.locator('path').evaluate(node => {
          const b = (node as SVGPathElement).getBBox(); return [b.x, b.y, b.width, b.height];
        });
        assert.deepEqual(box, [0, 0, 10, 8]);
      }
    } finally { await grammarPage.close(); }
    for (const surface of ['module', 'inline']) {
      const c = contract(), contracts = new Map([[c.id, c]]), icons = new Map<string, string>();
      const out = surface === 'module' ? emitReact(c, { contracts, icons, tokens: new Set() }) : { ...emitReactInline(c, { contracts, icons, tokens }), css: '' };
      const page = await browser.newPage();
      try {
        const render = await mountGenerated(page, c.name, out.tsx, out.css);
        for (const tone of ['cool', 'warm']) {
          await render({ tone });
          for (const [width, height] of [[20, 16], [40, 24], [10, 32]]) {
            const result = await page.locator('#root path').evaluate((p, size) => {
              const path = p as SVGPathElement, viewport = path.closest('svg')!.parentElement!.parentElement!;
              viewport.style.width = `${size[0]}px`; viewport.style.height = `${size[1]}px`;
              const b = path.getBoundingClientRect(), host = viewport.getBoundingClientRect(), s = getComputedStyle(path);
              return { x: b.x - host.x, y: b.y - host.y, width: b.width, height: b.height, stroke: s.stroke, weight: s.strokeWidth, effect: s.vectorEffect, fill: s.fill };
            }, [width, height]);
            assert.deepEqual([result.x, result.y, result.width, result.height].map(Math.fround), [2.375 * width! / 20, 3.125 * height! / 16, 10 * width! / 20, 8 * height! / 16].map(Math.fround), surface);
            assert.equal(result.weight, tone === 'cool' ? '1.25px' : '2px');
            assert.equal(result.stroke, tone === 'cool' ? 'rgb(51, 68, 85)' : 'rgb(170, 34, 0)');
            assert.equal(result.effect, 'non-scaling-stroke'); assert.equal(result.fill, 'none');
          }
        }
      } finally { await page.close(); }
    }
  } finally { await browser.close(); }
});

test('zero-height vector paths retain stretch offsets, width and paint in both React consumers',async()=>{
 const observed = JSON.parse(readFileSync(new URL('../extract/figma/fixtures/zero-height-native.json', import.meta.url), 'utf8'));
 const c=contract();parent(c).literals={width:'50px',height:'12px'};
 leaf(c).shape={kind:'stroked-path',width:40,height:0,strokePath:{data:'M0 0L10 0L30 0L40 0',cap:'ROUND',join:'MITER',miterLimit:4,viewport:{width:50,height:12,x:3,y:6},constraints:{horizontal:'STRETCH',vertical:'STRETCH'}}};
 delete leaf(c).literalsByProp;leaf(c).literals={'border-color':'#6750a4','border-width':'4px'};
 assert(ContractSchema.safeParse(c).success);assert.deepEqual(errorsOf(c),[]);
 const contracts=new Map([[c.id,c]]),icons=new Map<string,string>();
 const native=createFigmaEngine({tokens,icons}).compileComponentData(c,contracts);assert(native.variants.length>0);
 const specs:any[]=[];const walk=(s:any)=>{if(s.shape?.kind==='stroked-path')specs.push(s);for(const n of s.children??[])walk(n);};for(const v of native.variants)walk(v.spec);
 assert(specs.every(s=>s.shape.height===0&&s.shape.strokePath.constraints.horizontal==='STRETCH'));
 for (const row of observed.rows) assert.deepEqual(specs[0].shape, row.before, 'compiled shape matches live canonical readback');
 const script=createFigmaEngine({tokens,icons}).buildComponentScript(c,contracts);
 const start=script.indexOf("if (childSpec.shape && childSpec.shape.kind === 'stroked-path')"),end=script.indexOf('\n  try {',start);
 assert(start>0&&end>start);
 const place=new Function('parent','childNode','childSpec',script.slice(start,end));
 const placed:any={};place({id:'host',layoutMode:'NONE',width:50,height:12},placed,specs[0]);
 assert.deepEqual(placed,{constraints:{horizontal:'STRETCH',vertical:'STRETCH'},x:3,y:6});
 assert.throws(()=>place({id:'host',layoutMode:'NONE',width:49,height:12},{},specs[0]),/parent-basis-mismatch/);

 const browser=await chromium.launch();try{for(const inline of [false,true]){
  const code=inline?{...emitReactInline(c,{contracts,icons,tokens}),css:''}:emitReact(c,{contracts,icons,tokens:new Set()});
  const page=await browser.newPage();try{const render=await mountGenerated(page,c.name,code.tsx,code.css);await render({});
   for(const observation of observed.rows){
    const [width,height] = observation.size;
    const result=await page.locator('#root path').evaluate((node,size)=>{
     const host=document.querySelector('#root > * > *') as HTMLElement;host.style.width=size[0]+'px';host.style.height=size[1]+'px';
     const b=node.getBoundingClientRect(),h=host.getBoundingClientRect(),style=getComputedStyle(node);
     return {x:b.x-h.x,y:b.y-h.y,width:b.width,height:b.height,weight:style.strokeWidth,stroke:style.stroke};
    },[width!,height!]);
    assert.deepEqual(result,{...observation.bounds,weight:observation.paint.strokeWeight+'px',stroke:'rgb(103, 80, 164)'},String(inline));
    assert.equal(observation.after.width, result.width);
    assert.equal(observation.after.height, result.height);
    const viewport=await page.locator('#root > * > * > span > svg').evaluate(node=>{
     const r=node.getBoundingClientRect();return [r.width,r.height];
    });
    assert.deepEqual(viewport,[width,height],'the graphic owns its complete source viewport');
   }
  }finally{await page.close();}
 }}finally{await browser.close();}
 const node={...nativeNode(),width:40,height:0,relativeTransform:[[1,0,3],[0,1,6]],strokeJoin:'MITER',strokeWeight:4,
  vectorPaths:[{data:'M0 0L10 0L30 0L40 0',windingRule:'NONE'}],constraints:{horizontal:'STRETCH',vertical:'STRETCH'}};
 const read=reader.shape(node,{...nativeParent(),width:50,height:12});assert.deepEqual(JSON.parse(JSON.stringify(read)),leaf(c).shape);
 assert.equal(reader.shape({...node,height:-1},{...nativeParent(),width:50,height:12}),null);
 assert.ok(strokedPathGeometryIssue({...leaf(c).shape!,height:1}));
 assert.equal(ContractSchema.safeParse({...c,anatomy:{root:{parts:{bad:{shape:{kind:'rect',width:40,height:0}}}}}}).success,false);
});


test('static stroked parent aspect lock must exactly match its fixed shared viewport',()=>{
 for(const value of ['20 / 16','5 / 4','1.25','1.25 / 1']){
  const c=contract();parent(c).declared!['aspect-ratio']=value;
  assert.deepEqual(errorsOf(c),[],value);
 }
 const conditional=(c:Contract)=>{
  c.props.push({...structuredClone(c.props[0]),name:'other',bindings:{code:{prop:'other'},figma:{kind:'VARIANT',property:'Other',values:{cool:'Cool',warm:'Warm'}}}});
  parent(c).tokensByCombination=[{props:['tone','other'],rows:[{values:['warm','warm'],tokens:{'aspect-ratio':'{ratio}'}}]}];
 };
 const mutations:Array<(c:Contract)=>void>=[
  c=>{parent(c).declared!['aspect-ratio']='4 / 5';},
  c=>{parent(c).declared!['aspect-ratio']='0 / 16';},
  c=>{parent(c).declared!['aspect-ratio']='20 / 0';},
  c=>{parent(c).declared!['aspect-ratio']='-20 / -16';},
  c=>{parent(c).declared!['aspect-ratio']='Infinity';},
  c=>{parent(c).declared!['aspect-ratio']='9'.repeat(400);},
  c=>{parent(c).declared!['aspect-ratio']='calc(5 / 4)';},
  c=>{parent(c).declared!['aspect-ratio']='auto 5 / 4';},
  c=>{parent(c).tokens={'aspect-ratio':'{ratio}'};},
  c=>{parent(c).stylesWhen=[{prop:'tone',equals:'warm',styles:{'aspect-ratio':'5 / 4'}}];},
  c=>{parent(c).declaredStates={hover:{'aspect-ratio':'5 / 4'}};},
  c=>{conditional(c);},
  c=>{parent(c).declared!['aspect-ratio']='5 / 4';conditional(c);},
  c=>{parent(c).declared!['aspect-ratio']='5 / 4';parent(c).literals!['aspect-ratio']='5 / 4';},
  c=>{parent(c).declared!['aspect-ratio']='5 / 4';parent(c).declared!.fill='none';},
  c=>{parent(c).declared!['aspect-ratio']='5 / 4';parent(c).declared!['overflow-x']='hidden';parent(c).declared!['overflow-y']='visible';},
  c=>{parent(c).declared!['aspect-ratio']='5 / 4';parent(c).stylesWhen=[{prop:'tone',equals:'warm',styles:{width:'24px'}}];},
  c=>{parent(c).declared!['aspect-ratio']='5 / 4';const other=structuredClone(leaf(c));other.shape!.strokePath!.viewport.width=21;parent(c).parts!.other=other;},
 ];
 for(const mutate of mutations){const c=contract();mutate(c);assert(errorsOf(c).some(e=>e.includes('stroked-path-parent')),String(mutate));}
});
test('matching parent aspect ratio retains existing native dimension and centerline checks',()=>{
 const c=contract();parent(c).declared!['aspect-ratio']='5 / 4';
 const engine=createFigmaEngine({tokens,icons:new Map()});assert.doesNotThrow(()=>engine.buildComponentScript(c,new Map([[c.id,c]])));
 const wrong=structuredClone(c);parent(wrong).literals!.width='21px';assert.throws(()=>engine.buildComponentScript(wrong,new Map([[wrong.id,wrong]])),/stroked-path-parent-basis-mismatch/);
 const invalid=structuredClone(c);parent(invalid).literals!.width='100%';assert(errorsOf(invalid).some(e=>e.includes('stroked-path-parent-dimension-unsupported')));
 const changed=structuredClone(c);leaf(changed).shape!.strokePath!.data='M0 0L10 9';assert(errorsOf(changed).some(e=>e.includes('stroked-path-bounds-mismatch')));
});

test('vertical centerlines retain zero width, SCALE placement and native paint in both React consumers',async()=>{
 const c=contract();parent(c).literals={width:'24px',height:'24px'};
 const vertical={kind:'stroked-path' as const,width:0,height:18,strokePath:{data:'M0 0L0 18',cap:'ROUND' as const,join:'MITER' as const,miterLimit:4,viewport:{width:24,height:24,x:12,y:3}}};
 leaf(c).shape=vertical;delete leaf(c).literalsByProp;leaf(c).literals={'border-color':'#334455','border-width':'2px'};
 assert(ContractSchema.safeParse(c).success);assert.deepEqual(errorsOf(c),[]);
 const node={...nativeNode(),width:0,height:18,strokeJoin:'MITER',relativeTransform:[[1,0,12],[0,1,3]],vectorPaths:[{data:'M0 0L0 18',windingRule:'NONE'}]};
 const p={...nativeParent(),width:24,height:24};
 assert.deepEqual(JSON.parse(JSON.stringify(reader.shape(node,p))),vertical);
 for(const patch of [{width:-1},{height:0},{constraints:{horizontal:'MIN',vertical:'MIN'}},{constraints:{horizontal:'STRETCH',vertical:'STRETCH'}}])assert.equal(reader.shape({...node,...patch},p),null);
 for(const patch of [{strokePath:{...vertical.strokePath,data:'M0 0L1e-50 18'}},{height:0},{width:-1},{strokePath:{...vertical.strokePath,data:'M1 0L1 18'}},{strokePath:{...vertical.strokePath,constraints:{horizontal:'MIN',vertical:'MIN'}}}])assert(strokedPathGeometryIssue({...vertical,...patch} as any));
 for(const kind of ['rect','ellipse','path'])assert(!ContractSchema.safeParse({...c,anatomy:{root:{parts:{bad:{shape:{kind,width:0,height:18}}}}}}).success);
 const contracts=new Map([[c.id,c]]),icons=new Map<string,string>(),engine=createFigmaEngine({tokens,icons});
 const native=engine.compileComponentData(c,contracts);const specs:any[]=[];const visit=(s:any)=>{if(s.shape)specs.push(s.shape);for(const child of s.children??[])visit(child);};for(const v of native.variants)visit(v.spec);
 assert(specs.length>0);for(const s of specs)assert.deepEqual(s,{...vertical,strokePath:{...vertical.strokePath,data:'M 0 0 L 0 18'}});
 const browser=await chromium.launch();try{for(const inline of [false,true])for(const dpr of [1,2]){
  const code=inline?{...emitReactInline(c,{contracts,icons,tokens}),css:''}:emitReact(c,{contracts,icons,tokens:new Set()});
  const page=await browser.newPage({deviceScaleFactor:dpr});try{const render=await mountGenerated(page,c.name,code.tsx,code.css);await render({});
   for(const size of [24,48]){const observed=await page.locator('#root path').evaluate((path,size)=>{
    const host=document.querySelector('#root > * > *') as HTMLElement;host.style.width=size+'px';host.style.height=size+'px';const b=path.getBoundingClientRect(),h=host.getBoundingClientRect(),s=getComputedStyle(path);
    return {x:b.x-h.x,y:b.y-h.y,width:b.width,height:b.height,weight:s.strokeWidth,color:s.stroke,cap:s.strokeLinecap};
   },size);assert.deepEqual(observed,{x:size/2,y:size/8,width:0,height:size*3/4,weight:'2px',color:'rgb(51, 68, 85)',cap:'round'});}
  }finally{await page.close();}
 }}finally{await browser.close();}
});
