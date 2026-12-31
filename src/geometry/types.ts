export type Quality = 'preview' | 'fine';
export interface MeshData { positions: Float32Array; indices: Uint32Array; groups?: { start: number; count: number; materialIndex: number }[] }
export interface PrintPart { name: 'Fused head' | 'Shell' | 'Core'; mesh: MeshData; components: number; valid: boolean }
export interface CoreMetrics {
  metalVolume: number; envelopeVolume: number; solidFraction: number; exposedArea: number;
  slices: { z: number; length: number; openArea: number; wettedPerimeter: number }[];
}
export interface GeometryResult {
  geometryKey: string;
  /** Uncut, core-attributed exposure mesh, including original material groups. */
  airflowSurface?: MeshData;
  coreMetrics: CoreMetrics | null;
  parts: { name: 'Shell' | 'Core'; mesh: MeshData }[];
  printParts: PrintPart[];
  mesh: MeshData;
  section: MeshData;
  stats: { triangles: number; volume: number; surfaceArea: number; components: number; elapsedMs: number; bounds: { min: number[]; max: number[] }; quality: Quality; samplePitch: number; boundaryEdges: number; valid: boolean };
  repairs: { part: string; filled: number; addedVolume: number; kind?: 'sealed' | 'blind-channel' }[];
  notes: string[];
}
