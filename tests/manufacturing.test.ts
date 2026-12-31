import { readFileSync } from 'node:fs';
import Module, { type Manifold, type ManifoldToplevel } from 'manifold-3d';
import { beforeAll, describe, expect, it } from 'vitest';
import { strFromU8, unzipSync } from 'fflate';
import { DEFAULT_DESIGN, fromTemplate, channelCenters, coreDimensions, designKey, geometryKey, parseDesign } from '../src/model/design';
import { weldMesh } from '../src/geometry/mesh';
import { buildGeometry } from '../src/geometry/build';
import { prepareExport } from '../src/geometry/export';
import { materialIntervals, powderProbe, probePart, probeRoutes } from '../src/manufacturing/probe';
import { assessManufacturing, meshKey, reportText, screenManufacturing } from '../src/manufacturing/report';
import { PROCESS_PROFILES, diameterTolerance, processProfile } from '../src/manufacturing/profiles';
import type { GeometryResult, MeshData } from '../src/geometry/types';

let api: ManifoldToplevel;
beforeAll(async () => { api = await Module(); api.setup(); });
function meshOf(solid: Manifold): MeshData {
  const mesh = solid.getMesh(), positions = new Float32Array(mesh.vertProperties.length / mesh.numProp * 3);
  for (let i = 0; i < positions.length / 3; i++) positions.set(mesh.vertProperties.subarray(i * mesh.numProp, i * mesh.numProp + 3), i * 3);
  return weldMesh(positions, mesh.triVerts);
}
function fixture(mesh: MeshData,d=DEFAULT_DESIGN): GeometryResult {
  return { geometryKey:geometryKey(d), coreMetrics:null, parts: [], repairs: [], mesh, section: mesh, printParts: [{ name: 'Core', mesh, valid: true, components: 1 }], stats: { triangles: mesh.indices.length / 3, volume: 8, surfaceArea: 24, components: 1, elapsedMs: 0, bounds: { min: [0, 0, 0], max: [2, 2, 2] }, quality: 'fine', samplePitch: .35, boundaryEdges: 0, valid: true }, notes: [] };
}
describe('portable manufacturing references', () => {
  it('has a dated primary source for each supplier and no invented generic limits', () => {
    for (const p of PROCESS_PROFILES.filter((p) => p.id !== 'generic')) { expect(p.sources.length).toBeGreaterThan(0); expect(p.reviewed).toBe('2026-10-20'); }
    expect(processProfile('generic').minFeature).toBeUndefined();
    expect(diameterTolerance(processProfile('jlc-316l'), 20)).toBe(.3);
    expect(diameterTolerance(processProfile('protolabs-316l-nr'), 20)).toBeCloseTo(.095);
  });
  it('migrates v2 without changing the shape or opting into supplier limits', () => {
    const old = JSON.parse(JSON.stringify(DEFAULT_DESIGN)); old.schemaVersion = 2; delete old.body.baseThickness; delete old.manufacturing; old.core.inset = 2; delete old.core.outletGap; delete old.core.extensionDepth; delete old.core.extensionDiameter; old.body.length = 32; old.handle.mount = 'rim'; old.handle.rimHeight = 10; delete old.retention.position;
    const d = parseDesign(old); expect(d.manufacturing.profile).toBe('generic'); expect(d.schemaVersion).toBe(19);
    expect(d.body).toEqual({...old.body,baseThickness:1.2}); expect(d.assembly).toEqual(old.assembly); expect(d.handle.mount).toBe('rim'); expect(d.retention.position).toBe('body-end');
    expect(d.core.outletGap).toBe(.8); expect(coreDimensions(d).start).toBe(2); expect(coreDimensions(d).height).toBe(28); expect(d.core.extensionDepth).toBe(0);
  });
  it('invalidates reports but does not regenerate CAD when screening settings change', () => {
    const d = structuredClone(DEFAULT_DESIGN); d.manufacturing.profile = 'jlc-316l'; d.manufacturing.buildAxis = '-X';
    expect(geometryKey(d)).toBe(geometryKey(DEFAULT_DESIGN)); expect(designKey(d)).not.toBe(designKey(DEFAULT_DESIGN));
    d.body.wall = 1.8; expect(geometryKey(d)).not.toBe(geometryKey(DEFAULT_DESIGN));
  });
  it.each([{ profile: 'unknown' }, { buildAxis: 'Z' }, { powderTarget: 0 }, { matingTolerance: NaN }, { supportAngle: 90 }])('rejects malformed settings %j', (settings) => {
    const d = structuredClone(DEFAULT_DESIGN); Object.assign(d.manufacturing, settings); expect(() => parseDesign(d)).toThrow();
  });
});
describe('bounded mesh evidence on analytic solids', () => {
  it('rejects a route entirely inside metal, even when no segment crosses a surface', () => {
    const box = api.Manifold.cube([2, 2, 2]);
    try { const p = probeRoutes(api, meshOf(box), [[[[.3, .3, .3], [1.7, 1.7, 1.7]]], [[[-1, .5, .5], [3, .5, .5]]], [[[-1, -1, .5], [-1, 3, .5]]]]); expect(p.connected).toBe(1); expect(p.blockedIndices).toEqual([0, 1]); }
    finally { box.delete(); }
  });
  it('measures a known slab chord and never counts a flat build-plate face as an overhang', () => {
    const solid = api.Manifold.cube([6, 6, .4]);
    try { const p = probePart(api, meshOf(solid), '+Z', 45, 2); expect(p.minChord).toBeCloseTo(.4, 5); expect(p.shallowArea).toBe(0); expect(p.missed).toBe(0); } finally { solid.delete(); }
  });
  it('changes overhang evidence with the selected build direction', () => {
    const box = api.Manifold.cube([6, 6, 6]), cutter = api.Manifold.cube([2, 8, 2]), shifted = cutter.translate([2, -1, 2]), solid = box.subtract(shifted);
    try { const mesh = meshOf(solid); expect(probePart(api, mesh, '+Z', 45, 2).shallowArea).toBeGreaterThan(10); expect(probePart(api, mesh, '+Y', 45, 2).shallowArea).toBe(0); }
    finally { solid.delete(); shifted.delete(); cutter.delete(); box.delete(); }
  });
  it('handles duplicate entry faces on a body/collar boundary without inventing an ambiguous column',()=>{
    const d=fromTemplate('20-injector'),r=buildGeometry(api,d,'fine'),solid=api.Manifold.ofMesh(new api.Mesh({numProp:3,vertProperties:r.mesh.positions,triVerts:r.mesh.indices}));
    try{const hits=solid.rayCast([-10,0,-1],[-10,0,29]),result=materialIntervals(hits);
      expect(hits.filter(h=>Math.abs(h.position[2]-20)<1e-5).length).toBeGreaterThan(0);
      expect(result.ambiguous).toBe(false);expect(result.intervals).toHaveLength(1);expect(result.intervals[0][0]).toBeCloseTo(0,6);expect(result.intervals[0][1]).toBeCloseTo(27.2,5);
    }finally{solid.delete();}
  });
  it('keeps an unmatched exit inconclusive instead of fabricating material intervals',()=>{
    const result=materialIntervals([{position:[0,0,2],normal:[0,0,1]}]);expect(result.ambiguous).toBe(true);expect(result.intervals).toEqual([]);
  });
  it('finds a sealed cavity and distinguishes it from an open large channel', () => {
    const box = api.Manifold.cube([12, 12, 12]), cavity = api.Manifold.cube([6, 6, 6]), moved = cavity.translate([3, 3, 3]), closed = box.subtract(moved);
    const bore = api.Manifold.cylinder(14, 3, 3, 32), shifted = bore.translate([6, 6, -1]), open = box.subtract(shifted);
    try {
      const p = powderProbe(closed, meshOf(closed), 2); expect(p.trapped).toBeGreaterThan(0); expect(p.cells).toBeLessThanOrEqual(160000);
      const q = powderProbe(open, meshOf(open), 2); expect(q.trapped).toBe(0); expect(q.bottleneck).toBe(0); expect(q.ambiguousColumns).toBe(0);
    } finally { open.delete(); shifted.delete(); bore.delete(); closed.delete(); moved.delete(); cavity.delete(); box.delete(); }
  });
  it('flags a narrow route into an otherwise open chamber', () => {
    const box = api.Manifold.cube([14, 14, 14]), cavity = api.Manifold.cube([8, 8, 8]), moved = cavity.translate([3, 3, 3]), hollow = box.subtract(moved);
    const bore = api.Manifold.cylinder(7, 1, 1, 32), shifted = bore.translate([7, 7, 9]), solid = hollow.subtract(shifted);
    try { const p = powderProbe(solid, meshOf(solid), 4); expect(p.trapped).toBe(0); expect(p.bottleneck).toBeGreaterThan(0); }
    finally { solid.delete(); shifted.delete(); bore.delete(); hollow.delete(); moved.delete(); cavity.delete(); box.delete(); }
  });
});
describe('honest report and export contracts', () => {
  it('never promotes long chord samples or clear raster findings to a proven minimum or depowdering pass', () => {
    const solid = api.Manifold.cube([2, 2, 2]);
    try {
      const d = structuredClone(DEFAULT_DESIGN); d.manufacturing.profile = 'in3dtec-316l';
      const r = fixture(meshOf(solid)), report = screenManufacturing(api, d, r), checks = report.parts[0].checks;
      expect(checks.find((c) => c.id === 'chord')?.status).toBe('unverified'); expect(checks.find((c) => c.id === 'powder')?.status).toBe('unverified');
      expect(reportText(report)).toContain('not manufacturer approval'); expect(() => JSON.stringify(report)).not.toThrow();
    } finally { solid.delete(); }
  });
  it('flags measured short chords and the JLC default fit stack without changing dimensions', () => {
    const solid = api.Manifold.cube([6, 6, .4]);
    try {
      const d = structuredClone(DEFAULT_DESIGN); d.assembly.mode = 'separate'; d.manufacturing.profile = 'jlc-316l';
      const r = fixture(meshOf(solid),d), before = designKey(d), report = screenManufacturing(api, d, r);
      expect(report.checks.find((c) => c.id === 'fit')?.status).toBe('warning');
      expect(report.parts[0].checks.find((c) => c.id === 'chord')?.status).toBe('warning'); expect(designKey(d)).toBe(before);
      d.assembly.mode = 'core'; d.manufacturing.matingTolerance = .5;
      expect(assessManufacturing(d, fixture(meshOf(solid),d)).checks.find((c) => c.id === 'fit')?.detail).toContain('0.500 mm user-specified existing housing');
    } finally { solid.delete(); }
  });
  it('packages the current fine report in STL and 3MF and rejects stale recipe/mesh evidence', () => {
    const d = structuredClone(DEFAULT_DESIGN); d.core.profile = 'channels'; d.assembly.mode = 'core'; d.manufacturing.profile = 'pcbway-316l';
    const r = buildGeometry(api, d, 'fine'), report = screenManufacturing(api, d, r);
    for (const format of ['stl', '3mf'] as const) {
      const zip = unzipSync(prepareExport(d, r, format, report).bytes), prefix = format === '3mf' ? 'Metadata/' : '';
      for (const file of ['CERN-OHL-S-2.0.txt', 'NOTICE.txt']) {
        expect(strFromU8(zip[prefix + file])).toBe(readFileSync('LICENSES/' + file, 'utf8'));
      }
      const saved = JSON.parse(strFromU8(zip[prefix + 'manufacturing-report.json']));
      expect(saved.meshKey).toBe(meshKey(r)); expect(saved.quality).toBe('fine'); expect(saved.parts[0].evidence.samples).toBeGreaterThan(0);
      expect(strFromU8(zip[prefix + 'manufacturing-report.txt'])).toContain('PCBWay');
    }
    const changed = structuredClone(d); changed.manufacturing.buildAxis = '-Z';
    expect(() => prepareExport(changed, r, '3mf', report)).toThrow(/stale/);
    const altered = structuredClone(r); altered.printParts[0].mesh.positions[0] += .01;
    expect(() => prepareExport(d, altered, 'stl', report)).toThrow(/stale/);
    const quick = unzipSync(prepareExport(d, r, 'stl').bytes);
    expect(strFromU8(quick['manufacturing-report.txt'])).toContain('Run mesh checks');
  });
  it.each(['injector', 'diffuser'] as const)('connects every peripheral channel to the %s bowl bore through the real plenum', (kind) => {
    const d = structuredClone(DEFAULT_DESIGN); d.core.profile = 'channels'; d.outlet.kind = kind; d.body.outerDiameter = 25; d.outlet.diameter = kind === 'injector' ? 18 : 22;
    // Preserve the narrow gap that appears to end on the shoulder in the user's screenshot.
    d.core.outletGap = .8;
    const r = buildGeometry(api, d), report = screenManufacturing(api, d, r);
    expect(channelCenters(d).some((c) => Math.hypot(c.x, c.y) > d.outlet.boreDiameter / 2)).toBe(true);
    expect(report.channelRoutes?.connected).toBe(channelCenters(d).length);
    expect(report.checks.find((c) => c.id === 'airpath')?.status).toBe('pass');
    expect(report.checks.find((c) => c.id === 'plenum')?.status).toBe('warning');
  });
  it('tests channel paths around an internal stem and keeps the outlet-extension warning in the export', () => {
    const d = structuredClone(DEFAULT_DESIGN); d.core.profile = 'channels'; d.core.extensionDepth = 3;
    const r = buildGeometry(api, d), report = screenManufacturing(api, d, r);
    expect(report.channelRoutes?.connected).toBe(channelCenters(d).length);
    expect(report.checks.find((c) => c.id === 'outlet-extension')?.status).toBe('warning');
    const zip = unzipSync(prepareExport(d, r, 'stl', report).bytes);
    expect(strFromU8(zip['manufacturing-notes.txt'])).toContain('ending 7.00 mm above its tip');
  });
});
