import {beforeAll,describe,expect,it} from 'vitest';
import Module,{type ManifoldToplevel} from 'manifold-3d';
import {unzipSync,strFromU8} from 'fflate';
import {loadPrintPreset} from '../src/model/presetCatalog';
import {buildGeometry} from '../src/geometry/build';
import {prepareExport} from '../src/geometry/export';
import {parseDesign} from '../src/model/design';
import {goalMatch} from '../src/model/designGoals';
import {applyGoalCandidate,explorationPlans,explorationIsCurrent,exploreDesign,lockedGeometry,measureCandidate} from '../src/exploration/search';
let api:ManifoldToplevel;beforeAll(async()=>{api=await Module();api.setup();});
describe('real-mesh goal exploration',()=>{
 it('searches measured candidates, preserves hardware, and round-trips the selected core and goals through export',()=>{
  const d=loadPrintPreset('head-20-injector');d.goals.patterns=['gyroid'];d.goals.exploreTwist=false;d.goals.areaBasis='exposed';d.goals.areaMode='target';d.goals.areaTarget=90000;
  const input=JSON.stringify(d),result=exploreDesign(api,d,()=>{},{maxVariants:4,timeBudgetMs:120000});
  expect(JSON.stringify(d)).toBe(input);expect(result.candidates.length).toBeGreaterThan(0);expect(result.baseline!.metrics.exposedArea).toBeGreaterThan(0);
  for(const c of result.candidates){expect(c.issues).toEqual([]);expect(c.sampledWall).toBeGreaterThanOrEqual(1.5);expect(lockedGeometry(c.design)).toBe(lockedGeometry(d));expect(c.thumbnail.path).toContain('M');expect(goalMatch(c.metrics,d.goals).areaMet).toBe(false);}
  const candidate=result.candidates[0],applied=applyGoalCandidate(d,candidate,result);expect(applied.core).toEqual(candidate.design.core);expect(applied.goals).toEqual(d.goals);expect(lockedGeometry(applied)).toBe(lockedGeometry(d));expect(explorationIsCurrent(applied,result)).toBe(true);
  // Rename and scenario changes are metadata; switching checked variants preserves them.
  applied.name='My manual project';applied.evaluation.flow=12;const again=applyGoalCandidate(applied,result.candidates.at(-1)!,result);expect(again.name).toBe(applied.name);expect(again.evaluation).toEqual(applied.evaluation);
  const model=buildGeometry(api,applied,'fine'),files=unzipSync(prepareExport(applied,model,'3mf').bytes),project=parseDesign(JSON.parse(strFromU8(files['Metadata/rootvape-project.json'])));
  expect(project.goals).toEqual(d.goals);expect(project.core).toEqual(candidate.design.core);expect(strFromU8(files['Metadata/manufacturing-notes.txt'])).toContain('exposed area target 900.00 cm²');
  const manual=structuredClone(d);manual.core.cellSize+=.2;expect(()=>applyGoalCandidate(manual,candidate,result)).toThrow(/changed/);
  const changedGoal=structuredClone(d);changedGoal.goals.minPassage=2.5;expect(()=>applyGoalCandidate(changedGoal,candidate,result)).toThrow(/changed/);
  const changedHardware=structuredClone(d);changedHardware.heating.coilDiameter+=.1;expect(()=>applyGoalCandidate(changedHardware,candidate,result)).toThrow(/changed/);
  const wrong={...candidate,design:{...candidate.design,body:{...candidate.design.body,length:candidate.design.body.length+1}}};expect(()=>applyGoalCandidate(d,wrong,result)).toThrow();
 });
 it('does not offer wall- or clearance-restricted geometry as a valid candidate',()=>{
  const d=loadPrintPreset('head-20-injector');d.core.cellSize=8;const c=measureCandidate(api,d,'thin',d.goals);expect(c.issues.length).toBeGreaterThan(0);
 });
 it('explains an impossible locked-wall goal without modifying the hardware',()=>{const d=loadPrintPreset('head-20-injector');d.goals.minWall=3;expect(()=>exploreDesign(api,d)).toThrow(/locked shell wall/);expect(d.body.wall).toBe(1.6);});
});

 it('explores twist explicitly, preserves the opt-out and bounds manual twist limits',()=>{const d=loadPrintPreset('head-20-injector');expect(explorationPlans(d)).toHaveLength(14);expect(new Set(explorationPlans(d).map(p=>p.twist))).toEqual(new Set([0,60,120,-60]));d.core.twist=700;expect(explorationPlans(d).every(p=>p.twist>=-720&&p.twist<=720)).toBe(true);d.goals.exploreTwist=false;expect(explorationPlans(d)).toHaveLength(10);expect(explorationPlans(d).every(p=>p.twist===700)).toBe(true);});
