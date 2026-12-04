import type {Page} from 'playwright-core';
import {consumerSlotNames,visibleSlotCases} from './design-consumer-slots.js';
type Cell={key:string;props:Record<string,unknown>;state?:string};
const marker='Consumer child content';
const settle=(page:Page)=>page.evaluate(()=>new Promise<void>(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
/** Explicit native disclosure only; no component-name or hidden-slot exemption. */
export async function probeDisclosureChildren(page:Page,contract:any,cases:Cell[]){
 const event=contract.events?.find((e:any)=>e.toggles?.aria==='expanded');if(!event)return;
 const result:any={rule:'declared-disclosure-children-v1',passed:false,cells:[],interactions:[]};
 const state=contract.props.find((p:any)=>p.name===event.toggles.prop),between=event.toggles.between,root=contract.anatomy?.root;
 const slots=Object.values(root?.parts??{}).filter((p:any)=>p.slot?.name==='children') as any[];
 const trigger=root?.parts?.[event.trigger],safe=(s:unknown)=>typeof s==='string'&&/^[A-Za-z][\w]*$/.test(s)&&!['constructor','prototype','__proto__'].includes(s);
 if(
  contract.semantics?.element!=='div'||Object.keys(root?.parts??{}).length!==2||slots[0]?.element!=='div'||
  contract.events.length!==1||!state||!Array.isArray(between)||between.length!==2||between[0]===between[1]||JSON.stringify(state.type?.enum)!==JSON.stringify(between)||
  !between.includes(state.default)||state.bindings?.code?.values||state.bindings?.code?.initial||!safe(state.bindings?.code?.prop)||!safe(event.bindings?.code?.prop)||
  trigger?.element!=='button'||trigger.visibleWhen||slots.length!==1||JSON.stringify(consumerSlotNames(contract.anatomy))!==JSON.stringify(['children'])||
  slots[0].visibleWhen?.prop!==state.name||slots[0].visibleWhen?.equals!==between[1])return {...result,reason:'unsupported-declaration'};
 const coverage=visibleSlotCases(contract,cases,'children');result.coverage=coverage;
 if(!cases.length||new Set(cases.map(c=>c.key)).size!==cases.length||coverage.unsupported.length||!coverage.keys.length||!coverage.hidden.length)return {...result,reason:'incomplete-visible-and-hidden-coverage'};
 const stateProp=state.bindings.code.prop,callback=event.bindings.code.prop;
 const cell=(key:string)=>page.locator(`[data-cell=${JSON.stringify(key)}]`);
 const observed=async(key:string)=>{const c=cell(key),button=c.locator(':scope > div > button'),content=c.locator(':scope > div > div');return {buttons:await button.count(),expanded:await button.count()===1?await button.getAttribute('aria-expanded'):null,shown:await content.count()===1&&await content.isVisible()&&(await content.innerText()).includes(marker)};};
 try{
  await page.evaluate(m=>(window as any).__consumer.setVariantOverride({children:m}),marker);await settle(page);
  for(const c of cases){const got=await observed(c.key),visible=coverage.keys.includes(c.key);result.cells.push({key:c.key,...got,expectedVisible:visible,passed:got.buttons===1&&got.expanded===String(visible)&&got.shown===visible});}
  if(result.cells.some((c:any)=>!c.passed))return {...result,reason:'declared-state-mismatch'};
  result.cleared=[];for(const value of [null,false,'']){await page.evaluate(value=>(window as any).__consumer.setVariantOverride({children:value}),value);await settle(page);const cleared=[];for(const c of cases)cleared.push(!(await observed(c.key)).shown);result.cleared.push({value,passed:cleared.every(Boolean)});}
  if(result.cleared.some((r:any)=>!r.passed))return {...result,reason:'caller-content-not-cleared'};
  await page.evaluate(m=>(window as any).__consumer.setVariantOverride({children:m}),marker);await settle(page);
  for(const c of cases){
   for(const fixed of [null,...between]){const controlled=fixed!==null,initial=fixed??state.default;
    await page.evaluate(({key,stateProp,callback,controlled,initial})=>{
     const w=window as any;w.__childrenCalls=[];
     w.__consumer.setScopedVariantOverride({keys:[key],props:{[stateProp]:controlled?initial:undefined,[callback]:(...args:unknown[])=>w.__childrenCalls.push(args.length)}});
     w.__consumer.remount();
    },{key:c.key,stateProp,callback,controlled,initial});await settle(page);
    let visible=initial===between[1];const before=await observed(c.key);let passed=before.buttons===1&&before.expanded===String(visible)&&before.shown===visible&&(await page.evaluate(()=>(window as any).__childrenCalls.length))===0;const steps=[];
    for(const key of ['Enter','Space']){
     const button=cell(c.key).locator(':scope > div > button');if(await button.count()!==1){passed=false;break;}
     await button.focus();await page.keyboard.press(key);await settle(page);if(!controlled)visible=!visible;
     const got=await observed(c.key),calls=await page.evaluate(()=>(window as any).__childrenCalls);const stepPassed:boolean=got.expanded===String(visible)&&got.shown===visible&&JSON.stringify(calls)===JSON.stringify(Array(steps.length+1).fill(0));passed&&=stepPassed;steps.push({key,...got,calls,passed:stepPassed});
    }
    const calls=await page.evaluate(()=>(window as any).__childrenCalls);passed&&=JSON.stringify(calls)==='[0,0]';
    result.interactions.push({key:c.key,controlled,initial,steps,calls,passed});
   }
  }
  result.passed=result.interactions.every((r:any)=>r.passed);if(!result.passed)result.reason='interaction-mismatch';return result;
 }finally{
  await page.evaluate(()=>{const w=window as any;w.__consumer.setScopedVariantOverride(null);w.__consumer.setVariantOverride(null);w.__consumer.remount();delete w.__childrenCalls;});await settle(page);
 }
}
