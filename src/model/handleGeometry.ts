import type {Design} from './design';
/** Pilot datum in original CAD millimetres. The tool travels inward along `direction`. */
export function handleDatum(d:Design,end:'top'|'bottom'){
 const h=d.handle,R=d.body.outerDiameter/2,mountR=h.mount==='rim'?R+Math.max(.7,d.retention.kind==='shoulder'?d.retention.width:.7):R;
 const z=h.mount==='collar'?(end==='bottom'?0:d.body.length)+h.rimHeight/2:h.mount==='rim'?d.body.length+h.rimHeight/2:h.mount==='ear'?d.body.length+h.diameter/2+.5:h.axialPosition;
 const angle=h.azimuth*Math.PI/180,ca=Math.cos(angle),sa=Math.sin(angle);
 return {face:[(mountR+h.projection)*ca,(mountR+h.projection)*sa,z],direction:[-ca,-sa,0],end,mountR};
}
