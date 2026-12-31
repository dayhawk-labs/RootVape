export const CORE_PROFILES = [
  { id: 'gyroid', name: 'Gyroid', symbol: '∿', description: 'Continuous curved sheets with interconnected, turning passages', feature: '' },
  { id: 'diamond', name: 'Schwarz diamond', symbol: '◇', description: 'Curved sheets with branching 3D passages', feature: '' },
  { id: 'pinecone', name: 'Pinecone louvers', symbol: '❋', description: 'Fine twisted louvers with staggered openings and curved faces', feature: 'Scale thickness' },
  { id: 'stacked-honeycomb', name: 'Stacked honeycomb', symbol: '⬢', description: 'Adjoining honeycomb layers with alternating cell positions', feature: 'Cell wall thickness' },
  { id: 'honeycomb', name: 'Crossflow honeycomb', symbol: '⬡', description: 'Hex cells with staggered windows between them', feature: 'Cell wall thickness' },
  { id: 'coral', name: 'Dendritic coral fins', symbol: '♧', description: 'Branching fins with smaller side twigs', feature: 'Primary branch thickness' },
  { id: 'vascular', name: 'Vascular network', symbol: '⑂', description: 'Curved veins split and reconnect through a three-dimensional network', feature: 'Vein thickness' },
  { id: 'lamella', name: 'Leaf / gill fins', symbol: '≋', description: 'Curved radial fins with an adjustable central spine', feature: 'Fin thickness' },
  { id: 'channels', name: 'Straight channels', symbol: '⋮', description: 'Simple reference geometry', feature: '' },
] as const;
export type CoreProfile = typeof CORE_PROFILES[number]['id'];
export const profileName = (id: CoreProfile) => CORE_PROFILES.find((p) => p.id === id)!.name;

export const isFinProfile = (id: CoreProfile) => ['coral','vascular','lamella','pinecone'].includes(id);
export const isSheetProfile = (id: CoreProfile) => id === 'gyroid' || id === 'diamond';
export const isExtrudedProfile = (id: CoreProfile) => isFinProfile(id) || id === 'honeycomb';
export const hasCoreSleeve = (id: CoreProfile) => isSheetProfile(id) || id === 'honeycomb' || id === 'stacked-honeycomb' || isFinProfile(id);
export const hasExternalSleeve = (id: CoreProfile) => isSheetProfile(id) || id === 'stacked-honeycomb' || isFinProfile(id);
export const isLayeredProfile = (id: CoreProfile) => id === 'pinecone' || id === 'stacked-honeycomb';
