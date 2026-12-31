import type {CrossSection,Manifold,ManifoldToplevel} from 'manifold-3d';
/** Full-section end bands prevent a highly twisted wall ending in grazing tips.
 * The center performs the full requested rotation; the two bands do not rotate.
 */
export function twistedSection(api:ManifoldToplevel,section:CrossSection,height:number,twist:number,fine:boolean,own:(m:Manifold)=>Manifold,endBands:boolean){
  const band=endBands&&twist!==0?Math.min(2,height/5):0,span=height-2*band;
  const divisions=Math.max(1,Math.ceil(span/(fine?1:2)),Math.ceil(Math.abs(twist)/(fine?3:6)))-1;
  const middle=own(own(section.extrude(span,divisions,twist)).translate([0,0,band]));
  if(!band)return middle;
  const low=own(section.extrude(band)),top=section.rotate(twist);
  try{return own(api.Manifold.union([low,middle,own(own(top.extrude(band)).translate([0,0,height-band]))]));}
  finally{top.delete();}
}
