import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileHash } from "../src/roundtrip/files.mjs";
import { capture, observe } from "../src/roundtrip/capture.mjs";
import { canonical, values, hash } from "../src/roundtrip/surface.mjs";
import { runRoundtrip } from "../src/roundtrip/index.mjs";
import { fixture, sessionFixture } from "./roundtrip-fixture.mjs";
import { chromium } from "playwright-core";

for (const action of ["accept", "apply", "refresh"]) {
  test(`${action} refuses changed binary inputs before capture or writeback`, async (t) => {
    const f = sessionFixture(t),
      file = join(f.dir, "font.woff2");
    writeFileSync(file, Buffer.from([0, 255, 0, 65]));
    f.state.inputs = [{ file, sha256: fileHash(file) }];
    f.state.stage = {
      accept: "awaiting-figma",
      apply: "reviewed",
      refresh: "ready",
    }[action];
    f.save("session.json", f.state);
    f.save("snapshot.json", f.before);
    const before = {
      state: f.read("session.json"),
      tokens: f.read("tokens.json"),
    };
    writeFileSync(file, Buffer.from([0, 254, 0, 65]));
    await assert.rejects(
      runRoundtrip(
        [
          action,
          "--session",
          f.dir,
          "--digest",
          f.plan.digest,
          "--snapshot",
          join(f.dir, "snapshot.json"),
        ],
        {
          reader: {},
          captureSource: () => assert.fail("capture must not run"),
          log: () => {},
        },
      ),
      /(?:input|source) changed/,
    );
    assert.equal(f.read("session.json"), before.state);
    assert.equal(f.read("tokens.json"), before.tokens);
  });
}

test("capture inventories and sessions survive profile serialization byte-identically", async (t) => {
  const f = fixture(t);
  f.save(
    "source.tsx",
    'import {caption} from "./helper"; export const Control=()=><button>{caption}</button>;',
  );
  f.save("helper.ts", 'export const caption="Control";');
  for (const file of ["story.tsx", "style.css", "font.woff2"])
    f.save(file, "input");
  for (const [id, file, value] of [
    ["z", "z.json", "#123456"],
    ["m", "m.json", "{z}"],
    ["a", "a.json", "{m}"],
  ])
    f.save(file, { [id]: { $type: "color", $value: value } });
  const P = {
    version: 1,
    system: { id: "test", mode: "Light" },
    component: { id: "control", export: "Control" },
    source: "source.tsx",
    story: "story.tsx",
    stylesheet: "style.css",
    tokens: {
      z: { file: "z.json", tier: "primitive" },
      m: { file: "m.json", tier: "semantic" },
      a: { file: "a.json", tier: "component" },
    },
    dependencies: {},
    instances: {},
    appearance: {
      component: { name: "Control", slug: "control" },
      axes: [],
      props: [],
      variants: [{ key: "default", axes: {} }],
      parts: {
        root: {
          kind: "frame",
          selector: "button",
          parent: null,
          order: 0,
          binds: {},
          bindings: { fill: "a" },
        },
      },
    },
    capture: {
      font: { file: "font.woff2", family: "Test" },
      inputs: ["z.json", "helper.ts"],
      props: { z: false, a: 0 },
    },
    figma: { fileKey: "test", page: "Test", prefix: "Test" },
  };
  const observed = {
    key: "default",
    axes: {},
    parts: {
      root: {
        styles: { layout: "row", fill: "#123456" },
        tokens: { fill: "a" },
      },
    },
    assets: {},
  };
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const rendered = [];
  const noop = async () => {},
    reader = {
      PAGE: { clock: "2026-01-01", randomSeed: 1 },
      pinnedBrowser: async () => ({
        environment: { test: true },
        stop: () => {},
        browser: {
          close: noop,
          newContext: async () => ({
            newPage: async () => ({
              clock: { setFixedTime: noop },
              setContent: async html => {
                await page.setContent(html);
                await page.getByRole('button', { name: 'Control', exact: true }).waitFor();
                assert.deepEqual(errors, []);
                rendered.push(await page.locator('#subject').innerHTML());
              },
              addScriptTag: noop,
              waitForTimeout: noop,
              locator: () => ({ screenshot: noop }),
              evaluate: async (fn) =>
                fn === observe ? structuredClone(observed) : undefined,
            }),
          }),
        },
      }),
    };
  f.save('tsconfig.json', { compilerOptions: { jsx: 'react', jsxFactory: 'missingFactory' } });
  const out = join(f.dir, "capture"),
    B = await capture(P, f.dir, out, reader),
    first = readFileSync(join(out, "source-inputs.json"), "utf8");
  const html = f.read('capture/preview.html');
  assert.equal(B.components[B.root].appearance.sources.code.previewSha256, hash(html));
  f.save('tsconfig.json', { compilerOptions: { jsx: 'react-jsx', jsxImportSource: 'missing-runtime' } });
  const again = await capture(JSON.parse(canonical(P)), f.dir, out, reader);
  assert.equal(f.read('capture/preview.html'), html);
  assert.deepEqual(rendered, ['<button>Control</button>', '<button>Control</button>']);
  assert.equal(readFileSync(join(out, "source-inputs.json"), "utf8"), first);
  assert.equal(canonical(again), canonical(B));
  const inputs = JSON.parse(first);
  assert.equal(new Set(inputs.map((x) => x.file)).size, inputs.length);
  for (const file of [
    "source.tsx",
    "helper.ts",
    "story.tsx",
    "style.css",
    "font.woff2",
    "z.json",
    "m.json",
    "a.json",
  ])
    assert(inputs.some((x) => x.file === join(f.dir, file)));
  assert(inputs.some((x) => x.file.includes("/react-dom/")));
  for (const x of inputs) assert.equal(x.sha256, fileHash(x.file));
  f.save("profile.json", JSON.stringify(P));
  const dir = join(f.dir, "session"),
    options = { reader, log: () => {} };
  await runRoundtrip(
    [
      "start",
      "--profile",
      join(f.dir, "profile.json"),
      "--root",
      f.dir,
      "--out",
      dir,
    ],
    options,
  );
  const native = {
    parent: { component: "control", id: "set" },
    components: {},
    tokens: Object.fromEntries(
      Object.entries(B.system.tokens).map(([id, t]) => [
        id,
        {
          id,
          ...(t.alias ? { alias: t.alias } : { value: t.value }),
          codeSyntax: { WEB: "var(" + t.css + ")" },
        },
      ]),
    ),
    variants: [
      {
        key: "default",
        axes: {},
        parts: {
          root: {
            styles: Object.fromEntries(
              Object.entries(
                values(B.components.control.appearance.parts.root, {}),
              ).map(([k, c]) => [k, c.value]),
            ),
            tokens: { fill: "a" },
          },
        },
        instances: {},
      },
    ],
  };
  f.save("native.json", native);
  const accept = [
    "accept",
    "--session",
    dir,
    "--snapshot",
    join(f.dir, "native.json"),
  ];
  await runRoundtrip(accept, options);
  const before = readFileSync(join(dir, "session.json"), "utf8");
  await runRoundtrip(["refresh", "--session", dir], options);
  await runRoundtrip(accept, options);
  assert.equal(readFileSync(join(dir, "session.json"), "utf8"), before);
});
