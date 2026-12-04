// Explicit native text input ownership; source-only value ink is never a canvas observation.
import {ContractSchema,walkAnatomy,type Contract,type Part} from '../scripts/contract-schema.js';
import {nativeButtonStamp,readNativeButton,restoreNativeButton} from './figma-native-button.js';
import type {TokenCorpus} from './token-corpus.js';
const fail=(why:string):never=>{throw Error('FIGMA_NATIVE_TEXT_INPUT_INVALID:'+why);};
const stable=(v:unknown)=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a.localeCompare(b))):x);
const restoredFields=new WeakSet<object>();
const at=(root:Part,path:string[])=>{let part=root;for(const key of path.slice(1)){part=part.parts?.[key]!;if(!part)fail('missing input host');}return part;};
export function nativeTextInputStamp(source:Contract,byId:ReadonlyMap<string,unknown>=new Map(),dependencies=true){
 const controls=walkAnatomy(source).filter(({part})=>part.element==='input');if(!controls.some(({part})=>part.attrs?.type==='text'))return;
 if(stable(source.semantics)!==stable({element:'label'})||source.states.length||source.bindings.figma.statePreviews||source.bindings.figma.statePreviewRows||source.a11y?.minHitArea!==undefined||source.a11y?.focusVisible!==undefined||controls.length!==1||source.anatomy.root.element&&source.anatomy.root.element!=='label')return fail('root or input ownership');
 const {path,part}=controls[0],attrs=part.attrs;
 if(path.length<2||part.parts||part.content||part.icon||part.component||part.shape||part.visibleWhen||part.slot||part.repeat||part.optional||!attrs||attrs.type!=='text'||Object.keys(attrs).some(k=>!['type','placeholder','disabled','required'].includes(k)))return fail('input declaration');
 for(const key of ['placeholder','disabled','required']){const value=attrs[key];if(typeof value!=='string'||!/^\{[A-Za-z][\w]*\}$/.test(value))return fail('input attribute binding');const p=source.props.find(p=>p.bindings.code.prop===value.slice(1,-1));if(!p||p.type!==(key==='placeholder'?'text':'boolean'))return fail('input attribute type');}
 if(path.slice(0,-1).some((_,i)=>{const p=at(source.anatomy.root,path.slice(0,i+1));return p.visibleWhen||p.optional||p.component||p.slot||p.repeat;}))return fail('conditional or external input host');
 const sourceValueInk=part.tokens?.color,overrides=(v:unknown):boolean=>!!v&&typeof v==='object'&&Object.entries(v).some(([k,x])=>['color','all'].includes(k)||overrides(x));
 if(sourceValueInk!==undefined&&(!/^\{[A-Za-z][\w.-]*\}$/.test(sourceValueInk)||['literals','declared','states','declaredStates','statesByProp','tokensByProp','literalsByProp','tokensByCombination','literalsByCombination','stylesWhen'].some(k=>overrides((part as any)[k]))))return fail('source value ink must be one constant token');
 // Reuse the strict passive-tree, text-owner and public-input validator. No button is emitted.
 const surrogate=textInputSurrogate(source,path,attrs);
 const bindings=nativeButtonStamp(surrogate,byId,dependencies)!;
 return {version:1 as const,path,attrs:structuredClone(attrs),bindings,...sourceValueInk===undefined?{}:{sourceValueInk}};
}
export function readNativeTextInput(set:any,enabled=false){
 if(!set.semantics||!Object.hasOwn(set.semantics,'nativeTextInput'))return;
 if(!enabled)return fail('profile convention required');
 if(stable(Object.keys(set.semantics??{}).sort())!==stable(['element','nativeTextInput'])||set.semantics.element!=='label')return fail('semantics envelope');
 const raw=set.semantics.nativeTextInput;if(!raw||typeof raw!=='object')return fail('missing declaration');
 if(stable(Object.keys(raw).sort())!==stable(['attrs','bindings','path','version',...Object.hasOwn(raw,'sourceValueInk')?['sourceValueInk']:[]].sort())||raw.version!==1||!Array.isArray(raw.path)||raw.path.length<2||raw.path[0]!=='root'||raw.path.some((s:unknown)=>typeof s!=='string'||!/^[A-Za-z][\w]*$/.test(s)||['constructor','prototype','__proto__'].includes(s)))return fail('envelope');
 const retained=readNativeButton({...set,semantics:{element:'button',nativeButton:raw.bindings}},true)!;
 for(const row of set.variants){let node=row;for(const key of raw.path.slice(1)){const matches=node.children?.filter((n:any)=>n.name===key)??[];if(matches.length!==1||matches[0].type!=='FRAME')return fail('native input frame ownership');node=matches[0];}}
 let expected:Record<string,string>[]=[{}];for(const p of retained.stamp.props.filter(p=>p.type!=='text')){const domain=p.type==='boolean'?[false,true]:(p.type as {enum:string[]}).enum;if(expected.length*domain.length>128)return fail('input coverage exceeds supported capture');expected=expected.flatMap(row=>domain.map(v=>({...row,[p.bindings.figma.property!]:p.bindings.figma.values?.[String(v)]??String(v)})));}
 if(stable(expected.map(stable).sort())!==stable(set.variants.map((v:any)=>stable(v.variantProperties??{})).sort()))return fail('native input coverage');
 const root:Part={};for(const b of retained.stamp.parts){let p=root;for(const key of b.path.slice(1))p=(p.parts??={})[key]??={};const {path,...patch}=b;Object.assign(p,patch);}
 const input=at(root,raw.path);if(Object.keys(input.parts??{}).join()!=='placeholder'||input.parts!.placeholder.content?.prop!==String(raw.attrs?.placeholder).slice(1,-1))return fail('placeholder owner');delete input.parts;input.element='input';input.attrs=raw.attrs;if(Object.hasOwn(raw,'sourceValueInk'))input.tokens={color:raw.sourceValueInk};
 const minimal=ContractSchema.parse({id:'retained.native-field',name:'NativeField',version:'1.0.0',status:'draft',description:'Retained native text input declaration.',semantics:{element:'label'},props:retained.stamp.props,anatomy:{root},bindings:{code:{anchors:{importPath:'./NativeField',export:'NativeField'}},figma:{anchors:{fileKey:null,componentSetKey:null}}}});
 if(stable(nativeTextInputStamp(minimal))!==stable(raw))return fail('noncanonical declaration');
 return {raw,retained};
}
export function restoreNativeTextInput(source:Contract,retained:ReturnType<typeof readNativeTextInput>,corpus?:TokenCorpus,byId:ReadonlyMap<string,unknown>=new Map(),deferDependencies=false){
 if(!retained)return source;
 const next=structuredClone(source);if(next.semantics.element!=='label')return fail('projected root');next.semantics={element:'button'};
 restoreNativeButton(next,retained.retained,new Map(),true);
 const input=at(next.anatomy.root,retained.raw.path),child=input.parts?.placeholder;
 if(Object.keys(input.parts??{}).join()!=='placeholder'||!child||Object.keys(child).some(k=>!['content','element','tokens','literals','declared','textAutoResize'].includes(k))||child.textAutoResize!==undefined&&child.textAutoResize!=='WIDTH_AND_HEIGHT'||child.content?.prop!==retained.raw.attrs.placeholder.slice(1,-1))return fail('placeholder content');
 const allowed=['color','font-family','font-size','font-weight','font-style','line-height','letter-spacing','text-align','text-transform','text-decoration'];
 for(const field of ['tokens','literals','declared'] as const)for(const [channel,value]of Object.entries(child[field]??{})){
  if(!allowed.includes(channel))return fail('placeholder channel');const key=channel==='color'?'placeholder-color':channel;
  for(const existing of ['tokens','literals','declared'] as const)if(input[existing]?.[key]!==undefined&&input[existing]?.[key]!==value)return fail('divergent placeholder typography');
  (input[field]??={})[key]=value;
 }
 delete input.parts;delete input.layout;input.element='input';input.attrs=structuredClone(retained.raw.attrs);next.semantics={element:'label'};
 if(retained.raw.sourceValueInk!==undefined){const ref=retained.raw.sourceValueInk,token=ref.slice(1,-1);if(!corpus?.has(token)||!/^#[0-9a-f]{6}$/i.test(String(corpus.resolveLiteral(token))))return fail('source-owned value ink token unavailable');(input.tokens??={}).color=ref;}
 const parsed=ContractSchema.parse(next);if(stable(nativeTextInputStamp(parsed,byId,!deferDependencies))!==stable(retained.raw))return fail('changed retained declaration');Object.assign(source,parsed);restoredFields.add(source);return source;
}
export function assertNativeTextInputDependencies(c:object,byId:ReadonlyMap<string,unknown>,stubs:WeakSet<object>){if(restoredFields.has(c))nativeTextInputStamp(c as Contract,new Map([...byId].filter(([,child])=>!child||typeof child!=='object'||!stubs.has(child))));}

export function textInputSurrogate(source:Contract,path:string[],attrs:NonNullable<Part['attrs']>){const surrogate=structuredClone(source);surrogate.semantics={element:'button'};delete surrogate.anatomy.root.element;const input=at(surrogate.anatomy.root,path);delete input.attrs;input.element='div';input.parts={placeholder:{content:{prop:attrs.placeholder.slice(1,-1)}}};return surrogate;}
export const nativeTextInputRetirementGuard=()=>`  if (existing) { let prior; try { prior=JSON.parse(existing.getSharedPluginData('ds_contracts','semantics')||'{}'); } catch (_) { prior=null; } const stable=v=>v&&typeof v==='object'?Array.isArray(v)?v.map(stable):Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v; if(prior&&('nativeTextInput' in prior||C.semantics?.nativeTextInput)&&JSON.stringify(stable(prior.nativeTextInput))!==JSON.stringify(stable(C.semantics?.nativeTextInput)))throw Error('FIGMA_NATIVE_TEXT_INPUT_RETIREMENT_REFUSED: changed or removed native inputs require a fresh lineage'); }\n`;
