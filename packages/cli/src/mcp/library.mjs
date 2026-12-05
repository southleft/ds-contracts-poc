import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { planLibrary, canonical } from './library-plan.mjs';
import { createLibrarySession, executionTools } from './library-session.mjs';
import {runtimePins} from './library-execution.mjs';
const assert = (ok, message) => { if (!ok) throw Error(message); };
const hash = value => createHash('sha256').update(value).digest('hex');
const read = file => {
  const fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
  try { const stat = fs.fstatSync(fd); assert(stat.isFile() && stat.size <= 8e6, 'invalid-library-file'); return fs.readFileSync(fd); }
  finally { fs.closeSync(fd); }
};
const schema = properties => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
export const libraryTools = [
  ...executionTools,
  { name: 'review_library_registration', description: 'Review a declared library: one shared system/font/token map, explicit member tokenIds and placements. Member profiles omit shared system/tokens/figma/capture.font. Validates explicit member prerequisite IDs; does not infer relationships from filenames. Does not execute source or write Figma.', inputSchema: schema({ library: { type: 'object', properties: { version: { const: 1 }, id: { type: 'string' }, name: { type: 'string' }, shared: { type: 'object', description: 'system, tokens, font, figma {fileKey,page}' }, components: { type: 'array', items: { type: 'object', description: 'id, tokenIds, profile, x, y, requires; optional references or explicitly declared callerContexts' } } }, required: ['version', 'id', 'name', 'shared', 'components'], additionalProperties: false } }) },
  { name: 'register_library', description: 'Save the exact reviewed library digest after rechecking all source inputs. Immutable declarations only: no capture, conversion or Figma write.', inputSchema: schema({ digest: { type: 'string', pattern: '^[a-f0-9]{64}$' } }) },
  { name: 'library_status', description: 'Read the saved library inventory and identify inputs changed since registration. Registration is not capture or conversion success.', inputSchema: schema({}) },
];

export function readLibraryRegistration(config, approved) {
  const directory=config.session+'.library';
  assert(fs.realpathSync(directory) === directory, 'library-directory-changed');
  const value = JSON.parse(read(path.join(directory, 'library.json')));
  assert(value.digest === hash(canonical(value.plan)) && value.plan.root === config.root && value.plan.session === config.session, 'saved-library-mismatch');
  if (approved) assert(value.digest === approved, 'registered-library-changed');
  for (const member of value.plan.members) {
    assert(/^[a-z0-9][a-z0-9-]{0,63}$/.test(member.id), 'invalid-saved-library-member');
    assert(hash(read(path.join(directory, member.id + '.json'))) === hash(canonical(member.profile)), 'library-member-profile-changed');
  }
  return value;
}

export function createLibraryRegistry(config, componentWorkflow, connect) {
  config = { ...config, root: fs.realpathSync(config.root), session: fs.existsSync(config.session) ? fs.realpathSync(config.session) : path.join(fs.realpathSync(path.dirname(path.resolve(config.session))), path.basename(config.session)) };
  const directory = config.session + '.library';
  let execution, draft, approved, closed = false, epoch = 0;
  const saved = () => readLibraryRegistration(config,approved);
  if (fs.existsSync(directory)) approved = saved().digest;
  const changes = plan => plan.members.flatMap(member => member.inspection.registrationFiles.flatMap(input => {
    try { if (fs.realpathSync(input.file) === input.resolvedFile && input.resolvedFile.startsWith(config.root + path.sep) && hash(read(input.resolvedFile)) === input.sha256) return []; }
    catch { /* Missing or replaced input remains a visible stale member. */ }
    return [{ component: member.id, file: input.file }];
  }));
  return {
    cancel: async () => { epoch++; draft = undefined; try { await execution?.cancel(); } finally { await componentWorkflow.cancel(); } },
    close: async () => { closed = true; epoch++; draft = undefined; try { await execution?.close(); } finally { await componentWorkflow.close(); } },
    async call(name, args = {}) {
      assert(!closed, 'library-host-closed');
      const tool = libraryTools.find(t => t.name === name);
      if (!tool) return componentWorkflow.call(name, args);
      assert(!approved || fs.existsSync(directory), 'registered-library-missing: restore it or use a new session');
      assert(args && typeof args === 'object' && !Array.isArray(args) && Object.keys(args).every(k => Object.hasOwn(tool.inputSchema.properties, k)) && (tool.inputSchema.required ?? []).every(k => Object.hasOwn(args, k)), 'invalid-library-arguments');
      if (executionTools.some(t => t.name === name)) {
        assert(fs.existsSync(directory), 'library-registration-required');
        execution ??= createLibrarySession(config, saved, connect); return execution.call(name, args);
      }
      if (name === 'library_status') {
        if (!fs.existsSync(directory)) return { status: 'library-registration-required' };
        const { plan, digest } = saved();
        return { status: fs.existsSync(path.join(directory, '.execution-started')) ? 'registered-with-execution-record' : 'registered-not-captured', execution: fs.existsSync(path.join(directory, '.execution-started')) ? 'library_execution_status' : 'not-run', digest, id: plan.id, name: plan.name, order: plan.order,
          members: plan.members.map(m => ({ id: m.id, source: m.profile.source, variants: m.profile.appearance.variants.length, requires: m.requires, dependencies: m.profile.dependencies })),
          tokenConsumers: plan.tokenConsumers, inputReaders: plan.inputReaders, changedSinceRegistration: changes(plan), limits: plan.limits };
      }
      assert(!fs.existsSync(directory), 'library-registration-locked: use a new library session');
      if (name === 'review_library_registration') {
        draft = undefined; const started = epoch, plan = await planLibrary(config, args.library);
        assert(!closed && epoch === started, 'library-review-cancelled');
        const digest = hash(canonical(plan)); draft = { plan, digest };
        return { status: 'library-registration-review', digest, order: plan.order, members: plan.members,
          tokenConsumers: plan.tokenConsumers, inputReaders: plan.inputReaders, limits: plan.limits, next: 'Review shared ownership, each source/variant/dependency, build commands and targets; register_library with this digest.' };
      }
      assert(draft && args.digest === draft.digest, 'library-review-required');
      assert(changes(draft.plan).length === 0, 'library-inputs-changed: review again');
      const temporary = fs.mkdtempSync(directory + '-');
      try {
        for (const m of draft.plan.members) fs.writeFileSync(path.join(temporary, m.id + '.json'), canonical(m.profile), { flag: 'wx', mode: 0o600 });
        fs.writeFileSync(path.join(temporary, 'library.json'), canonical(draft), { flag: 'wx', mode: 0o600 });
        if(draft.plan.members.some(m=>Object.keys(m.references??{}).length||m.profile.capture?.storyExport!==undefined)){
          fs.writeFileSync(path.join(temporary,'.execution.json'),canonical({version:1,binding:draft.digest,runtime:runtimePins(config),members:Object.fromEntries(draft.plan.order.map(id=>[id,{status:'pending',attempts:[]}]))}),{flag:'wx',mode:0o600});
          fs.writeFileSync(path.join(temporary,'.execution-started'),draft.digest,{flag:'wx',mode:0o600});
        }
        fs.renameSync(temporary, directory);
      } finally { fs.rmSync(temporary, { recursive: true, force: true }); }
      approved = draft.digest; draft = undefined;
      return { status: 'library-registered', digest: approved, directory, next: 'library_status', execution: 'not-run' };
    },
  };
}
