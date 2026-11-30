import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { join } from "node:path";
import { hash } from "../src/roundtrip/surface.mjs";
import { planWriteback, applyWriteback } from "../src/roundtrip/writeback.mjs";
import { fixture } from "./roundtrip-fixture.mjs";

test("reviewed edits preserve alias layers, JSON formatting and authored behavior", (t) => {
  const f = fixture(t),
    plan = planWriteback(f.B, f.before, f.after, f.policy);
  assert.equal(plan.digest, planWriteback(f.B, f.before, f.after, f.policy).digest);
  assert.equal(plan.edits.length, 1);
  assert.throws(() => applyWriteback(plan, f.policy, "unreviewed"), /reviewed plan digest/);
  applyWriteback(plan, f.policy, plan.digest);
  assert.equal(
    f.read("tokens.json"),
    '{\n  "primitive": "#abcdef", "semantic": "{primitive}", "component": "{semantic}"\n}\n',
  );
  assert.equal(f.read("source.tsx"), "authored behavior");
});
test("unresolved dependencies and unsupported native edits cannot become source edits", (t) => {
  const f = fixture(t),
    incomplete = structuredClone(f.B);
  delete incomplete.components.glyph;
  assert.throws(() => planWriteback(incomplete, f.before, f.after, f.policy), /unresolved-contract/);
  for (const mutate of [
    (n) => n.variants[0].parts.root.styles.padding[0]++,
    (n) => (n.variants[0].instances.icon.main = "replacement"),
    (n) => (n.tokens.component.codeSyntax.WEB = "bad"),
  ]) {
    const changed = structuredClone(f.after);
    mutate(changed);
    assert.throws(() => planWriteback(f.B, f.before, changed, f.policy), /unsupported-native-edit|metadata changed/);
  }
});
test("stale source and an occupied temporary path leave existing files intact", (t) => {
  const f = fixture(t),
    plan = planWriteback(f.B, f.before, f.after, f.policy),
    original = f.read("tokens.json");
  f.save("source.tsx", "concurrent edit");
  assert.throws(() => applyWriteback(plan, f.policy, plan.digest), /source-revision-conflict/);
  assert.equal(f.read("tokens.json"), original);
  assert.equal(f.read("source.tsx"), "concurrent edit");
  f.save("source.tsx", "authored behavior");
  f.save("tokens.json.ds-contracts-writeback", "occupied");
  assert.throws(() => applyWriteback(plan, f.policy, plan.digest), /EEXIST/);
  assert.equal(f.read("tokens.json"), original);
  assert.equal(f.read("tokens.json.ds-contracts-writeback"), "occupied");
});
test("an alias edit stays a source alias rather than becoming a resolved color", (t) => {
  const f = fixture(t),
    native = structuredClone(f.before);
  native.tokens.component.alias = "primitive";
  const plan = planWriteback(f.B, f.before, native, f.policy);
  assert.equal(plan.edits[0].after, "{primitive}");
  applyWriteback(plan, f.policy, plan.digest);
  assert.equal(JSON.parse(f.read("tokens.json")).component, "{primitive}");
});

for (const fault of ["deleted", "changed", "unwritable"]) {
  test(`rollback restores other files when one committed file is ${fault}`, (t) => {
    const f = fixture(t),
      names = ["a.json", "b.json", "c.json"];
    const before = '"#123456"',
      after = '"#abcdef"';
    names.forEach((name) => f.save(name, before));
    const policy = { ...f.policy, guards: names, tokens: names.map((file) => ({ file, path: [] })) };
    const body = {
      version: 1,
      system: policy.system,
      policySha256: hash(policy),
      guards: names.map((file) => ({ file, sha256: hash(before) })),
      files: names.map((file) => ({ file, beforeSha256: hash(before), afterSha256: hash(after) })),
      edits: names.map((file) => ({ id: file, file, path: [], before: "#123456", after: "#abcdef" })),
    };
    const plan = { ...body, digest: hash(body) },
      failed = Error("C commit failed");
    const rename = fs.renameSync,
      write = fs.writeFileSync,
      b = join(policy.root, "b.json");
    fs.renameSync = (from, to) => {
      if (to.endsWith("/c.json")) {
        if (fault === "deleted") fs.unlinkSync(b);
        if (fault === "changed") write(b, "concurrent content");
        throw failed;
      }
      return rename(from, to);
    };
    fs.writeFileSync = (file, ...args) => {
      if (fault === "unwritable" && file === b) throw Error("B rollback denied");
      return write(file, ...args);
    };
    syncBuiltinESMExports();
    try {
      assert.throws(
        () => applyWriteback(plan, policy, plan.digest),
        (error) => {
          if (fault === "changed") assert.equal(error, failed);
          else {
            assert.equal(error.cause, failed);
            assert.match(error.message, /rollback failed.*b.json/);
          }
          return true;
        },
      );
    } finally {
      fs.renameSync = rename;
      fs.writeFileSync = write;
      syncBuiltinESMExports();
    }
    assert.equal(f.read("a.json"), before);
    assert.equal(f.read("c.json"), before);
    if (fault === "deleted") assert.equal(fs.existsSync(b), false);
    else assert.equal(f.read("b.json"), fault === "changed" ? "concurrent content" : after);
    assert(names.every((name) => !fs.existsSync(join(policy.root, name + ".ds-contracts-writeback"))));
  });
}

test("a reviewed dimension edit uses its typed ownership policy", (t) => {
  const f = fixture(t);
  f.save("size.json", '{ "size": "14.10px" }\n');
  f.B.system.tokens.size = { id: "size", type: "dimension", tier: "primitive", value: "14.10px",
    source: { file: "size.json", path: ["size"], sha256: hash(f.read("size.json")) } };
  f.before.tokens.size = { id: "size", value: "14.10px" };
  f.policy.tokens.push({ id: "size", file: "size.json", path: ["size"], type: "dimension" });
  f.policy.guards.push("size.json");
  f.policy.contractSha256 = hash(f.B);
  f.policy.nativeBaselineSha256 = hash(f.before);
  const after = structuredClone(f.before);
  after.tokens.size.value = "16px";
  const plan = planWriteback(f.B, f.before, after, f.policy);
  applyWriteback(plan, f.policy, plan.digest);
  assert.equal(f.read("size.json"), '{ "size": "16px" }\n');
  f.save("size.json", '{ "size": "14.10px" }\n');
  f.policy.tokens.at(-1).type = "color";
  const wrongType = planWriteback(f.B, f.before, after, f.policy);
  assert.throws(() => applyWriteback(wrongType, f.policy, wrongType.digest), /unsupported-token-value/);
  assert.equal(f.read("size.json"), '{ "size": "14.10px" }\n');
});

test('gap alias writeback predicts exact fill widths and refuses unrelated geometry', async t => {
  const {seal}=await import('../src/roundtrip/model.mjs');
  const f=fixture(t), gapText='{"small":{"$value":"8px"},"large":{"$value":"12px"},"gap":{"$value":"{small}"}}\n';
  f.save('gap.json',gapText);
  for(const [id,value] of [['small','8px'],['large','12px'],['gap','small']]) f.B.system.tokens[id]={id,type:'dimension',tier:id==='gap'?'semantic':'primitive',css:'--'+id,
    ...(id==='gap'?{alias:value}:{value}),source:{file:'gap.json',path:[id,'$value'],sha256:hash(gapText)}};
  const frame=(width,sizing='fixed',layout='row')=>({width,height:36,layout,visible:true,'width-sizing':sizing,'height-sizing':'fixed',gap:0,padding:[0,0,0,0]});
  const v=f.before.variants[0];v.key='default';v.axes={};
  Object.assign(v.parts.root.styles,frame(280),{gap:8});v.parts.root.tokens.gap='gap';
  for(const [id,width,sizing,layout] of [['box',20,'fixed','row'],['content',252,'fill','column'],['label',252,'fill','row'],['description',252,'fill','row']])v.parts[id]={styles:frame(width,sizing,layout),tokens:{}};
  f.B.components.parent.appearance={variants:[{key:'default',axes:{}}],parts:Object.fromEntries(Object.entries(v.parts).map(([id,p])=>[id,{kind:['label','description'].includes(id)?'text':'frame',parent:id==='root'?null:['label','description'].includes(id)?'content':'root',styles:Object.fromEntries(Object.entries(p.styles).map(([field,value])=>[field,{base:{value,token:p.tokens[field]}}]))}]))};
  seal(f.B);f.policy.contractSha256=hash(f.B);f.policy.nativeBaselineSha256=hash(f.before);f.policy.guards.push('gap.json');
  f.policy.tokens.push({id:'gap',file:'gap.json',path:['gap','$value']});
  const after=structuredClone(f.before);for(const id of ['small','large','gap'])f.before.tokens[id]=after.tokens[id]={id,...(id==='gap'?{alias:'small'}:{value:id==='small'?'8px':'12px'}),codeSyntax:{WEB:'var(--'+id+')'}};
  after.tokens.gap={...after.tokens.gap,alias:'large'};after.variants[0].parts.root.styles.gap=12;
  for(const id of ['content','label','description'])after.variants[0].parts[id].styles.width=248;
  f.policy.nativeBaselineSha256=hash(f.before);
  const plan=planWriteback(f.B,f.before,after,f.policy);assert.equal(plan.edits.length,1);assert.equal(plan.edits[0].after,'{large}');
  for(const change of [
    x=>x.variants[0].parts.label.styles.width++, x=>x.variants[0].parts.box.styles.width++,
    x=>x.variants[0].parts.root.styles.padding[0]++, x=>x.variants[0].parts.content.styles['width-sizing']='fixed',
    x=>x.variants[0].parts.box.styles.visible=false, x=>delete x.variants[0].parts.root.tokens.gap,
    x=>x.variants[0].instances.icon.main='other', x=>x.variants[0].parts.label.styles.height++,
  ]) {const bad=structuredClone(after);change(bad);assert.throws(()=>planWriteback(f.B,f.before,bad,f.policy),/unsupported-native-edit/);}
  applyWriteback(plan,f.policy,plan.digest);assert.equal(f.read('gap.json'),gapText.replace('{small}','{large}'));assert.equal(f.read('source.tsx'),'authored behavior');
});

test('gap geometry supports both axes and reverse changes but refuses ambiguous allocation', async () => {
  const {gapGeometry}=await import('../src/roundtrip/gap-geometry.mjs');
  for(const [layout,axis] of [['row','width'],['column','height']]) {
    const appearance={parts:{root:{kind:'frame',parent:null},a:{kind:'text',parent:'root'},b:{kind:'text',parent:'root'}}};
    const before={variants:[{key:'v',parts:{root:{tokens:{gap:'g'},styles:{layout,gap:8,[axis]:100,[axis+'-sizing']:'fixed'}},a:{styles:{[axis]:20,[axis+'-sizing']:'fixed'}},b:{styles:{[axis]:72,[axis+'-sizing']:'fill'}}}}]};
    const expected=structuredClone(before);expected.variants[0].parts.root.styles.gap=12;
    gapGeometry(appearance,before,expected);assert.equal(expected.variants[0].parts.b.styles[axis],68);
    const reverse=structuredClone(expected);reverse.variants[0].parts.root.styles.gap=8;
    assert.deepEqual(gapGeometry(appearance,expected,reverse),before);
    before.variants[0].parts.a.styles[axis+'-sizing']='fill';
    assert.throws(()=>gapGeometry(appearance,before,expected),/ambiguous fill allocation/);
    for(const id of ['a','b'])before.variants[0].parts[id].styles[axis+'-sizing']='fixed';
    before.variants[0].parts.root.styles[axis+'-sizing']='hug';
    const hug=structuredClone(before);hug.variants[0].parts.root.styles.gap=12;
    assert.equal(gapGeometry(appearance,before,hug).variants[0].parts.root.styles[axis],104);
    appearance.parts.root.parent='outer';assert.throws(()=>gapGeometry(appearance,before,hug),/nested hug/);
  }
});
