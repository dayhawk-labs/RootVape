import type {MeshData} from '../src/geometry/types';
type V=[number,number,number];
type Triangle={a:V;e:V;f:V;n:V;min:V;max:V;center:V;material:number};
type Node={min:V;max:V;left?:Node;right?:Node;triangles?:Triangle[]};
const dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const normalize=(v:V):V=>{const l=Math.hypot(...v);return v.map(n=>n/l) as V;};
/** Small CPU BVH for inspecting exported geometry when WebGL is unavailable. */
export function renderMesh(mesh:MeshData,size:number,top:boolean,options?:{center?:V;extent?:number;colorAt?:(point:V,material:number)=>number[]}):Uint8Array {
  const triangles:Triangle[]=[];const p=mesh.positions,ids=mesh.indices;
  let group=0;
  for(let i=0;i<ids.length;i+=3){const a=Array.from(p.subarray(ids[i]*3,ids[i]*3+3)) as V,b=Array.from(p.subarray(ids[i+1]*3,ids[i+1]*3+3)) as V,c=Array.from(p.subarray(ids[i+2]*3,ids[i+2]*3+3)) as V;
    while(mesh.groups&&group+1<mesh.groups.length&&i>=mesh.groups[group].start+mesh.groups[group].count)group++;
    const e=b.map((n,j)=>n-a[j]) as V,f=c.map((n,j)=>n-a[j]) as V;triangles.push({a,e,f,n:normalize(cross(e,f)),min:a.map((n,j)=>Math.min(n,b[j],c[j])) as V,max:a.map((n,j)=>Math.max(n,b[j],c[j])) as V,center:a.map((n,j)=>(n+b[j]+c[j])/3) as V,material:mesh.groups?.[group]?.materialIndex??1});}
  function build(items:Triangle[]):Node {const min:V=[Infinity,Infinity,Infinity],max:V=[-Infinity,-Infinity,-Infinity];for(const t of items)for(let j=0;j<3;j++){min[j]=Math.min(min[j],t.min[j]);max[j]=Math.max(max[j],t.max[j]);}if(items.length<=8)return{min,max,triangles:items};const spans=max.map((n,j)=>n-min[j]),axis=spans.indexOf(Math.max(...spans));items.sort((a,b)=>a.center[axis]-b.center[axis]);const mid=Math.floor(items.length/2);return{min,max,left:build(items.slice(0,mid)),right:build(items.slice(mid))};}
  const root=build(triangles),center=options?.center??root.min.map((n,j)=>(n+root.max[j])/2) as V;
  function ray(origin:V,direction:V,shadow=false):{distance:number;normal:V;material:number}|null {
    const stack=[root];let nearest=Infinity,normal:V=[0,0,1],material=0;
    while(stack.length){const node=stack.pop()!;let lo=0,hi=nearest;
      for(let j=0;j<3;j++){if(Math.abs(direction[j])<1e-12){if(origin[j]<node.min[j]||origin[j]>node.max[j]){hi=-1;break;}}else{const a=(node.min[j]-origin[j])/direction[j],b=(node.max[j]-origin[j])/direction[j];lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));}}
      if(hi<lo)continue;if(node.left){stack.push(node.left,node.right!);continue;}
      for(const t of node.triangles!){const q=cross(direction,t.f),det=dot(t.e,q);if(Math.abs(det)<1e-10)continue;const inv=1/det,v=origin.map((n,j)=>n-t.a[j]) as V,u=dot(v,q)*inv;if(u<0||u>1)continue;const r=cross(v,t.e),b=dot(direction,r)*inv;if(b<0||u+b>1)continue;const distance=dot(t.f,r)*inv;if(distance>1e-5&&distance<nearest){if(shadow)return{distance,normal:t.n,material:t.material};nearest=distance;normal=t.n;material=t.material;}}
    }
    return Number.isFinite(nearest)?{distance:nearest,normal,material}:null;
  }
  const direction=normalize(top?[0,0,1]:[1,-1.6,1]),right=normalize(cross(top?[0,1,0]:[0,0,1],direction)),up=cross(direction,right),incoming=direction.map(n=>-n) as V;
  const extent=options?.extent??(top?(root.max[0]-root.min[0])*1.18:Math.max(root.max[2]-root.min[2],root.max[0]-root.min[0])*1.38),light=normalize([-.35,-.5,1]),pixels=new Uint8Array(size*size*3);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const ox=((x+.5)/size-.5)*extent,oy=(.5-(y+.5)/size)*extent,origin=center.map((n,j)=>n+right[j]*ox+up[j]*oy+direction[j]*80) as V,hit=ray(origin,incoming),offset=(y*size+x)*3;if(!hit){pixels.set([246,247,241],offset);continue;}
    const point=origin.map((n,j)=>n+incoming[j]*hit.distance) as V,position=point.map((n,j)=>n+hit.normal[j]*.002) as V,shadow=ray(position,light,true)?0.45:1,shade=.35+.65*Math.max(0,dot(hit.normal,light))*shadow;
    pixels.set((options?.colorAt?.(point,hit.material)??[142,181,112]).map(n=>Math.round(n*shade)),offset);
  }
  return pixels;
}
