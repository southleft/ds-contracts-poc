import assert from 'node:assert/strict';
import path from 'node:path';
import { inspectProfile } from './profile.mjs';
import { declaredInputs } from './files.mjs';
import { hash } from './surface.mjs';

export function profileInspection(P, root) {
  root = path.resolve(root);
  for (const field of ['source', 'story', 'stylesheet'])
    assert(typeof P[field] === 'string' && P[field].length, 'missing profile field: ' + field);
  assert(typeof P.capture?.font?.file === 'string' && typeof P.capture.font.family === 'string', 'missing profile font file or family');
  const B = inspectProfile(P, root), files = declaredInputs(P, root).sort((a, b) => a.file < b.file ? -1 : a.file > b.file ? 1 : 0);
  const tokens = Object.keys(B.system.tokens).sort().map(id => {
    const chain = []; let current = id;
    while (current) { chain.push(current); current = B.system.tokens[current].alias; }
    return { ...B.system.tokens[id], chain, terminalValue: B.system.tokens[chain.at(-1)].value };
  });
  return {
    status: 'declarations-valid', profileSha256: hash(P), root, system: P.system, architecture: P.architecture,
    component: P.component, inputs: { scope: 'declared-only', files }, tokens,
    dependencies: Object.keys(B.components).sort().map(id => ({ id, source: B.components[id].source, requires: B.components[id].requires })),
    variants: P.appearance.variants, parts: P.appearance.parts,
    capture: { ...P.capture, status: 'not-run', ...(P.capture.storyExport?{mode:'plain-csf-object',nativeReady:false,reason:'story-native-ownership-required',note:'Project Storybook annotations are not loaded; source capture only.'}:{}) }, figma: { ...P.figma, status: 'not-contacted' },
    unchecked: ['Module exports and transitive imports', 'Selector matches, rendered styles and token correspondence',
      'Generated outputs and injected styles not listed as declared inputs',
      'Browser and Figma font availability', 'Figma target access and native projection', 'Runtime behavior and source-to-design fidelity'],
  };
}
