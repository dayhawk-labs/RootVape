import type {Design} from '../model/design';
import {matchingThread,threadCallout} from '../model/threadStandards';
import {diameterTolerance,processProfile,type ProcessProfile} from './profiles';
/** Dimensional planning reserves, not a material strength or thread-stripping model. */
export function handleSizeAllowance(profile:ProcessProfile,size:number){
 const xy=diameterTolerance(profile,size);if(xy===null||profile.zTolerance===undefined)return null;
 const z=profile.toleranceRule==='add'?profile.zTolerance+(profile.relativeTolerance??0)*size:Math.max(profile.zTolerance,(profile.relativeTolerance??0)*size);
 return Math.max(xy,z);
}
export function handlePlan(d:Design){
 const h=d.handle,profile=processProfile(d.manufacturing.profile),active=d.assembly.mode!=='core'&&d.heating.mode==='wireless'&&h.enabled,supplier=h.prep==='supplier-tap';
 const point=h.pointAngle>=179.99?0:h.tapDrill/(2*Math.tan(h.pointAngle*Math.PI/360));
 const fullDrillDepth=h.threadDepth+h.tapRunout,tipDepth=fullDrillDepth+point;
 const mountExtra=h.mount==='rim'?Math.max(.7,d.retention.kind==='shoulder'?d.retention.width:.7):0;
 const back=d.body.wall+mountExtra+h.projection-Math.max(h.holeDepth,tipDepth);
 const side=(h.diameter-h.threadMajor)/2,axial=h.mount==='collar'?(h.rimHeight-h.threadMajor)/2:side;
 const allowance=handleSizeAllowance(profile,Math.max(h.diameter,h.holeDepth,d.body.outerDiameter)),reserve=allowance===null?null:2*allowance;
 const required=Math.max(h.wallTarget,profile.minFeature===undefined?0:profile.minFeature+(profile.strictMinimum?.05:0));
 const stock=supplier||allowance===null?null:h.tapDrill-h.holeDiameter-allowance;
 const remaining=reserve===null?null:Math.min(back,side,axial)-reserve,issues:string[]=[];
 if(active&&h.prep!=='legacy'){
  if(supplier?h.holeDiameter>h.tapDrill+1e-6:h.holeDiameter>=h.tapDrill)issues.push(supplier?'The nominal pilot exceeds the specified pre-tap bore.':'The printed pilot must be smaller than the pre-tap drill.');
  if(h.tapDrill>=h.threadMajor)issues.push('The pre-tap bore must be smaller than the finished thread.');
  if(h.holeDepth+1e-6<tipDepth)issues.push('Blind pilot depth must contain the thread, tool runout and any point clearance.');
  if(!supplier&&h.tapRunout+1e-6<2*h.threadPitch)issues.push('Allow at least two pitches for the selected bottoming-tap runout policy.');
  if(Math.min(back,side,axial)+1e-6<h.wallTarget)issues.push('The finished blind thread needs more surrounding metal or backing.');
  if(allowance===null||profile.material==='Unspecified')issues.push('Select a metal supplier/material with a published size allowance for the prepared mount.');
  if(stock!==null&&stock<.15-1e-6)issues.push('Print variation leaves less than 0.15 mm diametral cleanup stock before drilling.');
  if(remaining!==null&&remaining<required-1e-6)issues.push('The finished mount falls below its wall target after the two-surface tolerance reserve.');
 }
 const notes=supplier?[
  'SUPPLIER REVIEW REQUIRED: finish the specified blind thread after printing. The modeled bore is nominal pre-tap size, not an assertion that the rough print is ready for direct tapping. Inspect and size it as needed.',
  'Keep the hole blind. No tool, thread or screw may break through into the air bore. The maximum permitted penetration is the modeled blind depth, including any drill point or tool lead.',
  'The compact default requests about 0.6 × diameter or 2.5 pitches of full thread, whichever is longer, plus 1.5 pitches of tool runout for a supplier-approved short-lead bottoming process. These are editable quote dimensions, not a universal tapping allowance or a strength calculation. The supplier must accept the actual tooling and engagement; otherwise increase the dimensions or use Drill and tap stock.',
  'The flat-bottom envelope does not prescribe a conventional twist drill. A pointed tool needs its extra penetration reserved in the plan. Do not assume a supplier can meet the blind depth using a particular tap.',
 ]:[
  'Cutting tap only. Drill after printing; do not tap the rough printed pilot directly. Confirm tap-drill diameter with the actual tool maker.',
  'Runout starts at two pitches for a bottoming tap. Longer lead tools need more space. The drill-point model uses the entered included angle.',
  'Drill/tap full-thread engagement starts at 1.25 × diameter, an editable planning start, not a verified strength requirement.',
 ];
 notes.push('Published size allowances are applied twice as a conservative surrounding-stock reserve. Hole distortion, tool alignment and positional error still need inspection.','Confirm heat treatment, machinability, fixturing, screw protrusion, shoulder seating and hot handle strength with the fabricator. Deburr and remove chips before assembly.');
 return {active,mode:h.prep,blind:true,noBreakthrough:true,callout:threadCallout(h),standard:matchingThread(h)?.id??'custom',material:profile.material,allowance,reserve,required,back,side,axial,remaining,stock,point,fullDrillDepth,tipDepth,maximumToolPenetration:h.holeDepth,engagementRatio:h.threadDepth/h.threadMajor,issues,notes};
}
export function handlePlanText(d:Design){
 const p=handlePlan(d),h=d.handle;if(!p.active)return 'No head-mounted handle thread is generated.\n';
 if(h.prep==='legacy')return 'Legacy blind pilot Ø'+h.holeDiameter+' × '+h.holeDepth+' mm; intended '+p.callout+'. Tap stock, full engagement and bottom clearance are not planned. Select a thread preparation before machining.\n';
 const method=h.prep==='supplier-tap'?
  ['Process: supplier-finished blind thread; supplier must accept bore size, tool access and full-thread depth.','Modeled nominal pre-tap bore: Ø'+h.holeDiameter.toFixed(3)+' × '+h.holeDepth.toFixed(3)+' mm, flat bottom. Inspect and finish bore as required; no universal drill-out stock is imposed.','Maximum permitted tool penetration: '+h.holeDepth.toFixed(3)+' mm from the flat mounting face, including all tool points/leads.']:
  ['As-printed flat-bottom pilot: Ø'+h.holeDiameter.toFixed(3)+' × '+h.holeDepth.toFixed(3)+' mm deep from the pad face.','Post-print drill: Ø'+h.tapDrill.toFixed(4)+' mm to '+p.fullDrillDepth.toFixed(3)+' mm full-diameter depth; '+h.pointAngle+'° point, '+p.tipDepth.toFixed(3)+' mm maximum tip penetration.','Diametral cleanup stock after hole-size allowance: '+(p.stock===null?'unverified':p.stock.toFixed(3)+' mm')+'.'];
 return ['HANDLE / HEATSINK BLIND THREAD SPECIFICATION','Material: '+p.material,'Thread: '+p.callout+'; full thread depth '+h.threadDepth.toFixed(3)+' mm; '+p.engagementRatio.toFixed(2)+' × major diameter.','NO BREAKTHROUGH INTO AIR BORE.',...method,'Specified pre-tap diameter: '+h.tapDrill.toFixed(4)+' mm.','Tool runout allowance beyond full threads: '+h.tapRunout.toFixed(3)+' mm.','Finished-thread backing '+p.back.toFixed(3)+' mm; side ligament '+p.side.toFixed(3)+' mm; axial ligament '+p.axial.toFixed(3)+' mm nominal.','Two-surface reserve: '+(p.reserve===null?'unverified':p.reserve.toFixed(3)+' mm')+'; remaining ligament '+(p.remaining===null?'unverified':p.remaining.toFixed(3)+' mm')+'; target '+p.required.toFixed(3)+' mm.',...p.issues.map(s=>'NEEDS ATTENTION: '+s),...p.notes].join('\n')+'\n';
}
