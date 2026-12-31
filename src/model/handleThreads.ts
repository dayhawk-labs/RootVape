import {coreTop,fitContactLength,inletTop,parseDesign,type Design} from './design';
import {THREAD_STANDARDS} from './threadStandards';
import {handleSizeAllowance} from '../manufacturing/handlePlan';
import {processProfile} from '../manufacturing/profiles';
const up=(n:number)=>Number((Math.ceil((n-1e-8)*10)/10).toFixed(1));
export type ThreadPreparation='supplier-tap'|'tap-ready';
/** Re-size, rather than grow-only, so an existing oversized mount can be refined. Both options stay blind. */
export function applyThreadStandard(input:Design,id:string,prep:ThreadPreparation='supplier-tap'):Design{
 const t=THREAD_STANDARDS.find(t=>t.id===id);if(!t)throw Error('Unknown thread standard.');
 return sizeMount(input,t,prep);
}
/** Re-fit the current thread, including custom diameters/pitches, without switching its standard. */
export function refineHandleMount(input:Design,prep:ThreadPreparation='supplier-tap'):Design{
 return sizeMount(input,{major:input.handle.threadMajor,pitch:input.handle.threadPitch,drill:input.handle.tapDrill},prep);
}
function sizeMount(input:Design,t:{major:number;pitch:number;drill:number},prep:ThreadPreparation):Design{
 const d=structuredClone(input),oldTop=coreTop(d),h=d.handle,profile=processProfile(d.manufacturing.profile),compact=prep==='supplier-tap';
 Object.assign(h,{prep,threadMajor:t.major,threadPitch:t.pitch,tapDrill:t.drill,
  threadDepth:up(compact?Math.max(.6*t.major,2.5*t.pitch):1.25*t.major),
  tapRunout:Number(((compact?1.5:2.5)*t.pitch).toFixed(6)),pointAngle:compact?180:118,wallTarget:compact?1.2:2});
 const nominal=Math.max(h.wallTarget,profile.minFeature===undefined?0:profile.minFeature+(profile.strictMinimum?.05:0));
 const allowance=handleSizeAllowance(profile,Math.max(20,d.body.outerDiameter))??.3,reserve=2*allowance;
 // Supplier mode specifies a nominal pre-tap bore. It does not require a universal drill-out stock allowance.
 h.holeDiameter=compact?t.drill:Number(Math.max(1.5,t.drill-allowance-.4).toFixed(4));
 h.holeDepth=up(h.threadDepth+h.tapRunout+(compact?0:t.drill/(2*Math.tan(59*Math.PI/180))));
 h.diameter=up(t.major+2*(nominal+reserve));h.rimHeight=h.diameter;
 h.collarWidth=up(compact?Math.max(1,profile.minFeature??1):nominal+reserve);
 h.projection=up(Math.max(3,h.collarWidth,h.holeDepth+nominal+reserve-d.body.wall));
 if(h.mount==='rim')h.rimHeight=h.diameter+2;
 if(h.mount==='body')h.axialPosition=Math.max(h.diameter/2+1,Math.min(d.body.length-h.diameter/2-1,h.axialPosition));
 fitContactLength(d);
 const preserved=inletTop(d)-(d.topOutlet.enabled?d.topOutlet.seatThickness+d.topOutlet.plenum:0)-oldTop;
 if(preserved>=0&&preserved<=5)d.core.inset=Number(preserved.toFixed(6));
 return parseDesign(d);
}
