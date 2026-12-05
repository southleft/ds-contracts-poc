import {operationSourceTransition,sourceTransitionContext,releaseSourceLock} from '../roundtrip/source-transition.mjs';
import {readReferenceEpoch,checkReferenceCapture,checkReferenceSession} from '../roundtrip/reference-capture.mjs';
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, unlinkSync, realpathSync, openSync, closeSync, fstatSync, constants, renameSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import path from 'node:path';
import { emitSystem } from '../roundtrip/figma.mjs';

const assert = (ok, message) => { if (!ok) throw Error(message); };
const canonical = value => JSON.stringify(value, (_, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v);
const hash = value => createHash('sha256').update(value).digest('hex');
const bytes = file => { const fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW); try { const stat = fstatSync(fd); assert(stat.isFile() && stat.size <= 8e6, 'invalid-or-oversize-file'); return readFileSync(fd); } finally { closeSync(fd); } };
const read = file => bytes(file).toString('utf8');
const json = file => JSON.parse(read(file));
const save = (file, value) => { const tmp = file + '.' + randomUUID(); try { writeFileSync(tmp, JSON.stringify(value), { flag: 'wx', mode: 0o600 }); renameSync(tmp, file); } finally { if (existsSync(tmp)) unlinkSync(tmp); } };
const snapshot = v => v.result?.snapshot ?? v.result?.after ?? v.result ?? v.snapshot ?? v.after ?? v;
const object = v => v && typeof v === 'object' && !Array.isArray(v);
const empty = { type: 'object', properties: {}, additionalProperties: false };
const schema = properties => ({ ...empty, properties, required: Object.keys(properties) });
export const tools = [
  ['inspect_component', 'Read the registered source declarations; does not run source code.', empty],
  ['prepare_component', 'Capture the registered component or recover its pending handoff. Never blindly repeat an uncertain Figma write.', empty],
  ['sync_component_from_code', 'Refresh declared code token edits and synchronize the same linked Figma component; preserve pending operations and refuse unsupported source changes.', empty],
  ['review_source_changes', 'Render the changed declared stylesheet and review measured radius edits; does not write Figma.', empty],
  ['apply_source_changes', 'Approve the exact source-review digest and synchronize supported radius edits to the existing Figma nodes.', schema({ digest: { type: 'string', pattern: '^[a-f0-9]{64}$' } })],
  ['read_component_changes', 'Prepare a fresh read of the linked Figma component. Execute its exact program, then complete the operation to review differences.', empty],
  ['apply_component_changes', 'Authorize this exact reviewed digest. First re-read Figma; apply only if it still matches, then prepare the return projection.', schema({ digest: { type: 'string', pattern: '^[a-f0-9]{64}$' } })],
  ['complete_figma_operation', 'Submit the unmodified result returned by the Figma execution tool. Correlation is not proof of Figma origin; this client is trusted.', schema({ operationId: { type: 'string' }, result: { type: 'object' } })],
  ['component_status', 'Read session status and pending-operation metadata.', empty],
  ['discard_component_changes', 'Cancel a pending read and discard an unapplied source-edit proposal. Does not undo Figma edits or cancel uncertain Figma writes.', empty],
].map(([name, description, inputSchema]) => ({ name, description, inputSchema }));

export function createAdapter({ profile, root, session, cli, references, callerContext }) {
  profile = realpathSync(profile); root = realpathSync(root); session = path.resolve(session); cli = realpathSync(cli);
  const initialProfile = read(profile), P = JSON.parse(initialProfile), profileHash = hash(initialProfile);
  const stateFile = path.join(session, 'session.json'), pendingFile = path.join(session, 'mcp-operation.json'), reviewedFile = path.join(session, 'mcp-reviewed.json');
  let child, referenceEpoch, drain = Promise.resolve();
  const state = () => json(stateFile), stateHash = () => hash(read(stateFile));
  const check = () => {
    assert(hash(read(profile)) === profileHash, 'registered-profile-changed');
    if (existsSync(stateFile)) { const s = state(); assert(s.root === root && canonical(s.profile) === canonical(P), 'registered-session-mismatch'); }
  };
  const inputsMatch = s => (s.inputs ?? []).every(g => existsSync(g.file) && hash(bytes(g.file)) === g.sha256);
  const run = (action, extra = []) => {
    const result = new Promise((resolve, reject) => {
      const args = [cli, 'roundtrip', action, ...(action === 'inspect' ? ['--profile', profile, '--root', root] : action === 'start' ? ['--profile', profile, '--root', root, '--out', session, ...(references?['--references',references]:[]),...(callerContext?['--caller-context',callerContext]:[])] : ['--session', session,...(action==='refresh'&&references?['--references',references]:[])]), ...extra];
      child = spawn(process.execPath, args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
      let stdout = '', stderr = '', size = 0;
      for (const [stream, output] of [[child.stdout, true], [child.stderr, false]]) stream.on('data', chunk => {
        size += chunk.length; if (size > 8e6) child?.kill('SIGINT');
        else if (output) stdout += chunk; else stderr += chunk;
      });
      child.once('error', reject);
      child.once('close', code => { child = undefined; if (code !== 0 || size > 8e6) reject(Error((stderr || 'operation-cancelled-or-output-limit').slice(-4000))); else { try { resolve(JSON.parse(stdout)); } catch { reject(Error('invalid-cli-result')); } } });
    });
    drain = result.catch(() => {}); return result;
  };
  const handoff = op => ({ status: 'figma-operation-required', operation: op, next: 'Execute operation.code unchanged in operation.fileKey through your Figma tool, then complete_figma_operation with its unmodified result. Recover an uncertain write result before retrying; do not execute blindly.' });
  const operation = (action, code, digest) => {
    const op = { operationId: randomUUID(), phase: 'pending', action, fileKey: P.figma.fileKey, code, codeSha256: hash(code), stateSha256: stateHash(), profileHash, ...(digest ? { digest } : {}) };
    save(pendingFile, op); return handoff(op);
  };
  const program = action => {
    const s = state(); assert(inputsMatch(s), 'captured-source-changed'); const code = emitSystem(s.bundle, { ...P.figma, referenceEpoch, action: action === 'read' ? 'read' : s.native ? 'patch' : 'create', ...(action !== 'read' && s.native ? { expected: s.native } : {}), ...(s.sourceUpdate ? {sourceDelta:s.sourceUpdate} : {}) });
    return `if (figma.fileKey !== ${JSON.stringify(P.figma.fileKey)}) throw Error('wrong-figma-file');\nconst value = await (async () => {\n${code}\n})();\nreturn {fileKey: figma.fileKey, value};`;
  };
  const pending = () => {
    if (!existsSync(pendingFile)) return null;
    const op = json(pendingFile); op.phase ??= 'pending';
    assert(op.profileHash === profileHash && op.codeSha256 === hash(op.code), 'pending-operation-changed');
    return op;
  };
  const finish = (op, result) => { save(pendingFile, { ...op, phase: 'complete', result }); return result; };
  const recover = async op => {
    const s = state();
    if(op.sourceTransition){const proof=operationSourceTransition(session,op,sourceTransitionContext(root,session,profileHash,cli));if(proof.status==='source-written-sync-required')return finish(op,{status:proof.status,digest:op.digest,note:'Source written. Review and finish library synchronization before further component edits.'});}
    if (op.stateSha256 === stateHash()) {
      if (op.action === 'preapply') { assert(inputsMatch(s), 'interrupted-source-write'); return operation('preapply', op.code, op.digest); }
      save(path.join(session, 'mcp-transfer.json'), op.native);
      const result = await run(op.action, ['--snapshot', path.join(session, 'mcp-transfer.json')]);
      if (op.action === 'review' && (state().stage === 'reviewed'||state().reference&&result.status==='review')) save(reviewedFile, { ...op, stateSha256: stateHash() });
      return finish(op, result);
    }
    assert(inputsMatch(s), 'interrupted-operation-source-changed');
    const omitted = op.action === 'preapply' ? ['stage', 'reviewed', 'native', 'inputs', 'bundle', 'captureDirectory'] : op.action === 'accept' ? ['stage', 'native', 'policy', 'sourceUpdate'] : ['stage', 'reviewed'];
    const rest = value => Object.fromEntries(Object.entries(value).filter(([key]) => !omitted.includes(key)));
    assert(op.before && canonical(rest(s)) === canonical(rest(op.before)), 'interrupted-operation-state-mismatch');
    if (op.action === 'preapply') {
      assert(s.stage === 'awaiting-figma' && canonical(s.native) === canonical(op.native), 'interrupted-operation-state-mismatch');
      const plan = json(path.join(session, 'plan.json'));
      assert(plan.digest === op.digest && plan.files.every(f => hash(read(path.resolve(root, f.file))) === f.afterSha256), 'interrupted-source-write');
      return operation('accept', program('write'));
    }
    assert((op.action === 'accept' && s.stage === 'ready' && canonical(s.native) === canonical(op.native)) || (op.action === 'review' && s.stage === 'reviewed' && canonical(s.reviewed) === canonical(op.native)), 'interrupted-operation-state-mismatch');
    if (op.action === 'review') { save(reviewedFile, { ...op, stateSha256: stateHash() }); const p = json(path.join(session, 'plan.json')); return finish(op, { status: 'review', edits: p.edits, digest: p.digest, recovered: true }); }
    return finish(op, { status: 'recovered-session-ready', recovered: true, note: 'This restores the committed session; it does not perform a new comparison.' });
  };
  return {
    assertDispatch(op) { check(); assert(P.capture?.storyExport===undefined||P.capture.storyOwnership==='declared-parts'&&referenceEpoch,'story-native-ownership-required');if(P.capture?.storyOwnership)checkReferenceCapture(state(),session,referenceEpoch); referenceEpoch?.verify(); assert(op.stateSha256 === stateHash(), 'pending-operation-changed'); assert(inputsMatch(state()), 'captured-source-changed-before-dispatch'); },
    async cancel() { child?.kill('SIGINT'); await drain; },
    async call(name, args = {}) {
      const tool = tools.find(t => t.name === name); assert(tool && object(args), 'unknown-tool-or-invalid-arguments');
      assert(Object.keys(args).every(k => Object.hasOwn(tool.inputSchema.properties, k)) && (tool.inputSchema.required ?? []).every(k => Object.hasOwn(args, k)), 'invalid-tool-arguments');
      check(); const referenceFile=references??(existsSync(stateFile)?state().reference?.file:undefined);
      if(P.capture?.storyExport!==undefined&&P.capture.storyOwnership!=='declared-parts'&&existsSync(stateFile)&&!['story-starting','caller-context-starting'].includes(state().stage)){
        const view=await run('status');if(name==='component_status')return view;if(name==='inspect_component')return run('inspect');
        throw Error('story-native-ownership-required: '+view.note);
      }
      const sourceOp=pending(),sourceRefreshing=name==='sync_component_from_code'&&references&&(references!==state().reference?.file||sourceOp?.sourceTransition&&stateHash()!==sourceOp.stateSha256);
      if(sourceOp?.sourceTransition&&!sourceRefreshing){
        const proof=operationSourceTransition(session,sourceOp,sourceTransitionContext(root,session,profileHash,cli));
        if(name==='component_status')return {stage:proof.status==='before'?'source-write-pending':proof.status,pending:{action:sourceOp.action,phase:sourceOp.phase},note:'Finish the pending source transition and library synchronization.'};
        if(name==='apply_component_changes')assert(args.digest===sourceOp.digest,'review-digest-mismatch');
        if(name==='complete_figma_operation')assert(args.operationId===sourceOp.operationId&&args.result?.fileKey===sourceOp.fileKey&&canonical(snapshot(args.result.value??{}))===canonical(sourceOp.native),'completion-result-changed');
        if(['prepare_component','apply_component_changes','complete_figma_operation'].includes(name))releaseSourceLock(proof);
        if(proof.status==='source-written-sync-required'){assert(['prepare_component','apply_component_changes','complete_figma_operation'].includes(name),'source-written-sync-required');return recover(sourceOp);}
      }
      if(referenceFile){referenceEpoch=await readReferenceEpoch(referenceFile,P,root,cli);if(sourceRefreshing&&sourceOp?.sourceTransition)assert(referenceEpoch.previous?.sha256===sourceOp.stateSha256&&referenceEpoch.previous?.sourceWrite?.digest===sourceOp.sourceTransition,'source-transition-sync-predecessor');if(referenceEpoch.previous)checkReferenceSession(session,referenceEpoch);if(existsSync(stateFile)){const s=state();if(name==='sync_component_from_code'&&s.stage==='ready'&&referenceEpoch.previous&&s.reference?.digest!==referenceEpoch.resolution.digest)assert(stateHash()===referenceEpoch.previous.sha256,'reference-refresh-predecessor-changed');else checkReferenceCapture(s,session,referenceEpoch);}}
      const syncing = name === 'sync_component_from_code';
      if (syncing) { assert(existsSync(stateFile) && state().native, 'prepare-and-accept-component-first'); name = 'prepare_component'; }
      if (name === 'inspect_component') return run('inspect');
      let op = pending();
      if (name === 'discard_component_changes' && op?.phase === 'completing' && op.action === 'review') {
        if (op.stateSha256 === stateHash()) {
          assert(state().stage === 'ready' && inputsMatch(state()), 'captured-source-changed');
          return finish(op, { status: 'ready', discarded: 'pending review' });
        }
        await recover(op); op = pending();
      }
      if (op?.phase === 'completing' && (['prepare_component', 'complete_figma_operation'].includes(name)||name==='apply_component_changes'&&op.sourceTransition&&args.digest===op.digest)) {
        if (name === 'complete_figma_operation') { assert(args.operationId === op.operationId, 'operation-id-mismatch'); assert(object(args.result) && args.result.fileKey === op.fileKey && canonical(snapshot(args.result.value ?? {})) === canonical(op.native), 'completion-result-changed'); }
        return recover(op);
      }
      if (name === 'component_status') return { ...(existsSync(stateFile) ? await run('status') : { stage: 'not-started' }), ...(op ? { pending: (({ code, native, result, before, ...v }) => v)(op) } : {}) };
      if (name === 'prepare_component' && op?.phase === 'pending') { assert(op.stateSha256 === stateHash(), 'pending-operation-changed'); return handoff(op); }
      if (name === 'discard_component_changes' && op?.phase === 'pending' && op.action !== 'accept') { unlinkSync(pendingFile); op = null; }
      if (name !== 'complete_figma_operation') assert(!op || op.phase === 'complete', 'complete-pending-figma-operation-first');
      if (name === 'prepare_component') {
        if (syncing && state().stage === 'ready') await run('refresh');
        if (!existsSync(stateFile) || ['starting','reference-starting','story-starting','caller-context-starting'].includes(state().stage)) await run('start');
        if(state().stage==='reference-captured')await run('prepare');
        if(state().stage==='source-captured')await run('prepare');
        assert(state().stage === 'awaiting-figma', 'component-already-started'); return operation('accept', program('write'));
      }
      if (name === 'review_source_changes') return run('review-source');
      if (name === 'apply_source_changes') { assert(typeof args.digest === 'string' && /^[a-f0-9]{64}$/.test(args.digest), 'invalid-digest'); await run('apply-source', ['--digest',args.digest]); return operation('accept',program('write')); }
      if (name === 'read_component_changes') { await run('read'); return operation('review', program('read')); }
      if (name === 'discard_component_changes') return state().stage === 'reviewed' || (state().stage === 'ready' && existsSync(path.join(session, 'source-review.json'))) ? run('discard') : { status: state().stage, discarded: 'pending read' };
      if (name === 'apply_component_changes') {
        assert(typeof args.digest === 'string' && /^[a-f0-9]{64}$/.test(args.digest), 'invalid-digest');
        assert((state().stage === 'reviewed'||state().reference&&state().stage==='ready') && json(path.join(session, 'plan.json')).digest === args.digest && json(path.join(session,'plan.json')).edits.length, 'review-digest-mismatch');
        const saved = json(reviewedFile);
        assert(saved.profileHash === profileHash && saved.stateSha256 === stateHash() && saved.codeSha256 === hash(saved.code), 'review-context-changed');
        return operation('preapply', saved.code, args.digest);
      }
      assert(name === 'complete_figma_operation' && object(args.result) && typeof args.operationId === 'string', 'invalid-figma-result');
      assert(op && op.operationId === args.operationId, 'operation-id-mismatch');
      if (op.phase === 'complete') { assert(object(args.result) && args.result.fileKey === op.fileKey && canonical(snapshot(args.result.value ?? {})) === canonical(op.native), 'completion-result-changed'); return op.result; }
      assert(op.stateSha256 === stateHash(), 'pending-operation-changed');
      assert(args.result.fileKey === P.figma.fileKey && object(args.result.value), 'figma-file-mismatch');
      const native = snapshot(args.result.value);
      if (op.action === 'preapply' && canonical(native) !== canonical(state().reference?json(reviewedFile).native:state().reviewed)) { finish(op, { status: 'conflict', reason: 'figma-changed-after-review' }); throw Error('figma-changed-after-review; discard the proposal and read again'); }
      op = { ...op, phase: 'completing', native, before: state() }; save(pendingFile, op);
      if (op.action !== 'preapply') return recover(op);
      await run('apply', ['--digest', op.digest]); return recover(pending());
    },
  };
}
