import type {Manifold,ManifoldToplevel} from 'manifold-3d';

/** Exact air regions in a laterally closed core housing, not powder-grid cells.
 * The domain's side boundary MUST be metal in the final assembly. Only regions
 * meeting both axial mouths are retained. Does not prove usable flow width.
 */
export function closeBlindChannels(api:ManifoldToplevel,core:Manifold,domain:Manifold,bottom:number,top:number,own:(m:Manifold)=>Manifold) {
  const air=own(domain.subtract(core)),pieces=air.decompose();pieces.forEach(own);
  const blind=pieces.filter(p=>{
    if(p.volume()<=1e-6)return false; // Ignore numerical zero-volume boundaries.
    const box=p.boundingBox();return box.min[2]>bottom+1e-5||box.max[2]<top-1e-5;
  });
  if(!blind.length)return {solid:core,filled:0,addedVolume:0};
  const solid=own(api.Manifold.union([core,...blind])),addedVolume=solid.volume()-core.volume();
  if(solid.status()!=='NoError'||addedVolume<=0)throw Error('Edge-channel closure failed; the model was not accepted.');
  return {solid,filled:blind.length,addedVolume};
}
