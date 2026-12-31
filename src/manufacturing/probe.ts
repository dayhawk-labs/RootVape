import type { Manifold, ManifoldToplevel, Vec3 } from 'manifold-3d';
import type { MeshData } from '../geometry/types';
import { inspectMesh } from '../geometry/mesh';
import {meshFingerprint} from '../geometry/identity';
import { buildUp, type BuildAxis } from './profiles';

export interface ProbeResult {
  meshKey: string;
  buildAxis: BuildAxis;
  samples: number;
  missed: number;
  minChord: number | null;
  minLocation: number[] | null;
  shallowArea: number;
  totalArea: number;
  angle: number;
  powder: { pitch: number; cells: number; trapped: number; bottleneck: number; ambiguousColumns: number; target: number };
}
export interface RouteResult { meshKey: string; tested: number; connected: number; blockedIndices: number[] }
/** Test explicit polylines in the void, not a flood via outside air above the head. */
export function probeRoutes(api: ManifoldToplevel, mesh: MeshData, routes: Vec3[][][]): RouteResult {
  if (!inspectMesh(mesh).valid) throw new Error('Airpath probes require a closed, oriented assembly mesh.');
  const solid = api.Manifold.ofMesh(new api.Mesh({ numProp: 3, vertProperties: mesh.positions, triVerts: mesh.indices }));
  try {
    if (solid.status() !== 'NoError') throw new Error('Assembly mesh could not be reopened for airpath checks.');
    const bounds = meshBounds(mesh), span = Math.hypot(...bounds.max.map((n, i) => n - bounds.min[i])) * 3 + 1;
    const inside = (point: Vec3) => {
      const direction: Vec3 = [1, .371, .529], end = point.map((n, i) => n + direction[i] * span) as Vec3;
      const first = solid.rayCast(point, end)[0];
      return first ? first.normal.reduce((sum, n, i) => sum + n * direction[i], 0) >= -1e-8 : false;
    };
    const blockedIndices: number[] = [];
    for (let i = 0; i < routes.length; i++) {
      let connected = false;
      for (const route of routes[i]) {
        if (route.length < 2 || inside(route[0])) continue;
        let blocked = false;
        for (let j = 1; j < route.length; j++) {
          const start = route[j - 1], end = route[j];
          if (Math.hypot(...end.map((n, axis) => n - start[axis])) > 1e-5 && solid.rayCast(start, end).length) { blocked = true; break; }
        }
        if (!blocked) { connected = true; break; }
      }
      if (!connected) blockedIndices.push(i);
    }
    return { meshKey:meshFingerprint(mesh), tested: routes.length, connected: routes.length - blockedIndices.length, blockedIndices };
  } finally { solid.delete(); }
}
export function meshBounds(mesh: MeshData) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < mesh.positions.length; i++) { const axis = i % 3; min[axis] = Math.min(min[axis], mesh.positions[i]); max[axis] = Math.max(max[axis], mesh.positions[i]); }
  return { min, max };
}
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function face(mesh: MeshData, offset: number) {
  const a = mesh.indices[offset] * 3, b = mesh.indices[offset + 1] * 3, c = mesh.indices[offset + 2] * 3, p = mesh.positions;
  const u = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], v = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
  const n: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], length = Math.hypot(...n);
  const center: Vec3 = [(p[a] + p[b] + p[c]) / 3, (p[a + 1] + p[b + 1] + p[c + 1]) / 3, (p[a + 2] + p[b + 2] + p[c + 2]) / 3];
  return { center, normal: n.map((x) => length ? x / length : 0) as Vec3, area: length / 2 };
}

/** Convert oriented surface hits to occupied axial intervals. At a shared/tangent
 * wall a ray can see two entry faces without leaving the solid. Entry/exit signs
 * preserve the occupied interval; counting hit positions as parity does not.
 * Unmatched exits and unclosed entries remain explicitly inconclusive.
 */
export function materialIntervals(hits:readonly {position:Vec3;normal:Vec3}[]) {
  const events:{z:number;enter:boolean;exit:boolean}[]=[];
  for(const hit of hits) {
    if(Math.abs(hit.normal[2])<1e-8)continue;
    const z=hit.position[2],last=events.at(-1),enter=hit.normal[2]<0;
    if(last&&Math.abs(z-last.z)<=1e-5){last.enter ||=enter;last.exit ||=!enter;}
    else events.push({z,enter,exit:!enter});
  }
  const intervals:[number,number][]=[],state={inside:false,start:0,ambiguous:false};
  for(const e of events) {
    if(e.enter&&e.exit)continue; // Zero-width contact, or a joined interval boundary.
    if(e.enter){if(!state.inside){state.start=e.z;state.inside=true;}}
    else if(state.inside){intervals.push([state.start,e.z]);state.inside=false;}
    else state.ambiguous=true;
  }
  return {intervals,ambiguous:state.ambiguous||state.inside};
}

/** Bounded raster connectivity. No zero-result is treated as a powder-removal proof. */
export function powderProbe(solid: Manifold, mesh: MeshData, target: number, budget = 160000) {
  const bounds = meshBounds(mesh), size = bounds.max.map((n, i) => n - bounds.min[i]);
  let pitch = budget>160000?Math.max(.35,target/5):Math.max(.6,target/3);
  const counts = () => size.map((n) => Math.ceil(n / pitch) + 6);
  while (counts().reduce((n, count) => n * count, 1) > budget) pitch *= 1.08;
  const [nx, ny, nz] = counts(), cells = nx * ny * nz, plane = nx * ny;
  const origin = bounds.min.map((n) => n - 3 * pitch), occupied = new Uint8Array(cells);
  const index = (x: number, y: number, z: number) => z * plane + y * nx + x;
  let ambiguousColumns = 0;
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const px = origin[0] + (x + .5) * pitch, py = origin[1] + (y + .5) * pitch;
    const hits = solid.rayCast([px, py, origin[2]], [px, py, origin[2] + nz * pitch]);
    const material=materialIntervals(hits);
    if(material.ambiguous){ambiguousColumns++;for(let z=0;z<nz;z++)occupied[index(x,y,z)]=1;continue;}
    for(const [entry,exit]of material.intervals) {
      const lo=Math.max(0,Math.ceil((entry-origin[2])/pitch-.5)),hi=Math.min(nz-1,Math.floor((exit-origin[2])/pitch-.5));
      for(let z=lo;z<=hi;z++)occupied[index(x,y,z)]=1;
    }
  }
  const queue = new Int32Array(cells);
  const neighbors = (i: number, visit: (j: number) => void) => {
    const x = i % nx, y = Math.floor(i / nx) % ny, z = Math.floor(i / plane);
    if (x) visit(i - 1); if (x + 1 < nx) visit(i + 1);
    if (y) visit(i - nx); if (y + 1 < ny) visit(i + nx);
    if (z) visit(i - plane); if (z + 1 < nz) visit(i + plane);
  };
  const flood = (allowed: (i: number) => boolean) => {
    const seen = new Uint8Array(cells); let head = 0, tail = 0;
    const add = (i: number) => { if (!seen[i] && allowed(i)) { seen[i] = 1; queue[tail++] = i; } };
    for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) { add(index(0, y, z)); add(index(nx - 1, y, z)); }
    for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { add(index(x, 0, z)); add(index(x, ny - 1, z)); }
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { add(index(x, y, 0)); add(index(x, y, nz - 1)); }
    while (head < tail) neighbors(queue[head++], add);
    return seen;
  };
  const open = flood((i) => !occupied[i]);
  let trapped = 0;
  for (let i = 0; i < cells; i++) if (!occupied[i] && !open[i]) trapped++;
  // 26-neighbor distance gives a conservative grid-space clearance estimate.
  // Rasterization can still miss sub-grid surfaces; findings remain advisory.
  const distance = new Uint16Array(cells); distance.fill(65535);
  let head = 0, tail = 0;
  for (let i = 0; i < cells; i++) if (occupied[i]) { distance[i] = 0; queue[tail++] = i; }
  while (head < tail) {
    const i = queue[head++], x = i % nx, y = Math.floor(i / nx) % ny, z = Math.floor(i / plane), next = distance[i] + 1;
    for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if ((!dx && !dy && !dz) || x + dx < 0 || x + dx >= nx || y + dy < 0 || y + dy >= ny || z + dz < 0 || z + dz >= nz) continue;
      const j = i + dx + dy * nx + dz * plane;
      if (distance[j] === 65535) { distance[j] = next; queue[tail++] = j; }
    }
  }
  const wide = (i: number) => !occupied[i] && distance[i] * pitch >= target / 2 + Math.sqrt(3) * pitch / 2;
  const reachable = flood(wide); let bottleneck = 0;
  for (let i = 0; i < cells; i++) if (wide(i) && !reachable[i] && open[i]) bottleneck++;
  return { pitch, cells, trapped, bottleneck, ambiguousColumns, target };
}

/** Deterministic, area-stratified normal chords on the exported triangle mesh. */
export function probePart(api: ManifoldToplevel, mesh: MeshData, axis: BuildAxis, angle: number, powderTarget: number, sampleBudget = 384, powderBudget = 160000): ProbeResult {
  if (!inspectMesh(mesh).valid) throw new Error('Manufacturing probes require a closed, oriented mesh.');
  const solid = api.Manifold.ofMesh(new api.Mesh({ numProp: 3, vertProperties: mesh.positions, triVerts: mesh.indices }));
  try {
    if (solid.status() !== 'NoError') throw new Error('The exported mesh could not be reopened for manufacturing checks.');
    const bounds = meshBounds(mesh), up = buildUp(axis), coordinate = 'XYZ'.indexOf(axis[1]);
    const base = up[coordinate] > 0 ? bounds.min[coordinate] : -bounds.max[coordinate];
    const areas = new Float64Array(mesh.indices.length / 3);
    let totalArea = 0, shallowArea = 0;
    const cosine = Math.cos(angle * Math.PI / 180);
    for (let i = 0; i < mesh.indices.length; i += 3) {
      const f = face(mesh, i); totalArea += f.area; areas[i / 3] = totalArea;
      if (dot(f.normal, up) < -cosine && dot(f.center, up) > base + 0.05) shallowArea += f.area;
    }
    const samples = Math.min(sampleBudget, areas.length), span = Math.hypot(...bounds.max.map((n, i) => n - bounds.min[i])) + 2;
    let minChord: number | null = null, minLocation: number[] | null = null, missed = 0, cursor = 0;
    for (let sample = 0; sample < samples; sample++) {
      const target = totalArea * (sample + .5) / samples;
      while (cursor + 1 < areas.length && areas[cursor] < target) cursor++;
      const f = face(mesh, cursor * 3), direction = f.normal.map((n) => -n) as Vec3;
      const start = f.center.map((n, i) => n + direction[i] * 1e-5) as Vec3;
      const end = f.center.map((n, i) => n + direction[i] * span) as Vec3;
      const hit = solid.rayCast(start, end)[0];
      if (!hit || dot(hit.normal, direction) < .05) { missed++; continue; }
      const chord = Math.hypot(...hit.position.map((n, i) => n - f.center[i]));
      if (chord > 1e-5 && (minChord === null || chord < minChord)) { minChord = chord; minLocation = f.center; }
    }
    return { meshKey:meshFingerprint(mesh),buildAxis:axis,samples, missed, minChord, minLocation, shallowArea, totalArea, angle, powder: powderProbe(solid, mesh, powderTarget, powderBudget) };
  } finally { solid.delete(); }
}
