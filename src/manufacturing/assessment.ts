import {meshFingerprint,resultFingerprint} from '../geometry/identity';
import {inspectMesh} from '../geometry/mesh';
import type {GeometryResult} from '../geometry/types';

/** Reuse only while this result's arrays are unchanged, as in the editor.
 * Export always constructs a fresh context; it never trusts this UI cache.
 */
export function assessmentContext(result:GeometryResult) {
  const partKeys=result.printParts.map(p=>meshFingerprint(p.mesh));
  const same=result.printParts.findIndex(p=>p.mesh===result.mesh);
  return {result,partKeys,meshKey:resultFingerprint(result,partKeys),assemblyKey:same<0?meshFingerprint(result.mesh):partKeys[same],topology:result.printParts.map(p=>inspectMesh(p.mesh,true))};
}
export type AssessmentContext=ReturnType<typeof assessmentContext>;
