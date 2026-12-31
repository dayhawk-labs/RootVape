import { describe, expect, it } from 'vitest';
import { DEFAULT_DESIGN, TEMPLATES, changedDesign, fieldLimits, encodeDesign, fileStem, fromTemplate, parseDesign, refreshStarter } from '../src/model/design';
import { coilFit } from '../src/model/coil';

describe('portable design recipes', () => {
  it('round-trips every parameter without loss', () => { expect(parseDesign(JSON.parse(encodeDesign(DEFAULT_DESIGN)))).toEqual(DEFAULT_DESIGN); });
  it.each(TEMPLATES)('provides a valid experimental $id template', (t) => { expect(() => parseDesign(fromTemplate(t.id))).not.toThrow(); });
  it.each(TEMPLATES)('starts $id with a clear nominal coil route and a matched heated span', (t) => {
    const d = fromTemplate(t.id), fit = coilFit(d);
    expect(fit.errors).toEqual([]); expect(fit.availableLength).toBeCloseTo(d.heating.coilHeight, 6);
  });
  it.each([null, [], {}, { ...DEFAULT_DESIGN, schemaVersion: 20 }, { ...DEFAULT_DESIGN, units: 'inch' }])('rejects unsupported project structures %#', (input) => { expect(() => parseDesign(input)).toThrow(); });
  it.each([NaN, Infinity, -1, 0, 999])('rejects invalid or excessive diameter %s', (diameter) => { const d = structuredClone(DEFAULT_DESIGN); d.body.outerDiameter = diameter; expect(() => parseDesign(d)).toThrow(/Body diameter/); });
  it('keeps the bowl interface independent of coil-contact diameter', () => { const d = structuredClone(DEFAULT_DESIGN); d.body.outerDiameter = 25; expect(parseDesign(d).outlet).toEqual(DEFAULT_DESIGN.outlet); });
  it('rejects a handle hole that breaks into the airpath', () => { const d = structuredClone(DEFAULT_DESIGN); d.handle.holeDepth = 7; expect(() => parseDesign(d)).toThrow(/break through/); });
  it('rejects an injector whose tip cannot contain its bore', () => { const d = structuredClone(DEFAULT_DESIGN); d.outlet.boreDiameter = 16; expect(() => parseDesign(d)).toThrow(/wall/); });
  it('rejects an attachment moved beyond the body', () => { const d = structuredClone(DEFAULT_DESIGN); d.handle.mount = 'body'; d.handle.axialPosition = 31; expect(() => parseDesign(d)).toThrow(/between the body ends/); });
  it('sanitizes downloaded filenames', () => { expect(fileStem('../../<design> / test')).toBe('design-test'); expect(fileStem('')).toBe('rootvape-design'); });
  it('imports explicit data only and discards unknown executable-looking fields', () => { const d = { ...DEFAULT_DESIGN, script: 'throw new Error()' }; expect(parseDesign(d)).toEqual(DEFAULT_DESIGN); });
});


describe('dependent limits and backwards-compatible construction', () => {
  it('preserves a legacy sidewall mount instead of silently moving an existing project', () => {
    const legacy = JSON.parse(JSON.stringify(DEFAULT_DESIGN)); legacy.schemaVersion = 1; legacy.body.length = 32; legacy.handle.axialPosition = 17; delete legacy.assembly; delete legacy.handle.mount; delete legacy.handle.rimHeight;
    const d = parseDesign(legacy); expect(d.schemaVersion).toBe(19); expect(d.handle.mount).toBe('body'); expect(d.handle.axialPosition).toBe(17); expect(d.assembly.mode).toBe('fused');
  });
  it('stops the bore slider at the shell clearance shown in the reported warning', () => {
    const d = fromTemplate('20-diffuser');
    const limits = fieldLimits(d, 'outlet', 'boreDiameter', 6, 24, 0.1);
    expect(limits.max).toBeCloseTo(16, 6);
    expect(() => parseDesign(changedDesign(d, 'outlet', 'boreDiameter', 18.8))).toThrow(/shoulder/);
    expect(() => parseDesign(changedDesign(d, 'outlet', 'boreDiameter', limits.max))).not.toThrow();
  });
  it('applies the injector tip wall limit to both numeric input and the slider', () => {
    const limits = fieldLimits(DEFAULT_DESIGN, 'outlet', 'boreDiameter', 6, 24, 0.1);
    expect(limits.max).toBe(15);
    expect(() => parseDesign(changedDesign(DEFAULT_DESIGN, 'outlet', 'boreDiameter', limits.max + .1))).toThrow(/wall/);
  });
  it('precalculates handle ring, pilot and sampling limits without running CAD', () => {
    const ring = structuredClone(DEFAULT_DESIGN); ring.handle.mount = 'rim'; ring.handle.rimHeight = 10; ring.handle.diameter = 8;
    expect(fieldLimits(ring, 'handle', 'diameter', 6, 12, .1).max).toBe(8);
    expect(fieldLimits(ring, 'handle', 'rimHeight', 8, 16, .1).min).toBe(10);
    expect(fieldLimits(DEFAULT_DESIGN, 'handle', 'holeDepth', 1, 10, .1).max).toBe(3.8);
    const d = structuredClone(DEFAULT_DESIGN); d.core.cellSize = 4;
    const range = fieldLimits(d, 'body', 'outerDiameter', 16, 40, .1);
    expect(range.max).toBeLessThan(40);
    expect(() => parseDesign(changedDesign(d, 'body', 'outerDiameter', range.max))).not.toThrow();
    expect(() => parseDesign(changedDesign(d, 'body', 'outerDiameter', range.max + .1))).toThrow(/geometry budget/);
  });
  it('round-trips every output mode and independent-fit clearance', () => {
    for (const mode of ['fused', 'separate', 'core', 'shell'] as const) {
      const d = structuredClone(DEFAULT_DESIGN); d.assembly = { ...d.assembly, mode, clearance: .45, sleeveWall: .8 };
      expect(parseDesign(JSON.parse(encodeDesign(d)))).toEqual(d);
    }
  });
  it('allows zero upper setback while keeping the outlet plenum independent', () => {
    const d = structuredClone(DEFAULT_DESIGN); d.core.inset = 0; d.core.outletGap = 2;
    expect(parseDesign(d).core.inset).toBe(0);
    d.core.outletGap = 0; expect(() => parseDesign(d)).toThrow(/plenum/);
  });
  it('limits an enabled outlet extension to the actual outlet bore', () => {
    const d = structuredClone(DEFAULT_DESIGN); d.core.extensionDepth = 3; d.core.extensionDiameter = d.outlet.boreDiameter-1.5;
    expect(() => parseDesign(d)).toThrow(/radial clearance/);
    d.core.extensionDiameter = 8; expect(parseDesign(d).core.extensionDepth).toBe(3);
    expect(fieldLimits(d, 'core', 'extensionDiameter', 3, 14, .1).max).toBeLessThanOrEqual(d.outlet.boreDiameter-1.6);
  });
  it('refreshes only untouched old starters and preserves customized geometry', () => {
    const old = structuredClone(DEFAULT_DESIGN); old.body.length = 32; old.body.baseThickness = 1.2; old.core.closePockets = false; old.core.density = .65;
    old.handle = { ...DEFAULT_DESIGN.handle, enabled: true, mount: 'ear', end: 'top', rimHeight: 10, diameter: 8, projection: 5, axialPosition: 17, azimuth: 0, holeDiameter: 3.3, holeDepth: 4, threadMajor: 4, threadPitch: .7 }; old.retention.kind = 'shoulder';
    expect(refreshStarter(old)).toEqual(DEFAULT_DESIGN);
    old.body.length = 31.9; expect(refreshStarter(old)).toBe(old);
    old.body.length = 32; old.name = 'My custom head'; expect(refreshStarter(old)).toBe(old);
  });
  it('keeps the collar thread inside the ring height and behind the blind pilot', () => {
    const d = structuredClone(DEFAULT_DESIGN); d.handle.rimHeight=6; d.handle.threadMajor = 5;
    expect(() => parseDesign(d)).toThrow(/Mounting collar/);
    d.handle.rimHeight = 7; expect(() => parseDesign(d)).not.toThrow();
  });
});
