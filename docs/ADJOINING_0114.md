# Adjoining honeycomb and complex starters — 0.11.4

Stacked honeycomb now uses adjoining A/B slabs. Every other layer shifts its cell centers onto the preceding layer's junctions at full offset. There is no deliberate empty axial chamber between slabs. Layer thickness controls the number of equal-height slabs; the entire core span is filled without a thin partial last layer. Shared Float32-representable interface coordinates prevent round-off from creating duplicate caps and ambiguous powder rays at touching planes. Overall end bounds are preserved.

Layer offset and discrete layer rotation remain adjustable. Joined layers have an optional peripheral metal band plus adjustable central hub/bore. Fused peripheral metal joins the shell; it is additional internal metal, not a separate retainer. With no outer wall, adjoining grid intersections join the media. Legacy spaced, sleeveless grids retain their three joining rails.

## Starting recipes

All nine offered presets have offset or twisted passages. Straight channels remain available as a reference profile. Larger cells keep the full-offset layer intersections usable at the selected manufacturing targets. The head starters use a 3.6 mm outlet plenum to provide a turning region between the core and central outlet; this is separate from the eliminated inter-layer gaps. The gill head uses separate print bodies and still requires core capture in the assembled housing.

| Preset | Geometry | Metal fraction |
| --- | --- | ---: |
| Helical hex insert · 22 mm | 45° twisted hex passages | 54.20% |
| Twisted gill insert · 22 mm | 35° twisted fins | 49.96% |
| Injector · 20 mm | Adjoining full-offset layers | 46.51% |
| Diffuser · 20 mm · wired | Adjoining full-offset layers | 45.95% |
| Injector · 25 mm | 25° helical hex passages | 47.55% |
| Diffuser · 25 mm | 25° helical hex passages | 47.54% |
| Stacked honeycomb · 20 mm | Thicker adjoining full-offset layers | 47.91% |
| Stacked honeycomb · 25 mm | Adjoining full-offset layers | 49.88% |
| Gill head · 25 mm | Separate shell and 35° twisted core | 50.78% |

Each clears the app's automatic Fine geometry screen at the saved JLC316L, +Z and 2 mm powder-route settings. Full recipes, measurements and raw reviews are in [preset-screening-v0114.json](preset-screening-v0114.json). Further edits do not inherit that evidence. Five historical studies remain withheld with their findings recorded in [held-back-studies-v0114.json](held-back-studies-v0114.json); all nine generators are still available in Internal profile.

![Actual Fine section meshes, in table order](images/adjoining-sections-v0114.png)

These are CPU renders of actual section meshes. Facet shading makes extrusion segments visible; it is not a thermal result or an illustration of simulated airflow.

## Checks

Fine mesh screening now uses a bounded powder raster of up to 600,000 cells per print body, compared with 160,000 for the lower-detail scan. The initial Fine pitch is max(0.35 mm, target/5), enlarged when necessary to stay within the budget. The thickness sample budget, supplier limits, 2 mm preset powder target and conservative clearance rule are unchanged. Analytic sealed-cavity/restricted-route tests remain intact, and a new restricted adjoining recipe still flags a real restriction. No zero-finding raster is treated as global proof of powder removal or usable inlet-to-bowl flow. Support/removal, capture, materials and supplier review remain open with their original findings visible.

## Viewer and migration

The custom model-mode picker and Fine/Fast select use the same SVG chevron. The separate isometric cube button is removed. The six axis directions remain in the orientation gizmo, now anchored near the right edge. Reset retains the usual initial camera framing; model-mode changes do not add a camera reset.

![Mobile toolbar and right-side axis gizmo](images/viewer-controls-v0114.jpg)

Recipe schema v11 records `layerMode` as joined or spaced. Actual older stacked-honeycomb files without this field migrate to spaced mode, preserving their existing pitch and thickness. Choose **Heat exchanger → Structure → Layer construction → Adjoining layers** to convert and rerun checks. Fresh recipes start joined. Selecting a starting preset loads the complete new tested recipe; existing autosaves keep their values until reselected. New saves need an app that understands schema v11.

## Verification and limits

The 344-case full suite passed 342 cases initially. Its two failures were an overly long tooltip and an older spaced-layer fixture that needed an explicit legacy mode. Both were corrected; the final 58-case affected-suite run passed, including five new adjoining-layer cases. Together the passing runs cover all 349 current cases. The production TypeScript/Vite build and full nine-preset Fine audit passed.

The new tests verify exact adjacency/end bounds, an actual ray from an A-cell opening meeting the adjoining B wall at the shared plane, old-file migration, real geometry changes during conversion, bounded Fine raster refinement, retained restriction warnings and a non-straight construction in every offered preset. Existing STL/3MF reimport, connectivity, normal, camera, fit and cancellation regressions passed in the full run.

Browser checks at a 393 × 800 app viewport verified the matching arrows, cube removal, axis placement, preset selection, adjoining controls, automatic worker checks and model-menu selection. The browser cannot create WebGL; actual geometry was inspected in the CPU renders. No physical print, hot fit, heat transfer or pressure-drop qualification is claimed.
