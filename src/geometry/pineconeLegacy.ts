import type { Manifold, ManifoldToplevel } from 'manifold-3d';
import { coreDimensions, type Design } from '../model/design';

export function pineconeLayout(d:Design) {
  const {radius,bottom,totalHeight,start}=coreDimensions(d),inner=d.core.boreDiameter/2,hub=d.core.hubDiameter/2;
  const count=Math.max(5,Math.min(14,Math.round(2*Math.PI*radius/d.core.cellSize)));
  const rowHeights:number[]=[];
  if(d.core.extensionDepth>0)for(let z=bottom+.75*d.core.featureSize;z<start-.75*d.core.featureSize;z+=d.core.layerHeight)rowHeights.push(z);
  for(let z=start+.75*d.core.featureSize;z<=bottom+totalHeight-.75*d.core.featureSize;z+=d.core.layerHeight)rowHeights.push(z);
  return {radius,bottom,totalHeight,start,inner,hub,count,rows:rowHeights.length,rowHeights,tilt:(15+40*d.core.variation)*Math.PI/180,phase:(d.core.seed*137.508%360)*Math.PI/180};
}

/** Closed, curved scale solids: each row is staggered around the open spine. */
export function pineconeSolid(api:ManifoldToplevel,d:Design,fine:boolean,own:(m:Manifold)=>Manifold) {
  const p=pineconeLayout(d),M=api.Manifold,segments=fine?160:96;
  const pieces:Manifold[]=[];
  if(p.hub>0)pieces.push(own(own(M.cylinder(p.totalHeight,p.hub,p.hub,segments)).translate([0,0,p.bottom])));
  const neck=d.core.extensionDepth>0?own(own(M.cylinder(p.totalHeight+2,d.core.extensionDiameter/2-.05,d.core.extensionDiameter/2-.05,segments)).translate([0,0,p.bottom-1])):null;
  const nr=fine?16:10,nu=fine?10:6,sector=2*Math.PI/p.count,anchor=p.hub>0?p.hub:Math.max(2,p.inner+1.5*d.core.featureSize);
  for(let row=0;row<p.rows;row++)for(let leaf=0;leaf<p.count;leaf++) {
    const theta=p.phase+sector*(leaf+(row%2)*.5)+(p.rows>1?d.core.twist*Math.PI/180*row/(p.rows-1):0);
    const base=p.rowHeights[row];
    const stem=base<p.start, radius=stem?d.core.extensionDiameter/2:p.radius;
    // Complete each scale inside its axial span instead of slicing an inclined
    // sheet into a thin inlet tip. The last rows ease down to a flatter flare.
    if(radius<=anchor+.2)continue; // A narrow stem is already occupied by the spine.
    const top=stem?p.start:p.bottom+p.totalHeight,root=Math.max(.01,anchor-.45*d.core.featureSize-.05);
    const requested=Math.tan(p.tilt),reach=radius-anchor+d.core.featureSize+.8;
    const flare=Math.max(0,Math.min(1,(top-base-d.core.featureSize/2-.08)/(reach*(requested+.22/Math.PI))));
    const positions:number[]=[],indices:number[]=[],at=(side:number,i:number,j:number)=>side*(nr+1)*(nu+1)+i*(nu+1)+j;
    for(let side=0;side<2;side++)for(let i=0;i<=nr;i++)for(let j=0;j<=nu;j++) {
      const t=i/nr,u=2*j/nu-1;
      const maxSlope=(requested+.22)*flare,normalReach=d.core.featureSize/2*maxSlope/Math.sqrt(1+maxSlope*maxSlope);
      // Free tips stop before the cylindrical trim. Fused tips overlap the
      // housing over their full width; clipped outer faces are buried in metal.
      const end=radius+(d.assembly.mode==='fused'&&!stem?.3+normalReach:-.15)-.2*u*u,span=end-root,radial=root+t*span;
      const angle=theta+u*sector*(.19+.30*Math.sin(t*Math.PI/2))*(d.assembly.mode==='fused'?.50+.50*flare:.38+.62*flare)+.06*sector*Math.sin(Math.PI*t);
      // Roll the last portion into a full-thickness, horizontal lip. Its normal
      // has no radial offset at the free tip, so it fits without radial slicing.
      const taper=Math.min(.6,Math.max(.2,1.5*d.core.featureSize/span)),q=Math.max(0,(t-1+taper)/taper);
      const rise=span*(requested*(t-taper*q*q/2)+.11/Math.PI*Math.sin(Math.PI*t)**2);
      const slope=(requested*(1-q)+.11*Math.sin(2*Math.PI*t))*flare,normal=Math.sqrt(1+slope*slope),offset=(side?1:-1)*d.core.featureSize/2;
      const r=radial-offset*slope/normal,z=base+rise*flare+offset/normal;
      positions.push(r*Math.cos(angle),r*Math.sin(angle),z);
    }
    const quad=(a:number,b:number,c:number,e:number)=>indices.push(a,b,c,a,c,e);
    for(let i=0;i<nr;i++)for(let j=0;j<nu;j++) {
      quad(at(0,i,j),at(0,i,j+1),at(0,i+1,j+1),at(0,i+1,j));
      quad(at(1,i,j),at(1,i+1,j),at(1,i+1,j+1),at(1,i,j+1));
    }
    for(let i=0;i<nr;i++) {
      quad(at(0,i,0),at(0,i+1,0),at(1,i+1,0),at(1,i,0));
      quad(at(0,i,nu),at(1,i,nu),at(1,i+1,nu),at(0,i+1,nu));
    }
    for(let j=0;j<nu;j++) {
      quad(at(0,0,j),at(1,0,j),at(1,0,j+1),at(0,0,j+1));
      quad(at(0,nr,j),at(0,nr,j+1),at(1,nr,j+1),at(1,nr,j));
    }
    const solid=own(M.ofMesh(new api.Mesh({numProp:3,vertProperties:Float32Array.from(positions),triVerts:Uint32Array.from(indices)})));
    if(solid.status()!=='NoError'||solid.volume()<=0)throw Error('Pinecone scale construction failed.');
    pieces.push(neck&&base<p.start?own(solid.intersect(neck)):solid);
  }
  let solid=own(M.union(pieces));
  if(p.inner>0)solid=own(solid.subtract(own(own(M.cylinder(p.totalHeight+2,p.inner,p.inner,segments)).translate([0,0,p.bottom-1]))));
  return solid;
}
