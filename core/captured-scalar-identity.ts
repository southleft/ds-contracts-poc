/** Opt-in import names for separate native alias graphs. Never merge identities. */
import {instancePaintIdentityView} from './instance-paint-identity.js';
import {canonicalJson} from './contract-provenance.js';
import {capturedVariableConsumers} from './captured-aliases.js';
import {isDumpSet} from '../extract/figma/types.js';
import {treeFromEntries,type CapturedTokenLayer} from './captured-tokens.js';
export type ScalarIdentityName = {id:string; name:string; allocatedName:string; identity:Record<string,string>};
const fail=(why:string):never=>{throw Error('captured-scalar-identity-invalid:'+why);};
const object=(v:unknown):v is Record<string,any>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function scalarIdentityView(source:Record<string,unknown>, conventions:readonly string[] = []) {
  const names:ScalarIdentityName[]=[];
  const numeric=conventions.includes('captured-scalar-identity-paths'),colors=conventions.includes('captured-color-identity-paths');if(!numeric&&!colors)return {dump:source,names};
  if(colors)source=instancePaintIdentityView(source);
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
  if(colors&&[...contexts.values()].some(values=>values.size!==1))fail('same-id-context');
  if(colors){const selected=new Map<string,string>();for(const r of rows.values()){if(!['COLOR','FLOAT'].includes(r.resolvedType))continue;
    if(!['collectionId','modeId','modeName'].every(k=>typeof r[k]==='string'&&r[k]))fail('selected-context');
    const mode=canonicalJson({modeId:r.modeId,modeName:r.modeName});if(selected.has(r.collectionId)&&selected.get(r.collectionId)!==mode)fail('collection-context');selected.set(r.collectionId,mode);
  }}
  if(!duplicate.size)return {dump:source,names};
  if(source._variables!==undefined&&!object(source._variables))fail('table');
  const table=(source._variables??{}) as Record<string,any>, occupied=new Set([...claims.keys(),...Object.keys(table)]);
  const expectedTables=new Map<string,any>();
  for(const name of [...duplicate].sort()){
    const group=[...claims.get(name)!].sort().map(id=>rows.get(id));
    if(group.some(r=>contexts.get(r.id)!.size!==1))fail('same-id-context:'+name);
    const type=group[0].resolvedType,color=colors&&type==='COLOR';
    if(group.some(r=>r.resolvedType!==type||!graph.has(r.id)||!(color?object(r.value)&&canonicalJson(r.value)===canonicalJson(group[0].value):numeric&&type==='FLOAT'&&Number.isFinite(r.value)&&r.value===group[0].value)))fail('numeric-alias-context:'+name);
    const rgba=group[0].value,channels=color?[rgba.r,rgba.g,rgba.b,rgba.a??1]:[];
    if(color&&channels.some(v=>!Number.isFinite(v)||v<0||v>1))fail('color-context:'+name);
    const hex=channels.map(v=>Math.round(v*255).toString(16).padStart(2,'0')),expected=color?'#'+hex.slice(0,hex[3]==='ff'?3:4).join(''):rgba;
    expectedTables.set(name,{type,value:expected});
    if(table[name]&&(table[name].type!==type||table[name].value!==expected||table[name].modes&&Object.values(table[name].modes).some(v=>v!==expected)))fail('table-context:'+name);
    for(const r of group){
      const suffix=Array.from(r.id as string,c=>c.codePointAt(0)!.toString(16).padStart(6,'0')).join('');
      const allocatedName=name+'-native-id-'+suffix;
      if(occupied.has(allocatedName))fail('allocated-name-collision');occupied.add(allocatedName);names.push({id:r.id,name,allocatedName,
        identity:{variableId:r.id,collectionId:r.collectionId,modeId:r.modeId,modeName:r.modeName,scope:'selected-mode',tier:'unspecified'}});
    }
  }
  const allocated=new Map(names.map(n=>[n.id,n.allocatedName])),dump=structuredClone(source) as Record<string,any>;
  dump._variables={...table};
  for(const n of names)dump._variables[n.allocatedName]=structuredClone(table[n.name]??expectedTables.get(n.name));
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
    if(colors){
      const paint=(holder:any,key:string)=>{const name=holder?.[key];if(!duplicate.has(name))return;
        const consumers=Object.values(v.variableConsumers??{}).filter((c:any)=>c.name===name) as any[];
        if(consumers.length!==1||consumers[0].resolvedType!=='COLOR')fail('color-consumer:'+key);rewrite(holder,key);
      };paint(v.fill,'var');paint(v.stroke,'var');paint(v.text,'fillVar');
      const hint=v.instancePrimaryFill,w=v.instancePrimaryFillBinding;if(duplicate.has(hint?.var)){
        if(!w?.variableConsumers||!allocated.has(w.variableId))fail('instance-paint-witness');hint.var=allocated.get(w.variableId);
      }
      if(duplicate.has(v.var)||duplicate.has(v.fillVar))fail('unsupported-color-field');
    }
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
