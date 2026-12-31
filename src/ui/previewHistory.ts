import type { GeometryResult } from '../geometry/types';
import type { Design } from '../model/design';

/** Display-only history. Never used for current measurements, checks or exports. */
export class PreviewHistory {
  last: { result: GeometryResult; design: Design } | null = null;
  remember(result: GeometryResult, design: Design) {
    if(result.stats.valid) this.last={result,design:structuredClone(design)};
  }
}
