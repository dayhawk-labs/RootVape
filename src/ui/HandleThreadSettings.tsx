import {useState} from 'react';
import type {Design} from '../model/design';
import {THREAD_STANDARDS,matchingThread} from '../model/threadStandards';
import {applyThreadStandard,refineHandleMount,type ThreadPreparation} from '../model/handleThreads';
import {handlePlan} from '../manufacturing/handlePlan';
import {DisclosureSummary} from './DisclosureSummary';
import type {HardwareField} from './HardwareSettings';
export function HandleThreadSettings({design:d,onChange,field,onReviewMaterial}:{design:Design;onChange:(d:Design)=>void;field:HardwareField;onReviewMaterial?:()=>void}){
 const [error,setError]=useState(''),[custom,setCustom]=useState(false),p=handlePlan(d),h=d.handle,t=matchingThread(h),supplier=h.prep==='supplier-tap';
 const resize=(id:string,prep:ThreadPreparation)=>{try{onChange(applyThreadStandard(d,id,prep));setError('');}catch(e){setError((e as Error).message);}};
 const refit=(prep:ThreadPreparation)=>{try{onChange(refineHandleMount(d,prep));setError('');}catch(e){setError((e as Error).message);}};
 const choose=(id:string)=>{if(id==='custom'&&h.prep!=='legacy'){setCustom(true);return;}resize(id==='custom'?(t?.id??'m4'):id,h.prep==='tap-ready'?'tap-ready':'supplier-tap');setCustom(id==='custom');};
 return <section className="thread-settings" aria-label="Handle and heatsink thread planning">
  <label className="select-label">Thread standard<select aria-label="Handle / heatsink thread standard" value={custom?'custom':h.prep==='legacy'?'legacy':t?.id??'custom'} onChange={e=>choose(e.target.value)}>{h.prep==='legacy'&&<option value="legacy" disabled>Original pilot · choose a thread standard</option>}{THREAD_STANDARDS.map(t=><option key={t.id} value={t.id}>{t.label} · {t.detail}</option>)}<option value="custom">Custom blind thread</option></select></label>
  <label className="select-label">Thread preparation<select aria-label="Thread preparation" value={h.prep==='legacy'?'supplier-tap':h.prep} onChange={e=>refit(e.target.value as ThreadPreparation)}><option value="supplier-tap">Compact · supplier-finished blind thread</option><option value="tap-ready">Reinforced · drill and tap stock</option></select></label>
  <p className="field-note">For a heatsink adapter, match its head-side male thread and seating face. Its handle-side thread can differ. These are size options, not guaranteed accessory compatibility.</p>
  {error&&<p role="alert" className="inline-warning">{error}</p>}
  {h.prep==='legacy'?<p className="inline-warning">This project retains its original pilot geometry. Select a standard to size a compact blind mount and specify the supplier-finished thread.</p>:<><div className="thread-plan"><strong>{p.callout}</strong><dl><div><dt>{supplier?'Nominal pre-tap bore':'Printed pilot'}</dt><dd>Ø{h.holeDiameter.toFixed(3)} × {h.holeDepth.toFixed(1)} mm</dd></div><div><dt>Full thread depth</dt><dd>{h.threadDepth.toFixed(1)} mm</dd></div><div><dt>Blind backing</dt><dd>{p.back.toFixed(2)} mm nominal</dd></div><div><dt>Metal after reserve</dt><dd>{p.remaining===null?'Unverified':p.remaining.toFixed(2)+' mm'}</dd></div></dl><p>Selected metal: {p.material}</p>{onReviewMaterial&&<button type="button" className="report-download" onClick={onReviewMaterial}>Review material</button>}</div>
   {p.issues.map(issue=><p key={issue} className="inline-warning">{issue}</p>)}
   <p className="field-note"><strong>Blind hole · no opening into the air bore.</strong> {supplier?'The flat mounting face blends into the ring. The supplier must confirm the bore finish, thread depth and tooling within the specified blind envelope.':'Print the undersized pilot, then drill and tap using the planned stock and tool clearance.'}</p>
   <button type="button" className="report-download" onClick={()=>refit('supplier-tap')}>{supplier?'Reset compact mount dimensions':'Refine to compact blind mount'}</button>
  </>}
  <details className="control-group" open={custom||undefined}><DisclosureSummary>Advanced thread and machining dimensions</DisclosureSummary><div className="control-group-content">
   {field('handle','holeDiameter',supplier?'Nominal pre-tap bore diameter':'Printed pilot diameter',1.5,7,.01)}{field('handle','holeDepth','Blind pilot depth',1,20,.1)}{field('handle','threadMajor','Finished thread diameter',2,8,.01)}{field('handle','threadPitch','Thread pitch',.25,1.5,.01)}
   {h.prep!=='legacy'&&<>{field('handle','tapDrill','Specified pre-tap diameter',1.5,7,.01)}{field('handle','threadDepth','Full thread depth',.5,12,.1)}{field('handle','tapRunout','Tool runout allowance',.5,6,.1)}{field('handle','pointAngle','Tool point angle',90,180,1,'°')}{field('handle','wallTarget','Finished mount wall target',.8,4,.1)}<p className="field-note">Changing preparation or thread standard re-sizes the mount. Adjust these dimensions afterwards for the actual screw and supplier tooling.</p></>}
  </div></details>
  {h.prep!=='legacy'&&<details><DisclosureSummary>Machining and material notes</DisclosureSummary>{p.notes.map(note=><p className="field-note" key={note}>{note}</p>)}<p className="field-note">Export includes the complete blind thread specification and original CAD coordinates. Supplier size limits do not establish heated-air suitability or handle strength.</p></details>}
 </section>;
}
