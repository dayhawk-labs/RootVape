// @vitest-environment jsdom
import {act,useState} from 'react';import {createRoot,type Root} from 'react-dom/client';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {loadPrintPreset} from '../src/model/presetCatalog';import {geometryKey} from '../src/model/design';import {useGeometry} from '../src/ui/useGeometry';
class FakeWorker {
 static instances:FakeWorker[]=[];onmessage:((e:{data:any})=>void)|null=null;onerror:((e:any)=>void)|null=null;request:any;terminated=false;
 constructor(){FakeWorker.instances.push(this);}postMessage(value:any){this.request=value;}terminate(){this.terminated=true;}send(value:any){this.onmessage?.({data:{...value,id:this.request.id}});}
}
let root:Root,container:HTMLDivElement;
function Harness(){const [d,setDesign]=useState(()=>loadPrintPreset('head-20-injector')),g=useGeometry(d,'fine',()=>{});return <><button onClick={()=>g.exportModel('3mf')}>Export</button><button onClick={()=>setDesign(old=>({...old,goals:{...old.goals,areaTarget:5500}}))}>Change goal</button><output data-report={g.report!==null} data-current={g.current} data-prepared={g.preparedFormat??''} data-exporting={g.exporting}/></>;}
async function click(text:string){await act(async()=>[...container.querySelectorAll('button')].find(b=>b.textContent===text)!.click());}
beforeEach(async()=>{vi.useFakeTimers();vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('Worker',FakeWorker);FakeWorker.instances=[];container=document.createElement('div');document.body.append(container);root=createRoot(container);await act(async()=>root.render(<Harness/>));await act(async()=>vi.advanceTimersByTime(300));const preview=FakeWorker.instances[0],d=preview.request.design;await act(async()=>preview.send({type:'result',result:{geometryKey:geometryKey(d),stats:{valid:true},parts:[],printParts:[],mesh:{},section:{}},assessment:{}}));});
afterEach(async()=>{await act(async()=>root.unmount());container.remove();vi.unstubAllGlobals();vi.useRealTimers();});
describe('goal metadata in prepared exports',()=>{
 it('invalidates an old prepared project without rebuilding geometry when only goals change',async()=>{await click('Export');const exp=FakeWorker.instances[1];await act(async()=>exp.send({type:'export',bytes:new Uint8Array([1]),format:'3mf',name:'study.3mf',mime:'application/3mf',report:{}}));expect(container.querySelector('output')!.getAttribute('data-prepared')).toBe('3mf');expect(container.querySelector('output')!.getAttribute('data-report')).toBe('true');await click('Change goal');expect(container.querySelector('output')!.getAttribute('data-prepared')).toBe('');expect(container.querySelector('output')!.getAttribute('data-current')).toBe('true');expect(FakeWorker.instances).toHaveLength(2);await click('Export');expect(FakeWorker.instances[2].request.design.goals.areaTarget).toBe(5500);});
 it('ignores a delayed export with old goals after a metadata edit',async()=>{await click('Export');const exp=FakeWorker.instances[1];await click('Change goal');expect(exp.terminated).toBe(true);await act(async()=>exp.send({type:'export',bytes:new Uint8Array([1]),format:'3mf',name:'old.3mf',mime:'application/3mf',report:{}}));expect(container.querySelector('output')!.getAttribute('data-prepared')).toBe('');expect(container.querySelector('output')!.getAttribute('data-exporting')).toBe('false');});
});
