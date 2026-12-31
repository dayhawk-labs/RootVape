# RootVape 0.10 — optimization and legitimacy audit

Reviewed October 20, 2026. This pass covers software behavior, evidence ownership, numerical claims, export contents, dependency advisories and practical guidance. It is not a thermal optimization or a manufacturing qualification.

## Findings and implemented changes

| Finding | Change | Evidence |
| --- | --- | --- |
| Supplying no report could let the export API relabel an old model with a new recipe | Every generated result carries its parsed geometry key. Checks and exports reject a different shape, including the no-report path. Equivalent reordered JSON remains equivalent. | Stale/reordered-recipe regressions |
| Validity/component flags were trusted at packaging time | Packaging independently checks actual indexed surfaces, oriented closed edges, positive volume and edge-connected surface components. Stored CAD flags must also agree. | Open, malformed and disconnected meshes with optimistic flags are rejected |
| Scan results had no per-mesh/direction identity | Wall/powder evidence carries a per-part fingerprint, build direction, angle and route target; air-route evidence carries an assembly fingerprint. Mismatches are rejected. | Wrong mesh, direction, angle and target regressions |
| Canceling a worker did not explicitly reject already-queued callbacks | A shared task lifecycle rejects canceled, superseded, wrong-ID and outdated-recipe replies. Startup, cloning and runtime failures become recoverable errors. | Queued-reply, stale-key and retry regressions |
| Some errors appeared only in a brief toast | Check/export failures remain beside the relevant controls with retry guidance. | Rendered error regression and browser workflow |
| Reports described problems without a simple next step | Every item has a plain-language meaning, next step and method category. Filters prioritize attention/review; detailed measurements remain available. Settings collapse together above the run button. Review navigation scrolls to the relevant controls while preserving the sheet stop and camera. | Report and component regressions; mobile review |
| Repair controls were detached from their findings | Results offer validated shell-wall, outlet-gap and cold-clearance changes. They regenerate real geometry and allow Undo. Wider pattern spacing is explicitly a trial. Changes cannot introduce/worsen coil conflicts, exceed limits or lower stated tolerances to produce a pass. | Real rebuild/recheck regressions and browser wall change |
| Repeated quick reports rescanned large immutable meshes on the UI thread | The preview worker computes reusable fingerprint/topology evidence. The editor reuses it for that exact unchanged result; export validates fresh arrays. | Cache-equivalence and structured-clone identity regressions |
| Check jobs copied display-only meshes | The check payload retains print/assembly surfaces and removes cutaway/inspection copies. Viewer buffers remain attached. | Payload identity/ownership regression and byte counts |
| STL serialization allocated several temporary objects per triangle | The writer directly reads indexed coordinates and writes binary floats, computing normals without temporary point arrays. | Independent vertex and unit-normal tests; serialization timings |
| Single-body 3MF could sit above/below the bed | Every body is translated onto Z=0. A placement attachment records translations from original CAD/report coordinates. | Parsed single-core/head and separate-body 3MF regressions |
| App version updates were duplicated in exported metadata | A shared application-version constant supplies UI/export labels, with a package-version regression. | Version/metadata test |
| Dependency audit found four affected packages | Update fflate to 0.8.3 and Vitest to 4.1.11; the latter removes the old tinypool dependency. CI now checks advisories. | Current `npm audit`: zero reported advisories |
| Some documentation still described a below-tip extension and schema v3 | Correct the manufacturing guide to the bounded internal extension, schema v8 and current report format v2. | Documentation/source consistency review |

## What the checks establish

**Checked** means that named comparison passed. **Needs attention** means a comparison found a concern. **Needs review** means missing evidence or a question the app cannot settle. The report retains `pass`, `warning` and `unverified` codes for integrations. There is no aggregate print-approval status.

Native cavity filling replaces fully enclosed cavity boundaries with metal in the generated part. It does not widen open bottlenecks or clean a physical print. Coarse powder-grid cells are not guessed repair geometry. Fine detail improves the surface mesh; it does not remove the powder scan's bounded grid resolution.

Action buttons show an explicit dimension change, validate the recipe, regenerate and allow Undo. They do not guarantee that every remaining concern is fixed. A cold-fit clearance suggestion is withheld when the required value exceeds the available range. A wider-spacing trial still requires another scan. Real coil dimensions and tolerances should never be changed merely to make a warning disappear.

## Important geometry limits found

The bottom ledge is fixed at **1.2 mm**, below JLC's published **1.5 mm** wall guideline. Changing the shell wall does not thicken this ledge. This is now stated directly in its result; the current prototype cannot automatically resolve it.

Matching a 50% metal fraction does not guarantee printable local features. Curved sheets/fins clipped at end planes or the perimeter can leave thin tips. A browser scan of the default fast gyroid against the JLC reference found a **0.147 mm inward chord** near `[4.56, −1.60, 3.30]` mm. This is a sampled construction concern, not a proven global minimum thickness. Fine review, better end/junction geometry and supplier evaluation are needed. We do not delete nonzero-area triangles to hide such findings.

The complete detailed sweep passes software geometry/export gates for all **12 presets × fused/separate construction = 24 cases**. Fused metal fractions remain **46.5–51.2%**. Independent-core fractions range **45.5–60.0%** because their clearance and connecting sleeves differ. Validity/export success does not establish printability, finite-width through-flow, support removal or cleanability.

## Measured software improvements

[Raw detailed results](audit-results-v010.json) contain all 24 cases, Node version, triangle counts, density, report counts, package sizes and timings. Timing samples depend on machine/load; this is not a phone performance benchmark. The old/new STL routines run on the same meshes in the same process; the legacy routine is retained only in the review script as a comparison.

For the detailed 20 mm injector, with 207,222 triangles:

| Work | Before | After |
| --- | ---: | ---: |
| Check-worker geometry buffers | 9,357,312 bytes | 3,727,164 bytes (60.2% less) |
| STL writing only | 546.5 ms | 51.8 ms (about 10.5× faster) |
| Twelve report refreshes | 1,991.9 ms in the earlier baseline | 29.6 ms using the reusable context |

The new context took 419.3 ms once in that detailed case and is computed in the preview worker. It is not free work, and fresh export validation still runs. CAD construction, full screening, XML/ZIP packaging and download time are separate from STL writing. Across the 24 cases, check-buffer reduction is about 19.8–61.2%; separate assemblies retain their assembled boundary for route checks and therefore save less.

```sh
npm test
npm run build
npm audit
npm run audit:models
npm run audit:models -- --all
```

Detailed synchronous WASM tests have a 120-second per-test/hook allowance and CI has a 20-minute job limit for shared-runner headroom. This does not change model sample budgets or geometry/export assertions.

The default review uses three representative detailed models. `--all` builds all 24 cases, checks them and prepares both STL and 3MF packages in memory. JSON results are written to `.local-renders/audit/results.json`.

## Scientific and supplier review

Supplier references were rechecked against the primary pages linked below. Published limits compare nominal dimensions and advertised envelopes; they do not qualify a lattice or a finished heated-air part. JLC's 316L wall recommendation/minimum, TC4 recommendation, Protolabs feature/support guidance, PCBWay service limits and IN3DTEC service-wide limits remain explicitly distinguished in the profiles.

The heating equation is the constant-wall-temperature exponential energy balance; the friction expression is a smooth circular-channel reference using hydraulic diameter. Those equations are useful reference cases, not a solved conjugate heat-transfer or flow field for these cores. Section opening area does not prove inlet-to-bowl connectivity. Aggregating irregular passages into one equivalent diameter cannot establish a pattern ranking or actual draw resistance.

The selected supplier metal **does not change this estimator**. It does not model alloy conduction, heat capacity, core-to-shell contact or cooling during a draw. Core temperature and convection coefficient are assumptions. The length multiplier affects friction only. These limits now appear before the study outputs and in exported study assumptions.

The advisory findings also need context: this app imports JSON projects, not arbitrary ZIP archives, so the fflate unzip issue was not an exposed project-import route. The Vitest/tinypool findings concerned development/test tooling with their documented preconditions. Updating them removes known affected dependencies; a clean advisory scan is not a full security certification.

## Verification outcome

- The full final regression run completed **286 passes and one 60-second timeout**, with no other failures. The timed-out detailed 20 mm injector case passed its isolated rerun in **25.2 seconds**. The full run had loaded the former timeout before the allowance changed; it was not rerun a third time with the new 120-second setting.
- Final targeted runs passed **80 check/design/editor cases** and **59 mobile/audit cases**, including the parsed-key correction, worker identity/cancellation, real repair-and-recheck behavior and report guidance. Navigation was checked separately in the live browser. Across the full and targeted runs, all **287 regression cases** have passed their assertions.
- TypeScript and the production build pass. A fresh isolated `npm ci` succeeds. The final advisory audit reports **zero known vulnerabilities**.
- All **24 detailed preset/output combinations** build, screen and prepare both formats: **48 export packages** in the sweep. These are software checks, not physical qualifications.

## Browser and physical verification limits

![Real mobile check results with meanings, next steps and technical details](images/checks-v010.jpg)

The real responsive editor is exercised in a 393 × 800 browser frame. The check runner, filters, settings disclosure, guidance, repair control and regeneration are reviewed. The shell-wall change reduced the nominal concerns from four to two; rerunning scans exposed additional local-feature/powder concerns instead of declaring the part approved. Review navigation brought the handle controls into view while preserving the 588 px expanded sheet and its 212 px top edge. The QA browser has WebGL disabled; its explicit fallback is visible. After the development server was deliberately stopped, another scan produced a persistent worker-load error beside Run mesh checks while retaining the model and previous report. GPU rendering, real-phone gestures, screen-reader/device acceptance and external-slicer round trips remain separate acceptance work. Node tests inspect actual meshes and exported packages.

Application version is 0.10.0; project schema remains v8. Existing saved dimensions and pattern settings remain readable. New reports use format v2. The repository remains private; the intended Apache-2.0 direction is documented, but final application licensing, contribution policy and complete dependency notices must be adopted before public release.

## Prioritized next work

| Priority | Work | Why |
| --- | --- | --- |
| 1 | Adjustable bottom ledge and qualified end/perimeter transitions | Resolve real minimum-feature concerns instead of relying on a nominal density or shell-wall setting |
| 2 | Show scan locations on the 3D model | Make a thin-spot coordinate directly useful to a non-CAD user |
| 3 | Add real core capture/retention options | Separate/retrofit cores currently have no generated mechanical retainer |
| 4 | Print feature/cleaning coupons and measure actual hardware | Establish supplier/process evidence, cold/hot fit and removable supports/powder access |
| 5 | Bench pressure-versus-flow and outlet-temperature tests | Calibrate the illustrative study before offering predictions or rankings |
| 6 | Complete phone GPU/accessibility/offline-update and slicer acceptance | Software geometry tests do not exercise real devices or every deployment/update path |
| 7 | Adopt the final license, contribution policy and dependency notices | Make the intended open-source release concrete while keeping generated designs a separate ownership choice |

## Primary references checked

- [JLC3DP 316L](https://jlc3dp.com/help/article/316l-stainless-steel) and [TC4](https://jlc3dp.com/help/article/titanium-tc4).
- [Protolabs capabilities](https://www.protolabs.com/services/3d-printing/direct-metal-laser-sintering/) and [design guide](https://www.protolabs.com/media/1020535/protolabs_dmls_design_guide.pdf). The capabilities page supplies the current build envelope; the older guide supplies the disclosed support/bridge guidance.
- [PCBWay SLM](https://www.pcbway.com/rapid-prototyping/3d-printing/3d-printing-SLM.html) and [IN3DTEC SLM/DMLS](https://www.in3dtec.com/direct-metal-laser-sintering-3d-printing/).
- [MIT heat-transfer notes, equations 8.4–8.9](https://ocw.mit.edu/courses/16-050-thermal-energy-fall-2002/87d9f4544b7fd64a77201382500d057c_10_part3.pdf) and [NASA report, tube-side pressure-loss reference](https://ntrs.nasa.gov/api/citations/19770008700/downloads/19770008700.pdf).
- [fflate advisory](https://github.com/advisories/GHSA-px8p-9vwx-vf98), [Vitest mocker advisory](https://github.com/advisories/GHSA-82fw-gwwq-j7x9) and [tinypool advisory](https://github.com/advisories/GHSA-85c8-ppgw-ccpr).
