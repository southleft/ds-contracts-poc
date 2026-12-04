// Explicit source inputs accompany measured paint; behavior equivalence needs runtime proof.
import assert from 'node:assert/strict';
import {walkAnatomy,statePreviewLabel} from '../../../../scripts/contract-schema.ts';
import {nativeButtonStamp} from '../../../../core/figma-native-button.ts';
import {nativeDisabledDrawing} from '../../../../core/figma-native-button-drawing.ts';
import {nativeButtonPreviewDescriptor} from '../../../../core/figma-native-button-previews.ts';
import {canonical,values} from './surface.mjs';
export function authoredButton(component,contract,appearance,{captured=false}={}){
 if(contract.semantics.element!=='button')return;
 const require=(ok,why)=>assert(ok,'authored-behavior-invalid: '+why),same=(a,b)=>canonical(a)===canonical(b);
 require(component.behavior?.source.export===contract.bindings.code.anchors.export,'public export');
 const stamp=nativeButtonStamp(nativeDisabledDrawing(contract)),label=(p,v)=>p.bindings.figma.values?.[String(v)]??String(v),domain=p=>p.type==='boolean'?[false,true]:p.type.enum;
 const result={semantics:{element:'button',nativeButton:stamp},propNames:{},propertyDefinitions:{}};
 for(const p of stamp.props){const name=p.bindings.figma.property;result.propNames[name]=p.name;result.propertyDefinitions[name]=p.type==='text'?{type:'TEXT',defaultValue:p.default}:{type:'VARIANT',defaultValue:label(p,p.default),variantOptions:domain(p).map(v=>label(p,v)).sort()};}
 if(stamp.preview){result.statePreviewAxis=nativeButtonPreviewDescriptor(stamp.props,stamp.preview);result.propertyDefinitions.State={type:'VARIANT',defaultValue:'Default',variantOptions:['Default',...result.statePreviewAxis.states].sort()};}
 if(stamp.preview?.states.includes('focus-visible'))result.semantics.nativeOutline={version:1};
 if(!appearance)return result;
 const {axes,props,parts,variants}=appearance,inputs=stamp.props.filter(p=>p.type!=='text'),texts=stamp.props.filter(p=>p.type==='text'),capsule=component.authoredBehavior;
 require(same(appearance.preview,result.statePreviewAxis),'state preview domain');
 require(axes.length===inputs.length&&props.length===texts.length,'property inventory');
 require(parts.root?.kind==='frame'&&!parts.root.parent&&(parts.root.element??parts.root.code?.element)==='button','root host');
 const tree=walkAnatomy(contract);require(new Set(tree.map(x=>x.path.at(-1))).size===tree.length,'ambiguous flat part identity');require(tree.length===Object.keys(parts).length,'part inventory');
 for(const {path,part}of tree){const id=path.at(-1),p=parts[id];require(p&&(path.length===1?!p.parent:p.parent===path.at(-2)),'part parent: '+id);require(p.kind===(part.content?'text':'frame'),'part kind: '+id);
  if(part.content)require(p.binds?.text===stamp.props.find(q=>q.bindings.code.prop===part.content.prop)?.bindings.figma.property,'text owner: '+id);
  const gate=part.visibleWhen,prop=gate&&stamp.props.find(p=>p.name===gate.prop);const conditions=gate?[{[prop.bindings.figma.property]:label(prop,gate.equals??true)}]:undefined;
  // Capture retains the part declaration. Captured hidden templates are checked below.
  if(!captured)require(same(p.presentWhen,conditions),'part presence: '+id);
  if(part.animation)require(captured||p.sampleSpin===true,'animation sampling: '+id);
  for(const row of variants)if(captured){const observed=values(p,row.axes);require(observed.visible?.value===(!gate||row.axes[prop.bindings.figma.property]===label(prop,gate.equals??true)),'observed presence: '+id);}
 }
 const nativeAxes=inputs.map(p=>p.bindings.figma.property),withState=Boolean(stamp.preview),actualRows=new Set();
 for(const p of inputs){const name=p.bindings.figma.property,a=axes.filter(a=>a.name===name);require(a.length===1&&a[0].prop===p.bindings.code.prop&&same(a[0].default,p.default),'axis identity: '+name);require(same(a[0].values,domain(p).map(v=>({figma:label(p,v),code:v}))),'axis domain: '+name);require(variants[0].axes[name]===label(p,p.default),'first variant defaults');}
 for(const row of variants){require(same(Object.keys(row.axes).sort(),[...nativeAxes,...withState?['State']:[]].sort()),'variant axis inventory');const actual={...capsule.captureProps,...row.props};require(Object.keys(actual).every(k=>stamp.props.some(p=>p.bindings.code.prop===k)),'undeclared input');
  for(const p of inputs){const expected=domain(p).find(v=>label(p,v)===row.axes[p.bindings.figma.property]);require(expected!==undefined&&same(actual[p.bindings.code.prop]===undefined?p.default:actual[p.bindings.code.prop],expected),'variant input: '+p.name);}
  for(const p of texts)require((actual[p.bindings.code.prop]===undefined?p.default:actual[p.bindings.code.prop])===p.default,'text input: '+p.name);
  const key=canonical(row.axes);require(!actualRows.has(key),'duplicate variant axes');actualRows.add(key);
  const state=withState?row.axes.State:'Default';require(row.captureState===(state==='Default'?undefined:stamp.preview.states.find(s=>statePreviewLabel(s)===state)),'state trigger');
 }
 let base=[{}];for(const p of inputs)base=base.flatMap(row=>domain(p).map(v=>({...row,[p.bindings.figma.property]:label(p,v)})));
 const expectedRows=base.map(row=>({...row,...withState?{State:'Default'}:{}}));
 if(withState){const d=result.statePreviewAxis,primary=inputs.find(p=>p.bindings.figma.property===d.primary);for(const state of d.states)for(const value of primary?domain(primary):[null])expectedRows.push({...d.pinned,...primary?{[d.primary]:label(primary,value)}:{},State:state});}
 require(same([...actualRows].sort(),expectedRows.map(canonical).sort()),'exact input and preview coverage');
 for(const p of texts){const name=p.bindings.figma.property,q=props.filter(q=>q.name===name);require(q.length===1&&q[0].figma===name&&q[0].prop===p.bindings.code.prop&&q[0].type==='text'&&q[0].default===p.default,'text identity: '+name);const bound=Object.entries(parts).filter(([,part])=>part.binds?.text===name);require(bound.length===1&&bound[0][1].kind==='text','text binding: '+name);if(bound[0][1].styles)require(variants.every(row=>values(bound[0][1],row.axes).text?.value===p.default),'observed text: '+name);}
 require(Object.values(component.instances??{}).every(i=>i.replaceable===false),'replaceable dependency');return result;
}
