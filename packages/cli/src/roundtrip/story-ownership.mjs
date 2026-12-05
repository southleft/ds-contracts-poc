// Browser-only census, after exact registered-child identity and props have been observed.
export function inspectOwnership(container,parts,declarations,exportsByMember,Component,observeOccurrences){
 const fail=s=>{throw Error('story-ownership-'+s);},elements=new Map(),texts=new Map(),nodes=new Map(),measurements={};
 const claimed=new Set(),borrowed=Object.keys(declarations);observeOccurrences(container,declarations,exportsByMember,s=>document.querySelectorAll(s),(_part,fiber)=>claimed.add(fiber));
 const keys=Object.keys(container).filter(k=>k.startsWith('__reactContainer$')),current=keys.length===1&&container[keys[0]]?.stateNode?.current;if(!current)fail('react-root');
 const original=current.child;if(!original||original.sibling||!(original.type===Component||original.elementType===Component))fail('root-export');
 const fibers=new Set(),hosts=new Set(),walk=(first,inside=false)=>{for(let f=first;f;f=f.sibling){if(fibers.has(f)||fibers.size>=20000)fail('react-tree');fibers.add(f);if(f.tag===4)fail('portal');if(f!==original&&!inside&&!claimed.has(f)&&typeof f.type!=='string'&&![6,7].includes(f.tag))fail('undeclared-component');if(f.memoizedProps?.dangerouslySetInnerHTML!=null)fail('raw-html');if(typeof f.type==='string'||f.tag===6){const n=f.stateNode;if(!n||!container.contains(n)||hosts.has(n))fail('host-outside-root');hosts.add(n);}walk(f.child,inside||claimed.has(f));}};walk(current.child);
 for(const n of container.querySelectorAll('*'))if(!hosts.has(n))fail('unowned-react-host');
 const roots=Object.entries(parts).filter(([,p])=>p.parent===null);if(roots.length!==1)fail('root');
 for(const [id,p] of Object.entries(parts)){
  const matches=[...document.querySelectorAll(p.selector)];if(matches.length!==1||!container.contains(matches[0]))fail('selector:'+id);const n=matches[0];nodes.set(id,n);
  if(p.textNode){if(p.textNode!==true||p.kind!=='text'||!Array.isArray(p.sizing)||p.sizing.length!==2||!p.sizing.every(x=>x==='hug'))fail('text-node-kind:'+id);if(parts[p.parent]?.kind!=='frame')fail('text-parent');if(texts.has(n))fail('duplicate-text');texts.set(n,id);}else{if(elements.has(n))fail('duplicate-element');elements.set(n,id);}
 }
 const root=nodes.get(roots[0][0]);if(root.parentElement!==container||[...container.childNodes].some(n=>n!==root&&(n.nodeType!==3||n.textContent.trim())))fail('root-siblings');
 const children=new Map();for(const [id,p]of Object.entries(parts)){if(id===roots[0][0])continue;const parent=nodes.get(p.parent);if(!parent||(p.textNode?nodes.get(id)!==parent:nodes.get(id).parentElement!==parent))fail('parent:'+id);const list=children.get(p.parent)??[];list.push(id);children.set(p.parent,list);}
 for(const [parent,ids]of children){const order=ids.map(id=>parts[id].order);if(new Set(order).size!==order.length)fail('order-duplicate:'+parent);ids.sort((a,b)=>parts[a].order-parts[b].order);}
 const visited=new Set(),visit=n=>{
  const id=elements.get(n);if(!id)fail('unowned-element:'+n.tagName);if(visited.has(id))fail('duplicate-visit');visited.add(id);
  const placement=getComputedStyle(n);if(Number(placement.order)!==0||placement.fontStyle!=='normal'||!['static','relative'].includes(placement.position)||['top','right','bottom','left'].some(k=>placement[k]!=='auto'&&parseFloat(placement[k])!==0)||['marginTop','marginRight','marginBottom','marginLeft'].some(k=>parseFloat(placement[k])!==0)||['translate','rotate','scale'].some(k=>placement[k]!=='none')||Number(placement.zoom)!==1)fail('unrepresented-placement:'+id);
  if(borrowed.includes(id))return;
  if(parts[id].kind==='text'){const s=getComputedStyle(n),box=['paddingTop','paddingRight','paddingBottom','paddingLeft','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','marginTop','marginRight','marginBottom','marginLeft'];if(n.children.length||(children.get(id)??[]).length||box.some(k=>parseFloat(s[k])!==0)||s.backgroundColor!=='rgba(0, 0, 0, 0)'||s.boxShadow!=='none'||s.backgroundImage!=='none')fail('text-host-not-leaf:'+id);}
  for(const pseudo of ['::before','::after'])if(!['none','normal'].includes(getComputedStyle(n,pseudo).content))fail('pseudo:'+id);
  const actual=[];for(const child of n.childNodes){
   if(child.nodeType===3&&child.textContent.trim()){
    if(parts[id].kind==='text'&&[...n.childNodes].filter(x=>x.nodeType===3&&x.textContent.trim()).length!==1)fail('split-text');
    const leaf=parts[id].kind==='text',textId=leaf?id:texts.get(n);if(!textId||!leaf&&visited.has(textId))fail('unowned-text:'+id);if(!leaf){visited.add(textId);actual.push(textId);}if(!Array.isArray(parts[textId].sizing)||parts[textId].sizing.length!==2||!parts[textId].sizing.every(x=>x==='hug'))fail('text-sizing:'+textId);
    const raw=child.textContent;if(raw!==raw.trim()||/ {2}|[\t\r\n\f\v\u00a0]/.test(raw))fail('whitespace:'+textId);
    const range=document.createRange();range.selectNodeContents(child);const rects=[...range.getClientRects()],r=range.getBoundingClientRect(),s=getComputedStyle(n),box=n.getBoundingClientRect(),px=k=>parseFloat(s[k]);
    if(s.writingMode!=='horizontal-tb'||s.direction!=='ltr'||px('textIndent')!==0||!['left','start'].includes(s.textAlign))fail('text-direction:'+textId);
    if(rects.length!==1||![r.width,r.height].every(v=>Number.isFinite(v)&&v>0)||!['normal','nowrap'].includes(s.whiteSpace)||s.transform!=='none'||s.textTransform!=='none')fail('text-geometry:'+textId);
    for(let parent=n;parent&&parent!==container;parent=parent.parentElement){const a=getComputedStyle(parent);if(a.overflowX!=='visible'||a.overflowY!=='visible'||a.transform!=='none'||a.clipPath!=='none'||a.maskImage!=='none'||/paint|strict|content/.test(a.contain)||a.visibility!=='visible')fail('clipped-text:'+textId);}
    const innerHeight=box.height-px('paddingTop')-px('paddingBottom')-px('borderTopWidth')-px('borderBottomWidth'),innerWidth=box.width-px('paddingLeft')-px('paddingRight')-px('borderLeftWidth')-px('borderRightWidth');
    if(Math.abs(r.x-(box.x+px('paddingLeft')+px('borderLeftWidth')))>0.01||Math.abs(r.y-(box.y+px('paddingTop')+px('borderTopWidth')))>0.01)fail('text-origin:'+textId);
    const lineHeight=s.lineHeight==='normal'?innerHeight:px('lineHeight');if(!Number.isFinite(lineHeight)||lineHeight<=0||r.width>innerWidth+0.01||s.lineHeight==='normal'&&Math.abs(innerHeight-r.height)>0.01)fail('line-height:'+textId);
    measurements[textId]={text:raw,width:r.width,height:lineHeight,sourceLineHeight:s.lineHeight,whiteSpace:s.whiteSpace};
   }else if(child.nodeType===1){actual.push(elements.get(child));visit(child);}
   else if(child.nodeType!==3&&child.nodeType!==8)fail('node-type');
  }
  if(parts[id].kind==='text'&&!measurements[id])fail('empty-text:'+id);
  if(JSON.stringify(actual)!==JSON.stringify(children.get(id)??[]))fail('order:'+id);
 };
 visit(root);if(visited.size!==Object.keys(parts).length)fail('unvisited-parts');return {parts:[...visited],measurements,borrowed};
}
