import Module, { type Manifold, type ManifoldToplevel } from 'manifold-3d';
import { beforeAll, describe, expect, it, afterEach } from 'vitest';
import { unzipSync, strFromU8 } from 'fflate';
import { DEFAULT_DESIGN, TEMPLATES, fromTemplate, parseDesign, encodeDesign } from '../src/model/design';
import { buildGeometry } from '../src/geometry/build';
import { finLayout } from '../src/geometry/biomimetic';
import { fillSealedPockets } from '../src/geometry/repair';
import { inspectMesh, weldMesh } from '../src/geometry/mesh';
import { prepareExport } from '../src/geometry/export';
import { powderProbe } from '../src/manufacturing/probe';
import { assessManufacturing } from '../src/manufacturing/report';
import { geometryFixes } from '../src/model/geometryFixes';
let api: ManifoldToplevel;
beforeAll(async()=>{api=await Module();api.setup();});
afterEach(()=>new Promise<void>(resolve=>setImmediate(resolve)));
function meshOf(solid:Manifold) {const m=solid.getMesh();return weldMesh(m.vertProperties,m.triVerts);}
function arena(run:(own:(m:Manifold)=>Manifold)=>void){const owned=new Set<Manifold>();const own=(m:Manifold)=>{owned.add(m);return m;};try{run(own);}finally{[...owned].reverse().forEach(m=>m.delete());}}

describe('exact enclosed-pocket repair',()=>{
  it('fills a closed cavity while preserving a through-bore and a blind exterior pocket',()=>arena(own=>{
    const box=own(api.Manifold.cube([20,20,20]));
    const cavity=own(own(api.Manifold.cube([4,4,4])).translate([3,3,3]));
    const bore=own(own(api.Manifold.cylinder(22,2,2,32)).translate([14,14,-1]));
    const blind=own(own(api.Manifold.cube([3,3,4])).translate([10,3,18]));
    const solid=own(own(own(box.subtract(cavity)).subtract(bore)).subtract(blind));
    const result=fillSealedPockets(api,solid,own);
    expect(result.filled).toBe(1);expect(result.addedVolume).toBeCloseTo(64,5);
    expect(result.solid.rayCast([14,14,-1],[14,14,21])).toHaveLength(0);
    expect(result.solid.rayCast([11,4,19],[11,4,21])).toHaveLength(0);
    expect(result.solid.rayCast([5,5,5],[5,5,21])).toHaveLength(1);
    const mesh=meshOf(result.solid);expect(inspectMesh(mesh).valid).toBe(true);
    expect(powderProbe(result.solid,mesh,1).trapped).toBe(0);
  }));
  it('unions nested metal without losing a detached external metal body',()=>arena(own=>{
    const box=own(api.Manifold.cube([10,10,10]));
    const voidBox=own(own(api.Manifold.cube([6,6,6])).translate([2,2,2]));
    const island=own(own(api.Manifold.cube([1,1,1])).translate([4,4,4]));
    const external=own(own(api.Manifold.cube([2,2,2])).translate([15,0,0]));
    const hollow=own(box.subtract(voidBox)),solid=own(api.Manifold.union([hollow,island,external]));
    const result=fillSealedPockets(api,solid,own);
    expect(result.filled).toBe(1);expect(result.solid.volume()).toBeCloseTo(1008,5);expect(result.addedVolume).toBeCloseTo(215,5);
    const pieces=result.solid.decompose();pieces.forEach(own);expect(pieces).toHaveLength(2);
  }));
  it('leaves an open chamber and its narrow escape passage unchanged',()=>arena(own=>{
    const box=own(api.Manifold.cube([12,12,12])),cavity=own(own(api.Manifold.cube([6,6,6])).translate([3,3,3]));
    const vent=own(own(api.Manifold.cylinder(5,.7,.7,32)).translate([6,6,8]));
    const solid=own(own(box.subtract(cavity)).subtract(vent)),result=fillSealedPockets(api,solid,own);
    expect(result.solid).toBe(solid);expect(result.filled).toBe(0);expect(result.addedVolume).toBe(0);
  }));
});
const profiles=['coral','vascular','lamella'] as const;
describe('legacy biomimetic core construction',()=>{
  it.each([{seed:1.5},{seed:10000},{featureSize:.7},{variation:1.1},{closePockets:'yes'}])('rejects invalid organic controls %j',(values)=>{
    const d=structuredClone(DEFAULT_DESIGN);Object.assign(d.core,values);expect(()=>parseDesign(d)).toThrow();
  });
  it.each([-721,721,NaN])('rejects out-of-range fin twist %s',(twist)=>{const d=structuredClone(DEFAULT_DESIGN);d.core.twist=twist;expect(()=>parseDesign(d)).toThrow(/twist/);});
  it('keeps metal around the central opening of a narrow fin stem',()=>{const d=structuredClone(DEFAULT_DESIGN);d.core.profile='lamella';d.body.outerDiameter=40;d.core.extensionDepth=3;d.core.extensionDiameter=3;d.core.boreDiameter=2;expect(()=>parseDesign(d)).toThrow(/Fin stem/);});
  it.each(profiles)('round-trips all %s controls and preserves old recipes without silent repair',(profile)=>{
    const d=structuredClone(DEFAULT_DESIGN);d.core.profile=profile;d.core.patternVersion='legacy';d.core.seed=42;d.core.variation=.7;d.core.featureSize=1.5;
    expect(parseDesign(JSON.parse(encodeDesign(d)))).toEqual(d);
    const old=JSON.parse(JSON.stringify(DEFAULT_DESIGN));old.schemaVersion=3;delete old.core.seed;delete old.core.variation;delete old.core.featureSize;delete old.core.closePockets;delete old.core.twist;
    const migrated=parseDesign(old);expect(migrated.schemaVersion).toBe(19);expect(migrated.core.closePockets).toBe(false);expect(migrated.core.profile).toBe('gyroid');expect(migrated.core.twist).toBe(0);
  });
  it.each(TEMPLATES.flatMap(t=>profiles.flatMap(profile=>(['fused','separate'] as const).map(mode=>({id:t.id,profile,mode})))))('builds connected, closed $id / $profile / $mode metal',({id,profile,mode})=>{
    const d=fromTemplate(id);d.core.profile=profile;d.core.patternVersion='legacy';d.assembly.mode=mode;const r=buildGeometry(api,d);
    expect(r.stats.valid).toBe(true);if(profile==='coral')expect(r.stats.samplePitch).toBe(0);expect(r.stats.components).toBe(mode==='fused'?1:2);
    expect(inspectMesh(r.mesh).valid).toBe(true);expect(inspectMesh(r.section).valid).toBe(true);
    for(const part of r.printParts){expect(part.valid).toBe(true);expect(part.components).toBe(1);expect(inspectMesh(part.mesh).valid).toBe(true);}
    const report=assessManufacturing(d,r);expect(report.checks.find(c=>c.id==='pocket-repair')?.status).toBe('pass');
    const zip=unzipSync(prepareExport(d,r,'stl').bytes);
    expect(strFromU8(zip['manufacturing-notes.txt'])).toContain(profile);
    for(const name of Object.keys(zip).filter(n=>n.endsWith('.stl'))){const bytes=zip[name],view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),n=view.getUint32(80,true),p=new Float32Array(n*9);for(let i=0;i<n;i++)for(let j=0;j<9;j++)p[i*9+j]=view.getFloat32(84+i*50+12+j*4,true);expect(inspectMesh(weldMesh(p,Uint32Array.from({length:n*3},(_,i)=>i))).valid).toBe(true);}
  });
  it.each(profiles)('exports a fine %s mesh and optional internal outlet stem',(profile)=>{
    const d=structuredClone(DEFAULT_DESIGN);d.core.profile=profile;d.core.patternVersion='legacy';d.core.seed=42;d.core.extensionDepth=3;const r=buildGeometry(api,d,'fine');
    expect(r.stats.valid).toBe(true);expect(r.stats.bounds.min[2]).toBeCloseTo(-d.outlet.length,4);
    const zip=unzipSync(prepareExport(d,r,'3mf').bytes);expect(strFromU8(zip['3D/3dmodel.model'])).toContain('millimeter');expect(JSON.parse(strFromU8(zip['Metadata/rootvape-project.json'])).core.seed).toBe(42);
  });
  it.each(profiles)('keeps a sleeveless %s fin study open rather than filling most of its envelope',(profile)=>{
    const d=structuredClone(DEFAULT_DESIGN);d.core.profile=profile;d.core.patternVersion='legacy';d.assembly.mode='core';d.assembly.sleeveWall=0;d.core.hubDiameter=3.5;const r=buildGeometry(api,d),p=r.printParts[0].mesh;
    const h=r.stats.bounds.max[2]-r.stats.bounds.min[2],R=(d.body.outerDiameter-2*d.body.wall-d.assembly.clearance)/2;
    expect(r.stats.volume/(Math.PI*R*R*h)).toBeLessThan(.66);
    const solid=api.Manifold.ofMesh(new api.Mesh({numProp:3,vertProperties:p.positions,triVerts:p.indices}));
    try{expect(solid.rayCast([0,0,2],[0,0,28])).toHaveLength(0);}finally{solid.delete();}
  });
  it.each(profiles.flatMap(profile=>([-180,90,180] as const).map(twist=>({profile,twist}))))('builds valid $profile at $twist degrees of actual twist',({profile,twist})=>{
    const d=structuredClone(DEFAULT_DESIGN);d.core.profile=profile;d.core.patternVersion='legacy';d.core.twist=twist;const r=buildGeometry(api,d);expect(r.stats.valid).toBe(true);expect(inspectMesh(r.section).valid).toBe(true);
    d.core.twist=0;const straight=buildGeometry(api,d);expect(r.mesh.positions).not.toEqual(straight.mesh.positions);
  });
  it('uses the stored seed deterministically and changes the actual branch paths',()=>{
    const d=structuredClone(DEFAULT_DESIGN);d.core.profile='coral';const a=finLayout(d).paths,b=finLayout(d).paths;expect(a).toEqual(b);
    d.core.seed=42;expect(finLayout(d).paths).not.toEqual(a);
  });
});
describe('actionable geometry fixes',()=>{
  it('offers validated, undoable recipes and never changes the input',()=>{
    const d=structuredClone(DEFAULT_DESIGN);d.core.profile='vascular';d.core.closePockets=false;d.core.outletGap=.8;
    const before=encodeDesign(d),fixes=geometryFixes(d,null);expect(fixes.map(f=>f.id)).toEqual(['pockets','plenum']);
    for(const fix of fixes)expect(()=>parseDesign(fix.design)).not.toThrow();expect(encodeDesign(d)).toBe(before);
    expect(fixes.find(f=>f.id==='plenum')!.design.core.outletGap).toBe(d.manufacturing.powderTarget);
  });
  it('never widens a passage by thickening the revised vascular fins',()=>{
    const d=structuredClone(DEFAULT_DESIGN);d.core.profile='vascular';expect(geometryFixes(d,null).some(f=>f.id==='vascular')).toBe(false);
  });
});
