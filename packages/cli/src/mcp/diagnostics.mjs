import {spawnSync} from 'node:child_process';
import path from 'node:path';
export async function diagnoseComponent(config, profile, inspection, backend, docker = () => spawnSync('docker',['info','--format','{{.ServerVersion}}'],{encoding:'utf8',timeout:3000}), guard = () => {}) {
 const checks=[{name:'Declared source and local font',status:'passed',files:inspection.inputs.files.length,font:profile.capture.font.family}],runtime=docker();
 checks.push({name:'Docker engine',status:runtime.status===0?'passed':'blocked',...(runtime.status===0?{version:runtime.stdout.trim()}:{next:'Start Docker Desktop, wait for its engine, then run diagnose_component again. If Docker is missing, install it first.'})});
 try{
  const b=await backend();guard();
  if(b.status){const bridge=await b.status();guard();checks.push({name:'Owned Bridge host',status:bridge.serverRunning?'passed':'blocked',...bridge,next:bridge.serverRunning?null:'Close only this owned MCP host and reconnect with an available FIGMA_WS_PORT. Leave other services running; preserve the session and recover pending operations.'});}
  await b.ready(profile.figma.fileKey);guard();
  const target={page:profile.figma.page,font:profile.capture.font.family,styles:[...new Set(Object.values(profile.capture.font.styles??{}))]};
  const result=await b.execute({fileKey:profile.figma.fileKey,code:`const expected=${JSON.stringify(target)};const faces=(await figma.listAvailableFontsAsync()).map(f=>f.fontName).filter(f=>f.family===expected.font);return {fileKey:figma.fileKey,value:{pageMatches:figma.root.children.filter(p=>p.name===expected.page).map(p=>({id:p.id,name:p.name})),fontFamily:expected.font,fontAvailable:faces.length>0,missingStyles:expected.styles.filter(s=>!faces.some(f=>f.style===s))}};`});
  guard();if(result.fileKey!==profile.figma.fileKey||!result.value)throw Error('Figma target could not be verified');
  const v=result.value;checks.push({name:'Figma Desktop Bridge',status:'passed',fileKey:result.fileKey});
  checks.push({name:'Figma page',status:v.pageMatches.length===1?'passed':'blocked',matches:v.pageMatches,next:v.pageMatches.length===1?null:'Use an unambiguous existing page name in a new registration.'});
  checks.push({name:'Figma font',status:v.fontAvailable&&!v.missingStyles.length?'passed':'blocked',family:v.fontFamily,missingStyles:v.missingStyles,next:v.fontAvailable&&!v.missingStyles.length?null:'Install this family and the named styles for Figma Desktop, then retry.',scope:target.styles.length?'Declared faces only':'Family present; capture still checks the actual rendered face.'});
 }catch(error){guard();checks.push({name:'Figma Desktop Bridge',status:'blocked',fileKey:profile.figma.fileKey,next:'Open the registered Figma file and run Figma Desktop Bridge. If already open, allow it to discover this host, then retry diagnose_component. Keep the file open and preserve any pending session.',detail:String(error.message).slice(0,600)});}
 return {status:checks.some(c=>c.status==='blocked')?'prerequisites-blocked':'prerequisites-checked',host:{pid:process.pid,root:config.root,session:config.session,figmaServer:path.resolve(config.figmaServer),requestedPort:process.env.FIGMA_WS_PORT??'backend-selected'},checks,unchecked:['Chromium launch and rendered source','Native projection and current source/canvas conflict','Application behavior'],next:'When these checks pass, prepare_component captures and checks the component. A pending or uncertain operation must be recovered instead of starting a replacement.'};
}
