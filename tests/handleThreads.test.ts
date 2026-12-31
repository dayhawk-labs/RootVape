import {beforeAll,describe,expect,it} from 'vitest';
import Module,{type ManifoldToplevel,type Vec3} from 'manifold-3d';
import {unzipSync,strFromU8} from 'fflate';
import {THREAD_STANDARDS,threadCallout} from '../src/model/threadStandards';
import {applyThreadStandard,refineHandleMount} from '../src/model/handleThreads';
import {handlePlan} from '../src/manufacturing/handlePlan';
import {handleDatum} from '../src/model/handleGeometry';
import {DEFAULT_DESIGN,geometryKey,handleEnd,parseDesign} from '../src/model/design';
import {loadHeadExample,HEAD_EXAMPLES} from '../src/model/headExamples';
import {coilFit} from '../src/model/coil';
import {buildGeometry} from '../src/geometry/build';
import {handleMachiningRecord,prepareExport} from '../src/geometry/export';
import {screenManufacturing} from '../src/manufacturing/report';
let api:ManifoldToplevel;beforeAll(async()=>{api=await Module();api.setup();});
describe('blind handle and heatsink mounts',()=>{
 for(const prep of ['supplier-tap','tap-ready'] as const)it.each(THREAD_STANDARDS)(`${prep}: sizes the blind plan for $label`,t=>{
  const input=loadHeadExample('head-20-injector'),before=JSON.stringify(input),d=applyThreadStandard(input,t.id,prep),p=handlePlan(d);
  expect(JSON.stringify(input)).toBe(before);expect(d.handle.threadPitch).toBe(t.pitch);expect(d.handle.tapDrill).toBe(t.drill);expect(p.callout).toContain(t.label);expect(p.issues).toEqual([]);expect(p.remaining).toBeGreaterThanOrEqual(p.required-1e-6);expect(p.tipDepth).toBeLessThanOrEqual(d.handle.holeDepth);expect(p.back).toBeGreaterThan(1);expect(p.noBreakthrough).toBe(true);expect(coilFit(d).errors).toEqual([]);expect(parseDesign(JSON.parse(JSON.stringify(d)))).toEqual(d);
  if(prep==='tap-ready')expect(p.stock).toBeGreaterThanOrEqual(.15);else{expect(p.stock).toBeNull();expect(d.handle.holeDiameter).toBe(t.drill);expect(p.notes.join(' ')).toContain('SUPPLIER REVIEW REQUIRED');}
 });
 it.each(HEAD_EXAMPLES)('uses a compact #10-24 blind mount without losing the coil route for $id',({id})=>{
  const d=loadHeadExample(id);expect(d.handle.prep).toBe('supplier-tap');expect(threadCallout(d.handle)).toBe('#10-24 UNC-2B RH');expect(handlePlan(d).issues).toEqual([]);expect(coilFit(d).errors).toEqual([]);
 });
 it('re-sizes an existing reinforced mount instead of retaining its surplus geometry',()=>{
  const before=applyThreadStandard(loadHeadExample('head-20-injector'),'10-24','tap-ready'),after=applyThreadStandard(before,'10-24');
  expect(after.handle.projection).toBeLessThan(before.handle.projection/2);expect(after.handle.rimHeight).toBeLessThan(before.handle.rimHeight);expect(after.handle.collarWidth).toBeLessThan(before.handle.collarWidth);expect(handlePlan(after).issues).toEqual([]);expect(after.name).toBe(before.name);expect(after.core.profile).toBe(before.core.profile);expect(after.core.cellSize).toBe(before.core.cellSize);
 });
 it('retains a custom thread when refining its mount',()=>{const d=loadHeadExample('head-20-injector');Object.assign(d.handle,{threadMajor:5.3,threadPitch:.9,tapDrill:4.4});const compact=refineHandleMount(d),reinforced=refineHandleMount(compact,'tap-ready');for(const p of [compact,reinforced]){expect(p.handle.threadMajor).toBe(5.3);expect(p.handle.threadPitch).toBe(.9);expect(p.handle.tapDrill).toBe(4.4);expect(handlePlan(p).issues).toEqual([]);}});
 it('keeps the vascular study’s existing short integrated pilot rather than promoting an unscreened thread revision',async()=>{const {loadPrintPreset}=await import('../src/model/presetCatalog');const d=loadPrintPreset('vascular-25');expect(d.handle.prep).toBe('legacy');expect(d.handle.projection).toBe(3);expect(d.handle.mount).toBe('collar');expect(d.handle.holeDepth).toBeLessThan(d.body.wall+d.handle.projection-.8);});
 it('retains old schema-17 pilot geometry and schema-18 reinforced machining choices',()=>{
  const old=JSON.parse(JSON.stringify(DEFAULT_DESIGN));old.schemaVersion=17;for(const k of ['prep','tapDrill','threadDepth','tapRunout','pointAngle','wallTarget','collarWidth'])delete old.handle[k];
  const next=parseDesign(old);expect(next.handle.prep).toBe('legacy');const record=handleMachiningRecord(next);expect(record).toHaveProperty('requiresPlanning',true);expect(record).not.toHaveProperty('tipDepth');expect(record.parameters).not.toHaveProperty('tapDrill');expect(next.handle.holeDepth).toBe(old.handle.holeDepth);expect(next.handle.projection).toBe(old.handle.projection);expect(next.core).toEqual(old.core);
  const reinforced=applyThreadStandard(loadHeadExample('head-20-injector'),'m4','tap-ready'),v18=JSON.parse(JSON.stringify(reinforced));v18.schemaVersion=18;expect(parseDesign(v18).handle).toEqual(reinforced.handle);
 });
 for(const prep of ['supplier-tap','tap-ready'] as const)it(`${prep}: models a closed pilot floor, side stock and continuous backing at the actual datum`,()=>{
  const d=applyThreadStandard(loadHeadExample('head-20-diffuser-injector'),'10-24',prep);d.handle.azimuth=35;
  const r=buildGeometry(api,d,'fine'),p=handlePlan(d),datum=handleDatum(d,handleEnd(d)),solid=api.Manifold.ofMesh(new api.Mesh({numProp:3,vertProperties:r.mesh.positions,triVerts:r.mesh.indices}));
  const at=(depth:number)=>datum.face.map((v,i)=>v+depth*datum.direction[i]) as Vec3;
  function inside(pt:Vec3){const cube=api.Manifold.cube([.02,.02,.02]),placed=cube.translate(pt.map(v=>v-.01) as Vec3),hit=solid.intersect(placed);try{expect(hit.volume()).toBeCloseTo(.000008,8);}finally{hit.delete();placed.delete();cube.delete();}}
  try{
   expect(r.stats.valid).toBe(true);expect(r.printParts.every(p=>p.valid&&p.components===1)).toBe(true);
   expect(datum.end).toBe('bottom');const hits=solid.rayCast(at(-1),at(d.handle.holeDepth+.5));expect(hits.length).toBeGreaterThan(0);expect(Math.hypot(...hits[0].position.map((v,i)=>v-datum.face[i]))).toBeCloseTo(d.handle.holeDepth,4);
   const perpendicular=[-datum.direction[1],datum.direction[0],0],radial=d.handle.threadMajor/2+d.handle.wallTarget;
   for(const [dy,dz]of [[radial,0],[-radial,0],[0,radial],[0,-radial]])inside(at(d.handle.threadDepth/2).map((v,i)=>v+dy*perpendicular[i]+(i===2?dz:0)) as Vec3);
   // Full nominal backing sampled across the projected future thread, not just at the hole center.
   for(const fraction of [.15,.5,.85])for(const offset of [0,-d.handle.threadMajor/2,d.handle.threadMajor/2])inside(at(d.handle.holeDepth+p.back*fraction).map((v,i)=>v+offset*perpendicular[i]) as Vec3);
   expect(p.remaining).toBeGreaterThanOrEqual(p.required-1e-6);
  }finally{solid.delete();}
 });
 it('rejects an air-bore breakthrough in either preparation and insufficient drill cleanup stock',()=>{
  for(const prep of ['supplier-tap','tap-ready'] as const){const d=applyThreadStandard(loadHeadExample('head-20-injector'),'10-24',prep),bad=structuredClone(d);bad.handle.holeDepth=bad.body.wall+bad.handle.projection;expect(()=>parseDesign(bad)).toThrow(/break through/);const short=structuredClone(d);short.handle.holeDepth=2;expect(()=>parseDesign(short)).toThrow(/runout|clearance/);const r=buildGeometry(api,d,'fine'),unknown=structuredClone(d);unknown.manufacturing.profile='generic';expect(geometryKey(unknown)).toBe(geometryKey(d));expect(()=>prepareExport(unknown,r,'3mf')).toThrow(/metal supplier/);}
  const d=applyThreadStandard(loadHeadExample('head-20-injector'),'10-24','tap-ready');d.handle.holeDiameter=d.handle.tapDrill-.05;expect(handlePlan(d).issues.join(' ')).toContain('cleanup stock');const r=buildGeometry(api,d,'fine');expect(()=>prepareExport(d,r,'stl')).toThrow(/cleanup stock/);
 });
 it('exports supplier blind-thread requirements in both packages without prescribing drill-out stock',()=>{
  const d=loadHeadExample('head-20-diffuser-injector'),r=buildGeometry(api,d,'fine'),report=screenManufacturing(api,d,r);
  expect(report.parts.flatMap(p=>p.checks).find(c=>c.id==='tap-plan')?.status).toBe('pass');expect(report.checks.find(c=>c.id==='supplier-thread')?.status).toBe('unverified');
  for(const format of ['stl','3mf'] as const){const files=unzipSync(prepareExport(d,r,format,report).bytes),prefix=format==='3mf'?'Metadata/':'',record=JSON.parse(strFromU8(files[prefix+'handle-machining.json'])),text=strFromU8(files[prefix+'handle-machining.txt']);expect(record.callout).toBe('#10-24 UNC-2B RH');expect(record.material).toContain('316L');expect(record.datum.end).toBe('bottom');expect(record.noBreakthrough).toBe(true);expect(record.maximumToolPenetration).toBe(record.parameters.holeDepth);expect(record.stock).toBeNull();expect(text).toContain('NO BREAKTHROUGH INTO AIR BORE');expect(text).toContain('supplier-finished blind thread');expect(text).not.toContain('Drill after printing');expect(strFromU8(files[prefix+'manufacturing-notes.txt'])).not.toContain('tap M4.826');}
 });
});
