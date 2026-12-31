// @vitest-environment jsdom
import {act,useState} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {loadPrintPreset} from '../src/model/presetCatalog';
import {applyGoalCandidate,explorationKey,goalsKey,type ExplorationResult} from '../src/exploration/search';
import type {Design} from '../src/model/design';
import {useExploration} from '../src/ui/useExploration';
import {DesignGoalsPanel} from '../src/ui/DesignGoalsPanel';

class FakeWorker {
 static instances:FakeWorker[]=[];onmessage:((e:{data:unknown})=>void)|null=null;onerror:((e:{message:string})=>void)|null=null;
 request:any=null;terminated=false;constructor(){FakeWorker.instances.push(this);}postMessage(request:unknown){this.request=request;}terminate(){this.terminated=true;}
 send(data:Record<string,unknown>){this.onmessage?.({data:{id:this.request.id,...data}});}
}
let root:Root,container:HTMLDivElement;
let snapshot:Design;
function resultFor(d:Design):ExplorationResult{return {sourceKey:explorationKey(d),goalsKey:goalsKey(d.goals),baseline:null,candidates:[],attempted:2,rejected:2,unchanged:0,timedOut:false,elapsedMs:5,reasons:['Study clearance finding']};}
function Harness(){
 const [d,setDesign]=useState(()=>loadPrintPreset('head-20-injector')),state=useExploration(d);snapshot=d;
 return <><button onClick={()=>{const next=structuredClone(d);next.goals.areaBasis='exposed';next.goals.areaMode='target';next.goals.areaTarget=5000;setDesign(next);state.run(next);}}>Commit goals and search</button><button onClick={()=>setDesign(value=>({...value,core:{...value.core,cellSize:value.core.cellSize+.2}}))}>Manual edit</button><button onClick={()=>setDesign(value=>({...value,core:{...value.core,cellSize:13}}))}>Restore core</button><button onClick={state.cancel}>Cancel search</button><output data-threshold={d.core.density} data-running={state.running} data-stale={state.stale}>{state.message}{state.result&&' RESULT'}</output><DesignGoalsPanel design={d} current={null} state={state} busy={false} onGoalsChange={goals=>setDesign(value=>({...value,goals}))} onApply={candidate=>{if(state.result)setDesign(current=>applyGoalCandidate(current,candidate,state.result!));}}/></>;
}
async function click(text:string){await act(async()=>{const button=[...container.querySelectorAll('button')].find(b=>b.textContent===text);if(!button)throw Error('Button missing: '+text);button.click();});}
beforeEach(async()=>{vi.stubGlobal('Worker',FakeWorker);vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);FakeWorker.instances=[];container=document.createElement('div');document.body.append(container);root=createRoot(container);await act(async()=>root.render(<Harness/>));});
afterEach(async()=>{await act(async()=>root.unmount());container.remove();vi.unstubAllGlobals();});
describe('optional goal workflow and background-job ownership',()=>{
 it('commits edited goals and starts the worker in the same interaction',async()=>{
  await click('Commit goals and search');expect(FakeWorker.instances).toHaveLength(1);const w=FakeWorker.instances[0];expect(w.terminated).toBe(false);expect(w.request.design.goals.areaTarget).toBe(5000);expect(container.querySelector('output')?.getAttribute('data-running')).toBe('true');
  await act(async()=>w.send({type:'exploration',result:resultFor(snapshot)}));expect(w.terminated).toBe(true);expect(container.querySelector('output')?.getAttribute('data-running')).toBe('false');expect(container.querySelector('output')?.textContent).toContain('RESULT');
  // Editing and undoing after completion must never launch the solver implicitly.
  await click('Manual edit');expect(container.querySelector('output')?.getAttribute('data-stale')).toBe('true');await click('Restore core');expect(container.querySelector('output')?.getAttribute('data-stale')).toBe('false');expect(FakeWorker.instances).toHaveLength(1);
 });
 it('terminates a search on manual edits and ignores an already-queued old result',async()=>{
  await click('Commit goals and search');const w=FakeWorker.instances[0],old=resultFor(snapshot);await click('Manual edit');expect(w.terminated).toBe(true);const current=JSON.stringify(snapshot);
  await act(async()=>w.send({type:'exploration',result:old}));expect(container.querySelector('output')?.textContent).not.toContain('RESULT');expect(JSON.stringify(snapshot)).toBe(current);expect(container.querySelector('output')?.textContent).toContain('stopped because');
  await click('Restore core');expect(FakeWorker.instances).toHaveLength(1);
 });
 it('cancels a search without changing the manual design',async()=>{const before=JSON.stringify(snapshot.core);await click('Commit goals and search');const w=FakeWorker.instances[0];await click('Cancel search');expect(w.terminated).toBe(true);expect(JSON.stringify(snapshot.core)).toBe(before);expect(container.querySelector('output')?.textContent).toContain('cancelled');});
 it('allows goal-missing candidates to be compared and applied without changing hardware or restarting search',async()=>{
  await click('Commit goals and search');const d=structuredClone(snapshot),r=resultFor(d);
  r.candidates=[.6975,.8025].map((threshold,index)=>({id:'choice-'+index,design:{...structuredClone(d),core:{...d.core,density:threshold}},metrics:{solidFraction:index?.526:.456,exposedArea:index?2089:2146,envelopeVolume:4760,metalVolume:2200},thumbnail:{path:'M0 0L1 0L0 1Z',viewBox:'0 0 1 1'},sampledWall:1.6,passageTarget:2,issues:[],reviewCount:8}));
  await act(async()=>FakeWorker.instances[0].send({type:'exploration',result:r}));expect(container.textContent).toContain('Below surface-area goal');
  const buttons=()=>[...container.querySelectorAll<HTMLButtonElement>('.goal-apply')];expect(buttons()[0].disabled).toBe(false);
  await act(async()=>buttons()[0].click());expect(snapshot.core.density).toBe(.6975);expect(snapshot.body).toEqual(d.body);expect(snapshot.outlet).toEqual(d.outlet);expect(snapshot.goals).toEqual(d.goals);expect(buttons()[0].textContent).toBe('Applied');
  await act(async()=>buttons()[1].click());expect(snapshot.core.density).toBe(.8025);expect(FakeWorker.instances).toHaveLength(1);
  await click('Manual edit');expect(buttons().every(button=>button.disabled)).toBe(true);
 });
 it('keeps advanced search constraints and both target inputs available',async()=>{
  expect(container.querySelector('[aria-label="Minimum metal density"]')).not.toBeNull();expect(container.querySelector('[aria-label="Maximum metal density"]')).not.toBeNull();
  const select=[...container.querySelectorAll('select')].find(s=>s.parentElement?.textContent?.includes('Surface-area goal'))!;
  await act(async()=>{select.value='target';select.dispatchEvent(new Event('change',{bubbles:true}));});
  expect(container.querySelector('[aria-label="Target connected area"]')).not.toBeNull();expect(container.querySelector('[aria-label="Area to compare"]')).not.toBeNull();expect(container.querySelector('[aria-label="Explore twist"]')).not.toBeNull();expect(container.querySelector('[aria-label="Minimum sampled wall"]')).not.toBeNull();expect(container.textContent).toContain('Detailed manual controls remain below');
 });
});
