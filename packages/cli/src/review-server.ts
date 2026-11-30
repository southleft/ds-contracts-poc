import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, rmSync, statfsSync } from 'node:fs';
import path from 'node:path';
import { createReactLibraryService } from '../../../playground/server/react-library.js';
import { buildReactLibrary } from '../../../playground/server/react-library-build.js';
import { resolveToolchain } from '../../../scripts/package-react-library.js';
import { CliUsageError, flagString, parseFlags } from './lib.js';

const HTML = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Component comparison</title><link rel="stylesheet" href="/review.css"></head><body><main id="root"></main><script src="/review.js" defer></script></body></html>';
export function createReviewServer(root: string, assets: { js: Buffer; css: Buffer }, build = buildReactLibrary, loadPreview = async () => {
  const moduleUrl = new URL(import.meta.url.endsWith('.ts') ? './source-preview-service.ts' : './source-preview-service.js', import.meta.url).href;
  return (await import(moduleUrl)).createSourcePreviewService() as ReturnType<typeof import('./source-preview-service.js')['createSourcePreviewService']>;
}) {
  let preview: ReturnType<typeof loadPreview> | undefined;
  const pending = new Set<Promise<void>>();
  const service = createReactLibraryService(root,
    (dir, input, parent, options) => build(dir, input, parent, { ...options, toolchain: resolveToolchain() }),
    () => { throw Error('review-retained-occurrence-unsupported'); });
  const routes = new Map([['/', { type: 'text/html', bytes: Buffer.from(HTML) }],
    ['/review.js', { type: 'text/javascript', bytes: assets.js }], ['/review.css', { type: 'text/css', bytes: assets.css }]]);
  const server = createServer((req, res) => {
    const address = server.address(), port = typeof address === 'object' && address ? address.port : 0;
    const host = req.headers.host;
    if (![`127.0.0.1:${port}`, `localhost:${port}`].includes(host ?? '') ||
        !['127.0.0.1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress ?? '') ||
        (req.headers.origin && req.headers.origin !== `http://${host}`) || req.headers['sec-fetch-site'] === 'cross-site') {
      res.writeHead(403); res.end('Local same-origin access only.'); return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer'); res.setHeader('X-Frame-Options', 'DENY');
    if (req.url?.startsWith('/api/react-library') || req.url?.startsWith('/api/authored-preview')) {
      const operation = req.url.startsWith('/api/authored-preview') ? (preview ??= loadPreview()).then(value => value.handle(req, res)) : service(req, res);
      const task = operation.catch(() => { if (!res.destroyed) { if (!res.headersSent) res.writeHead(500); res.end('Review request failed.'); } });
      pending.add(task); void task.finally(() => pending.delete(task)); return;
    }
    const asset = routes.get(req.url ?? '/');
    if (req.method !== 'GET' || !asset) { res.writeHead(404); res.end('Not found'); return; }
    res.setHeader('Content-Type', `${asset.type}; charset=utf-8`); res.end(asset.bytes);
  });
  server.requestTimeout = 30_000; server.headersTimeout = 10_000;
  return { server, settled: async () => { try { await preview?.then(value => value.close()); } finally { await Promise.allSettled(pending); } } };
}

export async function serveReview(argv: string[]): Promise<number> {
  const parsed = parseFlags(argv, { value: ['port'] }), port = flagString(parsed, 'port') ?? '0';
  if (parsed.positionals.length || !/^\d{1,5}$/.test(port) || Number(port) > 65535) throw new CliUsageError('review serve [--port <0-65535>]');
  const assets = { js: readFileSync(new URL('./review.js', import.meta.url)), css: readFileSync(new URL('./review.css', import.meta.url)) };
  const disk = statfsSync(process.cwd());
  if (disk.bavail * disk.bsize < 50 * 1024 ** 3) throw Error('review-disk-space-below-50gb');
  const work = mkdtempSync(path.resolve('.ds-contracts-review-'));
  const { server, settled } = createReviewServer(work, assets), stop = () => { server.close(); void settled().catch(() => {}); };
  try {
    return await new Promise<number>((resolve, reject) => {
      server.once('error', reject); server.once('close', () => resolve(0));
      process.once('SIGINT', stop); process.once('SIGTERM', stop);
      server.listen(Number(port), '127.0.0.1', () => {
        const address = server.address();
        console.log(`Component comparison: http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}\nLoad a review file in your browser. Stop with Ctrl+C; temporary packages are removed on exit.`);
      });
    });
  } finally {
    process.off('SIGINT', stop); process.off('SIGTERM', stop); await settled(); rmSync(work, { recursive: true, force: true });
  }
}
