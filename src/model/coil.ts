import { bottomContactLoss, handleEnd, headHandleEnabled, topContactLoss, portOuterDiameter, type Design } from './design';

/** Rigid barrel/axial bore envelopes and straight insertion; turns/leads are not CAD solids. */
export function coilFit(d: Design) {
  const coreOnly = d.assembly.mode === 'core', errors: string[] = [], notes: string[] = [];
  const R = d.body.outerDiameter / 2;
  let lowerDiameter = Math.max(d.body.outerDiameter, portOuterDiameter(d,d.outlet));
  let upperDiameter = d.retention.kind === 'shoulder' ? d.body.outerDiameter + 2 * d.retention.width : d.body.outerDiameter;
  const handle = headHandleEnabled(d);
  if (handle) {
    if (d.handle.mount === 'collar') {const envelope=d.handle.prep!=='legacy'?2*Math.hypot(R+d.handle.projection,d.handle.diameter/2):2*(R+d.handle.projection);if(handleEnd(d)==='bottom')lowerDiameter=Math.max(lowerDiameter,envelope);else upperDiameter=Math.max(upperDiameter,envelope);}
    else {
      const mountRadius = d.handle.mount === 'rim' ? R + Math.max(.7, d.retention.kind === 'shoulder' ? d.retention.width : .7) : R;
      upperDiameter = Math.max(upperDiameter, 2 * Math.hypot(mountRadius + d.handle.projection, d.handle.diameter / 2));
    }
  }
  if(d.topOutlet.enabled)upperDiameter=Math.max(upperDiameter,portOuterDiameter(d,d.topOutlet));
  const entry = d.heating.mode === 'wireless' ? (handle&&d.handle.mount==='collar'&&handleEnd(d)==='bottom'?'top':'bottom') : d.heating.installation;
  const insertionDiameter = entry === 'bottom' ? lowerDiameter : upperDiameter;
  const bottom = bottomContactLoss(d);
  const upperStopLoss = d.retention.kind === 'shoulder' && d.retention.position === 'body-end' ? d.retention.height : 0;
  const availableLength = Math.max(0, d.body.length - bottom - Math.max(upperStopLoss,topContactLoss(d))), allowance = d.heating.clearance;
  const axialInsertionDiameter=entry==='bottom'?portOuterDiameter(d,d.outlet):Math.max(d.body.outerDiameter,upperDiameter);
  const exposedConnectionLength=d.outlet.length+bottom-d.heating.baseThickness;
  const envelopeVerified=d.heating.form!=='custom'&&entry!=='custom';
  if (coreOnly) notes.push('Core-only output: coil fit depends on the receiving housing and is unverified.');
  else {
    if(d.heating.form==='axial'){
      if(d.heating.baseOpening<=0)errors.push('Measure the clear bottom opening of the axial coil and enter it under Advanced coil settings. Zero means unmeasured.');
      else {if(d.heating.baseOpening>d.heating.coilDiameter)errors.push('Axial bottom opening exceeds the main coil bore. Check both measurements.');if(entry!=='custom'&&axialInsertionDiameter+allowance>d.heating.baseOpening+1e-6)errors.push('The axial coil bottom opening Ø'+d.heating.baseOpening.toFixed(2)+' mm cannot pass the '+(entry==='bottom'?'bowl connection':'upper features and body')+' envelope Ø'+axialInsertionDiameter.toFixed(2)+' + '+allowance.toFixed(2)+' mm clearance. Change the interface or use a verified assembly.');}
      notes.push('Axial base depth '+d.heating.baseThickness.toFixed(2)+' mm below the heated band; '+(entry==='custom'?'custom sweep is unverified':'the rigid bottom-opening sweep is checked')+'. Exposed connection below its base '+Math.max(0,exposedConnectionLength).toFixed(2)+' mm. Actual spiral turns, leads and bowl clearance need physical review.');
    }else if(d.heating.form==='custom')notes.push('Custom coil shape: only the cylindrical bore/contact envelope is checked. Bottom turns and assembly require manual review.');
    else notes.push('Barrel coil model: an open tube with no bottom spiral.');
    if (d.body.outerDiameter + allowance > d.heating.coilDiameter + 1e-6) errors.push('Body Ø' + d.body.outerDiameter.toFixed(2) + ' + allowance ' + allowance.toFixed(2) + ' mm exceeds coil ID ' + d.heating.coilDiameter.toFixed(2) + ' mm.');
    if (entry !== 'custom' && insertionDiameter + allowance > d.heating.coilDiameter + 1e-6) errors.push((entry === 'bottom' ? 'Bowl-end insertion requires the outlet / diffuser' : 'Inlet-end assembly requires the shoulder / top connection / upper features') + ' envelope Ø' + insertionDiameter.toFixed(2) + ' + ' + allowance.toFixed(2) + ' mm allowance to pass through coil ID ' + d.heating.coilDiameter.toFixed(2) + ' mm.');
    if (d.heating.coilHeight > availableLength + 1e-6) errors.push('Coil heated length ' + d.heating.coilHeight.toFixed(2) + ' mm exceeds the available straight contact span ' + availableLength.toFixed(2) + ' mm.');
    if(d.topOutlet.enabled&&topContactLoss(d)>0)notes.push('The top socket shoulder occupies '+topContactLoss(d).toFixed(2)+' mm of the contact zone.');
    if (handle && d.handle.mount === 'body' && upperDiameter + allowance > d.heating.coilDiameter) errors.push('The sidewall handle boss intersects the coil zone. Move it above the coil or provide a separately verified assembly.');
    if (entry === 'custom') notes.push('Custom/split assembly is unverified. No split coil, removable outlet or disassembly mechanism is generated.');
    if (bottom>0) notes.push('The lower flange / mounting ring occupies the first ' + bottom + ' mm of body height; it is excluded from the contact span.');
    if (d.heating.mode === 'wireless' && !handle) notes.push('Wireless head has no modeled handle. Provide a separately verified handling arrangement.');
    if ((d.heating.coilDiameter - d.body.outerDiameter) / 2 > .5) notes.push('The nominal radial gap exceeds 0.5 mm; thermal coupling is unverified.');
  }
  notes.push('Coil values are editable nominal inputs, not measured compatibility. Coil turns/leads, hot expansion, print tolerance and real sliding/contact fit require physical checks.');
  return { errors, notes, entry, insertionDiameter, lowerDiameter, upperDiameter, availableLength, coreOnly,axialInsertionDiameter,envelopeVerified,exposedConnectionLength };
}
