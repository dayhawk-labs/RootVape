# RootVape

A browser-based parametric designer for biomimetic heat exchanger heads. Adjust the body, bowl interface, internal structure and handle mount, inspect the actual 3D geometry, and export the model and editable project.

This is software prototype 0.19.0. Geometry and screening results are not physical safety validation or manufacturing approval.

**Browser demo:** Designs stay in this browser unless you export them. Save a project file before switching devices, sites or browsers.

[Open the browser demo](https://dayhawk-labs.github.io/RootVape/)

## Licensing

Copyright 2026 dayhawk (EntExchange). These licenses cover different material:

* Application code, including the algorithms and preset loader, and general documentation: [AGPL-3.0-only](LICENSE).
* RootVape hardware designs, including the default design, starter designs, hardware presets and their design drawings and parameters, whether in code or data: [CERN-OHL-S-2.0](LICENSES/CERN-OHL-S-2.0.txt). See the [hardware notice](LICENSES/NOTICE.txt). Third-party material retains its own terms.

You can experiment privately or sell covered products. When distributing covered designs or products, retain notices, document changes and supply complete source as the hardware license requires. STL ZIP and 3MF packages include the notice and license; keep them with the design. An independent design is not covered merely because you used this tool.

## 0.19.0 compact blind handle mount

The default mount now blends a flat tapping face into the mounting ring, replacing the projecting cylindrical boss. **The hole stays blind, with continuous metal separating it from the air bore.** All common 16/20/25/30 mm coil examples use the compact mount.

**Handle mount → Thread preparation** offers **Compact · supplier-finished blind thread** and the retained **Reinforced · drill and tap stock** workflow. Supplier mode specifies a nominal pre-tap bore and a requested finished thread; it does not impose a universal drill-out allowance or claim a rough printed hole can be tapped directly. The supplier must accept the bore finish, engagement and tooling within the blind-depth envelope. Both workflows export the thread specification, material and machining datum. Detailed dimensions and custom threads remain available.

The 20 mm #10-24 example reduces projection from 10.9 to 5.0 mm while retaining 2.1 mm nominal backing (1.5 mm after the dimensional reserve). Existing projects retain their geometry; select **Refine to compact blind mount** to re-size an older reinforced mount. No through-hole option is generated.

![Actual before/after meshes and blind section](docs/images/compact-0190.svg)

See [the compact mount design and validation](docs/COMPACT_HANDLES_0190.md).

## 0.18.0 tap-ready mounts and logo

**Handle mount → Thread standard** offers #10-24 UNC, #10-32 UNF, M4 × 0.7, M5 × 0.8, M6 × 1.0 and custom cutting-tap plans. The common #10-24 option sizes a local flat-faced pad, an undersized printed pilot, full thread engagement, tap runout, drill-point space and surrounding stock. Supplier size allowances and selected metal remain explicit; invalid tap-ready stock/material plans block export. Detailed dimensions remain editable.

The 16/20/25 mm complete-head examples now use #10-24 tap-ready mounts. The 30 mm examples and three older pattern studies retain their original pilot geometry, labelled **Legacy pilot**: the tested 30 mm pad revisions did not clear the powder screen and were not promoted. Thread selection remains available for custom studies. All 21 offered starting points still clear their actual Fine gate. Schema-18 files preserve machining settings; older files keep their physical geometry.

STL/3MF exports include `handle-machining.json` and a text plan with the thread callout, selected metal, original-CAD face/axis and machining depths. Threads are cut after printing; the print contains no helical thread. See [scope, measured stock and manufacturing limits](docs/TAPPING_0180.md).

The new filled root/leaf mark shares canonical paths across the header, favicon and standalone [mark](public/rootvape-mark.svg) / [wordmark](public/rootvape-logo.svg). EntExchange attribution and the sans-serif forest palette remain. See the [logo size review](docs/images/logo-0180.svg).

## 0.17.0 interface consistency

RootVape keeps its forest-green palette and now displays **by EntExchange** in the header as well as Credits. Wordmarks, headings, measurements and form labels share a sans-serif font stack. Native disclosures and model menus share one SVG chevron, and every core profile has a vector illustration in the same outline family. Select arrows and the installed app mark are generated from the same source paths.

The interface also has consistent action buttons, labelled plot/map swatches, clearer secondary text and larger mobile controls. Existing advanced settings, geometry and project files remain available. `npm run build` verifies that the shared assets are current; use `npm run sync:ui-assets` after changing the canonical paths. See [the UI pass and source reference](docs/UI_0170.md).

## 0.16.0 airflow evidence

**Heat exchanger → Airflow connectivity & bypass study** maps internal air regions between the intended ports, estimates core surface bordering spanning air regions, and reports grid-clearance and straight axial sight. Run it on demand in a cancellable local worker. Geometry and clearance edits invalidate old evidence; navigation preserves the study. A standalone insert assumes a cylindrical receiving housing.

**Design goals → Area to compare** selects total exposed area or estimated connected area. Optional twist exploration adds relative 60°, 120° and −60° studies alongside scale/density variation, within the manual ±720° bounds. Up to fourteen variants are attempted. Detailed controls remain available. Schema-16 projects retain exposed-area goals and fixed-twist intent; schema-17 saves the new choices.

All 21 starting points now display Fine-mesh density, connected-area estimates and clearance evidence for their exact recipes. Their physical geometry is retained: a higher-area candidate can lose clearance evidence. Browser and CLI export packages include an `airflow-study.json` record for outputs containing a core. Connectivity is not a flow-rate, bypass-percentage or heating prediction; spanning regions can include dead-end branches.

See [methods, comparisons and verification](docs/AIRFLOW_0160.md).

## 0.15.0 design goals

**Heat exchanger → Design goals** optionally explores measured density and exposed surface area together, inside the current hardware. Set a density range, then maximize area or request an area target. Gyroid/diamond candidates are compared with actual Fine cutaways and sampled constraints. Applying a candidate changes only the core; the detailed manual controls remain available under **Advanced geometry**. Goal misses are informational for manual design.

Goals are portable in schema-16 projects. Search runs in a cancellable local worker and ignores stale results after edits. See [workflow, measured comparisons and limits](docs/DESIGN_GOALS_0150.md).

## 0.14.0 workflow update

- Starting point first, then project details and the Envelope → Bowl interfaces → Heat exchanger → Handle mount → Print checks sections.
- Six visible nominal coil choices: 16, 20, 25, 30, 35 and 40 mm. Generic measurement guidance replaces manufacturer and retailer links.
- Sixteen complete-head examples: injector, diffuser and both dual-interface orientations for each 16/20/25/30 mm coil class. Every offered recipe passes the full Fine geometry/clearance gate.
- New interfaces start with the largest bore permitted by their geometry and selected process wall limits; custom smaller bores stay editable.
- Automatic/top/bottom handle rings with insertion-route and contact-span checks. Automatic chooses the wider connection; equal widths keep the top ring.
- Finer pinecone louvers: smaller petals and center spine, 2 mm slots, 300° row twist, and a connecting peripheral band. Genuine schema-14 recipes retain their original geometry.
- Smaller, quieter XYZ gizmo and credits for [EntExchange.org](https://EntExchange.org).

See [workflow and screening evidence](docs/WORKFLOW_0140.md).

## Run the designer

Use Node.js 22.22.2+ on the 22.x line, 24.15+ on 24.x, or 26+.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. To test on a phone on the same network, use the host computer's LAN address and Vite's port. HTTPS or localhost is required for service-worker installation; ordinary LAN HTTP still supports editing and exports.

```sh
npm test
npm run build
```

The production app is in `dist/`. Serve that directory with a static HTTP host. It includes a manifest and an offline cache; offline use requires a successful initial cache installation. There is no account, upload service or external geometry API.

## What works

- Compact experimental 20/25 mm starters with injector or diffuser geometry. Body length matches the nominal 20 mm heated band, with lower-flange allowance where required. The 20 mm diffuser starter uses wired inlet-end installation.
- Wired/wireless selection, head-handle omission in wired mode, editable coil dimensions/allowance and axial installation checks. Known coil collisions block full-head/shell export.
- Adjustable body diameter, length and wall, plus an optional stop shoulder above the body/contact zone.
- Independent injector taper or diffuser skirt dimensions and air bore.
- Gyroid and straight-channel cores with cell size, density, optional upper setback and a separate outlet-plenum height. New templates use zero upper setback and a 3.6 mm outlet plenum; older projects preserve their former gaps.
- Optional internal core extension with adjustable depth/diameter, ending at or above the outlet tip. New stems stop 2 mm above the tip; no core protrudes into the herb space.
- Fused-head, separate core/shell, retrofit core-only and shell-only print outputs. Independent cores have adjustable diametral clearance; gyroid/diamond/honeycomb cores use a peripheral sleeve and fin families share a central hub.
- A short, radially thick mounting ring at the top or bottom end, with automatic placement at the wider connection and a blind side pilot outside the usable coil span. Legacy tab/full-ring/sidewall mounts remain importable and adjustable.
- Calculated slider/numeric limits, grey unavailable slider regions and inline input errors.
- Full-viewport mobile 3D workspace with a draggable, snapping bottom sheet, collapsible control groups, scroll-protected sliders, descriptive pattern cards and continuously visible core area/density in the corners. Projection framing follows the uncovered area without resetting orbit or zoom.
- Twenty-one starting presets gated by the actual Fine manufacturing scan: two retrofit inserts, sixteen complete heads covering four common coil classes and both interface orientations, and three pattern studies. All nine pattern generators remain selectable in Internal profile. Historical studies remain loadable through project recipes.
- Assembly, cutaway, capped solid-section, permanent Ghost and core-only views with touch orbit/pan/zoom. Section caps keep flat normals and uniform color, with no smoothing into curved walls.
- Aspect-aware camera fitting keeps the complete model in view on portrait and landscape screens.
- Worker-based generation with cancellation, bounded sampling work and current-design-only previews. Outdated or invalid models and measurements are hidden.
- CAD-aware display normals and a single material-tagged assembly boundary to preserve creases and avoid overlapping display faces.
- Local autosave, undo/redo, project JSON save/open, and schema validation.
- Print checks with dated supplier/material references, per-part dimension comparisons, cold-fit tolerance stacks and pass/warning/unverified results.
- Automatic Fine screening for exact preset recipes, plus on-demand scans for custom designs. Automatic geometry findings are shown separately from support, retention and supplier reviews; their original findings and next steps stay visible.
- Measured core air-contact area, metal volume, solid density and porosity, plus an editable heat/draw reference study with saved assumptions and sampled open-area sections.
- 3MF and STL ZIP exports with the project, build notes, core-study data and human-readable/JSON manufacturing reports.
- Detailed export regeneration, independently checked for a closed, oriented mesh and exactly one connected solid per print part.

The cutaway and solid section are viewing modes. Export contains the complete selected print bodies. Every 3MF body is placed on Z=0; multiple bodies sit side by side. `Metadata/print-placement.json` records their translations from CAD coordinates. STL packages contain one file per part in original CAD coordinates. Select **Export** to prepare a detailed file, then **Download** to save it; the final download happens on your tap for mobile-browser compatibility.

## Release history

Save your project first. Stop Vite with Ctrl+C, download a fresh repository ZIP, extract it into a new folder and run `npm ci` followed by `npm run dev` there.

Version 0.13.0 revises the core-pattern system: true 3D vascular junctions, alternating pinecone petals with round-ended openings, full-section sheet ends, and twist up to **±720°**, including gyroid and diamond. New complete-head starters use curved sheets. Promoted recipes pass the unchanged full Fine scan, stay at **45–55% metal**, and are screened for straight axial openings. Saved v1–v13 recipes keep their original generator until you explicitly select a revised pattern. See [construction, visual review, measurements and limits](docs/PATTERN_REVISION_0130.md).

Patch 0.12.1 expands the hardware catalog to **16/20/25/30 mm coils**, with **35/40 mm studies under Advanced**, and **10/14/22/23 mm diffuser families plus a 12 mm custom straight-stem study**. Barrel, axial and custom coil shapes are separate from size. Axial coils require their measured bottom opening; a zero or obstructed opening blocks head export. Socket diameter allowance and thin/body-width skirts are editable on either end. A new **16 mm compact injector** starter clears the full Fine screen at 47.5% core metal. Schema v13 preserves old geometry with zero added socket allowance and body-width skirts. See [sizes, construction, fit checks and evidence](docs/EXPANDED_HARDWARE_0121.md).

Version 0.12.0 adds quick choices for 20/25/30 mm coil classes and 14 mm / 18–18.8 mm injector / 22 mm diffuser families. **Envelope → Coil size** sets the nominal bore and sizes the body for your entered clearance and heated length. **Bowl interfaces** selects bottom and top connections independently; the top may remain open. Exact dimensions live in the respective **Advanced** sections. Ports have real seating shoulders and upper/lower airflow space; coil installation checks include both ends. Hardware choices are editable dimension starts, separate from the fully screened starting recipes. Changing hardware requires new checks. Schema v12 preserves older geometry with the top connection disabled. See [research, scope, actual meshes and validation](docs/HARDWARE_INTERFACES_0120.md).

Patch 0.11.4 replaces empty stacked-honeycomb layer gaps with adjoining A/B slabs and full alternating cell-to-junction offsets. All nine starting presets now use offset layers, helical hex passages or twisted fins, while clearing the automatic Fine screen at their saved settings (45.9–54.2% core metal). The view-mode arrow matches Fine/Fast, the separate isometric button is removed, and the axis gizmo sits against the right edge. Schema v11 preserves older spaced layers with an explicit legacy mode. **Reselect a preset to load the new geometry.** See [actual mesh sections, checks and migration](docs/ADJOINING_0114.md).

Patch 0.11.3 corrects the preset/check mismatch. All nine offered recipes clear the full automatic Fine screen at their saved JLC316L settings and stay within 45–55% core density. Four head starters now use straight honeycomb; the gill head has wider, straight passages. Selecting a preset loads its entire tested recipe and runs the Fine checks automatically. Existing custom/saved projects keep their settings: **select a preset again to load the corrected recipe**. Support/removal and core-retention findings stay visible under Fabrication reviews; a clear automatic screen is not print approval. See [the gate, actual sections, held-back studies and remaining limits](docs/PRESET_GATE_0113.md).

Patch 0.11.2 replaces swept stacked honeycomb with flat alternating grids and open layer gaps. It adds direct retrofit sizing, optional outer core walls, adjustable hub/bore geometry, two regression-screened starter inserts and a compact model-view menu. The camera gizmo now uses a single isometric cube button instead of a second dropdown. See [actual meshes, screening evidence and remaining limits](docs/STACKED_RETROFIT_0112.md), the [future registered sheet-stack proposal](docs/REGISTERED_SHEET_CORES.md) and the [versioning policy](docs/VERSIONING.md).

Patch 0.11.1 refines pinecone roots/tips, independent connecting sleeves and stacked-honeycomb entrance/exit runs. Exact dead-end construction cells can be filled with metal, separately recorded from sealed pockets. A rotating CAD-axis gizmo and accessible view list preserve pan and zoom. See [actual Fine-mesh comparisons, measured tradeoffs and verification limits](docs/LAYERED_ENDS_0111.md) and the [release-numbering policy](docs/VERSIONING.md).

Revision 0.11 makes the bottom ledge adjustable and connects its warning to a real geometry repair. New studies start at 1.5 mm; imported v1–v8 designs preserve their original 1.2 mm ledge. Thin-spot findings can mark the scanned location in Ghost view without resetting the camera; mobile controls collapse to reveal it. Project schema is now v9. See [geometry changes, actual section renders and verification limits](docs/GEOMETRY_011.md).

Revision 0.10 adds plain-language check meanings and next steps, issue-specific recipe changes, persistent check/export errors, stronger recipe/scan/mesh identity checks and independent connected-surface checks at export. Repeated mesh analysis runs off the UI thread and is reused during editing; check workers receive only the geometry they need. The STL writer avoids per-triangle allocations. Updated dependencies clear the current advisory audit. See [the comprehensive audit, benchmarks and remaining work](docs/AUDIT_010.md). That release retained schema v8.

Revision 0.9 restores the descriptive pattern cards within a single collapsible group, replaces the native preset menu with categorized cards, and moves mobile core metrics to the two lower corners. All twelve starting presets target about 50% measured metal density: detailed fused meshes measure 46.5–51.2%. Pinecone scales are broader, and shared shell/core inlet metal receives consistent shell coloring. See [preset measurements and actual mesh review](docs/PRESET_AND_SURFACE_REVIEW.md).

Existing saved/custom recipes keep their settings. Select a starting preset again to load the revised density settings. Current saves use schema v16, including design goals, ring-end placement and the finer pinecone construction; older geometry is preserved through migration. Older stacked/core-only projects show a review notice; see the migration notes above.

Existing version 1–7 projects open and migrate to version 8. A legacy enabled `bowlExtension` is retracted to 2 mm above the outlet tip, with a migration notice; its remaining dimensions stay intact. Disabled extensions remain disabled. Earlier recipes receive missing layer-pitch and reference-study defaults. Legacy files without a pocket-repair setting keep it disabled until you enable it. Exact untouched 0.3 autosaved starters refresh to the corrected compact defaults; Undo restores the previous starter. New project files require this updated app. Version 1 projects keep their original sidewall handle position. Choose **Handle mount → Mount location → Thick mounting ring** for the revised ring mount, or choose a fresh starting template.

Numeric fields show their calculated valid range. A typed out-of-range draft is highlighted and disables current measurements and export. Blur/Enter clamps it into range; Escape restores the committed value. Slider travel stops at the same calculated bounds, with unavailable dimensions shown in grey. During invalid inputs, rebuilding or failure, the previous valid mesh can remain as a labeled ghost; it never supplies current measurements or exports.

## Mobile controls

The model fills the app viewport. Tap **Customize** to open controls partway, or drag the grip. Drag down, tap the grip or use Close to collapse it. **Export** opens the export settings directly. Control groups collapse; expand **Internal profile** once to see all nine descriptive pattern cards. **Starting point** offers categorized preset cards with separate size, interface and heating labels. Core air area and solid density stay in the two lower corners above the sheet. View mode, detail and camera reset remain beside the model.

Swipe vertically to scroll over sliders; deliberate horizontal dragging adjusts them. Taps do not jump touch-slider values. Opening/dragging the panel shifts the camera projection toward the uncovered area while preserving orbit, pan and zoom. See [mobile workflow, preset list and verification limits](docs/MOBILE_WORKFLOW.md).

Project settings and additional model measurements live inside the panel. Routine “Model ready” messages and section-color legends are not displayed over the model. Busy/error states remain visible when action is relevant. The compact header retains undo/redo and project open/save. The viewer respects the browser's viewport and safe-area insets.

## Wired, wireless and coil installation

Under **Envelope → Heating setup**, choose **Wireless** (head-mounted handle) or **Wired** (coil-mounted handle). Switching to wired removes head-handle geometry, selects inlet-end coil installation and removes the upper stop. Switching back selects bowl-end insertion and an upper shoulder; the mounting collar also acts as a stop. These are editable starting choices; real coil retention is still unqualified.

Choose a nominal **Coil size**, then use **Advanced coil and envelope settings** for the measured inner diameter, heated length and total diameter allowance. These are mechanical size classes, not measured brand-compatibility profiles. The app checks body fit, usable contact span and whether the outlet or upper features can actually pass through the coil. A 20 mm body with a 22 mm diffuser skirt and 1.4 mm walls has a 24.8 mm lower envelope: it cannot pass through a nominal 20.5 mm coil from the bottom. Moving the ring to the lower end permits entry from the top when the upper connection also clears. Automatic placement chooses the wider connection; the actual insertion route remains checked.

A top connection can be an injector or diffuser independent of the bottom connection. Each has its own engagement length, air bore and mating dimensions. A top seating shoulder stops the bowl before it reaches the core; adjustable space below it lets air spread. The top port shortens the active core within the body rather than adding a recessed inlet. Flip the physical head to use the other end; the UI retains top/bottom CAD coordinates.

**Coil shape** selects Barrel (open tube), Axial (bottom spiral), or a custom shape requiring review. For Axial, Advanced opens automatically: enter the actual clear bottom opening and base depth below the heated band. Zero opening means unmeasured and blocks export. The rigid base opening must pass the selected installation path; a main bore that clears the head is insufficient. The app also reports how much bowl connection remains exposed below the base. Real turns, leads and the bowl body need physical review. Existing saved designs retain their previous open-tube fit model until changed.

Under **Bowl interfaces → Advanced**, diffuser mating diameter describes the bowl/stem outside diameter. **Socket diameter allowance** is added to form the actual socket ID; each side gets half the gap. Thin skirts follow the socket with the entered shell wall thickness. Legacy body-width skirts preserve older output. An injector and diffuser with the same nominal size have different mating geometry.

Any oversized lower flange, top socket shoulder or legacy upper shoulder reduces the available straight contact span. Known conflicts stay visible and block full-head/shell exports. Core-only output cannot establish housing/coil fit. A custom/split route is explicitly unverified; no split coil, removable outlet or disassembly system is generated. Coil leads, coil deformation, print tolerance and hot clearance are not modeled.

## Outlet airflow and bowl extension

Under **Heat exchanger → Structure**, set **Inlet setback** to zero when no upper pocket is needed. The new mounting-ring profile continues the core through the collar to its top. Legacy mounts keep their former core envelope. **Outlet plenum height** is the clear space between the core underside and the base shoulder. Outer channels use that space to turn toward the central bore; a visible shoulder beneath a hole does not by itself mean the channel is blind. Tiny gaps may be restrictive or hard to clean.

Under **Heat exchanger → Outlet core extension**, enable **Extend core into outlet**. Depth is measured below the body base, with a displayed setback above the tip. The default setback is 2 mm. Depth is bounded by outlet length, so the core can end flush but cannot protrude below the tip. Zero disables it. Diameter leaves at least 0.8 mm nominal radial bore clearance; this is a geometric guard, not a qualified flow/cleaning clearance. Narrowed sheet stems have a connecting sleeve. Straight channels retain their positions and may open at the stem's sides.

The bowl interior, herb bed and final retention are not modeled. Extension fit, collision, bypass flow, cleaning and hot removal remain unverified. The editor and exports keep that warning. Inspect the full assembly and source dimensions before seeking a prototype quote.

## Choose a biomimetic pattern

Under **Heat exchanger → Internal profile**, choose **Pinecone louvers**, **Stacked honeycomb**, **Crossflow honeycomb**, **Schwarz diamond**, **Dendritic coral fins**, **Vascular fins**, **Leaf / gill fins**, **Gyroid** or the straight-channel reference.

Pinecone uses curved scales joined to an open annular spine, with staggered rows, scale flare, layer pitch and row twist. Stacked honeycomb uses adjoining flat A/B slabs with no axial gaps; Layer offset moves every other grid toward the preceding grid's junctions. Both have real print geometry and profile-specific controls. See [current layered construction](docs/STACKED_RETROFIT_0112.md) and [earlier core studies](docs/LAYERED_CORES_AND_STUDIES.md).

The coral and vascular profiles now use branching metal fins with open gaps through the core. Lamellae use curved radial fins. All three have an open central hub and a **Fin twist** slider: −180° to +180° rotates the printed section from bottom to top. Pattern scale, thickness, variation and seed remain adjustable. Coral and vascular tips taper below the primary thickness; Print checks compares nominal tip sizes with the supplier reference.

Hover, focus or tap **?** beside any slider for an explanation. Press Escape or move focus away to dismiss help. Your orbit, pan and zoom remain in place while designs rebuild or options change. **Reset camera** explicitly fits the current model again.

The new crossflow honeycomb has rounded hex cells, staggered lateral windows and optional cell twist. Its opening control changes the real windows; zero closes them. Schwarz diamond is a three-dimensional implicit sheet network with splitting/rejoining passages. See [cellular mesh review and development priorities](docs/CELLULAR_CORES.md).

During rebuilds, the previous valid model stays visible as a translucent ghost labeled **Previous model shown**. Current measurements and exports remain unavailable until the new valid model arrives; failures/cancellation retain the labeled ghost for reference.

**Ghost** is also a permanent view option for the current valid model, retaining current measurements and export access. Under **Heat exchanger → Core metrics & heat / draw study**, inspect core air-contact area, solid density, porosity and metal volume. Area excludes buried fused joints and viewing caps; it is geometric exposure, not verified through-flow contact. Density is the fraction of the usable core envelope occupied by metal.

The expandable study accepts inlet flow/temperature, assumed uniform core temperature, assumed convection coefficient and an effective-length multiplier. It shows a circular-channel friction baseline, an isothermal heating scenario and 24 sampled open-area sections. These are unvalidated reference models, not predictions of whole-head performance or pattern rankings. Selecting another supplier metal does not change these estimates: alloy conduction, thermal mass and cooling during a draw are not solved. The length multiplier affects friction only. Changes update without rebuilding CAD; the recipe and exports preserve the inputs, outputs and limitations. STL ZIP includes `core-study.json`, and 3MF includes `Metadata/core-study.json`.

See [actual rendered meshes and construction details](docs/CORE_PATTERNS.md). `npm run render:patterns` generates a repeatable inlet/oblique/twist review set from the real fine print meshes, with no WebGL requirement.

`npm run review:presets` runs the full automatic Fine manufacturing gate and 45–55% density gate on every recipe in the actual preset picker. It writes per-preset reports and inlet/section renders to `.local-renders/presets/`, plus separate findings for withheld studies. Current evidence is in the [0.14.0 measured summary](docs/data/workflow-0140.json); the [0.9 measurements](docs/preset-measurements-v09.json) are historical density evidence only.

## Use Print checks

Open the fifth parameter tab, **Print checks**. Expand **Supplier and scan settings** to choose the material/process and build direction. Results start with items that need attention, with filters for needs review and all checks. Each item explains its meaning and next step; **Measurements and method** keeps the technical evidence available. A reference compares dimensions without changing your design or approving a print.

**Fill enclosed powder pockets** changes the actual CAD geometry, rather than only reporting a finding. It is enabled on new designs. Fully enclosed cavity boundaries are filled with metal during generation, before preview and export. The report records the count and added metal volume. Through-bores, blind holes open to the exterior and narrow open chambers are preserved. Narrow routes can still restrict powder removal. Existing imported recipes retain their repair setting.

Applicable results offer bounded changes to bottom ledge thickness, shell thickness, outlet space and room-temperature core clearance. A powder warning can offer a wider-spacing trial. Each button shows the change, regenerates the actual model and supports Undo. Rerun checks afterward; a trial is not a proven repair. Bottom ledge thickness has its own slider and repair action. It preserves the clear outlet air gap; a thicker enlarged flange can shorten the coil-contact span, so conflicting repair suggestions are withheld.

Choose a screening build direction and powder-route target, then select **Run mesh checks**. Fast detail checks the preview; Fine detail checks the denser mesh. Export always regenerates and screens the detailed print bodies. For channel assemblies, checks also trace explicit inlet-to-bowl centerline routes through the actual mesh, including peripheral channels that need a sideways path in the plenum. These tests do not measure flow rate or prove every gyroid branch reaches the bowl. Results are shown as **Checked**, **Needs attention** or **Needs review**. A checked item applies only to that test; the report data retains pass/warning/unverified status codes. There is no overall “print approved” result. Check or export failures stay visible near their controls, with retry guidance.

For a retrofit core, enter the existing housing's diameter tolerance. For separate printed core/shell pairs, the fit screen includes both printed diameters. This is a room-temperature tolerance stack, not a hot-fit calculation. Build direction affects screening only; it does not rotate the exported files.

Every export includes a text and JSON report with settings, evidence, source links and unresolved items. Editing settings invalidates old reports/downloads, while supplier changes leave the 3D preview in place.

## Generate without the browser

```sh
npm run generate
npm run generate -- --fine
npm run generate -- path/to/my-design.rootvape.json --fine
```

Files are written to `.local-exports/`: one STL per selected print body, an STL ZIP package, 3MF, editable JSON, build notes and screening reports. The same model and geometry functions are used by the browser worker and the command-line tool.

Run `npm run audit:models` for a three-model performance/evidence review, or `npm run audit:models -- --all` to build, screen and package the twelve historical head/study recipes as fused and separate parts. These experimental variants are broader than the current gated preset picker. Results go to `.local-renders/audit/results.json`.

## Current boundaries

Templates are experimental dimensions, not measured compatibility presets. Independent cores are not mechanically captured: provide and verify retention at both ends in the receiving housing. The peripheral sleeve, coil shoulder and handle ring are not core-retention systems. Fused heads join the core to the shell. Core density is an implicit threshold, not a verified wall thickness.

Handle holes are modeled as pilots. Finished thread diameter/pitch are recorded for post-machining; full helical threads are not generated yet. More retention mechanisms, further profile refinement, thermal/flow simulation and exact STEP exports remain on the roadmap.

Exports pass software geometry checks. Supplier profiles compare published limits; they do not certify acceptance or change dimensions. Sampled wall chords can miss thin features. Powder rasterization can miss sub-grid surfaces and does not prove that a part can be cleaned. Actual manufacturing, hardware fit and thermal performance still require physical evaluation. Real-device testing is pending. The preview browser exercised controls and help, but its WebGL context is disabled; actual mesh geometry was visually inspected using CPU renders. Automated geometry and camera-state checks run in Node.

## Project structure

- `src/model/` — versioned recipes, validation, experimental templates and JSON Schema.
- `src/geometry/` — Manifold solid generation, independent mesh checks, STL/3MF export.
- `src/manufacturing/` — dated supplier profiles, bounded mesh probes and export reports.
- `src/workers/` — cancellable browser generation/export jobs.
- `src/ui/` — viewer, worker lifecycle and download handling.
- `tests/` — design constraints, solid geometry, determinism and independent export parsing.
- `scripts/` — headless generation and production offline-cache creation.
- `data/` — research candidates and the interface measurement protocol.

## Research and roadmap

- [Project scope](docs/PROJECT_SCOPE.md)
- [Architecture decision](docs/ARCHITECTURE_DECISION_001.md)
- [Phased backlog](docs/INITIAL_BACKLOG.md)
- [Prototype status](docs/PROTOTYPE_STATUS.md)
- [Manufacturing screening and sources](docs/MANUFACTURING_SCREENING.md)
- [Measurement protocol](data/MEASUREMENT_PROTOCOL.md)

The code-license direction is Apache-2.0; adopt the final license and contribution/data policy before public release or external contributions. Generated design ownership remains separate from application licensing.
