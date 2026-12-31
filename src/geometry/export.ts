import hardwareNotices from './hardwareNotices.json';
import {handlePlan,handlePlanText} from '../manufacturing/handlePlan';
import {handleDatum} from '../model/handleGeometry';
import type {AirflowResult} from '../airflow/analyze';
import {meshFingerprint} from './identity';
import { strToU8, zipSync } from 'fflate';
import { coreDimensions,socketDiameter, geometryKey, designKey, encodeDesign, fileStem, headHandleEnabled, handleEnd, type BowlInterface, type Design } from '../model/design';
import { assessManufacturing, reportText, type ManufacturingReport } from '../manufacturing/report';
import { hasCoreSleeve, isSheetProfile, isExtrudedProfile } from '../model/coreProfiles';
import { honeycombLayout } from './honeycomb';
import { coilFit } from '../model/coil';
import {performanceEstimate} from '../model/performance';
import {requireCurrentGeometry} from './identity';
import {assessmentContext} from '../manufacturing/assessment';
import {APP_VERSION} from '../model/version';
import type {CoreMetrics} from './types';
import type { GeometryResult, MeshData, PrintPart } from './types';

const xml = (s: string) => s.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]!);
export function toSTL(mesh: MeshData): Uint8Array {
  const count = mesh.indices.length / 3, bytes = new Uint8Array(84 + count * 50), view = new DataView(bytes.buffer);
  bytes.set(strToU8('RootVape | units: millimeter | experimental geometry').subarray(0, 80));
  view.setUint32(80, count, true);
  const p=mesh.positions,ids=mesh.indices;
  for (let i = 0; i < count; i++) {
    const a=ids[i*3]*3,b=ids[i*3+1]*3,c=ids[i*3+2]*3;
    const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,length=Math.hypot(nx,ny,nz)||1;
    let offset = 84 + i * 50;
    view.setFloat32(offset,nx/length,true);view.setFloat32(offset+4,ny/length,true);view.setFloat32(offset+8,nz/length,true);offset+=12;
    for(let vertex=0;vertex<3;vertex++){const start=ids[i*3+vertex]*3;for(let axis=0;axis<3;axis++){view.setFloat32(offset,p[start+axis],true);offset+=4;}}
  }
  return bytes;
}

export function handleMachiningRecord(design:Design){
  const p=handlePlan(design),base={version:1,units:'mm',geometryKey:geometryKey(design),datum:handleDatum(design,handleEnd(design)),coordinateSystem:'Original CAD coordinates. Use print-placement.json translations for a packed 3MF body.'};
  if(p.mode==='legacy'){
    const unplanned=['tapDrill','threadDepth','tapRunout','pointAngle','wallTarget','collarWidth'];
    return {...base,parameters:Object.fromEntries(Object.entries(design.handle).filter(([key])=>!unplanned.includes(key))),mode:'legacy',callout:p.callout,material:p.material,requiresPlanning:true,notes:['Original pilot geometry retained. Tap drill, engagement, runout and surrounding stock are not planned; select a tap-ready standard before machining.']};
  }
  return {...p,...base,parameters:{...design.handle}};
}

/** 3MF core mesh, in millimeters, with the editable project as a package attachment. */
export function to3MF(input: MeshData | PrintPart[], design: Design, notes = '', report?: ManufacturingReport, coreMetrics?:CoreMetrics|null,airflow?:AirflowResult): Uint8Array {
  const parts = Array.isArray(input) ? input : [{ name: design.name, mesh: input }];
  let nextX = 0;
  const placements:{name:string;translationMm:number[]}[]=[];
  const objects = parts.map((part, index) => {
    const p = part.mesh.positions, ids = part.mesh.indices;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity;
    for (let i = 0; i < p.length; i += 3) { minX = Math.min(minX, p[i]); maxX = Math.max(maxX, p[i]); minZ = Math.min(minZ, p[i + 2]); }
    const x = parts.length > 1 ? nextX - minX : 0, z = -minZ;
    placements.push({name:part.name,translationMm:[x,0,z]});
    nextX += maxX - minX + 8;
    const vertices: string[] = [], triangles: string[] = [];
    for (let i = 0; i < p.length; i += 3) vertices.push('<vertex x="' + (p[i] + x) + '" y="' + p[i + 1] + '" z="' + (p[i + 2] + z) + '"/>');
    for (let i = 0; i < ids.length; i += 3) triangles.push('<triangle v1="' + ids[i] + '" v2="' + ids[i + 1] + '" v3="' + ids[i + 2] + '"/>');
    return '<object id="' + (index + 1) + '" type="model" name="' + xml(part.name) + '"><mesh><vertices>' + vertices.join('') + '</vertices><triangles>' + triangles.join('') + '</triangles></mesh></object>';
  });
  const model = '<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Title">' + xml(design.name) + '</metadata><metadata name="Application">RootVape '+APP_VERSION+'</metadata><resources>' + objects.join('') + '</resources><build>' + parts.map((_, index) => '<item objectid="' + (index + 1) + '"/>').join('') + '</build></model>';
  return zipSync({
    '[Content_Types].xml': strToU8('<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/><Default Extension="json" ContentType="application/json"/><Default Extension="txt" ContentType="text/plain"/></Types>'),
    '_rels/.rels': strToU8('<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'),
    '3D/3dmodel.model': strToU8(model),
    'Metadata/rootvape-project.json': strToU8(encodeDesign(design)),
    'Metadata/print-placement.json':strToU8(JSON.stringify({units:'mm',method:'Translation only; no rotation. Add each translation to original CAD coordinates to locate a report sample in the 3MF mesh.',parts:placements},null,2)),
    'Metadata/manufacturing-notes.txt': strToU8(notes),
    'Metadata/CERN-OHL-S-2.0.txt': strToU8(hardwareNotices['CERN-OHL-S-2.0.txt']),
    'Metadata/NOTICE.txt': strToU8(hardwareNotices['NOTICE.txt']),
    ...(headHandleEnabled(design)?{'Metadata/handle-machining.json':strToU8(JSON.stringify(handleMachiningRecord(design),null,2)),'Metadata/handle-machining.txt':strToU8(handlePlanText(design))}:{}),
    ...(airflow?{'Metadata/airflow-study.json':strToU8(JSON.stringify(airflow,null,2))}:{}),
    ...(coreMetrics?{'Metadata/core-study.json':strToU8(JSON.stringify(coreStudy(design,coreMetrics),null,2))}:{}),
    ...(report ? { 'Metadata/manufacturing-report.json': strToU8(JSON.stringify(report, null, 2)), 'Metadata/manufacturing-report.txt': strToU8(reportText(report)) } : {}),
  }, { level: 6 });
}

function portNote(port:BowlInterface){return port.kind==='diffuser'?'bowl OD '+port.diameter+' mm; socket ID '+socketDiameter(port)+' mm including '+port.clearance+' mm total diameter allowance; '+port.socketStyle+' skirt; '+port.length+' mm engagement; air bore '+port.boreDiameter+' mm':'mating Ø'+port.diameter+' mm; tip Ø'+port.tipDiameter+' mm; '+port.length+' mm engagement; air bore '+port.boreDiameter+' mm';}
export function manufacturingNotes(design: Design, result: GeometryResult): string {
  return [
    'RootVape '+APP_VERSION+' — ' + design.name, 'Units: millimeters. Experimental geometry; fit and manufacturing process are unqualified.',
    'Design goals: '+(design.goals.densityMin*100).toFixed(1)+'–'+(design.goals.densityMax*100).toFixed(1)+'% metal; '+(design.goals.areaMode==='maximize'?'maximize '+design.goals.areaBasis+' geometric area':design.goals.areaBasis+' area target '+(design.goals.areaTarget/100).toFixed(2)+' cm²')+'; sampled wall target '+design.goals.minWall+' mm; passage-clearance target '+design.goals.minPassage+' mm. Goals are not physical qualification.',
    handlePlanText(design).trim(),
    'Profile: ' + design.core.profile, 'Body: ' + design.body.outerDiameter + ' mm OD × ' + design.body.length + ' mm long',
    design.topOutlet.enabled?'Top connection: '+design.topOutlet.kind+'; '+portNote(design.topOutlet)+'; '+design.topOutlet.seatThickness+' mm seat; '+design.topOutlet.plenum+' mm upper air space.':'Top: open inlet',
    'Bottom connection: '+design.outlet.kind+'; '+portNote(design.outlet),
    'Print output: ' + design.assembly.mode,
    ...(result.coreMetrics ? ['Core air-contact area: '+result.coreMetrics.exposedArea.toFixed(2)+' mm²; solid density '+(100*result.coreMetrics.solidFraction).toFixed(2)+'%; core metal volume '+result.coreMetrics.metalVolume.toFixed(2)+' mm³. Buried fused joints are excluded from area. Through-flow exposure is not verified.','Heat/draw scenario is an unvalidated reference model. See core-study.json and its assumptions.'] : []),
    'Heating: ' + design.heating.mode + '; coil shape '+design.heating.form+'; axial bottom opening '+design.heating.baseOpening+' mm; base depth '+design.heating.baseThickness+' mm; coil ID ' + design.heating.coilDiameter + ' mm, heated length ' + design.heating.coilHeight + ' mm, diametral allowance ' + design.heating.clearance + ' mm; installation ' + coilFit(design).entry,
    'Pattern controls: seed ' + design.core.seed + '; feature size ' + design.core.featureSize + ' mm; variation ' + design.core.variation + '; automatic enclosed-pocket filling ' + design.core.closePockets,
    'Core: ' + (design.assembly.mode === 'fused' ? 'fused into shell' : 'independent; diametral clearance ' + design.assembly.clearance + ' mm') + '; pattern scale ' + design.core.cellSize + ' mm' + ((isSheetProfile(design.core.profile)||design.core.profile==='channels') ? ', density threshold ' + design.core.density : ''),
    ...(design.assembly.mode !== 'fused' && hasCoreSleeve(design.core.profile) && design.assembly.sleeveWall>0 ? ['Independent core perimeter sleeve: ' + design.assembly.sleeveWall + ' mm. This is not a retention mechanism.'] : []),
    ...(design.core.profile==='honeycomb' ? ['Crossflow honeycomb: '+honeycombLayout(design).windows.length+' staggered window cutters; opening setting '+design.core.variation+'. Actual flow and clearance are unqualified.'] : []),
    'Main core: diameter ' + (2 * coreDimensions(design).radius).toFixed(3) + ' mm, height ' + coreDimensions(design).height.toFixed(3) + ' mm; total core height including any outlet extension ' + coreDimensions(design).totalHeight.toFixed(3) + ' mm',
    design.assembly.mode==='core'?'Retrofit housing ID: '+design.assembly.housingDiameter+' mm; insert length: '+design.assembly.coreLength+' mm; clearance: '+design.assembly.clearance+' mm. Head coil/outlet dimensions do not shape this insert.':'Outlet plenum: ' + design.core.outletGap + ' mm clear height; core starts at Z=' + coreDimensions(design).start.toFixed(3) + ' mm. Inlet setback: ' + design.core.inset + ' mm.',
    'Quality: ' + result.stats.quality + (design.core.profile==='pinecone' ? '; native curved-scale meshes; staggered row twist '+design.core.twist+' degrees' : design.core.profile==='stacked-honeycomb' ? '; native offset hex sweep; layer pitch '+design.core.layerHeight+' mm; offset '+design.core.variation : isExtrudedProfile(design.core.profile) ? '; native cross-section extrusion; total twist ' + design.core.twist + ' degrees; no implicit field sampling' : '; field sampling pitch ' + result.stats.samplePitch + ' mm (not a guaranteed surface tolerance)'),
    'Mesh: ' + result.stats.triangles + ' triangles; ' + result.stats.components + ' connected bodies; volume ' + result.stats.volume.toFixed(2) + ' mm³',
    headHandleEnabled(design) && design.assembly.mode !== 'core' ? 'Handle: ' + design.handle.mount + ' mount at '+handleEnd(design)+' end; pilot Ø' + design.handle.holeDiameter + ' × ' + design.handle.holeDepth + ' mm deep; finish thread '+handlePlan(design).callout+'. Full thread geometry is not included.' : 'Handle: disabled',
    'Minimum wall thickness, powder removal, supports, surface finish, hot fit and airpath qualification require manufacturer/physical evaluation.',
    ...result.notes,
    'Every 3MF body is placed on Z=0; multiple bodies are arranged side by side, 8 mm apart. Metadata/print-placement.json records translations from original CAD coordinates. Report sample locations and STL files retain original CAD coordinates.',
    'Project schema: '+design.schemaVersion+'. Geometry engine: manifold-3d 3.5.4. See the attached project recipe for all parameters.',
  ].join('\n') + '\n';
}

function coreStudy(design:Design,metrics:CoreMetrics) {
  return {version:1,units:{length:'mm',area:'mm²',volume:'mm³',flow:'inlet L/min',temperature:'°C',pressure:'Pa',h:'W/m²K'},metrics,scenario:design.evaluation,estimate:performanceEstimate(metrics,design.evaluation),method:'24 axial sections; equivalent smooth circular-channel laminar friction and constant-temperature NTU with assumed h',assumptions:['Geometric area is not verified through-flow wetted area.','Pressure uses inlet air properties at 101325 Pa and a friction-only effective-length multiplier.','Inlet air properties are held constant. Turns, roughness, flow distribution, plenum, bowl, screens and bypass are unmodeled.','Convection coefficient and uniform core temperature are user assumptions.','The selected supplier metal does not change this reference model; alloy conductivity, heat capacity, core/shell contact and transient cooling are not modeled.','No physical calibration or CFD validation.']};
}

/** Validate and package exactly the selected print bodies, never the view cutaway. */
export function prepareExport(design: Design, result: GeometryResult, format: 'stl' | '3mf', suppliedReport?: ManufacturingReport,airflow?:AirflowResult) {
  requireCurrentGeometry(design,result);
  const plan=handlePlan(design);if(plan.active&&plan.mode!=='legacy'&&plan.issues.length)throw Error('Handle thread plan: '+plan.issues.join(' '));
  const context=assessmentContext(result);
  if (!result.stats.valid || !result.printParts.length || result.printParts.some((part,i) => !part.valid || part.components !== 1 || !context.topology[i].valid || context.topology[i].components!==1)) throw new Error('Each print part must be one closed, connected solid. Adjust the design before exporting.');
  const coil = coilFit(design);
  if (coil.errors.length) throw new Error('Coil fit: ' + coil.errors.join(' '));
  const report = suppliedReport ?? assessManufacturing(design, result,undefined,undefined,context);
  if (report.recipeKey !== designKey(design) || report.meshKey !== context.meshKey) throw new Error('Manufacturing report is stale. Run checks on the current design and export mesh.');
  if(airflow&&(airflow.geometryKey!==result.geometryKey||airflow.meshKey!==meshFingerprint(result.mesh)||airflow.clearanceTarget!==design.goals.minPassage))throw Error('Airflow evidence is stale. Analyse the current export mesh again.');
  const notes = manufacturingNotes(design, result), stem = fileStem(design.name) + '-' + design.assembly.mode;
  const bytes = format === '3mf' ? to3MF(result.printParts, design, notes, report,result.coreMetrics,airflow) : zipSync({
    ...Object.fromEntries(result.printParts.map((part) => [fileStem(part.name).toLowerCase() + '.stl', toSTL(part.mesh)])),
    [fileStem(design.name) + '.rootvape.json']: strToU8(encodeDesign(design)),
    'manufacturing-notes.txt': strToU8(notes),
    'CERN-OHL-S-2.0.txt': strToU8(hardwareNotices['CERN-OHL-S-2.0.txt']),
    'NOTICE.txt': strToU8(hardwareNotices['NOTICE.txt']),
    ...(headHandleEnabled(design)?{'handle-machining.json':strToU8(JSON.stringify(handleMachiningRecord(design),null,2)),'handle-machining.txt':strToU8(handlePlanText(design))}:{}),
    ...(airflow?{'airflow-study.json':strToU8(JSON.stringify(airflow,null,2))}:{}),
    'manufacturing-report.json': strToU8(JSON.stringify(report, null, 2)),
    'manufacturing-report.txt': strToU8(reportText(report)),
    ...(result.coreMetrics?{'core-study.json':strToU8(JSON.stringify(coreStudy(design,result.coreMetrics),null,2))}:{}),
  });
  return { bytes, notes, name: stem + (format === '3mf' ? '.3mf' : '-stl.zip'), mime: format === '3mf' ? 'model/3mf' : 'application/zip' };
}
