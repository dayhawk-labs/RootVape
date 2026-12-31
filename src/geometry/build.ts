import {threadCallout} from '../model/threadStandards';
import type { Manifold, ManifoldToplevel, Vec3 } from 'manifold-3d';
import { baseShoulderHeight, socketDiameter, inletTop, channelCenters, coreDimensions, geometryKey, headHandleEnabled, handleEnd, parseDesign, samplingPlan, type Design } from '../model/design';
import {interfaceSolid} from './interfaceSolid';
import { inspectMesh, weldMesh, zeroArea } from './mesh';
import { honeycombSolid } from './honeycomb';
import { pineconeSolid } from './pinecone';
import { stackedHoneycombSolid } from './stackedHoneycomb';
import { hasCoreSleeve, isSheetProfile, hasExternalSleeve } from '../model/coreProfiles';
import {vascularSolid} from './vascular';
import { biomimeticSolid } from './biomimetic';
import { fillSealedPockets } from './repair';
import {measureCore} from './coreMetrics';
import {closeBlindChannels} from './endChannels';
import type { GeometryResult, MeshData, PrintPart, Quality } from './types';

export function buildGeometry(api: ManifoldToplevel, input: Design, quality: Quality = 'preview'): GeometryResult {
  const start = performance.now(), d = parseDesign(input), M = api.Manifold;
  const arena: Manifold[] = [];
  const owned = new Set<Manifold>();
  const own = (m: Manifold) => { if (!owned.has(m)) { owned.add(m); arena.push(m); } return m; };
  const segments = quality === 'fine' ? 160 : 96;
  const cylinder = (h: number, low: number, high = low) => own(M.cylinder(h, low, high, segments));
  const shift = (m: Manifold, v: Vec3) => own(m.translate(v));
  const union = (items: Manifold[]) => own(M.union(items));
  const subtract = (a: Manifold, b: Manifold) => own(a.subtract(b));
  let coreID = -1, exportNormalization=0;
  const repairs: GeometryResult['repairs'] = [];
  const repair = (solid: Manifold, part: string) => {
    if (!d.core.closePockets) return solid;
    const result = fillSealedPockets(api, solid, own);
    if (result.filled) repairs.push({ part, filled: result.filled, addedVolume: result.addedVolume });
    return result.solid;
  };
  const meshOf = (m: Manifold): MeshData => {
    const mesh = m.getMesh(), p = new Float32Array(mesh.vertProperties.length / mesh.numProp * 3);
    for (let i = 0, j = 0; i < mesh.vertProperties.length; i += mesh.numProp, j += 3) p.set(mesh.vertProperties.subarray(i, i + 3), j);
    const result = weldMesh(p, new Uint32Array(mesh.triVerts));
    // The kernel exports Float32 positions. Vertices that coincide at that
    // precision can collapse an edge; omit only its zero-area triangles.
    // Keep the independent closed-edge check strict after this conversion.
    const indices: number[] = [], groups: NonNullable<MeshData['groups']> = [];
    mesh.runOriginalID.forEach((id, run) => {
      const start = indices.length;
      for (let i = mesh.runIndex[run]; i < mesh.runIndex[run + 1]; i += 3) {
        const a = result.indices[i], b = result.indices[i + 1], c = result.indices[i + 2];
        if (!zeroArea(result.positions,a,b,c)) indices.push(a, b, c);
      }
      if (indices.length > start) groups.push({ start, count: indices.length - start, materialIndex: id === coreID ? 1 : 0 });
    });
    result.indices = Uint32Array.from(indices); result.groups = groups;
    return result;
  };
  const printPart = (name: PrintPart['name'], solid: Manifold): PrintPart => {
    const pieces = solid.decompose(); pieces.forEach(own);
    const mesh = meshOf(solid);
    return { name, mesh, components: pieces.length, valid: solid.status() === 'NoError' && inspectMesh(mesh).valid && pieces.length === 1 };
  };
  try {
    const R = d.body.outerDiameter / 2, r = R - d.body.wall, L = d.body.length;
    const shoulderHeight = baseShoulderHeight(d);
    let shell = subtract(cylinder(L, R), shift(cylinder(L + 2, r), [0, 0, -1]));
    shell = union([shell,interfaceSolid(api,d.outlet,R,d.body.wall,shoulderHeight,segments,own)]);
    if (d.retention.kind === 'shoulder') {
      const z = d.retention.position === 'above-coil' ? L - .1 : L - d.retention.height;
      // Only the 0.1 mm joint overlap stays inside the coil zone. Its radius is
      // clipped to R below L so no stop shoulder steals contact length.
      let lip = subtract(shift(cylinder(d.retention.height + (d.retention.position === 'above-coil' ? .1 : 0), R + d.retention.width), [0, 0, z]), shift(cylinder(d.retention.height + 2, r), [0, 0, z - 1]));
      if (d.retention.position === 'above-coil') lip = subtract(lip, subtract(shift(cylinder(.2, R + d.retention.width + 1), [0, 0, L - .2]), shift(cylinder(.4, R), [0, 0, L - .3])));
      shell = union([shell, lip]);
    }
    if(d.topOutlet.enabled){const upper=interfaceSolid(api,d.topOutlet,R,d.body.wall,d.topOutlet.seatThickness,segments,own);shell=union([shell,shift(own(upper.rotate([180,0,0])),[0,0,inletTop(d)])]);}
    if (headHandleEnabled(d)) {
      const collar = d.handle.mount === 'collar', rim = d.handle.mount === 'rim', ear = d.handle.mount === 'ear';
      const mountR = rim ? R + Math.max(0.7, d.retention.kind === 'shoulder' ? d.retention.width : 0.7) : R;
      const ringBottom=collar&&handleEnd(d)==='bottom',ringBase=ringBottom?0:L;
      const z = collar ? ringBase+d.handle.rimHeight/2 : rim ? L + d.handle.rimHeight / 2 : ear ? L + d.handle.diameter / 2 + .5 : d.handle.axialPosition;
      if (collar) {
        let outer = cylinder(d.handle.rimHeight, R + (d.handle.prep!=='legacy'?d.handle.collarWidth:d.handle.projection));
        if(d.handle.prep==='supplier-tap'){
          // A flat land blended into the ring's outline, rather than a projecting cylindrical boss.
          const face = shift(own(M.cube([.2,d.handle.diameter,d.handle.rimHeight])),[R+d.handle.projection-.2,-d.handle.diameter/2,0]);
          outer=own(own(M.hull([outer,face])).rotate([0,0,d.handle.azimuth]));
        }
        const ring = subtract(shift(outer,[0,0,ringBase]),shift(cylinder(d.handle.rimHeight+2,r),[0,0,ringBase-1]));
        shell = union([shell, ring]);
      }
      if (rim) {
        const ring = subtract(shift(cylinder(d.handle.rimHeight + 0.1, mountR), [0, 0, L - 0.1]), shift(cylinder(d.handle.rimHeight + 2, r), [0, 0, L - 1]));
        shell = union([shell, ring]);
      }
      const a = d.handle.azimuth * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
      if (ear) {
        // A local plate leaves the inlet open. Below L its foot is clipped to
        // the original shell, preserving the full cylindrical coil zone.
        const plate = own(shift(own(M.cube([d.body.wall + .8, d.handle.diameter, d.handle.diameter + 1.2])), [r, -d.handle.diameter / 2, L - .2]).rotate([0, 0, d.handle.azimuth]));
        const upper = own(plate.intersect(shift(cylinder(d.handle.diameter + 2, R + d.handle.projection + d.handle.diameter), [0, 0, L])));
        const foot = own(plate.intersect(shift(cylinder(.4, R), [0, 0, L - .2])));
        shell = union([shell, upper, foot]);
      }
      const radial = (m: Manifold, distance: number) => shift(own(own(m.rotate([0, 90, 0])).rotate([0, 0, d.handle.azimuth])), [distance * ca, distance * sa, z]);
      const hole = radial(cylinder(d.handle.holeDepth + 0.2, d.handle.holeDiameter / 2), mountR + d.handle.projection - d.handle.holeDepth);
      if (!collar || d.handle.prep==='tap-ready') {
        const boss = radial(cylinder(d.handle.projection + 0.4, d.handle.diameter / 2), mountR - 0.4);
        shell = union([shell, boss]);
      }
      shell = subtract(shell, hole);
    }
    shell = own((d.assembly.mode === 'shell' || d.assembly.mode === 'separate' ? repair(shell, 'Shell') : shell).asOriginal());
    const { radius: coreR, height, start: z0, bottom: coreBottom, totalHeight } = coreDimensions(d);
    const pitch = d.assembly.mode === 'shell' ? 0 : samplingPlan(d, quality);
    let core: Manifold | null = null;
    if (d.assembly.mode !== 'shell') {
      // Clip the pattern inside its connecting sleeve, with positive overlap.
      // Coincident sleeve/pattern outer faces can become zero-width seams when
      // exported to Float32 even though the native solid is manifold.
      const mainClipR=coreR-(d.assembly.mode!=='fused'&&hasExternalSleeve(d.core.profile)?d.assembly.sleeveWall/2:0);
      let envelope = shift(cylinder(height, mainClipR), [0, 0, z0]);
      const extended = d.assembly.mode!=='core' && d.core.extensionDepth > 0, neckR = d.core.extensionDiameter / 2;
      if (extended) envelope = union([envelope, shift(cylinder(z0 - coreBottom + .2, neckR-(hasCoreSleeve(d.core.profile)?Math.min(.8,neckR/3)/2:0)), [0, 0, coreBottom])]);
      if (isSheetProfile(d.core.profile)) {
        const k = 2 * Math.PI / d.core.cellSize;
        core = own(M.levelSet(([x, y, z]: Vec3) => {
          // Short straight terminations avoid grazing, knife-edge sheet cuts at the end planes.
          const endBand=Math.min(2,totalHeight/5),zz=d.core.patternVersion==='revised'?Math.max(coreBottom+endBand,Math.min(coreBottom+totalHeight-endBand,z)):z;
          const sx=Math.sin(k*x),sy=Math.sin(k*y),sz=Math.sin(k*zz),cx=Math.cos(k*x),cy=Math.cos(k*y),cz=Math.cos(k*zz);
          const g = d.core.profile === 'diamond' ? sx*sy*sz+sx*cy*cz+cx*sy*cz+cx*cy*sz : sx*cy+sy*cz+sz*cx;
          return (d.core.density - Math.abs(g)) / (3 * k);
        }, { min: [-coreR - 2 * pitch, -coreR - 2 * pitch, coreBottom - 2 * pitch], max: [coreR + 2 * pitch, coreR + 2 * pitch, z0 + height + 2 * pitch] }, pitch, 0, -1));
        core = own(core.intersect(envelope));
        if(d.core.patternVersion==='revised'&&d.core.twist!==0){
          // Warp a closed sheet mesh instead of resampling a highly twisted
          // implicit field, which can lose thin branches between grid points.
          const band=Math.min(2,totalHeight/5),span=totalHeight-2*band;
          const edge=Math.min(quality==='fine'?.8:1.3,Math.max(.35,span*6/Math.abs(d.core.twist)));
          core=own(core.refineToLength(edge));
          if(core.numTri()>600000)throw Error('This twist needs too many mesh faces for interactive generation. Reduce twist, core length or diameter.');
          core=own(core.warp(p=>{const a=d.core.twist*Math.PI/180*Math.max(0,Math.min(1,(p[2]-coreBottom-band)/span)),x=p[0],y=p[1];p[0]=x*Math.cos(a)-y*Math.sin(a);p[1]=x*Math.sin(a)+y*Math.cos(a);}));
        }
      } else if (d.core.profile !== 'channels') {
        core = d.core.profile === 'pinecone' ? pineconeSolid(api,d,quality==='fine',own) : d.core.profile === 'stacked-honeycomb' ? stackedHoneycombSolid(api,d,quality==='fine',own) : d.core.profile === 'honeycomb' ? honeycombSolid(api,d,quality==='fine',own) : d.core.profile==='vascular'&&d.core.patternVersion==='revised'?vascularSolid(api,d,quality==='fine',own):biomimeticSolid(api, d, quality === 'fine', own);
        core = own(core.intersect(envelope));
      } else {
        core = envelope;
        const holes = channelCenters(d).map(({ x, y, radius }) => shift(cylinder(totalHeight + 2, radius), [x, y, coreBottom - 1]));
        core = subtract(core, union(holes));
      }
      if ((d.assembly.mode !== 'fused' && hasExternalSleeve(d.core.profile) || d.assembly.mode==='fused'&&d.core.profile==='pinecone'&&d.core.patternVersion==='revised'&&d.core.pineconeDetail==='fine') && d.assembly.sleeveWall>0) {
        const sleeve = subtract(shift(cylinder(height, coreR), [0, 0, z0]), shift(cylinder(height + 2, coreR - d.assembly.sleeveWall), [0, 0, z0 - 1]));
        core = own(union([core, sleeve]).simplify(0.0001));
      }
      if (extended && hasCoreSleeve(d.core.profile) && d.assembly.sleeveWall>0) {
        // The neck sleeve joins lattice fragments clipped by the narrower stem.
        // Keep its top inside the main core so it cannot remain a loose tube.
        const wall = Math.min(d.assembly.sleeveWall, neckR / 3);
        const sleeve = subtract(shift(cylinder(z0 - coreBottom + .4, neckR), [0, 0, coreBottom]), shift(cylinder(z0 - coreBottom + 2.4, neckR - wall), [0, 0, coreBottom - 1]));
        core = own(union([core, sleeve]).simplify(0.0001));
      }
      if(d.core.profile==='stacked-honeycomb'&&d.core.closePockets){
        const domain=shift(cylinder(height,coreR),[0,0,z0]);
        const closed=closeBlindChannels(api,core,domain,z0,z0+height,own);core=own(closed.solid.simplify(.0001));
        if(closed.filled)repairs.push({part:'Core edge channels',kind:'blind-channel',filled:closed.filled,addedVolume:closed.addedVolume});
      }
      if (core.isEmpty() || core.status() !== 'NoError') throw new Error('Core generation failed. Try a larger pattern scale or adjust the feature size or density.');
      core = own((d.assembly.mode === 'fused' ? core : repair(core, 'Core')).asOriginal());
      coreID=core.originalID();
      // Preserve the original material ID while simplifying. Calling asOriginal
      // again after this operation can recreate the tiny coplanar edges that
      // collapse during Float32 conversion.
      if(d.assembly.mode!=='fused') {
        core=own(core.simplify(.0001));
        if(!inspectMesh(meshOf(core)).valid) {
          const candidate=own(core.simplify(.001));
          if(inspectMesh(meshOf(candidate)).valid){core=candidate;exportNormalization=.001;}
        }
      }
    }
    const fused = d.assembly.mode === 'fused';
    const selected = d.assembly.mode === 'core' ? [core!] : d.assembly.mode === 'shell' ? [shell] : [shell, core!];
    const combined = selected.length === 1 ? selected[0] : union(selected);
    const prepared=combined;
    const normalizeFused=['pinecone','stacked-honeycomb'].includes(d.core.profile)||(d.core.patternVersion==='revised'&&['gyroid','diamond','vascular'].includes(d.core.profile));
    const repaired = fused ? repair(prepared, 'Fused head') : prepared;
    let solid = fused && ['pinecone','stacked-honeycomb'].includes(d.core.profile) ? own(repaired.simplify(.0001)) : repaired;
    if(fused&&normalizeFused&&!inspectMesh(meshOf(solid)).valid){
      for(const tolerance of [.0001,.001]){
        const candidate=own(solid.simplify(tolerance));
        if(inspectMesh(meshOf(candidate)).valid){solid=candidate;break;}
      }
    }
    const printParts: PrintPart[] = fused ? [printPart('Fused head', solid)] : selected.map((part) => printPart(part === core ? 'Core' : 'Shell', part));
    const mesh = fused ? printParts[0].mesh : meshOf(solid), check = inspectMesh(mesh);
    const section = meshOf(own(own(solid.trimByPlane([0, 1, 0], 0)).simplify(.0001)));
    // Mark only the new planar metal faces. Air passages remain holes in the cap.
    const sourceGroups = section.groups ?? [], capGroups: NonNullable<MeshData['groups']> = [];
    let source = 0;
    for (let i = 0; i < section.indices.length; i += 3) {
      while (source + 1 < sourceGroups.length && i >= sourceGroups[source].start + sourceGroups[source].count) source++;
      const cap = [0, 1, 2].every((j) => Math.abs(section.positions[section.indices[i + j] * 3 + 1]) < 1e-5);
      const materialIndex = cap ? 2 : sourceGroups[source]?.materialIndex ?? 0, previous = capGroups.at(-1);
      if (previous?.materialIndex === materialIndex) previous.count += 3;
      else capGroups.push({ start: i, count: 3, materialIndex });
    }
    section.groups = capGroups;
    const valid = check.valid && printParts.every((part) => part.valid);
    const parts: GeometryResult['parts'] = [];
    let coreMetrics:GeometryResult['coreMetrics']=null,airflowSurface:MeshData|undefined;
    if (d.assembly.mode !== 'core') parts.push({ name: 'Shell', mesh: fused ? meshOf(shell) : printParts.find((p) => p.name === 'Shell')!.mesh });
    if (core) {
      // Core-only inspection of a fused head ends at the shell ID. Assembly/cutaway
      // render the union surface once, with source materials carried through CSG.
      let inspectionCore=core;
      if(fused&&repairs.some(p=>p.addedVolume>0)){
        // Repair metal in a shoulder or plenum belongs to the housing, not to
        // an outlet stem wider than the core the user actually requested.
        let mediaDomain=shift(cylinder(height,r),[0,0,z0]);
        if(d.core.extensionDepth>0)mediaDomain=union([mediaDomain,shift(cylinder(z0-coreBottom,d.core.extensionDiameter/2),[0,0,coreBottom])]);
        inspectionCore=union([core,own(subtract(solid,combined).intersect(mediaDomain))]);
      }
      const visible = fused ? own(inspectionCore.intersect(shift(cylinder(totalHeight, r), [0, 0, coreBottom]))) : core;
      // A derived inspection cut can collapse edges at Float32 precision.
      // Keep the exact display mesh when valid; otherwise accept only an
      // independently checked native candidate, bounded to one micron. The
      // printed bodies and native metric solids are not replaced by this mesh.
      let coreDisplay=fused?meshOf(visible):printParts.find(p=>p.name==='Core')!.mesh;
      if(fused&&!inspectMesh(coreDisplay).valid){
        const original=own(visible.asOriginal());
        for(const tolerance of [.0001,.001]){
          const candidate=meshOf(own(original.simplify(tolerance)));
          if(inspectMesh(candidate).valid){coreDisplay=candidate;break;}
        }
      }
      parts.push({ name: 'Core', mesh:coreDisplay });
      let metricEnvelope=shift(cylinder(height,fused?r:coreR),[0,0,z0]);
      if(d.core.extensionDepth>0)metricEnvelope=union([metricEnvelope,shift(cylinder(z0-coreBottom,d.core.extensionDiameter/2),[0,0,coreBottom])]);
      // Intersect only for exposed-area attribution. The extended cylinder
      // avoids coplanar end caps; new radial cut faces are not core-owned.
      // Shared inlet metal over the shell is excluded without changing print CAD.
      const exposedMesh=fused?meshOf(own(solid.intersect(shift(cylinder(totalHeight+2,r),[0,0,coreBottom-1])))):mesh;
      coreMetrics=measureCore(visible,metricEnvelope,exposedMesh,coreBottom,totalHeight);airflowSurface=exposedMesh;
    }
    const notes = ['Experimental geometry; mating dimensions have not been fit tested.', (isSheetProfile(d.core.profile)||d.core.profile==='channels') ? 'Core density is an implicit threshold, not a verified wall thickness.' : 'Organic feature size is a construction dimension, not a verified global minimum wall.'];
    if(d.assembly.mode!=='core'&&d.topOutlet.enabled)notes.push('Top connection: '+d.topOutlet.kind+', mating diameter '+d.topOutlet.diameter+' mm'+(d.topOutlet.kind==='diffuser'?', socket ID '+socketDiameter(d.topOutlet)+' mm including '+d.topOutlet.clearance+' mm allowance':'')+'; engagement '+d.topOutlet.length+' mm; seating shoulder '+d.topOutlet.seatThickness+' mm and clear upper plenum '+d.topOutlet.plenum+' mm. Top and bottom can serve as the bowl end when the head is reversed; flow and fit require review.');
    if(d.assembly.mode!=='core')notes.push('Outlet plenum: ' + d.core.outletGap + ' mm clear height above the base shoulder. Outer channels discharge sideways through this space toward the central bore; whole-head pressure drop is not evaluated.');
    if(exportNormalization)notes.push('Native export normalization limited surface movement to '+exportNormalization+' mm to avoid Float32-collapsed edges. The resulting print mesh still passes independent closed-edge checks.');
    if(d.assembly.mode==='core')notes.push('Retrofit insert sized directly from receiving housing ID minus diametral clearance, and core length. Coil, handle, outlet plenum and outlet-extension settings do not shape this standalone insert.');
    if(d.core.profile==='stacked-honeycomb'&&d.core.layerMode==='spaced'&&d.assembly.mode!=='fused'&&d.assembly.sleeveWall===0)notes.push('Sleeveless honeycomb grids are joined by three full-height radial rails. Small isolated peripheral strut tips are omitted before extrusion. Horizontal layer undersides need support/removal review.');
    if (d.core.extensionDepth > 0 && !['shell','core'].includes(d.assembly.mode)) notes.push('Experimental core extension: Ø' + d.core.extensionDiameter + ' mm into the outlet, ending ' + (d.outlet.length-d.core.extensionDepth).toFixed(2) + ' mm above its tip. Cleaning, bypass flow, pressure drop and retention are unverified.');
    if (!fused) notes.push('Separate core is not mechanically captured. Provide and verify retention at both ends in the receiving housing; the coil shoulder and handle ring do not retain the core.');
    if (headHandleEnabled(d) && d.assembly.mode !== 'core') notes.push('Handle hole is an unthreaded pilot for '+threadCallout(d.handle)+'. '+(d.handle.prep==='tap-ready'?'Drill and tap after printing using the exported machining plan.':d.handle.prep==='supplier-tap'?'Supplier-finished blind thread. Nominal pre-tap bore; no breakthrough into the air bore. See the exported machining specification.':'Legacy pilot; drilling stock and blind-hole allowances are unplanned.'));
    if (headHandleEnabled(d) && d.handle.mount === 'collar' && d.assembly.mode !== 'core') notes.push('Handle pilot is contained within the '+handleEnd(d)+' mounting collar, outside the usable coil zone.');
    if (headHandleEnabled(d) && d.handle.mount === 'ear' && d.assembly.mode !== 'core') notes.push('External handle lug leaves the central inlet open. Its load capacity, support removal and hot handling require physical evaluation.');
    if (d.core.closePockets) notes.push('Automatic enclosed-pocket filling is enabled. ' + repairs.filter(r=>r.kind!=='blind-channel').reduce((n,r)=>n+r.filled,0) + ' closed cavity boundary shells filled. This does not widen open bottlenecks.');
    if(d.core.profile==='stacked-honeycomb')notes.push('Edge-channel closure '+(d.core.closePockets?'enabled: '+repairs.filter(r=>r.kind==='blind-channel').reduce((n,r)=>n+r.filled,0)+' one-ended/enclosed main-core air regions filled with metal.':'disabled. Perimeter cells may end blindly.')+' This exact region check does not establish a usable-width air route or pressure drop.');
    if (!valid) notes.push('A print part has detached or invalid metal regions. Adjust cell size or density before export.');
    return {
      geometryKey: geometryKey(d),
      parts, printParts, mesh, section, repairs, coreMetrics,airflowSurface,
      stats: { triangles: mesh.indices.length / 3, volume: solid.volume(), surfaceArea: solid.surfaceArea(), components: printParts.reduce((n, p) => n + p.components, 0), elapsedMs: performance.now() - start, bounds: check.bounds, quality, samplePitch: pitch, boundaryEdges: check.boundaryEdges, valid }, notes,
    };
  } finally {
    for (let i = arena.length - 1; i >= 0; i--) arena[i].delete();
  }
}
