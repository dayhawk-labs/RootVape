import {beforeAll,describe,expect,it} from 'vitest';
import Module,{type ManifoldToplevel} from 'manifold-3d';
import {renderToStaticMarkup} from 'react-dom/server';
import {unzipSync,strFromU8} from 'fflate';
import {DEFAULT_DESIGN,fromTemplate,parseDesign,coreDimensions,inletTop,headTop,geometryKey} from '../src/model/design';
import {applyCoilPreset,applyInterfacePreset,COIL_PRESETS,INTERFACE_PRESETS,matchingInterface} from '../src/model/hardwarePresets';
import {coilFit} from '../src/model/coil';
import {buildGeometry} from '../src/geometry/build';
import {inspectMesh} from '../src/geometry/mesh';
import {prepareExport} from '../src/geometry/export';
import {screenManufacturing,assessManufacturing} from '../src/manufacturing/report';
import {screeningSummary} from '../src/manufacturing/screeningSummary';
import {geometryFixes} from '../src/model/geometryFixes';
import {ConnectionSettings,CoilSetup} from '../src/ui/HardwareSettings';
let api:ManifoldToplevel;beforeAll(async()=>{api=await Module();api.setup();});
describe('researched mechanical quick choices',()=>{
 it.each(COIL_PRESETS)('$id preserves the heated length and sizes actual body clearance',p=>{
  const d=applyCoilPreset(applyInterfacePreset(fromTemplate('25-injector'),'bottom','injector14'),p.id);expect(d.heating.coilDiameter).toBe(p.diameter);expect(d.heating.coilHeight).toBe(20);expect(d.body.outerDiameter+d.heating.clearance).toBeCloseTo(p.diameter,8);expect(coilFit(d).errors).toEqual([]);
 });
 it.each(INTERFACE_PRESETS)('$id changes only the selected end and keeps tip walls',p=>{
  const base=fromTemplate('25-injector'),d=applyInterfacePreset(base,'top',p.id);
  expect(d.outlet).toEqual(base.outlet);expect(d.topOutlet.enabled).toBe(true);expect(matchingInterface(d.topOutlet)).toBe(p.id);
  if(p.kind==='injector'){expect((d.topOutlet.diameter-d.topOutlet.tipDiameter)/d.topOutlet.length).toBeCloseTo(.1,8);expect((d.topOutlet.tipDiameter-d.topOutlet.boreDiameter)/2).toBeGreaterThanOrEqual(1.4999);}
 });
 it('preserves exact old dimensions, adds an open top, and rejects unsupported/malformed top data',()=>{
  const old=JSON.parse(JSON.stringify(DEFAULT_DESIGN));old.schemaVersion=11;delete old.topOutlet;
  const d=parseDesign(old);expect(d.schemaVersion).toBe(19);expect(d.outlet).toEqual(old.outlet);expect(d.topOutlet.enabled).toBe(false);expect(d.core).toEqual(old.core);
  expect(()=>parseDesign({...d,topOutlet:undefined})).toThrow(/Top connection/);expect(()=>parseDesign({...d,topOutlet:{...d.topOutlet,enabled:'yes'}})).toThrow(/enabled/);
 });
 it('does not double-count overlapping upper stops when sizing coil contact',()=>{
  let d=applyInterfacePreset(fromTemplate('20-diffuser'),'top','diffuser22');d.retention.kind='shoulder';d.retention.position='body-end';d.retention.height=2;d=applyCoilPreset(d,'coil20');expect(coilFit(d).availableLength).toBeCloseTo(d.heating.coilHeight,7);
  expect(()=>applyInterfacePreset(d,'bottom','open')).toThrow(/bottom end needs/);
 });
 it('keeps both coarse and exact controls available with advanced disclosures',()=>{
  const d=fromTemplate('25-injector'),props={design:d,onChange:()=>{},onPatch:()=>{},field:()=>null};
  const ports=renderToStaticMarkup(<ConnectionSettings {...props}/>),coils=renderToStaticMarkup(<CoilSetup {...props} advanced={<span>Exact controls</span>}/>);
  expect(ports).toContain('Bottom bowl interface');expect(ports).toContain('Top bowl interface');expect(ports).toContain('Advanced bottom interface');expect(ports).toContain('Open inlet');expect(coils).toContain('Coil size presets');expect(coils).toContain('Advanced coil and envelope settings');expect(coils).toContain('Exact controls');
 });
});
describe('independent printable top and bottom connections',()=>{
 it.each(['injector14','injector18','diffuser22'] as const)('exports a closed connected dual head with $0 at the top',id=>{
  let d=applyInterfacePreset(fromTemplate('25-diffuser'),'top',id);d=applyInterfacePreset(d,'bottom','diffuser22');
  const r=buildGeometry(api,d,'fine');expect(r.stats.valid).toBe(true);expect(r.printParts).toHaveLength(1);expect(inspectMesh(r.printParts[0].mesh).valid).toBe(true);expect(inspectMesh(r.section).valid).toBe(true);
  expect(r.stats.bounds.min[2]).toBeCloseTo(-d.outlet.length,5);expect(r.stats.bounds.max[2]).toBeCloseTo(headTop(d),5);
  const end=inletTop(d)-d.topOutlet.seatThickness-d.topOutlet.plenum-d.core.inset;expect(coreDimensions(d).start+coreDimensions(d).height).toBeCloseTo(end,7);
  const m=r.mesh,solid=api.Manifold.ofMesh(new api.Mesh({numProp:3,vertProperties:m.positions,triVerts:m.indices}));
  try{const z=inletTop(d)-d.topOutlet.seatThickness/2;expect(solid.rayCast([0,0,z-.05],[0,0,z+.05])).toHaveLength(0);const rr=d.topOutlet.boreDiameter/2+.25;const hits=solid.rayCast([rr,0,inletTop(d)-d.topOutlet.seatThickness-.1],[rr,0,inletTop(d)+.1]);expect(hits.length).toBeGreaterThanOrEqual(1);}finally{solid.delete();}
 });
 it('detects a top socket that blocks coil installation and accounts for its shoulder',()=>{
  let d=applyInterfacePreset(fromTemplate('20-diffuser'),'top','diffuser22');const fit=coilFit(d);expect(fit.entry).toBe('top');expect(fit.upperDiameter).toBeGreaterThan(d.heating.coilDiameter);expect(fit.availableLength).toBeCloseTo(d.heating.coilHeight,7);expect(fit.errors.some(s=>s.includes('top connection'))).toBe(true);
  d=applyInterfacePreset(d,'top','open');expect(coilFit(d).errors).toEqual([]);
 });
 it('includes both connections in projects, build notes and independent STL/3MF exports',()=>{
  let d=applyInterfacePreset(fromTemplate('25-injector'),'top','injector14');d=applyInterfacePreset(d,'bottom','injector18');
  const r=buildGeometry(api,d,'fine'),report=screenManufacturing(api,d,r),a=unzipSync(prepareExport(d,r,'3mf',report).bytes);
  const project=parseDesign(JSON.parse(strFromU8(a['Metadata/rootvape-project.json'])));expect(project.topOutlet).toEqual(d.topOutlet);expect(project.outlet).toEqual(d.outlet);expect(strFromU8(a['Metadata/manufacturing-notes.txt'])).toContain('Top connection: injector');
  expect(report.parts[0].checks.some(c=>c.id==='top-seat')).toBe(true);expect(report.parts[0].checks.some(c=>c.id==='top-wall')).toBe(true);
  expect(geometryKey(applyInterfacePreset(d,'top','open'))).not.toBe(geometryKey(d));
 });
 it('cuts the handle pilot after an overlapping thick upper seat is added',()=>{
  const d=applyInterfacePreset(fromTemplate('25-injector'),'top','diffuser22');d.handle.rimHeight=6;d.handle.holeDepth=3.5;d.topOutlet.seatThickness=4;const r=buildGeometry(api,parseDesign(d),'fine');
  const mesh=r.printParts[0].mesh,solid=api.Manifold.ofMesh(new api.Mesh({numProp:3,vertProperties:mesh.positions,triVerts:mesh.indices}));
  const point=api.Manifold.cube([.04,.04,.04]),placed=point.translate([d.body.outerDiameter/2-.27,-.02,d.body.length+d.handle.rimHeight/2+.78]),overlap=solid.intersect(placed);
  try{expect(overlap.volume()).toBeCloseTo(0,8);}finally{overlap.delete();placed.delete();point.delete();solid.delete();}
 });
 it('keeps the top assembly out of retrofit core geometry',()=>{
  const d=fromTemplate('screened-hex-core'),a=buildGeometry(api,d);d.topOutlet.enabled=true;d.topOutlet.diameter=28;d.topOutlet.kind='diffuser';const b=buildGeometry(api,d);expect(b.mesh.positions).toEqual(a.mesh.positions);expect(b.stats.volume).toBeCloseTo(a.stats.volume,6);
 });
 it('reports an undersized upper air space as an actionable automatic issue',()=>{
  const d=applyInterfacePreset(fromTemplate('25-injector'),'top','injector14');d.topOutlet.plenum=.3;const r=buildGeometry(api,d),report=assessManufacturing(d,r),check=report.checks.find(c=>c.id==='top-plenum')!;expect(check.status).toBe('warning');expect(check.method).toBe('dimensions');expect(check.action).toContain('Top airflow space');
 });
 it('keeps thin top seats and walls in automatic findings and offers a real upper-space repair',()=>{
  const d=applyInterfacePreset(fromTemplate('25-injector'),'top','injector14');d.topOutlet.seatThickness=.8;d.topOutlet.boreDiameter=d.topOutlet.tipDiameter-2;d.topOutlet.plenum=.3;
  const r=buildGeometry(api,d),report=assessManufacturing(d,r),issues=screeningSummary(report).issues;
  for(const id of ['top-seat','top-wall']){const check=issues.find(c=>c.id===id)!;expect(check.status).toBe('warning');expect(check.method).toBe('dimensions');expect(check.reviewSection).toBe('outlet');expect(check.action).toContain('top interface');}
  const fix=geometryFixes(d,report).find(f=>f.id==='top-plenum')!;expect(fix.design.topOutlet.plenum).toBe(d.manufacturing.powderTarget);expect(coreDimensions(fix.design).height).toBeLessThan(coreDimensions(d).height);expect(assessManufacturing(fix.design,buildGeometry(api,fix.design)).checks.find(c=>c.id==='top-plenum')?.status).toBe('unverified');
 });
 it.each((['injector14','injector18','diffuser22'] as const).flatMap(bottom=>(['injector14','injector18','diffuser22'] as const).flatMap(top=>(['fused','separate','shell'] as const).map(mode=>({bottom,top,mode}))))) ('keeps $bottom / $top / $mode closed and independently connected',({bottom,top,mode})=>{
  let d=applyInterfacePreset(fromTemplate('25-injector'),'bottom',bottom);d=applyInterfacePreset(d,'top',top);d.assembly.mode=mode;d.core.profile='channels';const r=buildGeometry(api,d);
  expect(r.stats.valid).toBe(true);expect(r.printParts).toHaveLength(mode==='separate'?2:1);expect(r.printParts.every(p=>p.valid&&p.components===1)).toBe(true);expect(inspectMesh(r.section).valid).toBe(true);
 });
 it('traces actual channel centerlines from the upper throat to the lower throat',()=>{
  let d=applyInterfacePreset(fromTemplate('25-injector'),'bottom','injector14');d=applyInterfacePreset(d,'top','injector18');d.core.profile='channels';const r=buildGeometry(api,d,'fine'),report=screenManufacturing(api,d,r);
  expect(report.channelRoutes!.tested).toBeGreaterThan(0);expect(report.channelRoutes!.blockedIndices).toEqual([]);expect(report.checks.find(c=>c.id==='airpath')?.status).toBe('pass');
 });
});
