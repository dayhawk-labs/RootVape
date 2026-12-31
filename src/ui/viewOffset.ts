import type {PerspectiveCamera} from 'three';
/** Projection shift preserves orbit, pan and user zoom as the inspector covers the view. */
export function visibleViewOffset(height:number,top:number,bottom:number) {
  const safeBottom=Math.min(Math.max(0,bottom),Math.max(0,height-top-48));
  return (safeBottom-Math.max(0,top))/2;
}
export function applyViewOffset(camera:PerspectiveCamera,width:number,height:number,offset:number) {
  if(Math.abs(offset)<.01)camera.clearViewOffset();
  else camera.setViewOffset(width,height,0,offset,width,height);
}
