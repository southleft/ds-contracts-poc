import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, rmdirSync, realpathSync, existsSync } from 'node:fs';
import { serve } from './server.mjs';
import { createWorkflow, figmaBackend, workflowTools } from './workflow.mjs';

export function acquireSession(session) {
  mkdirSync(path.dirname(session), { recursive: true });
  const lock = (existsSync(session) ? realpathSync(session) : path.join(realpathSync(path.dirname(session)), path.basename(session))) + '.mcp-lock';
  try { mkdirSync(lock); } catch (error) { if (error.code === 'EEXIST') throw Error(`mcp-session-in-use: close its other MCP host; after a forced stop, verify no operation is running before removing ${lock}`); throw error; }
  let held = true; return () => { if (held) { rmdirSync(lock); held = false; } };
}

export async function runMcp(args) {
  const flags = {};
  for (let i = 0; i < args.length; i += 2) {
    const key = args[i].slice(2), value = args[i + 1];
    if (!args[i].startsWith('--') || !['profile', 'root', 'session', 'figma-server'].includes(key) || !value || value.startsWith('--') || flags[key]) throw Error('mcp expects --profile --root --session --figma-server paths');
    flags[key] = path.resolve(value);
  }
  if (Object.keys(flags).length !== 4) throw Error('mcp requires --profile --root --session --figma-server paths');
  const config = { ...flags, figmaServer: flags['figma-server'], cli: fileURLToPath(new URL('./cli.js', import.meta.url)) };
  const release = acquireSession(config.session); let backend;
  try { backend = await figmaBackend(config.figmaServer); await serve(createWorkflow(config, backend), process.stdin, process.stdout, workflowTools); }
  finally { await backend?.close(); release(); }
  return process.exitCode ?? 0;
}
