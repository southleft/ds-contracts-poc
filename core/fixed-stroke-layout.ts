import { canonicalJson } from './contract-provenance.js';
import { walkAnatomy, type Contract } from '../scripts/contract-schema.js';

/** Keep a fixed stroke viewport inside its nonshrinking flex item. */
export function containStrokeFlow(contract: Contract, resolve: (ref: string) => unknown): number {
  const walked = walkAnatomy(contract), names = new Set(walked.map(w => w.name));
  const parents = new Map(walked.flatMap(({part}) => Object.values(part.parts ?? {}).map(child => [child, part] as const)));
  let count = 0;
  for (const { part, name } of walkAnatomy(contract)) {
    if (!part.tokens?.['flex-shrink'] || String(resolve(part.tokens['flex-shrink'])) !== '0' ||
      Object.keys(part.tokens).some(k => !['width', 'height', 'flex-shrink'].includes(k)) ||
      !part.tokens.width || !part.tokens.height ||
      Object.keys(part).some(k => !['tokens', 'declared', 'visibleWhen', 'parts'].includes(k)) ||
      Object.keys(part.declared ?? {}).join() !== 'position' || part.declared?.position !== 'relative' ||
      !part.parts || !Object.values(part.parts).length ||
      !Object.values(part.parts).every(child => child.shape?.kind === 'stroked-path')) continue;

    // Native capture can put shrink on the inner fixed viewport again. Reuse its
    // neutral, equally sized flex parent instead of adding a layer on each return.
    const parent = parents.get(part), layout = parent?.layout;
    if (parent && layout && ['row', 'column'].includes(layout.direction ?? '') &&
      Object.keys(layout).every(k => ['direction', 'align', 'display'].includes(k)) &&
      (layout.align === undefined || layout.align === 'start') && (layout.display === undefined || layout.display === 'flex') &&
      Object.keys(parent).every(k => ['layout', 'tokens', 'visibleWhen', 'parts'].includes(k)) &&
      Object.values(parent.parts ?? {}).length === 1 &&
      Object.keys(parent.tokens ?? {}).every(k => ['width', 'height'].includes(k)) &&
      parent.tokens?.width === part.tokens.width && parent.tokens?.height === part.tokens.height &&
      canonicalJson(parent.visibleWhen ?? null) === canonicalJson(part.visibleWhen ?? null)) {
      parent.tokens['flex-shrink'] = part.tokens['flex-shrink'];
      delete part.tokens['flex-shrink'];
      count++;
      continue;
    }
    const drawing = {
      tokens: { width: part.tokens.width, height: part.tokens.height },
      declared: { position: 'relative' },
      parts: part.parts,
    };
    let child = name + 'Drawing';
    while (names.has(child)) child += 'Drawing';
    names.add(child);
    part.parts = { [child]: drawing };
    count++;
  }
  return count;
}
