# Preset screening correction — 0.11.3

The previous release qualified two starter inserts but continued offering head/study recipes with real thin-wall and powder-route findings. It also mixed a selected preset with existing retrofit dimensions, and treated manual retention requirements as automatic geometry failures. This patch corrects those three problems. It does not make an unqualified study pass by removing its measured defects from the report.

## What changed

- Every recipe in the actual preset picker is tested using the same full Fine scan as the application, at its saved JLC316L profile, +Z build direction and 2 mm powder-route target. Each print part must be closed, oriented and connected. Core metal fraction must be 45–55%.
- Four complete-head starters now use straight honeycomb with thicker webs and no center bypass hole. The 25 mm gill head uses straight, more widely spaced fins without a center bore. The two existing inserts and two offset-layer honeycomb heads remain available.
- Selecting a preset replaces the complete recipe, including print mode, fit dimensions, process and scan settings. It selects Fine and runs checks when the current mesh finishes. Exact preset autosaves start Fine; custom projects keep Fast startup. Existing saved dimensions are preserved until the user selects a preset again.
- The primary result distinguishes automatic issues from fabrication/proof reviews. Thin walls, narrow powder routes, bad topology and fit conflicts remain automatic issues. Retention and support findings keep their original status, measurements and action, in Fabrication reviews. No automatic attempt designs or removes internal supports.
- Quick dimensions, Fast scans and inconclusive scan rays cannot produce a completed clear automatic result. Cancelled/failed automatic jobs do not retry in a loop. Export still repeats the checks on actual Fine geometry.
- Disabled honeycomb windows are now recorded as absent, rather than requesting a review of nonexistent cuts. Enabled windows still require review.

## Powder-ray correction

One actual Fine exported head has duplicate entering hits at the body/collar seam. A vertical ray at x=-10, y=0 enters the body at z=0, sees entering triangles again at z=20 and exits at z=27.2. Counting unique hit positions as alternating entry/exit events incorrectly made that column ambiguous.

The powder raster now assembles material intervals using oriented entry/exit normals. A redundant entry while already inside metal does not toggle to air; coincident entry/exit contact does not create a finite void. Unmatched exits and unclosed entries remain ambiguous and conservatively occupied. No material thickness limit, powder target or supplier reference was relaxed. Tests cover the exported-mesh seam and unresolved exits, alongside existing sealed-cavity, open-channel and restricted-route fixtures.

## Results on the offered recipes

These are bounded software-screen results, not a supplier acceptance or a proof of the global minimum wall/powder-removal width. All nine have zero flagged automatic issues, zero trapped/bottleneck raster cells and zero ambiguous powder columns at the saved settings. The lowest sampled metal chord is approximately 1.60 mm in each recipe; a finite set of samples cannot establish the global minimum.

| Preset | Core metal fraction | Automatic screen |
| --- | ---: | --- |
| Hex insert · 22 mm | 53.91% | No issues found |
| Gill insert · 22 mm | 49.94% | No issues found |
| Injector · 20 mm | 53.25% | No issues found |
| Diffuser · 20 mm · wired | 53.25% | No issues found |
| Injector · 25 mm | 49.69% | No issues found |
| Diffuser · 25 mm | 49.69% | No issues found |
| Stacked honeycomb · 20 mm | 46.09% | No issues found |
| Stacked honeycomb · 25 mm | 45.93% | No issues found |
| Gill fins · 25 mm | 51.67% | No issues found |

The complete recipes, measurements, raw statuses and remaining reviews are in [preset-screening-v0113.json](preset-screening-v0113.json). Run `npm run review:presets` to regenerate the gate and actual-mesh images. The same catalog supplies both the UI and the regression suite.

![Actual Fine cut sections for all nine offered presets](images/preset-sections-v0113.png)

These CPU ray-traced images use the actual generated section meshes, arranged in the table's order. They are not concept illustrations. They show overall passage/layer construction and do not replace dimensional scans or manufacturing review.

## Studies still needing geometric revision

The five recipes below are withheld from Starting point. All nine pattern generators remain available under Heat exchanger → Internal profile, and older saved projects remain loadable. Their real findings remain visible; a profile choice does not inherit preset qualification.

| Historical recipe | Remaining automatic findings |
| --- | --- |
| Pinecone · 20 mm | Narrow center bore, thin samples, powder-route restrictions |
| Pinecone · 25 mm | Narrow center bore, thin samples, powder-route restrictions |
| Crossflow honeycomb · wired | Thin samples around window/junction geometry |
| Schwarz diamond · 25 mm | Thin sampled sheet ends/junctions |
| Coral fins · 20 mm | Narrow center bore, thin nominal tips/samples, powder-route restrictions |

Full findings are preserved in [held-back-studies-v0113.json](held-back-studies-v0113.json). Further pattern refinement, support/removal access and physical cleaning trials are still development work. Core-only inserts still need positive mechanical capture in their receiving housing; no retaining screens or captured-core assembly are generated by this patch.

## Verification

The full 344-case suite initially passed 343 cases and found one UI regression: the new filter hid the stale-mesh explanation. The explanation is now outside the filtered lists. All 28 cases in the affected UI/preset/inspection suites passed after that correction, covering the remaining failed case. The production TypeScript/Vite build passed. The full nine-recipe audit passed independently and generated the committed evidence and sections above.

Live browser checks at a 393 × 800 app viewport verified preset selection, complete-recipe replacement from core-only to a fused wired diffuser, automatic worker screening, Fast showing incomplete and Fine restarting screening. The browser cannot create WebGL, so GPU rendering/camera behavior is not claimed; actual geometry was inspected with the CPU renders. Existing independent STL/3MF parsing and stale-report/export tests passed in the full run. No print, hot fit, draw resistance or heating performance was physically tested.

[Mobile screenshot: completed automatic screening with separate fabrication reviews](images/preset-checks-mobile-v0113.jpg).

This is a patch release, 0.11.3, with schema v10 unchanged. Do not describe a clear automatic screen as “print approved.”
