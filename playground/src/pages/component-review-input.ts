import { MAX_BYTES, parseLibraryRequest } from '../../server/react-library-input';
import { canonicalJson } from '../../../core/contract-provenance';
import { nativeProfileFromImport } from '../../../source-reference/prepared-library-native-profile';
type Request = Parameters<typeof parseLibraryRequest>[0];
interface Capture {
  kind: string; version: number; fileKey: string; nodeId: string;
  variants: Array<{ nodeId: string; name: string; box: { png: string; bounds: { width: number; height: number } } }>;
  fonts: Array<{ family: string; weight: number; available: boolean; style: string }>;
}
export interface AuthoredPreview {
  kind: 'source-session-preview'; html: string; sha256: string; profileSha256: string; bindingSha256: string;
  fileKey: string; nodeId: string; contractSha256: string; nativeSha256: string;
  variants: Array<{nodeId: string; key: string; axes: Record<string,string>; props: Record<string,unknown>}>;
}
export interface Review {
  request: Request; draft?: Request; capture: Capture; authored?: AuthoredPreview;
  fonts: Array<{ family: string; weight: string; style: string; dataBase64: string; license?: { dataBase64: string } }>;
  source?: { kind: string; checkStatus: string; requestSha256: string; archiveSha256: string; captureSha256: string; resultSha256: string;
    fonts: Array<{ family: string; weight: string; style: string; sha256: string }>; fontLinkage: string;
    profile?: { sha256: string; conventions: string[] } | null };
}

export function parseComponentReview(value: Review) {
  if (value.source?.profile != null) nativeProfileFromImport(value.source.profile);
  if (value.source && (value.source.kind !== 'cli-prepared-review' ||
      !['pass', 'fail', 'unverified', 'font-blocked', 'not-checked', 'not-recorded'].includes(value.source.checkStatus)))
    throw Error('Invalid supplied review status.');
  const input = parseLibraryRequest(value.request), capture = value.capture, anchor = input.root.bindings?.figma?.anchors;
  if (value.draft !== undefined) {
    const draft = parseComponentReview({ ...value, request: value.draft, draft: undefined });
    const axes = (root: typeof input.root) => canonicalJson(root.props.filter(p => p.bindings?.figma?.kind === 'VARIANT')
      .map(p => ({ name: p.name, type: p.type, figma: p.bindings?.figma })).sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    if (draft.root.id !== input.root.id || draft.root.name !== input.root.name || axes(draft.root) !== axes(input.root))
      throw Error('A draft must preserve the captured component identity and variant mappings.');
  }
  if (capture?.kind !== 'ds-contracts-plugin-capture' || capture.version !== 2 || !anchor?.fileKey || !anchor.nodeId ||
      capture.fileKey !== anchor.fileKey || capture.nodeId !== anchor.nodeId) throw Error('The capture does not belong to this contract’s Figma root.');
  if (!Array.isArray(capture.variants) || !capture.variants.length || capture.variants.length > 128 ||
      new Set(capture.variants.map(v => v.nodeId)).size !== capture.variants.length) throw Error('The capture needs unique, named variants.');
  for (const v of capture.variants) if (typeof v.nodeId !== 'string' || !v.nodeId.trim() || typeof v.name !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(v.box?.png ?? '') ||
      !Number.isFinite(v.box.bounds.width) || !Number.isFinite(v.box.bounds.height) || v.box.bounds.width <= 0 || v.box.bounds.height <= 0)
    throw Error('A captured variant has no valid image or bounds.');
  for (const v of capture.variants) if (!atob(v.box.png).startsWith('\x89PNG\r\n\x1a\n')) throw Error('A captured variant is not a PNG.');
  if (!Array.isArray(capture.fonts) || !Array.isArray(value.fonts)) throw Error('Supply the capture’s font inventory and font inputs.');
  for (const v of capture.variants) capturedProps(input.root, v.name);
  const authored = value.authored;
  if (authored !== undefined) {
    const hashes = ['sha256', 'profileSha256', 'contractSha256', 'nativeSha256', 'bindingSha256'] as const;
    if (!authored || authored.kind !== 'source-session-preview' || typeof authored.html !== 'string' ||
        hashes.some(key => !/^[a-f0-9]{64}$/.test(authored[key])) || authored.fileKey !== capture.fileKey || authored.nodeId !== capture.nodeId ||
        !Array.isArray(authored.variants) || authored.variants.length !== capture.variants.length ||
        authored.variants.some(v => !v || typeof v.nodeId !== 'string' || !v.axes || typeof v.axes !== 'object' || Array.isArray(v.axes) || Object.values(v.axes).some(x => typeof x !== 'string')) ||
        new Set(authored.variants.map(v => v.nodeId)).size !== capture.variants.length) throw Error('source-preview-identity-mismatch');
    for (const shot of capture.variants) {
      const variant = authored.variants.find(v => v.nodeId === shot.nodeId);
      const axisName = (name: string) => name.split(',').map(s => s.trim()).sort().join(',');
      if (!variant || typeof variant.key !== 'string' || !variant.axes || !variant.props || Array.isArray(variant.props) ||
          typeof variant.props !== 'object' || (Object.keys(variant.axes).length && axisName(shot.name) !==
          axisName(Object.entries(variant.axes).map(([k,v]) => `${k}=${v}`).join(',')))) throw Error('source-preview-variant-mismatch');
    }
  }
  for (const font of capture.fonts) if (typeof font.style !== 'string' || !font.available || !value.fonts?.some(f => f.family === font.family &&
      Number(f.weight.split(' ')[0]) <= font.weight && Number(f.weight.split(' ').at(-1)) >= font.weight && f.style === (/italic|oblique/i.test(font.style) ? 'italic' : 'normal')))
    throw Error(`Supply the captured font: ${font.family} ${font.weight}.`);
  return input;
}

/** Byte linkage is checked before any authored payload is used or retained. */
export async function verifyAuthoredPreview(review: Review): Promise<void> {
  if (!review.authored) return;
  const {bindingSha256, ...content} = review.authored;
  const sha = async (text: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))), b => b.toString(16).padStart(2, '0')).join('');
  if (await sha(content.html) !== content.sha256) throw Error('source-preview-bytes-changed');
  if (await sha(canonicalJson(content)) !== bindingSha256) throw Error('source-preview-binding-changed');
}

export function serializeReviewDraft(review: Review, text: string): string {
  const saved = { ...review, draft: JSON.parse(text) }; parseComponentReview(saved);
  const bytes = JSON.stringify(saved) + '\n';
  if (new TextEncoder().encode(bytes).length > MAX_BYTES) throw Error('A review file exceeds 5 MB.');
  return bytes;
}


export function capturedProps(root: ReturnType<typeof parseLibraryRequest>['root'], name: string) {
  const values: Record<string, string | boolean | number> = Object.fromEntries(root.props.filter(p => p.default !== undefined).map(p => [p.name, p.default!]));
  if (!root.props.some(p => p.bindings?.figma?.kind === 'VARIANT') && !name.includes('=')) return values;
  const axes = new Map<string, string>();
  for (const part of name.split(',')) {
    const at = part.indexOf('='), key = part.slice(0, at).trim();
    if (at < 1 || axes.has(key)) throw Error('Invalid or duplicate captured axis: ' + part);
    axes.set(key, part.slice(at + 1).trim());
  }
  for (const prop of root.props) {
    const binding = prop.bindings?.figma;
    if (binding?.kind !== 'VARIANT' || !binding.property) continue;
    const options = prop.type === 'boolean' ? ['false', 'true'] : typeof prop.type === 'object' && 'enum' in prop.type ? prop.type.enum : [];
    const option = options.find(v => (binding.values?.[v] ?? v) === axes.get(binding.property!));
    if (option === undefined) throw Error('No declared value for captured axis: ' + binding.property);
    values[prop.name] = prop.type === 'boolean' ? option === 'true' : option;
    axes.delete(binding.property);
  }
  if (axes.size) throw Error('Unknown captured axis: ' + [...axes.keys()].join(', '));
  return values;
}
