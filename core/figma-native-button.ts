import {nativeOutline} from './figma-native-outline.js';
/** Retain declared native button inputs on measured anatomy; never copy source styles. */
import {ContractSchema,walkAnatomy,omittedCodeBindingConflicts,type Contract,type Part} from '../scripts/contract-schema.js';
import {readCodeValueAxes,type CodeValueAxis} from './figma-code-values.js';
import {interactiveContentOf} from './propose-figma.js';
import {figmaPropertyDisplayName} from './figma-names.js';
import {nativeButtonPreview,nativeButtonPreviewDescriptor,assertNativeButtonPreview,type NativeButtonPreview} from './figma-native-button-previews.js';
import type {DumpSet} from '../extract/figma/types.js';
type Binding={path:string[];content?:Part['content'];visibleWhen?:Part['visibleWhen'];animation?:'spin'};
export type NativeButtonStamp={version:1;props:Contract['props'];parts:Binding[];preview?:NativeButtonPreview;minHitArea?:number;focusVisible?:boolean};
const restoredButtons=new WeakSet<object>();
const fail=(why:string):never=>{throw Error('FIGMA_NATIVE_BUTTON_INVALID:'+why);};
const exact=(v:any,keys:string[])=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join('|')===[...keys].sort().join('|');
const stable=(v:any):string=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a.localeCompare(b))):x);
const base={id:'retained.native-button',name:'NativeButton',version:'1.0.0',status:'draft',description:'Explicit native button inputs.',semantics:{element:'button',role:'button'},bindings:{code:{anchors:{importPath:'./NativeButton',export:'NativeButton'}},figma:{anchors:{fileKey:null,componentSetKey:null}}}};
function at(root:Part,path:string[],create=false):Part {
 let p=root;for(const key of path.slice(1)){if(create)(p.parts??={})[key]??={};p=p.parts?.[key]!;if(!p)return fail('missing part: '+path.join('.'));}return p;
}
export function nativeButtonStamp(c:Contract,byId:ReadonlyMap<string,unknown>=new Map(),dependencies=true,graphics=true):NativeButtonStamp|undefined {
 if(c.semantics.element!=='button')return;
 if(Object.keys(c.semantics).some(k=>!['element','role'].includes(k))||c.semantics.role&&c.semantics.role!=='button'||c.events?.length||c.selection||Object.keys(c.anatomy).join()!=='root'||c.anatomy.root.component)return fail('unsupported root semantics');
 const props=structuredClone(c.props),names=props.map(p=>p.name),aliases=props.map(p=>p.bindings.code.prop),properties=props.map(p=>p.bindings.figma.property);
 if([names,aliases,properties].some(a=>new Set(a).size!==a.length)||omittedCodeBindingConflicts(c,aliases).length)return fail('conflicting inputs');
 for(const p of props){
  if(!p.bindings.figma.property||p.bindings.code.values||p.bindings.code.initial||p.bindings.figma.unsetValue!==undefined)return fail('unsupported input mapping');
  if(p.type==='boolean'){
   if(!['BOOLEAN','VARIANT'].includes(p.bindings.figma.kind)||typeof p.default!=='boolean')return fail('boolean input');
   if(p.bindings.figma.values&&stable(p.bindings.figma.values)!==stable({false:'False',true:'True'}))return fail('unsupported boolean labels');p.bindings.figma={...p.bindings.figma,kind:'VARIANT',values:{false:'False',true:'True'}};
  }else if(!(p.type==='text'&&p.bindings.figma.kind==='TEXT'&&typeof p.default==='string'||typeof p.type==='object'&&'enum'in p.type&&p.bindings.figma.kind==='VARIANT'))return fail('unsupported input kind');
  if(typeof p.type==='object'&&'enum'in p.type){const values=p.type.enum,labels=values.map(v=>p.bindings.figma.values?.[v]??v);if(typeof p.default!=='string'||!values.includes(p.default)||new Set(values).size!==values.length||new Set(labels).size!==labels.length||labels.some(v=>!v.trim()||v!==v.trim()||/[,=\r\n]/.test(v))||Object.keys(p.bindings.figma.values??{}).some(v=>!values.includes(v)))return fail('unsupported enum domain');}
 }
 const parts:Binding[]=[];
 for(const {path,part}of walkAnatomy(c)){
  if(part.attrs||part.slot||part.repeat||part.optional||part.textByProp||part.textByCombination||part.roleException||part.element&&!['span','div',...(path.length===1?['button']:[])].includes(part.element))return fail('unsupported part semantics');
  if(path.some(s=>!/^[A-Za-z][\w]*$/.test(s)||['constructor','prototype','__proto__'].includes(s)))return fail('unsafe part path');
  const binding:Binding={path};
  if(part.content){if(!props.some(p=>p.type==='text'&&p.bindings.code.prop===part.content!.prop)||part.parts||part.component||part.icon||part.text)return fail('content ownership');binding.content=part.content;}
  if((part.visibleWhen||part.content||part.animation)&&path.slice(1,-1).some((_,i)=>at(c.anatomy.root,path.slice(0,i+2)).visibleWhen))return fail('nested conditional host');
  if(part.visibleWhen){const gate=part.visibleWhen;if(!props.some(p=>p.type==='boolean'&&p.name===gate.prop)||gate.equals!==undefined&&typeof gate.equals!=='boolean')return fail('unsupported visibility');binding.visibleWhen=gate;}
  if(part.animation){if(part.animation!=='spin')return fail('unsupported animation');if(graphics&&!part.icon&&!part.shape&&!part.component&&!Object.keys(part.parts??{}).length)return fail('missing animated graphic');binding.animation='spin';}
  if(Object.keys(binding).length>1)parts.push(structuredClone(binding));
 }
 for(const p of props.filter(p=>p.type==='text'))if(parts.filter(b=>b.content?.prop===p.bindings.code.prop).length!==1)return fail('text binding inventory');
 const root={...c.anatomy.root};delete root.element;
 const hit=interactiveContentOf(root,byId,undefined,undefined,dependencies);if(hit)return fail('interactive child: '+hit.what);
 const preview=nativeButtonPreview(c);
 return {version:1,props,parts,...extras({...c.a11y,...preview?{preview}:{}},props)};
}
function extras(raw:any,props:Contract['props']) {
 const out:Pick<NativeButtonStamp,'preview'|'minHitArea'|'focusVisible'>={};
 if(Object.hasOwn(raw,'preview')){nativeButtonPreviewDescriptor(props,raw.preview);out.preview=structuredClone(raw.preview);}
 if(Object.hasOwn(raw,'minHitArea')){if(typeof raw.minHitArea!=='number'||!Number.isFinite(raw.minHitArea)||raw.minHitArea<0)return fail('invalid hit area');out.minHitArea=raw.minHitArea;}
 if(Object.hasOwn(raw,'focusVisible')){if(typeof raw.focusVisible!=='boolean')return fail('invalid focus declaration');out.focusVisible=raw.focusVisible;}
 return out;
}
function parse(raw:any):NativeButtonStamp {
 if(!exact(raw,['version','props','parts',...['preview','minHitArea','focusVisible'].filter(k=>Object.hasOwn(raw??{},k))])||raw.version!==1||!Array.isArray(raw.parts)||!Array.isArray(raw.props))return fail('envelope');
 const root:Part={},seen=new Set<string>();
 for(const b of raw.parts){
  if(!b||!exact(b,['path',...['content','visibleWhen','animation'].filter(k=>Object.hasOwn(b,k))])||!Array.isArray(b.path)||!b.path.length||b.path[0]!=='root'||b.path.some((s:any)=>typeof s!=='string'||!/^[A-Za-z][\w]*$/.test(s)||['constructor','prototype','__proto__'].includes(s))||seen.has(JSON.stringify(b.path)))return fail('part binding');
  seen.add(JSON.stringify(b.path));const {path,...patch}=b;Object.assign(at(root,path,true),patch);
 }
 const c=ContractSchema.safeParse({...base,props:raw.props,anatomy:{root}});if(!c.success)return fail(c.error.message);
 const stamp={...nativeButtonStamp(c.data,new Map(),true,false)!,...extras(raw,c.data.props)};if(stable(stamp)!==stable(raw))return fail('noncanonical binding');return stamp;
}
export function readNativeButton(set:DumpSet,enabled=false):{stamp:NativeButtonStamp;axes:CodeValueAxis[];outline?:ReturnType<typeof nativeOutline>}|undefined {
 const s=set.semantics as any;if(!s||!Object.hasOwn(s,'nativeButton')){if(s&&Object.hasOwn(s,'nativeOutline'))return fail('outline without button owner');return;}
 if(!enabled)return fail('profile convention required');
 if(!exact(s,['element','nativeButton',...Object.hasOwn(s,'nativeOutline')?['nativeOutline']:[]])||s.element!=='button'||['codeValueAxes','unsetVariantAxes','selectionApi','rootSlot','drawnVariants','templateVariableGraph'].some(k=>(set as any)[k]!==undefined))return fail('conflicting semantics');
 const stamp=parse(s.nativeButton),axes:CodeValueAxis[]=stamp.props.filter(p=>p.type!=='text').map(p=>({property:p.bindings.figma.property!,propName:p.name,codeProp:p.bindings.code.prop,required:p.required===true,default:String(p.default),values:(p.type==='boolean'?['false','true']:(p.type as {enum:string[]}).enum).map(v=>({value:v,label:p.bindings.figma.values?.[v]??v,code:p.type==='boolean'?v==='true':v}))}));
 assertNativeButtonPreview(set,stamp.props,stamp.preview);
 if(!set.variants.length)return fail('no observed variants');if(axes.length)readCodeValueAxes({...set,codeValueAxes:{version:1,axes}});
 const definitions=Object.entries(set.propertyDefinitions??{}).map(([k,v])=>[figmaPropertyDisplayName(k),v]as const);
 if(definitions.length!==stamp.props.length+(stamp.preview?1:0))return fail('property inventory');
 for(const p of stamp.props.filter(p=>p.type==='text')){const ds=definitions.filter(([k])=>k===p.bindings.figma.property);if(ds.length!==1||ds[0][1].type!=='TEXT'||ds[0][1].defaultValue!==p.default||set.propNames?.[p.bindings.figma.property!]!==p.name)return fail('text definition');}
 for(const row of set.variants)for(const b of stamp.parts){const gate=b.visibleWhen,p=gate&&stamp.props.find(p=>p.name===gate.prop),visible=!gate||row.variantProperties?.[p!.bindings.figma.property!]===p!.bindings.figma.values![String(gate.equals??true)];let n:any=row;for(let i=1;i<b.path.length;i++){const key=b.path[i],found=n?.children?.filter((n:any)=>n.name===key)??[];if(found.length===0&&!visible&&i===b.path.length-1){n=null;break;}if(found.length!==1)return fail('native part identity');n=found[0];}if(!n)continue;
  const graphic=(n:any):boolean=>['INSTANCE','VECTOR','ELLIPSE','RECTANGLE','POLYGON','STAR','LINE'].includes(n.type)||(n.children??[]).some(graphic);if(b.animation&&!graphic(n))return fail('missing native animated graphic');
  if(b.content){const p=stamp.props.find(p=>p.bindings.code.prop===b.content!.prop)!;if(n.type!=='TEXT'||n.propRefs?.characters!==p.bindings.figma.property||n.text?.characters!==p.default)return fail('native text binding');}
  if(b.visibleWhen){const p=stamp.props.find(p=>p.name===b.visibleWhen!.prop)!,wanted=b.visibleWhen.equals??true;const label=row.variantProperties?.[p.bindings.figma.property!];if((!n.hidden)!==(label===p.bindings.figma.values![String(wanted)]))return fail('native visibility');}
 }
 return {stamp,outline:nativeOutline(set,stamp.preview?.states),axes:axes.filter(a=>stamp.props.find(p=>p.name===a.propName)!.type!=='boolean')};
}
export function restoreNativeButton(c:Contract,retained:ReturnType<typeof readNativeButton>,byId:ReadonlyMap<string,unknown>=new Map(),deferDependencies=false) {
 if(!retained)return;const {stamp}=retained,next=structuredClone(c);if(next.semantics.element!=='button'||next.events?.length||next.props.length!==stamp.props.length)return fail('projected root');
 for(const p of stamp.props)if(next.props.filter(q=>q.name===p.name&&q.bindings.figma.property===p.bindings.figma.property).length!==1)return fail('projected input');
 for(const b of stamp.parts){const part=at(next.anatomy.root,b.path);if(b.content&&!part.content)return fail('projected content');const {path,...patch}=b;Object.assign(part,structuredClone(patch));}
 if(stable([...(next.states??[])].sort())!==stable([...(stamp.preview?.states??[])].sort())||Boolean(next.bindings.figma.statePreviews)!==Boolean(stamp.preview))return fail('projected states');
 if(stamp.minHitArea!==undefined||stamp.focusVisible!==undefined)next.a11y={...next.a11y,...stamp.minHitArea!==undefined?{minHitArea:stamp.minHitArea}:{},...stamp.focusVisible!==undefined?{focusVisible:stamp.focusVisible}:{}};
 next.props=structuredClone(stamp.props);next.semantics={element:'button',role:'button'};const parsed=ContractSchema.parse(next);nativeButtonStamp(parsed,byId,!deferDependencies);Object.assign(c,parsed);restoredButtons.add(c);
}
export function assertNativeButtonDependencies(c:object,byId:ReadonlyMap<string,unknown>,stubs:WeakSet<object>) {
 if(restoredButtons.has(c))nativeButtonStamp(c as Contract,new Map([...byId].filter(([,child])=>!child||typeof child!=='object'||!stubs.has(child))));
}
export const nativeButtonRetirementGuard=()=>`  if (existing) {
    let prior; try { prior = JSON.parse(existing.getSharedPluginData('ds_contracts', 'semantics') || '{}'); } catch (_) { prior = null; }
    const stable = value => value && typeof value === 'object' ? Array.isArray(value) ? value.map(stable) : Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])])) : value;
    if (prior && ['nativeButton','nativeOutline'].some(key => (key in prior || key in (C.semantics || {})) && JSON.stringify(stable(prior[key])) !== JSON.stringify(stable(C.semantics?.[key]))))
      throw Error('FIGMA_NATIVE_BUTTON_RETIREMENT_REFUSED: changed or removed retained inputs require a fresh lineage');
  }
`.replace(/\n\s*/g,' ').trimEnd()+'\n';
