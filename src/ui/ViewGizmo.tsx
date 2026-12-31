import {useSyncExternalStore} from 'react';
import {Quaternion} from 'three';
import {CAMERA_VIEWS,projectedAxes,viewQuaternion,type CameraView,type OrientationStore} from './viewOrientation';

export function ViewGizmo({store,onPick,compact=false}:{store:OrientationStore;onPick:(view:CameraView)=>void;compact?:boolean}) {
  const state=useSyncExternalStore(store.subscribe,store.getSnapshot,store.getSnapshot);
  const axes=projectedAxes(state.quaternion),q=new Quaternion(...state.quaternion);
  const selected=CAMERA_VIEWS.find(v=>q.angleTo(viewQuaternion(v.id))<.002)?.id;
  const pick=(view:CameraView)=>{if(state.ready)onPick(view);};
  return <div className={'view-gizmo'+(state.ready?'':' unavailable')+(compact?' compact':'')} aria-label="Camera orientation">
    <div className="gizmo-axes" role="group" aria-label="Pick a view axis">
      <svg viewBox="0 0 120 120" aria-hidden="true">{axes.map(a=><line key={a.id} x1="60" y1="60" x2={a.x} y2={a.y} stroke={a.color} strokeWidth={a.axis[0]==='+'?2:1} opacity={a.depth<0?.4:.9}/>)}</svg>
      {axes.map(a=><button type="button" className={'axis-head'+(a.depth<0?' rear':'')} key={a.id}
        style={{left:a.x/1.2+'%',top:a.y/1.2+'%',zIndex:Math.round(a.depth*10)+12,color:a.color}}
        title={a.label+' ('+a.axis+')'} aria-label={'View '+a.label.toLowerCase()+' ('+a.axis+')'} aria-pressed={selected===a.id}
        disabled={!state.ready} onClick={()=>pick(a.id)}>{a.axis[0]==='+'?a.axis[1]:a.axis}</button>)}
    </div>
  </div>;
}
