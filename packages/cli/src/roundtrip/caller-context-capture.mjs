import assert from 'node:assert/strict';
import {zeroEdgePseudo} from './caller-pseudo.mjs';
import {canonical,hash} from './surface.mjs';
export function callerDOM(input){
 const {selector,pseudo}=typeof input==='string'?{selector:input}:input;
 const roots=document.querySelectorAll(selector);
 if(roots.length!==1)throw Error('caller-context-dom-count');
 const root=roots[0],origin=root.getBoundingClientRect();
 return [root,...root.querySelectorAll('*')].map(n=>{const b=n.getBoundingClientRect(),css=getComputedStyle(n);
 for(const p of ['::before','::after'])if(!['none','normal'].includes(getComputedStyle(n,p).content)&&!(pseudo&&n===root&&n.tagName==='BUTTON'))throw Error('caller-context-pseudo');
 return {...(pseudo?{pseudo:['::before','::after'].map(kind=>{const s=getComputedStyle(n,kind);return {kind,css:[...s].sort().map(k=>[k,s.getPropertyValue(k)])};})}:{}),tag:n.tagName,namespace:n.namespaceURI,text:n.textContent,children:[...n.childNodes].map(c=>[c.nodeType,c.nodeName,c.textContent]),attributes:n.getAttributeNames().sort().map(k=>[k,n.getAttribute(k)]),native:Object.fromEntries(['value','checked','indeterminate','disabled','selectedIndex'].filter(k=>k in n).map(k=>[k,n[k]])),box:[b.x-origin.x,b.y-origin.y,b.width,b.height],css:[...css].sort().map(k=>[k,css.getPropertyValue(k)])};});
}
// Locate by the committed React path, never by a guessed nth-child selector.
export function callerContextSample({path,layout,independent=false}){
 const container=document.getElementById('subject'),snapshot=independent?window.__dsContextWitness():window.__dsCallerTree(),prefix=(p)=>p&&path.every((n,i)=>p[i]===n),relative=p=>p===null?null:[0,...p.slice(path.length)];
 const occurrence=snapshot.occurrences.find(o=>JSON.stringify(o.path)===JSON.stringify(path));
 if(!occurrence)throw Error('caller-context-occurrence');
 const keys=Object.keys(container).filter(k=>k.startsWith('__reactContainer$'));
 let f=keys.length===1&&container[keys[0]]?.stateNode?.current?.child;
 for(const [depth,index]of path.entries()){if(depth)f=f?.child;
 for(let i=0;i<index;i++)f=f?.sibling;}if(!f)throw Error('caller-context-fiber');
 const roots=[];
 const walk=n=>{for(;n;n=n.sibling){if(typeof n.type==='string'||n.tag===6)roots.push(n.stateNode);else walk(n.child);}};walk(f.child);
 if(roots.length!==1||roots[0]?.nodeType!==1||!container.contains(roots[0]))throw Error('caller-context-host-root');
 const root=roots[0],origin=container.getBoundingClientRect(),box=root.getBoundingClientRect(),parts=[];
 let n=root;
 while(n!==container){parts.unshift(':nth-child('+([...n.parentElement.children].indexOf(n)+1)+')');n=n.parentElement;
 if(!n)throw Error('caller-context-dom-root');}
 const style=getComputedStyle(root.parentElement),context=Object.fromEntries(layout.map(k=>[k,style[k]]));
 return {selector:'#subject>'+parts.join('>'),context,tree:occurrence.tree,occurrences:snapshot.occurrences.filter(o=>prefix(o.path)).map(o=>({...o,path:relative(o.path)})),render:snapshot.render.filter(r=>prefix(r.path)).map(r=>({...r,path:relative(r.path),children:r.children.map(c=>[...c.slice(0,3),relative(c[3])]),box:[r.box[0]-(box.x-origin.x),r.box[1]-(box.y-origin.y),...r.box.slice(2)]}))};
}
export async function captureCallerContexts(page,epoch,P,variant,observe,clock,policy={}){
 epoch.verify();
 const R=epoch.resolution,entries=R.declarations[variant.key],snapshot=await page.evaluate(()=>window.__dsCallerTree()),result=[];
 const requested=new Set(entries.map(d=>d.member));
 assert.equal(snapshot.occurrences.filter(o=>requested.has(o.tree.member)).length,entries.length,'caller-context-incomplete-occurrences');
 for(const d of entries){
  const pseudo=policy.pseudo?.filter(p=>canonical(p.path)===canonical(d.path))??[],compare=rows=>pseudo.length?zeroEdgePseudo(rows):rows;
  const child=R.children[d.member],captured=JSON.parse(epoch.read(child.captureFile)),selected=child.profile.appearance.variants.find(v=>v.key===d.variant),expected=captured.variants.find(v=>v.key===d.variant);
 assert(selected&&expected,'caller-context-selected-variant');
  const actual=await page.evaluate(callerContextSample,{path:d.path,layout:d.layout});
 assert.equal(actual.tree.member,d.member,'caller-context-member');
  const allowed=new Set(),visit=id=>{assert(R.children[id],'caller-context-unaccepted-descendant');
 if(allowed.has(id))return;allowed.add(id);
 for(const nested of R.children[id].closure)visit(nested);};visit(d.member);
 assert(actual.occurrences.every(o=>allowed.has(o.tree.member)),'caller-context-unaccepted-descendant');
  const baseline=await page.context().newPage(),replay=await page.context().newPage();
  try{
   for(const p of [baseline,replay])await p.clock.setFixedTime(new Date(clock));
 await baseline.setContent(epoch.read(child.preview));
 await baseline.addScriptTag({content:'window.__name=f=>f;'});
 await baseline.evaluate(async props=>{await document.fonts.ready;window.render(props);},{...child.profile.capture.props,...selected.props});
 await baseline.waitForTimeout(100);
   const own=await baseline.evaluate(observe,{P:child.profile,variant:selected});
 const observedExpected=Object.fromEntries(Object.entries(expected.parts).map(([id,p])=>{if(!p.projection)return [id,p];const declaration=child.profile.appearance.parts[id],template=captured.variants.find(v=>v.key===p.projection.templateVariant)?.parts[id];assert(p.projection.kind==='absent-dom'&&declaration.presentWhen?.length&&!declaration.presentWhen.some(c=>Object.entries(c).every(([k,value])=>selected.axes[k]===value))&&template&&!template.projection&&p.styles.visible===false,'caller-context-absent-template');assert.equal(canonical(p.styles),canonical({...template.styles,visible:false}),'caller-context-absent-template-styles');assert.equal(canonical(p.tokens),canonical(template.tokens),'caller-context-absent-template-tokens');return [id,{absent:true}];}));assert.equal(canonical(own.parts),canonical(observedExpected),'caller-context-baseline-changed');
 for(const [id,value]of Object.entries(own.assets))assert.equal(canonical(value),canonical(captured.assets[id]),'caller-context-baseline-asset');
   const profile=structuredClone(child.profile),selector=profile.appearance.parts.root.selector;
 for(const part of Object.values(profile.appearance.parts)){assert(part.selector===selector||part.selector.startsWith(selector+' ')||part.selector.startsWith(selector+'>'),'caller-context-selector');part.selector=actual.selector+part.selector.slice(selector.length);}
   const measured=await page.evaluate(observe,{P:profile,variant:selected});
 assert.equal(canonical(measured.parts),canonical(own.parts),'caller-context-selected-observations');
 assert.equal(canonical(measured.assets),canonical(own.assets),'caller-context-observed-asset');
   await baseline.evaluate(({selector,context})=>{const root=document.querySelector(selector);
 if(root?.parentElement?.id!=='subject')throw Error('caller-context-baseline-root');Object.assign(root.parentElement.style,context);},{selector,context:actual.context});
 const baselineDOM=await baseline.evaluate(callerDOM,{selector,pseudo:pseudo.length>0}),actualDOM=await page.evaluate(callerDOM,{selector:actual.selector,pseudo:pseudo.length>0});
 assert.equal(canonical(compare(baselineDOM)),canonical(compare(actualDOM)),'caller-context-baseline-subtree');
   // Replay uses the exact parent preview styles; this is not standalone-style portability.
   await replay.setContent(await page.content());
 await replay.addScriptTag({content:'window.__name=f=>f;'});
 await replay.evaluate(async ({tree,context,policy})=>{await document.fonts.ready;window.__dsSetCallerPolicy(policy);window.__dsRenderCallerContext(tree,context);},{tree:actual.tree,context:actual.context,policy:{...policy,pseudo:pseudo.map(p=>({...p,path:[0]}))}});
 await replay.waitForTimeout(100);
   const rebuilt=await replay.evaluate(callerContextSample,{path:[0],layout:d.layout,independent:true}),comparable=v=>({tree:v.tree,occurrences:v.occurrences,render:compare(v.render)});
 assert.equal(canonical(comparable(rebuilt)),canonical(comparable(actual)),'caller-context-replay-changed');
   assert.equal(canonical(await page.evaluate(callerContextSample,{path:d.path,layout:d.layout})),canonical(actual),'caller-context-changed-during-replay');epoch.verify();
   result.push({path:d.path,member:d.member,variant:d.variant,mainId:child.native.variants.find(v=>v.key===d.variant).id,caller:actual.tree,context:actual.context,baselineSha256:hash(own),baselineSubtreeSha256:hash(baselineDOM),...(pseudo.length?{actualSubtreeSha256:hash(actualDOM),pseudoPolicySha256:hash(pseudo),comparison:'Accepted root pseudo; zero-edge box-sizing equivalence only; raw CSS retained.'}:{}),observedSha256:hash(measured),subtreeSha256:hash(comparable(actual)),scope:'Exact caller replay in parent preview styles; selected native variant is explicit, not inferred prop equivalence.'});
  }
 finally{await baseline.close();
 await replay.close();}
 }
 epoch.verify();
 return {epoch:R.digest,comparisons:result};
}
