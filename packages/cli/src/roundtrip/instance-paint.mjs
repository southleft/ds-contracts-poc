// Explicit per-axis monochrome dependency paint; static declarations remain supported.
import assert from 'node:assert/strict';
export function instancePaint(instance, axes) {
  if (instance.colorByAxis === undefined) return instance.colorToken;
  const { axis, values } = instance.colorByAxis;
  if (!Object.hasOwn(axes, axis) || !Object.hasOwn(values, axes[axis])) throw Error('unmapped instance paint');
  return values[axes[axis]];
}
export function validateInstancePaint(instance, appearance, tokens) {
  if (instance.colorByAxis === undefined) return; // Preserve existing static validation and refusal order.
  if (instance.colorByAxis !== undefined) {
    const c = instance.colorByAxis;
    assert(c && Object.keys(c).sort().join() === 'axis,values' && typeof c.axis === 'string' && c.axis.length && c.values && typeof c.values === 'object' && !Array.isArray(c.values), 'invalid conditional instance paint');
    assert(Object.values(c.values).every(id => typeof id === 'string' && tokens[id]?.type === 'color'), 'instance paint token type');
    if (!appearance) return; // inspectProfile validates the declared domain before capture.
    const axes = (appearance.axes ?? []).filter(a => a.name === c.axis);
    assert.equal(axes.length, 1, 'unknown or ambiguous instance paint axis');
    const domain = axes[0].values.map(v => v.figma);
    assert(domain.every(v => typeof v === 'string') && new Set(domain).size === domain.length, 'ambiguous instance paint domain');
    assert.deepEqual(Object.keys(c.values).sort(), [...domain].sort(), 'instance paint domain');
    assert(appearance.variants.length && appearance.variants.every(v => domain.includes(v.axes[c.axis])), 'unmapped instance paint variant');
    assert.equal(instance.colorToken, instancePaint(instance, appearance.variants[0].axes), 'default instance paint');
    assert(['fills', 'strokes', 'monochrome'].includes(instance.paint ?? 'fills'), 'unsupported instance paint channel');
  }
}
// Serialized into page.evaluate: observe actual paint; declarations alone are insufficient.
export function observePaint({ selector, paint, expected }) {
  const nodes = [...document.querySelectorAll(selector)];
  if (nodes.length !== 1 || nodes[0].tagName.toLowerCase() !== 'svg') throw Error('ambiguous painted SVG');
  const channel = paint === 'strokes' ? 'stroke' : paint === 'fills' ? 'fill' : null;
  if (!channel && paint!=='monochrome') throw Error('unsupported paint channel');
  for (let n = nodes[0]; n; n = n.parentElement) if (getComputedStyle(n).mixBlendMode !== 'normal') throw Error('unsupported SVG blending');
  for (const n of [nodes[0], ...nodes[0].querySelectorAll('*')]) {
    const s = getComputedStyle(n);
    if (!['svg','g','path','circle','ellipse','rect','line','polyline','polygon'].includes(n.tagName.toLowerCase()) || s.opacity !== '1' || s.filter !== 'none' || s.mixBlendMode !== 'normal' || s.clipPath !== 'none' || s.maskImage !== 'none' || s.display === 'none' || s.visibility !== 'visible') throw Error('unsupported painted SVG structure');
    if(paint==='monochrome'&&(n.getAnimations().length||['markerStart','markerMid','markerEnd'].some(k=>s[k]!=='none')||s.vectorEffect!=='none'))throw Error('unsupported monochrome SVG effect');
  }
  const shapes = [...nodes[0].querySelectorAll('path,circle,ellipse,rect,line,polyline,polygon')];
  if (!shapes.length) throw Error('unobserved instance paint');
  const expectedRgb = 'rgb(' + [1, 3, 5].map(i => parseInt(expected.slice(i, i + 2), 16)).join(', ') + ')';
  const mask=[];
  for (const shape of shapes) {
    const s = getComputedStyle(shape);
    if(paint==='monochrome'){
      const active=['fill','stroke'].filter(k=>s[k]!=='none');
      if(active.length!==1||s[active[0]]!==expectedRgb||s[active[0]+'Opacity']!=='1'||active[0]==='stroke'&&!(parseFloat(s.strokeWidth)>0))throw Error('monochrome instance paint differs from selected token');
      mask.push({tag:shape.localName,fill:active[0]==='fill',stroke:active[0]==='stroke'});continue;
    }
    if (s[channel] !== expectedRgb || s[channel + 'Opacity'] !== '1' || s.opacity !== '1' || s[channel === 'fill' ? 'stroke' : 'fill'] !== 'none') throw Error('instance paint differs from selected token');
  }
  return paint==='monochrome'?{value:expected,paint,mask,svg:nodes[0].outerHTML}:{ value: expected, channel, shapes: shapes.length };
}
