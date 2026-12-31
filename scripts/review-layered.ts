/** Actual Fine meshes, reproducible CPU renders and bounded scan evidence. */
import fs from 'node:fs';
import path from 'node:path';
import Module from 'manifold-3d';
import {fromTemplate,coreDimensions} from '../src/model/design';
import {buildGeometry} from '../src/geometry/build';
import {probePart} from '../src/manufacturing/probe';
import {renderMesh} from './cpuRender';
import {inspectMesh} from '../src/geometry/mesh';

const api=await Module();api.setup();
const output=path.resolve(process.argv[2]??'.local-renders/layered');fs.mkdirSync(output,{recursive:true});
const rows=[];
for(const id of ['pinecone-20','pinecone-25','stacked-20','stacked-25']) {
  for(const mode of ['fused','core'] as const) {
    const d=fromTemplate(id);d.assembly.mode=mode;const r=buildGeometry(api,d,'fine');
    if(!r.stats.valid)throw Error(id+' / '+mode+' invalid');
    const core=r.parts.find(p=>p.name==='Core')!.mesh,dim=coreDimensions(d);
    const scan=probePart(api,mode==='fused'?r.mesh:core,'+Z',45,1.5,1536);
    const solid=api.Manifold.ofMesh(new api.Mesh({numProp:3,vertProperties:r.mesh.positions,triVerts:r.mesh.indices}));
    const cylinder=api.Manifold.cylinder(dim.height,mode==='fused'?d.body.outerDiameter/2-d.body.wall:dim.radius,undefined,160),envelope=cylinder.translate([0,0,dim.start]);
    const air=envelope.subtract(solid),pieces=air.decompose();
    const routes=pieces.map(p=>{const box=p.boundingBox();return{volume:p.volume(),inlet:box.max[2]>=dim.start+dim.height-1e-4,outlet:box.min[2]<=dim.start+1e-4};});
    pieces.forEach(p=>p.delete());air.delete();envelope.delete();cylinder.delete();solid.delete();
    const row={id,mode,parameters:d.core,metrics:r.coreMetrics,inspectionValid:inspectMesh(core).valid,triangles:r.stats.triangles,minSample:scan.minChord,minLocation:scan.minLocation,airComponents:routes};
    rows.push(row);console.log(JSON.stringify({id,mode,density:r.coreMetrics!.solidFraction,minChord:scan.minChord,airRegionVolumeThresholdMm3:1e-5,airRegionsAboveThreshold:routes.filter(p=>p.volume>1e-5).length,throughRegionsAboveThreshold:routes.filter(p=>p.volume>1e-5&&p.inlet&&p.outlet).length}));
    if(mode==='core')for(const view of ['top','section'] as const){
      const pixels=renderMesh(view==='section'?r.section:core,320,view==='top');
      fs.writeFileSync(path.join(output,id+'-'+view+'.ppm'),Buffer.concat([Buffer.from('P6\n320 320\n255\n'),pixels]));
    }
  }
  fs.writeFileSync(path.join(output,'measurements.json'),JSON.stringify(rows,null,2)+'\n');
}
