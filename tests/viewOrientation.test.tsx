import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {PerspectiveCamera,Vector3} from 'three';
import {OrbitControls} from 'three-stdlib';
import {CAMERA_VIEWS,OrientationStore,projectedAxes,snapCamera,viewDirection,viewQuaternion} from '../src/ui/viewOrientation';
import {ViewGizmo} from '../src/ui/ViewGizmo';
import {CameraRig} from '../src/ui/cameraRig';

describe('CAD axis view picker',()=>{
  it.each(CAMERA_VIEWS)('snaps to $label with the real OrbitControls, preserving pan, distance and lens',view=>{
    const camera=new PerspectiveCamera(38,393/800,.1,1000),controls=new OrbitControls(camera);
    controls.enableDamping=true;controls.target.set(3,-4,2);camera.position.set(34,20,50);camera.zoom=1.7;controls.update();
    const target=controls.target.clone(),distance=camera.position.distanceTo(target),zoom=camera.zoom;
    snapCamera(camera,controls,view.id);controls.update();
    expect(controls.target.distanceTo(target)).toBeLessThan(1e-10);
    expect(camera.position.distanceTo(target)).toBeCloseTo(distance,8);expect(camera.zoom).toBe(zoom);
    const direction=camera.position.clone().sub(target).normalize();expect(direction.dot(viewDirection(view.id))).toBeCloseTo(1,10);
    expect(camera.quaternion.angleTo(viewQuaternion(view.id))).toBeLessThan(1e-5);expect(controls.enableDamping).toBe(true);
    
  });
  it('maps CAD Z along the head and Y into the viewer depth, rather than swapping top and front',()=>{
    expect(viewDirection('top').distanceTo(new Vector3(0,1,0))).toBeLessThan(2e-6);
    expect(viewDirection('front').toArray()).toEqual([0,0,1]);expect(viewDirection('right').distanceTo(new Vector3(1,0,0))).toBe(0);
    const axes=projectedAxes(viewQuaternion('front').toArray());
    expect(axes.find(v=>v.id==='top')!.y).toBeLessThan(20);expect(axes.find(v=>v.id==='right')!.x).toBeGreaterThan(100);
  });
  it('keeps a picked view across design changes until Reset is explicitly requested',()=>{
    const camera=new PerspectiveCamera(38,1),controls=new OrbitControls(camera),rig=new CameraRig();
    const initial={ready:true,reset:0,dimensions:[20,30,20],center:[0,0,0],viewport:{width:393,height:800}};
    rig.update(camera,controls,initial);controls.target.set(2,3,4);snapCamera(camera,controls,'top');const position=camera.position.clone();
    expect(rig.update(camera,controls,{...initial,dimensions:[25,35,25]})).toBe(false);expect(camera.position.toArray()).toEqual(position.toArray());
    expect(rig.update(camera,controls,{...initial,reset:1})).toBe(true);
  });
  it('updates only the gizmo subscription, suppresses unchanged frames and exposes keyboard-native view buttons',()=>{
    const store=new OrientationStore();let calls=0;const unsubscribe=store.subscribe(()=>calls++);
    store.set(viewQuaternion('top'));store.set(viewQuaternion('top'));expect(calls).toBe(1);
    const html=renderToStaticMarkup(<ViewGizmo store={store} onPick={()=>{}}/>);
    expect(html).toContain('View top (+Z)');expect(html).not.toContain('Choose camera view');expect(html).not.toContain('View isometric');expect(html).not.toContain('disabled=""');
    store.unavailable();expect(calls).toBe(2);const fallback=renderToStaticMarkup(<ViewGizmo store={store} onPick={()=>{}}/>);
    expect(fallback).toContain('unavailable');expect(fallback).toContain('disabled=""');unsubscribe();
  });
});
