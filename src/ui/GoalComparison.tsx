import {goalArea,type DesignGoals} from '../model/designGoals';
import type {GoalCandidate} from '../exploration/search';

export function GoalComparison({baseline,candidates,goals,selected,onSelect}:{baseline:GoalCandidate|null;candidates:GoalCandidate[];goals:DesignGoals;selected:string;onSelect:(id:string)=>void}){
 const points=[...(baseline?[baseline]:[]),...candidates];if(!points.length)return null;
 const minX=Math.max(0,Math.min(goals.densityMin,...points.map(p=>p.metrics.solidFraction))-.04),maxX=Math.min(1,Math.max(goals.densityMax,...points.map(p=>p.metrics.solidFraction))+.04);
 const maxY=Math.max(1,...points.map(p=>goalArea(p.metrics,goals)/100),goals.areaMode==='target'?goals.areaTarget/100:0)*1.15;
 const x=(value:number)=>36+(value-minX)/(maxX-minX)*208,y=(value:number)=>126-value/maxY*104;
 return <svg className="goal-comparison" width="264" height="158" viewBox="0 0 264 158" role="group" aria-label="Compare measured density and selected surface area">
  <rect x={x(goals.densityMin)} y="14" width={x(goals.densityMax)-x(goals.densityMin)} height="112" fill="#dfecd3"/>
  {goals.areaMode==='target'&&<><path d={'M36 '+y(goals.areaTarget/100)+'H248'} stroke="#947a40" strokeDasharray="4 3"/><text x="244" y={Math.max(13,y(goals.areaTarget/100)-4)} textAnchor="end">Area goal</text></>}
  <path d="M36 16V126H248" stroke="#9aab90" fill="none"/>
  <text x="36" y="141">{(minX*100).toFixed(0)}%</text><text x="247" y="141" textAnchor="end">{(maxX*100).toFixed(0)}%</text>
  <text x="142" y="155" textAnchor="middle">Metal density</text><text x="6" y="12">{goals.areaBasis==='connected'?'Connected':'Exposed'} · cm²</text><text x="31" y="27" textAnchor="end">{maxY.toFixed(0)}</text>
  {points.map(p=>{const current=p.id==='current',active=selected===p.id,label=(current?'Baseline':p.design.core.profile)+' · '+(p.metrics.solidFraction*100).toFixed(1)+'% metal · '+(goalArea(p.metrics,goals)/100).toFixed(1)+' cm²';return <g key={p.id} role="button" tabIndex={0} aria-label={label} aria-pressed={active} onClick={()=>onSelect(p.id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(p.id);}}} transform={'translate('+x(p.metrics.solidFraction)+','+y(goalArea(p.metrics,goals)/100)+')'}>
   <title>{label}</title><circle r="12" fill="transparent"/>{!current&&p.design.core.profile==='diamond'?<path d={active?'M0-7L7 0 0 7-7 0Z':'M0-5L5 0 0 5-5 0Z'} fill="#997a42" stroke={active?'#1c3f2b':'#527448'} strokeWidth={active?2:1}/>:<circle r={active?6:4} fill={current?'#f8faf4':'#426c43'} stroke={active?'#1c3f2b':'#527448'} strokeWidth={active?2:1}/>}
  </g>;})}
 </svg>;
}

export function ComparisonLegend(){return <ul className="comparison-legend" aria-label="Comparison plot legend"><li><svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="4" fill="#f8faf4" stroke="#527448" strokeWidth="1.5"/></svg>Baseline</li><li><svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="4" fill="#426c43"/></svg>Gyroid</li><li><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1 11 6 6 11 1 6Z" fill="#997a42" stroke="#527448"/></svg>Diamond</li><li><span className="density-key" aria-hidden="true"/>Density goal</li></ul>;}
