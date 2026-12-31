/** Repeatable performance/evidence review, not a thermal or manufacturing qualification. */
import fs from 'node:fs';
import Module from 'manifold-3d';
import {fromTemplate,TEMPLATES,STUDY_PRESETS,changedDesign} from '../src/model/design';
import {APP_VERSION} from '../src/model/version';
import {buildGeometry} from '../src/geometry/build';
import {prepareExport,toSTL} from '../src/geometry/export';
import {screeningSnapshot} from '../src/geometry/identity';
import type {GeometryResult,MeshData} from '../src/geometry/types';
import {assessmentContext} from '../src/manufacturing/assessment';
import {assessManufacturing,screenManufacturing} from '../src/manufacturing/report';

const api=await Module();api.setup();
const all=process.argv.includes('--all'),output='.local-renders/audit';fs.mkdirSync(output,{recursive:true});
const cases=(all?[...TEMPLATES,...STUDY_PRESETS].map(p=>p.id):['20-injector','pinecone-20','stacked-25']).flatMap(id=>(all?['fused','separate']as const:['fused']as const).map(mode=>({id,mode})));
function bytes(r:GeometryResult){return [...new Set([r.mesh,r.section,...r.parts.map(p=>p.mesh),...r.printParts.map(p=>p.mesh)].flatMap(m=>[m.positions.buffer,m.indices.buffer]))].reduce((n,b)=>n+b.byteLength,0);}
// The pre-0.10 serializer, retained here only as a reproducible allocation baseline.
function legacySTL(mesh:MeshData){
  const bytes=new Uint8Array(84+mesh.indices.length/3*50),v=new DataView(bytes.buffer);
  for(let i=0;i<mesh.indices.length/3;i++){
    const pts=[0,1,2].map(j=>mesh.positions.subarray(mesh.indices[i*3+j]*3,mesh.indices[i*3+j]*3+3));
    const u=pts[1].map((x,j)=>x-pts[0][j]),w=pts[2].map((x,j)=>x-pts[0][j]);
    const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],length=Math.hypot(...n)||1;
    let offset=84+i*50;for(const value of [...n.map(x=>x/length),...pts[0],...pts[1],...pts[2]]){v.setFloat32(offset,value,true);offset+=4;}
  }
  return bytes;
}
const rows=[];
for(const c of cases){
  const d=fromTemplate(c.id);d.assembly.mode=c.mode;
  let start=performance.now();const r=buildGeometry(api,d,'fine'),buildMs=performance.now()-start;
  if(!r.stats.valid)throw Error(c.id+' / '+c.mode+' invalid');
  start=performance.now();const context=assessmentContext(r),contextMs=performance.now()-start;
  start=performance.now();for(let i=0;i<12;i++)assessManufacturing(changedDesign(d,'evaluation','flow',8+i),r,undefined,undefined,context);const reportRefreshMs=performance.now()-start;
  start=performance.now();const report=screenManufacturing(api,d,r),screenMs=performance.now()-start;
  if([...report.checks,...report.parts.flatMap(p=>p.checks)].some(c=>!c.summary||!c.action))throw Error('Missing check guidance');
  if(context.meshKey!==assessManufacturing(d,screeningSnapshot(r)).meshKey)throw Error('Check payload changed evidence');
  start=performance.now();for(const p of r.printParts)legacySTL(p.mesh);const legacySTLMs=performance.now()-start;
  start=performance.now();for(const p of r.printParts)toSTL(p.mesh);const stlMs=performance.now()-start;
  const exportBytes=all?Object.fromEntries((['stl','3mf']as const).map(format=>[format,prepareExport(d,r,format,report).bytes.byteLength])):undefined;
  rows.push({...c,buildMs,contextMs,reportRefreshMs,screenMs,legacySTLMs,stlMs,oldCheckBytes:bytes(r),checkBytes:bytes(screeningSnapshot(r)),triangles:r.stats.triangles,solidFraction:r.coreMetrics?.solidFraction,checks:report.counts,...(exportBytes?{exportBytes}:{})});
  fs.writeFileSync(output+'/results.json',JSON.stringify({version:APP_VERSION,node:process.version,fullSweep:all,note:'Single-run timings vary by machine and load; timings are not phone benchmarks. No thermal or manufacturing qualification.',cases:rows},null,2)+'\n');
  console.log(JSON.stringify(rows.at(-1)));
}
