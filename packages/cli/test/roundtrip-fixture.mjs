import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { resolve, join } from "node:path";
import { hash, canonical } from "../src/roundtrip/surface.mjs";
import { seal } from "../src/roundtrip/model.mjs";
import { planWriteback } from "../src/roundtrip/plan.mjs";

export function fixture(t) {
  const base = resolve(process.cwd().endsWith("/packages/cli") ? "../../private" : "private", "roundtrip-tests");
  mkdirSync(base, { recursive: true });
  const dir = mkdtempSync(join(base, "writeback-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const save = (p, value) => writeFileSync(join(dir, p), typeof value === "string" ? value : canonical(value));
  const read = (p) => readFileSync(join(dir, p), "utf8");
  save("tokens.json", '{\n  "primitive": "#123456", "semantic": "{primitive}", "component": "{semantic}"\n}\n');
  save("source.tsx", "authored behavior");
  const tokens = {};
  for (const [i, id] of ["primitive", "semantic", "component"].entries()) {
    tokens[id] = {
      id,
      type: "color",
      tier: id,
      css: "--" + id,
      ...(i ? { alias: i === 1 ? "primitive" : "semantic" } : { value: "#123456" }),
      source: { file: "tokens.json", path: [id], sha256: hash(read("tokens.json")) },
    };
  }
  const source = { path: "source.tsx", sha256: hash(read("source.tsx")) };
  const B = seal({
    contract: "system-aware/0.1",
    root: "parent",
    system: { id: "test", version: "1", tokens },
    components: {
      glyph: { id: "glyph", source, requires: [] },
      parent: {
        id: "parent",
        source,
        requires: [],
        instances: { icon: { component: "glyph", colorToken: "component" } },
      },
    },
  });
  B.components.parent.requires = [{ id: "glyph", revision: B.components.glyph.revision }];
  seal(B);
  const before = {
    tokens: Object.fromEntries(
      Object.entries(tokens).map(([id, token]) => [
        id,
        {
          id,
          ...(token.alias ? { alias: token.alias } : { value: token.value }),
          codeSyntax: { WEB: "var(--" + id + ")" },
        },
      ]),
    ),
    variants: [
      {
        parts: { root: { styles: { fill: "#123456", padding: [0, 0, 0, 0] }, tokens: { fill: "component" } } },
        instances: { icon: { main: "glyph-id", colorToken: "component", vectors: [{ color: "#123456" }] } },
      },
    ],
  };
  const after = structuredClone(before);
  after.tokens.primitive.value = after.variants[0].parts.root.styles.fill = "#abcdef";
  after.variants[0].instances.icon.vectors[0].color = "#abcdef";
  const policy = {
    version: 1,
    system: "test",
    root: dir,
    contractSha256: hash(B),
    nativeBaselineSha256: hash(before),
    tokens: Object.values(tokens).map((token) => ({ id: token.id, file: token.source.file, path: token.source.path })),
    guards: ["tokens.json", "source.tsx"],
    inputs: [],
  };
  return { dir, B, before, after, policy, save, read };
}

export function authoredFixture(t) {
  const f = fixture(t);
  const declaration = { id: 'fixture.control', name: 'Control', version: '1.0.0', status: 'draft', description: 'Native control',
    semantics: { element: 'label' }, states: [],
    props: [{ name: 'state', type: { enum: ['off', 'on'] }, default: 'off', bindings: {
      figma: { kind: 'VARIANT', property: 'State', values: { off: 'Off', on: 'On' } }, code: { prop: 'checkedState' } } },
    { name: 'caption', type: 'text', default: 'Caption', required: true, bindings: { figma: { kind: 'TEXT', property: 'Caption' }, code: { prop: 'label' } } }],
    events: [{ name: 'flip', trigger: 'input', bindings: { code: { prop: 'onFlip' } }, toggles: { prop: 'state', between: ['off', 'on'], aria: 'checked' } }],
    anatomy: { root: { parts: { box: { parts: { input: { element: 'input', attrs: { type: 'checkbox' } } } }, caption: { content: { prop: 'label' } } } } },
    bindings: { code: { anchors: { importPath: './Control', export: 'Control' } }, figma: { anchors: { fileKey: null, componentSetKey: null } } } };
  f.save('behavior.json', declaration); f.save('font.woff2', 'font input');
  const styles = Object.fromEntries(Object.entries({ layout: 'row', gap: 0, padding: [0, 0, 0, 0], radius: 0, clip: false,
    width: 16, height: 16, opacity: 1, visible: true, 'width-sizing': 'fixed', 'height-sizing': 'fixed', fill: null,
    'align-main': 'start', 'align-cross': 'start', 'stroke-in-layout': false }).map(([k, value]) => [k, { base: { value } }]));
  const appearance = { contract: '0.3', component: { name: 'DifferentDisplayName' },
    axes: [{ name: 'State', prop: 'checkedState', default: 'off', values: [{ figma: 'Off', code: 'off' }, { figma: 'On', code: 'on' }] }],
    props: [{ name: 'Caption', figma: 'Caption', prop: 'label', type: 'text', default: 'Caption' }],
    variants: ['off', 'on'].map(key => ({ key, axes: { State: key === 'off' ? 'Off' : 'On' }, props: { checkedState: key } })),
    parts: { root: { kind: 'frame', element: 'label', parent: null, order: 0, styles, binds: {} }, box: { kind: 'frame', parent: 'root', order: 0, styles, binds: {} },
      caption: { kind: 'text', parent: 'root', order: 1, binds: { text: 'Caption' }, styles: { ...styles, ...Object.fromEntries(Object.entries({ text: 'Caption', color: '#123456',
        'font-family': 'Inter', 'font-style': 'Regular', 'font-size': 14, 'line-height': 20, 'letter-spacing': 0, 'text-align': 'left', 'text-case': 'original', 'text-decoration': 'none' }).map(([k, value]) => [k, { base: { value } }])) } } } };
  const P = { version: 1, system: { id: 'test', mode: 'Light' }, component: { id: 'different-id', name: 'DifferentDisplayName', export: 'Control', behaviorContract: 'behavior.json' },
    source: 'source.tsx', appearance, tokens: {}, dependencies: {}, instances: {}, capture: { font: { file: 'font.woff2', family: 'Inter' } }, figma: {} };
  return { ...f, P, declaration };
}

export function sessionFixture(t) {
  const f = fixture(t);
  f.B.components.parent.appearance = {
    contract: "0.3",
    component: { name: "Test", slug: "test" },
    axes: [],
    props: [],
    variants: [{ key: "default", axes: {} }],
    parts: {
      root: { kind: "frame", parent: null, order: 0, styles: { layout: { base: { value: "row", token: null } } } },
    },
  };
  seal(f.B);
  f.policy.contractSha256 = hash(f.B);
  const plan = planWriteback(f.B, f.before, f.after, f.policy);
  const state = {
    version: 1,
    root: f.dir,
    profile: {
      system: { id: "test" },
      component: { id: "parent" },
      source: "source.tsx",
      dependencies: {},
      capture: { generated: ["generated.css"] },
      tokens: {},
      figma: { fileKey: "test-file", page: "Test", prefix: "Test" },
    },
    stage: "reviewed",
    native: f.before,
    reviewed: f.after,
    policy: f.policy,
    inputs: [],
    bundle: f.B,
  };
  f.save("generated.css", "original generated");
  f.save("bundle.json", f.B);
  f.save("plan.json", plan);
  f.save("session.json", state);
  f.save("figma.js", "pending program");
  const captureSource = async (_P, _root, out) => {
    mkdirSync(out, { recursive: true });
    writeFileSync(join(out, "source-inputs.json"), "[]");
    const next = structuredClone(f.B);
    next.system.tokens.primitive.value = "#abcdef";
    return seal(next);
  };
  return { ...f, state, plan, captureSource, args: ["apply", "--session", f.dir, "--digest", plan.digest] };
}
