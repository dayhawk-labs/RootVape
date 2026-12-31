// @vitest-environment jsdom
import {act,useState} from 'react';import {createRoot,type Root} from 'react-dom/client';import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';import {HandleThreadSettings} from '../src/ui/HandleThreadSettings';import {fromTemplate,type Design} from '../src/model/design';
let root:Root,container:HTMLDivElement,current:Design;
function Harness(){const [d,setDesign]=useState(()=>fromTemplate('25-injector'));current=d;return <HandleThreadSettings design={d} onChange={setDesign} field={(_part,_key,label)=><span>{label}</span>} onReviewMaterial={()=>{}}/>;}
beforeEach(async()=>{vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);container=document.createElement('div');document.body.append(container);root=createRoot(container);await act(async()=>root.render(<Harness/>));});afterEach(async()=>{await act(async()=>root.unmount());container.remove();vi.unstubAllGlobals();});
async function select(selector:string,value:string){const el=container.querySelector<HTMLSelectElement>(selector)!;await act(async()=>{el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}));});}
describe('blind thread preparation',()=>{
 it('defaults to a compact supplier-finished blind mount while retaining detailed controls',async()=>{
  expect(container.textContent).toContain('retains its original pilot');await select('select[aria-label="Handle / heatsink thread standard"]','10-24');expect(current.handle.prep).toBe('supplier-tap');expect(current.handle.threadMajor).toBe(4.826);expect(container.textContent).toContain('#10-24 UNC-2B RH');expect(container.textContent).toContain('Specified pre-tap diameter');expect(container.textContent).toContain('Tool point angle');expect(container.textContent).toContain('no opening into the air bore');expect(container.textContent).toContain('Review material');expect(container.querySelectorAll('a')).toHaveLength(0);
 });
 it('switches to reinforced drill/tap stock and can refine an oversized existing mount',async()=>{
  await select('select[aria-label="Handle / heatsink thread standard"]','10-24');const compact=current.handle.projection;await select('select[aria-label="Thread preparation"]','tap-ready');expect(current.handle.prep).toBe('tap-ready');expect(current.handle.projection).toBeGreaterThan(compact*2);const button=Array.from(container.querySelectorAll('button')).find(b=>b.textContent==='Refine to compact blind mount')!;await act(async()=>button.click());expect(current.handle.prep).toBe('supplier-tap');expect(current.handle.projection).toBe(compact);
 });
 it('allows metric and custom dimensions without offering an air-bore opening',async()=>{
  await select('select[aria-label="Handle / heatsink thread standard"]','m6');expect(current.handle.threadMajor).toBe(6);await select('select[aria-label="Handle / heatsink thread standard"]','custom');expect(container.querySelector('details[open]')).not.toBeNull();expect(container.textContent).toContain('not guaranteed accessory compatibility');expect(Array.from(container.querySelectorAll('option')).some(o=>/through|open.*bore/i.test(o.textContent??''))).toBe(false);
 });
});
