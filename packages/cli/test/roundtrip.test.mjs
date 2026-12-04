import test from "node:test";
import assert from "node:assert/strict";
import fs, { mkdirSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { join } from "node:path";
import { hash } from "../src/roundtrip/surface.mjs";
import { runRoundtrip } from "../src/roundtrip/index.mjs";
import { fixture, sessionFixture, authoredFixture } from "./roundtrip-fixture.mjs";
import { inspectProfile } from '../src/roundtrip/profile.mjs';
import { seal } from '../src/roundtrip/model.mjs';
import { makePlan } from '../src/roundtrip/surface.mjs';
import { policy } from '../src/roundtrip/session.mjs';
import { planWriteback } from '../src/roundtrip/plan.mjs';

test('apply and refresh recapture gap geometry and roll back unrelated source changes', async t => {
  for(const action of ['apply','refresh']) {
    const f=authoredFixture(t), original='{"$type":"dimension","gap":{"$value":"8px"}}\n';
    f.save('gap.json',original);f.P.tokens={gap:{file:'gap.json',tier:'semantic'}};
    f.P.figma={fileKey:'fixture',page:'Page 1',prefix:'Gap fixture'};
    const parts=f.P.appearance.parts;
    for(const p of Object.values(parts))p.styles=structuredClone(p.styles);
    parts.root.bindings={gap:'gap'};parts.root.styles.gap.base={value:8,token:'gap'};parts.root.styles.width.base.value=100;
    parts.caption.styles.width.base.value=76;parts.caption.styles['width-sizing'].base.value='fill';
    const B=inspectProfile(f.P,f.dir);B.components[B.root].appearance=f.P.appearance;seal(B);
    const before={tokens:{gap:{id:'gap',value:'8px'}},variants:makePlan(f.P.appearance).variants};
    const after=structuredClone(before);after.tokens.gap.value='12px';
    for(const v of after.variants){v.parts.root.styles.gap=12;v.parts.caption.styles.width=72;}
    const ownership=policy(f.P,B,before,f.dir),plan=planWriteback(B,before,after,ownership);
    const state={version:1,root:f.dir,profile:f.P,bundle:B,stage:action==='apply'?'reviewed':'ready',native:before,reviewed:after,policy:ownership,inputs:[]};
    f.save('session.json',state);f.save('bundle.json',B);f.save('plan.json',plan);
    if(action==='refresh')f.save('gap.json',original.replace('8px','12px'));
    const sourceBefore=f.read('gap.json'),sessionBefore=f.read('session.json');let wrong=true;
    const captureSource=async (_p,_r,out)=>{
      const next=structuredClone(B);next.system.tokens.gap.value='12px';
      const p=next.components[next.root].appearance.parts;p.root.styles.gap.base.value=12;p.caption.styles.width.base.value=wrong?71:72;
      seal(next);mkdirSync(out,{recursive:true});writeFileSync(join(out,'source-inputs.json'),'[]');return next;
    };
    const args=[action,'--session',f.dir,...(action==='apply'?['--digest',plan.digest]:[])];
    await assert.rejects(runRoundtrip(args,{reader:{},captureSource,log(){}}),/unsupported source style change: caption.width/);
    assert.equal(f.read('gap.json'),sourceBefore);assert.equal(f.read('session.json'),sessionBefore);
    wrong=false;assert.equal(await runRoundtrip(args,{reader:{},captureSource,log(){}}),0);
    const saved=JSON.parse(f.read('session.json'));assert.equal(saved.stage,'awaiting-figma');
    assert.equal(saved.bundle.components[B.root].appearance.parts.caption.styles.width.base.value,72);
    assert.equal(f.read('gap.json'),original.replace('8px','12px'));assert.equal(f.read('source.tsx'),'authored behavior');
  }
});

test("failed session review is recoverable and leaves ready state intact", async (t) => {
  const f = fixture(t),
    state = { version: 1, root: f.dir, profile: { figma: {} }, stage: "ready", native: f.before, policy: f.policy };
  f.save("session.json", state);
  f.save("bundle.json", f.B);
  const bad = structuredClone(f.after);
  bad.variants[0].parts.root.styles.padding[0] = 9;
  f.save("native.json", bad);
  await assert.rejects(
    runRoundtrip(["review", "--session", f.dir, "--snapshot", join(f.dir, "native.json")], { log: () => {} }),
    /unsupported-native-edit/,
  );
  assert.deepEqual(JSON.parse(f.read("session.json")), state);
  assert(!existsSync(join(f.dir, ".lock")));
  f.save("native.json", f.after);
  await runRoundtrip(["review", "--session", f.dir, "--snapshot", join(f.dir, "native.json")], { log: () => {} });
  assert.equal(JSON.parse(f.read("session.json")).stage, "reviewed");
  await runRoundtrip(["discard", "--session", f.dir], { log: () => {} });
  assert.equal(JSON.parse(f.read("session.json")).stage, "ready");
  f.save("native.json", f.before);
  await runRoundtrip(["review", "--session", f.dir, "--snapshot", join(f.dir, "native.json")], { log: () => {} });
  assert.equal(JSON.parse(f.read("session.json")).stage, "ready");
});
test("accept refuses source changed since capture and retains pending state", async (t) => {
  const f = fixture(t),
    state = {
      version: 1,
      root: f.dir,
      profile: { figma: {} },
      stage: "awaiting-figma",
      inputs: [{ file: join(f.dir, "source.tsx"), sha256: hash("authored behavior") }],
    };
  f.save("session.json", state);
  f.save("bundle.json", f.B);
  f.save("native.json", f.before);
  f.save("source.tsx", "changed");
  await assert.rejects(
    runRoundtrip(["accept", "--session", f.dir, "--snapshot", join(f.dir, "native.json")], { log: () => {} }),
    /source changed since capture/,
  );
  assert.deepEqual(JSON.parse(f.read("session.json")), state);
});
test("session lock prevents concurrent writers without removing their lock", async (t) => {
  const f = fixture(t);
  f.save("session.json", {});
  f.save(".lock", "owner");
  await assert.rejects(runRoundtrip(["status", "--session", f.dir]), /EEXIST/);
  assert.equal(f.read(".lock"), "owner");
});
test("accept reports intrinsic-size differences but refuses fixed-size changes", async (t) => {
  const f = fixture(t);
  f.B.components.parent.instances = {};
  f.B.components.parent.appearance = {
    parts: {
      root: {
        styles: Object.fromEntries(
          Object.entries({ width: 43.71875, height: 20, "width-sizing": "hug", "height-sizing": "fixed" }).map(
            ([k, value]) => [k, { base: { value, token: null } }],
          ),
        ),
      },
    },
    variants: [{ key: "default", axes: {} }],
  };
  const n = {
    parent: { component: "parent", id: "set" },
    components: {},
    tokens: f.before.tokens,
    variants: [
      {
        key: "default",
        axes: {},
        parts: {
          root: { styles: { width: 44, height: 20, "width-sizing": "hug", "height-sizing": "fixed" }, tokens: {} },
        },
        instances: {},
      },
    ],
  };
  const state = {
    version: 1,
    root: f.dir,
    profile: { figma: {}, dependencies: {}, capture: {}, source: "source.tsx" },
    stage: "awaiting-figma",
    inputs: [],
  };
  f.save("session.json", state);
  f.save("bundle.json", f.B);
  f.save("snapshot.json", n);
  let result;
  await runRoundtrip(["accept", "--session", f.dir, "--snapshot", join(f.dir, "snapshot.json")], {
    log: (v) => (result = v),
  });
  assert.equal(result.status, "synchronized-with-measurement-differences");
  assert.equal(result.differences[0].code, 43.71875);
  assert.equal(result.differences[0].figma, 44);
  assert.equal(result.differences[0].result, "differs");
  f.save("session.json", state);
  n.variants[0].parts.root.styles.height = 21;
  f.save("snapshot.json", n);
  await assert.rejects(
    runRoundtrip(["accept", "--session", f.dir, "--snapshot", join(f.dir, "snapshot.json")], { log: () => {} }),
    /native value differs: root.height/,
  );
  assert.equal(JSON.parse(f.read("session.json")).stage, "awaiting-figma");
});

test("read cannot replace a pending projection", async (t) => {
  const f = sessionFixture(t);
  f.state.stage = "awaiting-figma";
  f.save("session.json", f.state);
  await assert.rejects(runRoundtrip(["read", "--session", f.dir], { log: () => {} }), /accept the pending projection/);
  assert.equal(f.read("figma.js"), "pending program");
});
test("failed capture preserves a concurrent edit to generated CSS", async (t) => {
  const f = sessionFixture(t),
    original = f.read("tokens.json"),
    state = f.read("session.json");
  const captureSource = async (_P, _root, _out, _reader, { onGenerated }) => {
    f.save("generated.css", "built CSS");
    onGenerated(join(f.dir, "generated.css"), hash("built CSS"));
    f.save("generated.css", "concurrent CSS");
    throw Error("capture failed");
  };
  await assert.rejects(runRoundtrip(f.args, { reader: {}, captureSource, log: () => {} }), /capture failed/);
  assert.equal(f.read("tokens.json"), original);
  assert.equal(f.read("generated.css"), "concurrent CSS");
  assert.equal(f.read("session.json"), state);
});
test("program-generation and state-commit failures preserve the prior session and source", async (t) => {
  for (const kind of ["program", "state"]) {
    const f = sessionFixture(t);
    if (kind === "program") {
      f.state.profile.figma = {};
      f.save("session.json", f.state);
    } else f.save("session.json.next", "other writer");
    const before = {
      source: f.read("tokens.json"),
      bundle: f.read("bundle.json"),
      state: f.read("session.json"),
      program: f.read("figma.js"),
    };
    await assert.rejects(
      runRoundtrip(f.args, { reader: {}, captureSource: f.captureSource, log: () => {} }),
      kind === "program" ? /missing Figma target/ : /EEXIST/,
    );
    assert.equal(f.read("tokens.json"), before.source);
    assert.equal(f.read("bundle.json"), before.bundle);
    assert.equal(f.read("session.json"), before.state);
    assert.equal(f.read("figma.js"), before.program);
    if (kind === "state") assert.equal(f.read("session.json.next"), "other writer");
  }
});
test("a derived-artifact failure leaves an authoritative resumable committed session", async (t) => {
  const f = sessionFixture(t),
    captureSource = async (...args) => {
      const next = await f.captureSource(...args);
      rmSync(join(f.dir, "bundle.json"));
      mkdirSync(join(f.dir, "bundle.json"));
      return next;
    };
  await assert.rejects(
    runRoundtrip(f.args, { reader: {}, captureSource, log: () => {} }),
    /session committed; retry sync/,
  );
  const saved = JSON.parse(f.read("session.json"));
  assert.equal(saved.stage, "awaiting-figma");
  assert.equal(saved.bundle.system.tokens.primitive.value, "#abcdef");
  assert.equal(JSON.parse(f.read("tokens.json")).primitive, "#abcdef");
  assert(!existsSync(join(f.dir, "session.json.next")));
  let status;
  await runRoundtrip(["status", "--session", f.dir], { log: (v) => (status = v) });
  assert.equal(status.stage, "awaiting-figma");
});
test("a failed start retains a retryable starting session", async (t) => {
  const f = sessionFixture(t),
    dir = join(f.dir, "new-session");
  f.save("profile.json", f.state.profile);
  const args = ["start", "--profile", join(f.dir, "profile.json"), "--out", dir, "--root", f.dir];
  const captureSource = async (...args) => {
    await f.captureSource(...args);
    throw Error("capture failed");
  };
  await assert.rejects(runRoundtrip(args, { reader: {}, captureSource, log: () => {} }), /capture failed/);
  assert.equal(JSON.parse(fs.readFileSync(join(dir, "session.json"))).stage, "starting");
  await runRoundtrip(args, { reader: {}, captureSource: f.captureSource, log: () => {} });
  assert.equal(JSON.parse(fs.readFileSync(join(dir, "session.json"))).stage, "awaiting-figma");
});
test("failed refresh restores generated inputs so the same command can retry", async (t) => {
  const f = sessionFixture(t);
  f.state.stage = "ready";
  f.state.inputs = [{ file: join(f.dir, "generated.css"), sha256: hash("original generated") }];
  f.save("session.json", f.state);
  const args = ["refresh", "--session", f.dir];
  const captureSource = async (_P, _root, _out, _reader, { onGenerated }) => {
    f.save("generated.css", "built");
    onGenerated(join(f.dir, "generated.css"), hash("built"));
    throw Error("refresh capture failed");
  };
  await assert.rejects(runRoundtrip(args, { reader: {}, captureSource, log: () => {} }), /refresh capture failed/);
  assert.equal(f.read("generated.css"), "original generated");
  assert.equal(JSON.parse(f.read("session.json")).stage, "ready");
  await runRoundtrip(args, { reader: {}, captureSource: f.captureSource, log: () => {} });
  assert.equal(JSON.parse(f.read("session.json")).stage, "awaiting-figma");
});
test("one failed rollback does not prevent other restores or hide the capture error", async (t) => {
  const f = sessionFixture(t),
    original = f.read("tokens.json"),
    write = fs.writeFileSync;
  const captureSource = async (_P, _root, _out, _reader, { onGenerated }) => {
    f.save("generated.css", "built");
    onGenerated(join(f.dir, "generated.css"), hash("built"));
    fs.writeFileSync = (file, data, ...args) => {
      if (file === join(f.dir, "generated.css") && data === "original generated") throw Error("restore denied");
      return write(file, data, ...args);
    };
    syncBuiltinESMExports();
    throw Error("capture failed");
  };
  try {
    await assert.rejects(runRoundtrip(f.args, { reader: {}, captureSource, log: () => {} }), (error) => {
      assert(error instanceof AggregateError);
      assert.match(error.message, /capture failed.*restore denied/);
      assert.equal(error.cause.message, "capture failed");
      return true;
    });
  } finally {
    fs.writeFileSync = write;
    syncBuiltinESMExports();
  }
  assert.equal(f.read("tokens.json"), original);
  assert.equal(JSON.parse(f.read("session.json")).stage, "reviewed");
});
test("failed comparison output keeps acceptance pending and can be retried", async (t) => {
  const f = sessionFixture(t);
  f.state.stage = "awaiting-figma";
  f.state.bundle.components.parent.instances = {};
  f.save("session.json", f.state);
  const native = {
    parent: { component: "parent" },
    components: {},
    tokens: f.before.tokens,
    variants: [{ key: "default", axes: {}, parts: { root: { styles: { layout: "row" }, tokens: {} } }, instances: {} }],
  };
  delete f.state.native;
  f.save("session.json", f.state);
  f.save("snapshot.json", native);
  mkdirSync(join(f.dir, "comparison.json"));
  const args = ["accept", "--session", f.dir, "--snapshot", join(f.dir, "snapshot.json")];
  await assert.rejects(runRoundtrip(args, { log: () => {} }), /EISDIR/);
  assert.equal(JSON.parse(f.read("session.json")).stage, "awaiting-figma");
  rmSync(join(f.dir, "comparison.json"), { recursive: true });
  await runRoundtrip(args, { log: () => {} });
  assert.equal(JSON.parse(f.read("session.json")).stage, "ready");
  assert.equal(JSON.parse(f.read("comparison.json"))[0].result, "match");
});
test("a start retry cannot overwrite a session completed while it acquired the lock", async (t) => {
  const f = sessionFixture(t),
    open = fs.openSync;
  f.state.stage = "starting";
  f.save("session.json", f.state);
  f.save("profile.json", f.state.profile);
  fs.openSync = (file, ...args) => {
    const fd = open(file, ...args);
    if (file === join(f.dir, ".lock")) f.save("session.json", { ...f.state, stage: "ready", winner: true });
    return fd;
  };
  syncBuiltinESMExports();
  try {
    await assert.rejects(
      runRoundtrip(["start", "--out", f.dir, "--profile", join(f.dir, "profile.json")], {
        reader: {},
        captureSource: f.captureSource,
        log: () => {},
      }),
      /session already started/,
    );
  } finally {
    fs.openSync = open;
    syncBuiltinESMExports();
  }
  assert.equal(JSON.parse(f.read("session.json")).winner, true);
  assert(!existsSync(join(f.dir, ".lock")));
});

test('session-bound imports preserve source and profile bytes and refuse stale or mismatched captures', async t => {
  const f = sessionFixture(t), state = f.state;
  Object.assign(state, {stage:'ready', inputs:[{file:join(f.dir,'source.tsx'),sha256:hash(f.read('source.tsx'))}]});
  Object.assign(state.native, {parent:{id:'1:2',component:f.B.root}});
  Object.assign(state.native.variants[0], {key:'default',axes:{}});
  Object.assign(state.native.variants[0].parts.root, {tokens:{},styles:{layout:'row'}});
  Object.assign(state.native.variants[0].instances.icon, {component:'glyph',revision:f.B.components.glyph.revision});
  state.bundle.components[state.bundle.root].appearance.sources={code:{pairing:{sha256:hash(state.profile)}}};
  (await import('../src/roundtrip/model.mjs')).seal(state.bundle);state.policy.contractSha256=hash(state.bundle);
  state.policy.nativeBaselineSha256=hash(state.native); f.save('session.json',state);
  const {bindSessionImport}=await import('../src/commands/figma-session-import.ts');
  const variants=[{nodeId:'1:3',name:'Default'}],capture={fileKey:'test-file',nodeId:'1:2',variants};
  const dump={_provenance:{fileKey:'test-file',closure:{rule:'follow-instances',cap:64,requested:[{nodeId:'1:2',name:'Control',type:'COMPONENT_SET'}],pulled:[],unresolved:[],cycles:[]}},Control:{nodeId:'1:2',setName:'Control',type:'COMPONENT_SET',variants}};
  f.save('dump.json',dump);f.save('capture.json',capture);f.save('profile.json',{conventions:['native-token-lineage']});
  const args={dump:join(f.dir,'dump.json'),capture:join(f.dir,'capture.json'),profile:join(f.dir,'profile.json'),out:join(f.dir,'bound')};
  const original=f.read('session.json'),profile=f.read('profile.json');
  const bound=await bindSessionImport(args,f.dir),receipt=JSON.parse(f.read('bound/session-import.json'));
  assert.equal(receipt.target.nodeId,'1:2');assert.equal(receipt.originalProfileSha256,hash(profile));
  assert.equal(f.read('session.json'),original);assert.equal(f.read('profile.json'),profile);
  assert.deepEqual(JSON.parse(fs.readFileSync(bound.profile)),JSON.parse(profile));

  const callers={...args,capturedCallerInputs:true,out:join(f.dir,'with-callers')};
  await assert.rejects(bindSessionImport(callers,f.dir),/source-preview-not-pinned/);
  const pinned=JSON.parse(original),html='<!doctype html><button>Label</button>';
  pinned.native.variants[0].id='1:3';pinned.policy.nativeBaselineSha256=hash(pinned.native);
  pinned.profile.appearance={variants:[{key:'default',props:{children:'Label',disabled:true}}]};
  pinned.bundle.components[pinned.bundle.root].appearance.sources.code={pairing:{sha256:hash(pinned.profile)},previewSha256:hash(html)};
  (await import('../src/roundtrip/model.mjs')).seal(pinned.bundle);pinned.policy.contractSha256=hash(pinned.bundle);
  mkdirSync(join(f.dir,'capture'));f.save('capture/preview.html',html);f.save('session.json',pinned);
  const supplied=await bindSessionImport(callers,f.dir);
  assert.equal(supplied.callerInputs.rows[0].children,'Label');assert(!Object.hasOwn(supplied.callerInputs.rows[0],'disabled'));
  assert.equal(supplied.callerInputs.previewSha256,hash(html));assert.equal(supplied.callerInputs.sourceSessionSha256,hash(f.read('session.json')));
  const badCaller={...callers,out:join(f.dir,'bad-caller')};
  f.save('capture/preview.html',html+'changed');await assert.rejects(bindSessionImport(badCaller,f.dir),/source-preview-bytes-changed/);f.save('capture/preview.html',html);
  f.save('source.tsx','changed');await assert.rejects(bindSessionImport(badCaller,f.dir),/source-changed/);f.save('source.tsx','authored behavior');
  f.save('capture.json',{...capture,nodeId:'returned-root'});await assert.rejects(bindSessionImport(badCaller,f.dir),/target-mismatch/);f.save('capture.json',capture);
  pinned.profile.appearance.variants[0].props.children='changed';f.save('session.json',pinned);await assert.rejects(bindSessionImport(badCaller,f.dir),/source-profile-changed/);
  assert(!existsSync(badCaller.out));f.save('session.json',JSON.parse(original));
  const refused={...args,out:join(f.dir,'refused')};
  for(const invalid of [{conventions:['unknown-rule']},{behavior:{}}]){
    f.save('profile.json',invalid);await assert.rejects(bindSessionImport(refused,f.dir),/profile-/);
  }f.save('profile.json',JSON.parse(profile));
  f.save('capture.json',{...capture,variants:[]});
  await assert.rejects(bindSessionImport(refused,f.dir),/variant-inventory-mismatch/);f.save('capture.json',capture);
  f.save('capture.json',{...capture,nodeId:'wrong'});
  await assert.rejects(bindSessionImport(refused,f.dir),/target-mismatch/);f.save('capture.json',capture);
  f.save('source.tsx','changed');await assert.rejects(bindSessionImport(refused,f.dir),/source-changed/);f.save('source.tsx','authored behavior');
  await assert.rejects(bindSessionImport(refused,f.dir,async(file,bytes)=>{
    const result=await (await import('../../../scripts/figma-to-react-lib.ts')).profileConventions(file,bytes);
    f.save('source.tsx','changed during validation');return result;
  }),/source-changed/);f.save('source.tsx','authored behavior');
  state.policy.nativeBaselineSha256='0'.repeat(64);f.save('session.json',state);
  await assert.rejects(bindSessionImport(refused,f.dir),/untrusted native baseline/);f.save('session.json',JSON.parse(original));
  const changed=JSON.parse(original);changed.profile.figma.fileKey='another-file';f.save('session.json',changed);
  await assert.rejects(bindSessionImport(refused,f.dir),/source-profile-changed/);f.save('session.json',JSON.parse(original));
  const missing=JSON.parse(original);delete missing.bundle.components[missing.bundle.root].appearance.sources;f.save('session.json',missing);
  await assert.rejects(bindSessionImport(refused,f.dir),/source-profile-changed/);f.save('session.json',JSON.parse(original));
  f.save('.lock','active');await assert.rejects(bindSessionImport(refused,f.dir),/EEXIST/);
  assert.equal(f.read('.lock'),'active');assert.equal(existsSync(refused.out),false);
});


test('source review attachment requires pinned bytes, ready source identity and the exact captured target', async t => {
  const f = sessionFixture(t), state = f.state;
  const {reviewCommand} = await import('../src/commands/review.ts');
  const {PNG} = await import('pngjs');
  const {canonicalJson} = await import('../../../core/contract-provenance.ts');
  const {verifyAuthoredPreview, serializeReviewDraft} = await import('../../../playground/src/pages/component-review-input.ts');
  const {seal} = await import('../src/roundtrip/model.mjs');
  state.stage = 'ready'; state.inputs = [{file:join(f.dir,'source.tsx'),sha256:hash(f.read('source.tsx'))}];
  state.profile.appearance = {variants:[{key:'default',props:{checkedState:'on',label:'Authored label'}}]};
  state.native.parent = {id:'1:2',component:f.B.root};
  Object.assign(state.native.variants[0], {id:'1:3',key:'default',axes:{}});
  Object.assign(state.native.variants[0].parts.root, {tokens:{},styles:{layout:'row'}});
  Object.assign(state.native.variants[0].instances.icon, {component:'glyph',revision:f.B.components.glyph.revision});
  const html = '<!doctype html><button>Authored label</button>';
  const source = {pairing:{sha256:hash(state.profile)},previewSha256:hash(html)};
  state.bundle.components[state.bundle.root].appearance.sources = {code:source};
  const save = () => {seal(state.bundle);state.policy.contractSha256=hash(state.bundle);state.policy.nativeBaselineSha256=hash(state.native);f.save('session.json',state);};
  mkdirSync(join(f.dir,'capture'));f.save('capture/preview.html',html);save();
  const root = {id:'test.control',name:'Control',version:'1.0.0',status:'draft',description:'Source preview fixture',
    semantics:{element:'button'},props:[],states:[],anatomy:{root:{text:'Generated label'}},a11y:{},
    bindings:{figma:{anchors:{fileKey:'test-file',nodeId:'1:2',componentSetKey:null}},code:{anchors:{importPath:'./Control',export:'Control'}}}};
  const request = {rootId:root.id,contracts:[root],tokens:{primitives:{},semantic:{},light:{},dark:{},brands:{}},icons:[]};
  const capture = {kind:'ds-contracts-plugin-capture',version:2,fileKey:'test-file',nodeId:'1:2',fonts:[],
    variants:[{nodeId:'1:3',name:'Default',box:{bounds:{width:1,height:1},png:PNG.sync.write(new PNG({width:1,height:1})).toString('base64')}}]};
  f.save('request.json',request);f.save('reference.json',capture);f.save('control.tgz','archive');
  f.save('result.json',{rootId:root.id,component:root.name,tarball:'control.tgz',requestSha256:hash(canonicalJson(request)),tarballSha256:hash('archive')});
  const args = name => ['--prepared',f.dir,'--capture',join(f.dir,'reference.json'),'--source-session',f.dir,'--out',join(f.dir,name)];
  assert.equal(await reviewCommand(args('review.json')),0);assert.equal(await reviewCommand(args('again.json')),0);
  assert.equal(f.read('review.json'),f.read('again.json'));
  const review = JSON.parse(f.read('review.json'));
  assert.equal(review.authored.html,html);assert.equal(review.authored.sha256,hash(html));
  assert.deepEqual(review.authored.variants[0].props,{checkedState:'on',label:'Authored label'});
  assert.deepEqual(review.request,request);assert(!f.read('review.json').includes(f.dir));
  await verifyAuthoredPreview(review);
  await assert.rejects(verifyAuthoredPreview({...review,authored:{...review.authored,html:html+'changed'}}),/source-preview-bytes-changed/);
  const modified=structuredClone(review);modified.authored.variants[0].props.label='changed';
  await assert.rejects(verifyAuthoredPreview(modified),/source-preview-binding-changed/);
  assert.deepEqual(JSON.parse(serializeReviewDraft(review,JSON.stringify(request))).authored,review.authored);
  f.save('capture/preview.html',html+'changed');await assert.rejects(async()=>reviewCommand(args('bad.json')),/source-preview-bytes-changed/);f.save('capture/preview.html',html);
  f.save('source.tsx','changed');await assert.rejects(async()=>reviewCommand(args('bad.json')),/source-changed/);f.save('source.tsx','authored behavior');
  state.profile.appearance.variants[0].props.label='changed';f.save('session.json',state);
  await assert.rejects(async()=>reviewCommand(args('bad.json')),/source-profile-changed/);state.profile.appearance.variants[0].props.label='Authored label';save();
  state.stage='awaiting-figma';f.save('session.json',state);await assert.rejects(async()=>reviewCommand(args('bad.json')),/source-not-ready/);state.stage='ready';save();
  for(const invalid of [{...capture,nodeId:'returned-root'},{...capture,fileKey:'another-file'}]) {
    f.save('reference.json',invalid);await assert.rejects(async()=>reviewCommand(args('bad.json')),/source-target-mismatch/);
  }
  f.save('reference.json',{...capture,variants:[{...capture.variants[0],nodeId:'different-variant'}]});
  await assert.rejects(async()=>reviewCommand(args('bad.json')),/source-preview-variant-mismatch/);f.save('reference.json',capture);
  delete source.previewSha256;save();await assert.rejects(async()=>reviewCommand(args('bad.json')),/source-preview-not-pinned/);
  const legacy=args('legacy.json');legacy.splice(legacy.indexOf('--source-session'),2);assert.equal(reviewCommand(legacy),0);
  assert.equal(JSON.parse(f.read('legacy.json')).authored,undefined);assert(!existsSync(join(f.dir,'bad.json')));
});

test('unsupported sync ports preserve the saved session and program', async t => {
  const f = fixture(t), state = { version: 1, root: f.dir, profile: { figma: {} }, stage: 'ready' };
  f.save('session.json', state); f.save('figma.js', 'prior program');
  const before = f.read('session.json');
  for (const port of ['9234', '0', 'NaN']) {
    await assert.rejects(runRoundtrip(['sync', '--session', f.dir, '--port', port]), /supported runner ports: 9231, 9232, 9233/);
    assert.equal(f.read('session.json'), before); assert.equal(f.read('figma.js'), 'prior program');
    assert.equal(existsSync(join(f.dir, '.lock')), false);
  }
});
