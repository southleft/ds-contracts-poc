import assert from 'node:assert/strict';
// A fixed dependency may select another declared SVG for an explicit variant value.
export function instanceComponent(instance, axes) {
  if (instance.componentByAxis === undefined) return instance.component;
  const { axis, values } = instance.componentByAxis;
  if (!Object.hasOwn(axes, axis) || !Object.hasOwn(values, axes[axis])) throw Error('unmapped instance component');
  return values[axes[axis]];
}
export function instanceComponents(instance) {
  return [...new Set([instance.component, ...Object.values(instance.componentByAxis?.values ?? {})])];
}
export function validateInstanceComponent(instance, appearance, components) {
  if (instance.componentByAxis === undefined) return;
  const c = instance.componentByAxis;
  assert(instance.replaceable === false, 'conditional component must be fixed');
  assert(c && Object.keys(c).sort().join() === 'axis,values' && typeof c.axis === 'string' && c.axis.length && c.values && typeof c.values === 'object' && !Array.isArray(c.values), 'invalid conditional instance component');
  assert(Object.values(c.values).length && instanceComponents(instance).every(id => typeof id === 'string' && Object.hasOwn(components, id) && components[id].kind === 'svg'), 'conditional component must reference declared SVGs');
  if (!appearance) return; // inspectProfile checks the uncaptured domain.
  const axes = (appearance.axes ?? []).filter(a => a.name === c.axis);
  assert.equal(axes.length, 1, 'unknown or ambiguous instance component axis');
  const domain = axes[0].values.map(v => v.figma);
  assert(domain.length && domain.every(v => typeof v === 'string') && new Set(domain).size === domain.length, 'ambiguous instance component domain');
  assert.deepEqual(Object.keys(c.values).sort(), [...domain].sort(), 'instance component domain');
  assert(appearance.variants.length && appearance.variants.every(v => domain.includes(v.axes[c.axis])) && domain.every(v => appearance.variants.some(row => row.axes[c.axis] === v)), 'unmapped instance component variant');
  assert.equal(instance.component, instanceComponent(instance, appearance.variants[0].axes), 'default instance component');
}
