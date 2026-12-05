import {applyReferenceSource} from './source-write-prepare.mjs';
import {readCallerContext} from '../mcp/caller-context.mjs';
import {storySource,storyStatus,storyBlocker} from './story-session.mjs';
import {refreshReference} from './reference-refresh.mjs';
import { reviewSource, applySourceReview } from "./source-update.mjs";
import { fileHash } from "./files.mjs";
import { read, json, save, saveState, policy, acquireLock } from "./session.mjs";
import { same, snapshot, verifyProjection, identity } from "./projection.mjs";
import assert from "node:assert/strict";
import { writeFileSync, mkdirSync, existsSync, unlinkSync, readdirSync } from "node:fs";
import path from "node:path";
import { canonical, hash, values, sourceComparisons, makePlan } from "./surface.mjs";
import { gapGeometry } from "./gap-geometry.mjs";
import { profileInspection } from "./profile-inspection.mjs";
import { capture } from "./capture.mjs";
import {readReferenceEpoch,checkReferenceCapture,verifyNativeReferences} from './reference-capture.mjs';
import { emitSystem } from "./figma.mjs";
import { planWriteback, applyWriteback } from "./writeback.mjs";

export async function runRoundtrip(
  argv,
  { reader, captureSource = capture, driver, cli = process.argv[1], log = (v) => console.log(canonical(v)) } = {},
) {
  let [action, ...args] = argv;
  const flags = {};
  for (let i = 0; i < args.length; i += 2) {
    assert(args[i].startsWith("--") && args[i + 1] && !args[i + 1].startsWith("--"), "expected --name value");
    const key = args[i].slice(2);
    assert(["profile", "out", "session", "root", "snapshot", "digest", "port", "references", "caller-context"].includes(key), "unknown flag: " + key);
    assert(!flags[key], "duplicate flag: " + key);
    flags[key] = args[i + 1];
  }
  assert(
    ["inspect", "start", "prepare", "accept", "read", "review", "apply", "refresh", "status", "sync", "discard", "review-source", "apply-source"].includes(action),
    "roundtrip action: inspect | start | prepare | sync | accept | read | review | apply | review-source | apply-source | refresh | status | discard",
  );
  if (action === "inspect") {
    assert(flags.profile, "--profile required");
    assert(Object.keys(flags).every(key => ["profile", "root"].includes(key)), "inspect accepts only --profile and --root");
    log(profileInspection(json(path.resolve(flags.profile)), flags.root ?? process.cwd()));
    return 0;
  }
  const dir = path.resolve(flags.session ?? flags.out ?? "");
  assert(flags.session || flags.out, "--session or --out required");
  const stateFile = path.join(dir, "session.json");
  assert(!flags['caller-context']||action==='start','caller-context is accepted only at start');
  assert(!flags.references||['start','refresh'].includes(action),'references are accepted only at start or approved refresh');
  if (action === "start") {
    assert(flags.profile, "--profile required");
    const previous = existsSync(stateFile) ? json(stateFile) : null;
    assert(
      !existsSync(dir) || readdirSync(dir).length === 0 || (previous?.version === 1 && ['starting','reference-starting','story-starting','caller-context-starting'].includes(previous.stage)),
      "output directory is not empty",
    );
    mkdirSync(dir, { recursive: true });
  } else assert(existsSync(stateFile), "session does not exist");
  let onInterrupt = () => {};
  const release = acquireLock(path.join(dir, ".lock"), () => onInterrupt());
  try {
    if (action === "start" && existsSync(stateFile)) {
      const previous = json(stateFile);
      assert(previous.version === 1 && ['starting','reference-starting','story-starting','caller-context-starting'].includes(previous.stage), "session already started");
      assert((['story-starting','caller-context-starting'].includes(previous.stage))===(previous.profile?.capture?.storyExport!==undefined&&previous.profile.capture.storyOwnership!=='declared-parts'),'story-start-marker-changed');
      assert((previous.stage==='caller-context-starting')===Boolean(previous.callerContext),'caller-context-start-marker-changed');
      if(['story-starting','caller-context-starting'].includes(previous.stage)){same(previous.profile,json(path.resolve(flags.profile)),'story-start-profile-changed');assert.equal(previous.root,path.resolve(flags.root??process.cwd()),'story-start-root-changed');}
      assert((previous.stage==='reference-starting')===Boolean(previous.reference),'reference-session-marker-changed');
      assert(Boolean(previous.reference)===Boolean(flags.references)&&(!previous.reference||previous.reference.file===path.resolve(flags.references)),'reference-start-option-changed');
    }
    let state =
      action === "start"
        ? {
            version: 1,
            root: path.resolve(flags.root ?? process.cwd()),
            profile: json(path.resolve(flags.profile)),
            stage: "starting",
          }
        : json(stateFile);
    const previous=action==='start'&&existsSync(stateFile)?json(stateFile):null;
    let referenceEpoch,callerEpoch;const callerFile=flags['caller-context']??state.callerContext?.file;
    if(callerFile){assert(!flags.references&&!state.reference,'caller-context-source-only');callerEpoch=await readCallerContext(callerFile,state.profile,state.root,cli,dir);const binding={file:path.resolve(callerFile),digest:callerEpoch.resolution.digest};if(previous?.callerContext||action!=='start')same(previous?.callerContext??state.callerContext,binding,'caller-context-binding-changed');state.callerContext=binding;}
    if(action==='start'&&previous)same(previous.callerContext,state.callerContext,'caller-context-start-option-changed');
    if(action==='start'&&state.profile.capture?.storyExport!==undefined&&state.profile.capture.storyOwnership!=='declared-parts'){assert(!flags.references,'story-native-ownership-required');state.stage=callerEpoch?'caller-context-starting':'story-starting';}
    if(action!=='start'&&['story-starting','caller-context-starting'].includes(state.stage)){
      assert((state.stage==='caller-context-starting')===Boolean(state.callerContext),'caller-context-start-marker-changed');
      assert(state.profile.capture?.storyExport!==undefined&&!state.bundle&&!state.native&&!state.reference,'story-start-marker-changed');
      assert(action==='status','story-capture-incomplete: retry start with the saved profile');log({stage:state.stage,nativeReady:false,reason:'story-capture-incomplete',session:dir});return 0;
    }
    const ownedStory=state.profile.capture?.storyOwnership==='declared-parts';
    if(ownedStory){assert(state.profile.capture.storyExport&&(flags.references||state.reference),'story-ownership-reference-required');assert(!['review-source','apply-source'].includes(action),'story-native-update-not-supported');}
    if(action!=='start'&&(state.stage==='source-captured'||!ownedStory&&(state.profile.capture?.storyExport!==undefined||storySource(state.bundle)!==undefined))){
      const view=storyStatus(state,dir);assert(action==='status',storyBlocker+': '+view.note);log(view);return 0;
    }
    if(action!=='start')assert(Boolean(state.reference)===Boolean(state.bundle?.references||state.stage?.startsWith('reference-')),'reference-session-marker-changed');
    const referenceFile=flags.references??state.reference?.file;
    if(referenceFile){
      referenceEpoch=await readReferenceEpoch(referenceFile,state.profile,state.root,cli);
      if(referenceEpoch.callerEpoch)assert(['start','prepare','status','read','review','accept'].includes(action)||action==='sync'&&state.stage==='awaiting-figma','caller-context-native-update-not-supported');
      if(action==='refresh'&&flags.references){log(await refreshReference(dir,state,referenceEpoch,captureSource,reader??(await import(new URL('./storybook-reader.js',import.meta.url).href))));return 0;}
      const reference={file:path.resolve(referenceFile),digest:referenceEpoch.resolution.digest};
      if(existsSync(stateFile)){const previous=json(stateFile);same(previous.reference,reference,'reference-epoch-changed');same(previous.profile,state.profile,'reference-profile-changed');same(previous.root,state.root,'reference-root-changed');}
      state.reference=reference;
      if(action==='start'){state.stage='reference-starting';assert(!existsSync(path.join(dir,'figma.js')),'reference-session-has-native-program');}
      else {checkReferenceCapture(state,dir,referenceEpoch);assert(['status','prepare','read','review','accept','sync','discard','apply'].includes(action),'component-reference-update-not-supported');}
    }
    if (action === "start") saveState(stateFile, state);
    const P = state.profile,
      target = { ...P.figma },
      bundle = () => state.bundle ?? json(path.join(dir, "bundle.json"));
    const writeProgram = (B, options) => {
      const file = path.join(dir, "figma.js");
      writeFileSync(file, emitSystem(B, { ...target, referenceEpoch, ...(state.sourceUpdate ? {sourceDelta:state.sourceUpdate} : {}), ...options }));
      return file;
    };
    if(action==='prepare'){
      assert(referenceEpoch&&state.stage==='reference-captured'&&!state.native,'no captured reference to prepare');
      const code=emitSystem(state.bundle,{...target,referenceEpoch,action:'create'}),program=path.join(dir,'figma.js');
      state.stage='awaiting-figma';saveState(stateFile,state);save(path.join(dir,'bundle.json'),state.bundle);writeFileSync(program,code);
      log({status:'awaiting-figma',program,session:dir});return 0;
    }
    if (action === "review-source") {
      log(await reviewSource(dir,state,captureSource,reader ?? (await import(new URL("./storybook-reader.js", import.meta.url).href))));return 0;
    }
    if (action === "apply-source") {
      assert(flags.digest,"--digest required");
      const {program}=applySourceReview(dir,state,flags.digest,emitSystem),file=path.join(dir,"figma.js");
      try { writeFileSync(file,program); } catch(error) { throw Error("source update committed; retry sync: "+error.message); }
      log({status:"awaiting-figma",session:dir,program:file,next:"roundtrip sync --session "+dir});return 0;
    }
    if (action === "discard") {
      const sourceReview = path.join(dir, "source-review.json");
      if (state.stage === "ready" && existsSync(sourceReview)) { unlinkSync(sourceReview); log({ status: "ready", discarded: "source proposal" }); return 0; }
      assert(state.stage === "reviewed", "no reviewed plan to discard");
      delete state.reviewed;
      state.stage = "ready";
      saveState(stateFile, state);
      log({ status: "ready", discarded: "reviewed plan" });
      return 0;
    }
    if (action === "sync") {
      assert(["ready", "awaiting-figma"].includes(state.stage), "session is not ready to sync");
      const assertSource = () => { if (state.sourceUpdate) for (const input of state.inputs) assert.equal(fileHash(input.file), input.sha256, "source changed before dispatch: " + input.file); };
      assertSource();
      const port = Number(flags.port ?? 9232);
      assert([9231, 9232, 9233].includes(port), "supported runner ports: 9231, 9232, 9233");
      const program = writeProgram(
          bundle(),
          state.stage === "ready"
            ? { action: "read" }
            : {
                action: state.native ? "patch" : "create",
                ...(state.native ? { expected: state.native } : {}),
              },
        ),
        { servePrograms } = await import("../commands/react-to-figma-serve.ts");
      const [outcome] = await servePrograms(
        [{ name: P.component.id, tokens: "return null;", component: read(program) }],
        target.fileKey,
        driver ?? read(new URL("./react-to-figma-driver.js", import.meta.url)),
        { port, result: true, beforeDispatch: assertSource, log: (line) => console.error(line) },
      );
      assert(outcome.written, outcome.error);
      flags.snapshot = path.join(dir, "transfer.json");
      save(flags.snapshot, outcome.result);
      action = state.stage === "ready" ? "review" : "accept";
    }
    if (action === "status") {
      log({ stage: state.stage, session: dir, system: P.system.id, component: P.component.id, ...(state.reference?{referenceEpoch:state.reference.digest}: {}) });
      return 0;
    }
    if (action === "read") {
      assert(state.stage === "ready", "accept the pending projection before reading");
      assert(state.native, "accept the first Figma projection before reading");
      log({
        program: writeProgram(bundle(), { action: "read" }),
        next: "Run this program in the named Figma file, save its JSON result, then use roundtrip review --snapshot.",
      });
      return 0;
    }
    if (action === "accept") {
      assert(state.stage === "awaiting-figma", "no pending Figma projection");
      assert(flags.snapshot, "--snapshot required");
      const native = snapshot(json(path.resolve(flags.snapshot))),
        B = bundle();
      for (const g of state.inputs) assert.equal(fileHash(g.file), g.sha256, "source changed since capture: " + g.file);
      if(referenceEpoch)verifyNativeReferences(B,native,referenceEpoch);
      const comparisons = verifyProjection(B, native),
        report = sourceComparisons(B.components[B.root].appearance, comparisons),
        differences = report.filter((c) => c.result === "differs");
      if (state.native) same(identity(native), identity(state.native), "native identity changed");
      state.native = native;
      state.policy = policy(P, B, native, state.root);
      state.stage = "ready";
      delete state.sourceUpdate;
      save(path.join(dir, "native.json"), native);
      save(path.join(dir, "comparison.json"), report);
      saveState(stateFile, state);
      log({
        status: differences.length ? "synchronized-with-measurement-differences" : "synchronized",
        session: dir,
        component: B.root,
        native: native.parent.id,
        ...(report.some(c => c.result === "can't compare") ? { unobservedSourceFields: report.filter(c => c.result === "can't compare").length, sourceNote: "Hidden template geometry was not observed in React; see comparison.json." } : {}),
        ...(differences.length
          ? {
              differences,
              note: "Intrinsic size differs between renderers. Values are reported as differences, not fidelity passes.",
            }
          : {}),
      });
      return 0;
    }
    if (action === "review") {
      assert(state.stage === "ready", "accept the pending projection first");
      assert(flags.snapshot, "--snapshot required");
      const native = snapshot(json(path.resolve(flags.snapshot)));
      if(referenceEpoch?.callerEpoch){
        verifyNativeReferences(bundle(),native,referenceEpoch);
        same(native,state.native,'caller-context-native-update-not-supported');
        log({status:'unchanged',edits:[]});return 0;
      }
      const plan = planWriteback(bundle(), state.native, native, state.policy,referenceEpoch);
      save(path.join(dir, "plan.json"), plan);
      if (!plan.edits.length) {
        log({ status: "unchanged", edits: [] });
        return 0;
      }
      if(!state.reference){state.reviewed = native;state.stage = "reviewed";saveState(stateFile, state);}
      log({
        status: "review",
        edits: plan.edits,
        digest: plan.digest,
        next: "roundtrip apply --session " + dir + " --digest " + plan.digest,
      });
      return 0;
    }
    if(action==='apply'&&referenceEpoch){log(await applyReferenceSource(dir,state,referenceEpoch,cli,flags.digest,release.sourceTransitionLock));return 0;}
    assert(
      action === "start" || state.stage === "ready" || (action === "apply" && state.stage === "reviewed"),
      "session is not ready for this action",
    );
    let rollback = new Map();
    let committed = false;
    const restore = () => {
      const failures = [];
      for (const [file, value] of rollback)
        try {
          if (value.after && existsSync(file) && hash(read(file)) === value.after) {
            if (value.before === null) unlinkSync(file);
            else writeFileSync(file, value.before);
          }
        } catch (restore) {
          failures.push(new Error(`rollback failed for ${file}: ${restore.message}`, { cause: restore }));
        }
      return failures;
    };
    onInterrupt = () => {
      if (committed) return;
      const failures = restore();
      if (failures.length) throw Error(failures.map((e) => e.message).join("; "));
    };
    try {
      for (const f of P.capture?.generated ?? []) {
        const file = path.resolve(state.root, f);
        rollback.set(file, { before: existsSync(file) ? read(file) : null });
      }
      if (action === "apply" || action === "refresh")
        for (const g of state.inputs ?? []) {
          if (action === "refresh" && Object.values(P.tokens).some((t) => path.resolve(state.root, t.file) === g.file))
            continue;
          assert.equal(fileHash(g.file), g.sha256, "captured input changed: " + g.file);
        }
      if (action === "apply") {
        assert(flags.digest, "--digest required");
        const plan = json(path.join(dir, "plan.json"));
        for (const f of plan.files.map((f) => f.file)) {
          const file = path.resolve(state.root, f);
          rollback.set(file, { before: read(file), after: plan.files.find((p) => p.file === f)?.afterSha256 });
        }
        applyWriteback(plan, state.policy, flags.digest);
        state.native = state.reviewed;
      }
      if (action === "refresh")
        for (const g of state.policy.inputs)
          assert.equal(fileHash(path.resolve(state.root, g.file)), g.sha256, "unowned source changed: " + g.file);
      const B = await captureSource(
        P,
        state.root,
        path.join(dir, "capture"),
        reader ?? (await import(new URL("./storybook-reader.js", import.meta.url).href)),
        {
          referenceEpoch,callerEpoch,
          onGenerated: (file, sha256) => {
            if (rollback.has(file)) rollback.get(file).after = sha256;
          },
        },
      );
      if(P.capture.storyExport&&!ownedStory){
        state.inputs=json(path.join(dir,'capture','source-inputs.json'));state.bundle=B;state.stage='source-captured';
        const view=storyStatus(state,dir);saveState(stateFile,state);committed=true;log(view);return 0;
      }
      if(referenceEpoch){
        referenceEpoch.verify();state.inputs=json(path.join(dir,'capture','source-inputs.json'));state.bundle=B;state.stage='reference-captured';
        checkReferenceCapture(state,dir,referenceEpoch);
        saveState(stateFile,state);committed=true;
      }
      if (action !== "start") {
        const before = bundle().components[B.root].appearance,
          after = B.components[B.root].appearance;
        same(before.axes, after.axes, "unsupported axes change");
        same(before.props, after.props, "unsupported props change");
        let expected;
        if (before.variants.some(v => Object.values(before.parts).some(p => values(p, v.axes).gap?.token))) {
          const prior = makePlan(before); expected = structuredClone(prior);
          for (const v of expected.variants)
            for (const [id, p] of Object.entries(v.parts))
              for (const field of Object.keys(p.tokens)) p.styles[field] = values(after.parts[id], v.axes)[field].value;
          gapGeometry(before, prior, expected);
        }
        for (const v of before.variants)
          for (const [id, p] of Object.entries(before.parts))
            for (const [field, c] of Object.entries(values(p, v.axes))) {
              const next = values(after.parts[id], v.axes)[field];
              if (!c.token) same(expected ? expected.variants.find(p => p.key === v.key).parts[id].styles[field] : c.value, next.value, "unsupported source style change: " + id + "." + field);
              same(c.token, next.token, "source binding changed");
            }
      }
      delete state.captureDirectory;
      const program = path.join(dir, "figma.js");
      const programText = emitSystem(B, {
        ...target, referenceEpoch,
        action: state.native ? "patch" : "create",
        ...(state.native ? { expected: state.native } : {}),
      });
      state.inputs = json(path.join(dir, "capture", "source-inputs.json"));
      state.bundle = B;
      state.stage = "awaiting-figma";
      delete state.reviewed;
      saveState(stateFile, state);
      committed = true;
      save(path.join(dir, "bundle.json"), B);
      writeFileSync(program, programText);
      log({
        status: "awaiting-figma",
        program,
        session: dir,
        next: "roundtrip sync --session " + dir + "; then Connect and run in the named Figma file",
      });
      return 0;
    } catch (error) {
      if (committed) throw Error((state.stage==='reference-captured'?"source captured; retry prepare: ":"session committed; retry sync to regenerate artifacts: ") + error.message);
      const failures = restore();
      if (failures.length)
        throw new AggregateError(
          [error, ...failures],
          `${error.message}; ${failures.map((f) => f.message).join("; ")}`,
          {
            cause: error,
          },
        );
      throw error;
    }
  } finally {
    release();
  }
}

export { readSourceImportTarget } from "./source-session.mjs";
