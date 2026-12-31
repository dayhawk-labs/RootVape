import type {CrossSection,Manifold,ManifoldToplevel} from 'manifold-3d';
import {coreDimensions,type Design} from '../model/design';
import {pineconeSolid as legacySolid,pineconeLayout as legacyLayout} from './pineconeLegacy';
export function pineconeLayout(d:Design){
  if(d.core.patternVersion==='legacy')return legacyLayout(d);
  const p=coreDimensions(d),rows=Math.max(2,Math.floor(p.totalHeight/d.core.layerHeight));
  return {...p,rows,count:Math.max(4,Math.min(d.core.pineconeDetail==='fine'?20:12,Math.round(2*Math.PI*p.radius/d.core.cellSize))),rowHeights:Array.from({length:rows},(_,i)=>p.bottom+(i+.5)*p.totalHeight/rows),tilt:.35*d.core.variation};
}
/** Alternating cupped petal rows with round-ended, constant-width openings.
 * The slots replace the pinched V-shaped gaps of the first louver revision.
 */
export function pineconeSolid(api:ManifoldToplevel,d:Design,fine:boolean,own:(m:Manifold)=>Manifold){
  if(d.core.patternVersion==='legacy')return legacySolid(api,d,fine,own);
  const {radius,bottom,totalHeight}=coreDimensions(d),M=api.Manifold,C=api.CrossSection,w=d.core.featureSize;
  const layout=pineconeLayout(d),pitch=totalHeight/layout.rows,hub=d.core.hubDiameter/2;
  const pieces:Manifold[]=[],sections:CrossSection[]=[],cs=(s:CrossSection)=>{sections.push(s);return s;},segments=fine?160:96;
  const end=radius+(d.assembly.mode==='fused'?.5:-d.assembly.sleeveWall/2-.12),gap=d.core.minPassage;
  try{
    const cutters:CrossSection[]=[],slotRoot=Math.max(hub+gap/2,(gap+w)/(2*Math.sin(Math.PI/layout.count)));
    // Keep a complete web between neighboring rounded slot roots, including
    // when the continuous spine is switched off. No loose center disks.
    if(slotRoot+gap/2>=end-.1)throw Error('The petal openings leave no connecting web. Increase pattern scale or core diameter, or reduce opening width / petal thickness.');
    for(let i=0;i<layout.count;i++){
      const inner=cs(cs(C.circle(gap/2,fine?48:32)).translate([slotRoot,0]));
      const outer=cs(cs(C.circle(gap/2,fine?48:32)).translate([end+gap,0]));
      cutters.push(cs(cs(C.hull([inner,outer])).rotate(360*(i+.5)/layout.count)));
    }
    const outline=cs(cs(C.circle(end,segments)).subtract(cs(C.union(cutters))));
    const plate=own(own(outline.extrude(w)).refineToLength(fine?.65:1.2));
    if(hub>0)pieces.push(own(own(M.cylinder(totalHeight,hub,hub,segments)).translate([0,0,bottom])));
    for(let row=0;row<layout.rows;row++){
      const angle=d.core.seed*137.508+360/layout.count*.5*(row%2)+d.core.twist*row/(layout.rows-1);
      const base=bottom+(row+.5)*pitch-w/2,sign=row%2?1:-1;
      const amplitude=Math.min(.35*d.core.variation,Math.max(0,(pitch-w)/2-.1));
      const petal=own(plate.warp(p=>{const t=Math.max(0,Math.min(1,(Math.hypot(p[0],p[1])-hub)/Math.max(.1,end-hub)));p[2]+=sign*amplitude*Math.sin(Math.PI*(t-.5));}));
      pieces.push(own(own(petal.rotate([0,0,angle])).translate([0,0,base])));
    }
    let solid=own(M.union(pieces));
    if(d.core.boreDiameter>0)solid=own(solid.subtract(own(own(M.cylinder(totalHeight+2,d.core.boreDiameter/2,d.core.boreDiameter/2,segments)).translate([0,0,bottom-1]))));
    return solid;
  }finally{for(let i=sections.length-1;i>=0;i--)sections[i].delete();}
}
