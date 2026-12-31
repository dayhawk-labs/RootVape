import {beforeAll,describe,expect,it} from 'vitest';
import Module,{type Manifold,type ManifoldToplevel} from 'manifold-3d';
import {fromTemplate,parseDesign,coreDimensions,DEFAULT_DESIGN,SCREENED_PRESETS,geometryKey} from '../src/model/design';
import {stackedLayout,stackedHoneycombSolid} from '../src/geometry/stackedHoneycomb';
import {buildGeometry} from '../src/geometry/build';
import {screenManufacturing} from '../src/manufacturing/report';
import {assessManufacturing} from '../src/manufacturing/report';
import {geometryFixes} from '../src/model/geometryFixes';
import {screeningSummary} from '../src/manufacturing/screeningSummary';
import {viewDirection} from '../src/ui/viewOrientation';
let api:ManifoldToplevel;beforeAll(async()=>{api=await Module();api.setup();});
describe('discrete offset honeycomb',()=>{
  it('lets an A cell center pass through its layer and hit metal in the B layer below/above it',()=>{
    const d=fromTemplate('stacked-20');d.assembly.mode='core';d.core.layerMode='spaced';d.core.seed=0;d.core.twist=0;
    const arena:Manifold[]=[],own=(m:Manifold)=>{arena.push(m);return m;};
    try{const solid=stackedHoneycombSolid(api,d,true,own),layers=stackedLayout(d),x=-d.core.cellSize/Math.sqrt(3);
      const a=layers[0],b=layers[1];expect(solid.rayCast([x,0,a.z+.01],[x,0,a.z+a.thickness-.01])).toHaveLength(0);
      expect(solid.rayCast([x,0,b.z-.01],[x,0,b.z+b.thickness+.01])).toHaveLength(2);
      const gap=a.z+a.thickness+a.gapAfter/2;expect(solid.rayCast([-1,0,gap],[1,0,gap])).toHaveLength(0);
    }finally{arena.reverse().forEach(m=>m.delete());}
  });
  it('keeps adjoining grids connected without an outer sleeve',()=>{
    const d=fromTemplate('stacked-20');d.assembly.mode='core';d.assembly.sleeveWall=0;
    const r=buildGeometry(api,d,'fine');expect(r.stats.valid).toBe(true);expect(r.printParts[0].components).toBe(1);
  });
  it('rejects too-small layer gaps before starting CAD',()=>{
    const d=fromTemplate('stacked-20');d.core.layerMode='spaced';d.core.layerHeight=d.core.layerThickness+d.core.minPassage-.1;
    expect(()=>parseDesign(d)).toThrow(/open gap/);
  });
});
describe('retrofit and central geometry',()=>{
  it('sizes an insert from the measured housing and length without a handle or outlet stem',()=>{
    const d=fromTemplate('screened-hex-core');d.core.extensionDepth=8;d.core.inset=4;d.body.length=58;d.handle.rimHeight=16;
    expect(coreDimensions(d)).toMatchObject({radius:10.7,bottom:0,totalHeight:20});
    const r=buildGeometry(api,d,'fine');expect(r.printParts.map(p=>p.name)).toEqual(['Core']);expect(r.stats.bounds.min[2]).toBeCloseTo(0,6);expect(r.stats.bounds.max[2]).toBeCloseTo(20,6);
  });
  it.each(['lamella','coral','vascular','pinecone'] as const)('changes actual %s metal when its center hole is filled and when the spine is removed',profile=>{
    const d=structuredClone(DEFAULT_DESIGN);d.assembly.mode='core';d.core.profile=profile;d.core.hubDiameter=5.2;d.core.boreDiameter=1.8;
    const open=buildGeometry(api,d);d.core.boreDiameter=0;const filled=buildGeometry(api,d);
    expect(filled.stats.volume).toBeGreaterThan(open.stats.volume);expect(filled.stats.valid).toBe(true);
    const key=geometryKey(d);d.core.hubDiameter=0;expect(geometryKey(d)).not.toBe(key);const noSpine=buildGeometry(api,d);expect(noSpine.stats.valid).toBe(true);expect(noSpine.mesh.positions).not.toEqual(filled.mesh.positions);
  });
  it('retains old fin hub/bore dimensions in migration',()=>{
    const old=structuredClone(DEFAULT_DESIGN) as unknown as Record<string,unknown>;old.schemaVersion=9;const core=old.core as Record<string,unknown>;core.profile='pinecone';delete core.hubDiameter;delete core.boreDiameter;
    const d=parseDesign(old),r=coreDimensions(d).radius;expect(d.core.boreDiameter).toBeCloseTo(2*Math.max(.75,r*.1),8);expect(d.core.hubDiameter).toBeCloseTo(d.core.boreDiameter+2*d.core.featureSize*1.08,8);
  });
  it('uses equal axis angles for isometric',()=>{const p=viewDirection('iso');expect(p.x).toBeCloseTo(p.y,10);expect(p.y).toBeCloseTo(p.z,10);});
});
describe('screened starter gate',()=>{
  it.each(SCREENED_PRESETS)('$id has no dimensional, topology or sampled warnings at its named settings',p=>{
    const d=fromTemplate(p.id),r=buildGeometry(api,d,'fine'),report=screenManufacturing(api,d,r);
    const warnings=screeningSummary(report).issues;
    expect(warnings.map(c=>c.id+': '+c.detail)).toEqual([]);expect(d.manufacturing.profile).toBe('jlc-316l');expect(r.coreMetrics!.solidFraction).toBeGreaterThan(.45);expect(r.coreMetrics!.solidFraction).toBeLessThan(.55);
    expect(report.checks.find(c=>c.id==='retention')?.status).toBe('warning');expect(report.checks.find(c=>c.id==='review')?.status).toBe('unverified');
  });
});

describe('new manufacturing remedies change the model',()=>{
  it('opens a too-small honeycomb layer gap and resolves its dimensional warning',()=>{
    const d=fromTemplate('stacked-20');d.core.layerMode='spaced';d.core.layerThickness=4;d.core.layerHeight=6;d.manufacturing.profile='jlc-316l';d.manufacturing.powderTarget=3;
    const before=buildGeometry(api,d,'fine'),report=assessManufacturing(d,before),fix=geometryFixes(d,report).find(f=>f.id==='layer-clearance')!;
    expect(fix).toBeDefined();expect(report.parts[0].checks.find(c=>c.id==='stacked-gap')?.status).toBe('warning');
    const after=buildGeometry(api,fix.design,'fine');expect(after.stats.valid).toBe(true);expect(after.mesh.positions).not.toEqual(before.mesh.positions);
    expect(assessManufacturing(fix.design,after).parts[0].checks.find(c=>c.id==='stacked-gap')?.status).toBe('pass');
  });
  it.each(['sleeve','hub'] as const)('applies a real %s thickness repair and retains unrelated findings',id=>{
    const d=fromTemplate('screened-gill-core');d.assembly.sleeveWall=.8;d.core.hubDiameter=3;d.core.boreDiameter=1;
    const before=buildGeometry(api,d),report=assessManufacturing(d,before),fix=geometryFixes(d,report).find(f=>f.id===id)!;
    expect(fix).toBeDefined();const after=buildGeometry(api,fix.design),updated=assessManufacturing(fix.design,after);
    expect(after.stats.valid).toBe(true);expect(after.mesh.positions).not.toEqual(before.mesh.positions);
    expect(updated.parts[0].checks.find(c=>c.id===(id==='hub'?'hub-wall':'sleeve-wall'))?.status).toBe('pass');
    expect(updated.parts[0].checks.find(c=>c.id==='center-bore')?.status).toBe('warning');
  });
});
