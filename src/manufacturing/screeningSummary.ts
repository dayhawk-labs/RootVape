import type {ManufacturingCheck,ManufacturingReport} from './report';

/** An angle scan measures surfaces, not a support/removal plan. Keep its raw
 * warning, measurements and next step in fabrication reviews, never mark it pass.
 * Retention and the other manual requirements also remain visible there.
 */
export function requiresFabricationReview(check:ManufacturingCheck) {
  return check.method==='manual'||check.id==='overhang';
}
export function screeningSummary(report:ManufacturingReport) {
  const checks=[...report.checks,...report.parts.flatMap(p=>p.checks)];
  const issues=checks.filter(c=>c.status==='warning'&&!requiresFabricationReview(c));
  const reviews=checks.filter(c=>c.status!=='pass'&&(requiresFabricationReview(c)||c.status==='unverified'));
  const scanned=report.quality==='fine'&&report.parts.length>0&&report.parts.every(p=>!!p.evidence);
  const reference=report.profile.minFeature!==undefined&&!!report.profile.buildSize;
  const complete=scanned&&report.parts.every(p=>p.evidence!.minChord!==null&&p.evidence!.samples>p.evidence!.missed&&p.evidence!.powder.ambiguousColumns===0);
  const reason=!reference?'Choose a supplier reference to check its dimensional limits.':!scanned?'Use Fine detail and run mesh checks.':!complete?'Some scan rays were inconclusive. Review the scan evidence before relying on its results.':'';
  const clearScans=report.parts.reduce((n,p)=>n+['chord','powder'].filter(id=>p.evidence&&(id==='chord'?p.evidence.minChord!==null:p.evidence.powder.ambiguousColumns===0)&&p.checks.find(c=>c.id===id)?.status!=='warning').length,0);
  const state=issues.length?'issues' as const:complete&&reference?'clear' as const:'pending' as const;
  return {state,issues,reviews,scanned,reference,complete,reason,clearScans,checked:checks.filter(c=>c.status==='pass'&&!requiresFabricationReview(c)).length};
}
