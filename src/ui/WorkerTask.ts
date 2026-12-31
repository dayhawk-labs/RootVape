export type JobWorker=Pick<Worker,'onmessage'|'onerror'|'postMessage'|'terminate'>;
/** Cancellation also rejects already-queued callbacks, not just future work. */
export class WorkerTask {
  private worker:JobWorker|null=null;
  cancel(){const worker=this.worker;this.worker=null;worker?.terminate();}
  start(create:()=>JobWorker,request:{id:number;[key:string]:unknown},isCurrent:()=>boolean,onData:(data:any)=>void,onError:(message:string)=>void){
    this.cancel();
    try{
      const worker=create();this.worker=worker;
      worker.onmessage=event=>{if(this.worker===worker&&isCurrent()&&event.data?.id===request.id)onData(event.data);};
      worker.onerror=event=>{if(this.worker!==worker||!isCurrent())return;this.cancel();onError(event.message||'The background worker stopped unexpectedly.');};
      worker.postMessage(request);
    }catch(error){this.cancel();onError(error instanceof Error?error.message:'The background worker could not start.');}
  }
}
