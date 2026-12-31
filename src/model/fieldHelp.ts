import type { Design, DesignPart } from './design';
const HELP:Record<string,string>={
  'evaluation.flow':'Airflow measured at the inlet, in liters per minute. This is an assumed study input.',
  'evaluation.inlet':'Incoming air temperature. Density and viscosity use this temperature at sea-level pressure.',
  'evaluation.coreTemperature':'Assumed uniform metal temperature for the heating scenario, not the coil setting.',
  'evaluation.h':'Assumed convection coefficient in W/m²K. It is not computed from the core pattern.',
  'evaluation.lengthFactor':'Multiplies friction length only. It does not change heating or measure real airflow paths.',
  'heating.coilDiameter':'Clear inside diameter of your coil. The head and insertion path must fit within it.',
  'heating.coilHeight':'Length of the coil turns along the head. Must fit the straight contact zone.',
  'heating.baseOpening':'Clear hole through an axial coil’s bottom spiral. Zero means unmeasured and blocks head export.',
  'heating.baseThickness':'Coil depth below its heated band. Reduces exposed connection length; bowl-body clearance needs review.',
  'heating.clearance':'Total diameter allowance between coil and head; each side gets half this gap.',
  'body.outerDiameter':'Outside diameter where the coil contacts the head.',
  'body.length':'Coil-contact body length. Mounting ring and bowl outlet add to the total height.',
  'body.baseThickness':'Raises the core while keeping the air gap. An enlarged outlet flange also shortens coil contact.',
  'body.wall':'Shell thickness. A thicker wall leaves less room for the core.',
  'core.cellSize':'Pattern spacing. Smaller values add more cells or fins; larger values open wider gaps.',
  'core.density':'Higher values add sheet metal or narrow reference bores. This is not wall thickness.',
  'core.featureSize':'Main fin or vein thickness. Tips may be thinner; thicker fins narrow the air gaps.',
  'core.variation':'Curvature and irregularity: zero is regular, one is most varied.',
  'core.seed':'Change this number for a different repeatable branch layout.',
  'core.layerHeight':'Axial distance between neighboring scale rows or alternating honeycomb layer planes.',
  'core.twist':'Bottom-to-top rotation, up to ±720°. More twist can thin walls and narrow gaps. Rerun Print checks.',
  'core.inset':'Gap above the core. Zero puts the core flush with the inlet.',
  'core.outletGap':'Chamber below the core that connects outer passages to the bowl bore.',
  'core.extensionDepth':'Depth below the body base into the outlet. Stops at its tip, keeping the core out of the herb.',
  'core.extensionDiameter':'Diameter of the core stem entering the bowl. Must fit inside the outlet bore.',
  'assembly.clearance':'Diameter allowance for a separate core. Each side gets half this gap.',
  'assembly.housingDiameter':'Measured clear inside diameter of the existing housing. The clearance is subtracted from it.',
  'assembly.coreLength':'Axial length of the retrofit insert, independent of coil, handle and outlet dimensions.',
  'core.hubDiameter':'Outside diameter of the central metal spine. Zero removes the spine.',
  'core.boreDiameter':'Clear center hole diameter. Zero fills the center; it does not plug the surrounding air gaps.',
  'core.layerThickness':'Target thickness of adjoining layers, without gaps. Legacy spacing uses pitch minus thickness.',
  'core.minPassage':'Clipped hex openings narrower than this are closed with metal during construction.',
  'assembly.sleeveWall':'Outer wall thickness. Zero removes it; choose a positive value to match your supplier’s minimum.',
  'outlet.diameter':'Injector mating diameter, or diffuser bowl outside diameter before socket clearance is added.',
  'outlet.clearance':'Total diameter allowance added to the diffuser socket. Each side gets half this gap.',
  'outlet.tipDiameter':'Injector diameter at the tip. Must leave metal around the bore.',
  'outlet.length':'Outlet length below the body, controlling how far it engages the bowl.',
  'outlet.boreDiameter':'Clear air opening through the outlet. Must leave metal around the tip.',
  'topOutlet.diameter':'Top injector mating diameter, or diffuser bowl outside diameter before socket clearance is added.',
  'topOutlet.clearance':'Total diameter allowance added to the top diffuser socket. Each side gets half this gap.',
  'topOutlet.tipDiameter':'Top injector diameter at its outer tip. Must leave metal around the bore.',
  'topOutlet.length':'Top port length above the mounting ring or body, controlling bowl engagement.',
  'topOutlet.boreDiameter':'Clear air opening through the top seating shoulder and port.',
  'topOutlet.seatThickness':'Metal shoulder that stops the mating bowl before it reaches the core.',
  'topOutlet.plenum':'Clear air space between the core and the top shoulder for flow and cleaning.',
  'retention.height':'Height of the upper coil stop, above the contact zone.',
  'retention.width':'Radial projection of the upper coil stop. Does not retain a separate core.',
  'handle.tapDrill':'Post-print cutting-tap drill diameter. Larger than the rough printed pilot; check the tool maker.',
  'handle.threadDepth':'Full-thread depth from the mounting face. The supplier must confirm engagement and strength.',
  'handle.tapRunout':'Extra blind depth for the actual tool lead. Confirm this allowance with the supplier.',
  'handle.pointAngle':'Tool-point angle. 180° means a flat bottom; pointed tools need extra depth.',
  'handle.wallTarget':'Target metal around and behind the finished thread, before the print-tolerance reserve.',
  'handle.collarWidth':'Connecting ring width. Compact mode blends a flat tapping face into this ring.',
  'handle.rimHeight':'Mounting ring height at the selected end. Must leave metal around the finished thread.',
  'handle.diameter':'Flat face or reinforced boss width. Must retain metal around the finished thread.',
  'handle.projection':'Mounting face distance beyond the body. Refinement removes surplus projection.',
  'handle.axialPosition':'Sidewall handle height above the body base. May obstruct the coil.',
  'handle.azimuth':'Handle position around the head, measured from the design’s zero angle.',
  'handle.holeDiameter':'As-printed pilot diameter. Leave stock for post-print drilling before cutting the final thread.',
  'handle.holeDepth':'Blind depth from the mounting face. Retain continuous backing to the air bore.',
  'handle.threadMajor':'Finished thread outside diameter, e.g. 4 mm for M4. Threads require machining.',
  'handle.threadPitch':'Distance between thread crests, e.g. 0.7 mm for M4 × 0.7. Recorded for machining.',
  'manufacturing.powderTarget':'Target powder-escape diameter for coarse screening. Does not prove cleanability.',
  'manufacturing.supportAngle':'Flags downward surfaces below this angle from the build plane for support review.',
  'manufacturing.matingTolerance':'Assumed housing diameter tolerance (±) for the separate core’s cold-fit check.',
};
export function fieldHelp(d:Design,part:DesignPart,key:string) {

  if(part==='assembly'&&key==='sleeveWall'&&d.assembly.mode==='fused')return 'Added metal inside the shell at the core perimeter. Zero removes this band.';
  if(part==='core'&&d.core.profile==='vascular'&&d.core.patternVersion==='revised'){
    if(key==='featureSize')return 'Diameter of rounded veins. Four branches meet at each node; thicker veins reduce the surrounding air gaps.';
    if(key==='variation')return 'Curves the veins between fixed junctions. Zero makes straight diagonal branches; the network still splits and reconnects in 3D.';
    if(key==='seed')return 'Rotates the complete 3D network around its axis. The same seed repeats the geometry.';
  }
  if(part==='core'&&d.core.profile==='pinecone') {
    if(key==='variation')return 'Petal cupping: alternate rows tilt in opposite radial directions. More cupping can narrow the space between rows.';
    if(key==='twist')return 'Total rotation between the first and last scale rows, in addition to row staggering.';
    if(key==='minPassage')return 'Width of round-ended radial slots between petals. This construction size does not guarantee the clearance between successive rows.';
    if(key==='featureSize')return 'Vertical petal thickness. Sloped faces and clipped edges still need the sampled wall check.';
  }
  if(part==='core'&&d.core.profile==='stacked-honeycomb') {
    if(key==='variation')return 'Layer offset: 0 aligns cells; 1 puts centers over the neighboring layer’s junctions.';
    if(key==='twist')return 'Rotation between the first and last flat grids. Each grid stays straight within its own layer.';
  }
  if(part==='core'&&['honeycomb','stacked-honeycomb'].includes(d.core.profile)) {
    if(key==='cellSize')return 'Distance between adjacent hex cell centers. Larger cells leave wider axial passages.';
    if(key==='variation')return 'Side-window size. Zero closes them; nonzero values grow openings from 0.8 mm.';
    if(key==='featureSize')return 'Hex wall thickness. A thicker wall leaves less room inside each cell.';
    if(key==='twist')return 'Bottom-to-top rotation of the cells. Side windows follow the twisted walls.';
    if(key==='seed')return 'Rotates the hex grid around its central junction. Repeating a seed repeats the layout.';
  }
  if(part==='core'&&key==='cellSize'&&d.core.profile==='lamella')return 'Fin spacing. Smaller values add more fins; larger values leave wider passages.';
  return HELP[part+'.'+key] ?? 'Adjust this construction dimension within the range allowed by the current design.';
}
export const FIELD_HELP_KEYS=Object.keys(HELP);
