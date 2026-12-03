import { tools } from './adapter.mjs';

export function serve(adapter, input = process.stdin, output = process.stdout, publicTools = tools) {
  let phase = 0, active = null, buffer = '', closing = false, work = Promise.resolve();
  const send = value => { if (!closing) output.write(JSON.stringify(value) + '\n'); };
  const error = (id, code, message) => send({ jsonrpc: '2.0', id, error: { code, message } });
  let stopping, finish, fail; const finished = new Promise((resolve, reject) => { finish = resolve; fail = reject; });
  const stop = initialFailure => stopping ??= (async () => {
    closing = true; let failure = initialFailure;
    for (const step of [() => input.pause(), () => adapter.cancel(), () => work, () => adapter.close?.(), () => input.destroy()]) {
      try { await step(); } catch (error) { failure ??= error; }
    }
    process.off('SIGINT', interrupt); process.off('SIGTERM', terminate);
    if (failure) fail(failure); else finish();
  })();
  const interrupt = () => void stop().then(() => { process.exitCode = 130; });
  const terminate = () => void stop().then(() => { process.exitCode = 143; });
  process.once('SIGINT', interrupt); process.once('SIGTERM', terminate);
  const receive = async line => {
    let m; try { m = JSON.parse(line); } catch { return error(null, -32700, 'Invalid JSON'); }
    if (!m || Array.isArray(m) || m.jsonrpc !== '2.0' || typeof m.method !== 'string') return error(null, -32600, 'Invalid request');
    if (!Object.hasOwn(m, 'id')) {
      if (m.method === 'notifications/initialized' && phase === 1) phase = 2;
      if (m.method === 'notifications/cancelled' && active === m.params?.requestId) void adapter.cancel().catch(error => stop(error));
      return;
    }
    if (!(typeof m.id === 'string' || Number.isSafeInteger(m.id))) return error(null, -32600, 'Invalid request ID');
    const result = r => send({ jsonrpc: '2.0', id: m.id, result: r });
    if (m.method === 'ping') return result({});
    if (m.method === 'initialize' && phase === 0) {
      if (typeof m.params?.protocolVersion !== 'string' || !m.params?.capabilities || typeof m.params.clientInfo?.name !== 'string' || typeof m.params.clientInfo?.version !== 'string') return error(m.id, -32602, 'Invalid initialize parameters');
      phase = 1; return result({ protocolVersion: '2025-06-18', capabilities: { tools: { listChanged: false } }, serverInfo: { name: 'ds-contracts', version: '0.1.0' } });
    }
    if (phase !== 2) return error(m.id, -32000, 'Initialize first');
    if (m.method === 'tools/list') return result({ tools: publicTools });
    if (m.method !== 'tools/call') return error(m.id, -32601, 'Method not found');
    if (active !== null) return error(m.id, -32000, 'Component operation in progress');
    active = m.id;
    work = (async () => {
      try { const value = await adapter.call(m.params?.name, m.params?.arguments); result({ content: [{ type: 'text', text: JSON.stringify(value) }] }); }
      catch (e) { result({ isError: true, content: [{ type: 'text', text: e.message }] }); }
      finally { active = null; }
    })();
    await work;
  };
  input.setEncoding('utf8');
  input.on('data', chunk => {
    if (closing) return;
    buffer += chunk; if (Buffer.byteLength(buffer) > 8e6) { void stop(); return; }
    let end; while (!closing && (end = buffer.indexOf('\n')) >= 0) { const line = buffer.slice(0, end); buffer = buffer.slice(end + 1); if (line.trim()) void receive(line); }
  });
  input.on('end', () => void stop()); input.on('error', () => void stop()); output.on('error', () => void stop());
  return finished;
}
