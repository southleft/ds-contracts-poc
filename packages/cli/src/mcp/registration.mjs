import {generationEntry,generationTool} from './generation.mjs';
import {figmaBackend} from './workflow.mjs';
import {diagnoseComponent} from './diagnostics.mjs';
import { existsSync, realpathSync, readFileSync, writeFileSync, mkdtempSync, renameSync, rmSync, openSync, closeSync, fstatSync, statSync, constants } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { profileInspection } from '../roundtrip/profile-inspection.mjs';
import { createWorkflow, workflowTools } from './workflow.mjs';
const assert = (ok, message) => { if (!ok) throw Error(message); };
const canonical = value => JSON.stringify(value, (_, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v);
const hash = value => createHash('sha256').update(value).digest('hex');
const read = file => { const fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK); try { const s = fstatSync(fd); assert(s.isFile() && s.size <= 8e6, 'invalid-registration-file'); return readFileSync(fd); } finally { closeSync(fd); } };
const fields = {
  source: 'Component source file, relative to the registered source root.', story: 'Story or equivalent reviewed variant declaration file.', stylesheet: 'Component stylesheet file.',
  system: 'System id, name, version and mode.', component: 'Stable component id, display name and actual React export.', architecture: 'Declared token tiers and ownership.',
  appearance: 'Actual variants and props; parts with selectors, sizing and token bindings. Do not invent observed values.',
  tokens: 'Token ids mapped to their real files and primitive/semantic/component tiers.', dependencies: 'Referenced components or SVGs, source files and selectors; empty object if none.',
  instances: 'Declared dependency uses; empty object if none.', capture: 'Exact local font file/family/styles, props, width, build command/args, styles, inputs and generated files. Review build commands before capture.',
  figma: 'Authorized fileKey, existing page name, unique prefix, x and y placement. Creates a linked set; never adopts an unrelated set by name.',
};
export const registrationTools = [
  { name: 'registration_requirements', description: 'Start here: show the source location and inputs needed to register one component. Does not execute code or contact Figma.', inputSchema: { type: 'object', properties: {}, additionalProperties: false } },
  { name: 'review_component_registration', description: 'Validate a proposed profile without running it. Explain the returned source files, variants, build commands, Figma target and limits before registering its digest.', inputSchema: { type: 'object', properties: { profile: { type: 'object', properties: { version: { const: 1 }, ...Object.fromEntries(Object.entries(fields).map(([k, description]) => [k, { description }])) }, required: ['version', ...Object.keys(fields).filter(k => k !== 'architecture')] } }, required: ['profile'], additionalProperties: false } },
  { name: 'register_component', description: 'Save the exact reviewed registration digest and recheck its declared files. This enables capture; it does not execute source or write Figma. Registration is immutable; use a new session for a different component/profile.', inputSchema: { type: 'object', properties: { digest: { type: 'string', pattern: '^[a-f0-9]{64}$' } }, required: ['digest'], additionalProperties: false } },
  { name: 'diagnose_component', description: 'Check declared files, Docker availability and the registered Figma file/page/fonts without executing source or writing Figma. Reports scoped checks and recovery instructions.', inputSchema: {type:'object',properties:{},additionalProperties:false} },
  generationTool, ...workflowTools,
];
export function createRegisteredWorkflow(config, connect = figmaBackend, afterPersist = () => {}, validateGeneration = () => {}) {
  config = { ...config, root: realpathSync(config.root), session: existsSync(config.session)?realpathSync(config.session):path.join(realpathSync(path.dirname(path.resolve(config.session))),path.basename(config.session)) };
  const directory = config.session + '.registration', profileFile = path.join(directory, 'profile.json');
  let draft, workflow, generation, connecting, startup, closed=false, epoch=0, approvedProfileHash;
  if (existsSync(directory)) {
    assert(!config.profile, 'registration-already-saved: omit --profile to resume it');
    const saved = JSON.parse(read(path.join(directory, 'registration.json')));
    assert(saved.version === 1 && saved.root === config.root && saved.session === config.session && saved.profileSha256 === hash(read(profileFile)) && saved.reviewDigest === hash(canonical({root:config.root,session:config.session,profile:JSON.parse(read(profileFile)),inspection:saved.inspection})), 'saved-registration-mismatch');
    config.profile = profileFile;
  }
  if(config.profile)approvedProfileHash=hash(read(config.profile));
  const profileGuard=()=>{if(config.profile)assert(hash(read(config.profile))===approvedProfileHash,'registered-profile-changed');};
  const backend = () => { assert(!closed,'registration-host-closed');if(!connecting){startup=new AbortController();connecting=Promise.resolve().then(()=>connect(config.figmaServer,{signal:startup.signal})).catch(error=>{connecting=undefined;throw error;});}return connecting; };
  const active = () => {
    assert(config.profile, 'registration-required: call registration_requirements, review_component_registration, then register_component');
    return workflow ??= createWorkflow(config, { ready: async key => { const b=await backend(); profileGuard(); await b.ready(key); profileGuard(); }, execute: async op => (await backend()).execute(op), afterPersist: async op => { profileGuard(); await afterPersist(op); profileGuard(); }, cancel: () => { connecting?.then(b => b.cancel?.()).catch(() => {}); }, close: async () => { if (connecting) await (await connecting).close(); } });
  };
  const inspect = profile => {
    for (const field of ['fileKey', 'page', 'prefix']) assert(typeof profile?.figma?.[field] === 'string' && profile.figma[field].trim(), 'missing Figma destination: ' + field);
    const generated=new Set(profile.capture?.generated??[]),futureStyles=[];
    const styles=(profile.capture?.styles??[]).filter(file=>{if(file.startsWith('$OUT/')){const suffix=file.slice(5),base=path.join(config.session,'capture');assert(path.resolve(base,suffix).startsWith(base+path.sep),'registration-generated-style-outside-capture');futureStyles.push({file,status:'not-built'});return false;}if(generated.has(file)){futureStyles.push({file,status:'not-built'});return false;}return true;});
    const files=[profile.source,profile.story,profile.stylesheet,profile.component?.behaviorContract,profile.capture?.font?.file,...Object.values(profile.tokens??{}).map(t=>t.file),...Object.values(profile.dependencies??{}).map(d=>d.source),...(profile.capture?.inputs??[]),...styles].filter(Boolean);
    const contained = file => { assert(typeof file==='string'&&file.length,'invalid-registration-path');const full=path.resolve(config.root,file);assert(full.startsWith(config.root+path.sep),'registration-path-outside-root');let parent=full;while(!existsSync(parent))parent=path.dirname(parent);assert(realpathSync(parent)===config.root||realpathSync(parent).startsWith(config.root+path.sep),'registration-path-outside-root');return full; };
    for(const file of [...files,...(profile.capture?.generated??[])])contained(file);
    const registrationFiles=[...new Set(files)].map(file=>{const full=contained(file),stat=statSync(full);assert(stat.isFile()&&stat.size<=8e6,'registration-input-size-or-type');return {file:full,sha256:hash(readFileSync(full))};});
    return {...profileInspection(profile, config.root),registrationFiles,futureStyles};
  };
  return {
    cancel: async () => { epoch++;startup?.abort();try{await generation?.cancel();}finally{if (workflow) await workflow.cancel(); else if (connecting) await connecting.then(b=>b.cancel?.()).catch(()=>{});} },
    close: async () => { epoch++;closed=true;startup?.abort();try{await generation?.cancel();}finally{if (workflow) await workflow.close(); else if (connecting) await connecting.then(b=>b.close()).catch(()=>{});} },
    async call(name, args = {}) {
      assert(!closed,'registration-host-closed');profileGuard();const started=epoch,guard=()=>{assert(!closed&&epoch===started,'operation-cancelled');profileGuard();};
      const tool = registrationTools.find(t => t.name === name);
      assert(tool && args && typeof args === 'object' && !Array.isArray(args), 'unknown-tool-or-invalid-arguments');
      assert(Object.keys(args).every(k => Object.hasOwn(tool.inputSchema.properties, k)) && (tool.inputSchema.required ?? []).every(k => Object.hasOwn(args, k)), 'invalid-tool-arguments');
      if (name === 'registration_requirements') return { status: config.profile ? 'registered' : 'registration-required', root: config.root, session: config.session, fields, next: config.profile ? 'inspect_component' : 'Have the assistant prepare a profile from the actual component and review it with review_component_registration. No manual JSON file is needed.', limits: 'Declarations only; capture, native fidelity, fonts installed in Figma and runtime behavior remain unchecked.' };
      if (name === 'review_component_registration') {
        assert(!config.profile && !existsSync(config.session), 'registration-locked: use a fresh session; existing sessions are never replaced');
        draft = undefined;
        const profile = JSON.parse(canonical(args.profile)), inspection = inspect(profile), digest = hash(canonical({root:config.root,session:config.session,profile,inspection}));
        draft = { profile, digest, inspection };
        return { status: 'registration-review', digest, inspection, next: 'Review the declared source, variants, token ownership, build commands and authorized Figma target. Then register_component with this digest.' };
      }
      if (name === 'register_component') {
        assert(!config.profile && !existsSync(config.session) && !existsSync(directory), 'registration-locked: use a fresh session');
        assert(draft && args.digest === draft.digest, 'registration-review-required');
        assert(hash(canonical({root:config.root,session:config.session,profile:draft.profile,inspection:inspect(draft.profile)})) === args.digest, 'registration-inputs-changed: review again');
        const temporary = mkdtempSync(directory + '-');
        try {
          const bytes = canonical(draft.profile);
          writeFileSync(path.join(temporary, 'profile.json'), bytes, { flag: 'wx', mode: 0o600 });
          writeFileSync(path.join(temporary, 'registration.json'), canonical({ version: 1, root: config.root, session:config.session, profileSha256: hash(bytes), reviewDigest: args.digest, inspection:draft.inspection }), { flag: 'wx', mode: 0o600 });
          renameSync(temporary, directory);
        } finally { rmSync(temporary, { recursive: true, force: true }); }
        config.profile = profileFile; approvedProfileHash=hash(read(profileFile)); draft = undefined;
        return { status: 'registered', profile: profileFile, root: config.root, session: config.session, next: 'inspect_component, then prepare_component when ready to execute reviewed build commands and write the authorized Figma destination.' };
      }
      if(name===generationTool.name){const current=()=>{guard();validateGeneration();guard();};generation=await generationEntry(config,args,{ready:async key=>{const b=await backend();current();await b.ready(key);current();},execute:async op=>{const b=await backend();current();return b.execute(op);},cancel:()=>{connecting?.then(b=>b.cancel?.()).catch(()=>{});}},current);current();return generation.call({retry:args.retry??false},current);}
      if (name === 'component_status' && !config.profile) return { stage: 'registration-required', next: 'registration_requirements' };
      if (name === 'diagnose_component') { assert(config.profile,'registration-required: call registration_requirements');const profile=JSON.parse(read(config.profile));return diagnoseComponent(config,profile,inspect(profile),backend,undefined,guard); }
      const result=await active().call(name, args); profileGuard(); return result;
    },
  };
}
