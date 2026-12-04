/** Draw a native disabled input once; keep the authored declaration untouched. */
import {walkAnatomy,type Contract}from '../scripts/contract-schema.js';
export function nativeDisabledDrawing(source:Contract):Contract {
 if(source.semantics.element!=='button'||!source.states.includes('disabled'))return source;
 const fail=(why:string):never=>{throw Error('NATIVE_DISABLED_DRAWING_UNSUPPORTED:'+why)};
 const input=source.props.find(p=>p.bindings.code.prop==='disabled');
 if(!input||input.name!=='disabled'||input.type!=='boolean'||input.default!==false||!['BOOLEAN','VARIANT'].includes(input.bindings.figma.kind))return fail('native disabled input');
 if(input.bindings.code.values||input.bindings.code.initial||input.bindings.figma.unsetValue!==undefined||input.bindings.figma.values&&JSON.stringify(Object.entries(input.bindings.figma.values).sort())!==JSON.stringify([['false','False'],['true','True']]))return fail('disabled input mapping');
 if(source.bindings.figma.statePreviewRows)return fail('explicit source preview rows');
 const next=structuredClone(source),prop=input.name;
 for(const {part,path}of walkAnatomy(next)){
  const tables=part.tokensByProp?(Array.isArray(part.tokensByProp)?part.tokensByProp:[part.tokensByProp]):[];
  if(part.declaredStates?.disabled||part.statesByProp?.some(t=>t.state==='disabled')||tables.some(t=>t.prop===prop)||part.literalsByProp?.some(t=>t.prop===prop)||part.stylesWhen?.some(t=>t.prop===prop)||part.tokensByCombination?.some(t=>t.props.includes(prop))||part.literalsByCombination?.some(t=>t.props.includes(prop)))return fail('competing disabled paint: '+path.join('.'));
  const channels=Object.keys(part.states?.disabled??{}),family=(key:string)=>key==='line-height'?'font':key.split('-')[0];
  const overlap=(record:Record<string,unknown>|undefined,earlierTokens=false)=>Object.keys(record??{}).some(key=>channels.some(channel=>(key==='all'||family(key)===family(channel))&&(!earlierTokens||key!==channel)));
  const later=[part.literals,part.declared,...(part.literalsByProp??[]).flatMap(t=>Object.values(t.map)),...(part.stylesWhen??[]).map(t=>t.styles),...(part.tokensByCombination??[]).flatMap(t=>t.rows.map(r=>r.tokens)),...(part.literalsByCombination??[]).flatMap(t=>t.rows.map(r=>r.literals))];
  if(later.some(record=>overlap(record))||[part.tokens,...tables.flatMap(t=>Object.values(t.map))].some(record=>overlap(record,true)))return fail('disabled paint precedence: '+path.join('.'));
  if(part.states?.disabled){part.tokensByProp=[...tables,{prop,map:{true:part.states.disabled}}];delete part.states.disabled;if(!Object.keys(part.states).length)delete part.states;}
 }
 const p=next.props.find(p=>p.name===prop)!;p.bindings.figma={...p.bindings.figma,kind:'VARIANT',values:{false:'False',true:'True'}};
 next.states=next.states.filter(s=>s!=='disabled');if(!next.states.length)delete next.bindings.figma.statePreviews;
 return next;
}
