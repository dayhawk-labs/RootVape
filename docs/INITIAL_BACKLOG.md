# Initial implementation backlog

These are phase-linked issue drafts, not created GitHub issues. See [prototype status](PROTOTYPE_STATUS.md) for implemented work and remaining acceptance checks. Estimates and dependency gates are in PROJECT_SCOPE.md.

## Phase 0 — Measure interfaces and agree constraints

### P0-01 — Select physical reference hardware

Record actual coil model/revision, one injector bowl and one diffuser bowl. Begin with the 20 mm coil / 18 mm injector / 22 mm diffuser families. Select one separate 25 mm heating-family sample when available.

Acceptance: inventory includes revision, measurement access, reference datums and photographs/drawings permitted for use. Downstream glass size is separate from head fit. No compatibility asserted from product labels alone.

### P0-02 — Confirm internal architecture and prototype process

Choose the first removable/integral construction, printed-lattice versus hybrid emphasis, manufacturing partner and initial material/process candidate.

Acceptance: documented assembly and depowdering concept, realistic post-machining access, and a prototype quotation route. This task does not authorize ordering or contacting manufacturers.

### P0-03 — Define the measurement-backed registry

Adopt per-field evidence and measurement records based on the supplied protocol.

Acceptance: null unknowns, explicit units, reference datums, source date/revision, cold-fit and hot-cycle status. Published nominal candidates cannot be loaded as fully compatible presets.

## Phase 1 — Geometry feasibility

### P1-01 — Specify the design recipe and coordinate system

Define the axial datum, angular origin, millimeter geometry, independent/derived dimensions, parameter ranges, seed, geometry version, preset pinning and schema version.

Acceptance: sample recipes for injector and diffuser assemblies round-trip without loss. Range failures identify the relevant field and constraint.

### P1-02 — Prove mechanical solids

Generate shell, coil-contact zone, one outlet interface, retention feature and handle boss/hole in the worker.

Acceptance: bounds match requested dimensions within a documented mesh approximation tolerance; no unexpected disconnected bodies or collisions.

### P1-03 — Prove baseline and gyroid cores

Generate a simple control core and a gyroid within the same envelope.

Acceptance: real exported solid geometry; finite core-shell attachment for integral mode; all intended passages reach ports; no detached metal islands. Threshold and measured thickness are distinguished.

### P1-04 — Benchmark phones and worker lifecycle

Measure edit latency, peak resource use, repeated edits, coarse/fine meshes, cancellation and context recovery on real Android and iOS devices.

Acceptance: a report with device/browser/build versions and distributions of measured timings; last valid model survives a failed job; resource disposal is demonstrated. Adopt or revise provisional targets.

### P1-05 — Prove export interoperability

Generate core 3MF and binary STL; independently import both. Run representative recipes in browser and Node.

Acceptance: units, bounding box, topology, volume and component naming checked; discrepancies quantified; no claim of byte-identical outputs unless demonstrated. Validate exporter packaging and licensing.

## Phase 2 — Mechanical editor

### P2-01 — Guided responsive interface

Implement preset selection, body/coil, outlet, core, attachments, review and export steps with touch and keyboard operation.

Acceptance: numeric input accompanies sliders; units and errors are labeled; viewport supports orbit, reset and cutaway; narrow screen and screen-reader flows remain usable.

### P2-02 — Complete injector and diffuser interface controls

Implement taper/cylinder profiles, engagement length, seating stops, diffuser overlap and outlet dimensions.

Acceptance: resizing the shell does not silently scale a pinned bowl interface. Invalid combinations explain the conflict. Same core can be used with separate outlet modules.

### P2-03 — Implement retention features and handles

Separate coil retention, core/ball retention and outlet attachment. Add multiple handle holes/bosses with arbitrary axial/azimuthal placement and thread definitions.

Acceptance: depth, tilt, diameter and pitch are stored; keep-out collisions and remaining wall are checked. Cosmetic threads cannot be mistaken for manufactured thread geometry.

### P2-04 — Local projects, undo and migration

Implement autosave, explicit import/export, undo/redo and schema migrations.

Acceptance: a design reopens without network access after required app assets load; settings and seeds survive; interrupted storage writes do not destroy the last valid recipe.

## Phase 3 — Core profiles and manufacturing alpha

### P3-01 — Add a vascular branching generator

Acceptance: parameterized branch angles/radii/depth, deterministic generation, bounded minimum features and connected structure/flow. A measured comparison recipe uses the baseline envelope.

### P3-02 — Add an experimental coral-style generator

Acceptance: stored seed, controlled junction/branch thickness, finite shell attachments, no metal fragments or sealed voids within tested resolution. Keep the experimental label until process validation.

### P3-03 — Add process-aware geometry screening

Acceptance: process profile controls feature limits, powder access and overhang guidance. Checks report their resolution and uncertainty; “connected” does not automatically mean “cleanable.”

Prototype 0.3: advisory sourced profiles, dimension/fit comparisons, sampled chords, angular overhangs and bounded powder-grid connectivity implemented. Global minimum thickness, actual unsupported span and physical cleaning qualification remain open. See MANUFACTURING_SCREENING.md.

### P3-04 — Manufacturing export bundle

Acceptance: high-quality geometry, JSON recipe, source/preset/engine versions, material/process selection, post-machining notes, critical dimensions, validation status and hashes are packaged together.

Prototype 0.3: detailed browser exports include text/JSON screening reports with settings, source snapshots and a stale-mesh fingerprint. Actual hardware measurement records and manufacturing qualification remain open.

### P3-05 — Optional compute fallback, only if needed

Acceptance: same shared geometry code and pinned build, bounded job input/resources, cancellation/timeouts, self-hosting route and clear user consent to upload a design. Local project files do not require an account.

## Phase 4 — Physical evidence

### P4-01 — Qualify coupons and prototype assembly

Acceptance: dimensional measurements, thread/coil/interface fit, thermal-cycle seating and release, retained core stability, accessible cleaning/depowdering evidence. Hardware/process revisions are recorded.

### P4-02 — Benchmark thermal and flow behavior

Acceptance: pressure-drop curve, outlet-air draw response, warm-up/recovery and external/handle temperatures measured with documented instruments/boundaries. Compare baseline and candidate cores without changing the shell/coil configuration unnoticed.

### P4-03 — Promote qualified presets

Acceptance: status labels reflect attached evidence. Simulation, estimated metrics and measured results remain distinguishable. No borrowed heat-exchanger efficiency percentage becomes a product claim.

## Phase 5 — Public beta

### P5-01 — Release readiness and open source packaging

Acceptance: fresh-install/self-host instructions, example recipes, contribution policy, chosen license texts, dependency notices and reproducible build instructions.

### P5-02 — Complete accessibility and device acceptance

Acceptance: the full choose → customize → inspect → export → reopen workflow passes on agreed phone/desktop fixtures; 3D-unavailable and low-memory behavior preserve the project recipe.

### P5-03 — Public repository and beta release

Acceptance: owner authorizes public visibility; documentation and preset labels describe actual evidence; release artifacts and known limitations are published. Keep earlier development private.

## Deferred epics

Calibrated CFD and optimization; additional TPMS/gill families; exact shell/adapter STEP; hybrid packed-ball cores; multi-material manufacturing; optional community preset sharing.


## Prototype 0.3 feedback follow-up

Implemented an open-inlet external lug, a shoulder above the full coil-contact zone, a capped solid-section view, separate optional upper setback and outlet plenum, explicit straight-channel-to-bowl route tests, and an experimental adjustable core stem/protrusion into bowl space. Follow-up: measured bowl interior/bed envelopes, removable/cleanable transition design, port-specific gyroid connectivity, flow bypass/pressure loss, mechanical retention and hot-cycle clearance. The new extension is not a measured compatibility preset.

Wired/wireless configuration and ideal-coil installation checks are implemented. Follow-up: measured helical-coil/lead envelopes, detachable outlet or other assembly mechanisms for oversized diffusers, calibrated cold/hot clearances, coil retention and heating uniformity.

## Prototype 0.4 geometry priority

Core pattern development takes priority over measured fitment expansion. Coral swept branches, tapered vascular void trees and wavy radial lamellae are implemented with stored controls/seeds. All three have connected default fused/separate print bodies and detailed export regressions. They are biomimetic constructions, not thermally optimized copies of the cited heat sink.

Exact enclosed cavity boundary filling now changes CAD before preview/export, retaining open passages and positive metal. Reports record the modification. Explicit recipe-change buttons cover bounded plenum/passage/wall adjustments; coarse powder raster findings are not converted into guessed voxel patches. Follow-up: more seeded and parameter-edge coverage, flow-width evidence and improved local junction design.

## Prototype 0.5 visual feedback revision

Replace tube-cage coral with dendritic fin outlines and the mostly-solid vascular block with branching metal veins. Add an open central hub, real axial twist, slider-specific tooltips and camera persistence during every rebuild. Inspect actual fine meshes from inlet and oblique angles, straight and twisted. The repository includes the review image and a CPU renderer for repeatable inspection. Browser UI checks are exercised; WebGL is disabled in the preview browser, so live 3D/phone acceptance remains open.


## Core development after 0.6

Crossflow honeycomb, Schwarz diamond and a display-only previous-model ghost are implemented. Continue with graded radial/axial density, louvered pinecone/gill fins and connected trabecular networks, then compare variants under controlled geometric and physical conditions. See [cellular core construction and priorities](CELLULAR_CORES.md). Fit-preset work remains independent of this pattern work.


## Deferred fabrication: registered sheet stacks

After the additive workflow, investigate flat CNC/laser-cut sheets stacked with alternating patterns and 2–3 asymmetric registration rods. Scope slice representations, sheet thickness/kerf, minimum webs and slots, spacer/rod airflow, stack tolerance, clamping, finishing and indexed DXF/SVG assembly packages. See [the development note and staged acceptance criteria](REGISTERED_SHEET_CORES.md). No sheet-cutting export is currently implemented.
