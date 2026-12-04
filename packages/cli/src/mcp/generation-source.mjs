import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
const assert = (v, m) => { if (!v) throw Error(m); };
const hash = b => createHash('sha256').update(b).digest('hex');
const canonical = value => JSON.stringify(value, (_, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v);
const read = file => { const fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK); try { const s = fs.fstatSync(fd); assert(s.isFile() && s.size <= 64e6, 'source-generation-input-size-or-type'); return fs.readFileSync(fd); } finally { fs.closeSync(fd); } };
// Bind only the registered ready source session to the existing CLI import path.
export async function sourceGenerationBinding(config, args) {
  assert(typeof(args.fromRegisteredSource ?? false) === 'boolean' && typeof(args.capturedCallerInputs ?? false) === 'boolean', 'invalid-source-generation-flags');
  assert(!args.capturedCallerInputs || args.fromRegisteredSource, 'caller-inputs-need-registered-source');
  if (!args.fromRegisteredSource) return undefined;
  assert(config.profile, 'source-generation-registration-required');
  const session = fs.realpathSync(config.session); assert(session === config.session, 'source-generation-session-path-changed'); const manifest = path.join(session, 'session.json'), bytes = read(manifest), state = JSON.parse(bytes);
  assert(state.root === fs.realpathSync(config.root) && canonical(state.profile) === canonical(JSON.parse(read(config.profile))), 'source-generation-registration-mismatch');
  const reader = await import(pathToFileURL(path.join(path.dirname(config.cli), 'roundtrip.js')).href);
  const { preview, ...target } = reader.readSourceImportTarget(session, args.capturedCallerInputs === true);
  assert(target.fileKey === args.fileKey && target.nodeId === args.nodeId, 'source-generation-target-mismatch');
  assert(read(manifest).equals(bytes), 'source-generation-session-changed');
  const files = [manifest, ...state.inputs.map(p => p.file), path.join(path.dirname(config.cli), 'roundtrip.js')];
  if (preview) { const capture = state.captureDirectory ?? 'capture'; assert(/^(capture|source-review-[a-f0-9-]+)$/.test(capture), 'source-generation-capture-path'); files.push(path.join(session, capture, 'preview.html')); }
  const inputs = [...new Set(files)].map(file => ({ file, resolvedFile: fs.realpathSync(file), sha256: hash(read(file)) }));
  assert(inputs.filter(p => p.file !== path.join(path.dirname(config.cli), 'roundtrip.js')).every(p => p.resolvedFile.startsWith(fs.realpathSync(config.root) + path.sep)), 'source-generation-input-outside-root');
  return { session, target, capturedCallerInputs: args.capturedCallerInputs === true, inputs, ...(preview ? { previewSha256: preview.sha256, variantsSha256: hash(canonical(preview.variants)) } : {}) };
}
