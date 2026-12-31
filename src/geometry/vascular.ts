import type { Manifold, ManifoldToplevel, Vec3 } from 'manifold-3d';
import {coreDimensions, samplingPlan, type Design} from '../model/design';
interface Edge {a:Vec3;b:Vec3}
/** Four veins meet at each node of this tetrahedral network. Branches reconnect
 * in three dimensions. Buckets restrict distance queries to nearby segments. */
export function vascularField(d:Design) {
  const {radius,bottom,totalHeight}=coreDimensions(d),cell=d.core.cellSize;
  const reach=d.core.featureSize/2,bucket=cell/2,edges:Edge[]=[],bins=new Map<number,number[]>();
  const origin=-Math.ceil((radius+2*cell+reach)/bucket),width=1-2*origin;
  const key=(x:number,y:number,z:number)=>(x-origin)+width*(y-origin)+width*width*z;
  const phase=d.core.seed*137.508*Math.PI/180,twist=d.core.twist*Math.PI/180;
  const warp=(p:Vec3):Vec3=>{const a=phase+twist*(p[2]-bottom)/totalHeight,c=Math.cos(a),s=Math.sin(a);return [p[0]*c-p[1]*s,p[0]*s+p[1]*c,p[2]];};
  const put=(a:Vec3,b:Vec3)=>{
    const index=edges.length;edges.push({a,b});
    const low=a.map((v,i)=>Math.floor((Math.min(v,b[i])-reach)/bucket)),high=a.map((v,i)=>Math.floor((Math.max(v,b[i])+reach)/bucket));
    for(let x=low[0];x<=high[0];x++)for(let y=low[1];y<=high[1];y++)for(let z=low[2];z<=high[2];z++){
      const id=key(x,y,z),items=bins.get(id);if(items)items.push(index);else bins.set(id,[index]);
    }
  };
  const basis:Vec3[]=[[0,0,0],[0,.5,.5],[.5,0,.5],[.5,.5,0]],directions:Vec3[]=[[.25,.25,.25],[.25,-.25,-.25],[-.25,.25,-.25],[-.25,-.25,.25]];
  const n=Math.ceil((radius+cell)/cell),steps=Math.max(3,Math.ceil(Math.abs(twist)*cell/(totalHeight*.15)));
  for(let ix=-n;ix<=n;ix++)for(let iy=-n;iy<=n;iy++)for(let iz=Math.floor(bottom/cell)-1;iz<=Math.ceil((bottom+totalHeight)/cell)+1;iz++)for(const q of basis){
    const a:Vec3=[(ix+q[0])*cell,(iy+q[1])*cell,(iz+q[2])*cell];
    if(Math.hypot(a[0],a[1])>radius+cell)continue;
    for(const v of directions){
      let previous=warp(a);
      for(let j=1;j<=steps;j++){
        const t=j/steps,bend=Math.sin(Math.PI*t)*d.core.variation*cell*.055;
        const next=warp([a[0]+v[0]*cell*t+bend,a[1]+v[1]*cell*t-bend,a[2]+v[2]*cell*t]);put(previous,next);previous=next;
      }
    }
  }
  return (point:Vec3)=>{
    const band=Math.min(2,totalHeight/5),p:Vec3=[point[0],point[1],Math.max(bottom+band,Math.min(bottom+totalHeight-band,point[2]))];
    let distance=reach+cell;
    for(const index of bins.get(key(Math.floor(p[0]/bucket),Math.floor(p[1]/bucket),Math.floor(p[2]/bucket)))??[]){
      const {a,b}=edges[index],vx=b[0]-a[0],vy=b[1]-a[1],vz=b[2]-a[2];
      const t=Math.max(0,Math.min(1,((p[0]-a[0])*vx+(p[1]-a[1])*vy+(p[2]-a[2])*vz)/(vx*vx+vy*vy+vz*vz)));
      distance=Math.min(distance,Math.hypot(p[0]-a[0]-t*vx,p[1]-a[1]-t*vy,p[2]-a[2]-t*vz));
    }
    const radial=Math.hypot(p[0],p[1]);
    let value=Math.max(reach-distance,d.core.hubDiameter>0?d.core.hubDiameter/2-radial:-cell);
    if(d.core.boreDiameter>0)value=Math.min(value,radial-d.core.boreDiameter/2);
    return value;
  };
}
export function vascularSolid(api:ManifoldToplevel,d:Design,fine:boolean,own:(m:Manifold)=>Manifold){
  const {radius,bottom,totalHeight}=coreDimensions(d),pitch=samplingPlan(d,fine?'fine':'preview');
  return own(api.Manifold.levelSet(vascularField(d),{min:[-radius-2*pitch,-radius-2*pitch,bottom-2*pitch],max:[radius+2*pitch,radius+2*pitch,bottom+totalHeight+2*pitch]},pitch,0,-1));
}
