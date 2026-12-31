export type SliderAxis = 'pending' | 'horizontal' | 'vertical';
/** A touch must establish horizontal intent before it can edit a range. */
export function sliderAxis(dx:number,dy:number,previous:SliderAxis='pending'):SliderAxis {
  if(previous!=='pending')return previous;
  if(Math.max(Math.abs(dx),Math.abs(dy))<9)return 'pending';
  return Math.abs(dx)>Math.abs(dy)*1.3?'horizontal':'vertical';
}
export function draggedValue(origin:number,dx:number,width:number,min:number,max:number,step:number) {
  const raw=origin+dx/Math.max(1,width)*(max-min);
  return Number(Math.max(min,Math.min(max,min+Math.round((raw-min)/step)*step)).toFixed(6));
}
