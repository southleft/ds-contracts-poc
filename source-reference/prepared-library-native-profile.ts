import {conventionSet} from '../core/profile-conventions.js';
export const NATIVE_TEXT_CONVENTION='native-inferred-text-style-as-variables';
const NATIVE_CONVENTIONS=[NATIVE_TEXT_CONVENTION,'native-checkable-behavior','native-captured-mode-name','native-token-lineage'] as const;
const selected=(values:readonly unknown[])=>NATIVE_CONVENTIONS.filter(c=>values.includes(c));
export type NativeProfile={sha256:string;conventions:Array<typeof NATIVE_CONVENTIONS[number]>};
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function validNativeProfile(value:unknown):value is NativeProfile {
 return record(value)&&Object.keys(value).sort().join()==='conventions,sha256'&&typeof value.sha256==='string'&&/^[a-f0-9]{64}$/.test(value.sha256)&&
  Array.isArray(value.conventions)&&value.conventions.length>0&&JSON.stringify(value.conventions)===JSON.stringify(selected(value.conventions));
}
export function nativeProfileFromImport(value:unknown):NativeProfile|undefined {
 if(value===undefined)return undefined;
 if(!record(value)||Object.keys(value).sort().join()!=='conventions,sha256'||typeof value.sha256!=='string'||!/^[a-f0-9]{64}$/.test(value.sha256)||
  !Array.isArray(value.conventions)||value.conventions.some(v=>typeof v!=='string')||new Set(value.conventions).size!==value.conventions.length)
  throw Error('prepared-native-profile-invalid');
 conventionSet(value.conventions);
 const conventions=selected(value.conventions);
 return conventions.length?{sha256:value.sha256,conventions}:undefined;
}
