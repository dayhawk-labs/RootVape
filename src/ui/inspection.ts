import type {ManufacturingReport} from '../manufacturing/report';
import type {AssessmentContext} from '../manufacturing/assessment';

export interface ThinSpot {
  recipeKey: string;
  meshKey: string;
  part: string;
  location: [number, number, number];
  chord: number;
}

/** Coordinates are original CAD millimeters, never the packed 3MF placement. */
export function thinSpot(report: ManufacturingReport, part: string): ThinSpot | null {
  const evidence = report.parts.find(p => p.name === part)?.evidence;
  const location = evidence?.minLocation;
  if (!location || location.length !== 3 || !location.every(Number.isFinite) ||
      evidence.minChord === null || !Number.isFinite(evidence.minChord) || evidence.minChord <= 0) return null;
  return {recipeKey: report.recipeKey, meshKey: report.meshKey, part,
    location: [...location] as ThinSpot['location'], chord: evidence.minChord};
}

/** A Fine export report must not place markers on a different Fast mesh. */
export function currentThinSpot(spot: ThinSpot | null, report: ManufacturingReport | null,
  context: AssessmentContext | null): ThinSpot | null {
  if (!spot || !report || !context || spot.recipeKey !== report.recipeKey ||
      spot.meshKey !== report.meshKey || report.meshKey !== context.meshKey ||
      report.quality !== context.result.stats.quality) return null;
  const current = thinSpot(report, spot.part);
  return current && current.chord === spot.chord && current.location.every((v, i) => v === spot.location[i]) ? current : null;
}
