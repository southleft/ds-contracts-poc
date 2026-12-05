// Source-only witness. Declared export identity never grants native ownership.
export function callerCodec(value, exports, mode='encode', createElement) {
 const fail=m=>{throw Error('caller-tree-'+m);},seen=new Set();let count=0;
 const own=(v,k)=>{const d=Object.getOwnPropertyDescriptor(v,k);if(!d||!Object.hasOwn(d,'value'))fail('accessor');return d.value;};
 const record=v=>{if(!v||typeof v!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(v)))fail('record');const keys=Reflect.ownKeys(v);if(keys.some(k=>typeof k!=='string'||!Object.getOwnPropertyDescriptor(v,k).enumerable))fail('keys');keys.forEach(k=>own(v,k));return keys.sort();};
 const exact=(v,keys)=>{if(JSON.stringify(record(v))!==JSON.stringify([...keys].sort()))fail('fields');};
 const array=v=>{if(!Array.isArray(v)||Object.getPrototypeOf(v)!==Array.prototype||v.length>128||Reflect.ownKeys(v).length!==v.length+1)fail('array');return Array.from({length:v.length},(_,i)=>{if(!Object.getOwnPropertyDescriptor(v,String(i))?.enumerable)fail('array-entry');return own(v,String(i));});};
 const props=(p,depth)=>Object.fromEntries(record(p).map(k=>{if(['key','ref','__proto__','constructor','prototype'].includes(k))fail('reserved-prop');return [k,visit(own(p,k),depth+1)];}));
 const visit=(v,depth=0)=>{
  if(++count>512||depth>16)fail('limit');
  if(v===null||typeof v==='boolean')return v;
  if(typeof v==='string'){if(v.length>65536)fail('limit');return v;}
  if(typeof v==='number'){if(!Number.isFinite(v))fail('number');return Object.is(v,-0)?mode==='encode'?{kind:'negative-zero'}:fail('number'):v;}
  if(mode==='encode'&&v===undefined)return {kind:'undefined'};
  if(!v||typeof v!=='object')fail('value');if(seen.has(v))fail('cycle');seen.add(v);
  try{
   if(mode==='encode'){
    if(Array.isArray(v))return {kind:'array',items:array(v).map(x=>visit(x,depth+1))};
    if(![Object.prototype,null].includes(Object.getPrototypeOf(v))||![Symbol.for('react.element'),Symbol.for('react.transitional.element')].includes(own(v,'$$typeof')))fail('element');const ref=Object.getOwnPropertyDescriptor(v,'ref');if(ref&&(!Object.hasOwn(ref,'value')||ref.value!=null))fail('ref');
    const type=own(v,'type');if(typeof type!=='function'&&(!type||![Symbol.for('react.forward_ref'),Symbol.for('react.memo')].includes(own(type,'$$typeof'))))fail('export');const matches=[...exports].filter(([,t])=>t===type);if(matches.length!==1||own(v,'key')!==null)fail('identity-or-key');
    return {kind:'element',member:matches[0][0],props:props(own(v,'props'),depth)};
   }
   const kind=own(v,'kind');
   if(kind==='undefined'||kind==='negative-zero'){exact(v,['kind']);return mode==='decode'?(kind==='undefined'?undefined:-0):{kind};}
   if(kind==='array'){exact(v,['kind','items']);const items=array(own(v,'items')).map(x=>visit(x,depth+1));return mode==='decode'?items:{kind,items};}
   if(kind!=='element')fail('kind');exact(v,['kind','member','props']);const member=own(v,'member');if(!exports.has(member))fail('member');const p=props(own(v,'props'),depth);
   return mode==='decode'?createElement(exports.get(member),p):{kind,member,props:p};
  }finally{seen.delete(v);}
 };
 if(!['encode','decode','validate'].includes(mode))fail('mode');const result=visit(value);if(mode!=='decode'&&JSON.stringify(result).length>262144)fail('limit');return result;
}

export function callerWitness(container, exports, Component, mountKey, codec, policy={}) {
 const observePseudo=(function observePseudo(n,policy){const css=x=>Object.fromEntries([...x].sort().map(k=>[k,x.getPropertyValue(k)])),rect=n.getBoundingClientRect().toJSON(),ancestors=[];
 if(rect.width!==policy.calibration.root.width||rect.height!==policy.calibration.root.height)throw Error('caller-tree-pseudo-size');
 for(let p=n.parentElement;p;p=p.parentElement)ancestors.push({tag:p.tagName,css:css(getComputedStyle(p))});
 return {tag:n.tagName,rect,root:css(getComputedStyle(n)),pseudo:['::before','::after'].map(kind=>({kind,css:css(getComputedStyle(n,kind))})),ancestors,calibration:policy.calibration};});
 const validatePseudo=(function validate(s,min){
 const need=(b,k)=>{if(!b)throw Error('hit-'+k);},eq=(o,k,v)=>need(o[k]===v,k+': '+o[k]),zero=(o,keys)=>keys.forEach(k=>eq(o,k,'0px'));
 need(Number.isFinite(min)&&min>0,'declaration-min');
 need(s.tag==='BUTTON','host');
 const r=s.root,p=s.pseudo[0].css,a=s.pseudo[1].css;
 need(['none','normal'].includes(a.content),'after');eq(r,'position','relative');eq(r,'writing-mode','horizontal-tb');eq(r,'direction','ltr');eq(r,'pointer-events','auto');eq(r,'visibility','visible');eq(r,'opacity','1');
 const untransformed=o=>{for(const k of ['transform','translate','rotate','scale','perspective','filter','backdrop-filter','clip-path','mask-image'])eq(o,k,'none');eq(o,'zoom','1');eq(o,'overflow-x','visible');eq(o,'overflow-y','visible');eq(o,'clip','auto');eq(o,'contain','none');};untransformed(r);
 s.ancestors.forEach(x=>untransformed(x.css));
 zero(r,['border-top-width','border-right-width','border-bottom-width','border-left-width']);eq(p,'content','""');eq(p,'display','block');eq(p,'position','absolute');eq(p,'visibility','visible');eq(p,'opacity','1');eq(p,'pointer-events','auto');
 need(['content-box','border-box'].includes(p['box-sizing']),'box-sizing');eq(p,'background-color','rgba(0, 0, 0, 0)');
 for(const k of ['background-image','box-shadow','filter','backdrop-filter','mask-image','clip-path','border-image-source','outline-style','animation-name','translate','rotate','scale','perspective'])eq(p,k,'none');
 for(const side of ['top','right','bottom','left'])eq(p,'border-'+side+'-style','none');eq(p,'mix-blend-mode','normal');eq(p,'isolation','auto');eq(p,'clip','auto');eq(p,'overflow-x','visible');eq(p,'overflow-y','visible');eq(p,'contain','none');eq(p,'content-visibility','visible');eq(p,'z-index','auto');eq(p,'zoom','1');eq(p,'animation-duration','0s');eq(p,'transition-duration','0s');eq(p,'will-change','auto');
 zero(p,['padding-top','padding-right','padding-bottom','padding-left','margin-top','margin-right','margin-bottom','margin-left','border-top-width','border-right-width','border-bottom-width','border-left-width']);
 const expected=s.calibration;
 need(expected.minimum===min,'calibration-minimum');
 for(const k of ['width','height','left','top','transform'])eq(p,k,expected.css[k]);
 return {scope:'Derived minimum-hit rectangle using a known centered CSS recipe resolved by the pinned browser; not measured pseudo DOM bounds',x:s.rect.x+expected.relative.x,y:s.rect.y+expected.relative.y,width:expected.relative.width,height:expected.relative.height,minimum:min};
});
 const hostFibers=new Map();
 const fail=m=>{throw Error('caller-tree-'+m);},keys=Object.keys(container).filter(k=>k.startsWith('__reactContainer$'));
 const root=keys.length===1&&container[keys[0]]?.stateNode?.current?.child;if(!root||root.sibling||root.elementType!==Component||root.key!==String(mountKey))fail('root');
 const occurrences=[],hosts=new Set(),hostPaths=new Map(),seen=new Set(),render=[],paintNodes=[];const origin=container.getBoundingClientRect();
 const walk=(first,parent=[])=>{let index=0;for(let f=first;f;f=f.sibling,index++){
  if(seen.has(f)||seen.size>=20000)fail('fiber-limit');seen.add(f);const location=[...parent,index];if(f.tag===4)fail('portal');
  if(typeof f.type==='string'||f.tag===6){const n=f.stateNode;if(!n||!container.contains(n)||hosts.has(n))fail('host');hosts.add(n);hostFibers.set(n,f);if(n.nodeType===1){const box=n.getBoundingClientRect(),css=getComputedStyle(n);let pseudo;if(['::before','::after'].some(p=>!['none','normal'].includes(getComputedStyle(n,p).content))){const pseudoPolicy=policy.pseudo?.find(p=>JSON.stringify(p.path)===JSON.stringify(location.slice(0,-1)));if(!pseudoPolicy||n.tagName!=='BUTTON'||f.return?.elementType!==exports.get(pseudoPolicy.member))fail('pseudo-owner');const observed=observePseudo(n,pseudoPolicy),hit=validatePseudo(observed,pseudoPolicy.minimum);pseudo={owner:pseudoPolicy.member,declarationSha256:pseudoPolicy.declarationSha256,styles:observed.pseudo,hit:{x:hit.x-observed.rect.x,y:hit.y-observed.rect.y,width:hit.width,height:hit.height,minimum:hit.minimum,scope:hit.scope}};}render.push({...(pseudo?{pseudo}:{}),path:location,tag:n.tagName,namespace:n.namespaceURI,text:n.textContent,children:[...n.childNodes].map(c=>[c.nodeType,c.nodeName,c.textContent]),attributes:n.getAttributeNames().sort().map(k=>[k,n.getAttribute(k)]),native:Object.fromEntries(['value','checked','indeterminate','disabled','selectedIndex'].filter(k=>k in n).map(k=>[k,n[k]])),box:[box.x-origin.x,box.y-origin.y,box.width,box.height],css:[...css].sort().map(k=>[k,css.getPropertyValue(k)])});}}
  else if(f.tag!==7){const matches=[...exports].filter(([,type])=>type===f.elementType);if(matches.length!==1||f.ref!==null||f!==root&&f.key!==null)fail('component');
   // Read committed props directly; never reconstruct them through createElement.
   const tree=codec({$$typeof:Symbol.for('react.element'),type:f.elementType,key:null,props:f.memoizedProps},exports);
   occurrences.push({path:location,tree});
  }
  if(hosts.has(f.stateNode)){hostPaths.set(f.stateNode,location);if(f.stateNode.nodeType===1)paintNodes.push(f.stateNode);}walk(f.child,location);
 }};walk(root);

 for(const selector of policy.assets??[]){const found=[...document.querySelectorAll(selector)];
   if(found.length>1)fail('asset-count');
   for(const svg of found){const parent=svg.parentElement,f=hostFibers.get(parent);
   let owner=f;
   while(owner&&![...exports.values()].includes(owner.elementType))owner=owner.return;
   if(!f||owner?.elementType!==Component||parent.childNodes.length!==1||parent.firstChild!==svg||typeof f.memoizedProps?.dangerouslySetInnerHTML?.__html!=='string')fail('asset-owner');
   const clone=parent.cloneNode(false);clone.innerHTML=f.memoizedProps.dangerouslySetInnerHTML.__html;
   if(clone.innerHTML!==parent.innerHTML)fail('asset-source-markup');
   const add=(n,p)=>{if(n.namespaceURI!=='http://www.w3.org/2000/svg'||!['svg','g','path','rect','circle','ellipse','line','polyline','polygon'].includes(n.localName)||n.getAttributeNames().some(k=>/^on/i.test(k)||/^(href|xlink:href|src)$/.test(k)))fail('asset-element');
   if(hosts.has(n))fail('asset-fiber-overlap');
   for(const kind of ['::before','::after'])if(!['none','normal'].includes(getComputedStyle(n,kind).content))fail('asset-pseudo');
   hosts.add(n);
   hostPaths.set(n,p);
   const box=n.getBoundingClientRect(),css=getComputedStyle(n);
   render.push({path:p,tag:n.tagName,namespace:n.namespaceURI,text:n.textContent,children:[...n.childNodes].map(c=>[c.nodeType,c.nodeName,c.textContent]),attributes:n.getAttributeNames().sort().map(k=>[k,n.getAttribute(k)]),native:{},box:[box.x-origin.x,box.y-origin.y,box.width,box.height],css:[...css].sort().map(k=>[k,css.getPropertyValue(k)]),...(n===svg?{rawAsset:{selector,owner:[...exports].find(([,type])=>type===Component)[0],sourceMarkup:f.memoizedProps.dangerouslySetInnerHTML.__html,renderedMarkup:svg.outerHTML}}:{})});
   paintNodes.push(n);
   for(const [i,c]of [...n.childNodes].entries()){if(c.nodeType===1)add(c,[...p,i]);else if(c.nodeType!==3||c.textContent.trim())fail('asset-text');}};add(svg,[...hostPaths.get(parent),[...parent.childNodes].indexOf(svg)]);}}
 for(const n of container.querySelectorAll('*'))if(!hosts.has(n))fail('unowned-dom');
 paintNodes.forEach((n,i)=>{render[i].children=[...n.childNodes].map(c=>[c.nodeType,c.nodeName,c.textContent,hostPaths.get(c)??null]);});
 render.push({container:[...container.childNodes].map(n=>{if(n.nodeType===3)fail('bare-root-text');if(!hostPaths.has(n)&&n.nodeType!==8)fail('unowned-root');return {path:hostPaths.get(n)??null,type:n.nodeType,name:n.nodeName,text:n.textContent};})});
 if(!occurrences.length||JSON.stringify({occurrences,render}).length>2e6)fail('limit');return {version:1,occurrences,render};
}

export function validateCallerWitness(witness, members) {
 const fail=()=>{throw Error('caller-tree-saved-witness');};
 if(!witness||Object.keys(witness).sort().join()!=='occurrences,renderSha256,version'||witness.version!==1||!/^[a-f0-9]{64}$/.test(witness.renderSha256)||!Array.isArray(witness.occurrences)||!witness.occurrences.length||witness.occurrences.length>512||JSON.stringify(witness).length>262144)fail();
 const paths=new Set();for(const row of witness.occurrences){if(!row||Object.keys(row).sort().join()!=='path,tree'||!Array.isArray(row.path)||!row.path.length||row.path.length>32||row.path.some(n=>!Number.isSafeInteger(n)||n<0)||row.tree?.kind!=='element')fail();const key=JSON.stringify(row.path);if(paths.has(key))fail();paths.add(key);callerCodec(row.tree,members,'validate');}
 if(JSON.stringify(witness.occurrences[0].path)!=='[0]')fail();
}
