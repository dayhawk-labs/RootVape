/** Exact vector cutaways and metric plot from the measured exploration records. */
import fs from 'node:fs';import path from 'node:path';import {renderToStaticMarkup} from 'react-dom/server';
import {GoalComparison} from '../src/ui/GoalComparison';import type {ExplorationResult} from '../src/exploration/search';
const folder=path.resolve(process.argv[2]??'.local-renders/goals-matrix-0150'),r=JSON.parse(fs.readFileSync(path.join(folder,'head-25-diffuser-injector.json'),'utf8')) as ExplorationResult;
const candidates=r.candidates.filter(c=>JSON.stringify(c.design.core)!==JSON.stringify(r.baseline!.design.core));const entries=[r.baseline!,...candidates.slice(0,2)];
const svg=renderToStaticMarkup(<svg xmlns="http://www.w3.org/2000/svg" width="980" height="620" viewBox="0 0 980 620">
 <style>{'text{font-family:Arial,sans-serif;fill:#315039} .goal-comparison text{font-size:9px} .title{font-size:21px;font-weight:bold} .label{font-size:15px} .small{font-size:12px}'}</style><rect width="980" height="620" fill="#f4f7ef"/>
 <text x="28" y="36" className="title">Density and exposed surface area — fixed 25 mm hardware</text>
 <text x="28" y="61" className="small">Actual Fine meshes · same shell and bowl interfaces · sampled constraints applied</text>
 <g transform="translate(30,95) scale(1.9)"><GoalComparison baseline={r.baseline} candidates={candidates} goals={r.baseline!.design.goals} selected={candidates[0]?.id??'current'} onSelect={()=>{}}/></g>
 <text x="38" y="440" className="label">Density goal: 45–55% metal</text><text x="38" y="466" className="label">Area is compared within the density range.</text><text x="38" y="502" className="small">○ Baseline · ● Gyroid · ◆ Diamond</text><text x="38" y="533" className="small">Area is geometric exposure, not a measured thermal rating.</text>
 {entries.map((c,i)=><g key={c.id} transform={'translate('+(550+i*138)+',100)'}><svg width="125" height="292" viewBox={c.thumbnail.viewBox}><path d={c.thumbnail.path} fill={i?'#658b50':'#9aab8b'}/></svg><text x="62" y="317" textAnchor="middle" className="label">{i?c.design.core.profile:'Baseline'}</text><text x="62" y="342" textAnchor="middle" className="label">{(c.metrics.solidFraction*100).toFixed(1)}% metal</text><text x="62" y="367" textAnchor="middle" className="label">{(c.metrics.exposedArea/100).toFixed(1)} cm²</text><text x="62" y="395" textAnchor="middle" className="small">{(10*c.metrics.exposedArea/c.metrics.envelopeVolume).toFixed(1)} cm²/cm³</text></g>)}
</svg>);
fs.mkdirSync('docs/images',{recursive:true});fs.writeFileSync('docs/images/goals-0150.svg',svg+'\n');
