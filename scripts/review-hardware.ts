/** Actual Fine meshes and screening evidence for mixed-ended hardware. */
import fs from 'node:fs';
import path from 'node:path';
import Module from 'manifold-3d';
import {fromTemplate} from '../src/model/design';
import {applyInterfacePreset,applyCoilPreset,type InterfacePresetId} from '../src/model/hardwarePresets';
import {coilFit} from '../src/model/coil';
import {buildGeometry} from '../src/geometry/build';
import {screenManufacturing} from '../src/manufacturing/report';
import {screeningSummary} from '../src/manufacturing/screeningSummary';
import {renderMesh} from './cpuRender';
const api=await Module();api.setup();
const output=path.resolve(process.argv[2]??'.local-renders/hardware');fs.mkdirSync(output,{recursive:true});
const cases:{id:string;bottom:InterfacePresetId;top:InterfacePresetId;coil:'coil25'|'coil30'}[]=[
 {id:'diffuser-injector',bottom:'diffuser22',top:'injector14',coil:'coil30'},
 {id:'injector-diffuser',bottom:'injector18',top:'diffuser22',coil:'coil25'},
 {id:'different-injectors',bottom:'injector14',top:'injector18',coil:'coil25'},
];
const evidence=[];
for(const c of cases){
 let d=applyInterfacePreset(fromTemplate('25-injector'),'bottom',c.bottom);d=applyInterfacePreset(d,'top',c.top);d=applyCoilPreset(d,c.coil);
 const fit=coilFit(d);if(fit.errors.length)throw Error(c.id+': '+fit.errors.join('; '));
 const r=buildGeometry(api,d,'fine');if(!r.stats.valid||r.printParts.some(p=>!p.valid||p.components!==1))throw Error(c.id+' invalid print body');
 const report=screenManufacturing(api,d,r),summary=screeningSummary(report);
 evidence.push({id:c.id,design:d,fit,stats:r.stats,metrics:r.coreMetrics,summary,report});
 for(const [label,mesh,top]of [['assembly',r.mesh,false],['section',r.section,false],['inlet',r.mesh,true]]as const){
  const size=440,pixels=renderMesh(mesh,size,top,{colorAt:(_,material)=>material===2?[203,185,140]:material===0?[162,181,171]:[158,188,119]});
  fs.writeFileSync(path.join(output,c.id+'-'+label+'.ppm'),Buffer.concat([Buffer.from('P6\n'+size+' '+size+'\n255\n'),pixels]));
 }
 fs.writeFileSync(path.join(output,'dual-interface-evidence.json'),JSON.stringify(evidence,null,2)+'\n');
 console.log(JSON.stringify({id:c.id,automaticState:summary.state,issues:summary.issues.map(i=>({id:i.id,detail:i.detail}))}));
}
