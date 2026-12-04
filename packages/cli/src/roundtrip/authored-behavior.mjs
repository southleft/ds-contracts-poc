import { authoredDisclosure } from './authored-disclosure.mjs';
import { authoredField } from './authored-field.mjs';
import { authoredButton } from './authored-button.mjs';
import assert from 'node:assert/strict';
import { ContractSchema } from '../../../../scripts/contract-schema.ts';
import { checkableStamp } from '../../../../core/figma-checkable-behavior.ts';
import { canonical, hash, values } from './surface.mjs';

// An explicit declaration accompanies measured appearance; it never proves source equivalence.
export function authoredBehavior(component, appearance = component.appearance) {
  const capsule = component.authoredBehavior;
  if (capsule === undefined) return;
  const require = (ok, why) => assert(ok, 'authored-behavior-invalid: ' + why);
  const same = (a, b) => canonical(a) === canonical(b);
  require(capsule.source?.path && hash(capsule.declaration) === capsule.source.sha256, 'declaration identity');
  const contract = ContractSchema.parse(JSON.parse(capsule.declaration));
  if (contract.semantics.element === 'button') return authoredButton(component, contract, appearance, {captured: appearance === component.appearance});
  const field=authoredField(component,contract,appearance);if(field)return field;
  const disclosure=authoredDisclosure(component,contract,appearance);if(disclosure)return disclosure;
  const stamp = checkableStamp(contract);
  require(stamp, 'unsupported declaration');
  require(component.behavior?.source.export === contract.bindings.code.anchors.export, 'public export');
  require(Object.values(component.instances ?? {}).every(i => i.replaceable === false), 'replaceable dependency');
  const result = { semantics: { element: 'label', checkable: stamp }, propNames: {}, propertyDefinitions: {} };
  for (const p of stamp.props) {
    const name = p.bindings.figma.property;
    result.propNames[name] = p.name;
    result.propertyDefinitions[name] = p.type === 'text' ? { type: 'TEXT', defaultValue: p.default } : {
      type: 'VARIANT', defaultValue: p.bindings.figma.values?.[p.default] ?? p.default,
      variantOptions: p.type.enum.map(v => p.bindings.figma.values?.[v] ?? v).sort(),
    };
  }
  if (!appearance) return result;
  const { axes, props, parts, variants } = appearance;
  const enums = stamp.props.filter(p => p.type !== 'text'), texts = stamp.props.filter(p => p.type === 'text');
  const input = (row, p, fallback) => { const props = { ...capsule.captureProps, ...row.props }; return props[p.bindings.code.prop] === undefined ? fallback : props[p.bindings.code.prop]; };
  require(axes.length === enums.length && props.length === texts.length, 'property inventory');
  const unconditional = id => {
    const p = parts[id];
    require(p && !p.presentWhen && variants.every(v => !p.styles || values(p, v.axes).visible?.value !== false), 'conditional or missing part: ' + id);
    return p;
  };
  require(unconditional('root').kind === 'frame' && !parts.root.parent && (parts.root.element ?? parts.root.code?.element) === 'label', 'root host');
  for (let i = 1; i < stamp.path.length - 1; i++) {
    const p = unconditional(stamp.path[i]);
    require(p.kind === 'frame' && p.parent === stamp.path[i - 1], 'input host');
  }
  require(!parts[stamp.path.at(-1)], 'occupied input name');
  for (const p of enums) {
    const name = p.bindings.figma.property, axis = axes.filter(a => a.name === name);
    const code = v => p.bindings.code.values ? p.bindings.code.values[v] : v, label = v => p.bindings.figma.values?.[v] ?? v;
    require(axis.length === 1 && axis[0].prop === p.bindings.code.prop && same(axis[0].default, code(p.default)), 'axis identity: ' + name);
    require(same(axis[0].values, p.type.enum.map(v => ({ figma: label(v), code: code(v) }))), 'axis domain: ' + name);
    require(variants[0].axes[name] === label(p.default), 'first variant must use authored defaults');
    require(p.type.enum.every(v => variants.some(row => row.axes[name] === label(v))), 'missing axis value');
    for (const row of variants) {
      const value = p.type.enum.find(v => label(v) === row.axes[name]);
      require(value !== undefined && same(input(row, p, code(p.default)), code(value)), 'variant input: ' + name);
    }
  }
  for (const p of texts) {
    const name = p.bindings.figma.property, prop = props.filter(q => q.name === name);
    require(prop.length === 1 && prop[0].figma === name && prop[0].prop === p.bindings.code.prop && prop[0].type === 'text' && prop[0].default === p.default, 'text identity: ' + name);
    const bound = Object.entries(parts).filter(([, part]) => part.binds?.text === name);
    require(bound.length === 1 && unconditional(bound[0][0]).kind === 'text', 'text binding: ' + name);
    if (bound[0][1].styles) require(variants.every(row => values(bound[0][1], row.axes).text?.value === p.default), 'observed text: ' + name);
    for (const row of variants) require(input(row, p, p.default) === p.default, 'text input: ' + name);
  }
  for (const row of variants) require(Object.keys({ ...capsule.captureProps, ...row.props }).every(key => stamp.props.some(p => p.bindings.code.prop === key)), 'undeclared input');
  return result;
}
