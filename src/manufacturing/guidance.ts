import type {Design} from '../model/design';
import type {ProcessProfile} from './profiles';
import type {ProbeResult} from './probe';
import type {ManufacturingCheck,RawCheck} from './report';

export const CHECK_LABELS={pass:'Checked',warning:'Needs attention',unverified:'Needs review'} as const;
export function explainCheck(c:RawCheck,d:Design,profile:ProcessProfile,evidence?:ProbeResult,part?:string):ManufacturingCheck {
  const passed=c.status==='pass',warning=c.status==='warning';
  let title=c.title,summary='',action='',method:ManufacturingCheck['method']='dimensions',reviewSection:ManufacturingCheck['reviewSection'];
  const featureTitles:Record<string,string>={
    'shell-wall':'Shell wall (entered size)','base-web':'Bottom ledge thickness','outlet-wall':'Injector tip wall',
    'socket-seat':'Bottom diffuser seating width','top-seat-width':'Top diffuser seating width',
    'top-seat':'Top seating shoulder thickness','top-wall':'Top connection wall',
    'coil-lip':'Coil stop thickness','collar-backing':'Metal behind the handle hole','collar-thread':'Metal above and below the handle thread',
    'boss-wall':'Handle mount wall','neck-sleeve':'Outlet-extension sleeve','sleeve-wall':'Core connecting sleeve',
    'honeycomb-wall':'Honeycomb wall (entered size)','stacked-wall':'Honeycomb wall (entered size)','stacked-layer':'Honeycomb layer thickness','hub-wall':'Metal around the center bore',
    'pinecone-scale':'Pinecone scale (entered thickness)','channel-web':'Metal between air channels','profile-feature':'Fin tips and branches',
  };
  if(featureTitles[c.id]){
    title=featureTitles[c.id];
    summary=passed?'This construction size meets the selected guide; thinner local spots may still exist.':warning?'This construction size is below the supplier’s '+profile.minFeature!.toFixed(2)+' mm guideline.':'Choose a supplier reference to compare this construction size.';
    reviewSection=['shell-wall','base-web','coil-lip'].includes(c.id)?'body':['collar-backing','collar-thread','boss-wall'].includes(c.id)?'handle':['outlet-wall','top-seat','top-wall','socket-seat','top-seat-width'].includes(c.id)?'outlet':'core';
    action=warning?'Increase the relevant wall or feature size, then rerun checks. Ask the supplier to confirm the smallest local features.':passed?'Run the thin-spot scan and ask the supplier to review the complete part.':'Select a supplier under Print checks, then run the mesh checks.';
    if(c.id==='socket-seat'||c.id==='top-seat-width')action=warning?'Open Bowl interfaces → Advanced '+(c.id==='socket-seat'?'bottom':'top')+' interface. Reduce the air bore or increase the mating diameter to leave a wider stop shoulder, then rebuild and rerun Fine checks.':'Inspect the complete socket and have its seating surface reviewed by the supplier.';
    if(c.id==='top-seat'||c.id==='top-wall'){
      action=warning?(c.id==='top-seat'?'Increase Bowl interfaces → Advanced top interface → Top seating shoulder thickness. Rebuild and rerun Fine checks.':'For a top injector, reduce Top air bore diameter or increase tip size under Advanced top interface. A diffuser uses Envelope → Advanced coil and envelope settings → Shell wall. Rebuild and rerun Fine checks.'):'Run the thin-spot scan and ask the supplier to review the complete connection.';
    }
    if(c.id==='base-web'){
      action=warning?'Increase Envelope → Advanced coil and envelope settings → Body dimensions → Bottom ledge thickness, then rebuild and rerun checks. The clear outlet air gap is preserved. An enlarged flange can shorten the coil-contact span; lengthen the body if needed.':'Run the thin-spot scan and have the supplier review the complete ledge and its junctions.';
      reviewSection='body';
    }
  }else switch(c.id){
    case 'review':
      title='Supplier approval';method='manual';summary='A printing service has not approved this exact part.';
      action='Send the complete STL or 3MF and this report to the supplier. Ask about internal features, support removal, powder removal and finishing.';break;
    case 'material':
      title='Material and finished airpath';method='manual';summary='A material name does not qualify the finished part for heated-air use.';
      action='Obtain the alloy/process record and a cleaning/inspection plan from the supplier. Material suitability and absence of loose powder or supports still need physical evaluation.';break;
    case 'pocket-repair':
      title='Fill fully sealed powder pockets';method='geometry';summary=d.core.closePockets?'Sealed cavity filling is enabled; the model records how much metal it added.':'Sealed cavity filling is switched off.';
      action=d.core.closePockets?'Run the powder scan for narrow open routes. Filling sealed cavities does not widen or clean an open passage.':'Enable “Fill enclosed powder pockets” and rebuild. This changes the actual part and can be undone.';break;
    case 'edge-channels':
      title='Close dead-end edge cells';method='geometry';summary=d.core.closePockets?'Exact one-ended main-core air regions are closed with metal.':'Some edge cells may open at only one end.';
      action=d.core.closePockets?'Inspect Fine geometry and rerun the powder scan. A region touching both ends still needs usable width and physical cleaning checks.':'Enable pocket and edge-cell filling, then rebuild. This adds real metal; the report records its volume.';break;
    case 'coil-zone':
      title='Can the coil slide onto the head?';summary=warning?'The entered coil cannot fit the selected installation route.':passed?'The ideal coil clears the entered dimensions and installation route.':d.heating.form==='custom'?'The custom coil shape needs manual review.':'The selected custom assembly route has not been checked.';
      action=warning?'Review Envelope → Advanced coil and envelope settings. Check the measured bore, axial bottom opening (if present), body size and installation direction. Change the head to fit the real coil; do not enlarge a coil measurement just to clear a warning.':'Check the real coil, its leads and hot/cold fit. The app tests a rigid cylinder, not the actual coil turns.';reviewSection='body';break;
    case 'tap-plan':
      title='Blind thread dimensions and stock';method='dimensions';summary=warning?'The tap-ready mount has insufficient stock, clearance or supplier data.':'The entered machining plan retains its requested stock and tolerance reserve.';
      action=warning?'Open Handle mount and review the thread plan. Select a metal supplier, then increase pad dimensions or reduce penetration as indicated. Export is blocked while the thread plan has findings.':'Have the fabricator confirm the tap, drill, tool lead, engagement, alloy condition and inspection plan before machining.';reviewSection='handle';break;
    case 'tap-pad':
      title='Metal around the finished thread';method='dimensions';summary=warning?'The local pad is too thin around the finished thread.':'The nominal local pad meets the selected feature screen.';action='Review the complete machining stock budget and verify the finished pad after drilling and tapping.';reviewSection='handle';break;
    case 'supplier-thread':
      title='Confirm the supplier-finished blind thread';method='manual';summary='The compact bore is a machining specification that still needs supplier acceptance.';action='Provide the exported thread specification. Confirm bore finish, full thread engagement and tool runout within the maximum blind depth. No breakthrough into the air bore is permitted.';reviewSection='handle';break;
    case 'handle-strength':
      title='Handle strength and access';method='manual';summary='The app places a pilot hole but does not prove the handle will hold.';
      action='Confirm screw size, thread engagement, machining access and attachment strength with the fabricator. Test hot handling on the finished prototype.';reviewSection='handle';break;
    case 'outlet-extension':
      title='Core inside the outlet';method='manual';summary='The extension stays above the tip; airflow, fit and cleaning are still untested.';
      action='Inspect the outlet gap around the extension and compare it with the actual bowl. Reduce its diameter/depth or disable it if access or fit is uncertain.';reviewSection='core';break;
    case 'preview':
      title='Fast-detail model';summary='These checks use the fast preview, which can miss small geometry details.';
      action='Select Fine and rerun checks for a closer look. Export always rebuilds and checks Fine geometry.';break;
    case 'plenum':
      title='Space for air below the core';summary=warning?'The gap beneath the core is smaller than your powder-route target.':'There is a gap below the core, but its flow and cleaning access are untested.';
      action=warning?'Increase Heat exchanger → Flow clearances → Outlet plenum height, then rerun checks. This gives outer passages more room to reach the bowl opening.':'Have the supplier review access into this chamber. It is an airflow space, not a core retainer.';reviewSection='core';break;
    case 'airpath':
      title='Air route to the bowl';method=d.core.profile==='channels'&&c.status!=='unverified'?'geometry':'manual';summary=passed?'All tested channel centerlines reach the bowl opening.':warning?'At least one tested channel route is blocked.':'A usable inlet-to-bowl route has not been proven for this assembly.';
      action=warning?'Inspect the core underside, outlet gap and any extension; adjust them and rerun Fine checks.':'Confirm a usable-width route through the assembled head. Powder escape to any outside surface and open section area do not prove through-flow.';reviewSection='core';break;
    case 'open-sections':
      title='Is there air space through the core?';method='sampled';summary=warning?'At least one sampled height is closed by metal.':'Every sampled height has some open area; connections between them remain unproven.';action=warning?'Enlarge the cells, reduce thickness or the hub, or lower the constructed-opening target. Inspect a Solid section and rerun Fine checks.':'Review full inlet-to-outlet paths with the supplier; open sections alone do not prove usable flow.';reviewSection='core';break;
    case 'center-bore':
      title='Can powder leave the center hole?';method='dimensions';summary=warning?'The center hole is narrower than your powder-route target.':'The entered center hole meets your powder-route target.';action='Increase Central bore diameter, or set it to zero to fill the center. Keep enough hub metal around a larger bore, then rerun checks.';reviewSection='core';break;
    case 'stacked-gap':
      if(d.core.layerMode==='joined'){title='Honeycomb layers meet directly';method='dimensions';summary='No empty chamber is constructed between layers.';action='Run Fine scans on the overlapping cell openings. Offset-wall support and usable through-flow still require review.';reviewSection='core';break;}
      title='Space between honeycomb layers';method='dimensions';summary=warning?'The open layer gap is smaller than your powder-route target.':'The axial gap meets your powder-route target; three-dimensional routes still need review.';action='Increase Layer pitch or reduce Honeycomb layer thickness, then rerun Fine mesh checks.';reviewSection='core';break;
    case 'top-plenum':
      method='dimensions';title='Air space at the top connection';summary=warning?'The top air space is smaller than your powder-route target.':'The top connection has a clear chamber beside the core.';action=warning?'Increase Advanced top interface → Top airflow space, then rerun Fine checks.':'Review usable airflow, powder removal and bowl seating with the supplier.';reviewSection='outlet';break;
    case 'retention':
      title='Will a separate core stay in place?';method='manual';summary='The app does not add a retainer for a separate or retrofit core.';
      action='Provide and verify retention at both ends of the receiving housing, or choose a fused piece. A connecting sleeve, handle ring or coil stop is not a core retainer.';break;
    case 'fit':
      title='Room-temperature core clearance';summary=warning?'Print-size variation could make the core jam or leave no clearance.':passed?'The entered clearance exceeds this room-temperature tolerance stack.':'There is not enough supplier tolerance data to check this fit.';
      action=warning?'Increase Independent core fit → Diametral clearance, or arrange machining and measured tolerances with the supplier. Recheck after the change.':'Measure both mating parts and check hot/cold fit. This calculation does not cover roughness, ovality or thermal expansion.';reviewSection='core';break;
    case 'topology':
      title='Closed mesh with no loose pieces';method='geometry';summary=passed?'The selected print body is one closed, consistently oriented piece.':'The print body has invalid surfaces or more than one separate piece.';
      action=passed?'This geometry check does not prove the part can be manufactured or cleaned. Review the remaining checks.':'Adjust pattern size/thickness or choose another pattern and rebuild. Export remains blocked until each body is one valid piece.';reviewSection=warning?'core':undefined;break;
    case 'build-box':
      title='Part fits the printer size limit';summary=passed?'This part fits the advertised size limit before supports.':warning?'This part exceeds an advertised printer dimension.':'No printer size limit is selected.';
      action=warning?'Reduce the part, choose another build direction and rerun checks, or ask the supplier for a larger machine.':'Confirm space for supports and all parts with the supplier. Separate parts are checked individually, not as a finished build layout.';break;
    case 'chord':
      title='Thin spots (sampled)';method='sampled';summary=!evidence?'The thin-spot scan has not run.':warning?'Shortest sampled spot: '+evidence.minChord!.toFixed(2)+' mm; the supplier guideline is '+profile.minFeature!.toFixed(2)+' mm.':evidence.minChord===null?'The scan did not obtain a usable thickness sample.':'The samples did not prove a minimum wall thickness everywhere.';
      action=!evidence?'Run mesh checks on the current model.':warning?'Inspect the recorded location, or select “Show thin spot” when the scanned mesh is displayed. Increase the relevant thickness and rerun Fine checks; ask the supplier to review it.':'Use Fine detail and ask the supplier to inspect small junctions and tips. A limited scan can miss thin spots.';reviewSection=evidence?(part==='Core'?'core':part==='Shell'?'body':undefined):undefined;break;
    case 'overhang':
      title='Surfaces that may need supports';method='sampled';summary=!evidence?'Support-angle screening has not run.':warning?'Some downward-facing surfaces are too shallow for the selected angle.':'No shallow downward surfaces were found by this angle test.';
      action=!evidence?'Run mesh checks for the chosen build direction.':'Try a different build direction and rerun checks. Ask how internal supports would be removed; this test does not design supports.';break;
    case 'bridges':
      title='Can internal supports be removed?';method='manual';summary='The app does not calculate unsupported spans or support-removal access.';
      action='Ask the supplier to inspect internal bridges and confirm a removable support strategy. A separate core may improve access, but then needs mechanical retention.';break;
    case 'powder':
      title='Can leftover printing powder escape?';method='sampled';summary=!evidence?'The powder-route scan has not run.':warning?'The coarse scan found possible sealed space or a restricted escape route.':'The coarse scan found no flagged spaces; physical powder removal remains unproven.';
      action=!evidence?'Run mesh checks on the current model.':warning?(d.core.closePockets?'Filling is already enabled. Try wider passages and rerun Fine checks. A coarse-grid finding can be an artifact; guessed grid cells are not automatically filled.':'Enable sealed-pocket filling, then try wider passages and rerun Fine checks. Ask the supplier to confirm that every internal area can be cleaned.'):'Agree a powder-removal and inspection method with the supplier. No findings in a coarse scan is not a cleaning certificate.';reviewSection=warning?'core':undefined;break;
    case 'wall-ratio':
      title='Tall, thin shell';summary=warning?'The shell is tall compared with its thickness.':'The shell meets the selected height-to-thickness guideline.';
      action='Thicken or shorten the shell if needed, then rerun checks. Ask the supplier about distortion during printing.';reviewSection='body';break;
    case 'neck-web':
      title='Thin edges in the outlet extension';method='manual';summary='Clipping the channels into a smaller extension can leave thin edges.';
      action='Inspect the extension in Core only and Solid section views. Adjust its size or disable it if the edges cannot be made and cleaned.';reviewSection='core';break;
    default:
      method='manual';summary=c.id.endsWith('-wall')?'The pattern controls do not guarantee a minimum local wall thickness.':'This pattern’s open passages have not been qualified for usable flow or cleaning.';
      action=c.id.endsWith('-wall')?'Run the thin-spot scan in Fine detail, adjust the density or feature thickness, and ask the supplier to review the detailed mesh.':'Inspect Fine geometry and ask the supplier about support and powder access. Heating and draw still require bench measurements.';reviewSection='core';
  }
  if(profile.id==='generic'&&featureTitles[c.id])reviewSection=undefined;
  return {...c,title,summary,action,method,...(reviewSection?{reviewSection}:{})};
}
