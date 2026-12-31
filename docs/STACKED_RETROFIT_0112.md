# Flat honeycomb layers and direct retrofit inserts — 0.11.2

Stacked honeycomb now means separate, straight-sided A/B honeycomb grids with open spaces between them. Every other grid shifts laterally. A cell center in one layer can face a metal junction in the next; this is no longer a smoothly warped extrusion. A native CAD ray test verifies that specific construction behavior. It does not measure impingement efficiency or heating.

![Actual exported Fine meshes, CPU rendered](images/stacked-retrofit-v0112.png)

## Layer construction

- **Cell wall thickness** sets the planar hex web width. **Honeycomb layer thickness** sets each grid's axial thickness.
- **Layer pitch** requests the grid spacing. Complete grids are distributed across the core height without cutting a thin partial slab at either end. Actual pitch can be larger to fit a whole number of layers.
- **Layer offset** alternates A/B translations from zero to a cell-center-to-junction displacement. **Cell twist** rotates individual grids progressively; a grid remains straight through its own thickness.
- **Minimum constructed opening** closes narrow circularly cropped edge openings in 2D before extrusion. Layer pitch must also leave at least that much axial gap. This rule does not prove all three-dimensional powder paths have that width.
- A fused shell or separate outer wall connects the grids. With **Outer core wall** off, three rounded, full-height radial rails connect them. Thin peripheral web tips are rounded back and isolated clipped fragments omitted at construction time. This is not a general permission to delete components from an invalid print mesh.
- The horizontal grid undersides require supplier review for build orientation, support placement and removal. A valid connected mesh is insufficient for an additive-manufacturing claim.

## Direct retrofit workflow

Choose **Design for → Retrofit · core only** before selecting a pattern. Enter the receiving housing's measured inside diameter and the insert length. The exported diameter is housing ID minus diametral clearance. Coil, handle, shell, outlet-plenum and outlet-extension dimensions do not shape this standalone insert. The editor exposes only Heat exchanger and Print checks tabs in this workflow.

Under **Independent core fit**, turn the outer wall off or enter a positive thickness up to 3 mm. Positive walls must be at least 0.6 mm geometrically; the supplier profile may require more. Zero is a distinct no-wall choice, not permission for a near-zero wall. A fin arrangement that loses its last connection is rejected before CAD when detectable, and export always rejects disconnected bodies. An outer wall does not retain a core in the receiving housing.

For pinecone, coral, vascular and gill patterns, **Center geometry** controls the hub diameter and center bore independently. Zero hub removes the spine; zero bore fills the center. Turning a hub off can change the branches' radial layout, so removed-hub metal volume is not necessarily lower. Available bore/hub combinations must leave room for the surrounding pattern and adequate entered hub metal.

## Screened starters and honest status

The preset picker separates **Screened cores**, **Head studies** and **Pattern studies**. The two screened inserts carry a fixed JLC316L profile, housing ID, clearance and geometry. They have no **dimensional, topology or sampled-scan warnings** at those saved settings in Fine detail. Their measured metal fractions are approximately 53.9% (straight hex) and 49.9% (straight gill). These labels apply to the saved recipes, not an edited variant or a different supplier.

Each still shows the real manual retention warning and outstanding supplier/material/cleaning review. Sampling is bounded; an unflagged thickness or powder scan is not a proof of global minimum wall or physical depowdering. Experimental head/pattern studies are not presented as manufacturing-cleared presets. They retain their scan findings, especially clipped thin spots, powder restrictions and internal supports. Existing studies remain near their 45–55% density target, but density does not qualify a design.

`npm run review:retrofit` fails if a screened starter develops a dimensional, topology or sampled warning. It renders the actual Fine meshes and writes the recipes, measurements and all checks. `npm run review:presets` independently checks all twelve experimental fused studies for connectivity and density. [Saved screened-starter evidence](screened-starters-v0112.json) accompanies this change. Preset-wide manufacturer qualification is still incomplete; the application does not turn review-only checks green.

New checks cover central-hole width, metal around its bore, honeycomb slab thickness, actual layer gaps, and sampled closed core sections. Proposed dimension fixes can thicken an outer wall or hub and enlarge layer construction clearances. Each fix produces a new recipe, supports Undo and requires regeneration/rechecking. Coarse-grid powder findings are never treated as exact regions to fill.

## Views and migration

The orientation gizmo keeps six axis buttons and adds a small isometric cube button. The separate camera Views dropdown is removed. Isometric uses equal X/Y/Z components with the application's real OrbitControls implementation. Snapping preserves pan and zoom. Model display modes use a compact, keyboard-accessible custom menu instead of the native mobile picker.

Recipe schema 10 stores the new geometry controls. Imports from schemas 1–9 keep entered mechanical dimensions and derive the old fin hub/bore values. The stacked-honeycomb generator deliberately changes interpretation; imports display a review notice. Old core-only projects receive direct fit dimensions and a review notice because the new insert workflow excludes the old outlet stem. These are prototype geometry changes, not invisible physical equivalence claims.

The default shell and bottom ledge are 1.6 mm, and the collar is 7.2 mm tall, removing known undersized nominal features against JLC316L. Diffuser template lengths account for a flange that reduces the straight coil-contact span. Saved custom head dimensions are not silently thickened.

The browser QA environment has no WebGL. It exercises the real mobile forms, custom menu, preset selection and export worker. The orientation harness uses the production gizmo, Three camera and the same three-stdlib OrbitControls as the app, with an SVG cube instead of GPU rendering. Geometry pictures above are CPU renders of actual mesh data. Phone/GPU acceptance and physical manufacturing remain separate checks.

Validation: the full 324-test suite passed, then three additional repair/regeneration cases passed in the 15-case retrofit test file (327 distinct cases verified). TypeScript, the production build, all twelve Fine fused-study connectivity/density checks, and both screened-starter gates passed. Browser keyboard tests selected Ghost with arrows/Enter, and the isometric harness returned direction [0.577350, 0.577350, 0.577350] with distance and target unchanged.

![Mobile view-menu and real mesh review](images/review-v0112.png)

The browser prepared a Fine core-only 3MF package. Its Download control was reached; the QA service did not return a download event, so browser file retrieval is not claimed. Automated export/reopen tests cover the STL/3MF package contents.

The future registered CNC/laser sheet-stack proposal is recorded in [Registered sheet cores](REGISTERED_SHEET_CORES.md); additive remains the current priority.
