import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { capturedTokensFromDump, capturedTokensDocument } from '../../../core/captured-tokens.js';
import { applyCapturedAliasTrees } from '../../../core/captured-aliases.js';
import { flattenTokens, type TokenTreeInput } from '../../../core/tokens.js';
import { applyLinkedScope } from '../../../playground/src/engine/linked-scope.js';
import { emitTokensCss, tokensCssLayers } from '../../../core/emit-tokens-css.js';
import {scalarIdentityView,originalScalarNames} from '../../../core/captured-scalar-identity.js';

const value = {r: Math.fround(37/255), g: Math.fround(99/255), b: Math.fround(235/255), a: 1};
const primitive = {id:'p', name:'custom/blue', collectionId:'primitives', modeId:'p-light', modeName:'Light', resolvedType:'COLOR', value, selectedValue:value};
const semantic = {...primitive, id:'s', name:'brand/accent/600', collectionId:'semantic', modeId:'s-light', selectedValue:{type:'VARIABLE_ALIAS', id:'p'}};
const component = {...semantic, name:'color/checkbox/checked/background', collectionId:'components', modeId:'c-light', selectedValue:{type:'VARIABLE_ALIAS', id:'s'}, aliasChain:[semantic, primitive]};
delete (component as {id?:string}).id;
function dump(): any {
  return {_variables: Object.fromEntries([primitive, semantic, component].map(c=>[c.name,{type:'COLOR',value:'#2563eb'}])),
    Checkbox:{setName:'Checkbox', variants:[{variableConsumers:{c:structuredClone(component)}}]}};
}
const node = (d:any) => d.Checkbox.variants[0];
const empty:TokenTreeInput = {primitives:{},semantic:{},light:{},dark:{},brands:{}};

function scalarDump(type = 'dimension'): any {
  const value=type==='number'?500:20;
  const p={id:'np',name:'numeric/primitive',collectionId:'primitives',modeId:'p-light',modeName:'Light',resolvedType:'FLOAT',value,selectedValue:value};
  const s={...p,id:'ns',name:'numeric/semantic',collectionId:'semantics',modeId:'s-light',selectedValue:{type:'VARIABLE_ALIAS',id:'np'}};
  const c:any={...s,name:'numeric/component',collectionId:'components',modeId:'c-light',selectedValue:{type:'VARIABLE_ALIAS',id:'ns'},aliasChain:[s,p]};delete c.id;
  return {_variables:Object.fromEntries([p,s,c].map(v=>[v.name,{type:'FLOAT',value}])),Scalar:{setName:'Scalar',variants:[{name:'Default',type:'COMPONENT',
    ...(type==='number'?{text:{fontWeightVar:c.name,fontWeight:value}}:{bound:{width:c.name},fixedSize:{width:value}}),variableConsumers:{nc:c}}]}};
}
const scalarNode=(d:any)=>d.Scalar.variants[0];
const identityConvention=['captured-scalar-identity-paths'];
function duplicateScalars():any {
  const d=scalarDump(),first=scalarNode(d),second=structuredClone(first),c=second.variableConsumers.nc;
  c.selectedValue.id+='2';for(const r of c.aliasChain){r.id+='2';if(typeof r.selectedValue==='object')r.selectedValue.id+='2';}
  second.variableConsumers={nc2:c};first.children=[second];return d;
}
test('opt-in scalar identity paths preserve separate native aliases and original names',()=>{
  const d=duplicateScalars(),before=JSON.stringify(d);assert.equal(scalarIdentityView(d).dump,d);
  assert.throws(()=>capturedTokensFromDump(d),/name identity conflict/);
  const view=scalarIdentityView(d,identityConvention),layer=capturedTokensFromDump(view.dump)!;
  assert.equal(layer.count,6);assert.equal(layer.skipped.length,0);assert.equal(view.names.length,6);
  assert.equal(JSON.stringify(d),before);assert.deepEqual(scalarIdentityView(d,identityConvention),view);
  const entries=new Map(layer.entries.map(e=>[e.source!.variableId,e]));
  for(const suffix of ['', '2']){
    assert.equal(entries.get('nc'+suffix)!.reference,'{'+entries.get('ns'+suffix)!.path+'}');
    assert.equal(entries.get('ns'+suffix)!.reference,'{'+entries.get('np'+suffix)!.path+'}');
    assert.equal(entries.get('np'+suffix)!.value,'20px');
  }
  assert.notEqual(entries.get('nc')!.path,entries.get('nc2')!.path);
  const tree=originalScalarNames(layer,view.names)!.tree,leaves=[...flattenTokens(tree).values()];
  for(const n of view.names)assert(leaves.some(e=>{const s=e.extensions?.['ds-contracts-source'] as any;return s?.variableId===n.id&&s.originalName===n.name;}));
  assert(!JSON.stringify(layer.tree).includes('originalName'));
  for(const field of ['collectionId','modeId','modeName']){const changed=structuredClone(layer);(changed.entries[0].source as any)[field]='foreign';assert.throws(()=>originalScalarNames(changed,view.names),/allocated-row/);}
  const wrongPath=structuredClone(layer);wrongPath.entries[0].path='unrelated';assert.throws(()=>originalScalarNames(wrongPath,view.names),/allocated-row/);
  const reversed=duplicateScalars(),root=scalarNode(reversed),child=root.children[0];delete root.children;child.children=[root];reversed.Scalar.variants=[child];
  assert.deepEqual(scalarIdentityView(reversed,identityConvention).names,view.names);
});
test('identity allocation retains conflicting-context and observed-unit refusals',()=>{
  for(const mutate of [
    (d:any)=>{const root=scalarNode(d);root.children.push({...structuredClone(root),children:[],variableConsumers:{nc:{...structuredClone(root.variableConsumers.nc),modeId:'other'}}});},
    (d:any)=>{const root=scalarNode(d);root.variableConsumers.nc2=structuredClone(root.children[0].variableConsumers.nc2);},
    (d:any)=>scalarNode(d).children.push({bound:{width:'numeric/component'},fixedSize:{width:20}}),
    (d:any)=>{d._variables['numeric/semantic'].value=21;},
    (d:any)=>{scalarNode(d).fixedSize.width=21;},
    (d:any)=>{scalarNode(d).text={fontWeightVar:'numeric/component',fontWeight:20};},
    (d:any)=>{scalarNode(d).variableConsumers.nc.aliasChain.pop();},
    (d:any)=>{const n=scalarIdentityView(d,identityConvention).names[0];d._variables[n.allocatedName]={type:'FLOAT',value:20};},
  ]){const d=duplicateScalars();mutate(d);assert.throws(()=>capturedTokensFromDump(scalarIdentityView(d,identityConvention).dump),/captured-scalar/);}
  const d=dump(),second=structuredClone(node(d));second.variableConsumers={c2:{...second.variableConsumers.c,selectedValue:{type:'VARIABLE_ALIAS',id:'s2'},aliasChain:second.variableConsumers.c.aliasChain.map((r:any)=>({...r,id:r.id+'2',selectedValue:r.selectedValue.type?{type:'VARIABLE_ALIAS',id:r.selectedValue.id+'2'}:r.selectedValue}))}};node(d).children=[second];
  assert.throws(()=>scalarIdentityView(d,identityConvention),/numeric-alias-context/);
});

test('numeric alias graphs retain observed units through linked CSS without mutating their capture', () => {
  for(const type of ['dimension','number']) {
    const d=scalarDump(type),before=JSON.stringify(d),layer=capturedTokensFromDump(d)!;
    assert.deepEqual(layer,capturedTokensFromDump(d));assert.equal(JSON.stringify(d),before);
    const entries=flattenTokens(layer.tree);
    assert.equal(entries.get('numeric.component')!.value,'{numeric.semantic}');assert.equal(entries.get('numeric.semantic')!.value,'{numeric.primitive}');
    assert.equal(entries.get('numeric.primitive')!.value,type==='number'?'500':'20px');assert.equal(entries.get('numeric.primitive')!.type,type);
    const tree=applyLinkedScope(empty,{trees:[layer.tree],mintedTrees:[],paths:new Set(),receipts:[]});
    assert.match(emitTokensCss(tokensCssLayers(tree)).css,/--numeric-component: var\(--numeric-semantic\)/);
  }
  const d=scalarDump();scalarNode(d).fixedSize.width=Math.fround(20.1);
  for(const v of [scalarNode(d).variableConsumers.nc,...scalarNode(d).variableConsumers.nc.aliasChain]) {v.value=20.1;if(typeof v.selectedValue==='number')v.selectedValue=20.1;}
  for(const v of Object.values(d._variables) as any[])v.value=20.1;
  assert.equal(capturedTokensFromDump(d)!.entries.find(e=>e.name==='numeric/component')!.value,'20.1px');
});

test('numeric aliases refuse unobserved units, wrong values, percent line heights and incomplete graphs', () => {
  for(const mutate of [
    (d:any)=>delete scalarNode(d).bound,(d:any)=>delete scalarNode(d).fixedSize,(d:any)=>scalarNode(d).fixedSize.width=21,
    (d:any)=>{delete scalarNode(d).bound;scalarNode(d).text={fontSize:16,lineHeightVar:'numeric/component',lineHeight:3.2,lineHeightUnit:'PERCENT'};},
    (d:any)=>{delete scalarNode(d).bound;scalarNode(d).children=[{type:'FRAME',bound:{width:'numeric/component'},fixedSize:{width:20}}];},
    (d:any)=>{scalarNode(d).text={fontWeightVar:'numeric/component',fontWeight:20};},
    (d:any)=>{scalarNode(d).variableConsumers.nc.aliasChain.pop();},(d:any)=>{scalarNode(d).variableConsumers.nc.aliasChain[1].value=21;},
    (d:any)=>{scalarNode(d).variableConsumers.nc.aliasChain[1].selectedValue={type:'VARIABLE_ALIAS',id:'nc'};},
    (d:any)=>{d._variables['numeric/primitive'].value=21;},
    (d:any)=>{scalarNode(d).children=[{type:'FRAME',bound:{width:'numeric/component'},fixedSize:{width:20},variableConsumers:{nc:{...structuredClone(scalarNode(d).variableConsumers.nc),modeId:'other'}}}];},
  ]) {const d=scalarDump();mutate(d);assert.throws(()=>capturedTokensFromDump(d),/captured-scalar-alias-invalid/);}
});

test('color and numeric aliases must share consistent native mode identities', () => {
  const color=dump(),scalar=scalarDump(),combined={...color,...scalar,_variables:{...color._variables,...scalar._variables}};
  assert.equal(capturedTokensFromDump(combined)!.entries.length,6);
  for(const v of [scalarNode(combined).variableConsumers.nc,...scalarNode(combined).variableConsumers.nc.aliasChain])v.modeName='Other';
  assert.throws(()=>capturedTokensFromDump(combined),/mixed graph mode conflict/);
});

test('selected alias graph preserves identity, native precision and edges through linked tokens and CSS', () => {
  const input=dump(), before=JSON.stringify(input), layer=capturedTokensFromDump(input)!;
  assert.equal(JSON.stringify(input),before);
  assert.deepEqual(layer,capturedTokensFromDump(input));
  const leaves=flattenTokens(layer.tree), root=leaves.get('color.checkbox.checked.background')!;
  assert.equal(root.value,'{brand.accent.600}');
  assert.equal(leaves.get('brand.accent.600')!.value,'{custom.blue}');
  assert.deepEqual(root.extensions!['ds-contracts-source'],{variableId:'c',collectionId:'components',modeId:'c-light',modeName:'Light',scope:'selected-mode',tier:'unspecified'});
  assert.equal(leaves.get('custom.blue')!.value,`rgba(${value.r*255},${value.g*255},${value.b*255},1)`);
  const tree=applyLinkedScope(empty,{trees:[layer.tree],mintedTrees:[],paths:new Set(),receipts:[]});
  assert.deepEqual(flattenTokens(tree.semantic),leaves);
  assert.match(emitTokensCss(tokensCssLayers(tree)).css,/--brand-accent-600: var\(--custom-blue\)/);
  assert.match(capturedTokensDocument(input)!.receipt,/token tiers, other modes and interaction behavior are not inferred/);
  const noTable=dump(); delete noTable._variables;
  assert.equal(capturedTokensFromDump(noTable)!.entries.length,3);
  node(input).hostOverrides={nested:{variableConsumers:{c:structuredClone(component)}}};
  node(input).instanceSwapContent={root:{variableConsumers:{c:structuredClone(component)}}};
  assert.deepEqual(capturedTokensFromDump(input),layer);
});

test('reserved-looking names need validated carrier ownership; invalid templates retain named refusal only', () => {
  const ordinary=dump();node(ordinary).variableConsumers.c.name='dsc-native-template/user-color';
  const layer=capturedTokensFromDump(ordinary)!;
  assert.equal(layer.entries.find(e=>e.name==='dsc-native-template/user-color')!.reference,'{brand.accent.600}');
  const invalid=dump();invalid.Checkbox.rootSlot={textTemplate:1};
  node(invalid).children=[{children:[{text:{fillVar:'dsc-native-template/user-color'},variableConsumers:node(invalid).variableConsumers}]}];
  const refused=capturedTokensFromDump(invalid)!;
  assert.equal(refused.count,0);assert.equal(refused.skipped.length,1);
  assert.match(refused.skipped[0].reason,/TEMPLATE/);
  node(invalid).variableConsumers.c.aliasChain={bad:true};
  assert.match(capturedTokensFromDump(invalid)!.skipped[0].reason,/TEMPLATE/);
});

test('supplied incomplete, ambiguous and conflicting graphs refuse instead of becoming literals', () => {
  const cases:Array<[(d:any)=>void,RegExp]>=[
    [d=>delete node(d).variableConsumers.c.aliasChain,/selected-alias-edge/],
    [d=>node(d).variableConsumers.c.aliasChain[1].selectedValue={type:'VARIABLE_ALIAS',id:'c'},/selected-alias-edge/],
    [d=>node(d).variableConsumers.c.aliasChain[1].name=component.name,/name-conflict/],
    [d=>d._variables[primitive.name].value='#000000',/table-conflict/],
    [d=>node(d).variableConsumers.c.resolvedType='FLOAT',/type-unsupported/],
    [d=>{const {id,...direct}=primitive;node(d).hostOverrides={variableConsumers:{[id]:{...direct,name:'different'}}};},/variable-conflict/],
    [d=>{const other=structuredClone(component);other.modeId='other';node(d).instanceSwapContent={root:{variableConsumers:{c:other}}};},/variable-conflict/],
    [d=>node(d).variableConsumers.c.aliasChain[1].name='constructor/blue',/path-invalid/],
    [d=>{node(d).variableConsumers.c.name='color/a-b';node(d).variableConsumers.c.aliasChain[1].name='color/a/b';},/path-conflict/],
    [d=>d._variables['custom-blue']={type:'COLOR',value:'#ffffff'},/path-conflict/],
  ];
  for(const [change,reason] of cases){const input=dump();change(input);assert.throws(()=>capturedTokensFromDump(input),reason);}
  const left=capturedTokensFromDump(dump())!.tree, right=structuredClone(left) as any;
  right.custom.blue.$extensions['ds-contracts-source'].variableId='another';
  assert.throws(()=>applyCapturedAliasTrees(empty,[left,right]),/source-conflict:custom.blue/);
  const tiny=capturedTokensFromDump(dump())!.tree;
  assert.throws(()=>applyLinkedScope({...empty,semantic:{custom:{blue:{$value:'#2563eb',$type:'color'}}}},
    {trees:[tiny],mintedTrees:[],paths:new Set(),receipts:[]}),/unowned-conflict/);
  assert.throws(()=>applyCapturedAliasTrees({...empty,semantic:{custom:{$value:'#fff',$type:'color'}}},[tiny]),/path-conflict/);
  assert.throws(()=>applyCapturedAliasTrees({...empty,semantic:{custom:{blue:{child:{$value:'#fff',$type:'color'}}}}},[tiny]),/path-conflict/);
  const literal=dump();delete node(literal).variableConsumers;
  assert.equal(capturedTokensFromDump(literal)!.entries.some(e=>e.source),false);
});

test('real token composition replaces same-color demo aliases across all layers and refuses explicit sources', async () => {
  const root=new URL('../../../',import.meta.url).pathname;
  const server=await createServer({configFile:false,root:root+'playground',logLevel:'error',appType:'custom',
    server:{middlewareMode:true,hmr:false,ws:false,watch:null,fs:{allow:[root]}},optimizeDeps:{noDiscovery:true,include:[]}});
  try {
    const source=await server.ssrLoadModule('/src/engine/token-source.ts');
    const unrelated={$value:'9px',$type:'dimension',$extensions:{'ds-contracts-source':{variableId:'np',collectionId:'other-file',modeId:'other-mode',modeName:'Other',scope:'selected-mode',tier:'unspecified'}}};
    assert.equal(source.applyUserTokens(JSON.stringify({unrelated})).ok,true);
    const engine=await server.ssrLoadModule('/src/engine/headless-figma-to-react.ts'),numeric=duplicateScalars();
    numeric._provenance={fileKey:'numeric-file'};Object.assign(numeric.Scalar,{nodeId:'1:1',type:'COMPONENT',propertyDefinitions:{}});Object.assign(numeric.Scalar.variants[0],{nodeId:'1:1',variantProperties:{}});
    const root=scalarNode(numeric),child=root.children[0];child.type='FRAME';child.name='Nested';child.nodeId='1:2';
    for(const n of [root,child]){n.bbox={width:20,height:20};n.fixedSize={width:20,height:20};}
    assert.throws(()=>engine.figmaDumpToLibraryRequest(numeric),/name identity conflict/);
    const imported=engine.figmaDumpToLibraryRequest(numeric,'json',{conventions:identityConvention});
    assert.equal(imported.skipped.length,0);assert.equal(imported.request.contracts.length,1);
    const returned=flattenTokens(imported.request.tokens.semantic);assert.deepEqual(returned.get('unrelated')!.extensions,unrelated.$extensions);
    const nativeLeaves=[...returned.values()].filter(e=>(e.extensions?.['ds-contracts-source'] as any)?.collectionId!=='other-file'&&e.extensions?.['ds-contracts-source']);
    assert.equal(nativeLeaves.length,6);assert(nativeLeaves.every(e=>(e.extensions!['ds-contracts-source'] as any).originalName));
    const anatomy=imported.request.contracts[0].anatomy.root;
    for(const [part,id] of [[anatomy,'nc'],[anatomy.parts?.Nested,'nc2']] as const){assert(part);const ref=part.tokens?.width;assert.match(ref,/^\{.+\}$/);assert.equal((returned.get(ref.slice(1,-1))!.extensions!['ds-contracts-source'] as any).variableId,id);}
    assert.equal(imported.notes.filter((n:string)=>n.startsWith('Native variable ')).length,6);
    source.setMintedTokens(null);source.setCapturedTokens(null);source.resetToRepoTokens();
    source.setCapturedTokens(capturedTokensFromDump(dump()));
    const active=source.activeTokens();
    assert.equal(flattenTokens(active.tree.semantic).get('brand.accent.600')!.value,'{custom.blue}');
    for(const tree of [active.tree.primitives,active.tree.light,active.tree.dark,...Object.values(active.tree.brands)])
      assert.equal(flattenTokens(tree as any).has('brand.accent.600'),false);
    assert.match(active.stylesheets.base,/--brand-accent-600: var\(--custom-blue\)/);
    assert.equal(active.stylesheets.dark,'');assert.equal(active.stylesheets.brands,'');
    assert.equal(active.treesForCode.flatMap((t:any)=>[...flattenTokens(t)]).filter(([p]:any)=>p==='brand.accent.600').length,1);
    const minted={tree:{'custom-blue':{$value:'#fff',$type:'color'}},count:1,entries:[]};
    assert.throws(()=>source.setMintedTokens(minted),/path-conflict/);
    assert.equal(source.activeTokens(),active);assert.equal(source.activeMintedTokens(),null);
    const explicit = JSON.stringify({brand:{accent:{600:{$value:'#2563eb',$type:'color'}}}});
    assert.equal(source.applyUserTokens(explicit).ok,false);
    assert.equal(source.activeTokens(),active);
    source.setCapturedTokens(null);
    source.resetToRepoTokens();
    source.applyUserTokens(JSON.stringify({brand:{accent:{600:{$value:'#2563eb',$type:'color'}}}}));
    const before=source.activeTokens();
    assert.throws(()=>source.setCapturedTokens(capturedTokensFromDump(dump())),/explicit-source-conflict/);
    assert.equal(source.activeTokens(),before);
    assert.equal(source.activeCapturedTokens(),null);
    source.applyUserTokens(JSON.stringify({other:{$value:'#fff',$type:'color'}}));
    const conflicting=dump();delete conflicting._variables[component.name];node(conflicting).variableConsumers.c.name='color';
    source.setCapturedTokens(capturedTokensFromDump(conflicting));
    const beforeReset=source.activeTokens();
    assert.throws(()=>source.resetToRepoTokens(),/path-conflict/);
    assert.equal(source.activeTokens(),beforeReset);
    assert.equal(source.baseTokens().kind,'user');
  } finally {await server.close();}
});
