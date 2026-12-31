import {DisclosureSummary} from './DisclosureSummary';
import type {ReactNode} from 'react';
import type {GeometryResult} from '../geometry/types';
import {performanceEstimate,type Scenario} from '../model/performance';

export function PerformancePanel({result,scenario,controls}:{result:GeometryResult|null;scenario:Scenario;controls:ReactNode}) {
  const core=result?.coreMetrics,estimate=core?performanceEstimate(core,scenario):null;
  const max=core?Math.max(...core.slices.map(s=>s.openArea),1):1;
  const curve=core?.slices.map((s,i)=>(i?'L':'M')+(8+i/(core.slices.length-1)*244).toFixed(1)+','+(86-s.openArea/max*70).toFixed(1)).join(' ');
  return <details className="performance-panel"><DisclosureSummary>Core metrics &amp; heat / draw study</DisclosureSummary>
    <p className="study-label">ILLUSTRATIVE SCENARIO · NOT A PERFORMANCE PREDICTION</p>
    <p className="field-note">This is a “what if” calculation, not a measured draw or temperature result. Selecting a different supplier metal does not change it. Core temperature and heat-transfer strength are assumptions; the model does not solve heat conduction through the metal or cooling during a draw.</p>
    {core && <><dl className="study-metrics"><div><dt>Core air-contact area</dt><dd>{(core.exposedArea/100).toFixed(2)} cm²</dd></div><div><dt>Solid density</dt><dd>{(100*core.solidFraction).toFixed(1)}%</dd></div><div><dt>Core metal volume</dt><dd>{(core.metalVolume/1000).toFixed(3)} cm³</dd></div><div><dt>Area / core volume</dt><dd>{(10*core.exposedArea/core.envelopeVolume).toFixed(1)} cm²/cm³</dd></div><div><dt>Porosity</dt><dd>{(100*(1-core.solidFraction)).toFixed(1)}%</dd></div></dl>
    <p className="field-note">Density is metal volume / core envelope. Area counts exposed core surfaces and excludes buried fused joints; actual through-flow contact is unverified.</p></>}
    {controls}
    {core && estimate ? <><p className="study-label">SCENARIO OUTPUTS</p><dl className="study-metrics"><div><dt>Channel-friction baseline</dt><dd>{estimate.pressurePa===null?'Unavailable':estimate.pressurePa.toFixed(1)+' Pa'}</dd></div><div><dt>Isothermal outlet air</dt><dd>{estimate.outlet===null?'Unavailable':estimate.outlet.toFixed(0)+' °C'}</dd></div><div><dt>Air heating power</dt><dd>{estimate.power===null?'Unavailable':estimate.power.toFixed(1)+' W'}</dd></div><div><dt>Peak equivalent Reynolds</dt><dd>{estimate.maxRe.toFixed(0)}</dd></div></dl>
      <svg viewBox="0 0 260 100" role="img" aria-label="Sampled open area along the core, bottom to top"><path d="M8 88H252" stroke="#becbb1" fill="none"/><path d={curve} stroke="#567c4d" strokeWidth="2" fill="none"/><text x="8" y="99">Bottom</text><text x="232" y="99">Top</text></svg>
      <p className="field-note">24 axial sections · narrowest sampled opening {estimate.minArea?.toFixed(1)??'—'} mm². Section area does not prove a connected flow path. The Reynolds value checks whether the smooth-channel friction formula is within its chosen range; it does not validate this core’s actual flow.</p>
      {estimate.blocked && <p className="inline-warning">A sampled section is closed. Flow and heating estimates are unavailable.</p>}
      {estimate.maxRe>2300 && <p className="inline-warning">Equivalent Reynolds exceeds 2300. The laminar friction baseline is unavailable.</p>}
    </> : <p className="field-note">Build the current core to calculate this study.</p>}
    <p className="field-note">Reference models: smooth circular-channel friction and a uniformly hot core with your assumed convection coefficient. Turns, roughness, flow distribution, shell conduction, bowl, screens and bypass are unmodeled. Actual draw resistance and outlet temperature need measurements.</p>
  </details>;
}
