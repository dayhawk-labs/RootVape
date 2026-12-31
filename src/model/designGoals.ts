/** Goals guide exploration; they are metadata, never geometry validity rules. */
export const SEARCH_PATTERNS=['gyroid','diamond'] as const;
export type SearchPattern=typeof SEARCH_PATTERNS[number];
export interface DesignGoals {
 densityMin:number; densityMax:number;
 areaMode:'maximize'|'target'; areaTarget:number; // mm²
 minWall:number; minPassage:number; patterns:SearchPattern[]; areaBasis:'exposed'|'connected'; exploreTwist:boolean;
}
export const DEFAULT_GOALS:DesignGoals={densityMin:.45,densityMax:.55,areaMode:'maximize',areaTarget:3000,minWall:1.5,minPassage:2,patterns:['gyroid','diamond'],areaBasis:'connected',exploreTwist:true};
export function parseGoals(input:unknown):DesignGoals {
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Design goals must be an object.');
 const g=input as Record<string,unknown>;
 function number(key:string,min:number,max:number){const n=g[key];if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max)throw Error('Design goal '+key+' must be between '+min+' and '+max+'.');return n;}
 const densityMin=number('densityMin',.1,.9),densityMax=number('densityMax',.1,.9);
 if(densityMin>densityMax)throw Error('Minimum density must not exceed maximum density.');
 if(g.areaMode!=='maximize'&&g.areaMode!=='target')throw Error('Choose a surface-area goal.');
 if(!Array.isArray(g.patterns)||g.patterns.length<1||g.patterns.length>2||g.patterns.some(p=>!SEARCH_PATTERNS.includes(p))||new Set(g.patterns).size!==g.patterns.length)throw Error('Select Gyroid, Diamond, or both for exploration.');
 if(g.areaBasis!=='exposed'&&g.areaBasis!=='connected')throw Error('Choose exposed or connected surface area.');
 if(typeof g.exploreTwist!=='boolean')throw Error('Twist exploration must be true or false.');
 return {areaBasis:g.areaBasis,exploreTwist:g.exploreTwist,densityMin,densityMax,areaMode:g.areaMode,areaTarget:number('areaTarget',10,1000000),minWall:number('minWall',.1,5),minPassage:number('minPassage',.5,5),patterns:[...g.patterns]};
}
export interface GoalMeasurement {solidFraction:number;exposedArea:number;envelopeVolume:number;metalVolume:number;connectedArea?:number;airflowResolved?:boolean}
export const goalArea=(m:GoalMeasurement,g:DesignGoals)=>g.areaBasis==='connected'?(m.connectedArea??0):m.exposedArea;
export function goalMatch(m:GoalMeasurement,g:DesignGoals){
 const densityGap=Math.max(0,g.densityMin-m.solidFraction,m.solidFraction-g.densityMax);
 const areaGap=g.areaMode==='target'?Math.max(0,g.areaTarget-goalArea(m,g)):0;
 return {densityMet:densityGap<=1e-6,areaMet:areaGap<=1e-6,densityGap,areaGap,
  // Equal normalized deficits; neither unit's numeric magnitude controls the fit.
  deficit:densityGap/Math.max(.05,g.densityMax-g.densityMin)+areaGap/Math.max(1,g.areaTarget),
  areaPerVolume:m.envelopeVolume>0?10*m.exposedArea/m.envelopeVolume:0}; // cm² / cm³
}
export function rankGoalCandidates<T extends {metrics:GoalMeasurement;id:string}>(rows:readonly T[],g:DesignGoals):T[]{
 return [...rows].sort((a,b)=>{
  const am=goalMatch(a.metrics,g),bm=goalMatch(b.metrics,g);
  const bothA=am.densityMet&&am.areaMet,bothB=bm.densityMet&&bm.areaMet;
  const resolvedA=g.areaBasis==='exposed'||a.metrics.airflowResolved===true,resolvedB=g.areaBasis==='exposed'||b.metrics.airflowResolved===true;
  return Number(resolvedB)-Number(resolvedA)||Number(bothB)-Number(bothA)||am.deficit-bm.deficit||goalArea(b.metrics,g)-goalArea(a.metrics,g)||a.id.localeCompare(b.id);
 });
}
