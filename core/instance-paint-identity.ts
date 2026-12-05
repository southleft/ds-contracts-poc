import {observeSolidFillComposition} from '../extract/figma/solid-fill-observation.js';
import {qualifySolidFillColorBinding} from '../extract/figma/solid-fill-binding.js';

/** Normalize independently owned descendant evidence only for the color opt-in. */
export function instancePaintIdentityView(source:Record<string,unknown>) {
  const dump=structuredClone(source),fail=():never=>{throw Error('captured-scalar-identity-invalid:instance-paint-witness');};
  const object=(v:any)=>v&&typeof v==='object'&&!Array.isArray(v);
  const walk=(v:any)=>{
    if(!object(v)&&!Array.isArray(v))return;
    const w=v.instancePrimaryFillBinding;
    if(v.instancePrimaryFill?.var&&w===undefined)fail();
    if(w!==undefined){
      const hint=v.instancePrimaryFill,g=v.instanceGeometry;
      if(!object(w)||Object.keys(w).some(k=>!['version','instanceId','componentId','ownerId','path','channel','paintIndex','paints','variableId','consumer'].includes(k))||
        w.version!==1||v.type!=='INSTANCE'||!hint?.var||w.instanceId!==v.nodeId||g?.nodeId!==w.instanceId||g?.componentId!==w.componentId||
        ![w.instanceId,w.componentId,w.ownerId,w.variableId].every(id=>typeof id==='string'&&id)||
        w.channel!==(hint.stroke===true?'stroke':'fill')||!Array.isArray(w.path)||w.path.length>60||!Array.isArray(w.paints)||Array.from(w.paints).some((p:any)=>!object(p)||p.visible!==undefined&&typeof p.visible!=='boolean'))fail();
      const ids=new Set([w.instanceId]);
      for(const step of w.path){
        if(!object(step)||Object.keys(step).some(k=>!['nodeId','index'].includes(k))||typeof step.nodeId!=='string'||!step.nodeId||ids.has(step.nodeId)||!Number.isSafeInteger(step.index)||step.index<0)fail();
        ids.add(step.nodeId);
      }
      if((w.path.at(-1)?.nodeId??w.instanceId)!==w.ownerId||!Number.isSafeInteger(w.paintIndex)||w.paintIndex<0||
        w.paints.findIndex((p:any)=>p?.visible!==false)!==w.paintIndex)fail();
      const observed=observeSolidFillComposition(w.paints,true);
      if(!observed||!('paint'in observed)||observed.variableId!==w.variableId||observed.paint.blendMode!=='NORMAL'||
        (hint.alpha??1)!==observed.paint.opacity||w.consumer?.name!==hint.var)fail();
      const bound=qualifySolidFillColorBinding(observed!,{[w.variableId]:w.consumer});
      // This map belongs to the witnessed owner, not the instance root.
      w.variableConsumers={[w.variableId]:bound.consumer};delete w.consumer;
    }
    for(const [key,child]of Object.entries(v))if(key!=='instancePrimaryFillBinding')walk(child);
  };walk(dump);return dump;
}
