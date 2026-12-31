import {HANDLE_PREP_DEFAULTS} from './threadStandards';
import {DEFAULT_GOALS,parseGoals,type DesignGoals} from './designGoals';
import { DEFAULT_SCENARIO, type Scenario } from './performance';
import { CORE_PROFILES, isFinProfile, isExtrudedProfile, isLayeredProfile, type CoreProfile } from './coreProfiles';
import { BUILD_AXES, DEFAULT_MANUFACTURING, PROFILE_IDS, processProfile, type ManufacturingSettings } from '../manufacturing/profiles';

export interface BowlInterface {kind:'injector'|'diffuser';diameter:number;tipDiameter:number;length:number;boreDiameter:number;clearance:number;socketStyle:'body-width'|'thin-wall'}
export interface Design {
  schemaVersion: 19;
  goals: DesignGoals;
  manufacturing: ManufacturingSettings;
  evaluation: Scenario;
  heating: { mode: 'wireless' | 'wired'; coilDiameter: number; coilHeight: number; clearance: number; installation: 'bottom' | 'top' | 'custom'; form:'barrel'|'axial'|'custom';baseOpening:number;baseThickness:number };
  name: string;
  units: 'mm';
  body: { outerDiameter: number; length: number; wall: number; baseThickness: number };
  outlet: BowlInterface;
  topOutlet: BowlInterface & {enabled:boolean;seatThickness:number;plenum:number};
  core: { patternVersion: 'legacy' | 'revised'; pineconeDetail: 'broad' | 'fine'; profile: CoreProfile; seed: number; featureSize: number; variation: number; closePockets: boolean; twist: number; layerHeight: number; layerThickness: number; layerMode: 'joined' | 'spaced'; minPassage: number; hubDiameter: number; boreDiameter: number; cellSize: number; density: number; inset: number; outletGap: number; extensionDepth: number; extensionDiameter: number };
  assembly: { mode: 'fused' | 'separate' | 'core' | 'shell'; clearance: number; sleeveWall: number; housingDiameter: number; coreLength: number };
  handle: { prep:'legacy'|'tap-ready'|'supplier-tap';tapDrill:number;threadDepth:number;tapRunout:number;pointAngle:number;wallTarget:number;collarWidth:number; enabled: boolean; mount: 'collar' | 'ear' | 'rim' | 'body'; end: 'auto' | 'top' | 'bottom'; rimHeight: number; diameter: number; projection: number; axialPosition: number; azimuth: number; holeDiameter: number; holeDepth: number; threadMajor: number; threadPitch: number };
  retention: { kind: 'shoulder' | 'none'; position: 'above-coil' | 'body-end'; height: number; width: number };
}

export const DEFAULT_DESIGN: Design = {
  schemaVersion: 19, goals:structuredClone(DEFAULT_GOALS), evaluation: { ...DEFAULT_SCENARIO }, manufacturing: { ...DEFAULT_MANUFACTURING }, name: 'Root study 01', units: 'mm',
  heating: { mode: 'wireless', coilDiameter: 20.5, coilHeight: 20, clearance: .2, installation: 'bottom', form:'barrel',baseOpening:0,baseThickness:3 },
  body: { outerDiameter: 20, length: 20, wall: 1.6, baseThickness: 1.6 },
  outlet: { kind: 'injector', diameter: 18, tipDiameter: 16.6, length: 10, boreDiameter: 15,clearance:0,socketStyle:'body-width' },
  topOutlet: {enabled:false,kind:'injector',diameter:14.5,tipDiameter:13.5,length:10,boreDiameter:11.9,seatThickness:1.6,plenum:3.6,clearance:0,socketStyle:'body-width'},
  core: { patternVersion: 'revised', pineconeDetail:'fine', profile: 'gyroid', seed: 1, featureSize: 1.2, variation: .5, closePockets: true, twist: 0, layerHeight: 5, layerThickness: 3, layerMode: 'joined', minPassage: 2, hubDiameter: 5.2, boreDiameter: 1.8, cellSize: 7, density: 0.75, inset: 0, outletGap: 2, extensionDepth: 0, extensionDiameter: 8 },
  assembly: { mode: 'fused', clearance: 0.3, sleeveWall: 1.5, housingDiameter: 16.8, coreLength: 23.6 },
  handle: { ...HANDLE_PREP_DEFAULTS, enabled: true, mount: 'collar', end: 'auto', rimHeight: 7.2, diameter: 6, projection: 3, axialPosition: 10, azimuth: 0, holeDiameter: 3.3, holeDepth: 3, threadMajor: 4, threadPitch: 0.7 },
  retention: { kind: 'none', position: 'above-coil', height: 1.2, width: 0.7 },
};

export const TEMPLATES = [
  {id:'16-injector',name:'16 / Compact injector',description:'Curved gyroid sheets · 14 mm injector · 16 mm coil class',body:16,kind:'injector' as const},
  { id: '20-injector', name: '20 / Injector', description: 'Curved gyroid sheets · tapered outlet', body: 20, kind: 'injector' as const },
  { id: '20-diffuser', name: '20 / Diffuser · wired', description: 'Curved gyroid sheets · wired inlet-end assembly', body: 20, kind: 'diffuser' as const },
  { id: '25-injector', name: '25 / Injector', description: 'Curved gyroid sheets · tapered outlet', body: 25, kind: 'injector' as const },
  { id: '25-diffuser', name: '25 / Diffuser', description: 'Branching diamond sheets · over-bowl skirt', body: 25, kind: 'diffuser' as const },
];

/** Pattern exploration recipes, deliberately separate from unmeasured hardware interfaces. */
export const STUDY_PRESETS:{id:string;name:string;base:string;core:Partial<Design['core']>;wired?:boolean;rim?:number;separate?:boolean}[]=[
  {id:'pinecone-petals-25',name:'25 / Pinecone petals',base:'25-injector',core:{profile:'pinecone',cellSize:8.5,featureSize:2.1,minPassage:2,variation:.1,hubDiameter:4.5,boreDiameter:0,layerHeight:4.3,twist:300,outletGap:3.6}},
  {id:'vascular-25',name:'25 / Vascular network',base:'25-injector',core:{profile:'vascular',cellSize:8.2,featureSize:3,variation:0,hubDiameter:0,boreDiameter:0,twist:90,outletGap:3.6}},
  {id:'diamond-25-screened',name:'25 / Diamond sheets',base:'25-injector',core:{profile:'diamond',cellSize:14,density:.6,twist:0,outletGap:3.6}},
  {id:'pinecone-20',name:'20 / Legacy pinecone · flared rows',base:'20-injector',core:{patternVersion:'legacy',profile:'pinecone',cellSize:6,featureSize:1.8,hubDiameter:5.7,variation:1,layerHeight:4,twist:45}},
  {id:'pinecone-25',name:'25 / Legacy pinecone · diffuser',base:'25-diffuser',core:{patternVersion:'legacy',profile:'pinecone',cellSize:8,featureSize:2.7,hubDiameter:8.1,variation:1,layerHeight:6,twist:72}},
  {id:'stacked-20',name:'20 / Stacked honeycomb',base:'20-injector',core:{profile:'stacked-honeycomb',featureSize:1.6,variation:1,layerHeight:6,layerThickness:4,cellSize:12,twist:0,hubDiameter:0,boreDiameter:0,outletGap:3.6},rim:1.2},
  {id:'stacked-25',name:'25 / Stacked honeycomb · offset layers',base:'25-diffuser',core:{profile:'stacked-honeycomb',cellSize:12,featureSize:1.6,variation:1,layerHeight:6.3,layerThickness:3,twist:0,hubDiameter:0,boreDiameter:0,outletGap:3.6},rim:2},
  {id:'crossflow-wired',name:'20 / Crossflow honeycomb · wired',base:'20-injector',wired:true,core:{profile:'honeycomb',cellSize:5.5,featureSize:1.8,variation:.6,twist:30}},
  {id:'diamond-25',name:'25 / Schwarz diamond',base:'25-injector',core:{patternVersion:'legacy',profile:'diamond',cellSize:6,density:.55}},
  {id:'coral-20',name:'20 / Coral fins · twisted',base:'20-injector',core:{profile:'coral',cellSize:6,featureSize:1.2,variation:.6,twist:60}},
  {id:'gill-25',name:'25 / Gill fins · separate core',base:'25-injector',core:{profile:'lamella',cellSize:12,featureSize:1.8,variation:0,twist:35,boreDiameter:0,outletGap:3.6},separate:true},
];

export const SCREENED_PRESETS=[
  {id:'screened-gyroid-core',name:'Gyroid insert',description:'Interconnected curved sheets · 50% metal · 22 mm retrofit',profile:'gyroid' as const},
  {id:'helical-hex-core',name:'Half-turn hex insert',description:'180° helical cells · 53% metal · 22 mm retrofit',profile:'honeycomb' as const},
  {id:'screened-hex-core',name:'Helical hex insert',description:'Twisted hex cells · JLC316L dimensional and sampled screen',profile:'honeycomb' as const},
  {id:'screened-gill-core',name:'Twisted gill insert',description:'Twisted radial fins · JLC316L dimensional and sampled screen',profile:'lamella' as const},
];

export function fromTemplate(id: string): Design {
  if(id==='screened-gyroid-core'||id==='helical-hex-core'){
    const d=fromTemplate('screened-hex-core');d.core.patternVersion='revised';d.name=id==='screened-gyroid-core'?'Gyroid insert':'Half-turn hex insert';
    Object.assign(d.core,id==='screened-gyroid-core'?{profile:'gyroid',cellSize:19,density:.45,twist:0}:{profile:'honeycomb',cellSize:10.5,featureSize:2.2,variation:0,twist:180,boreDiameter:0});
    if(id==='helical-hex-core')d.assembly.coreLength=32;return parseDesign(d);
  }
  if(id==='16-injector'){
    const d=fromTemplate('25-injector');d.name='16 / Compact injector study';d.body.outerDiameter=15.8;d.heating.coilDiameter=16;Object.assign(d.outlet,{kind:'injector',diameter:14.5,tipDiameter:13.5,length:10,boreDiameter:10.3,clearance:0,socketStyle:'thin-wall'});d.assembly.housingDiameter=12.6;d.assembly.coreLength=coreDimensions(d).height;return maximumBores(parseDesign(d));
  }
  const screened=SCREENED_PRESETS.find(p=>p.id===id);
  if(screened){const d=structuredClone(DEFAULT_DESIGN);d.core.patternVersion='legacy';d.name=screened.name;d.assembly={...d.assembly,mode:'core',housingDiameter:22,coreLength:20,sleeveWall:1.6,clearance:.6};Object.assign(d.core,{profile:screened.profile,cellSize:screened.profile==='honeycomb'?8.5:12,featureSize:screened.profile==='honeycomb'?1.6:1.8,variation:0,twist:screened.profile==='honeycomb'?45:35,density:.65,boreDiameter:0});d.manufacturing.profile='jlc-316l';return parseDesign(d);}
  const study=STUDY_PRESETS.find(p=>p.id===id);
  if(study){
    const d=fromTemplate(study.base);Object.assign(d.core,DEFAULT_DESIGN.core,study.core);d.name=study.name+' study';
    if(study.rim!==undefined)d.assembly.sleeveWall=study.rim;
    if(study.id==='gill-25')d.core.patternVersion='legacy';
    if(study.separate)Object.assign(d.assembly,{mode:'separate',clearance:.8,sleeveWall:1.6});
    if(study.wired){d.heating.mode='wired';d.heating.installation='top';d.handle.enabled=false;d.retention.kind='none';}
    return parseDesign(d);
  }
  const template = TEMPLATES.find((t) => t.id === id);
  if (!template) throw new Error('Unknown design template.');
  const d = structuredClone(DEFAULT_DESIGN);
  d.body.outerDiameter = template.body;
  d.manufacturing.profile='jlc-316l';
  Object.assign(d.core,{profile:template.id==='25-diffuser'?'diamond':'gyroid',cellSize:template.id==='25-diffuser'?14:13,density:template.id==='25-diffuser'?.6:.75,featureSize:1.8,variation:.5,twist:0,boreDiameter:0});
  d.core.outletGap=3.6;
  d.heating.coilDiameter = template.body + .5;
  d.name = template.name + ' study';
  d.outlet.kind = template.kind;
  if (template.kind === 'diffuser') { d.outlet.diameter = 22; d.outlet.length = 8; }
  if(template.kind==='diffuser' && 22+2*d.body.wall>d.body.outerDiameter)d.body.length=d.heating.coilHeight+baseShoulderHeight(d);
  if (id === '20-diffuser') {
    d.heating.mode = 'wired'; d.heating.installation = 'top'; d.handle.enabled = false;
    d.body.length = d.heating.coilHeight + baseShoulderHeight(d);
  }
  d.assembly.housingDiameter=d.body.outerDiameter-2*d.body.wall;d.assembly.coreLength=coreDimensions(d).height;
  return maximumBores(fitContactLength(d));
}

/** Only replace exact untouched 0.3 starters in autosave. Custom projects keep their dimensions. */
export function refreshStarter(d: Design): Design {
  const candidates = [structuredClone(DEFAULT_DESIGN), ...TEMPLATES.map((t) => fromTemplate(t.id))];
  for (const next of candidates) {
    const previous = structuredClone(next);
    previous.body.length = 32; previous.core.closePockets = false;
    previous.body.baseThickness = 1.2;
    previous.core.density = .65; // Exact historical 0.3 default, independent of today's preset tuning.
    previous.handle = { ...HANDLE_PREP_DEFAULTS, enabled: true, mount: 'ear', end: 'top', rimHeight: 10, diameter: 8, projection: 5, axialPosition: 17, azimuth: 0, holeDiameter: 3.3, holeDepth: 4, threadMajor: 4, threadPitch: .7 };
    previous.retention.kind = 'shoulder'; previous.heating.mode = 'wireless'; previous.heating.installation = 'bottom';
    if (next.outlet.kind === 'diffuser' && next.body.outerDiameter === 20) previous.name = '20 / Diffuser study';
    if (encodeDesign(previous) === encodeDesign(d)) return next;
  }
  return d;
}

function object(value: unknown, path: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(path + ' must be an object.');
  return value as Record<string, unknown>;
}
function num(o: Record<string, unknown>, key: string, min: number, max: number, label: string): number {
  const value = o[key];
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) throw new Error(label + ' must be between ' + min + ' and ' + max + '.');
  return value;
}
function choice<T extends string>(value: unknown, choices: readonly T[], label: string): T {
  if (typeof value !== 'string' || !choices.includes(value as T)) throw new Error('Unsupported ' + label + '.');
  return value as T;
}

export function extensionMigrationNote(input:unknown) {
  if(!input||typeof input!=='object')return '';
  const o=input as {schemaVersion?:number;core?:{bowlExtension?:number;profile?:string};assembly?:{mode?:string}};
  if(Number(o.schemaVersion)<11 && o.core?.profile==='stacked-honeycomb')return 'Saved spaced honeycomb layers are preserved. Choose Adjoining layers in Heat exchanger to remove the inter-layer gaps, then rerun checks.';
  if(Number(o.schemaVersion)<10 && o.assembly?.mode==='core')return 'Core-only projects now use direct retrofit dimensions. Review core length, housing diameter and retention before exporting.';
  return typeof o.schemaVersion==='number'&&o.schemaVersion<8&&typeof o.core?.bowlExtension==='number'&&o.core.bowlExtension>0
    ? 'Older protruding core retracted to 2 mm above the outlet tip. Review the outlet extension before exporting.' : '';
}

/** A whitelist parser: imported files contain data, never executable generators. */
export function parseDesign(input: unknown): Design {
  const o = object(input, 'Project');
  if (!Number.isInteger(o.schemaVersion)||Number(o.schemaVersion)<1||Number(o.schemaVersion)>19) throw new Error('Unsupported project version. This build opens RootVape version 1–19 projects.');
  if (o.units !== 'mm') throw new Error('Project geometry must use millimeters.');
  if (typeof o.name !== 'string' || !o.name.trim() || o.name.length > 80) throw new Error('Project name must contain 1–80 characters.');
  const b = object(o.body, 'Body'), c = object(o.core, 'Core'), h = object(o.handle, 'Handle'), r = object(o.retention, 'Retention');
  const portDefaults=Number(o.schemaVersion)<13?{clearance:0,socketStyle:'body-width'}:{};
  const t:Record<string,unknown>={...portDefaults,...object(o.outlet,'Outlet')};
  const u:Record<string,unknown>={...portDefaults,...(Number(o.schemaVersion)<12?{...DEFAULT_DESIGN.topOutlet,...(o.topOutlet?object(o.topOutlet,'Top connection'):{})}:object(o.topOutlet,'Top connection'))};
  if(typeof u.enabled!=='boolean')throw Error('Top connection enabled must be true or false.');
  // Imported v1 projects retain their original sidewall mount and fused construction.
  const a:Record<string,unknown> = o.assembly === undefined ? { mode: 'fused', clearance: 0.3, sleeveWall: 0.8 } : { sleeveWall: 0.8, ...object(o.assembly, 'Assembly') };
  const e = o.evaluation === undefined ? {...DEFAULT_SCENARIO} : object(o.evaluation,'Heat/draw study');
  const f = o.manufacturing === undefined ? { ...DEFAULT_MANUFACTURING } : object(o.manufacturing, 'Manufacturing');
  const heat:Record<string,unknown> = o.heating === undefined ? { ...DEFAULT_DESIGN.heating, coilDiameter: typeof b.outerDiameter === 'number' ? b.outerDiameter + .5 : 20.5 } : {...(Number(o.schemaVersion)<13?{form:'barrel',baseOpening:0,baseThickness:3}:{}),...object(o.heating, 'Heating')};
  const handle = { ...(Number(o.schemaVersion)<18?HANDLE_PREP_DEFAULTS:{}), end: Number(o.schemaVersion)<15?'top':undefined, mount: 'body', rimHeight: 10, ...h };
  const oldExtension=(o.schemaVersion as number)<8&&c.bowlExtension!==undefined?num(c,'bowlExtension',0,8,'Legacy protrusion'):0;
  const extensionDepth=oldExtension>0?Math.max(0,num(t,'length',6,18,'Outlet length')-2):num({extensionDepth:c.extensionDepth??0},'extensionDepth',0,18,'Core depth into outlet');
  const oldRadius=(Number(b.outerDiameter)-2*Number(b.wall))/2+(a.mode==='fused'?.3:-Number(a.clearance)/2);
  const legacyBore=2*Math.max(.75,oldRadius*.1),legacyHub=legacyBore+2*Math.max(c.profile==='pinecone'?.7:.65,Number(c.featureSize??1.2)*(c.profile==='pinecone'?1.08:.75));
  const organic = { pineconeDetail:Number(o.schemaVersion)<15?'broad':undefined, patternVersion: Number(o.schemaVersion)<14?'legacy':undefined, layerMode: Number(o.schemaVersion)<11?(c.profile==='stacked-honeycomb'?'spaced':'joined'):undefined, layerThickness: 2, minPassage: .8, hubDiameter: legacyHub, boreDiameter: legacyBore, seed: 1, featureSize: 1.2, variation: .5, closePockets: false, twist: 0, layerHeight: 5, ...c };
  if (typeof organic.closePockets !== 'boolean') throw new Error('Automatic pocket filling must be true or false.');
  if (!Number.isInteger(organic.seed)) throw new Error('Pattern seed must be an integer.');
  if (typeof h.enabled !== 'boolean') throw new Error('Handle enabled must be true or false.');
  const d: Design = {
    schemaVersion: 19, goals:parseGoals(Number(o.schemaVersion)<17?{...DEFAULT_GOALS,areaBasis:'exposed',exploreTwist:false,...(o.goals===undefined?{}:object(o.goals,'Design goals'))}:o.goals), evaluation: {flow:num(e,'flow',1,30,'Inlet flow rate'),inlet:num(e,'inlet',0,60,'Inlet temperature'),coreTemperature:num(e,'coreTemperature',100,500,'Assumed core temperature'),h:num(e,'h',5,200,'Assumed convection coefficient'),lengthFactor:num(e,'lengthFactor',1,5,'Effective length factor')}, manufacturing: { profile: choice(f.profile, PROFILE_IDS, 'manufacturing profile'), buildAxis: choice(f.buildAxis, BUILD_AXES, 'screening build direction'), powderTarget: num(f, 'powderTarget', 0.5, 5, 'Powder clearance target'), matingTolerance: num(f, 'matingTolerance', 0, 1, 'Housing diameter tolerance'), supportAngle: num(f, 'supportAngle', 15, 75, 'Support screening angle') }, name: o.name.trim(), units: 'mm',
    heating: { mode: choice(heat.mode, ['wireless', 'wired'], 'heating mode'), coilDiameter: num(heat, 'coilDiameter', 12, 60, 'Coil inner diameter'), coilHeight: num(heat, 'coilHeight', 3, 60, 'Coil heated length'), clearance: num(heat, 'clearance', 0, 2, 'Coil diametral allowance'), installation: choice(heat.installation, ['bottom', 'top', 'custom'], 'coil installation route'),form:choice(heat.form,['barrel','axial','custom'],'coil shape'),baseOpening:num(heat,'baseOpening',0,60,'Axial coil bottom opening'),baseThickness:num(heat,'baseThickness',.5,10,'Axial coil base depth') },
    body: { outerDiameter: num(b, 'outerDiameter', 12, 40, 'Body diameter'), length: num(b, 'length', 16, 60, 'Body length'), wall: num(b, 'wall', 0.8, 3, 'Shell wall'), baseThickness: num(Number(o.schemaVersion) >= 9 ? b : { baseThickness: 1.2 }, 'baseThickness', .8, 4, 'Bottom ledge thickness') },
    outlet: { kind: choice(t.kind, ['injector', 'diffuser'], 'outlet type'), diameter: num(t, 'diameter', t.kind==='diffuser'?8:12, 30, 'Outlet mating diameter'), tipDiameter: num(t, 'tipDiameter', 10, 30, 'Injector tip diameter'), length: num(t, 'length', 6, 18, 'Outlet length'), boreDiameter: num(t, 'boreDiameter', 3, 24, 'Air bore diameter'),clearance:num(t,'clearance',0,2,'Socket diametral clearance'),socketStyle:choice(t.socketStyle,['body-width','thin-wall'],'socket skirt style') },
    topOutlet: {enabled:u.enabled,kind:choice(u.kind,['injector','diffuser'],'top connection type'),diameter:num(u,'diameter',u.kind==='diffuser'?8:12,30,'Top mating diameter'),tipDiameter:num(u,'tipDiameter',10,30,'Top injector tip diameter'),length:num(u,'length',6,18,'Top engagement length'),boreDiameter:num(u,'boreDiameter',3,24,'Top air bore diameter'),seatThickness:num(u,'seatThickness',.8,4,'Top seat thickness'),plenum:num(u,'plenum',.3,6,'Top air space'),clearance:num(u,'clearance',0,2,'Top socket diametral clearance'),socketStyle:choice(u.socketStyle,['body-width','thin-wall'],'top socket skirt style')},
    core: { pineconeDetail:choice(organic.pineconeDetail,['broad','fine'],'pinecone detail'), patternVersion: choice(organic.patternVersion,['legacy','revised'],'pattern generation'), profile: choice(c.profile, CORE_PROFILES.map((p) => p.id), 'core profile'), seed: num(organic, 'seed', 0, 9999, 'Pattern seed'), featureSize: num(organic, 'featureSize', .8, 3, 'Pattern feature size'), variation: num(organic, 'variation', 0, 1, 'Organic variation'), closePockets: organic.closePockets, twist: num(organic, 'twist', -720, 720, 'Total pattern twist'), layerHeight: num(organic, 'layerHeight', 3, 12, 'Layer pitch'), layerThickness: num(organic,'layerThickness',.8,5,'Honeycomb layer thickness'), layerMode: choice(organic.layerMode,['joined','spaced'],'honeycomb layer construction'), minPassage: num(organic,'minPassage',.5,5,'Minimum constructed opening'), hubDiameter: num(organic,'hubDiameter',0,24,'Central hub diameter'), boreDiameter: num(organic,'boreDiameter',0,20,'Central bore diameter'), cellSize: num(c, 'cellSize', 4, 24, 'Cell size'), density: num(c, 'density', 0.35, 1.1, 'Core density'), inset: num(c, 'inset', 0, 5, 'Upper core end clearance'), outletGap: num({ outletGap: c.outletGap ?? (typeof c.inset === 'number' ? Number((c.inset - 1.2).toFixed(6)) : undefined) }, 'outletGap', .3, 6, 'Outlet plenum height'), extensionDepth, extensionDiameter: num({ extensionDiameter: c.extensionDiameter ?? 8 }, 'extensionDiameter', 3, 14, 'Core extension diameter') },
    assembly: { mode: choice(a.mode, ['fused', 'separate', 'core', 'shell'], 'print output'), clearance: num(a, 'clearance', 0.1, 1, 'Core diametral clearance'), sleeveWall: num(a, 'sleeveWall', 0, 3, 'Core sleeve wall'), housingDiameter: num({housingDiameter:a.housingDiameter??Number(b.outerDiameter)-2*Number(b.wall)},'housingDiameter',6,40,'Receiving housing inner diameter'), coreLength: num({coreLength:a.coreLength??(Number(b.length)+(h.enabled&&heat.mode==='wireless'&&handle.mount==='collar'?Number(handle.rimHeight):0)-Number(c.inset)-Number(b.baseThickness??1.2)-Number(c.outletGap??2))},'coreLength',5,60,'Retrofit core length') },
    handle: {prep:choice(handle.prep,['legacy','tap-ready','supplier-tap'],'thread preparation'),tapDrill:num(handle,'tapDrill',1.5,7,'Pre-tap drill diameter'),threadDepth:num(handle,'threadDepth',.5,12,'Full thread depth'),tapRunout:num(handle,'tapRunout',.5,6,'Tap runout allowance'),pointAngle:num(handle,'pointAngle',90,180,'Drill point angle'),wallTarget:num(handle,'wallTarget',.8,4,'Finished mount wall target'),collarWidth:num(handle,'collarWidth',.8,5,'Ring radial width'), enabled: h.enabled, end: choice(handle.end,['auto','top','bottom'],'handle ring end'), mount: choice(handle.mount, ['collar', 'ear', 'rim', 'body'], 'handle mount'), rimHeight: num(handle, 'rimHeight', 6, 22, 'Handle ring height'), diameter: num(h, 'diameter', 6, 20, 'Handle boss diameter'), projection: num(h, 'projection', 3, 16, 'Collar/boss projection'), axialPosition: num(h, 'axialPosition', 4, 56, 'Handle height'), azimuth: num(h, 'azimuth', 0, 360, 'Handle angle'), holeDiameter: num(h, 'holeDiameter', 1.5, 7, 'Pilot diameter'), holeDepth: num(h, 'holeDepth', 1, 20, 'Pilot depth'), threadMajor: num(h, 'threadMajor', 2, 8, 'Thread major diameter'), threadPitch: num(h, 'threadPitch', 0.25, 1.5, 'Thread pitch') },
    retention: { kind: choice(r.kind, ['shoulder', 'none'], 'retention style'), position: choice(r.position ?? 'body-end', ['above-coil', 'body-end'], 'coil shoulder position'), height: num(r, 'height', 0.8, 3, 'Shoulder height'), width: num(r, 'width', 0.4, 2, 'Shoulder projection') },
  };
  const innerDiameter = d.body.outerDiameter - 2 * d.body.wall;
  if (d.assembly.mode!=='core' && d.outlet.boreDiameter > innerDiameter - 0.8) throw new Error('Air bore must leave at least 0.4 mm of shoulder inside the shell.');
  if(d.assembly.mode!=='core'&&d.topOutlet.enabled){
    if(d.topOutlet.boreDiameter>innerDiameter-.8)throw Error('Top air bore must leave at least 0.4 mm of shoulder inside the shell.');
    if(d.topOutlet.kind==='injector'&&(d.topOutlet.tipDiameter>d.topOutlet.diameter||d.topOutlet.tipDiameter-d.topOutlet.boreDiameter<1.6))throw Error('Top injector must taper toward its tip and leave at least 0.8 mm of tip wall.');
  }
  if(d.assembly.mode!=='core')for(const [name,port]of [['Bottom',d.outlet],['Top',d.topOutlet]]as const){if(name==='Top'&&!d.topOutlet.enabled)continue;if(port.kind==='diffuser'&&port.boreDiameter>socketDiameter(port)-.8)throw Error(name+' diffuser bore must leave at least 0.4 mm of seating shoulder inside the socket.');}
  if (coreDimensions(d).height <= 4) throw new Error('Upper clearance and outlet plenum leave too little space for the core.');
  if(d.core.extensionDepth>d.outlet.length)throw new Error('Core extension must end at or above the outlet tip. Reduce extension depth or lengthen the outlet.');
  if (d.core.extensionDepth > 0 && !['shell','core'].includes(d.assembly.mode)) {
    if (d.core.extensionDiameter > d.outlet.boreDiameter - 1.6) throw new Error('Core extension must leave at least 0.8 mm radial clearance inside the outlet bore.');
    if (d.core.extensionDiameter > 2 * coreDimensions(d).radius - .8) throw new Error('Core extension must fit inside the main core with at least 0.4 mm radial step.');
    if (isFinProfile(d.core.profile) && d.core.extensionDiameter / 2 - d.core.boreDiameter/2 < .6) throw new Error('Fin stem needs at least 0.6 mm metal around its central opening. Increase the stem diameter.');

  }
  if (d.assembly.mode!=='core' && d.outlet.kind === 'injector') {
    if (d.outlet.tipDiameter > d.outlet.diameter) throw new Error('Injector tip diameter must not exceed its mating diameter.');
    if (d.outlet.tipDiameter - d.outlet.boreDiameter < 1.6) throw new Error('Injector tip needs at least 0.8 mm of wall around the bore.');
  }
  if (headHandleEnabled(d)) {
    if (d.handle.mount === 'body' && (d.handle.axialPosition < d.handle.diameter / 2 + 1 || d.handle.axialPosition > d.body.length - d.handle.diameter / 2 - 1)) throw new Error('Handle boss must fit between the body ends.');
    if (d.handle.mount === 'rim' && d.handle.rimHeight < d.handle.diameter + 2) throw new Error('Edge ring needs at least 1 mm above and below the handle boss.');
    if (d.handle.mount === 'collar' && d.handle.rimHeight < d.handle.threadMajor + 2) throw new Error('Mounting collar needs at least 1 mm above and below the finished thread.');
    if (d.handle.holeDepth > d.handle.projection + d.body.wall - 0.8) throw new Error('Pilot depth would break through the inner shell wall.');
    if (d.handle.mount !== 'collar' && Math.max(d.handle.holeDiameter, d.handle.threadMajor) > d.handle.diameter - 2) throw new Error('Handle boss needs at least 1 mm of wall around the screw.');
    if (d.handle.holeDiameter >= d.handle.threadMajor) throw new Error('Pilot diameter must be smaller than the finished thread diameter.');
    if(d.handle.prep!=='legacy'){const h=d.handle,point=h.pointAngle>=179.99?0:h.tapDrill/(2*Math.tan(h.pointAngle*Math.PI/360)),back=d.body.wall+h.projection-Math.max(h.holeDepth,h.threadDepth+h.tapRunout+point);
      if((h.prep==='tap-ready'?h.holeDiameter>=h.tapDrill:h.holeDiameter>h.tapDrill+1e-6)||h.tapDrill>=h.threadMajor)throw Error('Printed pilot must not exceed the pre-tap bore, which must be smaller than the finished thread. Drill/tap mode also needs cleanup stock.');
      if(h.holeDepth+1e-6<h.threadDepth+h.tapRunout+point)throw Error('Pilot depth must reserve full threads, tap runout and drill-point clearance.');
      if(h.prep==='tap-ready'&&h.tapRunout+1e-6<2*h.threadPitch)throw Error('Tap runout needs at least two thread pitches for this bottoming-tap plan.');
      if(Math.min(back,(h.diameter-h.threadMajor)/2,h.mount==='collar'?(h.rimHeight-h.threadMajor)/2:Infinity)+1e-6<h.wallTarget)throw Error('Finished thread needs more pad, ring or backing metal.');
      if(h.mount==='collar'&&(h.rimHeight<h.diameter||h.collarWidth>h.projection))throw Error('The tap-ready pad must fit within the ring height and radial projection.');
    }
  }
  if (['honeycomb','stacked-honeycomb'].includes(d.core.profile) && d.core.featureSize > d.core.cellSize * .4) throw new Error('Honeycomb wall must be no more than 40% of cell spacing. Reduce wall thickness or enlarge the cells.');
  if (d.core.profile === 'pinecone' && d.core.featureSize > d.core.layerHeight * (d.core.patternVersion==='legacy'?.45:.6)) throw new Error('Pinecone scale thickness is too thick for the layer pitch. Increase the pitch or thin the scales.');
  if(d.core.profile==='pinecone'&&d.core.patternVersion==='revised'){
    const R=coreDimensions(d).radius,n=Math.max(4,Math.min(d.core.pineconeDetail==='fine'?20:12,Math.round(2*Math.PI*R/d.core.cellSize))),g=d.core.minPassage;
    const root=Math.max(d.core.hubDiameter/2+g/2,(g+d.core.featureSize)/(2*Math.sin(Math.PI/n))),end=R+(d.assembly.mode==='fused'?.5:-d.assembly.sleeveWall/2-.12);
    if(root+g/2>=end-.1)throw Error('The petal openings leave no connecting web. Increase pattern scale or core diameter, or reduce opening width / petal thickness.');
  }
  if(d.assembly.sleeveWall>0 && d.assembly.sleeveWall<.6)throw Error('Set the outer core wall to zero to remove it, or at least 0.6 mm. Supplier limits may be higher.');
  if(d.assembly.sleeveWall>=coreDimensions(d).radius-.5 && d.assembly.mode!=='fused')throw Error('The outer core wall leaves no useful room for the pattern. Reduce its thickness.');
  if(isFinProfile(d.core.profile)||(d.core.profile==='stacked-honeycomb'&&d.core.layerMode==='joined')) {
    const diameter=2*coreDimensions(d).radius;
    if(d.core.hubDiameter>=diameter-1 || d.core.boreDiameter>=diameter-1)throw Error('The hub and bore must leave room for the surrounding fins.');
    if(d.core.hubDiameter>0 && d.core.hubDiameter-d.core.boreDiameter<1.2)throw Error('The hub needs at least 0.6 mm of radial metal around its bore. Reduce the bore or enlarge the hub. Zero hub removes the spine.');
  }
  if(d.assembly.mode!=='fused'&&d.assembly.mode!=='shell'&&isFinProfile(d.core.profile)&&d.core.hubDiameter===0&&d.assembly.sleeveWall===0&&(d.core.profile==='pinecone'||d.core.boreDiameter>0))throw Error('These fins need either a central hub or an outer wall to remain one piece. Enable one before removing the other.');
  if(d.core.profile==='stacked-honeycomb' && d.core.minPassage>d.core.cellSize-d.core.featureSize-.1)throw Error('The opening target would close all honeycomb cells. Reduce it, enlarge the cells or thin the walls.');
  if(d.core.profile==='stacked-honeycomb' && d.core.layerMode==='spaced' && d.core.layerHeight-d.core.layerThickness<d.core.minPassage-1e-8)throw Error('Honeycomb layer pitch must leave the selected minimum open gap between layers. Increase pitch or reduce layer thickness.');
  if (d.assembly.mode !== 'shell') {
    samplingPlan(d, 'preview'); samplingPlan(d, 'fine');
    if (d.core.profile === 'channels' && channelCenters(d).length === 0) throw new Error('No straight channels fit. Reduce cell size or increase the body diameter.');
  }
  return d;
}

/** Auto puts the ring on the wider connection; equal widths keep the top ring. */
export function handleEnd(d:Design):'top'|'bottom' {
  if(d.handle.mount!=='collar')return 'top';
  if(d.handle.end!=='auto')return d.handle.end;
  return portOuterDiameter(d,d.outlet)>Math.max(d.body.outerDiameter,d.topOutlet.enabled?portOuterDiameter(d,d.topOutlet):0)+1e-6?'bottom':'top';
}
/** Moving an existing ring between ends keeps the head's upper envelope. */
export function preserveRingEnvelope(previous:Design,next:Design) {
  if(headHandleEnabled(previous)&&headHandleEnabled(next)&&previous.handle.mount==='collar'&&next.handle.mount==='collar'&&handleEnd(previous)!==handleEnd(next)){
    const before=handleEnd(previous)==='top'?previous.handle.rimHeight:0,after=handleEnd(next)==='top'?next.handle.rimHeight:0;
    next.body.length=Math.max(16,next.body.length+before-after);
  }
  return next;
}
export function bottomContactLoss(d:Design) {
  return Math.max(portOuterDiameter(d,d.outlet)>d.body.outerDiameter+1e-6?baseShoulderHeight(d):0,headHandleEnabled(d)&&d.handle.mount==='collar'&&handleEnd(d)==='bottom'?d.handle.rimHeight:0);
}
/** Grow only as needed to keep a full heated band outside the mounting features. */
export function fitContactLength(d:Design) {
  const upperStop=d.retention.kind==='shoulder'&&d.retention.position==='body-end'?d.retention.height:0;
  d.body.length=Math.max(d.body.length,d.heating.coilHeight+bottomContactLoss(d)+Math.max(topContactLoss(d),upperStop));
  return d;
}
/** Largest air bore retaining the selected process wall and geometric shoulders. */
export function maximumAirBore(d:Design,port:BowlInterface) {
  const process=processProfile(d.manufacturing.profile),wall=Math.max(port.kind==='injector'?.8:.4,(process.minFeature??0)+(process.strictMinimum ? .01 : 0));
  return Math.floor((Math.min(24,d.body.outerDiameter-2*d.body.wall-.8,port.kind==='injector'?port.tipDiameter-2*wall:socketDiameter(port)-2*wall)+1e-8)*10)/10;
}
export function maximumBores(d:Design) {
  d.outlet.boreDiameter=maximumAirBore(d,d.outlet);d.topOutlet.boreDiameter=maximumAirBore(d,d.topOutlet);return d;
}

export function coreDimensions(d: Design) {
  if(d.assembly.mode==='core')return {radius:(d.assembly.housingDiameter-d.assembly.clearance)/2,height:d.assembly.coreLength,start:0,bottom:0,totalHeight:d.assembly.coreLength};
  const start = baseShoulderHeight(d) + d.core.outletGap;
  const bottom = d.core.extensionDepth > 0 ? -d.core.extensionDepth : start;
  return { radius: (d.body.outerDiameter - 2 * d.body.wall) / 2 + (d.assembly.mode === 'fused' ? 0.3 : -d.assembly.clearance / 2), height: coreTop(d) - start, start, bottom, totalHeight: coreTop(d) - bottom };
}
/** Diffuser diameter is the mating bowl OD; clearance is added to the socket. */
export function socketDiameter(port:BowlInterface){return port.diameter+(port.kind==='diffuser'?port.clearance:0);}
export function portOuterDiameter(d:Design,port:BowlInterface){if(port.kind==='injector')return port.diameter;const thin=socketDiameter(port)+2*d.body.wall;return port.socketStyle==='thin-wall'?thin:Math.max(d.body.outerDiameter,thin);}
export function coreTop(d:Design){return inletTop(d)-d.core.inset-(d.topOutlet.enabled?d.topOutlet.seatThickness+d.topOutlet.plenum:0);}
export function headTop(d:Design){return inletTop(d)+(d.topOutlet.enabled?d.topOutlet.length:0);}
export function topContactLoss(d:Design){if(!d.topOutlet.enabled)return 0;const diameter=portOuterDiameter(d,d.topOutlet);return diameter>d.body.outerDiameter?Math.max(0,Math.min(d.topOutlet.seatThickness,d.body.length-(inletTop(d)-d.topOutlet.seatThickness))):0;}
export function inletTop(d: Design) { return d.body.length + (headHandleEnabled(d) && d.handle.mount === 'collar' && handleEnd(d)==='top' ? d.handle.rimHeight : 0); }
export function baseShoulderHeight(d: Design) { return d.body.baseThickness; }

/** Arithmetic-only preflight, shared by input limits and the WASM generator. */
export function samplingPlan(d: Design, quality: 'preview' | 'fine') {
  const { radius, totalHeight: height } = coreDimensions(d);
  if ((isExtrudedProfile(d.core.profile) || isLayeredProfile(d.core.profile)) && !(d.core.profile==='vascular'&&d.core.patternVersion==='revised')) {
    if (d.core.profile === 'honeycomb' && Math.PI * radius * radius / (.866 * d.core.cellSize ** 2) * Math.max(1, Math.floor(height / d.core.cellSize)) * 3 > 900) throw new Error('Too many honeycomb windows for interactive generation. Increase cell spacing or reduce the core size.');
    return 0; // Native cross-section extrusion.
  }
  const previewPitch = Math.max(.55, d.core.patternVersion==='legacy'?d.core.cellSize/12:Math.min(.8,d.core.cellSize/12));
  let pitch = quality === 'fine' ? Math.max(.35, d.core.cellSize / 24) : previewPitch;
  const samples = (p: number) => 2 * (Math.ceil((2 * radius + 4 * p) / p) + 3) ** 2 * (Math.ceil((height + 4 * p) / p) + 3);
  if (d.core.profile !== 'channels') {
    if (quality === 'fine') {
      while (samples(pitch) > 600000) pitch *= 1.05;
      if (pitch >= previewPitch || pitch > d.core.cellSize / 10) throw new Error('This model exceeds the detailed geometry budget. Increase cell size or reduce body diameter/length.');
    } else if (samples(pitch) > 600000) throw new Error('This model exceeds the preview geometry budget. Increase cell size or reduce body diameter/length.');
  }
  return pitch;
}

export function channelCenters(d: Design) {
  const { radius } = coreDimensions(d), spacing = d.core.cellSize / 1.5;
  const holeRadius = Math.max(0.7, spacing * (0.43 - 0.14 * d.core.density));
  const centers: { x: number; y: number; radius: number }[] = [];
  // Center the grid instead of anchoring its phase to the shell radius.
  const rows = Math.ceil(radius / (spacing * Math.sqrt(3) / 2));
  for (let row = -rows; row <= rows; row++) {
    const y = row * spacing * Math.sqrt(3) / 2;
    for (let col = -rows - 1; col <= rows + 1; col++) {
      const x = (col + (Math.abs(row) % 2) / 2) * spacing;
      if (Math.hypot(x, y) + holeRadius < radius - (d.assembly.mode === 'fused' ? 0.5 : d.assembly.sleeveWall)) centers.push({ x, y, radius: holeRadius });
    }
  }
  return centers;
}

export type DesignPart = 'body' | 'core' | 'outlet' | 'topOutlet' | 'handle' | 'retention' | 'assembly' | 'manufacturing' | 'heating' | 'evaluation';
export function headHandleEnabled(d: Design) { return d.assembly.mode!=='core' && d.heating.mode === 'wireless' && d.handle.enabled; }
export function changedDesign(d: Design, part: DesignPart, key: string, value: string | number | boolean): Design {
  const next = structuredClone(d);
  (next[part] as unknown as Record<string, unknown>)[key] = value;
  if(part==='core'&&key==='profile'){
    const starts:Partial<Record<CoreProfile,Partial<Design['core']>>>={
      gyroid:{cellSize:next.assembly.mode==='core'?19:13,density:next.assembly.mode==='core'?.45:.75,twist:0},
      diamond:{cellSize:14,density:.6,twist:0},
      vascular:{cellSize:8.2,featureSize:3,variation:0,hubDiameter:0,boreDiameter:0,twist:90},
      pinecone:{cellSize:8.5,featureSize:2.1,variation:.1,layerHeight:4.3,minPassage:2,hubDiameter:4.5,boreDiameter:0,twist:300},
      'stacked-honeycomb':{cellSize:12,featureSize:1.6,variation:1,layerThickness:3,hubDiameter:0,boreDiameter:0,twist:0},
      honeycomb:{cellSize:10.5,featureSize:2.2,variation:0,twist:90},
      lamella:{cellSize:12,featureSize:2.2,hubDiameter:5.2,boreDiameter:0,variation:.3,twist:90},
    };
    Object.assign(next.core,starts[value as CoreProfile],{patternVersion:'revised',pineconeDetail:'fine'});
  }
  if(part==='handle'||part==='outlet'||part==='topOutlet') fitContactLength(preserveRingEnvelope(d,next));
  return next;
}
export function designProblem(d: Design): string | null {
  try { parseDesign(d); return null; } catch (e) { return (e as Error).message; }
}

/** Contiguous valid limits on the control's step grid; no CAD/WASM work. */
export function fieldLimits(d: Design, part: DesignPart, key: string, min: number, max: number, step: number) {
  const candidate = structuredClone(d), section = candidate[part] as unknown as Record<string, number>;
  const current = section[key];
  const valid = (v: number) => { section[key] = v; return designProblem(candidate) === null; };
  let low = current, high = current;
  for (let i = Math.ceil((current - min) / step - 1e-8) - 1; i >= 0; i--) {
    const v = Number((min + i * step).toFixed(6)); if (!valid(v)) break; low = v;
  }
  for (let i = Math.floor((current - min) / step + 1e-8) + 1; min + i * step <= max + 1e-8; i++) {
    const v = Number((min + i * step).toFixed(6)); if (!valid(v)) break; high = v;
  }
  return { min: Math.max(min, low), max: Math.min(max, high) };
}

export function encodeDesign(d: Design): string { return JSON.stringify(parseDesign(d), null, 2) + '\n'; }
export function designKey(d: Design): string { return JSON.stringify((({goals:_goals,...physical})=>physical)(parseDesign(d))); }
export function geometryKey(d: Design): string { const { goals:_goals, manufacturing: _settings, evaluation: _scenario, heating, name: _name, ...shape } = parseDesign(d); return JSON.stringify({ ...shape, heating: { mode: heating.mode }, resolvedHandleEnd:handleEnd(d) }); }
export function fileStem(name: string): string { return name.trim().replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 64) || 'rootvape-design'; }
