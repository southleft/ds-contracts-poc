import assert from 'node:assert/strict';
import {nativeDisclosureStamp,disclosureSurrogate} from '../../../../core/figma-native-disclosure.ts';
import {authoredButton} from './authored-button.mjs';
import {canonical,values} from './surface.mjs';
export function authoredDisclosure(component,contract,appearance){
 const stamp=nativeDisclosureStamp(contract);if(!stamp)return;
 const captured=appearance===component.appearance,surrogate=disclosureSurrogate(contract,stamp.trigger,stamp.content);let validation=appearance;
 if(appearance){const parts=appearance.parts,element=p=>p?.element??p?.code?.element,state=stamp.bindings.props.find(p=>p.name===stamp.event.toggles.prop),label=state.bindings.figma.values?.[stamp.event.toggles.between[1]]??stamp.event.toggles.between[1];
  assert(element(parts.root)==='div'&&element(parts[stamp.trigger])==='button'&&element(parts[stamp.content])==='div','authored-behavior-invalid: disclosure hosts');
  const body=parts[stamp.content];if(captured)assert(appearance.variants.every(row=>values(body,row.axes).visible.value===(row.axes[state.bindings.figma.property]===label)),'authored-behavior-invalid: disclosure visibility');
  else assert(canonical(body.presentWhen)===canonical([{[state.bindings.figma.property]:label}]),'authored-behavior-invalid: disclosure presence');
  validation={...appearance,parts:{...parts,root:{...parts.root,element:'button',code:{...parts.root.code,element:'button'}},[stamp.content]:{...body,presentWhen:undefined,...captured?{styles:{...body.styles,visible:{base:{value:true}}}}:{}}}};
 }
 const result=authoredButton(component,surrogate,validation,{captured});return {...result,semantics:{element:'div',nativeDisclosure:stamp}};
}
// Observed source context is retained as source-owned tokens, never a Figma text observation.
export async function observeDisclosure(page,P,variant,stamp,resolve){
 const state=stamp.bindings.props.find(p=>p.name===stamp.event.toggles.prop),open=variant.axes[state.bindings.figma.property]===(state.bindings.figma.values?.[stamp.event.toggles.between[1]]??stamp.event.toggles.between[1]);
 const result=await page.evaluate(({root,trigger,content,open,texts})=>{const r=document.querySelector(root),t=document.querySelector(trigger),body=document.querySelector(content);if(r?.tagName!=='DIV'||t?.tagName!=='BUTTON'||t.type!=='button'||t.getAttribute('aria-expanded')!==String(open)||t.disabled||Boolean(body)!==open||body&&(body.tagName!=='DIV'||body.childNodes.length))throw Error('source disclosure host or state differs');if(!body)return null;const s=getComputedStyle(body);const defaults={fontVariant:'normal',fontStretch:'100%',fontFeatureSettings:'normal',fontVariationSettings:'normal',fontKerning:'auto',fontOpticalSizing:'auto',textRendering:'auto',direction:'ltr',writingMode:'horizontal-tb',textIndent:'0px',textTransform:'none',textDecorationLine:'none',whiteSpace:'normal',wordSpacing:'0px'};if(!['start','left'].includes(s.textAlign)||Object.entries(defaults).some(([key,value])=>s[key]!==value))throw Error('unsupported source disclosure inherited text context');if(!texts.length||texts.some(selector=>{const n=document.querySelector(selector);return !n||getComputedStyle(n).fontFamily!==s.fontFamily;}))throw Error('source disclosure content font differs from captured text');return {family:s.fontFamily,color:s.color,size:s.fontSize,weight:s.fontWeight,style:s.fontStyle,spacing:s.letterSpacing,lineHeight:s.lineHeight};},{root:P.appearance.parts.root.selector,trigger:P.appearance.parts[stamp.trigger].selector,content:P.appearance.parts[stamp.content].selector,open,texts:stamp.bindings.parts.filter(b=>b.content).map(b=>P.appearance.parts[b.path.at(-1)].selector)});
 if(result){const rgb=result.color.match(/^rgb\((\d+), (\d+), (\d+)\)$/);assert(rgb&&'#'+rgb.slice(1).map(v=>Number(v).toString(16).padStart(2,'0')).join('')===resolve(stamp.context.color.slice(1,-1))&&Number.parseFloat(result.size)===resolve(stamp.context['font-size'].slice(1,-1)),'source disclosure text tokens differ');assert(result.weight==='400'&&result.style==='normal'&&result.spacing==='normal'&&result.lineHeight==='normal','unsupported source disclosure text context');}
 return result;
}
