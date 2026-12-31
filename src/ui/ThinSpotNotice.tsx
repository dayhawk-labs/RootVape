import type {ThinSpot} from './inspection';

export function ThinSpotNotice({spot, onClose}: {spot: ThinSpot; onClose: () => void}) {
  return <aside className="inspection-notice" aria-label="Selected thin-spot sample" aria-live="polite">
    <div><strong><span className="inspection-dot"/>Sampled thin spot · {spot.chord.toFixed(2)} mm</strong>
      <small>{spot.part} · XYZ [{spot.location.map(v => v.toFixed(2)).join(', ')}] mm</small>
      <small>Amber marker shows the sampled surface location through the shell.</small></div>
    <button className="viewer-icon" type="button" aria-label="Hide thin-spot marker" onClick={onClose}>×</button>
  </aside>;
}
