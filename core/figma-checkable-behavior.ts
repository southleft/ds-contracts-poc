import {ContractSchema, isNativeCheckablePart, omittedCodeBindingConflicts, walkAnatomy, type Contract} from '../scripts/contract-schema.js';
import {readCodeValueAxes, type CodeValueAxis} from './figma-code-values.js';
import {figmaPropertyDisplayName} from './figma-names.js';
import type {DumpSet} from '../extract/figma/types.js';
import {interactiveContentOf} from './propose-figma.js';
type Stamp={version:1; path:string[]; type:'checkbox'; role?:'switch'; props:Contract['props']; events:NonNullable<Contract['events']>};
const restoredCheckables=new WeakSet<object>();
const fail=(why:string):never=>{throw Error('FIGMA_CHECKABLE_METADATA_INVALID:'+why);};
const plain=(v:unknown):v is Record<string,any>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exact=(v:Record<string,any>,keys:string[])=>Object.keys(v).sort().join('|')===keys.sort().join('|');
function assertBindingInventory(c:Contract) {
 const aliases=c.props.flatMap(p=>[p.bindings.code.prop,...p.bindings.code.initial?[p.bindings.code.initial.prop]:[]]).concat((c.events??[]).map(e=>e.bindings.code.prop));
 if(new Set(c.props.map(p=>p.name)).size!==c.props.length||new Set(c.props.map(p=>p.bindings.figma.property)).size!==c.props.length||omittedCodeBindingConflicts(c,aliases).length)fail('conflicting property inventory');
}
function parse(raw:unknown):Stamp {
 if(!plain(raw)||!exact(raw,['version','path','type','props','events',...Object.hasOwn(raw,'role')?['role']:[]])||Object.hasOwn(raw,'role')&&raw.role!=='switch'||raw.version!==1||raw.type!=='checkbox'||!Array.isArray(raw.path)||raw.path.length<2||raw.path[0]!=='root'||raw.path.some((s:unknown)=>typeof s!=='string'||!/^[A-Za-z][\w]*$/.test(s)))return fail('unsupported envelope');
 const root:any={},last=raw.path.at(-1);let parent=root;
 for(const name of raw.path.slice(1,-1))parent=(parent.parts??={})[name]={};
 (parent.parts??={})[last]={element:'input',attrs:{type:raw.type,...raw.role?{role:raw.role}:{}}};
 const parsed=ContractSchema.safeParse({id:'retained.checkable',name:'RetainedCheckable',version:'1.0.0',status:'draft',description:'Authored native control declaration.',semantics:{element:'label'},props:raw.props,events:raw.events,states:[],anatomy:{root},bindings:{code:{anchors:{importPath:'./RetainedCheckable',export:'RetainedCheckable'}},figma:{anchors:{fileKey:null,componentSetKey:null}}}});
 if(!parsed.success)return fail(parsed.error.message);
 const c=parsed.data,e=c.events?.[0];
 assertBindingInventory(c);
 if(!e||c.events?.length!==1||e.trigger!==last||e.toggles?.aria!=='checked'||e.toggles.between[0]===e.toggles.between[1])return fail('expected one native checked-state toggle');
 const p=c.props.find(p=>p.name===e.toggles?.prop);
 if(!p||typeof p.type!=='object'||!('enum' in p.type))return fail('toggle domain differs');
 const domain=p.type.enum;if(e.toggles.between.some(v=>!domain.includes(v)))return fail('toggle domain differs');
 if(c.props.some(p=>p.bindings.figma.unsetValue!==undefined||!p.bindings.figma.property||!(p.type==='text'&&p.bindings.figma.kind==='TEXT'||typeof p.type==='object'&&'enum' in p.type&&p.bindings.figma.kind==='VARIANT')))return fail('unsupported property kind');
 if(raw.role==='switch'&&domain.length!==2)return fail('switch requires two states');
 return {version:1,path:raw.path,type:raw.type,...raw.role?{role:raw.role}:{},props:c.props,events:c.events!};
}
export function checkableStamp(c:Contract,byId:ReadonlyMap<string,unknown>=new Map(),requireDependencies=true):Stamp|undefined {
 const controls=walkAnatomy(c).filter(w=>isNativeCheckablePart(w.part));
 if(!controls.some(w=>w.part.attrs?.type==='checkbox'))return;
 assertBindingInventory(c);
 if(controls.length!==1||!exact(c.semantics,['element'])||c.semantics.element!=='label'||c.events?.length!==1||c.states?.length||c.selection)return fail('unsupported checkbox declaration');
 if(Object.keys(c.anatomy).join()!=='root'||!c.anatomy.root||
  c.anatomy.root.element!==undefined&&c.anatomy.root.element!=='label'||
  c.anatomy.root.component||c.anatomy.root.slot||c.anatomy.root.repeat)
  return fail('unsupported root ownership');
 const control=controls[0];
 if(control.part.attrs?.type!=='checkbox'||control.path.length<2||Object.keys(control.part).some(k=>!['element','attrs','description'].includes(k))||!exact(control.part.attrs!,['type',...Object.hasOwn(control.part.attrs!,'role')?['role']:[]]))return fail('unsupported checkbox input');
 let parent=c.anatomy.root;
 for(const name of control.path.slice(1,-1)){parent=parent.parts?.[name]!;if(!parent||parent.component||parent.slot||parent.repeat||parent.visibleWhen||parent.optional)return fail('unsupported checkbox host');}
 const root=structuredClone(c.anatomy.root);let host=root;for(const name of control.path.slice(1,-1))host=host.parts![name];delete host.parts![control.path.at(-1)!];
 let hit;try{hit=interactiveContentOf(root,byId,undefined,undefined,requireDependencies);}catch(e){return fail(String(e));}if(hit)return fail('competing interactive content: '+hit.what);
 return parse({version:1,path:control.path,type:control.part.attrs!.type,...Object.hasOwn(control.part.attrs!,'role')?{role:control.part.attrs!.role}:{},props:c.props,events:c.events});
}
export function readCheckableStamp(set:DumpSet,enabled=false):{stamp:Stamp;axes:CodeValueAxis[]}|undefined {
 const raw=set.semantics as unknown;if(!plain(raw)||!Object.hasOwn(raw,'checkable'))return;
 if(!enabled)return fail('profile convention required');
 if(!exact(raw,['element','checkable'])||raw.element!=='label'||['codeValueAxes','unsetVariantAxes','selectionApi','rootSlot','drawnVariants','statePreviewAxis','templateVariableGraph'].some(k=>(set as any)[k]!==undefined))return fail('conflicting native semantics');
 const stamp=parse(raw.checkable);
 const axes:CodeValueAxis[]=stamp.props.flatMap(p=>typeof p.type==='object'&&'enum' in p.type?[{property:p.bindings.figma.property!,propName:p.name,codeProp:p.bindings.code.prop,required:p.required===true,...(p.default===undefined?{}:{default:String(p.default)}),values:p.type.enum.map(v=>({value:v,label:p.bindings.figma.values?.[v]??v,code:p.bindings.code.values?p.bindings.code.values[v]:v}))}]:[]);
 try{readCodeValueAxes({...set,codeValueAxes:{version:1,axes}});}catch(e){return fail(String(e));}
 const definitions=Object.entries(set.propertyDefinitions??{}).map(([key,value])=>[figmaPropertyDisplayName(key),value] as const);
 if(definitions.length!==stamp.props.length)return fail('property inventory differs');
 for(const p of stamp.props){const defs=definitions.filter(([key])=>key===p.bindings.figma.property);
  if(defs.length!==1||set.propNames?.[p.bindings.figma.property!]!==p.name)return fail('property identity differs');
  if(p.type==='text'&&(defs[0][1].type!=='TEXT'||defs[0][1].defaultValue!==p.default))return fail('text default differs');
 }
 for(const variant of set.variants){let parent=variant;for(const name of stamp.path.slice(1,-1)){
  const matches=parent.children?.filter(n=>n.name===name)??[];
  if(matches.length!==1||matches[0].type!=='FRAME')return fail('visible input host differs');parent=matches[0];
 }if(parent.children?.some(n=>n.name===stamp.path.at(-1)))return fail('hidden input name is occupied');}
 return {stamp,axes};
}
export function restoreCheckableStamp(contract:Record<string,any>,retained:ReturnType<typeof readCheckableStamp>,byId?:ReadonlyMap<string,unknown>,deferDependencies=false) {
 if(!retained)return;const {stamp}=retained,c=structuredClone(contract) as Contract;
 if(c.semantics.element!=='label'||c.events?.length||c.props.length!==stamp.props.length)return fail('proposal semantics differ');
 const textAliases=new Map<string,string>();
 for(const p of stamp.props){const found=c.props.filter(q=>q.name===p.name&&q.bindings.figma.property===p.bindings.figma.property);if(found.length!==1)return fail('projected property missing');
  if(p.type==='text')textAliases.set(found[0].bindings.code.prop,p.bindings.code.prop);
 }
 for(const {part}of walkAnatomy(c))if(part.content?.prop&&textAliases.has(part.content.prop))part.content.prop=textAliases.get(part.content.prop)!;
 let parent=c.anatomy.root;for(const name of stamp.path.slice(1,-1)){parent=parent.parts?.[name]!;if(!parent||parent.component||parent.slot||parent.repeat)return fail('projected input host missing');}
 const name=stamp.path.at(-1)!;if(parent.parts?.[name])return fail('projected input name is occupied');
 parent.parts={[name]:{element:'input',attrs:{type:stamp.type,...stamp.role?{role:stamp.role}:{}}},...parent.parts};
 c.props=structuredClone(stamp.props);c.events=structuredClone(stamp.events);
 const parsed=ContractSchema.safeParse(c);if(!parsed.success)return fail(parsed.error.message);if(!checkableStamp(parsed.data,byId,!deferDependencies))return fail('restored input is unsupported');Object.assign(contract,parsed.data);restoredCheckables.add(contract);
}
export function assertCheckableDependencies(contract:object,byId:ReadonlyMap<string,unknown>,stubs:WeakSet<object>) {
 if(!restoredCheckables.has(contract))return;
 checkableStamp(contract as Contract,new Map([...byId].filter(([,child])=>!child||typeof child!=='object'||!stubs.has(child))));
}
export const checkableRetirementGuard=()=>`  if (existing) {
    let prior; try { prior = JSON.parse(existing.getSharedPluginData('ds_contracts', 'semantics') || '{}'); } catch (_) { prior = null; }
    const stable = value => value && typeof value === 'object' ? Array.isArray(value) ? value.map(stable) : Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])])) : value;
    if (prior && ('checkable' in prior || C.semantics?.checkable) && JSON.stringify(stable(prior.checkable)) !== JSON.stringify(stable(C.semantics?.checkable)))
      throw Error('FIGMA_CHECKABLE_RETIREMENT_REFUSED: changed or removed retained inputs require a fresh lineage');
  }
`.replace(/\n\s*/g,' ').trimEnd()+'\n';
