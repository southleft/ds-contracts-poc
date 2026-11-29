/** Declared historical source provenance. Never a file-read or writeback capability. */
import { canonicalJson } from './contract-provenance.js';
import { flattenTokens } from './tokens.js';
import { capturedVariableConsumers } from './captured-aliases.js';
import { isDumpSet } from '../extract/figma/types.js';
import type { NativeTokenContextInput, NativeTokenPreparation } from './native-token-context.js';

export interface TokenLineage {
  systemId: string; tokenId: string; tier: 'primitive'|'semantic'|'component';
  source: {file: string; path: string[]; sha256: string};
}
const object=(v:unknown):v is Record<string,any>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const text=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.trim()===v;
const keys=(v:Record<string,unknown>,expected:string)=>Object.keys(v).sort().join()===expected;
export function tokenLineage(value:unknown):TokenLineage {
  const s=object(value)?value.source:undefined;
  if(!object(value)||!keys(value,'source,systemId,tier,tokenId')||!text(value.systemId)||!text(value.tokenId)||
    !['primitive','semantic','component'].includes(value.tier)||!object(s)||!keys(s,'file,path,sha256')||
    !text(s.file)||!Array.isArray(s.path)||!s.path.length||!s.path.every(text)||typeof s.sha256!=='string'||!/^[a-f0-9]{64}$/.test(s.sha256))
    throw Error('token-lineage-invalid');
  return value as unknown as TokenLineage;
}
export function capturedTokenLineage(dump:Record<string,unknown>) {
  const lineage=new Map<string,TokenLineage>();
  if(!Object.hasOwn(dump,'_tokenLineage'))return lineage;
  const table=dump._tokenLineage, provenance=dump._provenance;
  if(!object(table)||!object(provenance)||!text(provenance.fileKey))throw Error('captured-token-lineage-invalid');
  const observed=new Set(Object.values(dump).filter(isDumpSet).flatMap(capturedVariableConsumers)
    .flatMap(([id,c])=>[id,...(Array.isArray(c?.aliasChain)?c.aliasChain:[]).map(v=>v.id)]));
  for(const [id,raw] of Object.entries(table)) {
    let v;try {if(typeof raw!=='string')throw Error();v=JSON.parse(raw);}catch{throw Error('captured-token-lineage-invalid:'+id);}
    if(!observed.has(id)||!object(v)||!keys(v,'fileKey,lineage,variableId,version')||v.version!==1||v.variableId!==id||v.fileKey!==provenance.fileKey)
      throw Error('captured-token-lineage-attachment:'+id);
    lineage.set(id,tokenLineage(v.lineage));
  }
  return lineage;
}
export function nativeTokenLineage(input:NativeTokenContextInput,preparation:NativeTokenPreparation) {
  const result:Record<string,TokenLineage>={};
  for(const mode of input.modes) {
    const table=flattenTokens(mode.tokens);
    for(const {tokenPath} of preparation.variables) {
      const ext=table.get(tokenPath)?.extensions;if(!ext||!Object.hasOwn(ext,'ds-contracts-lineage'))continue;
      const lineage=tokenLineage(ext['ds-contracts-lineage']);
      if(result[tokenPath]&&canonicalJson(result[tokenPath])!==canonicalJson(lineage))throw Error('native-token-lineage-conflict:'+tokenPath);
      result[tokenPath]=lineage;
    }
  }
  return result;
}
