import type {Manifold,ManifoldToplevel} from 'manifold-3d';
import {socketDiameter,type BowlInterface} from '../model/design';

/** Bowl-facing module at Z=0: seating plate above, open connection below.
 * Rotate 180° and translate to attach the same construction to the top end.
 */
export function interfaceSolid(api:ManifoldToplevel,port:BowlInterface,radius:number,wall:number,seat:number,segments:number,own:(m:Manifold)=>Manifold){
 const cylinder=(h:number,r:number,r2=r)=>own(api.Manifold.cylinder(h,r,r2,segments));
 const shift=(m:Manifold,z:number)=>own(m.translate([0,0,z]));
 const socketR=socketDiameter(port)/2;
 const skirtR=port.kind==='diffuser'?(port.socketStyle==='thin-wall'?socketR+wall:Math.max(radius,socketR+wall)):port.diameter/2;
 const plateR=Math.max(radius,skirtR);
 const plate=own(cylinder(seat,plateR).subtract(shift(cylinder(seat+2,port.boreDiameter/2),-1)));
 const outer=shift(cylinder(port.length+.1,port.kind==='injector'?port.tipDiameter/2:skirtR,port.kind==='injector'?port.diameter/2:skirtR),-port.length);
 const inner=shift(cylinder(port.length+2,port.kind==='injector'?port.boreDiameter/2:socketR),-port.length-.3);
 return own(api.Manifold.union([plate,own(outer.subtract(inner))]));
}
