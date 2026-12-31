import type { MeshData } from './types';

/** Exact zero area in the exported Float32 positions; no epsilon or vertex move. */
export function zeroArea(p:Float32Array,a:number,b:number,c:number) {
  const x=p[b*3]-p[a*3],y=p[b*3+1]-p[a*3+1],z=p[b*3+2]-p[a*3+2];
  const u=p[c*3]-p[a*3],v=p[c*3+1]-p[a*3+1],w=p[c*3+2]-p[a*3+2];
  return y*w-z*v===0 && z*u-x*w===0 && x*v-y*u===0;
}

/** Weld identical positions so property seams do not become printing seams. */
export function weldMesh(positions: Float32Array, indices: Uint32Array): MeshData {
  const lookup = new Map<string, number>(), vertices: number[] = [], remap: number[] = [];
  for (let i = 0; i < positions.length; i += 3) {
    const key = positions[i] + ',' + positions[i + 1] + ',' + positions[i + 2];
    let v = lookup.get(key);
    if (v === undefined) { v = vertices.length / 3; lookup.set(key, v); vertices.push(positions[i], positions[i + 1], positions[i + 2]); }
    remap.push(v);
  }
  return { positions: new Float32Array(vertices), indices: Uint32Array.from(indices, (i) => remap[i]) };
}

/** Independent edge/orientation and signed-volume check, outside the CAD kernel. */
export function inspectMesh(mesh: MeshData, connectivity=false) {
  const edges = new Map<string, { count: number; balance: number; face: number }>();
  const p = mesh.positions, ids = mesh.indices;
  const finite = p.length > 0 && p.length%3===0 && ids.length%3===0 && p.every(Number.isFinite) && ids.every((i) => i < p.length / 3);
  const parent=connectivity&&finite?Int32Array.from({length:ids.length/3},(_,i)=>i):null;
  let components=parent?.length??0;
  const root=(i:number)=>{while(parent![i]!==i){parent![i]=parent![parent![i]];i=parent![i];}return i;};
  let volume = 0, degenerate = 0;
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i++) { min[i % 3] = Math.min(min[i % 3], p[i]); max[i % 3] = Math.max(max[i % 3], p[i]); }
  for (let i = 0; finite && i < ids.length; i += 3) {
    const a = ids[i], b = ids[i + 1], c = ids[i + 2];
    if (zeroArea(p,a,b,c)) degenerate++;
    for (const [u, v] of [[a, b], [b, c], [c, a]]) {
      const key = Math.min(u, v) + ':' + Math.max(u, v), edge = edges.get(key) ?? { count: 0, balance: 0, face:i/3 };
      if(parent&&edge.count){const a=root(edge.face),b=root(i/3);if(a!==b){parent[b]=a;components--;}}
      edge.count++; edge.balance += u < v ? 1 : -1; edges.set(key, edge);
    }
    const ai = a * 3, bi = b * 3, ci = c * 3;
    volume += (p[ai] * (p[bi + 1] * p[ci + 2] - p[bi + 2] * p[ci + 1]) + p[ai + 1] * (p[bi + 2] * p[ci] - p[bi] * p[ci + 2]) + p[ai + 2] * (p[bi] * p[ci + 1] - p[bi + 1] * p[ci])) / 6;
  }
  const boundaryEdges = [...edges.values()].filter((e) => e.count !== 2 || e.balance !== 0).length;
  return { boundaryEdges, degenerate, volume, bounds: { min, max }, ...(connectivity?{components}:{}), valid: finite && ids.length > 0 && boundaryEdges === 0 && degenerate === 0 && volume > 0 };
}
