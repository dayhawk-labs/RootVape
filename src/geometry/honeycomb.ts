import type { CrossSection, Manifold, ManifoldToplevel, Vec2, Vec3 } from 'manifold-3d';
import {twistedSection} from './twistedSection';
import { coreDimensions, type Design } from '../model/design';

export interface HoneycombWindow { center: Vec3; angle: number; diameter: number; length: number }
export function honeycombLayout(d:Design) {
  const {radius,bottom,totalHeight}=coreDimensions(d),side=d.core.cellSize/Math.sqrt(3);
  const phase=((d.core.seed*137.508)%360)*Math.PI/180;
  const rotate=([x,y]:Vec2,a=phase):Vec2=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
  const centers:Vec2[]=[],edges=new Map<string,{point:Vec2;angle:number}>();
  const n=Math.ceil(radius/side)+2;
  for(let q=-n;q<=n;q++)for(let r=-n;r<=n;r++) {
    // A three-wall junction sits on the axis, so a narrow bowl stem keeps metal.
    const center:Vec2=[1.5*side*q-side,Math.sqrt(3)*side*(r+q/2)];
    if(Math.hypot(...center)>radius+side)continue;
    centers.push(rotate(center));
    for(let edge=0;edge<6;edge++) {
      const angle=(edge+.5)*Math.PI/3,point:Vec2=[center[0]+d.core.cellSize/2*Math.cos(angle),center[1]+d.core.cellSize/2*Math.sin(angle)];
      if(Math.hypot(...point)>radius-Math.max(d.assembly.sleeveWall,d.core.featureSize))continue;
      const key=point.map(v=>Math.round(v*1e5)).join(',');
      if(!edges.has(key))edges.set(key,{point:rotate(point),angle:angle+phase});
    }
  }
  const windows:HoneycombWindow[]=[],diameter=d.core.variation===0 ? 0 : .8+(d.core.cellSize*.5-.8)*d.core.variation;
  // Zero closes the windows; nonzero settings start at a finite 0.8 mm diameter.
  if(diameter>0) {
    const levels=Math.max(1,Math.floor(totalHeight/d.core.cellSize)),spacing=totalHeight/levels;
    let edgeIndex=0;
    for(const {point,angle}of edges.values()) {
      const stagger=(edgeIndex++%3-1)*.16;
      for(let layer=0;layer<levels;layer++) {
        const z=bottom+(layer+.5+stagger)*spacing;
        if(z-diameter/2<bottom+.6||z+diameter/2>bottom+totalHeight-.6)continue;
        const band=d.core.patternVersion==='revised'&&d.core.twist!==0?Math.min(2,totalHeight/5):0;
        const twist=d.core.twist*Math.PI/180*Math.max(0,Math.min(1,(z-bottom-band)/(totalHeight-2*band))),p=rotate(point,twist);
        const length=Math.min(d.core.cellSize*.9,d.core.featureSize+1.6+Math.abs(d.core.twist)*Math.PI/180/totalHeight*Math.hypot(...point)*diameter);
        // Keep the peripheral connecting rim intact; windows are internal.
        if(Math.hypot(...point)+length/2+diameter/2>radius-(d.assembly.mode==='fused'?.35:d.assembly.sleeveWall))continue;
        windows.push({center:[p[0],p[1],z],angle:(angle+twist)*180/Math.PI,diameter,length});
      }
    }
  }
  return {centers,side,phase,windows};
}

/** Twisted hexagonal walls, pierced by staggered lateral crossflow windows. */
export function honeycombSolid(api:ManifoldToplevel,d:Design,fine:boolean,own:(m:Manifold)=>Manifold) {
  const C=api.CrossSection,sections:CrossSection[]=[],cs=(s:CrossSection)=>{sections.push(s);return s;};
  const {radius,bottom,totalHeight}=coreDimensions(d),layout=honeycombLayout(d);
  try {
    const holeRadius=layout.side-d.core.featureSize/Math.sqrt(3);
    const holes=layout.centers.map(([x,y])=>cs(new C([Array.from({length:6},(_,j):Vec2=>[x+holeRadius*Math.cos(j*Math.PI/3+layout.phase),y+holeRadius*Math.sin(j*Math.PI/3+layout.phase)])])));
    // Regularize the clipped voids before extrusion. Erode/dilate by 0.4 mm
    // closes sub-0.8 mm rim fragments and rounds inner corners by adding metal.
    // This is a 2D construction rule, not a global powder-clearance guarantee.
    const airRadius=radius-(d.assembly.mode==='fused'?.35:d.assembly.sleeveWall);
    const clippedHoles=cs(cs(C.union(holes)).intersect(cs(C.circle(airRadius,fine?160:96))));
    const eroded=cs(cs(clippedHoles.offset(-.4,'Round',2,fine?32:20)).simplify(.001));
    const openings=cs(cs(eroded.offset(.4,'Round',2,fine?32:20)).simplify(.001));
    const outline=cs(cs(C.circle(radius+1,fine?160:96)).subtract(openings));
    let solid=own(twistedSection(api,outline,totalHeight,d.core.twist,fine,own,d.core.patternVersion==='revised').translate([0,0,bottom]));
    const cutters=layout.windows.map(w=>own(own(own(api.Manifold.cylinder(w.length,w.diameter/2,w.diameter/2,fine?32:20,true)).rotate([0,90,w.angle])).translate(w.center)));
    if(cutters.length)solid=own(solid.subtract(own(api.Manifold.union(cutters))));
    return solid;
  } finally {for(let i=sections.length-1;i>=0;i--)sections[i].delete();}
}
