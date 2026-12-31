import {beforeAll,describe,it,expect} from 'vitest';
import Module,{type ManifoldToplevel} from 'manifold-3d';
import {strFromU8,unzipSync} from 'fflate';
import {DEFAULT_DESIGN,fromTemplate,TEMPLATES,parseDesign,geometryKey,changedDesign} from '../src/model/design';
import {buildGeometry} from '../src/geometry/build';
import {inspectMesh,weldMesh} from '../src/geometry/mesh';
import {prepareExport} from '../src/geometry/export';
import {stackedOffset} from '../src/geometry/stackedHoneycomb';
import {pineconeLayout} from '../src/geometry/pinecone';
import {surfaceArea,measureCore} from '../src/geometry/coreMetrics';
import {DEFAULT_SCENARIO,performanceEstimate} from '../src/model/performance';
import type {CoreMetrics,MeshData} from '../src/geometry/types';
let api:ManifoldToplevel;beforeAll(async()=>{api=await Module();api.setup();});
const profiles=['pinecone','stacked-honeycomb'] as const;
describe('layered core construction',()=>{
  it.each(TEMPLATES.flatMap(t=>profiles.flatMap(profile=>(['fused','separate']as const).map(mode=>({template:t.id,profile,mode})))))(
    'prints connected, closed $template / $profile / $mode',({template,profile,mode})=>{
      const d=fromTemplate(template);d.core.profile=profile;d.assembly.mode=mode;const r=buildGeometry(api,d);
      expect(r.stats.valid).toBe(true);expect(inspectMesh(r.section).valid).toBe(true);expect(r.printParts.every(p=>p.components===1)).toBe(true);
      expect(r.coreMetrics!.solidFraction).toBeGreaterThan(0);expect(r.coreMetrics!.solidFraction).toBeLessThan(1);expect(r.coreMetrics!.exposedArea).toBeGreaterThan(100);
      const zip=unzipSync(prepareExport(d,r,'stl').bytes);for(const name of Object.keys(zip).filter(n=>n.endsWith('.stl'))){
        const bytes=zip[name],v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),n=v.getUint32(80,true),p=new Float32Array(n*9);
        for(let i=0;i<n;i++)for(let j=0;j<9;j++)p[i*9+j]=v.getFloat32(84+50*i+12+j*4,true);
        expect(inspectMesh(weldMesh(p,Uint32Array.from({length:n*3},(_,i)=>i))).valid).toBe(true);
      }
    });
  it.each(profiles.flatMap(profile=>[0,3].map(extension=>({profile,extension}))))('exports fine $profile with $extension mm outlet extension',({profile,extension})=>{
    const d=structuredClone(DEFAULT_DESIGN);d.core.profile=profile;d.core.extensionDepth=extension;d.assembly.mode='core';const r=buildGeometry(api,d,'fine');
    expect(r.stats.valid).toBe(true);const zip=unzipSync(prepareExport(d,r,'3mf').bytes),study=JSON.parse(strFromU8(zip['Metadata/core-study.json']));
    expect(study.metrics.exposedArea).toBe(r.coreMetrics!.exposedArea);expect(study.scenario).toEqual(d.evaluation);expect(study.assumptions).toContain('No physical calibration or CFD validation.');
    expect(JSON.parse(strFromU8(zip['Metadata/rootvape-project.json'])).schemaVersion).toBe(19);
  });
  it.each(profiles.flatMap(profile=>[-120,120].map(twist=>({profile,twist}))))('keeps $profile valid with $twist degrees of twist',({profile,twist})=>{
    const d=structuredClone(DEFAULT_DESIGN);d.core.profile=profile;d.core.twist=twist;d.assembly.mode='core';const r=buildGeometry(api,d);expect(r.stats.valid).toBe(true);
    d.core.twist=0;expect(buildGeometry(api,d).mesh.positions).not.toEqual(r.mesh.positions);
  });
  it('places alternating honeycomb centers above preceding layer junctions',()=>{
    const d=structuredClone(DEFAULT_DESIGN);d.core.profile='stacked-honeycomb';d.core.variation=1;
    expect(stackedOffset(d,0)).toBe(0);expect(stackedOffset(d,d.core.layerHeight)).toBeCloseTo(d.core.cellSize/Math.sqrt(3),10);expect(stackedOffset(d,2*d.core.layerHeight)).toBeCloseTo(0,10);
    d.core.variation=0;expect(stackedOffset(d,d.core.layerHeight)).toBe(0);
  });
  it('controls scale flare and layer count and rejects nominal scale crowding before CAD',()=>{
    const d=structuredClone(DEFAULT_DESIGN);d.core.profile='pinecone';const a=pineconeLayout(d);d.core.variation=1;expect(pineconeLayout(d).tilt).toBeGreaterThan(a.tilt);
    d.core.layerHeight=3;expect(pineconeLayout(d).rows).toBeGreaterThan(a.rows);d.core.featureSize=2;expect(()=>parseDesign(d)).toThrow(/layer pitch/);
  });
  it('migrates v6 with unchanged old controls and keeps study edits out of the CAD key',()=>{
    const old=structuredClone(DEFAULT_DESIGN) as unknown as Record<string,unknown>;old.schemaVersion=6;delete (old.core as Record<string,unknown>).layerHeight;delete old.evaluation;
    const d=parseDesign(old);expect(d.core.layerHeight).toBe(5);expect(d.evaluation).toEqual(DEFAULT_SCENARIO);
    expect(geometryKey(changedDesign(d,'evaluation','flow',12))).toBe(geometryKey(d));
  });
});
describe('core measurements and reference models',()=>{
  it('excludes shared shell-rim metal from fused core air area without opening the print mesh',()=>{
    const d=fromTemplate('20-injector'),r=buildGeometry(api,d),sourceArea=surfaceArea(r.mesh,1);
    expect(r.stats.valid).toBe(true);expect(inspectMesh(r.printParts[0].mesh).valid).toBe(true);
    expect(r.coreMetrics!.exposedArea).toBeLessThan(sourceArea);
    expect(r.coreMetrics!.exposedArea).toBeGreaterThan(sourceArea*.9);
  });
  it('agrees with an analytic annular core and its open bore',()=>{
    const outer=api.Manifold.cylinder(10,5,5,160),hole=api.Manifold.cylinder(12,3,3,160).translate([0,0,-1]),core=outer.subtract(hole),raw=core.getMesh();
    const mesh:MeshData={positions:new Float32Array(raw.vertProperties),indices:new Uint32Array(raw.triVerts),groups:[{start:0,count:raw.triVerts.length,materialIndex:1}]};
    try{const m=measureCore(core,outer,mesh,0,10),expectedArea=2*Math.PI*8*10+2*Math.PI*(25-9);
      expect(m.solidFraction).toBeCloseTo(.64,5);expect(Math.abs(m.exposedArea/expectedArea-1)).toBeLessThan(.002);
      expect(Math.abs(m.slices[0].openArea/(Math.PI*9)-1)).toBeLessThan(.002);
    }finally{core.delete();hole.delete();outer.delete();}
  });
  it('excludes the part of a core buried in a larger fused block',()=>{
    const core=api.Manifold.cube([10,10,10]).asOriginal(),shell=api.Manifold.cube([4,14,14]).translate([8,-2,-2]).asOriginal(),solid=core.add(shell),raw=solid.getMesh();
    const mesh:MeshData={positions:new Float32Array(raw.vertProperties),indices:new Uint32Array(raw.triVerts),groups:Array.from(raw.runOriginalID,(id,i)=>({start:raw.runIndex[i],count:raw.runIndex[i+1]-raw.runIndex[i],materialIndex:id===core.originalID()?1:0}))};
    try{expect(surfaceArea(mesh,1)).toBeCloseTo(420,5);}finally{solid.delete();shell.delete();core.delete();}
  });
  const tube:CoreMetrics={metalVolume:1,envelopeVolume:2,solidFraction:.5,exposedArea:1000,slices:[{z:5,length:10,openArea:Math.PI*9,wettedPerimeter:Math.PI*6}]};
  it('matches the circular-tube pressure baseline and its expected trends',()=>{
    const a=performanceEstimate(tube,{...DEFAULT_SCENARIO,flow:2}),b=performanceEstimate(tube,{...DEFAULT_SCENARIO,flow:4});
    expect(a.pressurePa).toBeCloseTo(.191,2);expect(b.pressurePa).toBeCloseTo(2*a.pressurePa!,10);
    expect(b.outlet).toBeLessThan(a.outlet!);expect(performanceEstimate(tube,{...DEFAULT_SCENARIO,flow:2,h:80}).outlet).toBeGreaterThan(a.outlet!);
    expect(a.outlet).toBeGreaterThan(DEFAULT_SCENARIO.inlet);expect(a.outlet).toBeLessThan(DEFAULT_SCENARIO.coreTemperature);
  });
  it('withholds a friction number for closed sections and outside the laminar reference regime',()=>{
    const blocked=performanceEstimate({...tube,slices:[{z:5,length:10,openArea:0,wettedPerimeter:1}]},DEFAULT_SCENARIO);
    expect(blocked.pressurePa).toBeNull();expect(blocked.outlet).toBeNull();expect(blocked.power).toBeNull();
    expect(blocked.minArea).toBe(0);expect(blocked.minDh).toBe(0);
    expect(performanceEstimate(tube,{...DEFAULT_SCENARIO,flow:30}).pressurePa).toBeNull();expect(()=>performanceEstimate(tube,{...DEFAULT_SCENARIO,flow:0})).toThrow();
  });
});
