import type {ManifoldToplevel} from 'manifold-3d';
import {coreDimensions,type Design} from '../src/model/design';
import type {GeometryResult} from '../src/geometry/types';
/** Projected area with an unobstructed axial sight line through the main core.
 * A geometric comparison only: no finite clearance, flow or heating prediction.
 * Uses the actual generated core mesh; intentionally outside interactive CAD.
 */
export function axialSight(api:ManifoldToplevel,d:Design,result:GeometryResult,grid=31){
  const mesh=result.parts.find(p=>p.name==='Core')?.mesh;if(!mesh)throw Error('A core is required for the axial sight measurement.');
  const core=api.Manifold.ofMesh(new api.Mesh({numProp:3,vertProperties:mesh.positions,triVerts:mesh.indices}));
  const {radius,start,height}=coreDimensions(d),r=radius-(d.assembly.mode==='fused'?.3:0);
  let open=0,rays=0;
  try{
    for(let ix=0;ix<grid;ix++)for(let iy=0;iy<grid;iy++){
      const x=(ix+.5-grid/2)*2*r/grid,y=(iy+.5-grid/2)*2*r/grid;if(Math.hypot(x,y)>r)continue;
      rays++;if(!core.rayCast([x,y,start-.01],[x,y,start+height+.01]).length)open++;
    }
    return {openFraction:open/rays,open,rays,grid};
  }finally{core.delete();}
}
