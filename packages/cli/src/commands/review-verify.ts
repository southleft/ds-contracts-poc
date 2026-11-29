/** Verify a selected contract draft against its original, supplied design inputs. */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { canonicalJson } from '../../../../core/contract-provenance.js';
import { assertCapturedClosure } from '../../../../core/captured-closure.js';
import { validPngDigest } from '../../../../source-reference/png-integrity.js';
import { parseComponentReview, verifyAuthoredPreview, type Review } from '../../../../playground/src/pages/component-review-input.js';
import { parseLibraryRequest, MAX_BYTES } from '../../../../playground/server/react-library-input.js';
import { parseLibraryFonts } from '../../../../playground/server/react-library-fonts.js';
import { buildReactLibrary } from '../../../../playground/server/react-library-build.js';
import { writeConsumerFonts } from '../../../../scripts/design-consumer-fonts.js';
import { resolveToolchain } from '../../../../scripts/package-react-library.js';
import { fontPreflight } from '../../../../scripts/font-preflight.js';
import { checkGenerated, reportCheck, type FigmaToReactResult } from '../../../../scripts/figma-to-react-lib.js';
import { CliUsageError, flagString, parseFlags } from '../lib.js';

export const REVIEW_VERIFY_USAGE = 'review verify --review <review.json> --dump <matching.dump.json> --out <new-dir> [--pinned]';
const sha = (value: Buffer | string) => createHash('sha256').update(value).digest('hex');
function read(file: string, limit: number) {
  const fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
  try { const stat = fs.fstatSync(fd); if (!stat.isFile() || stat.size > limit) throw Error('review-input-size-or-type'); return fs.readFileSync(fd); }
  finally { fs.closeSync(fd); }
}
export async function verifyReviewCommand(argv: string[]): Promise<number> {
  const flags = parseFlags(argv, { value: ['review', 'dump', 'out'], bool: ['pinned'] });
  const file = flagString(flags, 'review'), dumpFile = flagString(flags, 'dump'), target = flagString(flags, 'out');
  if (flags.positionals.length || !file || !dumpFile || !target) throw new CliUsageError(REVIEW_VERIFY_USAGE);
  const reviewBytes = read(file, MAX_BYTES), review: Review = JSON.parse(reviewBytes.toString());
  parseComponentReview(review); await verifyAuthoredPreview(review);
  if (!review.source || review.source.profile === undefined) throw Error('review-profile-not-recorded: re-export from the prepared directory');
  for (const variant of review.capture.variants) {
    const bytes = Buffer.from(variant.box.png, 'base64'); validPngDigest(bytes);
    if (bytes.readUInt32BE(16) !== Math.ceil(variant.box.bounds.width) || bytes.readUInt32BE(20) !== Math.ceil(variant.box.bounds.height)) throw Error('review-image-dimensions-mismatch');
  }
  const request = review.draft ?? review.request, input = parseLibraryRequest(request);
  const dumpBytes = read(dumpFile, 128 * 1024 * 1024), dump = JSON.parse(dumpBytes.toString());
  assertCapturedClosure(dump);
  const sets = Object.values(dump).filter((v: any) => v?.nodeId === review.capture.nodeId && Array.isArray(v.variants)) as Array<{ setName: string; variants: Array<{ nodeId: string; name: string }> }>;
  const keys = (rows: Array<{ nodeId: string; name: string }>) => canonicalJson(rows.map(v => [v.nodeId, v.name]).sort());
  if (dump._provenance?.fileKey !== review.capture.fileKey || sets.length !== 1 || keys(sets[0].variants) !== keys(review.capture.variants)) throw Error('review-dump-capture-mismatch');
  const fonts = parseLibraryFonts(review.fonts.length ? review.fonts : undefined) ?? [];
  const out = path.resolve(target); fs.mkdirSync(path.dirname(out), { recursive: true });
  const disk = fs.statfsSync(path.dirname(out)); if (disk.bavail * disk.bsize < 50 * 1024 ** 3) throw Error('review-disk-space-below-50gb');
  fs.mkdirSync(out);
  const preflight = fontPreflight(dump, fonts);
  if (preflight.missing.length) {
    fs.writeFileSync(path.join(out, 'font-preflight.json'), JSON.stringify({ status: 'font-blocked', ...preflight }, null, 2) + '\n');
    console.error('FONT-BLOCKED: ' + preflight.missing.map(f => `${f.family} ${f.weight} ${f.style}`).join('; ')); return 3;
  }
  fs.writeFileSync(path.join(out, 'dump.json'), dumpBytes);
  fs.writeFileSync(path.join(out, 'capture.json'), JSON.stringify(review.capture) + '\n');
  fs.writeFileSync(path.join(out, 'request.json'), JSON.stringify(request, null, 2) + '\n');
  if (fonts.length) writeConsumerFonts(path.join(out, 'fonts'), fonts);
  const library = await buildReactLibrary(out, input, path.join(out, 'work'), { toolchain: resolveToolchain(), fonts });
  const work = path.dirname(library.tarball), tarball = path.basename(library.tarball);
  fs.copyFileSync(library.tarball, path.join(out, tarball));
  const result = { setName: sets[0].setName, rootId: input.root.id, component: input.root.name, proposed: [], skipped: [],
    behavior: { owner: 'not-supplied' as const, status: 'not-established', equivalence: 'not-asserted' },
    packageName: library.name, tarball, tarballSha256: library.tarballSha256, requestSha256: sha(canonicalJson(request)), notes: [],
    ...(review.source?.profile ? { profile: review.source.profile } : {}),
    review: { inputSha256: sha(reviewBytes), baselineRequestSha256: sha(canonicalJson(review.request)), dumpSha256: sha(dumpBytes),
      captureSha256: sha(canonicalJson(review.capture)), draft: canonicalJson(request) !== canonicalJson(review.request), freshness: 'not-established', dumpLinkage: 'supplied-matching-identity' } };
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify(result, null, 2) + '\n');
  const generated: FigmaToReactResult = { ...result, generatedDir: path.join(work, 'generated'),
    contractFile: path.join(work, 'inputs', `${input.contracts.findIndex(c => c.id === input.root.id)}.contract.json`), outDir: out };
  const outcome = await checkGenerated(generated, path.join(out, 'dump.json'), { token: process.env.FIGMA_TOKEN || undefined, capture: path.join(out, 'capture.json'),
    ...(fonts.length ? { fonts: path.join(out, 'fonts', 'manifest.json') } : {}), pinned: flags.flags.get('pinned') === true });
  console.log(reportCheck(generated, out, outcome, false, 'review verify').lines.join('\n'));
  return outcome.status === 'pass' ? 0 : outcome.status === 'font-blocked' ? 3 : 1;
}
