import {conventionSet} from '../core/profile-conventions.js';
export const NATIVE_TEXT_CONVENTION='native-inferred-text-style-as-variables';
export type NativeProfile={sha256:string;conventions:[typeof NATIVE_TEXT_CONVENTION]};
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function validNativeProfile(value:unknown):value is NativeProfile {
 return record(value)&&Object.keys(value).sort().join()==='conventions,sha256'&&typeof value.sha256==='string'&&/^[a-f0-9]{64}$/.test(value.sha256)&&
  Array.isArray(value.conventions)&&value.conventions.length===1&&value.conventions[0]===NATIVE_TEXT_CONVENTION;
}
/** Select the native rule from the importer's already pinned profile receipt. */
export function nativeProfileFromImport(value:unknown):NativeProfile|undefined {
 if(value===undefined)return undefined;
 if(!record(value)||Object.keys(value).sort().join()!=='conventions,sha256'||typeof value.sha256!=='string'||!/^[a-f0-9]{64}$/.test(value.sha256)||
  !Array.isArray(value.conventions)||value.conventions.some(v=>typeof v!=='string')||new Set(value.conventions).size!==value.conventions.length)
  throw Error('prepared-native-profile-invalid');
 conventionSet(value.conventions);
 return value.conventions.includes(NATIVE_TEXT_CONVENTION)?{sha256:value.sha256,conventions:[NATIVE_TEXT_CONVENTION]}:undefined;
}
