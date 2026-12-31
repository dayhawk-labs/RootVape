import {coreDimensions,fitContactLength,preserveRingEnvelope,maximumAirBore,socketDiameter,parseDesign,type Design,type BowlInterface} from './design';

export const HARDWARE_REVIEWED='2026-11-10';
export const COIL_PRESETS=[
 {id:'coil16',diameter:16,label:'16 mm',detail:'Compact coil class',advanced:false},
 {id:'coil20',advanced:false,diameter:20,label:'20 mm',detail:'Common coil class'},
 {id:'coil25',advanced:false,diameter:25,label:'25 mm',detail:'Common coil class'},
 {id:'coil30',advanced:false,diameter:30,label:'30 mm · XL',detail:'Larger XL coil class'},
 {id:'coil35',diameter:35,label:'35 mm',detail:'Large e-nail size study',advanced:false},
 {id:'coil40',diameter:40,label:'40 mm',detail:'Large e-nail size study',advanced:false},
] as const;
// Nominal dimensions are generic studies. Shortened injector tapers use a 1:10 ratio;
// actual mating parts must be measured.
export const INTERFACE_PRESETS=[
 {id:'injector14',label:'14 mm injector',detail:'Male · inserts into bowl',kind:'injector',diameter:14.5,clearance:0,tipDiameter:13.5,length:10,boreDiameter:10.3,socketStyle:'thin-wall',fitNote:'Shortened 1:10 taper study. Measure both mating parts.'},
 {id:'injector18',label:'18 / 18.8 mm injector',detail:'Male · inserts into bowl',kind:'injector',diameter:18.8,clearance:0,tipDiameter:17.8,length:10,boreDiameter:14.6,socketStyle:'thin-wall',fitNote:'Shortened 1:10 taper study. Measure both mating parts.'},
 {id:'diffuser10',label:'10 mm compact diffuser',detail:'Female · small stem/socket study',kind:'diffuser',diameter:10,clearance:.3,tipDiameter:10,length:8,boreDiameter:6,socketStyle:'thin-wall',fitNote:'10 mm straight socket study. Measure the mating stem, socket depth and clearance.'},
 {id:'diffuser12',label:'12 mm straight stem · custom',detail:'Female · custom stem study',kind:'diffuser',diameter:12,clearance:.3,tipDiameter:10,length:8,boreDiameter:8,socketStyle:'thin-wall',fitNote:'Custom straight-stem size for maker designs. Not a published universal diffuser standard.'},
 {id:'diffuser14',label:'14 mm compact diffuser',detail:'Female · small stem/socket study',kind:'diffuser',diameter:14,clearance:.3,tipDiameter:10,length:8,boreDiameter:10,socketStyle:'thin-wall',fitNote:'14 mm straight socket study. This differs from a male injector taper; measure the mating stem.'},
 {id:'diffuser22',label:'22 mm diffuser',detail:'Female · fits over bowl rim',kind:'diffuser',diameter:22,clearance:.3,tipDiameter:16.6,length:8,boreDiameter:12,socketStyle:'thin-wall',fitNote:'22 mm bowl family; verify actual diameter, engagement and seating.'},
 {id:'diffuser23',label:'23 mm diffuser · nominal',detail:'Female · fits over bowl rim',kind:'diffuser',diameter:23,clearance:.3,tipDiameter:16.6,length:8,boreDiameter:14,socketStyle:'thin-wall',fitNote:'23 mm nominal socket study. Verify actual bowl diameter, engagement and seating.'},
] as const;
export type InterfacePresetId=typeof INTERFACE_PRESETS[number]['id'];
export function matchingInterface(port:BowlInterface){return INTERFACE_PRESETS.find(p=>p.kind===port.kind&&Math.abs(socketDiameter(p)-socketDiameter(port))<.001&&Math.abs(p.length-port.length)<.001&&(port.kind==='diffuser'||Math.abs(p.tipDiameter-port.tipDiameter)<.001))?.id??'custom';}
export function applyInterfacePreset(d:Design,end:'bottom'|'top',id:InterfacePresetId|'open'|'custom'){
 if(end==='bottom'&&id==='open')throw Error('The bottom end needs a bowl interface. Choose Custom dimensions to edit it.');
 const next=structuredClone(d);
 if(end==='top')next.topOutlet.enabled=id!=='open';
 if(id!=='open'&&id!=='custom'){
  const p=INTERFACE_PRESETS.find(p=>p.id===id);if(!p)throw Error('Unknown bowl interface preset.');
  const port=end==='top'?next.topOutlet:next.outlet;
  Object.assign(port,{kind:p.kind,diameter:p.diameter,clearance:p.clearance,socketStyle:p.socketStyle,tipDiameter:p.tipDiameter,length:p.length,boreDiameter:p.boreDiameter});
  port.boreDiameter=maximumAirBore(next,port);
  if(end==='bottom'&&next.core.extensionDepth>0){next.core.extensionDepth=Math.min(next.core.extensionDepth,port.length);next.core.extensionDiameter=Math.min(next.core.extensionDiameter,port.boreDiameter-1.6,2*coreDimensions(next).radius-.8);}
 }
 return parseDesign(fitContactLength(preserveRingEnvelope(d,next)));
}
export function applyCoilPreset(d:Design,id:typeof COIL_PRESETS[number]['id']){
 const p=COIL_PRESETS.find(p=>p.id===id);if(!p)throw Error('Unknown coil preset.');const next=structuredClone(d);
 next.heating.coilDiameter=p.diameter;next.body.outerDiameter=p.diameter-next.heating.clearance;
 // Nominal diameter leaves measured heated length unchanged.
 for(const part of ['outlet','topOutlet'] as const){const max=maximumAirBore(next,next[part]),atMaximum=Math.abs(d[part].boreDiameter-maximumAirBore(d,d[part]))<.001;next[part].boreDiameter=atMaximum?max:Math.min(next[part].boreDiameter,max);}
 fitContactLength(preserveRingEnvelope(d,next));

 return parseDesign(next);
}
