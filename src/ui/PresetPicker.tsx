import {threadCallout} from '../model/threadStandards';
import {DisclosureSummary} from './DisclosureSummary';
import {presetAirflowEvidence} from '../model/presetEvidence';
import {useRef,useState} from 'react';
import {SCREENED_PRESETS} from '../model/design';
import {PRINT_PRESETS,loadPrintPreset} from '../model/presetCatalog';
import {HEAD_EXAMPLES} from '../model/headExamples';
import {CORE_PROFILES,profileName} from '../model/coreProfiles';

export const PRESET_OPTIONS=PRINT_PRESETS.map(p=>{
 const d=loadPrintPreset(p.id),head=HEAD_EXAMPLES.find(h=>h.id===p.id),insert=SCREENED_PRESETS.find(h=>h.id===p.id);
 return {...p,thread:d.assembly.mode==='core'?null:d.handle.prep!=='legacy'?threadCallout(d.handle):'Legacy pilot',evidence:presetAirflowEvidence(p.id,d),title:head?.title??insert?.name??profileName(d.core.profile),size:head?.size??(d.assembly.mode==='core'?d.assembly.housingDiameter:d.body.outerDiameter),interface:d.assembly.mode==='core'?'retrofit':d.outlet.kind+(d.topOutlet.enabled?' / '+d.topOutlet.kind:''),heating:d.assembly.mode==='core'?'core only':d.heating.mode,output:d.assembly.mode,
 description:head?(head.top?`Bottom ${head.bottom} · top ${head.top} · curved gyroid`:`Bottom ${head.bottom} · open top · curved gyroid`):insert?.description??CORE_PROFILES.find(s=>s.id===d.core.profile)?.description??profileName(d.core.profile)};
});
export function PresetPicker({selected,onSelect}:{selected:string;onSelect:(id:string)=>void}){
 const [open,setOpen]=useState(false),[group,setGroup]=useState<'screened'|'envelope'|'patterns'>(selected?PRESET_OPTIONS.find(p=>p.id===selected)?.group??'envelope':'envelope');
 const [coil,setCoil]=useState<number|'all'>('all');
 const trigger=useRef<HTMLElement>(null),current=PRESET_OPTIONS.find(p=>p.id===selected);
 return <details className="preset-picker" open={open} onToggle={e=>setOpen(e.currentTarget.open)} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();setOpen(false);trigger.current?.focus();}}}>
  <DisclosureSummary ref={trigger} aria-label="Choose starting preset"><span><small>STARTING POINT</small><strong>{current?current.title+' · '+current.size+' mm':'Choose a starting point'}</strong></span></DisclosureSummary>
  <div className="preset-browser"><div className="preset-filters" role="group" aria-label="Preset category">
   {([['envelope','Complete heads'],['screened','Core inserts'],['patterns','Pattern studies']] as const).map(([id,label])=><button key={id} type="button" aria-pressed={group===id} onClick={()=>setGroup(id)}>{label}</button>)}
  </div>
  {group==='envelope'&&<label className="select-label">Example coil size<select aria-label="Example coil size" value={coil} onChange={e=>setCoil(e.target.value==='all'?'all':Number(e.target.value))}><option value="all">All common sizes</option>{[16,20,25,30].map(size=><option key={size} value={size}>{size} mm coil</option>)}</select></label>}
  <div className="preset-grid">{PRESET_OPTIONS.filter(p=>p.group===group&&(group!=='envelope'||coil==='all'||p.size===coil)).map(p=><button type="button" key={p.id} className="preset-card" aria-pressed={selected===p.id} aria-label={p.title+', '+p.size+' mm, '+p.interface+', '+p.heating} onClick={()=>{onSelect(p.id);setOpen(false);trigger.current?.focus({preventScroll:true});}}>
   <strong>{p.title}</strong><span className="preset-tags"><b>{p.size} mm</b><span>{p.interface}</span><span>{p.heating}</span>{p.output==='separate'&&<span>separate core</span>}{p.thread&&<span>{p.thread}</span>}</span><small>{p.description}</small>{p.evidence&&<span className="preset-flow-evidence">{p.evidence.density!==null&&(100*p.evidence.density).toFixed(1)+'% metal · '}{(p.evidence.connectedArea/100).toFixed(1)} cm² connected estimate<small>{p.evidence.clearanceTarget} mm grid-clearance route {p.evidence.clearanceStatus==='resolution-sensitive'?'resolution-sensitive':p.evidence.hasClearanceRoute?'found on both grids':'unresolved'}</small></span>}
  </button>)}</div>
  <p>JLC316L · Fine mesh, wall and powder screens. Connected area and clearance are sampled estimates; spanning regions may include dead-end branches. Examples use nominal dimensions; measure your coil and bowl. Supports, retention and supplier review remain open.</p></div>
 </details>;
}
