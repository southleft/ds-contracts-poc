import type {DumpNode,DumpSet,DumpHostOverride} from '../extract/figma/types.js';
import {walkAnatomy,SolidFillCompositionSchema,type Contract,type Part} from '../scripts/contract-schema.js';
import {canonicalJson,revisionOf} from './contract-provenance.js';
import {nativeStrokedPathGeometryMatches} from './native-stroked-path.js';
import {scalarAliases} from './captured-scalar-aliases.js';
import {foldVariablePath,type CapturedTokenEntry} from './captured-tokens.js';
import {qualifySolidFillColorBinding} from '../extract/figma/solid-fill-binding.js';
import type {DrawingInkOwner,DrawingInkContext} from './nested-drawing-ink.js';

/** A binding is carried only from its exact consuming-mode value and graph. */
function strokeWeightInput(n:Pick<DumpNode,'sourceStrokeWeightBinding'|'variableConsumers'|'strokeWeight'|'bound'>,entries?:ReadonlyMap<string,CapturedTokenEntry>){
 const id=n.sourceStrokeWeightBinding;if(!id){if(n.bound?.strokeWeight)throw Error('native-stroke-group-weight-invalid');return;}
 const c=n.variableConsumers?.[id],e=c&&entries?.get(c.name),path=c&&foldVariablePath(c.name).path;
 if(!c||c.name!==n.bound?.strokeWeight||c.resolvedType!=='FLOAT'||c.value!==n.strokeWeight||!Number.isFinite(c.value)||
    !c.collectionId||!c.modeId||!c.modeName||!e?.source||e.path!==path||e.type!=='dimension'||e.value!==String(c.value)+'px')throw Error('native-stroke-group-weight-invalid');
 if(typeof c.selectedValue==='number'){if(c.selectedValue!==c.value||c.aliasChain?.length)throw Error('native-stroke-group-weight-invalid');}
 else {const projected=scalarAliases({group:{setName:'group',variants:[{name:'stroke',type:'VECTOR',...n}]}},name=>foldVariablePath(name).path,[[id,c]]).find(r=>r.source?.variableId===id);
  if(!projected||canonicalJson(projected.source)!==canonicalJson(e.source)||projected.reference!==e.reference)throw Error('native-stroke-group-weight-invalid');}
 if(e.source&&(e.source.variableId!==id||e.source.collectionId!==c.collectionId||e.source.modeId!==c.modeId||e.source.modeName!==c.modeName))throw Error('native-stroke-group-weight-invalid');
 return '{'+path+'}';
}
/** All original paths remain separate. Only a shared, observed paint input is promoted. */
export function promoteStrokeGroup(root:Part,set:DumpSet,owners:ReadonlyMap<string,ReadonlySet<object>>|undefined,fresh:readonly {ref:string;value:string}[] = [],entries?:ReadonlyMap<string,CapturedTokenEntry>):DrawingInkOwner[]|undefined{
 const source=set.variants[0], nodes=source?.children, parts=Object.values(root.parts??{});
 if(set.type!=='COMPONENT'||set.variants.length!==1||!set.nodeId||source.nodeId!==set.nodeId||!owners||
    !nodes||nodes.length<2||nodes.length>64||parts.length!==nodes.length||root.tokens?.color||root.literals?.color||root.declared?.color||root.tokens?.['stroke-width']||root.literals?.['stroke-width']||root.declared?.['stroke-width'])return;
 const rows=nodes.map((n,i)=>({n,p:parts[i]}));
 const unboundPaint=(n:typeof nodes[number])=>{
  const paints=n.sourceStrokeStack?.paints.map(r=>r.paint).filter(p=>!(p&&typeof p==='object'&&'visible'in p&&p.visible===false));
  const raw=paints?.[0],p=raw&&typeof raw==='object'?raw as Record<string,unknown>:undefined;
  const parsed=SolidFillCompositionSchema.safeParse(p&&{color:p.color,opacity:p.opacity,blendMode:p.blendMode});
  return paints?.length===1&&p?.type==='SOLID'&&p.opacity===1&&p.blendMode==='NORMAL'&&p.boundVariables&&typeof p.boundVariables==='object'&&!Array.isArray(p.boundVariables)&&Object.keys(p.boundVariables).length===0&&parsed.success&&[parsed.data.color.r,parsed.data.color.g,parsed.data.color.b].map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('')===n.stroke?.hex?.toLowerCase()&&(n.stroke?.alpha??1)===1;
 };
 const defaults=(n:typeof nodes[number],p:Part)=>{
  if(n.sourceUnboundStroke===true)return unboundPaint(n)&&fresh.some(e=>e.ref===p.tokens?.['border-color']&&e.value==='#'+n.stroke?.hex?.toLowerCase())&&fresh.some(e=>e.ref===p.tokens?.['border-width']&&e.value===String(n.strokeWeight)+'px');
  const raw=n.sourceStrokeStack?.paints[0]?.paint as {boundVariables?:{color?:{id?:string}};color?:unknown;opacity?:number;blendMode?:string},id=raw?.boundVariables?.color?.id,c=id&&n.variableConsumers?.[id];
  if(n.sourceStrokeStack?.paints.length!==1||!id||!c||entries?.get(c.name)?.source?.variableId!==id||n.stroke?.var!==c.name||p.tokens?.['border-color']!=='{'+foldVariablePath(c.name).path+'}'||p.tokens?.['border-width']!==strokeWeightInput(n,entries))return false;
  qualifySolidFillColorBinding({variableId:id,paint:SolidFillCompositionSchema.parse({color:raw.color,opacity:raw.opacity,blendMode:raw.blendMode})},n.variableConsumers);
  return rows.every(r=>r.p.tokens?.['border-color']===p.tokens?.['border-color']&&r.p.tokens?.['border-width']===p.tokens?.['border-width']&&r.n.sourceStrokeWeightBinding===n.sourceStrokeWeightBinding);
 };
 if(rows.some(({n,p})=>!n.nodeId||!n.sourceStrokeStack?.complete||!defaults(n,p)||n.type!=='VECTOR'||n.hidden||n.children?.length||owners.get(n.nodeId)?.size!==1||!owners.get(n.nodeId)?.has(p)||
    p.shape?.kind!=='stroked-path'||p.shape.strokePath?.constraints||!p.tokens?.['border-color']||!p.tokens?.['border-width']||
    Object.keys(p).some(k=>!['shape','tokens','literals','declared'].includes(k))||
    Object.keys(p.tokens).some(k=>!['border-color','border-width'].includes(k))||Object.keys(p.literals??{}).length||
    Object.keys(p.declared??{}).some(k=>k!=='position')||
    canonicalJson(n.stroke)!==canonicalJson(nodes[0].stroke)||n.strokeWeight!==nodes[0].strokeWeight||
    canonicalJson(n.sourceStrokeStack)!==canonicalJson(nodes[0].sourceStrokeStack)))return;
 const anatomy=walkAnatomy({anatomy:{root}} as unknown as Contract), result=rows.map(({n,p},i)=>({nodeId:n.nodeId!,childPath:[i],partPath:anatomy.find(r=>r.part===p)!.path}));
 (root.tokens??={}).color=parts[0].tokens!['border-color'];root.tokens['stroke-width']=parts[0].tokens!['border-width'];
 for(const p of parts){delete p.tokens!['border-color'];delete p.tokens!['border-width'];p.literals={'border-color':'currentColor','border-width':'inherit'};}
 root.overridable=[...new Set([...(root.overridable??[]),'color','stroke-width'])];return result;
}

export function strokeGroupInput(node:DumpNode,child:Contract,context:(DrawingInkContext&{drawingStrokes?:DrawingInkOwner[]})|undefined,fileKey:string|null|undefined,
 qualify:(h:DumpHostOverride)=>DumpNode['stroke'],entries?:ReadonlyMap<string,CapturedTokenEntry>){
 const owners=context?.drawingStrokes, census=node.instanceStrokeGroup, anchor=child.bindings.figma.anchors;
 if(!owners)return;
 if(!census||!Array.isArray(census.children)||!fileKey||!context.sourceKey||!context.sourceNodeId||!anchor.componentSetKey||context.sourceFileKey!==fileKey||anchor.fileKey!==fileKey||context.contractRevision!==revisionOf(child)||
    context.sourceKey!==anchor.componentSetKey||context.sourceNodeId!==anchor.nodeId||node.instanceKey!==context.sourceKey||
    !node.nodeId||census.nodeId!==node.nodeId||census.mainId!==anchor.nodeId||node.instanceGeometry?.componentId!==anchor.nodeId||node.instanceGeometry.nodeId!==node.nodeId||
    census.children.length!==owners.length||owners.length<2||new Set(owners.map(o=>o.nodeId)).size!==owners.length)throw Error('native-stroke-group-invalid');
 const transform=node.instanceGeometry?.transform;
 if(!transform||transform[0][0]!==1||transform[0][1]!==0||transform[1][0]!==0||transform[1][1]!==1||!node.instanceGeometry?.localSize||
    node.bbox?.width!==node.instanceGeometry.localSize.width||node.bbox?.height!==node.instanceGeometry.localSize.height)throw Error('native-stroke-group-viewport-invalid');
 const anatomy=walkAnatomy(child), viewport=anatomy.find(p=>canonicalJson(p.path)===canonicalJson(owners[0].partPath))?.part.shape?.strokePath?.viewport, values=census.children.map((r,i)=>{
  const owner=owners[i],t=r?.target,part=anatomy.find(p=>canonicalJson(p.path)===canonicalJson(owner.partPath))?.part;
  if(!r||!t||!viewport||(r.weightUnbound!==true&&!r.sourceStrokeWeightBinding)||r.weightUnbound===true&&!!r.sourceStrokeWeightBinding||!part?.shape||part.shape.kind!=='stroked-path'||part.literals?.['border-color']!=='currentColor'||part.literals?.['border-width']!=='inherit'||
     t.nodeId!==`I${node.nodeId};${owner.nodeId}`||t.instanceId!==node.nodeId||t.componentId!==anchor.nodeId||!Array.isArray(t.instancePath)||t.instancePath.length||
     canonicalJson(t.childPath)!==canonicalJson(owner.childPath)||!nativeStrokedPathGeometryMatches(part.shape,r.shape)||
     r.shape.strokePath?.viewport.width!==node.instanceGeometry!.localSize.width||r.shape.strokePath?.viewport.height!==node.instanceGeometry!.localSize.height||
     part.shape.strokePath!.viewport.width!==viewport.width||
     part.shape.strokePath!.viewport.height!==viewport.height||
     !Number.isFinite(r.strokeWeight)||r.strokeWeight<=0)throw Error('native-stroke-group-invalid');
  const binding=r.sourceNormalStrokeComposition&&'paint'in r.sourceNormalStrokeComposition?r.sourceNormalStrokeComposition.variableId:undefined;
  if(!!binding!==!!r.stroke.var)throw Error('native-stroke-group-paint-invalid');
  const paint=qualify({path:'',fields:[],stroke:r.stroke,sourceNormalStrokeComposition:r.sourceNormalStrokeComposition,variableConsumers:r.variableConsumers});
  const normal=r.sourceNormalStrokeComposition,observed=SolidFillCompositionSchema.parse(normal&&'paint'in normal?normal.paint:undefined);
  const hex=[observed.color.r,observed.color.g,observed.color.b].map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');
  if(!paint?.hex||binding&&paint.var!==r.stroke.var||paint.hex.toLowerCase()!==hex||(paint.alpha??1)!==observed.opacity||observed.blendMode!=='NORMAL')throw Error('native-stroke-group-paint-invalid');
  return {paint,weight:strokeWeightInput(r,entries)??r.strokeWeight,weightBinding:r.sourceStrokeWeightBinding,binding:('paint'in r.sourceNormalStrokeComposition?r.sourceNormalStrokeComposition.variableId:undefined)};
 });
 if(values.some(v=>canonicalJson(v)!==canonicalJson(values[0])))throw Error('native-stroke-group-mixed-paint');
 return {...values[0],viewport,sizeAllowed:child.anatomy.root?.overridable?.includes('size')===true};
}
