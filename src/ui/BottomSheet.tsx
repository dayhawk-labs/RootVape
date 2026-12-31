import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { Icon } from './Icons';
import { clamp, sheetStops, settleSheet, type SheetSnap } from './sheetMotion';

export interface SheetRequest { id: number; anchor?: string; keepSnap?: boolean; collapse?: boolean }
export interface SheetVisibility {mobile:boolean;visible:number;dragging:boolean;top:number}
export function BottomSheet({ children, request, onVisibility }: { children: ReactNode; request: SheetRequest; onVisibility:(value:SheetVisibility)=>void }) {
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 900px)').matches);
  const [snap, setSnap] = useState<SheetSnap>(0), [metrics, setMetrics] = useState({ height: Math.min(window.innerHeight * .88, 820), peek: 76 });
  const [dragVisible, setDragVisible] = useState<number | null>(null);
  const panel = useRef<HTMLElement>(null), header = useRef<HTMLDivElement>(null), scroll = useRef<HTMLDivElement>(null), grip = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ id: number; start: number; origin: number; lastY: number; lastTime: number; velocity: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false), openFrame = useRef(0);
  const stops = sheetStops(metrics.height, metrics.peek), expanded = snap > 0 || dragVisible !== null && dragVisible > metrics.peek + 5;
  useEffect(()=>{
    const workspace=panel.current?.parentElement,toolbar=workspace?.querySelector<HTMLElement>('.viewport-top');
    const top=mobile&&workspace&&toolbar?toolbar.getBoundingClientRect().bottom-workspace.getBoundingClientRect().top+10:0;
    onVisibility({mobile,visible:mobile?(dragVisible??stops[snap]):0,dragging:dragVisible!==null,top});
  },[mobile,dragVisible,metrics.height,stops[snap],onVisibility]);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const update = () => setMobile(query.matches);
    query.addEventListener('change', update); return () => query.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    if (!mobile || !panel.current || !header.current) return;
    const measure = () => {
      const height = panel.current!.getBoundingClientRect().height, peek = header.current!.getBoundingClientRect().height;
      setMetrics((m) => Math.abs(m.height - height) < .5 && Math.abs(m.peek - peek) < .5 ? m : { height, peek });
    };
    const observer = new ResizeObserver(measure); observer.observe(panel.current); observer.observe(header.current); measure();
    return () => observer.disconnect();
  }, [mobile]);
  function close() {
    setSnap(0); setDragVisible(null);
    // Focus cannot stay in the inert, collapsed content.
    grip.current?.focus({ preventScroll: true });
  }
  function openAt(anchor?: string,keepSnap=false) {
    if(!keepSnap)setSnap(anchor?2:1); setDragVisible(null);
    window.cancelAnimationFrame(openFrame.current);
    openFrame.current = window.requestAnimationFrame(() => {
      if (anchor) {
        const target = document.getElementById(anchor);
        if (target && scroll.current?.contains(target)) {
          if (mobile) scroll.current.scrollTo({ top: scroll.current.scrollTop + target.getBoundingClientRect().top - scroll.current.getBoundingClientRect().top - 76, behavior: 'auto' });
          else target.scrollIntoView({ block: 'nearest' });
        }
      }
    });
  }
  useEffect(() => { if (request.id) { if(request.collapse && mobile)close(); else if(!request.collapse)openAt(request.anchor,request.keepSnap); } }, [request]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => window.cancelAnimationFrame(openFrame.current), []);
  useEffect(() => {
    if (!mobile || !expanded) return;
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return;
      event.preventDefault(); close();
    };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [mobile, expanded]);
  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!mobile || !event.isPrimary || event.pointerType === 'mouse' && event.button !== 0 || (event.target as HTMLElement).closest('button:not(.sheet-grip)')) return;
    suppressClick.current = false;
    drag.current = { id: event.pointerId, start: event.clientY, origin: stops[snap], lastY: event.clientY, lastTime: event.timeStamp, velocity: 0, moved: false };
  }
  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const gesture = drag.current; if (!gesture || gesture.id !== event.pointerId) return;
    if (Math.abs(event.clientY - gesture.start) > 5) {
      gesture.moved = true;
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId);
    }
    const elapsed = event.timeStamp - gesture.lastTime;
    if (elapsed > 0) gesture.velocity = (event.clientY - gesture.lastY) / elapsed;
    gesture.lastY = event.clientY; gesture.lastTime = event.timeStamp;
    if (gesture.moved) setDragVisible(clamp(gesture.origin + gesture.start - event.clientY, stops[0], stops[2]));
  }
  function pointerEnd(event: PointerEvent<HTMLDivElement>, cancelled = false) {
    const gesture = drag.current; if (!gesture || gesture.id !== event.pointerId) return;
    if (gesture.moved) {
      const visible = clamp(gesture.origin + gesture.start - event.clientY, stops[0], stops[2]);
      const velocity = event.timeStamp - gesture.lastTime > 100 ? 0 : gesture.velocity;
      const next = cancelled ? snap : settleSheet(stops, visible, velocity);
      if (!next) close(); else setSnap(next);
      suppressClick.current = true;
      window.setTimeout(() => { suppressClick.current = false; }, 0);
    }
    drag.current = null; setDragVisible(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }
  return <aside ref={panel} className={'inspector bottom-sheet' + (dragVisible !== null ? ' sheet-dragging' : '')} aria-label="Design parameters" data-expanded={mobile && expanded} style={mobile ? { transform: 'translateY(' + (metrics.height - (dragVisible ?? stops[snap])) + 'px)' } : undefined}>
    <div className="sheet-header" ref={header} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={(e) => pointerEnd(e)} onPointerCancel={(e) => pointerEnd(e, true)}>
      <button ref={grip} className="sheet-grip" aria-label={expanded ? 'Collapse design controls' : 'Expand design controls'} aria-expanded={expanded} aria-controls="design-controls" onClick={() => { if (suppressClick.current) { suppressClick.current = false; return; } if (expanded) close(); else openAt(); }}><span/></button>
      <div className="sheet-header-row"><button className="sheet-customize" onClick={() => expanded ? close() : openAt()} aria-expanded={expanded} aria-controls="design-controls"><Icon name="body"/><span>{expanded ? 'Design settings' : 'Customize'}</span></button><div className="sheet-actions"><button onClick={() => openAt('export-panel')}><Icon name="download"/><span>Export</span></button>{expanded && <button aria-label="Close design controls" onClick={close}><Icon name="close"/></button>}</div></div>
    </div>
    <div ref={scroll} className="inspector-scroll" id="design-controls" inert={mobile && !expanded}>{children}</div>
  </aside>;
}
