/** Reproducible before/after CAD renders, using genuine schema-14 fixtures. */
import fs from 'node:fs';import path from 'node:path';import Module from 'manifold-3d';
import {parseDesign,fromTemplate} from '../src/model/design';
import {buildGeometry} from '../src/geometry/build';import {renderMesh} from './cpuRender';
const api=await Module();api.setup();const output=path.resolve(process.argv[2]??'.local-renders/workflow-0140');fs.mkdirSync(output,{recursive:true});
const old=JSON.parse(fs.readFileSync(new URL('../tests/fixtures/schema14-presets.json',import.meta.url),'utf8')).find((f:{id:string})=>f.id==='pinecone-petals-25');
for(const [label,d] of [['before',parseDesign(old.design)],['after',fromTemplate('pinecone-petals-25')]]as const){
 const r=buildGeometry(api,d,'fine'),core=r.parts.find(p=>p.name==='Core')!.mesh;
 for(const [view,mesh,top] of [['core',core,false],['inlet',core,true],['section',r.section,false]]as const){const size=300;fs.writeFileSync(path.join(output,`${label}-${view}.ppm`),Buffer.concat([Buffer.from(`P6\n${size} ${size}\n255\n`),renderMesh(mesh,size,top)]));}
 console.log(JSON.stringify({label,core:d.core,density:r.coreMetrics!.solidFraction,valid:r.stats.valid}));
}
