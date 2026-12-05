import {ownBridge} from './shared-backend.mjs';
import {figmaBackend} from './workflow.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from './server.mjs';
import { createRegisteredWorkflow, registrationTools } from './registration.mjs';
import { createLibraryRegistry, libraryTools } from './library.mjs';

import { acquireSession } from './lease.mjs';
export { acquireSession } from './lease.mjs';

export async function runMcp(args) {
  const flags = {};
  for (let i = 0; i < args.length; i += 2) {
    const key = args[i].slice(2), value = args[i + 1];
    if (!args[i].startsWith('--') || !['profile', 'root', 'session', 'figma-server'].includes(key) || !value || value.startsWith('--') || flags[key]) throw Error('mcp expects --root --session --figma-server and optional --profile paths');
    flags[key] = path.resolve(value);
  }
  if (!['root', 'session', 'figma-server'].every(key => flags[key])) throw Error('mcp requires --root --session --figma-server; --profile is optional');
  const config = { ...flags, figmaServer: flags['figma-server'], cli: fileURLToPath(new URL('./cli.js', import.meta.url)) };
  const release = acquireSession(config.session), bridge = ownBridge(figmaBackend); let workflow;
  try { workflow = createLibraryRegistry(config, createRegisteredWorkflow(config,bridge.borrow),bridge.borrow); await serve(workflow, process.stdin, process.stdout, [...registrationTools, ...libraryTools]); }
  finally { try { await workflow?.close(); } finally { try { await bridge.close(); } finally { release(); } } }
  return process.exitCode ?? 0;
}
