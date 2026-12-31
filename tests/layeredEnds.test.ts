import {beforeAll,describe,it,expect} from 'vitest';
import Module,{type Manifold,type ManifoldToplevel} from 'manifold-3d';
import {fromTemplate,coreDimensions} from '../src/model/design';
import {pineconeSolid} from '../src/geometry/pinecone';
import {stackedLayout} from '../src/geometry/stackedHoneycomb';
import {closeBlindChannels} from '../src/geometry/endChannels';
import {buildGeometry} from '../src/geometry/build';
import {inspectMesh} from '../src/geometry/mesh';

let api:ManifoldToplevel;beforeAll(async()=>{api=await Module();api.setup();});
describe('complete layered core ends',()=>{
  it.each(['pinecone-20','pinecone-25'])('keeps the raw %s scales inside the axial span before clipping',id=>{
    const d=fromTemplate(id);d.assembly.mode='core';const dim=coreDimensions(d),arena:Manifold[]=[],own=(m:Manifold)=>{arena.push(m);return m;};
    try{
      const solid=pineconeSolid(api,d,true,own),bounds=solid.boundingBox();
      expect(bounds.min[2]).toBeGreaterThanOrEqual(dim.bottom-1e-5);expect(bounds.max[2]).toBeLessThanOrEqual(dim.bottom+dim.totalHeight+1e-5);
      expect(solid.rayCast([0,0,dim.bottom-1],[0,0,dim.bottom+dim.totalHeight+1])).toHaveLength(0);
      d.assembly.mode='fused';const fused=buildGeometry(api,d,'fine');expect(inspectMesh(fused.parts.find(p=>p.name==='Core')!.mesh).valid).toBe(true);
    }finally{arena.reverse().forEach(m=>m.delete());}
  });
  it('builds flat A/B layers with full thickness, open gaps and no partial end slabs',()=>{
    const d=fromTemplate('stacked-25');d.core.layerMode='spaced';const L=coreDimensions(d).totalHeight,layers=stackedLayout(d);
    expect(layers.length).toBeGreaterThan(2);expect(layers[0].offset).toBe(0);expect(layers[1].offset).toBeGreaterThan(0);expect(layers[2].offset).toBe(0);
    expect(layers.at(-1)!.z+layers.at(-1)!.thickness).toBeCloseTo(coreDimensions(d).bottom+L,8);
    for(const layer of layers){expect(layer.thickness).toBe(d.core.layerThickness);if(layer.gapAfter)expect(layer.gapAfter).toBeGreaterThanOrEqual(d.core.minPassage);}
  });
  it('closes an exact one-ended air channel while preserving a separate through channel',()=>{
    const arena:Manifold[]=[],own=(m:Manifold)=>{arena.push(m);return m;};
    try{
      const domain=own(api.Manifold.cube([10,10,10])),through=own(own(api.Manifold.cylinder(12,1,1,48)).translate([3,3,-1]));
      const blind=own(own(api.Manifold.cylinder(6,1,1,48)).translate([7,7,5]));
      const core=own(domain.subtract(own(api.Manifold.union([through,blind]))));
      const result=closeBlindChannels(api,core,domain,0,10,own);
      expect(result.filled).toBe(1);expect(result.addedVolume).toBeCloseTo(own(blind.intersect(domain)).volume(),4);
      expect(result.solid.rayCast([3,3,-1],[3,3,11])).toHaveLength(0);
      expect(result.solid.rayCast([7,7,-1],[7,7,11])).toHaveLength(2);
      expect(closeBlindChannels(api,result.solid,domain,0,10,own).filled).toBe(0);
    }finally{arena.reverse().forEach(m=>m.delete());}
  });
  it.each(['stacked-20','stacked-25'])('keeps %s connected with closure on or off',id=>{
    const d=fromTemplate(id);d.assembly.mode='core';d.core.closePockets=false;
    const before=buildGeometry(api,d,'fine');d.core.closePockets=true;const after=buildGeometry(api,d,'fine');
    expect(after.stats.volume).toBeGreaterThanOrEqual(before.stats.volume-.001);expect(after.stats.valid).toBe(true);
    expect(inspectMesh(after.section).valid).toBe(true);expect(after.printParts[0].components).toBe(1);
    d.assembly.mode='fused';const fused=buildGeometry(api,d,'fine');expect(fused.stats.valid).toBe(true);
  });
});
