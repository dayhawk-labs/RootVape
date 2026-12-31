import type {CoreMetrics} from '../geometry/types';
export interface Scenario {flow:number;inlet:number;coreTemperature:number;h:number;lengthFactor:number}
export const DEFAULT_SCENARIO:Scenario={flow:8,inlet:22,coreTemperature:300,h:40,lengthFactor:1};
/** Smooth circular-channel equivalent + constant-temperature NTU scenario.
 * These are disclosed reference models, not a solved pressure/temperature field.
 */
export function performanceEstimate(core:CoreMetrics,s:Scenario) {
  if(!Object.values(s).every(Number.isFinite)||s.flow<=0||s.inlet<=-273.15||s.h<=0||s.lengthFactor<1||s.coreTemperature<s.inlet)throw Error('Invalid heat/draw scenario.');
  const flow=s.flow/60000,T=s.inlet+273.15,rho=101325/(287.05*T),mu=1.716e-5*(T/273)**1.5*(273+111)/(T+111),massFlow=rho*flow,cp=1005;
  let pressure=0,maxRe=0,minArea=Infinity,minDh=Infinity,blocked=!core.slices.length;
  for(const slice of core.slices) {
    minArea=Math.min(minArea,Math.max(0,slice.openArea));
    if(slice.openArea<=1e-6||slice.wettedPerimeter<=0){blocked=true;minDh=0;continue;}
    const area=slice.openArea*1e-6,Dh=4*slice.openArea/slice.wettedPerimeter*1e-3,velocity=flow/area;
    pressure+=32*mu*velocity*(slice.length/1000)*s.lengthFactor/(Dh*Dh);
    maxRe=Math.max(maxRe,rho*velocity*Dh/mu);minArea=Math.min(minArea,slice.openArea);minDh=Math.min(minDh,Dh*1000);
  }
  const effectiveness=1-Math.exp(-s.h*core.exposedArea*1e-6/(massFlow*cp));
  const outlet=s.inlet+effectiveness*(s.coreTemperature-s.inlet),power=massFlow*cp*(outlet-s.inlet);
  return {pressurePa:blocked||maxRe>2300?null:pressure,maxRe,minArea:Number.isFinite(minArea)?minArea:null,minDh:Number.isFinite(minDh)?minDh:null,blocked,effectiveness:blocked?null:effectiveness,outlet:blocked?null:outlet,power:blocked?null:power,massFlow};
}
