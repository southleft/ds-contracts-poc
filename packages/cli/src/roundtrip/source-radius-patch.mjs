export async function radiusPatch(context,basePatch){
 const {R,figma,shot,stable}=context,original=await shot(R.expected.tokens),undo=[];
 const desired=new Map(R.appearance.variants.map(v=>[v.key,v])),seen=new Set();
 if(desired.size!==R.expected.variants.length)throw Error('variant inventory changed');
 for(const e of R.sourceDelta){const key=JSON.stringify([e.variant,e.part]);if(seen.has(key)||desired.get(e.variant)?.parts[e.part]?.kind!=='frame'||desired.get(e.variant).parts[e.part].styles.radius!==e.after)throw Error('delta differs from desired appearance');seen.add(key);}
 for(const v of R.expected.variants){const next=desired.get(v.key);if(!next||stable(Object.keys(next.parts).sort())!==stable(Object.keys(v.parts).sort()))throw Error('part inventory changed');for(const [id,p] of Object.entries(v.parts))if(next.parts[id].kind==='frame'&&next.parts[id].styles.radius!==p.styles.radius&&!seen.has(JSON.stringify([v.key,id])))throw Error('unreviewed desired radius');}
 const intended=JSON.parse(JSON.stringify(R.expected));
 for(const e of R.sourceDelta){const p=intended.variants.find(v=>v.key===e.variant)?.parts[e.part];if(!p||p.tokens.radius||e.field!=='radius'||p.styles.radius!==e.before||!Number.isFinite(e.after)||e.after<0)throw Error('source delta baseline mismatch');p.styles.radius=e.after;}
 for(const [id,c] of Object.entries(intended.components))c.revision=context.B.components[id].revision;
 if(stable(original)===stable(intended))return {status:'unchanged',created:0,snapshot:original};
 if(stable(original)!==stable(R.expected))throw Error('native revision conflict');
 const expected=JSON.parse(JSON.stringify(R.expected));
 try{
  for(const e of R.sourceDelta){
   if(e.field!=='radius'||!Number.isFinite(e.after)||e.after<0)throw Error('unsupported source delta');
   const variant=expected.variants.find(v=>v.key===e.variant),part=variant?.parts[e.part];
   if(!part||part.tokens.radius||part.styles.radius!==e.before)throw Error('source delta baseline mismatch');
   const node=await figma.getNodeByIdAsync(part.id);
   if(!node||!['FRAME','COMPONENT'].includes(node.type)||node.cornerRadius!==e.before)throw Error('source radius target mismatch');
   const prior=node.cornerRadius;undo.push(()=>{if(node.cornerRadius===prior)return;if(node.cornerRadius!==e.after)throw Error('concurrent native edit prevents rollback');node.cornerRadius=prior;});
   node.cornerRadius=e.after;part.styles.radius=e.after;
  }
  const actual=await shot(R.expected.tokens);
  if(stable(actual)!==stable(expected))throw Error('source radius patch changed other fields');
  for(const [id,node] of Object.entries(context.components)){const old=node.getSharedPluginData('ds_contracts_roundtrip_v1','contract-revision'),next=context.B.components[id].revision;undo.push(()=>{const current=node.getSharedPluginData('ds_contracts_roundtrip_v1','contract-revision');if(current===old)return;if(current!==next)throw Error('concurrent revision prevents rollback');node.setSharedPluginData('ds_contracts_roundtrip_v1','contract-revision',old);});}
  const result=await basePatch({...context,R:{...R,expected},before:actual});
  if(stable(await shot())!==stable(intended))throw Error('final projection differs from reviewed appearance');
  return {...result,before:original};
 }catch(error){const failures=[];for(const restore of undo.reverse())try{restore();}catch(e){failures.push(e.message);}if(failures.length)throw Error(error.message+'; rollback incomplete: '+failures.join('; '));throw error;}
}
