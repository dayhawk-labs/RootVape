import {geometryKey,type Design} from '../model/design';
import type {GeometryResult,MeshData} from './types';

/** Guards accidental stale evidence; these hashes are not signatures. */
function hashBytes(hash:number,bytes:Uint8Array) {
  for(const n of bytes)hash=Math.imul(hash^n,16777619)>>>0;
  return hash;
}
export function meshFingerprint(mesh:MeshData) {
  let hash=hashBytes(2166136261,new TextEncoder().encode(mesh.positions.length+':'+mesh.indices.length+':'));
  for(const data of [mesh.positions,mesh.indices])hash=hashBytes(hash,new Uint8Array(data.buffer,data.byteOffset,data.byteLength));
  return hash.toString(16).padStart(8,'0');
}
export function resultFingerprint(result:GeometryResult,partKeys=result.printParts.map(p=>meshFingerprint(p.mesh))) {
  return hashBytes(2166136261,new TextEncoder().encode(JSON.stringify([result.geometryKey,result.stats.quality,result.stats.samplePitch,result.printParts.map((p,i)=>[p.name,partKeys[i]])]))).toString(16).padStart(8,'0');
}
export function requireCurrentGeometry(design:Design,result:GeometryResult) {
  if(result.geometryKey!==geometryKey(design))throw Error('This model belongs to an older design. Rebuild the current design before checking or exporting it.');
}

/** Check workers need print surfaces, not display sections or inspection copies.
 * No transfer/detachment: the viewer retains ownership of its typed arrays.
 */
export function screeningSnapshot(result:GeometryResult):GeometryResult {
  return {...result,airflowSurface:undefined,parts:[],section:{positions:new Float32Array(),indices:new Uint32Array()},coreMetrics:null};
}
