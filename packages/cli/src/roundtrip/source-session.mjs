import assert from 'node:assert/strict';
import {captureDirectory} from './source-update.mjs';
import {readFileSync, openSync, closeSync, fstatSync, constants} from 'node:fs';
import path from 'node:path';
import {json, acquireLock} from './session.mjs';
import {hash} from './surface.mjs';
import {fileHash} from './files.mjs';
import {verifyProjection} from './projection.mjs';
import {planWriteback} from './plan.mjs';

/** Inspect a synchronized source baseline; never recapture or refresh it. */
export function readSourceImportTarget(dir, includePreview = false) {
  const release = acquireLock(path.join(dir, '.lock'));
  try {
    const state = json(path.join(dir, 'session.json'));
    assert(state.profile?.capture?.storyExport===undefined&&state.bundle?.components?.[state.bundle.root]?.appearance?.sources?.code?.storybook?.export===undefined,'story-native-ownership-required');
    assert(state.version === 1 && state.stage === 'ready', 'figma-session-import-source-not-ready');
    assert(Array.isArray(state.inputs) && state.inputs.length, 'figma-session-import-source-inputs-missing');
    assert.equal(state.bundle.components[state.bundle.root].appearance.sources?.code?.pairing?.sha256, hash(state.profile), 'figma-session-import-source-profile-changed');
    assert.equal(state.policy.root, state.root, 'figma-session-import-source-root-mismatch');
    for (const input of state.inputs) assert.equal(fileHash(input.file), input.sha256, 'figma-session-import-source-changed: ' + input.file);
    verifyProjection(state.bundle, state.native);
    assert(!state.reference, 'figma-session-import-component-reference-return-not-supported');
    assert(state.native.variants.every(v => v.id !== state.native.parent.id), 'figma-session-import-standalone-component-not-supported');
    planWriteback(state.bundle, state.native, state.native, state.policy);
    let preview;
    if (includePreview) {
      const source = state.bundle.components[state.bundle.root].appearance.sources.code;
      assert(/^[a-f0-9]{64}$/.test(source.previewSha256 ?? ''), 'source-preview-not-pinned: recapture this source session');
      const fd = openSync(path.join(captureDirectory(dir,state), 'preview.html'), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
      let bytes;
      try {
        const stat = fstatSync(fd);
        assert(stat.isFile() && stat.size <= 5 * 1024 ** 2, 'source-preview-size-or-type');
        bytes = readFileSync(fd);
      } finally { closeSync(fd); }
      const html = bytes.toString('utf8');
      assert(Buffer.from(html).equals(bytes) && hash(html) === source.previewSha256, 'source-preview-bytes-changed');
      preview = { html, sha256: source.previewSha256, profileSha256: hash(state.profile),
        variants: state.native.variants.map(v => ({nodeId:v.id, key:v.key, axes:v.axes,
          props:state.profile.appearance.variants.find(p => p.key === v.key).props ?? {}})) };
    }
    return {fileKey: state.profile.figma.fileKey, nodeId: state.native.parent.id, type:'COMPONENT_SET',
      contractSha256: state.policy.contractSha256, nativeSha256: state.policy.nativeBaselineSha256, ...(preview ? {preview} : {})};
  } finally { release(); }
}
