# RootVape 0.11 — editable ledge and visible scan locations

This release starts implementing the geometry priorities found in the [0.10 audit](AUDIT_010.md).

## Bottom ledge

Envelope → Body dimensions → **Bottom ledge thickness** controls the actual axial ledge thickness from 0.8 to 4 mm. It is independent of shell wall. New studies start at 1.5 mm; that construction dimension is not a manufacturing approval.

The core starts at `baseThickness + outletGap`. Increasing the ledge raises the core underside while preserving the entered clear plenum. The bowl bore, outlet mating dimensions and inlet height stay the same. A thicker ledge therefore leaves less height for the core, and can change pattern clipping, air-contact area and density. An enabled internal outlet extension keeps its original lower end.

On a flange wider than the coil-contact body, the flange occupies this much body length. Coil-fit checks subtract the real entered thickness. The ledge repair is withheld if it would introduce or worsen a coil conflict. In that case, review the body/contact-zone length before thickening the flange; do not change the real coil measurements to clear a warning. The wired 20 mm diffuser starter includes the 1.5 mm ledge outside its 20 mm usable contact span.

The supplier comparison uses the entered dimension. A flagged ledge offers **Set bottom ledge to … mm** when the change fits recipe limits and the coil route. It rebuilds the solid and supports Undo; rerun mesh checks afterward. Local junctions and sampled thin features remain separate findings.

![Actual detailed section meshes at three ledge thicknesses](images/ledge-v011.png)

These CPU renders use the actual detailed channel-study section meshes. Tan represents cut metal. [Measurements](ledge-measurements-v011.json) record the unchanged 2 mm clear gap and the rising core underside.

## Inspect a sampled thin spot

Run mesh checks, then select **Show thin spot** on a part's sampled-thickness result. The app selects Ghost view, marks that part's shortest sampled inward-chord location in amber and shows its measurement and original XYZ coordinates. On mobile the controls collapse to reveal the model. The camera's orbit and zoom are not reset. Hide the marker with its close button.

The marker belongs to the scanned mesh and current recipe. It disappears during regeneration or when geometry, detail, recipe or scan evidence changes. A detailed export report cannot put its coordinates on a different Fast mesh: select the matching detail and rerun mesh checks. Coordinates are original CAD millimeters, independent of the 3MF bed-placement translations.

A marker identifies one sampled surface point. It does not identify every thin feature, repair the feature, or prove the global minimum thickness. It is drawn through the shell to remain visible; its sphere is an annotation, not printed geometry. Scans are bounded samples and still need detailed review.

## Saved designs

Canonical project schema is now **v9**. Imports from v1–v8 keep the original **1.2 mm** ledge and their other saved dimensions. They are not silently enlarged. Saving writes the explicit ledge dimension into a v9 recipe. Older application versions reject v9 rather than silently dropping an edited thickness. The earlier v1–v7 protrusion-retraction migration remains intact.

All twelve detailed starting presets passed the existing connected-print and 45–55% density review. New detailed fused densities are **46.37–50.87%**. [Raw preset measurements](preset-measurements-v011.json) accompany this release. Independent sleeves/clearances can still change density.

## Verification and remaining geometry work

**Validation:** all **296 tests pass** in the final full suite. The production build and TypeScript checks pass; the advisory audit reports zero known vulnerabilities. A final targeted run covers the detail-mismatch inspection guidance.

Regression coverage includes legacy ledge preservation, v9 bounds/round trip, real ledge surfaces and added shell volume, open bore, preserved plenum, actual channel-to-bowl routes after repair, coil-conflict repair withholding, and stale/malformed scan-marker rejection. Existing geometry, export, mobile and worker regressions remain in the suite.

The responsive browser workflow verified an actual 1.2 → 1.5 mm ledge repair, removal of that nominal warning, scan execution, sample selection, Ghost selection and mobile sheet collapse. Its shortest sample was 0.46 mm at `[6.96, -4.20, 3.76]` mm; this remains a concern rather than a print approval. The QA browser has WebGL disabled, so this verifies controls/state/coordinates, not GPU marker rendering or camera gestures. Actual geometry was inspected with CPU section renders. Real-phone GPU acceptance remains open.

![Mobile inspection controls with explicit WebGL fallback](images/inspection-v011.jpg)

The next physical geometry work is still **qualified pattern end/perimeter transitions** and **positive core retention**. The new ledge setting resolves one previously unfixable construction dimension; it does not repair clipped fin/sheet tips, add a mechanical core capture, or validate heat transfer/draw resistance. New pattern families should wait until those foundations are stronger.
