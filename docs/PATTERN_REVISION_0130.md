# Core pattern revision — 0.13.0

The default head recipes now use gyroid or Schwarz diamond sheets. The revised
vascular core is a curved, four-way network that reconnects in three dimensions;
it is no longer a radial drawing extruded through the entire head. Pinecone uses
broad, alternating cupped rows with staggered, round-ended slots, replacing the
narrow flared scales. Both have new promoted 25 mm examples.

![Actual generated Fine meshes, viewed from the side, inlet and solid section](images/patterns-0130.png)

These are CPU ray traces of the application's generated Fine meshes, not concept
images. The exposed core is shown outside its housing for inspection; it remains
part of the fused print in the four head recipes. The final column is a separate
retrofit insert with its own outer wall. Render scale is normalized per column.

## Construction and controls

- Twist accepts **−720° to +720°**. Positive and negative turns are supported.
  Gyroid and diamond now have the same control. For sheets, the kernel twists an
  already closed, subdivided mesh instead of resampling an increasingly narrow
  implicit field. A 600,000-face guard bounds this extra work. Large twists can
  still make physically thin walls or gaps; this is detected, not called printable.
- Revised sheet and swept-fin constructions use short, full-section terminal
  bands to avoid grazing, knife-edge cuts at the axial ends. The central swept
  fin/hex span performs the full requested rotation. The ends remain open.
- Vascular geometry uses rounded veins on a tetrahedral network. Four veins
  share a node and reconnect to neighboring nodes. Vein diameter, network spacing,
  curvature, global twist, seed, optional hub and bore remain editable. A numeric
  spatial index restricts each implicit-field query to nearby edge segments.
- Pinecone has a defined slot width, row pitch, thickness, cupping, row rotation
  and optional spine/bore. Rounded slot roots retain a complete connecting web
  even with the spine disabled. Impossible root spacing is rejected before CAD.
  Constructed slot and row-gap checks explain which setting to change.
- Pattern selection loads a construction starter while retaining the housing,
  bowl interfaces and camera. The overall preset picker loads the complete tested
  recipe, including fit and process settings. All nine pattern editors remain.
- Revised implicit Fast previews cap their grid pitch at 0.8 mm to reduce the
  aliasing of large cells. Legacy sampling and Fine export rules are preserved.

## Exact promoted recipes

All ten passed the application's unchanged **Fine** topology, dimension,
384-sample wall and bounded powder-route checks with the saved JLC316L profile
and **2 mm powder target**. No warning threshold was lowered. Every print part
must still be one independently closed, connected body.

| Recipe | Core | Metal | Exposed core air area | Direct axial opening |
| --- | --- | ---: | ---: | ---: |
| Gyroid insert, 22 mm housing | Gyroid | 50.16% | 41.12 cm² | 3.07% |
| Half-turn hex insert, 22 mm housing | Hex, 180° | 53.18% | 62.18 cm² | 0% |
| 16 mm compact injector | Gyroid | 50.74% | 12.24 cm² | 1.34% |
| 20 mm injector | Gyroid | 49.09% | 21.64 cm² | 0.80% |
| 20 mm wired diffuser | Gyroid | 48.33% | 16.67 cm² | 0.80% |
| 25 mm injector | Gyroid | 49.88% | 37.02 cm² | 1.34% |
| 25 mm diffuser | Diamond | 50.12% | 43.87 cm² | 0% |
| 25 mm pinecone petals | Petals, 120° row rotation | 48.06% | 32.26 cm² | 0% |
| 25 mm vascular network | 3D veins, 90° | 50.21% | 44.08 cm² | 0% |
| 25 mm diamond injector | Diamond | 48.86% | 41.51 cm² | 0% |

Direct axial opening samples a 31 × 31 grid across the main core's projected
circle and counts rays that reach the other end without touching metal. The
recommended catalog must stay below 10%; the current recipes are below 3.1%.
This detects a straw-like shortcut. It does **not** measure usable flow width,
tortuosity, residence time, heat transfer or pressure drop. No finite CFD or
physical testing is implied. The previous stacked recipes leave approximately
30–35% direct axial opening and are no longer promoted; their geometry and saved
recipes remain accessible. Older low-twist hex/gill starts remain loadable too.

See the [complete reports and saved recipes](data/presets-0130.json) and
[held-back recipes, including failures and sight measurements](data/held-back-0130.json).
Support/removal, retention, global minimum walls, finished airpath/material,
powder removal and supplier approval remain explicit fabrication reviews. They
retain their statuses and next steps even when the automatic screen is clear.

## Compatibility and verification

Recipe schema **v14** stores `core.patternVersion`. Real v1–v13 files lacking this
field load with the original generator. Legacy vascular fins and pinecone scales
are retained, and legacy sheets keep their old twist behavior. An explicit
pattern choice upgrades construction; undo remains available. Application
version 0.13.0 is a new minor milestone, independent of recipe schema numbering.

Regression coverage includes old-recipe round trips, actual four-way vascular
junctions, optional center geometry, high-twist closed exports, complete outlet
extension boundaries, every promoted Fine manufacturing report, density and
straight-sight screening, and corrupted/unsafe negative fixtures. Solid-section
caps and export closure are independently checked. Geometry updates retain the
existing ghost history and camera behavior.

Browser QA exercised the 393 px bottom drawer, preset groups, pinecone controls,
±720° slider attributes and the actual automatic-clear report at 48.1% metal.
This browser lacks WebGL, so its camera rendering could not be verified here;
the geometry review above uses actual meshes. Browser screenshot capture also
timed out. Programmatic 3MF/STL export checks remain part of the test suite.

Reproduce:

```sh
npm test
npm run build
npm run review:presets -- .local-renders/presets --no-renders
npm run review:patterns -- .local-renders/pattern-gallery
```

## Design references and next physical work

The original [Aerosint heat-exchanger case study](https://www.metal-am.com/articles/case-study-the-development-of-a-multi-material-heat-sink-by-additive-manufacturing-using-aerosint-technology/)
remains a geometry/manufacturing reference. Its topology-optimized branching
structure motivates connected material paths, not a copied alloy combination.
The [HKUST record of a TPMS heat-exchanger study](https://researchportal.hkust.edu.hk/en/publications/design-flow-characteristics-and-performance-evaluation-of-bioinsp/)
is relevant background on curved, branching passages. Neither source validates
these particular hot-air cores.

Next: supplier review of support access, same-alloy test coupons for gyroid,
diamond, veins and petals, measured cleaned mass/geometry, then matched air-flow
and temperature tests at several draw rates. Tune the app's heat/draw estimates
against those measurements before making performance recommendations. Extend
the stacked-layer construction with stronger redirection after these revised
defaults are physically evaluated; preserve the additive-first scope.
