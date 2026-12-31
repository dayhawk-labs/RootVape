import {beforeAll,describe,expect,it} from 'vitest';
import Module from 'manifold-3d';
import type {ManifoldToplevel} from 'manifold-3d';
import {PerspectiveCamera,Vector3} from 'three';
import {sliderAxis,draggedValue} from '../src/ui/sliderGesture';
import {applyViewOffset,visibleViewOffset} from '../src/ui/viewOffset';
import {DEFAULT_DESIGN,STUDY_PRESETS,TEMPLATES,fromTemplate,parseDesign,coreDimensions,extensionMigrationNote,fieldLimits} from '../src/model/design';
import {CORE_PROFILES} from '../src/model/coreProfiles';
import {coilFit} from '../src/model/coil';
import {buildGeometry} from '../src/geometry/build';

describe('touch slider intent',()=>{
  it('keeps taps, jitter and vertical/diagonal scroll gestures from editing',()=>{
    expect(sliderAxis(0,0)).toBe('pending');expect(sliderAxis(5,7)).toBe('pending');
    expect(sliderAxis(2,20)).toBe('vertical');expect(sliderAxis(12,15)).toBe('vertical');
    expect(sliderAxis(80,30,'vertical')).toBe('vertical');
  });
  it('requires horizontal intent and keeps a deliberate edit locked to that axis',()=>{
    expect(sliderAxis(20,2)).toBe('horizontal');expect(sliderAxis(-20,2)).toBe('horizontal');
    expect(sliderAxis(5,40,'horizontal')).toBe('horizontal');
    expect(draggedValue(20,30,300,16,40,.5)).toBe(22.5);
    expect(draggedValue(20,-1000,300,16,40,.5)).toBe(16);
    expect(draggedValue(20,1000,300,16,40,.5)).toBe(40);
  });
});
describe('panel-aware projection',()=>{
  it.each([{width:393,height:800,top:116,bottom:400},{width:393,height:800,top:116,bottom:134},{width:844,height:390,top:116,bottom:220}])('centers the working target in the remaining $width × $height view without changing orbit or zoom',v=>{
    const c=new PerspectiveCamera(38,v.width/v.height,.1,1000);c.position.set(0,0,100);c.lookAt(0,0,0);c.zoom=1.3;c.updateMatrixWorld();
    const position=c.position.clone(),rotation=c.quaternion.clone(),offset=visibleViewOffset(v.height,v.top,v.bottom);
    applyViewOffset(c,v.width,v.height,offset);
    const screenY=(1-new Vector3().project(c).y)*v.height/2;
    expect(screenY).toBeCloseTo((v.top+v.height-v.bottom)/2,6);
    expect(c.position).toEqual(position);expect(c.quaternion.toArray()).toEqual(rotation.toArray());expect(c.zoom).toBe(1.3);
    applyViewOffset(c,v.width,v.height,0);expect(c.view?.enabled).toBe(false);
  });
});
describe('internal outlet extension and study presets',()=>{
  let api:ManifoldToplevel;beforeAll(async()=>{api=await Module();api.setup();});
  it('migrates a protruding v7 stem to a recessed outlet stem while preserving other dimensions',()=>{
    const old=JSON.parse(JSON.stringify(DEFAULT_DESIGN));old.schemaVersion=7;delete old.body.baseThickness;delete old.core.extensionDepth;old.core.bowlExtension=8;
    const next=parseDesign(old);expect(next.schemaVersion).toBe(19);expect(next.core.extensionDepth).toBe(old.outlet.length-2);
    expect(coreDimensions(next).bottom).toBe(-old.outlet.length+2);expect(next.body).toEqual({...old.body,baseThickness:1.2});expect(next.handle).toEqual(old.handle);
    expect(extensionMigrationNote(old)).toContain('retracted');expect(extensionMigrationNote(next)).toBe('');
    old.core.bowlExtension=0;expect(parseDesign(old).core.extensionDepth).toBe(0);
  });
  it('rejects a below-tip stem and constrains the depth and outlet-length controls together',()=>{
    const d=structuredClone(DEFAULT_DESIGN);d.core.extensionDepth=8;
    expect(fieldLimits(d,'core','extensionDepth',0,18,.5).max).toBe(10);
    expect(fieldLimits(d,'outlet','length',6,18,.1).min).toBe(8);
    d.core.extensionDepth=10.5;expect(()=>parseDesign(d)).toThrow(/at or above/);
  });
  it.each(CORE_PROFILES.map(p=>p.id))('keeps the entire %s core at or above the outlet tip, including a flush end',profile=>{
    const d=structuredClone(DEFAULT_DESIGN);d.core.profile=profile;d.core.extensionDepth=d.outlet.length;d.assembly.mode='separate';
    const r=buildGeometry(api,d);expect(r.stats.valid).toBe(true);expect(r.printParts[0].components).toBe(1);
    expect(Math.min(...Array.from(r.printParts.find(p=>p.name==='Core')!.mesh.positions).filter((_,i)=>i%3===2))).toBeCloseTo(-d.outlet.length,4);
    expect(r.stats.bounds.max[2]).toBeGreaterThan(0);expect(parseDesign(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });
  it.each([...TEMPLATES,...STUDY_PRESETS].map(p=>p.id))('builds the %s preset with a connected core and clear nominal coil route',id=>{
    const d=fromTemplate(id),r=buildGeometry(api,d);
    expect(parseDesign(d)).toEqual(d);expect(coilFit(d).errors).toEqual([]);expect(r.stats.valid).toBe(true);
    expect(r.printParts.every(p=>p.components===1)).toBe(true);expect(r.coreMetrics!.exposedArea).toBeGreaterThan(0);expect(r.coreMetrics!.solidFraction).toBeGreaterThanOrEqual(.45);expect(r.coreMetrics!.solidFraction).toBeLessThanOrEqual(.55);
    expect(d.core.extensionDepth).toBe(0);
  });
});
