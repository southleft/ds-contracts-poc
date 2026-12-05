// Plain CSF objects only; project annotations and Storybook runtime are not loaded.
export function renderStory(React,module,Component,name,captureProps,variantProps){
 const fail=message=>{throw Error(message);},record=value=>value&&typeof value==='object'&&[null,Object.prototype].includes(Object.getPrototypeOf(value))&&Reflect.ownKeys(value).every(k=>typeof k==='string'&&Object.hasOwn(Object.getOwnPropertyDescriptor(value,k),'value'));
 if(!record(module.default)||module.default.component!==Component)fail('story-component-identity-mismatch');
 if(!Object.hasOwn(module,name)||!record(module[name]))fail('story-object-export-required');
 const meta=module.default,story=module[name];
 for(const item of [meta,story]){
  for(const channel of ['decorators','loaders','play','beforeEach','experimental_afterEach','globals','mount'])if(Object.hasOwn(item,channel))fail('unsupported-story-context:'+channel);
  if(item.args!==undefined&&!record(item.args))fail('story-args-object-required');
  if(item.render!==undefined&&typeof item.render!=='function')fail('story-render-function-required');
 }
 const args={...meta.args,...story.args,...captureProps,...variantProps};
 if(Object.hasOwn(args,'key')||Object.hasOwn(args,'ref')||Object.hasOwn(args,'__proto__'))fail('story-reserved-input');
 const context=new Proxy({},Object.fromEntries(['get','set','has','ownKeys','getOwnPropertyDescriptor','getPrototypeOf','setPrototypeOf','defineProperty','deleteProperty','isExtensible','preventExtensions'].map(k=>[k,()=>fail('unsupported-story-render-context')])));
 const renderer=story.render??meta.render,element=renderer?renderer(args,context):React.createElement(Component,args);
 if(!React.isValidElement(element)||element.type!==Component)fail('story-root-identity-mismatch');
 for(const key of Object.keys(args))if(!Object.hasOwn(element.props,key)||!Object.is(element.props[key],args[key]))fail('story-render-overrode-input:'+key);
 return element;
}
