import { instanceComponents, validateInstanceComponent } from './instance-component.mjs';
import { validateInstancePaint } from './instance-paint.mjs';
import { bindingType } from "./token-value.mjs";
import { fileHash } from "./files.mjs";
import assert from "node:assert/strict";
import { readFileSync, existsSync, realpathSync } from "node:fs";
import path from "node:path";
import { validateVariants } from "./surface.mjs";
import { resolveBundle, seal } from "./model.mjs";
import { authoredBehavior } from './authored-behavior.mjs';

export function inspectProfile(P, root) {
  assert.equal(P.version, 1, "unsupported roundtrip profile");
  assert(
    !Object.hasOwn(P, "behavior"),
    "profile.behavior is unsupported: behavior ownership is derived from the React source",
  );
  assert(
    P.codeOnly === undefined || (Array.isArray(P.codeOnly) && P.codeOnly.every((value) => typeof value === "string")),
    "invalid codeOnly declarations",
  );
  for (const key of ["system", "component", "appearance", "tokens", "dependencies", "instances", "capture", "figma"])
    assert(P[key], "missing profile field: " + key);
  assert(P.figma.tokenLineage===undefined||typeof P.figma.tokenLineage==='boolean','invalid figma.tokenLineage');
  assert(P.capture.stylesOrder===undefined||P.capture.stylesOrder==='after-bundle'&&Array.isArray(P.capture.styles)&&P.capture.styles.length>0&&P.capture.styles.every(p=>typeof p==='string'&&p.trim()),'invalid capture styles order');
  assert(P.capture.storyOwnership===undefined||P.capture.storyOwnership==='declared-parts'&&P.capture.storyExport,'invalid story ownership');
  if(P.capture.callerTree!==undefined){
    const c=P.capture.callerTree,object=v=>v&&typeof v==='object'&&!Array.isArray(v);
    assert(P.capture.storyExport&&!P.component.behaviorContract,'caller-tree-source-only');
    assert(object(c)&&Object.keys(c).sort().join()==='exports,version'&&c.version===1&&object(c.exports)&&Object.keys(c.exports).length>0&&Object.keys(c.exports).length<=50,'caller-tree-declaration');
    const source=path.resolve(root,P.source);assert(source.startsWith(path.resolve(root)+path.sep)&&realpathSync(source)===source,'caller-tree-root-path');const identities=new Set([JSON.stringify([source,P.component.export])]);
    for(const [id,d]of Object.entries(c.exports)){
      assert(/^[a-z0-9][a-z0-9-]{0,63}$/.test(id)&&id!==P.component.id&&object(d)&&Object.keys(d).sort().join()==='export,source'&&typeof d.source==='string'&&/^[A-Za-z_$][\w$]*$/.test(d.export),'caller-tree-export');
      const file=path.resolve(root,d.source),identity=JSON.stringify([file,d.export]);assert(file.startsWith(path.resolve(root)+path.sep)&&realpathSync(file)===file&&!identities.has(identity),'caller-tree-source-path-or-identity');identities.add(identity);
    }
  }
  if(P.capture.storyExport!==undefined){
    assert(typeof P.capture.storyExport==='string'&&/^[A-Za-z_$][\w$]*$/.test(P.capture.storyExport)&&P.capture.storyExport!=='default','invalid story export');
    assert(!Object.values(P.dependencies).some(d=>d.export&&d.props?.length),'story-injected-dependency-props-not-supported');
  }
  assert(P.appearance.variants.length > 0 && P.appearance.variants.length <= 128, "invalid declared variants");
  validateVariants(P.appearance.variants);
  assert(/^[A-Za-z_$][\w$]*$/.test(P.component.export), "invalid component export");
  for (const v of P.appearance.variants) assert(/^[\w-]+$/.test(v.key), "invalid variant key");
  assert(existsSync(path.resolve(root, P.capture.font.file)), "missing font: " + P.capture.font.family);
  const local = (p) => path.resolve(root, p),
    read = (p) => readFileSync(local(p), "utf8"),
    tokens = {};
  for (const [id, p] of Object.entries(P.tokens)) {
    assert(["primitive", "semantic", "component"].includes(p.tier), "invalid token tier: " + id);
    let value = JSON.parse(read(p.file)),
      type;
    for (const k of id.split(".")) {
      type = value.$type ?? value.type ?? type;
      value = value[k];
      assert(value, "missing token: " + id);
    }
    type = value.$type ?? value.type ?? type;
    assert(["color", "dimension"].includes(type), "unsupported token type: " + id);
    const field = p.field ?? "$value",
      literal = value[field];
    assert.equal(typeof literal, "string");
    const alias = literal.match(/^\{(.+)\}$/);
    tokens[id] = {
      id,
      tier: p.tier,
      role: p.role ?? p.tier,
      type,
      scopes: p.scopes ?? [],
      css: p.css ?? "--" + id.replaceAll(".", "-"),
      ...(alias ? { alias: alias[1] } : { value: type === "color" ? literal.toLowerCase() : literal }),
      source: {
        file: p.file,
        path: [...id.split("."), field],
        sha256: fileHash(local(p.file)),
      },
    };
  }
  for (const [part, p] of Object.entries(P.appearance.parts ?? {}))
    for (const [field, id] of Object.entries(p.bindings ?? {})) {
      const type = bindingType(p.kind, field);
      assert(type && tokens[id]?.type === type, "unsupported token binding: " + part + "." + field);
    }

  const matches = (v, condition) => Object.entries(condition).every(([k, value]) => v.axes[k] === value);
  const condition = (c) => {
    assert(c && typeof c === 'object' && !Array.isArray(c) && Object.keys(c).length, 'invalid profile condition');
    assert(P.appearance.variants.some(v => matches(v, c)), 'profile condition matches no variant');
  };
  for (const [id, p] of Object.entries(P.appearance.parts ?? {})) {
    assert(p.textMeasurement===undefined||p.textMeasurement==='single-line'&&p.textNode===true&&p.kind==='text'&&p.sizing?.length===2&&p.sizing.every(x=>x==='hug')&&P.appearance.parts[p.parent]?.kind==='frame','invalid measured text declaration: '+id);
    if(P.capture.storyOwnership&&p.textNode)assert(p.textNode===true&&p.kind==='text'&&Array.isArray(p.sizing)&&p.sizing.length===2&&p.sizing.every(x=>x==='hug'),'invalid story text node: '+id);
    assert(p.fieldBox===undefined||p.fieldBox===true&&p.kind==='frame'&&p.element==='input'&&!p.assetContainer&&!p.leafBox&&!p.textNode,'invalid native field box: '+id);
    assert(p.fieldPlaceholder===undefined||p.fieldPlaceholder===true&&p.kind==='text'&&p.element==='input::placeholder'&&!p.textNode&&!p.presentWhen&&p.sizing?.every(s=>s==='hug'),'invalid native field placeholder: '+id);
    assert(p.sampleSpin === undefined || p.sampleSpin === true && p.kind === 'frame' && p.assetContainer === true &&
      p.sizing?.length === 2 && p.sizing.every(x => x === 'fixed') && !p.textNode && !p.leafBox, 'invalid spin sampling declaration: ' + id);
    assert(p.leafBox === undefined || p.leafBox === true && p.kind === 'frame' && !p.assetContainer && !p.textNode, 'invalid leaf box declaration: ' + id);
    if (p.presentWhen !== undefined) {
      assert(id !== 'root' && Array.isArray(p.presentWhen) && p.presentWhen.length, 'invalid part presence: ' + id);
      p.presentWhen.forEach(condition);
      assert(p.bindingVariants === undefined, 'conditional bindings on optional part are unsupported: ' + id);
    }
    if (p.bindingVariants !== undefined) {
      assert(Array.isArray(p.bindingVariants) && p.bindingVariants.length, 'invalid binding variants: ' + id);
      for (const b of p.bindingVariants) {
        condition(b.axes);
        assert(b.bindings && typeof b.bindings === 'object' && !Array.isArray(b.bindings) && Object.keys(b.bindings).length, 'empty conditional bindings');
        for (const [field, token] of Object.entries(b.bindings))
          assert(bindingType(p.kind, field) && tokens[token]?.type === bindingType(p.kind, field), 'unsupported conditional token binding: ' + id + '.' + field);
      }
      for (const v of P.appearance.variants)
        assert(p.bindingVariants.filter(b => matches(v, b.axes)).length <= 1, 'ambiguous conditional bindings: ' + id);
    }
    for (const v of P.appearance.variants) {
      const active = q => !q?.presentWhen || q.presentWhen.some(c => matches(v, c));
      assert(!active(p) || active(P.appearance.parts[p.parent]), 'present part has absent parent: ' + id);
    }
  }
  for (const dep of Object.values(P.instances)) {
    assert(dep.paint!=='monochrome'||P.capture.callerTree&&!P.capture.storyOwnership,'monochrome-source-only');
    validateInstancePaint(dep, P.appearance, tokens);
  }
  const components = {};
  for (const [id, d] of Object.entries(P.dependencies)) {
    assert(d.selector, "missing dependency selector: " + id);
    if (d.export) assert(/^[A-Za-z_$][\w$]*$/.test(d.export), "invalid dependency export");
    components[id] = {
      id,
      name: d.name,
      kind: "svg",
      source: { path: d.source, sha256: fileHash(local(d.source)) },
      svg: "",
      viewport: "",
      inputs: { color: "currentColor" },
      requires: [],
    };
  }
  for (const dep of Object.values(P.instances)) validateInstanceComponent(dep, P.appearance, components);
  const parent = {
    id: P.component.id,
    name: P.component.name,
    kind: "component",
    source: { path: P.source, sha256: fileHash(local(P.source)) },
    requires: Object.keys(components).map((id) => ({ id, revision: "" })),
    instances: P.instances,
    codeOnly: P.codeOnly ?? [],
  };
  parent.behavior = {
    owner: "react-source",
    source: { ...parent.source, export: P.component.export },
    equivalence: "not-asserted",
    tests: "not-recorded",
  };
  if (P.component.behaviorContract !== undefined) {
    assert(!Object.values(P.dependencies).some(d => d.export && d.props?.length), 'authored-behavior-invalid: dependency input injection');
    const file = P.component.behaviorContract;
    parent.authoredBehavior = { source: { path: file, sha256: fileHash(local(file)) }, declaration: read(file), captureProps: P.capture.props ?? {} };
    const authored = authoredBehavior(parent, P.appearance);
    for(const [key,ref]of Object.entries(authored?.semantics.nativeDisclosure?.context??{}))assert(tokens[ref.slice(1,-1)]?.type===(key==='color'?'color':'dimension'),'missing source-owned content token');
    if(authored?.semantics.nativeTextInput?.sourceValueInk)assert(tokens[authored.semantics.nativeTextInput.sourceValueInk.slice(1,-1)]?.type==='color','missing source-owned value ink token');
    if (P.appearance.preview || P.appearance.variants.some(v => v.captureState !== undefined)) assert(authored?.semantics.nativeButton, 'state capture requires a native button declaration');
  }
  if (P.appearance.preview || P.appearance.variants.some(v => v.captureState !== undefined)) assert(parent.authoredBehavior, 'state capture requires a declaration');
  if(Object.values(P.appearance.parts??{}).some(p=>p.fieldBox||p.fieldPlaceholder))assert(parent.authoredBehavior&&authoredBehavior(parent,P.appearance)?.semantics.nativeTextInput,'native field capture requires a declaration');
  components[parent.id] = parent;
  for (const dep of Object.values(P.instances))
    for (const id of instanceComponents(dep)) assert(components[id], "missing-component-contract: " + id);
  const B = seal({
    contract: "system-aware/0.1",
    root: parent.id,
    system: { ...P.system, architecture: P.architecture, tokens },
    components,
  });
  for (const d of parent.requires) d.revision = components[d.id].revision;
  seal(B);
  const graph = resolveBundle(B);
  assert(graph.status==='ready'||P.capture.callerTree&&!P.capture.storyOwnership&&graph.gaps.every(g=>g.code==='monochrome-source-only'),JSON.stringify(graph.gaps));
  return B;
}
