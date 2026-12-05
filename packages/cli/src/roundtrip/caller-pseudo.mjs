import assert from 'node:assert/strict';
// Derived on a separate blank page; never insert calibration DOM into authored content.
export async function callerPolicy(page,epoch,P,variant,clock){
 const policy={assets:P.capture.storyOwnership?[]:Object.values(P.dependencies).map(d=>d.selector),pseudo:[]};
 if(!epoch)return policy;epoch.verify();
 for(const d of epoch.resolution.declarations[variant.key]){
  const child=epoch.resolution.children[d.member];if(!child.hitArea)continue;
  assert(!P.capture.storyOwnership,'caller-context-behavior-source-only');
  const selected=child.profile.appearance.variants.find(v=>v.key===d.variant);
  assert(selected&&!selected.captureState,'caller-context-behavior-state-not-supported');
  const baseline=await page.context().newPage(),calibration=await page.context().newPage();
  try{
   for(const p of [baseline,calibration])await p.clock.setFixedTime(new Date(clock));
   await baseline.setContent(epoch.read(child.preview));await baseline.addScriptTag({content:'window.__name=f=>f;'});
   await baseline.evaluate(async props=>{await document.fonts.ready;window.render(props);},{...child.profile.capture.props,...selected.props});
   await baseline.waitForTimeout(100);
   const root=await baseline.locator(child.profile.appearance.parts.root.selector).evaluate(n=>{
    if(n.tagName!=='BUTTON')throw Error('caller-context-behavior-root');const r=n.getBoundingClientRect();return {width:r.width,height:r.height};
   });
   assert(root.width>0&&root.height>0&&Number.isFinite(child.hitArea.minimum)&&child.hitArea.minimum>0,'caller-context-hit-geometry');
   const value=await calibration.evaluate(({root,minimum})=>{
    const host=document.createElement('div'),n=document.createElement('div');
    host.style.cssText=`all:initial;position:absolute;left:0;top:0;width:${root.width}px;height:${root.height}px`;
    n.style.cssText=`all:initial;display:block;box-sizing:border-box;position:absolute;left:50%;top:50%;width:max(100%,${minimum}px);height:max(100%,${minimum}px);transform:translate(-50%,-50%)`;
    host.append(n);document.body.append(host);const a=host.getBoundingClientRect(),b=n.getBoundingClientRect(),s=getComputedStyle(n);
    return {root,minimum,css:Object.fromEntries(['width','height','left','top','transform'].map(k=>[k,s.getPropertyValue(k)])),relative:{x:b.x-a.x,y:b.y-a.y,width:b.width,height:b.height}};
   },{root,minimum:child.hitArea.minimum});
   policy.pseudo.push({...child.hitArea,member:d.member,path:d.path,calibration:value});
  }finally{await baseline.close();await calibration.close();}
 }
 epoch.verify();return policy;
}
// Comparison only. Accepted ownership and nonpainting guards must already have run.
export function zeroEdgePseudo(rows){return rows.map((r,i)=>{
 if(i!==0||r.tag!=='BUTTON'||!r.pseudo)return r;
 const normalize=(css,kind)=>{const list=Array.isArray(css),s=list?Object.fromEntries(css):css;
  const edges=['top','right','bottom','left','block-start','block-end','inline-start','inline-end'];
  if(!['content-box','border-box'].includes(s['box-sizing'])||(kind==='::before'?s.content!=='""':kind!=='::after'||!['none','normal'].includes(s.content))||edges.some(k=>s['padding-'+k]!=='0px'||s['border-'+k+'-width']!=='0px'))return css;
  return list?css.map(([k,v])=>[k,k==='box-sizing'?'zero-edge-equivalent':v]):{...s,'box-sizing':'zero-edge-equivalent'};
 };
 return {...r,pseudo:Array.isArray(r.pseudo)?r.pseudo.map(p=>({...p,css:normalize(p.css,p.kind)})):{...r.pseudo,styles:r.pseudo.styles.map(p=>({...p,css:normalize(p.css,p.kind)}))}};
 });
}
