import type {Manifold,ManifoldToplevel,Vec3} from 'manifold-3d';
import {coreDimensions,geometryKey,headTop,inletTop,socketDiameter,type Design} from '../model/design';
import type {GeometryResult,MeshData} from '../geometry/types';
import {meshFingerprint,requireCurrentGeometry} from '../geometry/identity';
import {materialIntervals} from '../manufacturing/probe';

export type AirClass='through'|'inlet'|'outlet'|'isolated';
export interface AirflowResult {
 version:1;units:{length:'mm';area:'mm²';volume:'mm³'};geometryKey:string;meshKey:string;quality:GeometryResult['stats']['quality'];scope:'assembly'|'insert';
 pitch:number;zPitch:number;cells:number;ambiguousColumns:number;clearanceTarget:number;hasRoute:boolean;hasClearanceRoute:boolean;
 clearanceStatus:'found'|'not-found'|'resolution-sensitive';refinement?:{pitch:number;cells:number;hasRoute:boolean;hasClearanceRoute:boolean;connectedArea:number};
 volume:Record<AirClass,number>;area:Record<AirClass|'unresolved'|'exposed',number>&{samples:number};
 sight:{open:number;tested:number;fraction:number|null};
 section:{viewBox:string;paths:Record<AirClass|'restricted',string>;sightLines:string};limitations:string[];
}
export const airflowKey=(d:Design)=>geometryKey(d)+':airflow:'+d.goals.minPassage;
/** Internal air domain only. Exterior air must never bridge the two ports. */
export function flowDomain(d:Design){
 const insert=d.assembly.mode==='core',dims=coreDimensions(d);
 const bottom=insert?dims.bottom:-d.outlet.length,top=insert?dims.start+dims.height:headTop(d),r=(d.body.outerDiameter-2*d.body.wall)/2;
 const radiusAt=(z:number)=>{
  if(insert)return d.assembly.housingDiameter/2;
  if(z<0)return d.outlet.kind==='diffuser'?socketDiameter(d.outlet)/2:d.outlet.boreDiameter/2;
  if(d.topOutlet.enabled&&z>inletTop(d))return d.topOutlet.kind==='diffuser'?socketDiameter(d.topOutlet)/2:d.topOutlet.boreDiameter/2;
  return r;
 };
 return {bottom,top,radiusAt,radius:Math.max(radiusAt(bottom+.0001),radiusAt((top+bottom)/2),radiusAt(top-.0001))};
}
/** Face-connected voxel regions. A spanning region can still contain dead-end branches. */
export function classifyAir(allowed:Uint8Array,nx:number,ny:number,nz:number){
 const plane=nx*ny,cells=allowed.length,queue=new Int32Array(cells);
 const flood=(end:number)=>{const seen=new Uint8Array(cells);let head=0,tail=0;
  const add=(i:number)=>{if(allowed[i]&&!seen[i]){seen[i]=1;queue[tail++]=i;}};
  for(let i=end*plane;i<(end+1)*plane;i++)add(i);
  while(head<tail){const i=queue[head++],x=i%nx,y=Math.floor(i/nx)%ny,z=Math.floor(i/plane);if(x)add(i-1);if(x+1<nx)add(i+1);if(y)add(i-nx);if(y+1<ny)add(i+nx);if(z)add(i-plane);if(z+1<nz)add(i+plane);}
  return seen;
 };
 const inlet=flood(nz-1),outlet=flood(0),classes=new Uint8Array(cells);
 for(let i=0;i<cells;i++)if(allowed[i])classes[i]=inlet[i]?(outlet[i]?1:2):(outlet[i]?3:4);
 return classes;
}
function gridDistance(blocked:Uint8Array,nx:number,ny:number,nz:number){
 const plane=nx*ny,cells=blocked.length,distance=new Uint16Array(cells),queue=new Int32Array(cells);distance.fill(65535);let head=0,tail=0;
 for(let i=0;i<cells;i++)if(blocked[i]){distance[i]=0;queue[tail++]=i;}
 while(head<tail){const i=queue[head++],x=i%nx,y=Math.floor(i/nx)%ny,z=Math.floor(i/plane),next=distance[i]+1;
  for(let dz=-1;dz<=1;dz++)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   if((!dx&&!dy&&!dz)||x+dx<0||x+dx>=nx||y+dy<0||y+dy>=ny||z+dz<0||z+dz>=nz)continue;
   const j=i+dx+dy*nx+dz*plane;if(distance[j]===65535){distance[j]=next;queue[tail++]=j;}
  }
 }
 return distance;
}
function triangle(mesh:MeshData,offset:number){
 const p=mesh.positions,[a,b,c]=[mesh.indices[offset]*3,mesh.indices[offset+1]*3,mesh.indices[offset+2]*3];
 const u=[p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]],v=[p[c]-p[a],p[c+1]-p[a+1],p[c+2]-p[a+2]];
 const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],length=Math.hypot(...n);
 return {a,b,c,normal:n.map(x=>x/length),area:length/2};
}
function exposedAreaSamples(solid:Manifold,surface:MeshData,total:number,lookup:(p:number[])=>number,pitch:number,budget:number){
 const faces:{offset:number;sum:number}[]=[];let sum=0;
 for(const g of surface.groups?.filter(g=>g.materialIndex===1)??[])for(let offset=g.start;offset<g.start+g.count;offset+=3){sum+=triangle(surface,offset).area;faces.push({offset,sum});}
 const area:AirflowResult['area']={through:0,inlet:0,outlet:0,isolated:0,unresolved:0,exposed:total,samples:sum>0?budget:0};
 if(!sum){area.unresolved=total;return area;}
 let cursor=0;const names=['unresolved','through','inlet','outlet','isolated'] as const;
 for(let i=0;i<budget;i++){
  const target=sum*(i+.5)/budget;while(cursor+1<faces.length&&faces[cursor].sum<target)cursor++;
  const f=triangle(surface,faces[cursor].offset),p=surface.positions;
  // Deterministic barycentric sampling spreads samples across large triangles.
  const u=Math.sqrt((i*.61803398875+.37)%1),v=(i*.41421356237+.23)%1,weights=[1-u,u*(1-v),u*v];
  const point=[0,1,2].map(axis=>weights[0]*p[f.a+axis]+weights[1]*p[f.b+axis]+weights[2]*p[f.c+axis]);let kind=0;
  const start=point.map((x,j)=>x+f.normal[j]*1e-5) as Vec3;
  for(const scale of [.08,.3,.6,1]){
   const end=point.map((x,j)=>x+f.normal[j]*pitch*scale) as Vec3;
   if(solid.rayCast(start,end).length)break;kind=lookup(end);if(kind)break;
  }
  area[names[kind]]+=total/budget;
 }
 return area;
}
/** Bounded geometric evidence. No pressure, flow allocation or thermal field is solved. */
export function analyzeAirflow(api:ManifoldToplevel,d:Design,result:GeometryResult,options:{budget?:number;pitch?:number;areaSamples?:number;confirmClearance?:boolean}={}):AirflowResult {
 requireCurrentGeometry(d,result);if(d.assembly.mode==='shell'||!result.coreMetrics)throw Error('Choose an output containing a core for airflow analysis.');
 if(!result.stats.valid)throw Error('Build valid geometry before analysing airflow.');
 const domain=flowDomain(d),height=domain.top-domain.bottom,budget=options.budget??220000;
 let pitch=options.pitch??.4;const counts=()=>[Math.ceil(2*domain.radius/pitch)+2,Math.ceil(2*domain.radius/pitch)+2,Math.ceil(height/pitch)];
 while(counts().reduce((a,b)=>a*b,1)>budget)pitch*=1.06;
 const [nx,ny,nz]=counts(),plane=nx*ny,cells=plane*nz,zPitch=height/nz,origin=[-nx*pitch/2,-ny*pitch/2,domain.bottom];
 const solid=api.Manifold.ofMesh(new api.Mesh({numProp:3,vertProperties:result.mesh.positions,triVerts:result.mesh.indices}));
 try{
  if(solid.status()!=='NoError')throw Error('The assembled mesh could not be reopened for airflow analysis.');
  const allowed=new Uint8Array(cells),blocked=new Uint8Array(cells);blocked.fill(1);let ambiguousColumns=0;
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
   const px=origin[0]+(x+.5)*pitch,py=origin[1]+(y+.5)*pitch;
   const material=materialIntervals(solid.rayCast([px,py,result.stats.bounds.min[2]-1],[px,py,result.stats.bounds.max[2]+1]));
   if(material.ambiguous){ambiguousColumns++;continue;}
   for(let z=0;z<nz;z++){
    const pz=origin[2]+(z+.5)*zPitch;if(Math.hypot(px,py)>domain.radiusAt(pz))continue;
    // Intersect the whole axial cell to keep thin transverse walls from disappearing.
    if(material.intervals.some(([lo,hi])=>hi>pz-zPitch/2+1e-7&&lo<pz+zPitch/2-1e-7))continue;
    const index=z*plane+y*nx+x;allowed[index]=1;blocked[index]=0;
   }
  }
  const classes=classifyAir(allowed,nx,ny,nz),distance=gridDistance(blocked,nx,ny,nz),wide=new Uint8Array(cells),target=d.goals.minPassage;
  const margin=Math.hypot(pitch,pitch,zPitch)/2;
  for(let i=0;i<cells;i++)if(allowed[i]&&distance[i]*Math.min(pitch,zPitch)>=target/2+margin)wide[i]=1;
  const wideClasses=classifyAir(wide,nx,ny,nz),volume={through:0,inlet:0,outlet:0,isolated:0};const names=['through','inlet','outlet','isolated'] as const;
  let hasRoute=false,hasClearanceRoute=false;for(let i=0;i<cells;i++){if(classes[i])volume[names[classes[i]-1]]+=pitch*pitch*zPitch;if(classes[i]===1)hasRoute=true;if(wideClasses[i]===1)hasClearanceRoute=true;}
  const lookup=(p:number[])=>{const x=Math.floor((p[0]-origin[0])/pitch),y=Math.floor((p[1]-origin[1])/pitch),z=Math.floor((p[2]-origin[2])/zPitch);return x>=0&&x<nx&&y>=0&&y<ny&&z>=0&&z<nz?classes[z*plane+y*nx+x]:0;};
  const area=exposedAreaSamples(solid,result.airflowSurface??result.mesh,result.coreMetrics.exposedArea,lookup,pitch,options.areaSamples??1536);
  const paths:AirflowResult['section']['paths']={through:'',inlet:'',outlet:'',isolated:'',restricted:''},midY=Math.floor(ny/2),rect=(x:number,z:number,length:number)=>`M${(origin[0]+x*pitch).toFixed(3)},${(-origin[2]-(z+1)*zPitch).toFixed(3)}h${(length*pitch).toFixed(3)}v${zPitch.toFixed(3)}h-${(length*pitch).toFixed(3)}Z`;
  for(let z=0;z<nz;z++)for(let x=0;x<nx;){const i=z*plane+midY*nx+x,c=classes[i],restricted=c===1&&!wide[i];let end=x+1;
   while(end<nx&&classes[z*plane+midY*nx+end]===c&&(c!==1||(!wide[z*plane+midY*nx+end])===restricted))end++;
   if(c)paths[restricted?'restricted':names[c-1]]+=rect(x,z,end-x);x=end;
  }
  let open=0,tested=0,sightLines='';
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
   const i=y*nx+x;if(!allowed[i]||!allowed[(nz-1)*plane+i])continue;tested++;
   const px=origin[0]+(x+.5)*pitch,py=origin[1]+(y+.5)*pitch;
   if(!solid.rayCast([px,py,domain.bottom+1e-5],[px,py,domain.top-1e-5]).length){open++;if(y===midY)sightLines+=`M${px.toFixed(3)},${(-domain.bottom).toFixed(3)}V${(-domain.top).toFixed(3)}`;}
  }
  const refinement=hasClearanceRoute&&options.confirmClearance!==false?analyzeAirflow(api,d,result,{budget:budget*2,pitch:(options.pitch??.4)*.75,areaSamples:512,confirmClearance:false}):undefined;
  const clearanceStatus=refinement&&!refinement.hasClearanceRoute?'resolution-sensitive':hasClearanceRoute?'found':'not-found';
  return {clearanceStatus,...(refinement?{refinement:{pitch:refinement.pitch,cells:refinement.cells,hasRoute:refinement.hasRoute,hasClearanceRoute:refinement.hasClearanceRoute,connectedArea:refinement.area.through}}:{}),version:1,units:{length:'mm',area:'mm²',volume:'mm³'},geometryKey:geometryKey(d),meshKey:meshFingerprint(result.mesh),quality:result.stats.quality,scope:d.assembly.mode==='core'?'insert':'assembly',pitch,zPitch,cells,ambiguousColumns,clearanceTarget:target,hasRoute,hasClearanceRoute:hasClearanceRoute&&(!refinement||refinement.hasClearanceRoute),volume,area,sight:{open,tested,fraction:tested?open/tested:null},section:{viewBox:[origin[0],-domain.top,nx*pitch,height].join(' '),paths,sightLines},limitations:[
   'Face-connected raster estimate of the bounded internal air space. Sub-grid walls and passages may be missed; axial cell overlap can also close narrow routes. Inspect pitch and unresolved samples.',
   'A spanning region can include dead-end side branches. Connected surface is not flow-weighted heat-transfer area, and connectivity does not establish flow distribution or draw resistance.',
   'Clearance is an eroded-grid target, not a certified minimum passage. Straight sight is a zero-width geometric indicator, not bypass flow fraction.',
   ...(d.assembly.mode==='core'?['Insert-only study assumes a smooth cylindrical receiving housing. Actual housing, ports, retention and assembled fit are not modelled.']:['Only the modelled internal head domain is included. Bowl, load, screens, leaks, roughness and hot deformation are not modelled.'])]};
 }finally{solid.delete();}
}
