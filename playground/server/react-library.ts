/** Local-only installable React downloads. Browser inputs are data, never paths or programs. */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { buildReactLibrary } from './react-library-build.js';
import { MAX_BYTES, parseLibraryRequest } from './react-library-input.js';
import { readPreparedReactLibrary, retainPreparedReactLibrary } from './react-library-artifact.js';
import { parseLibraryFonts } from './react-library-fonts.js';
import { reactLibraryPreview } from './react-library-preview.js';
import type { createRetainedOccurrenceStore } from './caller-occurrence.js';
import { parseRetainedOccurrenceKey } from './caller-occurrence-key.js';
export { buildReactLibrary } from './react-library-build.js';
export { parseLibraryRequest } from './react-library-input.js';

export function createReactLibraryService(repoRoot: string, build = buildReactLibrary,
  resolveOccurrence?: ReturnType<typeof createRetainedOccurrenceStore>['resolve']) {
  let busy = false;
  const json = (res: ServerResponse, status: number, error: string) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify({ error })); };
  return async (req: IncomingMessage, res: ServerResponse) => {
    let host: URL;
    try {
      host = new URL(`http://${req.headers.host}`);
      if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress ?? '') || !['localhost', '127.0.0.1', '[::1]'].includes(host.hostname) || host.username || host.password) throw Error();
    } catch { json(res, 403, 'Local access only.'); return; }
    if ((req.headers.origin && req.headers.origin !== host.origin) || req.headers['sec-fetch-site'] === 'cross-site') { json(res, 403, 'Same-origin access required.'); return; }
    const route = (req.url ?? '').split('?')[0];
    const download = /^\/api\/react-library\/download\/([a-f0-9-]+)$/.exec(route);
    if (req.method === 'GET' && download) {
      let result: ReturnType<typeof readPreparedReactLibrary>;
      try { result = readPreparedReactLibrary(repoRoot, download[1]); }
      catch (error) {
        const message = error instanceof Error ? error.message : 'react-library-artifact-unavailable';
        json(res, message === 'react-library-artifact-not-found' ? 404 : 409, message); return;
      }
      res.setHeader('Content-Type', 'application/gzip'); res.setHeader('Content-Disposition', `attachment; filename="${result.receipt.filename}"`);
      res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('X-Artifact-Sha256', result.receipt.tarballSha256);
      res.end(result.bytes); return;
    }
    if (route !== '/api/react-library') { json(res, 404, 'Unknown React library route.'); return; }
    if (req.method !== 'POST') { json(res, 405, 'Use POST.'); return; }
    if (!req.headers['content-type']?.startsWith('application/json')) { json(res, 415, 'Send JSON.'); return; }
    if (Number(req.headers['content-length']) > MAX_BYTES) { json(res, 413, 'React library request exceeds 5 MB.'); return; }
    if (busy) { json(res, 409, 'A React library is already being prepared.'); return; }
    busy = true;
    try {
      const chunks: Buffer[] = []; let size = 0;
      for await (const chunk of req) { size += chunk.length; if (size > MAX_BYTES) { json(res, 413, 'React library request exceeds 5 MB.'); return; } chunks.push(Buffer.from(chunk)); }
      let input: ReturnType<typeof parseLibraryRequest>;
      let fonts: ReturnType<typeof parseLibraryFonts>;
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (body && typeof body === 'object' && !Array.isArray(body) && 'occurrence' in body) {
          const keys = Object.keys(body).sort().join(',');
          const inspect = body.kind === 'resolve-caller-occurrence' && keys === 'kind,occurrence';
          if (!inspect && keys !== 'occurrence' && keys !== 'fonts,occurrence') throw Error('retained-occurrence-invalid-request');
          const key = parseRetainedOccurrenceKey(body.occurrence);
          if (!resolveOccurrence) throw Error('retained-occurrence-not-registered');
          const retained = resolveOccurrence(key);
          if (inspect) {
            res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store');
            res.end(JSON.stringify(retained)); return;
          }
          input = parseLibraryRequest(retained.request);
          fonts = parseLibraryFonts(body.fonts);
        } else if (body && typeof body === 'object' && !Array.isArray(body)) {
          const { fonts: uploadedFonts, ...request } = body;
          input = parseLibraryRequest(request);
          fonts = parseLibraryFonts(uploadedFonts);
        } else input = parseLibraryRequest(body);
      }
      catch (error) { json(res, 400, error instanceof Error ? error.message : 'Invalid React library input.'); return; }
      const result = fonts ? await build(repoRoot, input, undefined, { fonts }) : await build(repoRoot, input);
      const artifact = retainPreparedReactLibrary(repoRoot, input, result);
      const preview = new URL(req.url!, host).searchParams.get('preview') === '1'
        ? await reactLibraryPreview(result.dist, input) : undefined;
      res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify({ filename: result.filename, name: result.name, sha256: result.tarballSha256, artifactId: artifact.id, downloadUrl: `/api/react-library/download/${artifact.id}`, ...(preview ? { preview } : {}) }));
    } catch (error) { json(res, 422, error instanceof Error ? error.message : 'React library generation failed.'); }
    finally { busy = false; }
  };
}
