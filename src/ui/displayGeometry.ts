import { BufferAttribute, BufferGeometry, Vector3 } from 'three';
import type { MeshData } from '../geometry/types';

/** Angle-weighted corner normals preserve CAD creases without altering the mesh.
 * Exact indexed adjacency avoids smoothing between nearby, separate surfaces.
 */
export function displayGeometry(data: MeshData, creaseAngle = Math.PI / 4): BufferGeometry {
  const { positions: p, indices: ids } = data;
  const faceNormals = new Float64Array(ids.length), angles = new Float64Array(ids.length);
  const materials = new Uint8Array(ids.length / 3);
  for (const group of data.groups ?? []) materials.fill(group.materialIndex, group.start / 3, (group.start + group.count) / 3);
  const adjacency: number[][] = Array.from({ length: p.length / 3 }, () => []);
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), u = new Vector3(), v = new Vector3(), n = new Vector3(), capNormal = new Vector3();
  for (let i = 0; i < ids.length; i += 3) {
    a.fromArray(p, ids[i] * 3); b.fromArray(p, ids[i + 1] * 3); c.fromArray(p, ids[i + 2] * 3);
    n.crossVectors(u.subVectors(b, a), v.subVectors(c, a));
    if (materials[i / 3] === 2) capNormal.add(n);
    n.normalize(); faceNormals.set(n.toArray(), i);
    const vertices = [a, b, c];
    for (let j = 0; j < 3; j++) {
      const point = vertices[j];
      angles[i + j] = u.subVectors(vertices[(j + 1) % 3], point).angleTo(v.subVectors(vertices[(j + 2) % 3], point));
      adjacency[ids[i + j]].push(i + j);
    }
  }
  // Material 2 denotes one planar section. Use its area-weighted normal for
  // every cap corner, including microscopic facets affected by Float32 rounding.
  capNormal.normalize();
  const expanded = new Float32Array(ids.length * 3), normals = new Float32Array(ids.length * 3);
  const cosine = Math.cos(creaseAngle);
  for (let i = 0; i < ids.length; i++) {
    expanded.set(p.subarray(ids[i] * 3, ids[i] * 3 + 3), i * 3);
    const face = i - i % 3; n.fromArray(faceNormals, face); u.set(0, 0, 0);
    // A section plane is flat even where it meets a shallow curved wall.
    // Never blend normals across that boundary in either direction.
    if (materials[face / 3] === 2) u.copy(capNormal);
    else for (const corner of adjacency[ids[i]]) {
      if (materials[Math.floor(corner / 3)] === 2) continue;
      v.fromArray(faceNormals, corner - corner % 3);
      if (n.dot(v) > cosine) u.addScaledVector(v, angles[corner]);
    }
    u.normalize(); normals.set(u.toArray(), i * 3);
  }
  const result = new BufferGeometry();
  result.setAttribute('position', new BufferAttribute(expanded, 3));
  result.setAttribute('normal', new BufferAttribute(normals, 3));
  data.groups?.forEach((group) => result.addGroup(group.start, group.count, group.materialIndex));
  return result;
}
