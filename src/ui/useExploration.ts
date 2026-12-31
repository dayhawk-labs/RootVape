import {useEffect,useRef,useState} from 'react';
import {parseDesign,type Design} from '../model/design';
import {explorationIsCurrent,explorationKey,goalsKey,type ExplorationResult} from '../exploration/search';
import {WorkerTask} from './WorkerTask';

export function useExploration(design:Design){
 const worker=useRef(new WorkerTask()),sequence=useRef(0);
 const [request,setRequest]=useState<{id:number;design:Design;key:string}|null>(null);
 const [result,setResult]=useState<ExplorationResult|null>(null),[running,setRunning]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
 const key=explorationKey(design)+goalsKey(design.goals),liveKey=useRef(key);liveKey.current=key;
 useEffect(()=>{
  worker.current.cancel();
  if(!request||request.key!==key){setRunning(false);if(request){setRequest(null);setMessage('Exploration stopped because the design or goals changed. Generate again when ready.');}return;}
  const task=worker.current;setRunning(true);
  const failed=(text:string)=>{setError(text);setRunning(false);setMessage('');setRequest(null);task.cancel();};
  task.start(()=>new Worker(new URL('../workers/exploration.worker.ts',import.meta.url),{type:'module'}),{id:request.id,design:request.design},()=>liveKey.current===request.key,data=>{
   if(data.type==='progress')setMessage(data.message);
   if(data.type==='error')failed(data.message);
   if(data.type==='exploration'){setResult(data.result);setRunning(false);setMessage('Exploration complete.');setRequest(null);task.cancel();}
  },failed);
  return()=>task.cancel();
 },[request,key]);
 function run(snapshot:Design){const valid=parseDesign(snapshot);setError('');setMessage('Preparing local exploration…');setRunning(true);setRequest({id:++sequence.current,design:valid,key:explorationKey(valid)+goalsKey(valid.goals)});}
 function cancel(){worker.current.cancel();setRequest(null);setRunning(false);setMessage('Exploration cancelled. Your current design is unchanged.');}
 return {result,running,message,error,stale:!!result&&!explorationIsCurrent(design,result),run,cancel};
}
export type ExplorationState=ReturnType<typeof useExploration>;
