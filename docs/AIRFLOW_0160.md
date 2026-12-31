# RootVape 0.16.0 — internal-air evidence

The new **Heat exchanger → Airflow connectivity & bypass study** is separate from powder-removal screening. It examines the modelled air space between the top inlet and bottom bowl port. Exterior air cannot connect the two ends by going around the housing. Dual-interface heads use both modelled ports; reversing the head exchanges inlet/outlet labels without changing which regions span both ends.

## What the study shows

The section map uses green for air regions touching both ports, pale green for spanning cells below the clearance target, gold for inlet-only regions, blue for outlet-only regions, and red for isolated regions. Purple lines mark unobstructed, zero-width axial sight rays in the displayed section. These are sample-based geometric indicators, not flow allocation or bypass percentages.

The study reports total exposed core area and an estimate of surface bordering spanning air regions. Unresolved samples remain separate rather than being credited to the connected total. A connected region can still contain dead-end side branches. No velocity field, pressure drop, residence time or flow-weighted heat-transfer area is solved.

For standalone core inserts, the domain assumes a smooth receiving cylinder at the entered housing diameter. Actual housing, ports, capture and installation are unknown. This scope is labelled in the panel and export data.

## Method and bounds

- Reopen the actual assembled, uncut mesh. Use a piecewise cylindrical internal domain: body ID, bottom socket/bore and upper socket/bore when enabled. Sample only the selected domain between the intended mouths.
- Rasterize axial material intervals using oriented entry/exit hits. Ambiguous columns are blocked and counted. A cell intersecting any axial material interval is blocked, preserving even a transverse wall thinner than grid pitch. Radial sub-grid features may still be missed.
- Start with 0.4 mm XY pitch and increase it to keep at most 220,000 cells. The axial pitch fits the domain length. Use six-neighbour, face-only connectivity from the two end layers, without any exterior flood.
- Estimate target clearance with a conservative 26-neighbour grid distance and voxel half-diagonal margin. Repeat port connectivity on the eroded grid. Cross-check positive findings on a second grid with twice the cell budget (440,000 by default). A disagreement is labelled **resolution-sensitive** and is not counted as a supported target-clearance route. “Not found at this resolution” does not establish a physically blocked passage; agreement is still geometric evidence rather than proof.
- Take 1,536 deterministic area-stratified samples on core-attributed uncut exposure surfaces. Test outward offsets against the actual solid before looking up the adjacent air classification. Estimate class area by equal-area sample weights; retain unresolved samples. Original exposed area still excludes buried fused joints.
- Trace axial sight through common open mouth samples using the actual solid. The denominator is common projected mouth samples, not inlet area or flow fraction.

Geometry calculations remain in workers. Explicit cancellation rejects queued callbacks. Geometry, mesh quality or passage-target edits invalidate evidence; changes to names, scenario inputs or the selected area objective do not. Navigation retains an ongoing or completed study. Fine evidence is recomputed for UI exports and CLI generation, and matching evidence is attached to STL ZIP and 3MF packages. A stale mesh/target record cannot be attached through `prepareExport`.

## Goals and exploration

New projects default to **estimated connected area** and twist exploration. **Area to compare** also retains total exposed area. Both options use the existing density-range and area-target score; connected comparisons put candidates with a spanning region, zero ambiguous columns and less than 15% unresolved surface ahead of candidates with limited evidence. That threshold is a comparison policy, not an accuracy certification. The UI labels limited evidence and keeps the actual map available.

The search attempts up to fourteen interleaved gyroid/diamond variants, retaining up to six that clear the existing Fine geometry/manufacturing constraints. It varies scale, density target and optional relative twist of +60°, +120° or −60°, clipped to the manual −720° to +720° bounds. The 90-second budget is checked between variants, so one synchronous build/scan can extend the limit. With twist exploration off, the original ten scale/density plans retain the current sheet twist. User-selected hardware and process inputs remain fixed; only an explicitly selected core is applied. Missing goals or approximate airflow findings do not block manual editing/export.

Schema 17 stores `areaBasis` and `exploreTwist`. Files lacking these fields from earlier schemas migrate to exposed-area goals and no automatic twist variation, retaining their earlier intent and exact physical inputs. Explicit fields in older-schema data are preserved. Goal-only edits reuse CAD and invalidate prepared project exports as before.

## Preset review

All 21 offered starting points were examined with actual Fine meshes and the full automatic manufacturing gate. All retain 45–55% metal density and their existing physical geometry. The new bounded air study found spanning regions in all 21; 8 showed an initial eroded-grid route at the 2 mm target; 3 retained that finding on both grids and 5 were resolution-sensitive. This is additional evidence, not a replacement for the manufacturing report or a print/flow approval.

| Fixed 25 mm diffuser / injector hardware | Density | Exposed area | Estimated connected area | 2 mm grid-clearance route |
|---|---:|---:|---:|---|
| Starting gyroid | 47.8% | 23.56 cm² | 23.15 cm² | Resolution-sensitive |
| Higher-area diamond alternative | 50.0% | 30.46 cm² | 29.89 cm² | Unresolved |

A separate 220,000/440,000-cell sensitivity study kept spanning connectivity in all four representative geometries. Connected-area estimates changed by about 0.2–5.2%, with the largest change on the retrofit insert, whose outer surface has more unresolved samples. The 25 mm clearance finding changed with resolution, motivating the automatic positive cross-check. The area gain alone does not justify replacing this starting point. No attempted twist variant cleared the full manufacturing gate in the four representative exploration studies; rejected variants remain findings rather than being offered or promoted. The existing presets are retained, and cards now display matching measured density, connected-area estimates and clearance evidence. Exact geometry keys prevent displaying these annotations on changed recipes.

![Actual internal-air sections for the 25 mm comparison](images/airflow-0160.svg)

[Measured preset and exploration evidence](data/airflow-0160.json).

## Verification and reproduction

Synthetic tests exercise a known open pipe, a 0.05 mm transverse septum, a sealed pocket, diagonal-only voxel contacts and distinct one-ended regions. Actual CAD tests cover Fine area attribution, uncertainty retention, insert assumptions, stale evidence, both export formats and goal application. DOM tests exercise cancellation, stale queued callbacks, clearance edits and controls. All offered presets retain the existing Fine manufacturing gate.

```sh
npm ci
npm test
npm run build
npm run review:airflow -- .local-renders/airflow-0160 --all --catalog
npm run review:airflow -- .local-renders/airflow-resolution-0160 --resolution
npm run review:goals -- .local-renders/goals-matrix-0160 --matrix
npm run render:airflow -- .local-renders/goals-matrix-0160
npm run review:presets -- .local-renders/presets-0160 --no-renders
```

The vector review uses actual measured section cells and was inspected as a raster render. Browser/mobile acceptance is deliberately deferred for this development pass. Existing heat/draw reference scenarios remain illustrative and continue to disclose their assumptions.

Connectivity background: [PoreSpy’s port-to-port region filtering](https://porespy.org/autoapi/porespy/filters/trim_nonpercolating_paths.html) documents the distinction between spanning and non-spanning pore regions. This app uses its own bounded TypeScript implementation and does not bundle PoreSpy.
