import {beforeAll,describe,expect,it} from 'vitest';
import Module,{type ManifoldToplevel} from 'manifold-3d';
import {renderToStaticMarkup} from 'react-dom/server';
import {strFromU8,unzipSync} from 'fflate';
import {XMLParser} from 'fast-xml-parser';
import {DEFAULT_DESIGN,changedDesign,geometryKey,parseDesign,type Design} from '../src/model/design';
import {buildGeometry} from '../src/geometry/build';
import {prepareExport,toSTL} from '../src/geometry/export';
import {inspectMesh,weldMesh} from '../src/geometry/mesh';
import {screeningSnapshot} from '../src/geometry/identity';
import type {GeometryResult,MeshData} from '../src/geometry/types';
import {assessmentContext} from '../src/manufacturing/assessment';
import {assessManufacturing,reportText,screenManufacturing} from '../src/manufacturing/report';
import {probePart} from '../src/manufacturing/probe';
import {geometryFixes} from '../src/model/geometryFixes';
import {CheckList,PrintChecks} from '../src/ui/PrintChecks';
import {WorkerTask,type JobWorker} from '../src/ui/WorkerTask';
import {APP_VERSION} from '../src/model/version';
import pkg from '../package.json';

let api:ManifoldToplevel;
beforeAll(async()=>{api=await Module();api.setup();});
const design=()=>{const d=structuredClone(DEFAULT_DESIGN);d.core.profile='channels';d.assembly.mode='core';return d;};
function boxMesh(x=0):MeshData {
  const box=api.Manifold.cube([2,2,2]),solid=box.translate([x,0,0]);
  try{const m=solid.getMesh();return weldMesh(new Float32Array(m.vertProperties),new Uint32Array(m.triVerts));}finally{solid.delete();box.delete();}
}
function fixture(mesh:MeshData,d:Design):GeometryResult {
  return {geometryKey:geometryKey(d),mesh,section:mesh,parts:[],repairs:[],coreMetrics:null,printParts:[{name:'Core',mesh,valid:true,components:1}],stats:{quality:'fine',samplePitch:0,valid:true,components:1,triangles:mesh.indices.length/3,volume:8,surfaceArea:24,boundaryEdges:0,elapsedMs:0,bounds:inspectMesh(mesh).bounds},notes:[]};
}

describe('current geometry and actual mesh evidence',()=>{
  it('rejects a different recipe even when no screening report was supplied',()=>{
    const d=design(),r=buildGeometry(api,d),changed=changedDesign(d,'body','wall',1.5);
    expect(()=>assessManufacturing(changed,r)).toThrow(/older design/);
    expect(()=>screenManufacturing(api,changed,r)).toThrow(/older design/);
    expect(()=>prepareExport(changed,r,'stl')).toThrow(/older design/);
    const named={...d,name:'Renamed project',evaluation:{...d.evaluation,flow:12}};
    expect(()=>prepareExport(named,r,'stl')).not.toThrow();
  });
  it('recognizes a reordered but equivalent project instead of falsely calling its geometry stale',()=>{
    const d=design(),r=fixture(boxMesh(),d),reordered=Object.fromEntries(Object.entries(d).reverse()) as unknown as Design;
    reordered.body=Object.fromEntries(Object.entries(d.body).reverse()) as Design['body'];
    expect(geometryKey(reordered)).toBe(geometryKey(d));expect(()=>assessManufacturing(reordered,r)).not.toThrow();
  });
  it('independently detects loose closed pieces despite optimistic stored flags',()=>{
    const d=design(),a=boxMesh(),b=boxMesh(4),mesh={positions:Float32Array.from([...a.positions,...b.positions]),indices:Uint32Array.from([...a.indices,...b.indices.map(i=>i+a.positions.length/3)])};
    const r=fixture(mesh,d),scan=inspectMesh(mesh,true);
    expect(scan.valid).toBe(true);expect(scan.components).toBe(2);
    expect(assessManufacturing(d,r).parts[0].checks.find(c=>c.id==='topology')?.status).toBe('warning');
    expect(()=>prepareExport(d,r,'3mf')).toThrow(/Each print part/);
    expect(()=>screenManufacturing(api,d,r)).toThrow(/one closed piece/);
  });
  it('rejects malformed indexing and opened surfaces before packaging',()=>{
    const d=design(),r=fixture(boxMesh(),d);
    r.printParts[0].mesh.indices=r.printParts[0].mesh.indices.slice(0,-3);
    expect(()=>prepareExport(d,r,'stl')).toThrow(/Each print part/);
    expect(inspectMesh({positions:Float32Array.of(0,0,0,1),indices:Uint32Array.of(0,0)}).valid).toBe(false);
  });
  it.each(['mesh','direction','angle','target'] as const)('rejects scan evidence with a mismatched %s',kind=>{
    const d=design(),r=fixture(boxMesh(),d),probe=probePart(api,r.mesh,'+Z',45,2);
    if(kind==='mesh')probe.meshKey='wrong';
    if(kind==='direction')d.manufacturing.buildAxis='-X';
    if(kind==='angle')d.manufacturing.supportAngle=55;
    if(kind==='target')d.manufacturing.powderTarget=3;
    expect(()=>assessManufacturing(d,r,[probe])).toThrow(/different geometry or print settings/);
  });
  it('reuses an immutable UI assessment without changing results, but does not reuse it for another result',()=>{
    const d=design(),r=fixture(boxMesh(),d),context=assessmentContext(r);
    expect(assessManufacturing(d,r,undefined,undefined,context)).toEqual(assessManufacturing(d,r));
    expect(()=>assessManufacturing(d,{...r},undefined,undefined,context)).toThrow(/another model/);
    const altered=structuredClone(r);altered.printParts[0].mesh.indices=altered.printParts[0].mesh.indices.slice(0,-3);
    expect(()=>prepareExport(d,altered,'stl',assessManufacturing(d,r))).toThrow(/Each print part/);
  });
  it('sends the same print evidence without display geometry or detached viewer buffers',()=>{
    const d=design(),r=buildGeometry(api,d),copy=screeningSnapshot(r);
    expect(copy.parts).toEqual([]);expect(copy.section.positions.byteLength).toBe(0);
    expect(copy.printParts).toBe(r.printParts);expect(copy.mesh).toBe(r.mesh);
    expect(assessManufacturing(d,copy).meshKey).toBe(assessManufacturing(d,r).meshKey);
    expect(r.section.positions.length).toBeGreaterThan(0);
  });
  it('preserves worker assessment identity through structured clone without copying duplicate mesh graphs',()=>{
    const d=design(),result=fixture(boxMesh(),d),assessment=assessmentContext(result),copy=structuredClone({result,assessment});
    expect(copy.assessment.result).toBe(copy.result);
    expect(assessManufacturing(d,copy.result,undefined,undefined,copy.assessment).meshKey).toBe(assessment.meshKey);
  });
});

describe('actionable and honest checks',()=>{
  it('gives every check a meaning and next step, including things the app cannot fix',()=>{
    const d=design();d.manufacturing.profile='jlc-316l';const r=buildGeometry(api,d),report=screenManufacturing(api,d,r);
    for(const c of [...report.checks,...report.parts.flatMap(p=>p.checks)]){
      expect(c.summary.length).toBeGreaterThan(20);expect(c.action.length).toBeGreaterThan(30);
      expect(['geometry','dimensions','sampled','manual']).toContain(c.method);
    }
    expect(report.version).toBe(2);expect(reportText(report)).toContain('Next step:');
    expect(report.checks.find(c=>c.id==='material')?.status).toBe('unverified');
    const unknown=report.parts[0].checks.find(c=>c.id==='powder')!;
    expect(unknown.status).toBe('unverified');expect(unknown.action).toContain('not a cleaning certificate');
  });
  it('changes real geometry and resolves the selected wall and cold-fit concerns after regeneration',()=>{
    const d=design();d.assembly.mode='separate';d.manufacturing.profile='jlc-316l';d.body.wall=1.4;d.body.baseThickness=1.2;
    const before=JSON.stringify(d),r=buildGeometry(api,d),report=assessManufacturing(d,r),fixes=geometryFixes(d,report);
    for(const [id,checkId] of [['wall','shell-wall'],['clearance','fit'],['base','base-web']] as const){
      const fix=fixes.find(f=>f.id===id)!;expect(fix).toBeDefined();expect(()=>parseDesign(fix.design)).not.toThrow();
      const next=buildGeometry(api,fix.design),updated=assessManufacturing(fix.design,next);
      expect(next.stats.valid).toBe(true);expect(next.mesh.positions).not.toEqual(r.mesh.positions);
      expect([...updated.checks,...updated.parts.flatMap(p=>p.checks)].filter(c=>c.id===checkId).every(c=>c.status==='pass')).toBe(true);
      const ledge=updated.parts.flatMap(p=>p.checks).find(c=>c.id==='base-web')!;
      expect(ledge.status).toBe(id==='base'?'pass':'warning');expect(ledge.action).not.toContain('fixed at');
    }
    expect(JSON.stringify(d)).toBe(before);
  });
  it('keeps an enlarged outlet gap unverified for physical cleaning, rather than falsely passing it',()=>{
    const d=design();d.assembly.mode='fused';d.core.outletGap=.8;
    const r=buildGeometry(api,d),report=assessManufacturing(d,r),fix=geometryFixes(d,report).find(f=>f.id==='plenum')!;
    const updated=assessManufacturing(fix.design,buildGeometry(api,fix.design));
    expect(updated.checks.find(c=>c.id==='plenum')?.status).toBe('unverified');
  });
  it('does not offer an out-of-range fit change or reduce the stated tolerance to hide the problem',()=>{
    const d=design();d.manufacturing.profile='jlc-316l';d.manufacturing.matingTolerance=.9;
    const r=fixture(boxMesh(),d),report=assessManufacturing(d,r),before=JSON.stringify(d);
    expect(report.checks.find(c=>c.id==='fit')?.status).toBe('warning');
    expect(geometryFixes(d,report).some(f=>f.id==='clearance')).toBe(false);expect(JSON.stringify(d)).toBe(before);
  });
  it('does not thicken a diffuser in a way that worsens an existing coil collision',()=>{
    const d=design();d.assembly.mode='fused';d.outlet.kind='diffuser';d.outlet.diameter=22;d.manufacturing.profile='jlc-316l';
    const r=fixture(boxMesh(),d),report=assessManufacturing(d,r);
    expect(report.checks.find(c=>c.id==='coil-zone')?.status).toBe('warning');
    expect(geometryFixes(d,report).some(f=>f.id==='wall')).toBe(false);
  });
  it('shows guidance and issue-specific repair buttons, with technical evidence in a disclosure',()=>{
    const d=design();d.assembly.mode='separate';d.manufacturing.profile='jlc-316l';const r=buildGeometry(api,d),report=assessManufacturing(d,r);
    const fit=report.checks.find(c=>c.id==='fit')!,html=renderToStaticMarkup(<CheckList checks={[fit]} fixes={geometryFixes(d,report)} onFix={()=>{}}/>);
    expect(html).toContain('Needs attention');expect(html).toContain('Next step:');expect(html).toContain('Set core clearance to 0.65 mm');expect(html).toContain('Measurements and method');
    const failure=renderToStaticMarkup(<PrintChecks design={d} result={r} report={report} busy={false} error="Worker could not start" onPatch={()=>{}} field={()=>null} runChecks={()=>{}} onFix={()=>{}} onReview={()=>{}}/>);
    expect(failure).toContain('role="alert"');expect(failure).toContain('Worker could not start');expect(failure).toContain('Filter check results');
  });
});

describe('portable print output',()=>{
  it('writes unchanged STL vertices with finite unit normals',()=>{
    const mesh=boxMesh(),bytes=toSTL(mesh),view=new DataView(bytes.buffer),n=view.getUint32(80,true);
    expect(n).toBe(mesh.indices.length/3);
    for(let i=0;i<n;i++){
      expect(Math.hypot(...[0,1,2].map(j=>view.getFloat32(84+i*50+j*4,true)))).toBeCloseTo(1,6);
      for(let j=0;j<9;j++)expect(view.getFloat32(84+i*50+12+j*4,true)).toBe(mesh.positions[mesh.indices[i*3+Math.floor(j/3)]*3+j%3]);
    }
  });
  it.each(['core','fused'] as const)('places a single %s 3MF on the bed and records its CAD-coordinate translation',mode=>{
    const d=design();d.assembly.mode=mode;const r=buildGeometry(api,d),zip=unzipSync(prepareExport(d,r,'3mf').bytes);
    const model=new XMLParser({ignoreAttributes:false,parseAttributeValue:true}).parse(strFromU8(zip['3D/3dmodel.model'])).model;
    const vertices=model.resources.object.mesh.vertices.vertex;
    expect(Math.min(...vertices.map((v:Record<string,number>)=>v['@_z']))).toBeCloseTo(0,6);
    const placement=JSON.parse(strFromU8(zip['Metadata/print-placement.json']));
    expect(placement.parts[0].translationMm[2]).toBeCloseTo(-r.stats.bounds.min[2],6);
    expect(model.metadata.find((m:Record<string,string>)=>m['@_name']==='Application')['#text']).toBe('RootVape '+APP_VERSION);
  });
  it('keeps application and package versions synchronized',()=>expect(pkg.version).toBe(APP_VERSION));
});

describe('worker cancellation and recoverable failures',()=>{
  function fake(){return {onmessage:null,onerror:null,terminate(){},postMessage(){}} as JobWorker;}
  function emit(worker:JobWorker,id:number){(worker.onmessage as ((e:MessageEvent)=>void))({data:{id,type:'done'}} as MessageEvent);}
  it('rejects queued completion after cancellation and superseding jobs',()=>{
    const task=new WorkerTask(),first=fake(),second=fake(),seen:number[]=[];
    task.start(()=>first,{id:1},()=>true,d=>seen.push(d.id),()=>{});
    const queued=first.onmessage as ((e:MessageEvent)=>void);task.cancel();queued({data:{id:1}} as MessageEvent);
    task.start(()=>second,{id:2},()=>true,d=>seen.push(d.id),()=>{});queued({data:{id:1}} as MessageEvent);emit(second,1);emit(second,2);
    expect(seen).toEqual([2]);task.cancel();
  });
  it('rejects a result when the recipe changed before cancellation cleanup',()=>{
    const task=new WorkerTask(),worker=fake(),seen:number[]=[];let current=true;
    task.start(()=>worker,{id:1},()=>current,d=>seen.push(d.id),()=>{});current=false;emit(worker,1);
    expect(seen).toEqual([]);task.cancel();
  });
  it('reports startup and cloning failures and permits a subsequent retry',()=>{
    const task=new WorkerTask(),errors:string[]=[],worker=fake(),seen:number[]=[];
    task.start(()=>{throw Error('Worker startup blocked');},{id:1},()=>true,()=>{},e=>errors.push(e));
    task.start(()=>({...fake(),postMessage(){throw Error('Clone failed');}}),{id:2},()=>true,()=>{},e=>errors.push(e));
    task.start(()=>worker,{id:3},()=>true,d=>seen.push(d.id),e=>errors.push(e));emit(worker,3);
    expect(errors).toEqual(['Worker startup blocked','Clone failed']);expect(seen).toEqual([3]);task.cancel();
  });
});
