import {beforeAll,describe,expect,it} from 'vitest';
import Module,{type ManifoldToplevel} from 'manifold-3d';
import {unzipSync,strFromU8} from 'fflate';
import {DEFAULT_DESIGN,changedDesign,encodeDesign,fromTemplate,parseDesign} from '../src/model/design';
import {buildGeometry} from '../src/geometry/build';
import {inspectMesh} from '../src/geometry/mesh';
import {prepareExport} from '../src/geometry/export';
import {vascularField} from '../src/geometry/vascular';
import {axialSight} from '../scripts/patternMetrics';
let api:ManifoldToplevel;beforeAll(async()=>{api=await Module();api.setup();});
describe('revised core constructions',()=>{
 it.each(['vascular','pinecone','gyroid','diamond'] as const)('preserves saved v13 %s CAD until explicit replacement',profile=>{
  const old=JSON.parse(encodeDesign(DEFAULT_DESIGN));old.schemaVersion=13;delete old.core.patternVersion;old.core.profile=profile;old.core.twist=90;
  const migrated=parseDesign(old);expect(migrated.core.patternVersion).toBe('legacy');expect(migrated.core.twist).toBe(90);
  const before=buildGeometry(api,migrated),roundTrip=buildGeometry(api,parseDesign(JSON.parse(encodeDesign(migrated))));
  expect(roundTrip.mesh.positions).toEqual(before.mesh.positions);expect(roundTrip.mesh.indices).toEqual(before.mesh.indices);
  const next=changedDesign(migrated,'core','profile',profile);expect(next.core.patternVersion).toBe('revised');expect(next.body).toEqual(migrated.body);expect(next.outlet).toEqual(migrated.outlet);expect(migrated.core.patternVersion).toBe('legacy');
 });
 it('constructs a genuinely three-dimensional four-way vascular junction',()=>{
  const d=fromTemplate('vascular-25');d.core.seed=0;d.core.twist=0;d.core.variation=0;const field=vascularField(d),c=d.core.cellSize;
  for(const v of [[.25,.25,.25],[.25,-.25,-.25],[-.25,.25,-.25],[-.25,-.25,.25]])expect(field([v[0]*c*.5,v[1]*c*.5,v[2]*c*.5+2*c])).toBeGreaterThan(1.4);
  expect(field([c/2,0,2*c])).toBeLessThan(0);
 });
 it.each([{id:'25-injector',twist:270},{id:'diamond-25-screened',twist:360},{id:'helical-hex-core',twist:450},{id:'pinecone-petals-25',twist:360}])('exports closed $id geometry at $twist degrees',({id,twist})=>{
  const d=fromTemplate(id);d.core.twist=twist;expect(parseDesign(JSON.parse(encodeDesign(d))).core.twist).toBe(twist);
  const r=buildGeometry(api,d,'fine');expect(r.stats.valid).toBe(true);expect(inspectMesh(r.section).valid).toBe(true);expect(r.printParts.every(p=>p.components===1&&p.valid)).toBe(true);
  const zip=unzipSync(prepareExport(d,r,'3mf').bytes),saved=JSON.parse(strFromU8(zip['Metadata/rootvape-project.json']));
  expect(saved.core.twist).toBe(twist);expect(saved.core.patternVersion).toBe('revised');expect(saved.schemaVersion).toBe(19);
 });
 it.each([-720,720])('accepts the extended %s degree endpoint',twist=>{const d=fromTemplate('25-injector');d.core.twist=twist;expect(parseDesign(d).core.twist).toBe(twist);});
 it('keeps straight reference channels out of the new default and measures the difference',()=>{
  const d=fromTemplate('25-injector'),curved=buildGeometry(api,d,'fine');const reference=structuredClone(d);reference.core.profile='channels';reference.core.cellSize=7;reference.core.density=.65;const straight=buildGeometry(api,reference,'fine');
  expect(axialSight(api,d,curved).openFraction).toBeLessThan(.05);expect(axialSight(api,reference,straight).openFraction).toBeGreaterThan(.2);
 });
});
