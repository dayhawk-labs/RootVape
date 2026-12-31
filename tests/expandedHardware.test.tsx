import fs from 'node:fs';
import {beforeAll,describe,expect,it} from 'vitest';
import Module,{type ManifoldToplevel} from 'manifold-3d';
import {renderToStaticMarkup} from 'react-dom/server';
import {strFromU8,unzipSync} from 'fflate';
import {fromTemplate,parseDesign,geometryKey,socketDiameter,portOuterDiameter,type Design} from '../src/model/design';
import {applyCoilPreset,applyInterfacePreset,INTERFACE_PRESETS,COIL_PRESETS} from '../src/model/hardwarePresets';
import {coilFit} from '../src/model/coil';
import {buildGeometry} from '../src/geometry/build';
import {inspectMesh} from '../src/geometry/mesh';
import {prepareExport} from '../src/geometry/export';
import {assessManufacturing} from '../src/manufacturing/report';
import {screeningSummary} from '../src/manufacturing/screeningSummary';
import {CoilSetup,ConnectionSettings} from '../src/ui/HardwareSettings';
let api:ManifoldToplevel;beforeAll(async()=>{api=await Module();api.setup();});
const compact=()=>applyCoilPreset(applyInterfacePreset(fromTemplate('25-injector'),'bottom','injector14'),'coil16');
function occupied(d:Design,point:[number,number,number]){
 const r=buildGeometry(api,d,'fine'),m=r.mesh,solid=api.Manifold.ofMesh(new api.Mesh({numProp:3,vertProperties:m.positions,triVerts:m.indices}));
 const cube=api.Manifold.cube([.02,.02,.02]),placed=cube.translate(point.map(v=>v-.01)as[number,number,number]),inside=solid.intersect(placed);
 try{return inside.volume();}finally{inside.delete();placed.delete();cube.delete();solid.delete();}
}
describe('expanded nominal catalog and real socket geometry',()=>{
 it('offers every coil size as a primary choice',()=>{
  expect(COIL_PRESETS.map(p=>p.diameter)).toEqual([16,20,25,30,35,40]);
  expect(INTERFACE_PRESETS.filter(p=>p.kind==='diffuser').map(p=>p.diameter)).toEqual([10,12,14,22,23]);
  const p={design:compact(),onChange:()=>{},onPatch:()=>{},field:()=>null},html=renderToStaticMarkup(<CoilSetup {...p} advanced={null}/>),ports=renderToStaticMarkup(<ConnectionSettings {...p}/>);
  expect(html.indexOf('35 mm')).toBeLessThan(html.indexOf('Advanced coil'));expect(html).toContain('Axial · bottom spiral');expect(ports).toContain('12 mm straight stem · custom');expect(ports).not.toMatch(/href=|TIODW|IO advertises/);
 });
 it('builds a closed 15.8 mm body for a 16 mm nominal coil',()=>{
  const d=compact(),r=buildGeometry(api,d,'fine');expect(d.body.outerDiameter).toBeCloseTo(15.8);expect(coilFit(d).errors).toEqual([]);expect(r.stats.valid).toBe(true);expect(inspectMesh(r.mesh).valid).toBe(true);expect(r.printParts[0].components).toBe(1);
 });
 it.each(INTERFACE_PRESETS.filter(p=>p.kind==='diffuser'))('$id has a thin socket, the requested clear ID and a connected seating plate',p=>{
  const d=applyInterfacePreset(fromTemplate('25-injector'),'bottom',p.id),r=buildGeometry(api,d,'fine');expect(r.stats.valid).toBe(true);expect(r.printParts[0].components).toBe(1);expect(socketDiameter(d.outlet)).toBeCloseTo(p.diameter+.3,8);expect(portOuterDiameter(d,d.outlet)).toBeCloseTo(p.diameter+.3+2*d.body.wall,8);
 });
 it('removes the needless body-width skirt and really opens the socket when allowance increases',()=>{
  const d=applyInterfacePreset(fromTemplate('25-injector'),'bottom','diffuser10');d.outlet.clearance=0;expect(occupied(d,[5.1,0,-4])).toBeGreaterThan(.000007);expect(occupied(d,[7,0,-4])).toBeCloseTo(0,9);
  d.outlet.clearance=.6;expect(occupied(d,[5.1,0,-4])).toBeCloseTo(0,9);d.outlet.socketStyle='body-width';expect(occupied(d,[7,0,-4])).toBeGreaterThan(.000007);
 });
 it('keeps socket seating-width warnings in the automatic results',()=>{
  const d=applyInterfacePreset(compact(),'bottom','diffuser10');d.outlet.boreDiameter=9;const r=buildGeometry(api,parseDesign(d)),report=assessManufacturing(d,r),c=screeningSummary(report).issues.find(c=>c.id==='socket-seat')!;
  expect(c.method).toBe('dimensions');expect(c.action).toContain('Reduce the air bore');expect(c.reviewSection).toBe('outlet');
  d.outlet.boreDiameter=10;expect(()=>parseDesign(d)).toThrow(/seating shoulder/);
 });
 it('preserves a real v12 example’s dimensions and native geometry volume',()=>{
  const old=JSON.parse(fs.readFileSync(new URL('../docs/hardware-screening-v0120.json',import.meta.url),'utf8')).dualExamples[0],d=parseDesign(old.design),r=buildGeometry(api,d,'fine');
  expect(d.schemaVersion).toBe(19);expect(d.outlet.clearance).toBe(0);expect(d.outlet.socketStyle).toBe('body-width');expect(d.topOutlet.socketStyle).toBe('body-width');expect(d.heating.form).toBe('barrel');expect(r.stats.volume).toBeCloseTo(old.stats.volume,4);expect(r.stats.valid).toBe(true);
 });
 it('rejects missing new fields and unsupported shapes in a v13 project',()=>{
  const d=compact();expect(()=>parseDesign({...d,heating:{...d.heating,form:'flat'}})).toThrow(/coil shape/);expect(()=>parseDesign({...d,outlet:{...d.outlet,clearance:undefined}})).toThrow(/clearance/);
 });
});
describe('axial coils check their real opening instead of the main bore alone',()=>{
 it('blocks export until the bottom opening is entered and rejects a narrow opening',()=>{
  const d=compact();d.heating.form='axial';const r=buildGeometry(api,d,'fine');expect(coilFit(d).errors.join(' ')).toContain('Zero means unmeasured');expect(()=>prepareExport(d,r,'3mf')).toThrow(/Coil fit/);
  d.heating.baseOpening=12;expect(coilFit(d).errors.join(' ')).toContain('cannot pass');expect(assessManufacturing(d,r).checks.find(c=>c.id==='coil-zone')?.status).toBe('warning');
  d.heating.baseOpening=15;expect(coilFit(d).errors).toEqual([]);expect(()=>prepareExport(d,r,'3mf')).not.toThrow();
 });
 it('uses a narrow diffuser skirt for the bottom-opening sweep and respects clearance',()=>{
  const d=applyInterfacePreset(compact(),'bottom','diffuser10');d.heating.form='axial';d.heating.baseOpening=13.5;expect(coilFit(d).errors.join(' ')).toContain('cannot pass');d.heating.baseOpening=14;expect(coilFit(d).errors).toEqual([]);
  d.outlet.socketStyle='body-width';expect(coilFit(d).errors.join(' ')).toContain('cannot pass');
 });
 it('detects top-entry base collisions even when the barrel bore clears',()=>{
  const d=fromTemplate('20-diffuser');d.heating.form='axial';d.heating.baseOpening=18;expect(coilFit(d).errors.join(' ')).toContain('upper features and body');d.heating.baseOpening=21;expect(coilFit(d).errors.join(' ')).toContain('exceeds the main coil bore');
 });
 it('changes exposed connection length without rebuilding the head and retains custom-shape review',()=>{
  const d=compact(),key=geometryKey(d);d.heating.form='axial';d.heating.baseOpening=15;const before=coilFit(d).exposedConnectionLength;d.heating.baseThickness+=2;expect(coilFit(d).exposedConnectionLength).toBeCloseTo(before-2,8);expect(geometryKey(d)).toBe(key);
  d.heating.form='custom';const r=buildGeometry(api,d);expect(assessManufacturing(d,r).checks.find(c=>c.id==='coil-zone')?.status).toBe('unverified');
 });
 it('round-trips the measured coil and actual socket dimensions through 3MF',()=>{
  let d=applyInterfacePreset(compact(),'bottom','diffuser10');d=applyInterfacePreset(d,'top','injector14');d.heating.form='axial';d.heating.baseOpening=14;const r=buildGeometry(api,d,'fine'),files=unzipSync(prepareExport(d,r,'3mf').bytes),project=parseDesign(JSON.parse(strFromU8(files['Metadata/rootvape-project.json']))),notes=strFromU8(files['Metadata/manufacturing-notes.txt']);
  expect(project.heating).toEqual(d.heating);expect(project.outlet).toEqual(d.outlet);expect(project.topOutlet).toEqual(d.topOutlet);expect(notes).toContain('coil shape axial');expect(notes).toContain('socket ID 10.3 mm');
 });
});
describe('every selectable family works at either end in every head output',()=>{
 const matrix=INTERFACE_PRESETS.flatMap(bottom=>INTERFACE_PRESETS.flatMap(top=>(['fused','separate','shell']as const).map(mode=>({bottom:bottom.id,top:top.id,mode}))));
 it.each(matrix)('$bottom / $top / $mode stays closed and independently connected',({bottom,top,mode})=>{
  let d=applyInterfacePreset(fromTemplate('25-injector'),'bottom',bottom);d=applyInterfacePreset(d,'top',top);d.assembly.mode=mode;d.core.profile='channels';const r=buildGeometry(api,d);expect(r.stats.valid).toBe(true);expect(r.printParts.every(p=>p.valid&&p.components===1)).toBe(true);expect(inspectMesh(r.section).valid).toBe(true);
 });
});
