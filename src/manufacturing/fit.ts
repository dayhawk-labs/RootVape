import {coreDimensions,type Design} from '../model/design';
import {diameterTolerance,type ProcessProfile} from './profiles';

/** Worst-case cold diameter stack, not a thermal/contact-fit model. */
export function coldFit(d:Design,profile:ProcessProfile) {
  const allowance=(diameter:number)=>{
    const xy=diameterTolerance(profile,diameter);
    const z=profile.zTolerance===undefined?null:profile.toleranceRule==='add'?profile.zTolerance+(profile.relativeTolerance??0)*diameter:Math.max(profile.zTolerance,(profile.relativeTolerance??0)*diameter);
    return d.manufacturing.buildAxis.endsWith('Z')?xy:xy===null||z===null?null:Math.max(xy,z);
  };
  const core=allowance(2*coreDimensions(d).radius),housing=d.assembly.mode==='core'?d.manufacturing.matingTolerance:allowance(d.body.outerDiameter-2*d.body.wall);
  const stack=core===null||housing===null?null:core+housing;
  return {core,housing,stack,margin:stack===null?null:d.assembly.clearance-stack};
}
