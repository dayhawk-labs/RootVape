# 0.11.1 — layered-core cleanup and orientation picker

This patch continues the existing geometry milestone. It revises pinecone and stacked honeycomb, adds a view picker for inspecting them, and retains project schema v9 and report format v2.

## Actual Fine-mesh comparison

![Independent pinecone and stacked honeycomb, before/after inlet and section views](images/layered-ends-v0111.png)

These are CPU ray-traced **actual independent print meshes**, with inlet views above and sections below. [The other two studies](images/layered-ends-other-v0111.png) and [raw before/after measurements](layered-measurements-v0111.json) accompany the comparison.

**Pinecone:** roots overlap the open spine more fully; curved full-thickness lips avoid radially slicing free tips. Upper rows ease flatter and narrower to fit their axial span while leaving gaps between neighboring scales. Independent inserts now have a peripheral connecting sleeve, with its existing wall control. The sleeve joins the scales; it is still not a mechanical retainer. Two starting studies receive small scale-thickness adjustments (1.8 and 2.7 mm). Existing saved parameter values are preserved; the revised generator changes their internal pattern shape.

**Stacked honeycomb:** the first and last short runs are straight. Smooth transitions feed the existing alternating offset; the offset's axial phase speed never exceeds the original, and the entered total twist is retained. Inner hex corners use larger rounded construction transitions. With pocket filling enabled, exact enclosed/one-ended air regions inside the laterally closed construction envelope are filled with metal. This operates on native solids, not guessed powder-grid cells. Reports distinguish these edge-cell changes from fully sealed cavity filling and record added metal volume. Disable the checkbox to retain the unfilled construction.

The housing can clip a retained construction passage further. Some one-ended regions remain in the final fused assembly; the report does **not** claim all assembled routes are usable. Core-only and fused bodies are different checks. Usable passage width, deposited powder and draw resistance remain separate questions.

| Detailed fused study | Solid fraction before → after | Shortest sampled chord before → after |
| --- | ---: | ---: |
| Pinecone 20 | 49.60% → 45.26% | 0.280 → 0.723 mm |
| Pinecone 25 | 48.78% → 45.80% | 0.140 → 0.894 mm |
| Stacked honeycomb 20 | 49.73% → 49.84% | 1.010 → 1.063 mm |
| Stacked honeycomb 25 | 50.87% → 51.25% | 0.194 → 1.072 mm |

The same 1,536-sample, area-stratified normal-chord routine scans each actual print body. Changing a surface changes the sample locations. These numbers are **bounded screening observations**, not a proven global minimum or evidence that supplier limits are met. Several samples remain below the selected printing guideline.

There are tradeoffs. Independent revised studies measure about **53–61%** metal because their sleeves and closures add material. Pinecone exposed area decreases and some local opening areas decrease; the raw 24 axial slices record this. Cleaner ends and thicker connections do not establish better heating or lower draw resistance. The air-region lists also include near-zero Float32 boundary slivers: raw component counts must not be interpreted as numbers of usable channels. No thermal/pressure ranking is added.

Fused core-only inspection keeps its exact derived display mesh when valid. Where Float32 conversion collapses edges, it accepts only an independently checked native simplification candidate, bounded to 0.001 mm. This removes the reviewed display closure failures. Print bodies and the native solids used for volume/slice metrics retain their CAD geometry. Pinecone print unions also receive the existing bounded 0.0001 mm native simplification; independent topology/export checks stay strict.

## View picker

The rotating axis gizmo uses CAD coordinates: red X, green Y, blue Z; Z follows the head. Tap an axis or use **Views** for Top, Bottom, Front, Back, Left, Right and Isometric. Side views keep Z upright. Picking a view retains pan, camera distance and lens zoom. Reset camera still performs a full reframe; parameter edits do not.

The view list uses native keyboard-accessible controls, returns focus when dismissed and closes with Escape. On mobile the Views button remains above expanded controls; opening it collapses the sheet. Axis projection updates only the small gizmo subscription, rather than rerendering the whole model on every orbit frame.

![Functional camera-control QA with explicit SVG substitute for unavailable WebGL](images/gizmo-qa-v0111.jpg)

The QA browser has WebGL disabled. The real app's responsive picker layout, disabled fallback and sheet collapse are checked there. Mouse axis selection and Enter-key list selection are exercised in an explicitly labeled harness using the production gizmo and the actual Three.js camera/OrbitControls; an SVG test cube substitutes for GPU drawing. Tests verify all seven camera destinations, CAD-axis mapping, preserved pan/distance/lens, unchanged state on recipe edits and subscription behavior. **Live GPU gizmo/model integration and physical-phone gestures remain unverified.**

## Repeatable review

```sh
npm test
npm run build
npm run review:layered -- .local-renders/layered
npm run review:presets
```

The layered review builds all four studies as detailed fused and independent bodies, runs the bounded scan, writes actual mesh renders and records metrics. The preset review checks all twelve detailed starts for connected print bodies and the existing 45–55% fused-density band. A complete 312-case suite passed. The final inspection/display/camera review passed 54 targeted cases; the adaptive display-candidate regression then passed all 16 layered-end/camera cases and the production build. All eight Fine study/output combinations have independently closed inspection meshes. The full suite was not repeated after that display-only refinement.

Positive core retention, broader end treatments for other pattern families, supplier print/cleaning coupons, real hardware fit and measured thermal/pressure behavior remain future work.
