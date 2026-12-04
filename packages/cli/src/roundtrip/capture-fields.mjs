import assert from 'node:assert/strict';
// Pinned Chromium read only: use the actual UA placeholder text range, never a replacement span.
export async function readFieldPlaceholders(page,P){
 const entries=Object.entries(P.appearance.parts).filter(([,p])=>p.fieldPlaceholder===true);if(!entries.length)return {};
 const session=await page.context().newCDPSession(page),out={};
 try{const {root}=await session.send('DOM.getDocument',{depth:-1,pierce:true}),nodes=new Map();const walk=n=>{nodes.set(n.nodeId,n);for(const c of [...n.children??[],...n.shadowRoots??[]])walk(c);};walk(root);
  for(const [id,p]of entries){const parent=P.appearance.parts[p.parent];assert(parent?.fieldBox===true&&parent.selector===p.selector&&p.kind==='text'&&p.sizing.every(s=>s==='hug'),'field-placeholder-owner');
   const {nodeIds}=await session.send('DOM.querySelectorAll',{nodeId:root.nodeId,selector:p.selector});assert.equal(nodeIds.length,1,'field-placeholder-host');
   const host=nodes.get(nodeIds[0]);assert(host?.nodeName==='INPUT'&&host.attributes?.some((s,i)=>s==='type'&&host.attributes[i+1]==='text')&&host.shadowRoots?.length===1&&host.shadowRoots[0].shadowRootType==='user-agent','field-placeholder-shadow');
   const targets=host.shadowRoots[0].children.filter(n=>n.attributes?.some((s,i)=>s==='pseudo'&&n.attributes[i+1]==='-webkit-input-placeholder'));assert.equal(targets.length,1,'field-placeholder-identity');
   const {object}=await session.send('DOM.resolveNode',{nodeId:targets[0].nodeId});
   try{const {result,exceptionDetails}=await session.send('Runtime.callFunctionOn',{objectId:object.objectId,returnByValue:true,functionDeclaration:`function(){const n=this.getRootNode().host,s=getComputedStyle(this),h=getComputedStyle(n),r=document.createRange();r.selectNodeContents(this);const box=r.getBoundingClientRect(),host=n.getBoundingClientRect(),px=k=>parseFloat(h[k])||0;return {attributes:n.getAttributeNames().sort(),readOnly:n.readOnly,direction:h.direction,writingMode:h.writingMode,textIndent:h.textIndent,type:n.type,value:n.value,disabled:n.disabled,required:n.required,valueColor:h.color,host:host.toJSON(),text:this.textContent,placeholder:n.placeholder,typography:Object.fromEntries(['fontFamily','fontStyle','fontWeight','fontSize','lineHeight','letterSpacing','textAlign','textTransform','textDecorationLine'].map(k=>[k,h[k]])),scroll:n.scrollLeft,range:box.toJSON(),content:{left:host.left+px('borderLeftWidth')+px('paddingLeft'),right:host.right-px('borderRightWidth')-px('paddingRight'),top:host.top+px('borderTopWidth')+px('paddingTop'),bottom:host.bottom-px('borderBottomWidth')-px('paddingBottom')},styles:Object.fromEntries(['display','opacity','transform','filter','backgroundImage','textShadow','position','textAlign','textTransform','textDecorationLine','fontFamily','fontStyle','fontWeight','fontSize','lineHeight','letterSpacing','color'].map(k=>[k,s[k]]))};}`});
    const v=result.value;assert(!exceptionDetails&&v?.type==='text'&&v.value===''&&v.placeholder&&v.text===v.placeholder&&v.scroll===0,'field-placeholder-not-empty-text-input');
    assert(!v.readOnly&&v.attributes.every(k=>['type','placeholder','disabled','required','class','style','id'].includes(k)||k.startsWith('data-')),'field-undeclared-input-attributes');
    assert(['left','start'].includes(v.styles.textAlign)&&v.direction==='ltr'&&v.writingMode==='horizontal-tb'&&v.textIndent==='0px','field-placeholder-alignment-unsupported');
    assert(Object.entries(v.typography).every(([k,value])=>v.styles[k]===value),'field-placeholder-typography-differs-from-input');
    assert(v.range.width>0&&v.range.height>0&&v.range.left>=v.content.left-.01&&v.range.right<=v.content.right+.01&&v.range.top>=v.content.top-.01&&v.range.bottom<=v.content.bottom+.01,'field-placeholder-clipped-or-unobserved');
    out[id]={text:v.text,range:v.range,styles:v.styles,host:v.host,disabled:v.disabled,required:v.required,valueColor:v.valueColor,typography:v.typography};
   }finally{await session.send('Runtime.releaseObject',{objectId:object.objectId});}
  }return out;
 }finally{await session.detach();}
}
