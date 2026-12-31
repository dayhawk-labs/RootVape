# RootVape — preliminary project scope

Research date: October 19, 2026  
Target repository: [dayhawk-labs/RootVape](https://github.com/dayhawk-labs/RootVape)
Stage: prototype 0.3 implemented; see [current status](PROTOTYPE_STATUS.md) for software verification and remaining hardware/device work  
Public prototype. See the [release licensing terms](../README.md#licensing).

## 1. Product direction

Build a mobile-friendly parametric design application for externally heated dry-herb vaporizer heads. A user chooses a coil family and bowl interface, adjusts the mechanical envelope, selects an internal heat exchanger profile, inspects the result, and exports geometry for a metal printing service.

The core product is a constrained engineering configurator: dimensions remain editable, while the application explains combinations that cannot produce valid geometry or satisfy a selected manufacturing profile.

**Working assumption:** a printed biomimetic core may replace loose balls or complement them. Reserve printed-lattice, packed-ball, and hybrid architectures in the design model. Focus the first usable release on printed cores, with a conventional packed-ball reference for comparison. Hybrid packing is a later experiment.

Start with a removable core, a coil-contact shell, and interchangeable injector/diffuser outlet modules. Also reserve an integral shell/core construction option. Modularity makes it possible to compare cores while keeping the coil, bowl interface, and test fixture consistent.

The initial application should work without an account, paid CAD license, proprietary geometry service, or mandatory cloud computation. Saved designs are portable, versioned files. Optional heavy-compute services must not become a requirement for self-hosting the project.

## 2. What the research establishes

### 2.1 The supplied case study

The Metal AM article describes a topology-optimized, coral-like CuCrZr core surrounded by a 316L shell, made with selective powder deposition and laser powder-bed fusion. It is a multi-material heat sink demonstration, rather than a ready-made vaporizer design or a public parametric CAD recipe. [R1]

The useful design lesson is to combine a conductive path from the heated envelope with extensive accessible internal surface. The case study is a geometry and manufacturing reference only. A heater supplying energy to inhaled air needs its own thermal, manufacturing, and material evaluation.

**Engineering inference:** for this project the main heat path is coil → shell → core → air. A dense center that conducts poorly from the shell can have extensive surface area and still perform poorly during a draw. Core-to-shell attachment and radial heat conduction therefore belong in the parameter model.

### 2.2 Biomimetic geometry is a measurable tradeoff

A 2026 University of Birmingham research record describes a manufactured vascular-style air-side exchanger and coupled experimental/CFD work. Branch geometry affected both heat transfer and flow resistance. This supports a branching profile family, but does not establish performance for a small vaporizer head. [R2]

A University of Minnesota research record reports optimization and testing of a gyroid exchanger under high-temperature supercritical-CO2 conditions. Its useful lesson here is the coupling between geometry and pressure loss; its numerical gains are not transferable to this application. [R3]

The DLR conference abstract also compares gyroid geometry variants with air-side testing and demonstrates that geometry changes can improve pressure loss while reducing heat transfer. [R4]

**Scope consequence:** do not rank profiles by appearance, surface area alone, or an uncalibrated “efficiency” score. Compare outlet-air behavior, pressure drop, warm-up, recovery, mass, and manufacturability under the same boundary conditions.

### 2.3 Nominal market sizes are useful, but incomplete

Manufacturer pages establish several interface families:

| Family | Published evidence | Application treatment |
| --- | --- | --- |
| 20 mm coil | Cannabis Hardware B1 kit specifies a 20 mm coil; QaromaShop Taroma 3.0 also specifies a 20 mm coil. | First coil family to measure. Diameter alone does not define contact height, wraps, exit geometry, or fit. (historical nominal reference), (historical nominal reference) |
| 25 mm heater / heating-dock family | Vapvana describes the Screwball as a 25 mm heater and separately sells a 25 mm Hot Hole dock. | Include a 25 mm family candidate. Obtain wired-coil and dock measurements separately; do not equate these heating arrangements. (historical nominal reference), (historical nominal reference) |
| 18 mm injector family | Cannabis Hardware describes its injector around an 18 mm post. | First injector family; measure taper, engagement depth, stop, and hot clearance. (historical nominal reference) |
| 22 mm diffuser family | Cannabis Hardware lists a 22 mm diffuser in its B1 assembly. | First diffuser family; treat 22 mm as the published family name until the actual mating geometry is recorded. (historical nominal reference) |
| 14 mm and 18 mm bowl-to-rig connections | CH and Vapvana list these downstream connections. | Record as context/BOM metadata; these are not automatically the head-to-bowl interface. (historical nominal reference), (historical nominal reference) |
| 17 mm, 5/8 inch, and 20 mm screens | QaromaShop lists 17 mm screens; CH lists a 5/8 inch injector retention screen; Vapvana lists a 20 mm bowl screen. | Distinct component candidates with distinct functions; groove dimensions and wire geometry require measurement. (historical nominal reference), (historical nominal reference), (historical nominal reference) |

There is no substantiated universal ball-vape interface standard in this research. Product compatibility should mean a measured, revision-specific interface with a stated evidence level.

A 14 mm injector option can exist as a custom template, but should not inherit dimensions from a bowl's 14 mm downstream joint. Additional 16 mm and 30 mm heating families belong in the backlog until the exact relevant hardware is selected.

## 3. Adjustable geometry

### 3.1 Mechanical envelope and heating fit

| Parameter group | Required controls |
| --- | --- |
| Body envelope | Total length, stepped outer diameters, shell thickness, core chamber diameter/depth, top and bottom shoulders, chamfers, fillets where supported. |
| Coil-contact zone | Nominal family, measured coil inner envelope, contact-zone OD/length, axial position, cold clearance, material-dependent thermal expansion allowance. |
| Coil clearance | Wire cross-section, wrap pitch/count, lead-exit azimuth and clearance volume, retainers, assembly path. These can begin as measured envelope geometry rather than fully modeled electrical components. |
| Heating arrangement | External barrel coil in the MVP; separate axial/dock arrangement later. Store the arrangement explicitly. |
| Air inlet/outlet | Openings, distribution plenum, minimum throat area, outlet pattern, optional removable screen seats. |
| Core construction | Removable cartridge or integral attachment; shell connection lands, thermal bridges, engagement length and assembly clearance. |
| Core/ball retention | Screen shoulder and groove, retaining-ring seat, threaded cap, captive lip or cartridge lock, with explicit component dimensions. |
| Coil retention | Upper/lower shoulder, groove or mechanical collar; independent of internal-core retention. |

Changing the coil-contact OD must not silently resize a bowl interface, a thread, or the minimum wall thickness. The dependency model should distinguish independent dimensions from derived dimensions and show why a proposed edit conflicts with another feature.

### 3.2 Injector and diffuser support

Use an outlet-interface abstraction with interchangeable presets:

- **Injector:** male insertion geometry with editable taper or cylindrical profile, major/minor diameters, engagement length, insertion stop, outlet bore, lead-in, and clearance.
- **Diffuser:** over-bowl or shoulder seating geometry with editable mating diameter, overlap depth, rim clearance, contact land and exit distribution.
- **Custom:** explicit diameters/profile points and a reference datum.
- **Modular hybrid:** the same core and shell can accept different outlet adapters. A single physical nose that fits both interface types is an optional later design, rather than an assumption of universal fit.

Use a fixed axial datum and a documented angular reference. Store all design geometry in millimeters, while allowing inch input and alternative display units. A taper needs a defined mathematical convention, not just a “14 mm” or “18 mm” label.

### 3.3 Handle and screw features

Support zero, one, or several handle attachment features. Each needs:

- Hole/thread diameter, pitch, thread family, handedness and engagement depth.
- Axial height, azimuth, axis direction/tilt, radial position and boss dimensions.
- Blind versus through hole, counterbore/countersink, root clearance and wall remaining.
- Keep-out volumes for the coil, lead exit, airflow, screens and internal core.
- Manufacturing mode: pilot hole for subsequent drilling/tapping, finished machined hole, or explicitly modeled printed thread.

Offer common hardware choices such as M3 × 0.5, M4 × 0.7 and M5 × 0.8, plus editable custom definitions. These are general fastener choices, not claims about any manufacturer's handle thread. Accu's product data substantiates these metric pitches. [R18]

Do not model threads only as cosmetic annotations when a user requests printable threads. For small functional holes, the default manufacturing proposal should preserve a pilot/allowance and document the final thread operation. A nominal pitch is insufficient to define the complete thread geometry and fit.

## 4. Internal geometry families

| Profile | Design role | Adjustable features | Planned sequence |
| --- | --- | --- | --- |
| Straight passages / simple fins | Easy-to-inspect control geometry. | Passage size/count, fin spacing, thickness, axial length. | Feasibility spike and every benchmark. |
| Gyroid TPMS | Repeatable continuous mathematical surface; useful initial lattice. | Cell size, orientation, density/threshold, core extent, thickness treatment, radial/axial grading. | First biomorphic profile in MVP. |
| Vascular / leaf-vein branching | Nature-inspired distribution and thermal-bridge network. | Branch generations, angle, radius law, spacing, root locations, taper and terminal opening size. | Second initial profile, subject to manufacturability gate. |
| Coral-like branching | Connected, potentially stochastic structural network inspired by the reference. | Seed, branch density, radii, smooth unions, shell contacts, minimum feature and open volume constraints. | Experimental alpha after gyroid. |
| Honeycomb / gill-like fins | More structured nature-inspired comparison. | Cell/channel dimensions, fin angle, corrugation, pitch and thickness. | Follow-on profile pack. |
| Diamond / Primitive TPMS | Alternative implicit surfaces for comparison. | Same common lattice controls with profile-specific coefficients. | Follow-on; no automatic performance ranking. |

Gyroid and related TPMS shapes are mathematical/biomorphic profiles. Vascular and coral-inspired profiles have a more direct biological design analogy.

**Important geometry requirements:**

1. A selected profile must create a real three-dimensional solid that can be exported. A shader pattern or slicer infill setting is insufficient.
2. A gyroid sheet can divide the void into separate networks. Inlet/outlet and powder-access design must account for every network after clipping to the head envelope.
3. An implicit threshold is not the same as constant wall thickness in millimeters. Calibrate or re-distance the field, then measure the result. The UI must distinguish density/threshold from verified thickness.
4. Cropping a branching pattern can create isolated metal islands or sealed pockets. Validate both solid connectivity and void accessibility.
5. An integral core requires finite thermal/mechanical contact with the shell. Point contacts are invalid construction.
6. Stochastic profiles must regenerate from a stored seed and geometry-engine version.
7. Estimated porosity, surface area and thickness are resolution-dependent. Record resolution and perform convergence checks before treating these as manufacturing measurements.

## 5. Recommended software stack

### 5.1 Primary stack

| Layer | Recommendation | Reason and boundary |
| --- | --- | --- |
| Application | TypeScript, React, Vite; responsive PWA | Form-heavy editing, static hosting, local use, installable shell where supported. Lock stable compatible versions during Phase 1. |
| 3D viewer | Three.js with React Three Fiber and selected Drei controls | Integrates the viewer with React controls; supports demand rendering and performance adaptation. [R11] |
| Graphics baseline | WebGL 2, capability detection | Three.js documents WebGL 2 as the renderer baseline. WebGPU can be evaluated later and must not gate core use. [R12] |
| Solid geometry | Manifold / manifold-3d WebAssembly | Browser-capable triangle-solid operations and implicit level-set construction; suitable for printable lattice meshes. [R13], [R14] |
| Background execution | Dedicated Web Worker, typed request/response messages | Keep expensive geometry off the UI thread. Cancellation may require worker termination/restart if the selected build lacks cooperative interruption. |
| Shared model | Versioned JSON Schema, generated/validated TypeScript types, portable JSON project files | One explicit unit system and clear migrations. Geometry should not depend on viewer state. |
| State / local saving | Small React store, IndexedDB, explicit JSON import/export | Autosave and undo without an account. Persistent browser storage can be evicted, so downloaded projects remain first-class. |
| Heavy exports | Optional Node worker/container running the same pinned TypeScript geometry package and WASM build | Offload high-resolution builds without implementing a different shape algorithm. Local CLI/self-hosting remains possible. |
| Verification | Vitest for geometry invariants; Playwright and real-device runs for workflows | Focus on topology, dimensions, portability, export round trips and device limits. |
| Delivery | Static frontend plus optional containerized compute service | Local-only operation first; no mandatory database or auth service. |

Manifold's API exposes level-set construction, solid operations and mesh measurements. It also requires explicit release of WASM-owned geometry objects; resource lifetime is part of the worker design. [R14]

The viewer is not the geometry kernel. Viewing meshes can be reduced for interaction, but the manufacturing export must be generated separately from the saved parameters at an explicit quality setting.

### 5.2 Alternatives evaluated

| Option | Suitable role | Decision |
| --- | --- | --- |
| Babylon.js | Alternative browser viewer with documented WebGL/WebGPU support. [R15] | Viable; Three.js/R3F is the initial choice for the React editor. Revisit only if the spike identifies a material limitation. |
| OpenCascade.js / a higher-level OCCT wrapper | Precise CAD envelope, machining features, B-rep workflows. [R16] | Reserve for an exact-CAD phase. Do not assume that a very dense TPMS should become thousands of B-rep faces. |
| Python + CadQuery + FastAPI | Optional server-side exact shell/adapter generation and STEP workflows. CadQuery documents STEP, STL and 3MF export. [R17] | Add when exact mechanical CAD becomes a proven requirement; avoid a second mandatory modeling stack in the initial app. |
| Full server-side CAD from day one | Larger resource envelope. | Adds hosting, privacy and operational cost before browser feasibility is established. Keep as a fallback, not the MVP dependency. |
| WebGPU-only geometry/rendering | Potential acceleration. | Experimental follow-on; benchmark before making it part of required functionality. |

### 5.3 Mobile and accessibility requirements

Target current iOS Safari and Android Chrome plus desktop Chrome, Firefox, Safari and Edge. Test actual devices; browser support claims do not establish usable performance.

Provisional performance goals, to confirm during the spike:

- Routine orbit/pan at approximately 30 fps on the agreed midrange-phone fixture.
- Ordinary dimension changes produce a coarse result within about 1 second after debouncing.
- Typical lattice changes produce a coarse result within about 3 seconds.
- Visible quality settings, progress, cancellation and a recoverable low-memory failure.
- Adaptive pixel ratio, capped viewing triangle count, demand rendering, simple materials and limited transparency.
- Single-thread WASM path first; optional parallel builds must not be required for use.
- No geometry work on every pointer event. Track job IDs, discard stale results and retain the last valid model.
- A touch-friendly bottom sheet on narrow screens; numeric entry alongside sliders; sufficiently large tap targets.
- Keyboard controls, screen-reader labels, units in every field, non-color status labels and a dimension/parameter summary independent of the 3D canvas.
- If 3D is unavailable, preserve editing/import/export of the project recipe and explain the device limitation.

These are proposed acceptance targets, not measured performance.

## 6. Geometry and export pipeline

1. Parse a project recipe, resolve pinned presets, convert units and validate ranges.
2. Resolve constrained dimensions and mechanical feature keep-outs.
3. Build the shell, outlet module, handle bosses and core construction.
4. Generate the chosen lattice/branch field within a bounded domain.
5. Create solids, perform unions/subtractions and reject geometry errors.
6. Evaluate connected components, passage access, wall/strut limits, coil and thread collisions.
7. Create a reduced viewing mesh for inspection and cross-sections.
8. On export, regenerate at the chosen manufacturing resolution.
9. Validate exported geometry through an independent importer/validator and package the parameters and build record.

Do not claim triangle-for-triangle reproducibility across browser/Node platforms until the spike establishes it. Compare geometry by dimensions, volume, topology, tolerances and canonicalized outputs where practical.

### Export contract

| Output | Purpose | Scope |
| --- | --- | --- |
| 3MF | Preferred mesh manufacturing container with explicit units and named components. | MVP, using the broadly supported core mesh representation rather than requiring lattice/volumetric extensions. [R19] |
| Binary STL | Fallback requested by many print-service workflows. | MVP; accompany with explicit millimeter instructions and round-trip checks. |
| Project JSON | Editable parametric source of truth. | MVP; includes schema, presets, geometry version, seed and export quality. |
| Manufacturing notes | Dimensions, component list, material/process choice, post-machining features, validation status and export hash. | MVP; readable text/HTML initially. |
| GLB | Lightweight inspection/sharing representation. | Optional; not the source of manufacturing geometry. |
| STEP | Exact mechanical shell/adapter CAD where represented analytically. | Later phase. Do not promise an exact editable STEP version of the full implicit lattice. |

Manifold's documentation includes a 3MF exporter path. Validate library packaging and browser/Node operation in the spike rather than assuming the documentation implies a drop-in application dependency. [R20]

A valid mesh is necessary but does not establish that a part can be printed, cleaned, fitted hot, or used in an inhalation airpath.

## 7. Manufacturing and physical qualification

### 7.1 Process profiles

Begin with laser powder-bed fusion as the reference process. Store process- and supplier-specific limits rather than hardcoding a universal metal-printing minimum.

Each profile needs minimum supported/unsupported wall and strut sizes, minimum channel/powder access sizes, overhang guidance, dimensional allowance, achievable finish, orientation, accessible machining surfaces, and inspection options.

Protolabs' guidance identifies supports, orientation, close-tolerance post-machining and internal-channel geometry as relevant constraints. Its published numerical limits describe its process conditions, not universal guarantees. [R21]

The configurator should identify sealed cavities and inaccessible internal supports, estimate remaining wall around grooves/threads, and provide a cutaway/powder-path inspection view. Grid flood-fill is an initial screening method; its resolution and limitations must be stated.

A passage that is topologically connected can still be too narrow or tortuous to depowder. Validate representative coupons and actual parts. Complex internals may need CT or another agreed inspection method; Protolabs describes CT as a way to examine internal features, defects and residual powder. [R22]

### 7.2 Materials and assembly

Initial material candidates are 316L stainless steel and identified titanium grades; copper and copper-based alloys are out of scope. Record alloy and manufacturing history explicitly, since each material/process combination has distinct thermal and mechanical behavior. Grade 2 titanium used in existing machined heads does not by itself validate a printed titanium process.

Material data used for mass or thermal estimates must identify its source and temperature range. A first manufacturing partner should help choose printable material/process candidates and the required cleaning/finishing and airpath qualification work.

Use test coupons for:

- Coil-contact diameter and hot-fit allowance.
- Injector/diffuser seating and release after thermal cycling.
- Thread pilot, tapping allowance and engagement.
- Representative thin wall, branch junction and internal passage.
- Core attachment and repeated assembly/disassembly.

### 7.3 Bench comparisons

Use an external air source/flow measurement fixture and the same coil, shell, power conditions and outlet module when comparing internal cores.

Provisional flow points such as 5, 10, 20 and 30 L/min can structure initial test planning; establish the actual draw envelope with measurements before acceptance criteria are fixed.

Measure pressure drop against flow, outlet-air temperature over a draw pulse, axial/radial temperature distribution, warm-up, recovery, external/handle temperatures, mass and dimensional changes. Document the controller setpoint separately from measured shell/core/air temperatures.

Compare both equal-envelope designs and, where practical, equal-mass designs. A removable core introduces contact resistance that must be measured or modeled explicitly.

The first app may report geometry metrics and documented estimates. Quantitative thermal/flow predictions belong behind calibrated models. Later CFD should include conjugate heat transfer, transient draws, surface roughness, core-shell contacts and mesh-independence studies. Do not label an illustrative animation as a simulation.

Manufacturing and airpath qualification precede human-use prototype evaluation. Public experimental designs can be distributed with clear status labels, without presenting them as validated performance presets.

## 8. Preset registry and evidence

Separate the following registries:

1. Coil/heating hardware.
2. Head-to-bowl interfaces.
3. Screens, rings, fasteners and retention parts.
4. Core profiles and parameters.
5. Material/process profiles.
6. Tested complete assemblies.

Every dimensional field should carry its unit, source, source date, hardware revision, evidence class and uncertainty/tolerance when known. Avoid one confidence label that hides missing critical dimensions.

Suggested statuses:

- **Published nominal:** manufacturer family/size recorded; detailed fit incomplete.
- **Measured:** part measurements and instrument/resolution recorded.
- **Fit checked:** cold assembly tested against named hardware samples.
- **Thermal-cycle checked:** hot/cold seating, release and retention evaluated.
- **Manufacturing qualified:** process-specific evidence attached.
- **Performance characterized:** repeatable bench results linked.

Unknown dimensions remain null or absent; never fill them with plausible-looking numbers. Incomplete nominal candidates may be shown as research references, but must not generate a claimed compatible part.

A published compatibility preset should retain the exact evidence and hardware revisions. User overrides create a custom derivative rather than silently altering the canonical preset.

The repository package includes candidate data to begin this registry. It is deliberately not a production-compatible preset library.

## 9. Phased delivery

Estimates below are preliminary engineering effort for one experienced full-time developer, with mechanical/AM specialist input. They are not calendar commitments or a manufacturing quote.

| Phase | Effort estimate | Deliverables | Exit gate |
| --- | --- | --- | --- |
| 0 — Interface and process definition | 1–2 engineering weeks | Select actual 20/25 mm hardware samples, 18 mm injector and 22 mm diffuser reference parts; measurement protocol; material/process shortlist; first benchmark envelope. | Required dimensions identified; no unknown fit geometry disguised as defaults; one feasible prototype route identified. |
| 1 — Geometry and mobile feasibility | 2–3 weeks | Primitive shell, one outlet, handle boss, simple control core and gyroid; worker preview; 3MF/STL round trip; real-phone resource tests; kernel decision record. | A reference part generates valid geometry; lattice connectivity/thickness are checkable; exports import independently; mobile budget demonstrated or architecture revised. |
| 2 — Parametric mechanical editor | 3–4 weeks | Guided workflow, body/coil fit, both outlet types, retention features, handle holes/threads, cross-sections, undo and project saving. | Critical dimensions survive edits; invalid combinations are explained; provisional measured presets work through the complete workflow. |
| 3 — Biomimetic design and manufacturing alpha | 3–5 weeks | Gyroid controls, branching profile, experimental coral profile, manufacturing-quality export, process checks and build record; optional compute fallback only if Phase 1 warrants it. | Several bounded profile/assembly combinations export and pass geometric/DFM screening; draft files accepted for manufacturer review. |
| 4 — Print, bench and preset validation | 2–3 software weeks; allow 3–6+ calendar weeks for fabrication/testing | Coupons and modular prototypes, fit/thermal-cycle records, pressure/temperature measurements, revised process limits and characterized presets. | Manufacturer/bench evidence supports the qualified preset labels; remaining limitations documented; no unsupported “optimized” claims. |
| 5 — Open source beta | 2–3 engineering weeks | Accessibility/device QA, setup and self-hosting docs, examples, contribution guide, dependency notices, release packaging and public repository launch. | A new user can select a documented preset, customize it, inspect it, export it and reopen the recipe using the published instructions. |

Total proposed engineering effort: approximately **13–20 developer-weeks**, plus specialist work and prototype fabrication/testing. Some physical work can overlap later software work. Scope after the feasibility spike may narrow or expand these estimates.

A technical demonstration ends after Phase 1. A usable design alpha ends after Phase 3. A characterized public beta requires Phases 4–5.

### Explicit follow-on phases

- Calibrated thermal/flow models, parameter sweeps and multi-objective optimization.
- More heating hardware, exact proprietary interface measurements and thermal retention variants.
- Hybrid loose-ball/lattice cores.
- Exact mechanical STEP generation.
- Advanced graded TPMS, gill profiles and further nature-inspired families.
- Multi-material manufacturing only after a feasible, accessible production route is demonstrated.
- Optional community preset sharing/review and a design gallery. Accounts and social features are not core CAD dependencies.

## 10. Definition of the first usable release

A user on the agreed Android and iOS fixtures can:

1. Choose a documented coil/heating family and a measured head-to-bowl interface.
2. Edit body diameter/length, coil contact area, retention geometry and handle attachment.
3. Choose at least gyroid and one branching-family core; compare a simple reference.
4. Inspect a sectional view, dimensions and geometry/manufacturing checks.
5. Save the editable recipe and export a validated 3MF or STL plus manufacturing notes.
6. Reopen that recipe and reproduce the design within the documented geometric tolerance.

Core regression cases must cover minimum/maximum supported dimensions, hole/coil collisions, insufficient groove walls, disconnected core fragments, sealed voids, thin passages, invalid threads, stale worker results, low-memory recovery and export units.

Initial numerical targets for tessellation and minimum-feature sampling belong in Phase 1 experiments, not in compatibility promises. Keep mesh approximation, fabrication tolerance and assembly clearance as three separate concepts.

## 11. Initial repository structure and governance

Public repository: **dayhawk-labs/RootVape**.

The planning package contains:

- README.md — project intent and starting sequence.
- docs/PROJECT_SCOPE.md — this sourced scope.
- docs/ARCHITECTURE_DECISION_001.md — proposed kernel/runtime decision.
- docs/INITIAL_BACKLOG.md — phase-linked work items and acceptance criteria.
- data/preset-candidates.json — non-operational research candidates.
- data/MEASUREMENT_PROTOCOL.md — how candidates become measured presets.

Proposed later source layout: apps/web; packages/design-schema; packages/geometry; packages/presets; packages/export; packages/validation; optional services/compute; fixtures; docs.

See [licensing](../README.md#licensing) for the software, hardware and independent output distinction.

Commit factual interface measurements and original generators; do not assume that a publicly visible commercial product includes redistributable CAD.

**Repository status:** this repository begins with the sourced project scope, architecture proposal, phased issue drafts, measurement protocol and preset research inventory. Application implementation follows the phase gates in this document.

## 12. Decisions that remain open

| Decision | Recommended initial assumption | Resolves in |
| --- | --- | --- |
| Replace balls or supplement them? | Printed core first; retain packed-ball control; reserve hybrid mode. | Phase 0 product decision. |
| First hardware samples? | One 20 mm coil family and compatible 18 mm injector / 22 mm diffuser references; separately measure one 25 mm family. | Phase 0 inventory. |
| Integral or removable core? | Removable research cartridge first; integral option remains in schema. | Phase 1 thermal/manufacturing assessment. |
| Material and manufacturer? | Evaluate 316L and identified titanium grades; choose one documented alloy/process and accessible LPBF partner first. | Phase 0–1 DFM discussion. |
| Browser-only final export? | Try local exports first; add optional shared-engine compute if necessary. | Phase 1 measured device results. |
| How much simulation in v1? | Geometry metrics and measured preset data; calibrated predictive tools later. | Phase 4 evidence. |
| Public license? | AGPL-3.0-only software; CERN-OHL-S-2.0 hardware designs. | Preserve notices. |

## Sources

Sources were consulted on October 19, 2026. Statements from manufacturer product pages establish published nominal information only. Research on other exchanger sizes, fluids and boundary conditions establishes design mechanisms, not vaporizer performance. Stack choices, proposed parameters, effort estimates and acceptance gates are recommendations made in this scope.

[R1]: https://www.metal-am.com/articles/case-study-the-development-of-a-multi-material-heat-sink-by-additive-manufacturing-using-aerosint-technology/
[R2]: https://research.birmingham.ac.uk/en/publications/bio-inspired-heat-exchanger-fabricated-using-additive-manufacturi/
[R3]: https://experts.umn.edu/en/publications/data-driven-optimization-additive-manufacturing-and-thermohydraul/
[R4]: https://elib.dlr.de/220823/1/Design%20Assessment%20and%20Test%20of%20Compact%20Gyroid%20TPMS%20Heat%20Exchanger%20with%20Embedded%20Coolant%20Channels%20for%20LTPEM%20Fuel%20Cell%20Powered%20Regi.pdf
[R11]: https://r3f.docs.pmnd.rs/advanced/scaling-performance
[R12]: https://threejs.org/docs/pages/WebGLRenderer.html
[R13]: https://github.com/elalish/manifold
[R14]: https://manifoldcad.org/docs/jsuser/classes/Manifold.html
[R15]: https://www.babylonjs.com/specifications/
[R16]: https://ocjs.org/
[R17]: https://cadquery.readthedocs.io/en/latest/importexport.html
[R18]: https://i.accu.co.uk/documents/marketing/Thread-Size-Sheet-V2.pdf
[R19]: https://3mf.io/spec/
[R20]: https://manifoldcad.org/docs/jsapi/modules/lib_export-3mf.html
[R21]: https://www.protolabs.com/resources/design-tips/how-to-design-and-manufacture-metal-3d-printed-parts/
[R22]: https://www.protolabs.com/resources/design-tips/post-processing-for-metal-3d-printing/

- [R1 — Supplied multi-material heat sink case study][R1].
- [R2 — Vascular-inspired air-side exchanger, University of Birmingham][R2].
- [R3 — Gyroid optimization and experimental validation, University of Minnesota][R3].
- [R4 — Air-side gyroid geometry tradeoffs, DLR conference abstract][R4].
- [R5 — Cannabis Hardware B1 published components](historical nominal reference).
- [R6 — Cannabis Hardware injector description and screen](historical nominal reference).
- [R7 — QaromaShop Taroma 3.0 published components](historical nominal reference).
- [R8 — Vapvana heater/profile explanations](historical nominal reference).
- [R9 — Vapvana 25 mm heating-dock product](historical nominal reference).
- [R10 — Vapvana bowl and screen components](historical nominal reference).
- [R11 — React Three Fiber performance guidance][R11].
- [R12 — Three.js renderer requirements][R12].
- [R13 — Manifold project, packages and license][R13].
- [R14 — Manifold geometry API][R14].
- [R15 — Babylon.js rendering capabilities][R15].
- [R16 — OpenCascade.js web CAD approach][R16].
- [R17 — CadQuery import/export capabilities and limits][R17].
- [R18 — Accu metric thread reference][R18].
- [R19 — 3MF specification suite][R19].
- [R20 — Manifold 3MF export interface][R20].
- [R21 — Protolabs metal AM design guidance][R21].
- [R22 — Protolabs inspection and post-processing guidance][R22].
