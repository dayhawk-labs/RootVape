import {beforeAll,describe,it,expect} from 'vitest';
import Module,{type ManifoldToplevel,type Vec3} from 'manifold-3d';
import {strFromU8,unzipSync} from 'fflate';
import {DEFAULT_DESIGN,TEMPLATES,fromTemplate,parseDesign,encodeDesign,coreDimensions} from '../src/model/design';
import {buildGeometry} from '../src/geometry/build';
import {honeycombLayout} from '../src/geometry/honeycomb';
import {prepareExport} from '../src/geometry/export';
import {inspectMesh,weldMesh,zeroArea} from '../src/geometry/mesh';
import {assessManufacturing} from '../src/manufacturing/report';
import {PreviewHistory} from '../src/ui/previewHistory';
import type {GeometryResult} from '../src/geometry/types';
let api:ManifoldToplevel;
beforeAll(async()=>{api=await Module();api.setup();});
const profiles=['honeycomb','diamond'] as const;
describe('cellular print geometries',()=>{
  it.each(TEMPLATES.flatMap(t=>profiles.flatMap(profile=>(['fused','separate'] as const).map(mode=>({id:t.id,profile,mode})))))(
    'exports connected, closed $id / $profile / $mode bodies',({id,profile,mode})=>{
      const d=fromTemplate(id);d.core.profile=profile;d.core.patternVersion='legacy';d.core.cellSize=7.5;d.core.twist=0;d.assembly.mode=mode;const r=buildGeometry(api,d);
      expect(r.stats.valid).toBe(true);expect(inspectMesh(r.section).valid).toBe(true);
      expect(r.printParts).toHaveLength(mode==='fused'?1:2);expect(r.printParts.every(p=>p.components===1)).toBe(true);
      const zip=unzipSync(prepareExport(d,r,'stl').bytes);
      for(const name of Object.keys(zip).filter(p=>p.endsWith('.stl'))){
        const b=zip[name],v=new DataView(b.buffer,b.byteOffset,b.byteLength),n=v.getUint32(80,true),p=new Float32Array(n*9);
        for(let i=0;i<n;i++)for(let j=0;j<9;j++)p[i*9+j]=v.getFloat32(84+50*i+12+j*4,true);
        expect(inspectMesh(weldMesh(p,Uint32Array.from({length:n*3},(_,i)=>i))).valid).toBe(true);
      }
    });
  it.each(profiles.flatMap(profile=>[0,3].map(extension=>({profile,extension}))))('regenerates detailed $profile with $extension mm extension and reopens its 3MF recipe',({profile,extension})=>{
    const d=structuredClone(DEFAULT_DESIGN);d.core.profile=profile;d.core.extensionDepth=extension;d.assembly.mode='separate';
    const r=buildGeometry(api,d,'fine');expect(r.stats.valid).toBe(true);expect(Math.min(...Array.from(r.printParts.find(p=>p.name==='Core')!.mesh.positions).filter((_,i)=>i%3===2))).toBeCloseTo(extension?-extension:coreDimensions(d).start,4);
    const zip=unzipSync(prepareExport(d,r,'3mf').bytes),recipe=parseDesign(JSON.parse(strFromU8(zip['Metadata/rootvape-project.json'])));
    expect(recipe.core).toEqual(d.core);expect(strFromU8(zip['3D/3dmodel.model'])).toContain('millimeter');
  });
  it.each([-120,0,120])('cuts real cell-to-cell openings in twisted honeycomb at %s degrees',twist=>{
    const d=structuredClone(DEFAULT_DESIGN);d.core.profile='honeycomb';d.assembly.mode='core';d.core.twist=twist;
    const w=honeycombLayout(d).windows.find(w=>Math.hypot(w.center[0],w.center[1])<4)!;expect(w).toBeDefined();
    const a=w.angle*Math.PI/180,offset=d.core.featureSize/2+.25;
    const from:Vec3=[w.center[0]-Math.cos(a)*offset,w.center[1]-Math.sin(a)*offset,w.center[2]],to:Vec3=[w.center[0]+Math.cos(a)*offset,w.center[1]+Math.sin(a)*offset,w.center[2]];
    for(const open of [true,false]) {
      d.core.variation=open?.5:0;const r=buildGeometry(api,d);expect(r.stats.valid).toBe(true);
      const m=r.printParts[0].mesh,solid=api.Manifold.ofMesh(new api.Mesh({numProp:3,vertProperties:m.positions,triVerts:m.indices}));
      try{expect(solid.rayCast(from,to).length).toBe(open?0:2);}finally{solid.delete();}
    }
  });
  it('retains open axial hex bores and staggers the crossflow windows',()=>{
    const d=structuredClone(DEFAULT_DESIGN);d.core.profile='honeycomb';d.assembly.mode='core';const layout=honeycombLayout(d),dim=coreDimensions(d);
    const [x,y]=layout.centers.find(c=>Math.hypot(...c)<dim.radius-d.core.cellSize/2)!;
    expect(new Set(layout.windows.map(w=>w.center[2].toFixed(4))).size).toBeGreaterThan(3);
    const r=buildGeometry(api,d),m=r.printParts[0].mesh,solid=api.Manifold.ofMesh(new api.Mesh({numProp:3,vertProperties:m.positions,triVerts:m.indices}));
    try{expect(solid.rayCast([x,y,dim.bottom-1],[x,y,dim.bottom+dim.totalHeight+1])).toHaveLength(0);}finally{solid.delete();}
  });
  it('uses profile-specific manufacturing language without asserting verified flow',()=>{
    for(const profile of profiles){const d=structuredClone(DEFAULT_DESIGN);d.core.profile=profile;const r=buildGeometry(api,d),report=assessManufacturing(d,r),checks=report.parts.flatMap(p=>p.checks);
      expect(checks.some(c=>c.id==='fin-flow')).toBe(false);expect(checks.find(c=>c.id===(profile==='diamond'?'diamond-wall':'honeycomb-windows'))?.status).toBe('unverified');}
  });
  it('imports v5 dimensions and twist unchanged and bounds honeycomb walls before CAD',()=>{
    const d=structuredClone(DEFAULT_DESIGN);d.core.profile='lamella';d.core.twist=95;
    expect(parseDesign({...d,schemaVersion:5})).toEqual({...d,body:{...d.body,baseThickness:1.2}});expect(JSON.parse(encodeDesign(d)).schemaVersion).toBe(19);
    d.core.profile='honeycomb';d.core.cellSize=4;d.core.featureSize=2;expect(()=>parseDesign(d)).toThrow(/40%/);
  });
  it('detects collinear export faces without discarding any nonzero-area triangle',()=>{
    const p=Float32Array.of(8,-.3,9,8,-.3,11,8,-.3,13);
    expect(zeroArea(p,0,1,2)).toBe(true);expect(inspectMesh({positions:p,indices:Uint32Array.of(0,1,2)}).degenerate).toBe(1);
    p[3]=8.000001;expect(zeroArea(p,0,1,2)).toBe(false);
  });
});
describe('previous-model history',()=>{
  it('keeps a matching design snapshot, rejects invalid replacements and replaces the ghost only with valid geometry',()=>{
    const history=new PreviewHistory();expect(history.last).toBeNull();const d=structuredClone(DEFAULT_DESIGN);
    const first={stats:{valid:true}} as GeometryResult,invalid={stats:{valid:false}} as GeometryResult,next={stats:{valid:true}} as GeometryResult;
    history.remember(first,d);d.core.profile='honeycomb';expect(history.last?.result).toBe(first);expect(history.last?.design.core.profile).toBe('gyroid');
    history.remember(invalid,d);expect(history.last?.result).toBe(first);
    history.remember(next,d);expect(history.last?.result).toBe(next);expect(history.last?.design.core.profile).toBe('honeycomb');
  });
});
