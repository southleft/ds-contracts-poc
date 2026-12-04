import test from "node:test";
import assert from "node:assert/strict";
import { inspectProfile } from "../src/roundtrip/profile.mjs";
import { observe } from "../src/roundtrip/capture.mjs";
import { sourceComparisons, contractFromCapture } from "../src/roundtrip/surface.mjs";
import { fixture } from "./roundtrip-fixture.mjs";
import { verifyProjection } from "../src/roundtrip/projection.mjs";
function profile(t) {
  const f = fixture(t);
  f.save("font.woff2", "font input");
  f.save("tokens.json", {
    $type: "color",
    primitive: { $value: "#123456" },
    semantic: { $value: "{primitive}" },
    first: { $value: "{semantic}" },
    second: { $value: "{semantic}" },
  });
  const P = {
    version: 1,
    system: { id: "probe" },
    component: { id: "parent", name: "Control", export: "Control" },
    source: "source.tsx",
    tokens: Object.fromEntries(
      ["primitive", "semantic", "first", "second"].map((id) => [
        id,
        { file: "tokens.json", tier: ["first", "second"].includes(id) ? "component" : id },
      ]),
    ),
    dependencies: { glyph: { name: "Glyph", source: "source.tsx", selector: "svg" } },
    instances: { icon: { component: "glyph", colorToken: "first" } },
    capture: { font: { family: "Test", file: "font.woff2" } },
    figma: {},
    appearance: {
      variants: [
        { key: "off", axes: { State: "off" } },
        { key: "on", axes: { State: "on" } },
      ],
      parts: {
        root: {
          kind: "frame",
          parent: null,
          selector: "root",
          sizing: ["fixed", "fixed"],
          bindings: { fill: "first" },
          bindingVariants: [{ axes: { State: "on" }, bindings: { fill: "second" } }],
        },
        icon: {
          kind: "frame",
          parent: "root",
          selector: "icon",
          sizing: ["fixed", "fixed"],
          presentWhen: [{ State: "on" }],
        },
      },
    },
  };
  return { ...f, P };
}
test("conditional aliases retain their distinct identity even when their values match", (t) => {
  const { P, policy } = profile(t),
    B = inspectProfile(P, policy.root);
  assert.equal(B.system.tokens.first.alias, "semantic");
  assert.equal(B.system.tokens.second.alias, "semantic");
  const previous = { document: globalThis.document, getComputedStyle: globalThis.getComputedStyle };
  t.after(() => Object.assign(globalThis, previous));
  const svg = {
    tagName: "svg",
    getAttribute: () => "0 0 10 10",
    cloneNode: () => ({ setAttribute() {}, outerHTML: "<svg/>" }),
  };
  const node = {
    textContent: "",
    getBoundingClientRect: () => ({ width: 10, height: 10 }),
    querySelector: () => svg,
  };
  let active = false,
    duplicates = [svg, svg];
  globalThis.document = {
    querySelectorAll: (s) => (s === "root" || active ? (s === "svg" ? duplicates : [node]) : []),
    querySelector: () => node,
  };
  globalThis.getComputedStyle = () =>
    new Proxy(
      {
        display: "flex",
        opacity: "1",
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
        backgroundColor: "rgb(18, 52, 86)",
      },
      { get: (o, k) => o[k] ?? "0" },
    );
  const off = observe({ P, variant: P.appearance.variants[0] });
  assert.equal(off.parts.root.tokens.fill, "first");
  assert.deepEqual(off.parts.icon, { absent: true });
  assert.deepEqual(off.assets, {});
  active = true;
  const on = observe({ P, variant: P.appearance.variants[1] });
  assert.equal(on.parts.root.tokens.fill, "second");
  assert.equal(on.assets.glyph.svg, "<svg/>");
  duplicates = [svg, { ...svg, cloneNode: () => ({ setAttribute() {}, outerHTML: "<svg><path/></svg>" }) }];
  assert.throws(() => observe({ P, variant: P.appearance.variants[1] }), /ambiguous rendered dependency/);
  duplicates = [svg, svg];
  assert.throws(() => observe({ P, variant: P.appearance.variants[0] }), /unexpected rendered part: icon/);
  active = false;
  assert.throws(() => observe({ P, variant: P.appearance.variants[1] }), /ambiguous part: icon/);
});
test("invalid conditions, aliases and dependencies refuse before browser capture", (t) => {
  const { P, policy } = profile(t);
  for (const [change, error] of [
    [(p) => (p.appearance.parts.icon.presentWhen = [{ Typo: "on" }]), /condition matches no variant/],
    [(p) => (p.appearance.parts.icon.presentWhen = [{}]), /invalid profile condition/],
    [
      (p) =>
        p.appearance.parts.root.bindingVariants.push({ axes: { State: "on" }, bindings: { fill: "first" } }),
      /ambiguous conditional bindings/,
    ],
    [
      (p) => (p.appearance.parts.root.bindingVariants[0].bindings.fill = "missing"),
      /unsupported conditional token binding/,
    ],
    [(p) => delete p.dependencies.glyph, /missing-component-contract/],
    [
      (p) =>
        (p.appearance.parts.icon.bindingVariants = [{ axes: { State: "on" }, bindings: { fill: "first" } }]),
      /conditional bindings on optional part/,
    ],
  ]) {
    const bad = structuredClone(P);
    change(bad);
    assert.throws(() => inspectProfile(bad, policy.root), error);
  }
});
test('spin sampling requires an explicit fixed SVG wrapper', t => {
  const { P, policy } = profile(t), icon = P.appearance.parts.icon;
  Object.assign(icon, { assetContainer: true, sampleSpin: true });
  assert.doesNotThrow(() => inspectProfile(P, policy.root));
  for (const patch of [{ sampleSpin: false }, { sampleSpin: 'spin' }, { assetContainer: false }, { kind: 'text' }, { sizing: ['hug', 'fixed'] }, { textNode: true }, { leafBox: true }]) {
    const bad = structuredClone(P); Object.assign(bad.appearance.parts.icon, patch);
    assert.throws(() => inspectProfile(bad, policy.root), /invalid spin sampling declaration/);
  }
});
test("equal geometry retains variant provenance without weakening native checks", () => {
  const variants = [ { key: "off", axes: { State: "off" } }, { key: "on", axes: { State: "on" } } ];
  const profile = {
    component: { name: "Control", slug: "control" }, axes: [], props: [], variants,
    parts: {
      root: { kind: "frame", parent: null, order: 0, selector: "root", binds: {} },
      icon: { kind: "frame", parent: "root", order: 0, selector: "icon", binds: {} },
    },
  };
  const capture = {
    variants: variants.map((v, i) => ({ ...v, parts: {
      root: { styles: { layout: "row" }, tokens: {} },
      icon: {
        styles: { layout: "row", visible: !!i, width: 12, "width-sizing": "fixed" }, tokens: {},
        ...(!i ? { projection: { kind: "absent-dom", templateVariant: "on" } } : {}),
      },
    }})),
  };
  const appearance = contractFromCapture(profile, capture, { kind: "code-capture", path: "capture.json" });
  const width = appearance.parts.icon.styles.width;
  assert.equal(width.base.value, 12);
  assert.equal(width.when.length, 1);
  assert.equal(width.when[0].value, 12);
  assert.equal(width.when[0].from.projection, undefined);
  const B = { root: "control", components: { control: { appearance, instances: {} } }, system: { tokens: {} } };
  const native = {
    parent: { component: "control" }, tokens: {},
    variants: capture.variants.map(v => ({ ...v, instances: {} })),
  };
  const report = sourceComparisons(appearance, verifyProjection(B, native));
  assert.deepEqual(report.filter(c => c.part === "icon" && c.field === "width").map(c => c.result),
    ["can't compare", "match"]);
  assert(report.filter(c => c.result === "can't compare").every(c => c.code === null));
  assert(report.filter(c => c.field === "visible").every(c => c.result === "match"));
  const missing = structuredClone(native);
  delete missing.variants[0].parts.icon;
  assert.throws(() => verifyProjection(B, missing), /part inventory/);
  const changed = structuredClone(native);
  changed.variants[0].parts.icon.styles.width++;
  assert.throws(() => verifyProjection(B, changed), /native value differs/);
  appearance.parts.icon.styles["width-sizing"].base.value = "hug";
  changed.variants[0].parts.icon.styles["width-sizing"] = "hug";
  const checked = verifyProjection(B, changed);
  assert.equal(checked.filter(c => c.result === "differs").length, 1);
  assert.equal(sourceComparisons(appearance, checked).filter(c => c.result === "differs").length, 0);
});

test('conditional dependency paint preserves alias identity and rejects incomplete domains', t => {
  const {P,policy}=profile(t);P.appearance.axes=[{name:'State',values:[{figma:'off',code:false},{figma:'on',code:true}]}];
  P.instances.icon.colorByAxis={axis:'State',values:{off:'first',on:'second'}};
  const B=inspectProfile(P,policy.root);assert.equal(B.components.parent.instances.icon.colorByAxis.values.on,'second');
  for(const change of [p=>delete p.instances.icon.colorByAxis.values.off,p=>p.instances.icon.colorByAxis.values.extra='first',p=>p.instances.icon.colorByAxis.axis='Unknown',p=>p.instances.icon.colorByAxis.values.on='missing',p=>p.instances.icon.colorToken='second',p=>p.instances.icon.paint='unknown',p=>p.appearance.variants[1].axes.State='Unknown']){
    const bad=structuredClone(P);change(bad);assert.throws(()=>inspectProfile(bad,policy.root),/instance paint|profile condition matches no variant/);
  }
});

test('dependency paint projection follows the exact declared row, not equal token values',()=>{
  const variants=[{key:'off',axes:{State:'off'}},{key:'on',axes:{State:'on'}}], tokens={first:{css:'--first',value:'#123456'},second:{css:'--second',value:'#123456'}};
  const B={root:'parent',system:{tokens},components:{glyph:{revision:'r'},parent:{appearance:{variants,parts:{}},instances:{icon:{component:'glyph',colorToken:'first',colorByAxis:{axis:'State',values:{off:'first',on:'second'}}}}}}};
  const native={parent:{component:'parent'},tokens:Object.fromEntries(Object.entries(tokens).map(([id,t])=>[id,{value:t.value,codeSyntax:{WEB:'var('+t.css+')'}}])),variants:variants.map((v,i)=>({...v,parts:{},instances:{icon:{component:'glyph',revision:'r',colorToken:i?'second':'first'}}}))};
  assert.deepEqual(verifyProjection(B,native),[]);native.variants[1].instances.icon.colorToken='first';assert.throws(()=>verifyProjection(B,native),/dependency binding differs/);
});
