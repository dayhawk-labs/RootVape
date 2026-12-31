# RootVape 0.19.0 — compact blind handle mounts

The handle/heatsink mount now uses a flat tapping face integrated into the ring outline. It does not add the previous long cylindrical boss. **Every modeled handle hole remains blind. Continuous metal separates the pilot, requested thread and permitted tool envelope from the air bore.** There is no through-hole preparation.

![Actual Fine meshes at equal scale, plus a section through the blind pilot](images/compact-0190.svg)

## Why the old mount grew

The 0.18 drill-and-tap plan combined 1.25 diameters of full thread, 2.5 pitches of tap runout, a conventional 118° drill point and conservative backing stock. It also only grew dimensions when changing a thread. Those were application defaults, not universal requirements of supplier tapping. They produced a large projecting boss even for a modest handle thread.

The compact option requests a shorter blind thread for supplier finishing, keeps the nominal pre-tap bore in the model and blends the mounting face into the ring. Selecting a thread or using **Refine to compact blind mount** recalculates the mount dimensions, so an old oversized boss actually becomes smaller. Custom thread diameters/pitches are preserved by refinement. Projects are cloned, not mutated.

## Two explicit workflows

| Preparation | Modeled bore | Tool-depth planning | Geometry |
|---|---|---|---|
| Compact · supplier-finished blind thread | Nominal cutting-tap bore; supplier inspects/finishes as required | Full thread starts at the larger of 0.6 diameters or 2.5 pitches, plus 1.5 pitches of runout; flat-bottom envelope | Integrated flat face on a slim ring |
| Reinforced · drill and tap stock | Undersized printed pilot with explicit cleanup stock | 1.25 diameters full thread, 2.5 pitches runout, 118° drill-point clearance | Retained local cylindrical pad and deeper backing |

Both are planning starts. Short-lead 1.5-pitch bottoming taps exist, but a particular tool, alloy and chip-removal process may need more room. The compact quote must be accepted by the supplier before manufacture. The application does not prove that a rough printed bore is ready for direct tapping, require a particular machining method, or establish handle-load strength. Longer screw engagement or tool lead can be entered in Advanced dimensions; increase the geometry to retain the backing budget.

The 20 mm #10-24 example requests a Ø3.7973 × 4.5 mm blind bore and 2.9 mm of full thread. Projection is **5.0 mm**, down from **10.9 mm** in the reinforced plan. The backing is **2.1 mm nominal / 1.5 mm after the dimensional reserve**. The ring height decreases from 10.1 to 9.1 mm. These are recipe measurements, not universal heatsink dimensions.

The compact wall target starts at 1.2 mm, then respects the selected supplier minimum. The two-surface dimensional reserve remains in force. A JLC316L preset therefore retains at least 1.5 mm after that reserve. Supplier mode does not impose the earlier universal 0.4 mm diametral drill-out stock; the intended finished bore/thread still needs supplier inspection and acceptance.

STL and 3MF packages carry the original-CAD face datum, inward tool direction, chosen material, thread callout, full thread depth, maximum tool penetration, backing budget and **NO BREAKTHROUGH INTO AIR BORE** instruction. Supplier acceptance is explicitly recorded as an outstanding review. No helical thread is printed.

## Presets and saved projects

All sixteen 16/20/25/30 mm complete-head examples use compact #10-24 blind mounts. Pinecone and diamond starting studies also use them. The vascular study retains its existing short integrated M4 blind pilot; it did not have the large cylindrical boss, and the proposed replacement introduced real wall/powder findings. Its thread dimensions remain available for custom studies, with the actual findings visible.

Three gyroid head recipes have thicker sheets at clipped core boundaries to retain their sampled wall target after the mount revision. Density remains in the 45–55% starting-point range. The airflow/connected-area catalog is regenerated against each exact geometry key; stale figures are not reused.

Schema 19 accepts `supplier-tap` alongside `legacy` and `tap-ready`. Older projects retain their geometry and preparation mode. A saved 0.18 reinforced mount can be refined with the dedicated button. Legacy pilots can be upgraded by choosing a standard. Detailed mount dimensions, custom threads, placement/end selection and the reinforced workflow remain available.

## Verification

All 21 offered presets clear the actual Fine gate, and their density/area evidence matches the current recipes. Five standard thread plans pass the dimensional stock budget. A separate M6-on-20-mm full-head study exposes a core chord finding; it is retained in the evidence and is not presented as a qualified whole-head recipe.

[Measured presets, thread plans and retained findings](data/compact-handles-0190.json).

The test suite checks all thread sizes and both preparation modes, round-trip/import preservation, custom-thread refinement, mesh validity, actual pilot-floor depth at a rotated bottom mount, side stock, continuous backing samples, air-bore-breakthrough rejection and both export packages. DOM tests exercise thread/preparation selection, refinement and detailed controls.

The catalog uses the same Fine topology, dimension, chord and powder gate as the application. Thread stock screening is separate from whole-head qualification: a custom thread can change sampling or expose a core finding even when its local mounting dimensions pass. No wall, powder or topology threshold is relaxed. The bounded checks do not establish a global wall minimum, physical depowdering or hot-handle strength. Live browser acceptance remains pending.

```sh
npm test
npm run review:compact-handles
npm run review:presets -- .local-renders/compact-0190/presets --no-renders
npm run review:handles -- .local-renders/compact-0190/standards
npm run review:airflow -- .local-renders/compact-0190/airflow --all --catalog
npm run render:compact-handles
npm run build
```

Engineering references reviewed 2026-11-12:

- [OSG #10-24 spiral-flute bottoming tap, 1.5-pitch chamfer](https://osgtool.com/0136701/). This establishes an example of a short-lead tool, not supplier acceptance of this design.
- [Protolabs: threading and machining metal printed parts](https://www.protolabs.com/resources/blog/threading-and-inserts-for-3d-printing/). Material and feature access affect secondary machining capability.
- [PCBWay manufacturing quote and thread specification workflow](https://www.pcbway.com/rapid-prototyping/manufacture/?type=2). Threaded features and technical drawings need to be specified to the fabricator.
