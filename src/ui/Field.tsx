import {Icon} from './Icons';
import { useEffect, useId, useRef, useState, type PointerEvent } from 'react';
import {draggedValue,sliderAxis,type SliderAxis} from './sliderGesture';

export function Field({ label, description, value, min, max, allowedMin, allowedMax, step = 0.1, unit = 'mm', onChange, onValidity }: {
  label: string; description: string; value: number; min: number; max: number; allowedMin: number; allowedMax: number; step?: number; unit?: string;
  onChange: (value: number) => void; onValidity: (invalid: boolean) => void;
}) {
  const [pinned,setPinned]=useState(false),[hovered,setHovered]=useState(false),[focused,setFocused]=useState(false);
  const [draft, setDraft] = useState(String(value)), id = useId();
  const touch=useRef<{id:number;x:number;y:number;value:number;axis:SliderAxis;last:number}|null>(null);
  function touchStart(e:PointerEvent<HTMLInputElement>) {
    if(e.pointerType!=='touch')return;
    e.preventDefault();
    touch.current={id:e.pointerId,x:e.clientX,y:e.clientY,value,axis:'pending',last:value};
  }
  function touchMove(e:PointerEvent<HTMLInputElement>) {
    const g=touch.current;if(!g||g.id!==e.pointerId)return;
    g.axis=sliderAxis(e.clientX-g.x,e.clientY-g.y,g.axis);
    if(g.axis!=='horizontal')return;
    if(!e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.setPointerCapture(e.pointerId);
    const next=draggedValue(g.value,e.clientX-g.x,e.currentTarget.getBoundingClientRect().width,allowedMin,allowedMax,step);
    if(next!==g.last){g.last=next;setDraft(String(next));onValidity(false);onChange(next);}
  }
  function touchEnd(e:PointerEvent<HTMLInputElement>) {
    if(touch.current?.id===e.pointerId)touch.current=null;
    if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
  }
  useEffect(() => { setDraft(String(value)); onValidity(false); }, [value, allowedMin, allowedMax]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => onValidity(false), []); // eslint-disable-line react-hooks/exhaustive-deps
  const number = draft.trim() === '' ? NaN : Number(draft);
  const invalid = !Number.isFinite(number) || number < allowedMin - 1e-8 || number > allowedMax + 1e-8;
  const limited = allowedMin > min + 1e-8 || allowedMax < max - 1e-8;
  const show = (n: number) => Number(n.toFixed(3));
  const describedBy=id+'-description'+(limited||invalid?' '+id+'-help':'');
  const help = 'Available: ' + show(allowedMin) + '–' + show(allowedMax) + (unit ? ' ' + unit : '') + '. Limited by the current design.';
  function commit() {
    const next = Number.isFinite(number) ? Math.min(allowedMax, Math.max(allowedMin, number)) : value;
    setDraft(String(next)); onValidity(false); onChange(next);
  }
  return <div className={'field' + (invalid ? ' field-invalid' : '')}>
    <div className="field-top"><label htmlFor={id}>{label}</label><span className="field-value"><input id={id} aria-label={label} aria-invalid={invalid} aria-describedby={describedBy} className="number" type="number" min={allowedMin} max={allowedMax} step="any" value={draft} onChange={(event) => {
      const raw = event.target.value, n = event.target.valueAsNumber;
      const bad = raw === '' || !Number.isFinite(n) || n < allowedMin - 1e-8 || n > allowedMax + 1e-8;
      setDraft(raw); onValidity(bad); if (!bad) onChange(n);
    }} onBlur={commit} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); if (event.key === 'Escape') { setDraft(String(value)); onValidity(false); } }}/><span className="unit">{unit}</span></span><span className="field-help" onPointerEnter={(e)=>{if(e.pointerType==='mouse')setHovered(true);}} onPointerLeave={()=>setHovered(false)}><button type="button" className="field-help-button" aria-label={'About '+label} aria-expanded={pinned||hovered||focused} aria-controls={id+'-description'} onClick={()=>setPinned(p=>!p)} onFocus={(e)=>{if(e.currentTarget.matches(':focus-visible'))setFocused(true);}} onBlur={()=>{setFocused(false);setPinned(false);}} onKeyDown={(e)=>{if(e.key==='Escape'){setPinned(false);setFocused(false);setHovered(false);}}}><Icon name="info" size={16}/></button><span id={id+'-description'} role="tooltip" className="field-tooltip" hidden={!(pinned||hovered||focused)}>{description}</span></span></div>
    <div className="range-track"><input className="slider" aria-label={label + ' slider'} aria-describedby={describedBy} type="range" min={allowedMin} max={allowedMax} step={step} disabled={allowedMin >= allowedMax} value={Math.max(allowedMin, Math.min(allowedMax, value))} style={{ marginLeft: ((allowedMin - min) / (max - min) * 100) + '%', width: ((allowedMax - allowedMin) / (max - min) * 100) + '%' }} onPointerDown={touchStart} onPointerMove={touchMove} onPointerUp={touchEnd} onPointerCancel={touchEnd} onChange={(event) => { if(touch.current)return;setDraft(event.target.value); onValidity(false); onChange(event.target.valueAsNumber); }}/></div>
    {(limited || invalid) && <p id={id + '-help'} className="field-limit" role={invalid ? 'alert' : undefined}>{invalid ? 'Outside the available range. ' + help : help}</p>}
  </div>;
}
