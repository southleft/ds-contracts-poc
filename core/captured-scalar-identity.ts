/** Opt-in import names for separate native numeric alias graphs. Never merge identities. */
import {canonicalJson} from './contract-provenance.js';
import {capturedVariableConsumers} from './captured-aliases.js';
import {isDumpSet} from '../extract/figma/types.js';
import {treeFromEntries,type CapturedTokenLayer} from './captured-tokens.js';
export type ScalarIdentityName = {id:string; name:string; allocatedName:string; identity:Record<string,string>};
const fail=(why:string):never=>{throw Error('captured-scalar-identity-invalid:'+why);};
const object=(v:unknown):v is Record<string,any>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function scalarIdentityView(source:Record<string,unknown>, conventions:readonly string[] = []) {
  const names:ScalarIdentityName[]=[];
  if(!conventions.includes('captured-scalar-identity-paths'))return {dump:source,names};
  const rows=new Map<string,any>(), contexts=new Map<string,Set<string>>(), claims=new Map<string,Set<string>>(), graph=new Set<string>();
  for(const [id,c] of Object.values(source).filter(isDumpSet).flatMap(capturedVariableConsumers)) {
    if(!object(c)||Object.hasOwn(c,'id')||c.aliasChain!==undefined&&!Array.isArray(c.aliasChain))fail('consumer');
    const chain=[{...c,id},...(c.aliasChain??[])];
    if(c.aliasChain?.length)for(const r of chain)graph.add(r.id);
    for(const raw of chain){
      if(!object(raw)||typeof raw.id!=='string'||!raw.id||typeof raw.name!=='string'||!raw.name)fail('identity');
      const {aliasChain:_chain,...r}=raw as Record<string,any>,values=contexts.get(r.id)??new Set();values.add(canonicalJson(r));contexts.set(r.id,values);
      rows.set(r.id,r);const ids=claims.get(r.name)??new Set();ids.add(r.id);claims.set(r.name,ids);
    }
  }
  const duplicate=new Set([...claims].filter(([,ids])=>ids.size>1).map(([name])=>name));
  if(!duplicate.size)return {dump:source,names};
  if(source._variables!==undefined&&!object(source._variables))fail('table');
  const table=(source._variables??{}) as Record<string,any>, occupied=new Set([...claims.keys(),...Object.keys(table)]);
  for(const name of [...duplicate].sort()){
    const group=[...claims.get(name)!].sort().map(id=>rows.get(id));
    if(group.some(r=>contexts.get(r.id)!.size!==1))fail('same-id-context:'+name);
    if(group.some(r=>r.resolvedType!=='FLOAT'||!graph.has(r.id)||!Number.isFinite(r.value)||r.value!==group[0].value))fail('numeric-alias-context:'+name);
    if(table[name]&&(table[name].type!=='FLOAT'||table[name].value!==group[0].value||
      table[name].modes&&Object.values(table[name].modes).some(v=>v!==group[0].value)))fail('table-context:'+name);
    for(const r of group){
      const suffix=Array.from(r.id as string,c=>c.codePointAt(0)!.toString(16).padStart(6,'0')).join('');
      const allocatedName=name+'-native-id-'+suffix;
      if(occupied.has(allocatedName))fail('allocated-name-collision');occupied.add(allocatedName);names.push({id:r.id,name,allocatedName,
        identity:{variableId:r.id,collectionId:r.collectionId,modeId:r.modeId,modeName:r.modeName,scope:'selected-mode',tier:'unspecified'}});
    }
  }
  const allocated=new Map(names.map(n=>[n.id,n.allocatedName])),dump=structuredClone(source) as Record<string,any>;
  dump._variables={...table};
  for(const n of names)dump._variables[n.allocatedName]=structuredClone(table[n.name]??{type:'FLOAT',value:rows.get(n.id).value});
  for(const name of duplicate)delete dump._variables[name];
  const walk=(v:any)=>{
    if(Array.isArray(v)){v.forEach(walk);return;}if(!object(v))return;
    const local=new Map<string,string>();
    for(const [id,c]of Object.entries(v.variableConsumers??{}) as [string,any][]){
      if(!duplicate.has(c.name))continue;
      if(local.has(c.name)||!allocated.has(id))fail('ambiguous-consumer:'+c.name);local.set(c.name,allocated.get(id)!);
    }
    const rewrite=(holder:any,key:string)=>{const name=holder?.[key];if(!duplicate.has(name))return;
      if(!local.has(name))fail('unobserved-field:'+key);holder[key]=local.get(name);};
    for(const key of Object.keys(v.bound??{}))rewrite(v.bound,key);
    for(const key of ['fontSizeVar','fontWeightVar','lineHeightVar'])rewrite(v.text,key);
    for(const [id,c]of Object.entries(v.variableConsumers??{}) as [string,any][]){
      if(allocated.has(id))c.name=allocated.get(id);
      for(const r of c.aliasChain??[])if(allocated.has(r.id))r.name=allocated.get(r.id);
    }
    for(const [key,child]of Object.entries(v))if(key!=='variableConsumers')walk(child);
  };Object.values(dump).filter(isDumpSet).forEach(walk);
  return {dump,names};
}

/** Annotate only this validated capture layer, before it joins any user or prior tokens. */
export function originalScalarNames(layer:CapturedTokenLayer|null,names:ScalarIdentityName[]):CapturedTokenLayer|null {
  if(!names.length)return layer;if(!layer)return fail('missing-layer');
  const matched=new Set<string>(),entries=layer.entries.map(e=>{
    const n=names.find(n=>n.allocatedName===e.name);if(!n)return e;
    if(matched.has(n.id)||e.path!==layer.variablePaths.get(n.allocatedName)||canonicalJson(e.source)!==canonicalJson(n.identity)||e.modes)fail('allocated-row');
    matched.add(n.id);return {...e,source:{...e.source!,originalName:n.name}};
  });if(matched.size!==names.length)fail('missing-allocated-row');
  return {...layer,entries,tree:treeFromEntries(entries)};
}
