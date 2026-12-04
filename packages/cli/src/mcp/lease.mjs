import path from 'node:path';
import { mkdirSync, rmdirSync, realpathSync, existsSync, statSync } from 'node:fs';
export function acquireSession(session) {
  mkdirSync(path.dirname(session), { recursive: true });
  const lock = (existsSync(session) ? realpathSync(session) : path.join(realpathSync(path.dirname(session)), path.basename(session))) + '.mcp-lock';
  try { mkdirSync(lock); } catch (error) { if (error.code === 'EEXIST') throw Error(`mcp-session-in-use: close its other MCP host; after a forced stop, verify no operation is running before removing ${lock}`); throw error; }
  const identity = statSync(lock);
  let held = true; return () => { if (held) { const current = statSync(lock); if (realpathSync(lock) !== lock || current.dev !== identity.dev || current.ino !== identity.ino) throw Error('mcp-session-lock-changed'); rmdirSync(lock); held = false; } };
}

