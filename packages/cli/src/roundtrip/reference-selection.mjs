import assert from 'node:assert/strict';
import {canonical} from './surface.mjs';

export const ownsReferences=m=>Boolean(Object.keys(m.references??{}).length||m.callerContexts&&m.profile.capture.storyOwnership==='declared-parts');

export function referenceWitness(borrowed,variantChildren,observe){
  if(!borrowed.length)return '';
  const declarations=entries=>Object.fromEntries(entries.map(([part,{member,selector,inputs,callerContext}])=>[part,{member,selector,...(callerContext?{callerContext}:{inputs})}]));
  const mapped=variantChildren&&Object.fromEntries(Object.entries(variantChildren).map(([key,children])=>[key,declarations(Object.entries(children))]));
  return `window.__dsInspectReferences=${mapped?'(key)':'()'}=>(${observe.toString()})(document.getElementById('subject'),JSON.parse(${JSON.stringify(JSON.stringify(mapped??declarations(borrowed)))})${mapped?'[key]':''},new Map([${borrowed.map(([,c],i)=>`[${JSON.stringify(c.member)},Reference${i}]`).join(',')}]),s=>document.querySelectorAll(s));`;
}

export function textReferencePart(profile,prop='children'){
  const all=profile.appearance.props??[],props=all.filter(p=>p.prop===prop&&p.type==='text');
  assert(props.length===1&&typeof props[0].name==='string'&&props[0].name,'component-reference-text-property');
  assert(all.filter(p=>p.name===props[0].name).length===1&&(prop==='children'||all.filter(p=>p.type==='text').length===1),'component-reference-text-property');
  const parts=Object.entries(profile.appearance.parts).filter(([,p])=>p.binds?.text===props[0].name);
  assert(parts.length===1&&parts[0][1].kind==='text'&&!parts[0][1].presentWhen&&parts[0][1].sizing?.length===2&&parts[0][1].sizing.every(s=>s==='hug'),'component-reference-text-shape');
  const p=parts[0][1],root=profile.appearance.parts.root;
  assert(p.textNode===true||(p.parent==='root'&&Object.keys(profile.appearance.parts).length===2&&root?.kind==='frame'&&!root.presentWhen&&root.sizing?.length===2&&root.sizing.every(s=>s==='hug')),'component-reference-text-shape');
  return parts[0][0];
}

// A finite declared parent enum is forwarded as a typed value, never evaluated.
export function referenceSelections(reference,child,parent,select){
  const variants=parent.appearance.variants,keys=variants.map(v=>v.key);
  assert(keys.length&&keys.every(k=>typeof k==='string'&&k)&&new Set(keys).size===keys.length,'component-reference-parent-variants');
  let mapped=false;
  const selected=Object.fromEntries(variants.map(v=>{
    const literal=structuredClone(reference);
    for(const [name,value]of Object.entries(literal.props??{})){
      const match=typeof value==='string'&&value.match(/^\{([^{}]+)\}$/);if(!match||name==='children'||(child.appearance.props??[]).some(p=>p.prop===name&&p.type==='text'))continue;
      const axes=(parent.appearance.axes??[]).filter(a=>a.prop===match[1]),target=(child.appearance.axes??[]).filter(a=>a.prop===name);
      assert(axes.length===1&&target.length===1,'component-reference-parent-enum-required');
      const inputs={...parent.capture.props,...v.props},axis=axes[0],choices=axis.values.filter(x=>Object.hasOwn(inputs,axis.prop)&&x.code===inputs[axis.prop]&&x.figma===v.axes[axis.name]);
      assert(axis.values.length&&new Set(axis.values.map(x=>x.code)).size===axis.values.length&&new Set(axis.values.map(x=>x.figma)).size===axis.values.length,'component-reference-parent-enum-ambiguous');
      assert(choices.length===1,'component-reference-parent-enum-unmapped');literal.props[name]=choices[0].code;mapped=true;
    }
    const selection=select(literal,child,true);if(selection.textOverride)mapped=true;return [v.key,selection];
  }));
  return mapped?{variants:selected}:{fixed:selected[keys[0]]};
}

// Fixed receipts keep their bytes. A mapped receipt has exact parent-key coverage.
export function referenceGroups(resolution,variants){
  if(!Object.hasOwn(resolution,'variantBindings')){assert(resolution.bindings&&typeof resolution.bindings==='object','component-reference-bindings');return {'*':resolution.bindings};}
  assert(!Object.hasOwn(resolution,'bindings'),'component-reference-mixed-bindings');
  const groups=resolution.variantBindings,keys=variants.map(v=>v.key);
  assert(groups&&typeof groups==='object'&&!Array.isArray(groups)&&new Set(keys).size===keys.length&&canonical(Object.keys(groups).sort())===canonical([...keys].sort()),'component-reference-variant-domain');
  const parts=Object.keys(groups[keys[0]]??{}).sort();assert(parts.length,'component-reference-empty-bindings');
  for(const group of Object.values(groups))assert(group&&typeof group==='object'&&!Array.isArray(group)&&canonical(Object.keys(group).sort())===canonical(parts),'component-reference-variant-parts');
  return groups;
}
