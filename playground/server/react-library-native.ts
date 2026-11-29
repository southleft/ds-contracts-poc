/** Host preparation only. Reopen all retained bytes on every phase; an artifact
 * ID is a lookup key, never a claim of independently observed React provenance.
 * The application journal must authorize and persist delivery separately. */
import {readPreparedReactLibrary} from './react-library-artifact.js';
import {validNativeProfile,type NativeProfile} from '../../source-reference/prepared-library-native-profile.js';
import {createFigmaEngine} from '../../core/emit-figma-script.js';
import {canonicalJson,revisionOf} from '../../core/contract-provenance.js';
import {layeredNativeTokenModes} from '../../core/layered-native-token-modes.js';
import {prepareNativeTokenContext,type NativeTokenContextInput} from '../../core/native-token-context.js';
import {flattenTokens} from '../../core/tokens.js';
import {nativeTokenLineage} from '../../core/token-lineage.js';
import type {NativeSourceWriteContext} from '../../core/native-source-write.js';
import type {NativePreparedLibrarySource} from '../../core/native-prepared-library.js';

export interface PreparedLibraryNativeRequest {
  artifactId:string;
  nativeProfile?:NativeProfile;
  mode:'light'|'dark';
  brand:string;
  operation:{id:string;fileKey:string};
}
function readRetained(repoRoot:string,request:PreparedLibraryNativeRequest) {
  if (!request || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(request.operation?.id) ||
      !/^[A-Za-z0-9]{10,80}$/.test(request.operation?.fileKey) || !['light','dark'].includes(request.mode))
    throw Error('react-library-native-request-invalid');
  if (request.nativeProfile!==undefined&&!validNativeProfile(request.nativeProfile)) throw Error('react-library-native-profile-invalid');
  return readPreparedReactLibrary(repoRoot,request.artifactId);
}
/** Only the allocated alias closure votes. A captured label is not a resolver
 * mode, a claim about unobserved modes, or authority over the original source. */
function capturedModeName(input:NativeTokenContextInput,paths:string[]) {
  const table=flattenTokens(input.modes[0].tokens),names=new Set<string>(),collections=new Map<string,string>(),variables=new Map<string,string>();
  for(const path of paths){
    const extensions=table.get(path)?.extensions;
    if(!extensions||!Object.hasOwn(extensions,'ds-contracts-source'))continue;
    const source=extensions['ds-contracts-source'] as Record<string,unknown>;
    if(!source||typeof source!=='object'||Array.isArray(source)||source.scope!=='selected-mode'||
      ['variableId','collectionId','modeId','modeName'].some(key=>typeof source[key]!=='string'||!(source[key] as string).trim()||(source[key] as string).trim()!==source[key]))
      throw Error('prepared-native-captured-mode-invalid:'+path);
    const collection=source.collectionId as string,mode=JSON.stringify([source.modeId,source.modeName]);
    if(collections.has(collection)&&collections.get(collection)!==mode)throw Error('prepared-native-captured-mode-conflict');
    const variable=source.variableId as string,identity=JSON.stringify([collection,source.modeId,source.modeName]);
    if(variables.has(variable)&&variables.get(variable)!==identity)throw Error('prepared-native-captured-mode-conflict');
    variables.set(variable,identity);
    collections.set(collection,mode);names.add(source.modeName as string);
  }
  if(names.size!==1)throw Error('prepared-native-captured-mode-'+(names.size?'conflict':'missing'));
  return [...names][0];
}
function compileRetained(artifact:ReturnType<typeof readRetained>,request:PreparedLibraryNativeRequest) {
  const {input,receipt}=artifact;
  const routed=layeredNativeTokenModes(input.tokens,[{sourceMode:request.mode,brand:request.brand,nativeModeName:'Selected'}]);
  const source:NativePreparedLibrarySource={kind:'prepared-contract-library',revision:'sha256:'+artifact.id,
    artifactId:artifact.id,inputSha256:receipt.inputSha256,tarballSha256:receipt.tarballSha256,tokensSha256:routed.tokensSha256};
  const engine=createFigmaEngine({tokens:input.tokens,icons:new Map(input.icons),mode:request.mode,brand:request.brand,conventions:new Set(request.nativeProfile?.conventions??[])});
  const contracts=new Map(input.contracts.map(c=>[c.id,c]));
  const compiled=engine.compileNativePreparedLibrary(input.root,contracts,source,request.operation.id);
  // Allocate the graph's actual bindings and their exact alias closure. The
  // retained token library can contain unrelated or unsupported vocabulary;
  // its bytes still participate in the source identity, but are not silently
  // promoted to native variables. Missing types on a used path still refuse.
  const tokenPaths=compiled.boundNames.map(name=>name.replaceAll('/','.')).sort();
  const tokenInput:NativeTokenContextInput={fileKey:request.operation.fileKey,scopeId:'source-'+request.operation.id,
    source,tokenPaths,modes:routed.modes,writeProtocol:'explicit-modes-v1'};
  let tokenPreparation=prepareNativeTokenContext(tokenInput);
  if(request.nativeProfile?.conventions.includes('native-token-lineage'))nativeTokenLineage(tokenInput,tokenPreparation);
  if(request.nativeProfile?.conventions.includes('native-captured-mode-name')){
    tokenInput.modes[0].nativeModeName=capturedModeName(tokenInput,tokenPreparation.variables.map(v=>v.tokenPath));
    tokenPreparation=prepareNativeTokenContext(tokenInput);
  }
  const plan={version:1 as const,kind:'prepared-library-native-inspection' as const,purpose:'source-candidate-inspection' as const,
    acceptedContract:null,nativeQualification:'unqualified' as const,operation:{...request.operation},
    artifactId:artifact.id,...(request.nativeProfile?{nativeProfile:request.nativeProfile}:{}),projection:compiled.projection,component:compiled.component,componentRevision:revisionOf(compiled.component),
    graphComponents:compiled.components,graphVerification:2 as const,componentRevisions:compiled.componentRevisions,
    fonts:[{family:'Inter',styles:['Medium']},...compiled.fonts].filter((font,index,all)=>all.findIndex(other=>canonicalJson(other)===canonicalJson(font))===index),
    tokenInput,tokenPreparation,
    limitations:['native-visual-fidelity-unverified','react-behavior-not-qualified','application-dispatch-not-authorized-by-plan']};
  return {artifact,engine,contracts,source,plan,revision:revisionOf(plan)};
}
function reopen(repoRoot:string,request:PreparedLibraryNativeRequest) {
  return compileRetained(readRetained(repoRoot,request),request);
}

/** One successful plan per adapter lifetime. This never caches an authentication
 * verdict: every access first reopens and verifies receipt, original input and
 * archive. The compiler implementation is the fixed module captured by this
 * factory; creating another adapter or loading another module starts empty. */
export function createReactLibraryNativePlanPreparer(repoRoot:string) {
  let cached: {key:string;value:ReturnType<typeof prepareReactLibraryNativePlan>} | undefined;
  return (request:PreparedLibraryNativeRequest):ReturnType<typeof prepareReactLibraryNativePlan> => {
    try {
      const artifact=readRetained(repoRoot,request);
      const key=canonicalJson({artifactId:artifact.id,inputSha256:artifact.receipt.inputSha256,
        tarballSha256:artifact.receipt.tarballSha256,operation:request.operation,
        mode:request.mode,brand:request.brand,...(request.nativeProfile?{nativeProfile:request.nativeProfile}:{})});
      if(cached?.key===key)return structuredClone(cached.value);
      // A different context or failed read/compile must not keep the previous
      // entry alive. No errors, engine handles or caller-owned objects escape.
      cached=undefined;
      const {plan,revision}=compileRetained(artifact,request);
      cached={key,value:structuredClone({plan,revision})};
      return structuredClone(cached.value);
    } catch(error) {
      cached=undefined;
      throw error;
    }
  };
}

export function prepareReactLibraryNativePlan(repoRoot:string,request:PreparedLibraryNativeRequest) {
  const {plan,revision}=reopen(repoRoot,request);return {plan,revision};
}
export function buildReactLibraryNativeWrite(repoRoot:string,request:PreparedLibraryNativeRequest,
  expectedPlanRevision:string,tokens:NativeSourceWriteContext['tokens']) {
  const current=reopen(repoRoot,request);
  if (current.revision !== expectedPlanRevision || canonicalJson(current.plan.tokenInput) !== canonicalJson(tokens.input))
    throw Error('react-library-native-plan-stale');
  return {planRevision:current.revision,script:current.engine.buildNativePreparedLibraryScript(
    current.artifact.input.root,current.contracts,current.source,{operation:request.operation,tokens})};
}
