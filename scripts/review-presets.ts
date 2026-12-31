/** The UI catalog's actual Fine manufacturing gate. Any automatic issue fails. */
import fs from 'node:fs';import path from 'node:path';import Module from 'manifold-3d';
import {loadPrintPreset,PRINT_PRESETS} from '../src/model/presetCatalog';
import {STUDY_PRESETS,SCREENED_PRESETS,fromTemplate} from '../src/model/design';
import {buildGeometry} from '../src/geometry/build';import {screenManufacturing} from '../src/manufacturing/report';import {screeningSummary} from '../src/manufacturing/screeningSummary';
import {axialSight} from './patternMetrics';
import {renderMesh} from './cpuRender';
const api=await Module();api.setup();const output=path.resolve(process.argv[2]??'.local-renders/presets');fs.mkdirSync(output,{recursive:true});const measurements=[];
for(const p of PRINT_PRESETS){
  const d=loadPrintPreset(p.id),r=buildGeometry(api,d,'fine'),report=screenManufacturing(api,d,r),summary=screeningSummary(report),m=r.coreMetrics!;
  if(!r.stats.valid||r.printParts.some(p=>!p.valid||p.components!==1)||summary.state!=='clear')throw Error(p.id+' failed full preset gate: '+summary.issues.map(c=>c.id+': '+c.detail).join('; '));
  if(m.solidFraction<.45||m.solidFraction>.55)throw Error(p.id+' missed 45–55% density: '+m.solidFraction);
  const sight=axialSight(api,d,r);if(sight.openFraction>=.1)throw Error(p.id+' has excessive straight axial sight: '+sight.openFraction);
  const row={axialSight:sight,id:p.id,design:d,solidFraction:m.solidFraction,exposedAreaMm2:m.exposedArea,automaticIssues:summary.issues,automaticState:summary.state,rawCounts:report.counts,requiredReviews:summary.reviews,report};measurements.push(row);
  fs.writeFileSync(path.join(output,'measurements.json'),JSON.stringify(measurements,null,2)+'\n');
  if(!process.argv.includes('--no-renders'))for(const [label,mesh,top]of [['top',r.mesh,true],['section',r.section,false]]as const){const size=240;fs.writeFileSync(path.join(output,p.id+'-'+label+'.ppm'),Buffer.concat([Buffer.from('P6\n'+size+' '+size+'\n255\n'),renderMesh(mesh,size,top)]));}
  console.log(JSON.stringify({id:p.id,density:m.solidFraction,automaticIssues:summary.issues.length,requiredReviews:summary.reviews.map(c=>c.id)}));
}
// Keep evidence for studies withheld from the picker; never silently promote them.
const heldBack=[];
for(const p of [...STUDY_PRESETS,...SCREENED_PRESETS].filter(s=>!PRINT_PRESETS.some(p=>p.id===s.id))){
  try{const d=fromTemplate(p.id),r=buildGeometry(api,d,'fine'),report=screenManufacturing(api,d,r),summary=screeningSummary(report);heldBack.push({id:p.id,axialSight:axialSight(api,d,r),automaticIssues:summary.issues,requiredReviews:summary.reviews,report});}
  catch(e){heldBack.push({id:p.id,error:String(e)});}
}
fs.writeFileSync(path.join(output,'held-back-studies.json'),JSON.stringify(heldBack,null,2)+'\n');
