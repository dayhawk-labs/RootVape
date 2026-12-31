import {analyzeAirflow,type AirflowResult} from '../airflow/analyze';
import type {ManifoldToplevel} from 'manifold-3d';
import {coreDimensions,geometryKey,parseDesign,type Design} from '../model/design';
import {goalMatch,parseGoals,rankGoalCandidates,type DesignGoals,type GoalMeasurement,type SearchPattern} from '../model/designGoals';
import {isSheetProfile} from '../model/coreProfiles';
import {coilFit} from '../model/coil';
import {processProfile} from '../manufacturing/profiles';
import {screenManufacturing} from '../manufacturing/report';
import {screeningSummary} from '../manufacturing/screeningSummary';
import {buildGeometry} from '../geometry/build';
import type {GeometryResult} from '../geometry/types';

export interface SectionThumbnail {path:string;viewBox:string}
export interface GoalCandidate {
 id:string; design:Design; metrics:GoalMeasurement; thumbnail:SectionThumbnail;
 sampledWall:number|null; passageTarget:number; issues:string[]; reviewCount:number; airflow?:AirflowResult;
}
export interface ExplorationResult {
 sourceKey:string; goalsKey:string; baseline:GoalCandidate|null; candidates:GoalCandidate[];
 attempted:number; rejected:number; unchanged:number; timedOut:boolean; elapsedMs:number; reasons:string[];
}
export const explorationKey=(d:Design)=>{const {goals:_goals,name:_name,evaluation:_evaluation,...physical}=parseDesign(d);return JSON.stringify(physical);};
export const goalsKey=(g:DesignGoals)=>JSON.stringify(parseGoals(g));
export function lockedGeometry(d:Design){const {core:_core,goals:_goals,name:_name,evaluation:_evaluation,...locked}=parseDesign(d);return JSON.stringify(locked);}
export function explorationIsCurrent(current:Design,result:ExplorationResult){
 const key=explorationKey(current);return goalsKey(current.goals)===result.goalsKey&&(key===result.sourceKey||result.candidates.some(c=>explorationKey(c.design)===key));
}
export function applyGoalCandidate(current:Design,candidate:GoalCandidate,result:ExplorationResult){
 if(!explorationIsCurrent(current,result))throw Error('The design or goals changed. Generate variants again before applying one.');
 if(!result.candidates.some(c=>c.id===candidate.id&&geometryKey(c.design)===geometryKey(candidate.design)))throw Error('This variant is not part of the current exploration.');
 if(lockedGeometry(current)!==lockedGeometry(candidate.design))throw Error('This variant changes locked hardware. Generate variants again.');
 if(candidate.issues.length)throw Error('This variant did not clear its sampled constraints.');
 return parseDesign({...current,core:{...candidate.design.core}});
}
export function sectionThumbnail(result:GeometryResult):SectionThumbnail {
 const m=result.section,p=m.positions,commands:string[]=[];
 const bounds=result.stats.bounds,w=bounds.max[0]-bounds.min[0],h=bounds.max[2]-bounds.min[2],pad=Math.max(w,h)*.06;
 for(let i=0;i<m.indices.length;i+=3){const ids=[m.indices[i]*3,m.indices[i+1]*3,m.indices[i+2]*3];if(ids.every(id=>Math.abs(p[id+1])<1e-5))commands.push(ids.map((id,j)=>(j?'L':'M')+p[id].toFixed(3)+','+(-p[id+2]).toFixed(3)).join('')+'Z');}
 return {path:commands.join(''),viewBox:[bounds.min[0]-pad,-bounds.max[2]-pad,w+2*pad,h+2*pad].join(' ')};
}
export function explorationProblem(d:Design,g:DesignGoals):string|null {
 if(d.assembly.mode==='shell')return 'Choose an output containing a core to explore heat-exchanger variants.';
 const fit=coilFit(d);if(!fit.coreOnly&&fit.errors.length)return 'Resolve coil fit first: '+fit.errors[0];
 const minimum=Math.max(g.minWall,processProfile(d.manufacturing.profile).minFeature??0);
 if(d.assembly.mode!=='core'&&d.body.wall+1e-8<minimum)return 'The locked shell wall is below the requested wall screen. Adjust Shell wall under Envelope or lower the goal.';
 return null;
}
function metrics(result:GeometryResult):GoalMeasurement {
 if(!result.coreMetrics)throw Error('This result has no core measurements.');
 const {solidFraction,exposedArea,envelopeVolume,metalVolume}=result.coreMetrics;return {solidFraction,exposedArea,envelopeVolume,metalVolume};
}
export function measureCandidate(api:ManifoldToplevel,d:Design,id:string,g:DesignGoals):GoalCandidate {
 const result=buildGeometry(api,d,'fine');
 if(!result.stats.valid||result.printParts.some(p=>!p.valid||p.components!==1))throw Error('Disconnected or invalid print geometry.');
 // Additional search constraints can be stricter than the saved screening settings.
 // This temporary check recipe never replaces the user's hardware or process inputs.
 const checked=structuredClone(d);checked.manufacturing.powderTarget=Math.max(d.manufacturing.powderTarget,g.minPassage);
 const report=screenManufacturing(api,checked,result),summary=screeningSummary(report),issues=summary.issues.map(c=>c.summary);
 const profile=processProfile(d.manufacturing.profile),minimum=Math.max(g.minWall,profile.minFeature??0);
 const chords=report.parts.map(p=>p.evidence?.minChord??null);
 const sampledWall=chords.some(n=>n===null)?null:Math.min(...chords as number[]);
 if(sampledWall===null||sampledWall+1e-8<minimum||(profile.strictMinimum&&sampledWall<=profile.minFeature!))issues.push('Sampled wall does not meet the requested or supplier limit.');
 if(!summary.complete)issues.push('Some sampled checks are inconclusive.');
 const airflow=analyzeAirflow(api,d,result),m=metrics(result);
 return {airflow,id,design:d,metrics:{...m,connectedArea:airflow.area.through,airflowResolved:airflow.hasRoute&&(!airflow.refinement||airflow.refinement.hasRoute)&&airflow.ambiguousColumns===0&&airflow.area.unresolved/Math.max(1,airflow.area.exposed)<.15},thumbnail:sectionThumbnail(result),sampledWall,passageTarget:checked.manufacturing.powderTarget,issues:[...new Set(issues)],reviewCount:summary.reviews.length};
}
export function explorationPlans(base:Design){
 const g=base.goals;
 const target=(g.densityMin+g.densityMax)/2,diameter=2*coreDimensions(base).radius;
 const width=g.densityMax-g.densityMin;
 const samples=[{factor:1,target,turn:0},...(g.exploreTwist?[{factor:1,target,turn:60}]:[]),{factor:.8,target,turn:0},{factor:1.2,target,turn:g.exploreTwist?120:0},{factor:1,target:g.densityMin+.15*width,turn:0},{factor:1,target:g.densityMax-.15*width,turn:0},...(g.exploreTwist?[{factor:1,target,turn:-60}]:[])];
 const plans=samples.flatMap(sample=>g.patterns.map(pattern=>{
  const preferred=base.core.profile===pattern?base.core.cellSize:(pattern==='gyroid'?13:14)*diameter/17.2;
  return {pattern,twist:Math.max(-720,Math.min(720,(isSheetProfile(base.core.profile)?base.core.twist:0)+sample.turn)),target:sample.target,cell:Number(Math.min(24,Math.max(4,preferred*sample.factor)).toFixed(2))};
 }));
 return plans;
}
/** Bounded local exploration, not a global optimizer or a flow/temperature solver. */
export function exploreDesign(api:ManifoldToplevel,input:Design,onProgress:(message:string)=>void=()=>{},options:{maxVariants?:number;timeBudgetMs?:number}={}):ExplorationResult {
 const base=parseDesign(input),g=parseGoals(base.goals),problem=explorationProblem(base,g);if(problem)throw Error(problem);
 const start=performance.now(),timeBudget=options.timeBudgetMs??90000,limit=Math.min(14,Math.max(1,options.maxVariants??14));
 const output:ExplorationResult={sourceKey:explorationKey(base),goalsKey:goalsKey(g),baseline:null,candidates:[],attempted:0,rejected:0,unchanged:0,timedOut:false,elapsedMs:0,reasons:[]};
 onProgress('Measuring your current design at Fine detail…');
 try{output.baseline=measureCandidate(api,base,'current',g);}catch(error){output.reasons.push('Current design: '+String(error));}
 const plans=explorationPlans(base);
 const unique=new Set<string>();
 for(const [index,plan]of plans.entries()){
  if(output.attempted>=limit)break;
  if(performance.now()-start>timeBudget){output.timedOut=true;break;}
  output.attempted++;onProgress('Variant '+output.attempted+' / '+Math.min(limit,plans.length)+' · '+plan.pattern+' · measuring density and area…');
  try{
   const d=makeVariant(base,plan.pattern,plan.cell,plan.twist);let threshold=(plan.pattern==='gyroid'?.75:.6)*plan.target/.5;
   for(let pass=0;pass<3;pass++){
    d.core.density=Math.min(1.1,Math.max(.35,threshold));const quick=buildGeometry(api,d,'preview'),m=metrics(quick);
    if(Math.abs(m.solidFraction-plan.target)<.008)break;
    threshold=d.core.density*plan.target/Math.max(.05,m.solidFraction);
   }
   parseDesign(d);const key=geometryKey(d);if(key===geometryKey(base)||unique.has(key)){output.unchanged++;continue;}unique.add(key);
   onProgress('Variant '+output.attempted+' / '+Math.min(limit,plans.length)+' · Fine wall and passage checks…');
   const candidate=measureCandidate(api,d,'variant-'+index,g);
   if(candidate.issues.length){output.rejected++;output.reasons.push(plan.pattern+' '+plan.cell.toFixed(1)+' mm / '+plan.twist+'°: '+candidate.issues[0]);continue;}
   output.candidates.push(candidate);
  }catch(error){output.rejected++;output.reasons.push(plan.pattern+' '+plan.cell.toFixed(1)+' mm / '+plan.twist+'°: '+(error instanceof Error?error.message:String(error)));}
 }
 output.candidates=rankGoalCandidates(output.candidates,g).slice(0,6);output.elapsedMs=performance.now()-start;
 return output;
}
function makeVariant(base:Design,profile:SearchPattern,cellSize:number,twist:number):Design {
 const d=structuredClone(base);d.core={...d.core,profile,patternVersion:'revised',cellSize,twist};return d;
}
export function candidateTargetText(candidate:GoalCandidate,g:DesignGoals){if(g.areaBasis==='connected'&&!candidate.metrics.airflowResolved)return 'Connected-area evidence limited · inspect airflow';const match=goalMatch(candidate.metrics,g);if(g.areaMode==='maximize')return match.densityMet?'Within density range · ranked by area':'Density outside goal range';return match.densityMet&&match.areaMet?'Within both goals':!match.densityMet&&!match.areaMet?'Below area goal · density outside range':!match.densityMet?'Density outside goal range':'Below surface-area goal';}
