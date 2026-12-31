import {DisclosureSummary} from './DisclosureSummary';
import {useEffect,useMemo,useState,type ReactNode} from 'react';
import {geometryFixes,type GeometryFix} from '../model/geometryFixes';
import type {Design} from '../model/design';
import type {GeometryResult} from '../geometry/types';
import {BUILD_AXES,PROCESS_PROFILES,processProfile} from '../manufacturing/profiles';
import {assessManufacturing,reportText,type ManufacturingCheck,type ManufacturingReport} from '../manufacturing/report';
import {assessmentContext,type AssessmentContext} from '../manufacturing/assessment';
import {screeningSummary,requiresFabricationReview} from '../manufacturing/screeningSummary';
import {CHECK_LABELS} from '../manufacturing/guidance';
import {download} from './useGeometry';

export function CheckList({checks,fixes=[],busy=false,onFix,onReview,onInspect}:{checks:ManufacturingCheck[];fixes?:GeometryFix[];busy?:boolean;onFix?:(d:Design)=>void;onReview?:(section:NonNullable<ManufacturingCheck['reviewSection']>)=>void;onInspect?:()=>void}){
  const methods={geometry:'Software geometry check',dimensions:'Size comparison',sampled:'Limited mesh scan',manual:'Supplier or physical review'};
  return <ul className="check-list">{checks.map(c=><li className={'check-card '+c.status} key={c.id}>
    <div className="check-title"><span className={'check-badge '+c.status}>{CHECK_LABELS[c.status]}</span><strong>{c.title}</strong></div>
    <p className="check-meaning">{c.summary}</p><p className="check-next"><b>Next step:</b> {c.action}</p>
    {fixes.filter(f=>f.checkIds.includes(c.id)).map(f=><div className="geometry-fix" key={f.id}><button className="run-checks" disabled={busy} onClick={()=>onFix?.(f.design)}>{f.title}</button><p className="field-note">{f.detail} Undo restores the previous design. Rerun checks after the change.</p></div>)}
    {c.id==='chord'&&onInspect&&<button className="check-edit" type="button" onClick={onInspect}>Show thin spot</button>}
    {c.reviewSection&&onReview&&<button className="check-edit" type="button" onClick={()=>onReview(c.reviewSection!)}>Review {c.reviewSection==='body'?'envelope':c.reviewSection==='core'?'heat exchanger':c.reviewSection==='outlet'?'bowl interface':'handle mount'}</button>}
    <details><DisclosureSummary>Measurements and method</DisclosureSummary><p><b>{methods[c.method]}.</b> {c.detail}</p></details>
  </li>)}</ul>;
}

export function PrintChecks({design,result,report,assessment,busy,error,onPatch,field,runChecks,onFix,onReview,onInspect}:{
  design:Design;result:GeometryResult|null;report:ManufacturingReport|null;busy:boolean;error?:string;
  assessment?:AssessmentContext|null;
  onPatch:(key:string,value:string|number)=>void;field:(key:string,label:string,min:number,max:number,step?:number,unit?:string)=>ReactNode;
  runChecks:()=>void;onFix:(next:Design)=>void;onReview:(section:NonNullable<ManufacturingCheck['reviewSection']>)=>void;onInspect?:(part:string)=>void;
}){
  const context=useMemo(()=>result?assessment?.result===result?assessment:assessmentContext(result):undefined,[result,assessment]);
  const quick=useMemo(()=>result?assessManufacturing(design,result,undefined,undefined,context):null,[design,result,context]);
  const shown=result?report??quick:null,profile=processProfile(design.manufacturing.profile);
  const summary=useMemo(()=>shown?screeningSummary(shown):null,[shown]);
  const [filter,setFilter]=useState<'issues'|'reviews'|'all'>('issues');
  useEffect(()=>{setFilter(summary?.issues.length?'issues':'reviews');},[report,shown?.meshKey,profile.id,summary?.issues.length]);
  const fixes=useMemo(()=>geometryFixes(design,shown),[design,shown]);
  const visible=(checks:ManufacturingCheck[])=>checks.filter(c=>filter==='all'||filter==='issues'&&c.status==='warning'&&!requiresFabricationReview(c)||filter==='reviews'&&c.status!=='pass'&&(requiresFabricationReview(c)||c.status==='unverified'));
  return <div className="print-checks">
    <details className="control-group check-settings" onToggle={e=>{if(!e.currentTarget.open&&e.currentTarget.querySelector('[aria-invalid="true"]'))e.currentTarget.open=true;}}><DisclosureSummary><span>Supplier and scan settings<small>{profile.label}</small></span></DisclosureSummary><div className="control-group-content">
    <section className="control-group"><h3>Automatic pocket filling</h3><label className="toggle-line"><span>{design.core.profile==='stacked-honeycomb'?'Fill sealed pockets and dead-end edge cells':'Fill enclosed powder pockets'}</span><input type="checkbox" checked={design.core.closePockets} onChange={e=>{const next=structuredClone(design);next.core.closePockets=e.target.checked;onFix(next);}}/></label><p className="field-note">Replaces fully sealed cavities with metal in the actual model. {design.core.profile==='stacked-honeycomb'&&'Also closes exact one-ended main-core edge cells. '}It does not widen narrow open passages or remove powder from a printed part.</p>{result&&<p className="field-note">{result.repairs.filter(r=>r.kind!=='blind-channel').reduce((n,r)=>n+r.filled,0)} sealed cavities filled · {result.repairs.filter(r=>r.kind==='blind-channel').reduce((n,r)=>n+r.filled,0)} edge cells closed · {result.repairs.reduce((n,r)=>n+r.addedVolume,0).toFixed(3)} mm³ metal added</p>}</section>
    <section className="control-group"><h3>Supplier reference</h3><label className="select-label">Material / process<select value={profile.id} onChange={e=>onPatch('profile',e.target.value)}>{PROCESS_PROFILES.map(p=><option value={p.id} key={p.id}>{p.label}</option>)}</select></label><p className="field-note">{profile.note}</p><p className="field-note">A reference compares dimensions; it does not approve this part or change its geometry.</p>{profile.sources.length>0&&<details className="profile-sources"><DisclosureSummary>Sources · checked {profile.reviewed}</DisclosureSummary><ul>{profile.sources.map(s=><li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a></li>)}</ul></details>}</section>
    <section className="control-group"><h3>What to check</h3><label className="select-label">Build direction<select value={design.manufacturing.buildAxis} onChange={e=>onPatch('buildAxis',e.target.value)}>{BUILD_AXES.map(axis=><option key={axis} value={axis}>{axis} up</option>)}</select></label><p className="field-note">Which direction points upward in the printer. This changes the checks; it does not rotate the exported file.</p>{field('powderTarget','Target powder-route width',.5,5,.1)}{profile.supportAngle?<p className="field-note">Supplier support angle: {profile.supportAngle}° from the build plate.</p>:field('supportAngle','Support angle target',15,75,1,'°')}{design.assembly.mode==='core'&&field('matingTolerance','Existing housing size variation ±',0,1,.01)}<p className="field-note">The powder width is your target for this scan. The printing service must confirm what it can clean.</p></section>
    </div></details>
    <section className="control-group"><h3>Results and next steps</h3><button className="run-checks" onClick={runChecks} disabled={busy||!result?.stats.valid}>{busy?'Working…':'Run mesh checks'}</button><p className="field-note">Scans for thin spots, support angles and possible powder traps. Export repeats the checks on Fine geometry.</p>
      {error&&<p className="inline-warning" role="alert">Checks could not finish: {error} Your model is still available. Retry the checks, or use Fast detail if memory is limited.</p>}
      {shown&&summary?<><div className={'screening-overview '+summary.state} role="status"><strong>{summary.state==='clear'?'Automatic screening: no issues found':summary.state==='issues'?summary.issues.length+' automatic issue'+(summary.issues.length===1?'':'s')+' to fix':'Automatic screening incomplete'}</strong><p>{summary.checked} size / geometry checks met · {summary.clearScans} limited scans without flags</p></div>
        <p className="field-note">{summary.reason&&summary.reason+' '}This screens mesh, dimensions, sampled thickness and powder routes. It does not approve a print.</p>
        {report&&context?.meshKey!==report.meshKey&&<p className="field-note">This scan belongs to a different detail mesh. Select {report.quality==='fine'?'Fine':'Fast'} and rerun mesh checks to mark a location in the current view.</p>}
        <p className="fabrication-summary"><b>{summary.reviews.length} fabrication / proof reviews remain.</b> Supports, core capture, global minimum walls and cleaning require review even when the automatic screen is clear. Their findings stay visible below.</p>
        <div className="check-filters" role="group" aria-label="Filter check results">{([['issues','Automatic issues'],['reviews','Fabrication reviews'],['all','All checks']]as const).map(([id,label])=><button type="button" key={id} aria-pressed={filter===id} onClick={()=>setFilter(id)}>{label} <small>{id==='all'?shown.counts.pass+shown.counts.warning+shown.counts.unverified:id==='issues'?summary.issues.length:summary.reviews.length}</small></button>)}</div>
        {!visible([...shown.checks,...shown.parts.flatMap(p=>p.checks)]).length&&<p className="field-note">No items in this category. Review the other results before ordering a print.</p>}
        <CheckList key={'global:'+shown.meshKey+':'+shown.recipeKey+':'+!!report} checks={visible(shown.checks)} fixes={fixes} busy={busy} onFix={onFix} onReview={onReview}/>
        {shown.parts.filter(p=>visible(p.checks).length).map(p=><section className="part-checks" key={p.name}><h4>{p.name}</h4><CheckList key={p.name+':'+shown.meshKey+':'+shown.recipeKey+':'+!!report} checks={visible(p.checks)} fixes={fixes} busy={busy} onFix={onFix} onReview={onReview} onInspect={report&&context?.meshKey===report.meshKey&&p.evidence?.minLocation&&onInspect?()=>onInspect(p.name):undefined}/></section>)}
        <button className="report-download" onClick={()=>download(reportText(shown),'rootvape-manufacturing-report.txt','text/plain')}>Save report with next steps</button><details className="check-limitations"><DisclosureSummary>What the app cannot prove</DisclosureSummary><ul>{shown.limitations.map(s=><li key={s}>{s}</li>)}</ul></details>
      </>:<p className="field-note">Build a valid current model before running checks.</p>}
    </section>
  </div>;
}
