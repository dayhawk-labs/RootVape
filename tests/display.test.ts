import { describe, expect, it } from 'vitest';
import { displayGeometry } from '../src/ui/displayGeometry';

describe('CAD surface display normals', () => {
  it('keeps a section cap flat next to a wall shallower than the normal smoothing angle', () => {
    const data = { positions: new Float32Array([0,0,0, 1,0,0, 0,1,0, 0,-.8660254,.5]), indices: new Uint32Array([0,1,2, 1,0,3]), groups: [{ start: 0, count: 3, materialIndex: 2 }, { start: 3, count: 3, materialIndex: 1 }] };
    const geometry = displayGeometry(data), normals = geometry.getAttribute('normal');
    for (let i = 0; i < 3; i++) { expect(normals.getX(i)).toBeCloseTo(0, 6); expect(normals.getY(i)).toBeCloseTo(0, 6); expect(normals.getZ(i)).toBeCloseTo(1, 6); }
    for (let i = 3; i < 6; i++) { expect(normals.getY(i)).toBeCloseTo(.5, 6); expect(normals.getZ(i)).toBeCloseTo(.8660254, 6); }
    expect(geometry.groups).toEqual(data.groups); geometry.dispose();
  });
  it('preserves a sharp 90-degree cap/side boundary and its exact triangle positions', () => {
    // A horizontal quad and vertical quad sharing an edge, each split into triangles.
    const data = {
      positions: new Float32Array([0,0,0, 1,0,0, 1,1,0, 0,1,0, 0,0,-1, 1,0,-1]),
      indices: new Uint32Array([0,1,2, 0,2,3, 4,5,1, 4,1,0]),
      groups: [{ start: 0, count: 6, materialIndex: 1 }, { start: 6, count: 6, materialIndex: 0 }],
    };
    const geometry = displayGeometry(data), normals = geometry.getAttribute('normal'), p = geometry.getAttribute('position');
    for (let i = 0; i < 6; i++) { expect(normals.getX(i)).toBeCloseTo(0); expect(normals.getY(i)).toBeCloseTo(0); expect(normals.getZ(i)).toBeCloseTo(1); }
    for (let i = 6; i < 12; i++) { expect(normals.getX(i)).toBeCloseTo(0); expect(normals.getY(i)).toBeCloseTo(-1); expect(normals.getZ(i)).toBeCloseTo(0); }
    for (let i = 0; i < data.indices.length; i++) expect([p.getX(i), p.getY(i), p.getZ(i)]).toEqual(Array.from(data.positions.subarray(data.indices[i] * 3, data.indices[i] * 3 + 3)));
    expect(geometry.groups).toEqual(data.groups); geometry.dispose();
  });
});
