import { createAdapter, tools } from './adapter.mjs';
import { readFileSync, writeFileSync, renameSync, existsSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { createHash, randomUUID } from 'node:crypto';
import path from 'node:path';
export const workflowTools = tools.filter(t => t.name !== 'complete_figma_operation').map(t => ({ ...t, description: t.name === 'prepare_component' ? 'Capture and send this registered component to Figma; recover a saved result without repeating an uncertain write.' : t.name === 'read_component_changes' ? 'Read the linked Figma component and return a review of supported source edits.' : t.description }));
const hash = x => createHash('sha256').update(x).digest('hex');
export function validateBridgePort(port) {
  if (port !== undefined && !/^(922[3-9]|923[0-2])$/.test(port)) throw Object.assign(Error('unsupported-bridge-port: Figma Desktop Bridge 2.5.0 discovers only ports 9223–9232. Restart only this MCP connection with an available FIGMA_WS_PORT in that range, or omit it for automatic selection; leave other services running.'), { code: 'unsupported-bridge-port' });
}
export function bridgeStatus(result) {
  const ws = JSON.parse(result.content.find(c => c.type === 'text')?.text ?? 'null')?.transport?.websocket;
  if(result.isError || !ws) throw Error('bridge-status-unavailable');
  if(ws.serverRunning) validateBridgePort(String(ws.port));
  return ws;
}
export async function figmaBackend(file, {signal} = {}) {
  signal?.throwIfAborted();
  validateBridgePort(process.env.FIGMA_WS_PORT);
  file = realpathSync(file); const require = createRequire(file), pkg = JSON.parse(readFileSync(path.resolve(path.dirname(file), '../package.json')));
  if (pkg.name !== 'figma-console-mcp' || pkg.version !== '2.5.0') throw Error('Install figma-console-mcp@2.5.0 and provide its dist/local.js path.');
  const { Client } = await import(pathToFileURL(require.resolve('@modelcontextprotocol/sdk/client/index.js')).href), { StdioClientTransport } = await import(pathToFileURL(require.resolve('@modelcontextprotocol/sdk/client/stdio.js')).href);
  const transport = new StdioClientTransport({ command: process.execPath, args: [file], stderr: 'pipe', env: { ...process.env, FIGMA_WS_HOST: '127.0.0.1' } });
  const client = new Client({ name: 'ds-contracts-workflow', version: '0.1.0' });
  const abort = () => { if (transport.pid) { try { process.kill(transport.pid, 'SIGTERM'); } catch(error) { if(error.code!=='ESRCH') throw error; } } void transport.close(); };
  signal?.throwIfAborted();signal?.addEventListener('abort',abort,{once:true});
  try { await client.connect(transport); signal?.throwIfAborted(); transport.stderr?.on('data', () => {}); if (!(await client.listTools()).tools.some(t => t.name === 'figma_execute')) throw Error('figma-execute-unavailable');
    bridgeStatus(await client.callTool({name:'figma_get_status',arguments:{}},undefined,{timeout:15000,signal})); signal?.throwIfAborted(); }
  catch (e) { await transport.close(); throw e; }
  finally { signal?.removeEventListener('abort',abort); }
  let active, closed;
  return { async status() {
    active = new AbortController();
    const result = await client.callTool({ name: 'figma_get_status', arguments: {} }, undefined, { timeout: 15000, signal: active.signal });
    const ws = bridgeStatus(result);
    return {pid:transport.pid,serverRunning:ws.serverRunning===true,port:ws.port,preferredPort:ws.preferredPort,fallback:ws.portFallbackUsed===true,startupError:ws.startupError?.code,connectedFiles:(ws.connectedFiles??[]).map(f=>({fileKey:f.fileKey,name:f.fileName})),otherInstances:(ws.otherInstances??[]).map(i=>({pid:i.pid,port:i.port}))};
  }, async ready(fileKey) {
    active = new AbortController();
    const result = await client.callTool({ name: 'figma_execute', arguments: { fileKey, code: 'return {fileKey:figma.fileKey};', timeout: 10000 } }, undefined, { timeout: 15000, signal: active.signal });
    const data = JSON.parse(result.content.find(c => c.type === 'text')?.text ?? 'null');
    if (result.isError || !data?.success || data.result?.fileKey !== fileKey) throw Error('Open Figma Desktop Bridge in the registered Figma file, then retry.');
  }, async execute(op) {
    active = new AbortController();
    const result = await client.callTool({ name: 'figma_execute', arguments: { code: op.code, fileKey: op.fileKey, timeout: 120000 } }, undefined, { timeout: 150000, signal: active.signal });
    if (result.isError) throw Error('figma-operation-failed-or-uncertain');
    const data = JSON.parse(result.content.find(c => c.type === 'text')?.text ?? 'null');
    if (!data?.success || data.result?.fileKey !== op.fileKey || !data.result.value) throw Error('figma-result-invalid-or-uncertain');
    return data.result;
  }, cancel: () => active?.abort(), close: () => closed ??= (async () => {
    try { if (transport.pid) process.kill(transport.pid, 'SIGTERM'); } catch (error) { if (error.code !== 'ESRCH') throw error; }
    await client.close();
  })() };
}
export function createWorkflow(config, backend) {
  let epoch = 0;
  const adapter = createAdapter(config), file = path.join(config.session, 'mcp-dispatch.json');
  const save = value => { const tmp = file + '.' + randomUUID(); writeFileSync(tmp, JSON.stringify(value), { flag: 'wx', mode: 0o600 }); renameSync(tmp, file); };
  const refusedBeforeWrite=(dispatch,op)=>{
    const value=dispatch?.result?.value;if(value?.status!=='refused-before-write')return false;
    if(op.action!=='accept'||dispatch.phase!=='result-saved'||dispatch.operationId!==op.operationId||dispatch.fileKey!==op.fileKey||dispatch.result.fileKey!==op.fileKey||dispatch.codeSha256!==hash(op.code)||dispatch.stateSha256!==op.stateSha256||Object.keys(value).sort().join(',')!=='created,reason,status'||value.created!==0||value.reason!=='native-revision-conflict')throw Error('figma-refusal-invalid-or-uncertain');
    return true;
  };
  return {
    async cancel() { epoch++; backend.cancel?.(); await adapter.cancel(); },
    close: () => backend.close(),
    async call(name, args) {
      if (!workflowTools.some(t => t.name === name)) throw Error('unknown-workflow-tool');
      const started = epoch;
      const previous = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
      if (previous?.cancelledIntent && !['component_status', 'inspect_component'].includes(name)) {
        const status = await adapter.call('component_status');
        if (name === 'discard_component_changes') {
          const pending = JSON.parse(readFileSync(path.join(config.session, 'mcp-operation.json'), 'utf8'));
          if (pending.phase === 'completing' && pending.action !== 'review') await adapter.call('prepare_component');
          const result = await adapter.call(name, args); save({ ...previous, cancelledIntent: false }); return result;
        }
        if (!(['prepare_component','sync_component_from_code'].includes(name) && status.stage === 'awaiting-figma')) throw Error('cancelled-apply; discard the proposal and read again before applying');
      }
      try {
      const guard = value => { if (epoch !== started) { const op = value?.operation; if (op && op.action !== 'accept') save({ operationId: op.operationId, codeSha256: hash(op.code), cancelled: true }); throw Error('operation-cancelled; inspect status before resuming'); } };
      let value = await adapter.call(name, args); guard(value);
      while (value?.operation) {
        const op = value.operation, prior = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
        if(prior?.result?.value?.status==='refused-before-write')refusedBeforeWrite(prior,op);
        let dispatch = prior?.operationId === op.operationId ? prior : null;
        if (dispatch?.cancelled) throw Error('cancelled-read; discard the proposal and read again');
        if (dispatch && dispatch.codeSha256 !== hash(op.code)) throw Error('dispatch-context-changed');
        if (dispatch && !dispatch.result) throw Error('figma-write-outcome-unknown; inspect the linked component before recovery; the operation was not repeated');
        if(refusedBeforeWrite(dispatch,op))dispatch=null; // Only a later explicit retry reaches this branch.
        if (!dispatch) {
          await backend.ready?.(op.fileKey); guard(value); adapter.assertDispatch(op);
          dispatch = { operationId: op.operationId, codeSha256: hash(op.code), stateSha256:op.stateSha256, fileKey: op.fileKey, phase: 'dispatching' }; save(dispatch);
          const result = await backend.execute(op); dispatch = { ...dispatch, phase: 'result-saved', result, ...(epoch !== started && op.action !== 'accept' ? { cancelled: true } : {}) }; save(dispatch); guard(value);
        }
        if(refusedBeforeWrite(dispatch,op))throw Error('native-revision-conflict-before-write: restore the reviewed canvas values, then explicitly retry');
        await backend.afterPersist?.(op); guard(value); value = await adapter.call('complete_figma_operation', { operationId: op.operationId, result: dispatch.result }); guard(value);
      }
      if (name === 'inspect_component') return value;
      return Object.fromEntries(Object.entries(value).filter(([key]) => ['status', 'stage', 'session', 'system', 'component', 'native', 'nativeReady', 'reason', 'edits', 'digest', 'unobservedSourceFields', 'sourceNote', 'note', 'differences', 'discarded', 'recovered'].includes(key)));
      } catch (error) {
        if (epoch !== started && existsSync(path.join(config.session, 'mcp-operation.json'))) {
          const pending = JSON.parse(readFileSync(path.join(config.session, 'mcp-operation.json'), 'utf8'));
          if (pending.action !== 'accept') save({ ...(existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}), cancelledIntent: true });
        }
        throw error;
      }
    },
  };
}
