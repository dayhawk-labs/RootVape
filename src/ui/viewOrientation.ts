import {Matrix4,PerspectiveCamera,Quaternion,Vector3} from 'three';

export const CAMERA_VIEWS=[
  {id:'top',label:'Top',axis:'+Z',color:'#75a9f2',cad:[0,0,1]},
  {id:'bottom',label:'Bottom',axis:'−Z',color:'#75a9f2',cad:[0,0,-1]},
  {id:'front',label:'Front',axis:'−Y',color:'#94cf86',cad:[0,-1,0]},
  {id:'back',label:'Back',axis:'+Y',color:'#94cf86',cad:[0,1,0]},
  {id:'right',label:'Right',axis:'+X',color:'#ec8c83',cad:[1,0,0]},
  {id:'left',label:'Left',axis:'−X',color:'#ec8c83',cad:[-1,0,0]},
  {id:'iso',label:'Isometric',axis:'',color:'#c3d9b1',cad:[1,-1,1]},
] as const;
export type CameraView=typeof CAMERA_VIEWS[number]['id'];
/** The model's Z-up CAD group is rotated into the viewer's Y-up world. */
export function viewDirection(id:CameraView) {
  const cad=CAMERA_VIEWS.find(v=>v.id===id)!.cad;
  const direction=new Vector3(cad[0],cad[2],-cad[1]);
  // OrbitControls avoids an exact pole. Fix top/bottom roll without changing
  // the orbit-up axis; the deviation is one millionth of a radian.
  if(direction.x===0&&direction.z===0)direction.z=1e-6;
  return direction.normalize();
}
export function viewQuaternion(id:CameraView) {
  return new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(viewDirection(id),new Vector3(),new Vector3(0,1,0)));
}
export function snapCamera(camera:PerspectiveCamera,controls:{target:Vector3;enableDamping:boolean;update:()=>unknown},id:CameraView) {
  const target=controls.target.clone(),distance=camera.position.distanceTo(target),damping=controls.enableDamping;
  // Clear queued damping before applying the requested view. Preserve the
  // current target/distance, rather than reframing or undoing the user's pan.
  controls.enableDamping=false;controls.update();controls.target.copy(target);
  camera.up.set(0,1,0);camera.position.copy(viewDirection(id).multiplyScalar(distance).add(target));camera.lookAt(target);
  controls.update();controls.enableDamping=damping;
}
export function projectedAxes(q:readonly number[]) {
  const inverse=new Quaternion(...q as [number,number,number,number]).invert();
  return CAMERA_VIEWS.filter(v=>v.id!=='iso').map(v=>{
    const p=viewDirection(v.id).applyQuaternion(inverse);
    return {...v,x:60+42*p.x,y:60-42*p.y,depth:p.z};
  }).sort((a,b)=>a.depth-b.depth);
}
/** Only the small DOM gizmo subscribes; orbiting does not rerender the model. */
export class OrientationStore {
  private value={quaternion:viewQuaternion('iso').toArray(),ready:false};
  private listeners=new Set<()=>void>();
  getSnapshot=()=>this.value;
  subscribe=(listener:()=>void)=>{this.listeners.add(listener);return()=>{this.listeners.delete(listener);};};
  set(q:Quaternion,ready=true) {
    const a=q.toArray();if(ready===this.value.ready&&a.every((v,i)=>Math.abs(v-this.value.quaternion[i])<1e-5))return;
    this.value={quaternion:a,ready};this.listeners.forEach(fn=>fn());
  }
  unavailable(){if(this.value.ready){this.value={...this.value,ready:false};this.listeners.forEach(fn=>fn());}}
}
