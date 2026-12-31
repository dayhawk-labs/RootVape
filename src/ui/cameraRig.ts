import { PerspectiveCamera, Vector3 } from 'three';
import { fitCamera } from './cameraFit';
/** A design edit never reframes an already-initialized orbit/pan/zoom state. */
export class CameraRig {
  private initialized=false;
  private lastReset=0;
  update(camera:PerspectiveCamera,controls:{target:Vector3;update:()=>unknown},view:{ready:boolean;reset:number;dimensions:number[];center:number[];viewport:{width:number;height:number}}) {
    if(!view.ready||this.initialized&&this.lastReset===view.reset)return false;
    const target=new Vector3(...view.center);
    camera.position.copy(fitCamera(view.dimensions,view.viewport)).add(target);
    camera.lookAt(target);camera.updateProjectionMatrix();
    controls.target.copy(target);controls.update();this.initialized=true;this.lastReset=view.reset;return true;
  }
}
