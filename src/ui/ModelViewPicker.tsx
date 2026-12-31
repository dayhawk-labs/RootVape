import {Icon} from './Icons';
import {useEffect,useId,useRef,useState} from 'react';
import type {ViewMode} from './Viewer';
export const MODEL_VIEWS:{id:ViewMode;label:string;hint:string}[]=[
  {id:'assembly',label:'Assembly',hint:'Complete model'},
  {id:'ghost',label:'Ghost',hint:'See through the shell'},
  {id:'cutaway',label:'Cutaway',hint:'Open half view'},
  {id:'section',label:'Solid section',hint:'Capped metal section'},
  {id:'core',label:'Core only',hint:'Hide the shell'},
];
export function ModelViewPicker({value,hasCore,onChange,onOpen}:{value:ViewMode;hasCore:boolean;onChange:(view:ViewMode)=>void;onOpen?:()=>void}) {
  const [open,setOpen]=useState(false),root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),id=useId();
  const choices=MODEL_VIEWS.filter(v=>hasCore||v.id!=='core');
  const close=()=>{setOpen(false);trigger.current?.focus({preventScroll:true});};
  useEffect(()=>{if(!open)return;const outside=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setOpen(false);};document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);},[open]);
  useEffect(()=>{if(open)root.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus({preventScroll:true});},[open]);
  return <div className="model-view-picker" ref={root} onKeyDown={e=>{
    if(e.key==='Escape'){close();e.preventDefault();}
    if(open&&['ArrowDown','ArrowUp','Home','End'].includes(e.key)) {
      const items=Array.from(root.current!.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')),at=items.indexOf(document.activeElement as HTMLButtonElement);
      items[e.key==='Home'?0:e.key==='End'?items.length-1:(at+(e.key==='ArrowUp'?-1:1)+items.length)%items.length]?.focus();e.preventDefault();
    }
  }}>
    <button ref={trigger} className="model-view-trigger" aria-label={'Model view: '+MODEL_VIEWS.find(v=>v.id===value)!.label} aria-haspopup="menu" aria-expanded={open} aria-controls={id} onClick={()=>{if(!open)onOpen?.();setOpen(!open);}} onKeyDown={e=>{if(!open&&['ArrowDown','ArrowUp'].includes(e.key)){setOpen(true);onOpen?.();e.preventDefault();}}}>{MODEL_VIEWS.find(v=>v.id===value)!.label}<Icon name="chevron-down" size={16}/></button>
    {open&&<div className="model-view-options" id={id} role="menu" aria-label="Model view">{choices.map(v=><button type="button" role="menuitemradio" aria-checked={value===v.id} key={v.id} onClick={()=>{onChange(v.id);close();}}><span>{v.label}<small>{v.hint}</small></span>{value===v.id&&<Icon name="check" size={16}/>}</button>)}</div>}
  </div>;
}
