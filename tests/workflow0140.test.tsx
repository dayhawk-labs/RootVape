import fs from 'node:fs';
import {beforeAll,describe,expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import Module,{type ManifoldToplevel} from 'manifold-3d';
import {unzipSync,strFromU8} from 'fflate';
import {DEFAULT_DESIGN,changedDesign,parseDesign,handleEnd,maximumAirBore,geometryKey,coreDimensions} from '../src/model/design';
import {HEAD_EXAMPLES,loadHeadExample} from '../src/model/headExamples';
import {PRESET_OPTIONS} from '../src/ui/PresetPicker';
import {CoilSetup,ConnectionSettings} from '../src/ui/HardwareSettings';
import {applyCoilPreset} from '../src/model/hardwarePresets';
import {coilFit} from '../src/model/coil';
import {buildGeometry} from '../src/geometry/build';
import {prepareExport} from '../src/geometry/export';
let api:ManifoldToplevel;beforeAll(async()=>{api=await Module();api.setup();});
describe('head starting points and ring placement',()=>{
 it('offers both single interfaces and both dual orientations for every common coil class',()=>{
  for(const size of [16,20,25,30]){
   const examples=HEAD_EXAMPLES.filter(p=>p.size===size);expect(examples).toHaveLength(4);
   expect(examples.map(p=>[p.bottom,p.top])).toEqual([['injector',null],['diffuser',null],['diffuser','injector'],['injector','diffuser']]);
   for(const p of examples){const d=loadHeadExample(p.id);expect(PRESET_OPTIONS.some(o=>o.id===p.id)).toBe(true);expect(coilFit(d).errors).toEqual([]);expect(d.outlet.boreDiameter).toBe(maximumAirBore(d,d.outlet));if(d.topOutlet.enabled)expect(d.topOutlet.boreDiameter).toBe(maximumAirBore(d,d.topOutlet));}
  }
 });
 it('keeps every coil choice visible ahead of advanced dimensions and has generic measurement guidance',()=>{
  const props={design:loadHeadExample('head-20-injector'),onChange:()=>{},onPatch:()=>{},field:()=>null};
  const coil=renderToStaticMarkup(<CoilSetup {...props} advanced={null}/>),ports=renderToStaticMarkup(<ConnectionSettings {...props}/>);
  for(const size of [16,20,25,30,35,40])expect(coil.indexOf(size+' mm')).toBeLessThan(coil.indexOf('Advanced coil'));
  expect(coil).toContain('How to measure a coil');expect(ports).toContain('Interface sizes explained');expect(coil+ports).not.toMatch(/href=|Maker family|TIODW|IO advertises/);
 });
 it('moves the ring and blind pilot to the wider bottom end and checks the opposite coil route',()=>{
  const d=loadHeadExample('head-20-diffuser-injector');expect(handleEnd(d)).toBe('bottom');expect(coilFit(d).entry).toBe('top');expect(coilFit(d).availableLength).toBeCloseTo(d.heating.coilHeight);
  const r=buildGeometry(api,d,'fine'),mesh=r.printParts[0].mesh,solid=api.Manifold.ofMesh(new api.Mesh({numProp:3,vertProperties:mesh.positions,triVerts:mesh.indices}));
  const R=d.body.outerDiameter/2,z=d.handle.rimHeight/2;
  try{
   const hits=solid.rayCast([R+d.handle.projection+1,0,z],[0,0,z]);
   expect(hits[0].position[0]).toBeCloseTo(R+d.handle.projection-d.handle.holeDepth,4);
   // Above the lower ring the straight body remains within its coil envelope.
   const contact=solid.rayCast([R+d.handle.projection+1,0,d.handle.rimHeight+1],[0,0,d.handle.rimHeight+1]);expect(contact[0].position[0]).toBeCloseTo(R,4);
  }finally{solid.delete();}
  const top=changedDesign(d,'handle','end','top');expect(handleEnd(top)).toBe('top');expect(geometryKey(top)).not.toBe(geometryKey(d));expect(coilFit(top).errors.join(' ')).toContain('Bowl-end insertion');
  const files=unzipSync(prepareExport(d,r,'3mf').bytes),project=parseDesign(JSON.parse(strFromU8(files['Metadata/rootvape-project.json']))),notes=strFromU8(files['Metadata/manufacturing-notes.txt']);
  expect(project.handle.end).toBe('auto');expect(handleEnd(project)).toBe('bottom');expect(notes).toContain('installation top');expect(notes).toContain('mount at bottom end');
 });
 it('supports a forced bottom ring even when equal connection widths default to the top',()=>{
  const d=loadHeadExample('head-25-injector');expect(handleEnd(d)).toBe('top');const bottom=changedDesign(d,'handle','end','bottom');expect(handleEnd(bottom)).toBe('bottom');expect(coilFit(bottom).errors).toEqual([]);expect(coilFit(bottom).entry).toBe('top');expect(coreDimensions(bottom).height).toBeGreaterThan(4);const restored=changedDesign(bottom,'handle','end','auto');expect(restored.body).toEqual(d.body);expect(geometryKey(restored)).toBe(geometryKey(d));
 });
 it('tracks the maximum when resizing default bores and preserves smaller custom bores',()=>{
  const base=loadHeadExample('head-20-diffuser'),larger=applyCoilPreset(base,'coil25');expect(larger.outlet.boreDiameter).toBe(maximumAirBore(larger,larger.outlet));
  const custom=structuredClone(base);custom.outlet.boreDiameter=10;expect(applyCoilPreset(custom,'coil25').outlet.boreDiameter).toBe(10);
  larger.outlet.boreDiameter=15;const smaller=applyCoilPreset(larger,'coil16');expect(smaller.outlet.boreDiameter).toBe(maximumAirBore(smaller,smaller.outlet));
 });
 it('uses the maximum generic bore while retaining its tip wall',()=>{expect(DEFAULT_DESIGN.outlet.boreDiameter).toBe(maximumAirBore(DEFAULT_DESIGN,DEFAULT_DESIGN.outlet));});
 it('preserves genuine schema-14 pinecone and diffuser geometry',()=>{
  const fixtures=JSON.parse(fs.readFileSync(new URL('./fixtures/schema14-presets.json',import.meta.url),'utf8'));
  expect(fixtures).toHaveLength(2);
  for(const f of fixtures){const d=parseDesign(f.design);expect(d.handle.end).toBe('top');expect(d.core.pineconeDetail).toBe('broad');const r=buildGeometry(api,d,'fine');expect(r.stats.valid).toBe(true);expect(r.coreMetrics!.solidFraction).toBeCloseTo(f.solidFraction,8);expect(r.coreMetrics!.exposedArea).toBeCloseTo(f.exposedAreaMm2,4);}
 });
});
