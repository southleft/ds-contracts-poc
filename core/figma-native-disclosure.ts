import {ContractSchema,walkAnatomy,DEFAULT_FONT_FAMILY,type Contract,type Part} from '../scripts/contract-schema.js';
import {nativeButtonStamp,readNativeButton,restoreNativeButton} from './figma-native-button.js';
import type {TokenCorpus} from './token-corpus.js';
const fail=(why:string):never=>{throw Error('FIGMA_NATIVE_DISCLOSURE_INVALID:'+why);};
const stable=(v:unknown)=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a.localeCompare(b))):x);
const exact=(x:any,keys:string[])=>x&&typeof x==='object'&&!Array.isArray(x)&&stable(Object.keys(x).sort())===stable([...keys].sort());
const restored=new WeakSet<object>(),safe=(s:unknown):s is string=>typeof s==='string'&&/^[A-Za-z][\w]*$/.test(s)&&!['constructor','prototype','__proto__'].includes(s);
const at=(c:Contract,key:string)=>{const p=c.anatomy.root.parts?.[key];if(!p)return fail('missing host');return p;};
export function nativeDisclosureStamp(c:Contract,byId:ReadonlyMap<string,unknown>=new Map(),dependencies=true){
 if(!c.events?.some(e=>e.toggles?.aria==='expanded'))return;
 if(stable(c.semantics)!==stable({element:'div'})||c.anatomy.root.element&&c.anatomy.root.element!=='div'||c.selection||c.states.length||c.bindings.figma.statePreviews||c.bindings.figma.statePreviewRows||c.events.length!==1||c.a11y?.minHitArea!==undefined||c.a11y?.focusVisible!==undefined)return fail('root');
 const event=c.events[0],toggle=event.toggles,state=c.props.find(p=>p.name===toggle?.prop);
 if(!toggle||Object.keys(event).some(k=>!['name','description','bindings','trigger','toggles'].includes(k))||!exact(event.bindings,['code'])||!exact(event.bindings.code,['prop'])||!safe(event.bindings.code.prop)||c.props.some(p=>p.bindings.code.prop===event.bindings.code.prop)||!exact(toggle,['prop','between','aria'])||toggle.aria!=='expanded'||!state||typeof state.type!=='object'||!('enum'in state.type)||state.type.enum.length!==2||stable(state.type.enum)!==stable(toggle.between)||!state.type.enum.includes(String(state.default)))return fail('toggle domain');
 const tree=walkAnatomy(c),triggers=tree.filter(x=>x.part.element==='button'),slots=tree.filter(x=>x.part.slot);
 if(triggers.length!==1||slots.length!==1)return fail('unique hosts');const trigger=triggers[0],content=slots[0];if(trigger.part.component||trigger.part.shape||trigger.part.icon||trigger.part.content||trigger.part.text||trigger.part.repeat||trigger.part.slot)return fail('structural trigger owner');if(c.props.some(p=>p.bindings.code.prop==='children')||event.bindings.code.prop==='children')return fail('children input collision');
 if(trigger.path.length!==2||content.path.length!==2||trigger.path[1]!==event.trigger||content.path[1]===event.trigger||!safe(content.path[1])||!safe(event.trigger)||trigger.part.visibleWhen||content.part.element&&content.part.element!=='div')return fail('host identity');
 if(stable(content.part.slot)!==stable({name:'children',acceptsMode:'open'})||stable(content.part.visibleWhen)!==stable({prop:state.name,equals:toggle.between[1]})||content.part.parts||content.part.content||content.part.icon||content.part.component)return fail('content owner');
 const context=Object.fromEntries(['color','font-size'].map(k=>[k,content.part.tokens?.[k]])) as Record<string,string>;
 if(Object.values(context).some(v=>typeof v!=='string'||!/^\{[A-Za-z][\w.-]*\}$/.test(v)))return fail('constant source content tokens');
 const hasFamily=(v:unknown):boolean=>!!v&&typeof v==='object'&&Object.entries(v).some(([k,x])=>['font-family','font','all'].includes(k)||hasFamily(x));
 const familyAt=(path:string[])=>{let part=c.anatomy.root,family=DEFAULT_FONT_FAMILY;for(let i=0;i<path.length;i++){
  if(i)part=part.parts![path[i]];if(['states','declaredStates','statesByProp','tokensByProp','literalsByProp','tokensByCombination','literalsByCombination','stylesWhen'].some(k=>hasFamily((part as any)[k])))return fail('conditional content font');
  const own=[part.tokens?.['font-family'],part.declared?.['font-family'],part.literals?.['font-family']].filter((v):v is string=>v!==undefined);if(own.length>1)return fail('competing content font');if(own.length)family=own[0];
 }return family;};
 const unsupportedContext=(v:unknown):boolean=>!!v&&typeof v==='object'&&Object.entries(v).some(([k,x])=>(/^(font|text)-/.test(k)&&!['font-family','font-size'].includes(k))||['font','all','line-height','letter-spacing','direction','writing-mode','white-space','word-spacing'].includes(k)||unsupportedContext(x));
 let ancestor=c.anatomy.root;for(let i=0;i<content.path.length;i++){if(i)ancestor=ancestor.parts![content.path[i]];if(['tokens','literals','declared','states','declaredStates','statesByProp','tokensByProp','literalsByProp','tokensByCombination','literalsByCombination','stylesWhen'].some(k=>unsupportedContext((ancestor as any)[k])))return fail('unsupported inherited content context');}
 const textHosts=tree.filter(x=>x.part.content);if(!textHosts.length||textHosts.some(x=>familyAt(x.path)!==familyAt(content.path)))return fail('content font differs from text');
 const declared={...content.part.declared};delete declared['font-family'];
 const overrides=(v:unknown):boolean=>!!v&&typeof v==='object'&&Object.entries(v).some(([k,x])=>['color','font-size','font-weight','font-family','font-style','line-height','letter-spacing','font','all'].includes(k)||overrides(x));
 if(['literals','declared','states','declaredStates','statesByProp','tokensByProp','literalsByProp','tokensByCombination','literalsByCombination','stylesWhen'].some(k=>overrides(k==='declared'?declared:(content.part as any)[k]))||Object.keys(content.part.tokens??{}).some(k=>!Object.hasOwn(context,k)&&/^(font|line-height|letter-spacing)/.test(k)))return fail('unsupported source text context');
 const bindings=nativeButtonStamp(disclosureSurrogate(c,event.trigger,content.path[1]),byId,dependencies)!;
 return {version:1 as const,trigger:event.trigger,content:content.path[1],event:structuredClone(event),context,bindings};
}
export function disclosureSurrogate(c:Contract,trigger:string,content:string){
 const next=structuredClone(c);next.semantics={element:'button'};delete next.events;delete next.anatomy.root.element;at(next,trigger).element='div';delete at(next,content).slot;delete at(next,content).visibleWhen;
 // Imported fixed dependency branches keep their measured enum gates on the real contract.
 for(const {part}of walkAnatomy(next))if(part.component&&part.visibleWhen){const gate=part.visibleWhen,p=c.props.find(p=>p.name===gate.prop);if(!p||typeof p.type!=='object'||!('enum'in p.type)||!p.type.enum.includes(String(gate.equals)))return fail('dependency gate');delete part.visibleWhen;}
 return next;
}
export function readNativeDisclosure(set:any,enabled=false){
 if(!set.semantics||!Object.hasOwn(set.semantics,'nativeDisclosure'))return;if(!enabled)return fail('profile convention required');
 const raw=set.semantics.nativeDisclosure;if(!exact(set.semantics,['element','nativeDisclosure'])||set.semantics.element!=='div'||!exact(raw,['version','trigger','content','event','context','bindings'])||raw.version!==1||!safe(raw.trigger)||!safe(raw.content)||raw.trigger===raw.content)return fail('envelope');
 const retained=readNativeButton({...set,semantics:{element:'button',nativeButton:raw.bindings}},true)!;
 const root:Part={parts:{[raw.trigger]:{element:'button'},[raw.content]:{element:'div',slot:{name:'children',acceptsMode:'open'},visibleWhen:{prop:raw.event?.toggles?.prop,equals:raw.event?.toggles?.between?.[1]},tokens:raw.context}}};
 for(const b of retained.stamp.parts){let p=root;for(const key of b.path.slice(1))p=(p.parts??={})[key]??={};const {path,...patch}=b;Object.assign(p,patch);}
 const minimal=ContractSchema.parse({id:'retained.disclosure',name:'Disclosure',version:'1.0.0',status:'draft',description:'Declared disclosure behavior.',semantics:{element:'div'},props:retained.stamp.props,events:[raw.event],anatomy:{root},bindings:{code:{anchors:{importPath:'./Disclosure',export:'Disclosure'}},figma:{anchors:{fileKey:null,componentSetKey:null}}}});
 if(stable(nativeDisclosureStamp(minimal))!==stable(raw))return fail('noncanonical declaration');
 let expected:Record<string,string>[]=[{}];for(const p of retained.stamp.props.filter(p=>p.type!=='text')){const domain=p.type==='boolean'?[false,true]:(p.type as {enum:string[]}).enum;if(expected.length*domain.length>128)return fail('capture domain');expected=expected.flatMap(r=>domain.map(v=>({...r,[p.bindings.figma.property!]:p.bindings.figma.values?.[String(v)]??String(v)})));}
 if(stable(expected.map(stable).sort())!==stable(set.variants.map((v:any)=>stable(v.variantProperties??{})).sort()))return fail('variant coverage');
 const state=retained.stamp.props.find(p=>p.name===raw.event.toggles.prop)!;
 for(const row of set.variants)for(const key of [raw.trigger,raw.content]){const found=row.children?.filter((n:any)=>n.name===key)??[],open=row.variantProperties[state.bindings.figma.property!]===(state.bindings.figma.values?.[raw.event.toggles.between[1]]??raw.event.toggles.between[1]);if(key===raw.content&&!open&&!found.length)continue;if(found.length!==1||found[0].type!=='FRAME')return fail('native host');const n=found[0];if(key===raw.trigger?n.hidden:(!Array.isArray(n.children)||n.children.length>0)||(!n.hidden)!==open)return fail('native content or visibility');}
 const families=new Set<string>();for(const row of set.variants)for(const b of raw.bindings.parts.filter((b:any)=>b.content)){let n=row;for(const key of b.path.slice(1))n=n.children.find((n:any)=>n.name===key);const family=n.text?.fontFamily;if(typeof family!=='string'||!/^[-A-Za-z0-9 _]+$/.test(family)||!family.trim())return fail('captured content font unavailable');families.add(family);}if(families.size!==1)return fail('content font ambiguity');
 return {fontFamily:[...families][0],raw:raw as NonNullable<ReturnType<typeof nativeDisclosureStamp>>,retained};
}
export function restoreNativeDisclosure(c:Contract,retained:ReturnType<typeof readNativeDisclosure>,corpus?:TokenCorpus,byId:ReadonlyMap<string,unknown>=new Map(),defer=false){
 if(!retained)return;const {raw}=retained,next=structuredClone(c);if(next.semantics.element!=='div'||next.events?.length)return fail('projected root');
 const content=at(next,raw.content);if(content.parts||content.content||content.slot||content.component||content.icon||stable(content.visibleWhen)!==stable({prop:raw.event.toggles!.prop,equals:raw.event.toggles!.between[1]}))return fail('projected content');
 const surrogate=disclosureSurrogate(next,raw.trigger,raw.content);restoreNativeButton(surrogate,retained.retained,byId,defer);next.props=surrogate.props;
 // Preserve observed text ownership under this profile; do not widen the shared font fallback.
 const retainFamily=(path:string[])=>{
  let p=next.anatomy.root,family:string|undefined;
  const mentions=(v:unknown):boolean=>!!v&&typeof v==='object'&&Object.entries(v).some(([k,x])=>['font-family','font','all'].includes(k)||mentions(x));
  for(let i=0;i<path.length;i++){
   if(i)p=p.parts![path[i]];
   if(p.textAppearanceByCombination!==undefined||p.textAppearanceOverride!==undefined)return fail('projected text font');
   if(p.tokens?.['font-family']!==undefined||p.literals?.['font-family']!==undefined||[p.tokens,p.literals,p.declared].some(h=>h&&['font','all'].some(k=>Object.hasOwn(h,k)))||['states','declaredStates','statesByProp','tokensByProp','literalsByProp','tokensByCombination','literalsByCombination','stylesWhen'].some(k=>mentions((p as any)[k])))return fail('projected text font');
   if(p.declared?.['font-family']!==undefined)family=p.declared['font-family'];
  }
  if(family!==undefined&&family!==retained.fontFamily)return fail('projected text font');
  if(family===undefined)p.declared={...p.declared,'font-family':retained.fontFamily};
 };
 for(const b of raw.bindings.parts){let p=next.anatomy.root;for(const key of b.path.slice(1)){p=p.parts?.[key]!;if(!p)return fail('projected part');}const {path,...patch}=b;Object.assign(p,structuredClone(patch));if(b.content)retainFamily(path);}
 for(const [channel,ref]of Object.entries(raw.context)){const token=ref.slice(1,-1),value=corpus?.has(token)?corpus.resolveLiteral(token):undefined;if(channel==='color'?!/^#[0-9a-f]{6}$/i.test(String(value)):!/^\d+(?:\.\d+)?px$/.test(String(value))||Number.parseFloat(String(value))<=0)return fail('source content token unavailable');}
 next.events=[structuredClone(raw.event)];at(next,raw.trigger).element='button';content.element='div';content.slot={name:'children',acceptsMode:'open'};content.tokens={...content.tokens,...raw.context};content.declared={...content.declared,'font-family':retained.fontFamily};
 const parsed=ContractSchema.parse(next);if(stable(nativeDisclosureStamp(parsed,byId,!defer))!==stable(raw))return fail('changed declaration');Object.assign(c,parsed);restored.add(c);
}
export function assertNativeDisclosureDependencies(c:object,byId:ReadonlyMap<string,unknown>,stubs:WeakSet<object>){if(restored.has(c))nativeDisclosureStamp(c as Contract,new Map([...byId].filter(([,v])=>!v||typeof v!=='object'||!stubs.has(v))));}
export function disclosureCanvas(c:Contract,stamp:NonNullable<ReturnType<typeof nativeDisclosureStamp>>){const next=structuredClone(c);delete at(next,stamp.content).slot;delete next.events;next.props=stamp.bindings.props;return next;}
export const nativeDisclosureRetirementGuard=()=>`  if(existing){let prior;try{prior=JSON.parse(existing.getSharedPluginData('ds_contracts','semantics')||'{}');}catch(_){prior=null;}const stable=v=>v&&typeof v==='object'?Array.isArray(v)?v.map(stable):Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;if(prior&&('nativeDisclosure'in prior||C.semantics?.nativeDisclosure)&&JSON.stringify(stable(prior.nativeDisclosure))!==JSON.stringify(stable(C.semantics?.nativeDisclosure)))throw Error('FIGMA_NATIVE_DISCLOSURE_RETIREMENT_REFUSED: changed or removed declaration requires a fresh lineage');}\n`;
