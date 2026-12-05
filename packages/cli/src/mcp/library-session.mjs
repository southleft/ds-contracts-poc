import {hash} from '../roundtrip/surface.mjs';
import {createLibrarySync,syncRegistration} from './library-sync.mjs';
import {resolveReferences,saveReferences} from './component-references.mjs';
import fs from 'node:fs';
import {memberTool,createMemberRouter} from './library-member.mjs';
import path from 'node:path';
import { createLibraryExecution,runtimeFiles,runtimePins } from './library-execution.mjs';
import { createRegisteredWorkflow } from './registration.mjs';
import { figmaBackend } from './workflow.mjs';
import { acquireSession } from './lease.mjs';
export const executionTools = [
  memberTool,
  {name:'review_library_sync',description:'Review changed declared token inputs and all affected registered readers. Requires existing ready members. Does not apply source edits or write Figma. A named epoch binds current inputs and runtime; incomplete epochs must finish first.',inputSchema:{type:'object',properties:{operation:{type:'string'}},required:['operation'],additionalProperties:false}},
  {name:'sync_library',description:'Advance at most one member of the exact reviewed source-input epoch through existing synchronization. Preserve successes; retry a failed member explicitly. Does not repeat source apply or merge native variable collections.',inputSchema:{type:'object',properties:{operation:{type:'string'},digest:{type:'string'},retry:{type:'string'}},required:['operation','digest'],additionalProperties:false}},
  {name:'library_sync_status',description:'Read saved per-member synchronization progress for a named epoch. Historical completion is not a fresh canvas comparison.',inputSchema:{type:'object',properties:{operation:{type:'string'}},required:['operation'],additionalProperties:false}},
  { name: 'prepare_library', description: 'Prepare at most one ready library member through the existing deterministic source capture and native writer. Continue calls while pending members remain. Failed members require explicit retry by ID; successes are preserved, dependents wait, unknown native writes refuse retry. Does not generate React or establish live canvas freshness.', inputSchema: { type: 'object', properties: { retry: { type: 'string', description: 'Failed or interrupted member ID to retry using its same saved session.' } }, additionalProperties: false } },
  { name: 'library_execution_status', description: 'Show saved preparation receipts, pending/failed/dependency-blocked/stale/uncertain outcomes. This is a saved session snapshot, not a fresh Figma comparison.', inputSchema: { type: 'object', properties: {}, additionalProperties: false } },
];
export function createLibrarySession(config, registration, connect = figmaBackend) {
  let shared, router, busy=false;
  const backend = async (file, options) => {
    shared ??= connect(file, options).catch(error => { shared = undefined; throw error; });
    const owned = await shared; return { ...owned, close: async () => {} };
  };
  config = {...config,runtime:runtimeFiles(config)};
  const childFactory = (child, guard) => createRegisteredWorkflow(child, async (file, options) => {
    const b = await backend(file, options);
    return { ...b, ready: async key => { guard(); await b.ready(key); guard(); }, execute: async op => { guard(); return b.execute(op); } };
  },guard);
  const execution=createLibraryExecution(config,registration,childFactory,acquireSession);
  const sync=createLibrarySync(config,registration,(e,check)=>createLibraryExecution(config,()=>{const initial=registration();if(initial.digest!==e.review.registrationDigest)throw Error('library-sync-registration-changed');return syncRegistration(initial,e);},childFactory,acquireSession,{key:'sync-'+e.operation,sync:true,check}));
  return {
    async cancel() { try { await execution.cancel(); } finally { try{await router?.cancel();}finally{await sync.cancel();} } },
    async close() { try { try { await execution.close(); } finally { try{await router?.close();}finally{await sync.close();} } } finally { if (shared) await (await shared).close(); } },
    async call(name,args) {
      if(busy)throw Error('library-operation-in-progress');const view=execution.status(),cleanup=fs.existsSync(path.join(config.session+'.library','.member-cleanup-required.json'))||Object.values(view.members).some(m=>m.status==='cleanup-required')||sync.cleanupRequired();
      if(name==='library_execution_status')return {...view,...(cleanup?{status:'cleanup-required',cleanupRequired:true}:{})};if(name==='library_sync_status')return sync.status(args.operation);if(cleanup)throw Error('library-cleanup-required');
      const pendingSources=registration().plan.members.filter(m=>{const file=path.join(config.session+'.library',m.id,'mcp-operation.json');if(!fs.existsSync(file))return false;const op=JSON.parse(fs.readFileSync(file));return op.sourceTransition&&op.action==='preapply'&&hash(fs.readFileSync(path.join(config.session+'.library',m.id,'session.json'),'utf8'))===op.stateSha256;}).map(m=>m.id);
      if(pendingSources.length&&!['review_library_sync','sync_library'].includes(name)&&!(name===memberTool.name&&['component_status','apply_component_changes'].includes(args.tool)&&pendingSources.includes(args.member)))throw Error('source-written-sync-required: recover the pending member apply, then review and finish library synchronization');
      busy=true;try{
        if(name==='review_library_sync')return sync.review(args.operation);if(name==='sync_library')return await sync.advance(args);
        if(sync.incomplete()&&!(name===memberTool.name&&['component_status','inspect_component'].includes(args.tool)))throw Error('library-sync-incomplete: finish the accepted epoch before other component operations');
        if(name===memberTool.name){router??=createMemberRouter(config,registration,backend);const result=await router.call(args),member=registration().plan.members.find(m=>m.id===args.member);
          if(args.tool==='inspect_component'&&Object.keys(member.references??{}).length){let composition;try{
            const resolution=resolveReferences({root:config.root,directory:config.session+'.library',registration:registration(),memberId:member.id,runtime:runtimePins(config),accepted:id=>execution.accepted(id)});
            const receipt=saveReferences(config.session+'.library',resolution);
            composition={status:resolution.variantBindings?'bound-mapped-reference':'bound-fixed-native-reference',digest:resolution.digest,receipt,...(resolution.variantBindings?{variantBindings:resolution.variantBindings}:{bindings:resolution.bindings})};
          }catch(error){composition={status:'dependency-blocked',reason:error.message};}return {...result,composition};}
          return result;}return name==='prepare_library'?await execution.advance(args):execution.status();
      }finally{busy=false;}
    },
  };
}
