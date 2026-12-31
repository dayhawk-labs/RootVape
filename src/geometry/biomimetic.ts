import type { CrossSection, Manifold, ManifoldToplevel, Vec2 } from 'manifold-3d';
import {twistedSection} from './twistedSection';
import { coreDimensions, type Design } from '../model/design';

export interface FinPath { points: Vec2[]; widths: number[] }
export interface FinLayout { paths: FinPath[]; hubInner: number; hubOuter: number; count: number }
function random(seed: number) {
  let state=seed>>>0;
  return ()=>{state+=0x6D2B79F5;let n=state;n=Math.imul(n^n>>>15,n|1);n^=n+Math.imul(n^n>>>7,n|61);return ((n^n>>>14)>>>0)/4294967296;};
}
const polar=(r:number,a:number):Vec2=>[r*Math.cos(a),r*Math.sin(a)];
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
export function finLayout(d:Design):FinLayout {
  const {radius:R}=coreDimensions(d), w=d.core.featureSize, scale=d.core.cellSize, variation=d.core.variation;
  const rng=random(d.core.seed), phase=rng()*2*Math.PI;
  const count=Math.max(5,Math.min(14,Math.round(2*Math.PI*R/(scale*(d.core.profile==='coral'?1:1.25)))));
  const hubInner=d.core.boreDiameter/2, hubOuter=d.core.hubDiameter/2;
  const paths:FinPath[]=[];
  const add=(points:Vec2[],widths:number[])=>paths.push({points,widths});
  for(let i=0;i<count;i++) {
    const angle=phase+2*Math.PI*i/count, sector=2*Math.PI/count;
    if(d.core.profile==='coral') {
      // Pinnate dendrites: a radial stem, alternating side branches and smaller
      // outer twigs. No horizontal cage rings and no skin over the air gaps.
      const bend=(rng()-.5)*variation*.22;
      const stem=(t:number)=>polar(lerp(hubOuter-.2,R+.5,t),angle+bend*Math.sin(Math.PI*t));
      const points=Array.from({length:13},(_,j)=>stem(j/12));
      add(points,points.map((_,j)=>lerp(w,w*.6,j/12)));
      for(let row=0;row<4;row++) for(const side of [-1,1]) {
        const t=.20+row*.19+(rng()-.5)*variation*.035, from=stem(t);
        const radius=lerp(hubOuter,R,t), endR=Math.min(R-.25,radius+(R-hubOuter)*.16);
        const tipAngle=angle+side*sector*(.23+(rng()-.5)*variation*.07);
        const tip=polar(endR,tipAngle), control=polar(lerp(radius,endR,.6),angle+side*sector*.07);
        const branch=Array.from({length:9},(_,j)=>{const u=j/8;return [((1-u)**2)*from[0]+2*(1-u)*u*control[0]+u*u*tip[0],((1-u)**2)*from[1]+2*(1-u)*u*control[1]+u*u*tip[1]] as Vec2;});
        add(branch,branch.map((_,j)=>lerp(w*.8,w*.4,j/8)));
        // A visible second fork on the outer branches, with finite overlap.
        if(row>=1) {
          const fork=branch[5], forkTip=polar(Math.min(R-.25,endR+.45*w),tipAngle-side*sector*.075);
          add([fork,[(fork[0]+forkTip[0])/2,(fork[1]+forkTip[1])/2],forkTip],[w*.65,w*.5,w*.4]);
        }
      }
    } else if(d.core.profile==='vascular') {
      // Metal veins branch outward; air remains the space between the veins.
      // Replaces the previous mostly-solid block with small drilled passages.
      const start=polar(hubOuter-.2,angle);
      const fork=(from:Vec2,radius:number,theta:number,spread:number,depth:number)=>{
        if(!depth){const end=polar(R+.5,theta);add([from,polar((radius+R)/2,theta),end],[w,w*.9,w*.85]);return;}
        const nextR=depth===2?hubOuter+(R-hubOuter)*.38:hubOuter+(R-hubOuter)*.71;
        for(const side of [-1,1]) {
          const a=theta+side*spread*(.9+variation*(rng()-.5)*.15), end=polar(nextR,a);
          const mid=polar((radius+nextR)/2,lerp(theta,a,.35));
          add([from,mid,end],[w*(1+depth*.18),w*(1+depth*.08),w]);fork(end,nextR,a,spread*.48,depth-1);
        }
      };
      fork(start,hubOuter,angle,sector*.19,2);
    } else {
      const points=Array.from({length:19},(_,j)=>{const t=j/18,r=lerp(hubOuter-.2,R+.5,t);return polar(r,angle+variation*.20*Math.sin(Math.PI*t)*Math.sin(phase+t*2.4));});
      add(points,points.map(()=>w));
    }
  }
  return {paths,hubInner,hubOuter,count};
}

/** Native 2D metal outlines swept along Z. The same open section reaches both
 * ends; axial twist is an actual solid transformation, not a display effect.
 */
export function biomimeticSolid(api:ManifoldToplevel,d:Design,fine:boolean,own:(m:Manifold)=>Manifold) {
  const layout=finLayout(d), sections:CrossSection[]=[], C=api.CrossSection;
  const cs=(s:CrossSection)=>{sections.push(s);return s;}, circleSegments=fine?160:96;
  try {
    const outlines:CrossSection[]=[];
    if(layout.hubOuter>0)outlines.push(cs(C.circle(layout.hubOuter,circleSegments)));
    for(const path of layout.paths) {
      const left:Vec2[]=[],right:Vec2[]=[];
      for(let j=0;j<path.points.length;j++) {
        const a=path.points[Math.max(0,j-1)],b=path.points[Math.min(path.points.length-1,j+1)],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy),p=path.points[j],r=path.widths[j]/2;
        left.push([p[0]-dy/length*r,p[1]+dx/length*r]);right.push([p[0]+dy/length*r,p[1]-dx/length*r]);
      }
      const polygon=[...left,...right.reverse()];
      const area=polygon.reduce((sum,p,j)=>{const q=polygon[(j+1)%polygon.length];return sum+p[0]*q[1]-q[0]*p[1];},0);
      if(area<0)polygon.reverse();outlines.push(cs(new C([polygon])));
      for(const j of [0,path.points.length-1])outlines.push(cs(cs(C.circle(path.widths[j]/2,fine?24:16)).translate(path.points[j])));
    }
    let section=cs(C.union(outlines));
    if(layout.hubInner>0)section=cs(section.subtract(cs(C.circle(layout.hubInner,circleSegments))));
    const {bottom,totalHeight}=coreDimensions(d);
    return own(twistedSection(api,section,totalHeight,d.core.twist,fine,own,d.core.patternVersion==='revised').translate([0,0,bottom]));
  } finally { for(let i=sections.length-1;i>=0;i--)sections[i].delete(); }
}
