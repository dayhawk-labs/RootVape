/// <reference lib="webworker" />
import Module from 'manifold-3d';
import wasmUrl from 'manifold-3d/manifold.wasm?url';
import {exploreDesign} from '../exploration/search';
import type {Design} from '../model/design';
const ready=Module({locateFile:()=>wasmUrl}).then(api=>{api.setup();return api;});
self.onmessage=async(event:MessageEvent<{id:number;design:Design}>)=>{
 const {id,design}=event.data;
 try{const api=await ready;const result=exploreDesign(api,design,message=>self.postMessage({id,type:'progress',message}));self.postMessage({id,type:'exploration',result});}
 catch(error){self.postMessage({id,type:'error',message:error instanceof Error?error.message:'Exploration could not finish.'});}
};
