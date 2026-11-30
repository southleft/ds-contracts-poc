// Predict only the geometry forced by one changed, bound auto-layout gap.
// All other fields remain in the caller's exact comparison.
export function gapGeometry(appearance, before, expected) {
  const tree = appearance?.parts ?? {};
  const fail = detail => { throw Error('unsupported-gap-layout: ' + detail); };
  for (const original of before.variants) {
    const target = expected.variants.find(v => v.key === original.key);
    if (!target) fail('variant missing');
    const changed = Object.keys(original.parts).filter(id => original.parts[id].tokens?.gap &&
      original.parts[id].styles.gap !== target.parts[id]?.styles.gap);
    if (!changed.length) continue;
    if (changed.length !== 1) fail('multiple gaps changed in one variant');
    const flow = id => Object.keys(tree).filter(child => tree[child].parent === id && original.parts[child]?.styles.visible !== false);
    const main = id => original.parts[id].styles.layout === 'row' ? 'width' :
      original.parts[id].styles.layout === 'column' ? 'height' : fail('unknown layout: ' + id);
    const resize = (id, axis, amount, active = new Set()) => {
      if (!amount) return;
      if (active.has(id)) fail('cyclic layout');
      const next = original.parts[id].styles[axis] + amount;
      if (!Number.isFinite(next) || next <= 0) fail('invalid derived size: ' + id + '.' + axis);
      target.parts[id].styles[axis] = next;
      if (tree[id]?.kind === 'text') return;
      const children = flow(id).filter(child => original.parts[child].styles[axis + '-sizing'] === 'fill');
      if (main(id) === axis && children.length > 1) fail('ambiguous fill allocation: ' + id);
      for (const child of children) resize(child, axis, amount, new Set([...active, id]));
    };
    const id = changed[0], axis = main(id), children = flow(id);
    const amount = (target.parts[id].styles.gap - original.parts[id].styles.gap) * Math.max(0, children.length - 1);
    if (!Number.isFinite(amount)) fail('invalid gap');
    const fill = children.filter(child => original.parts[child].styles[axis + '-sizing'] === 'fill');
    const sizing = original.parts[id].styles[axis + '-sizing'];
    if (sizing === 'hug') {
      if (tree[id]?.parent != null || fill.length) fail('nested hug or hug with fill: ' + id);
      resize(id, axis, amount);
    } else if (sizing === 'fixed' || sizing === 'fill') {
      if (fill.length > 1) fail('ambiguous fill allocation: ' + id);
      if (fill.length) resize(fill[0], axis, -amount);
    } else fail('unknown sizing: ' + id);
  }
  return expected;
}
