import {analyzeAirflow} from '../src/airflow/analyze';
import {buildGeometry} from '../src/geometry/build';
import fs from 'node:fs';import path from 'node:path';import Module from 'manifold-3d';
import type {ExplorationResult} from '../src/exploration/search';
import {loadPrintPreset} from '../src/model/presetCatalog';import {exploreDesign} from '../src/exploration/search';
const api=await Module();api.setup();const folder=path.resolve(process.argv.slice(2).find(arg=>!arg.startsWith('--'))??'.local-renders/goals-0150');fs.mkdirSync(folder,{recursive:true});
for(const id of (process.argv.includes('--matrix')?['head-16-injector','head-20-injector','head-25-diffuser-injector','screened-gyroid-core']:['head-20-injector'])){
 const d=loadPrintPreset(id);let result:ExplorationResult;
 if(process.argv.includes('--refresh-flows')){result=JSON.parse(fs.readFileSync(path.join(folder,id+'.json'),'utf8'));for(const c of [result.baseline,...result.candidates]){if(!c)continue;c.airflow=analyzeAirflow(api,c.design,buildGeometry(api,c.design,'fine'));c.metrics.connectedArea=c.airflow.area.through;c.metrics.airflowResolved=c.airflow.hasRoute&&(!c.airflow.refinement||c.airflow.refinement.hasRoute)&&c.airflow.ambiguousColumns===0&&c.airflow.area.unresolved/Math.max(1,c.airflow.area.exposed)<.15;}}
 else result=exploreDesign(api,d,message=>console.log(message),{timeBudgetMs:120000});
 fs.writeFileSync(path.join(folder,id+'.json'),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({id,baseline:result.baseline?.metrics,attempted:result.attempted,elapsed:result.elapsedMs,candidates:result.candidates.map(c=>({profile:c.design.core.profile,scale:c.design.core.cellSize,threshold:c.design.core.density,twist:c.design.core.twist,metrics:c.metrics,wall:c.sampledWall})),reasons:result.reasons}));
}
