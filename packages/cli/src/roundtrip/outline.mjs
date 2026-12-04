// A pinned transparent frame carries an outline without changing the content's layout.
// Serialized into Figma; keep every runtime dependency in the explicit context.
export function outlineFrame(action, root, source, context) {
  const matches = root.children.filter(n => n.getSharedPluginData('ds_contracts_roundtrip_v1', 'outline') === 'v1');
  if (action === 'create' && source['outline-style'] === 'solid') {
    if (matches.length || root.clipsContent || !Number.isFinite(root.cornerRadius) || root.cornerRadius < 0 || root.cornerSmoothing) throw Error('unsupported outline root');
    const offset = source['outline-offset'], width = source['outline-width'];
    if (!Number.isFinite(offset) || offset < 0 || !Number.isFinite(width) || width <= 0) throw Error('unsupported outline geometry');
    const n = context.track(context.figma.createFrame()); root.appendChild(n); n.name = '__ds_outline__';
    n.setSharedPluginData('ds_contracts_roundtrip_v1', 'outline', 'v1'); n.layoutPositioning = 'ABSOLUTE'; n.layoutMode = 'HORIZONTAL';
    n.fills = []; n.clipsContent = false; n.resize(root.width + 2 * offset, root.height + 2 * offset); n.x = n.y = -offset;
    n.cornerRadius = root.cornerRadius + offset; n.strokeWeight = width; n.strokeAlign = 'OUTSIDE';
    n.constraints = {horizontal: 'STRETCH', vertical: 'STRETCH'};
    const paint = {type: 'SOLID', color: context.rgb(source['outline-color'])};
    n.strokes = [context.tokens['outline-color'] ? context.figma.variables.setBoundVariableForPaint(paint, 'color', context.vars[context.tokens['outline-color']]) : paint];
    if (context.tokens['outline-width']) n.setBoundVariable('strokeWeight', context.vars[context.tokens['outline-width']]);
    return n;
  }
  if (matches.length > 1) throw Error('ambiguous outline decoration');
  const n = matches[0];
  if (!n) return {styles: {'outline-style': 'none', 'outline-color': null, 'outline-width': null, 'outline-offset': null}, tokens: {}};
  const offset = -n.x, p = n.strokes[0];
  if (root.clipsContent || !Number.isFinite(root.cornerRadius) || root.cornerRadius < 0 || root.cornerSmoothing || !['NORMAL','PASS_THROUGH'].includes(root.blendMode) ||
      n.name !== '__ds_outline__' || n.type !== 'FRAME' || !n.visible || n.opacity !== 1 || n.rotation || n.effects.length || n.isMask || n.children.length || n.fills.length || n.clipsContent || n.cornerSmoothing ||
      !['NORMAL','PASS_THROUGH'].includes(n.blendMode) || n.layoutPositioning !== 'ABSOLUTE' || n.constraints.horizontal !== 'STRETCH' || n.constraints.vertical !== 'STRETCH' ||
      !Number.isFinite(offset) || offset < 0 || n.y !== -offset || Math.abs(n.width - root.width - 2 * offset) > 1e-4 || Math.abs(n.height - root.height - 2 * offset) > 1e-4 || n.cornerRadius !== root.cornerRadius + offset ||
      n.strokes.length !== 1 || p.type !== 'SOLID' || p.visible === false || (p.opacity ?? 1) !== 1 || (p.blendMode ?? 'NORMAL') !== 'NORMAL' || n.dashPattern.length || n.strokeAlign !== 'OUTSIDE' || !Number.isFinite(n.strokeWeight) || n.strokeWeight <= 0)
    throw Error('unsupported outline decoration');
  const sides = ['strokeTopWeight','strokeRightWeight','strokeBottomWeight','strokeLeftWeight'].map(k => n.boundVariables?.[k]);
  if (sides.some(Boolean) && !sides.every(a => a?.type === 'VARIABLE_ALIAS' && a.id === sides[0]?.id)) throw Error('unsupported outline side bindings');
  if (n.boundVariables?.strokeWeight && sides[0] && n.boundVariables.strokeWeight.id !== sides[0].id) throw Error('conflicting outline width bindings');
  const alias = n.boundVariables?.strokeWeight ?? sides[0], widthToken = alias && !Array.isArray(alias) && context.tokenFor(alias);
  if (alias && (!widthToken || context.B.system.tokens[widthToken]?.type !== 'dimension')) throw Error('unsupported outline width binding');
  return {node: n, styles: {'outline-style': 'solid', 'outline-color': context.hex(p.color), 'outline-width': n.strokeWeight, 'outline-offset': offset},
    tokens: {'outline-color': context.tokenFor(p.boundVariables?.color), ...(widthToken ? {'outline-width': widthToken} : {})}};
}
