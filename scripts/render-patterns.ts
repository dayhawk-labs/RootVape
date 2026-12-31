/** CPU ray-traced geometry review from the actual generated print meshes.
 * Does not require a browser or WebGL. Run: npm run render:patterns
 */
import fs from 'node:fs';
import path from 'node:path';
import Module from 'manifold-3d';
import {renderMesh} from './cpuRender';
import {zlibSync} from 'fflate';
import {CORE_PROFILES,type CoreProfile} from '../src/model/coreProfiles';
import {DEFAULT_DESIGN,parseDesign} from '../src/model/design';
import {buildGeometry} from '../src/geometry/build';
const api=await Module();api.setup();
const output=path.resolve(process.argv[2]??'.local-renders');fs.mkdirSync(output,{recursive:true});
const size=320;
function png(pixels:Uint8Array){
  const u32=(v:number)=>Uint8Array.of(v>>>24,v>>>16&255,v>>>8&255,v&255);
  const join=(parts:Uint8Array[])=>{const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let i=0;for(const p of parts){out.set(p,i);i+=p.length;}return out;};
  const chunk=(type:string,data:Uint8Array)=>{const name=new TextEncoder().encode(type),bytes=join([name,data]);let crc=0xffffffff;for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=crc>>>1^(crc&1?0xedb88320:0);}return join([u32(data.length),bytes,u32((crc^0xffffffff)>>>0)]);};
  const rows=new Uint8Array(size*(1+size*3));for(let y=0;y<size;y++)rows.set(pixels.subarray(y*size*3,(y+1)*size*3),y*(size*3+1)+1);
  return join([Uint8Array.of(137,80,78,71,13,10,26,10),chunk('IHDR',join([u32(size),u32(size),Uint8Array.of(8,2,0,0,0)])),chunk('IDAT',zlibSync(rows,{level:6})),chunk('IEND',new Uint8Array())]);
}
const profiles:CoreProfile[]=process.argv.length>3 ? process.argv.slice(3).map(id=>{if(!CORE_PROFILES.some(p=>p.id===id))throw Error('Unknown render profile '+id);return id as CoreProfile;}) : ['pinecone','stacked-honeycomb','honeycomb','diamond','coral','vascular','lamella'];
for(const profile of profiles)for(const view of (profile==='diamond'?['top','oblique','section']:['top','oblique','twist','section','twist-section'])){
  const d=structuredClone(DEFAULT_DESIGN);d.core.profile=profile;if(profile==='stacked-honeycomb')d.core.variation=1;d.assembly.mode='core';d.core.twist=view.startsWith('twist')?120:0;
  const result=buildGeometry(api,parseDesign(d),'fine');if(!result.stats.valid)throw Error(profile+' invalid render fixture');
  const pixels=renderMesh(view.endsWith('section')?result.section:result.printParts[0].mesh,size,view==='top');
  fs.writeFileSync(path.join(output,profile+'-'+view+'.png'),png(pixels));console.log(profile+' '+view+' · '+result.stats.triangles+' triangles');
}
