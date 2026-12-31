import {describe,expect,it} from 'vitest';
import {DEFAULT_GOALS,goalMatch,parseGoals,rankGoalCandidates} from '../src/model/designGoals';
import {DEFAULT_DESIGN,designKey,encodeDesign,geometryKey,parseDesign} from '../src/model/design';
import {loadPrintPreset,matchingPrintPreset} from '../src/model/presetCatalog';
const measurement=(density:number,area:number)=>({solidFraction:density,exposedArea:area,envelopeVolume:4000,metalVolume:density*4000});
describe('density and surface area as joint design goals',()=>{
 it('preserves project geometry when opening schema-15 files and saves goals portably',()=>{
  const old=JSON.parse(encodeDesign(DEFAULT_DESIGN));old.schemaVersion=15;delete old.goals;const d=parseDesign(old);
  expect(d.goals).toEqual({...DEFAULT_GOALS,areaBasis:'exposed',exploreTwist:false});expect(d.core).toEqual(old.core);expect(d.body).toEqual(old.body);expect(d.handle).toEqual(old.handle);
  d.goals.areaMode='target';d.goals.areaTarget=4200;expect(parseDesign(JSON.parse(encodeDesign(d))).goals).toEqual(d.goals);
 });
 it('does not invalidate CAD, print screening or preset identity when only goals change',()=>{
  const d=loadPrintPreset('head-20-injector'),changed=structuredClone(d);changed.goals.densityMin=.6;changed.goals.densityMax=.7;changed.goals.areaTarget=99000;
  expect(geometryKey(changed)).toBe(geometryKey(d));expect(designKey(changed)).toBe(designKey(d));expect(matchingPrintPreset(changed)).toBe(matchingPrintPreset(d));expect(encodeDesign(changed)).not.toBe(encodeDesign(d));
 });
 it('treats missed targets as informational and keeps manual recipes valid',()=>{const d=structuredClone(DEFAULT_DESIGN);d.goals.densityMin=.8;d.goals.densityMax=.9;d.goals.areaMode='target';d.goals.areaTarget=900000;expect(()=>parseDesign(d)).not.toThrow();expect(goalMatch(measurement(.5,3000),d.goals)).toMatchObject({densityMet:false,areaMet:false});});
 it.each([{densityMin:.8,densityMax:.2},{areaTarget:NaN},{patterns:[]},{patterns:['channels']},{minPassage:0}])('rejects invalid goal inputs %#',patch=>{expect(()=>parseGoals({...DEFAULT_GOALS,...patch})).toThrow();});
 it('gives equal normalized importance to density and area deficits',()=>{const g={...DEFAULT_GOALS,areaBasis:'exposed' as const,areaMode:'target' as const,areaTarget:4000};expect(goalMatch(measurement(.6,4000),g).deficit).toBeCloseTo(goalMatch(measurement(.5,2000),g).deficit,8);});
 it('ranks area at comparable density and retains useful density/area tradeoffs',()=>{
  const g={...DEFAULT_GOALS,areaBasis:'exposed' as const,areaMode:'target' as const,areaTarget:4000},rows=[{id:'dense',metrics:measurement(.65,4500)},{id:'area',metrics:measurement(.5,4500)},{id:'small',metrics:measurement(.5,2000)},{id:'more',metrics:measurement(.5,5000)}];
  expect(rankGoalCandidates(rows,g).map(c=>c.id)).toEqual(['more','area','small','dense']);expect(goalMatch(rows[1].metrics,g).areaPerVolume).toBe(11.25);
 });
});

describe('connected-area goals and legacy intent',()=>{
 it('retains schema-16 target basis and fixed twist exploration on migration',()=>{const old=JSON.parse(encodeDesign(DEFAULT_DESIGN));old.schemaVersion=16;delete old.goals.areaBasis;delete old.goals.exploreTwist;old.goals.areaMode='target';old.goals.areaTarget=5500;const migrated=parseDesign(old);expect(migrated.schemaVersion).toBe(19);expect(migrated.goals).toMatchObject({areaBasis:'exposed',exploreTwist:false,areaTarget:5500});expect(migrated.core).toEqual(old.core);});
 it('ranks supported connected area above larger raw area or unresolved evidence',()=>{const g={...DEFAULT_GOALS,areaMode:'target' as const,areaTarget:2000},m=measurement(.5,5000),rows=[{id:'raw',metrics:{...m,connectedArea:1800,airflowResolved:true}},{id:'connected',metrics:{...m,exposedArea:3000,connectedArea:2500,airflowResolved:true}},{id:'uncertain',metrics:{...m,connectedArea:4900,airflowResolved:false}}];expect(rankGoalCandidates(rows,g).map(c=>c.id)).toEqual(['connected','raw','uncertain']);expect(goalMatch(rows[0].metrics,g).areaMet).toBe(false);});
 it('requires explicit, valid new settings in schema-17 projects',()=>{const file=JSON.parse(encodeDesign(DEFAULT_DESIGN));delete file.goals.areaBasis;expect(()=>parseDesign(file)).toThrow(/exposed or connected/);expect(()=>parseGoals({...DEFAULT_GOALS,exploreTwist:'yes'})).toThrow(/Twist/);});
});
