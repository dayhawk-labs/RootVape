import {applyThreadStandard} from './handleThreads';
import {fromTemplate,parseDesign,maximumBores,fitContactLength,type Design} from './design';
import {applyCoilPreset,applyInterfacePreset} from './hardwarePresets';

const commonCoils=[16,20,25,30] as const;
const layouts=[
 {id:'injector',title:'Injector',bottom:'injector',top:null},
 {id:'diffuser',title:'Diffuser',bottom:'diffuser',top:null},
 {id:'diffuser-injector',title:'Diffuser + injector',bottom:'diffuser',top:'injector'},
 {id:'injector-diffuser',title:'Injector + diffuser',bottom:'injector',top:'diffuser'},
] as const;
export const HEAD_EXAMPLES=commonCoils.flatMap(size=>layouts.map(layout=>({...layout,id:`head-${size}-${layout.id}`,size})));
export function loadHeadExample(id:string):Design {
 const p=HEAD_EXAMPLES.find(p=>p.id===id);if(!p)throw Error('Unknown head example.');
 let d=fromTemplate('25-injector');
 // Explicit nominal examples. Interface choice remains independent of coil class.
 const injector=p.size===16?'injector14':'injector18',diffuser=p.size===16?'diffuser14':'diffuser22';
 d=applyInterfacePreset(d,'bottom',p.bottom==='injector'?injector:diffuser);
 d=applyInterfacePreset(d,'top',p.top===null?'open':p.top==='injector'?injector:diffuser);
 d=applyCoilPreset(d,`coil${p.size}`);
 d.name=`${p.size} / ${p.title} study`;d.body.length=20;fitContactLength(d);
 // Gyroid cell scale tracks the housing to keep curved passages at each diameter.
 d.core.cellSize=p.size===16?11:p.size===20?13:p.size===25?(p.top===null?13:16):(p.top===null?16:19);
 if(p.id==='head-20-diffuser-injector')d.handle.projection=3.5;
 // Thicker sheets at these clipped core boundaries retain the sampled wall target.
 d.core.density=['head-16-injector-diffuser','head-20-diffuser-injector','head-30-injector'].includes(p.id)?.8:.75;d.core.outletGap=3.6;d.topOutlet.plenum=3.6;
 maximumBores(d);d.assembly.housingDiameter=d.body.outerDiameter-2*d.body.wall;
 return applyThreadStandard(parseDesign(d),'10-24');
}
