// Own resources around the unchanged frozen reader. Never infer ownership from global Docker state.
import fs from 'node:fs';import cp from 'node:child_process';import {syncBuiltinESMExports} from 'node:module';import {fileURLToPath} from 'node:url';
const exec=cp.execFileSync,keys=['DOCKER_HOST','DOCKER_CONTEXT','DOCKER_CONFIG','DOCKER_TLS_VERIFY','DOCKER_CERT_PATH'];
const context=(env=process.env)=>{const options={encoding:'utf8',env,stdio:['ignore','pipe','pipe']},name=String(exec('docker',['context','show'],options)).trim();return {environment:Object.fromEntries(keys.map(k=>[k,env[k]??null])),name,endpoint:String(exec('docker',['context','inspect',name,'--format','{{json .Endpoints.docker}}'],options)).trim()};};
const save=(file,state)=>{const tmp=file+'.'+process.pid;try{fs.writeFileSync(tmp,JSON.stringify(state),{flag:'wx',mode:0o600});fs.renameSync(tmp,file);}finally{fs.rmSync(tmp,{force:true});}};
export const readResources=file=>{const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);try{const s=fs.fstatSync(fd);if(!s.isFile()||s.size>1e6)throw Error('generation-resource-journal-invalid');return JSON.parse(fs.readFileSync(fd));}finally{fs.closeSync(fd);}};
const sameContext=(state,env)=>{if(JSON.stringify(context(env))!==JSON.stringify(state.context))throw Error('generation-docker-context-changed');};
const docker=(state,args,options)=>{sameContext(state,options?.env);const env={...(options?.env??process.env)};if(!state.context.environment.DOCKER_HOST&&!state.context.environment.DOCKER_CONTEXT)env.DOCKER_CONTEXT=state.context.name;const result=exec('docker',args,{...options,env});if(args[0]!=='run')sameContext(state,options?.env);return result;};
const stop=(state,id)=>{if(!/^[a-f0-9]{64}$/.test(id)||!state.createdIds.includes(id))throw Error('generation-resource-identity-mismatch');const options={encoding:'utf8',stdio:['ignore','pipe','pipe']},found=String(docker(state,['container','ls','-a','--no-trunc','--filter','id='+id,'--format','{{.ID}}'],options)).trim();if(found==='')return;if(found!==id)throw Error('generation-resource-identity-mismatch');docker(state,['stop',id],options);};
export function reconcileResources(file){const state=readResources(file);try{if(state.version!==1||state.creating)throw Error('generation-resource-creation-unresolved');for(const id of state.ids){stop(state,id);state.ids=state.ids.filter(x=>x!==id);save(file,state);}state.phase='cleaned';delete state.error;save(file,state);return state;}catch(error){state.phase='cleanup-required';state.error=String(error.message).slice(0,300);save(file,state);throw error;}}
const file=process.env.DS_GENERATION_RESOURCE_JOURNAL;
if(process.execArgv.includes(fileURLToPath(import.meta.url))){
 if(!file)throw Error('generation-resource-journal-required');
 if(fs.existsSync(file))throw Error('generation-resource-journal-already-exists');
 let state={version:1,context:context(),creating:false,ids:[],createdIds:[],phase:'active'},cleaned=false;save(file,state);
 const cleanup=()=>{if(!cleaned){state=reconcileResources(file);cleaned=true;}};
 cp.execFileSync=function(command,args,options){
  if(command!=='docker')return exec(command,args,options);
  if(args?.[0]!=='run')return docker(state,args,options);
  if(!args.includes('-d')||!args.includes('--rm')||!args.includes('--ipc=host'))throw Error('generation-unowned-docker-run');
  if(JSON.stringify(context(options?.env))!==JSON.stringify(state.context))throw Error('generation-docker-context-changed');
  state.creating=true;save(file,state);const result=docker(state,args,options),id=String(result).trim();
  if(!/^[a-f0-9]{64}$/.test(id))throw Error('generation-invalid-container-id');
  state.ids.push(id);state.createdIds.push(id);state.creating=false;
  try{save(file,state);try{sameContext(state,options?.env);}catch(error){state.creating=true;save(file,state);throw error;}}catch(error){try{stop(state,id);state.ids=state.ids.filter(x=>x!==id);save(file,state);}catch{}throw error;}
  return result;
 };syncBuiltinESMExports();
 for(const [signal,code]of [['SIGINT',130],['SIGTERM',143]])process.once(signal,()=>{try{cleanup();}catch{}process.exit(code);});
 process.once('exit',()=>{try{cleanup();}catch{process.exitCode=1;}});
}
