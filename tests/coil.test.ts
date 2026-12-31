import Module from 'manifold-3d';
import { describe, expect, it } from 'vitest';
import { DEFAULT_DESIGN, fromTemplate, geometryKey, parseDesign } from '../src/model/design';
import { coilFit } from '../src/model/coil';
import { buildGeometry } from '../src/geometry/build';
import { manufacturingNotes, prepareExport } from '../src/geometry/export';
import { assessManufacturing } from '../src/manufacturing/report';

describe('coil fit and installation', () => {
  it('flags the 20 mm wireless diffuser even though its body fits the coil', () => {
    const d = fromTemplate('20-diffuser'); d.heating.mode = 'wireless'; const fit = coilFit(d);
    expect(d.body.outerDiameter + d.heating.clearance).toBeLessThan(d.heating.coilDiameter);
    expect(fit.insertionDiameter).toBeCloseTo(d.outlet.diameter+2*d.body.wall); expect(fit.errors.join(' ')).toContain('Bowl-end insertion');
  });
  it('accepts the nominal envelope of the 25 mm diffuser family', () => {
    expect(coilFit(fromTemplate('25-diffuser')).errors).toEqual([]);
  });
  it('permits a wired diffuser to assemble from the inlet with no head handle or upper stop', () => {
    const d = fromTemplate('20-diffuser'); d.heating.mode = 'wired'; d.heating.installation = 'top'; d.retention.kind = 'none';
    expect(coilFit(d).errors).toEqual([]); expect(coilFit(d).availableLength).toBeCloseTo(20);
    d.retention.kind = 'shoulder'; expect(coilFit(d).errors.join(' ')).toContain('Inlet-end assembly');
  });
  it('rejects a coil that is too long or a sidewall handle in the contact zone', () => {
    const d = structuredClone(DEFAULT_DESIGN); d.heating.coilHeight = 40;
    expect(coilFit(d).errors.join(' ')).toContain('heated length');
    d.heating.coilHeight = 20; d.handle.mount = 'body'; expect(coilFit(d).errors.join(' ')).toContain('sidewall handle');
  });
  it('labels custom installation and core-only housing fit as unverified', () => {
    const d = fromTemplate('20-diffuser'); d.heating.mode = 'wired'; d.heating.installation = 'custom';
    expect(coilFit(d).errors).toEqual([]); expect(coilFit(d).notes.join(' ')).toContain('No split coil');
    d.assembly.mode = 'core'; d.heating.coilHeight = 60; expect(coilFit(d).errors).toEqual([]); expect(coilFit(d).notes.join(' ')).toContain('receiving housing');
  });
  it('updates fit checks without rebuilding CAD, but changes shape for wired mode', () => {
    const d = structuredClone(DEFAULT_DESIGN); d.heating.coilDiameter = 22;
    expect(geometryKey(d)).toBe(geometryKey(DEFAULT_DESIGN));
    d.heating.mode = 'wired'; expect(geometryKey(d)).not.toBe(geometryKey(DEFAULT_DESIGN));
  });
  it('migrates missing heating settings without changing old handle geometry', () => {
    const old = JSON.parse(JSON.stringify(DEFAULT_DESIGN)); old.schemaVersion = 2; delete old.heating; old.handle.mount = 'rim'; old.handle.rimHeight = 10;
    const d = parseDesign(old); expect(d.heating.mode).toBe('wireless'); expect(d.handle.mount).toBe('rim');
  });
  it('omits the head mount in wired CAD and blocks known collision exports', async () => {
    const api = await Module(); api.setup();
    const d = fromTemplate('20-diffuser'); d.core.profile = 'channels';
    d.heating.mode = 'wireless'; d.handle.enabled = true;
    const blocked = buildGeometry(api, d);
    for (const format of ['stl', '3mf'] as const) expect(() => prepareExport(d, blocked, format)).toThrow(/Coil fit/);
    d.heating.mode = 'wired'; d.heating.installation = 'top'; d.retention.kind = 'none';
    const wired = buildGeometry(api, d); expect(wired.stats.valid).toBe(true); expect(wired.stats.bounds.max[2]).toBeCloseTo(d.body.length);
    expect(manufacturingNotes(d, wired)).toContain('Handle: disabled');
    expect(assessManufacturing(d, wired).checks.find((c) => c.id === 'coil-zone')?.status).toBe('pass');
    expect(() => prepareExport(d, wired, '3mf')).not.toThrow();
  });
});
