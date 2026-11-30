import test from "node:test";
import assert from "node:assert/strict";
import { join, resolve } from "node:path";
import { mkdirSync, readFileSync } from "node:fs";
import { hash } from "../src/roundtrip/surface.mjs";
import { capture, observe } from "../src/roundtrip/capture.mjs";
import { fixture as sourceFixture } from "./roundtrip-fixture.mjs";

test("a later build failure retains the hash of earlier generated output", async (t) => {
  const f = sourceFixture(t),
    dir = f.policy.root;
  for (const file of ["story.tsx", "style.css", "font.woff2"]) f.save(file, "test input");
  f.save("generated.css", "before");
  const P = {
    version: 1,
    system: { id: "test" },
    component: { id: "parent", export: "Comp" },
    source: "source.tsx",
    story: "story.tsx",
    stylesheet: "style.css",
    appearance: { variants: [{ key: "default" }] },
    tokens: {},
    dependencies: {},
    instances: {},
    figma: {},
    capture: {
      font: { family: "Test", file: "font.woff2" },
      generated: ["generated.css"],
      build: [
        { command: process.execPath, args: ["-e", "require('node:fs').writeFileSync('generated.css','built')"] },
        { command: process.execPath, args: ["-e", "process.exit(1)"] },
      ],
    },
  };
  const observed = [];
  await assert.rejects(
    capture(P, dir, join(dir, "capture"), {}, { onGenerated: (file, sha256) => observed.push({ file, sha256 }) }),
    /Command failed/,
  );
  assert.deepEqual(observed, [{ file: join(dir, "generated.css"), sha256: hash("built") }]);
});

test('capture is independent of caller cwd and guards imported inputs outside the source root', async (t) => {
  const f = sourceFixture(t), root = join(f.dir, 'project'), caller = join(f.dir, 'caller'), original = process.cwd();
  mkdirSync(root); mkdirSync(caller);
  f.save('shared.js', 'export const label = "Shared label";');
  f.save('project/source.tsx', 'import {label} from "../shared.js"; export function Comp(){return <button>{label}</button>}');
  for (const file of ['story.tsx', 'style.css', 'font.woff2']) f.save('project/' + file, 'fixture');
  const P = { version: 1, system: { id: 'test' }, component: { id: 'parent', export: 'Comp' }, source: 'source.tsx',
    story: 'story.tsx', stylesheet: 'style.css', tokens: {}, dependencies: {}, instances: {}, figma: {},
    appearance: { component: { name: 'Test' }, axes: [], props: [], variants: [{ key: 'default', axes: {} }],
      parts: { root: { kind: 'frame', parent: null, order: 0, selector: 'button', element: 'button', binds: {} } } },
    capture: { font: { family: 'Test', file: 'font.woff2' } } };
  let mutate = false;
  const page = { clock: { setFixedTime() {} }, setContent() { if (mutate) f.save('shared.js', 'export const label = "Changed";'); },
    addScriptTag() {}, waitForTimeout() {}, locator: () => ({ screenshot() {} }),
    evaluate: (fn, value) => fn === observe ? { key: value.variant.key, axes: value.variant.axes,
      parts: { root: { styles: { layout: 'row', width: 10, height: 10 }, tokens: {} } }, assets: {} } : undefined };
  const reader = { PAGE: { randomSeed: 1, clock: '2026-01-01' }, pinnedBrowser: async () => ({ environment: { fixture: true },
    browser: { newContext: async () => ({ newPage: async () => page }), close() {} }, stop() {} }) };
  const first = join(f.dir, 'first'), second = join(f.dir, 'second');
  try {
    process.chdir(f.dir); await capture(P, root, first, reader);
    process.chdir(caller); await capture(P, root, second, reader);
    for (const file of ['preview.html', 'bundle.json', 'capture.json', 'build-inputs.json', 'source-inputs.json'])
      assert.ok(readFileSync(join(first, file)).equals(readFileSync(join(second, file))), file + ' changed with caller cwd');
    const inputs = JSON.parse(readFileSync(join(second, 'source-inputs.json')));
    assert(inputs.some(i => i.file === join(f.dir, 'shared.js')));
    for (const i of inputs) assert.equal(i.sha256, hash(readFileSync(i.file, 'utf8')));
    const built = JSON.parse(readFileSync(join(second, 'build-inputs.json'))).filter(file => file !== '<stdin>');
    for (const file of built) assert(inputs.some(i => i.file === resolve(root, file)), 'missing imported input: ' + file);
    mutate = true;
    await assert.rejects(capture(P, root, join(f.dir, 'mutated'), reader), /source changed during capture: .*shared\.js/);
  } finally { process.chdir(original); }
});
