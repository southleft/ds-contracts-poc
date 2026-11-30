import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { canonicalJson } from '../../../../core/contract-provenance.js';
import { validPngDigest } from '../../../../source-reference/png-integrity.js';
import { readConsumerFonts } from '../../../../scripts/design-consumer-fonts.js';
import { parseLibraryFonts } from '../../../../playground/server/react-library-fonts.js';
import { MAX_BYTES } from '../../../../playground/server/react-library-input.js';
import { parseComponentReview, type Review } from '../../../../playground/src/pages/component-review-input.js';
import { CliUsageError, flagString, parseFlags } from '../lib.js';

export const REVIEW_USAGE = 'review --prepared <dir> --capture <capture.json> [--fonts <manifest.json>] [--source-session <dir>] --out <review.json>';
const sha = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex');
const fail = (reason: string): never => { throw Error('component-review-' + reason); };
function read(file: string, limit = MAX_BYTES): Buffer {
  const fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
  try {
    const stat = fs.fstatSync(fd);
    if (!stat.isFile() || stat.size > limit) fail('input-size-or-type');
    return fs.readFileSync(fd);
  } finally { fs.closeSync(fd); }
}

/** Offline packaging of supplied review inputs. Hashes establish byte linkage,
 * not an independent fidelity verdict or capture freshness. No engine is run. */
export function reviewCommand(argv: string[]): number | Promise<number> {
  const parsed = parseFlags(argv, { value: ['prepared', 'capture', 'fonts', 'source-session', 'out'] });
  const prepared = flagString(parsed, 'prepared'), captureFile = flagString(parsed, 'capture'), out = flagString(parsed, 'out');
  if (parsed.positionals.length || !prepared || !captureFile || !out) throw new CliUsageError(REVIEW_USAGE);
  const requestBytes = read(path.join(prepared, 'request.json')), resultBytes = read(path.join(prepared, 'result.json'));
  const request = JSON.parse(requestBytes.toString()), result = JSON.parse(resultBytes.toString());
  if (!result || typeof result.tarball !== 'string' || !/^[A-Za-z0-9._-]+\.tgz$/.test(result.tarball)) fail('archive-name-invalid');
  if (result.requestSha256 !== sha(canonicalJson(request))) fail('request-digest-mismatch');
  if (result.tarballSha256 !== sha(read(path.join(prepared, result.tarball), 128 * 1024 * 1024))) fail('archive-digest-mismatch');
  const captureBytes = read(captureFile), capture = JSON.parse(captureBytes.toString());
  const manifest = flagString(parsed, 'fonts'), faces = manifest ? readConsumerFonts(path.resolve(manifest)) : [];
  const descriptor = ({ family, weight, style, sha256 }: {family:string;weight:string;style:string;sha256:string}) => ({ family, weight, style, sha256 });
  const descriptors = faces.map(descriptor);
  const sorted = (values: unknown[]) => values.map(value => canonicalJson(value)).sort();
  if (Array.isArray(result.check?.fonts)) {
    if (result.check.fonts.some((font: unknown) => !font || typeof font !== 'object')) fail('prepared-fonts-mismatch');
    if (canonicalJson(sorted(descriptors)) !== canonicalJson(sorted(result.check.fonts.map(descriptor)))) fail('prepared-fonts-mismatch');
    // Packaging renames notices; their authenticated bytes remain authoritative.
    for (const recorded of result.check.fonts) if (recorded.license !== undefined) {
      const face = faces.find(f => canonicalJson(descriptor(f)) === canonicalJson(descriptor(recorded)));
      if (!recorded.license || !face?.license || recorded.license.sha256 !== face.license.sha256) fail('prepared-font-license-mismatch');
    }
  }
  const review: Review = { request, capture, fonts: faces.map(face => ({ family: face.family, weight: face.weight, style: face.style,
    dataBase64: face.bytes.toString('base64'), ...(face.license ? { license: { dataBase64: face.license.bytes.toString('base64') } } : {}) })),
    source: { kind: 'cli-prepared-review', checkStatus: result.check?.status ?? 'not-recorded',
      requestSha256: result.requestSha256, archiveSha256: result.tarballSha256, captureSha256: sha(captureBytes),
      resultSha256: sha(resultBytes), fonts: descriptors, profile: result.profile ?? null,
      fontLinkage: Array.isArray(result.check?.fonts) ? 'matches-prepared-result' : 'not-recorded' } };
  const finish = () => {
    const input = parseComponentReview(review);
    for (const variant of review.capture.variants) {
      const bytes = Buffer.from(variant.box.png, 'base64');
      validPngDigest(bytes);
      if (bytes.readUInt32BE(16) !== Math.ceil(variant.box.bounds.width) || bytes.readUInt32BE(20) !== Math.ceil(variant.box.bounds.height)) fail('image-dimensions-mismatch');
    }
    if (result.rootId !== input.root.id || result.component !== input.root.name) fail('root-mismatch');
    if (faces.length) parseLibraryFonts(review.fonts);
    const bytes = JSON.stringify(review) + '\n';
    if (Buffer.byteLength(bytes) > MAX_BYTES) fail('exceeds-5mb-viewer-limit');
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    fs.writeFileSync(out, bytes, { flag: 'wx', mode: 0o600 });
    if (review.authored) console.log('Pinned authored source attached. Run it explicitly in the workspace; the isolated renderer requires Docker.');
    console.log(`Review: ${out}\nRun ds-contracts review serve and load this file. Supplied check: ${review.source!.checkStatus}; not reverified. Capture freshness is not established.`);
    return 0;
  };
  const session = flagString(parsed, 'source-session');
  if (!session) return finish();
  // Keep source validation in the existing lazy bundle, which resolves its ESM dependencies.
  const moduleUrl = new URL(import.meta.url.endsWith('.ts') ? '../roundtrip/source-session.mjs' : './roundtrip.js', import.meta.url).href;
  return import(moduleUrl).then((reader: typeof import('../roundtrip/source-session.mjs')) => {
    const target = reader.readSourceImportTarget(path.resolve(session), true);
    if (capture.fileKey !== target.fileKey || capture.nodeId !== target.nodeId) fail('source-target-mismatch');
    const authored = { kind: 'source-session-preview' as const, ...target.preview,
      fileKey: target.fileKey, nodeId: target.nodeId, contractSha256: target.contractSha256, nativeSha256: target.nativeSha256 };
    review.authored = { ...authored, bindingSha256: sha(canonicalJson(authored)) };
    return finish();
  });
}
