import {referenceTextValue} from './reference-text.mjs';
// Exact native references: read/create; borrowed mains never enter parent rollback.
export async function borrowedNative(spec, figma, invoke, read, textGuard, textValue=referenceTextValue) {
  const groups=spec.variantBindings??{'*':spec.bindings},group=key=>{if(!spec.variantBindings)return spec.bindings;if(!Object.hasOwn(spec.variantBindings,key))throw Error('component-reference-parent-variant');return spec.variantBindings[key];};
  const ns = 'ds_contracts_roundtrip_v1', contexts = Object.create(null), mains = Object.create(null);
  const fail = message => { throw Error('component-reference-' + message); };
  const wrap = (node, overrides) => new Proxy(node, { get(target, key) {
    if (Object.hasOwn(overrides, key)) return overrides[key];
    const value = Reflect.get(target, key, target);
    return typeof value === 'function' ? value.bind(target) : value;
  } });
  const withoutIds = value => JSON.parse(JSON.stringify(value, (key, v) => key === 'id' ? undefined : v));
  for (const [id, child] of Object.entries(spec.children)) {
    await invoke(child.request, async context => { if(context.B.root===id)contexts[id] = context; return read(context); });
    if (!contexts[id]?.board) fail('child-missing');
  }
  const definitions = c => {
    const appearance=c.parent.appearance,raw=c.components[c.B.root].componentPropertyDefinitions,name=key=>key.replace(/#[0-9]+:[0-9]+(?::[0-9]+)?$/,'');
    const actual=Object.fromEntries(Object.entries(raw).map(([key,p])=>[name(key),{type:p.type,defaultValue:p.defaultValue,...(p.type==='VARIANT'?{variantOptions:[...p.variantOptions].sort()}: {})}]));
    const expected=Object.fromEntries((appearance.axes??[]).map(a=>[a.name,{type:'VARIANT',defaultValue:String(appearance.variants[0].axes[a.name]),variantOptions:[...new Set(appearance.variants.map(v=>String(v.axes[a.name])))].sort()}]));
    for(const p of appearance.props??[])if(Object.values(appearance.parts).some(part=>part.binds?.text===p.name))expected[p.name]={type:'TEXT',defaultValue:p.default};
    if(Object.keys(raw).length!==Object.keys(actual).length||c.stable(actual)!==c.stable(expected))fail('child-properties-changed');
    return Object.fromEntries(Object.keys(raw).map(key=>[name(key),key]));
  };
  const envelope = (node, c, leaves=[]) => {
    if(c.reference&&!leaves.length)leaves=c.reference.leaves(node,node.getSharedPluginData(ns,'variant'));
    const parts=c.parent.appearance.parts,keys=definitions(c);
    const normal=n=>{if(n.isMask||n.cornerSmoothing||n.blendMode&&!['NORMAL','PASS_THROUGH'].includes(n.blendMode))fail('unsupported-compositing');};
    for(let n=node.parent;n;n=n.parent)normal(n);
    const visit=(n,part)=>{
      const text=parts[part].binds?.text;if(c.stable(n.componentPropertyReferences??{})!==c.stable(text?{characters:keys[text]}:{}))fail('child-property-binding-changed');
      normal(n);if(leaves.includes(n)){if(n.type!=='INSTANCE')fail('child-type-changed');return;}if(part!=='root'&&n.type!==(parts[part].kind==='text'?'TEXT':'FRAME'))fail('child-type-changed');
      for(const p of [...(n.fills??[]),...(n.strokes??[])])if(p.visible===false||p.blendMode&&p.blendMode!=='NORMAL')fail('unsupported-paint');
      const expected=Object.keys(parts).filter(key=>parts[key].parent===part).sort((a,b)=>(parts[a].order??0)-(parts[b].order??0));
      const children=n.children??[];if(c.stable(children.map(child=>child.getSharedPluginData(ns,'part')))!==c.stable(expected))fail('ordered-subtree-changed');
      children.forEach((child,i)=>visit(child,expected[i]));
    };visit(node,'root');
  };
  const verify = async () => {
    for (const [id, child] of Object.entries(spec.children)) {
      const actual=await invoke(child.request,async context=>{if(context.B.root===id)contexts[id]=context;return read(context);}),c=contexts[id];
      if (c.stable(actual) !== c.stable(child.native)) fail('child-changed');
      const expected = Object.fromEntries(Object.values(child.native.tokens).map(t => [t.collection, t.mode]));
      for (const binding of Object.values(groups).flatMap(g=>Object.values(g))) if (binding.member === id) {envelope(mains[binding.mainId],c);for (const node of [mains[binding.mainId], ...mains[binding.mainId].findAll()]) modes(node, expected, child.request.references?{child,binding,root:mains[binding.mainId]}:null);}
    }
  };
  const modes = (node, expected, owner) => {
    let required=expected;
    if(owner){
      // Borrowed subtrees are checked in their own namespace by the recursive reader.
      // Missing unused owner modes are allowed; used, wrong and explicit modes are not.
      required={};
      const {child,binding,root}=owner,mapped=child.request.references.variantBindings;
      if(mapped&&!Object.hasOwn(mapped,binding.key))fail('parent-variant');
      const bindings=mapped?mapped[binding.key]:child.request.references.bindings;
      let borrowed=false;
      for(let n=node;n&&n.id!==root.id;n=n.parent){
        if(n.type==='INSTANCE'&&Object.hasOwn(bindings,n.getSharedPluginData(ns,'part'))){borrowed=true;break;}
      }
      if(!borrowed){
        const selected=child.native.variants.find(v=>v.key===binding.key),part=node.id===root.id?'root':node.getSharedPluginData(ns,'part');
        if(!Object.hasOwn(selected.parts,part))fail('mode-owner-part');
        const visiting=new Set(),add=id=>{
          if(visiting.has(id))fail('mode-alias-cycle');
          visiting.add(id);
          if(!Object.hasOwn(child.native.tokens,id))fail('mode-token-missing');
          const token=child.native.tokens[id];required[token.collection]=token.mode;
          if(token.alias)add(token.alias);
          visiting.delete(id);
        };
        for(const id of Object.values(selected.parts[part].tokens))add(id);
      }
    }
    for (let current = node; current; current = current.parent)
      if (Object.keys(current.explicitVariableModes ?? {}).some(id => Object.hasOwn(expected, id))) fail('explicit-mode');
    for (const [id, mode] of Object.entries(expected)) if (node.resolvedVariableModes[id] !== mode&&(Object.hasOwn(required,id)||Object.hasOwn(node.resolvedVariableModes,id))) fail('resolved-mode');
  };
  for (const binding of Object.values(groups).flatMap(g=>Object.values(g))) {
    const c = contexts[binding.member], child = spec.children[binding.member];
    const main = await figma.getNodeByIdAsync(binding.mainId);
    if (main?.type !== 'COMPONENT' || !child.native.variants.some(v => v.id === main.id && v.key === binding.key)) fail('main-missing');
    mains[binding.mainId] = main;
    const expected = Object.fromEntries(Object.values(child.native.tokens).map(t => [t.collection, t.mode]));
    for (const node of [main, ...main.findAll()]) modes(node, expected, child.request.references?{child,binding,root:main}:null);
    if (c.components[c.B.root].id !== binding.setId) fail('set-changed');
  }
  await verify();
  const inspect = async (part, instance, key) => {
    const binding = group(key)[part], child = spec.children[binding.member], c = contexts[binding.member];
    if (instance.type !== 'INSTANCE' || (await instance.getMainComponentAsync())?.id !== binding.mainId) fail('instance-main-changed');
    const selected = child.native.variants.find(v => v.key === binding.key);
    const properties = Object.fromEntries(Object.entries(instance.componentProperties).map(([key, p]) => [key, {type: p.type, value: p.value}]));
    const expectedProperties = Object.fromEntries(Object.entries(c.components[c.B.root].componentPropertyDefinitions).map(([key, p]) => [key, {type: p.type, value: p.type === 'VARIANT' ? selected.axes[key] : p.defaultValue}]));
    if(binding.textOverride){const property=definitions(c)[child.profile.appearance.parts[binding.textOverride].binds.text];expectedProperties[property]={type:'TEXT',value:textValue(child.profile,binding)};textGuard(instance,mains[binding.mainId],{...binding,part},child.profile,c.stable,c.components[c.B.root],textValue(child.profile,binding));}
    if (c.stable(properties) !== c.stable(expectedProperties)) fail('instance-props-changed');
    envelope(instance,c);
    const nodes = [instance, ...instance.findAll()], mainNodes = [mains[binding.mainId], ...mains[binding.mainId].findAll()];
    if (nodes.length !== mainNodes.length) fail('instance-structure-changed');
    const expectedModes = Object.fromEntries(Object.values(child.native.tokens).map(t => [t.collection, t.mode]));
    for (const node of nodes) modes(node, expectedModes, child.request.references?{child,binding,root:instance}:null);
    for (const node of mainNodes) modes(node, expectedModes, child.request.references?{child,binding,root:mains[binding.mainId]}:null);
    const single = c.parent.appearance.axes?.length === 0;
    // Actual INSTANCE/main identity was checked above; reuse the main's reader shape without changing the node.
    const root = wrap(instance, {...(single?{type:'COMPONENT'}:{}),getSharedPluginData: (namespace, key) => namespace === ns && key === 'part' ? 'root' : instance.getSharedPluginData(namespace, key)});
    const set = single ? root : wrap(c.components[c.B.root], {children: [root]});
    const actual = await (c.reference?context=>c.reference.read(context):read)({...c, components: {...c.components, [c.B.root]: set}});
    const normalized=value=>{const v=withoutIds(value);if(binding.textOverride){delete v.parts[binding.textOverride].styles.text;delete v.parts[binding.textOverride].styles.width;if(child.profile.appearance.parts[binding.textOverride].textNode!==true)delete v.parts.root.styles.width;}return v;};
    if (c.stable(normalized(actual.variants[0])) !== c.stable(normalized(selected))) fail('instance-subtree-changed');
    return {id: instance.id, main: binding.mainId, member: binding.member, key: binding.key, ...(binding.callerContext?{callerContext:binding.callerContext}:{inputs:binding.inputs})};
  };
  return {
    verify,
    leaves: (node,key)=>node.findAll(n=>{
      const bindings=group(key);
      if(!Object.hasOwn(bindings,n.getSharedPluginData(ns,'part')))return false;
      for(let p=n.parent;p&&p.id!==node.id;p=p.parent)
        if(p.type==='INSTANCE'&&Object.hasOwn(bindings,p.getSharedPluginData(ns,'part')))return false;
      return true;
    }),
    has: (part,key) => Object.hasOwn(group(key), part),
    async create(part,key){const binding=group(key)[part],main=mains[binding.mainId],c=contexts[binding.member];if(binding.textOverride){const targets=main.findAll(n=>n.getSharedPluginData(ns,'part')===binding.textOverride);if(targets.length!==1||targets[0].type!=='TEXT')fail('text-target');await figma.loadFontAsync(targets[0].fontName);}const instance=main.createInstance();try{if(binding.textOverride){const property=definitions(c)[spec.children[binding.member].profile.appearance.parts[binding.textOverride].binds.text];instance.setProperties({[property]:textValue(spec.children[binding.member].profile,binding)});}return instance;}catch(error){instance.remove();throw error;}},
    async read(c) {
      await verify();
      if (!c.board) return null;
      const set = c.components[c.B.root], single = c.parent.appearance.axes?.length === 0;
      const roots = single ? [set] : set.children, proxies = [], references = Object.create(null);
      for (const root of roots) {
        const key=root.getSharedPluginData(ns,'variant'),bindings=group(key);if(!bindings)fail('parent-variant');
        const instances = [], facts = Object.create(null);
        for (const part of Object.keys(bindings)) {
          const found = root.findAll(n => {if(n.getSharedPluginData(ns,'part')!==part)return false;for(let p=n.parent;p&&p.id!==root.id;p=p.parent)if(p.type==='INSTANCE'&&Object.hasOwn(bindings,p.getSharedPluginData(ns,'part')))return false;return true;});
          if (found.length !== 1) fail('occurrence-count');
          facts[part] = await inspect(part, found[0],key); instances.push(found[0]);
        }
        envelope(root,c,instances);
        const owned = node => { for (let p = node.parent; p && p.id !== root.id; p = p.parent) if (instances.includes(p)) return false; return true; };
        // Child bindings were checked in the child's own namespace above. They are
        // not parent-owned bindings and must never be written through its token map.
        const parentView = node => instances.includes(node) ? wrap(node, {boundVariables: {}}) : node;
        const proxy = wrap(root, {findAll: predicate => root.findAll(n => owned(n) && (!predicate || predicate(n))).map(parentView)});
        proxies.push(proxy); references[root.getSharedPluginData(ns, 'variant')] = facts;
      }
      const parentSet = single ? proxies[0] : wrap(set, {children: proxies});
      const result = await read({...c, components: {...c.components, [c.B.root]: parentSet}});
      await verify();
      return {...result, references};
    },
  };
}
