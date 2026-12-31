import Module, { type ManifoldToplevel } from 'manifold-3d';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { XMLParser } from 'fast-xml-parser';
import { strFromU8, unzipSync } from 'fflate';
import { DEFAULT_DESIGN, TEMPLATES, coreDimensions, inletTop, fromTemplate, parseDesign } from '../src/model/design';
import { buildGeometry } from '../src/geometry/build';
import { manufacturingNotes, prepareExport, to3MF, toSTL } from '../src/geometry/export';
import { inspectMesh, weldMesh } from '../src/geometry/mesh';
import { displayGeometry } from '../src/ui/displayGeometry';
import type { GeometryResult } from '../src/geometry/types';
let api: ManifoldToplevel, reference: GeometryResult;
beforeAll(async () => { api = await Module(); api.setup(); reference = buildGeometry(api, DEFAULT_DESIGN); });
// Let the runner flush task updates between synchronous WASM builds.
afterEach(() => new Promise<void>((resolve) => setImmediate(resolve)));

describe('real CAD geometry', () => {
  it.each(TEMPLATES.flatMap((t) => (['gyroid', 'channels'] as const).map((profile) => ({ id: t.id, profile }))))('builds a connected, oriented $id / $profile solid', ({ id, profile }) => {
    const d = fromTemplate(id); d.core.profile = profile;
    const r = buildGeometry(api, d);
    expect(r.stats.valid).toBe(true); expect(r.stats.components).toBe(1); expect(inspectMesh(r.mesh).boundaryEdges).toBe(0);
    expect(r.stats.bounds.min[2]).toBeCloseTo(-d.outlet.length, 4); expect(r.stats.bounds.max[2]).toBeCloseTo(inletTop(d), 4);
    expect(r.stats.volume).toBeGreaterThan(0);
  });
  it('handles an unadorned body and a rotated attachment', () => {
    const d = structuredClone(DEFAULT_DESIGN); d.core.profile = 'channels'; d.retention.kind = 'none'; d.handle.azimuth = 90; d.handle.mount = 'body';
    const r = buildGeometry(api, d); expect(r.stats.valid).toBe(true); expect(r.stats.bounds.max[1]).toBeCloseTo(13, 3);
    d.handle.enabled = false; expect(buildGeometry(api, d).stats.bounds.max[0]).toBeCloseTo(10, 3);
  });
  it('rejects oversized sampling jobs before allocating the lattice', () => {
    const d = structuredClone(DEFAULT_DESIGN); d.body.outerDiameter = 40; d.body.length = 60; d.core.cellSize = 4;
    expect(() => buildGeometry(api, d, 'fine')).toThrow(/geometry budget/);
  });
  it('regenerates deterministic geometry and releases temporary solids', () => {
    const r = buildGeometry(api, DEFAULT_DESIGN); expect(r.stats.volume).toBeCloseTo(reference.stats.volume, 6); expect(r.mesh.indices).toEqual(reference.mesh.indices); expect(r.mesh.positions).toEqual(reference.mesh.positions);
  });
  it.each(['20-injector', '25-diffuser'])('keeps detailed %s geometry closed and close in volume', (id) => {
    const d = fromTemplate(id);
    const preview = buildGeometry(api, d);
    const r = buildGeometry(api, d, 'fine'); expect(r.stats.valid).toBe(true); expect(r.stats.triangles).toBeGreaterThan(preview.stats.triangles);
    expect(Math.abs(r.stats.volume - preview.stats.volume) / r.stats.volume).toBeLessThan(0.03);
  });
});

describe('independent export parsing', () => {
  it('reopens binary STL with millimeter geometry and preserved oriented topology', () => {
    const bytes = toSTL(reference.mesh), view = new DataView(bytes.buffer), count = view.getUint32(80, true);
    expect(bytes.length).toBe(84 + count * 50);
    const p = new Float32Array(count * 9);
    for (let i = 0; i < count; i++) for (let j = 0; j < 9; j++) p[i * 9 + j] = view.getFloat32(84 + i * 50 + 12 + j * 4, true);
    const mesh = weldMesh(p, Uint32Array.from({ length: count * 3 }, (_, i) => i));
    const check = inspectMesh(mesh); expect(check.valid).toBe(true); expect(check.volume).toBeCloseTo(reference.stats.volume, 2);
    expect(check.bounds.max[2]).toBeCloseTo(DEFAULT_DESIGN.body.length+DEFAULT_DESIGN.handle.rimHeight, 4);
  });
  it('reopens core 3MF XML, its project attachment and build notes', () => {
    const design = { ...DEFAULT_DESIGN, name: 'Root <A> & "B"' };
    const zip = unzipSync(to3MF(reference.mesh, design, manufacturingNotes(design, reference)));
    const parser = new XMLParser({ ignoreAttributes: false, parseAttributeValue: true });
    const data = parser.parse(strFromU8(zip['3D/3dmodel.model'])).model;
    expect(data['@_unit']).toBe('millimeter');
    const object = data.resources.object; expect(object['@_name']).toBe(design.name);
    expect(data.build.item['@_objectid']).toBe(object['@_id']);
    const vertices = object.mesh.vertices.vertex, triangles = object.mesh.triangles.triangle;
    const mesh = { positions: new Float32Array(vertices.flatMap((v: Record<string, number>) => [v['@_x'], v['@_y'], v['@_z']])), indices: new Uint32Array(triangles.flatMap((t: Record<string, number>) => [t['@_v1'], t['@_v2'], t['@_v3']])) };
    expect(inspectMesh(mesh).valid).toBe(true);
    expect(parseDesign(JSON.parse(strFromU8(zip['Metadata/rootvape-project.json'])))).toEqual(design);
    expect(strFromU8(zip['Metadata/manufacturing-notes.txt'])).toContain('Full thread geometry is not included');
    const relationships = parser.parse(strFromU8(zip['_rels/.rels'])).Relationships;
    expect(relationships.Relationship['@_Target']).toBe('/3D/3dmodel.model');
  });
});


describe('assembly surfaces and independent print bodies', () => {
  it('caps only cut metal in the solid section and preserves open channel passages', () => {
    const d = structuredClone(DEFAULT_DESIGN); d.core.profile = 'channels';
    const r = buildGeometry(api, d), section = r.section, check = inspectMesh(section);
    expect(check.valid).toBe(true); expect(check.volume).toBeGreaterThan(0); expect(check.volume).toBeLessThan(r.stats.volume);
    for (let i = 1; i < section.positions.length; i += 3) expect(section.positions[i]).toBeGreaterThanOrEqual(-1e-5);
    expect(section.groups!.some((g) => g.materialIndex === 2 && g.count > 0)).toBe(true);
    const solid = api.Manifold.ofMesh(new api.Mesh({ numProp: 3, vertProperties: section.positions, triVerts: section.indices }));
    try {
      expect(solid.rayCast([0, -.01, 16], [0, .01, 16])).toHaveLength(0);
      expect(solid.rayCast([9.3, -.01, 16], [9.3, .01, 16])).toHaveLength(1);
    } finally { solid.delete(); }
    expect(r.printParts[0].mesh).toBe(r.mesh);
  });
  it('puts the blind handle pilot in a thick ring and carries the core to its inlet', () => {
    const d = DEFAULT_DESIGN, top = d.body.length + d.handle.rimHeight;
    expect(reference.stats.bounds.max[2]).toBeCloseTo(top, 4);
    expect(reference.stats.bounds.max[0]).toBeCloseTo(13, 4);
    const core = reference.parts.find((p) => p.name === 'Core')!.mesh;
    let maxZ = -Infinity; for (let i = 2; i < core.positions.length; i += 3) maxZ = Math.max(maxZ, core.positions[i]);
    expect(maxZ).toBeCloseTo(top, 4);
    const shell = reference.parts.find((p) => p.name === 'Shell')!.mesh;
    const solid = api.Manifold.ofMesh(new api.Mesh({ numProp: 3, vertProperties: shell.positions, triVerts: shell.indices }));
    try {
      const hits = solid.rayCast([14,0,23], [0,0,23]);
      expect(hits).toHaveLength(2); expect(hits[0].position[0]).toBeCloseTo(10, 4); expect(hits[1].position[0]).toBeCloseTo(d.body.outerDiameter/2-d.body.wall, 4);
    } finally { solid.delete(); }
  });
  it('keeps every section-cap normal planar on a real gyroid', () => {
    const g = displayGeometry(reference.section), normals = g.getAttribute('normal');
    let count = 0;
    for (const group of g.groups) if (group.materialIndex === 2) for (let i = group.start; i < group.start + group.count; i++) {
      expect(normals.getX(i)).toBeCloseTo(0, 5); expect(normals.getY(i)).toBeCloseTo(-1, 5); expect(normals.getZ(i)).toBeCloseTo(0, 5); count++;
    }
    expect(count).toBeGreaterThan(0); g.dispose();
  });
  it('still opens an explicit legacy ring without changing its dimensions', () => {
    const d = structuredClone(DEFAULT_DESIGN); d.body.length = 32; d.core.profile = 'channels'; d.handle.mount = 'rim'; d.handle.rimHeight = 10; d.handle.diameter = 8; d.handle.projection = 5; d.retention.kind = 'shoulder'; d.retention.position = 'body-end';
    const ring = buildGeometry(api, d); expect(ring.stats.valid).toBe(true); expect(ring.stats.bounds.max[2]).toBeCloseTo(42, 4);
  });
  it.each((['gyroid', 'channels'] as const).flatMap((profile) => (['fused', 'separate'] as const).flatMap((mode) => (['injector', 'diffuser'] as const).map((kind) => ({ profile, mode, kind })))))('continues $profile inside the outlet for $mode / $kind', ({ profile, mode, kind }) => {
    const d = structuredClone(DEFAULT_DESIGN); d.core.profile = profile; d.core.extensionDepth = 3; d.core.extensionDiameter = 8; d.assembly.mode = mode; d.outlet.kind = kind; d.outlet.diameter = kind === 'injector' ? 18 : 22;
    const r = buildGeometry(api, d);
    expect(r.stats.valid).toBe(true); expect(r.printParts).toHaveLength(mode==='fused'?1:2); expect(r.printParts.every(p=>p.components===1)).toBe(true);
    expect(r.stats.bounds.min[2]).toBeCloseTo(-d.outlet.length, 4);
    expect(r.parts.find(p=>p.name==='Core')!.mesh.positions.filter((_,i)=>i%3===2).every(z=>z>=-3.001)).toBe(true);
    const core = r.parts.find((p) => p.name === 'Core')!.mesh.positions;
    for (let i = 0; i < core.length; i += 3) if (core[i + 2] < coreDimensions(d).start - .01) expect(Math.hypot(core[i], core[i + 1])).toBeLessThanOrEqual(4.001);
    expect(r.notes.join(' ')).toContain('above its tip');
  });
  it('builds a detailed outlet-extension mesh with one connected solid', () => {
    const d = structuredClone(DEFAULT_DESIGN); d.core.extensionDepth = 3;
    const r = buildGeometry(api, d, 'fine'); expect(r.stats.valid).toBe(true); expect(r.printParts[0].components).toBe(1); expect(inspectMesh(r.printParts[0].mesh).valid).toBe(true);
  });
  it('renders a single fused boundary with source shell/core materials', () => {
    const groups = reference.mesh.groups!;
    expect(new Set(groups.map((g) => g.materialIndex))).toEqual(new Set([0, 1]));
    let next = 0;
    for (const group of groups) { expect(group.start).toBe(next); next += group.count; }
    expect(next).toBe(reference.mesh.indices.length);
    expect(reference.printParts).toHaveLength(1);
    expect(reference.printParts[0].name).toBe('Fused head');
  });
  it('keeps the mounting collar above the complete coil-contact zone', () => {
    const shell = reference.parts.find((p) => p.name === 'Shell')!.mesh;
    const p = shell.positions;
    for (let i = 0; i < p.length; i += 3) {
      // The entire specified coil zone must stay within its cylindrical OD.
      if (p[i + 2] > 0.001 && p[i + 2] < 19.999) expect(Math.hypot(p[i], p[i + 1])).toBeLessThanOrEqual(10.001);
    }
    expect(reference.stats.bounds.max[2]).toBeCloseTo(DEFAULT_DESIGN.body.length+DEFAULT_DESIGN.handle.rimHeight, 4);
  });
  it.each(TEMPLATES.flatMap((t) => (['gyroid', 'channels'] as const).map((profile) => ({ id: t.id, profile }))))('exports two closed, independently connected $id / $profile bodies', ({ id, profile }) => {
    const d = fromTemplate(id); d.core.profile = profile; d.assembly.mode = 'separate';
    const r = buildGeometry(api, d);
    expect(r.stats.valid).toBe(true); expect(r.stats.components).toBe(2);
    expect(r.printParts.map((p) => p.name)).toEqual(['Shell', 'Core']);
    for (const p of r.printParts) { expect(p.components).toBe(1); expect(inspectMesh(p.mesh).valid).toBe(true); }
    const core = r.printParts.find((p) => p.name === 'Core')!.mesh.positions;
    const limit = (d.body.outerDiameter - 2 * d.body.wall - d.assembly.clearance) / 2;
    for (let i = 0; i < core.length; i += 3) expect(Math.hypot(core[i], core[i + 1])).toBeLessThanOrEqual(limit + 1e-5);
    expect(r.notes.join(' ')).toContain('not mechanically captured');
    if (id === '20-injector' && profile === 'channels' || id === '20-diffuser' && profile === 'gyroid') {
      const zip = unzipSync(prepareExport(d, r, 'stl').bytes);
      expect(Object.keys(zip).filter((name) => name.endsWith('.stl')).sort()).toEqual(['core.stl', 'shell.stl']);
      for (const name of ['core.stl', 'shell.stl']) {
        const bytes = zip[name], view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), count = view.getUint32(80, true);
        const positions = new Float32Array(count * 9);
        for (let i = 0; i < count; i++) for (let j = 0; j < 9; j++) positions[i * 9 + j] = view.getFloat32(84 + i * 50 + 12 + j * 4, true);
        expect(inspectMesh(weldMesh(positions, Uint32Array.from({ length: count * 3 }, (_, i) => i))).valid).toBe(true);
      }
      expect(strFromU8(zip['manufacturing-notes.txt'])).toContain('retention at both ends');
      const package3MF = unzipSync(prepareExport(d, r, '3mf').bytes);
      const data = new XMLParser({ ignoreAttributes: false, parseAttributeValue: true }).parse(strFromU8(package3MF['3D/3dmodel.model'])).model;
      expect(data.resources.object.map((o: Record<string, string>) => o['@_name'])).toEqual(['Shell', 'Core']);
      expect(data.build.item).toHaveLength(2);
      const boxes = data.resources.object.map((object: { mesh: { vertices: { vertex: Record<string, number>[] }; triangles: { triangle: Record<string, number>[] } } }) => {
        const vertices = object.mesh.vertices.vertex, triangles = object.mesh.triangles.triangle;
        const mesh = { positions: new Float32Array(vertices.flatMap((v) => [v['@_x'], v['@_y'], v['@_z']])), indices: new Uint32Array(triangles.flatMap((t) => [t['@_v1'], t['@_v2'], t['@_v3']])) };
        const check = inspectMesh(mesh); expect(check.valid).toBe(true); expect(check.bounds.min[2]).toBeCloseTo(0, 4); return check.bounds;
      });
      expect(boxes[1].min[0] - boxes[0].max[0]).toBeCloseTo(8, 4);
    }
  });
  it.each(['core', 'shell'] as const)('exports only the requested %s', (mode) => {
    const d = structuredClone(DEFAULT_DESIGN); d.assembly.mode = mode; d.core.profile = 'channels';
    const r = buildGeometry(api, d); expect(r.stats.valid).toBe(true); expect(r.printParts).toHaveLength(1);
    expect(r.printParts[0].name.toLowerCase()).toBe(mode);
    const zip = unzipSync(prepareExport(d, r, 'stl').bytes);
    expect(Object.keys(zip).filter((name) => name.endsWith('.stl'))).toEqual([mode + '.stl']);
    if (mode === 'core') { expect(r.stats.bounds.min[2]).toBeCloseTo(coreDimensions(d).start, 4); expect(r.stats.bounds.max[2]).toBeCloseTo(coreDimensions(d).start+coreDimensions(d).height, 4); }
  });
  it('regenerates a detailed independent gyroid and refuses disconnected print bodies', () => {
    const d = structuredClone(DEFAULT_DESIGN); d.assembly.mode = 'separate';
    const r = buildGeometry(api, d, 'fine'); expect(r.stats.valid).toBe(true); expect(r.printParts.every((p) => p.valid)).toBe(true);
    const broken = { ...r, printParts: r.printParts.map((part) => ({ ...part, components: 2 })) };
    expect(() => prepareExport(d, broken, 'stl')).toThrow(/Each print part/);
  });
});
