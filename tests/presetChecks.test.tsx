import {beforeAll,describe,expect,it} from 'vitest';import Module,{type ManifoldToplevel} from 'manifold-3d';
import {renderToStaticMarkup} from 'react-dom/server';
import {loadPrintPreset,matchingPrintPreset,PRINT_PRESETS} from '../src/model/presetCatalog';
import {DEFAULT_DESIGN,fromTemplate,geometryKey} from '../src/model/design';
import {buildGeometry} from '../src/geometry/build';import {screenManufacturing,assessManufacturing,reportText} from '../src/manufacturing/report';
import {screeningSummary} from '../src/manufacturing/screeningSummary';import {PrintChecks} from '../src/ui/PrintChecks';
import {axialSight} from '../scripts/patternMetrics';
import {PRESET_OPTIONS} from '../src/ui/PresetPicker';
let api:ManifoldToplevel;beforeAll(async()=>{api=await Module();api.setup();});
describe('every offered preset clears the same Fine scan as the application',()=>{
 it.each(PRINT_PRESETS)('$id clears actual topology, dimensions, wall samples and powder scans',p=>{
  const d=loadPrintPreset(p.id),r=buildGeometry(api,d,'fine'),report=screenManufacturing(api,d,r),summary=screeningSummary(report);
  expect(summary.issues.map(c=>c.id+': '+c.detail)).toEqual([]);expect(summary.state).toBe('clear');expect(summary.scanned).toBe(true);
  expect(d.manufacturing).toMatchObject({profile:'jlc-316l',powderTarget:2,buildAxis:'+Z'});expect(r.coreMetrics!.solidFraction).toBeGreaterThanOrEqual(.45);expect(r.coreMetrics!.solidFraction).toBeLessThanOrEqual(.55);
  expect(axialSight(api,d,r).openFraction).toBeLessThan(.1);
  expect(matchingPrintPreset(d)).toBe(p.id);expect(report.checks.find(c=>c.id==='review')?.status).toBe('unverified');
  for(const c of report.parts.flatMap(p=>p.checks).filter(c=>c.id==='overhang'))if(c.status==='warning')expect(summary.reviews).toContain(c);
  expect(reportText(report)).toContain('AUTOMATIC GEOMETRY/CLEARANCE SCREEN: CLEAR');
 });
 it('offers exactly the gated recipes and rejects an unqualified study as a preset',()=>{
  expect(PRESET_OPTIONS.map(p=>p.id)).toEqual(PRINT_PRESETS.map(p=>p.id));expect(()=>loadPrintPreset('pinecone-20')).toThrow(/manufacturing gate/);
  expect(fromTemplate('pinecone-20').core.profile).toBe('pinecone');
 });
 it('does not call quick dimensions or a Fast scan a complete automatic screen',()=>{
  const d=loadPrintPreset('helical-hex-core'),fine=buildGeometry(api,d,'fine'),preview=buildGeometry(api,d);
  expect(screeningSummary(assessManufacturing(d,fine)).state).toBe('pending');expect(screeningSummary(screenManufacturing(api,d,preview)).state).toBe('pending');
 });
 it('preserves the real retention requirement without reporting an automatic geometry failure',()=>{
  const d=loadPrintPreset('helical-hex-core'),r=buildGeometry(api,d,'fine'),report=screenManufacturing(api,d,r),summary=screeningSummary(report);
  expect(report.counts.warning).toBe(1);expect(summary.issues).toEqual([]);expect(summary.reviews.find(c=>c.id==='retention')?.status).toBe('warning');
  const html=renderToStaticMarkup(<PrintChecks design={d} result={r} report={report} busy={false} onPatch={()=>{}} field={()=>null} runChecks={()=>{}} onFix={()=>{}} onReview={()=>{}}/>);
  expect(html).toContain('Automatic screening: no issues found');expect(html).toContain('fabrication / proof reviews remain');expect(html).not.toContain('0 need attention');
 });
 it('does not declare a clear result when scan evidence is inconclusive',()=>{
  const d=loadPrintPreset('helical-hex-core'),r=buildGeometry(api,d,'fine'),report=screenManufacturing(api,d,r);
  report.parts[0].evidence!.minChord=null;expect(screeningSummary(report).state).toBe('pending');
  report.parts[0].evidence!.minChord=2;report.parts[0].evidence!.powder.ambiguousColumns=1;expect(screeningSummary(report).state).toBe('pending');
 });
 it('still fails thin and powder-restricted recipes; changing a preset removes its identity',()=>{
  const d=loadPrintPreset('helical-hex-core');d.assembly.sleeveWall=.6;d.core.featureSize=.8;d.manufacturing.powderTarget=5;
  expect(matchingPrintPreset(d)).toBeNull();const r=buildGeometry(api,d,'fine'),summary=screeningSummary(screenManufacturing(api,d,r));expect(summary.state).toBe('issues');
  expect(summary.issues.some(c=>c.id==='honeycomb-wall')).toBe(true);expect(summary.issues.some(c=>c.id==='chord')).toBe(true);
 });
 it('leaves saved experimental geometry loadable with its failures visible',()=>{
  const d=structuredClone(DEFAULT_DESIGN);d.manufacturing.profile='jlc-316l';expect(matchingPrintPreset(d)).toBeNull();const r=buildGeometry(api,d,'fine'),summary=screeningSummary(screenManufacturing(api,d,r));
  expect(summary.state).toBe('issues');expect(summary.issues.some(c=>c.id==='chord')).toBe(true);expect(geometryKey(d)).toBe(r.geometryKey);
 });
});
