import {ownsReferences} from '../roundtrip/reference-selection.mjs';
import {hash as surfaceHash,canonical as surfaceJSON} from '../roundtrip/surface.mjs';
import {resolveCallerContexts,saveCallerContexts} from './caller-context.mjs';
import {resolveReferences,verifyReferences,saveReferences} from './component-references.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { canonical } from './library-plan.mjs';
const assert = (v, m) => { if (!v) throw Error(m); };
const hash = b => createHash('sha256').update(b).digest('hex');
const read = file => { const fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK); try { const s = fs.fstatSync(fd); assert(s.isFile() && s.size <= 64e6, 'library-artifact-size-or-type'); return fs.readFileSync(fd); } finally { fs.closeSync(fd); } };
const json = file => JSON.parse(read(file));
const save = (file, value) => { const tmp = file + '.' + randomUUID(); try { fs.writeFileSync(tmp, canonical(value), { flag: 'wx', mode: 0o600 }); fs.renameSync(tmp, file); } finally { fs.rmSync(tmp, { force: true }); } };
const matches = pins => pins.every(p => { try { return fs.realpathSync(p.file) === p.resolvedFile && hash(read(p.resolvedFile)) === p.sha256; } catch { return false; } });
export function runtimeFiles(config){
  const files=directory=>fs.readdirSync(directory,{withFileTypes:true}).flatMap(entry=>{if(entry.isSymbolicLink())throw Error('library-runtime-symlink');const file=path.join(directory,entry.name);return entry.isDirectory()?files(file):[file];});
  return config.runtime??files(path.dirname(config.cli));
}
export const runtimePins=config=>Object.fromEntries(runtimeFiles(config).map(file=>[file,hash(read(file))]));
// Preparation receipts retain the existing component workflow acceptance boundary.
export function createLibraryExecution(config, registration, createChild, acquire, options = {}) {
  const directory = config.session + '.library', key=options.key??'execution'; assert(/^[a-z0-9][a-z0-9-]*$/.test(key),'invalid-library-journal'); const journal = path.join(directory, '.'+key+'.json'), marker = path.join(directory, '.'+key+'-started');
  const initial = registration(), binding = initial.digest;
  const runtime = runtimePins(config);
  let busy = false, active, activeMember, epoch = 0, closed = false, known = fs.existsSync(journal), drain = Promise.resolve(), cleanupFailure;
  const persist = state => { assert(fs.realpathSync(directory) === directory, 'library-directory-changed'); if (!fs.existsSync(marker)) fs.writeFileSync(marker, binding, { flag: 'wx', mode: 0o600 }); save(journal, state); known = true; };
  const guard = () => {
    assert(!closed && registration().digest === binding, 'library-execution-registration-changed');
    for (const [file, sha] of Object.entries(runtime)) assert(hash(read(file)) === sha, 'library-runtime-changed');
  };
  const load = () => {
    guard();
    assert(!(known || fs.existsSync(marker)) || fs.existsSync(journal), 'library-execution-missing: restore the saved journal');
    if (!fs.existsSync(journal)) return { version: 1, binding, runtime, members: Object.fromEntries(initial.plan.order.map(id => [id, { status: 'pending', attempts: [] }])) };
    assert(read(marker).toString() === binding, 'library-execution-marker-changed'); const state = json(journal);
    assert(state.version === 1 && state.binding === binding && canonical(state.runtime) === canonical(runtime) && canonical(Object.keys(state.members).sort()) === canonical([...initial.plan.order].sort()), 'library-execution-context-changed');
    for (const value of Object.values(state.members)) {
      assert(['pending', 'running', 'failed', 'uncertain', 'cleanup-required', 'succeeded'].includes(value.status) && Array.isArray(value.attempts), 'library-execution-invalid');
      if (value.status === 'succeeded') assert(value.receipt?.native?.board && Array.isArray(value.receipt.files) && value.receipt.files.length > 3, 'library-success-receipt-missing');
    }
    return state;
  };
  const member = id => initial.plan.members.find(m => m.id === id);
  const pins = id => member(id).inspection.registrationFiles;
  const status = state => {
    const values = {};
    for (const id of initial.plan.order) {
      const saved = state.members[id]; let stale = !matches(pins(id));
      if (saved.status === 'succeeded') try { stale ||= canonical(receipt(id, path.join(directory, id))) !== canonical(saved.receipt); } catch { stale = true; }
      const blockedBy = member(id).requires.filter(dep => values[dep].status !== 'succeeded');
      const last = saved.attempts.at(-1);
      values[id] = { status: saved.status === 'succeeded' && stale ? 'stale' : saved.status === 'running' && !(busy && activeMember === id) ? 'interrupted' : saved.status === 'pending' && blockedBy.length ? 'dependency-blocked' : saved.status, attempts: saved.attempts.length, ...(last ? { lastAttempt: { id: last.id, status: last.status, ...(last.error ? { error: last.error.slice(0, 1000) } : {}) } } : {}), ...(saved.receipt ? { native: { board: saved.receipt.native.board, component: saved.receipt.native.parent?.id } } : {}), inputsChanged: !matches(pins(id)), blockedBy, ...(Object.keys(member(id).references??{}).length?{referenceStatus:'declared-component-reference'}:{}) };
    }
    return { status: Object.values(values).every(v => v.status === 'succeeded') ? 'prepared' : 'partial', members: values, receipt: journal, snapshot: 'Saved source/native session receipts; later canvas edits are not checked by this status.' };
  };
  const receipt = (id, session, seal = false, historical = false) => {
    // Reads replace the working transcript, not the acceptance proof for these exact state bytes.
    const stateFile=path.join(session,'session.json'),stateBytes=read(stateFile),s=JSON.parse(stateBytes),proofFile=path.join(session,'.acceptance-'+hash(stateBytes)+'.json');
    const sealed=fs.existsSync(proofFile),proof=sealed?json(proofFile):{operation:json(path.join(session,'mcp-operation.json')),dispatch:json(path.join(session,'mcp-dispatch.json'))},op=proof.operation,dispatch=proof.dispatch;
    assert(s.stage === 'ready' && s.root === config.root && canonical(s.profile) === canonical(member(id).profile) && s.native?.board, 'library-child-not-ready');
    const unchanged = value => Object.fromEntries(Object.entries(value).filter(([key]) => !['stage', 'native', 'policy', 'sourceUpdate'].includes(key)));
    assert(op.before && canonical(unchanged(s)) === canonical(unchanged(op.before)), 'library-child-session-continuity');
    const v = dispatch.result?.value, snapshot = v?.result?.snapshot ?? v?.result?.after ?? v?.result ?? v?.snapshot ?? v?.after ?? v;
    assert(op.phase === 'complete' && op.action === 'accept' && op.profileHash === hash(read(path.join(directory, id + '.json'))) && op.fileKey === member(id).profile.figma.fileKey && canonical(op.native) === canonical(s.native) && dispatch.phase === 'result-saved' && !dispatch.cancelled && !dispatch.cancelledIntent && canonical(snapshot) === canonical(s.native) && dispatch.operationId === op.operationId && dispatch.result?.fileKey === op.fileKey && dispatch.codeSha256 === op.codeSha256 && op.codeSha256 === hash(op.code), 'library-child-acceptance-incomplete');
    if(seal&&!sealed){
      const temporary=proofFile+'.'+randomUUID();try{fs.writeFileSync(temporary,canonical(proof),{flag:'wx',mode:0o600});assert(fs.realpathSync(session)===session,'library-child-path-changed');fs.linkSync(temporary,proofFile);}finally{fs.rmSync(temporary,{force:true});}
    }
    const inherited=!historical&&initial.sourceEpoch&&!initial.plan.order.includes(id),dependencies=[];
    const files = sealed||seal?[stateFile,proofFile,path.join(directory,id+'.json')]:['session.json', 'mcp-operation.json', 'mcp-dispatch.json'].map(f => path.join(session, f));
    if(ownsReferences(member(id))){
      if(historical||inherited)assert(s.reference?.file&&s.bundle?.references,'reference-baseline-context-required');
      const current=historical||inherited?s.bundle.references:resolveReferences({root:config.root,directory,registration:initial,memberId:id,runtime,accepted:key=>receipt(key,path.join(directory,key))}),file=path.join(directory,'.references-'+id+'-'+current.digest+'.json');
      assert(s.reference?.file===file&&s.reference.digest===current.digest&&canonical(s.bundle?.references)===canonical(current)&&canonical(json(file))===canonical(current),'library-child-reference-changed');files.push(file);dependencies.push(...current.pins.map(p=>({...p,resolvedFile:p.file})));
      if(current.callerContext){const contextFile=path.join(directory,`.caller-context-${id}-${current.callerContext.digest}.json`);assert(canonical(json(contextFile))===canonical(current.callerContext),'library-child-caller-context-changed');files.push(contextFile);}
    }
    const outputs = files.map(file => ({ file, resolvedFile: fs.realpathSync(file), sha256: hash(read(file)) }));
    assert(outputs.every(p => p.file === p.resolvedFile), 'library-child-path-changed');
    const inputs = (s.inputs ?? []).map(p => ({ ...p, resolvedFile: fs.realpathSync(p.file) }));
    assert(inputs.length && inputs.every(p => p.resolvedFile.startsWith(config.root + path.sep)) && (historical || matches(inputs) && matches(pins(id))), 'library-child-inputs-changed');
    const all=[...outputs,...inputs,...dependencies];
    if(inherited)assert(all.every(p=>initial.dependencyPins?.some(a=>a.file===p.file&&a.sha256===p.sha256))&&matches(all),'library-inherited-dependency-changed');
    return { native: s.native, files: [...outputs,...inputs] };
  };
  return {
    async cancel() { epoch++; try { await active?.cancel(); } finally { await drain; } },
    async close() { closed = true; epoch++; try { await active?.cancel(); } finally { await drain; } },
    status() { return status(load()); },
    accepted(id) { guard(); assert(member(id),'unknown-library-member'); return receipt(id,path.join(directory,id)); },
    baseline(id) {
      const saved=load().members[id];assert(saved?.status==='succeeded','reference-baseline-acceptance-required');
      const session=path.join(directory,id),stateFile=path.join(session,'session.json'),stateBytes=read(stateFile),state=JSON.parse(stateBytes),accepted=receipt(id,session,false,true);
      assert(canonical(accepted)===canonical(saved.receipt)&&accepted.files.find(p=>p.file===stateFile)?.sha256===hash(stateBytes),'reference-baseline-receipt-changed');
      const artifacts=accepted.files.filter(p=>p.file!==stateFile&&!state.inputs.some(i=>i.file===p.file)),name=state.captureDirectory??'capture';assert(/^(capture|source-review-[a-f0-9-]+)$/.test(name),'reference-baseline-capture-directory');
      const capture={};for(const name2 of ['capture.json','bundle.json','preview.html','source-inputs.json']){const file=path.join(session,name,name2),bytes=read(file);assert(fs.realpathSync(file)===file,'reference-baseline-path');artifacts.push({file,sha256:hash(bytes)});capture[name2]=bytes;}
      const source=state.bundle.components[id].appearance.sources.code;
      assert(surfaceHash(JSON.parse(capture['capture.json']))===source.sha256&&hash(capture['preview.html'])===source.previewSha256&&surfaceJSON(JSON.parse(capture['bundle.json']))===surfaceJSON(state.bundle)&&surfaceJSON(JSON.parse(capture['source-inputs.json']))===surfaceJSON(state.inputs),'reference-baseline-capture-changed');
      return {state,sha256:hash(stateBytes),artifacts};
    },
    async advance({ retry } = {}) {
      assert(!busy, 'library-operation-in-progress'); assert(!cleanupFailure, 'library-cleanup-required'); busy = true; const started = epoch;
      drain = (async () => {
      let release, child, state, id, childClosed = false;
      const cleanup = async () => {
        try { if (child && !childClosed) await child.close(); }
        catch (error) { cleanupFailure = error; state.members[id].status = 'cleanup-required'; Object.assign(state.members[id].attempts.at(-1), { status: 'cleanup-required', error: error.message }); persist(state); throw error; }
        finally { if (!cleanupFailure) { active = undefined; activeMember = undefined; release?.(); } busy = false; }
      };
      try {
        state = load(); const view = status(state);
        assert(!Object.values(state.members).some(v => v.status === 'cleanup-required'), 'library-cleanup-required');
        if (retry !== undefined) {
          assert(typeof retry === 'string' && Object.hasOwn(state.members, retry) && ['failed', 'interrupted'].includes(view.members[retry].status), 'library-retry-requires-failed-member');
          id = retry;
        } else id = initial.plan.order.find(key => view.members[key].status === 'pending' && !view.members[key].blockedBy.length);
        if (!id) return view;
        assert(!view.members[id].blockedBy.length, 'library-prerequisite-not-ready');
        if(options.sync&&ownsReferences(member(id))&&!initial.baselines?.[id])return {...view,status:'blocked',blockedByReference:id,reason:'library-component-reference-refresh-not-supported'};
        const session = path.join(directory, id); assert(!fs.existsSync(session) || fs.realpathSync(session) === session, 'library-child-directory-changed'); release = acquire(session); activeMember = id;
        state.members[id].status = 'running'; state.members[id].attempts.push({ id: randomUUID(), status: 'running' }); persist(state);
        options.check?.(); assert(matches(pins(id)), 'library-member-inputs-changed: restore reviewed inputs before retry');
        let references, checkReferences=()=>{};
        if(ownsReferences(member(id))){
          const args={root:config.root,directory,registration:initial,memberId:id,runtime,accepted:key=>receipt(key,path.join(directory,key))},resolution=resolveReferences(args);
          const binding={file:path.join(directory,'.references-'+id+'-'+resolution.digest+'.json'),digest:resolution.digest};
          if(state.members[id].reference)assert(canonical(state.members[id].reference)===canonical(binding)&&fs.existsSync(binding.file),'library-reference-epoch-changed');
          references=saveReferences(directory,resolution);const referenceBytes=read(references);state.members[id].reference=binding;persist(state);
          if(resolution.callerContext){
            assert(fs.realpathSync(directory)===directory,'library-directory-changed');
            if(!fs.existsSync(session))fs.mkdirSync(session);
            assert(fs.realpathSync(session)===session&&fs.statSync(session).isDirectory(),'library-child-directory-changed');
          }
          checkReferences=()=>{verifyReferences(resolution,args);assert(read(references).equals(referenceBytes),'library-reference-receipt-changed');};
        }
        let callerContext;if(member(id).callerContexts&&!member(id).profile.capture.storyOwnership){assert(!options.sync,'caller-context-refresh-not-supported');const args={config,registration:initial,memberId:id,runtime,accepted:key=>receipt(key,path.join(directory,key))},value=resolveCallerContexts(args);callerContext=saveCallerContexts(directory,value);const previous=checkReferences;checkReferences=()=>{previous();assert(canonical(resolveCallerContexts(args))===canonical(value),'caller-context-epoch-changed');};}
        child = createChild({ ...config, session, ...(callerContext?{callerContext}:{}), profile: path.join(directory, id + '.json'), ...(references?{references}:{}) }, () => { guard(); options.check?.(); checkReferences(); assert(epoch === started, 'library-operation-cancelled'); assert(matches(pins(id)), 'library-member-inputs-changed'); }); active = child;
        const stateFile = path.join(session, 'session.json');
        let current=false; if(options.sync)try{receipt(id,session);current=true;}catch{/* A stale ready session must refresh through the existing sync path. */}
        if(options.sync?!current:!(fs.existsSync(stateFile) && json(stateFile).stage === 'ready' && json(path.join(session, 'mcp-operation.json')).phase === 'complete')) await child.call(options.sync?'sync_component_from_code':'prepare_component', {});
        guard(); options.check?.(); checkReferences(); assert(epoch === started, 'library-operation-cancelled');
        state.members[id].receipt = receipt(id, session, true); await child.close(); childClosed = true;
        guard(); checkReferences(); assert(epoch === started, 'library-operation-cancelled'); state.members[id].status = 'succeeded';
        state.members[id].attempts.at(-1).status = 'succeeded'; persist(state);
        return { ...status(state), advanced: id };
      } catch (error) {
        if (state && id && state.members[id].status === 'running') {
          let uncertain = /outcome-unknown|or-uncertain/.test(error.message);
          const dispatchFile = path.join(directory, id, 'mcp-dispatch.json');
          if (fs.existsSync(dispatchFile)) try { const dispatch = json(dispatchFile); uncertain ||= dispatch.phase === 'dispatching' || !dispatch.result; } catch { uncertain = true; }
          const failed = uncertain ? 'uncertain' : 'failed';
          state.members[id].status = failed; Object.assign(state.members[id].attempts.at(-1), { status: failed, error: error.message }); persist(state);
          return { ...status(state), advanced: id, error: error.message.slice(0, 1000) };
        }
        throw error;
      } finally { await cleanup(); }
      })();
      return drain;
    },
  };
}
