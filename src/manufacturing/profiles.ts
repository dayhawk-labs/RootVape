export const PROFILE_IDS = ['generic', 'jlc-316l', 'jlc-ti64', 'protolabs-316l-nr', 'protolabs-174-nr', 'protolabs-ti64-nr', 'pcbway-316l', 'in3dtec-316l'] as const;
export type ProfileId = typeof PROFILE_IDS[number];
export const BUILD_AXES = ['+Z', '-Z', '+X', '-X', '+Y', '-Y'] as const;
export type BuildAxis = typeof BUILD_AXES[number];
export interface ManufacturingSettings {
  profile: ProfileId;
  buildAxis: BuildAxis;
  powderTarget: number;
  matingTolerance: number;
  supportAngle: number;
}
export const DEFAULT_MANUFACTURING: ManufacturingSettings = { profile: 'generic', buildAxis: '+Z', powderTarget: 2, matingTolerance: 0.1, supportAngle: 45 };
export interface ProcessProfile {
  id: ProfileId;
  label: string;
  material: string;
  process: string;
  reviewed: string;
  sources: { title: string; url: string }[];
  minFeature?: number;
  thresholdKind?: string;
  strictMinimum?: boolean;
  buildSize?: [number, number, number];
  xyTolerance?: number;
  zTolerance?: number;
  relativeTolerance?: number;
  toleranceRule?: 'max' | 'add';
  supportAngle?: number;
  bridgeLimit?: number;
  thinWallRatio?: number;
  note: string;
}
const protolabsSources = [
  { title: 'Protolabs DMLS capabilities', url: 'https://www.protolabs.com/services/3d-printing/direct-metal-laser-sintering/#Capabilities' },
  { title: 'Protolabs DMLS design guide', url: 'https://www.protolabs.com/media/1020535/protolabs_dmls_design_guide.pdf' },
];
const proto = { reviewed: '2026-10-20', sources: protolabsSources, process: 'DMLS / normal resolution', minFeature: 0.381, thresholdKind: 'generic feature guideline', buildSize: [245, 245, 330] as [number, number, number], xyTolerance: 0.075, zTolerance: 0.1524, relativeTolerance: 0.001, toleranceRule: 'add' as const, bridgeLimit: 2, thinWallRatio: 40, note: 'The generic feature limit is a screening target, not a qualified gyroid sheet thickness. Tolerance screening conservatively adds the size term to the base tolerance.' };
export const PROCESS_PROFILES: ProcessProfile[] = [
  { id: 'generic', label: 'Unspecified supplier / material', material: 'Unspecified', process: 'Unspecified', reviewed: '2026-10-20', sources: [], note: 'Choose a supplier profile to compare published feature, size and tolerance limits. Powder clearance and support angle remain user-selected screening targets.' },
  { id: 'jlc-316l', label: 'JLC3DP · 316L · SLM', material: '316L stainless steel', process: 'SLM', reviewed: '2026-10-20', sources: [{ title: 'JLC3DP 316L material guide', url: 'https://jlc3dp.com/help/article/316l-stainless-steel' }], minFeature: 1.5, thresholdKind: 'published minimum wall', buildSize: [390, 390, 290], xyTolerance: 0.3, zTolerance: 0.3, relativeTolerance: 0.004, toleranceRule: 'max', note: 'The material guide recommends 2 mm walls, with 1.5 mm minimum. Complex lattices require review. Tolerance screen uses the larger published absolute/relative allowance.' },
  { id: 'jlc-ti64', label: 'JLC3DP · Titanium TC4 · SLM', material: 'Titanium TC4', process: 'SLM', reviewed: '2026-10-20', sources: [{ title: 'JLC3DP Titanium TC4 material guide', url: 'https://jlc3dp.com/help/article/titanium-tc4' }], minFeature: 1.5, thresholdKind: 'recommended wall', strictMinimum: true, buildSize: [390, 390, 290], xyTolerance: 0.3, zTolerance: 0.3, relativeTolerance: 0.004, toleranceRule: 'max', note: 'Published wall recommendation is greater than 1.5 mm. Tolerance screening uses the larger absolute/relative allowance; supplier review may refine this for small parts.' },
  { ...proto, id: 'protolabs-316l-nr', label: 'Protolabs · 316L · normal', material: '316L stainless steel', supportAngle: 55 },
  { ...proto, id: 'protolabs-174-nr', label: 'Protolabs · 17-4PH · normal', material: '17-4PH stainless steel', supportAngle: 45 },
  { ...proto, id: 'protolabs-ti64-nr', label: 'Protolabs · Ti6Al4V · normal', material: 'Ti6Al4V', supportAngle: 45 },
  { id: 'pcbway-316l', label: 'PCBWay · 316L · SLM', material: '316L stainless steel', process: 'SLM', reviewed: '2026-10-20', sources: [{ title: 'PCBWay SLM capabilities', url: 'https://www.pcbway.com/rapid-prototyping/3d-printing/3d-printing-SLM.html' }], minFeature: 1, thresholdKind: 'published minimum wall', buildSize: [300, 300, 300], xyTolerance: 0.3, zTolerance: 0.3, relativeTolerance: 0.003, toleranceRule: 'max', note: 'Supplier lists a 1 mm wall minimum and ±0.3 mm accuracy below 100 mm. Fine lattice acceptance and tighter tolerances need review.' },
  { id: 'in3dtec-316l', label: 'IN3DTEC · 316L · SLM/DMLS', material: '316L stainless steel', process: 'SLM / DMLS', reviewed: '2026-10-20', sources: [{ title: 'IN3DTEC metal printing capabilities', url: 'https://www.in3dtec.com/direct-metal-laser-sintering-3d-printing/' }], minFeature: 0.5, thresholdKind: 'general minimum wall', buildSize: [500, 500, 500], xyTolerance: 0.2, zTolerance: 0.2, relativeTolerance: 0.0025, toleranceRule: 'max', note: 'These are service-wide advertised limits, not a part-specific 316L lattice qualification. Confirm the material-specific process and post-processing.' },
];
export function processProfile(id: ProfileId): ProcessProfile { return PROCESS_PROFILES.find((p) => p.id === id)!; }
export function buildUp(axis: BuildAxis): [number, number, number] {
  const direction: [number, number, number] = [0, 0, 0];
  direction['XYZ'.indexOf(axis[1])] = axis[0] === '+' ? 1 : -1;
  return direction;
}
export function diameterTolerance(profile: ProcessProfile, size: number): number | null {
  if (profile.xyTolerance === undefined) return null;
  const relative = (profile.relativeTolerance ?? 0) * size;
  return profile.toleranceRule === 'add' ? profile.xyTolerance + relative : Math.max(profile.xyTolerance, relative);
}
