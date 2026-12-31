# ADR 001 — Browser-first mesh CAD and separate viewing/export quality

Date: 2026-10-19  
Status: provisionally implemented in prototype 0.3; final acceptance awaits device/browser profiling

## Context

The product requires a phone-friendly parameter editor and real printable internal geometry. Organic cores can create large meshes and expensive Boolean operations. Mechanical fit also needs dimensions that remain stable when the lattice changes.

A polished 3D viewer alone does not establish that a closed, dimensionally controlled, printable solid exists.

## Decision

Use TypeScript, React and Vite for the editor, with Three.js / React Three Fiber for viewing. Use WebGL 2 as the initial baseline.

Use Manifold WASM in a dedicated worker for solid geometry. Maintain one versioned design recipe and a shared geometry package. Produce coarse viewing geometry during interaction and regenerate at explicit quality for export.

Start with a single-thread WASM path and local saves. If device tests show final export exceeds reasonable phone resources, run the same pinned geometry package in an optional Node worker/container. Preserve a local/self-hosted path.

Use 3MF core meshes as the preferred manufacturing exchange and binary STL as a compatibility fallback. Always include the editable JSON recipe and explicit units.

Reserve CadQuery/OCCT for later exact mechanical-shell STEP workflows. Do not commit to exact editable STEP for the whole implicit core.

## Consequences

The initial app can have static hosting and no mandatory accounts, database or geometry service. Preview generation must be debounced and stale results discarded. WASM-owned objects require explicit disposal, and failed/over-budget workers must be recoverable.

Mesh resolution, fabrication tolerances and assembly clearances need separate controls and documentation. A geometry kernel's valid-output property does not establish minimum wall thickness, depowderability or airpath qualification.

Implicit threshold cannot be displayed as verified millimeter thickness without calibration. Both metal connectivity and air/powder accessibility require independent checks.

## Phase 1 experiments

1. Build one mechanical shell/outlet/handle feature combination and both a reference core and gyroid.
2. Check Boolean success, component counts, passage accessibility and sampled thickness.
3. Benchmark coarse/fine quality, peak memory, job cancellation and repeated-edit memory release.
4. Run the same recipe in browser and Node; compare geometry and dimensional invariants.
5. Export and independently reopen 3MF/STL, checking units, bounds, volume and mesh validity.
6. Test at least an agreed Android midrange phone and an agreed iOS Safari device.
7. Test the actual packaging and license footprint of the 3MF export implementation.

## Reconsider if

Typical coarse edits miss the agreed performance budget, mobile memory prevents reliable generation, or a key mechanical feature cannot preserve its required approximation accuracy.

Possible revisions are a bounded/smaller initial profile set, a native custom field sampler, optional remote exports, or an exact-CAD mechanical envelope. Do not switch renderer or add a full CAD backend without measuring the actual bottleneck.

## References

- https://r3f.docs.pmnd.rs/advanced/scaling-performance
- https://threejs.org/docs/pages/WebGLRenderer.html
- https://github.com/elalish/manifold
- https://manifoldcad.org/docs/jsuser/classes/Manifold.html
- https://manifoldcad.org/docs/jsapi/modules/lib_export-3mf.html
- https://cadquery.readthedocs.io/en/latest/importexport.html


## Prototype implementation notes

The initial app uses an integrated shell/core and one shared geometry package in browser workers and the Node CLI. Detailed lattice sampling is bounded and adaptive. A minimal core-mesh 3MF writer packages geometry, the project JSON and build notes; independent tests reopen its XML and reconstruct its mesh. Full B-rep/STEP work remains deferred.


## Prototype 0.2 rendering and part selection

Assembly and cutaway views render the union boundary once, carrying source materials through Manifold original IDs. Exact indexed adjacency and angle-weighted normals preserve CAD creases without changing printing vertices. Core-only inspection uses its own boundary; two coincident colored surfaces are never drawn over each other.

The recipe now selects fused, separate, core-only or shell-only output. Independent cores include clearance and a perimeter sleeve, with explicit warnings that retention is still required. Export validity is checked per print body; a deliberately separate two-body assembly is valid when both bodies independently pass connectivity and topology checks. Multi-body 3MF lays out the named bodies without overlap, and STL ZIP packages use individual files.

Parameter limits reuse arithmetic validation/preflight. Invalid numeric drafts disable export and hide current-preview measurements; old geometry is not retained under new labels. Earlier v1 recipes default to fused construction and the original sidewall mount rather than silently changing their fit.

New files use recipe version 2; the importer migrates version 1. Older app builds reject version 2 instead of silently ignoring separate-part construction.

## Prototype 0.3 manufacturing screening

Recipe version 3 adds advisory manufacturing settings; v1/v2 imports preserve geometry and select no supplier. Shape cache identity excludes these settings and the project name. Full recipe identity invalidates reports and prepared downloads. On-demand mesh probes run in a cancellable worker, and exports rebuild fine geometry before screening.

Profiles carry dated primary sources. Reports distinguish pass, warning and unverified per check, with no overall approval. Native Manifold ray casting measures sampled inward chords and rasterizes a bounded powder-connectivity grid. Angular overhangs use the complete triangle surface. These methods do not prove global minimum thickness, depowdering, actual unsupported spans or support removability. Every prepared package includes the current report; a recipe/mesh fingerprint mismatch rejects stale evidence. See MANUFACTURING_SCREENING.md for algorithms and limits.

## Open inlet and solid section

New templates replace the full-height handle ring with a local external lug, and put the stop shoulder above the complete cylindrical coil-contact length. Legacy mount/shoulder placement remains explicit in migrated recipes. Core upper setback can be zero; outlet plenum is a separate parameter. The optional narrower core stem continues into bowl space with a protrusion/diameter pair; collision with actual bowl geometry is unverified.

The solid-section viewer uses a kernel half-space cut with capped physical metal faces, material-tagged tan. Air passages remain holes. This is a separate display mesh; exports, fingerprints and manufacturing probes use full print bodies. Native ray polylines test each straight channel to the bowl-facing outlet on the assembly mesh, including paths through the plenum/around an optional stem. Gyroid branch-through-flow remains unverified.

## Heating mode and coil assembly

Recipe v3 also records wired/wireless mode, nominal coil bore/heated length/allowance and an installation direction. Wired mode masks all head-handle geometry. Editing coil dimensions changes checks and download identity but does not rebuild CAD; changing mode does. A shared arithmetic preflight checks body, contact span and entry envelope before worker/CLI export and again at packaging. An oversized diffuser can block bowl-end insertion despite a fitting body. Wired top installation can avoid it only when upper features permit passage. Custom/split assembly stays unverified and creates no detachable mechanism.

## Prototype 0.3.1 mobile and mounting correction

The mobile viewer occupies the app viewport and the existing inspector becomes a nonmodal bottom sheet at widths up to 900 px. Pointer drags on its header snap to collapsed, partial or expanded stops; form content scrolls independently. Collapsed content is inert and closing returns focus to the grip. Compact view/detail controls remain in the viewport; model measurements move to panel details. Routine readiness and cut-color legends no longer occupy the model. Desktop keeps the sidebar.

New wireless starters use a short, radially thick collar with a blind radial pilot, rather than the upright external tab. Core height includes this collar, ending at its inlet unless a setback is requested. Starter body lengths match the nominal heated span; the 20 mm diffuser starts wired because its skirt cannot pass through the smaller coil. Exact untouched 0.3 autosaved starters can refresh with an Undo entry, while custom/imported geometry is preserved.

Section-cap normals never blend with adjacent curved surfaces and use a uniform cut-face material. Camera fitting considers all bounding-box corners, viewport aspect and control margins. The printing mesh is unaffected by display-normal changes.

## Prototype 0.4 pattern construction and repair

Recipe v4 adds seeded coral/vascular/lamellar families, feature size, variation and an explicit pocket-fill switch. Imports from v1–v3 default repair off to preserve previous geometry. New starters enable it.

Coral is a radial/layered graph of curved swept tubes and rounded fork spheres, batch-unioned in the native kernel and clipped to the core envelope. It uses 16/24 circumferential segments for preview/fine and an arithmetic 1,000-curve budget; field pitch is zero because it is not sampled. Native sweeps replaced an experimental tube-union field whose thin intersections collapsed at Float32 precision. Vascular channels and wavy lamellae use bounded level sets with feature-aware pitch and crossing refinement, then native clipping.

Exact pocket filling removes only negative-volume enclosed boundary shells, unions the positive boundaries and records the added volume. It runs after the final union for a fused head, or independently on selected separate parts. Repair volume describes the actual selected print bodies without counting overlapping intermediate metal twice. Positive disconnected metal is retained and remains export-blocking. Reports and notes carry repair evidence. Coarse powder rasterization stays a diagnostic and never determines a hidden voxel patch.

Validated recipe-fix suggestions are explicit UI actions with existing undo/history and worker invalidation. A report refresh remounts check details so stale expanded findings close.

## Prototype 0.5: reference-aligned branching fins

The earlier tube-cage coral and void-tree vascular constructors are replaced by native unioned 2D fin outlines, then extruded and clipped to the envelope. The families have open central hubs and continuous gaps between metal fins. Optional total axial twist is a real native extrusion parameter. Recipe v5 records twist and migrates old files to zero; mechanical dimensions persist, while the revised fin constructors regenerate their cores.

A persistent CameraRig fits only on the first valid mesh and explicit reset tokens. Pending geometry, changed bounds, quality, profile and viewport changes preserve camera state. OrbitControls has no bounds-dependent key or continuously reapplied target. Slider help uses a touch/keyboard-accessible button and shared descriptive text.

Live browser UI checks are possible through the managed preview, but its WebGL context is disabled. Actual fine print meshes are therefore visually inspected through a reproducible CPU BVH ray tracer, separately from the browser UI checks. This is not a substitute for a live mobile 3D gesture pass.
