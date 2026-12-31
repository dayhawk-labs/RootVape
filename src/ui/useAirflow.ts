import {useEffect,useMemo,useRef,useState} from 'react';import {airflowKey,type AirflowResult} from '../airflow/analyze';
import type {Design} from '../model/design';import type {GeometryResult} from '../geometry/types';import {meshFingerprint} from '../geometry/identity';import {WorkerTask} from './WorkerTask';
export function useAirflow(design:Design,geometry:GeometryResult|null){
 const worker=useRef(new WorkerTask()),sequence=useRef(0),meshKey=useMemo(()=>geometry?meshFingerprint(geometry.mesh):'',[geometry]);
 const key=airflowKey(design)+':'+meshKey+':'+geometry?.stats.quality,live=useRef(key);live.current=key;
 const [data,setData]=useState<{key:string;value:AirflowResult}|null>(null),[running,setRunning]=useState(false),[error,setError]=useState('');
 useEffect(()=>{worker.current.cancel();setRunning(false);setError('');return()=>worker.current.cancel();},[key]);
 function run(){if(!geometry||running)return;const snapshotKey=key,task=worker.current;setRunning(true);setError('');
  const fail=(message:string)=>{setError(message);setRunning(false);task.cancel();};
  task.start(()=>new Worker(new URL('../workers/airflow.worker.ts',import.meta.url),{type:'module'}),{id:++sequence.current,design,result:{...geometry,parts:[],printParts:[],section:{positions:new Float32Array(),indices:new Uint32Array()}}},()=>live.current===snapshotKey,message=>{
   if(message.type==='airflow'){setData({key:snapshotKey,value:message.result});setRunning(false);task.cancel();}if(message.type==='error')fail(message.message);
  },fail);
 }
 function cancel(){worker.current.cancel();setRunning(false);}
 return {result:data?.key===key?data.value:null,previous:!!data&&data.key!==key,running,error,run,cancel};
}

export type AirflowState=ReturnType<typeof useAirflow>;
