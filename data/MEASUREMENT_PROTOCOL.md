# Interface measurement and evidence protocol

Purpose: promote published nominal candidates into useful, revision-specific fit presets.

## Record identity and datums

Record manufacturer, SKU/model, revision/date, sample count, condition and a reproducible axial/angular datum. Distinguish coil contact, head-to-bowl fit and bowl-to-rig fit.

For every numeric field record unit, measured value or range, instrument/resolution, method, ambient/part temperature, sample ID, date, contributor and uncertainty. A single caliper reading is not a manufacturing tolerance.

## Coil/heating envelope

Measure internal contact diameter/envelope, axial contact height, wrap pitch/count, wire envelope, lead exit position and assembly path. Record whether the hardware is an external barrel coil, axial coil or heated dock.

Keep nominal family size separate from measured ID and proposed body OD. Record cold clearance and any later thermal-fit characterization separately.

## Injector interface

Measure at known axial stations so the taper convention is recoverable. Record engagement depth, stop position, bore/outlet and edge treatments. Record hot/cold removal behavior against each tested bowl revision.

Do not derive head dimensions from a downstream 14/18 mm glass label.

## Diffuser interface

Measure both mating parts: bowl exterior/rim and head interior/seat. Record depth, shoulder location, overlap, contact surfaces and clearance. A screen diameter or product name is insufficient.

## Retention and handle features

Record screen OD, wire envelope, thickness and seat/groove dimensions; ring/cap geometry and assembly access; screw major diameter, pitch, thread form/class where known, blind depth and engagement.

Use an actual thread gauge or manufacturer drawing where feasible. If the thread is not identified, retain unknown status.

## Evidence promotion

Published nominal → measured → cold fit checked → thermal-cycle checked → manufacturing qualified → performance characterized.

These stages describe separate evidence. Do not imply that all earlier measurements apply to a changed alloy, print orientation, finishing process or supplier.

## Artifacts

Keep original measurement tables, permitted photos/drawings, hardware revision, test fixtures and results alongside the candidate. Cite manufacturer URLs with access dates. Do not copy commercial CAD without appropriate rights.

For a public preset, identify the exact tested assembly and the range of supported user edits. Changing an interface creates a custom derivative and clears any compatibility status that no longer applies.

## Candidate data in this package

preset-candidates.json stores published nominal labels and research leads only. Critical mating dimensions are null and generation is disabled. Its structure is a research inventory, not the final application schema.

