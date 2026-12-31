import type {Manifold} from 'manifold-3d';
import type {CoreMetrics,MeshData} from './types';

export function surfaceArea(mesh:MeshData,material?:number) {
  const groups=material===undefined?[{start:0,count:mesh.indices.length}]:mesh.groups?.filter(g=>g.materialIndex===material)??[];
  const p=mesh.positions,ids=mesh.indices;let area=0;
  for(const g of groups)for(let i=g.start;i<g.start+g.count;i+=3) {
    const a=ids[i]*3,b=ids[i+1]*3,c=ids[i+2]*3,x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];
    area+=Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)/2;
  }
  return area;
}
/** Area comes from the uncut assembly boundary, excluding buried fused joints. */
export function measureCore(core:Manifold,envelope:Manifold,assembly:MeshData,bottom:number,height:number):CoreMetrics {
  const metalVolume=core.volume(),envelopeVolume=envelope.volume(),slices:CoreMetrics['slices']=[];
  const count=24,length=height/count;
  for(let i=0;i<count;i++) {
    const z=bottom+(i+.5)*length,outer=envelope.slice(z),metal=core.slice(z),air=outer.subtract(metal);
    try {
      const openArea=air.area();let wettedPerimeter=0;
      for(const polygon of air.toPolygons())for(let j=0;j<polygon.length;j++){const p=polygon[j],q=polygon[(j+1)%polygon.length];wettedPerimeter+=Math.hypot(p[0]-q[0],p[1]-q[1]);}
      slices.push({z,length,openArea,wettedPerimeter});
    } finally {air.delete();metal.delete();outer.delete();}
  }
  return {metalVolume,envelopeVolume,solidFraction:metalVolume/envelopeVolume,exposedArea:surfaceArea(assembly,1),slices};
}
