import { coilFit } from './coil';
import { designProblem, type Design } from './design';
import type { ManufacturingReport } from '../manufacturing/report';
import { processProfile } from '../manufacturing/profiles';
import {coldFit} from '../manufacturing/fit';
export interface GeometryFix { id: string; checkIds: string[]; title: string; detail: string; design: Design }
/** Bounded dimension changes with explicit before/after recipes and Undo support.
 * Suggestions never interpret a coarse raster cell as an exact metal feature.
 */
export function geometryFixes(d: Design, report: ManufacturingReport | null): GeometryFix[] {
  const fixes: GeometryFix[] = [], profile=processProfile(d.manufacturing.profile);
  const existingCoilErrors=coilFit(d).errors;
  const add=(id:string,checkIds:string[],title:string,detail:string,edit:(next:Design)=>void)=>{
    const next=structuredClone(d);edit(next);
    if(!designProblem(next) && coilFit(next).errors.every(e=>existingCoilErrors.includes(e))) fixes.push({id,checkIds,title,detail,design:next});
  };
  if(!d.core.closePockets) add('pockets',['pocket-repair'],'Fill enclosed powder pockets','Turns fully enclosed cavity boundary shells into metal during regeneration; preserves open passages.',n=>{n.core.closePockets=true;});
  if(d.assembly.mode!=='core' && d.assembly.mode!=='shell' && d.core.outletGap<d.manufacturing.powderTarget) add('plenum',['plenum'],'Enlarge outlet plenum','Clear height '+d.core.outletGap.toFixed(2)+' → '+d.manufacturing.powderTarget.toFixed(2)+' mm. Recheck the regenerated part.',n=>{n.core.outletGap=d.manufacturing.powderTarget;});

  if(d.assembly.mode!=='core'&&d.topOutlet.enabled&&d.topOutlet.plenum<d.manufacturing.powderTarget)add('top-plenum',['top-plenum'],'Enlarge top airflow space','Increase the upper chamber to the powder-route target; this shortens the core. Rerun Fine scans.',n=>{n.topOutlet.plenum=d.manufacturing.powderTarget;});
  const warnings=report?[...report.checks,...report.parts.flatMap(p=>p.checks)].filter(c=>c.status==='warning').map(c=>c.id):[];
  if(d.core.profile==='stacked-honeycomb'&&d.core.layerMode==='spaced'&&(warnings.includes('stacked-gap')||warnings.includes('powder'))){
    const target=d.manufacturing.powderTarget;
    if(d.core.minPassage<target||d.core.layerHeight-d.core.layerThickness<target)add('layer-clearance',['stacked-gap','powder'],'Open honeycomb layer gaps','Set constructed edge openings and axial gaps to at least '+target.toFixed(2)+' mm. This rebuilds the layers; rerun Fine scans to evaluate actual routes.',n=>{n.core.minPassage=Math.max(n.core.minPassage,target);n.core.layerHeight=Math.max(n.core.layerHeight,n.core.layerThickness+target);});
  }
  if(profile.minFeature!==undefined){
    const minimum=Math.ceil((profile.minFeature+(profile.strictMinimum?.1:0))*10)/10;
    if(warnings.includes('sleeve-wall'))add('sleeve',['sleeve-wall'],'Thicken the outer core wall','Set the outer core wall to '+minimum.toFixed(2)+' mm; this reduces internal air space. Rerun scans.',n=>{n.assembly.sleeveWall=minimum;});
    if(warnings.includes('hub-wall'))add('hub',['hub-wall'],'Thicken metal around the center hole','Increase the hub diameter to leave '+minimum.toFixed(2)+' mm radial metal around its bore. Rerun scans.',n=>{n.core.hubDiameter=n.core.boreDiameter+2*minimum;});
  }
  if(['coral','vascular','lamella','honeycomb','stacked-honeycomb','pinecone'].includes(d.core.profile) && warnings.includes('powder') && d.core.cellSize<12) {
    const scale=Math.min(12,Number((d.core.cellSize*1.25).toFixed(2)));
    add('fin-spacing',['powder'],'Try wider pattern spacing','Pattern scale '+d.core.cellSize.toFixed(2)+' → '+scale.toFixed(2)+' mm. This is a trial change, not a proven powder-route repair. Regenerate and rerun checks.',n=>{n.core.cellSize=scale;});
  }
  if(profile.minFeature!==undefined && warnings.includes('shell-wall')) {
    const minimum=Math.ceil((profile.minFeature+(profile.strictMinimum ? .1 : 0))*10)/10;
    add('wall',['shell-wall'],'Set shell wall to '+minimum.toFixed(2)+' mm','Wall '+d.body.wall.toFixed(2)+' → '+minimum.toFixed(2)+' mm; this reduces the core envelope. The bottom ledge has its own thickness setting.',n=>{n.body.wall=minimum;});
  }
  if(profile.minFeature!==undefined && warnings.includes('base-web')) {
    const minimum=Math.ceil((profile.minFeature+(profile.strictMinimum ? .1 : 0))*10)/10;
    add('base',['base-web'],'Set bottom ledge to '+minimum.toFixed(2)+' mm','Ledge '+d.body.baseThickness.toFixed(2)+' → '+minimum.toFixed(2)+' mm. Keeps the clear outlet plenum and moves the core upward. If an enlarged flange would reduce the coil span, adjust body length first.',n=>{n.body.baseThickness=minimum;});
  }
  if((d.assembly.mode==='core'||d.assembly.mode==='separate')&&warnings.includes('fit')){
    const fit=coldFit(d,profile);
    if(fit.stack!==null){const clearance=Math.ceil((fit.stack+.05)*100)/100;
      if(clearance>d.assembly.clearance)add('clearance',['fit'],'Set core clearance to '+clearance.toFixed(2)+' mm','Diametral clearance '+d.assembly.clearance.toFixed(2)+' → '+clearance.toFixed(2)+' mm, leaving at least 0.05 mm beyond this cold tolerance stack. Hot fit and roughness remain untested.',n=>{n.assembly.clearance=clearance;});}
  }
  return fixes;
}
