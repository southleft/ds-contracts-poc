/** Invert an explicitly owned pinned outline; paint and geometry come from the capture. */
import {statePreviewLabel,type Contract} from '../scripts/contract-schema.js';
import type {DumpSet} from '../extract/figma/types.js';
import {qualifySolidFillColorBinding} from '../packages/schema/src/solid-fill-binding.js';
import {scalarAliases} from './captured-scalar-aliases.js';
import {canonicalJson} from './contract-provenance.js';
import {emptySourcePaintStack,emptySourceStrokePattern} from './figma-source-paint-evidence.js';
export function nativeOutline(set:DumpSet,states:Contract['states']|undefined):{set:DumpSet;offset:number}|undefined {
 const marker=(set.semantics as any)?.nativeOutline;if(marker===undefined)return;
 const require=(ok:unknown,why:string)=>{if(!ok)throw Error('FIGMA_NATIVE_OUTLINE_INVALID:'+why);};
 require(marker&&Object.keys(marker).join()==='version'&&marker.version===1&&states?.includes('focus-visible'),'owner declaration');
 const next=structuredClone(set),offsets:number[]=[];
 for(const root of next.variants){
  const found=root.children?.filter(n=>n.name==='__ds_outline__')??[],focus=root.variantProperties?.[next.statePreviewAxis!.axis]===statePreviewLabel('focus-visible');
  require(found.length===(focus?1:0),'decoration inventory');if(!focus)continue;
  const n:any=found[0],g=n.localGeometry,a=n.abs,w=root.bbox?.width,h=root.bbox?.height,radius=root.cornerRadius??0;
  require(!root.clipsContent&&(root as any).cornerRadii===undefined&&Number.isFinite(radius)&&radius>=0&&n.cornerRadii===undefined,'unclipped uniform root');
  require(root.layout&&['HORIZONTAL','VERTICAL'].includes(root.layout.mode)&&Number.isFinite(w)&&Number.isFinite(h)&&w!>0&&h!>0&&!root.stroke,'unbordered layout root');
  require(root.sourceStrokeStack!==undefined&&emptySourcePaintStack(root.sourceStrokeStack)&&emptySourceStrokePattern(root.sourceStrokePattern)&&root.strokeWeights===undefined,'empty root stroke evidence');
  require([root,n].every((x:any)=>!x.cornerSmoothing&&[undefined,'NORMAL','PASS_THROUGH'].includes(x.blendMode)),'unmodified geometry and blend');
  require([root,n].every((x:any)=>x.nativeOutlineGeometry?.nodeId===x.nodeId&&x.nativeOutlineGeometry.cornerSmoothing===0&&['NORMAL','PASS_THROUGH'].includes(x.nativeOutlineGeometry.blendMode)),'observed corner and blend');
  require(n.type==='FRAME'&&!n.hidden&&(n.opacity??1)===1&&!n.effects?.length&&!n.children?.length&&!n.clipsContent&&!n.mask&&!n.gradient&&!n.imageFill&&!n.imagePaints?.length,'decoration structure');
  require(!n.fill&&n.sourceEmptyFill===true&&n.sourceFillStack!==undefined&&emptySourcePaintStack(n.sourceFillStack)&&n.strokeWeights===undefined,'transparent fill and uniform stroke');
  require(n.sourceStrokeStack?.complete&&n.sourceStrokeStack.paints.length===1&&n.sourceStrokePattern?.complete&&n.sourceStrokePattern.dashes.length===0,'one solid stroke');
  const p=n.sourceStrokeStack.paints[0].paint,alias=p.boundVariables?.color;
  require(p.type==='SOLID'&&p.visible!==false&&(p.opacity??1)===1&&(p.blendMode??'NORMAL')==='NORMAL'&&[p.color?.r,p.color?.g,p.color?.b].every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1),'opaque paint');
  require((p.color.a??1)===1&&Object.keys(p.boundVariables??{}).every(k=>k==='color'),'opaque color binding');
  require(n.stroke&&(n.stroke.alpha??1)===1&&Object.keys(n.stroke).every(k=>[alias?'var':'hex','alpha'].includes(k)),'lowered stroke agrees');
  if(alias){require(alias.type==='VARIABLE_ALIAS'&&typeof alias.id==='string'&&n.variableConsumers?.[alias.id]?.name===n.stroke?.var,'paint identity');qualifySolidFillColorBinding({variableId:alias.id,paint:{color:{r:p.color.r,g:p.color.g,b:p.color.b},opacity:1,blendMode:'NORMAL'}},n.variableConsumers);}
  else require(n.stroke?.hex===[p.color.r,p.color.g,p.color.b].map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join(''),'paint identity');
  require(n.strokeAlign==='OUTSIDE'&&Number.isFinite(n.strokeWeight)&&n.strokeWeight>0&&a?.constraints.horizontal==='STRETCH'&&a.constraints.vertical==='STRETCH','pinned outside stroke');
  const fields=['strokeWeight','strokeTopWeight','strokeRightWeight','strokeBottomWeight','strokeLeftWeight'],bound=n.bound??{},sides=fields.slice(1).map(k=>bound[k]);
  require(Object.keys(bound).every(k=>fields.includes(k))&&(!sides.some(Boolean)||sides.every(v=>v===sides[0]&&typeof v==='string')),'uniform width binding');
  const widthToken=bound.strokeWeight??sides[0];if(widthToken){
   const matches=Object.entries(n.variableConsumers??{}).filter(([,v]:any)=>v.name===widthToken) as Array<[string,any]>,v=matches[0]?.[1];
   require((!bound.strokeWeight||!sides[0]||bound.strokeWeight===sides[0])&&matches.length===1&&v.resolvedType==='FLOAT'&&v.value===n.strokeWeight&&['collectionId','modeId','modeName'].every(k=>typeof v[k]==='string'&&v[k]),'width identity');
   if(typeof v.selectedValue==='number')require(v.selectedValue===v.value&&!v.aliasChain?.length,'width literal');else {require(v.selectedValue?.type==='VARIABLE_ALIAS'&&typeof v.selectedValue.id==='string'&&Object.keys(v.selectedValue).sort().join()==='id,type','width alias');scalarAliases({outline:{...next,variants:[root]}},s=>s.replaceAll('/','.'),matches);}
  }
  for(const[id,v]of Object.entries(n.variableConsumers??{}))require(!root.variableConsumers?.[id]||canonicalJson(root.variableConsumers[id])===canonicalJson(v),'conflicting consumer identity');
  const offset=-a.x;require(Number.isFinite(offset)&&offset>=0&&a.y===-offset&&a.right===-offset&&a.bottom===-offset&&Math.abs(a.width-w!-2*offset)<1e-4&&Math.abs(a.height-h!-2*offset)<1e-4,'layout-preserving edges');
  require(g?.nodeId===n.nodeId&&g.parentId===root.nodeId&&JSON.stringify(g.transform)===JSON.stringify([[1,0,-offset],[0,1,-offset]])&&g.localSize.width===a.width&&g.localSize.height===a.height&&g.parentSize.width===w&&g.parentSize.height===h&&(n.cornerRadius??0)===radius+offset,'concentric geometry');
  offsets.push(offset);root.children=root.children!.filter(c=>c!==n);
  Object.assign(root,{stroke:n.stroke,strokeWeight:n.strokeWeight,strokeAlign:'OUTSIDE',strokesIncludedInLayout:false,bound:{...root.bound,...bound},sourceStrokeStack:n.sourceStrokeStack,sourceStrokePattern:n.sourceStrokePattern,variableConsumers:{...root.variableConsumers,...n.variableConsumers}});
 }
 require(offsets.length>0&&new Set(offsets).size===1,'uniform observed offset');return{set:next,offset:offsets[0]};
}
