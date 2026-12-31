export type SheetSnap = 0 | 1 | 2;
export const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
export function sheetStops(height: number, peek: number): [number, number, number] {
  const max = Math.max(peek, height);
  return [peek, clamp(max * .63, peek, max), max];
}
/** Velocity is positive downwards. Slow drags settle at the nearest stop. */
export function settleSheet(stops: number[], visible: number, velocity: number): SheetSnap {
  if (velocity < -.45) return (stops.findIndex((n) => n > visible + 5) === -1 ? 2 : stops.findIndex((n) => n > visible + 5)) as SheetSnap;
  if (velocity > .45) { for (let i = stops.length - 1; i >= 0; i--) if (stops[i] < visible - 5) return i as SheetSnap; return 0; }
  return stops.reduce((best, n, i) => Math.abs(n - visible) < Math.abs(stops[best] - visible) ? i : best, 0) as SheetSnap;
}
