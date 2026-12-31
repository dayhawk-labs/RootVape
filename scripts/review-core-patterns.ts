/** Actual Fine print geometry, ray-traced on CPU for reproducible visual review.
 * npm run review:patterns -- .local-renders/patterns-0130/gallery
 * Manufacturing evidence is generated separately by review:presets.
 */
import fs from 'node:fs';import path from 'node:path';import Module from 'manifold-3d';
import {loadPrintPreset} from '../src/model/presetCatalog';
import {buildGeometry} from '../src/geometry/build';
import {renderMesh} from './cpuRender';
import {axialSight} from './patternMetrics';
const api=await Module();api.setup();const folder=path.resolve(process.argv[2]??'.local-renders/patterns-0130/gallery');fs.mkdirSync(folder,{recursive:true});
const measurements=[];
for(const id of ['25-injector','diamond-25-screened','vascular-25','pinecone-petals-25','helical-hex-core']){
  const d=loadPrintPreset(id),r=buildGeometry(api,d,'fine');if(!r.stats.valid)throw Error(id+' failed mesh validity.');
  measurements.push({id,profile:d.core.profile,metalFraction:r.coreMetrics!.solidFraction,airAreaMm2:r.coreMetrics!.exposedArea,axialSight:axialSight(api,d,r)});
  const core=r.parts.find(p=>p.name==='Core')!.mesh,size=240;
  for(const [view,mesh,top]of [['core',core,false],['inlet',core,true],['section',r.section,false]]as const){
    const pixels=renderMesh(mesh,size,top,{colorAt:(_,material)=>view==='section'?(material===2?[201,180,135]:material===0?[164,180,172]:[155,190,116]):[155,190,116]});
    fs.writeFileSync(path.join(folder,id+'-'+view+'.ppm'),Buffer.concat([Buffer.from('P6\n'+size+' '+size+'\n255\n'),pixels]));
  }
  console.log(id+' visually reviewed mesh generated');
}
fs.writeFileSync(path.join(folder,'metrics.json'),JSON.stringify(measurements,null,2)+'\n');
