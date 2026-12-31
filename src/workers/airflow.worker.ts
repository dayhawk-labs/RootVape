/// <reference lib="webworker" />
import Module from 'manifold-3d';import wasmUrl from 'manifold-3d/manifold.wasm?url';
import {analyzeAirflow} from '../airflow/analyze';import type {Design} from '../model/design';import type {GeometryResult} from '../geometry/types';
const ready=Module({locateFile:()=>wasmUrl}).then(api=>{api.setup();return api;});
self.onmessage=async(event:MessageEvent<{id:number;design:Design;result:GeometryResult}>)=>{const {id,design,result}=event.data;try{const api=await ready;self.postMessage({id,type:'airflow',result:analyzeAirflow(api,design,result)});}catch(error){self.postMessage({id,type:'error',message:error instanceof Error?error.message:'Airflow analysis failed.'});}};
