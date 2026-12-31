# Manufacturing screening — prototype 0.3.1

Print checks are advisory comparisons, not print approval. Selecting a profile never resizes a design or limits geometry controls to a supplier's generic wall recommendation. A quoted low price does not establish acceptance, internal cleaning, final tolerances or total delivered cost.

## Profiles and sources

References were rechecked on 2026-10-20. Values are stored in `src/manufacturing/profiles.ts`; the selected profile and its dated source snapshot are included in reports. Changes to a supplier page require a reviewed software update. There are no live price claims or automatic quote submissions.

| Reference | Feature comparison | Build envelope, mm | Dimensional screen |
| --- | --- | --- | --- |
| [JLC3DP 316L](https://jlc3dp.com/help/article/316l-stainless-steel) | 1.5 mm minimum wall; 2 mm recommended | 390 × 390 × 290 | Larger of ±0.3 mm / ±0.4% |
| [JLC3DP TC4](https://jlc3dp.com/help/article/titanium-tc4) | Recommended wall >1.5 mm | 390 × 390 × 290 | Larger of ±0.3 mm / ±0.4% |
| [Protolabs normal resolution](https://www.protolabs.com/services/3d-printing/direct-metal-laser-sintering/#Capabilities), 316L / 17-4PH / Ti6Al4V | 0.381 mm generic feature, not a qualified sheet-gyroid thickness | 245 × 245 × 330 | Base ±0.075 mm XY / ±0.1524 mm Z, plus a conservative full-size ±0.001 mm/mm term |
| [PCBWay SLM](https://www.pcbway.com/rapid-prototyping/3d-printing/3d-printing-SLM.html), 316L | 1 mm wall | 300 × 300 × 300 | Larger of ±0.3 mm / ±0.3% |
| [IN3DTEC SLM/DMLS](https://www.in3dtec.com/direct-metal-laser-sintering-3d-printing/), 316L | 0.5 mm service-wide wall guideline | 500 × 500 × 500 | Larger of ±0.2 mm / ±0.25% |

Service-wide specifications do not qualify an intricate 316L lattice. The [Protolabs design guide](https://www.protolabs.com/media/1020535/protolabs_dmls_design_guide.pdf) adds a 55° self-support angle for 316L, a general 45° angle for other listed profiles, a ≤2 mm lattice bridge guideline and a height/thickness ratio below 40 for walls thinner than 1 mm. The app does not infer a 0.381 mm gyroid wall qualification from a generic feature limit. Other profiles use the user's support-angle target, labeled accordingly. Unionfab remains a quotation candidate; no automated profile is included without reviewed thresholds.

## What the results mean

- **Checked (report code `pass`):** only the named, bounded comparison passed. For example, a nominal shell dimension meets the selected feature guideline or a print part fits the advertised box before supports.
- **Needs attention (report code `warning`):** a comparison found a concern, such as insufficient clearance, short sampled chords, shallow downward faces, possible enclosed powder or missing core retention.
- **Needs review (report code `unverified`):** missing evidence or a question the method cannot settle. Long sampled chords and zero powder findings stay unverified for minimum thickness and physical depowdering.

There is no aggregate “print ready” status. The report always retains supplier review and physical-evaluation requirements. Warnings do not block an otherwise valid export; invalid or disconnected print geometry still does.

## Methods and limits

Checks operate on selected full print bodies, not cutaway/display surfaces. The capped Solid section is a separate half-solid for inspection; tan faces close cut metal and leave real passages open. It is never used as export or probe geometry. The screening direction can be ±X, ±Y or ±Z. It reorders the per-part size comparison and changes the overhang calculation. Export coordinates remain unchanged. Separate 3MF parts are laid out side by side; the reported build-box test is per part, not validation of that package layout.

Nominal wall comparisons cover known shell, base shoulder, injector tip, coil lip, pilot boss, independent gyroid sleeve and straight-channel web dimensions as applicable. These are construction dimensions, not a proof of the minimum thickness everywhere. Gyroid density remains an implicit field threshold.

Mesh probes reconstruct the exact selected triangle mesh in Manifold. Deterministic, area-stratified samples cast inward from face centroids along the surface normal, with at most 384 chords per part. The report records the shortest sample's original model coordinates, sample count and misses. Chords can overestimate thickness and miss small regions. They are evidence of concern when short, never proof of a universal lower bound when long.

Overhang screening measures the full mesh area of downward triangles shallower than the chosen angle from the build plane. Faces in the bottom 0.05 mm contact layer are excluded. It reports affected area and percentage, not a support design. Unsupported bridge span and internal support accessibility are explicitly unverified; triangle-edge length is not used as a bridge proxy.

Powder screening rasterizes solid occupancy by paired Z-ray crossings into a padded grid. Pitch starts at max(0.6 mm, target diameter / 3), increasing as needed to stay below 160,000 cells per part. A six-neighbor flood from outside finds enclosed free cells. A conservative grid clearance filter, followed by a second flood, looks for larger open regions behind routes narrower than the target. Counts, actual pitch and ambiguous ray columns are recorded. Grid direction remains model Z for stable bounded sampling, independent of the overhang screening direction. Small walls/passages may be missed, tangencies may be ambiguous and the grid can overstate obstructions. Zero findings cannot establish physical powder removal or cleaning access. Powder cohesion, surface roughness, exit placement and supplier procedures require evaluation.

Cold-fit screening subtracts worst-case diameter allowances from the nominal diametral clearance. Separate printed parts include both the core and housing allowances. Retrofit cores use a user-specified existing-housing diameter allowance. A sideways device uses the larger XY/Z allowance for its circular fit. Zero or negative residual clearance warns of interference. A positive residual checks this stack only; ovality, roughness, thermal expansion and hot-cycle release remain unverified.

## Coil fit and assembly checks

Wired mode omits the head-mounted handle because its handle is carried by the coil. Wireless mode uses the configured head attachment. Coil inner diameter, heated length and diametral allowance are explicit nominal inputs. The idealized check treats the coil as a rigid cylinder and checks axial entry from the bowl end (wireless) or the selected inlet/bowl end (wired). Lower diameter includes the diffuser skirt plus both walls. Upper diameter includes shoulder and any head-handle envelope. Lower flange height and a legacy upper stop are subtracted from the available straight contact span.

A 20 mm wireless diffuser with 22 mm skirt ID and 1.4 mm walls has a 24.8 mm lower envelope and cannot pass through the default 20.5 mm coil. Wired inlet-end installation can avoid that lower obstruction if no upper stop or head mount blocks entry. Known conflicts block full-head/shell packaging, while valid geometry remains visible for correction. Core-only fit and custom/split assembly stay unverified; the app does not generate a removable outlet or split coil. Actual helical turns/leads, deformation, tolerances and hot thermal contact require physical checks.

## Airpath and extension checks

New wireless templates use a short, radially thick mounting collar above the coil zone. The blind side pilot stays inside the collar and the core continues to its inlet. Legacy tab/full-ring mounts remain available. Collar thread machining, strength and hot handling are unverified. Upper setback is optional and can be zero. New templates have a 2 mm outlet plenum above the 1.2 mm shoulder; v1/v2 recipes retain their original symmetric end spacing by deriving the lower plenum from the former inset. The two gaps are now independent.

For straight-channel fused or separate assemblies, native ray intersections test centerline polylines from every channel through the actual assembly mesh to the bowl-facing outlet. Candidate paths stay below the core inlet plane. They cannot claim connectivity by escaping into ambient air above the head. A start-inside-metal check prevents a fully embedded segment with no boundary crossings from passing. Peripheral channels may turn through the plenum. With an extension, candidates also use the annular space around the stem. This proves only the tested zero-width routes, not passage width, flow balance or pressure drop. Gyroid inlet-to-outlet branch connectivity remains explicitly unverified; powder escape to any exterior boundary is not an airflow check.

An optional core extension stays inside the outlet. Its depth is bounded by outlet length, so it can end flush but never below the tip. New enabled stems stop 2 mm above the tip; v1–v7 protrusions retract to that setback on import. A nominal 0.8 mm radial guard leaves space inside the bore; it does not qualify airflow or cleaning. Narrowed sheet/honeycomb stems use a connecting sleeve. Straight channels keep their positions and may open at the stem sides. Fit, bypass flow, cleaning, hot removal and retention remain unverified.

## Export and lifecycle

Recipe schema v9 stores manufacturing and study settings plus the bounded internal outlet extension. Version 1–8 imports preserve their original 1.2 mm ledge; v1–v7 retain the explicit legacy-protrusion retraction; missing fields receive documented defaults. Geometry keys use the parsed recipe, excluding project name, study assumptions and non-geometric coil/settings inputs. Reordered equivalent JSON does not become a different shape. Reports and prepared downloads remain tied to the full current recipe. Cancellation rejects already-queued worker replies, and startup/clone/runtime failures remain visible with retry guidance.

On-demand checks use the current preview or fine mesh and label that quality. Browser export rebuilds fine geometry and runs probes before packaging. The headless generator uses the same routines and labels the requested quality. STL ZIP and 3MF packages include text/JSON reports, source URLs, settings and a mesh fingerprint. The fingerprint is an accidental-staleness check, not a security signature. Packaging rejects stale geometry even without a supplied report, and rejects reports whose recipe key or mesh fingerprint differs. It independently checks actual indexed surfaces and edge-connected components instead of trusting stored valid/component flags. Scans carry per-mesh fingerprints, direction, angle and powder target; mismatched evidence is rejected. Direct low-level packaging without probe evidence includes an explicitly unverified dimension-only report.

Analytic regression fixtures cover thin slabs, direction-dependent tunnel overhangs, sealed/open cavities and a restricted powder route. Export tests reopen both packages and check report identity. Browser/device acceptance, slicer interoperability, print qualification and physical thermal/flow measurements remain separate work.

## Geometry changes in 0.4

New recipes enable automatic enclosed-pocket filling. The generator decomposes native boundary shells and replaces fully enclosed negative-volume cavity boundaries with metal by unioning the positive boundaries. Nested positive metal is merged, and separate external positive metal is retained, so the strict one-print-body gate can still reject disconnected metal. The repair runs once on each selected print body: after the union for a fused head, or independently on separate parts. Added volume therefore describes the selected print geometry. It does not infer repairs from raster cells. Repair counts and added metal volumes appear in reports and build notes. Legacy recipes default this option off to preserve their shape.

Open blind holes, open chambers and narrow passageways remain part of the design. A coarse raster can still flag sampled cells without an escape route even after exact cavity repair; these are resolution-dependent findings, not necessarily native sealed cavities. A clear raster does not prove cleanability.

The UI offers validated changes to the outlet plenum, vascular terminal passage size and a flagged nominal shell wall. These are explicit recipe changes with Undo and require regeneration/rechecking. They do not repair every thickness/overhang finding or establish supplier acceptance.

Coral branch diameter and lamella thickness are nominal construction features. Vascular terminal diameter describes void, not wall thickness. The new pattern families do not inherit straight-channel web or gyroid-wall assumptions.

## Fin construction changes in 0.5

Vascular features are now metal veins, not passages drilled in a solid block. Nominal tip comparisons use 0.4 × primary thickness for coral and 0.85 × vein thickness for vascular fins. Lamellae use their stated nominal thickness. These remain construction comparisons, not a global wall guarantee. The old terminal-passage enlargement action is removed; a powder warning may instead suggest increasing fin spacing and rechecking.

The new fin shapes have an open central bore. The stem validator preserves a 0.6 mm nominal radial ligament around that opening when a bowl extension is enabled. Axial twist changes real geometry and can change support/route findings. Detailed exports screen the resulting twisted mesh.

## Plain-language reports and actionable changes in 0.10

Report format v2 retains status codes and numerical evidence, and adds a short meaning, a next step and a method category to every item. The editor filters items needing attention/review; technical measurements remain in a disclosure. Supplier/scan settings collapse together so Run mesh checks and the results are easy to reach. A group with an invalid typed dimension stays open.

Shell-wall, outlet-gap and cold-clearance changes validate a complete new recipe and trigger real regeneration. Undo restores the old recipe. Suggested changes cannot introduce or worsen coil conflicts. A cold-clearance button is withheld if the required size exceeds the available range; the app never lowers the stated tolerance to manufacture a pass. Wider pattern spacing is a trial, not a certified powder-route repair.

Bottom ledge thickness is independently adjustable from 0.8 to 4 mm. New studies use 1.5 mm; imported recipes preserve 1.2 mm. Increasing shell wall does not change the ledge. Its repair raises the core while preserving the clear plenum, and is withheld if it would introduce/worsen a coil conflict. See [0.11 geometry and inspection](GEOMETRY_011.md). Separate cores still need mechanical retention. Material/process labels do not qualify a finished heated-air path.

Exact cavity filling operates on native sealed boundaries. It never converts coarse powder-grid cells into guessed metal patches. Fine detail refines the surface mesh; the powder scan still uses its reported bounded grid pitch.

The preview worker computes reusable mesh fingerprints and topology evidence before returning the model. The editor reuses this evidence for an unchanged result, avoiding repeated large scans on the UI thread. Check workers receive print/assembly surfaces without display cutaways or duplicate inspection meshes. Export creates fresh validation evidence. Hashes guard accidental staleness, not adversarial tampering or authorship.

Every 3MF body is translated onto Z=0; multiple parts remain separated by 8 mm. `Metadata/print-placement.json` records each translation. Report sample coordinates and STL files remain in original CAD coordinates. Add the recorded translation to find a report location in the 3MF mesh; build direction is still not applied as an export rotation.

See [the audit and remaining development work](AUDIT_010.md) for measured software improvements and qualification limits.

## Layered ends in 0.11.1

Stacked honeycomb can fill exact one-ended/enclosed air regions in its laterally closed construction envelope when pocket filling is enabled. These entries carry repair kind `blind-channel`; ordinary sealed-cavity entries retain their previous form. Reports and UI show the counts separately. Retained construction regions touch both axial mouths; the housing can clip routes further, and usable width/cleaning/flow remain unverified. See [the actual meshes and tradeoffs](LAYERED_ENDS_0111.md). This is not a repair inferred from coarse powder cells.
