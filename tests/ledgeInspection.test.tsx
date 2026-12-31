import {beforeAll,describe,expect,it} from 'vitest';
import Module,{type ManifoldToplevel} from 'manifold-3d';
import {renderToStaticMarkup} from 'react-dom/server';
import {DEFAULT_DESIGN,parseDesign,fromTemplate,coreDimensions,geometryKey,encodeDesign} from '../src/model/design';
import {coilFit} from '../src/model/coil';
import {geometryFixes} from '../src/model/geometryFixes';
import {buildGeometry} from '../src/geometry/build';
import {assessManufacturing,screenManufacturing} from '../src/manufacturing/report';
import {assessmentContext} from '../src/manufacturing/assessment';
import {currentThinSpot,thinSpot} from '../src/ui/inspection';
import {ThinSpotNotice} from '../src/ui/ThinSpotNotice';
import {CheckList,PrintChecks} from '../src/ui/PrintChecks';

let api:ManifoldToplevel;
beforeAll(async()=>{api=await Module();api.setup();});

describe('editable physical bottom ledge',()=>{
  it.each([1,3,7,8])('preserves the original 1.2 mm ledge from version %s',version=>{
    const old=JSON.parse(encodeDesign(DEFAULT_DESIGN));old.schemaVersion=version;delete old.body.baseThickness;
    const d=parseDesign(old);expect(d.schemaVersion).toBe(19);expect(d.body.baseThickness).toBe(1.2);
    expect(coreDimensions(d).start).toBeCloseTo(1.2+d.core.outletGap);
    expect(parseDesign(JSON.parse(encodeDesign(d)))).toEqual(d);
  });
  it('requires a real bounded thickness in a v9 recipe',()=>{
    for(const value of [undefined,NaN,.7,4.1]){
      expect(()=>parseDesign({...DEFAULT_DESIGN,body:{...DEFAULT_DESIGN.body,baseThickness:value}})).toThrow(/Bottom ledge/);
    }
  });
  it('changes actual ledge surfaces and volume while leaving the bore and outer bounds unchanged',()=>{
    const d=structuredClone(DEFAULT_DESIGN);d.assembly.mode='shell';d.body.baseThickness=1.2;
    const before=buildGeometry(api,d);d.body.baseThickness=2.5;const after=buildGeometry(api,d);
    expect(before.stats.valid&&after.stats.valid).toBe(true);expect(after.stats.bounds).toEqual(before.stats.bounds);
    const r=d.body.outerDiameter/2-d.body.wall,bore=d.outlet.boreDiameter/2;
    expect((after.stats.volume-before.stats.volume)/(Math.PI*(r*r-bore*bore)*1.3)).toBeCloseTo(1,2);
    const mesh=after.printParts[0].mesh,solid=api.Manifold.ofMesh(new api.Mesh({numProp:3,vertProperties:mesh.positions,triVerts:mesh.indices}));
    try{
      const hits=solid.rayCast([bore+.5,0,-.1],[bore+.5,0,4]);expect(hits.at(-1)!.position[2]).toBeCloseTo(2.5,5);
      expect(solid.rayCast([0,0,-d.outlet.length-1],[0,0,4])).toHaveLength(0);
    }finally{solid.delete();}
    expect(geometryKey(d)).not.toBe(before.geometryKey);
  });
  it('preserves the clear plenum when a real repair raises the core',()=>{
    const d=structuredClone(DEFAULT_DESIGN);d.core.profile='channels';d.body.baseThickness=1.2;d.manufacturing.profile='jlc-316l';
    const r=buildGeometry(api,d),report=assessManufacturing(d,r),fix=geometryFixes(d,report).find(f=>f.id==='base')!;
    expect(fix).toBeDefined();const next=buildGeometry(api,fix.design),updated=screenManufacturing(api,fix.design,next);
    expect(coreDimensions(fix.design).start-coreDimensions(d).start).toBeCloseTo(.3);
    expect(coreDimensions(fix.design).start-fix.design.body.baseThickness).toBe(d.core.outletGap);
    expect(updated.parts[0].checks.find(c=>c.id==='base-web')?.status).toBe('pass');
    expect(updated.channelRoutes!.blockedIndices).toEqual([]);
  });
  it('does not offer a thicker flange that would shorten the coil contact below the entered heated length',()=>{
    const d=fromTemplate('20-diffuser');d.core.profile='channels';d.body.baseThickness=1.2;d.body.length=21.2;d.manufacturing.profile='jlc-316l';
    const r=buildGeometry(api,d),report=assessManufacturing(d,r);
    expect(coilFit(d).errors).toEqual([]);expect(geometryFixes(d,report).some(f=>f.id==='base')).toBe(false);
    d.body.length=21.5;const ready=assessManufacturing(d,buildGeometry(api,d));
    const fix=geometryFixes(d,ready).find(f=>f.id==='base')!;expect(fix).toBeDefined();expect(coilFit(fix.design).errors).toEqual([]);
  });
});

describe('thin-spot inspection is bound to the displayed mesh',()=>{
  it('shows a real sample and rejects stale recipes, meshes, locations and non-finite coordinates',()=>{
    const d=structuredClone(DEFAULT_DESIGN);d.assembly.mode='shell';
    const r=buildGeometry(api,d),context=assessmentContext(r),report=screenManufacturing(api,d,r),spot=thinSpot(report,'Shell')!;
    expect(spot).not.toBeNull();expect(currentThinSpot(spot,report,context)).toEqual(spot);
    expect(currentThinSpot(spot,{...report,recipeKey:'older'},context)).toBeNull();
    expect(currentThinSpot(spot,{...report,meshKey:'older'},context)).toBeNull();
    expect(currentThinSpot(spot,{...report,quality:'fine'},context)).toBeNull();
    expect(currentThinSpot({...spot,location:[0,0,0]},report,context)).toBeNull();
    const malformed=structuredClone(report);malformed.parts[0].evidence!.minLocation=[NaN,0,0];
    expect(thinSpot(malformed,'Shell')).toBeNull();
    expect(currentThinSpot(spot,null,context)).toBeNull();
    const html=renderToStaticMarkup(<ThinSpotNotice spot={spot} onClose={()=>{}}/>);
    expect(html).toContain(spot.chord.toFixed(2)+' mm');expect(html).toContain('Hide thin-spot marker');expect(html).toContain('XYZ');
    const checks=renderToStaticMarkup(<CheckList checks={report.parts[0].checks} onInspect={()=>{}}/>);
    expect(checks).toContain('Show thin spot');
    const stale=renderToStaticMarkup(<PrintChecks design={d} result={r} assessment={context} report={{...report,meshKey:'other',quality:'fine'}} busy={false} onPatch={()=>{}} field={()=>null} runChecks={()=>{}} onFix={()=>{}} onReview={()=>{}} onInspect={()=>{}}/>);
    expect(stale).toContain('This scan belongs to a different detail mesh.');expect(stale).not.toContain('>Show thin spot</button>');
  });
});
