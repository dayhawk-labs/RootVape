import {DisclosureSummary} from './DisclosureSummary';
import {useState,type ReactNode,type SyntheticEvent} from 'react';
import {coilFit} from '../model/coil';
import {COIL_PRESETS,INTERFACE_PRESETS,applyCoilPreset,applyInterfacePreset,matchingInterface,type InterfacePresetId} from '../model/hardwarePresets';
import {socketDiameter,maximumAirBore,handleEnd,fitContactLength,type Design,type DesignPart} from '../model/design';

export type HardwareField=(part:DesignPart,key:string,label:string,min:number,max:number,step?:number,unit?:string)=>ReactNode;
type Props={design:Design;onChange:(d:Design)=>void;field:HardwareField;onPatch:(part:DesignPart,key:string,value:string|number|boolean)=>void};
function keepInvalidVisible(e:SyntheticEvent<HTMLDetailsElement>){if(!e.currentTarget.open&&e.currentTarget.querySelector('[aria-invalid="true"]'))e.currentTarget.open=true;}

export function CoilSetup({design:d,onChange,field,onPatch,advanced}:{advanced:ReactNode}&Props){
 const fit=coilFit(d),[error,setError]=useState(''),[showAdvanced,setShowAdvanced]=useState(false);
 const choose=(id:typeof COIL_PRESETS[number]['id'])=>{try{onChange(applyCoilPreset(d,id));setError('');}catch(e){setError((e as Error).message);}};
 const coilButtons=()=> <div className="hardware-choices" role="group" aria-label="Coil size presets">{COIL_PRESETS.map(p=><button type="button" key={p.id} aria-pressed={Math.abs(d.heating.coilDiameter-p.diameter)<.001} onClick={()=>choose(p.id)}><strong>{p.label}</strong><small>{p.detail}</small></button>)}</div>;
 return <section className="hardware-setup" id="coil-settings">
  <label className="select-label">Heating setup<select value={d.heating.mode} onChange={e=>{
   const next=structuredClone(d);next.heating.mode=e.target.value as Design['heating']['mode'];next.handle.enabled=next.heating.mode==='wireless';next.heating.installation=next.heating.mode==='wireless'?'bottom':'top';next.retention.kind=next.heating.mode==='wireless'&&next.handle.mount!=='collar'?'shoulder':'none';next.retention.position='above-coil';onChange(fitContactLength(next));
  }}><option value="wireless">Wireless · handle on head</option><option value="wired">Wired · handle on coil</option></select></label>
  <h3>Coil size</h3>{coilButtons()}
  <p className="field-note">16–30 mm nominal classes and 35/40 mm large studies. Every size stays editable.</p>
  <label className="select-label">Coil shape<select value={d.heating.form} onChange={e=>{onPatch('heating','form',e.target.value);if(e.target.value==='axial')setShowAdvanced(true);}}><option value="barrel">Barrel · open at both ends</option><option value="axial">Axial · bottom spiral</option><option value="custom">Other shape · manual review</option></select></label>
  <p className="field-note">Size and shape are independent. Measure the clear bore and heated length; a nominal size does not establish brand compatibility.</p>
  <p className="hardware-summary">Coil bore {d.heating.coilDiameter.toFixed(2)} mm · body Ø{d.body.outerDiameter.toFixed(2)} mm · heated length {d.heating.coilHeight.toFixed(1)} mm</p>
  <details className="control-group hardware-advanced" open={showAdvanced} onToggle={e=>{keepInvalidVisible(e);setShowAdvanced(e.currentTarget.open);}}><DisclosureSummary>Advanced coil and envelope settings</DisclosureSummary><div className="control-group-content">
   {field('heating','coilDiameter','Measured coil inner diameter',12,60)}{field('heating','coilHeight','Coil heated length',3,60)}{field('heating','clearance','Total diameter clearance',0,2,.05)}
   {d.heating.form==='axial'&&<><p className="field-note">Measure the hole through the bottom spiral. Zero means unmeasured. Its rigid opening must pass the connection during installation; the real spiral and leads still need review.</p>{field('heating','baseOpening','Axial coil bottom opening',0,Math.min(60,d.heating.coilDiameter),.1)}{field('heating','baseThickness','Axial coil base depth',.5,10,.1)}<p className="hardware-summary">Connection exposed below the coil base: {Math.max(0,fit.exposedConnectionLength).toFixed(2)} mm. Check the bowl body against the coil.</p></>}
   {d.heating.mode==='wired'&&<label className="select-label">Coil installation route<select value={d.heating.installation} onChange={e=>onPatch('heating','installation',e.target.value)}><option value="top">From top end</option><option value="bottom">From bottom end</option><option value="custom">Custom / split assembly</option></select></label>}
   {advanced}
  </div></details>
  {error&&<p className="inline-warning" role="alert">{error}</p>}
  {d.heating.mode==='wireless'&&d.handle.enabled&&d.handle.mount==='collar'&&<p className="hardware-summary">Handle ring: {handleEnd(d)} · coil enters from {fit.entry}.</p>}
  {fit.errors.map(error=><p className="inline-warning" role="alert" key={error}>{error}</p>)}
  {d.heating.form==='custom'&&<p className="inline-warning">Custom coil shape needs manual review. The bore check cannot establish bottom-turn clearance.</p>}
  <p className="field-note">Usable coil-contact span {fit.availableLength.toFixed(2)} mm. {fit.entry==='custom'?'Custom assembly needs verification.':'Insertion envelope Ø'+fit.insertionDiameter.toFixed(2)+' mm.'}</p>
  <details className="hardware-sources"><DisclosureSummary>How to measure a coil</DisclosureSummary><p>Nominal size describes the inside diameter. Measure the clear bore, heated band length, and any bottom spiral opening separately. Barrel coils are open at both ends; axial coils have a bottom spiral. Lead position, controller wiring and hot fit need their own checks.</p></details>
 </section>;
}

export function ConnectionSettings({design:d,onChange,field,onPatch}:Props){
 const [error,setError]=useState(''),[custom,setCustom]=useState({bottom:false,top:false});
 const choose=(end:'bottom'|'top',id:InterfacePresetId|'open'|'custom')=>{try{onChange(applyInterfacePreset(d,end,id));setCustom(c=>({...c,[end]:id==='custom'}));setError('');}catch(e){setError((e as Error).message);}};
 return <div className="connection-settings"><p className="field-note">Choose each end independently. An injector enters a bowl; a diffuser socket fits over its rim or stem. Top and bottom refer to the model orientation.</p>
 {(['bottom','top'] as const).map(end=>{
  const upper=end==='top',part=upper?'topOutlet':'outlet',port=upper?d.topOutlet:d.outlet,enabled=!upper||d.topOutlet.enabled;
  const selected=enabled?(custom[end]?'custom':matchingInterface(port)):'open',preset=INTERFACE_PRESETS.find(p=>p.id===selected);
  return <section className="connection-card" key={end}>
   <h3>{upper?'Top connection':'Bottom connection'}</h3>
   <label className="select-label">{upper?'Top bowl interface':'Bottom bowl interface'}<select value={selected} onChange={e=>choose(end,e.target.value as InterfacePresetId|'open'|'custom')}>
    {upper&&<option value="open">Open inlet · no bowl connection</option>}
    <optgroup label="Injectors">{INTERFACE_PRESETS.filter(p=>p.kind==='injector').map(p=><option value={p.id} key={p.id}>{p.label}</option>)}</optgroup>
    <optgroup label="Diffusers and straight sockets">{INTERFACE_PRESETS.filter(p=>p.kind==='diffuser').map(p=><option value={p.id} key={p.id}>{p.label}</option>)}</optgroup>
    <option value="custom">Custom dimensions</option>
   </select></label>
   {enabled?<><p className="hardware-summary">{port.kind==='injector'?'Male taper Ø'+port.tipDiameter.toFixed(2)+'–'+port.diameter.toFixed(2):'Bowl Ø'+port.diameter.toFixed(2)+' + '+port.clearance.toFixed(2)+' allowance; socket ID '+socketDiameter(port).toFixed(2)} mm · {port.length.toFixed(1)} mm engagement</p>
    <p className="field-note">{preset?.fitNote??'Custom mating dimensions.'}{port.kind==='diffuser'?' Socket depth and 0.3 mm preset allowance are editable study inputs.':''}</p>
    <details key={custom[end]?'custom':'preset'} open={custom[end]||undefined} className="control-group hardware-advanced" onToggle={keepInvalidVisible}><DisclosureSummary>Advanced {end} interface</DisclosureSummary><div className="control-group-content">
     <label className="select-label">{upper?'Top':'Bottom'} connection type<select value={port.kind} onChange={e=>onPatch(part,'kind',e.target.value)}><option value="injector">Injector · male</option><option value="diffuser">Diffuser · female</option></select></label>
     {field(part,'diameter',upper?'Top mating diameter':'Bottom mating diameter',port.kind==='diffuser'?8:12,30)}
     {port.kind==='injector'?field(part,'tipDiameter',upper?'Top tip diameter':'Bottom tip diameter',10,30):<>{field(part,'clearance',upper?'Top socket diameter allowance':'Bottom socket diameter allowance',0,2,.05)}<label className="select-label">{upper?'Top':'Bottom'} socket skirt<select value={port.socketStyle} onChange={e=>onPatch(part,'socketStyle',e.target.value)}><option value="thin-wall">Thin wall · follows socket</option><option value="body-width">Body width · legacy</option></select></label><p className="field-note">Thin skirts use the shell wall thickness. The seating plate still connects the socket to the body.</p></>}
     {field(part,'length',upper?'Top engagement length':'Bottom engagement length',6,18)}
     {field(part,'boreDiameter',upper?'Top air bore diameter':'Bottom air bore diameter',3,Math.max(port.boreDiameter,maximumAirBore(d,port)))}<p className="field-note">New interfaces start at the largest bore for the selected print process: {maximumAirBore(d,port).toFixed(1)} mm. Wall and seating limits reduce this maximum.</p><button type="button" className="report-download" onClick={()=>onPatch(part,'boreDiameter',maximumAirBore(d,port))}>Use maximum air bore</button>
     {upper&&<>{field('topOutlet','seatThickness','Top seating shoulder thickness',.8,4)}{field('topOutlet','plenum','Top airflow space',.3,6)}</>}
    </div></details>
   </>:<p className="hardware-summary">The upper core opening stays exposed.</p>}
  </section>;
 })}
 {error&&<p className="inline-warning" role="alert">{error}</p>}
 <details className="hardware-sources"><DisclosureSummary>Interface sizes explained</DisclosureSummary><p>Injector sizes describe the male taper. Diffuser sizes describe the bowl rim or straight stem that fits into the socket; clearance is added to that diameter. These are nominal design studies. Measure both mating parts, engagement depth and seating surface.</p></details>
 </div>;
}
