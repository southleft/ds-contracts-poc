import {ownsReferences} from '../roundtrip/reference-selection.mjs';
import {operationSourceTransition,sourceTransitionContext} from '../roundtrip/source-transition.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {canonical} from './library-plan.mjs';
import {registrationTools,createRegisteredWorkflow} from './registration.mjs';
import {acquireSession} from './lease.mjs';
const allowed=['inspect_component','diagnose_component','component_status','read_component_changes','apply_component_changes','discard_component_changes','sync_component_from_code','review_source_changes','apply_source_changes','generate_component_from_figma'];
export const memberTool={name:'library_component',description:'Run an existing component tool for one registered library member. Each member retains its own review, source session and generated package. This does not synchronize other consumers of shared inputs; preparation receipts can become stale.',inputSchema:{type:'object',properties:{member:{type:'string'},tool:{type:'string',enum:allowed},arguments:{type:'object'}},required:['member','tool','arguments'],additionalProperties:false}};
const assert=(v,m)=>{if(!v)throw Error(m);};
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const read=file=>{const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);try{const s=fs.fstatSync(fd);assert(s.isFile()&&s.size<=64e6,'library-member-artifact-size-or-type');return fs.readFileSync(fd);}finally{fs.closeSync(fd);}};
export function createMemberRouter(config,registration,connect,createChild=createRegisteredWorkflow,acquire=acquireSession){
 const directory=config.session+'.library',contextFile=path.join(directory,'.member-context.json'),cleanupFile=path.join(directory,'.member-cleanup-required.json');
 const initial=registration(),runtime=Object.fromEntries(config.runtime.map(file=>[file,createHash('sha256').update(read(file)).digest('hex')])),context=canonical({binding:initial.digest,runtime});
 let busy=false,closed=false,epoch=0,active,cleanupFailure,drain=Promise.resolve();
 const guard=()=>{assert(!closed,'library-member-host-closed');assert(fs.realpathSync(directory)===directory&&registration().digest===initial.digest,'library-member-registration-changed');for(const [file,sha] of Object.entries(runtime))assert(createHash('sha256').update(read(file)).digest('hex')===sha,'library-runtime-changed');assert(!fs.existsSync(cleanupFile),'library-member-cleanup-required');if(fs.existsSync(contextFile))assert(read(contextFile).toString()===context,'library-member-context-changed');};
 const cancel=async()=>{epoch++;let failure;try{await active?.cancel();}catch(error){failure=error;}await drain.catch(()=>{});if(cleanupFailure||failure)throw cleanupFailure??failure;};
 return {
  cancel,
  async close(){closed=true;await cancel();},
  async call({member,tool,arguments:args}){
   assert(!busy,'library-member-operation-in-progress');guard();const selected=initial.plan.members.find(m=>m.id===member),schema=registrationTools.find(t=>t.name===tool)?.inputSchema;
   assert(selected&&allowed.includes(tool)&&schema,'unknown-library-member-or-tool');assert(args&&typeof args==='object'&&!Array.isArray(args)&&Object.keys(args).every(k=>Object.hasOwn(schema.properties,k))&&(schema.required??[]).every(k=>Object.hasOwn(args,k)),'invalid-library-member-arguments');
   const generating=tool==='generate_component_from_figma'&&ownsReferences(selected);assert(!generating||(!args.fromRegisteredSource&&!args.capturedCallerInputs),'library-reference-source-return-not-supported');
   assert(!ownsReferences(selected)||generating||['inspect_component','component_status','read_component_changes','discard_component_changes','apply_component_changes'].includes(tool),'library-component-reference-update-not-supported');
   const pins=selected.inspection.registrationFiles.map(p=>{assert(fs.realpathSync(p.file)===p.resolvedFile,'library-member-input-path-changed');return {...p,sha256:hash(read(p.file))};});
   const session=path.join(directory,member);assert(!fs.existsSync(session)||fs.realpathSync(session)===session,'library-child-directory-changed');const planFile=path.join(session,'plan.json');if(tool==='apply_component_changes')assert(fs.existsSync(planFile),'library-member-review-required');const planBytes=tool==='apply_component_changes'?read(planFile):undefined,plan=planBytes?JSON.parse(planBytes):undefined;
   if(generating)assert(fs.existsSync(path.join(session,'session.json')),'library-generation-member-not-ready');
   const generationState=generating?read(path.join(session,'session.json')):undefined;
   if(generationState){const state=JSON.parse(generationState);assert(state.version===1&&state.stage==='ready'&&state.root===config.root&&canonical(state.profile)===canonical(selected.profile),'library-generation-member-not-ready');assert(state.profile.figma.fileKey===args.fileKey&&state.native?.parent?.id===args.nodeId,'library-generation-member-target-mismatch');}
   const referenced=ownsReferences(selected),opFile=path.join(session,'mcp-operation.json'),sourceContext=referenced?sourceTransitionContext(config.root,session,hash(read(path.join(directory,member+'.json'))),config.cli):undefined,priorOp=fs.existsSync(opFile)?JSON.parse(read(opFile)):undefined,sourceProof=priorOp?.sourceTransition?operationSourceTransition(session,priorOp,sourceContext):undefined;
   if(plan)assert(plan.digest===args.digest&&Array.isArray(plan.files),'library-member-review-digest-mismatch');
   const writes=new Map((plan?.files??[]).map(p=>{const file=path.resolve(config.root,p.file);assert(pins.some(i=>i.file===file&&(i.sha256===p.beforeSha256||referenced&&sourceProof?.status==='source-written-sync-required'&&i.sha256===p.afterSha256)),'library-member-write-outside-reviewed-inputs');return [file,p.afterSha256];}));let advanced=false;
   const inputs=()=>{
    const current=pins.map(p=>{assert(fs.realpathSync(p.file)===p.resolvedFile,'library-member-input-path-changed');return {...p,sha256:hash(read(p.file))};}),changed=current.filter((p,i)=>p.sha256!==pins[i].sha256);
    if(!changed.length)return;
    assert(plan&&!advanced&&read(planFile).equals(planBytes)&&changed.every(p=>writes.get(p.file)===p.sha256)&&[...writes].every(([file,sha])=>hash(read(file))===sha),'library-member-input-changed');
    const state=JSON.parse(read(path.join(session,'session.json'))),operation=JSON.parse(read(path.join(session,'mcp-operation.json')));
    assert(referenced?state.stage==='ready'&&operation.phase==='complete'&&operationSourceTransition(session,operation,sourceContext).status==='source-written-sync-required':state.stage==='awaiting-figma'&&operation.action==='accept'&&operation.phase==='pending','library-member-unexpected-source-transition');pins.splice(0,pins.length,...current);advanced=true;
   };
   if(!fs.existsSync(contextFile))fs.writeFileSync(contextFile,context,{flag:'wx',mode:0o600});busy=true;const started=epoch;
   drain=(async()=>{let release,child;const check=()=>{guard();if(generationState)assert(read(path.join(session,'session.json')).equals(generationState),'library-generation-member-changed');assert(epoch===started,'library-member-operation-cancelled');assert(!fs.existsSync(session)||fs.realpathSync(session)===session,'library-child-directory-changed');inputs();};
    const cleanup=async()=>{try{await child?.close();release?.();}catch(error){cleanupFailure=error;assert(fs.realpathSync(directory)===directory,'library-directory-changed');fs.writeFileSync(cleanupFile,canonical({member,tool,error:error.message}),{flag:'wx',mode:0o600});throw error;}finally{active=undefined;busy=false;}};
    try{check();release=acquire(session);child=createChild({...config,session,profile:path.join(directory,member+'.json')},async(file,options)=>{const backend=await connect(file,options);return {...backend,ready:async key=>{check();await backend.ready(key);check();},execute:async op=>{check();return backend.execute(op);}};},check,check);active=child;check();const result=await child.call(tool,args);check();return {member,result};}
    finally{await cleanup();}
   })();return drain;
  },
 };
}
