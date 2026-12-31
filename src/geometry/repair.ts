import type { Manifold, ManifoldToplevel } from 'manifold-3d';
/** Fill exact enclosed void boundary shells; never infer a repair from voxels.
 * Ownership of every native result belongs to the caller's arena.
 */
export function fillSealedPockets(api: ManifoldToplevel, solid: Manifold, own: (m: Manifold) => Manifold) {
  const components=solid.decompose(); components.forEach(own);
  const pockets=components.filter((p)=>p.volume()<0), metal=components.filter((p)=>p.volume()>0);
  if(!pockets.length) return {solid,filled:0,addedVolume:0};
  if(!metal.length) throw new Error('Cavity repair found no positive-volume metal boundary.');
  const filled=own(api.Manifold.union(metal)), addedVolume=filled.volume()-solid.volume();
  if(filled.status()!=='NoError'||addedVolume<=0) throw new Error('Enclosed-pocket repair failed; geometry was not accepted.');
  return {solid:filled,filled:pockets.length,addedVolume};
}
