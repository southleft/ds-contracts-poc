/** Pure identity validation; no host capture or browser dependencies. */
export interface RetainedOccurrenceKey {fileKey:string;nodeId:string;canonicalJsonSha256:string}
export function parseRetainedOccurrenceKey(value:unknown):RetainedOccurrenceKey {
 const r=value as Record<string,any>;if(!r||Array.isArray(r)||Object.keys(r).sort().join(',')!=='canonicalJsonSha256,fileKey,nodeId'||
  typeof r.fileKey!=='string'||!r.fileKey||r.fileKey.length>200||typeof r.nodeId!=='string'||!r.nodeId||r.nodeId.length>300||!/^[a-f0-9]{64}$/.test(r.canonicalJsonSha256))throw Error('retained-occurrence-invalid-selection');
 return {fileKey:r.fileKey,nodeId:r.nodeId,canonicalJsonSha256:r.canonicalJsonSha256};
}
