import type { IncomingMessage, ServerResponse } from 'node:http';
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { createPreviewSession } from './source-preview-session.js';
import { createPreviewRegistry } from './source-preview-registry.js';
export function createSourcePreviewService(createSession = () => createPreviewSession(async signal => {
  const runtime = await import(new URL(import.meta.url.endsWith('.ts') ? './source-preview-runtime.mjs' : './source-preview-runtime.js', import.meta.url).href);
  return runtime.dockerLauncher(await runtime.resolvePreviewRuntime())(signal);
}), assets?: { bridge: string; purify: string }) {
  const registry = createPreviewRegistry(createSession), token = randomBytes(24).toString('hex');
  const reaper = setInterval(() => { void registry.sweep().catch(() => {}); }, 5000); reaper.unref();
  const json = (res: ServerResponse, status: number, value: unknown) => {
    if (res.destroyed) return;
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(JSON.stringify(value));
  };
  return {
    async handle(req: IncomingMessage, res: ServerResponse) {
      const host = req.headers.host, origin = `http://${host}`;
      if (![`127.0.0.1:${req.socket.localPort}`, `localhost:${req.socket.localPort}`].includes(host ?? '') ||
          !['127.0.0.1', '::ffff:127.0.0.1', '::1'].includes(req.socket.remoteAddress ?? '') ||
          (req.headers.origin && req.headers.origin !== origin) || req.headers['sec-fetch-site'] === 'cross-site') {
        json(res, 403, { error: 'Local same-origin access only.' }); return;
      }
      if (req.method === 'GET' && ['/api/authored-preview/frame', '/api/authored-preview/frame?fallback=1'].includes(req.url ?? '')) {
        const nonce = randomBytes(24).toString('base64'), fallback = req.url!.endsWith('?fallback=1');
        const bridge = (assets?.bridge ?? readFileSync(new URL('./source-preview-frame.js', import.meta.url), 'utf8')).replaceAll('__PARENT_ORIGIN__', origin);
        const purify = fallback ? (assets?.purify ?? readFileSync(new URL('./source-preview-purify.js', import.meta.url), 'utf8')) : '';
        res.setHeader('X-Frame-Options', 'SAMEORIGIN');
        res.setHeader('Content-Security-Policy', `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; img-src data:; font-src data:; form-action 'none'; base-uri 'none'; frame-src 'none'; frame-ancestors 'self'; require-trusted-types-for 'script'; trusted-types dompurify`);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Original component controls</title>${purify ? `<script nonce="${nonce}">${purify}</script>` : ''}<script nonce="${nonce}">${bridge}</script></head><body></body></html>`); return;
      }
      if (req.url !== '/api/authored-preview') { json(res, 404, { error: 'Unknown source preview route.' }); return; }
      if (req.method === 'GET') { json(res, 200, { token }); return; }
      if (req.method !== 'POST' || req.headers.origin !== origin || req.headers['x-preview-token'] !== token) {
        json(res, 403, { error: 'Preview request refused.' }); return;
      }
      if (!req.headers['content-type']?.startsWith('application/json')) { json(res, 415, { error: 'Send JSON.' }); return; }
      if (Number(req.headers['content-length']) > 5 * 1024 ** 2) { json(res, 413, { error: 'Review exceeds 5 MB.' }); return; }
      try {
        let size = 0; const chunks: Buffer[] = [];
        for await (const chunk of req) { size += chunk.length; if (size > 5 * 1024 ** 2) throw Error('Review exceeds 5 MB.'); chunks.push(Buffer.from(chunk)); }
        const body = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)));
        if (body.action === 'open') { json(res, 200, await registry.open(JSON.stringify(body.review))); return; }
        if (body.action === 'release') { await registry.release(body.id); json(res, 200, { stopped: true }); return; }
        if (body.action === 'run') { json(res, 200, await registry.run(body.id, body.epoch, body.variant)); return; }
        json(res, 200, { epoch: body.epoch, result: await registry.input(body.id, body.epoch, body) });
      } catch (error) { json(res, 400, { error: error instanceof Error ? error.message : 'Source preview failed.' }); }
    },
    close() { clearInterval(reaper); return registry.close(); },
  };
}
