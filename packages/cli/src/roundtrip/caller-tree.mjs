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

export function callerWitness(container, exports, Component, mountKey, codec) {
 const fail=m=>{throw Error('caller-tree-'+m);},keys=Object.keys(container).filter(k=>k.startsWith('__reactContainer$'));
 const root=keys.length===1&&container[keys[0]]?.stateNode?.current?.child;if(!root||root.sibling||root.elementType!==Component||root.key!==String(mountKey))fail('root');
 const occurrences=[],hosts=new Set(),hostPaths=new Map(),seen=new Set(),render=[],paintNodes=[];const origin=container.getBoundingClientRect();
 const walk=(first,parent=[])=>{let index=0;for(let f=first;f;f=f.sibling,index++){
  if(seen.has(f)||seen.size>=20000)fail('fiber-limit');seen.add(f);const location=[...parent,index];if(f.tag===4)fail('portal');
  if(typeof f.type==='string'||f.tag===6){const n=f.stateNode;if(!n||!container.contains(n)||hosts.has(n))fail('host');hosts.add(n);if(n.nodeType===1){const box=n.getBoundingClientRect(),css=getComputedStyle(n);for(const p of ['::before','::after'])if(!['none','normal'].includes(getComputedStyle(n,p).content))fail('pseudo');render.push({path:location,tag:n.tagName,namespace:n.namespaceURI,text:n.textContent,children:[...n.childNodes].map(c=>[c.nodeType,c.nodeName,c.textContent]),attributes:n.getAttributeNames().sort().map(k=>[k,n.getAttribute(k)]),native:Object.fromEntries(['value','checked','indeterminate','disabled','selectedIndex'].filter(k=>k in n).map(k=>[k,n[k]])),box:[box.x-origin.x,box.y-origin.y,box.width,box.height],css:[...css].sort().map(k=>[k,css.getPropertyValue(k)])});}}
  else if(f.tag!==7){const matches=[...exports].filter(([,type])=>type===f.elementType);if(matches.length!==1||f.ref!==null||f!==root&&f.key!==null)fail('component');
   // Read committed props directly; never reconstruct them through createElement.
   const tree=codec({$$typeof:Symbol.for('react.element'),type:f.elementType,key:null,props:f.memoizedProps},exports);
   occurrences.push({path:location,tree});
  }
  if(hosts.has(f.stateNode)){hostPaths.set(f.stateNode,location);if(f.stateNode.nodeType===1)paintNodes.push(f.stateNode);}walk(f.child,location);
 }};walk(root);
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
