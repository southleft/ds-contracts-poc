import { walkAnatomy, type Contract } from '../scripts/contract-schema.js';

/** Keep a fixed stroke viewport inside its nonshrinking flex item. */
export function containStrokeFlow(contract: Contract, resolve: (ref: string) => unknown): number {
  const names = new Set(walkAnatomy(contract).map(w => w.name));
  let count = 0;
  for (const { part, name } of walkAnatomy(contract)) {
    if (!part.tokens?.['flex-shrink'] || String(resolve(part.tokens['flex-shrink'])) !== '0' ||
      Object.keys(part.tokens).some(k => !['width', 'height', 'flex-shrink'].includes(k)) ||
      !part.tokens.width || !part.tokens.height ||
      Object.keys(part).some(k => !['tokens', 'declared', 'visibleWhen', 'parts'].includes(k)) ||
      Object.keys(part.declared ?? {}).join() !== 'position' || part.declared?.position !== 'relative' ||
      !part.parts || !Object.values(part.parts).length ||
      !Object.values(part.parts).every(child => child.shape?.kind === 'stroked-path')) continue;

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
