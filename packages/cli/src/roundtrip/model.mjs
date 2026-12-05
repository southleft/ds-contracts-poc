import { instanceComponents, validateInstanceComponent } from './instance-component.mjs';
import { validateInstancePaint } from './instance-paint.mjs';
import assert from 'node:assert/strict';
import { tokenValue, bindingType } from './token-value.mjs';
import { readFileSync } from 'node:fs';
import { parseTree, findNodeAtLocation } from 'jsonc-parser';

import { hash, values } from './surface.mjs';
import { authoredBehavior } from './authored-behavior.mjs';
export const read = (p) => readFileSync(p, 'utf8');
export function patchJSON(text, path, before, after) {
  const errors = [];
  const tree = parseTree(text, errors);
  assert(tree && errors.length === 0, 'invalid source JSON');
  const checkKeys = (node) => {
    if (node.type === 'object') {
      const keys = new Set();
      for (const property of node.children ?? []) {
        const key = property.children[0].value;
        assert(!keys.has(key), 'duplicate source key: ' + key);
        keys.add(key);
      }
    }
    for (const child of node.children ?? []) checkKeys(child);
  };
  checkKeys(tree);
  const node = findNodeAtLocation(tree, path);
  assert(node, 'missing source path');
  assert.deepEqual(JSON.parse(text.slice(node.offset, node.offset + node.length)), before, 'stale source value');
  return text.slice(0, node.offset) + JSON.stringify(after) + text.slice(node.offset + node.length);
}
export function resolveBundle(B) {
  const gaps = [],
    tokenOrder = [],
    componentOrder = [],
    seen = new Set(),
    active = new Set(),
    componentSeen = new Set(),
    componentActive = new Set();
  const walkToken = (id) => {
    if (active.has(id)) {
      gaps.push({ code: 'token-cycle', id });
      return;
    }
    if (seen.has(id)) return;
    const t = B.system.tokens[id];
    if (!t) {
      gaps.push({ code: 'missing-token', id });
      return;
    }
    active.add(id);
    if (t.alias) {
      walkToken(t.alias);
      if (B.system.tokens[t.alias]?.type !== t.type) gaps.push({ code: 'token-type-mismatch', id });
    } else {
      try {
        tokenValue(t.type, t.value);
      } catch {
        gaps.push({
          code: t.type === 'color' ? 'unsupported-color' : 'unsupported-token-value',
          id,
        });
      }
    }
    active.delete(id);
    seen.add(id);
    tokenOrder.push(id);
  };
  Object.keys(B.system.tokens).sort().forEach(walkToken);
  const walkComponent = (id, by) => {
    if (componentActive.has(id)) {
      gaps.push({ code: 'component-cycle', id, requiredBy: by });
      return;
    }
    if (componentSeen.has(id)) return;
    const c = B.components[id];
    if (!c) {
      gaps.push({
        code: 'missing-component-contract',
        id,
        requiredBy: by,
        action: 'Capture or supply this component contract before generating its parent.',
      });
      return;
    }
    componentActive.add(id);
    if(c.appearance?.sources?.code?.storybook?.export!==undefined)gaps.push({code:'story-native-ownership-required',id});
    try { authoredBehavior(c); } catch (error) { gaps.push({ code: 'authored-behavior-invalid', id, reason: error.message }); }
    if (c.systemRef.id !== B.system.id || c.systemRef.revision !== B.system.revision)
      gaps.push({ code: 'system-revision-mismatch', id });
    for (const d of c.requires ?? []) {
      walkComponent(d.id, id);
      if (B.components[d.id] && B.components[d.id].revision !== d.revision)
        gaps.push({
          code: 'dependency-revision-mismatch',
          id: d.id,
          requiredBy: id,
        });
    }
    for (const [part, s] of Object.entries(c.instances ?? {})) {
      if(s.paint==='monochrome')gaps.push({code:'monochrome-source-only',id:part,requiredBy:id});
      if (s.replaceable !== undefined && typeof s.replaceable !== 'boolean')
        gaps.push({ code: 'invalid-instance-replaceability', id: part, requiredBy: id });
      for (const component of instanceComponents(s)) if (!(c.requires ?? []).some((d) => d.id === component))
        gaps.push({
          code: 'undeclared-component-dependency',
          id: component,
          requiredBy: id,
        });
      try { validateInstanceComponent(s, c.appearance, B.components); } catch (error) { gaps.push({ code: 'invalid-instance-component', id: part, requiredBy: id, reason: error.message }); }
      try { validateInstancePaint(s, c.appearance, B.system.tokens); } catch (error) { gaps.push({ code: 'invalid-instance-paint', id: part, requiredBy: id, reason: error.message }); }
      walkToken(s.colorToken);
      if (B.system.tokens[s.colorToken]?.type !== 'color')
        gaps.push({
          code: 'token-binding-type-mismatch',
          id: s.colorToken,
          requiredBy: id,
        });
    }
    if (c.appearance)
      for (const p of Object.values(c.appearance.parts))
        for (const v of c.appearance.variants)
          for (const [field, cell] of Object.entries(values(p, v.axes)))
            if (cell.token) {
              walkToken(cell.token);
              if (bindingType(p.kind, field) !== B.system.tokens[cell.token]?.type)
                gaps.push({
                  code: 'token-binding-type-mismatch',
                  id: cell.token,
                  requiredBy: id,
                });
            }
    componentActive.delete(id);
    componentSeen.add(id);
    componentOrder.push(id);
  };
  walkComponent(B.root);
  return {
    status: gaps.length ? 'blocked' : 'ready',
    gaps,
    tokenOrder,
    componentOrder,
  };
}
export function resolved(B, id, seen = new Set()) {
  assert(!seen.has(id), 'token cycle');
  seen.add(id);
  const t = B.system.tokens[id];
  assert(t, 'missing token ' + id);
  return t.alias ? resolved(B, t.alias, seen) : tokenValue(t.type, t.value);
}
export function seal(B) {
  B.system.revision = hash({
    id: B.system.id,
    version: B.system.version,
    mode: B.system.mode,
    tokens: B.system.tokens,
    architecture: B.system.architecture,
  });
  for (const c of Object.values(B.components)) {
    const { revision, systemRef, ...definition } = c;
    c.revision = hash(definition);
    c.systemRef = { id: B.system.id, revision: B.system.revision };
  }
  return B;
}
