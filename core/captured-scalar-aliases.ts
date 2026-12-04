/** Selected numeric alias graphs; units require matching native consumer evidence. */
import { isDumpSet, type DumpNode, type DumpVariableConsumer, type DumpVariable } from '../extract/figma/types.js';
import { canonicalJson } from './contract-provenance.js';
import type { CapturedTokenEntry } from './captured-tokens.js';
type Unit = 'dimension' | 'number';
const fail = (s: string): never => {
  throw Error('captured-scalar-alias-invalid:' + s);
};
const object = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
export function joinedAliases(entries: CapturedTokenEntry[]): CapturedTokenEntry[] {
  const modes = new Map<string, string>(),
    ids = new Map<string, string>();
  for (const e of entries) {
    const s = e.source!,
      key = canonicalJson([s.collectionId, s.modeId]),
      value = canonicalJson(e);
    if (modes.has(key) && modes.get(key) !== s.modeName) fail('mixed graph mode conflict');
    modes.set(key, s.modeName);
    if (ids.has(s.variableId) && ids.get(s.variableId) !== value) fail('mixed graph identity conflict');
    ids.set(s.variableId, value);
  }
  return entries;
}
export function scalarAliases(
  dump: Record<string, unknown>,
  pathFor: (s: string) => string,
  ordinary: Array<[string, DumpVariableConsumer]>,
): CapturedTokenEntry[] {
  const units = new Map<string, Set<Unit>>(),
    blocked = new Set<string>();
  const unit = (id: string, type: Unit) => units.set(id, new Set([...(units.get(id) ?? []), type]));
  const readUnit = (id: string): Unit => {
    const values = units.get(id);
    if (blocked.has(id) || values?.size !== 1) return fail('unobserved or incompatible units:' + id);
    return [...values][0];
  };
  const allowed = new Set(ordinary.map(([, c]) => c));
  const observe = (n: DumpNode, name: string | undefined, value: unknown, type: Unit, unsupported = false) => {
    if (!name) return;
    const matches = Object.entries(n.variableConsumers ?? {}).filter(
      ([, c]) => allowed.has(c) && c.resolvedType === 'FLOAT' && c.name === name,
    );
    for (const [id, c] of matches) {
      if (
        matches.length !== 1 ||
        unsupported ||
        typeof value !== 'number' ||
        !Number.isFinite(value) ||
        typeof c.value !== 'number' ||
        !(value === c.value || value === Math.fround(c.value))
      )
        blocked.add(id);
      else unit(id, type);
    }
  };
  const strokeIds=new Set<string>();
  const walk = (n: DumpNode) => {
    if(n.sourceStrokeWeightBinding)strokeIds.add(n.sourceStrokeWeightBinding);
    const values: Record<string, unknown> = {
      width: n.localGeometry?.localSize.width ?? n.fixedSize?.width ?? n.bbox?.width,
      height: n.localGeometry?.localSize.height ?? n.fixedSize?.height ?? n.bbox?.height,
      itemSpacing: n.layout?.spacing,
      counterAxisSpacing: n.layout?.rowSpacing,
      cornerRadius: n.cornerRadius,
      strokeWeight: n.strokeWeight,
      opacity: n.opacity,
    };
    for (const [i, side] of ['Top', 'Right', 'Bottom', 'Left'].entries()) {
      values['padding' + side] = n.layout?.padding[i];
      values['stroke' + side + 'Weight'] = n.strokeWeights?.[side.toLowerCase() as 'top'] ?? n.strokeWeight;
    }
    for (const [i, corner] of ['topLeft', 'topRight', 'bottomRight', 'bottomLeft'].entries())
      values[corner + 'Radius'] = n.cornerRadii?.[i] ?? n.cornerRadius;
    for (const [field, name] of Object.entries(n.bound ?? {}))
      observe(n, name, values[field], field === 'opacity' ? 'number' : 'dimension', !Object.hasOwn(values, field));
    observe(n, n.text?.fontWeightVar, n.text?.fontWeight, 'number');
    observe(n, n.text?.fontSizeVar, n.text?.fontSize, 'dimension');
    observe(n, n.text?.lineHeightVar, n.text?.lineHeight, 'dimension', n.text?.lineHeightUnit !== undefined);
    for (const c of n.children ?? []) walk(c);
    for (const c of n.instanceStrokeGroup?.children??[]) walk({...c,name:'stroke',type:'VECTOR'});
  };
  for (const s of Object.values(dump)) if (isDumpSet(s)) s.variants.forEach(walk);
  const roots = ordinary.filter(
    ([id, c]) => c.resolvedType === 'FLOAT' && (strokeIds.has(id) || (c.selectedValue as any)?.type === 'VARIABLE_ALIAS' || c.aliasChain?.length),
  );
  if (!roots.length) return [];
  for (const [, c] of roots)
    if (typeof c.value !== 'number' || !Number.isFinite(c.value)) throw Error('captured-alias-type-unsupported:' + c.name);
  const rows = new Map<
      string,
      { id: string; name: string; collectionId: string; modeId: string; modeName: string; value: number; selectedValue: any; type: Unit }
    >(),
    names = new Map<string, string>(),
    paths = new Map<string, string>(),
    modes = new Map<string, string>();
  const edge = (v: unknown) => {
    if (typeof v === 'number' && Number.isFinite(v)) return undefined;
    if (!object(v) || Object.keys(v).sort().join() !== 'id,type' || v.type !== 'VARIABLE_ALIAS' || typeof v.id !== 'string' || !v.id)
      return fail('invalid selected value');
    return v.id as string;
  };
  const consume = ([id, c]: [string, DumpVariableConsumer], type: Unit) => {
    if (
      !object(c) ||
      Object.keys(c).some(
        (k) => !['name', 'collectionId', 'modeId', 'modeName', 'resolvedType', 'value', 'selectedValue', 'aliasChain'].includes(k),
      ) ||
      (c.aliasChain !== undefined && !Array.isArray(c.aliasChain))
    )
      return fail('consumer shape');
    const chain = [{ id, ...c }, ...(c.aliasChain ?? [])];
    if (chain.length > 10) return fail('depth:' + c.name);
    const seen = new Set<string>();
    for (let i = 0; i < chain.length; i++) {
      const r = chain[i];
      if (
        !object(r) ||
        Object.keys(r).some(
          (k) =>
            ![
              'id',
              'name',
              'collectionId',
              'modeId',
              'modeName',
              'resolvedType',
              'value',
              'selectedValue',
              ...(i === 0 ? ['aliasChain'] : []),
            ].includes(k),
        ) ||
        (['id', 'name', 'collectionId', 'modeId', 'modeName'] as const).some((k) => typeof r[k] !== 'string' || !r[k]) ||
        r.resolvedType !== 'FLOAT' ||
        typeof r.value !== 'number' ||
        !Number.isFinite(r.value)
      )
        return fail('incomplete numeric identity');
      if (seen.has(r.id)) return fail('cycle:' + r.name);
      seen.add(r.id);
      if (r.value !== c.value) return fail('resolved value differs:' + r.name);
      const next = edge(r.selectedValue);
      if (next ? chain[i + 1]?.id !== next : i !== chain.length - 1 || r.selectedValue !== r.value)
        return fail('missing or conflicting edge:' + r.name);
      unit(r.id, type);
      readUnit(r.id);
      if (names.has(r.name) && names.get(r.name) !== r.id) return fail('name identity conflict:' + r.name);
      names.set(r.name, r.id);
      const mode = canonicalJson([r.collectionId, r.modeId]);
      if (modes.has(mode) && modes.get(mode) !== r.modeName) return fail('mode name conflict');
      modes.set(mode, r.modeName);
      const path = pathFor(r.name);
      if (path.split('.').some((p) => !p || ['__proto__', 'constructor', 'prototype'].includes(p))) return fail('path:' + r.name);
      if (paths.has(path) && paths.get(path) !== r.id) return fail('path identity conflict:' + path);
      paths.set(path, r.id);
      const row = {
        id: r.id,
        name: r.name,
        collectionId: r.collectionId,
        modeId: r.modeId,
        modeName: r.modeName,
        value: r.value,
        selectedValue: r.selectedValue,
        type,
      };
      if (rows.has(r.id) && canonicalJson(rows.get(r.id)) !== canonicalJson(row)) return fail('selected context conflict:' + r.name);
      rows.set(r.id, row);
    }
  };
  for (const root of roots) consume(root, readUnit(root[0]));
  for (const row of ordinary) if (rows.has(row[0]) || names.has(row[1].name)) consume(row, readUnit(row[0]));
  const table = (dump._variables ?? {}) as Record<string, DumpVariable>;
  return [...rows.values()].map((r) => {
    const global = table[r.name];
    if (
      global &&
      (global.type !== 'FLOAT' ||
        global.value !== r.value ||
        (global.modes?.[r.modeName] !== undefined && global.modes[r.modeName] !== r.value))
    )
      return fail('table conflict:' + r.name);
    const target = edge(r.selectedValue);
    return {
      name: r.name,
      path: pathFor(r.name),
      type: r.type,
      value: r.type === 'number' ? String(r.value) : r.value + 'px',
      ...(target ? { reference: '{' + pathFor(rows.get(target)!.name) + '}' } : {}),
      source: {
        variableId: r.id,
        collectionId: r.collectionId,
        modeId: r.modeId,
        modeName: r.modeName,
        scope: 'selected-mode',
        tier: 'unspecified',
      },
    };
  });
}
