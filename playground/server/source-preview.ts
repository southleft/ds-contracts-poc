import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import type { PluginOption } from 'vite';
import { createSourcePreviewService } from '../../packages/cli/src/source-preview-service.js';

export function sourcePreviewPlugin(repoRoot: string, makeService = createSourcePreviewService): PluginOption {
  let close = async () => {};
  return {
    name: 'ds-isolated-source-preview',
    async configureServer(server) {
      const output = await build({ stdin: { contents: "import purify from 'dompurify';globalThis.DOMPurify=purify;", resolveDir: repoRoot }, bundle: true, write: false, format: 'iife', minify: true, target: 'es2022' });
      const service = makeService(undefined, {
        bridge: readFileSync(resolve(repoRoot, 'packages/cli/src/source-preview-frame.js'), 'utf8'),
        purify: output.outputFiles[0].text,
      });
      close = () => service.close();
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith('/api/authored-preview')) return next();
        void service.handle(req, res).catch(() => { if (!res.destroyed) { res.statusCode = 500; res.end('Source preview failed.'); } });
      });
      server.httpServer?.once('close', () => { void service.close().catch(error => server.config.logger.error(String(error))); });
    },
    closeServer: () => close(),
  };
}
