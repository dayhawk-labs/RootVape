import {describe,it,expect} from 'vitest';
import {PerspectiveCamera,Vector3} from 'three';
import {renderToStaticMarkup} from 'react-dom/server';
import {CameraRig} from '../src/ui/cameraRig';
import {DEFAULT_DESIGN,type DesignPart} from '../src/model/design';
import {fieldHelp,FIELD_HELP_KEYS} from '../src/model/fieldHelp';
import {Field} from '../src/ui/Field';

describe('camera persistence through editing',()=>{
  it('retains orbit, pan and zoom through pending jobs, changed bounds and resized viewports',()=>{
    const camera=new PerspectiveCamera(38),controls={target:new Vector3(),update:()=>undefined},rig=new CameraRig();
    const view={ready:false,reset:0,dimensions:[26,36,26],center:[0,0,0],viewport:{width:393,height:700}};
    expect(rig.update(camera,controls,view)).toBe(false);view.ready=true;expect(rig.update(camera,controls,view)).toBe(true);
    camera.position.set(80,17,-43);controls.target.set(4,7,2);const position=camera.position.clone(),target=controls.target.clone();
    for(const ready of [false,true])expect(rig.update(camera,controls,{...view,ready,dimensions:[31,55,31],center:[0,9,0],viewport:{width:1200,height:800}})).toBe(false);
    expect(camera.position).toEqual(position);expect(controls.target).toEqual(target);
    expect(rig.update(camera,controls,{...view,reset:1,center:[0,9,0]})).toBe(true);expect(controls.target).toEqual(new Vector3(0,9,0));expect(camera.position).not.toEqual(position);
  });
});
describe('slider explanations',()=>{
  it('provides specific help for every numeric design control',()=>{
    for(const part of ['body','outlet','topOutlet','core','assembly','handle','retention','heating','manufacturing','evaluation'] as DesignPart[])for(const [key,value]of Object.entries(DEFAULT_DESIGN[part]))if(typeof value==='number'){
      expect(FIELD_HELP_KEYS).toContain(part+'.'+key);expect(fieldHelp(DEFAULT_DESIGN,part,key).length).toBeGreaterThan(30);expect(fieldHelp(DEFAULT_DESIGN,part,key).length).toBeLessThan(110);
    }
  });
  it('associates the description with both input methods and exposes a tap/keyboard help button',()=>{
    const html=renderToStaticMarkup(<Field label="Fin twist" description="Total rotation of the printed fins." value={0} min={-180} max={180} allowedMin={-180} allowedMax={180} unit="°" onChange={()=>{}} onValidity={()=>{}}/>);
    expect(html).toContain('aria-label="About Fin twist"');expect(html).toContain('role="tooltip"');expect(html.match(/aria-describedby=/g)).toHaveLength(2);expect(html).toContain('Total rotation of the printed fins.');
    expect(html).toMatch(/class="field-value"><input[^>]+\/><span class="unit">°<\/span><\/span><span class="field-help"/);
  });
});
