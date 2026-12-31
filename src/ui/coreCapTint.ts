import {Color,type MeshStandardMaterial} from 'three';

export interface CoreCapMask {radius:number;top:number;segments:number}
/** Exact radial boundary of the regular polygon used for the shell bore. */
export function boreRadiusAt(angle:number,radius:number,segments:number) {
  const step=2*Math.PI/segments,local=((angle%step)+step)%step-step/2;
  return radius*Math.cos(step/2)/Math.cos(local);
}
export function isShellCap(point:number[],mask:CoreCapMask) {
  return Math.abs(point[2]-mask.top)<.0001&&Math.hypot(point[0],point[1])>boreRadiusAt(Math.atan2(point[1],point[0]),mask.radius,mask.segments);
}
export function capTintUniforms() {
  return {rvTintEnabled:{value:0},rvBoreRadius:{value:1},rvCoreTop:{value:1},rvBoreSegments:{value:160},rvShellColor:{value:new Color('#a1b1aa')}};
}
/** Color attribution only: the single physical union boundary remains intact. */
export function tintCoreCap(shader:Parameters<MeshStandardMaterial['onBeforeCompile']>[0],uniforms:ReturnType<typeof capTintUniforms>) {
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader='varying vec3 rvCadPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrvCadPosition = position;');
  shader.fragmentShader='varying vec3 rvCadPosition;\nuniform float rvTintEnabled;\nuniform float rvBoreRadius;\nuniform float rvCoreTop;\nuniform float rvBoreSegments;\nuniform vec3 rvShellColor;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
float rvStep = 6.283185307179586 / rvBoreSegments;
float rvAngle = mod(atan(rvCadPosition.y, rvCadPosition.x), rvStep) - rvStep * 0.5;
float rvBoundary = rvBoreRadius * cos(rvStep * 0.5) / cos(rvAngle);
if (rvTintEnabled > 0.5 && abs(rvCadPosition.z - rvCoreTop) < 0.0001 && length(rvCadPosition.xy) > rvBoundary) diffuseColor.rgb = rvShellColor;
`);
}
