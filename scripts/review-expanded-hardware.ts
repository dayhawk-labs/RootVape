/** Reproducible Fine mesh evidence for compact sockets and expanded coil sizes. */
import fs from 'node:fs';import path from 'node:path';import Module from 'manifold-3d';
import {fromTemplate,type Design} from '../src/model/design';
import {applyCoilPreset,applyInterfacePreset} from '../src/model/hardwarePresets';
import {coilFit} from '../src/model/coil';import {buildGeometry} from '../src/geometry/build';
import {screenManufacturing} from '../src/manufacturing/report';import {screeningSummary} from '../src/manufacturing/screeningSummary';
import {renderMesh} from './cpuRender';
const api=await Module();api.setup();const output=path.resolve(process.argv[2]??'.local-renders/hardware-0121');fs.mkdirSync(output,{recursive:true});
const cases:{id:string;design:Design;gated?:boolean}[]=[{id:'compact-16-injector',design:fromTemplate('16-injector'),gated:true}];
let d=applyInterfacePreset(fromTemplate('16-injector'),'bottom','diffuser10');d=applyInterfacePreset(d,'top','injector14');d.heating.form='axial';d.heating.baseOpening=14;cases.push({id:'compact-16-axial-dual',design:d});
d=applyCoilPreset(applyInterfacePreset(fromTemplate('20-injector'),'bottom','diffuser12'),'coil20');cases.push({id:'custom-12-stem',design:d});
d=applyCoilPreset(applyInterfacePreset(fromTemplate('25-injector'),'bottom','diffuser14'),'coil20');d=applyInterfacePreset(d,'top','diffuser10');cases.push({id:'compact-14-10-dual',design:d});
d=applyCoilPreset(applyInterfacePreset(fromTemplate('25-injector'),'bottom','diffuser23'),'coil30');d=applyInterfacePreset(d,'top','injector18');cases.push({id:'nominal-23-diffuser',design:d});
for(const id of ['coil35','coil40']as const){d=applyCoilPreset(applyInterfacePreset(fromTemplate('25-injector'),'bottom','diffuser22'),id);cases.push({id:'large-'+id,design:d});}
const rows=[];
for(const c of cases){
 const fit=coilFit(c.design);if(fit.errors.length)throw Error(c.id+': '+fit.errors.join('; '));
 const result=buildGeometry(api,c.design,'fine');if(!result.stats.valid||result.printParts.some(p=>!p.valid||p.components!==1))throw Error(c.id+' invalid geometry');
 const report=screenManufacturing(api,c.design,result),summary=screeningSummary(report);
 if(c.gated&&(summary.state!=='clear'||result.coreMetrics!.solidFraction<.45||result.coreMetrics!.solidFraction>.55))throw Error('Compact starter did not clear its gate');
 rows.push({id:c.id,design:c.design,fit,stats:result.stats,metrics:result.coreMetrics,summary,report});
 for(const [view,mesh,top]of [['assembly',result.mesh,false],['section',result.section,false],['inlet',result.mesh,true]]as const){const size=360,pixels=renderMesh(mesh,size,top,{colorAt:(_,m)=>m===2?[203,185,140]:m===0?[162,181,171]:[158,188,119]});fs.writeFileSync(path.join(output,c.id+'-'+view+'.ppm'),Buffer.concat([Buffer.from('P6\n'+size+' '+size+'\n255\n'),pixels]));}
 fs.writeFileSync(path.join(output,'expanded-evidence.json'),JSON.stringify(rows,null,2)+'\n');
 console.log(JSON.stringify({id:c.id,density:result.coreMetrics?.solidFraction,automaticState:summary.state,issues:summary.issues.map(i=>({id:i.id,detail:i.detail}))}));
}
