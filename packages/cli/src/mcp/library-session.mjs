import fs from 'node:fs';
import {memberTool,createMemberRouter} from './library-member.mjs';
import path from 'node:path';
import { createLibraryExecution } from './library-execution.mjs';
import { createRegisteredWorkflow } from './registration.mjs';
import { figmaBackend } from './workflow.mjs';
import { acquireSession } from './lease.mjs';
export const executionTools = [
  memberTool,
  { name: 'prepare_library', description: 'Prepare at most one ready library member through the existing deterministic source capture and native writer. Continue calls while pending members remain. Failed members require explicit retry by ID; successes are preserved, dependents wait, unknown native writes refuse retry. Does not generate React or establish live canvas freshness.', inputSchema: { type: 'object', properties: { retry: { type: 'string', description: 'Failed or interrupted member ID to retry using its same saved session.' } }, additionalProperties: false } },
  { name: 'library_execution_status', description: 'Show saved preparation receipts, pending/failed/dependency-blocked/stale/uncertain outcomes. This is a saved session snapshot, not a fresh Figma comparison.', inputSchema: { type: 'object', properties: {}, additionalProperties: false } },
];
export function createLibrarySession(config, registration, connect = figmaBackend) {
  let shared, router, busy=false;
  const backend = async (file, options) => {
    shared ??= connect(file, options).catch(error => { shared = undefined; throw error; });
    const owned = await shared; return { ...owned, close: async () => {} };
  };
  const files = directory => fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    if (entry.isSymbolicLink()) throw Error('library-runtime-symlink');
    const file = path.join(directory, entry.name); return entry.isDirectory() ? files(file) : [file];
  });
  config = {...config,runtime:config.runtime??files(path.dirname(config.cli))};
  const execution = createLibraryExecution(config, registration, (child, guard) => createRegisteredWorkflow(child, async (file, options) => {
    const b = await backend(file, options);
    return { ...b, ready: async key => { guard(); await b.ready(key); guard(); }, execute: async op => { guard(); return b.execute(op); } };
  }), acquireSession);
  return {
    async cancel() { try { await execution.cancel(); } finally { await router?.cancel(); } },
    async close() { try { try { await execution.close(); } finally { await router?.close(); } } finally { if (shared) await (await shared).close(); } },
    async call(name,args) { if(busy)throw Error('library-operation-in-progress');const view=execution.status(),cleanup=fs.existsSync(path.join(config.session+'.library','.member-cleanup-required.json'))||Object.values(view.members).some(m=>m.status==='cleanup-required');if(name==='library_execution_status')return {...view,...(cleanup?{status:'cleanup-required',cleanupRequired:true}:{})};if(cleanup)throw Error('library-cleanup-required');busy=true;try { if(name===memberTool.name){router??=createMemberRouter(config,registration,backend);return await router.call(args);}return name==='prepare_library'?await execution.advance(args):execution.status(); }finally{busy=false;} },
  };
}
