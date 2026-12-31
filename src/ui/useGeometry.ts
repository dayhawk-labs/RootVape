import { useEffect, useRef, useState } from 'react';
import { designKey, geometryKey, parseDesign, type Design } from '../model/design';
import type { GeometryResult, Quality } from '../geometry/types';
import type { ManufacturingReport } from '../manufacturing/report';
import { PreviewHistory } from './previewHistory';
import {screeningSnapshot} from '../geometry/identity';
import {WorkerTask} from './WorkerTask';
import type {AssessmentContext} from '../manufacturing/assessment';

export function download(bytes: Uint8Array | string, name: string, mime: string) {
  const blob = new Blob([typeof bytes === 'string' ? bytes : new Uint8Array(bytes)], { type: mime });
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url; link.download = name; document.body.append(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

type Phase = 'scheduled' | 'building' | 'ready' | 'error' | 'cancelled';
export function useGeometry(design: Design, quality: Quality, notify: (message: string) => void, autoCheck=false) {
  const [result, setResult] = useState<GeometryResult | null>(null), [phase, setPhase] = useState<Phase>('scheduled');
  const [message, setMessage] = useState('Preparing geometry…'), [builtKey, setBuiltKey] = useState('');
  const [checking, setChecking] = useState(false), [report, setReport] = useState<{ key: string; value: ManufacturingReport } | null>(null);
  const [exporting, setExporting] = useState(false), [revision, setRevision] = useState(0);
  const [jobError,setJobError]=useState<{kind:'checks'|'export';message:string}|null>(null);
  const [assessment,setAssessment]=useState<AssessmentContext|null>(null);
  const [prepared, setPrepared] = useState<{ key: string; format: '3mf' | 'stl'; bytes: Uint8Array; name: string; mime: string } | null>(null);
  const previewWorker = useRef(new WorkerTask()), exportWorker = useRef(new WorkerTask()), checkWorker = useRef(new WorkerTask()), nextId = useRef(0);
  const previewHistory=useRef(new PreviewHistory());
  const cancelPreview=useRef<()=>void>(()=>{});
  const cancelledPreview=useRef('');
  const shapeKey = geometryKey(design) + ':' + quality;
  const previewJob=shapeKey+':'+revision;
  const key = designKey(design) + ':' + quality, liveKey = useRef(key), notifyRef = useRef(notify);
  const exportRecipeKey=key+':goals:'+JSON.stringify(design.goals),liveExportKey=useRef(exportRecipeKey);liveExportKey.current=exportRecipeKey;
  liveKey.current = key; notifyRef.current = notify;
  useEffect(() => {
    previewWorker.current.cancel();
    if(cancelledPreview.current===previewJob){setPhase('cancelled');setMessage('Build cancelled. Select Retry to rebuild.');return;}
    let valid: Design;
    try { valid = parseDesign(design); }
    catch (error) { setPhase('error'); setMessage((error as Error).message); return; }
    setPhase('scheduled'); setMessage('Updating your model…');
    let alive = true;
    const timer = window.setTimeout(() => {
      if(!alive||cancelledPreview.current===previewJob)return;
      const worker = previewWorker.current, id = ++nextId.current;
      setPhase('building'); setMessage('Building your model…');
      worker.start(()=>new Worker(new URL('../workers/geometry.worker.ts',import.meta.url),{type:'module'}),{id,design:valid,quality},()=>alive&&cancelledPreview.current!==previewJob,data=>{
        if (data.type === 'progress') setMessage(data.message);
        if (data.type === 'result') { previewHistory.current.remember(data.result,valid); setResult(data.result);setAssessment(data.assessment); setBuiltKey(shapeKey); setPhase(data.result.stats.valid ? 'ready' : 'error'); setMessage(data.result.stats.valid ? 'Model ready' : 'A print part has detached or invalid metal regions. Adjust pattern scale, feature size or density.'); worker.cancel(); }
        if (data.type === 'error') { setPhase('error'); setMessage(data.message); worker.cancel(); }
      },message=>{setPhase('error');setMessage(message+' Retry or reduce detail.');});
    }, 260);
    const stop=()=>{alive=false;window.clearTimeout(timer);previewWorker.current.cancel();};
    cancelPreview.current=stop;
    return stop;
  // Manufacturing settings and project name do not change the CAD shape.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shapeKey, quality, revision]);
  useEffect(() => {
    exportWorker.current.cancel(); checkWorker.current.cancel();
    setExporting(false); setChecking(false); setPrepared(null); setReport(null);setJobError(null);
    if (builtKey === shapeKey && phase === 'ready') setMessage('Model ready');
    return () => { exportWorker.current.cancel(); checkWorker.current.cancel(); };
  // Full recipe changes cancel jobs; shape changes are handled by the preview effect.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(()=>{exportWorker.current.cancel();setExporting(false);setPrepared(null);if(builtKey===shapeKey&&phase==='ready')setMessage('Model ready');return()=>exportWorker.current.cancel();},[exportRecipeKey]);
  const current = builtKey === shapeKey && phase === 'ready';
  function cancel() {
    exportWorker.current.cancel(); checkWorker.current.cancel(); setExporting(false); setChecking(false); setPrepared(null);setJobError(null);
    if (exporting || checking) { setMessage('Model ready'); return; }
    cancelledPreview.current=previewJob;cancelPreview.current();
    setPhase('cancelled'); setMessage('Build cancelled. Select Retry to rebuild.');
  }
  function exportModel(format: 'stl' | '3mf') {
    if (!current || !result?.stats.valid || exporting || checking) return;
    const snapshot = parseDesign(design), exportKey = exportRecipeKey;
    setExporting(true); setPrepared(null);setJobError(null);setMessage('Building the detailed export…');
    const worker = exportWorker.current, id = ++nextId.current;
    const failed=(message:string)=>{setExporting(false);setJobError({kind:'export',message});setMessage('Export failed: '+message);notifyRef.current(message);worker.cancel();};
    worker.start(()=>new Worker(new URL('../workers/geometry.worker.ts',import.meta.url),{type:'module'}),{id,design:snapshot,quality:'fine',exportFormat:format},()=>liveExportKey.current===exportKey,data=>{
      if (data.type === 'progress') setMessage(data.message);
      if (data.type === 'error') failed(data.message);
      if (data.type === 'export') {
        setPrepared({ key: exportKey, format, bytes: new Uint8Array(data.bytes), name: data.name, mime: data.mime });
        setReport({ key, value: data.report });
        setExporting(false); setMessage('Export ready — select Download to save.'); notifyRef.current('Detailed model prepared. Select Download to save it.'); worker.cancel();
      }
    },failed);
  }
  function runChecks() {
    if (!current || !result?.stats.valid || checking || exporting) return;
    const checkKey = key, id = ++nextId.current;
    const worker = checkWorker.current;setChecking(true);setJobError(null);setMessage('Checking the current print bodies…');
    const failed=(message:string)=>{setChecking(false);setJobError({kind:'checks',message});setMessage('Checks failed: '+message);notifyRef.current(message);worker.cancel();};
    worker.start(()=>new Worker(new URL('../workers/geometry.worker.ts',import.meta.url),{type:'module'}),{id,design:parseDesign(design),quality,checkResult:screeningSnapshot(result)},()=>liveKey.current===checkKey,data=>{
      if (data.type === 'progress') setMessage(data.message);
      if (data.type === 'checks') { setReport({ key: checkKey, value: data.report }); setChecking(false); setMessage('Screening complete — review Print checks.'); worker.cancel(); }
      if (data.type === 'error') failed(data.message);
    },failed);
  }
  const autoChecked=useRef('');
  useEffect(()=>{
    if(!autoCheck||quality!=='fine'){autoChecked.current='';return;}
    const requestKey=key+':'+revision;
    if(autoCheck&&quality==='fine'&&current&&!checking&&!exporting&&!jobError&&report?.key!==key&&autoChecked.current!==requestKey){autoChecked.current=requestKey;runChecks();}
    // One attempt per recipe/rebuild. Cancel and errors never start a retry loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[autoCheck,key,revision,quality,current,checking,exporting,jobError,report]);
  function downloadPrepared() {
    if (!prepared || prepared.key !== exportRecipeKey) return;
    download(prepared.bytes, prepared.name, prepared.mime);
    setMessage('Model ready'); notifyRef.current('Saved ' + prepared.name + ' with your project and build notes.');
  }
  // A recipe can change one render before its effect schedules the worker.
  // Do not announce the previous recipe's "ready" state in that interval.
  const awaitingSchedule=builtKey!==shapeKey&&phase==='ready';
  return { result: current ? result : null, assessment:current?assessment:null,previous: previewHistory.current.last, phase: awaitingSchedule?'scheduled' as const:phase, message:awaitingSchedule?'Updating your model…':message, current, exporting, checking, jobError, report: report?.key === key ? report.value : null, runChecks, cancel, retry: () => setRevision((v) => v + 1), exportModel, preparedFormat: prepared?.key === exportRecipeKey ? prepared.format : null, downloadPrepared };
}
