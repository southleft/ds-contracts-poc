/** Validate the existing bounded preview domain; state paint still comes from observations. */
import {statePreviewLabel,statePreviewSubstProps,walkAnatomy,type Contract} from '../scripts/contract-schema.js';
import {validateExactVariantProjection} from './exact-projection.js';
import type {DumpSet} from '../extract/figma/types.js';
export type NativeButtonPreview={states:Contract['states'];primary:string|null};
const fail=(why:string):never=>{throw Error('FIGMA_NATIVE_BUTTON_INVALID:'+why);};
const stable=(v:unknown):string=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort()):x);
const same=(a:unknown,b:unknown)=>stable(a)===stable(b);
const exact=(v:any,keys:string[])=>v&&typeof v==='object'&&!Array.isArray(v)&&same(Object.keys(v).sort(),keys.sort());
const axes=(props:Contract['props'])=>props.filter(p=>p.type!=='text');
const label=(p:Contract['props'][number],v:unknown)=>p.type==='boolean'?(v?'True':'False'):(p.bindings.figma.values?.[String(v)]??String(v));
const rowsEqual=(a:unknown[],b:unknown[])=>same(a.map(stable).sort(),b.map(stable).sort());
export function nativeButtonPreviewDescriptor(props:Contract['props'],preview:NativeButtonPreview){
 if(!exact(preview,['states','primary'])||!Array.isArray(preview.states)||!preview.states.length||new Set(preview.states).size!==preview.states.length||preview.states.some(s=>!['hover','focus-visible','disabled'].includes(s)))return fail('unsupported preview declaration');
 const all=axes(props);
 if(preview.primary!==null&&!all.some(p=>p.bindings.figma.property===preview.primary)||preview.primary===null&&all.length||props.some(p=>p.bindings.figma.property==='State'))return fail('preview primary axis');
 return {axis:'State',default:'Default',states:preview.states.map(statePreviewLabel),primary:preview.primary,pinned:Object.fromEntries(all.filter(p=>p.bindings.figma.property!==preview.primary).map(p=>[p.bindings.figma.property!,label(p,p.default)]))};
}
function previewRows(props:Contract['props'],preview:NativeButtonPreview){
 const d=nativeButtonPreviewDescriptor(props,preview),primary=axes(props).find(p=>p.bindings.figma.property===d.primary);
 const values=primary?(primary.type==='boolean'?[false,true]:(primary.type as {enum:string[]}).enum):[null];
 return preview.states.flatMap(state=>values.map(value=>({state,props:Object.fromEntries(axes(props).map(p=>[p.name,p===primary?value:p.default]))})));
}
export function nativeButtonPreview(c:Contract):NativeButtonPreview|undefined {
 if(!c.states?.length){if(c.bindings.figma.statePreviews)return fail('empty state preview');return;}
 if(!c.bindings.figma.statePreviews)return fail('states require drawn previews');
 const substituted=[...new Set([...statePreviewSubstProps(c),...walkAnatomy(c).flatMap(({part})=>(part.statesByProp??[]).map(table=>table.prop))])];
 if(substituted.length>1)return fail('preview primary axis');
 const all=axes(c.props),rows=c.bindings.figma.statePreviewRows;
 const varying=rows?all.filter(p=>new Set(rows.map(r=>r.props[p.name])).size>1):[];
 if(varying.length>1)return fail('preview primary axis');
 const primary=varying[0]??all.find(p=>substituted.includes(p.name))??all[0],preview={states:[...c.states],primary:primary?.bindings.figma.property??null};
 if(substituted.length&&primary?.name!==substituted[0])return fail('state dependency outside preview axis');
 nativeButtonPreviewDescriptor(c.props,preview);
 if(c.bindings.figma.statePreviewRows&&!rowsEqual(c.bindings.figma.statePreviewRows,previewRows(c.props,preview)))return fail('unsupported explicit preview rows');
 return preview;
}
export function assertNativeButtonPreview(set:DumpSet,props:Contract['props'],preview?:NativeButtonPreview){
 if(!preview){if(set.statePreviewAxis!==undefined)return fail('undeclared state preview');return;}
 const expected=nativeButtonPreviewDescriptor(props,preview),actual=set.statePreviewAxis as any;
 if(!exact(actual,['axis','default','states','primary','pinned',...Object.hasOwn(actual??{},'rows')?['rows']:[]]))return fail('state preview descriptor');
 const {rows,...descriptor}=actual;
 // Explicit rows carry the observed domain even when importing paint by value
 // removes the substituted token that originally selected the primary hint.
 const hint=rows===undefined?expected:nativeButtonPreviewDescriptor(props,{...preview,primary:actual.primary});
 if(!same(descriptor,hint))return fail('state preview descriptor');
 if(rows!==undefined){
  const expectedRows=previewRows(props,preview).map(row=>Object.fromEntries([['State',statePreviewLabel(row.state)],...axes(props).map(p=>[p.bindings.figma.property!,label(p,row.props[p.name])])]));
  if(!Array.isArray(rows)||!rowsEqual(rows,expectedRows))return fail('state preview rows');
 }
 if(validateExactVariantProjection(set).status!=='source-matrix-verified')return fail('state preview matrix');
}
