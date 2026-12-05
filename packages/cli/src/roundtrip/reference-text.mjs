// Serialized with the native runtime: derive the input from its authenticated declaration.
export function referenceTextValue(profile,binding){
  const name=profile.appearance.parts[binding.textOverride]?.binds?.text,props=profile.appearance.props??[],matches=props.filter(p=>p.name===name);
  if(!name||matches.length!==1||matches[0].type!=='text'||typeof matches[0].prop!=='string'||!matches[0].prop||[...props,...(profile.appearance.axes??[])].filter(p=>p.prop===matches[0].prop).length!==1||!Object.hasOwn(binding.inputs,matches[0].prop)||typeof binding.inputs[matches[0].prop]!=='string')throw Error('reference-text-input-property');
  return binding.inputs[matches[0].prop];
}
// Only declared TEXT width and its proven direct HUG consequence may change.
export function textInvariants(instance, main, binding, profile, stable, owner, value=referenceTextValue(profile,binding)) {
  const ns='ds_contracts_roundtrip_v1',fail=reason=>{throw Error('reference-text-'+reason);};
  const same=(a,b,reason)=>{if(stable(a)!==stable(b))fail(reason);};
  const byPart=(root,part)=>[root,...root.findAll()].filter(n=>n.getSharedPluginData(ns,'part')===part);
  const target=binding.textOverride,definition=profile.appearance.parts[target],name=definition?.binds?.text;
  if(!name||definition.kind!=='text')fail('target');
  const bare=definition.textNode!==true;
  const keys=Object.keys(owner.componentPropertyDefinitions).filter(k=>k.replace(/#[0-9:]+$/,'')===name);
  if(keys.length!==1||owner.componentPropertyDefinitions[keys[0]].type!=='TEXT')fail('property');
  const text=byPart(instance,target),original=byPart(main,target);
  if(text.length!==1||original.length!==1||text[0].type!=='TEXT'||original[0].type!=='TEXT')fail('target-count');
  if(typeof value!=='string'||!value||/[\r\n\u2028\u2029]/.test(value))fail('single-line');
  if(text[0].characters!==value)fail('characters');
  same(text[0].componentPropertyReferences,{characters:keys[0]},'property-binding');
  same(original[0].componentPropertyReferences,{characters:keys[0]},'main-property-binding');
  const metadata=n=>Object.fromEntries(n.getSharedPluginDataKeys(ns).sort().map(k=>[k,n.getSharedPluginData(ns,k)]));
  if(instance.name!==binding.part)fail('instance-name');
  same(metadata(instance),{...metadata(main),part:binding.part},'instance-metadata');
  const semantics=n=>Object.fromEntries(n.getSharedPluginDataKeys('ds_contracts').sort().map(k=>[k,n.getSharedPluginData('ds_contracts',k)]));
  same(semantics(instance),semantics(main),'instance-semantics');
  const overrideIds=new Set();
  for(const o of instance.overrides){if(overrideIds.has(o.id)||o.id!==instance.id||new Set(o.overriddenFields).size!==o.overriddenFields.length||o.overriddenFields.some(f=>!['name','pluginData',...(bare?['width','height']:[])].includes(f)))fail('direct-override');overrideIds.add(o.id);}
  if(instance.scaleFactor!==1)fail('instance-scale');
  const linear=n=>n.relativeTransform.map(row=>row.slice(0,2));
  same(linear(instance),[[1,0],[0,1]],'root-transform');
  for(const n of instance.findAll()){
    const matches=byPart(main,n.getSharedPluginData(ns,'part'));if(matches.length!==1)fail('part-owner');
    same(n.relativeTransform,matches[0].relativeTransform,'descendant-transform');
    for(const k of ['minWidth','maxWidth','minHeight','maxHeight','layoutGrow','layoutAlign'])same(n[k],matches[0][k],'descendant-'+k);
  }
  if(bare){
    if(!/^\S+(?: \S+)*$/u.test(value)||!/^\S+(?: \S+)*$/u.test(original[0].characters))fail('bare-whitespace');
    const root=profile.appearance.parts.root;
    if(Object.keys(profile.appearance.parts).length!==2||definition.parent!=='root'||root?.kind!=='frame'||[root,definition].some(p=>p.presentWhen||p.sizing?.length!==2||p.sizing.some(s=>s!=='hug')))fail('bare-profile');
    for(const [r,t]of [[main,original[0]],[instance,text[0]]]){
      same(linear(r),[[1,0],[0,1]],'bare-root-transform');
      if(r.children?.length!==1||r.children[0]!==t||t.parent!==r||r.strokes.length)fail('bare-ownership');
      for(const [k,v]of Object.entries({layoutMode:'HORIZONTAL',layoutWrap:'NO_WRAP',primaryAxisSizingMode:'AUTO',counterAxisSizingMode:'AUTO',layoutSizingHorizontal:'HUG',layoutSizingVertical:'HUG',minWidth:null,maxWidth:null,minHeight:null,maxHeight:null}))same(r[k],v,'bare-'+k);
      if(![r.width,r.height,t.width,t.height].every(v=>Number.isFinite(v)&&v>0)||![r.paddingTop,r.paddingRight,r.paddingBottom,r.paddingLeft].every(v=>Number.isFinite(v)&&v>=0)||r.width!==r.paddingLeft+t.width+r.paddingRight||r.height!==r.paddingTop+t.height+r.paddingBottom||t.x!==r.paddingLeft||t.y!==r.paddingTop)fail('bare-hug-consequence');
    }
  }
  const t=text[0],host=t.parent;
  if(!host||t.x<(host.paddingLeft??0)||t.y<(host.paddingTop??0)||t.x+t.width>host.width-(host.paddingRight??0)||t.y+t.height>host.height-(host.paddingBottom??0))fail('text-overflow');
  const fields=['fontName','fontSize','fontWeight','lineHeight','letterSpacing','textCase','textDecoration','textAlignHorizontal','textAlignVertical','fills','boundVariables','componentPropertyReferences','relativeTransform','height','layoutAlign','layoutGrow','constraints'];
  const ranges=['fontName','fontSize','fontWeight','textCase','textDecoration','fills','textStyleId','fillStyleId','hyperlink','indentation','listOptions','lineHeight','letterSpacing'];
  const constraints={textAutoResize:'WIDTH_AND_HEIGHT',textTruncation:'DISABLED',maxLines:null,layoutSizingHorizontal:'HUG',layoutSizingVertical:'HUG',minWidth:null,maxWidth:null,minHeight:null,maxHeight:null,textAlignVertical:'TOP',paragraphIndent:0,paragraphSpacing:0,listSpacing:0,textStyleId:'',fillStyleId:'',hyperlink:null};
  for(const n of [text[0],original[0]]){
    for(const [k,v]of Object.entries(constraints))same(n[k],v,'constraint-'+k);
    same(linear(n),[[1,0],[0,1]],'text-transform');
    if(!n.visible||n.hasMissingFont||n.lineHeight?.unit!=='PIXELS'||n.letterSpacing?.unit!=='PIXELS'||n.textDecoration!=='NONE'||!Number.isFinite(n.width)||n.width<=0)fail('unsupported-format');
    same(n.openTypeFeatures,{},'open-type-features');
    for(const [axis,value]of Object.entries(n.fontName.variationSettings??{}))if(!Object.hasOwn({wght:n.fontWeight,slnt:0,ital:0,wdth:100},axis)||value!==({wght:n.fontWeight,slnt:0,ital:0,wdth:100})[axis])fail('variation-settings');
    const segments=n.getStyledTextSegments(ranges);
    if(segments.length!==1||segments[0].start!==0||segments[0].end!==n.characters.length)fail('mixed-range');
    same(segments[0].listOptions,{type:'NONE'},'list');same(segments[0].indentation,0,'indentation');
  }
  same(Object.fromEntries(fields.map(k=>[k,text[0][k]])),Object.fromEntries(fields.map(k=>[k,original[0][k]])),'format-or-geometry');
  const normalized=n=>n.getStyledTextSegments(ranges).map(({characters,start,end,...rest})=>rest);
  same(normalized(text[0]),normalized(original[0]),'range-format');
  return {part:target,property:keys[0],text:value,width:text[0].width,height:text[0].height};
}
