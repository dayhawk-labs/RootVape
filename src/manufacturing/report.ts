import {handlePlan,handlePlanText} from './handlePlan';
import type { ManifoldToplevel, Vec3 } from 'manifold-3d';
import { baseShoulderHeight, channelCenters, coreDimensions, headHandleEnabled, handleEnd, coreTop, headTop, socketDiameter, designKey, type Design } from '../model/design';
import { profileName, isSheetProfile, isFinProfile, hasCoreSleeve } from '../model/coreProfiles';
import { honeycombLayout } from '../geometry/honeycomb';
import {stackedLayout} from '../geometry/stackedHoneycomb';
import { coilFit } from '../model/coil';
import type { GeometryResult, PrintPart } from '../geometry/types';
import { processProfile, type ProcessProfile } from './profiles';
import { meshBounds, probePart, probeRoutes, type ProbeResult, type RouteResult } from './probe';
import {requireCurrentGeometry,resultFingerprint} from '../geometry/identity';
import {assessmentContext,type AssessmentContext} from './assessment';
import {coldFit} from './fit';
import {screeningSummary} from './screeningSummary';
import {CHECK_LABELS,explainCheck} from './guidance';

export type CheckStatus = 'pass' | 'warning' | 'unverified';
export interface RawCheck { id: string; title: string; status: CheckStatus; detail: string }
export interface ManufacturingCheck extends RawCheck {
  summary: string;
  action: string;
  method: 'geometry' | 'dimensions' | 'sampled' | 'manual';
  reviewSection?: 'body' | 'core' | 'outlet' | 'handle';
}
export interface ManufacturingReport {
  version: 2;
  recipeKey: string;
  meshKey: string;
  quality: GeometryResult['stats']['quality'];
  profile: ProcessProfile;
  settings: Design['manufacturing'];
  counts: Record<CheckStatus, number>;
  checks: ManufacturingCheck[];
  parts: { name: PrintPart['name']; checks: ManufacturingCheck[]; evidence?: ProbeResult }[];
  repairs: GeometryResult['repairs'];
  limitations: string[];
  channelRoutes?: RouteResult;
}
const mm = (n: number) => n.toFixed(3) + ' mm';
const check = (id: string, title: string, status: CheckStatus, detail: string): RawCheck => ({ id, title, status, detail });

/** Accidental-staleness guard, not a cryptographic signature. Includes every exported vertex/triangle. */
export const meshKey=resultFingerprint;
function featureCheck(profile: ProcessProfile, id: string, title: string, value: number) {
  if (profile.minFeature === undefined) return check(id, title, 'unverified', 'Nominal ' + mm(value) + '. Select a supplier profile for a published comparison.');
  const meets = profile.strictMinimum ? value > profile.minFeature : value >= profile.minFeature;
  return check(id, title, meets ? 'pass' : 'warning', 'Nominal ' + mm(value) + '; ' + profile.thresholdKind + ' ' + (profile.strictMinimum ? '> ' : '≥ ') + mm(profile.minFeature) + '. This compares a construction dimension only; local junctions and the full wall minimum are not verified.');
}
function nominalChecks(d: Design, part: PrintPart, profile: ProcessProfile) {
  const checks: RawCheck[] = [];
  if (part.name !== 'Core') {
    checks.push(featureCheck(profile, 'shell-wall', 'Nominal shell wall', d.body.wall));
    if(d.topOutlet.enabled){checks.push(featureCheck(profile,'top-seat','Top seating shoulder thickness',d.topOutlet.seatThickness));checks.push(featureCheck(profile,'top-wall','Top connection wall',d.topOutlet.kind==='injector'?(d.topOutlet.tipDiameter-d.topOutlet.boreDiameter)/2:d.body.wall));}
    checks.push(featureCheck(profile, 'base-web', 'Nominal base shoulder thickness', baseShoulderHeight(d)));
    if(d.outlet.kind==='diffuser')checks.push(featureCheck(profile,'socket-seat','Bottom diffuser seating width',(socketDiameter(d.outlet)-d.outlet.boreDiameter)/2));
    if(d.topOutlet.enabled&&d.topOutlet.kind==='diffuser')checks.push(featureCheck(profile,'top-seat-width','Top diffuser seating width',(socketDiameter(d.topOutlet)-d.topOutlet.boreDiameter)/2));
    if (d.outlet.kind === 'injector') checks.push(featureCheck(profile, 'outlet-wall', 'Nominal injector tip wall', (d.outlet.tipDiameter - d.outlet.boreDiameter) / 2));
    if (d.retention.kind === 'shoulder') checks.push(featureCheck(profile, 'coil-lip', 'Coil shoulder height', d.retention.height));
    if (headHandleEnabled(d)) {
      if (d.handle.mount === 'collar') {
        checks.push(featureCheck(profile, 'collar-backing', 'Nominal blind-pilot backing', d.body.wall + d.handle.projection - d.handle.holeDepth));
        checks.push(featureCheck(profile, 'collar-thread', 'Collar ligament above/below finished thread', (d.handle.rimHeight - d.handle.threadMajor) / 2));
      } else checks.push(featureCheck(profile, 'boss-wall', 'Nominal boss wall around finished thread', (d.handle.diameter - Math.max(d.handle.holeDiameter,d.handle.threadMajor)) / 2));
      if(d.handle.prep!=='legacy'){const plan=handlePlan(d);checks.push(featureCheck(profile,'tap-pad','Local pad around finished thread',(d.handle.diameter-d.handle.threadMajor)/2));checks.push(check('tap-plan','Blind thread dimensions and stock',plan.issues.length?'warning':'pass',handlePlanText(d)));}
    }
    if (profile.thinWallRatio && d.body.wall < 1) checks.push(check('wall-ratio', 'Thin shell aspect ratio', d.body.length / d.body.wall < profile.thinWallRatio ? 'pass' : 'warning', 'Body length / wall = ' + (d.body.length / d.body.wall).toFixed(1) + '; guide recommends < ' + profile.thinWallRatio + ' for walls below 1 mm. Other thin features need review.'));
  }
  if (part.name !== 'Shell') {
    if(isFinProfile(d.core.profile)&&d.core.hubDiameter>0)checks.push(featureCheck(profile,'hub-wall','Central hub radial wall',(d.core.hubDiameter-d.core.boreDiameter)/2));
    if(isFinProfile(d.core.profile)&&d.core.boreDiameter>0)checks.push(check('center-bore','Center-hole powder access',d.core.boreDiameter>=d.manufacturing.powderTarget?'pass':'warning','Center bore '+mm(d.core.boreDiameter)+'; powder-route target '+mm(d.manufacturing.powderTarget)+'. Zero bore fills the center and removes this narrow passage. Surrounding passages still need scanning.'));
  if (d.core.extensionDepth > 0 && d.assembly.mode!=='core' && hasCoreSleeve(d.core.profile) && d.assembly.sleeveWall>0) checks.push(featureCheck(profile, 'neck-sleeve', 'Nominal extension sleeve', Math.min(d.assembly.sleeveWall, d.core.extensionDiameter / 6)));
    if (d.core.extensionDepth > 0 && d.core.profile === 'channels') checks.push(check('neck-web', 'Extension channel webs / clipped edges', 'unverified', 'Straight channels retain their positions through the smaller stem. Peripheral channels can open at its sides; local webs and edge fragments require inspection and sampled thickness checks.'));
    if (d.assembly.mode !== 'fused' && hasCoreSleeve(d.core.profile) && d.assembly.sleeveWall>0) checks.push(featureCheck(profile, 'sleeve-wall', 'Nominal perimeter sleeve', d.assembly.sleeveWall));
    if (isSheetProfile(d.core.profile)) {
      checks.push(check(d.core.profile+'-wall', profileName(d.core.profile)+' wall thickness', 'unverified', 'Cell size and density are implicit field parameters. Neither is a guaranteed minimum wall thickness.'));
    } else if (d.core.profile === 'honeycomb') {
      const windows=honeycombLayout(d).windows;
      checks.push(featureCheck(profile,'honeycomb-wall','Nominal hex cell wall',d.core.featureSize));
      checks.push(check('honeycomb-windows','Staggered lateral windows',windows.length?'unverified':'pass',windows.length+' nominal window cutters, '+(windows[0]?.diameter??0).toFixed(2)+' mm diameter; cell twist '+d.core.twist+'°. Windows connect neighboring cells where they intersect walls. Clipping, finite clearance, powder removal and pressure drop need evaluation.'));
    } else if (d.core.profile === 'stacked-honeycomb') {
      const layers=stackedLayout(d);
      checks.push(featureCheck(profile,'stacked-wall','Nominal hex wall',d.core.featureSize));
      checks.push(featureCheck(profile,'stacked-layer','Constructed honeycomb layer thickness',Math.min(...layers.map(l=>l.thickness))));
      const gap=layers[0]?.gapAfter??0;
      checks.push(check('stacked-gap','Honeycomb layer spacing',d.core.layerMode==='joined'||gap>=d.manufacturing.powderTarget?'pass':'warning',d.core.layerMode==='joined'?'Adjoining layers: zero axial gap. No inter-layer chamber is constructed. Overlapping cell openings need route and clearance scans.':gap.toFixed(3)+' mm axial gap; target '+d.manufacturing.powderTarget+' mm. Cell intersections and edge routes still need mesh checks.'));
      checks.push(check('stacked-flow','Offset honeycomb layers','unverified',layers.length+(d.core.layerMode==='joined'?' adjoining':' spaced')+' flat layers, alternating offset '+(d.core.cellSize/Math.sqrt(3)*d.core.variation).toFixed(2)+' mm. '+(d.core.layerMode==='joined'?'Neighboring openings overlap at each interface. Offset walls intercept parts of the preceding cell opening; finite-width assembled through-flow remains unverified.':'Air leaves a cell and redistributes in the open layer gap.')+' Undersides require support/removal review. Impingement and pressure drop are not measured.'));
    } else if (d.core.profile === 'pinecone') {
      checks.push(featureCheck(profile,'pinecone-scale','Nominal louver scale thickness',d.core.featureSize));
      if(d.core.patternVersion==='revised'){
        const {totalHeight}=coreDimensions(d),rows=Math.max(2,Math.floor(totalHeight/d.core.layerHeight)),gap=totalHeight/rows-d.core.featureSize-.7*d.core.variation;
        checks.push(check('pinecone-slot','Width between petals',d.core.minPassage>=d.manufacturing.powderTarget?'pass':'warning','Round-ended slots are '+mm(d.core.minPassage)+' wide; target '+mm(d.manufacturing.powderTarget)+'. Increase Minimum louver opening if too small. The mesh scan still checks the complete route.'));
        checks.push(check('pinecone-gap','Space between petal rows',gap>=d.manufacturing.powderTarget?'pass':'warning','Conservative constructed row gap '+mm(gap)+'; target '+mm(d.manufacturing.powderTarget)+'. Increase layer pitch, thin the petals or reduce petal cupping if too small. This does not prove powder removal.'));
      }
      checks.push(check('pinecone-flow','Staggered scale passages','unverified',(d.core.patternVersion==='revised'?'Broad petals alternate their cupping direction, with staggered openings at ':'Legacy flared scales at ')+d.core.layerHeight+' mm pitch. Clipped tips, support access, finite passage clearance and through-flow distribution require evaluation.'));
    } else if (d.core.profile === 'channels') {
      const centers = channelCenters(d), { radius } = coreDimensions(d);
      let web = Math.min(...centers.map((c) => radius - Math.hypot(c.x, c.y) - c.radius));
      for (let i = 0; i < centers.length; i++) for (let j = i + 1; j < centers.length; j++) web = Math.min(web, Math.hypot(centers[i].x - centers[j].x, centers[i].y - centers[j].y) - centers[i].radius - centers[j].radius);
      checks.push(featureCheck(profile, 'channel-web', 'Nominal channel webs / perimeter', web));
    } else {
      checks.push(featureCheck(profile, 'profile-feature', 'Nominal fin / vein thickness', d.core.featureSize * (d.core.profile === 'lamella' ? 1 : d.core.profile === 'coral' ? .4 : d.core.patternVersion==='revised'?1:.85)));
      checks.push(check('fin-flow','Open fin passages','unverified',(d.core.profile==='vascular'&&d.core.patternVersion==='revised'?'Four rounded veins meet at each 3D junction and reconnect to neighboring junctions. ':'Fin outlines leave open gaps. ')+'The hub and bore are independently adjustable. Total axial twist '+d.core.twist+'°. Finite-width route clearance, deposits and pressure drop are not qualified.'));
    }
  }
  return checks;
}
export function assessManufacturing(d: Design, result: GeometryResult, probes?: ProbeResult[], channelRoutes?: RouteResult, context?:AssessmentContext): ManufacturingReport {
  requireCurrentGeometry(d,result);
  if (probes && probes.length !== result.printParts.length) throw new Error('Manufacturing evidence must match every print part.');
  const profile = processProfile(d.manufacturing.profile), settings = { ...d.manufacturing };
  const ctx=context??assessmentContext(result);
  if(ctx.result!==result)throw Error('The cached check context belongs to another model. Rebuild the report.');
  if(probes?.some((p,i)=>p.meshKey!==ctx.partKeys[i]||p.buildAxis!==settings.buildAxis||p.angle!==(profile.supportAngle??settings.supportAngle)||p.powder.target!==settings.powderTarget))throw Error('These scan results belong to different geometry or print settings. Run mesh checks again.');
  if(channelRoutes&&channelRoutes.meshKey!==ctx.assemblyKey)throw Error('These air-route results belong to another model. Run mesh checks again.');
  const checks: RawCheck[] = [check('review', 'Supplier review', 'unverified', 'Published limits are screening references. Quote acceptance, material/process choice, internal surface cleaning and final inspection require supplier review.'),check('material','Material and finished airpath','unverified','Supplier material names and printing guidelines do not establish suitability of a finished part for heated-air use. Alloy/process records, loose-powder/support removal, finishing and physical evaluation are still required.')];
  const sealed=result.repairs.filter(r=>r.kind!=='blind-channel');
  const filled = sealed.reduce((n,r)=>n+r.filled,0), added = sealed.reduce((n,r)=>n+r.addedVolume,0);
  checks.push(check('pocket-repair', 'Automatic enclosed-pocket filling', d.core.closePockets ? 'pass' : 'unverified', d.core.closePockets ? filled + ' exact closed cavity boundary shells filled; ' + added.toFixed(3) + ' mm³ metal added. Open passages are preserved. Narrow open routes and sub-resolution raster findings still require review.' : 'Disabled for this recipe. Enable automatic filling to turn fully enclosed voids into metal. This changes the generated and exported geometry.'));
  if(d.core.profile==='stacked-honeycomb'&&d.assembly.mode!=='shell'){
    const closed=result.repairs.filter(r=>r.kind==='blind-channel');
    checks.push(check('edge-channels','One-ended edge cells',d.core.closePockets?'pass':'unverified',d.core.closePockets?closed.reduce((n,r)=>n+r.filled,0)+' exact main-core air regions filled; '+closed.reduce((n,r)=>n+r.addedVolume,0).toFixed(3)+' mm³ metal added. Retained construction regions meet both axial mouths. The housing can clip routes further; assembled through-flow, usable width and cleaning remain unverified.':'Closure disabled. Main-core perimeter cells may open at only one end.'));
  }
  if (d.assembly.mode !== 'core') {
    const coil = coilFit(d);
    checks.push(check('coil-zone', 'Coil fit and installation', coil.errors.length ? 'warning' : !coil.envelopeVerified ? 'unverified' : 'pass', ['Coil shape '+d.heating.form+'; coil ID ' + mm(d.heating.coilDiameter) + '; heated length ' + mm(d.heating.coilHeight) + '; usable body span ' + mm(coil.availableLength) + '; route ' + coil.entry + ' with envelope Ø' + mm(coil.insertionDiameter) + '.', ...coil.errors, ...coil.notes].join(' ')));
    if (headHandleEnabled(d)&&d.handle.prep==='supplier-tap') checks.push(check('supplier-thread','Supplier acceptance of blind thread','unverified','Compact nominal pre-tap bore. The supplier must confirm actual bore finish, tooling/runout, full thread depth and no breakthrough into the air bore. The app does not qualify direct tapping of a rough print.'));
    if (headHandleEnabled(d)) checks.push(check('handle-strength', 'Handle attachment and inlet access', 'unverified', d.handle.mount === 'collar' ? 'Pilot hole is in the '+handleEnd(d)+' mounting collar, outside the usable coil zone. Thread machining, strength and hot handling require evaluation.' : d.handle.mount === 'ear' ? 'Legacy external tab. Strength, support removal and hot handling require physical evaluation.' : d.handle.mount === 'rim' ? 'The full edge ring creates a recessed inlet above the core. Review debris/cleaning access and whether this extra height is needed.' : 'Custom sidewall mounting requires coil clearance and mechanical evaluation.'));
  }
    if(d.topOutlet.enabled&&d.assembly.mode!=='core')checks.push(check('top-plenum','Top connection airflow space',d.topOutlet.plenum<d.manufacturing.powderTarget?'warning':'unverified','Clear upper space '+mm(d.topOutlet.plenum)+'; top seat '+mm(d.topOutlet.seatThickness)+'. The top '+d.topOutlet.kind+' connects to the core through this space. Finite-width flow, bowl seating and cleaning need review.'));
  if (d.core.extensionDepth > 0 && !['shell','core'].includes(d.assembly.mode)) checks.push(check('outlet-extension', 'Core extension inside outlet', 'warning', 'Core Ø' + mm(d.core.extensionDiameter) + ' extends ' + mm(d.core.extensionDepth) + ' below the body base, ending ' + mm(d.outlet.length-d.core.extensionDepth) + ' above the outlet tip. Minimum nominal radial clearance inside the head bore is ' + mm((d.outlet.boreDiameter - d.core.extensionDiameter) / 2) + '. The bowl interior and herb bed are not modeled. Verify collision, cleaning, bypass flow, pressure drop, hot removal and retention before physical use.'));
  if(result.coreMetrics){const minArea=Math.min(...result.coreMetrics.slices.map(s=>s.openArea));checks.push(check('open-sections','Air openings across sampled core slices',minArea>.01?'pass':'warning','Smallest sampled open section '+minArea.toFixed(3)+' mm². Nonzero area at sampled heights does not prove that passages join, or that a finite-width route can be cleaned.'));}
  if (result.stats.quality === 'preview') checks.push(check('preview', 'Preview mesh', 'unverified', 'These results describe fast preview geometry. Export regenerates and checks the detailed mesh.'));
  if (d.assembly.mode === 'core' || d.assembly.mode === 'shell') checks.push(check('airpath', 'Inlet-to-bowl connection', 'unverified', 'A standalone part cannot establish an assembled inlet-to-bowl path. Verify the receiving housing, core position and outlet geometry.'));
  else {
    checks.push(check('plenum', 'Outlet plenum and cleaning access', d.core.outletGap < d.manufacturing.powderTarget ? 'warning' : 'unverified', 'Clear axial height ' + mm(d.core.outletGap) + ' beneath the core. Outer openings feed sideways above the shoulder into the bowl bore. ' + (d.core.outletGap < d.manufacturing.powderTarget ? 'This is smaller than the selected powder-route diameter target. ' : '') + 'This chamber is not a retention feature. Cleaning access, deposits and pressure drop require evaluation.'));
    if (d.core.profile === 'channels') checks.push(check('airpath', 'Straight-channel routes to bowl', channelRoutes ? channelRoutes.tested > 0 && channelRoutes.connected === channelRoutes.tested ? 'pass' : 'warning' : 'unverified', channelRoutes ? channelRoutes.connected + ' / ' + channelRoutes.tested + ' channel centerline paths clear: '+(d.topOutlet.enabled?'from the top connection and upper plenum, ':'')+'down each channel, through the lower plenum and bottom bore.' + (channelRoutes.blockedIndices.length ? ' Blocked channel indices: ' + channelRoutes.blockedIndices.join(', ') + '.' : '') + ' This checks zero-width polylines on the assembled mesh, not flow balance, usable passage width or pressure drop.' : 'Run mesh checks to trace every channel through the outlet plenum to the bowl bore. Seeing an opening from above is not sufficient.'));
    else checks.push(check('airpath', profileName(d.core.profile) + ' inlet-to-bowl connection', 'unverified', (d.topOutlet.enabled?'The top and bottom connections each meet a plenum beside the core. ':'The outlet plenum connects to the central bore. ')+'The profile construction provides passages, but every generated branch has not been verified at a finite usable width through the assembled mesh. Powder connectivity to any exterior surface is not a through-flow check.'));
  }
  if (d.assembly.mode !== 'fused') checks.push(check('retention', 'Independent core retention', 'warning', 'No core capture is generated. Provide and verify retention at both ends in the receiving housing, including retrofit and shell-only assemblies.'));
  if (d.assembly.mode === 'core' || d.assembly.mode === 'separate') {
    const fit=coldFit(d,profile),tolerance=fit.core,housing=fit.housing;
    if (tolerance === null || housing === null) checks.push(check('fit', 'Cold diametral fit allowance', 'unverified', 'No published dimensional tolerance is set. Clearance is ' + mm(d.assembly.clearance) + '. Check both mating diameters.'));
    else {
      const margin = fit.margin!;
      checks.push(check('fit', 'Cold diametral fit allowance', margin > 0 ? 'pass' : 'warning', 'Clearance ' + mm(d.assembly.clearance) + ' minus worst-case diameter allowances (' + mm(tolerance) + ' core + ' + mm(housing) + (d.assembly.mode === 'core' ? ' user-specified existing housing' : ' printed housing') + ') = ' + mm(margin) + '. ' + (margin <= 0 ? 'Interference or a zero-clearance fit is possible. ' : '') + 'Assumes unmachined parts at room temperature; hot fit, roughness and ovality remain unverified. Sideways screening uses the larger XY/Z allowance.'));
    }
  }
  const parts = result.printParts.map((part, index) => {
    const bounds = meshBounds(part.mesh), size = bounds.max.map((n, i) => n - bounds.min[i]);
    const dimensions = settings.buildAxis.endsWith('X') ? [size[1], size[2], size[0]] : settings.buildAxis.endsWith('Y') ? [size[0], size[2], size[1]] : size;
    const topology=ctx.topology[index];
    const items = [check('topology', 'Closed connected print body', part.valid && part.components === 1 && topology.valid && topology.components===1 ? 'pass' : 'warning', topology.components + ' connected surface component(s); '+topology.boundaryEdges+' invalid edges; '+topology.degenerate+' zero-area triangles. Native CAD reports '+part.components+' solid(s). Geometry validity does not establish printability.'), ...nominalChecks(d, part, profile)];
    items.push(check('build-box', 'Per-part build envelope', profile.buildSize ? dimensions.every((n, i) => n <= profile.buildSize![i]) ? 'pass' : 'warning' : 'unverified', 'Screening dimensions ' + dimensions.map((n) => n.toFixed(2)).join(' × ') + ' mm' + (profile.buildSize ? '; supplier envelope ' + profile.buildSize.join(' × ') + ' mm.' : '; no supplier limit selected.') + ' Supports and spacing are excluded. Export arrangement is not a validated build layout.'));
    const evidence = probes?.[index];
    if (evidence) {
      const short = profile.minFeature !== undefined && evidence.minChord !== null && (profile.strictMinimum ? evidence.minChord <= profile.minFeature : evidence.minChord < profile.minFeature);
      items.push(check('chord', 'Sampled inward wall chords', short ? 'warning' : 'unverified', evidence.minChord === null ? 'No usable inward chord samples. Wall thickness remains unverified.' : 'Shortest sampled chord ' + mm(evidence.minChord) + ' at [' + evidence.minLocation!.map((n) => n.toFixed(2)).join(', ') + '] mm; ' + evidence.samples + ' area-stratified samples, ' + evidence.missed + ' misses. Normal chords can overestimate thickness and miss small features. A long sample does not prove a minimum wall.'));
      items.push(check('overhang', 'Shallow downward-facing surfaces', evidence.shallowArea > .01 ? 'warning' : 'pass', evidence.shallowArea.toFixed(2) + ' mm² (' + (100 * evidence.shallowArea / evidence.totalArea).toFixed(1) + '% of surface) below ' + evidence.angle + '° from the build plane, excluding the bottom 0.05 mm. ' + (profile.supportAngle ? 'Uses the supplier guide angle. ' : 'Uses your screening angle; no supplier angle is set. ') + 'This angular test does not calculate support placement or removability.'));
      items.push(check('bridges', 'Unsupported spans / internal supports', 'unverified', 'Unsupported bridge spans and support accessibility are not measured.' + (profile.bridgeLimit ? ' The supplier guide suggests bridges ≤ ' + profile.bridgeLimit + ' mm in lattices.' : '') + ' Internal supports may be inaccessible.'));
      const p = evidence.powder;
      items.push(check('powder', 'Powder escape and bottlenecks', p.trapped || p.bottleneck ? 'warning' : 'unverified', p.trapped + ' raster free-space cells without a sampled exterior route; ' + p.bottleneck + ' open cells behind a restricted route for target Ø' + mm(p.target) + '. Grid pitch ' + mm(p.pitch) + ', ' + p.cells + ' cells; ' + p.ambiguousColumns + ' ambiguous ray columns. Coarse raster connectivity can miss sub-grid walls and passages. Zero findings do not prove physical powder removal.'));
    } else {
      items.push(check('chord', 'Sampled inward wall chords', 'unverified', 'Run mesh checks to sample the current print bodies.'));
      items.push(check('overhang', 'Overhangs and unsupported spans', 'unverified', 'Run mesh checks for the selected screening direction. Bridge spans and removable supports still require review.'));
      items.push(check('powder', 'Powder escape and bottlenecks', 'unverified', 'Run mesh checks for a bounded raster connectivity estimate.'));
    }
    return { name: part.name, checks: items.map(c=>explainCheck(c,d,profile,evidence,part.name)), ...(evidence ? { evidence } : {}) };
  });
  const counts = { pass: 0, warning: 0, unverified: 0 };
  for (const item of [...checks, ...parts.flatMap((p) => p.checks)]) counts[item.status]++;
  return { version: 2, recipeKey: designKey(d), meshKey: ctx.meshKey, quality: result.stats.quality, profile: structuredClone(profile), settings, counts, checks:checks.map(c=>explainCheck(c,d,profile)), parts, repairs: structuredClone(result.repairs), ...(channelRoutes ? { channelRoutes } : {}), limitations: [
    'Screening only, not manufacturer approval or certification. No price or acceptance is promised.',
    'Build direction ' + settings.buildAxis + ' is used for screening only. Export coordinates are not rotated; agree the final build orientation with the supplier.',
    'Thickness sampling and powder rasterization are bounded approximations. Minimum wall thickness and actual depowdering remain unverified.',
    'Hot fit, thermal/flow performance, airpath cleanliness, material suitability and post-processing require physical evaluation.',
  ] };
}
export function screenManufacturing(api: ManifoldToplevel, d: Design, result: GeometryResult): ManufacturingReport {
  requireCurrentGeometry(d,result);
  const context=assessmentContext(result);
  if(!result.stats.valid||result.printParts.some((p,i)=>!p.valid||p.components!==1||!context.topology[i].valid||context.topology[i].components!==1))throw Error('Each print part must be one closed piece before mesh checks can run. Adjust the pattern and rebuild.');
  const profile = processProfile(d.manufacturing.profile);
  let routes: RouteResult | undefined;
  if (d.core.profile === 'channels' && (d.assembly.mode === 'fused' || d.assembly.mode === 'separate')) {
    const floor = baseShoulderHeight(d), turn = floor + d.core.outletGap / 2, top = coreTop(d) - .01;
    const exit = -d.outlet.length + .01, bore = d.outlet.boreDiameter / 2;
    const turnRadius = d.core.extensionDepth > 0 ? (bore + d.core.extensionDiameter / 2) / 2 : 0;
    routes = probeRoutes(api, result.mesh, channelCenters(d).map(({ x, y }) => {
      const candidates: Vec3[][] = [];
      if (Math.hypot(x, y) < bore - .05) candidates.push([[x, y, top], [x, y, exit]]);
      for (let i = 0; i < (turnRadius ? 16 : 1); i++) {
        const angle = Math.atan2(y, x) + i * Math.PI / 8, px = turnRadius * Math.cos(angle), py = turnRadius * Math.sin(angle);
        candidates.push([[x, y, top], [x, y, turn], [px, py, turn], [px, py, exit]]);
      }
      if(d.topOutlet.enabled){const upperTurn=coreTop(d)+(d.topOutlet.plenum+d.core.inset)/2;return candidates.map(path=>[[0,0,headTop(d)-.01],[0,0,upperTurn],[x,y,upperTurn],...path] as Vec3[]);}
      return candidates;
    }));
  }
  return assessManufacturing(d, result, result.printParts.map((p) => probePart(api, p.mesh, d.manufacturing.buildAxis, profile.supportAngle ?? d.manufacturing.supportAngle, d.manufacturing.powderTarget,384,result.stats.quality==='fine'?600000:160000)), routes,context);
}
export function reportText(report: ManufacturingReport): string {
  const summary=screeningSummary(report);
  const line=(c:ManufacturingCheck)=>'['+CHECK_LABELS[c.status].toUpperCase()+'] '+c.title+'\n  '+c.summary+'\n  Next step: '+c.action+'\n  Measurements and method: '+c.detail;
  return ['RootVape manufacturing screening', report.profile.label + ' · sources reviewed ' + report.profile.reviewed, 'Geometry: ' + report.quality + '; mesh fingerprint ' + report.meshKey, 'CHECKED ' + report.counts.pass + ' / NEED ATTENTION ' + report.counts.warning + ' / NEED REVIEW ' + report.counts.unverified, report.profile.note,
    'AUTOMATIC GEOMETRY/CLEARANCE SCREEN: '+summary.state.toUpperCase()+'; '+summary.issues.length+' finding(s). '+summary.reviews.length+' fabrication/global-proof review item(s) remain separate. Support-angle findings are retained for support/removal planning, not treated as an approved build plan.',
    ...report.checks.map(line),
    ...report.parts.flatMap((p) => ['\nPART: ' + p.name, ...p.checks.map(line)]),
    '\nLimitations', ...report.limitations, '\nSources', ...report.profile.sources.map((s) => s.title + ': ' + s.url),
  ].join('\n') + '\n';
}
