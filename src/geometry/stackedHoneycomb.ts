import type {CrossSection,Manifold,ManifoldToplevel,Vec2} from 'manifold-3d';
import {coreDimensions,type Design} from '../model/design';

/** Discrete A/B grids. No interpolation or continuous lateral sweep. */
export function stackedOffset(d:Design,z:number) {
  return (Math.round(z/d.core.layerHeight)%2)*d.core.cellSize/Math.sqrt(3)*d.core.variation;
}
export function stackedLayout(d:Design) {
  const {bottom,totalHeight}=coreDimensions(d),thickness=d.core.layerThickness;
  if(d.core.layerMode==='joined') {
    // Divide the entire envelope equally: no open axial gaps or thin last slab.
    const count=Math.max(1,Math.round(totalHeight/thickness)),height=totalHeight/count;
    return Array.from({length:count},(_,i)=>{
      // Shared binary-exact planes survive Float32 export without microscopic
      // duplicate caps at a touching interface. End bounds stay unchanged.
      const z=i===0?bottom:Math.fround(bottom+i*height);
      const end=i===count-1?bottom+totalHeight:Math.fround(bottom+(i+1)*height);
      return {index:i,z,thickness:end-z,offset:(i%2)*d.core.cellSize/Math.sqrt(3)*d.core.variation,
      angle:(d.core.seed*137.508%360)+(count>1?d.core.twist*i/(count-1):0),gapAfter:0};});
  }
  const count=Math.max(1,Math.floor((totalHeight-thickness)/d.core.layerHeight)+1);
  const pitch=count>1?(totalHeight-thickness)/(count-1):0;
  return Array.from({length:count},(_,i)=>({
    index:i,z:bottom+i*pitch,thickness:Math.min(thickness,totalHeight),
    offset:(i%2)*d.core.cellSize/Math.sqrt(3)*d.core.variation,
    angle:(d.core.seed*137.508%360)+(count>1?d.core.twist*i/(count-1):0),
    gapAfter:i<count-1?pitch-thickness:0,
  }));
}

/** Flat adjoining A/B grids; legacy spaced projects retain their open gaps.
 * The shell/sleeve connects the layers;
 * without either, three full-height radial rails join them. Horizontal undersides
 * still need the supplier's support/removal review.
 */
export function stackedHoneycombSolid(api:ManifoldToplevel,d:Design,fine:boolean,own:(m:Manifold)=>Manifold) {
  const {radius,totalHeight,bottom}=coreDimensions(d),C=api.CrossSection,sections:CrossSection[]=[],cs=(s:CrossSection)=>{sections.push(s);return s;};
  const side=d.core.cellSize/Math.sqrt(3),n=Math.ceil(radius/side)+3,segments=fine?160:96;
  const holeR=side-d.core.featureSize/Math.sqrt(3),corner=d.core.minPassage/2;
  const independent=d.assembly.mode!=='fused',rim=independent||d.core.layerMode==='joined'?d.assembly.sleeveWall:.3;
  try {
    const pieces:Manifold[]=[];
    for(const layer of stackedLayout(d)) {
      const whole:CrossSection[]=[],edge:CrossSection[]=[];
      for(let q=-n;q<=n;q++)for(let row=-n;row<=n;row++) {
        const x=1.5*side*q-side+layer.offset,y=Math.sqrt(3)*side*(row+q/2);
        if(Math.hypot(x,y)>radius+side)continue;
        const points=Array.from({length:6},(_,j):Vec2=>[x+holeR*Math.cos(j*Math.PI/3),y+holeR*Math.sin(j*Math.PI/3)]);
        (points.every(p=>Math.hypot(...p)<radius-rim-.002)?whole:edge).push(cs(new C([points])));
      }
      // Remove narrow clipped edge openings in construction, before mesh sampling.
      // This is not certification of every three-dimensional powder route.
      const disk=cs(C.circle(radius-rim,segments));
      const complete=cs(cs(C.union(whole)).rotate(layer.angle)),smallCorner=Math.min(.15,d.core.featureSize*.1);
      const fullOpenings=cs(cs(complete.offset(-smallCorner,'Round',2,fine?32:20)).offset(smallCorner,'Round',2,fine?32:20));
      const clipped=cs(cs(cs(C.union(edge)).rotate(layer.angle)).intersect(disk)),eroded=cs(clipped.offset(-corner,'Round',2,fine?32:20));
      const edgeOpenings=cs(eroded.offset(corner,'Round',2,fine?32:20));
      const openings=cs(cs(C.union([fullOpenings,edgeOpenings])).simplify(.001));
      let section=cs(cs(C.circle(independent&&rim===0?radius-.002:radius+.05,segments)).subtract(openings));
      if(independent&&rim===0) {
        // A circular crop can leave disconnected tips of peripheral hex webs.
        // Keep the main grid at construction time; do not export loose specks.
        section=cs(cs(cs(section.offset(-d.core.featureSize*.45,'Round',2,fine?32:20)).offset(d.core.featureSize*.45,'Round',2,fine?32:20)).simplify(.001));
        const components=section.decompose().map(cs).sort((a,b)=>b.area()-a.area());
        if(components.length>1) {
          if(components[0].area()<.9*section.area())throw Error('The sleeveless layer splits into large islands. Increase cell wall thickness or add an outer wall.');
          section=components[0];
        }
      }
      pieces.push(own(own(section.extrude(layer.thickness)).translate([0,0,layer.z])));
    }
    if(independent&&d.assembly.sleeveWall===0&&d.core.layerMode==='spaced') {
      const rails:CrossSection[]=[];
      for(const degrees of [0,120,240]) {
        const angle=degrees*Math.PI/180,w=d.core.featureSize,r=radius-w/2-.002;
        const center=cs(C.circle(w/2,fine?32:20)),end=cs(center.translate([r*Math.cos(angle),r*Math.sin(angle)]));
        rails.push(cs(C.hull([center,end])));
      }
      pieces.push(own(own(cs(C.union(rails)).extrude(totalHeight)).translate([0,0,bottom])));
    }
    if(d.core.layerMode==='joined'&&d.core.hubDiameter>0){
      const hub=own(own(api.Manifold.cylinder(totalHeight,d.core.hubDiameter/2,d.core.hubDiameter/2,segments)).translate([0,0,bottom]));
      pieces.push(hub);
    }
    let solid=own(api.Manifold.union(pieces));
    if(d.core.layerMode==='joined'&&d.core.boreDiameter>0){
      const bore=own(own(api.Manifold.cylinder(totalHeight+2,d.core.boreDiameter/2,d.core.boreDiameter/2,segments)).translate([0,0,bottom-1]));solid=own(solid.subtract(bore));
    }
    return solid;
  } finally {for(let i=sections.length-1;i>=0;i--)sections[i].delete();}
}
