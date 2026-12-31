import {beforeAll,describe,expect,it} from 'vitest';
import Module,{type Manifold,type ManifoldToplevel} from 'manifold-3d';
import {fromTemplate,parseDesign,coreDimensions,geometryKey} from '../src/model/design';
import {stackedLayout,stackedHoneycombSolid} from '../src/geometry/stackedHoneycomb';
import {buildGeometry} from '../src/geometry/build';
import {screenManufacturing} from '../src/manufacturing/report';
import {PRINT_PRESETS,loadPrintPreset} from '../src/model/presetCatalog';
let api:ManifoldToplevel;beforeAll(async()=>{api=await Module();api.setup();});
describe('adjoining A/B honeycomb',()=>{
 it('fills the exact axial envelope without gaps or a partial last slab',()=>{
  const d=fromTemplate('stacked-20'),layers=stackedLayout(d),bounds=coreDimensions(d);
  expect(layers.length).toBeGreaterThan(3);expect(layers[0].z).toBe(bounds.bottom);
  expect(layers.at(-1)!.z+layers.at(-1)!.thickness).toBeCloseTo(bounds.bottom+bounds.totalHeight,10);
  for(const [i,l]of layers.entries()){expect(l.gapAfter).toBe(0);expect(l.thickness).toBeGreaterThan(3);if(i)expect(l.z).toBe(layers[i-1].z+layers[i-1].thickness);expect(l.offset).toBe((i%2)*d.core.cellSize/Math.sqrt(3));}
 });
 it('sends an A-cell center into the adjacent B wall in the actual solid',()=>{
  const d=fromTemplate('stacked-20');d.core.seed=0;const arena:Manifold[]=[],own=(m:Manifold)=>{arena.push(m);return m;};
  try{const s=stackedHoneycombSolid(api,d,true,own),[a,b]=stackedLayout(d),x=-d.core.cellSize/Math.sqrt(3);
   expect(s.rayCast([x,0,a.z+.02],[x,0,a.z+a.thickness-.02])).toHaveLength(0);
   expect(s.rayCast([x,0,b.z+.02],[x,0,b.z+b.thickness-.02])).toHaveLength(0);
   // A ray normal to the shared plane starts in air and immediately meets B metal.
   const hits=s.rayCast([x,0,b.z-.02],[x,0,b.z+.02]);expect(hits).toHaveLength(1);expect(hits[0].position[2]).toBeCloseTo(b.z,5);
  }finally{arena.reverse().forEach(m=>m.delete());}
 });
 it('preserves old spaced files and explicitly converts them to adjoining layers',()=>{
  const old=JSON.parse(JSON.stringify(fromTemplate('stacked-20')));old.schemaVersion=10;delete old.core.layerMode;old.core.layerThickness=4;old.core.layerHeight=6;
  const legacy=parseDesign(old);expect(legacy.core.layerMode).toBe('spaced');expect(stackedLayout(legacy)[0].gapAfter).toBeGreaterThanOrEqual(2);
  const before=buildGeometry(api,legacy);const joined=structuredClone(legacy);joined.core.layerMode='joined';const after=buildGeometry(api,joined);
  expect(geometryKey(joined)).not.toBe(geometryKey(legacy));expect(after.stats.volume).not.toBeCloseTo(before.stats.volume,2);expect(after.stats.valid).toBe(true);
 });
 it('uses a finer, bounded powder raster for Fine meshes while retaining real restrictions',()=>{
  const d=fromTemplate('stacked-20'),r=buildGeometry(api,d,'fine'),report=screenManufacturing(api,d,r);
  expect(report.parts[0].evidence!.powder.cells).toBeLessThanOrEqual(600000);expect(report.parts[0].evidence!.powder.pitch).toBeLessThan(.6);
  d.core.cellSize=9;d.assembly.sleeveWall=.8;const tight=buildGeometry(api,d,'fine'),restricted=screenManufacturing(api,d,tight);expect(restricted.parts[0].checks.find(c=>c.id==='powder')?.status).toBe('warning');
 });
 it('offers curved passages or offset adjoining layers in every starting preset',()=>{
  for(const p of PRINT_PRESETS){const d=loadPrintPreset(p.id);expect(['gyroid','diamond','vascular'].includes(d.core.profile)||Math.abs(d.core.twist)>0||d.core.profile==='stacked-honeycomb'&&d.core.layerMode==='joined'&&d.core.variation>0).toBe(true);}
 });
});
