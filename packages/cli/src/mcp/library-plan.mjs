import { realpathSync } from 'node:fs';
import { createRegisteredWorkflow } from './registration.mjs';
import {validateCallerContexts} from './caller-context.mjs';
import {validateReferences} from './component-references.mjs';
const assert = (value, message) => { if (!value) throw Error(message); };
export const canonical = value => JSON.stringify(value, (_, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v);
const object = v => v && typeof v === 'object' && !Array.isArray(v);
const keys = (value, allowed) => assert(object(value) && Object.keys(value).every(k => allowed.includes(k)), 'invalid-library-fields');
const slug = value => typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(value);

export async function planLibrary(config, input) {
  keys(input, ['version', 'id', 'name', 'shared', 'components']);
  assert(input.version === 1 && slug(input.id) && typeof input.name === 'string' && input.name.trim() && input.name.length <= 120, 'invalid-library-identity');
  keys(input.shared, ['system', 'tokens', 'font', 'figma']);
  keys(input.shared.figma, ['fileKey', 'page']);
  assert(object(input.shared.tokens) && object(input.shared.font), 'library-shared-inputs-required');
  assert(Array.isArray(input.components) && input.components.length > 0 && input.components.length <= 50, 'library-component-count');
  const members = new Map(), targets = new Set();
  for (const component of input.components) {
    keys(component, ['id', 'tokenIds', 'profile', 'x', 'y', 'requires', 'references', 'callerContexts']);
    assert(component.id !== 'library', 'reserved-library-component: library');
    assert(slug(component.id) && !members.has(component.id), 'duplicate-or-invalid-library-component');
    const p = component.profile;
    assert(object(p) && p.component?.id === component.id && !Object.hasOwn(p, 'system') && !Object.hasOwn(p, 'tokens') && !Object.hasOwn(p, 'figma') && object(p.capture) && !Object.hasOwn(p.capture, 'font'), 'library-shared-input-override');
    assert(Number.isFinite(component.x) && Number.isFinite(component.y), 'library-placement-required');
    const target = canonical([component.x, component.y]);
    assert(!targets.has(target), 'duplicate-library-placement'); targets.add(target);
    assert(Array.isArray(component.tokenIds) && new Set(component.tokenIds).size === component.tokenIds.length && component.tokenIds.every(t => typeof t === 'string' && Object.hasOwn(input.shared.tokens, t)), 'unknown-or-duplicate-library-token');
    const profile = JSON.parse(canonical({ ...p, system: input.shared.system,
      tokens: Object.fromEntries(component.tokenIds.map(t => [t, input.shared.tokens[t]])),
      capture: { ...p.capture, font: input.shared.font },
      figma: { ...input.shared.figma, prefix: input.id + ' / ' + component.id, x: component.x, y: component.y, tokenLineage: true } }));
    const workflow = createRegisteredWorkflow({ ...config, session: config.session + '.library-' + component.id }, () => { throw Error('library-review-must-not-connect'); });
    let review;
    try { review = await workflow.call('review_component_registration', { profile }); }
    finally { await workflow.close(); }
    assert(Array.isArray(component.requires) && component.requires.every(slug) && new Set(component.requires).size === component.requires.length, 'invalid-library-prerequisites');
    members.set(component.id, { id: component.id, profile, inspection: review.inspection, requires: [...component.requires].sort(), ...(component.callerContexts===undefined?{}:{callerContexts:component.callerContexts}), ...(component.references === undefined ? {} : {references:component.references}) });
  }
  for (const member of members.values()) for (const id of member.requires) assert(members.has(id), 'unknown-library-prerequisite: ' + id);
  const order = [], visiting = new Set(), visited = new Set();
  const visit = id => {
    assert(!visiting.has(id), 'library-dependency-cycle: ' + id);
    if (visited.has(id)) return;
    visiting.add(id); for (const dependency of members.get(id).requires) visit(dependency);
    visiting.delete(id); visited.add(id); order.push(id);
  };
  for (const id of [...members.keys()].sort()) visit(id);
  for(const id of order){const member=members.get(id);validateCallerContexts(member,[...members.values()]);const references=validateReferences(member,[...members.values()]),children=[...Object.values(references).map(r=>r.id),...Object.values(member.callerContexts??{}).flat().map(d=>d.member)];if(!children.length)continue;
    const files=new Map();for(const p of [...member.inspection.registrationFiles,...children.flatMap(id=>members.get(id).inspection.registrationFiles)]){assert(!files.has(p.file)||files.get(p.file).sha256===p.sha256,'conflicting-library-input: '+p.file);files.set(p.file,p);}
    member.inspection.registrationFiles=[...files.values()].sort((a,b)=>a.file.localeCompare(b.file));
  }
  const tokenConsumers = Object.fromEntries(Object.keys(input.shared.tokens).sort().map(token => [token, order.filter(id => Object.hasOwn(members.get(id).profile.tokens, token))]));
  assert(Object.values(tokenConsumers).every(consumers => consumers.length), 'unused-library-token');
  const inputReaders = {}, inputHashes = {};
  for (const id of order) for (const input of members.get(id).inspection.registrationFiles) {
    const file = realpathSync(input.file); input.resolvedFile = file;
    assert(!Object.hasOwn(inputHashes, file) || inputHashes[file] === input.sha256, 'conflicting-library-input: ' + file);
    inputHashes[file] = input.sha256;
    const readers = inputReaders[file] ??= []; if (!readers.includes(id)) readers.push(id);
  }
  return { version: 1, id: input.id, name: input.name, root: config.root, session: config.session, order,
    members: order.map(id => members.get(id)), tokenConsumers, inputReaders,
    limits: ['Declared cohort only; no whole-system coverage claim.', 'Native variable collections remain separately scoped per component; shared source changes require all affected projections to synchronize.', 'Declared member prerequisites control execution order; they do not relink native instances.', 'Nested glyph/component dependencies remain owned and checked by each existing component workflow. No native deduplication is implied.'] };
}
